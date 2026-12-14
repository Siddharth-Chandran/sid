import type { Metadata } from 'next';
import { getArtContent, isNeedsMarker } from '@/lib/content';
import { NeedsNote } from '@/components/chrome/NeedsNote';
import { WatchIcon } from '@/components/icons';
import { ArtViewerMount } from '@/components/art/ArtViewerMount';

export const metadata: Metadata = {
  title: 'Art & Craft — 3D Models & Stop Motion',
  description:
    '3D modeling and stop-motion work by Karthic Chandran, linking to original Behance galleries with local viewer slots.',
  alternates: { canonical: '/art' },
};

export default function ArtPage() {
  const art = getArtContent();

  return (
    <div
      className="container"
      style={{
        paddingBlock: 'var(--space-12)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-12)',
      }}
    >
      <header style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        <span className="badge badge-accent" style={{ alignSelf: 'flex-start' }}>
          ART & CRAFT // BEHANCE ARCHIVE
        </span>
        <h1>{art.title}</h1>
        <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-body-lg)' }}>
          {art.subtitle}
        </p>
      </header>

      {/* Interactive 3D Turntable & 24-Frame Stop-Motion Scrubber (graceful non-WebGL handling in Recruiter Mode) */}
      <ArtViewerMount art={art} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <span className="field-label">BEHANCE ARCHIVE & DROP-IN ASSET SLOTS</span>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 'var(--space-6)' }}>
        {art.collections.map((collection) => (
          <section
            key={collection.id}
            className="bracket-frame"
            style={{
              padding: 'var(--space-6)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 'var(--space-6)',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <span className="badge">{collection.viewerType}</span>
                <span className="badge">Behance #{collection.behanceGalleryId}</span>
              </div>
              <h2>{collection.title}</h2>
              <p style={{ color: 'var(--color-text-muted)' }}>{collection.description}</p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', marginTop: 8 }}>
                {collection.assetSlots.map((slot, idx) => (
                  <div
                    key={slot.id}
                    className="drafting-grid"
                    style={{
                      padding: 'var(--space-4)',
                      border: '1px solid var(--color-border-hairline)',
                      backgroundColor: 'var(--color-bg-ground)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 'var(--space-2)',
                    }}
                  >
                    <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-accent)' }}>
                      LOCAL VIEWER SLOT // 0{idx + 1}
                    </span>
                    {isNeedsMarker(slot.src) ? (
                      <NeedsNote value={slot.src} label="ASSET PENDING" />
                    ) : (
                      <span>{slot.title}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <a
              href={collection.behanceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
              style={{ alignSelf: 'flex-start' }}
            >
              <WatchIcon size={18} />
              <span>Open {collection.title} on Behance</span>
            </a>
          </section>
        ))}
        </div>
      </div>
    </div>
  );
}
