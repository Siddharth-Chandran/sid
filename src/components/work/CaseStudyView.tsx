'use client';

import { useState } from 'react';
import Link from 'next/link';
import type {
  CopyContent,
  DesignXrayMode,
  ProjectCaseStudy,
  ProjectLink,
} from '@content/schema';
import { ToySlot } from '@/components/toys/ToySlot';
import { NeedsNote } from '@/components/chrome/NeedsNote';
import { getWorldPalette, isNeedsMarker } from '@/lib/content';
import { PlayIcon, ReadIcon, WatchIcon } from '@/components/icons';
import { usePlaytestStore } from '@/lib/store';

interface CaseStudyViewProps {
  project: ProjectCaseStudy;
  copy: CopyContent;
  prevProject: { slug: string; title: string } | null;
  nextProject: { slug: string; title: string } | null;
}

function ActionBadge({ link }: { link: ProjectLink }) {
  if (isNeedsMarker(link.actionType)) {
    return <span className="badge">Link (Type Pending)</span>;
  }
  return (
    <span className="badge badge-accent">
      {link.actionType === 'Play' && <PlayIcon size={14} />}
      {link.actionType === 'Watch' && <WatchIcon size={14} />}
      {link.actionType === 'Read' && <ReadIcon size={14} />}
      <span>{link.actionType}</span>
    </span>
  );
}

