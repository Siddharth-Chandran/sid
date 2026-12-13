'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { InteractiveToyProps } from '@/components/toys/registry';
import { usePlaytestStore } from '@/lib/store';
import {
  clamp,
  createGamepadSnapshot,
  drawDraftingGrid,
  getToyDpr,
  readGamepadInto,
} from './toyUtils';

type MutationRule = 'velocity' | 'split' | 'arc';

interface KilnProjectile {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  owner: 1 | 2;
  mutated: boolean;
  gravity: number;
  teleportedCooldown: number;
  color: string;
  radius: number;
}

interface KilnTarget {
  id: number;
  x: number;
  y: number;
  r: number;
  lit: boolean;
  litTimer: number;
  label: string;
}

const ARENA_W = 720;
const ARENA_H = 360;
const MAX_PROJS = 20;

const MUTATION_SPECS: Record<
  MutationRule,
  { label: string; badge: string; desc: string }
> = {
  velocity: {
    label: 'Velocity 1.7x',
    badge: 'VEL ×1.7',
    desc: 'Exit mouth accelerates projectile 1.7x along partner angle.',
  },
  split: {
    label: 'Tri-Split',
    badge: 'SPLIT ×3',
    desc: 'Exit mouth splits projectile into 3 fanned ceramic shards.',
  },
  arc: {
    label: 'Lob Arc',
    badge: 'GRAV ARC',
    desc: 'Exit mouth adds parabolic gravity to clear central kiln walls.',
  },
};

