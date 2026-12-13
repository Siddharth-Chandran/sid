'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { InteractiveToyProps } from '@/components/toys/registry';
import {
  clamp,
  createGamepadSnapshot,
  drawDraftingGrid,
  getToyDpr,
  readGamepadInto,
} from './toyUtils';

type FormationId = '4-3-3' | '3-5-2' | '4-2-3-1' | 'High Press';

interface SquadAgent {
  id: number;
  team: 'atk' | 'def';
  role: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  intentX: number;
  intentY: number;
  state: 'HOLD' | 'RUN' | 'PRESS' | 'COVER' | 'CARRY';
}

const PITCH_W = 720;
const PITCH_H = 380;
const PAD = 22;

const FORMATIONS: Record<
  FormationId,
  Array<{ role: string; nx: number; ny: number; runDx: number; runDy: number }>
> = {
  '4-3-3': [
    { role: 'GK', nx: 0.06, ny: 0.5, runDx: 0, runDy: 0 },
    { role: 'LB', nx: 0.24, ny: 0.16, runDx: 0.08, runDy: -0.02 },
    { role: 'LCB', nx: 0.2, ny: 0.38, runDx: 0.02, runDy: 0 },
    { role: 'RCB', nx: 0.2, ny: 0.62, runDx: 0.02, runDy: 0 },
    { role: 'RB', nx: 0.24, ny: 0.84, runDx: 0.08, runDy: 0.02 },
    { role: 'LCM', nx: 0.44, ny: 0.28, runDx: 0.07, runDy: -0.04 },
    { role: 'CDM', nx: 0.38, ny: 0.5, runDx: 0.03, runDy: 0 },
    { role: 'RCM', nx: 0.44, ny: 0.72, runDx: 0.07, runDy: 0.04 },
    { role: 'LW', nx: 0.69, ny: 0.18, runDx: 0.12, runDy: 0.06 },
    { role: 'ST', nx: 0.75, ny: 0.5, runDx: 0.1, runDy: 0 },
    { role: 'RW', nx: 0.69, ny: 0.82, runDx: 0.12, runDy: -0.06 },
  ],
  '3-5-2': [
    { role: 'GK', nx: 0.06, ny: 0.5, runDx: 0, runDy: 0 },
    { role: 'LCB', nx: 0.21, ny: 0.26, runDx: 0.03, runDy: 0 },
    { role: 'CB', nx: 0.19, ny: 0.5, runDx: 0.02, runDy: 0 },
    { role: 'RCB', nx: 0.21, ny: 0.74, runDx: 0.03, runDy: 0 },
    { role: 'LWB', nx: 0.47, ny: 0.12, runDx: 0.13, runDy: 0.02 },
    { role: 'LCM', nx: 0.45, ny: 0.34, runDx: 0.07, runDy: -0.02 },
    { role: 'CDM', nx: 0.37, ny: 0.5, runDx: 0.04, runDy: 0 },
    { role: 'RCM', nx: 0.45, ny: 0.66, runDx: 0.07, runDy: 0.02 },
    { role: 'RWB', nx: 0.47, ny: 0.88, runDx: 0.13, runDy: -0.02 },
    { role: 'LS', nx: 0.72, ny: 0.36, runDx: 0.11, runDy: 0.04 },
    { role: 'RS', nx: 0.72, ny: 0.64, runDx: 0.11, runDy: -0.04 },
  ],
  '4-2-3-1': [
    { role: 'GK', nx: 0.06, ny: 0.5, runDx: 0, runDy: 0 },
    { role: 'LB', nx: 0.23, ny: 0.16, runDx: 0.07, runDy: 0 },
    { role: 'LCB', nx: 0.19, ny: 0.38, runDx: 0.02, runDy: 0 },
    { role: 'RCB', nx: 0.19, ny: 0.62, runDx: 0.02, runDy: 0 },
    { role: 'RB', nx: 0.23, ny: 0.84, runDx: 0.07, runDy: 0 },
    { role: 'LDM', nx: 0.37, ny: 0.38, runDx: 0.05, runDy: -0.02 },
    { role: 'RDM', nx: 0.37, ny: 0.62, runDx: 0.05, runDy: 0.02 },
    { role: 'LAM', nx: 0.59, ny: 0.22, runDx: 0.11, runDy: 0.05 },
    { role: 'CAM', nx: 0.57, ny: 0.5, runDx: 0.09, runDy: 0 },
    { role: 'RAM', nx: 0.59, ny: 0.78, runDx: 0.11, runDy: -0.05 },
    { role: 'ST', nx: 0.76, ny: 0.5, runDx: 0.1, runDy: 0 },
  ],
  'High Press': [
    { role: 'GK', nx: 0.12, ny: 0.5, runDx: 0.02, runDy: 0 },
    { role: 'LB', nx: 0.42, ny: 0.15, runDx: 0.1, runDy: 0 },
    { role: 'LCB', nx: 0.35, ny: 0.38, runDx: 0.05, runDy: 0 },
    { role: 'RCB', nx: 0.35, ny: 0.62, runDx: 0.05, runDy: 0 },
    { role: 'RB', nx: 0.42, ny: 0.85, runDx: 0.1, runDy: 0 },
    { role: 'LCM', nx: 0.58, ny: 0.28, runDx: 0.11, runDy: -0.03 },
    { role: 'CDM', nx: 0.5, ny: 0.5, runDx: 0.08, runDy: 0 },
    { role: 'RCM', nx: 0.58, ny: 0.72, runDx: 0.11, runDy: 0.03 },
    { role: 'LW', nx: 0.78, ny: 0.22, runDx: 0.09, runDy: 0.06 },
    { role: 'ST', nx: 0.83, ny: 0.5, runDx: 0.07, runDy: 0 },
    { role: 'RW', nx: 0.78, ny: 0.78, runDx: 0.09, runDy: -0.06 },
  ],
};

