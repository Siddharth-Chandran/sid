'use client';

import { usePlaytestStore, type MotionMode, type SoundSettings } from '@/lib/store';

export type UiTickKind = 'click' | 'hover' | 'snap' | 'toggle';
export type RumblePreset = 'tick' | 'paint' | 'achievement' | 'land' | 'portal';

interface WorldAudioProfile {
  rootHz: number;
  fifthHz: number;
  filterHz: number;
  detuneCents: number;
}

/**
 * Distinct harmonic roots & warm ambient hum timbres for each of the 8 worlds
 * plus neutral gray-box concrete baseline.
 */
const WORLD_AUDIO_PROFILES: Record<string, WorldAudioProfile> = {
  'thunder-warrior': { rootHz: 110.0, fifthHz: 164.81, filterHz: 320, detuneCents: 6 },
  'soccer-super-striker': { rootHz: 123.47, fifthHz: 185.0, filterHz: 360, detuneCents: 4 },
  'teli-x-pot': { rootHz: 130.81, fifthHz: 196.0, filterHz: 290, detuneCents: 8 },
  'root-in-love': { rootHz: 146.83, fifthHz: 220.0, filterHz: 340, detuneCents: 5 },
  'bone-voyage': { rootHz: 98.0, fifthHz: 146.83, filterHz: 260, detuneCents: 9 },
  'press-start-to-play': { rootHz: 164.81, fifthHz: 246.94, filterHz: 410, detuneCents: 3 },
  'top-of-tetris': { rootHz: 138.59, fifthHz: 207.65, filterHz: 330, detuneCents: 5 },
  'moon-is-cheese': { rootHz: 155.56, fifthHz: 233.08, filterHz: 300, detuneCents: 7 },
};

const NEUTRAL_AUDIO_PROFILE: WorldAudioProfile = {
  rootHz: 92.5,
  fifthHz: 138.59,
  filterHz: 240,
  detuneCents: 4,
};

interface DualRumbleActuator {
  playEffect?: (
    type: 'dual-rumble',
    params: {
      startDelay?: number;
      duration: number;
      weakMagnitude: number;
      strongMagnitude: number;
    }
  ) => Promise<string>;
}

const RUMBLE_PARAMS: Record<
  RumblePreset,
  { duration: number; strongMagnitude: number; weakMagnitude: number }
> = {
  tick: { duration: 24, strongMagnitude: 0.06, weakMagnitude: 0.14 },
  paint: { duration: 75, strongMagnitude: 0.16, weakMagnitude: 0.3 },
  achievement: { duration: 120, strongMagnitude: 0.3, weakMagnitude: 0.42 },
  land: { duration: 64, strongMagnitude: 0.28, weakMagnitude: 0.14 },
  portal: { duration: 95, strongMagnitude: 0.2, weakMagnitude: 0.24 },
};

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

class PlaytestSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private uiGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;

  // Per-world subtle ambient hum bed nodes
  private ambientOscA: OscillatorNode | null = null;
  private ambientOscB: OscillatorNode | null = null;
  private ambientLfo: OscillatorNode | null = null;
  private ambientLfoGain: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientBedGain: GainNode | null = null;
  private ambientStarted = false;

  // Cached runtime settings
  private settings: SoundSettings = {
    enabled: false,
    muted: true,
    master: 0.7,
    music: 0.45,
    ui: 0.75,
    haptics: true,
  };
  private motionMode: MotionMode = 'normal';
  private activeWorldSlug: string | null = null;
  private readingDampen = false;
  private isDocumentHidden = false;
  private lastUiTickMs = 0;

  private isAudible(): boolean {
    return (
      this.settings.enabled &&
      !this.settings.muted &&
      !this.isDocumentHidden &&
      this.settings.master > 0.001
    );
  }

  private getAudioContextConstructor(): (new () => AudioContext) | null {
    if (typeof window === 'undefined') return null;
    const win = window as Window & {
      webkitAudioContext?: new () => AudioContext;
    };
    return window.AudioContext ?? win.webkitAudioContext ?? null;
  }

  /**
   * Lazily initializes Web Audio graph. Only call after an explicit user gesture
   * or when the user has enabled/unmuted audio.
   */
  public unlock(): boolean {
    if (typeof window === 'undefined') return false;

    if (!this.ctx) {
      const Ctor = this.getAudioContextConstructor();
      if (!Ctor) return false;

      try {
        const ctx = new Ctor();
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -16;
        compressor.knee.value = 18;
        compressor.ratio.value = 4;
        compressor.attack.value = 0.005;
        compressor.release.value = 0.12;

        const masterGain = ctx.createGain();
        const musicGain = ctx.createGain();
        const uiGain = ctx.createGain();

        masterGain.gain.value = 0;
        musicGain.gain.value = 0;
        uiGain.gain.value = 0;

        musicGain.connect(masterGain);
        uiGain.connect(masterGain);
        masterGain.connect(compressor);
        compressor.connect(ctx.destination);

        this.ctx = ctx;
        this.compressor = compressor;
        this.masterGain = masterGain;
        this.musicGain = musicGain;
        this.uiGain = uiGain;
      } catch {
        return false;
      }
    }

    if (this.ctx.state === 'suspended' && this.isAudible()) {
      void this.ctx.resume().catch(() => {});
    }

    this.ensureAmbientBed();
    this.applyGains();
    return true;
  }

  private ensureAmbientBed(): void {
    if (this.ambientStarted || !this.ctx || !this.musicGain) return;

    const ctx = this.ctx;
    const profile = this.getProfile(this.activeWorldSlug);

    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const bedGain = ctx.createGain();

    oscA.type = 'sine';
    oscA.frequency.value = profile.rootHz;

    oscB.type = 'triangle';
    oscB.frequency.value = profile.fifthHz;
    oscB.detune.value = profile.detuneCents;

    filter.type = 'lowpass';
    filter.frequency.value = profile.filterHz;
    filter.Q.value = 0.8;

    lfo.type = 'sine';
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 35;

    // Quiet, non-fatiguing studio ambient hum ceiling
    bedGain.gain.value = 0.055;

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(bedGain);
    bedGain.connect(this.musicGain);

    oscA.start();
    oscB.start();
    lfo.start();

    this.ambientOscA = oscA;
    this.ambientOscB = oscB;
    this.ambientLfo = lfo;
    this.ambientLfoGain = lfoGain;
    this.ambientFilter = filter;
    this.ambientBedGain = bedGain;
    this.ambientStarted = true;
  }

  private getProfile(slug: string | null): WorldAudioProfile {
    if (!slug) return NEUTRAL_AUDIO_PROFILE;
    return WORLD_AUDIO_PROFILES[slug] ?? NEUTRAL_AUDIO_PROFILE;
  }

  private applyGains(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.uiGain) return;

    const now = this.ctx.currentTime;
    const audible = this.isAudible();
    const calmFactor = this.motionMode === 'calm' ? 0.58 : 1.0;
    const readingFactor = this.readingDampen ? 0.35 : 1.0;

    const targetMaster = audible ? clamp01(this.settings.master) * calmFactor : 0;
    const targetMusic = audible
      ? clamp01(this.settings.music) * readingFactor * (this.motionMode === 'calm' ? 0.6 : 1.0)
      : 0;
    const targetUi = audible ? clamp01(this.settings.ui) : 0;

    this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.045);
    this.musicGain.gain.setTargetAtTime(targetMusic, now, 0.18);
    this.uiGain.gain.setTargetAtTime(targetUi, now, 0.03);

    if (this.ambientLfoGain) {
      // Calm mode stills the slow LFO wobble on the ambient hum
      this.ambientLfoGain.gain.setTargetAtTime(
        this.motionMode === 'calm' ? 4 : 35,
        now,
        0.2
      );
    }

    if (!audible && this.ctx.state === 'running') {
      // Suspend shortly after ramp-down to zero CPU
      window.setTimeout(() => {
        if (!this.isAudible() && this.ctx && this.ctx.state === 'running') {
          void this.ctx.suspend().catch(() => {});
        }
      }, 220);
    } else if (audible && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  public syncSettings(settings: SoundSettings, motionMode: MotionMode): void {
    const wasAudible = this.isAudible();
    this.settings = { ...settings };
    this.motionMode = motionMode;

    if (this.isAudible()) {
      this.unlock();
      if (!wasAudible) {
        this.playUiTick('toggle');
      }
    } else {
      this.applyGains();
    }
  }

  public setDocumentHidden(hidden: boolean): void {
    this.isDocumentHidden = hidden;
    this.applyGains();
  }

  /**
   * Crossfade the subtle per-world ambient hum as the visitor approaches
   * any of the 8 project zones or enters a case study reading view.
   */
  public setAmbientWorld(worldSlug: string | null, readingDampen = false): void {
    const slugChanged = this.activeWorldSlug !== worldSlug;
    const dampenChanged = this.readingDampen !== readingDampen;
    this.activeWorldSlug = worldSlug;
    this.readingDampen = readingDampen;

    if (!this.ctx || !this.ambientStarted) return;

    if (dampenChanged) {
      this.applyGains();
    }

    if (slugChanged && this.ambientOscA && this.ambientOscB && this.ambientFilter) {
      const now = this.ctx.currentTime;
      const profile = this.getProfile(worldSlug);
      const calmCutoffScale = this.motionMode === 'calm' ? 0.72 : 1.0;

      this.ambientOscA.frequency.setTargetAtTime(profile.rootHz, now, 0.45);
      this.ambientOscB.frequency.setTargetAtTime(profile.fifthHz, now, 0.45);
      this.ambientOscB.detune.setTargetAtTime(profile.detuneCents, now, 0.45);
      this.ambientFilter.frequency.setTargetAtTime(
        profile.filterHz * calmCutoffScale,
        now,
        0.45
      );
    }
  }

  /**
   * Tactile procedural UI tick — drafting ruler detent / keycap click.
   */
  public playUiTick(kind: UiTickKind = 'click'): void {
    if (!this.isAudible()) return;
    if (!this.ctx || !this.uiGain) {
      if (!this.unlock() || !this.ctx || !this.uiGain) return;
    }

    const nowMs = performance.now();
    if (nowMs - this.lastUiTickMs < 24) return;
    this.lastUiTickMs = nowMs;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const isCalm = this.motionMode === 'calm';

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    let startHz = 920;
    let endHz = 440;
    let duration = 0.032;
    let peak = 0.12;

    if (kind === 'hover') {
      startHz = 1180;
      endHz = 860;
      duration = 0.018;
      peak = 0.055;
    } else if (kind === 'snap') {
      startHz = 680;
      endHz = 1040;
      duration = 0.042;
      peak = 0.13;
    } else if (kind === 'toggle') {
      startHz = 520;
      endHz = 780;
      duration = 0.055;
      peak = 0.14;
    }

    if (isCalm) {
      startHz *= 0.78;
      endHz *= 0.78;
      duration *= 1.45;
      peak *= 0.65;
    }

    osc.type = isCalm ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(60, endHz), now + duration);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isCalm ? 1200 : 2800, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + (isCalm ? 0.008 : 0.003));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.uiGain);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  /**
   * Paint-reveal harmonic chime tuned to the touched project world.
   */
  public playPaintReveal(worldSlug?: string): void {
    this.triggerRumble('paint');
    if (!this.isAudible()) return;
    if (!this.ctx || !this.uiGain) {
      if (!this.unlock() || !this.ctx || !this.uiGain) return;
    }

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const isCalm = this.motionMode === 'calm';
    const profile = this.getProfile(worldSlug ?? this.activeWorldSlug);
    const baseHz = profile.rootHz * 4; // bring into melodic mid-register

    const ratios = isCalm ? [1, 1.5] : [1, 1.25, 1.5, 2.0];
    ratios.forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      const onset = now + idx * (isCalm ? 0.055 : 0.032);
      const dur = isCalm ? 0.42 : 0.34;
      const peak = (isCalm ? 0.065 : 0.095) / (1 + idx * 0.32);

      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(baseHz * ratio, onset);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(isCalm ? 1100 : 2400, onset);
      filter.frequency.exponentialRampToValueAtTime(620, onset + dur);

      gain.gain.setValueAtTime(0.0001, onset);
      gain.gain.linearRampToValueAtTime(peak, onset + (isCalm ? 0.045 : 0.015));
      gain.gain.exponentialRampToValueAtTime(0.0001, onset + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.uiGain!);

      osc.start(onset);
      osc.stop(onset + dur + 0.02);
    });
  }

  /**
   * Warm 3-note rising achievement chord.
   */
  public playAchievementChord(): void {
    this.triggerRumble('achievement');
    if (!this.isAudible()) return;
    if (!this.ctx || !this.uiGain) {
      if (!this.unlock() || !this.ctx || !this.uiGain) return;
    }

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const isCalm = this.motionMode === 'calm';
    const notes = [587.33, 739.99, 880.0, 1174.66]; // D5, F#5, A5, D6

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      const onset = now + i * (isCalm ? 0.07 : 0.048);
      const dur = isCalm ? 0.5 : 0.42;
      const peak = isCalm ? 0.055 : 0.09;

      osc.type = i < 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, onset);

      gain.gain.setValueAtTime(0.0001, onset);
      gain.gain.linearRampToValueAtTime(peak, onset + (isCalm ? 0.04 : 0.014));
      gain.gain.exponentialRampToValueAtTime(0.0001, onset + dur);

      osc.connect(gain);
      gain.connect(this.uiGain!);

      osc.start(onset);
      osc.stop(onset + dur + 0.02);
    });
  }

  /**
   * Tactile concrete thud + calibration ping when Boot capsule lands on grid.
   */
  public playBootLanding(): void {
    this.triggerRumble('land');
    if (!this.isAudible()) return;
    if (!this.ctx || !this.uiGain) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const isCalm = this.motionMode === 'calm';

    // Low matte thud
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(128, now);
    thud.frequency.exponentialRampToValueAtTime(44, now + 0.14);
    thudGain.gain.setValueAtTime(0.0001, now);
    thudGain.gain.linearRampToValueAtTime(isCalm ? 0.09 : 0.16, now + 0.008);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    thud.connect(thudGain);
    thudGain.connect(this.uiGain);
    thud.start(now);
    thud.stop(now + 0.18);

    // Metric ping
    const ping = ctx.createOscillator();
    const pingGain = ctx.createGain();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(880, now + 0.03);
    pingGain.gain.setValueAtTime(0.0001, now + 0.03);
    pingGain.gain.linearRampToValueAtTime(isCalm ? 0.04 : 0.075, now + 0.045);
    pingGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    ping.connect(pingGain);
    pingGain.connect(this.uiGain);
    ping.start(now + 0.03);
    ping.stop(now + 0.3);
  }

  /**
   * Subtle resonant filter sweep during Portal route transition.
   */
  public playPortalWarp(): void {
    this.triggerRumble('portal');
    if (!this.isAudible()) return;
    if (!this.ctx || !this.uiGain) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const isCalm = this.motionMode === 'calm';
    const dur = isCalm ? 0.16 : 0.42;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isCalm ? 220 : 180, now);
    osc.frequency.exponentialRampToValueAtTime(isCalm ? 280 : 420, now + dur);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(isCalm ? 640 : 1600, now + dur);
    filter.Q.value = 1.6;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(isCalm ? 0.045 : 0.09, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.uiGain);

    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  /**
   * Gamepad dual-rumble helper. Automatically disabled in Calm Mode
   * or when `sound.haptics === false`.
   */
  public triggerRumble(preset: RumblePreset = 'tick'): void {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return;
    }
    if (!this.settings.haptics || this.motionMode === 'calm' || this.isDocumentHidden) {
      return;
    }

    const params = RUMBLE_PARAMS[preset];
    const pads = navigator.getGamepads();
    for (const pad of pads) {
      if (!pad) continue;
      const actuator = (pad as Gamepad & { vibrationActuator?: DualRumbleActuator })
        .vibrationActuator;
      if (actuator && typeof actuator.playEffect === 'function') {
        void actuator
          .playEffect('dual-rumble', {
            startDelay: 0,
            duration: params.duration,
            weakMagnitude: params.weakMagnitude,
            strongMagnitude: params.strongMagnitude,
          })
          .catch(() => {});
      }
    }
  }

  public dispose(): void {
    try {
      this.ambientOscA?.stop();
      this.ambientOscB?.stop();
      this.ambientLfo?.stop();
    } catch {
      // Oscillators may already be stopped
    }
    this.ambientOscA?.disconnect();
    this.ambientOscB?.disconnect();
    this.ambientLfo?.disconnect();
    this.ambientLfoGain?.disconnect();
    this.ambientFilter?.disconnect();
    this.ambientBedGain?.disconnect();
    this.uiGain?.disconnect();
    this.musicGain?.disconnect();
    this.masterGain?.disconnect();
    this.compressor?.disconnect();

    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close().catch(() => {});
    }

    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.uiGain = null;
    this.compressor = null;
    this.ambientOscA = null;
    this.ambientOscB = null;
    this.ambientLfo = null;
    this.ambientLfoGain = null;
    this.ambientFilter = null;
    this.ambientBedGain = null;
    this.ambientStarted = false;
  }
}

