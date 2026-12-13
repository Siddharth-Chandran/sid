/**
 * Adaptive Quality Manager (§9.4 & DESIGN.md §6)
 * - 60-frame boot benchmark to pick initial quality tier
 * - Zero-allocation rolling frame-time ring buffer with hysteresis
 * - Ordered downgrade: resolutionScale -> effects -> instance/particle counts
 * - Cautious upgrade only after sustained headroom
 * - User manual override ALWAYS wins
 * - Respects Save-Data, prefers-reduced-motion, and no-WebGL environments
 */

export type QualityTierSetting = 'auto' | 'ultra' | 'high' | 'medium' | 'low' | 'off';
export type ResolvedQualityTier = 'ultra' | 'high' | 'medium' | 'low' | 'off';

export interface QualityPreset {
  tier: ResolvedQualityTier;
  dprCap: number;
  resolutionScale: number;
  shadows: 'none' | 'blob' | 'pcf-1024' | 'pcf-2048' | 'pcf-4096';
  postProcessing: 'none' | 'flat-edge' | 'outline' | 'outline-bloom' | 'full-ao';
  paintMaskRes: number;
  instanceMultiplier: number;
  particlesEnabled: boolean;
  physicsHz: 0 | 30 | 60;
}

export const QUALITY_PRESETS: Record<ResolvedQualityTier, QualityPreset> = {
  off: {
    tier: 'off',
    dprCap: 1,
    resolutionScale: 0,
    shadows: 'none',
    postProcessing: 'none',
    paintMaskRes: 0,
    instanceMultiplier: 0,
    particlesEnabled: false,
    physicsHz: 0,
  },
  low: {
    tier: 'low',
    dprCap: 1.0,
    resolutionScale: 0.7,
    shadows: 'blob',
    postProcessing: 'flat-edge',
    paintMaskRes: 256,
    instanceMultiplier: 0.25,
    particlesEnabled: false,
    physicsHz: 30,
  },
  medium: {
    tier: 'medium',
    dprCap: 1.5,
    resolutionScale: 0.85,
    shadows: 'pcf-1024',
    postProcessing: 'outline',
    paintMaskRes: 512,
    instanceMultiplier: 0.5,
    particlesEnabled: true,
    physicsHz: 60,
  },
  high: {
    tier: 'high',
    dprCap: 2.0,
    resolutionScale: 1.0,
    shadows: 'pcf-2048',
    postProcessing: 'outline-bloom',
    paintMaskRes: 1024,
    instanceMultiplier: 1.0,
    particlesEnabled: true,
    physicsHz: 60,
  },
  ultra: {
    tier: 'ultra',
    dprCap: 2.0,
    resolutionScale: 1.0,
    shadows: 'pcf-4096',
    postProcessing: 'full-ao',
    paintMaskRes: 2048,
    instanceMultiplier: 1.5,
    particlesEnabled: true,
    physicsHz: 60,
  },
};

export interface EnvironmentCapabilities {
  webglSupported: boolean;
  saveData: boolean;
  prefersReducedMotion: boolean;
  deviceMemoryGb?: number;
  hardwareConcurrency?: number;
}

export interface AdaptiveQualitySnapshot {
  setting: QualityTierSetting;
  resolvedTier: ResolvedQualityTier;
  userOverride: boolean;
  fps: number;
  avgFrameMs: number;
  resolutionScale: number;
  dprCap: number;
  effectsLevel: 0 | 1 | 2 | 3; // 0=none, 1=outline, 2=outline+bloom, 3=full-ao
  instanceMultiplier: number;
  bootComplete: boolean;
  preset: QualityPreset;
}

const TIER_ORDER: ResolvedQualityTier[] = ['off', 'low', 'medium', 'high', 'ultra'];

export function detectEnvironmentCapabilities(): EnvironmentCapabilities {
  if (typeof window === 'undefined') {
    return {
      webglSupported: false,
      saveData: false,
      prefersReducedMotion: false,
    };
  }

  let webglSupported = false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl');
    webglSupported = Boolean(gl);
  } catch {
    webglSupported = false;
  }

  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean };
    deviceMemory?: number;
  };

  const saveData = Boolean(nav.connection?.saveData);
  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return {
    webglSupported,
    saveData,
    prefersReducedMotion,
    deviceMemoryGb: nav.deviceMemory,
    hardwareConcurrency: navigator.hardwareConcurrency,
  };
}

export class AdaptiveQualityManager {
  // Zero-alloc fixed ring buffer for rolling frame times (ms)
  private readonly bufferSize: number;
  private readonly frameTimes: Float32Array;
  private writeIndex = 0;
  private sampleCount = 0;
  private frameSum = 0;

