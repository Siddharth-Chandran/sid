'use client';

import { useEffect, useRef } from 'react';
import type { LabInstrumentVisualProps } from '@/components/lab/LabInstrumentSlot';
import { usePlaytestStore } from '@/lib/store';

interface PitchAgent {
  team: 'atk' | 'def';
  role: string;
  baseNx: number;
  baseNy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  intentX: number;
  intentY: number;
  pressing: boolean;
}

const W = 680;
const H = 284;
const PAD = 22;

const ATK_SHAPE: Array<{ role: string; nx: number; ny: number }> = [
  { role: 'GK', nx: 0.06, ny: 0.5 },
  { role: 'LB', nx: 0.24, ny: 0.16 },
  { role: 'LCB', nx: 0.2, ny: 0.38 },
  { role: 'RCB', nx: 0.2, ny: 0.62 },
  { role: 'RB', nx: 0.24, ny: 0.84 },
  { role: 'LCM', nx: 0.44, ny: 0.27 },
  { role: 'CDM', nx: 0.37, ny: 0.5 },
  { role: 'RCM', nx: 0.44, ny: 0.73 },
  { role: 'LW', nx: 0.68, ny: 0.17 },
  { role: 'ST', nx: 0.75, ny: 0.5 },
  { role: 'RW', nx: 0.68, ny: 0.83 },
];

const DEF_SHAPE: Array<{ role: string; nx: number; ny: number }> = [
  { role: 'GK', nx: 0.94, ny: 0.5 },
  { role: 'RB', nx: 0.8, ny: 0.18 },
  { role: 'RCB', nx: 0.82, ny: 0.39 },
  { role: 'LCB', nx: 0.82, ny: 0.61 },
  { role: 'LB', nx: 0.8, ny: 0.82 },
  { role: 'RM', nx: 0.65, ny: 0.19 },
  { role: 'RCM', nx: 0.67, ny: 0.41 },
  { role: 'LCM', nx: 0.67, ny: 0.59 },
  { role: 'LM', nx: 0.65, ny: 0.81 },
  { role: 'CF1', nx: 0.52, ny: 0.37 },
  { role: 'CF2', nx: 0.52, ny: 0.63 },
];

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function toX(nx: number): number {
  return PAD + nx * (W - PAD * 2);
}
function toY(ny: number): number {
  return PAD + ny * (H - PAD * 2);
}

