'use client';

import { useEffect, useRef } from 'react';
import type { LabInstrumentVisualProps } from '@/components/lab/LabInstrumentSlot';
import { usePlaytestStore } from '@/lib/store';

interface ControlPoint {
  x: number;
  y: number;
}

const W = 680;
const H = 280;
const CTRL_COUNT = 7;
const SUBDIV_PER_SEG = 20;
const TOTAL_SAMPLES = CTRL_COUNT * SUBDIV_PER_SEG;

const DEFAULT_CTRLS: ControlPoint[] = [
  { x: 130, y: 196 },
  { x: 108, y: 84 },
  { x: 256, y: 54 },
  { x: 356, y: 126 },
  { x: 492, y: 60 },
  { x: 586, y: 148 },
  { x: 432, y: 224 },
];

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/**
 * Evaluates a Catmull-Rom point with adjustable tension tau (0.1..1.0).
 */
function catmullRom1D(
  p0: number,
  p1: number,
  p2: number,
  p3: number,
  t: number,
  tau: number
): number {
  const t2 = t * t;
  const t3 = t2 * t;
  const m1 = (p2 - p0) * tau;
  const m2 = (p3 - p1) * tau;
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;
  return h00 * p1 + h10 * m1 + h01 * p2 + h11 * m2;
}

