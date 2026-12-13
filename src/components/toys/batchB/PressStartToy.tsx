'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { InteractiveToyProps } from '@/components/toys/registry';
import { usePlaytestStore } from '@/lib/store';
import {
  getXrayPalette,
  useDocumentHidden,
  useGamepadButtons,
  usePrefersReducedMotion,
} from './toyUtils';

type SubversionPhase = 'obey' | 'dodge' | 'decoy' | 'reverse' | 'flip';

interface StateNodeMeta {
  id: SubversionPhase;
  index: number;
  label: string;
  trigger: string;
}

const STATE_MACHINE_NODES: StateNodeMeta[] = [
  { id: 'obey', index: 0, label: '0: OBEY', trigger: 'onClick -> dodge' },
  { id: 'dodge', index: 1, label: '1: DODGE', trigger: 'catch (<=2 evades)' },
  { id: 'decoy', index: 2, label: '2: DECOY UI', trigger: 'trust DO NOT PRESS' },
  { id: 'reverse', index: 3, label: '3: REVERSE', trigger: '4s wait OR defy' },
  { id: 'flip', index: 4, label: '4: RULE FLIP', trigger: 'unlock + replay' },
];

const DECOY_CARDS = [
  { id: 'start-q', label: 'START?', quip: 'That opened Options -> Audio -> Mute Designer.' },
  { id: 'proceed', label: 'PROCEED', quip: 'Decoy tripped. Always read the fine print.' },
  { id: 'def-start', label: 'DEFINITELY START', quip: 'Too confident to be real. Trap!' },
] as const;

