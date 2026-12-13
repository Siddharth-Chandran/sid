import Link from 'next/link';
import { getCopy, getPublicContactChannels } from '@/lib/content';

export function Footer() {
  const copy = getCopy();
  const channels = getPublicContactChannels();

  return (
    <footer
      className="site-footer"
      style={{
        borderTop: '1px solid var(--color-border-hairline)',
        backgroundColor: 'var(--color-bg-ground)',
        paddingBlock: 'var(--space-8)',
        marginTop: 'var(--space-16)',
      }}
    >
      <div
        className="container"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 'var(--space-4)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
          <p style={{ fontSize: 'var(--text-ui-sm)', color: 'var(--color-text-primary)' }}>
            {copy.footer.line}
          </p>
          <p
            className="mono"
            style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}
          >
            {copy.footer.privacyNote}
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 'var(--space-4)',
          }}
        >
          <Link href="/?mode=fast" className="mono" style={{ fontSize: 'var(--text-mono-xs)' }}>
            Recruiter mode
          </Link>
          <Link href="/work" className="mono" style={{ fontSize: 'var(--text-mono-xs)' }}>
            Level Select
          </Link>
          <Link href="/about" className="mono" style={{ fontSize: 'var(--text-mono-xs)' }}>
            Save File
          </Link>
          <Link href="/contact" className="mono" style={{ fontSize: 'var(--text-mono-xs)' }}>
            Continue?
          </Link>
          {channels.map((ch) =>
            ch.href ? (
              <a
                key={ch.type}
                href={ch.href}
                target={ch.type === 'email' ? undefined : '_blank'}
                rel={ch.type === 'email' ? undefined : 'noopener noreferrer'}
                className="mono"
                style={{ fontSize: 'var(--text-mono-xs)' }}
              >
                {ch.label}
              </a>
            ) : null
          )}
        </nav>
      </div>
    </footer>
  );
}
