import Link from 'next/link';
import { getCopy } from '@/lib/content';

export default function NotFound() {
  const copy = getCopy();

  return (
    <div
      className="container"
      style={{
        paddingBlock: 'var(--space-16)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 'var(--space-6)',
      }}
    >
      <div
        className="bracket-frame drafting-grid"
        style={{
          width: '100%',
          padding: 'var(--space-8)',
          borderTop: '3px solid var(--color-rare)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-4)',
        }}
      >
        <span className="badge badge-rare">ERROR // {copy.notFound.code} · MISSING TEXTURE</span>
        <h1>{copy.notFound.heading}</h1>
        <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-body-lg)' }}>
          {copy.notFound.body}
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)', marginTop: 8 }}>
          <Link href="/" className="btn btn-primary">
            {copy.notFound.backToOverworld}
          </Link>
          <Link href="/work" className="btn">
            {copy.notFound.openLevelSelect}
          </Link>
          <Link href="/?mode=fast" className="btn btn-ghost">
            Recruiter Mode
          </Link>
        </div>
      </div>
    </div>
  );
}