function segDist(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  if (l2 < 1e-4) return Math.hypot(px - ax, py - ay);
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1);
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function FormationIntentVisual({ values }: LabInstrumentVisualProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const motionMode = usePlaytestStore((s) => s.motionMode);
  const calm = motionMode === 'calm' || motionMode === 'reduced';

  const paramsRef = useRef(values);
  paramsRef.current = values;

  const simRef = useRef({
    ballX: toX(0.42),
    ballY: toY(0.5),
    draggingBall: false,
    agents: [
      ...ATK_SHAPE.map((a): PitchAgent => ({
        team: 'atk',
        role: a.role,
        baseNx: a.nx,
        baseNy: a.ny,
        x: toX(a.nx),
        y: toY(a.ny),
        vx: 0,
        vy: 0,
        tx: toX(a.nx),
        ty: toY(a.ny),
        intentX: toX(a.nx),
        intentY: toY(a.ny),
        pressing: false,
      })),
      ...DEF_SHAPE.map((d): PitchAgent => ({
        team: 'def',
        role: d.role,
        baseNx: d.nx,
        baseNy: d.ny,
        x: toX(d.nx),
        y: toY(d.ny),
        vx: 0,
        vy: 0,
        tx: toX(d.nx),
        ty: toY(d.ny),
        intentX: toX(d.nx),
        intentY: toY(d.ny),
        pressing: false,
      })),
    ],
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

      const compactness = (paramsRef.current.compactness ?? 65) / 100; // 0.2..1.0
      const passRisk = (paramsRef.current.passRiskBias ?? 45) / 100; // 0..1.0
      const pressRangeM = paramsRef.current.pressTriggerRange ?? 11; // 4..24 m
      const pressRangePx = pressRangeM * 7.2;

      const s = simRef.current;
      const ballNx = (s.ballX - PAD) / (W - PAD * 2);
      const ballNy = (s.ballY - PAD) / (H - PAD * 2);

      // Update 11 attacking agent targets + dynamic intent runs based on passRiskBias
      for (let i = 0; i < 11; i += 1) {
        const ag = s.agents[i];
        if (!ag) continue;
        const shiftX = i === 0 ? 0 : (ballNx - 0.42) * 0.24;
        const shiftY = i === 0 ? 0 : (ballNy - 0.5) * 0.2;
        const stretchX = i >= 8 ? passRisk * 0.1 : 0;
        const nx = clamp(ag.baseNx + shiftX + stretchX, 0.05, 0.91);
        const ny = clamp(ag.baseNy + shiftY, 0.08, 0.92);
        ag.tx = toX(nx);
        ag.ty = toY(ny);
        // Forward vertical runs strengthen as passRiskBias increases
        const runDx = i === 0 ? 0 : 12 + passRisk * 34;
        const runDy = i >= 8 ? (ag.baseNy < 0.5 ? 10 : -10) * passRisk : 0;
        ag.intentX = clamp(ag.x + runDx, PAD + 12, W - PAD - 12);
        ag.intentY = clamp(ag.y + runDy, PAD + 12, H - PAD - 12);
        ag.pressing = false;
      }

      // Update 11 defending agent targets: compactness compresses toward ball; pressTriggerRange triggers press
      let pressersCount = 0;
      for (let j = 11; j < 22; j += 1) {
        const def = s.agents[j];
        if (!def) continue;
        if (j === 11) {
          def.tx = toX(0.94);
          def.ty = clamp(s.ballY, H * 0.36, H * 0.64);
          def.intentX = def.tx - 14;
          def.intentY = def.ty;
          def.pressing = false;
          continue;
        }

        const bx = toX(def.baseNx);
        const by = toY(def.baseNy);
        const pull = compactness * 0.44;
        const baseTargetX = clamp(bx + (s.ballX - bx) * pull, PAD + 48, W - PAD - 24);
        const baseTargetY = clamp(by + (s.ballY - by) * pull, PAD + 16, H - PAD - 16);

        const distToBall = Math.hypot(baseTargetX - s.ballX, baseTargetY - s.ballY);
        if (distToBall <= pressRangePx) {
          const dx = s.ballX - baseTargetX;
          const dy = s.ballY - baseTargetY;
          const d = Math.hypot(dx, dy) || 1;
          def.tx = s.ballX - (dx / d) * 26;
          def.ty = s.ballY - (dy / d) * 26;
          def.intentX = s.ballX;
          def.intentY = s.ballY;
          def.pressing = true;
          pressersCount += 1;
        } else {
          def.tx = baseTargetX;
          def.ty = baseTargetY;
          def.intentX = def.x + (s.ballX - def.x) * 0.22;
          def.intentY = def.y + (s.ballY - def.y) * 0.22;
          def.pressing = false;
        }
      }

      // Critically damped spring integration for all 22 agents
      const k = calm ? 16 : 30;
      const c = calm ? 8.5 : 11;
      for (let i = 0; i < 22; i += 1) {
        const ag = s.agents[i];
        if (!ag) continue;
        const ax = (ag.tx - ag.x) * k - ag.vx * c;
        const ay = (ag.ty - ag.y) * k - ag.vy * c;
        ag.vx += ax * dt;
        ag.vy += ay * dt;
        ag.x += ag.vx * dt;
        ag.y += ag.vy * dt;
      }

      // --- RENDER ---
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.round(W * dpr);
      const ch = Math.round(H * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      ctx.fillStyle = '#0F1F17';
      ctx.fillRect(0, 0, W, H);

      // Subtle drafting grid
      ctx.strokeStyle = '#193125';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = PAD; x <= W - PAD; x += 32) {
        ctx.moveTo(x + 0.5, PAD);
        ctx.lineTo(x + 0.5, H - PAD);
      }
      for (let y = PAD; y <= H - PAD; y += 32) {
        ctx.moveTo(PAD, y + 0.5);
        ctx.lineTo(W - PAD, y + 0.5);
      }
      ctx.stroke();

      // Pitch boundary & halfway markings
      ctx.strokeStyle = '#8A8F98';
      ctx.lineWidth = 1.25;
      ctx.strokeRect(PAD, PAD, W - PAD * 2, H - PAD * 2);
      ctx.beginPath();
      ctx.moveTo(W / 2, PAD);
      ctx.lineTo(W / 2, H - PAD);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 32, 0, Math.PI * 2);
      ctx.stroke();

      // Press trigger distance ring around ball
      ctx.save();
      ctx.strokeStyle = '#F2B705';
      ctx.fillStyle = 'rgba(242, 183, 5, 0.06)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(s.ballX, s.ballY, pressRangePx, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Dynamic passing lanes weighted by passRiskBias
      for (let i = 1; i < 11; i += 1) {
        const mate = s.agents[i];
        if (!mate) continue;
        const dx = mate.x - s.ballX;
        const dy = mate.y - s.ballY;
        const dist = Math.hypot(dx, dy);
        if (dist < 22 || dist > 320) continue;

        const isForward = dx > 16;
        // High passRiskBias highlights vertical line-breaking passes; low highlights safe lateral resets
        let minDef = 999;
        for (let j = 11; j < 22; j += 1) {
          const def = s.agents[j];
          if (!def) continue;
          const d = segDist(def.x, def.y, s.ballX, s.ballY, mate.x, mate.y);
          if (d < minDef) minDef = d;
        }
        const safety = clamp(minDef / 42, 0, 1);
        const weight = isForward ? passRisk * 0.75 + safety * 0.55 : (1 - passRisk) * 0.65 + safety * 0.45;
        if (weight < 0.62) continue;

        ctx.save();
        ctx.strokeStyle = isForward && safety < 0.5 ? '#F2B705' : '#C6F432';
        ctx.lineWidth = weight > 0.85 ? 2 : 1.1;
        if (safety < 0.5) ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(s.ballX, s.ballY);
        ctx.lineTo(mate.x, mate.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Draw AI intent arrows & 22 agents
      for (let i = 0; i < 22; i += 1) {
        const ag = s.agents[i];
        if (!ag) continue;
        const dx = ag.intentX - ag.x;
        const dy = ag.intentY - ag.y;
        const len = Math.hypot(dx, dy);
        if (len > 8) {
          ctx.strokeStyle =
            ag.team === 'atk'
              ? 'rgba(53, 181, 88, 0.75)'
              : ag.pressing
                ? '#F2B705'
                : 'rgba(138, 143, 152, 0.48)';
          ctx.lineWidth = ag.pressing ? 1.6 : 1.1;
          ctx.beginPath();
          ctx.moveTo(ag.x, ag.y);
          ctx.lineTo(ag.intentX, ag.intentY);
          ctx.stroke();

          const ang = Math.atan2(dy, dx);
          ctx.fillStyle = ctx.strokeStyle;
          ctx.beginPath();
          ctx.moveTo(ag.intentX, ag.intentY);
          ctx.lineTo(ag.intentX - Math.cos(ang - 0.45) * 5, ag.intentY - Math.sin(ang - 0.45) * 5);
          ctx.lineTo(ag.intentX - Math.cos(ang + 0.45) * 5, ag.intentY - Math.sin(ang + 0.45) * 5);
          ctx.closePath();
          ctx.fill();
        }

        ctx.fillStyle = ag.team === 'atk' ? '#35B558' : ag.pressing ? '#F2B705' : '#1A1C22';
        ctx.strokeStyle = ag.team === 'atk' ? '#F5F7F2' : '#8A8F98';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(ag.x, ag.y, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Draggable Ball Marker
      ctx.fillStyle = '#F5F7F2';
      ctx.strokeStyle = '#C6F432';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.ballX, s.ballY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Header telemetry
      ctx.font = '10px "Fragment Mono", monospace';
      ctx.fillStyle = '#E9E7E1';
      ctx.fillText(
        `22-AGENT SQUAD (DRAG BALL)  |  COMPACT: ${Math.round(compactness * 100)}%  |  PASS RISK: ${Math.round(passRisk * 100)}%  |  PRESSERS: ${pressersCount}`,
        PAD,
        14
      );

      ctx.restore();
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [calm]);

  const moveBall = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    simRef.current.ballX = clamp(((e.clientX - rect.left) / rect.width) * W, PAD + 18, W - PAD - 18);
    simRef.current.ballY = clamp(((e.clientY - rect.top) / rect.height) * H, PAD + 18, H - PAD - 18);
  };

  return (
    <canvas
      ref={canvasRef}
      tabIndex={0}
      role="application"
      aria-label="Formation and Intent Sandbox 22-agent tactical pitch. Drag the ball or press Arrow keys to reposition the ball and observe live pressing and pass lanes."
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        simRef.current.draggingBall = true;
        moveBall(e);
      }}
      onPointerMove={(e) => {
        if (simRef.current.draggingBall) moveBall(e);
      }}
      onPointerUp={() => {
        simRef.current.draggingBall = false;
      }}
      onKeyDown={(e) => {
        const s = simRef.current;
        const step = 14;
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          s.ballX = clamp(s.ballX - step, PAD + 18, W - PAD - 18);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          s.ballX = clamp(s.ballX + step, PAD + 18, W - PAD - 18);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          s.ballY = clamp(s.ballY - step, PAD + 18, H - PAD - 18);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          s.ballY = clamp(s.ballY + step, PAD + 18, H - PAD - 18);
        }
      }}
      style={{
        width: '100%',
        height: 'auto',
        aspectRatio: `${W} / ${H}`,
        display: 'block',
        cursor: 'move',
        touchAction: 'none',
      }}
    />
  );
}
