import type { Metadata } from 'next';
import { getLabContent } from '@/lib/content';
import { LabInstrumentSlot } from '@/components/lab/LabInstrumentSlot';
import { PlaytestReport } from '@/components/lab/PlaytestReport';

export const metadata: Metadata = {
  title: 'Systems Lab — Interactive Design Instruments',
  description:
    'Interactive game design instruments (rubber-band racing, economy faucet/sink, difficulty vs skill, spline tracks, squad formations) and local Playtest Report.',
  alternates: { canonical: '/lab' },
};

export default function LabPage() {
  const lab = getLabContent();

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
          SYSTEMS LAB // 05 INSTRUMENTS
        </span>
        <h1>{lab.title}</h1>
        <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-body-lg)' }}>
          {lab.subtitle}
        </p>
      </header>

      <PlaytestReport />

      <section
        aria-label="Interactive design instruments"
        style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}
      >
        {lab.instruments.map((instrument) => (
          <LabInstrumentSlot key={instrument.id} instrument={instrument} />
        ))}
      </section>
    </div>
  );
}