export const soundEngine = new PlaytestSoundEngine();

let storeBoundCount = 0;
let unbindStoreRef: (() => void) | null = null;

/**
 * Idempotent client binding connecting Zustand PlaytestStore sound settings,
 * achievement unlocks, painted world reveals, and document visibility to soundEngine.
 */
export function bindSoundEngineToStore(): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  storeBoundCount += 1;
  if (storeBoundCount === 1) {
    const initial = usePlaytestStore.getState();
    soundEngine.syncSettings(initial.sound, initial.motionMode);

    let prevPaintedCount = initial.telemetry.paintedWorlds.length;
    let prevUnlockedCount = initial.unlockedAchievements.length;

    const unsubStore = usePlaytestStore.subscribe((state, prevState) => {
      if (state.sound !== prevState.sound || state.motionMode !== prevState.motionMode) {
        soundEngine.syncSettings(state.sound, state.motionMode);
      }

      if (state.telemetry.paintedWorlds.length > prevPaintedCount) {
        const newestSlug =
          state.telemetry.paintedWorlds[state.telemetry.paintedWorlds.length - 1];
        prevPaintedCount = state.telemetry.paintedWorlds.length;
        soundEngine.playPaintReveal(newestSlug);
      } else {
        prevPaintedCount = state.telemetry.paintedWorlds.length;
      }

      if (state.unlockedAchievements.length > prevUnlockedCount) {
        prevUnlockedCount = state.unlockedAchievements.length;
        soundEngine.playAchievementChord();
      } else {
        prevUnlockedCount = state.unlockedAchievements.length;
      }
    });

    const onVisibility = () => {
      soundEngine.setDocumentHidden(document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibility);

    unbindStoreRef = () => {
      unsubStore();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }

  return () => {
    storeBoundCount = Math.max(0, storeBoundCount - 1);
    if (storeBoundCount === 0 && unbindStoreRef) {
      unbindStoreRef();
      unbindStoreRef = null;
    }
  };
}