  // Boot benchmark state (60 frames)
  private readonly bootTargetFrames = 60;
  private bootFramesRecorded = 0;
  private bootFrameSum = 0;
  private bootComplete = false;

  // Hysteresis counters (consecutive evaluation windows)
  private sustainedSlowWindows = 0;
  private sustainedFastWindows = 0;
  private framesSinceEval = 0;
  private readonly evalIntervalFrames = 30;
  private readonly downgradeWindowsRequired = 3; // ~1.5s sustained drops
  private readonly upgradeWindowsRequired = 8; // ~4s cautious sustained headroom

  // Active state
  private setting: QualityTierSetting = 'auto';
  private resolvedTier: ResolvedQualityTier = 'high';
  private userOverride = false;
  private resolutionScale = 1.0;
  private effectsLevel: 0 | 1 | 2 | 3 = 2;
  private instanceMultiplier = 1.0;
  private capabilities: EnvironmentCapabilities;

  constructor(capabilities?: EnvironmentCapabilities, bufferSize = 60) {
    this.bufferSize = bufferSize;
    this.frameTimes = new Float32Array(bufferSize);
    this.capabilities = capabilities ?? {
      webglSupported: true,
      saveData: false,
      prefersReducedMotion: false,
    };

    this.applyInitialHeuristics();
  }

  private applyInitialHeuristics(): void {
    if (!this.capabilities.webglSupported) {
      this.setResolvedTierInternal('off');
      this.bootComplete = true;
      return;
    }

    if (this.capabilities.saveData) {
      this.setResolvedTierInternal('low');
      return;
    }

    if (this.capabilities.prefersReducedMotion) {
      this.setResolvedTierInternal('medium');
      return;
    }

    const lowMem =
      typeof this.capabilities.deviceMemoryGb === 'number' &&
      this.capabilities.deviceMemoryGb <= 4;
    const lowCores =
      typeof this.capabilities.hardwareConcurrency === 'number' &&
      this.capabilities.hardwareConcurrency <= 4;

    if (lowMem || lowCores) {
      this.setResolvedTierInternal('medium');
    } else {
      this.setResolvedTierInternal('high');
    }
  }

  private setResolvedTierInternal(tier: ResolvedQualityTier): void {
    this.resolvedTier = tier;
    const preset = QUALITY_PRESETS[tier];
    this.resolutionScale = preset.resolutionScale;
    this.instanceMultiplier = preset.instanceMultiplier;
    this.effectsLevel =
      tier === 'ultra'
        ? 3
        : tier === 'high'
          ? 2
          : tier === 'medium'
            ? 1
            : 0;
  }

  /**
   * User manual selection ALWAYS overrides automatic adaptation.
   */
  public setUserSetting(setting: QualityTierSetting): AdaptiveQualitySnapshot {
    this.setting = setting;
    if (setting === 'auto') {
      this.userOverride = false;
      this.sustainedSlowWindows = 0;
      this.sustainedFastWindows = 0;
      if (!this.capabilities.webglSupported) {
        this.setResolvedTierInternal('off');
      }
    } else {
      this.userOverride = true;
      this.bootComplete = true;
      const effectiveTier =
        !this.capabilities.webglSupported && setting !== 'off' ? 'off' : setting;
      this.setResolvedTierInternal(effectiveTier);
    }
    return this.getSnapshot();
  }

  /**
   * Push a single frame delta in milliseconds. Zero heap allocations.
   */
  public recordFrame(deltaMs: number): void {
    // Clamp absurd spikes (e.g., tab switch resume)
    const clamped = deltaMs < 1 ? 1 : deltaMs > 250 ? 250 : deltaMs;

    // Rolling ring buffer update (O(1), zero alloc)
    if (this.sampleCount === this.bufferSize) {
      this.frameSum -= this.frameTimes[this.writeIndex] ?? 0;
    } else {
      this.sampleCount += 1;
    }
    this.frameTimes[this.writeIndex] = clamped;
    this.frameSum += clamped;
    this.writeIndex = (this.writeIndex + 1) % this.bufferSize;

    // If user overrode or WebGL is off, still track FPS telemetry without changing tier
    if (this.userOverride || !this.capabilities.webglSupported || this.resolvedTier === 'off') {
      return;
    }

    // Boot 60-frame benchmark phase
    if (!this.bootComplete) {
      this.bootFramesRecorded += 1;
      this.bootFrameSum += clamped;
      if (this.bootFramesRecorded >= this.bootTargetFrames) {
        this.finalizeBootBenchmark();
      }
      return;
    }

    // Steady-state rolling evaluation with hysteresis
    this.framesSinceEval += 1;
    if (this.framesSinceEval >= this.evalIntervalFrames) {
      this.framesSinceEval = 0;
      this.evaluateSteadyState();
    }
  }

