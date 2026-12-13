'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { usePlaytestStore } from '@/lib/store';
import {
  CrosshairIcon,
  FastTravelIcon,
  InputGlyph,
  PauseIcon,
} from '@/components/icons';

const NAV_ITEMS = [
  { href: '/', label: 'Overworld' },
  { href: '/work', label: 'Work' },
  { href: '/lab', label: 'Lab' },
  { href: '/about', label: 'Save File' },
  { href: '/art', label: 'Art' },
  { href: '/playing', label: 'Playing' },
  { href: '/contact', label: 'Contact' },
];

export function PersistentHUD() {
  const pathname = usePathname();
  const router = useRouter();
  const mode = usePlaytestStore((s) => s.mode);
  const setMode = usePlaytestStore((s) => s.setMode);
  const resolvedTier = usePlaytestStore((s) => s.resolvedTier);
  const fps = usePlaytestStore((s) => s.fps);
  const worldCoords = usePlaytestStore((s) => s.worldCoords);
  const inputDevice = usePlaytestStore((s) => s.inputDevice);
  const setPauseOpen = usePlaytestStore((s) => s.setPauseOpen);
  const setFastTravelOpen = usePlaytestStore((s) => s.setFastTravelOpen);
  const unlockAchievement = usePlaytestStore((s) => s.unlockAchievement);

  const toggleRecruiterMode = () => {
    if (mode === 'recruiter') {
      setMode('experience');
      if (pathname === '/') {
        router.replace('/');
      }
    } else {
      setMode('recruiter');
      unlockAchievement('skipped-the-tutorial');
      if (pathname === '/') {
        router.replace('/?mode=fast');
      }
    }
  };

  return (
    <header className="hud-bar" role="banner">
      <div className="hud-group">
        <Link
          href={mode === 'recruiter' ? '/?mode=fast' : '/'}
          className="btn btn-ghost btn-sm"
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 700,
            fontSize: '0.95rem',
            color: 'var(--color-text-primary)',
            paddingInline: 'var(--space-2)',
          }}
        >
          KARTHIC
        </Link>

        <nav className="hud-nav-links" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="hud-link"
                aria-current={active ? 'page' : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="hud-group">
        <div className="hud-coords" aria-hidden="true">
          <CrosshairIcon size={16} style={{ color: 'var(--color-accent)' }} />
          <span>
            X:{worldCoords.x.toFixed(1)} Y:{worldCoords.y.toFixed(1)} Z:{worldCoords.z.toFixed(1)}
          </span>
          <span className="badge" style={{ marginLeft: 4 }}>
            {mode === 'recruiter' ? 'OFF' : `${resolvedTier.toUpperCase()} · ${fps}FPS`}
          </span>
        </div>

        <button
          type="button"
          className="btn btn-sm"
          onClick={toggleRecruiterMode}
          aria-pressed={mode === 'recruiter'}
          title="Toggle Recruiter mode (zero WebGL, instant high-contrast HTML)"
        >
          {mode === 'recruiter' ? '3D Mode' : 'Recruiter Mode'}
        </button>

        <button
          type="button"
          className="btn btn-sm"
          onClick={() => setFastTravelOpen(true)}
          aria-label="Open Fast Travel (shortcut / or Ctrl+K)"
        >
          <FastTravelIcon size={16} />
          <span className="mono">/</span>
        </button>

        <button
          type="button"
          className="btn btn-sm"
          onClick={() => setPauseOpen(true)}
          aria-label="Open Pause Menu (shortcut Esc)"
        >
          <PauseIcon size={16} />
          <InputGlyph device={inputDevice} size={16} />
          <span className="mono">ESC</span>
        </button>
      </div>
    </header>
  );
}
