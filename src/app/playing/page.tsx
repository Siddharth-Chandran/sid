import type { Metadata } from 'next';
import Link from 'next/link';
import { getPlayingContent } from '@/lib/content';
import { NeedsNote } from '@/components/chrome/NeedsNote';

export const metadata: Metadata = {
  title: 'Player Profile — Now Playing & Design Lessons',
  description:
    'Karthic Chandran player profile: Now Playing, Hall of Fame, genre radar, and design lessons stolen from games.',
  alternates: { canonical: '/playing' },
};

export default function PlayingPage() {
  const playing = getPlayingContent();

  return (
    <div
      className="container"
      style={{
        paddingBlock: 'var(--space-12)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-8)',
      }}
    >
      <header style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        <span className="badge badge-accent" style={{ alignSelf: 'flex-start' }}>
          PLAYER PROFILE // LIVE LOADOUT
        </span>
        <h1>{playing.emptyStateCopy.heading}</h1>
      </header>

      {playing.isEmptyProductionState ? (
        <section
          className="bracket-frame drafting-grid"
          style={{
            padding: 'var(--space-8)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-4)',
          }}
        >
          <p style={{ fontSize: 'var(--text-body-lg)' }}>{playing.emptyStateCopy.body}</p>
          <div>
            <NeedsNote value={playing.emptyStateCopy.gapMarker} label="PLAYER DATA" />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)', marginTop: 8 }}>
            <Link href="/work" className="btn btn-primary">
              Explore 8 Shipped & Jam Projects
            </Link>
            <Link href="/lab" className="btn">
              Open Systems Lab
            </Link>
          </div>
        </section>
      ) : null}
    </div>
  );
}