const DEF_BASE: Array<{ role: string; nx: number; ny: number }> = [
  { role: 'GK', nx: 0.95, ny: 0.5 },
  { role: 'RB', nx: 0.82, ny: 0.18 },
  { role: 'RCB', nx: 0.84, ny: 0.39 },
  { role: 'LCB', nx: 0.84, ny: 0.61 },
  { role: 'LB', nx: 0.82, ny: 0.82 },
  { role: 'RM', nx: 0.66, ny: 0.2 },
  { role: 'RCM', nx: 0.68, ny: 0.42 },
  { role: 'LCM', nx: 0.68, ny: 0.58 },
  { role: 'LM', nx: 0.66, ny: 0.8 },
  { role: 'CF1', nx: 0.52, ny: 0.38 },
  { role: 'CF2', nx: 0.52, ny: 0.62 },
];

const FORMATION_LIST: FormationId[] = ['4-3-3', '3-5-2', '4-2-3-1', 'High Press'];

function toPitchX(nx: number): number {
  return PAD + nx * (PITCH_W - PAD * 2);
}
function toPitchY(ny: number): number {
  return PAD + ny * (PITCH_H - PAD * 2);
}

function pointToSegmentDist(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-4) return Math.hypot(px - ax, py - ay);
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / lenSq, 0, 1);
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function SoccerSuperStrikerToy({
  xrayMode,
  qualityTier,
  calmMode,
  onInteract,
}: InteractiveToyProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [formation, setFormation] = useState<FormationId>('4-3-3');
  const [hud, setHud] = useState({
    passes: 0,
    goals: 0,
    stars: 0,
    carrierRole: 'CDM',
    lastEvent: 'Click a teammate to pass, or click the goal to shoot.',
    bestLanePct: 86,
  });

  const simRef = useRef({
    formation: '4-3-3' as FormationId,
    agents: [
      ...FORMATIONS['4-3-3'].map((f, idx): SquadAgent => ({
        id: idx,
        team: 'atk',
        role: f.role,
        x: toPitchX(f.nx),
        y: toPitchY(f.ny),
        vx: 0,
        vy: 0,
        tx: toPitchX(f.nx),
        ty: toPitchY(f.ny),
        intentX: toPitchX(f.nx + f.runDx),
        intentY: toPitchY(f.ny + f.runDy),
        state: idx === 6 ? 'CARRY' : 'HOLD',
      })),
      ...DEF_BASE.map((d, idx): SquadAgent => ({
        id: 11 + idx,
        team: 'def',
        role: d.role,
        x: toPitchX(d.nx),
        y: toPitchY(d.ny),
        vx: 0,
        vy: 0,
        tx: toPitchX(d.nx),
        ty: toPitchY(d.ny),
        intentX: toPitchX(d.nx),
        intentY: toPitchY(d.ny),
        state: 'COVER',
      })),
    ],
    carrierIdx: 6,
    ballX: toPitchX(0.38),
    ballY: toPitchY(0.5),
    ballVx: 0,
    ballVy: 0,
    ballInFlight: false,
    ballTargetIdx: -1,
    ballShotActive: false,
    passes: 0,
    goals: 0,
    stars: 0,
    beatHighPress: false,
    goalFlash: 0,
    keys: { up: false, down: false, left: false, right: false },
    gp: createGamepadSnapshot(),
    prevGpSouth: false,
    prevGpEast: false,
    prevGpRb: false,
  });

  const applyFormation = useCallback(
    (next: FormationId) => {
      simRef.current.formation = next;
      setFormation(next);
      onInteract();
    },
    [onInteract]
  );

  const kickPassTo = useCallback(
    (targetIdx: number) => {
      const s = simRef.current;
      const target = s.agents[targetIdx];
      if (!target || target.team !== 'atk' || targetIdx === s.carrierIdx) return;
      const dx = target.x - s.ballX;
      const dy = target.y - s.ballY;
      const dist = Math.hypot(dx, dy) || 1;
      const speed = clamp(dist * 2.5, 290, 490);
      s.ballVx = (dx / dist) * speed;
      s.ballVy = (dy / dist) * speed;
      s.ballInFlight = true;
      s.ballShotActive = false;
      s.ballTargetIdx = targetIdx;
      onInteract();
    },
    [onInteract]
  );

  const shootAtGoal = useCallback(
    (aimY?: number) => {
      const s = simRef.current;
      const gx = PITCH_W - PAD + 4;
      const gy = aimY !== undefined ? clamp(aimY, PITCH_H * 0.36, PITCH_H * 0.64) : PITCH_H * 0.5 + (Math.random() - 0.5) * 64;
      const dx = gx - s.ballX;
      const dy = gy - s.ballY;
      const dist = Math.hypot(dx, dy) || 1;
      s.ballVx = (dx / dist) * 560;
      s.ballVy = (dy / dist) * 560;
      s.ballInFlight = true;
      s.ballShotActive = true;
      s.ballTargetIdx = -1;
      onInteract();
    },
    [onInteract]
  );

  const executeSmartAction = useCallback(() => {
    const s = simRef.current;
    const carrier = s.agents[s.carrierIdx];
    if (!carrier) return;
    if (carrier.x > PITCH_W * 0.68) {
      shootAtGoal();
      return;
    }
    // Find best forward pass target
    let bestIdx = -1;
    let bestScore = -Infinity;
    for (let i = 1; i < 11; i += 1) {
      if (i === s.carrierIdx) continue;
      const mate = s.agents[i];
      if (!mate) continue;
      let minDef = 999;
      for (let j = 11; j < 22; j += 1) {
        const def = s.agents[j];
        if (!def) continue;
        const d = pointToSegmentDist(def.x, def.y, carrier.x, carrier.y, mate.x, mate.y);
        if (d < minDef) minDef = d;
      }
      const progress = (mate.x - carrier.x) * 0.5;
      const score = minDef * 1.4 + progress;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    if (bestIdx >= 0) kickPassTo(bestIdx);
  }, [kickPassTo, shootAtGoal]);

  // Keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const s = simRef.current;
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') s.keys.up = true;
      if (k === 's' || k === 'arrowdown') s.keys.down = true;
      if (k === 'a' || k === 'arrowleft') s.keys.left = true;
      if (k === 'd' || k === 'arrowright') s.keys.right = true;

      if (containerRef.current?.contains(document.activeElement)) {
        if (k === ' ' || k === 'enter') {
          e.preventDefault();
          executeSmartAction();
        } else if (k === 'f') {
          const idx = FORMATION_LIST.indexOf(s.formation);
          const next = FORMATION_LIST[(idx + 1) % FORMATION_LIST.length] ?? '4-3-3';
          applyFormation(next);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const s = simRef.current;
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') s.keys.up = false;
      if (k === 's' || k === 'arrowdown') s.keys.down = false;
      if (k === 'a' || k === 'arrowleft') s.keys.left = false;
      if (k === 'd' || k === 'arrowright') s.keys.right = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [applyFormation, executeSmartAction]);

  // Main pitch simulation & render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      rafId = window.requestAnimationFrame(step);
      if (document.hidden) {
        lastTs = now;
        return;
      }

      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const s = simRef.current;

      if (s.goalFlash > 0) s.goalFlash = Math.max(0, s.goalFlash - dt);

      // Gamepad controls
      if (readGamepadInto(s.gp, 0)) {
        const carrier = s.agents[s.carrierIdx];
        if (carrier && !s.ballInFlight && (s.gp.lx !== 0 || s.gp.ly !== 0)) {
          carrier.x = clamp(carrier.x + s.gp.lx * 135 * dt, PAD + 14, PITCH_W - PAD - 14);
          carrier.y = clamp(carrier.y + s.gp.ly * 135 * dt, PAD + 14, PITCH_H - PAD - 14);
        }
        if (s.gp.south && !s.prevGpSouth) executeSmartAction();
        if (s.gp.east && !s.prevGpEast) shootAtGoal();
        if (s.gp.rb && !s.prevGpRb) {
          const idx = FORMATION_LIST.indexOf(s.formation);
          applyFormation(FORMATION_LIST[(idx + 1) % FORMATION_LIST.length] ?? '4-3-3');
        }
        s.prevGpSouth = s.gp.south;
        s.prevGpEast = s.gp.east;
        s.prevGpRb = s.gp.rb;
      }

      // Keyboard carrier dribble
      const carrier = s.agents[s.carrierIdx];
      if (carrier && !s.ballInFlight) {
        const mx = (s.keys.right ? 1 : 0) - (s.keys.left ? 1 : 0);
        const my = (s.keys.down ? 1 : 0) - (s.keys.up ? 1 : 0);
        if (mx !== 0 || my !== 0) {
          const mag = Math.hypot(mx, my);
          carrier.x = clamp(carrier.x + (mx / mag) * 130 * dt, PAD + 14, PITCH_W - PAD - 14);
          carrier.y = clamp(carrier.y + (my / mag) * 130 * dt, PAD + 14, PITCH_H - PAD - 14);
        }
      }

      // Compute dynamic targets for attackers based on formation + ball shift
      const formSpec = FORMATIONS[s.formation];
      const ballNormX = (s.ballX - PAD) / (PITCH_W - PAD * 2);
      const ballNormY = (s.ballY - PAD) / (PITCH_H - PAD * 2);

      for (let i = 0; i < 11; i += 1) {
        const ag = s.agents[i];
        const spec = formSpec[i];
        if (!ag || !spec) continue;
        ag.role = spec.role;
        if (i === s.carrierIdx && !s.ballInFlight) {
          ag.state = 'CARRY';
          ag.tx = ag.x;
          ag.ty = ag.y;
          ag.intentX = clamp(ag.x + 42, PAD, PITCH_W - PAD);
          ag.intentY = ag.y;
        } else {
          const shiftX = (ballNormX - 0.45) * 0.16;
          const shiftY = (ballNormY - 0.5) * 0.14;
          const nx = clamp(spec.nx + (i === 0 ? 0 : shiftX), 0.05, 0.9);
          const ny = clamp(spec.ny + (i === 0 ? 0 : shiftY), 0.08, 0.92);
          ag.tx = toPitchX(nx);
          ag.ty = toPitchY(ny);
          ag.intentX = toPitchX(clamp(nx + spec.runDx, 0.06, 0.94));
          ag.intentY = toPitchY(clamp(ny + spec.runDy, 0.08, 0.92));
          ag.state = Math.hypot(spec.runDx, spec.runDy) > 0.06 ? 'RUN' : 'HOLD';
        }
      }

      // Compute defenders: nearest defender presses, others shift compactly toward ball
      let nearestDefIdx = 12;
      let nearestDefDist = Infinity;
      for (let j = 12; j < 22; j += 1) {
        const def = s.agents[j];
        if (!def) continue;
        const d = Math.hypot(def.x - s.ballX, def.y - s.ballY);
        if (d < nearestDefDist) {
          nearestDefDist = d;
          nearestDefIdx = j;
        }
      }

      for (let j = 11; j < 22; j += 1) {
        const def = s.agents[j];
        const base = DEF_BASE[j - 11];
        if (!def || !base) continue;

        if (j === 11) {
          // Goalkeeper tracks ball Y inside goalmouth
          def.tx = toPitchX(0.95);
          def.ty = clamp(s.ballY, PITCH_H * 0.38, PITCH_H * 0.62);
          def.intentX = def.tx - 16;
          def.intentY = def.ty;
          def.state = 'COVER';
        } else if (j === nearestDefIdx) {
          // Pressing defender commits toward ball carrier
          const dx = s.ballX - def.x;
          const dy = s.ballY - def.y;
          const dist = Math.hypot(dx, dy) || 1;
          const pressStop = 32;
          def.tx = s.ballX - (dx / dist) * pressStop;
          def.ty = s.ballY - (dy / dist) * pressStop;
          def.intentX = s.ballX;
          def.intentY = s.ballY;
          def.state = 'PRESS';
        } else {
          const compactPull = s.formation === 'High Press' ? 0.24 : 0.18;
          const bx = toPitchX(base.nx);
          const by = toPitchY(base.ny);
          def.tx = clamp(bx + (s.ballX - bx) * compactPull, PAD + 40, PITCH_W - PAD - 28);
          def.ty = clamp(by + (s.ballY - by) * compactPull, PAD + 18, PITCH_H - PAD - 18);
          def.intentX = def.tx + (s.ballX - def.tx) * 0.28;
          def.intentY = def.ty + (s.ballY - def.ty) * 0.28;
          def.state = 'COVER';
        }
      }

      // Critically damped spring reposition for all 22 agents
      const stiffness = calmMode ? 12 : 28;
      const damping = calmMode ? 7.5 : 10.5;
      for (let i = 0; i < 22; i += 1) {
        const ag = s.agents[i];
        if (!ag) continue;
        if (i === s.carrierIdx && !s.ballInFlight) continue;
        const ax = (ag.tx - ag.x) * stiffness - ag.vx * damping;
        const ay = (ag.ty - ag.y) * stiffness - ag.vy * damping;
        ag.vx += ax * dt;
        ag.vy += ay * dt;
        ag.x += ag.vx * dt;
        ag.y += ag.vy * dt;
      }

      // Ball physics
      if (s.ballInFlight) {
        s.ballX += s.ballVx * dt;
        s.ballY += s.ballVy * dt;

        if (s.ballShotActive) {
          // Check goalkeeper save
          const gk = s.agents[11];
          if (gk && Math.hypot(s.ballX - gk.x, s.ballY - gk.y) < 16) {
            s.ballInFlight = false;
            s.ballShotActive = false;
            s.carrierIdx = 6;
            const resetCarrier = s.agents[6];
            if (resetCarrier) {
              s.ballX = resetCarrier.x;
              s.ballY = resetCarrier.y;
            }
            setHud((h) => ({ ...h, lastEvent: 'GK SAVED! Reset to midfield — create an angle.' }));
          } else if (s.ballX >= PITCH_W - PAD) {
            const inMouth = s.ballY >= PITCH_H * 0.35 && s.ballY <= PITCH_H * 0.65;
            s.ballInFlight = false;
            s.ballShotActive = false;
            if (inMouth) {
              s.goals += 1;
              s.goalFlash = 0.6;
              const stars =
                (s.passes >= 3 ? 1 : 0) + (s.beatHighPress ? 1 : 0) + (s.goals >= 1 ? 1 : 0);
              s.stars = stars;
              setHud((h) => ({
                ...h,
                goals: s.goals,
                stars,
                lastEvent: `GOAL SCORED! (${s.goals} total) — Star Challenge ${stars}/3`,
              }));
            }
            s.carrierIdx = 6;
            const c = s.agents[6];
            if (c) {
              s.ballX = c.x;
              s.ballY = c.y;
            }
          } else if (s.ballY < PAD || s.ballY > PITCH_H - PAD) {
            s.ballInFlight = false;
            s.ballShotActive = false;
          }
        } else {
          // Check defender interception
          let intercepted = false;
          for (let j = 12; j < 22; j += 1) {
            const def = s.agents[j];
            if (!def) continue;
            if (Math.hypot(s.ballX - def.x, s.ballY - def.y) < 13) {
              intercepted = true;
              break;
            }
          }
          if (intercepted) {
            s.ballInFlight = false;
            s.passes = 0;
            s.carrierIdx = 6;
            const c = s.agents[6];
            if (c) {
              s.ballX = c.x;
              s.ballY = c.y;
            }
            setHud((h) => ({
              ...h,
              passes: 0,
              lastEvent: 'INTERCEPTED! Switch formation to open wider lanes.',
            }));
          } else {
            const recv = s.agents[s.ballTargetIdx];
            if (recv && Math.hypot(s.ballX - recv.x, s.ballY - recv.y) < 18) {
              s.ballInFlight = false;
              s.carrierIdx = s.ballTargetIdx;
              s.ballX = recv.x;
              s.ballY = recv.y;
              s.passes += 1;
              if (s.formation === 'High Press' && s.passes >= 2) {
                s.beatHighPress = true;
              }
              const stars =
                (s.passes >= 3 ? 1 : 0) + (s.beatHighPress ? 1 : 0) + (s.goals >= 1 ? 1 : 0);
              s.stars = stars;
              setHud((h) => ({
                ...h,
                passes: s.passes,
                stars,
                carrierRole: recv.role,
                lastEvent: `PASS COMPLETED TO ${recv.role} (Chain: ${s.passes})`,
              }));
            } else if (
              s.ballX < PAD ||
              s.ballX > PITCH_W - PAD ||
              s.ballY < PAD ||
              s.ballY > PITCH_H - PAD
            ) {
              s.ballInFlight = false;
            }
          }
        }
      } else if (carrier) {
        s.ballX = carrier.x + 8;
        s.ballY = carrier.y;
      }

      // --- RENDER ---
      const dpr = getToyDpr(qualityTier);
      const targetW = Math.round(PITCH_W * dpr);
      const targetH = Math.round(PITCH_H * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const isBlockout = xrayMode === 'Blockout';
      const isSystems = xrayMode === 'Systems';
      const isNumbers = xrayMode === 'Numbers';

      ctx.fillStyle = isBlockout ? '#1A1C22' : '#132A1E';
      ctx.fillRect(0, 0, PITCH_W, PITCH_H);

      if (isBlockout || isSystems) {
        drawDraftingGrid(ctx, PITCH_W, PITCH_H, 32, isBlockout ? '#2D313B' : '#1D3E2D');
      } else {
        // Subtle matte turf bands (flat discrete colors, zero gradients)
        for (let b = 0; b < 10; b += 1) {
          if (b % 2 === 0) continue;
          const bw = (PITCH_W - PAD * 2) / 10;
          ctx.fillStyle = '#163123';
          ctx.fillRect(PAD + b * bw, PAD, bw, PITCH_H - PAD * 2);
        }
      }

      // Pitch markings
      const lineCol = isBlockout ? '#8A8F98' : '#F5F7F2';
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(PAD, PAD, PITCH_W - PAD * 2, PITCH_H - PAD * 2);
      // Halfway line + circle
      ctx.beginPath();
      ctx.moveTo(PITCH_W / 2, PAD);
      ctx.lineTo(PITCH_W / 2, PITCH_H - PAD);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(PITCH_W / 2, PITCH_H / 2, 42, 0, Math.PI * 2);
      ctx.stroke();
      // Left & right penalty boxes
      ctx.strokeRect(PAD, PITCH_H / 2 - 76, 86, 152);
      ctx.strokeRect(PITCH_W - PAD - 86, PITCH_H / 2 - 76, 86, 152);
      // Attacking goal target zone (right)
      ctx.fillStyle = s.goalFlash > 0 && !calmMode ? '#C6F432' : 'rgba(242, 183, 5, 0.16)';
      ctx.fillRect(PITCH_W - PAD, PITCH_H * 0.35, 14, PITCH_H * 0.3);
      ctx.strokeStyle = '#F2B705';
      ctx.strokeRect(PITCH_W - PAD, PITCH_H * 0.35, 14, PITCH_H * 0.3);

      // Live Pass Lanes from carrier to 4 best teammates
      const curCarrier = s.agents[s.carrierIdx];
      if (curCarrier) {
        for (let i = 1; i < 11; i += 1) {
          if (i === s.carrierIdx) continue;
          const mate = s.agents[i];
          if (!mate) continue;
          const dist = Math.hypot(mate.x - curCarrier.x, mate.y - curCarrier.y);
          if (dist > 310) continue;

          let minDefDist = 999;
          for (let j = 11; j < 22; j += 1) {
            const def = s.agents[j];
            if (!def) continue;
            const d = pointToSegmentDist(def.x, def.y, curCarrier.x, curCarrier.y, mate.x, mate.y);
            if (d < minDefDist) minDefDist = d;
          }

          const pct = Math.round(clamp((minDefDist / 48) * 100 - dist * 0.08, 12, 97));
          if (!isSystems && !isNumbers && pct < 52) continue;

          ctx.save();
          ctx.strokeStyle =
            pct >= 72 ? '#C6F432' : pct >= 48 ? '#F2B705' : 'rgba(138, 143, 152, 0.45)';
          ctx.lineWidth = pct >= 72 ? 1.75 : 1.1;
          if (pct < 72) ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(curCarrier.x, curCarrier.y);
          ctx.lineTo(mate.x, mate.y);
          ctx.stroke();
          ctx.setLineDash([]);

          if (isNumbers) {
            const mx = (curCarrier.x + mate.x) * 0.5;
            const my = (curCarrier.y + mate.y) * 0.5;
            ctx.font = '10px "Fragment Mono", monospace';
            ctx.fillStyle = pct >= 72 ? '#C6F432' : '#F2B705';
            ctx.fillText(`${pct}%`, mx + 3, my - 3);
          }
          ctx.restore();
        }
      }

      // Draw AI Intent Arrows for all outfield agents
      for (let i = 0; i < 22; i += 1) {
        const ag = s.agents[i];
        if (!ag) continue;
        const dx = ag.intentX - ag.x;
        const dy = ag.intentY - ag.y;
        const len = Math.hypot(dx, dy);
        if (len < 10) continue;

        ctx.save();
        const isPress = ag.state === 'PRESS';
        ctx.strokeStyle =
          ag.team === 'atk'
            ? isSystems
              ? '#C6F432'
              : 'rgba(53, 181, 88, 0.72)'
            : isPress
              ? '#F2B705'
              : 'rgba(138, 143, 152, 0.55)';
        ctx.lineWidth = isPress ? 1.75 : 1.25;
        ctx.beginPath();
        ctx.moveTo(ag.x, ag.y);
        ctx.lineTo(ag.intentX, ag.intentY);
        ctx.stroke();

        // Arrowhead
        const ang = Math.atan2(dy, dx);
        ctx.beginPath();
        ctx.moveTo(ag.intentX, ag.intentY);
        ctx.lineTo(ag.intentX - Math.cos(ang - 0.45) * 6, ag.intentY - Math.sin(ang - 0.45) * 6);
        ctx.lineTo(ag.intentX - Math.cos(ang + 0.45) * 6, ag.intentY - Math.sin(ang + 0.45) * 6);
        ctx.closePath();
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fill();

        if (isSystems && isPress) {
          ctx.strokeStyle = '#C6F432';
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.arc(ag.x, ag.y, 44, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
      }

      // Draw 22 agents
      for (let i = 0; i < 22; i += 1) {
        const ag = s.agents[i];
        if (!ag) continue;
        const isCarrier = i === s.carrierIdx;

        ctx.save();
        const fillCol = isBlockout
          ? ag.team === 'atk'
            ? '#3A3F4B'
            : '#23262F'
          : ag.team === 'atk'
            ? isCarrier
              ? '#F2B705'
              : '#35B558'
            : '#1A1C22';

        const strokeCol = isCarrier
          ? '#F5F7F2'
          : ag.team === 'atk'
            ? '#F5F7F2'
            : '#8A8F98';

        ctx.fillStyle = fillCol;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = isCarrier ? 2.2 : 1.5;

        if (isBlockout) {
          ctx.fillRect(ag.x - 9, ag.y - 9, 18, 18);
          ctx.strokeRect(ag.x - 9, ag.y - 9, 18, 18);
        } else {
          ctx.beginPath();
          ctx.arc(ag.x, ag.y, isCarrier ? 10.5 : 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        ctx.font = '9px "Fragment Mono", monospace';
        ctx.fillStyle = isCarrier && !isBlockout ? '#0C0D10' : '#F5F7F2';
        ctx.textAlign = 'center';
        ctx.fillText(ag.role, ag.x, ag.y + 3);

        if (isSystems) {
          ctx.fillStyle = ag.state === 'PRESS' ? '#F2B705' : '#C6F432';
          ctx.fillText(ag.state, ag.x, ag.y - 13);
        }
        ctx.restore();
      }

      // Ball
      ctx.fillStyle = '#F5F7F2';
      ctx.strokeStyle = '#0C0D10';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(s.ballX, s.ballY, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Numbers overlay: live xG & pitch dimensions
      if (isNumbers && curCarrier) {
        const distToGoal = Math.hypot(PITCH_W - PAD - curCarrier.x, PITCH_H * 0.5 - curCarrier.y);
        const xg = clamp(0.68 - distToGoal / 640, 0.04, 0.65);
        ctx.font = '11px "Fragment Mono", monospace';
        ctx.fillStyle = '#C6F432';
        ctx.fillText(`xG EST: ${xg.toFixed(2)}  |  FORMATION: ${s.formation}  |  PITCH: 105m × 68m`, PAD + 8, PAD + 16);
      }

      ctx.restore();
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [applyFormation, calmMode, executeSmartAction, qualityTier, shootAtGoal, xrayMode]);

  const handlePitchClick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * PITCH_W;
    const y = ((e.clientY - rect.top) / rect.height) * PITCH_H;

    // Clicking inside right goal / penalty mouth triggers a shot
    if (x >= PITCH_W - PAD - 56 && y >= PITCH_H * 0.25 && y <= PITCH_H * 0.75) {
      shootAtGoal(y);
      return;
    }

    // Otherwise find nearest attacking teammate to pass to
    const s = simRef.current;
    let bestIdx = -1;
    let bestDist = 72;
    for (let i = 0; i < 11; i += 1) {
      if (i === s.carrierIdx) continue;
      const mate = s.agents[i];
      if (!mate) continue;
      const d = Math.hypot(mate.x - x, mate.y - y);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    if (bestIdx >= 0) {
      kickPassTo(bestIdx);
    } else {
      executeSmartAction();
    }
  };

  return (
    <div
      ref={containerRef}
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}
    >
      {/* Formation Switcher & Star Challenge Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 'var(--space-2)',
        }}
      >
        <div
          role="group"
          aria-label="Squad formation selector"
          style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}
        >
          {FORMATION_LIST.map((f) => (
            <button
              key={f}
              type="button"
              className={`btn btn-sm ${formation === f ? 'btn-primary' : ''}`}
              aria-pressed={formation === f}
              onClick={() => applyFormation(f)}
            >
              {f}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', alignItems: 'center' }}>
          <span className="badge">ILLUSTRATIVE · INVENTED VALUES</span>
          <span className="badge badge-accent">STARS: {hud.stars} / 3</span>
          <span className="badge">PASSES: {hud.passes}</span>
          <span className="badge">GOALS: {hud.goals}</span>
        </div>
      </div>

      {/* Tactical Pitch Canvas */}
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="application"
        aria-label="Soccer Super Striker tactical pitch. Click a teammate to pass, click the right goal to shoot, or press Space for smart pass and F to switch formation."
        onPointerDown={handlePitchClick}
        style={{
          width: '100%',
          height: 'auto',
          aspectRatio: `${PITCH_W} / ${PITCH_H}`,
          display: 'block',
          border: '1px solid var(--color-border-interactive)',
          cursor: 'pointer',
          touchAction: 'none',
        }}
      />

      {/* Action Controls & Live Feed */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 'var(--space-2)',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={executeSmartAction}
          >
            Pass / Advance (Space)
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => shootAtGoal()}
          >
            Shoot Goal
          </button>
        </div>

        <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
          {hud.lastEvent}
        </span>
      </div>
    </div>
  );
}
