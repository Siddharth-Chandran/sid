'use client';

import { useEffect, useState } from 'react';
import type { DesignXrayMode, ProjectCaseStudy } from '@content/schema';
import { getRegisteredProjectToy, registerProjectToy } from '@/components/toys/registry';
import { usePlaytestStore } from '@/lib/store';
import { getWorldPalette, isNeedsMarker } from '@/lib/content';
import { NeedsNote } from '@/components/chrome/NeedsNote';

const XRAY_MODES: DesignXrayMode[] = ['Final', 'Blockout', 'Systems', 'Numbers'];

interface ToySlotProps {
  project: ProjectCaseStudy;
  xrayMode: DesignXrayMode;
  onXrayModeChange: (mode: DesignXrayMode) => void;
}

/**
 * Per-slug dynamic toy loader: code-splits each of the 8 toys into its own
 * async chunk so visiting `/work/thunder-warrior` downloads and parses ONLY
 * `ThunderWarriorToy` (never all 8 toys at once, never `/` or `?mode=fast`).
 */
async function loadToyForSlug(slug: string): Promise<void> {
  if (getRegisteredProjectToy(slug)) return;
  switch (slug) {
    case 'thunder-warrior': {
      const m = await import('@/components/toys/batchA/ThunderWarriorToy');
      registerProjectToy(slug, m.ThunderWarriorToy);
      return;
    }
    case 'soccer-super-striker': {
      const m = await import('@/components/toys/batchA/SoccerSuperStrikerToy');
      registerProjectToy(slug, m.SoccerSuperStrikerToy);
      return;
    }
    case 'teli-x-pot': {
      const m = await import('@/components/toys/batchA/TeliXPotToy');
      registerProjectToy(slug, m.TeliXPotToy);
      return;
    }
    case 'root-in-love': {
      const m = await import('@/components/toys/batchA/RootInLoveToy');
      registerProjectToy(slug, m.RootInLoveToy);
      return;
    }
    case 'bone-voyage': {
      const m = await import('@/components/toys/batchB/BoneVoyageToy');
      registerProjectToy(slug, m.BoneVoyageToy);
      return;
    }
    case 'press-start-to-play': {
      const m = await import('@/components/toys/batchB/PressStartToy');
      registerProjectToy(slug, m.PressStartToy);
      return;
    }
    case 'top-of-tetris': {
      const m = await import('@/components/toys/batchB/TopOfTetrisToy');
      registerProjectToy(slug, m.TopOfTetrisToy);
      return;
    }
    case 'moon-is-cheese': {
      const m = await import('@/components/toys/batchB/MoonIsCheeseToy');
      registerProjectToy(slug, m.MoonIsCheeseToy);
      return;
    }
    default: {
      const [batchA, batchB] = await Promise.all([
        import('@/components/toys/batchA/registerBatchA'),
        import('@/components/toys/batchB/registerBatchB'),
      ]);
      batchA.registerBatchAToys();
      batchB.registerBatchBToys();
    }
  }
}