export function PressStartToy({
  project,
  xrayMode,
  calmMode,
  onInteract,
}: InteractiveToyProps) {
  const [phase, setPhase] = useState<SubversionPhase>('obey');
  const [lane, setLane] = useState<-1 | 0 | 1>(0);
  const [dodges, setDodges] = useState(0);
  const [trippedDecoys, setTrippedDecoys] = useState<string[]>([]);
  const [reverseCountdown, setReverseCountdown] = useState(4);
  const [endingReason, setEndingReason] = useState<string>('');
  const [quip, setQuip] = useState<string>('Rule 01: Follow the obvious instruction on screen.');
  const [clicksCount, setClicksCount] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  const reducedMotion = usePrefersReducedMotion();
  const isDocHidden = useDocumentHidden();
  const isCalm = calmMode || reducedMotion;
  const pal = getXrayPalette(project.slug, xrayMode);

  const startTimeRef = useRef<number>(Date.now());

  // Session timer on menu (paused when tab is hidden)
  useEffect(() => {
    if (isDocHidden || phase === 'flip') return;
    const timer = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 500);
    return () => window.clearInterval(timer);
  }, [isDocHidden, phase]);

  const completeFlip = useCallback(
    (reason: string) => {
      setEndingReason(reason);
      setPhase('flip');
      setQuip(reason);
      usePlaytestStore.getState().unlockAchievement('third-place-first-try');
    },
    []
  );

  // Reverse rule countdown (obedience path in state 3)
  useEffect(() => {
    if (phase !== 'reverse' || isDocHidden) return;
    const id = window.setInterval(() => {
      setReverseCountdown((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          completeFlip('You actually obeyed "DO NOT PRESS"! The menu concedes defeat.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [completeFlip, isDocHidden, phase]);

  const handleReset = useCallback(() => {
    onInteract();
    startTimeRef.current = Date.now();
    setPhase('obey');
    setLane(0);
    setDodges(0);
    setTrippedDecoys([]);
    setReverseCountdown(4);
    setEndingReason('');
    setElapsedSec(0);
    setQuip('Rule 01: Follow the obvious instruction on screen.');
  }, [onInteract]);

  const handleObeyClick = useCallback(() => {
    onInteract();
    setClicksCount((c) => c + 1);
    setPhase('dodge');
    setLane(isCalm ? 1 : -1);
    setQuip('Hold on—the button flinched. Try pressing it again.');
  }, [isCalm, onInteract]);

  const handleDodgeHover = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      // Never dodge on touch or keyboard focus, and cap at 2 dodges so it is always solvable
      if (e.pointerType === 'touch' || dodges >= 2 || isCalm) return;
      onInteract();
      setDodges((d) => d + 1);
      setLane((prev) => (prev === 1 ? -1 : prev === -1 ? 0 : 1));
      setQuip(
        dodges === 0
          ? 'Evaded! UI says no.'
          : 'Last dodge! Button stamina depleted — press it now.'
      );
    },
    [dodges, isCalm, onInteract]
  );

  const handleCatchDodge = useCallback(() => {
    onInteract();
    setClicksCount((c) => c + 1);
    setPhase('decoy');
    setQuip('Fine, you caught it. Now pick the REAL Start button.');
  }, [onInteract]);

  const handleDecoyClick = useCallback(
    (id: string, msg: string) => {
      onInteract();
      setClicksCount((c) => c + 1);
      setTrippedDecoys((prev) => (prev.includes(id) ? prev : [...prev, id]));
      setQuip(msg);
    },
    [onInteract]
  );

  const handleRealRebelClick = useCallback(() => {
    onInteract();
    setClicksCount((c) => c + 1);
    setReverseCountdown(4);
    setPhase('reverse');
    setQuip('Reverse psychology worked! Wait 4 seconds—or break the new rule.');
  }, [onInteract]);

  const handleDefyReverse = useCallback(() => {
    onInteract();
    setClicksCount((c) => c + 1);
    completeFlip('Immediate disobedience! You refused to wait, and broke the menu.');
  }, [completeFlip, onInteract]);

  // Gamepad parity: South (A) advances current phase; North (Y) resets
  useGamepadButtons(true, (gp) => {
    if (gp.northJustPressed) {
      handleReset();
      return;
    }
    if (gp.southJustPressed) {
      if (phase === 'obey') handleObeyClick();
      else if (phase === 'dodge') handleCatchDodge();
      else if (phase === 'decoy') handleRealRebelClick();
      else if (phase === 'reverse') handleDefyReverse();
      else handleReset();
    }
  });

  const activeNode = STATE_MACHINE_NODES.find((n) => n.id === phase) ?? STATE_MACHINE_NODES[0]!;
  const isBlockout = xrayMode === 'Blockout';

  const laneShiftPx = lane * 88;

  return (
    <div
      data-toy="press-start-to-play"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}
    >
      {/* Honest Homage Label & Telemetry Strip */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 'var(--space-2)',
        }}
      >
        <span className="needs-note" role="note">
          <span className="needs-tag">[Homage shell]</span>
          <span>[[NEEDS: Karthic&apos;s real comedic twist]]</span>
        </span>
        <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: pal.ink }}>
          STATE {activeNode.index}/4 · {activeNode.label}
        </span>
      </div>

      {/* Main Playable Cabinet Stage */}
      <div
        style={{
          border: `1px solid ${isBlockout ? pal.wire : pal.primary}`,
          backgroundColor: pal.surface,
          color: pal.ink,
          padding: 'var(--space-6)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: 'var(--space-4)',
          minHeight: 220,
          justifyContent: 'center',
        }}
      >
        <span
          className="badge"
          style={{
            borderColor: pal.wire,
            backgroundColor: pal.elevated,
            color: isBlockout ? pal.ink : pal.primary,
          }}
        >
          {isBlockout ? 'PROMPT_TEXT_SLOT // 48H_JAM' : 'BYOG 2022 · 48H JAM HOMAGE'}
        </span>

        {/* Quote / Instruction Heading */}
        <h3
          className={isBlockout ? 'mono' : 'pixel-accent'}
          style={{
            fontSize: 'clamp(1.15rem, 1rem + 1vw, 1.6rem)',
            color:
              phase === 'reverse'
                ? isBlockout
                  ? pal.ink
                  : pal.secondary
                : isBlockout
                  ? pal.ink
                  : pal.primary,
            margin: 0,
          }}
        >
          {isBlockout
            ? `[STATE_${activeNode.index}: ${phase.toUpperCase()}]`
            : phase === 'obey'
              ? 'OBEY: PRESS START'
              : phase === 'dodge'
                ? 'OBEY: PRESS START'
                : phase === 'decoy'
                  ? 'OBEY: PRESS THE REAL START'
                  : phase === 'reverse'
                    ? 'OBEY: DO NOT PRESS START'
                    : 'PLOT TWIST: THE MENU WAS THE GAME'}
        </h3>

        <p
          role="status"
          aria-live="polite"
          style={{
            fontSize: 'var(--text-ui-sm)',
            color: pal.ink,
            opacity: 0.9,
            maxWidth: '52ch',
            margin: 0,
          }}
        >
          {quip}
        </p>

        {/* Interactive Stage Controls (Never Traps Keyboard Focus) */}
        {phase === 'obey' && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleObeyClick}
            style={{
              backgroundColor: isBlockout ? pal.elevated : pal.primary,
              color: isBlockout ? pal.ink : '#0C0D10',
              borderColor: isBlockout ? pal.wire : pal.primary,
            }}
          >
            <span className={isBlockout ? 'mono' : 'pixel-accent'}>
              {isBlockout ? '[BUTTON_START_01]' : 'PRESS START'}
            </span>
          </button>
        )}

        {phase === 'dodge' && (
          <div
            style={{
              width: '100%',
              display: 'flex',
              justifyContent: 'center',
              paddingBlock: 'var(--space-2)',
              overflow: 'hidden',
            }}
          >
            <button
              type="button"
              className="btn btn-primary"
              onPointerEnter={handleDodgeHover}
              onClick={handleCatchDodge}
              style={{
                transform: `translateX(${laneShiftPx}px)`,
                transition: isCalm
                  ? 'none'
                  : 'transform var(--dur-ui) var(--ease-out-strong)',
                backgroundColor: isBlockout ? pal.elevated : pal.primary,
                color: isBlockout ? pal.ink : '#0C0D10',
                borderColor: isBlockout ? pal.wire : pal.primary,
              }}
            >
              <span className={isBlockout ? 'mono' : 'pixel-accent'}>
                {dodges >= 2 ? 'PRESS START (TIRED)' : 'PRESS START'}
              </span>
            </button>
          </div>
        )}

        {phase === 'decoy' && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(130px, 1fr))',
              gap: 'var(--space-2)',
              width: '100%',
              maxWidth: 420,
            }}
          >
            {DECOY_CARDS.map((btn) => {
              const tripped = trippedDecoys.includes(btn.id);
              return (
                <button
                  key={btn.id}
                  type="button"
                  className="btn btn-sm"
                  onClick={() => handleDecoyClick(btn.id, btn.quip)}
                  style={{
                    textDecoration: tripped ? 'line-through' : 'none',
                    opacity: tripped ? 0.55 : 1,
                    borderColor: tripped ? pal.secondary : pal.wire,
                  }}
                >
                  {isBlockout ? `[DECOY_${btn.id.toUpperCase()}]` : btn.label}
                </button>
              );
            })}
            <button
              type="button"
              className="btn btn-sm"
              onClick={handleRealRebelClick}
              style={{
                borderColor: isBlockout ? pal.debug : pal.secondary,
                color: isBlockout ? pal.ink : pal.secondary,
              }}
            >
              {isBlockout ? '[TARGET_REBEL]' : 'DO NOT PRESS'}
            </button>
          </div>
        )}

        {phase === 'reverse' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-3)' }}>
            <span
              className="mono"
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: `1px solid ${pal.wire}`,
                backgroundColor: pal.elevated,
                fontSize: 'var(--text-mono-md)',
                color: isBlockout ? pal.ink : pal.primary,
              }}
            >
              WAIT: {reverseCountdown}s
            </span>
            <button
              type="button"
              className="btn"
              onClick={handleDefyReverse}
              style={{
                borderColor: pal.secondary,
                color: isBlockout ? pal.ink : pal.secondary,
              }}
            >
              PRESS START ANYWAY
            </button>
          </div>
        )}

        {phase === 'flip' && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-3)' }}>
            <div
              className="mono"
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: `1px solid ${pal.debug}`,
                backgroundColor: pal.elevated,
                color: pal.debug,
                fontSize: 'var(--text-mono-xs)',
              }}
            >
              ACHIEVEMENT READY // THIRD PLACE, FIRST TRY · {endingReason ? 'SOLVED' : ''}
            </div>
            <button type="button" className="btn btn-primary" onClick={handleReset}>
              Replay Subversion Loop (Y)
            </button>
          </div>
        )}
      </div>

      {/* Systems X-Ray: Full Subversion State Machine */}
      {xrayMode === 'Systems' && (
        <section
          aria-label="Subversion state machine graph"
          style={{
            border: `1px solid ${pal.debug}`,
            backgroundColor: pal.elevated,
            padding: 'var(--space-4)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-3)',
          }}
        >
          <div className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: pal.debug }}>
            SYSTEMS // SUBVERSION STATE MACHINE (focusTrap: false · alwaysSolvable: true)
          </div>
          <ol
            style={{
              listStyle: 'none',
              padding: 0,
              margin: 0,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
              gap: 'var(--space-2)',
            }}
          >
            {STATE_MACHINE_NODES.map((node) => {
              const isCurrent = node.id === phase;
              const isVisited = node.index < activeNode.index;
              return (
                <li
                  key={node.id}
                  style={{
                    padding: 'var(--space-2)',
                    border: `1px solid ${isCurrent ? pal.debug : isVisited ? pal.secondary : pal.wire}`,
                    backgroundColor: isCurrent ? '#202712' : pal.surface,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <span
                    className="mono"
                    style={{
                      fontSize: 'var(--text-mono-xs)',
                      color: isCurrent ? pal.debug : pal.ink,
                      fontWeight: isCurrent ? 700 : 400,
                    }}
                  >
                    {node.label}
                  </span>
                  <span className="mono" style={{ fontSize: '11px', color: pal.muted }}>
                    {node.trigger}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {/* Numbers X-Ray: Live Subversion Telemetry */}
      {xrayMode === 'Numbers' && (
        <div
          aria-label="Subversion numerical metrics"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
            gap: 'var(--space-2)',
            border: `1px solid ${pal.wire}`,
            backgroundColor: pal.elevated,
            padding: 'var(--space-3)',
          }}
        >
          {[
            ['STATE INDEX', `${activeNode.index} / 4`],
            ['INPUT CLICKS', String(clicksCount)],
            ['DODGES EVADED', `${dodges} / 2`],
            ['DECOYS TRIPPED', `${trippedDecoys.length} / 3`],
            ['MENU TIME', `${elapsedSec}s`],
            ['JAM SCOPE', '48h · BYOG #3'],
          ].map(([k, v]) => (
            <div key={k} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span className="field-label">{k}</span>
              <span className="mono" style={{ fontSize: 'var(--text-mono-md)', color: pal.debug }}>
                {v}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Quick Control Footer */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-2)' }}>
        <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: pal.muted }}>
          Controls: Click/Tap · Tab + Enter · Gamepad A (Act) / Y (Reset)
        </span>
        {phase !== 'obey' && phase !== 'flip' && (
          <button type="button" className="btn btn-sm" onClick={handleReset}>
            Restart Loop
          </button>
        )}
      </div>
    </div>
  );
}
