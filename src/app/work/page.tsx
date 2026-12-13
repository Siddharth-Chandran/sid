import type { Metadata } from 'next';
import { getAllProjects } from '@/lib/content';
import { LevelSelectClient } from '@/components/work/LevelSelectClient';

export const metadata: Metadata = {
  title: 'Level Select — Game Design Projects',
  description:
    'All 8 shipped, personal, and game-jam projects by Karthic Chandran. Filterable by Client, Personal, and Jam tracks.',
  alternates: { canonical: '/work' },
};

export default function WorkPage() {
  const projects = getAllProjects();

  return (
    <div className="container" style={{ paddingBlock: 'var(--space-12)', display: 'flex', flexDirection: 'column', gap: 'var(--space-8)' }}>
      <header style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        <span className="badge badge-accent" style={{ alignSelf: 'flex-start' }}>
          LEVEL SELECT // 08 WORLDS
        </span>
        <h1>Selected & Shipped Work</h1>
        <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-body-lg)' }}>
          Ordered strongest and most shipped first. Client projects (*Thunder Warrior*, *Soccer
          Super Striker*) use publicly released information and visibly labelled Illustrative toys.
        </p>
      </header>

      <LevelSelectClient projects={projects} />
    </div>
  );
}