export function TeliXPotToy({
  xrayMode,
  qualityTier,
  calmMode,
  onInteract,
}: InteractiveToyProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [mutation, setMutation] = useState<MutationRule>('velocity');
  const [hud, setHud] = useState({
    teleports: 0,
    targetsLit: 0,
    p1Active: false,
    p2Active: false,
    coopUnlocked: false,
    lastExitSpeed: 0,
  });

  const simRef = useRef({
    mutation: 'velocity' as MutationRule,
    // P1 left ceramic kiln mouth (#E85D3F)
    p1X: 96,
    p1Y: ARENA_H * 0.5,
    p1Angle: 0,
    // P2 right ceramic kiln mouth (#24B5B0)
    p2X: ARENA_W - 96,
    p2Y: ARENA_H * 0.5,
    p2Angle: Math.PI,
    p1Acted: false,
    p2Acted: false,
    coopTriggered: false,
    teleports: 0,
    lastExitSpeed: 0,
    portalPulse1: 0,
    portalPulse2: 0,
    // Central kiln baffle wall (forces portal use to hit shielded chimes)
    wall: { x: ARENA_W * 0.5 - 10, y: 108, w: 20, h: 144 },
    targets: [
      { id: 1, x: ARENA_W * 0.5, y: 52, r: 17, lit: false, litTimer: 0, label: 'CHIME_N' },
      { id: 2, x: ARENA_W * 0.5, y: ARENA_H - 52, r: 17, lit: false, litTimer: 0, label: 'CHIME_S' },
      { id: 3, x: ARENA_W - 210, y: 82, r: 16, lit: false, litTimer: 0, label: 'KILN_A' },
      { id: 4, x: 210, y: ARENA_H - 82, r: 16, lit: false, litTimer: 0, label: 'KILN_B' },
    ] as KilnTarget[],
    projs: Array.from({ length: MAX_PROJS }, (): KilnProjectile => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      owner: 1,
      mutated: false,
      gravity: 0,
      teleportedCooldown: 0,
      color: '#E85D3F',
      radius: 6,
    })),
    keys: {
      w: false,
      s: false,
      a: false,
      d: false,
      up: false,
      down: false,
      left: false,
      right: false,
    },
    gp: createGamepadSnapshot(),
    prevGpSouth: false,
  });

  const checkCoopUnlock = useCallback(() => {
    const s = simRef.current;
    if (s.p1Acted && s.p2Acted && !s.coopTriggered) {
      s.coopTriggered = true;
      usePlaytestStore.getState().unlockAchievement('co-op-required');
    }
    const litCount = s.targets.filter((t) => t.lit).length;
    setHud({
      teleports: s.teleports,
      targetsLit: litCount,
      p1Active: s.p1Acted,
      p2Active: s.p2Acted,
      coopUnlocked: s.coopTriggered,
      lastExitSpeed: Math.round(s.lastExitSpeed),
    });
  }, []);

  const spawnProj = useCallback(
    (
      x: number,
      y: number,
      vx: number,
      vy: number,
      owner: 1 | 2,
      mutated: boolean,
      gravity: number,
      cooldown: number
    ) => {
      const s = simRef.current;
      for (let i = 0; i < MAX_PROJS; i += 1) {
        const p = s.projs[i];
        if (p && !p.active) {
          p.active = true;
          p.x = x;
          p.y = y;
          p.vx = vx;
          p.vy = vy;
          p.owner = owner;
          p.mutated = mutated;
          p.gravity = gravity;
          p.teleportedCooldown = cooldown;
          p.color = mutated ? '#C6F432' : owner === 1 ? '#E85D3F' : '#24B5B0';
          p.radius = mutated ? 7 : 6;
          return;
        }
      }
    },
    []
  );

  const fireFromPlayer = useCallback(
    (player: 1 | 2, aimDirectlyAtPartner = false) => {
      const s = simRef.current;
      const speed = 320;
      if (player === 1) {
        s.p1Acted = true;
        const ang = aimDirectlyAtPartner
          ? Math.atan2(s.p2Y - s.p1Y, s.p2X - s.p1X)
          : s.p1Angle;
        s.p1Angle = ang;
        spawnProj(
          s.p1X + Math.cos(ang) * 28,
          s.p1Y + Math.sin(ang) * 28,
          Math.cos(ang) * speed,
          Math.sin(ang) * speed,
          1,
          false,
          0,
          0.16
        );
      } else {
        s.p2Acted = true;
        const ang = aimDirectlyAtPartner
          ? Math.atan2(s.p1Y - s.p2Y, s.p1X - s.p2X)
          : s.p2Angle;
        s.p2Angle = ang;
        spawnProj(
          s.p2X + Math.cos(ang) * 28,
          s.p2Y + Math.sin(ang) * 28,
          Math.cos(ang) * speed,
          Math.sin(ang) * speed,
          2,
          false,
          0,
          0.16
        );
      }
      onInteract();
      checkCoopUnlock();
    },
    [checkCoopUnlock, onInteract, spawnProj]
  );

  const selectMutation = useCallback(
    (next: MutationRule) => {
      simRef.current.mutation = next;
      setMutation(next);
      onInteract();
    },
    [onInteract]
  );

  // Dual-player keyboard listener (P1: WASD + Space/F, P2: Arrows + Enter/Shift)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const s = simRef.current;
      const k = e.key.toLowerCase();

      if (k === 'w') {
        s.keys.w = true;
        s.p1Acted = true;
      } else if (k === 's') {
        s.keys.s = true;
        s.p1Acted = true;
      } else if (k === 'a') {
        s.keys.a = true;
        s.p1Acted = true;
      } else if (k === 'd') {
        s.keys.d = true;
        s.p1Acted = true;
      } else if (k === 'arrowup') {
        if (containerRef.current?.contains(document.activeElement)) e.preventDefault();
        s.keys.up = true;
        s.p2Acted = true;
      } else if (k === 'arrowdown') {
        if (containerRef.current?.contains(document.activeElement)) e.preventDefault();
        s.keys.down = true;
        s.p2Acted = true;
      } else if (k === 'arrowleft') {
        s.keys.left = true;
        s.p2Acted = true;
      } else if (k === 'arrowright') {
        s.keys.right = true;
        s.p2Acted = true;
      } else if (k === 'f' || (k === ' ' && containerRef.current?.contains(document.activeElement))) {
        if (k === ' ') e.preventDefault();
        fireFromPlayer(1);
      } else if (k === 'enter' && containerRef.current?.contains(document.activeElement)) {
        e.preventDefault();
        fireFromPlayer(2);
      }
      checkCoopUnlock();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const s = simRef.current;
      const k = e.key.toLowerCase();
      if (k === 'w') s.keys.w = false;
      if (k === 's') s.keys.s = false;
      if (k === 'a') s.keys.a = false;
      if (k === 'd') s.keys.d = false;
      if (k === 'arrowup') s.keys.up = false;
      if (k === 'arrowdown') s.keys.down = false;
      if (k === 'arrowleft') s.keys.left = false;
      if (k === 'arrowright') s.keys.right = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [checkCoopUnlock, fireFromPlayer]);

  // Main physics & render loop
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

      if (s.portalPulse1 > 0) s.portalPulse1 = Math.max(0, s.portalPulse1 - dt * 2.5);
      if (s.portalPulse2 > 0) s.portalPulse2 = Math.max(0, s.portalPulse2 - dt * 2.5);

      // P1 keyboard move/aim
      if (s.keys.w) s.p1Y = clamp(s.p1Y - 160 * dt, 44, ARENA_H - 44);
      if (s.keys.s) s.p1Y = clamp(s.p1Y + 160 * dt, 44, ARENA_H - 44);
      if (s.keys.a) s.p1Angle -= 2.2 * dt;
      if (s.keys.d) s.p1Angle += 2.2 * dt;

      // P2 keyboard move/aim
      if (s.keys.up) s.p2Y = clamp(s.p2Y - 160 * dt, 44, ARENA_H - 44);
      if (s.keys.down) s.p2Y = clamp(s.p2Y + 160 * dt, 44, ARENA_H - 44);
      if (s.keys.left) s.p2Angle -= 2.2 * dt;
      if (s.keys.right) s.p2Angle += 2.2 * dt;

      // Gamepad drives P2 simultaneously with Mouse/WASD P1
      if (readGamepadInto(s.gp, 0)) {
        if (s.gp.ly !== 0) {
          s.p2Y = clamp(s.p2Y + s.gp.ly * 170 * dt, 44, ARENA_H - 44);
          s.p2Acted = true;
          checkCoopUnlock();
        }
        if (s.gp.lx !== 0) {
          s.p2Angle += s.gp.lx * 2.3 * dt;
          s.p2Acted = true;
          checkCoopUnlock();
        }
        if (s.gp.south && !s.prevGpSouth) {
          fireFromPlayer(2);
        }
        s.prevGpSouth = s.gp.south;
      }

      // Update targets
      for (let i = 0; i < s.targets.length; i += 1) {
        const t = s.targets[i];
        if (t && t.litTimer > 0) {
          t.litTimer = Math.max(0, t.litTimer - dt);
        }
      }

      // Update projectiles & mouth-to-mouth teleportation
      let stateChanged = false;
      for (let i = 0; i < MAX_PROJS; i += 1) {
        const p = s.projs[i];
        if (!p || !p.active) continue;

        if (p.teleportedCooldown > 0) {
          p.teleportedCooldown = Math.max(0, p.teleportedCooldown - dt);
        }

        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Bounds check
        if (p.x < 8 || p.x > ARENA_W - 8 || p.y < 8 || p.y > ARENA_H - 8) {
          p.active = false;
          continue;
        }

        // Central kiln baffle wall bounce
        const w = s.wall;
        if (
          p.x + p.radius >= w.x &&
          p.x - p.radius <= w.x + w.w &&
          p.y + p.radius >= w.y &&
          p.y - p.radius <= w.y + w.h
        ) {
          p.vx = -p.vx;
          p.x = p.vx > 0 ? w.x + w.w + p.radius + 1 : w.x - p.radius - 1;
        }

        // Mouth entry -> teleport out partner mouth & mutate!
        if (p.teleportedCooldown <= 0) {
          const distP1 = Math.hypot(p.x - s.p1X, p.y - s.p1Y);
          const distP2 = Math.hypot(p.x - s.p2X, p.y - s.p2Y);

          const enterP1 = distP1 < 24;
          const enterP2 = distP2 < 24;

          if (enterP1 || enterP2) {
            const exitX = enterP1 ? s.p2X : s.p1X;
            const exitY = enterP1 ? s.p2Y : s.p1Y;
            const exitAng = enterP1 ? s.p2Angle : s.p1Angle;
            const baseSpeed = Math.hypot(p.vx, p.vy);

            s.teleports += 1;
            s.portalPulse1 = 1;
            s.portalPulse2 = 1;
            stateChanged = true;

            if (s.mutation === 'velocity') {
              const outSpeed = clamp(baseSpeed * 1.7, 360, 620);
              p.x = exitX + Math.cos(exitAng) * 30;
              p.y = exitY + Math.sin(exitAng) * 30;
              p.vx = Math.cos(exitAng) * outSpeed;
              p.vy = Math.sin(exitAng) * outSpeed;
              p.mutated = true;
              p.color = '#C6F432';
              p.radius = 7.5;
              p.teleportedCooldown = 0.25;
              s.lastExitSpeed = outSpeed;
            } else if (s.mutation === 'split') {
              const outSpeed = 370;
              p.x = exitX + Math.cos(exitAng) * 30;
              p.y = exitY + Math.sin(exitAng) * 30;
              p.vx = Math.cos(exitAng) * outSpeed;
              p.vy = Math.sin(exitAng) * outSpeed;
              p.mutated = true;
              p.color = '#C6F432';
              p.teleportedCooldown = 0.25;
              s.lastExitSpeed = outSpeed;
              spawnProj(
                exitX + Math.cos(exitAng + 0.34) * 30,
                exitY + Math.sin(exitAng + 0.34) * 30,
                Math.cos(exitAng + 0.34) * outSpeed,
                Math.sin(exitAng + 0.34) * outSpeed,
                p.owner,
                true,
                0,
                0.28
              );
              spawnProj(
                exitX + Math.cos(exitAng - 0.34) * 30,
                exitY + Math.sin(exitAng - 0.34) * 30,
                Math.cos(exitAng - 0.34) * outSpeed,
                Math.sin(exitAng - 0.34) * outSpeed,
                p.owner,
                true,
                0,
                0.28
              );
            } else {
              // arc mutation
              const outSpeed = 380;
              p.x = exitX + Math.cos(exitAng) * 30;
              p.y = exitY + Math.sin(exitAng) * 30;
              p.vx = Math.cos(exitAng) * outSpeed;
              p.vy = Math.sin(exitAng) * outSpeed - 170;
              p.gravity = 420;
              p.mutated = true;
              p.color = '#C6F432';
              p.radius = 7.5;
              p.teleportedCooldown = 0.25;
              s.lastExitSpeed = outSpeed;
            }
          }
        }

        // Target chime hits
        for (let ti = 0; ti < s.targets.length; ti += 1) {
          const t = s.targets[ti];
          if (!t) continue;
          if (Math.hypot(p.x - t.x, p.y - t.y) <= t.r + p.radius) {
            t.lit = true;
            t.litTimer = 0.5;
            p.active = false;
            stateChanged = true;
            break;
          }
        }
      }

      if (stateChanged) {
        checkCoopUnlock();
      }

      // --- RENDER ---
      const dpr = getToyDpr(qualityTier);
      const targetW = Math.round(ARENA_W * dpr);
      const targetH = Math.round(ARENA_H * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const isBlockout = xrayMode === 'Blockout';
      const isSystems = xrayMode === 'Systems';
      const isNumbers = xrayMode === 'Numbers';

      ctx.fillStyle = isBlockout ? '#1A1C22' : '#1F1917';
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);
      drawDraftingGrid(ctx, ARENA_W, ARENA_H, 32, isBlockout ? '#2D313B' : '#2C2421');

      // Portal link curve (always subtly shown, highlighted in Systems)
      ctx.save();
      ctx.strokeStyle = isSystems ? '#C6F432' : 'rgba(247, 239, 230, 0.24)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = isSystems ? 1.75 : 1;
      ctx.beginPath();
      ctx.moveTo(s.p1X, s.p1Y);
      ctx.quadraticCurveTo(ARENA_W * 0.5, 36, s.p2X, s.p2Y);
      ctx.stroke();
      ctx.setLineDash([]);
      if (isSystems) {
        ctx.font = '10px "Fragment Mono", monospace';
        ctx.fillStyle = '#C6F432';
        ctx.textAlign = 'center';
        ctx.fillText(`PORTAL PIPE: IN -> [${MUTATION_SPECS[s.mutation].badge}] -> OUT`, ARENA_W * 0.5, 24);
      }
      ctx.restore();

      // Central ceramic baffle wall
      ctx.fillStyle = isBlockout ? '#3A3F4B' : '#352B27';
      ctx.strokeStyle = isBlockout ? '#8A8F98' : '#735D53';
      ctx.lineWidth = 1.5;
      ctx.fillRect(s.wall.x, s.wall.y, s.wall.w, s.wall.h);
      ctx.strokeRect(s.wall.x, s.wall.y, s.wall.w, s.wall.h);

      // Puzzle chime targets
      for (let i = 0; i < s.targets.length; i += 1) {
        const t = s.targets[i];
        if (!t) continue;
        ctx.save();
        ctx.fillStyle = t.lit
          ? isBlockout
            ? '#E9E7E1'
            : '#C6F432'
          : isBlockout
            ? '#2A2D36'
            : '#2C2320';
        ctx.strokeStyle = t.lit ? '#0C0D10' : '#F7EFE6';
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = '9px "Fragment Mono", monospace';
        ctx.fillStyle = t.lit ? '#0C0D10' : '#F7EFE6';
        ctx.textAlign = 'center';
        ctx.fillText(t.lit ? 'LIT' : t.label, t.x, t.y + 3);
        ctx.restore();
      }

      // Helper to draw ceramic kiln mouth
      const drawKilnMouth = (
        x: number,
        y: number,
        angle: number,
        color: string,
        label: string,
        pulse: number
      ) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);

        // Aim guide ray
        ctx.strokeStyle = isSystems ? '#C6F432' : color;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(24, 0);
        ctx.lineTo(135, 0);
        ctx.stroke();
        ctx.setLineDash([]);

        if (isBlockout) {
          ctx.fillStyle = '#3A3F4B';
          ctx.strokeStyle = '#8A8F98';
          ctx.lineWidth = 1.5;
          ctx.fillRect(-20, -20, 40, 40);
          ctx.strokeRect(-20, -20, 40, 40);
          ctx.fillStyle = '#E9E7E1';
          ctx.fillRect(14, -8, 12, 16);
        } else {
          // Sculptural clay kiln rim
          const ringBoost = calmMode ? 0 : pulse * 4;
          ctx.fillStyle = '#2B221F';
          ctx.strokeStyle = color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 22 + ringBoost, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Mouth opening cavity
          ctx.fillStyle = '#0C0D10';
          ctx.beginPath();
          ctx.arc(4, 0, 12, 0, Math.PI * 2);
          ctx.fill();

          // Glazed lip nozzle
          ctx.fillStyle = color;
          ctx.fillRect(14, -10, 11, 20);
        }
        ctx.restore();

        // Upright label
        ctx.font = '10px "Fragment Mono", monospace';
        ctx.fillStyle = isBlockout ? '#E9E7E1' : color;
        ctx.textAlign = 'center';
        ctx.fillText(label, x, y + 36);
        if (isNumbers) {
          const deg = Math.round(((angle * 180) / Math.PI + 360) % 360);
          ctx.fillStyle = '#C6F432';
          ctx.fillText(`${deg}°`, x, y - 28);
        }
      };

      drawKilnMouth(s.p1X, s.p1Y, s.p1Angle, '#E85D3F', 'P1 MOUTH (WASD/MOUSE)', s.portalPulse1);
      drawKilnMouth(s.p2X, s.p2Y, s.p2Angle, '#24B5B0', 'P2 MOUTH (ARROWS/PAD)', s.portalPulse2);

      // Projectiles
      for (let i = 0; i < MAX_PROJS; i += 1) {
        const p = s.projs[i];
        if (!p || !p.active) continue;
        ctx.save();
        ctx.fillStyle = isBlockout ? '#E9E7E1' : p.color;
        ctx.strokeStyle = '#0C0D10';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (isNumbers) {
          const spd = Math.round(Math.hypot(p.vx, p.vy));
          ctx.font = '9px "Fragment Mono", monospace';
          ctx.fillStyle = '#C6F432';
          ctx.fillText(`${spd}px/s`, p.x + 8, p.y - 4);
        }
        ctx.restore();
      }

      ctx.restore();
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [calmMode, checkCoopUnlock, fireFromPlayer, qualityTier, xrayMode]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * ARENA_W;
    const y = ((e.clientY - rect.top) / rect.height) * ARENA_H;
    const s = simRef.current;
    // Left half steers P1 nozzle; right half steers P2 nozzle for effortless touch/mouse dual testing
    if (x < ARENA_W * 0.5) {
      s.p1Angle = Math.atan2(y - s.p1Y, x - s.p1X);
    } else {
      s.p2Angle = Math.atan2(y - s.p2Y, x - s.p2X);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * ARENA_W;
    const y = ((e.clientY - rect.top) / rect.height) * ARENA_H;
    const s = simRef.current;

    if (x < ARENA_W * 0.5) {
      s.p1Angle = Math.atan2(y - s.p1Y, x - s.p1X);
      fireFromPlayer(1);
    } else {
      s.p2Angle = Math.atan2(y - s.p2Y, x - s.p2X);
      fireFromPlayer(2);
    }
  };

  return (
    <div
      ref={containerRef}
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}
    >
      {/* Honest [[NEEDS]] Shell Banner + Co-Op Status */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 'var(--space-2)',
          padding: 'var(--space-2) var(--space-3)',
          backgroundColor: 'var(--color-bg-ground)',
          border: '1px dashed var(--color-border-interactive)',
        }}
      >
        <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
          Illustrative shell · [[NEEDS: real property mutation rules]]
        </span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          <span
            className="badge"
            style={{
              borderColor: hud.p1Active ? '#E85D3F' : undefined,
              color: hud.p1Active ? '#E85D3F' : undefined,
            }}
          >
            P1: {hud.p1Active ? 'ACTIVE' : 'IDLE'}
          </span>
          <span
            className="badge"
            style={{
              borderColor: hud.p2Active ? '#24B5B0' : undefined,
              color: hud.p2Active ? '#24B5B0' : undefined,
            }}
          >
            P2: {hud.p2Active ? 'ACTIVE' : 'IDLE'}
          </span>
          <span className={`badge ${hud.coopUnlocked ? 'badge-accent' : ''}`}>
            {hud.coopUnlocked ? 'CO-OP SYNCED' : `TELEPORTS: ${hud.teleports}`}
          </span>
          <span className="badge">CHIMES: {hud.targetsLit}/4</span>
        </div>
      </div>

      {/* Mutation Rule Selector (Illustrative Shell) */}
      <div
        role="group"
        aria-label="Illustrative portal mutation mode"
        style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', alignItems: 'center' }}
      >
        {(['velocity', 'split', 'arc'] as MutationRule[]).map((rule) => (
          <button
            key={rule}
            type="button"
            className={`btn btn-sm ${mutation === rule ? 'btn-primary' : ''}`}
            aria-pressed={mutation === rule}
            onClick={() => selectMutation(rule)}
          >
            {MUTATION_SPECS[rule].label}
          </button>
        ))}
        <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
          {MUTATION_SPECS[mutation].desc}
        </span>
      </div>

      {/* Dual-Mouth Arena Canvas */}
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="application"
        aria-label="Teli x Pot two-player mouth-to-mouth portal sandbox. Left side or WASD + Space controls P1 Vermilion mouth. Right side, Arrow keys + Enter, or Gamepad controls P2 Teal mouth."
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        style={{
          width: '100%',
          height: 'auto',
          aspectRatio: `${ARENA_W} / ${ARENA_H}`,
          display: 'block',
          border: '1px solid var(--color-border-interactive)',
          cursor: 'crosshair',
          touchAction: 'none',
        }}
      />

      {/* Explicit P1 & P2 Accessible Controls */}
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
            className="btn btn-sm"
            style={{ borderColor: '#E85D3F', color: '#E85D3F' }}
            onClick={() => fireFromPlayer(1, true)}
          >
            Fire P1 → P2 Mouth (Space)
          </button>
          <button
            type="button"
            className="btn btn-sm"
            style={{ borderColor: '#24B5B0', color: '#24B5B0' }}
            onClick={() => fireFromPlayer(2, true)}
          >
            Fire P2 → P1 Mouth (Enter)
          </button>
        </div>

        <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
          {xrayMode === 'Numbers'
            ? `EXIT VEL: ${hud.lastExitSpeed} px/s · LATENCY: 0ms`
            : 'Both P1 (Mouse/WASD) + P2 (Arrows/Gamepad/Btn) unlock Co-op Sync'}
        </span>
      </div>
    </div>
  );
}
