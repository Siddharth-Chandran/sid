'use client';

import type { ResolvedQualityTier } from '@/lib/quality/adaptiveQualityManager';

/**
 * Compute capped device pixel ratio aligned with DESIGN.md §6 quality tiers.
 */
export function getToyDpr(qualityTier: ResolvedQualityTier): number {
  const native = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  if (qualityTier === 'low') return 1;
  if (qualityTier === 'medium') return Math.min(native, 1.5);
  return Math.min(native, 2);
}

export interface GamepadSnapshot {
  connected: boolean;
  lx: number;
  ly: number;
  rx: number;
  ry: number;
  south: boolean;
  east: boolean;
  west: boolean;
  north: boolean;
  lb: boolean;
  rb: boolean;
  dpadLeft: boolean;
  dpadRight: boolean;
  dpadUp: boolean;
  dpadDown: boolean;
}

export function createGamepadSnapshot(): GamepadSnapshot {
  return {
    connected: false,
    lx: 0,
    ly: 0,
    rx: 0,
    ry: 0,
    south: false,
    east: false,
    west: false,
    north: false,
    lb: false,
    rb: false,
    dpadLeft: false,
    dpadRight: false,
    dpadUp: false,
    dpadDown: false,
  };
}

/**
 * Zero-allocation standard gamepad reader. Writes directly into `out`.
 */
export function readGamepadInto(
  out: GamepadSnapshot,
  padIndex = 0,
  deadzone = 0.22
): boolean {
  out.connected = false;
  out.lx = 0;
  out.ly = 0;
  out.rx = 0;
  out.ry = 0;
  out.south = false;
  out.east = false;
  out.west = false;
  out.north = false;
  out.lb = false;
  out.rb = false;
  out.dpadLeft = false;
  out.dpadRight = false;
  out.dpadUp = false;
  out.dpadDown = false;

  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return false;
  }

  const pads = navigator.getGamepads();
  const pad = pads[padIndex];
  if (!pad) return false;

  out.connected = true;
  const ax0 = pad.axes[0] ?? 0;
  const ax1 = pad.axes[1] ?? 0;
  const ax2 = pad.axes[2] ?? 0;
  const ax3 = pad.axes[3] ?? 0;

  out.lx = Math.abs(ax0) > deadzone ? ax0 : 0;
  out.ly = Math.abs(ax1) > deadzone ? ax1 : 0;
  out.rx = Math.abs(ax2) > deadzone ? ax2 : 0;
  out.ry = Math.abs(ax3) > deadzone ? ax3 : 0;

  out.south = Boolean(pad.buttons[0]?.pressed);
  out.east = Boolean(pad.buttons[1]?.pressed);
  out.west = Boolean(pad.buttons[2]?.pressed);
  out.north = Boolean(pad.buttons[3]?.pressed);
  out.lb = Boolean(pad.buttons[4]?.pressed);
  out.rb = Boolean(pad.buttons[5]?.pressed);
  out.dpadUp = Boolean(pad.buttons[12]?.pressed);
  out.dpadDown = Boolean(pad.buttons[13]?.pressed);
  out.dpadLeft = Boolean(pad.buttons[14]?.pressed);
  out.dpadRight = Boolean(pad.buttons[15]?.pressed);

  return true;
}

export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Draw crisp 1m / 8-pt drafting grid onto a 2D canvas.
 */
export function drawDraftingGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  step: number,
  strokeStyle: string
): void {
  ctx.save();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = step; x < width; x += step) {
    const px = Math.floor(x) + 0.5;
    ctx.moveTo(px, 0);
    ctx.lineTo(px, height);
  }
  for (let y = step; y < height; y += step) {
    const py = Math.floor(y) + 0.5;
    ctx.moveTo(0, py);
    ctx.lineTo(width, py);
  }
  ctx.stroke();
  ctx.restore();
}
