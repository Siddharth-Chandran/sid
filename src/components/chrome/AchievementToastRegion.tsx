'use client';

import { useEffect } from 'react';
import { usePlaytestStore } from '@/lib/store';
import { TrophyIcon } from '@/components/icons';

/**
 * Polite ARIA live region for achievement toasts.
 * Never steals keyboard focus.
 */
export function AchievementToastRegion() {
  const toastQueue = usePlaytestStore((s) => s.toastQueue);
  const dismissToast = usePlaytestStore((s) => s.dismissToast);

  useEffect(() => {
    if (toastQueue.length === 0) return;
    const latest = toastQueue[0];
    if (!latest) return;
    const timer = window.setTimeout(() => {
      dismissToast(latest.id);
    }, 5200);
    return () => window.clearTimeout(timer);
  }, [toastQueue, dismissToast]);

  return (
    <div
      className="toast-region"
      role="status"
      aria-live="polite"
      aria-atomic="false"
      aria-label="Playtest achievements"
    >
      {toastQueue.map((toast) => (
        <div key={toast.id} className="toast-card">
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
            onClick={() => dismissToast(toast.id)}
            aria-label={`Dismiss ${toast.title}`}
            style={{ minWidth: 44, minHeight: 44, padding: 0 }}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
