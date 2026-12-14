'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { usePlaytestStore } from '@/lib/store';
import {
  useDocumentHidden,
  usePrefersReducedMotion,
} from '@/components/toys/batchB/toyUtils';

export interface CoreLoopStep {
  stepNumber: number;
  label: string;
  detail: string;
}

export interface AnimatedCoreLoopProps {
  steps: CoreLoopStep[];
  returnEdgeLabel: string;
  accentColor: string;
  xrayMode?: string;
}

const SVG_W = 800;
const SVG_H = 104;
const RAIL_Y = 24;
const RETURN_Y = 74;

/**
 * Computes deterministic (x, y) position along the closed forward + return loop path
 * for t in [0, 1). Zero DOM/SVG layout queries or heap allocations.
 */
function sampleLoopCircuit(
  t: number,
  nodeXs: number[]
): { x: number; y: number; activeStepIndex: number } {
  const firstX = nodeXs[0] ?? 100;
  const lastX = nodeXs[nodeXs.length - 1] ?? 700;
  const span = Math.max(1, lastX - firstX);
  const drop = RETURN_Y - RAIL_Y;

  const forwardLen = span;
  const returnLen = drop + span + drop;
  const totalLen = forwardLen + returnLen;
  const dist = (((t % 1) + 1) % 1) * totalLen;

  if (dist <= forwardLen) {
    const x = firstX + dist;
    let nearest = 0;
    let bestD = Infinity;
    for (let i = 0; i < nodeXs.length; i += 1) {
      const d = Math.abs(x - nodeXs[i]!);
      if (d < bestD) {
        bestD = d;
        nearest = i;
      }
    }
    return { x, y: RAIL_Y, activeStepIndex: nearest };
  }

  const rDist = dist - forwardLen;
  if (rDist <= drop) {
    return { x: lastX, y: RAIL_Y + rDist, activeStepIndex: nodeXs.length - 1 };
  }
  if (rDist <= drop + span) {
    return { x: lastX - (rDist - drop), y: RETURN_Y, activeStepIndex: -1 };
  }
  return { x: firstX, y: RETURN_Y - (rDist - drop - span), activeStepIndex: 0 };
}

