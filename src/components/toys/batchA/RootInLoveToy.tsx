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

interface NutrientOrb {
  x: number;
  y: number;
  r: number;
  collected: boolean;
  waterRefill: number;
  nutrientValue: number;
}

interface DyingPlant {
  id: number;
  x: number;
  y: number;
  bloomed: boolean;
  bloomProgress: number;
  label: string;
}

const SOIL_W = 480;
const SOIL_H = 360;
const SURFACE_Y = 58;
const MAX_NODES = 340;
const HISTORY_LEN = 96;

function createInitialOrbs(): NutrientOrb[] {
  return [
    { x: 132, y: 128, r: 10, collected: false, waterRefill: 26, nutrientValue: 18 },
    { x: 342, y: 122, r: 10, collected: false, waterRefill: 26, nutrientValue: 18 },
    { x: 238, y: 182, r: 11, collected: false, waterRefill: 30, nutrientValue: 22 },
    { x: 96, y: 236, r: 10, collected: false, waterRefill: 28, nutrientValue: 20 },
    { x: 388, y: 228, r: 10, collected: false, waterRefill: 28, nutrientValue: 20 },
    { x: 186, y: 292, r: 11, collected: false, waterRefill: 34, nutrientValue: 25 },
    { x: 312, y: 304, r: 11, collected: false, waterRefill: 34, nutrientValue: 25 },
  ];
}

function createInitialPlants(): DyingPlant[] {
  return [
    { id: 1, x: 76, y: SURFACE_Y, bloomed: false, bloomProgress: 0, label: 'PLANT_01' },
    { id: 2, x: 158, y: SURFACE_Y, bloomed: false, bloomProgress: 0, label: 'PLANT_02' },
    { id: 3, x: 332, y: SURFACE_Y, bloomed: false, bloomProgress: 0, label: 'PLANT_03' },
    { id: 4, x: 414, y: SURFACE_Y, bloomed: false, bloomProgress: 0, label: 'PLANT_04' },
    { id: 5, x: 244, y: 334, bloomed: false, bloomProgress: 0, label: 'DEEP_BULB' },
  ];
}