export function SplineTrackBuilderVisual({ values }: LabInstrumentVisualProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const motionMode = usePlaytestStore((s) => s.motionMode);
  const calm = motionMode === 'calm' || motionMode === 'reduced';

  const paramsRef = useRef(values);
  paramsRef.current = values;

  // Pre-allocated typed arrays for spline, banking ribbon, and curvature heat-map
  const simRef = useRef({
    points: DEFAULT_CTRLS.map((p) => ({ x: p.x, y: p.y })),
    dragIdx: -1,
    selectedIdx: 0,
    racerT: 0,
    splX: new Float32Array(TOTAL_SAMPLES),
    splY: new Float32Array(TOTAL_SAMPLES),
    leftX: new Float32Array(TOTAL_SAMPLES),
    leftY: new Float32Array(TOTAL_SAMPLES),
    rightX: new Float32Array(TOTAL_SAMPLES),
    rightY: new Float32Array(TOTAL_SAMPLES),
    curv: new Float32Array(TOTAL_SAMPLES),
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const draw = (now: number) => {
      rafId = window.requestAnimationFrame(draw);
      if (document.hidden) {
        lastTs = now;
        return;
      }

      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const tension = paramsRef.current.curveTension ?? 0.5;
      const bankDeg = paramsRef.current.bankAngleDeg ?? 18;
      const sightTargetM = paramsRef.current.sightlineTargetM ?? 45;
      const s = simRef.current;

      if (!calm) {
        s.racerT = (s.racerT + dt * 0.14) % 1;
      }

      // 1. Sample closed Catmull-Rom loop into pre-allocated arrays
      const tau = 0.25 + (1 - tension) * 0.55;
      for (let seg = 0; seg < CTRL_COUNT; seg += 1) {
        const p0 = s.points[(seg - 1 + CTRL_COUNT) % CTRL_COUNT]!;
        const p1 = s.points[seg]!;
        const p2 = s.points[(seg + 1) % CTRL_COUNT]!;
        const p3 = s.points[(seg + 2) % CTRL_COUNT]!;
        for (let k = 0; k < SUBDIV_PER_SEG; k += 1) {
          const idx = seg * SUBDIV_PER_SEG + k;
          const t = k / SUBDIV_PER_SEG;
          s.splX[idx] = catmullRom1D(p0.x, p1.x, p2.x, p3.x, t, tau);
          s.splY[idx] = catmullRom1D(p0.y, p1.y, p2.y, p3.y, t, tau);
        }
      }

      // 2. Compute signed curvature & 3D-projected banked ribbon edges
      const halfWidth = 14;
      const bankRad = (bankDeg * Math.PI) / 180;
      let maxCurv = 0;

      for (let i = 0; i < TOTAL_SAMPLES; i += 1) {
        const prev = (i - 1 + TOTAL_SAMPLES) % TOTAL_SAMPLES;
        const next = (i + 1) % TOTAL_SAMPLES;

        const x0 = s.splX[prev] ?? 0;
        const y0 = s.splY[prev] ?? 0;
        const x1 = s.splX[i] ?? 0;
        const y1 = s.splY[i] ?? 0;
        const x2 = s.splX[next] ?? 0;
        const y2 = s.splY[next] ?? 0;

        const dx1 = x1 - x0;
        const dy1 = y1 - y0;
        const dx2 = x2 - x1;
        const dy2 = y2 - y1;
        const len1 = Math.hypot(dx1, dy1) || 1;
        const len2 = Math.hypot(dx2, dy2) || 1;

        // Cross product / length gives signed turn sharpness
        const cross = (dx1 * dy2 - dy1 * dx2) / (len1 * len2);
        const absK = Math.abs(cross);
        s.curv[i] = absK;
        if (absK > maxCurv) maxCurv = absK;

        // Tangent & normal
        const tx = (dx1 / len1 + dx2 / len2) * 0.5;
        const ty = (dy1 / len1 + dy2 / len2) * 0.5;
        const tLen = Math.hypot(tx, ty) || 1;
        const nx = -ty / tLen;
        const ny = tx / tLen;

        // Simulated 3D perspective banking lift (tilts outer rail up in Y and foreshortens width)
        const bankFactor = clamp(cross * 8, -1, 1) * Math.sin(bankRad);
        const foreshorten = Math.cos(Math.abs(bankFactor) * 0.85);
        const bankLiftY = bankFactor * 12;

        s.leftX[i] = x1 + nx * halfWidth * foreshorten;
        s.leftY[i] = y1 + ny * halfWidth * foreshorten - bankLiftY;
        s.rightX[i] = x1 - nx * halfWidth * foreshorten;
        s.rightY[i] = y1 - ny * halfWidth * foreshorten + bankLiftY;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.round(W * dpr);
      const ch = Math.round(H * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      ctx.fillStyle = '#0C0D10';
      ctx.fillRect(0, 0, W, H);

      // Isometric/drafting grid
      ctx.strokeStyle = '#1B1E26';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 24; x < W; x += 24) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, H);
      }
      for (let y = 24; y < H; y += 24) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(W, y + 0.5);
      }
      ctx.stroke();

      // 3. Draw banked 3D-projected ribbon quads colored by curvature heat-map
      for (let i = 0; i < TOTAL_SAMPLES; i += 1) {
        const next = (i + 1) % TOTAL_SAMPLES;
        const k = s.curv[i] ?? 0;

        // Straight (#38A3A5) -> Apex (#F5A623) -> Hairpin (#E85D3F)
        const segColor = k > 0.14 ? '#E85D3F' : k > 0.065 ? '#F5A623' : '#38A3A5';

        ctx.fillStyle = k > 0.14 ? 'rgba(232, 93, 63, 0.38)' : k > 0.065 ? 'rgba(245, 166, 35, 0.32)' : 'rgba(56, 163, 165, 0.24)';
        ctx.beginPath();
        ctx.moveTo(s.leftX[i] ?? 0, s.leftY[i] ?? 0);
        ctx.lineTo(s.leftX[next] ?? 0, s.leftY[next] ?? 0);
        ctx.lineTo(s.rightX[next] ?? 0, s.rightY[next] ?? 0);
        ctx.lineTo(s.rightX[i] ?? 0, s.rightY[i] ?? 0);
        ctx.closePath();
        ctx.fill();

        // Outer & inner rail strokes + banking cross-ribs every 4th sample
        ctx.strokeStyle = segColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(s.leftX[i] ?? 0, s.leftY[i] ?? 0);
        ctx.lineTo(s.leftX[next] ?? 0, s.leftY[next] ?? 0);
        ctx.moveTo(s.rightX[i] ?? 0, s.rightY[i] ?? 0);
        ctx.lineTo(s.rightX[next] ?? 0, s.rightY[next] ?? 0);
        ctx.stroke();

        if (i % 4 === 0) {
          ctx.strokeStyle = 'rgba(233, 231, 225, 0.18)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(s.leftX[i] ?? 0, s.leftY[i] ?? 0);
          ctx.lineTo(s.rightX[i] ?? 0, s.rightY[i] ?? 0);
          ctx.stroke();
        }
      }

      // 4. Test racer + forward sightline evaluation
      const rIdx = Math.floor(s.racerT * TOTAL_SAMPLES) % TOTAL_SAMPLES;
      const rNext = (rIdx + 2) % TOTAL_SAMPLES;
      const rx = s.splX[rIdx] ?? 0;
      const ry = s.splY[rIdx] ?? 0;
      const rdx = (s.splX[rNext] ?? rx) - rx;
      const rdy = (s.splY[rNext] ?? ry) - ry;
      const rLen = Math.hypot(rdx, rdy) || 1;
      const sightPx = sightTargetM * 1.45;
      const lookIdx = (rIdx + Math.round(sightTargetM * 0.25)) % TOTAL_SAMPLES;
      const lx = s.splX[lookIdx] ?? rx;
      const ly = s.splY[lookIdx] ?? ry;
      const actualSightM = Math.round(Math.hypot(lx - rx, ly - ry) / 1.45);
      const sightOk = actualSightM >= sightTargetM * 0.72;

      ctx.strokeStyle = sightOk ? '#C6F432' : '#FF2BD6';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + (rdx / rLen) * sightPx, ry + (rdy / rLen) * sightPx);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#C6F432';
      ctx.strokeStyle = '#0C0D10';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(rx, ry, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 5. Draggable Catmull-Rom control nodes
      for (let i = 0; i < CTRL_COUNT; i += 1) {
        const pt = s.points[i];
        if (!pt) continue;
        const active = i === s.dragIdx || i === s.selectedIdx;
        ctx.fillStyle = active ? '#C6F432' : '#1A1C22';
        ctx.strokeStyle = active ? '#0C0D10' : '#E9E7E1';
        ctx.lineWidth = 1.75;
        ctx.fillRect(pt.x - 6, pt.y - 6, 12, 12);
        ctx.strokeRect(pt.x - 6, pt.y - 6, 12, 12);

        ctx.font = '9px "Fragment Mono", monospace';
        ctx.fillStyle = active ? '#C6F432' : '#8A8F98';
        ctx.fillText(`P${i + 1}`, pt.x + 9, pt.y - 5);
      }

      // Header legend & telemetry
      ctx.font = '10px "Fragment Mono", monospace';
      ctx.fillStyle = '#E9E7E1';
      ctx.fillText('DRAG P1–P7 NODES TO RESHAPE SPLINE', 14, 18);
      ctx.fillStyle = '#38A3A5';
      ctx.fillText('■ STRAIGHT', 252, 18);
      ctx.fillStyle = '#F5A623';
      ctx.fillText('■ APEX', 336, 18);
      ctx.fillStyle = '#E85D3F';
      ctx.fillText('■ HAIRPIN', 396, 18);

      ctx.fillStyle = sightOk ? '#C6F432' : '#FF2BD6';
      ctx.fillText(
        `BANK: ${bankDeg}°  |  MAX κ: ${maxCurv.toFixed(2)}  |  SIGHTLINE: ${actualSightM}m / ${sightTargetM}m ${sightOk ? 'OK' : 'BLIND APEX'}`,
        14,
        H - 12
      );

      ctx.restore();
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [calm]);

  const toCanvas = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  return (
    <canvas
      ref={canvasRef}
      tabIndex={0}
      role="application"
      aria-label="Spline Track Builder interactive canvas. Drag control points P1 through P7, or press Space to cycle node and Arrow keys to nudge."
      onPointerDown={(e) => {
        const { x, y } = toCanvas(e);
        const s = simRef.current;
        let hit = -1;
        let best = 28;
        for (let i = 0; i < CTRL_COUNT; i += 1) {
          const pt = s.points[i];
          if (!pt) continue;
          const d = Math.hypot(pt.x - x, pt.y - y);
          if (d < best) {
            best = d;
            hit = i;
          }
        }
        if (hit >= 0) {
          e.currentTarget.setPointerCapture(e.pointerId);
          s.dragIdx = hit;
          s.selectedIdx = hit;
        }
      }}
      onPointerMove={(e) => {
        const s = simRef.current;
        if (s.dragIdx < 0) return;
        const pt = s.points[s.dragIdx];
        if (!pt) return;
        const { x, y } = toCanvas(e);
        pt.x = clamp(x, 36, W - 36);
        pt.y = clamp(y, 34, H - 34);
      }}
      onPointerUp={() => {
        simRef.current.dragIdx = -1;
      }}
      onKeyDown={(e) => {
        const s = simRef.current;
        if (e.key === ' ') {
          e.preventDefault();
          s.selectedIdx = (s.selectedIdx + 1) % CTRL_COUNT;
          return;
        }
        const pt = s.points[s.selectedIdx];
        if (!pt) return;
        const step = 10;
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          pt.x = clamp(pt.x - step, 36, W - 36);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          pt.x = clamp(pt.x + step, 36, W - 36);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          pt.y = clamp(pt.y - step, 34, H - 34);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          pt.y = clamp(pt.y + step, 34, H - 34);
        }
      }}
      style={{
        width: '100%',
        height: 'auto',
        aspectRatio: `${W} / ${H}`,
        display: 'block',
        cursor: 'grab',
        touchAction: 'none',
      }}
    />
  );
}
