'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { InteractiveToyProps } from '@/components/toys/registry';
import {
  createGamepadReader,
  getXrayPalette,
  syncCanvasResolution,
  useDocumentHidden,
  usePrefersReducedMotion,
} from './toyUtils';

type HeadPart = 'skull' | 'ram' | 'lantern';
type ArmPart = 'clatter' | 'grapple';
type LegPart = 'shins' | 'springs';

interface PartOption<T extends string> {
  id: T;
  label: string;
  perk: string;
  solveTag: string;
}

const HEAD_OPTIONS: PartOption<HeadPart>[] = [
  { id: 'skull', label: 'Plain Skull', perk: 'Light balance', solveTag: 'No wall break' },
  { id: 'ram', label: 'Horned Ram', perk: 'Smash cracked wall', solveTag: 'Breaks Wall' },
  { id: 'lantern', label: 'Cinder Lantern', perk: 'Reveal lava bridge', solveTag: 'Bridges Lava' },
];

const ARM_OPTIONS: PartOption<ArmPart>[] = [
  { id: 'clatter', label: 'Clatter Hands', perk: 'Comedic wave', solveTag: 'No mantle' },
  { id: 'grapple', label: 'Hook Ribs', perk: 'Mantle high ledge', solveTag: 'Clears Ledge' },
];

const LEG_OPTIONS: PartOption<LegPart>[] = [
  { id: 'shins', label: 'Rattle Shins', perk: 'Steady trot', solveTag: '1.1m hop' },
  { id: 'springs', label: 'Spring Femurs', perk: 'Vault ledge & lava', solveTag: '2.7m vault' },
];

interface RunnerSim {
  x: number;
  y: number; // height above base floor (0..120 px)
  vx: number;
  phase: 'idle' | 'running' | 'mantle' | 'vault' | 'smash' | 'bonk' | 'toasted' | 'cleared';
  timer: number;
  wallBroken: boolean;
  bridgeLit: boolean;
  callout: string;
  clearedCount: number;
}

const LOGICAL_W = 640;
const LOGICAL_H = 260;
const BASE_Y = 205;

