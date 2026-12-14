'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePlaytestStore, type PauseTabId } from '@/lib/store';
import type { QualityTierSetting } from '@/lib/quality/adaptiveQualityManager';
import { getAllProjects, getCopy, getProfile } from '@/lib/content';
import { NeedsNote } from '@/components/chrome/NeedsNote';

const QUALITY_OPTIONS: QualityTierSetting[] = [
  'auto',
  'ultra',
  'high',
  'medium',
  'low',
  'off',
];

export function PauseMenu() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const copy = getCopy();
  const profile = getProfile();
  const projects = getAllProjects();

  const pauseOpen = usePlaytestStore((s) => s.pauseOpen);
  const pauseTab = usePlaytestStore((s) => s.pauseTab);
  const modalTrigger = usePlaytestStore((s) => s.modalTrigger);
  const setPauseOpen = usePlaytestStore((s) => s.setPauseOpen);
  const setPauseTab = usePlaytestStore((s) => s.setPauseTab);

  const mode = usePlaytestStore((s) => s.mode);
  const setMode = usePlaytestStore((s) => s.setMode);
  const theme = usePlaytestStore((s) => s.theme);
  const setTheme = usePlaytestStore((s) => s.setTheme);
  const qualityTier = usePlaytestStore((s) => s.qualityTier);
  const resolvedTier = usePlaytestStore((s) => s.resolvedTier);
  const fps = usePlaytestStore((s) => s.fps);
  const resolutionScale = usePlaytestStore((s) => s.resolutionScale);
  const setQualityTier = usePlaytestStore((s) => s.setQualityTier);

  const motionMode = usePlaytestStore((s) => s.motionMode);
  const setMotionMode = usePlaytestStore((s) => s.setMotionMode);
  const screenShake = usePlaytestStore((s) => s.screenShake);
  const setScreenShake = usePlaytestStore((s) => s.setScreenShake);

  const readableFont = usePlaytestStore((s) => s.readableFont);
  const setReadableFont = usePlaytestStore((s) => s.setReadableFont);
  const highContrast = usePlaytestStore((s) => s.highContrast);
  const setHighContrast = usePlaytestStore((s) => s.setHighContrast);

  const sound = usePlaytestStore((s) => s.sound);
  const updateSound = usePlaytestStore((s) => s.updateSound);
  const inputDevice = usePlaytestStore((s) => s.inputDevice);
  const unlockAchievement = usePlaytestStore((s) => s.unlockAchievement);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (pauseOpen && !dialog.open) {
      dialog.showModal();
    } else if (!pauseOpen && dialog.open) {
      dialog.close();
    }
  }, [pauseOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      if (usePlaytestStore.getState().pauseOpen) {
        setPauseOpen(false);
      }
    };

    // Light-dismiss pointer-position fallback for browsers without closedby="any"
    const handleClick = (e: MouseEvent) => {
      if ('closedBy' in HTMLDialogElement.prototype) return;
      const rect = dialog.getBoundingClientRect();
      const outside =
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom;
      if (outside) {
        dialog.close();
      }
    };

    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('click', handleClick);
    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('click', handleClick);
    };
  }, [setPauseOpen]);

  const navigateAndClose = (href: string, isSequenceBreak = false) => {
    setPauseOpen(false);
    if (isSequenceBreak) {
      unlockAchievement('sequence-break');
    }
    router.push(href);
  };

  return (
    <dialog
      ref={dialogRef}
      className="playtest-dialog"
      data-trigger={modalTrigger}
      aria-labelledby="pause-menu-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {pauseOpen ? (
        <>
          <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 'var(--space-4) var(--space-6)',
          borderBottom: '1px solid var(--color-border-hairline)',
        }}
      >
        <div>
          <span
            className="mono"
            style={{
              fontSize: 'var(--text-mono-xs)',
              color: 'var(--color-accent)',
              textTransform: 'uppercase',
            }}
          >
            SYSTEM // PAUSE
          </span>
          <h1
            id="pause-menu-title"
            style={{ fontSize: 'var(--text-heading-md)', marginTop: 2 }}
          >
            {copy.pauseMenu.title}
          </h1>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setPauseOpen(false)}
          autoFocus
        >
          {copy.pauseMenu.resumeLabel}
        </button>
      </div>

      {/* 7-tab selector */}
      <div
        role="tablist"
        aria-label="Pause Menu sections"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 'var(--space-1)',
          padding: 'var(--space-3) var(--space-6)',
          borderBottom: '1px solid var(--color-border-hairline)',
          backgroundColor: 'var(--color-bg-elevated)',
        }}
      >
        {copy.pauseMenu.tabs.map((tab) => {
          const active = pauseTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`btn btn-sm ${active ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setPauseTab(tab.id as PauseTabId)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div
        role="tabpanel"
        style={{
          padding: 'var(--space-6)',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-6)',
        }}
      >
        {pauseTab === 'graphics' && (
          <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div>
              <h2 style={{ fontSize: 'var(--text-heading-sm)' }}>Graphics & Quality Tier</h2>
              <p style={{ color: 'var(--color-text-muted)', marginTop: 4 }}>
                Adaptive Quality monitors rolling frame times. Manual selection always overrides Auto.
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
              {QUALITY_OPTIONS.map((tier) => (
                <button
                  key={tier}
                  type="button"
                  className={`btn btn-sm ${qualityTier === tier ? 'btn-primary' : ''}`}
                  aria-pressed={qualityTier === tier}
                  onClick={() => setQualityTier(tier)}
                >
                  {tier.toUpperCase()}
                </button>
              ))}
            </div>
            <div
              className="bracket-frame"
              style={{
                padding: 'var(--space-4)',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                gap: 'var(--space-3)',
              }}
            >
              <div>
                <div className="field-label">Active Tier</div>
                <div className="mono" style={{ color: 'var(--color-accent)' }}>
                  {mode === 'recruiter' ? 'OFF (RECRUITER)' : resolvedTier.toUpperCase()}
                </div>
              </div>
              <div>
                <div className="field-label">Rolling FPS</div>
                <div className="mono">{fps} FPS</div>
              </div>
              <div>
                <div className="field-label">Render Scale</div>
                <div className="mono">{Math.round(resolutionScale * 100)}%</div>
              </div>
            </div>
          </section>
        )}

        {pauseTab === 'sound' && (
          <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div>
              <h2 style={{ fontSize: 'var(--text-heading-sm)' }}>Sound & Haptics</h2>
              <p style={{ color: 'var(--color-text-muted)', marginTop: 4 }}>
                Muted by default until you opt in. Procedural Web Audio UI clicks and per-world ambience.
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
              <button
                type="button"
                className={`btn btn-sm ${!sound.muted ? 'btn-primary' : ''}`}
                aria-pressed={!sound.muted}
                onClick={() =>
                  updateSound({ enabled: true, muted: !sound.muted })
                }
              >
                {sound.muted ? 'Unmute Audio (Opt-in)' : 'Audio Enabled (Mute)'}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${sound.haptics ? 'btn-primary' : ''}`}
                aria-pressed={sound.haptics}
                disabled={motionMode === 'calm'}
                onClick={() => updateSound({ haptics: !sound.haptics })}
              >
                Gamepad Rumble: {sound.haptics ? 'ON' : 'OFF'}
              </button>
            </div>

            <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
              {(
                [
                  { key: 'master', label: 'Master Volume', value: sound.master },
                  { key: 'music', label: 'World Ambience', value: sound.music },
                  { key: 'ui', label: 'UI Feedback', value: sound.ui },
                ] as const
              ).map((slider) => (
                <label
                  key={slider.key}
                  style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
                >
                  <span className="field-label">
                    {slider.label}: {Math.round(slider.value * 100)}%
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={slider.value}
                    onChange={(e) =>
                      updateSound({ [slider.key]: Number(e.target.value) })
                    }
                    style={{ minHeight: 44 }}
                  />
                </label>
              ))}
            </div>
          </section>
        )}

        {pauseTab === 'motion' && (
          <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div>
              <h2 style={{ fontSize: 'var(--text-heading-sm)' }}>Motion & Comfort</h2>
              <p style={{ color: 'var(--color-text-muted)', marginTop: 4 }}>
                {copy.boot.photosensitivityNote}
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
              {(['normal', 'reduced', 'calm'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`btn btn-sm ${motionMode === m ? 'btn-primary' : ''}`}
                  aria-pressed={motionMode === m}
                  onClick={() => setMotionMode(m)}
                >
                  {m === 'normal'
                    ? 'Full Motion'
                    : m === 'reduced'
                      ? 'Reduced Motion'
                      : 'Calm Mode'}
                </button>
              ))}
            </div>
            <div>
              <button
                type="button"
                className={`btn btn-sm ${screenShake ? 'btn-primary' : ''}`}
                aria-pressed={screenShake}
                disabled={motionMode !== 'normal'}
                onClick={() => setScreenShake(!screenShake)}
              >
                Subtle Screen Shake: {screenShake ? 'ON' : 'OFF'}
              </button>
            </div>
          </section>
        )}

        {pauseTab === 'controls' && (
          <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div>
              <h2 style={{ fontSize: 'var(--text-heading-sm)' }}>Controls & Input</h2>
              <p style={{ color: 'var(--color-text-muted)', marginTop: 4 }}>
                Detected active input device:{' '}
                <strong className="mono" style={{ color: 'var(--color-accent)' }}>
                  {inputDevice.toUpperCase()}
                </strong>
                . Tab is reserved strictly for keyboard accessibility traversal.
              </p>
            </div>
            <dl
              style={{
                display: 'grid',
                gridTemplateColumns: 'auto 1fr',
                gap: 'var(--space-3) var(--space-4)',
                margin: 0,
                alignItems: 'center',
              }}
            >
              <dt><kbd className="keycap">ESC</kbd> / <kbd className="keycap">START</kbd></dt>
              <dd style={{ margin: 0 }}>Toggle Pause Menu</dd>

              <dt><kbd className="keycap">/</kbd> or <kbd className="keycap">Ctrl+K</kbd></dt>
              <dd style={{ margin: 0 }}>Open Fast Travel jump palette</dd>

              <dt><kbd className="keycap">TAB</kbd></dt>
              <dd style={{ margin: 0 }}>Standard keyboard focus navigation</dd>

              <dt><kbd className="keycap">WASD</kbd> / <kbd className="keycap">ARROWS</kbd></dt>
              <dd style={{ margin: 0 }}>Move along Overworld & control toys</dd>

              <dt><kbd className="keycap">1</kbd>–<kbd className="keycap">4</kbd></dt>
              <dd style={{ margin: 0 }}>Switch Design X-ray modes inside case studies</dd>
            </dl>
          </section>
        )}

        {pauseTab === 'access' && (
          <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div>
              <h2 style={{ fontSize: 'var(--text-heading-sm)' }}>Accessibility & Theme</h2>
              <p style={{ color: 'var(--color-text-muted)', marginTop: 4 }}>
                Switch instantly to zero-WebGL Recruiter mode, High-Contrast Light drafting theme, or Readable system font.
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
              <button
                type="button"
                className={`btn btn-sm ${mode === 'recruiter' ? 'btn-primary' : ''}`}
                aria-pressed={mode === 'recruiter'}
                onClick={() => {
                  const next = mode === 'recruiter' ? 'experience' : 'recruiter';
                  setMode(next);
                  if (next === 'recruiter') {
                    unlockAchievement('skipped-the-tutorial');
                  }
                }}
              >
                Recruiter Mode: {mode === 'recruiter' ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                className={`btn btn-sm ${theme === 'light' ? 'btn-primary' : ''}`}
                aria-pressed={theme === 'light'}
                onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              >
                Theme: {theme === 'light' ? 'Light Drafting' : 'Dark Experience'}
              </button>

              <button
                type="button"
                className={`btn btn-sm ${readableFont ? 'btn-primary' : ''}`}
                aria-pressed={readableFont}
                onClick={() => setReadableFont(!readableFont)}
              >
                Readable Font: {readableFont ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                className={`btn btn-sm ${highContrast ? 'btn-primary' : ''}`}
                aria-pressed={highContrast}
                onClick={() => setHighContrast(!highContrast)}
              >
                High Contrast: {highContrast ? 'ON' : 'OFF'}
              </button>
            </div>
          </section>
        )}

        {pauseTab === 'fast-travel' && (
          <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <h2 style={{ fontSize: 'var(--text-heading-sm)' }}>Fast Travel</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
              {[
                { href: '/', label: 'Overworld (/)' },
                { href: '/?mode=fast', label: 'Recruiter Dashboard' },
                { href: '/work', label: 'Level Select (/work)' },
                { href: '/lab', label: 'Systems Lab (/lab)' },
                { href: '/about', label: 'Save File (/about)' },
                { href: '/art', label: 'Art (/art)' },
                { href: '/playing', label: 'Player Profile (/playing)' },
                { href: '/contact', label: 'Continue? (/contact)' },
              ].map((dest) => (
                <button
                  key={dest.href}
                  type="button"
                  className="btn btn-sm"
                  onClick={() => navigateAndClose(dest.href)}
                >
                  {dest.label}
                </button>
              ))}
            </div>
            <div>
              <div className="field-label" style={{ marginBottom: 8 }}>
                8 Project Worlds
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 200px), 1fr))',
                  gap: 'var(--space-2)',
                }}
              >
                {projects.map((p) => (
                  <button
                    key={p.slug}
                    type="button"
                    className="btn btn-sm"
                    style={{ justifyContent: 'flex-start' }}
                    onClick={() => navigateAndClose(`/work/${p.slug}`, true)}
                  >
                    <span className="mono" style={{ color: 'var(--color-text-muted)' }}>
                      0{p.order}
                    </span>
                    <span>{p.title}</span>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {pauseTab === 'resume' && (
          <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div>
              <h2 style={{ fontSize: 'var(--text-heading-sm)' }}>Résumé & Save File</h2>
              <p style={{ color: 'var(--color-text-muted)', marginTop: 4 }}>
                {profile.taglines.oldSiteVerbatim}
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
              <Link
                href="/about"
                className="btn btn-primary btn-sm"
                onClick={() => setPauseOpen(false)}
              >
                Open HTML Résumé (/about)
              </Link>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setPauseOpen(false);
                  router.push('/about');
                  window.setTimeout(() => window.print(), 250);
                }}
              >
                Print / Save as PDF
              </button>
              <Link
                href="/contact"
                className="btn btn-sm"
                onClick={() => setPauseOpen(false)}
              >
                Contact Karthic
              </Link>
            </div>
            <div>
              <NeedsNote value={profile.resume.gapMarker} label="HOSTED PDF" />
            </div>
          </section>
        )}
      </div>
        </>
      ) : null}
    </dialog>
  );
}
