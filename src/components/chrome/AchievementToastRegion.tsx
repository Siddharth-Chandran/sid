'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePlaytestStore } from '@/lib/store';
import { TrophyIcon } from '@/components/icons';

/**
 * Polite ARIA live region for achievement toasts.
 * Never steals keyboard focus. Uses interruptible CSS transitions
 * (zero @keyframes) with faster exit than entrance (180ms vs 260ms).
 */
export function AchievementToastRegion() {
  const toastQueue = usePlaytestStore((s) => s.toastQueue);
  const dismissToast = usePlaytestStore((s) => s.dismissToast);
  const motionMode = usePlaytestStore((s) => s.motionMode);
  const [exitingIds, setExitingIds] = useState<string[]>([]);
  const exitTimersRef = useRef<Map<string, number>>(new Map());

  const requestDismiss = useCallback(
    (id: string) => {
      if (exitTimersRef.current.has(id)) return;
      setExitingIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      const exitMs = motionMode === 'normal' ? 180 : 120;
      const timerId = window.setTimeout(() => {
        exitTimersRef.current.delete(id);
        setExitingIds((prev) => prev.filter((item) => item !== id));
        dismissToast(id);
      }, exitMs);
      exitTimersRef.current.set(id, timerId);
    },
    [dismissToast, motionMode]
  );

  useEffect(() => {
    const timers = exitTimersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  useEffect(() => {
    if (toastQueue.length === 0) return;
    const latest = toastQueue[0];
    if (!latest) return;
    const timer = window.setTimeout(() => {
      requestDismiss(latest.id);
    }, 5200);
    return () => window.clearTimeout(timer);
  }, [toastQueue, requestDismiss]);

  return (
    <div
      className="toast-region"
      role="status"
      aria-live="polite"
      aria-atomic="false"
      aria-label="Playtest achievements"
    >
      {toastQueue.map((toast) => {
        const isExiting = exitingIds.includes(toast.id);
        return (
          <div
            key={toast.id}
            className="toast-card"
            data-exiting={isExiting ? 'true' : 'false'}
          >
            <TrophyIcon
              size={20}
              style={{ color: 'var(--color-rare)', flexShrink: 0, marginTop: 2 }}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                className="mono"
                style={{
                  fontSize: 'var(--text-mono-xs)',
                  color: 'var(--color-rare)',
                  textTransform: 'uppercase',
                }}
              >
                Achievement unlocked
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 600,
                  fontSize: 'var(--text-ui-sm)',
                  color: 'var(--color-text-primary)',
                  marginTop: 2,
                }}
              >
                {toast.title}
              </div>
              <div
                style={{
                  fontSize: 'var(--text-mono-xs)',
                  color: 'var(--color-text-muted)',
                  marginTop: 2,
                }}
              >
                {toast.description}
              </div>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => requestDismiss(toast.id)}
              aria-label={`Dismiss ${toast.title}`}
              style={{ minWidth: 44, minHeight: 44, padding: 0 }}
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}
