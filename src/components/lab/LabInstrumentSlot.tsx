'use client';

import { useEffect, useMemo, useState, type ComponentType } from 'react';
import Link from 'next/link';
import type { LabInstrument } from '@content/schema';
import { usePlaytestStore } from '@/lib/store';
import { NeedsNote } from '@/components/chrome/NeedsNote';
import { isNeedsMarker } from '@/lib/content';

export interface LabInstrumentVisualProps {
  instrument: LabInstrument;
  values: Record<string, number>;
}

const labRegistry = new Map<string, ComponentType<LabInstrumentVisualProps>>();

/**
 * Phase 4 Extension Seam:
 * Register upgraded interactive 2D/3D visualizers for any of the 5 Lab instruments.
 */
export function registerLabInstrument(
  id: LabInstrument['id'],
  component: ComponentType<LabInstrumentVisualProps>
): void {
  labRegistry.set(id, component);
}

function computeCurvePoints(
  instrumentId: LabInstrument['id'],
  values: Record<string, number>
): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  const steps = 24;

  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps; // 0..1
    let y = 0.5;

    if (instrumentId === 'rubber-band-racer') {
      const gain = (values.catchUpGain ?? 14) / 40;
      const drag = (values.leaderDrag ?? 6) / 25;
      const deadzone = (values.assistDeadzoneMeters ?? 16) / 50;
      const effectiveGap = Math.max(0, t - deadzone * 0.4);
      y = 0.25 + effectiveGap * gain * 0.85 - (1 - t) * drag * 0.2;
    } else if (instrumentId === 'economy-faucet-sink') {
      const inflow = values.faucetRate ?? 8;
      const drain = values.baseDrain ?? 4;
      const escalation = values.upgradeSinkMultiplier ?? 1.45;
      const net = (inflow - drain) * t * 10 - Math.pow(escalation, t * 4) * 4;
      y = 0.5 + Math.tanh(net / 40) * 0.42;
    } else if (instrumentId === 'difficulty-vs-skill') {
      const slope = values.onboardingSlope ?? 0.8;
      const amp = (values.sawtoothAmplitude ?? 18) / 100;
      const variance = values.skillVariance ?? 0.45;
      const saw = Math.sin(t * Math.PI * 6) * amp;
      y = Math.min(0.95, Math.max(0.08, 0.15 + t * slope * 0.42 + saw + variance * 0.08));
    } else if (instrumentId === 'spline-track-builder') {
      const tension = values.curveTension ?? 0.5;
      const bank = (values.bankAngleDeg ?? 18) / 45;
      y = 0.5 + Math.sin(t * Math.PI * (1.5 + tension * 2)) * (0.2 + bank * 0.25);
    } else {
      // formation-intent-sandbox
      const compact = (values.compactness ?? 65) / 100;
      const risk = (values.passRiskBias ?? 45) / 100;
      const press = (values.pressTriggerRange ?? 11) / 24;
      y = 0.2 + compact * 0.35 + Math.sin(t * Math.PI * 3) * risk * 0.25 + press * 0.15;
    }

    pts.push({ x: t, y: Math.min(0.95, Math.max(0.05, y)) });
  }
  return pts;
}