export function RootInLoveToy({
  xrayMode,
  qualityTier,
  calmMode,
  onInteract,
}: InteractiveToyProps) {
  const playCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [hud, setHud] = useState({
    water: 100,
    maxWater: 100,
    nutrients: 0,
    level: 1,
    bloomed: 0,
    totalPlants: 5,
    rootMeters: 0,
    depleted: false,
  });

  const simRef = useRef({
    // Fixed pool of root nodes (zero allocations in RAF)
    nodeX: new Float32Array(MAX_NODES),
    nodeY: new Float32Array(MAX_NODES),
    nodeCount: 1,
    tipX: SOIL_W * 0.5,
    tipY: SURFACE_Y + 12,
    targetX: SOIL_W * 0.5,
    targetY: SURFACE_Y + 90,
    steeringActive: false,
    water: 100,
    maxWater: 100,
    nutrients: 0,
    level: 1,
    bloomedCount: 0,
    totalDistPx: 0,
    hitLowWater: false,
    orbs: createInitialOrbs(),
    plants: createInitialPlants(),
    // Ring buffer for live economy chart (Water %, Nutrients %, Bloom Rate %)
    histWater: new Float32Array(HISTORY_LEN).fill(100),
    histNutrients: new Float32Array(HISTORY_LEN).fill(0),
    histBloom: new Float32Array(HISTORY_LEN).fill(0),
    histCursor: 0,
    histAccum: 0,
    keys: { up: false, down: false, left: false, right: false },
    gp: createGamepadSnapshot(),
  });

  // Initialize seed node once
  useEffect(() => {
    const s = simRef.current;
    s.nodeX[0] = SOIL_W * 0.5;
    s.nodeY[0] = SURFACE_Y + 4;
    s.nodeCount = 1;
  }, []);

  const syncHud = useCallback(() => {
    const s = simRef.current;
    setHud({
      water: Math.round(s.water),
      maxWater: Math.round(s.maxWater),
      nutrients: Math.round(s.nutrients),
      level: s.level,
      bloomed: s.bloomedCount,
      totalPlants: s.plants.length,
      rootMeters: Number((s.totalDistPx / 32).toFixed(1)),
      depleted: s.water <= 0.5,
    });
  }, []);

  const resetSoil = useCallback(() => {
    const s = simRef.current;
    s.nodeX[0] = SOIL_W * 0.5;
    s.nodeY[0] = SURFACE_Y + 4;
    s.nodeCount = 1;
    s.tipX = SOIL_W * 0.5;
    s.tipY = SURFACE_Y + 12;
    s.targetX = SOIL_W * 0.5;
    s.targetY = SURFACE_Y + 90;
    s.steeringActive = false;
    s.water = 100;
    s.maxWater = 100;
    s.nutrients = 0;
    s.level = 1;
    s.bloomedCount = 0;
    s.totalDistPx = 0;
    s.orbs = createInitialOrbs();
    s.plants = createInitialPlants();
    s.histWater.fill(100);
    s.histNutrients.fill(0);
    s.histBloom.fill(0);
    s.histCursor = 0;
    syncHud();
  }, [syncHud]);

  // Keyboard controls (WASD / Arrows steer root tip, R resets)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const s = simRef.current;
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') {
        if (containerRef.current?.contains(document.activeElement)) e.preventDefault();
        s.keys.up = true;
      } else if (k === 's' || k === 'arrowdown') {
        if (containerRef.current?.contains(document.activeElement)) e.preventDefault();
        s.keys.down = true;
      } else if (k === 'a' || k === 'arrowleft') {
        s.keys.left = true;
      } else if (k === 'd' || k === 'arrowright') {
        s.keys.right = true;
      } else if (k === 'r' && containerRef.current?.contains(document.activeElement)) {
        resetSoil();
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
  }, [resetSoil]);

  // Simulation + Dual Canvas Render Loop
  useEffect(() => {
    const playCanvas = playCanvasRef.current;
    const chartCanvas = chartCanvasRef.current;
    if (!playCanvas || !chartCanvas) return;
    const pCtx = playCanvas.getContext('2d');
    const cCtx = chartCanvas.getContext('2d');
    if (!pCtx || !cCtx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let hudAccum = 0;

    const step = (now: number) => {
      rafId = window.requestAnimationFrame(step);
      if (document.hidden) {
        lastTs = now;
        return;
      }

      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const s = simRef.current;

      // Determine steering vector from keyboard, gamepad, or pointer
      let dirX = 0;
      let dirY = 0;
      let wantsGrow = false;

      const kx = (s.keys.right ? 1 : 0) - (s.keys.left ? 1 : 0);
      const ky = (s.keys.down ? 1 : 0) - (s.keys.up ? 1 : 0);
      if (kx !== 0 || ky !== 0) {
        const mag = Math.hypot(kx, ky);
        dirX = kx / mag;
        dirY = ky / mag;
        wantsGrow = true;
      } else if (readGamepadInto(s.gp, 0) && (s.gp.lx !== 0 || s.gp.ly !== 0)) {
        const mag = Math.hypot(s.gp.lx, s.gp.ly);
        dirX = s.gp.lx / mag;
        dirY = s.gp.ly / mag;
        wantsGrow = true;
      } else if (s.steeringActive) {
        const dx = s.targetX - s.tipX;
        const dy = s.targetY - s.tipY;
        const dist = Math.hypot(dx, dy);
        if (dist > 6) {
          dirX = dx / dist;
          dirY = dy / dist;
          wantsGrow = true;
        }
      }

      // Passive gentle water evaporation + active growth drain
      if (s.water > 0) {
        const passiveDrain = wantsGrow ? 0 : 1.1 * dt;
        s.water = Math.max(0, s.water - passiveDrain);
      }

      if (wantsGrow && s.water > 0 && s.nodeCount < MAX_NODES) {
        const growSpeed = 76 + (s.level - 1) * 10;
        const stepDist = growSpeed * dt;
        const nextX = clamp(s.tipX + dirX * stepDist, 14, SOIL_W - 14);
        const nextY = clamp(s.tipY + dirY * stepDist, SURFACE_Y - 2, SOIL_H - 14);
        const moved = Math.hypot(nextX - s.tipX, nextY - s.tipY);

        if (moved > 0.2) {
          s.tipX = nextX;
          s.tipY = nextY;
          s.totalDistPx += moved;
          // Water drain scales with distance grown (slightly more efficient at higher levels)
          const drainPerPx = Math.max(0.11, 0.19 - (s.level - 1) * 0.018);
          s.water = Math.max(0, s.water - moved * drainPerPx);

          const lastIdx = s.nodeCount - 1;
          const lx = s.nodeX[lastIdx] ?? s.tipX;
          const ly = s.nodeY[lastIdx] ?? s.tipY;
          if (Math.hypot(s.tipX - lx, s.tipY - ly) >= 7.5) {
            s.nodeX[s.nodeCount] = s.tipX;
            s.nodeY[s.nodeCount] = s.tipY;
            s.nodeCount += 1;
          }
        }
      }

      // Check water starvation / refill achievement edge
      const waterPct = (s.water / s.maxWater) * 100;
      if (waterPct < 14) {
        s.hitLowWater = true;
      }

      // Check nutrient orb pickups
      for (let i = 0; i < s.orbs.length; i += 1) {
        const orb = s.orbs[i];
        if (!orb || orb.collected) continue;
        if (Math.hypot(s.tipX - orb.x, s.tipY - orb.y) <= orb.r + 12) {
          orb.collected = true;
          s.nutrients += orb.nutrientValue;
          const nextLevel = 1 + Math.floor(s.nutrients / 35);
          if (nextLevel > s.level) {
            s.level = nextLevel;
            s.maxWater = 100 + (s.level - 1) * 20;
          }
          s.water = Math.min(s.maxWater, s.water + orb.waterRefill);
          if (s.hitLowWater && s.water / s.maxWater >= 0.85) {
            usePlaytestStore.getState().unlockAchievement('faucet-overflow');
          }
          onInteract();
        }
      }

      // Check dying plant connections
      for (let i = 0; i < s.plants.length; i += 1) {
        const pl = s.plants[i];
        if (!pl) continue;
        if (!pl.bloomed) {
          const hitR = pl.id === 5 ? 20 : 22;
          if (Math.hypot(s.tipX - pl.x, s.tipY - pl.y) <= hitR) {
            pl.bloomed = true;
            s.bloomedCount += 1;
            s.water = Math.min(s.maxWater, s.water + 18);
            onInteract();
          }
        } else if (pl.bloomProgress < 1) {
          pl.bloomProgress = Math.min(1, pl.bloomProgress + dt * (calmMode ? 3.5 : 1.8));
        }
      }

      // Record economy history at ~12 Hz
      s.histAccum += dt;
      if (s.histAccum >= 0.085) {
        s.histAccum = 0;
        const idx = s.histCursor % HISTORY_LEN;
        s.histWater[idx] = clamp((s.water / s.maxWater) * 100, 0, 100);
        s.histNutrients[idx] = clamp((s.nutrients / 150) * 100, 0, 100);
        s.histBloom[idx] = clamp((s.bloomedCount / s.plants.length) * 100, 0, 100);
        s.histCursor += 1;
      }

      hudAccum += dt;
      if (hudAccum >= 0.1) {
        hudAccum = 0;
        syncHud();
      }

      const dpr = getToyDpr(qualityTier);
      const isBlockout = xrayMode === 'Blockout';
      const isSystems = xrayMode === 'Systems';
      const isNumbers = xrayMode === 'Numbers';

      // --- RENDER PLAYFIELD ---
      const pw = Math.round(SOIL_W * dpr);
      const ph = Math.round(SOIL_H * dpr);
      if (playCanvas.width !== pw || playCanvas.height !== ph) {
        playCanvas.width = pw;
        playCanvas.height = ph;
      }

      pCtx.save();
      pCtx.scale(dpr, dpr);

      // Sky band above soil
      pCtx.fillStyle = isBlockout ? '#23262F' : '#14171A';
      pCtx.fillRect(0, 0, SOIL_W, SURFACE_Y);

      // Loam soil strata (flat discrete bands, zero gradients)
      pCtx.fillStyle = isBlockout ? '#1A1C22' : '#1D1712';
      pCtx.fillRect(0, SURFACE_Y, SOIL_W, SOIL_H - SURFACE_Y);
      if (!isBlockout) {
        pCtx.fillStyle = '#231C16';
        pCtx.fillRect(0, SURFACE_Y + 96, SOIL_W, 96);
        pCtx.fillStyle = '#18130F';
        pCtx.fillRect(0, SURFACE_Y + 192, SOIL_W, SOIL_H - (SURFACE_Y + 192));
      }

      drawDraftingGrid(pCtx, SOIL_W, SOIL_H, 32, isBlockout ? '#2D313B' : '#2A221B');

      // Surface ground line
      pCtx.strokeStyle = isBlockout ? '#8A8F98' : '#6CCB5F';
      pCtx.lineWidth = 2;
      pCtx.beginPath();
      pCtx.moveTo(0, SURFACE_Y);
      pCtx.lineTo(SOIL_W, SURFACE_Y);
      pCtx.stroke();

      // Nutrient & water orbs
      for (let i = 0; i < s.orbs.length; i += 1) {
        const orb = s.orbs[i];
        if (!orb || orb.collected) continue;

        if (isSystems) {
          pCtx.strokeStyle = 'rgba(75, 179, 227, 0.45)';
          pCtx.setLineDash([3, 3]);
          pCtx.beginPath();
          pCtx.arc(orb.x, orb.y, orb.r + 14, 0, Math.PI * 2);
          pCtx.stroke();
          pCtx.setLineDash([]);
        }

        pCtx.fillStyle = isBlockout ? '#3A3F4B' : '#4BB3E3';
        pCtx.strokeStyle = isBlockout ? '#8A8F98' : '#F4EFE6';
        pCtx.lineWidth = 1.5;
        pCtx.beginPath();
        pCtx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
        pCtx.fill();
        pCtx.stroke();

        if (isNumbers) {
          pCtx.font = '9px "Fragment Mono", monospace';
          pCtx.fillStyle = '#4BB3E3';
          pCtx.textAlign = 'center';
          pCtx.fillText(`+${orb.waterRefill}W`, orb.x, orb.y - orb.r - 4);
        }
      }

      // Dying / blooming plants
      for (let i = 0; i < s.plants.length; i += 1) {
        const pl = s.plants[i];
        if (!pl) continue;

        if (isSystems && !pl.bloomed) {
          pCtx.strokeStyle = 'rgba(198, 244, 50, 0.35)';
          pCtx.setLineDash([4, 4]);
          pCtx.beginPath();
          pCtx.moveTo(s.tipX, s.tipY);
          pCtx.lineTo(pl.x, pl.y);
          pCtx.stroke();
          pCtx.setLineDash([]);
        }

        // Root socket collar
        pCtx.fillStyle = pl.bloomed ? '#6CCB5F' : '#5E534A';
        pCtx.strokeStyle = isBlockout ? '#8A8F98' : '#F4EFE6';
        pCtx.lineWidth = 1.5;
        pCtx.fillRect(pl.x - 9, pl.y - 6, 18, 12);
        pCtx.strokeRect(pl.x - 9, pl.y - 6, 18, 12);

        // Above-soil stem & geometric petals
        if (pl.id !== 5) {
          const stemH = pl.bloomed ? 16 + pl.bloomProgress * 16 : 12;
          pCtx.strokeStyle = pl.bloomed ? '#6CCB5F' : '#8A8F98';
          pCtx.lineWidth = 2;
          pCtx.beginPath();
          pCtx.moveTo(pl.x, pl.y - 6);
          pCtx.lineTo(pl.x + (pl.bloomed ? 0 : 7), pl.y - 6 - stemH);
          pCtx.stroke();

          if (pl.bloomed && !isBlockout) {
            const pr = 5 + pl.bloomProgress * 6;
            pCtx.fillStyle = '#F4EFE6';
            pCtx.beginPath();
            pCtx.arc(pl.x, pl.y - 6 - stemH, pr, 0, Math.PI * 2);
            pCtx.fill();
            pCtx.fillStyle = '#6CCB5F';
            pCtx.beginPath();
            pCtx.arc(pl.x, pl.y - 6 - stemH, pr * 0.45, 0, Math.PI * 2);
            pCtx.fill();
          }
        }

        if (isBlockout || isNumbers) {
          pCtx.font = '9px "Fragment Mono", monospace';
          pCtx.fillStyle = pl.bloomed ? '#C6F432' : '#8A8F98';
          pCtx.textAlign = 'center';
          pCtx.fillText(pl.bloomed ? 'BLOOM' : pl.label, pl.x, pl.y + 18);
        }
      }

      // Living Root Polyline (tapered segments + small lateral hairs)
      if (s.nodeCount >= 1) {
        pCtx.save();
        pCtx.lineCap = 'round';
        pCtx.lineJoin = 'round';
        for (let i = 1; i < s.nodeCount; i += 1) {
          const x0 = s.nodeX[i - 1] ?? SOIL_W * 0.5;
          const y0 = s.nodeY[i - 1] ?? SURFACE_Y;
          const x1 = s.nodeX[i] ?? x0;
          const y1 = s.nodeY[i] ?? y0;
          const taper = clamp(5.5 - (i / MAX_NODES) * 3.2, 2, 5.5);

          pCtx.strokeStyle = isBlockout ? '#D4D7DD' : s.water <= 1 ? '#8A8F98' : '#6CCB5F';
          pCtx.lineWidth = taper;
          pCtx.beginPath();
          pCtx.moveTo(x0, y0);
          pCtx.lineTo(x1, y1);
          pCtx.stroke();

          // Deterministic subtle lateral root hairs on every 4th node
          if (!isBlockout && i % 4 === 0) {
            const side = i % 8 === 0 ? 1 : -1;
            pCtx.strokeStyle = 'rgba(108, 203, 95, 0.55)';
            pCtx.lineWidth = 1;
            pCtx.beginPath();
            pCtx.moveTo(x1, y1);
            pCtx.lineTo(x1 + side * 8, y1 + 5);
            pCtx.stroke();
          }
        }

        // Tip segment
        const lastX = s.nodeX[s.nodeCount - 1] ?? SOIL_W * 0.5;
        const lastY = s.nodeY[s.nodeCount - 1] ?? SURFACE_Y;
        pCtx.strokeStyle = '#C6F432';
        pCtx.lineWidth = 2.5;
        pCtx.beginPath();
        pCtx.moveTo(lastX, lastY);
        pCtx.lineTo(s.tipX, s.tipY);
        pCtx.stroke();

        // Active growing tip bulb
        pCtx.fillStyle = s.water > 0 ? '#C6F432' : '#FF2BD6';
        pCtx.beginPath();
        pCtx.arc(s.tipX, s.tipY, 5, 0, Math.PI * 2);
        pCtx.fill();
        pCtx.restore();
      }

      // Seed origin bulb
      pCtx.fillStyle = isBlockout ? '#8A8F98' : '#F4EFE6';
      pCtx.beginPath();
      pCtx.arc(SOIL_W * 0.5, SURFACE_Y + 2, 7, 0, Math.PI * 2);
      pCtx.fill();

      if (isNumbers) {
        pCtx.font = '10px "Fragment Mono", monospace';
        pCtx.fillStyle = '#C6F432';
        pCtx.fillText(
          `NODES: ${s.nodeCount}/${MAX_NODES} | LEN: ${(s.totalDistPx / 32).toFixed(1)}m | LVL ${s.level}`,
          10,
          20
        );
      }
      pCtx.restore();

      // --- RENDER LIVE ECONOMY CHART ---
      const CHART_W = 240;
      const CHART_H = 360;
      const cw = Math.round(CHART_W * dpr);
      const ch = Math.round(CHART_H * dpr);
      if (chartCanvas.width !== cw || chartCanvas.height !== ch) {
        chartCanvas.width = cw;
        chartCanvas.height = ch;
      }

      cCtx.save();
      cCtx.scale(dpr, dpr);

      cCtx.fillStyle = '#0C0D10';
      cCtx.fillRect(0, 0, CHART_W, CHART_H);
      drawDraftingGrid(cCtx, CHART_W, CHART_H, 24, '#1B1E26');

      const padL = 28;
      const padR = 12;
      const padT = 56;
      const padB = 42;
      const plotW = CHART_W - padL - padR;
      const plotH = CHART_H - padT - padB;

      // Chart Header
      cCtx.font = '10px "Fragment Mono", monospace';
      cCtx.fillStyle = '#E9E7E1';
      cCtx.fillText('LIVE ECONOMY TELEMETRY', 12, 20);
      cCtx.fillStyle = '#4BB3E3';
      cCtx.fillText('■ WATER', 12, 38);
      cCtx.fillStyle = '#6CCB5F';
      cCtx.fillText('■ NUTRIENTS', 76, 38);
      cCtx.fillStyle = '#C6F432';
      cCtx.fillText('■ BLOOM', 164, 38);

      // Axes & horizontal ruler ticks
      cCtx.strokeStyle = '#8A8F98';
      cCtx.lineWidth = 1;
      cCtx.beginPath();
      cCtx.moveTo(padL, padT);
      cCtx.lineTo(padL, padT + plotH);
      cCtx.lineTo(padL + plotW, padT + plotH);
      cCtx.stroke();

      cCtx.font = '9px "Fragment Mono", monospace';
      cCtx.fillStyle = '#8A8F98';
      for (let tick = 0; tick <= 4; tick += 1) {
        const y = padT + plotH - (tick / 4) * plotH;
        cCtx.fillText(`${tick * 25}`, 4, y + 3);
      }

      // Draw 3 synchronized ring-buffer series
      const drawSeries = (buf: Float32Array, color: string, width: number) => {
        cCtx.strokeStyle = color;
        cCtx.lineWidth = width;
        cCtx.beginPath();
        const start = s.histCursor % HISTORY_LEN;
        for (let i = 0; i < HISTORY_LEN; i += 1) {
          const val = buf[(start + i) % HISTORY_LEN] ?? 0;
          const x = padL + (i / (HISTORY_LEN - 1)) * plotW;
          const y = padT + plotH - (clamp(val, 0, 100) / 100) * plotH;
          if (i === 0) cCtx.moveTo(x, y);
          else cCtx.lineTo(x, y);
        }
        cCtx.stroke();
      };

      drawSeries(s.histNutrients, '#6CCB5F', 1.75);
      drawSeries(s.histBloom, '#C6F432', 2);
      drawSeries(s.histWater, '#4BB3E3', 2);

      // Bottom numeric summary
      cCtx.font = '10px "Fragment Mono", monospace';
      cCtx.fillStyle = '#E9E7E1';
      cCtx.fillText(
        `W:${Math.round(s.water)}/${Math.round(s.maxWater)}  N:${Math.round(s.nutrients)}  B:${s.bloomedCount}/${s.plants.length}`,
        12,
        CHART_H - 14
      );
      cCtx.restore();
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [calmMode, onInteract, qualityTier, syncHud, xrayMode]);

  const updatePointerTarget = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * SOIL_W;
    const y = ((e.clientY - rect.top) / rect.height) * SOIL_H;
    simRef.current.targetX = clamp(x, 12, SOIL_W - 12);
    simRef.current.targetY = clamp(y, SURFACE_Y - 2, SOIL_H - 12);
  };

  return (
    <div
      ref={containerRef}
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}
    >
      {/* Top Resource Meters */}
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
          <span className="badge" style={{ borderColor: '#4BB3E3', color: '#4BB3E3' }}>
            WATER: {hud.water} / {hud.maxWater}
          </span>
          <span className="badge" style={{ borderColor: '#6CCB5F', color: '#6CCB5F' }}>
            NUTRIENTS: {hud.nutrients} (LVL {hud.level})
          </span>
          <span className="badge badge-accent">
            BLOOMED: {hud.bloomed} / {hud.totalPlants}
          </span>
          <span className="badge">REACH: {hud.rootMeters}m</span>
        </div>

        <button type="button" className="btn btn-sm" onClick={resetSoil}>
          Re-seed Soil (R)
        </button>
      </div>

      {/* Playfield + Live Economy Chart Side-by-Side */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
          gap: 'var(--space-3)',
          alignItems: 'stretch',
        }}
      >
        <canvas
          ref={playCanvasRef}
          tabIndex={0}
          role="application"
          aria-label="Root In Love soil playfield. Hold and drag pointer, or use WASD/Arrows/Gamepad to grow the root toward blue water orbs and dying plants."
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            simRef.current.steeringActive = true;
            updatePointerTarget(e);
            onInteract();
          }}
          onPointerMove={(e) => {
            if (e.buttons > 0 || simRef.current.steeringActive) {
              updatePointerTarget(e);
            }
          }}
          onPointerUp={() => {
            simRef.current.steeringActive = false;
          }}
          onPointerCancel={() => {
            simRef.current.steeringActive = false;
          }}
          style={{
            width: '100%',
            height: 'auto',
            aspectRatio: `${SOIL_W} / ${SOIL_H}`,
            display: 'block',
            border: '1px solid var(--color-border-interactive)',
            cursor: 'crosshair',
            touchAction: 'none',
          }}
        />

        <canvas
          ref={chartCanvasRef}
          role="img"
          aria-label="Live economy chart plotting Water percentage, Nutrients collected, and Plant Bloom Rate in real time."
          style={{
            width: '100%',
            height: 'auto',
            aspectRatio: '240 / 360',
            maxHeight: 360,
            display: 'block',
            border: '1px solid var(--color-border-hairline)',
          }}
        />
      </div>

      {hud.depleted && (
        <div
          role="status"
          style={{
            padding: 'var(--space-2) var(--space-3)',
            backgroundColor: 'var(--color-bg-ground)',
            border: '1px solid var(--color-rare)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 'var(--space-2)',
          }}
        >
          <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-primary)' }}>
            WATER DEPLETED — Root growth halted. Collect blue nutrient orbs earlier or re-seed.
          </span>
          <button type="button" className="btn btn-primary btn-sm" onClick={resetSoil}>
            Re-seed
          </button>
        </div>
      )}
    </div>
  );
}
