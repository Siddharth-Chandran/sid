'use client';

import { useEffect, useRef, useState } from 'react';
import type { DesignXrayMode } from '@content/schema';
import { getWorldPalette } from '@/lib/content';
import {
  QUALITY_PRESETS,
  type ResolvedQualityTier,
} from '@/lib/quality/adaptiveQualityManager';

export interface XrayPalette {
  surface: string;
  elevated: string;
  primary: string;
  secondary: string;
  ink: string;
  muted: string;
  wire: string;
  debug: string;
}

export function getXrayPalette(slug: string, xrayMode: DesignXrayMode): XrayPalette {
  const world = getWorldPalette(slug);

  if (xrayMode === 'Blockout') {
    return {
      surface: '#1F2229',
      elevated: '#2C303A',
      primary: '#8A8F98',
      secondary: '#B4B9C2',
      ink: '#E9E7E1',
      muted: '#8A8F98',
      wire: '#8A8F98',
      debug: '#C6F432',
    };
  }

  if (xrayMode === 'Systems') {
    return {
      surface: '#0C0D10',
      elevated: '#1A1C22',
      primary: '#C6F432',
      secondary: world.secondary,
      ink: '#E9E7E1',
      muted: '#8A8F98',
      wire: '#2A2D36',
      debug: '#C6F432',
    };
  }

  if (xrayMode === 'Numbers') {
    return {
      surface: '#11141B',
      elevated: '#1A1C22',
      primary: world.primary,
      secondary: '#C6F432',
      ink: '#E9E7E1',
      muted: '#8A8F98',
      wire: '#2A2D36',
      debug: '#C6F432',
    };
  }

  return {
    surface: world.surface,
    elevated: '#23262F',
    primary: world.primary,
    secondary: world.secondary,
    ink: world.ink,
    muted: '#8A8F98',
    wire: '#2A2D36',
    debug: '#C6F432',
  };
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

export function useDocumentHidden(): boolean {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    setHidden(document.hidden);
    const onVisibilityChange = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  return hidden;
}

export interface GamepadSample {
  connected: boolean;
  axisX: number;
  axisY: number;
  south: boolean;
  east: boolean;
  west: boolean;
  north: boolean;
  dpadLeft: boolean;
  dpadRight: boolean;
  dpadUp: boolean;
  dpadDown: boolean;
  southJustPressed: boolean;
  eastJustPressed: boolean;
  westJustPressed: boolean;
  northJustPressed: boolean;
  dpadLeftJustPressed: boolean;
  dpadRightJustPressed: boolean;
  dpadUpJustPressed: boolean;
  dpadDownJustPressed: boolean;
}

const DEADZONE = 0.26;

function applyDeadzone(value: number): number {
  if (Math.abs(value) < DEADZONE) return 0;
  return (value - Math.sign(value) * DEADZONE) / (1 - DEADZONE);
}

/**
 * Zero-allocation gamepad reader inside an existing animation loop.
 */
export function createGamepadReader() {
  const prevButtons = new Uint8Array(16);

  return function readGamepad(): GamepadSample {
    const empty: GamepadSample = {
      connected: false,
      axisX: 0,
      axisY: 0,
      south: false,
      east: false,
      west: false,
      north: false,
      dpadLeft: false,
      dpadRight: false,
      dpadUp: false,
      dpadDown: false,
      southJustPressed: false,
      eastJustPressed: false,
      westJustPressed: false,
      northJustPressed: false,
      dpadLeftJustPressed: false,
      dpadRightJustPressed: false,
      dpadUpJustPressed: false,
      dpadDownJustPressed: false,
    };

    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return empty;
    }

    const pads = navigator.getGamepads();
    let activePad: Gamepad | null = null;
    for (let i = 0; i < pads.length; i += 1) {
      const candidate = pads[i];
      if (candidate && candidate.connected) {
        activePad = candidate;
        break;
      }
    }

    if (!activePad) return empty;

    const btn = (idx: number) => Boolean(activePad?.buttons[idx]?.pressed);
    const just = (idx: number) => {
      const pressed = btn(idx) ? 1 : 0;
      const edge = pressed === 1 && prevButtons[idx] === 0;
      prevButtons[idx] = pressed;
      return edge;
    };

    const rawX = activePad.axes[0] ?? 0;
    const rawY = activePad.axes[1] ?? 0;

    const dpadLeft = btn(14);
    const dpadRight = btn(15);
    const dpadUp = btn(12);
    const dpadDown = btn(13);

    const axisX = applyDeadzone(rawX) + (dpadRight ? 1 : 0) - (dpadLeft ? 1 : 0);
    const axisY = applyDeadzone(rawY) + (dpadDown ? 1 : 0) - (dpadUp ? 1 : 0);

    const southJustPressed = just(0);
    const eastJustPressed = just(1);
    const westJustPressed = just(2);
    const northJustPressed = just(3);
    const dpadUpJustPressed = just(12);
    const dpadDownJustPressed = just(13);
    const dpadLeftJustPressed = just(14);
    const dpadRightJustPressed = just(15);

    return {
      connected: true,
      axisX: Math.max(-1, Math.min(1, axisX)),
      axisY: Math.max(-1, Math.min(1, axisY)),
      south: btn(0),
      east: btn(1),
      west: btn(2),
      north: btn(3),
      dpadLeft,
      dpadRight,
      dpadUp,
      dpadDown,
      southJustPressed,
      eastJustPressed,
      westJustPressed,
      northJustPressed,
      dpadLeftJustPressed,
      dpadRightJustPressed,
      dpadUpJustPressed,
      dpadDownJustPressed,
    };
  };
}

/**
 * Scales a 2D canvas safely to qualityTier DPR cap & resolutionScale.
 * Returns null if 2D context is unavailable.
 */
export function syncCanvasResolution(
  canvas: HTMLCanvasElement,
  logicalWidth: number,
  logicalHeight: number,
  qualityTier: ResolvedQualityTier
): CanvasRenderingContext2D | null {
  const preset = QUALITY_PRESETS[qualityTier] ?? QUALITY_PRESETS.high;
  const deviceDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const effectiveScale = Math.min(deviceDpr, preset.dprCap) * Math.max(0.7, preset.resolutionScale || 1);

  const targetW = Math.max(1, Math.round(logicalWidth * effectiveScale));
  const targetH = Math.max(1, Math.round(logicalHeight * effectiveScale));

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(effectiveScale, 0, 0, effectiveScale, 0, 0);
  return ctx;
}

/**
 * Lightweight Gamepad polling hook for UI-focused toys (like PressStartToy)
 * that do not already run their own 60fps simulation canvas.
 */
export function useGamepadButtons(
  enabled: boolean,
  onSample: (sample: GamepadSample) => void
): void {
  const callbackRef = useRef(onSample);
  callbackRef.current = onSample;
  const hidden = useDocumentHidden();

  useEffect(() => {
    if (!enabled || hidden) return;
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return;
    }

    const read = createGamepadReader();
    let raf = 0;

    const tick = () => {
      const sample = read();
      if (sample.connected) {
        callbackRef.current(sample);
      }
      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [enabled, hidden]);
}
