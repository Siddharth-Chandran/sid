'use client';

import { useEffect } from 'react';
import type { AppMode, MotionMode } from '@/lib/store';

interface UseOverworldLenisOptions {
  pathname: string | null;
  mode: AppMode;
  motionMode: MotionMode;
  disabled?: boolean;
}

/**
 * Integrates Lenis smooth scroll strictly on the Experience Mode Overworld (`/`)
 * per DESIGN.md §5.3 & ADR-006:
 * - Dynamically imported so it NEVER bloats critical initial JS or `?mode=fast`.
 * - Strictly disabled on reading routes (`/work/*`, `/lab`, `/about`, `/art`, `/playing`, `/contact`),
 *   in Recruiter Mode, Reduced Motion (`prefers-reduced-motion: reduce`), Calm Mode, or when a modal is open.
 * - Keeps native touch scrolling (`syncTouch: false`) and keyboard scrolling completely intact.
 */
export function useOverworldLenis({
  pathname,
  mode,
  motionMode,
  disabled = false,
}: UseOverworldLenisOptions): void {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isOverworld = pathname === '/';
    const isExperience = mode === 'experience';
    const isFullMotion = motionMode === 'normal';

    if (!isOverworld || !isExperience || !isFullMotion || disabled) {
      return;
    }

    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    if (mq?.matches) {
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let lenisInstance: {
      raf: (time: number) => void;
      destroy: () => void;
      stop: () => void;
      start: () => void;
    } | null = null;

    const handleVisibility = () => {
      if (!lenisInstance) return;
      if (document.hidden) {
        lenisInstance.stop();
      } else {
        lenisInstance.start();
      }
    };

    const handleReducedChange = (e: MediaQueryListEvent) => {
      if (e.matches && lenisInstance) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        lenisInstance.destroy();
        lenisInstance = null;
      }
    };

    void import('lenis').then(({ default: Lenis }) => {
      if (cancelled || mq?.matches) return;

      const lenis = new Lenis({
        duration: 1.05,
        easing: (t: number) => 1 - Math.pow(1 - t, 4), // strong ease-out matching --ease-out-strong feel
        smoothWheel: true,
        syncTouch: false,
        touchMultiplier: 1,
        autoRaf: false,
      });

      lenisInstance = lenis;

      const tick = (time: number) => {
        if (cancelled || !lenisInstance) return;
        if (!document.hidden) {
          lenisInstance.raf(time);
        }
        rafId = window.requestAnimationFrame(tick);
      };

      rafId = window.requestAnimationFrame(tick);
      document.addEventListener('visibilitychange', handleVisibility);
      mq?.addEventListener('change', handleReducedChange);
    });

    return () => {
      cancelled = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      document.removeEventListener('visibilitychange', handleVisibility);
      mq?.removeEventListener('change', handleReducedChange);
      if (lenisInstance) {
        lenisInstance.destroy();
        lenisInstance = null;
      }
    };
  }, [pathname, mode, motionMode, disabled]);
}