export function ToySlot({ project, xrayMode, onXrayModeChange }: ToySlotProps) {
  const [noteOpen, setNoteOpen] = useState(false);
  const [toysLoaded, setToysLoaded] = useState(() =>
    Boolean(getRegisteredProjectToy(project.slug))
  );
  const mode = usePlaytestStore((s) => s.mode);
  const resolvedTier = usePlaytestStore((s) => s.resolvedTier);
  const motionMode = usePlaytestStore((s) => s.motionMode);
  const recordToyInteraction = usePlaytestStore((s) => s.recordToyInteraction);
  const recordXrayToggle = usePlaytestStore((s) => s.recordXrayToggle);
  const unlockAchievement = usePlaytestStore((s) => s.unlockAchievement);

  // Dynamically code-split strictly the active project's toy after initial paint
  useEffect(() => {
    if (mode === 'recruiter' || resolvedTier === 'off') return;
    if (getRegisteredProjectToy(project.slug)) {
      setToysLoaded(true);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      void loadToyForSlug(project.slug).then(() => {
        if (!cancelled) {
          setToysLoaded(true);
        }
      });
    }, 40);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [mode, project.slug, resolvedTier]);

  const palette = getWorldPalette(project.slug);
  const RegisteredToy = toysLoaded ? getRegisteredProjectToy(project.slug) : getRegisteredProjectToy(project.slug);

  // Number keys 1-4 switch Design X-ray modes with zero sluggish motion
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      const idx = Number(e.key) - 1;
      const chosen = XRAY_MODES[idx];
      if (chosen) {
        onXrayModeChange(chosen);
        recordXrayToggle();
        if (chosen === 'Blockout') {
          unlockAchievement('gray-box-purist');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onXrayModeChange, recordXrayToggle, unlockAchievement]);

  const handleXrayClick = (next: DesignXrayMode) => {
    onXrayModeChange(next);
    recordXrayToggle();
    if (next === 'Blockout') {
      unlockAchievement('gray-box-purist');
    }
  };

  const handleOpenNote = () => {
    const next = !noteOpen;
    setNoteOpen(next);
    if (next) {
      unlockAchievement('design-note-collector');
    }
  };

  const showFallback = mode === 'recruiter' || resolvedTier === 'off' || !RegisteredToy;

  return (
    <section
      aria-label={`${project.title} interactive toy and Design X-ray`}
      className="bracket-frame toy-slot-shell"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-4)',
        borderTop: `3px solid ${palette.primary}`,
      }}
    >
      {/* Header row: Title, single Illustrative IP badge, Design X-ray 4-mode switch */}
      <div className="toy-slot-header">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--space-2)', minWidth: 0 }}>
          <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
            TOY // 0{project.order}
          </span>
          <h2 style={{ fontSize: 'var(--text-heading-sm)' }}>
            {project.toy.title.replace(/\s*\(Illustrative\)\s*$/i, '')}
          </h2>
          {project.toy.illustrative && (
            <span
              className="badge badge-accent"
              title="Client IP protection: mechanics recreated with invented values only"
            >
              Illustrative
            </span>
          )}
        </div>

        {/* Design X-ray 4-mode switch (2x2 mobile grid < 640px, inline desktop) */}
        <div
          role="group"
          aria-label="Design X-ray layer switch"
          className="xray-switch"
        >
          {XRAY_MODES.map((layer, index) => {
            const active = xrayMode === layer;
            return (
              <button
                key={layer}
                type="button"
                className={`btn btn-sm xray-switch-btn ${active ? 'btn-primary' : ''}`}
                aria-pressed={active}
                onClick={() => handleXrayClick(layer)}
              >
                <span className="mono" style={{ opacity: 0.7 }}>{index + 1}</span>
                <span>{layer}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Toy viewport or accessible non-WebGL fallback */}
      <div
        className="drafting-grid"
        style={{
          minHeight: 280,
          border: '1px solid var(--color-border-hairline)',
          backgroundColor:
            xrayMode === 'Blockout'
              ? 'var(--color-bg-elevated)'
              : mode === 'recruiter'
                ? 'var(--color-bg-ground)'
                : palette.surface,
          color:
            xrayMode === 'Blockout' || mode === 'recruiter'
              ? 'var(--color-text-primary)'
              : palette.ink,
          padding: 'var(--space-6)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 'var(--space-4)',
          position: 'relative',
        }}
      >
        {!showFallback && RegisteredToy ? (
          <RegisteredToy
            project={project}
            xrayMode={xrayMode}
            qualityTier={resolvedTier}
            calmMode={motionMode === 'calm'}
            onInteract={() => recordToyInteraction(project.toy.id)}
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
              <span className="badge">X-RAY: {xrayMode}</span>
              <span className="badge">
                {mode === 'recruiter' ? 'RECRUITER MODE (NO WEBGL)' : 'INTERACTIVE SHELL READY'}
              </span>
            </div>
            <p style={{ maxWidth: '62ch' }}>{project.toy.concept}</p>
            <p
              className="mono"
              style={{
                fontSize: 'var(--text-mono-xs)',
                color: mode === 'recruiter' ? 'var(--color-text-muted)' : palette.primary,
              }}
            >
              Controls: {project.toy.controlsHint}
            </p>
            {project.toy.unconfirmedRules && project.toy.unconfirmedRules.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                {project.toy.unconfirmedRules.map((rule) => (
                  <NeedsNote key={rule} value={rule} label="RULES PENDING" />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Footer inside viewport: Design note hotspot (wrapping flex row per Figma §5.4 #1) */}
        <div
          className="toy-slot-footer"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '8px 16px',
            paddingTop: 'var(--space-3)',
            borderTop: '1px solid var(--color-border-hairline)',
          }}
        >
          <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', opacity: 0.85, minWidth: 0, flex: '1 1 220px' }}>
            Press 1–4 to inspect Final / Blockout / Systems / Numbers
          </span>

          <button
            type="button"
            className="btn btn-sm"
            aria-expanded={noteOpen}
            onClick={handleOpenNote}
            style={{ flexShrink: 0 }}
          >
            Design note
          </button>
        </div>
      </div>

      {/* Expandable origin-aware Design Note popover */}
      {noteOpen && (
        <div
          role="region"
          aria-label="Designer note"
          className="design-note-panel"
          style={{
            padding: 'var(--space-4)',
            backgroundColor: 'var(--color-bg-elevated)',
            border: '1px solid var(--color-border-interactive)',
            borderLeft: '3px solid var(--color-accent)',
          }}
        >
          <div className="field-label" style={{ marginBottom: 6 }}>
            Designer Note — {project.title}
          </div>
          {isNeedsMarker(project.toy.designNote) ? (
            <NeedsNote value={project.toy.designNote} label="DESIGN NOTE" />
          ) : (
            <p>{project.toy.designNote}</p>
          )}
        </div>
      )}
    </section>
  );
}