export function BoneVoyageToy({
  project,
  xrayMode,
  qualityTier,
  calmMode,
  onInteract,
}: InteractiveToyProps) {
  const [head, setHead] = useState<HeadPart>('skull');
  const [arms, setArms] = useState<ArmPart>('clatter');
  const [legs, setLegs] = useState<LegPart>('shins');
  const [statusLine, setStatusLine] = useState<string>(
    'Swap Head / Arms / Legs to solve all 3 hell-chamber obstacles.'
  );
  const [telemetry, setTelemetry] = useState({
    xMeters: 0,
    yMeters: 0,
    clears: 0,
    phase: 'IDLE',
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const isDocHidden = useDocumentHidden();
  const isCalm = calmMode || reducedMotion;

  const loadoutRef = useRef({ head, arms, legs });
  loadoutRef.current = { head, arms, legs };

  const xrayRef = useRef(xrayMode);
  xrayRef.current = xrayMode;

  const simRef = useRef<RunnerSim>({
    x: 46,
    y: 0,
    vx: 0,
    phase: 'idle',
    timer: 0,
    wallBroken: false,
    bridgeLit: false,
    callout: 'Swap a bone slot or Run Course',
    clearedCount: 0,
  });

  const keysRef = useRef({ left: false, right: false });

  const startRun = useCallback(() => {
    onInteract();
    const { head: h } = loadoutRef.current;
    simRef.current = {
      x: 46,
      y: 0,
      vx: 128,
      phase: 'running',
      timer: 0,
      wallBroken: false,
      bridgeLit: h === 'lantern',
      callout: 'Deploying skeleton...',
      clearedCount: 0,
    };
    setStatusLine('Skeleton traversing obstacle course...');
  }, [onInteract]);

  const resetRunner = useCallback(() => {
    simRef.current = {
      x: 46,
      y: 0,
      vx: 0,
      phase: 'idle',
      timer: 0,
      wallBroken: false,
      bridgeLit: false,
      callout: 'Ready at start gate',
      clearedCount: 0,
    };
    setStatusLine('Skeleton reset to start gate.');
  }, []);

  const selectHead = useCallback(
    (next: HeadPart) => {
      setHead(next);
      loadoutRef.current.head = next;
      onInteract();
      startRun();
    },
    [onInteract, startRun]
  );

  const selectArms = useCallback(
    (next: ArmPart) => {
      setArms(next);
      loadoutRef.current.arms = next;
      onInteract();
      startRun();
    },
    [onInteract, startRun]
  );

  const selectLegs = useCallback(
    (next: LegPart) => {
      setLegs(next);
      loadoutRef.current.legs = next;
      onInteract();
      startRun();
    },
    [onInteract, startRun]
  );

  const cyclePart = useCallback(
    (slot: 'head' | 'arms' | 'legs') => {
      if (slot === 'head') {
        const idx = HEAD_OPTIONS.findIndex((o) => o.id === loadoutRef.current.head);
        const next = HEAD_OPTIONS[(idx + 1) % HEAD_OPTIONS.length];
        if (next) selectHead(next.id);
      } else if (slot === 'arms') {
        const idx = ARM_OPTIONS.findIndex((o) => o.id === loadoutRef.current.arms);
        const next = ARM_OPTIONS[(idx + 1) % ARM_OPTIONS.length];
        if (next) selectArms(next.id);
      } else {
        const idx = LEG_OPTIONS.findIndex((o) => o.id === loadoutRef.current.legs);
        const next = LEG_OPTIONS[(idx + 1) % LEG_OPTIONS.length];
        if (next) selectLegs(next.id);
      }
    },
    [selectArms, selectHead, selectLegs]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      const lower = e.key.toLowerCase();
      if (lower === 'h') {
        e.preventDefault();
        cyclePart('head');
      } else if (lower === 'a') {
        if (e.code === 'KeyA') keysRef.current.left = true;
      } else if (lower === 'd') {
        if (e.code === 'KeyD') keysRef.current.right = true;
      } else if (lower === 'j') {
        e.preventDefault();
        cyclePart('arms');
      } else if (lower === 'k') {
        e.preventDefault();
        cyclePart('legs');
      } else if (e.key === 'ArrowLeft') {
        keysRef.current.left = true;
      } else if (e.key === 'ArrowRight') {
        keysRef.current.right = true;
      } else if (
        e.key === ' ' &&
        target?.tagName !== 'BUTTON' &&
        target?.tagName !== 'A' &&
        document.activeElement?.closest('[data-toy="bone-voyage"]')
      ) {
        e.preventDefault();
        startRun();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.code === 'KeyA') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.code === 'KeyD') keysRef.current.right = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [cyclePart, startRun]);

  useEffect(() => {
    if (isDocHidden) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const readGamepad = createGamepadReader();
    let rafId = 0;
    let lastNow = performance.now();
    let hudTick = 0;
    let timeAcc = 0;

    const drawExtrudedBox = (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      w: number,
      h: number,
      frontColor: string,
      topColor: string,
      sideColor: string,
      strokeColor: string,
      depthX = 12,
      depthY = -9
    ) => {
      // Top 2.5D bevel
      ctx.fillStyle = topColor;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + depthX, y + depthY);
      ctx.lineTo(x + w + depthX, y + depthY);
      ctx.lineTo(x + w, y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Right 2.5D side
      ctx.fillStyle = sideColor;
      ctx.beginPath();
      ctx.moveTo(x + w, y);
      ctx.lineTo(x + w + depthX, y + depthY);
      ctx.lineTo(x + w + depthX, y + h + depthY);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Front face
      ctx.fillStyle = frontColor;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
    };

    const drawScene = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      timeAcc += dt;

      const gp = readGamepad();
      if (gp.connected) {
        if (gp.westJustPressed) cyclePart('head');
        if (gp.northJustPressed) cyclePart('arms');
        if (gp.eastJustPressed) cyclePart('legs');
        if (gp.southJustPressed) startRun();
      }

      const sim = simRef.current;
      const { head: curHead, arms: curArms, legs: curLegs } = loadoutRef.current;
      const mode = xrayRef.current;
      const pal = getXrayPalette(project.slug, mode);

      // Manual horizontal nudge when idle
      const manualDir =
        (keysRef.current.right || gp.axisX > 0.35 ? 1 : 0) -
        (keysRef.current.left || gp.axisX < -0.35 ? 1 : 0);

      if (sim.phase === 'idle' && manualDir !== 0) {
        sim.x = Math.max(36, Math.min(148, sim.x + manualDir * 120 * dt));
      }

      // Autonomous course solver physics
      sim.timer += dt;
      if (sim.phase === 'running') {
        const speed = curLegs === 'springs' ? 142 : 122;
        sim.x += speed * dt;

        // Zone 1: High Ledge at x = 165..255 (ledge height = 56px / 2.4m)
        if (sim.x >= 145 && sim.x < 170 && sim.y < 54) {
          if (curArms === 'grapple') {
            sim.phase = 'mantle';
            sim.timer = 0;
            sim.callout = 'Hook Ribs: Mantle!';
          } else if (curLegs === 'springs') {
            sim.phase = 'vault';
            sim.timer = 0;
            sim.callout = 'Spring Femurs: Vault!';
          } else {
            sim.phase = 'bonk';
            sim.timer = 0;
            sim.callout = 'High Ledge (2.4m): needs Hook Ribs or Spring Femurs!';
            setStatusLine('Blocked at High Ledge (2.4m) — equip Hook Ribs or Spring Femurs.');
          }
        }

        // Step off ledge smoothly onto center stone before lava gap (x = 255..295)
        if (sim.x >= 170 && sim.x < 258) {
          sim.y = 56;
        } else if (sim.x >= 258 && sim.x < 292) {
          sim.y = Math.max(0, sim.y - 240 * dt);
        }

        // Zone 2: Lava Gap at x = 295..405
        if (sim.x >= 288 && sim.x < 405 && sim.y <= 4) {
          if (curLegs === 'springs') {
            sim.phase = 'vault';
            sim.timer = 0;
            sim.callout = 'Spring Femurs: Leap Lava!';
          } else if (curHead === 'lantern') {
            sim.bridgeLit = true;
            sim.y = 2;
            sim.callout = 'Lantern: Bone Bridge Lit!';
            sim.clearedCount = Math.max(sim.clearedCount, 2);
          } else {
            sim.phase = 'toasted';
            sim.timer = 0;
            sim.callout = 'Toasted toes! Needs Spring Femurs or Cinder Lantern.';
            setStatusLine('Fell in Lava Gap (3.2m) — equip Spring Femurs or Cinder Lantern.');
          }
        }

        if (sim.x >= 405) {
          sim.clearedCount = Math.max(sim.clearedCount, 2);
          sim.y = 0;
        }

        // Zone 3: Cracked Brimstone Wall at x = 472..502
        if (sim.x >= 460 && !sim.wallBroken) {
          if (curHead === 'ram') {
            sim.phase = 'smash';
            sim.timer = 0;
            sim.wallBroken = true;
            sim.clearedCount = 3;
            sim.callout = 'Horned Ram: CRACKED WALL SMASHED!';
          } else {
            sim.phase = 'bonk';
            sim.timer = 0;
            sim.callout = 'BONK! Needs Horned Ram to break wall.';
            setStatusLine('Blocked at Cracked Wall — equip Horned Ram skull.');
          }
        }

        // Finish Gate at x = 570
        if (sim.x >= 565) {
          sim.phase = 'cleared';
          sim.timer = 0;
          sim.clearedCount = 3;
          sim.callout = 'Course Cleared! Hell Exit Reached.';
          setStatusLine('Course Cleared! All 3 obstacles solved by this skeleton build.');
        }
      } else if (sim.phase === 'mantle') {
        const p = Math.min(1, sim.timer / 0.45);
        sim.x = 145 + p * 35;
        sim.y = p * 56;
        if (p >= 1) {
          sim.phase = 'running';
          sim.clearedCount = Math.max(sim.clearedCount, 1);
        }
      } else if (sim.phase === 'vault') {
        const isLedgeVault = sim.x < 260;
        const duration = isLedgeVault ? 0.5 : 0.72;
        const p = Math.min(1, sim.timer / duration);
        if (isLedgeVault) {
          sim.x = 145 + p * 40;
          sim.y = Math.sin(p * Math.PI * 0.5) * 66;
          if (p >= 1) {
            sim.y = 56;
            sim.phase = 'running';
            sim.clearedCount = Math.max(sim.clearedCount, 1);
          }
        } else {
          sim.x = 288 + p * 124;
          sim.y = Math.sin(p * Math.PI) * 72;
          if (p >= 1) {
            sim.y = 0;
            sim.phase = 'running';
            sim.clearedCount = Math.max(sim.clearedCount, 2);
          }
        }
      } else if (sim.phase === 'smash') {
        const p = Math.min(1, sim.timer / 0.42);
        sim.x = 460 + p * 52;
        if (p >= 1) {
          sim.phase = 'running';
        }
      } else if (sim.phase === 'bonk') {
        const p = Math.min(1, sim.timer / 0.55);
        sim.x -= 45 * dt;
        sim.y = Math.sin(p * Math.PI) * 18;
        if (p >= 1) {
          sim.phase = 'idle';
          sim.y = 0;
        }
      } else if (sim.phase === 'toasted') {
        const p = Math.min(1, sim.timer / 0.75);
        sim.y = -Math.sin(p * Math.PI) * 26;
        if (p >= 1) {
          sim.phase = 'idle';
          sim.x = 46;
          sim.y = 0;
        }
      }

      const ctx = syncCanvasResolution(canvas, LOGICAL_W, LOGICAL_H, qualityTier);
      if (ctx) {
        // Background fill (strictly solid, zero decorative gradients)
        ctx.fillStyle = pal.surface;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

        // 1m drafting grid (32px = 1m)
        ctx.strokeStyle = pal.wire;
        ctx.lineWidth = 1;
        for (let gx = 0; gx <= LOGICAL_W; gx += 32) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, LOGICAL_H);
          ctx.stroke();
        }
        for (let gy = 0; gy <= LOGICAL_H; gy += 32) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(LOGICAL_W, gy);
          ctx.stroke();
        }

        const slabFront = mode === 'Blockout' ? '#2A2D36' : '#2A1D21';
        const slabTop = mode === 'Blockout' ? '#3A3F4B' : '#3C282D';
        const slabSide = mode === 'Blockout' ? '#1E2128' : '#1E1316';

        // Floor Section 1 (Start -> Ledge base)
        drawExtrudedBox(ctx, 18, BASE_Y, 152, 36, slabFront, slabTop, slabSide, pal.wire);

        // Obstacle 1: High Ledge (2.4m)
        drawExtrudedBox(ctx, 170, BASE_Y - 56, 86, 92, slabFront, slabTop, slabSide, pal.wire);

        // Pre-lava landing
        drawExtrudedBox(ctx, 256, BASE_Y, 38, 36, slabFront, slabTop, slabSide, pal.wire);

        // Obstacle 2: Lava Gap (294..404)
        ctx.fillStyle = mode === 'Blockout' ? '#16181E' : '#120A0C';
        ctx.fillRect(294, BASE_Y + 6, 110, 32);
        ctx.fillStyle = mode === 'Blockout' ? '#525866' : pal.primary;
        const lavaWave = isCalm ? 0 : Math.sin(timeAcc * 4) * 2;
        ctx.fillRect(294, BASE_Y + 20 + lavaWave * 0.5, 110, 18);
        ctx.strokeStyle = pal.wire;
        ctx.strokeRect(294, BASE_Y + 6, 110, 32);

        // Ghost bone bridge if Lantern head active
        if (curHead === 'lantern' || sim.bridgeLit) {
          drawExtrudedBox(
            ctx,
            296,
            BASE_Y - 2,
            106,
            10,
            mode === 'Blockout' ? '#8A8F98' : pal.secondary,
            mode === 'Blockout' ? '#B4B9C2' : '#FAF3DF',
            mode === 'Blockout' ? '#5E6470' : pal.primary,
            pal.debug,
            8,
            -6
          );
        }

        // Post-lava stone floor -> Exit
        drawExtrudedBox(ctx, 404, BASE_Y, 218, 36, slabFront, slabTop, slabSide, pal.wire);

        // Obstacle 3: Cracked Brimstone Wall (472..502)
        if (!sim.wallBroken) {
          drawExtrudedBox(
            ctx,
            472,
            BASE_Y - 76,
            26,
            76,
            mode === 'Blockout' ? '#3A3F4B' : '#4E2424',
            mode === 'Blockout' ? '#555B6A' : '#733535',
            mode === 'Blockout' ? '#23262F' : '#2C1414',
            pal.primary
          );
          // Crack lines
          ctx.strokeStyle = mode === 'Blockout' ? pal.debug : pal.secondary;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(482, BASE_Y - 68);
          ctx.lineTo(489, BASE_Y - 46);
          ctx.lineTo(478, BASE_Y - 26);
          ctx.lineTo(488, BASE_Y - 8);
          ctx.stroke();
        } else {
          // Fallen rubble bricks
          ctx.fillStyle = mode === 'Blockout' ? '#525866' : '#5E2E2E';
          ctx.fillRect(474, BASE_Y - 8, 10, 8);
          ctx.fillRect(488, BASE_Y - 6, 12, 6);
          ctx.fillRect(504, BASE_Y - 7, 9, 7);
        }

        // Exit Gate Arch (x = 570)
        ctx.strokeStyle = sim.phase === 'cleared' ? pal.debug : pal.secondary;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(566, BASE_Y - 62, 34, 62);
        ctx.fillStyle = sim.phase === 'cleared' ? pal.debug : pal.secondary;
        ctx.font = '600 10px "Fragment Mono", monospace';
        ctx.fillText('EXIT', 571, BASE_Y - 68);

        // Systems / Numbers X-ray Overlays
        if (mode === 'Systems' || mode === 'Numbers') {
          ctx.strokeStyle = pal.debug;
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1.25;

          // Mantle / Jump arc indicator at Obstacle 1
          ctx.beginPath();
          ctx.moveTo(145, BASE_Y - 12);
          ctx.quadraticCurveTo(158, BASE_Y - 88, 185, BASE_Y - 58);
          ctx.stroke();

          // Vault arc indicator over Lava Gap
          ctx.beginPath();
          ctx.moveTo(288, BASE_Y - 8);
          ctx.quadraticCurveTo(350, BASE_Y - 94, 412, BASE_Y - 8);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = pal.debug;
          ctx.font = '10px "Fragment Mono", monospace';
          const canLedge = curArms === 'grapple' || curLegs === 'springs';
          const canLava = curLegs === 'springs' || curHead === 'lantern';
          const canWall = curHead === 'ram';

          ctx.fillText(
            mode === 'Systems'
              ? `Z1 LEDGE [${canLedge ? 'PASS' : 'FAIL'}]`
              : 'H: 2.4m',
            165,
            BASE_Y - 105
          );
          ctx.fillText(
            mode === 'Systems'
              ? `Z2 LAVA [${canLava ? 'PASS' : 'FAIL'}]`
              : 'SPAN: 3.2m',
            306,
            BASE_Y - 105
          );
          ctx.fillText(
            mode === 'Systems'
              ? `Z3 WALL [${canWall ? 'PASS' : 'FAIL'}]`
              : 'FORCE: >=1',
            456,
            BASE_Y - 95
          );
        }

        // Draw Skeleton Runner (2.5D articulated figure)
        const skX = sim.x;
        const skY = BASE_Y - sim.y;
        const walkBob =
          sim.phase === 'running' && !isCalm ? Math.abs(Math.sin(timeAcc * 14)) * 3 : 0;
        const boneCol =
          sim.phase === 'toasted'
            ? '#6A6562'
            : mode === 'Blockout'
              ? '#D2D4D9'
              : pal.ink;

        // Grapple rib tether line during mantle
        if (sim.phase === 'mantle') {
          ctx.strokeStyle = pal.secondary;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(skX + 6, skY - 24);
          ctx.lineTo(175, BASE_Y - 56);
          ctx.stroke();
        }

        // Legs (Rattle Shins vs Spring Femurs)
        ctx.strokeStyle = curLegs === 'springs' ? pal.secondary : boneCol;
        ctx.lineWidth = 2.5;
        const stride = sim.phase === 'running' && !isCalm ? Math.sin(timeAcc * 14) * 6 : 3;
        if (curLegs === 'springs') {
          // Coiled spring legs
          ctx.beginPath();
          ctx.moveTo(skX - 4, skY - 14);
          ctx.lineTo(skX - 8, skY - 8);
          ctx.lineTo(skX - 2, skY - 4);
          ctx.lineTo(skX - 6 - stride * 0.5, skY);
          ctx.moveTo(skX + 4, skY - 14);
          ctx.lineTo(skX + 8, skY - 8);
          ctx.lineTo(skX + 2, skY - 4);
          ctx.lineTo(skX + 6 + stride * 0.5, skY);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(skX - 4, skY - 14);
          ctx.lineTo(skX - 4 - stride, skY);
          ctx.moveTo(skX + 4, skY - 14);
          ctx.lineTo(skX + 4 + stride, skY);
          ctx.stroke();
        }

        // Ribcage / Torso
        ctx.fillStyle = boneCol;
        ctx.fillRect(skX - 6, skY - 30 - walkBob, 12, 16);
        ctx.strokeStyle = pal.surface;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(skX - 4, skY - 25 - walkBob);
        ctx.lineTo(skX + 4, skY - 25 - walkBob);
        ctx.moveTo(skX - 4, skY - 21 - walkBob);
        ctx.lineTo(skX + 4, skY - 21 - walkBob);
        ctx.stroke();

        // Arms (Clatter vs Hook Ribs)
        ctx.strokeStyle = curArms === 'grapple' ? pal.primary : boneCol;
        ctx.lineWidth = 2.2;
        const armWave = !isCalm && sim.phase === 'cleared' ? Math.sin(timeAcc * 12) * 8 : 0;
        ctx.beginPath();
        ctx.moveTo(skX + 6, skY - 26 - walkBob);
        ctx.lineTo(skX + 14, skY - 22 - walkBob - armWave);
        if (curArms === 'grapple') {
          ctx.lineTo(skX + 17, skY - 27 - walkBob);
          ctx.lineTo(skX + 13, skY - 29 - walkBob);
        }
        ctx.stroke();

        // Head (Plain Skull / Horned Ram / Cinder Lantern)
        const headY = skY - 39 - walkBob;
        if (curHead === 'lantern') {
          ctx.fillStyle = mode === 'Blockout' ? '#B4B9C2' : pal.secondary;
          ctx.fillRect(skX - 6, headY - 7, 13, 13);
          ctx.strokeStyle = pal.primary;
          ctx.strokeRect(skX - 6, headY - 7, 13, 13);
        } else {
          ctx.fillStyle = boneCol;
          ctx.fillRect(skX - 6, headY - 6, 13, 12);
          // Eye socket
          ctx.fillStyle = pal.surface;
          ctx.fillRect(skX + 2, headY - 3, 3, 3);
        }

        if (curHead === 'ram') {
          // Curved horns
          ctx.strokeStyle = mode === 'Blockout' ? pal.debug : pal.primary;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(skX - 2, headY - 6);
          ctx.lineTo(skX - 9, headY - 12);
          ctx.lineTo(skX - 3, headY - 14);
          ctx.moveTo(skX + 4, headY - 6);
          ctx.lineTo(skX + 11, headY - 11);
          ctx.lineTo(skX + 5, headY - 14);
          ctx.stroke();
        }

        // Systems collision AABB around runner
        if (mode === 'Systems' || mode === 'Numbers') {
          ctx.strokeStyle = pal.debug;
          ctx.lineWidth = 1;
          ctx.strokeRect(skX - 10, skY - 48 - walkBob, 22, 48);
        }

        // Speech / Status callout inside scene
        ctx.fillStyle = pal.elevated;
        ctx.fillRect(14, 12, Math.min(430, sim.callout.length * 6.8 + 20), 22);
        ctx.strokeStyle = pal.wire;
        ctx.strokeRect(14, 12, Math.min(430, sim.callout.length * 6.8 + 20), 22);
        ctx.fillStyle = pal.ink;
        ctx.font = '11px "Fragment Mono", monospace';
        ctx.fillText(sim.callout, 22, 27);
      }

      hudTick += 1;
      if (hudTick % 6 === 0) {
        setTelemetry({
          xMeters: Number((sim.x / 32).toFixed(1)),
          yMeters: Number((sim.y / 24).toFixed(1)),
          clears: sim.clearedCount,
          phase: sim.phase.toUpperCase(),
        });
      }

      rafId = window.requestAnimationFrame(drawScene);
    };

    rafId = window.requestAnimationFrame(drawScene);
    return () => window.cancelAnimationFrame(rafId);
  }, [cyclePart, isCalm, isDocHidden, project.slug, qualityTier, startRun]);

  return (
    <div
      data-toy="bone-voyage"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}
    >
      {/* Honest Illustrative Shell & Pending Rules Banner */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 'var(--space-2)',
        }}
      >
        <span className="needs-note" role="note">
          <span className="needs-tag">[Illustrative shell]</span>
          <span>[[NEEDS: real parts &amp; abilities from Karthic]]</span>
        </span>
        <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', opacity: 0.9 }}>
          {xrayMode === 'Numbers'
            ? `POS (${telemetry.xMeters}m, ${telemetry.yMeters}m) · CLEARS ${telemetry.clears}/3 · ${telemetry.phase}`
            : `STATE: ${telemetry.phase} · CLEARS: ${telemetry.clears}/3`}
        </span>
      </div>

      {/* 2.5D Obstacle Course Canvas */}
      <div
        style={{
          position: 'relative',
          border: '1px solid var(--color-border-interactive)',
          backgroundColor: '#120C0E',
        }}
      >
        <canvas
          ref={canvasRef}
          width={LOGICAL_W}
          height={LOGICAL_H}
          tabIndex={0}
          onClick={(e) => {
            e.currentTarget.focus({ preventScroll: true });
            startRun();
          }}
          aria-label="Bone Voyage 2.5D skeleton obstacle course canvas. Click or press Space to run course."
          style={{ width: '100%', height: 'auto', display: 'block', aspectRatio: '640 / 260', cursor: 'pointer' }}
        />
      </div>

      {/* Modular Body-Part Assembler Controls */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: 'var(--space-3)',
        }}
      >
        {/* Head Slot */}
        <fieldset
          style={{
            margin: 0,
            padding: 'var(--space-3)',
            border: '1px solid var(--color-border-hairline)',
            backgroundColor: 'var(--color-bg-surface)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-2)',
          }}
        >
          <legend className="field-label" style={{ paddingInline: 4 }}>
            Head Slot (H)
          </legend>
          {HEAD_OPTIONS.map((opt) => {
            const active = head === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                className={`btn btn-sm ${active ? 'btn-primary' : ''}`}
                aria-pressed={active}
                onClick={() => selectHead(opt.id)}
                style={{ justifyContent: 'space-between', width: '100%' }}
              >
                <span>{opt.label}</span>
                <span style={{ opacity: 0.78 }}>{opt.solveTag}</span>
              </button>
            );
          })}
        </fieldset>

        {/* Arms Slot */}
        <fieldset
          style={{
            margin: 0,
            padding: 'var(--space-3)',
            border: '1px solid var(--color-border-hairline)',
            backgroundColor: 'var(--color-bg-surface)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-2)',
          }}
        >
          <legend className="field-label" style={{ paddingInline: 4 }}>
            Arms Slot (J)
          </legend>
          {ARM_OPTIONS.map((opt) => {
            const active = arms === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                className={`btn btn-sm ${active ? 'btn-primary' : ''}`}
                aria-pressed={active}
                onClick={() => selectArms(opt.id)}
                style={{ justifyContent: 'space-between', width: '100%' }}
              >
                <span>{opt.label}</span>
                <span style={{ opacity: 0.78 }}>{opt.solveTag}</span>
              </button>
            );
          })}
        </fieldset>

        {/* Legs Slot */}
        <fieldset
          style={{
            margin: 0,
            padding: 'var(--space-3)',
            border: '1px solid var(--color-border-hairline)',
            backgroundColor: 'var(--color-bg-surface)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-2)',
          }}
        >
          <legend className="field-label" style={{ paddingInline: 4 }}>
            Legs Slot (K)
          </legend>
          {LEG_OPTIONS.map((opt) => {
            const active = legs === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                className={`btn btn-sm ${active ? 'btn-primary' : ''}`}
                aria-pressed={active}
                onClick={() => selectLegs(opt.id)}
                style={{ justifyContent: 'space-between', width: '100%' }}
              >
                <span>{opt.label}</span>
                <span style={{ opacity: 0.78 }}>{opt.solveTag}</span>
              </button>
            );
          })}
        </fieldset>
      </div>

      {/* Action & Status Row */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 'var(--space-2)',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={startRun}>
            Run Course (Space / A)
          </button>
          <button type="button" className="btn btn-sm" onClick={resetRunner}>
            Reset Skeleton
          </button>
        </div>

        <p
          role="status"
          aria-live="polite"
          className="mono"
          style={{ fontSize: 'var(--text-mono-xs)', margin: 0 }}
        >
          {statusLine}
        </p>
      </div>
    </div>
  );
}
