'use client';

import { useEffect, useRef, useState, type ComponentType } from 'react';
import { usePathname } from 'next/navigation';
import { usePlaytestStore } from '@/lib/store';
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
 * Phase 4 Extension Seam:
 * Phase 4 registers its R3F Overworld + Paint Reveal + Portal scene component here
 * without altering the host lifecycle, visibility pausing, or quality manager.
 */
let registeredSceneComponent: ComponentType<PersistentSceneProps> | null = null;

export function registerPersistentScene(
  component: ComponentType<PersistentSceneProps>
): void {
  registeredSceneComponent = component;
}

export function PersistentCanvasHost() {
  const pathname = usePathname();
  const mode = usePlaytestStore((s) => s.mode);
  const qualityTier = usePlaytestStore((s) => s.qualityTier);
  const resolvedTier = usePlaytestStore((s) => s.resolvedTier);
  const resolutionScale = usePlaytestStore((s) => s.resolutionScale);
  const dprCap = usePlaytestStore((s) => s.dprCap);
  const syncQualitySnapshot = usePlaytestStore((s) => s.syncQualitySnapshot);
  const setQualityTier = usePlaytestStore((s) => s.setQualityTier);

  const [isDocumentHidden, setIsDocumentHidden] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const managerRef = useRef<AdaptiveQualityManager | null>(null);
  const hostRef = useRef<HTMLDivElement>(null);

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

  // Lightweight 60-frame boot benchmark & rolling monitor when no R3F scene is mounted yet
  useEffect(() => {
    if (mode === 'recruiter' || resolvedTier === 'off' || isDocumentHidden) {
      return;
    }
    if (registeredSceneComponent) {
      // Phase 4 scene drives onFrameDelta directly from useFrame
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
  }, [mode, resolvedTier, isDocumentHidden, syncQualitySnapshot]);

  // Unmount completely in Recruiter Mode or Off tier
  if (mode === 'recruiter' || resolvedTier === 'off' || contextLost) {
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
          onFrameDelta={(deltaMs) => {
            const manager = managerRef.current;
            if (!manager) return;
            manager.recordFrame(deltaMs);
          }}
        />
      ) : null}
    </div>
  );
}