  private finalizeBootBenchmark(): void {
    this.bootComplete = true;
    const avgMs = this.bootFrameSum / Math.max(1, this.bootFramesRecorded);

    if (this.capabilities.saveData) {
      this.setResolvedTierInternal('low');
      return;
    }

    // Tier selection thresholds:
    // <= 13ms (~77+ fps) -> ultra (unless reduced motion)
    // <= 19ms (~53+ fps) -> high
    // <= 28ms (~35+ fps) -> medium
    // > 28ms -> low
    if (avgMs <= 13 && !this.capabilities.prefersReducedMotion) {
      this.setResolvedTierInternal('ultra');
    } else if (avgMs <= 19) {
      this.setResolvedTierInternal('high');
    } else if (avgMs <= 28) {
      this.setResolvedTierInternal('medium');
    } else {
      this.setResolvedTierInternal('low');
    }
  }

  private evaluateSteadyState(): void {
    const avgMs = this.getAverageFrameMs();

    // Downgrade trigger: > 22ms (< ~45 fps)
    // Upgrade trigger: < 14.5ms (> ~69 fps)
    if (avgMs > 22) {
      this.sustainedSlowWindows += 1;
      this.sustainedFastWindows = 0;

      if (this.sustainedSlowWindows >= this.downgradeWindowsRequired) {
        this.sustainedSlowWindows = 0;
        this.stepDownOrdered();
      }
    } else if (avgMs < 14.5 && !this.capabilities.saveData) {
      this.sustainedFastWindows += 1;
      this.sustainedSlowWindows = 0;

      if (this.sustainedFastWindows >= this.upgradeWindowsRequired) {
        this.sustainedFastWindows = 0;
        this.stepUpCautiously();
      }
    } else {
      // Deadband (14.5ms – 22ms): stable, decay counters
      this.sustainedSlowWindows = 0;
      this.sustainedFastWindows = 0;
    }
  }

  /**
   * Ordered degradation (§9.4 / DESIGN.md §6):
   * 1. resolutionScale (1.0 -> 0.85 -> 0.70)
   * 2. effectsLevel (3 -> 2 -> 1 -> 0)
   * 3. instanceMultiplier / full tier step-down
   */
  private stepDownOrdered(): void {
    if (this.resolutionScale > 0.86) {
      this.resolutionScale = 0.85;
      return;
    }
    if (this.resolutionScale > 0.71) {
      this.resolutionScale = 0.7;
      return;
    }
    if (this.effectsLevel > 0) {
      this.effectsLevel = (this.effectsLevel - 1) as 0 | 1 | 2 | 3;
      return;
    }

    const currentIdx = TIER_ORDER.indexOf(this.resolvedTier);
    if (currentIdx > 1) {
      // Never auto-drop below 'low' unless context lost
      const nextTier = TIER_ORDER[currentIdx - 1] ?? 'low';
      this.setResolvedTierInternal(nextTier);
    } else if (this.instanceMultiplier > 0.25) {
      this.instanceMultiplier = 0.25;
    }
  }

  private stepUpCautiously(): void {
    const preset = QUALITY_PRESETS[this.resolvedTier];

    // First restore resolutionScale within current tier
    if (this.resolutionScale < preset.resolutionScale - 0.01) {
      this.resolutionScale = Math.min(preset.resolutionScale, Number((this.resolutionScale + 0.15).toFixed(2)));
      return;
    }

    // Then promote tier by at most 1 step
    const currentIdx = TIER_ORDER.indexOf(this.resolvedTier);
    const maxIdx = this.capabilities.prefersReducedMotion ? 3 : 4; // cap at high if reduced motion
    if (currentIdx > 0 && currentIdx < maxIdx) {
      const nextTier = TIER_ORDER[currentIdx + 1];
      if (nextTier) {
        this.setResolvedTierInternal(nextTier);
      }
    }
  }

  public getAverageFrameMs(): number {
    if (this.sampleCount === 0) return 16.67;
    return this.frameSum / this.sampleCount;
  }

  public getFps(): number {
    const avg = this.getAverageFrameMs();
    return Math.round(1000 / Math.max(1, avg));
  }

  public getSnapshot(): AdaptiveQualitySnapshot {
    const preset = QUALITY_PRESETS[this.resolvedTier];
    return {
      setting: this.setting,
      resolvedTier: this.resolvedTier,
      userOverride: this.userOverride,
      fps: this.getFps(),
      avgFrameMs: Number(this.getAverageFrameMs().toFixed(2)),
      resolutionScale: this.resolutionScale,
      dprCap: preset.dprCap,
      effectsLevel: this.effectsLevel,
      instanceMultiplier: this.instanceMultiplier,
      bootComplete: this.bootComplete,
      preset,
    };
  }
}
