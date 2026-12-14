'use client';

import { Suspense, useEffect, type ReactNode } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { usePlaytestStore } from '@/lib/store';
import { createInputManager } from '@/lib/input/inputManager';
import { bindSoundEngineToStore } from '@/lib/audio/soundEngine';
import { useOverworldLenis } from '@/lib/motion/useOverworldLenis';
import { SkipLinks } from '@/components/chrome/SkipLinks';
import { PersistentHUD } from '@/components/chrome/PersistentHUD';
import { PauseMenu } from '@/components/chrome/PauseMenu';
import { FastTravelModal } from '@/components/chrome/FastTravelModal';
import { AchievementToastRegion } from '@/components/chrome/AchievementToastRegion';
import { Footer } from '@/components/chrome/Footer';
import { PersistentCanvasHost } from '@/components/canvas/PersistentCanvasHost';
import { getCopy } from '@/lib/content';

/**
 * Isolated leaf Suspense boundary for ?mode=fast query synchronization.
 * Keeping useSearchParams() strictly here prevents Next.js from bailing out
 * the entire AppShell + page tree to CSR.
 */
function QueryModeSync() {
  const searchParams = useSearchParams();
  const setMode = usePlaytestStore((s) => s.setMode);
  const unlockAchievement = usePlaytestStore((s) => s.unlockAchievement);

  useEffect(() => {
    const modeParam = searchParams.get('mode');
    if (modeParam === 'fast') {
      setMode('recruiter');
      unlockAchievement('skipped-the-tutorial');
    }
  }, [searchParams, setMode, unlockAchievement]);

  return null;
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const copy = getCopy();

  const mode = usePlaytestStore((s) => s.mode);
  const theme = usePlaytestStore((s) => s.theme);
  const motionMode = usePlaytestStore((s) => s.motionMode);
  const readableFont = usePlaytestStore((s) => s.readableFont);
  const highContrast = usePlaytestStore((s) => s.highContrast);
  const pauseOpen = usePlaytestStore((s) => s.pauseOpen);
  const fastTravelOpen = usePlaytestStore((s) => s.fastTravelOpen);

  const hydrateFromStorage = usePlaytestStore((s) => s.hydrateFromStorage);
  const setTheme = usePlaytestStore((s) => s.setTheme);
  const setInputDevice = usePlaytestStore((s) => s.setInputDevice);
  const setWorldCoords = usePlaytestStore((s) => s.setWorldCoords);
  const setPauseOpen = usePlaytestStore((s) => s.setPauseOpen);
  const setFastTravelOpen = usePlaytestStore((s) => s.setFastTravelOpen);
  const recordRouteVisit = usePlaytestStore((s) => s.recordRouteVisit);

  // Hydrate persisted settings & achievements once
  useEffect(() => {
    hydrateFromStorage();
  }, [hydrateFromStorage]);

  // Bind opt-in procedural Web Audio engine to Zustand store (strictly muted until explicit user toggle/gesture)
  useEffect(() => {
    return bindSoundEngineToStore();
  }, []);

  // Integrate Lenis smooth scroll strictly on Experience Mode Overworld (`/`)
  useOverworldLenis({
    pathname,
    mode,
    motionMode,
    disabled: pauseOpen || fastTravelOpen,
  });

  // Listen for system prefers-color-scheme changes in Recruiter mode
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const handleChange = (e: MediaQueryListEvent) => {
      if (usePlaytestStore.getState().mode === 'recruiter') {
        setTheme(e.matches ? 'light' : 'dark');
      }
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, [setTheme]);

  // Sync root HTML data attributes for CSS tokens
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-mode', mode);
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-motion', motionMode);
    root.setAttribute('data-readable', readableFont ? 'true' : 'false');
    root.setAttribute('data-contrast', highContrast ? 'high' : 'normal');
  }, [mode, theme, motionMode, readableFont, highContrast]);

  // Track local route visits
  useEffect(() => {
    if (pathname) {
      recordRouteVisit(pathname);
    }
  }, [pathname, recordRouteVisit]);

  // Global InputManager (keyboard, pointer, touch, gamepad)
  useEffect(() => {
    const cleanup = createInputManager({
      onDeviceChange: setInputDevice,
      onTogglePause: () => {
        const current = usePlaytestStore.getState().pauseOpen;
        setPauseOpen(!current, undefined, 'keyboard');
      },
      onOpenFastTravel: () => {
        const current = usePlaytestStore.getState().fastTravelOpen;
        setFastTravelOpen(!current, 'keyboard');
      },
      onPointerCoords: (clientX, clientY) => {
        // Map normalized viewport coordinates to blockout grid meters (-24m to +24m)
        const nx = (clientX / Math.max(1, window.innerWidth) - 0.5) * 48;
        const nz = (clientY / Math.max(1, window.innerHeight) - 0.5) * 32;
        setWorldCoords({ x: nx, y: 0, z: nz });
      },
    });
    return cleanup;
  }, [setInputDevice, setPauseOpen, setFastTravelOpen, setWorldCoords]);

  return (
    <>
      <Suspense fallback={null}>
        <QueryModeSync />
      </Suspense>
      <SkipLinks />
      <PersistentCanvasHost />
      <div className="app-shell">
        <PersistentHUD />
        <noscript>
          <div className="recruiter-banner" role="note">
            <div className="recruiter-banner-inner">
              <span className="mono" style={{ fontSize: 'var(--text-mono-xs)' }}>
                {copy.meta.noscriptNotice}
              </span>
              <a href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/?mode=fast`} className="btn btn-primary btn-sm">
                Open Recruiter Mode
              </a>
            </div>
          </div>
        </noscript>
        <main id="main-content" className="app-main" tabIndex={-1}>
          {children}
        </main>
        <Footer />
      </div>
      <PauseMenu />
      <FastTravelModal />
      <AchievementToastRegion />
    </>
  );
}
