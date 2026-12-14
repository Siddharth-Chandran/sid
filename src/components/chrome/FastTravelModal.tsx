'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { usePlaytestStore } from '@/lib/store';
import { getAllProjects } from '@/lib/content';

interface TravelTarget {
  id: string;
  label: string;
  subtitle: string;
  href: string;
  group: 'Core Routes' | 'Project Worlds';
  isProject?: boolean;
}

export function FastTravelModal() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [query, setQuery] = useState('');

  const fastTravelOpen = usePlaytestStore((s) => s.fastTravelOpen);
  const modalTrigger = usePlaytestStore((s) => s.modalTrigger);
  const paintedWorlds = usePlaytestStore((s) => s.telemetry.paintedWorlds);
  const setFastTravelOpen = usePlaytestStore((s) => s.setFastTravelOpen);
  const unlockAchievement = usePlaytestStore((s) => s.unlockAchievement);

  const targets = useMemo<TravelTarget[]>(() => {
    if (!fastTravelOpen) return [];
    const core: TravelTarget[] = [
      { id: 'home', label: 'Overworld', subtitle: 'Playable blockout hub', href: '/', group: 'Core Routes' },
      { id: 'recruiter', label: 'Recruiter Mode', subtitle: 'Zero-WebGL instant summary (?mode=fast)', href: '/?mode=fast', group: 'Core Routes' },
      { id: 'work', label: 'Level Select', subtitle: 'All 8 game design case studies', href: '/work', group: 'Core Routes' },
      { id: 'lab', label: 'Systems Lab', subtitle: '5 interactive instruments + Playtest Report', href: '/lab', group: 'Core Routes' },
      { id: 'about', label: 'Save File & Résumé', subtitle: 'Experience, NID/NIT education, skills, print résumé', href: '/about', group: 'Core Routes' },
      { id: 'art', label: 'Art & Craft', subtitle: '3D Models & Stop Motion (Behance)', href: '/art', group: 'Core Routes' },
      { id: 'playing', label: 'Player Profile', subtitle: 'Play log & design lessons', href: '/playing', group: 'Core Routes' },
      { id: 'contact', label: 'Continue? (Contact)', subtitle: 'Message form, email copy, LinkedIn, itch.io', href: '/contact', group: 'Core Routes' },
    ];

    const projectTargets: TravelTarget[] = getAllProjects().map((p) => ({
      id: p.slug,
      label: `0${p.order} · ${p.title}`,
      subtitle: `${p.track} · ${p.disciplines.join(', ')}`,
      href: `/work/${p.slug}`,
      group: 'Project Worlds',
      isProject: true,
    }));

    return [...core, ...projectTargets];
  }, [fastTravelOpen]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return targets;
    return targets.filter(
      (t) =>
        t.label.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q) ||
        t.href.toLowerCase().includes(q)
    );
  }, [query, targets]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (fastTravelOpen && !dialog.open) {
      setQuery('');
      dialog.showModal();
      inputRef.current?.focus();
    } else if (!fastTravelOpen && dialog.open) {
      dialog.close();
    }
  }, [fastTravelOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      if (usePlaytestStore.getState().fastTravelOpen) {
        setFastTravelOpen(false);
      }
    };

    const handleClick = (e: MouseEvent) => {
      if ('closedBy' in HTMLDialogElement.prototype) return;
      const rect = dialog.getBoundingClientRect();
      const outside =
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom;
      if (outside) dialog.close();
    };

    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('click', handleClick);
    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('click', handleClick);
    };
  }, [setFastTravelOpen]);

  const jumpTo = (target: TravelTarget) => {
    setFastTravelOpen(false);
    if (target.isProject) {
      unlockAchievement('sequence-break');
    }
    router.push(target.href);
  };

  return (
    <dialog
      ref={dialogRef}
      className="playtest-dialog"
      data-trigger={modalTrigger}
      aria-labelledby="fast-travel-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {fastTravelOpen ? (
        <>
          <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 'var(--space-4) var(--space-6)',
          borderBottom: '1px solid var(--color-border-hairline)',
        }}
      >
        <div>
          <span
            className="mono"
            style={{
              fontSize: 'var(--text-mono-xs)',
              color: 'var(--color-accent)',
              textTransform: 'uppercase',
            }}
          >
            WARP // FAST TRAVEL
          </span>
          <h1 id="fast-travel-title" style={{ fontSize: 'var(--text-heading-sm)', marginTop: 2 }}>
            Jump to any route or world
          </h1>
        </div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => setFastTravelOpen(false)}
          aria-label="Close Fast Travel"
        >
          ESC
        </button>
      </div>

      <div style={{ padding: 'var(--space-4) var(--space-6)', borderBottom: '1px solid var(--color-border-hairline)' }}>
        <label htmlFor="fast-travel-search" className="sr-only">
          Filter destinations
        </label>
        <input
          ref={inputRef}
          id="fast-travel-search"
          type="search"
          className="field-input"
          placeholder="Type a project name, track, or route (e.g. Thunder, Lab, Resume)..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && filtered[0]) {
              e.preventDefault();
              jumpTo(filtered[0]);
            }
          }}
        />
      </div>

      <div
        style={{
          padding: 'var(--space-4) var(--space-6)',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-2)',
        }}
      >
        {filtered.length === 0 ? (
          <p className="mono" style={{ color: 'var(--color-text-muted)', paddingBlock: 'var(--space-4)' }}>
            No matching destinations. Press Esc to close.
          </p>
        ) : (
          filtered.map((item) => {
            const isPainted = item.isProject && paintedWorlds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                className="btn fast-travel-row"
                onClick={() => jumpTo(item)}
                style={{
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  width: '100%',
                  textAlign: 'left',
                  paddingBlock: 'var(--space-3)',
                  height: 'auto',
                }}
              >
                <span
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 3,
                    minWidth: 0,
                    flex: 1,
                  }}
                >
                  <span
                    style={{
                      fontWeight: 600,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {item.label}
                  </span>
                  <span
                    className="mono"
                    style={{
                      fontSize: 'var(--text-mono-xs)',
                      color: 'var(--color-text-muted)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {item.subtitle}
                  </span>
                </span>
                {item.isProject ? (
                  <span
                    className={`badge ${isPainted ? 'badge-accent' : ''}`}
                    style={{ flexShrink: 0 }}
                  >
                    {isPainted ? 'PAINTED' : 'GRAY-BOX'}
                  </span>
                ) : (
                  <span className="badge" style={{ flexShrink: 0 }}>
                    {item.href}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>
        </>
      ) : null}
    </dialog>
  );
}