export function AnimatedCoreLoop({
  steps,
  returnEdgeLabel,
  accentColor,
  xrayMode = 'Final',
}: AnimatedCoreLoopProps) {
  const motionMode = usePlaytestStore((s) => s.motionMode);
  const reducedMotion = usePrefersReducedMotion();
  const isDocHidden = useDocumentHidden();
  const isStatic =
    motionMode === 'calm' || motionMode === 'reduced' || reducedMotion;

  const [pulseA, setPulseA] = useState<{ x: number; y: number; activeStepIndex: number } | null>(
    null
  );
  const [pulseB, setPulseB] = useState<{ x: number; y: number; activeStepIndex: number } | null>(
    null
  );
  const [dashOffset, setDashOffset] = useState(0);

  const safeSteps = useMemo(
    () =>
      steps.length > 0
        ? steps
        : [{ stepNumber: 1, label: 'Input', detail: 'Core interaction' }],
    [steps]
  );

  const nodeXs = useMemo(() => {
    const n = safeSteps.length;
    if (n === 1) return [SVG_W * 0.5];
    const margin = 90;
    const usable = SVG_W - margin * 2;
    return safeSteps.map((_, idx) => margin + (idx / (n - 1)) * usable);
  }, [safeSteps]);

  const phaseRef = useRef(0);

  useEffect(() => {
    if (isStatic || isDocHidden || safeSteps.length < 2) {
      setPulseA(null);
      setPulseB(null);
      setDashOffset(0);
      return;
    }

    let rafId = 0;
    let lastNow = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      phaseRef.current = (phaseRef.current + dt / 4.2) % 1;

      setPulseA(sampleLoopCircuit(phaseRef.current, nodeXs));
      setPulseB(sampleLoopCircuit((phaseRef.current + 0.5) % 1, nodeXs));
      setDashOffset((prev) => (prev - dt * 28) % 24);

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isDocHidden, isStatic, nodeXs, safeSteps.length]);

  const isBlockout = xrayMode === 'Blockout';
  const isSystems = xrayMode === 'Systems';
  const isNumbers = xrayMode === 'Numbers';
  const effectiveAccent = isBlockout
    ? 'var(--color-border-interactive)'
    : isSystems
      ? 'var(--color-accent)'
      : accentColor;

  const firstX = nodeXs[0] ?? 90;
  const lastX = nodeXs[nodeXs.length - 1] ?? 710;

  return (
    <div
      className="drafting-grid"
      data-xray={xrayMode}
      style={{
        padding: 'var(--space-6)',
        border: '1px solid var(--color-border-hairline)',
        backgroundColor: isBlockout ? 'var(--color-bg-elevated)' : 'var(--color-bg-ground)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-4)',
      }}
    >
      {/* Top X-ray metadata strip */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 'var(--space-2)',
        }}
      >
        <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
          {isSystems
            ? `SYSTEMS // CLOSED VECTOR LOOP (${safeSteps.length} NODES)`
            : isNumbers
              ? `NUMBERS // ${safeSteps.length} STEPS · ${safeSteps.length} EDGES · ${isStatic ? 'STATIC' : '4.2s CYCLE'}`
              : isBlockout
                ? 'BLOCKOUT // LOOP TOPOLOGY WIREFRAME'
                : 'CORE LOOP // SIGNAL FLOW'}
        </span>
        {isStatic && (
          <span className="badge">Static Diagram (Reduced/Calm)</span>
        )}
      </div>

      {/* Connected Node Cards */}
      <ol
        aria-label="Core gameplay loop steps"
        style={{
          listStyle: 'none',
          padding: 0,
          margin: 0,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
          gap: 'var(--space-4)',
        }}
      >
        {safeSteps.map((step, idx) => {
          const isSignalActive = !isStatic && pulseA?.activeStepIndex === idx;
          return (
            <li
              key={`${step.stepNumber}-${step.label}`}
              style={{
                border: `1px solid ${isSignalActive ? effectiveAccent : 'var(--color-border-interactive)'}`,
                borderTop: `3px solid ${effectiveAccent}`,
                backgroundColor: 'var(--color-bg-surface)',
                padding: 'var(--space-4)',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-2)',
                transition: isStatic
                  ? 'none'
                  : 'border-color var(--dur-ui) var(--ease-out-strong)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 'var(--space-2)',
                }}
              >
                <span
                  className="mono"
                  style={{
                    fontSize: 'var(--text-mono-xs)',
                    color: isBlockout ? 'var(--color-text-muted)' : effectiveAccent,
                    fontWeight: 600,
                  }}
                >
                  {isNumbers
                    ? `T+${step.stepNumber} (${idx + 1}/${safeSteps.length})`
                    : `STEP 0${step.stepNumber}`}
                </span>
                <span
                  aria-hidden="true"
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: isSignalActive
                      ? effectiveAccent
                      : 'var(--color-border-interactive)',
                    transition: isStatic
                      ? 'none'
                      : 'background-color var(--dur-ui) var(--ease-out-strong)',
                  }}
                />
              </div>

              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 600,
                  fontSize: 'var(--text-body-md)',
                  color: 'var(--color-text-primary)',
                }}
              >
                {step.label}
              </div>

              <p
                style={{
                  fontSize: 'var(--text-ui-sm)',
                  color: 'var(--color-text-muted)',
                  margin: 0,
                  lineHeight: 1.45,
                }}
              >
                {step.detail}
              </p>

              {isSystems && (
                <span
                  className="mono"
                  style={{
                    fontSize: '11px',
                    color: 'var(--color-accent)',
                    marginTop: 'auto',
                  }}
                >
                  {idx < safeSteps.length - 1
                    ? `EDGE_0${idx + 1} -> STEP_0${safeSteps[idx + 1]!.stepNumber}`
                    : `RETURN -> STEP_0${safeSteps[0]!.stepNumber}`}
                </span>
              )}
            </li>
          );
        })}
      </ol>

      {/* Vector SVG Signal Circuit & Return Edge */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          width="100%"
          aria-hidden="true"
          style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible', maxHeight: 104 }}
        >
          {/* Vertical taps from cards down to forward rail */}
          {nodeXs.map((nx, idx) => (
            <g key={idx}>
              <line
                x1={nx}
                y1={0}
                x2={nx}
                y2={RAIL_Y}
                stroke="var(--color-border-interactive)"
                strokeWidth="1.5"
              />
              <circle
                cx={nx}
                cy={RAIL_Y}
                r="4"
                fill={
                  !isStatic && pulseA?.activeStepIndex === idx
                    ? effectiveAccent
                    : 'var(--color-bg-surface)'
                }
                stroke={effectiveAccent}
                strokeWidth="2"
              />
            </g>
          ))}

          {/* Forward signal path across steps */}
          {safeSteps.length > 1 && (
            <>
              <line
                x1={firstX}
                y1={RAIL_Y}
                x2={lastX}
                y2={RAIL_Y}
                stroke="var(--color-border-hairline)"
                strokeWidth="2"
              />
              <line
                x1={firstX}
                y1={RAIL_Y}
                x2={lastX}
                y2={RAIL_Y}
                stroke={effectiveAccent}
                strokeWidth="2"
                strokeDasharray="6 6"
                strokeDashoffset={isStatic ? 0 : dashOffset}
                opacity="0.85"
              />
              {/* Midpoint forward directional arrowheads */}
              {nodeXs.slice(0, -1).map((nx, idx) => {
                const midX = (nx + nodeXs[idx + 1]!) * 0.5;
                return (
                  <polygon
                    key={idx}
                    points={`${midX - 5},${RAIL_Y - 5} ${midX + 6},${RAIL_Y} ${midX - 5},${RAIL_Y + 5}`}
                    fill={effectiveAccent}
                  />
                );
              })}

              {/* Return loop path from last step back to step 1 */}
              <path
                d={`M ${lastX} ${RAIL_Y} L ${lastX} ${RETURN_Y} L ${firstX} ${RETURN_Y} L ${firstX} ${RAIL_Y + 6}`}
                fill="none"
                stroke="var(--color-border-interactive)"
                strokeWidth="1.75"
                strokeDasharray="5 5"
                strokeDashoffset={isStatic ? 0 : dashOffset}
              />
              {/* Return arrowhead pointing up into Step 1 */}
              <polygon
                points={`${firstX - 5},${RAIL_Y + 12} ${firstX},${RAIL_Y + 4} ${firstX + 5},${RAIL_Y + 12}`}
                fill={effectiveAccent}
              />
            </>
          )}

          {/* Return Edge Label Pill centered on return rail */}
          {(() => {
            const labelText = returnEdgeLabel.toUpperCase();
            const pillW = Math.max(160, Math.min(380, labelText.length * 8 + 36));
            return (
              <g transform={`translate(${SVG_W * 0.5}, ${RETURN_Y})`}>
                <rect
                  x={-pillW * 0.5}
                  y={-13}
                  width={pillW}
                  height={26}
                  rx={2}
                  fill="var(--color-bg-surface)"
                  stroke={effectiveAccent}
                  strokeWidth="1.25"
                />
                <text
                  x={0}
                  y={4}
                  textAnchor="middle"
                  fill="var(--color-text-primary)"
                  fontFamily="var(--font-mono)"
                  fontSize="11"
                >
                  {labelText}
                </text>
              </g>
            );
          })()}

          {/* Animated Signal Pulses (hidden when reduced-motion / calm) */}
          {!isStatic && pulseA && (
            <circle cx={pulseA.x} cy={pulseA.y} r="5.5" fill={effectiveAccent} />
          )}
          {!isStatic && pulseB && (
            <circle
              cx={pulseB.x}
              cy={pulseB.y}
              r="4"
              fill="var(--color-text-primary)"
              opacity="0.85"
            />
          )}
        </svg>

        {/* Screen-reader accessible return edge description */}
        <p className="sr-only">
          Loop return edge: {returnEdgeLabel} connects Step {safeSteps[safeSteps.length - 1]?.stepNumber} back to Step {safeSteps[0]?.stepNumber}.
        </p>
      </div>
    </div>
  );
}

export default AnimatedCoreLoop;