export function CaseStudyView({
  project,
  copy,
  prevProject,
  nextProject,
}: CaseStudyViewProps) {
  const [xrayMode, setXrayMode] = useState<DesignXrayMode>('Final');
  const unlockAchievement = usePlaytestStore((s) => s.unlockAchievement);
  const palette = getWorldPalette(project.slug);
  const { modules } = project;
  const h = copy.caseStudyHeadings;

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
      {/* Breadcrumb + Header */}
      <header style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <nav aria-label="Breadcrumb" className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
          <Link href="/work">Level Select</Link> / <span>0{project.order} · {project.title}</span>
        </nav>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          <span
            className="badge"
            style={{ backgroundColor: palette.surface, color: palette.ink, borderColor: palette.surface }}
          >
            WORLD 0{project.order} · {project.track}
          </span>
          {project.toy.illustrative && (
            <span className="badge badge-accent">Client IP — Illustrative Toy</span>
          )}
          {project.award && <span className="badge badge-accent">{project.award}</span>}
        </div>

        <h1>{project.title}</h1>
        {project.titleNote && <NeedsNote value={project.titleNote} label="TITLE CHECK" />}
        <p style={{ fontSize: 'var(--text-body-lg)', color: 'var(--color-text-muted)' }}>
          {project.shortSummary}
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          {project.disciplines.map((d) => (
            <span key={d} className="badge">
              {d}
            </span>
          ))}
        </div>
      </header>

      {/* Interactive Toy + Design X-ray Seam */}
      <ToySlot project={project} xrayMode={xrayMode} onXrayModeChange={setXrayMode} />

      {/* Module 1: Snapshot */}
      <section aria-labelledby="mod-snapshot" className="bracket-frame" style={{ padding: 'var(--space-6)' }}>
        <div className="field-label" style={{ marginBottom: 8 }}>01 // {h.snapshot}</div>
        <h2 id="mod-snapshot" style={{ fontSize: 'var(--text-heading-sm)', marginBottom: 'var(--space-4)' }}>
          {h.snapshot}
        </h2>
        <dl
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 'var(--space-4)',
            margin: 0,
          }}
        >
          {(
            [
              ['Role', modules.snapshot.role],
              ['Team Size', modules.snapshot.teamSize],
              ['Duration', modules.snapshot.duration],
              ['Engine', modules.snapshot.engine],
              ['Status', modules.snapshot.status],
              ['Release Date', modules.snapshot.releaseDate],
            ] as const
          ).map(([label, val]) => (
            <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <dt className="field-label">{label}</dt>
              <dd style={{ margin: 0 }}>
                {isNeedsMarker(val) ? <NeedsNote value={val} /> : <span>{val}</span>}
              </dd>
            </div>
          ))}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <dt className="field-label">Platforms</dt>
            <dd style={{ margin: 0, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {modules.snapshot.platforms.map((pl) =>
                isNeedsMarker(pl) ? (
                  <NeedsNote key={pl} value={pl} />
                ) : (
                  <span key={pl} className="badge">
                    {pl}
                  </span>
                )
              )}
            </dd>
          </div>
        </dl>
      </section>

      {/* Module 2 & 3: Problem + Pillars */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 'var(--space-6)' }}>
        <section aria-labelledby="mod-problem" className="bracket-frame" style={{ padding: 'var(--space-6)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          <div className="field-label">02 // {h.problem}</div>
          <h2 id="mod-problem" style={{ fontSize: 'var(--text-heading-sm)' }}>{h.problem}</h2>
          {isNeedsMarker(modules.problem) ? (
            <NeedsNote value={modules.problem} />
          ) : (
            <p>{modules.problem}</p>
          )}
        </section>

        <section aria-labelledby="mod-pillars" className="bracket-frame" style={{ padding: 'var(--space-6)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          <div className="field-label">03 // {h.pillars}</div>
          <h2 id="mod-pillars" style={{ fontSize: 'var(--text-heading-sm)' }}>{h.pillars}</h2>
          {isNeedsMarker(modules.pillars) ? (
            <NeedsNote value={modules.pillars} />
          ) : (
            <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {modules.pillars.map((pillar) => (
                <li key={pillar}>{pillar}</li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Module 4: Core Loop (Drawn SVG diagram, not screenshot) */}
      <section aria-labelledby="mod-loop" className="bracket-frame" style={{ padding: 'var(--space-6)', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <div className="field-label">04 // {h.coreLoop}</div>
        <h2 id="mod-loop" style={{ fontSize: 'var(--text-heading-sm)' }}>{h.coreLoop}</h2>
        <p style={{ color: 'var(--color-text-muted)' }}>{modules.coreLoop.summary}</p>
        <div
          className="drafting-grid"
          style={{
            padding: 'var(--space-6)',
            border: '1px solid var(--color-border-hairline)',
            backgroundColor: 'var(--color-bg-ground)',
          }}
        >
          <ol
            style={{
              listStyle: 'none',
              padding: 0,
              margin: 0,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 'var(--space-3)',
            }}
          >
            {modules.coreLoop.nodes.map((node, idx) => (
              <li key={node} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                <span
                  style={{
                    padding: 'var(--space-2) var(--space-4)',
                    border: `1px solid ${palette.primary}`,
                    backgroundColor: 'var(--color-bg-surface)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 'var(--text-mono-xs)',
                  }}
                >
                  {idx + 1}. {node}
                </span>
                <span className="mono" aria-hidden="true" style={{ color: 'var(--color-accent)' }}>
                  →
                </span>
              </li>
            ))}
            <li className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
              [Repeat Loop]
            </li>
          </ol>
        </div>
      </section>

      {/* Module 5: Systems */}
      <section aria-labelledby="mod-systems" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <div className="field-label">05 // {h.ownedHeading}</div>
        <h2 id="mod-systems">{h.systems}</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 'var(--space-4)' }}>
          {modules.systems.map((sys) => (
            <article
              key={sys.name}
              className="bracket-frame"
              style={{ padding: 'var(--space-6)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}
            >
              <h3 style={{ fontSize: 'var(--text-heading-sm)' }}>{sys.name}</h3>
              <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-ui-sm)' }}>
                {sys.summary}
              </p>
              {isNeedsMarker(sys.details) ? (
                <NeedsNote value={sys.details} />
              ) : (
                <p style={{ fontSize: 'var(--text-ui-sm)' }}>{sys.details}</p>
              )}
              {sys.instrumentId && (
                <Link href="/lab" className="btn btn-sm" style={{ alignSelf: 'flex-start' }}>
                  Inspect in Systems Lab →
                </Link>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* Module 6: Levels (with active X-ray badge & media slots) */}
      <section aria-labelledby="mod-levels" className="bracket-frame" style={{ padding: 'var(--space-6)', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div className="field-label">06 // {h.levels}</div>
          <span className="badge badge-accent">ACTIVE X-RAY: {xrayMode}</span>
        </div>
        <h2 id="mod-levels" style={{ fontSize: 'var(--text-heading-sm)' }}>{h.levels}</h2>
        {isNeedsMarker(modules.levels.summary) ? (
          <NeedsNote value={modules.levels.summary} />
        ) : (
          <p>{modules.levels.summary}</p>
        )}

        {/* In-scene Media Monitor slots */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--space-4)' }}>
          {project.mediaSlots.map((slot, i) => (
            <div
              key={slot.id}
              style={{
                border: '1px solid var(--color-border-interactive)',
                backgroundColor: 'var(--color-bg-ground)',
                padding: 'var(--space-4)',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-3)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-accent)' }}>
                  SOURCE // 0{i + 1} · {slot.kind.toUpperCase()}
                </span>
                {slot.xrayMode && <span className="badge">{slot.xrayMode}</span>}
              </div>
              {slot.kind === 'youtube' && slot.youtubeId ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <p style={{ fontSize: 'var(--text-ui-sm)', color: 'var(--color-text-muted)' }}>
                    {slot.alt}
                  </p>
                  <a
                    href={`https://www.youtube.com/watch?v=${slot.youtubeId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-sm"
                    style={{ alignSelf: 'flex-start' }}
                  >
                    <WatchIcon size={16} />
                    <span>Watch on YouTube ({slot.youtubeId})</span>
                  </a>
                </div>
              ) : isNeedsMarker(slot.src) ? (
                <NeedsNote value={slot.src} label="MEDIA SLOT" />
              ) : (
                <p className="mono" style={{ fontSize: 'var(--text-mono-xs)' }}>
                  {slot.src}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Module 7: Numbers */}
      <section aria-labelledby="mod-numbers" className="bracket-frame" style={{ padding: 'var(--space-6)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <span className="field-label">07 // {h.numbers}</span>
          {modules.numbers.illustrativeOnly && (
            <span className="badge badge-accent">IP-Safe / Illustrative Only</span>
          )}
        </div>
        <h2 id="mod-numbers" style={{ fontSize: 'var(--text-heading-sm)' }}>{h.numbers}</h2>
        <p style={{ color: 'var(--color-text-muted)' }}>{modules.numbers.note}</p>
        {modules.numbers.tables.map((table) => (
          <div key={table.title} style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--font-mono)', fontSize: 'var(--text-mono-xs)' }}>
              <caption style={{ textAlign: 'left', marginBottom: 8, fontWeight: 600 }}>{table.title}</caption>
              <thead>
                <tr>
                  {table.columns.map((col) => (
                    <th key={col} style={{ textAlign: 'left', padding: 8, borderBottom: '1px solid var(--color-border-interactive)' }}>
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row, idx) => (
                  <tr key={idx}>
                    {row.map((cell, ci) => (
                      <td key={ci} style={{ padding: 8, borderBottom: '1px solid var(--color-border-hairline)' }}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </section>

      {/* Module 8: Iteration Log (unlocks "Read the patch notes" achievement on toggle) */}
      <section aria-labelledby="mod-iteration" className="bracket-frame" style={{ padding: 'var(--space-6)', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <div className="field-label">08 // {h.iterationLog}</div>
        <h2 id="mod-iteration" style={{ fontSize: 'var(--text-heading-sm)' }}>{h.iterationLog}</h2>
        {modules.iterationLog.map((entry) => (
          <details
            key={entry.stage}
            open
            onToggle={(e) => {
              if ((e.currentTarget as HTMLDetailsElement).open) {
                unlockAchievement('read-the-patch-notes');
              }
            }}
            style={{
              border: '1px solid var(--color-border-hairline)',
              padding: 'var(--space-4)',
              backgroundColor: 'var(--color-bg-elevated)',
            }}
          >
            <summary style={{ cursor: 'pointer', fontWeight: 600, minHeight: 44, display: 'flex', alignItems: 'center' }}>
              {entry.stage}
            </summary>
            <div style={{ display: 'grid', gap: 'var(--space-3)', marginTop: 'var(--space-3)' }}>
              <div>
                <div className="field-label" style={{ marginBottom: 4 }}>{h.testersDidHeading}</div>
                {isNeedsMarker(entry.observation) ? (
                  <NeedsNote value={entry.observation} />
                ) : (
                  <p>{entry.observation}</p>
                )}
              </div>
              <div>
                <div className="field-label" style={{ marginBottom: 4 }}>{h.changedHeading}</div>
                {isNeedsMarker(entry.change) ? (
                  <NeedsNote value={entry.change} />
                ) : (
                  <p>{entry.change}</p>
                )}
              </div>
            </div>
          </details>
        ))}
      </section>

      {/* Module 9: Outcome & What I'd Change */}
      <section aria-labelledby="mod-outcome" className="bracket-frame" style={{ padding: 'var(--space-6)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--space-6)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
          <div className="field-label">09 // {h.outcome}</div>
          <h2 id="mod-outcome" style={{ fontSize: 'var(--text-heading-sm)' }}>Outcome</h2>
          {isNeedsMarker(modules.outcome.outcome) ? (
            <NeedsNote value={modules.outcome.outcome} />
          ) : (
            <p>{modules.outcome.outcome}</p>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
          <div className="field-label">RETROSPECTIVE</div>
          <h3 style={{ fontSize: 'var(--text-heading-sm)' }}>{h.changeNowHeading}</h3>
          {isNeedsMarker(modules.outcome.whatIdChange) ? (
            <NeedsNote value={modules.outcome.whatIdChange} />
          ) : (
            <p>{modules.outcome.whatIdChange}</p>
          )}
        </div>
      </section>

      {/* Module 10: Credits & Links */}
      <section aria-labelledby="mod-credits" className="bracket-frame" style={{ padding: 'var(--space-6)', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <div className="field-label">10 // {h.creditsAndLinks}</div>
        <h2 id="mod-credits" style={{ fontSize: 'var(--text-heading-sm)' }}>{h.creditsAndLinks}</h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
          {modules.creditsAndLinks.credits.map((credit) => (
            <div key={credit.name} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--space-2)' }}>
              <strong>{credit.name}</strong>
              <span>—</span>
              {isNeedsMarker(credit.role) ? (
                <NeedsNote value={credit.role} />
              ) : (
                <span>{credit.role}</span>
              )}
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
          {modules.creditsAndLinks.links.map((link) => (
            <a
              key={link.url}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn"
            >
              <ActionBadge link={link} />
              <span>{link.label}</span>
            </a>
          ))}
        </div>
      </section>

      {/* Prev / Next World Navigation */}
      <nav
        aria-label="Adjacent project worlds"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: 'var(--space-3)',
          paddingTop: 'var(--space-4)',
          borderTop: '1px solid var(--color-border-hairline)',
        }}
      >
        {prevProject ? (
          <Link href={`/work/${prevProject.slug}`} className="btn">
            ← {prevProject.title}
          </Link>
        ) : (
          <Link href="/work" className="btn">
            ← Level Select
          </Link>
        )}
        {nextProject ? (
          <Link href={`/work/${nextProject.slug}`} className="btn btn-primary">
            {nextProject.title} →
          </Link>
        ) : (
          <Link href="/lab" className="btn btn-primary">
            Continue to Systems Lab →
          </Link>
        )}
      </nav>
    </div>
  );
}