export function LabInstrumentSlot({ instrument }: { instrument: LabInstrument }) {
  const initial = useMemo(() => {
    const map: Record<string, number> = {};
    for (const param of instrument.parameters) {
      map[param.key] = param.defaultValue;
    }
    return map;
  }, [instrument.parameters]);

  const [values, setValues] = useState<Record<string, number>>(initial);
  const [exported, setExported] = useState(false);
  const [visualizersLoaded, setVisualizersLoaded] = useState(() =>
    labRegistry.has(instrument.id)
  );

  const recordToyInteraction = usePlaytestStore((s) => s.recordToyInteraction);
  const unlockAchievement = usePlaytestStore((s) => s.unlockAchievement);

  // Dynamically code-split all 5 Systems Lab visualizers strictly onto /lab
  useEffect(() => {
    if (labRegistry.has(instrument.id)) {
      setVisualizersLoaded(true);
      return;
    }

    let cancelled = false;
    void import('@/components/lab/visualizers/registerLabVisualizers').then(
      (mod) => {
        mod.registerAllLabVisualizers();
        if (!cancelled) {
          setVisualizersLoaded(true);
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [instrument.id]);

  const CustomVisual = visualizersLoaded
    ? labRegistry.get(instrument.id)
    : labRegistry.get(instrument.id);
  const curve = useMemo(
    () => computeCurvePoints(instrument.id, values),
    [instrument.id, values]
  );

  const polylinePoints = curve
    .map((p) => `${(p.x * 360 + 20).toFixed(1)},${((1 - p.y) * 140 + 10).toFixed(1)}`)
    .join(' ');

  const handleParamChange = (key: string, nextValue: number) => {
    setValues((prev) => ({ ...prev, [key]: nextValue }));
    recordToyInteraction(`lab:${instrument.id}`);

    if (instrument.id === 'rubber-band-racer' && key === 'catchUpGain' && nextValue >= 32) {
      unlockAchievement('rubber-band');
    }
    if (instrument.id === 'economy-faucet-sink' && key === 'faucetRate' && nextValue >= 22) {
      unlockAchievement('faucet-overflow');
    }
  };

  const handleExportJson = () => {
    const payload = {
      instrument: instrument.id,
      title: instrument.title,
      illustrative: true,
      exportedAt: new Date().toISOString(),
      parameters: values,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${instrument.id}-preset.json`;
    a.click();
    URL.revokeObjectURL(url);
    setExported(true);
    unlockAchievement('show-me-the-numbers');
    window.setTimeout(() => setExported(false), 2500);
  };

  return (
    <article
      className="bracket-frame"
      style={{
        padding: 'var(--space-6)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-4)',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 'var(--space-3)',
        }}
      >
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginBottom: 6 }}>
            <span className="badge badge-accent">Illustrative</span>
            <span className="badge">{instrument.priority}</span>
            <Link
              href={`/work/${instrument.relatedProjectSlug}`}
              className="badge"
              style={{ textDecoration: 'none' }}
            >
              Project: {instrument.relatedProjectSlug}
            </Link>
          </div>
          <h2 style={{ fontSize: 'var(--text-heading-sm)' }}>{instrument.title}</h2>
          <p style={{ color: 'var(--color-text-muted)', marginTop: 4 }}>{instrument.summary}</p>
        </div>

        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setValues(initial)}
          >
            Reset
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleExportJson}
          >
            {exported ? 'JSON Exported' : 'Export JSON'}
          </button>
        </div>
      </div>

      {/* Live curve chart (or Phase 4 upgraded visual) */}
      <div
        className="drafting-grid"
        style={{
          border: '1px solid var(--color-border-hairline)',
          backgroundColor: 'var(--color-bg-ground)',
          padding: 'var(--space-4)',
        }}
      >
        {CustomVisual ? (
          <CustomVisual instrument={instrument} values={values} />
        ) : (
          <svg
            viewBox="0 0 400 160"
            width="100%"
            role="img"
            aria-label={`${instrument.title} live response curve`}
            style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: '680 / 264' }}
          >
            <line x1="20" y1="150" x2="380" y2="150" stroke="var(--color-border-interactive)" strokeWidth="1" />
            <line x1="20" y1="10" x2="20" y2="150" stroke="var(--color-border-interactive)" strokeWidth="1" />
            <line x1="20" y1="80" x2="380" y2="80" stroke="var(--color-border-hairline)" strokeDasharray="4 4" strokeWidth="1" />
            <polyline
              fill="none"
              stroke="var(--color-accent)"
              strokeWidth="2.5"
              points={polylinePoints}
            />
          </svg>
        )}
      </div>

      {/* Parameter Sliders */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
          gap: 'var(--space-4)',
        }}
      >
        {instrument.parameters.map((param) => {
          const val = values[param.key] ?? param.defaultValue;
          return (
            <label
              key={param.key}
              style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span className="field-label">{param.label}</span>
                <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-accent)' }}>
                  {val}
                  {param.unit ? ` ${param.unit}` : ''}
                </span>
              </div>
              <input
                type="range"
                min={param.min}
                max={param.max}
                step={param.step}
                value={val}
                onChange={(e) => handleParamChange(param.key, Number(e.target.value))}
                style={{ minHeight: 44 }}
              />
              <span style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
                {param.description}
              </span>
            </label>
          );
        })}
      </div>

      {/* Karthic's 2-line shipped work caption slot */}
      <div
        style={{
          paddingTop: 'var(--space-3)',
          borderTop: '1px solid var(--color-border-hairline)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-2)',
        }}
      >
        <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
          {instrument.illustrativeNotice}
        </span>
        {isNeedsMarker(instrument.shippedWorkCaption) ? (
          <NeedsNote value={instrument.shippedWorkCaption} label="DESIGNER CAPTION" />
        ) : (
          <p>{instrument.shippedWorkCaption}</p>
        )}
      </div>
    </article>
  );
}
