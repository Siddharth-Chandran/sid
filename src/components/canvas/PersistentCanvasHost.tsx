'use client';

import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react';
import dynamic from 'next/dynamic';
import { usePathname, useSearchParams } from 'next/navigation';
import { usePlaytestStore } from '@/lib/store';
import { bindSoundEngineToStore } from '@/lib/audio/soundEngine';
import {
  AdaptiveQualityManager,
  detectEnvironmentCapabilities,
  type ResolvedQualityTier,
} from '@/lib/quality/adaptiveQualityManager';

export interface PersistentSceneProps {
  pathname: string;
  resolvedTier: ResolvedQualityTier;
  resolutionScale: number;
  dprCap: number;
  paused: boolean;
  onFrameDelta: (deltaMs: number) => void;
}

/**
 * Dynamically imported Phase 4 WebGL Scene (ssr: false).
 * Only rendered when `mode !== 'recruiter' && resolvedTier !== 'off'`,
 * keeping initial critical JS < 200 kB and guaranteeing ZERO WebGL in Recruiter Mode.
 */
const DynamicPlaytestScene = dynamic<PersistentSceneProps>(
  () => import('@/components/canvas/PlaytestScene').then((mod) => mod.PlaytestScene),
  { ssr: false, loading: () => null }
);

/**
 * Phase 4 Extension Seam:
 * Defaults cleanly to `DynamicPlaytestScene`, while allowing tests or custom
 * scene modules to override via `registerPersistentScene` without altering
 * lifecycle, visibility pausing, context-loss recovery, or AdaptiveQualityManager.
 */
let registeredSceneComponent: ComponentType<PersistentSceneProps> | null =
  DynamicPlaytestScene;

export function registerPersistentScene(
  component: ComponentType<PersistentSceneProps>
): void {
  registeredSceneComponent = component;
}

export function PersistentCanvasHost() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isFastUrlMode = searchParams.get('mode') === 'fast';

  const mode = usePlaytestStore((s) => s.mode);
  const qualityTier = usePlaytestStore((s) => s.qualityTier);
  const resolvedTier = usePlaytestStore((s) => s.resolvedTier);
  const resolutionScale = usePlaytestStore((s) => s.resolutionScale);
  const dprCap = usePlaytestStore((s) => s.dprCap);
  const syncQualitySnapshot = usePlaytestStore((s) => s.syncQualitySnapshot);
  const setQualityTier = usePlaytestStore((s) => s.setQualityTier);

  const [capabilitiesReady, setCapabilitiesReady] = useState(false);
  const [isDocumentHidden, setIsDocumentHidden] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const managerRef = useRef<AdaptiveQualityManager | null>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const frameSyncCounterRef = useRef(0);
  const sawRecruiterRef = useRef(false);

  if (mode === 'recruiter') {
    sawRecruiterRef.current = true;
  }
  const blockForInitialFastUrl = isFastUrlMode && !sawRecruiterRef.current;

  // Bind opt-in Web Audio engine to Zustand store once across all routes
  useEffect(() => {
    return bindSoundEngineToStore();
  }, []);

  // Initialize AdaptiveQualityManager once on mount
  useEffect(() => {
    const caps = detectEnvironmentCapabilities();
    const manager = new AdaptiveQualityManager(caps);
    managerRef.current = manager;
    const snap = manager.getSnapshot();
    syncQualitySnapshot({
      resolvedTier: snap.resolvedTier,
      fps: snap.fps,
      resolutionScale: snap.resolutionScale,
      dprCap: snap.dprCap,
      userOverride: snap.userOverride,
    });
    setCapabilitiesReady(true);
  }, [syncQualitySnapshot]);

  // Sync user qualityTier override into manager
  useEffect(() => {
    const manager = managerRef.current;
    if (!manager) return;
    const snap = manager.setUserSetting(qualityTier);
    syncQualitySnapshot({
      resolvedTier: snap.resolvedTier,
      fps: snap.fps,
      resolutionScale: snap.resolutionScale,
      dprCap: snap.dprCap,
      userOverride: snap.userOverride,
    });
  }, [qualityTier, syncQualitySnapshot]);

  // Pause immediately when tab is hidden
  useEffect(() => {
    const onVisibilityChange = () => {
      setIsDocumentHidden(document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  // WebGL context-loss recovery listener on any child canvas
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
      setQualityTier('off');
    };
    const onContextRestored = () => {
      setContextLost(false);
      setQualityTier('auto');
    };

    host.addEventListener('webglcontextlost', onContextLost, true);
    host.addEventListener('webglcontextrestored', onContextRestored, true);
    return () => {
      host.removeEventListener('webglcontextlost', onContextLost, true);
      host.removeEventListener('webglcontextrestored', onContextRestored, true);
    };
  }, [setQualityTier]);

  // Lightweight fallback 60-frame benchmark ONLY if no scene component is registered
  useEffect(() => {
    if (
      !capabilitiesReady ||
      blockForInitialFastUrl ||
      mode === 'recruiter' ||
      resolvedTier === 'off' ||
      isDocumentHidden
    ) {
      return;
    }
    if (registeredSceneComponent) {
      // Active R3F scene drives onFrameDelta directly from useFrame
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let frameCounter = 0;

    const tick = (now: number) => {
      const delta = now - lastTime;
      lastTime = now;
      const manager = managerRef.current;
      if (manager) {
        manager.recordFrame(delta);
        frameCounter += 1;
        if (frameCounter % 30 === 0) {
          const snap = manager.getSnapshot();
          syncQualitySnapshot({
            resolvedTier: snap.resolvedTier,
            fps: snap.fps,
            resolutionScale: snap.resolutionScale,
            dprCap: snap.dprCap,
            userOverride: snap.userOverride,
          });
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    capabilitiesReady,
    blockForInitialFastUrl,
    mode,
    resolvedTier,
    isDocumentHidden,
    syncQualitySnapshot,
  ]);

  // Stable callback feeding real R3F frame deltas into AdaptiveQualityManager
  const handleFrameDelta = useCallback(
    (deltaMs: number) => {
      const manager = managerRef.current;
      if (!manager) return;
      manager.recordFrame(deltaMs);
      frameSyncCounterRef.current += 1;
      if (frameSyncCounterRef.current % 30 === 0) {
        const snap = manager.getSnapshot();
        syncQualitySnapshot({
          resolvedTier: snap.resolvedTier,
          fps: snap.fps,
          resolutionScale: snap.resolutionScale,
          dprCap: snap.dprCap,
          userOverride: snap.userOverride,
        });
      }
    },
    [syncQualitySnapshot]
  );

  // Unmount completely (and skip dynamic PlaytestScene import) in Recruiter Mode, ?mode=fast, Off tier, or pre-init
  if (
    !capabilitiesReady ||
    blockForInitialFastUrl ||
    mode === 'recruiter' ||
    resolvedTier === 'off' ||
    contextLost
  ) {
    return null;
  }

  const SceneComponent = registeredSceneComponent;
  const isOverworld = pathname === '/';

  return (
    <div
      ref={hostRef}
      className="persistent-canvas-host"
      aria-hidden="true"
      data-tier={resolvedTier}
      data-interactive={isOverworld && Boolean(SceneComponent) ? 'true' : 'false'}
    >
      {SceneComponent ? (
        <SceneComponent
          pathname={pathname}
          resolvedTier={resolvedTier}
          resolutionScale={resolutionScale}
          dprCap={dprCap}
          paused={isDocumentHidden}
          onFrameDelta={handleFrameDelta}
        />
      ) : null}
    </div>
  );
}
