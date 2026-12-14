'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { ProjectCaseStudy, ProjectTrack } from '@content/schema';
import { getWorldPalette } from '@/lib/content';

const TRACKS: Array<'All' | ProjectTrack> = ['All', 'Client', 'Personal', 'Jam'];

export function LevelSelectClient({ projects }: { projects: ProjectCaseStudy[] }) {
  const [activeTrack, setActiveTrack] = useState<'All' | ProjectTrack>('All');

  const filtered =
    activeTrack === 'All'
      ? projects
      : projects.filter((p) => p.track === activeTrack);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      {/* Track filter bar */}
      <div
        role="group"
        aria-label="Filter projects by track"
        style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}
      >
        {TRACKS.map((track) => {
          const count =
            track === 'All'
              ? projects.length
              : projects.filter((p) => p.track === track).length;
          const active = activeTrack === track;
          return (
            <button
              key={track}
              type="button"
              className={`btn btn-sm ${active ? 'btn-primary' : ''}`}
              aria-pressed={active}
              onClick={() => setActiveTrack(track)}
            >
              {track} ({count})
            </button>
          );
        })}
      </div>

      {/* Project Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
          gap: 'var(--space-6)',
        }}
      >
        {filtered.map((project) => {
          const palette = getWorldPalette(project.slug);
          return (
            <article
              key={project.slug}
              className="bracket-frame"
              style={{
                padding: 'var(--space-6)',
                borderLeft: `4px solid ${palette.primary}`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 'var(--space-4)',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                  <span
                    className="badge"
                    style={{
                      backgroundColor: palette.surface,
                      color: palette.ink,
                      borderColor: palette.surface,
                    }}
                  >
                    0{project.order} · {project.track}
                  </span>
                  {project.toy.illustrative && (
                    <span className="badge badge-accent">Illustrative Toy</span>
                  )}
                  {project.award && (
                    <span className="badge badge-accent">{project.award}</span>
                  )}
                </div>

                <h2 style={{ fontSize: 'var(--text-heading-sm)', marginTop: 4 }}>
                  {project.title}
                </h2>
                <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-ui-sm)' }}>
                  {project.shortSummary}
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                  {project.disciplines.map((d) => (
                    <span key={d} className="badge">
                      {d}
                    </span>
                  ))}
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingTop: 'var(--space-3)',
                  borderTop: '1px solid var(--color-border-hairline)',
                }}
              >
                <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
                  {project.modules.snapshot.platforms
                    .filter((pl) => !pl.startsWith('[[NEEDS'))
                    .join(' · ') || 'Case Study'}
                </span>
                <Link href={`/work/${project.slug}`} className="btn btn-sm">
                  Open case study →
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
