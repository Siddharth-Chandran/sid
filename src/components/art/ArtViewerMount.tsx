'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import type { ArtContent } from '@content/schema';
import { usePlaytestStore } from '@/lib/store';

const DynamicArtInteractiveViewer = dynamic(
  () =>
    import('@/components/art/ArtInteractiveViewer').then(
      (mod) => mod.ArtInteractiveViewer
    ),
  {
    ssr: false,
    loading: () => (
      <div
        className="bracket-frame drafting-grid"
        style={{
          padding: 'var(--space-6)',
          minHeight: 220,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
          LOADING INTERACTIVE STUDIO VIEWERS...
        </span>
      </div>
    ),
  }
);

export function ArtViewerMount({ art }: { art: ArtContent }) {
  const mode = usePlaytestStore((s) => s.mode);
  const resolvedTier = usePlaytestStore((s) => s.resolvedTier);
  const [forceInteractiveInRecruiter, setForceInteractiveInRecruiter] = useState(false);

  const isRecruiterStatic =
    (mode === 'recruiter' || resolvedTier === 'off') && !forceInteractiveInRecruiter;

  if (isRecruiterStatic) {
    return (
      <section
        aria-label="Interactive art studio viewers paused in Recruiter mode"
        className="bracket-frame"
        style={{
          padding: 'var(--space-6)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 'var(--space-4)',
          borderLeft: '3px solid var(--color-accent)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)', minWidth: 0, flex: '1 1 280px' }}>
          <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-accent)' }}>
            RECRUITER MODE // NON-WEBGL STATIC ARCHIVE
          </span>
          <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-ui-sm)' }}>
            The interactive 3D clay/wireframe turntable and 24-frame stop-motion scrubber are paused for instant scanning. Browse the Behance archive cards below or load the lightweight 2D canvas studio on demand.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => setForceInteractiveInRecruiter(true)}
        >
          Load Interactive Viewers
        </button>
      </section>
    );
  }

  return <DynamicArtInteractiveViewer art={art} />;
}
