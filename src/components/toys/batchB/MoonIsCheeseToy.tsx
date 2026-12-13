'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { DesignXrayMode } from '@content/schema';
import type { InteractiveToyProps } from '@/components/toys/registry';
import { usePlaytestStore } from '@/lib/store';
import { QUALITY_PRESETS } from '@/lib/quality/adaptiveQualityManager';
import {
  createGamepadReader,
  getXrayPalette,
  syncCanvasResolution,
  useDocumentHidden,
  usePrefersReducedMotion,
} from './toyUtils';

const LOGICAL_W = 600;
const LOGICAL_H = 400;
const ASPECT = LOGICAL_W / LOGICAL_H; // 1.5

// Shared SDF coordinates in [-1.5, 1.5] x [-1, 1]
const CRATER_C = { x: 0.0, y: -0.36, r: 0.17 }; // Origin / Landing Pad
const CRATER_A = { x: 0.48, y: 0.14, r: 0.18 }; // Key Chamber
const CRATER_B = { x: -0.48, y: 0.14, r: 0.2 }; // Locked Vault
const MID_RIGHT = { x: 0.32, y: -0.14 };
const MID_LEFT = { x: -0.32, y: -0.14 };
const TOP_ARCH = { x: 0.0, y: 0.42 };
const GATE_POS = { x: -0.4, y: 0.0 };
const KEY_POS = { x: 0.49, y: 0.15 };

const PORES = [
  { x: 0.0, y: 0.59, r: 0.085 },
  { x: -0.62, y: -0.33, r: 0.075 },
  { x: 0.62, y: -0.31, r: 0.07 },
  { x: -0.18, y: 0.2, r: 0.055 },
  { x: 0.2, y: 0.22, r: 0.06 },
  { x: 0.0, y: -0.68, r: 0.055 },
];

function sdCircle(px: number, py: number, cx: number, cy: number, r: number): number {
  return Math.hypot(px - cx, py - cy) - r;
}

function sdSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const denom = bax * bax + bay * bay;
  const h = denom > 0 ? Math.max(0, Math.min(1, (pax * bax + pay * bay) / denom)) : 0;
  return Math.hypot(pax - bax * h, pay - bay * h);
}

function opSmoothUnion(d1: number, d2: number, k: number): number {
  const h = Math.max(k - Math.abs(d1 - d2), 0) / k;
  return Math.min(d1, d2) - h * h * k * 0.25;
}

/**
 * Signed distance to walkable interior (< 0 means inside navigable cavern).
 */
function evalWalkableCaveSDF(x: number, y: number, gateOpen: boolean): number {
  let d = sdCircle(x, y, CRATER_C.x, CRATER_C.y, CRATER_C.r);
  d = opSmoothUnion(d, sdCircle(x, y, CRATER_A.x, CRATER_A.y, CRATER_A.r), 0.05);
  d = opSmoothUnion(d, sdCircle(x, y, CRATER_B.x, CRATER_B.y, CRATER_B.r), 0.05);

  // Tunnel C -> MidRight -> A
  d = opSmoothUnion(d, sdSegment(x, y, CRATER_C.x, CRATER_C.y, MID_RIGHT.x, MID_RIGHT.y) - 0.075, 0.04);
  d = opSmoothUnion(d, sdSegment(x, y, MID_RIGHT.x, MID_RIGHT.y, CRATER_A.x, CRATER_A.y) - 0.075, 0.04);

  // Tunnel C -> MidLeft -> B
  d = opSmoothUnion(d, sdSegment(x, y, CRATER_C.x, CRATER_C.y, MID_LEFT.x, MID_LEFT.y) - 0.075, 0.04);
  d = opSmoothUnion(d, sdSegment(x, y, MID_LEFT.x, MID_LEFT.y, CRATER_B.x, CRATER_B.y) - 0.075, 0.04);

  // Upper Arch Loop opens once Gate B is unlocked
  if (gateOpen) {
    d = opSmoothUnion(d, sdSegment(x, y, CRATER_B.x, CRATER_B.y, TOP_ARCH.x, TOP_ARCH.y) - 0.055, 0.04);
    d = opSmoothUnion(d, sdSegment(x, y, TOP_ARCH.x, TOP_ARCH.y, CRATER_A.x, CRATER_A.y) - 0.055, 0.04);
  }

  return d;
}

/**
 * Signed distance to solid cheese body (< 0 means solid cheese, > 0 means space or hollowed crater).
 */
function evalCheeseBodySDF(x: number, y: number, gateOpen: boolean): number {
  const moon = sdCircle(x, y, 0, 0, 0.86);
  const cave = evalWalkableCaveSDF(x, y, gateOpen);
  let cheese = Math.max(moon, -cave);
  for (let i = 0; i < PORES.length; i += 1) {
    const pore = PORES[i]!;
    cheese = Math.max(cheese, -sdCircle(x, y, pore.x, pore.y, pore.r));
  }
  return cheese;
}

function evalCaveGradient(x: number, y: number, gateOpen: boolean): [number, number] {
  const e = 0.004;
  const gx = evalWalkableCaveSDF(x + e, y, gateOpen) - evalWalkableCaveSDF(x - e, y, gateOpen);
  const gy = evalWalkableCaveSDF(x, y + e, gateOpen) - evalWalkableCaveSDF(x, y - e, gateOpen);
  const len = Math.hypot(gx, gy) || 1;
  return [gx / len, gy / len];
}

// Cave nav graph for click/tap waypoint traversal
const NAV_NODES = [
  { id: 'C', x: CRATER_C.x, y: CRATER_C.y }, // 0
  { id: 'MR', x: MID_RIGHT.x, y: MID_RIGHT.y }, // 1
  { id: 'A', x: CRATER_A.x, y: CRATER_A.y }, // 2
  { id: 'ML', x: MID_LEFT.x, y: MID_LEFT.y }, // 3
  { id: 'B', x: CRATER_B.x, y: CRATER_B.y }, // 4
  { id: 'T', x: TOP_ARCH.x, y: TOP_ARCH.y }, // 5
];

function computeCaveRoute(
  fromX: number,
  fromY: number,
  targetX: number,
  targetY: number,
  gateOpen: boolean
): Array<{ x: number; y: number }> {
  const nearestNode = (px: number, py: number) => {
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < NAV_NODES.length; i += 1) {
      if (i === 5 && !gateOpen) continue;
      if (i === 4 && !gateOpen) continue;
      const n = NAV_NODES[i]!;
      const d = Math.hypot(px - n.x, py - n.y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  };

  const adj: Record<number, number[]> = gateOpen
    ? { 0: [1, 3], 1: [0, 2], 2: [1, 5], 3: [0, 4], 4: [3, 5], 5: [2, 4] }
    : { 0: [1, 3], 1: [0, 2], 2: [1], 3: [0, 4], 4: [3], 5: [] };

  const startIdx = nearestNode(fromX, fromY);
  // Allow targeting Crater B node (idx 4) even when locked so player walks up to gate and tests it!
  let endIdx = 0;
  let endDist = Infinity;
  for (let i = 0; i < NAV_NODES.length; i += 1) {
    if (i === 5 && !gateOpen) continue;
    const n = NAV_NODES[i]!;
    const d = Math.hypot(targetX - n.x, targetY - n.y);
    if (d < endDist) {
      endDist = d;
      endIdx = i;
    }
  }

  const queue: number[][] = [[startIdx]];
  const seen = new Set<number>([startIdx]);
  let nodeChain: number[] = [startIdx];

  while (queue.length > 0) {
    const path = queue.shift()!;
    const last = path[path.length - 1]!;
    if (last === endIdx) {
      nodeChain = path;
      break;
    }
    for (const next of adj[last] ?? []) {
      if (!seen.has(next)) {
        seen.add(next);
        queue.push([...path, next]);
      }
    }
  }

  const pts = nodeChain.map((i) => ({ x: NAV_NODES[i]!.x, y: NAV_NODES[i]!.y }));
  if (evalWalkableCaveSDF(targetX, targetY, gateOpen) < 0.02) {
    pts.push({ x: targetX, y: targetY });
  }
  return pts;
}

const VERT_SRC = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform float uTime;
uniform float uAspect;
uniform vec2 uPlayer;
uniform float uHasKey;
uniform float uGateOpen;
uniform float uLoopLit;
uniform int uXrayMode; // 0=Final, 1=Blockout, 2=Systems, 3=Numbers
uniform float uCalm;

float sdCircle(vec2 p, vec2 c, float r) {
  return length(p - c) - r;
}

float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}

float opSmoothUnion(float d1, float d2, float k) {
  float h = clamp(0.5 + 0.5 * (d2 - d1) / k, 0.0, 1.0);
  return mix(d2, d1, h) - k * h * (1.0 - h);
}

float evalCaveSDF(vec2 p) {
  vec2 cC = vec2(0.0, -0.36);
  vec2 cA = vec2(0.48, 0.14);
  vec2 cB = vec2(-0.48, 0.14);
  vec2 mR = vec2(0.32, -0.14);
  vec2 mL = vec2(-0.32, -0.14);
  vec2 tA = vec2(0.0, 0.42);

  float d = sdCircle(p, cC, 0.17);
  d = opSmoothUnion(d, sdCircle(p, cA, 0.18), 0.05);
  d = opSmoothUnion(d, sdCircle(p, cB, 0.20), 0.05);

  d = opSmoothUnion(d, sdSegment(p, cC, mR) - 0.075, 0.04);
  d = opSmoothUnion(d, sdSegment(p, mR, cA) - 0.075, 0.04);
  d = opSmoothUnion(d, sdSegment(p, cC, mL) - 0.075, 0.04);
  d = opSmoothUnion(d, sdSegment(p, mL, cB) - 0.075, 0.04);

  if (uGateOpen > 0.5) {
    d = opSmoothUnion(d, sdSegment(p, cB, tA) - 0.055, 0.04);
    d = opSmoothUnion(d, sdSegment(p, tA, cA) - 0.055, 0.04);
  }
  return d;
}

float evalCheeseSDF(vec2 p) {
  float moon = sdCircle(p, vec2(0.0), 0.86);
  float cave = evalCaveSDF(p);
  float cheese = max(moon, -cave);
  cheese = max(cheese, -sdCircle(p, vec2(0.0, 0.59), 0.085));
  cheese = max(cheese, -sdCircle(p, vec2(-0.62, -0.33), 0.075));
  cheese = max(cheese, -sdCircle(p, vec2(0.62, -0.31), 0.07));
  cheese = max(cheese, -sdCircle(p, vec2(-0.18, 0.20), 0.055));
  cheese = max(cheese, -sdCircle(p, vec2(0.20, 0.22), 0.06));
  cheese = max(cheese, -sdCircle(p, vec2(0.0, -0.68), 0.055));
  return cheese;
}

float evalLoopPathSDF(vec2 p) {
  vec2 cC = vec2(0.0, -0.36);
  vec2 cA = vec2(0.48, 0.14);
  vec2 cB = vec2(-0.48, 0.14);
  vec2 mR = vec2(0.32, -0.14);
  vec2 mL = vec2(-0.32, -0.14);
  vec2 tA = vec2(0.0, 0.42);

  float d = sdSegment(p, cC, mR);
  d = min(d, sdSegment(p, mR, cA));
  d = min(d, sdSegment(p, cC, mL));
  d = min(d, sdSegment(p, mL, cB));
  d = min(d, sdSegment(p, cB, tA));
  d = min(d, sdSegment(p, tA, cA));
  return d;
}

void main() {
  vec2 p = vec2((vUv.x * 2.0 - 1.0) * uAspect, vUv.y * 2.0 - 1.0);
  float dCheese = evalCheeseSDF(p);
  float dCave = evalCaveSDF(p);
  float dMoon = sdCircle(p, vec2(0.0), 0.86);

  // Finite-difference normal for sculpted SDF rim shading
  vec2 eps = vec2(0.005, 0.0);
  vec2 grad = normalize(vec2(
    evalCheeseSDF(p + eps.xy) - evalCheeseSDF(p - eps.xy),
    evalCheeseSDF(p + eps.yx) - evalCheeseSDF(p - eps.yx)
  ) + vec2(1e-5));

  vec3 spaceBg = (uXrayMode == 1) ? vec3(0.12, 0.13, 0.16)
               : (uXrayMode == 2 || uXrayMode == 3) ? vec3(0.05, 0.06, 0.08)
               : vec3(0.078, 0.102, 0.141); // #141A24 lunar navy

  vec3 cheeseCol = vec3(0.957, 0.769, 0.306); // #F4C44E cheddar
  vec3 rindCol = vec3(0.890, 0.545, 0.231);   // #E38B3B rind amber
  vec3 caveCol = vec3(0.105, 0.133, 0.185);
  vec3 limeCol = vec3(0.776, 0.957, 0.196);   // #C6F432 Debug Lime
  vec3 creamCol = vec3(0.980, 0.953, 0.875);  // #FAF3DF Moonlight Cream

  vec3 col = spaceBg;

  if (uXrayMode == 1) {
    // Blockout mode: raw clay-concrete SDF iso-contours
    float iso = smoothstep(0.025, 0.0, abs(fract(dCheese * 16.0) - 0.5));
    float zeroLine = smoothstep(0.014, 0.002, abs(dCheese));
    vec3 clay = (dCheese < 0.0) ? vec3(0.22, 0.24, 0.29) : vec3(0.13, 0.14, 0.18);
    col = mix(clay, vec3(0.54, 0.56, 0.60), iso * 0.45);
    col = mix(col, limeCol, zeroLine);
  } else {
    // Sculpted cheese body vs hollow cavern
    if (dMoon < 0.0) {
      if (dCheese < 0.0) {
        float rim = smoothstep(0.14, 0.0, -dCheese);
        float light = clamp(dot(-grad, normalize(vec2(-0.55, 0.75))) * 0.5 + 0.5, 0.0, 1.0);
        vec3 base = mix(cheeseCol, rindCol, rim * 0.65);
        base *= (0.78 + 0.26 * light);
        col = (uXrayMode == 2 || uXrayMode == 3) ? mix(vec3(0.12, 0.14, 0.18), base, 0.28) : base;
      } else {
        col = caveCol;
      }
      // Crisp inner SDF outline
      float edge = smoothstep(0.012, 0.001, abs(dCheese));
      col = mix(col, (uXrayMode == 2) ? limeCol : rindCol, edge * 0.85);
    }
  }

  // Systems / Numbers zero-contour on walkable cave boundary
  if (uXrayMode == 2 || uXrayMode == 3) {
    float caveEdge = smoothstep(0.011, 0.002, abs(dCave));
    col = mix(col, limeCol, caveEdge * 0.7);
  }

  // Illuminated Metroidvania Backtracking Loop
  if (uLoopLit > 0.5) {
    float dLoop = evalLoopPathSDF(p);
    float pulse = (uCalm > 0.5) ? 1.0 : (0.75 + 0.25 * sin(uTime * 4.0 - p.x * 8.0));
    float lineMask = smoothstep(0.022, 0.004, dLoop);
    col = mix(col, limeCol * pulse, lineMask * 0.9);
  }

  // Locked Crater B Gate Barrier
  if (uGateOpen < 0.5) {
    float dGate = sdSegment(p, vec2(-0.465, -0.037), vec2(-0.335, 0.037));
    float gateMask = smoothstep(0.018, 0.004, dGate);
    vec3 gateCol = (uXrayMode == 1) ? vec3(0.9, 0.9, 0.9) : vec3(0.94, 0.35, 0.27);
    col = mix(col, gateCol, gateMask);
  }

  // Glowing Key in Crater A (when uncollected)
  if (uHasKey < 0.5) {
    float dKey = sdCircle(p, vec2(0.49, 0.15), 0.036);
    float glow = smoothstep(0.12, 0.0, dKey) * 0.55;
    float core = smoothstep(0.008, 0.0, dKey);
    col += ((uXrayMode == 1) ? limeCol : cheeseCol) * glow;
    col = mix(col, creamCol, core);
  }

  // Small Kid Explorer SDF character
  float dKidBody = sdCircle(p, uPlayer, 0.042);
  float dKidHead = sdCircle(p, uPlayer + vec2(0.0, 0.046), 0.026);
  float dKid = min(dKidBody, dKidHead);
  float kidMask = smoothstep(0.008, 0.0, dKid);
  float kidOutline = smoothstep(0.015, 0.006, abs(dKid));
  col = mix(col, (uHasKey > 0.5) ? limeCol : vec3(0.08, 0.10, 0.14), kidOutline);
  col = mix(col, creamCol, kidMask);

  fragColor = vec4(col, 1.0);
}
`;

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function MoonIsCheeseToy({
  project,
  xrayMode,
  qualityTier,
  calmMode,
  onInteract,
}: InteractiveToyProps) {
  const [hasKey, setHasKey] = useState(false);
  const [gateOpen, setGateOpen] = useState(false);
  const [gateInspected, setGateInspected] = useState(false);
  const [loopLit, setLoopLit] = useState(false);
  const [renderBackend, setRenderBackend] = useState<'webgl2' | 'canvas2d'>('webgl2');
  const [telemetry, setTelemetry] = useState({
    px: CRATER_C.x,
    py: CRATER_C.y,
    sdf: -0.17,
    distKey: 0.7,
    distGate: 0.45,
  });
  const [statusMessage, setStatusMessage] = useState(
    'Move with WASD/Arrows/Stick or Click Crater A to grab the glowing Moon Key.'
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const isDocHidden = useDocumentHidden();
  const isCalm = calmMode || reducedMotion;

  const useWebGL2 =
    qualityTier !== 'low' && qualityTier !== 'off';

  const simRef = useRef({
    px: CRATER_C.x,
    py: CRATER_C.y,
    hasKey: false,
    gateOpen: false,
    gateInspected: false,
    loopLit: false,
    waypoints: [] as Array<{ x: number; y: number }>,
  });

  const keysRef = useRef({ up: false, down: false, left: false, right: false });
  const xrayRef = useRef<DesignXrayMode>(xrayMode);
  xrayRef.current = xrayMode;

  const resetMoon = useCallback(() => {
    onInteract();
    simRef.current = {
      px: CRATER_C.x,
      py: CRATER_C.y,
      hasKey: false,
      gateOpen: false,
      gateInspected: false,
      loopLit: false,
      waypoints: [],
    };
    setHasKey(false);
    setGateOpen(false);
    setGateInspected(false);
    setLoopLit(false);
    setStatusMessage('Reset to Crater C. Grab the glowing Key in Crater A, then backtrack to Crater B.');
  }, [onInteract]);

  const steerToCrater = useCallback(
    (target: 'A' | 'B' | 'C') => {
      onInteract();
      const s = simRef.current;
      const dest =
        target === 'A' ? KEY_POS : target === 'B' ? CRATER_B : CRATER_C;
      s.waypoints = computeCaveRoute(s.px, s.py, dest.x, dest.y, s.gateOpen);
    },
    [onInteract]
  );

  // Keyboard movement listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      const k = e.key.toLowerCase();
      if (e.key === 'ArrowUp' || k === 'w') {
        if (document.activeElement?.closest('[data-toy="moon-is-cheese"]') || k === 'w') {
          e.preventDefault();
          keysRef.current.up = true;
          simRef.current.waypoints = [];
        }
      } else if (e.key === 'ArrowDown' || k === 's') {
        if (document.activeElement?.closest('[data-toy="moon-is-cheese"]') || k === 's') {
          e.preventDefault();
          keysRef.current.down = true;
          simRef.current.waypoints = [];
        }
      } else if (e.key === 'ArrowLeft' || k === 'a') {
        if (document.activeElement?.closest('[data-toy="moon-is-cheese"]') || k === 'a') {
          e.preventDefault();
          keysRef.current.left = true;
          simRef.current.waypoints = [];
        }
      } else if (e.key === 'ArrowRight' || k === 'd') {
        if (document.activeElement?.closest('[data-toy="moon-is-cheese"]') || k === 'd') {
          e.preventDefault();
          keysRef.current.right = true;
          simRef.current.waypoints = [];
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (e.key === 'ArrowUp' || k === 'w') keysRef.current.up = false;
      if (e.key === 'ArrowDown' || k === 's') keysRef.current.down = false;
      if (e.key === 'ArrowLeft' || k === 'a') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || k === 'd') keysRef.current.right = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Canvas click-to-move inside SDF cheese caves
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.currentTarget.focus({ preventScroll: true });
    const canvas = overlayCanvasRef.current ?? canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const u = (e.clientX - rect.left) / Math.max(1, rect.width);
    const v = 1 - (e.clientY - rect.top) / Math.max(1, rect.height);
    const wx = (u * 2 - 1) * ASPECT;
    const wy = v * 2 - 1;

    onInteract();
    const s = simRef.current;
    s.waypoints = computeCaveRoute(s.px, s.py, wx, wy, s.gateOpen);
  };

  // Pre-rendered Canvas2D fallback SDF cheese buffer (rebuilt only when gateOpen/xrayMode changes)
  const fallbackBufferRef = useRef<{
    canvas: HTMLCanvasElement;
    key: string;
  } | null>(null);

  const drawCanvas2DFallback = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      timeSec: number,
      mode: DesignXrayMode,
      px: number,
      py: number,
      keyTaken: boolean,
      open: boolean,
      lit: boolean
    ) => {
      const pal = getXrayPalette(project.slug, mode);
      const cacheKey = `${mode}_${open ? 1 : 0}`;
      if (!fallbackBufferRef.current || fallbackBufferRef.current.key !== cacheKey) {
        const bufW = 240;
        const bufH = 160;
        const off = document.createElement('canvas');
        off.width = bufW;
        off.height = bufH;
        const offCtx = off.getContext('2d');
        if (offCtx) {
          const img = offCtx.createImageData(bufW, bufH);
          const data = img.data;
          for (let j = 0; j < bufH; j += 1) {
            const wy = 1 - ((j + 0.5) / bufH) * 2;
            for (let i = 0; i < bufW; i += 1) {
              const wx = (((i + 0.5) / bufW) * 2 - 1) * ASPECT;
              const dCheese = evalCheeseBodySDF(wx, wy, open);
              const dCave = evalWalkableCaveSDF(wx, wy, open);
              const dMoon = sdCircle(wx, wy, 0, 0, 0.86);

              let r = 20;
              let g = 26;
              let b = 36;

              if (mode === 'Blockout') {
                const isoBand = Math.abs(((dCheese * 16) % 1 + 1) % 1 - 0.5) < 0.08;
                const zero = Math.abs(dCheese) < 0.015;
                if (zero) {
                  r = 198; g = 244; b = 50;
                } else if (dCheese < 0) {
                  r = isoBand ? 110 : 56;
                  g = isoBand ? 115 : 62;
                  b = isoBand ? 125 : 74;
                } else {
                  r = isoBand ? 70 : 32;
                  g = isoBand ? 74 : 35;
                  b = isoBand ? 82 : 44;
                }
              } else if (dMoon < 0) {
                if (dCheese < 0) {
                  const rim = Math.max(0, Math.min(1, 1 + dCheese / 0.14));
                  r = Math.round(244 - rim * 20);
                  g = Math.round(196 - rim * 55);
                  b = Math.round(78 - rim * 20);
                  if (mode === 'Systems' || mode === 'Numbers') {
                    r = Math.round(r * 0.3 + 22);
                    g = Math.round(g * 0.3 + 26);
                    b = Math.round(b * 0.3 + 34);
                  }
                } else {
                  r = 26; g = 34; b = 47;
                }
                if ((mode === 'Systems' || mode === 'Numbers') && Math.abs(dCave) < 0.014) {
                  r = 198; g = 244; b = 50;
                }
              }
              const idx = (j * bufW + i) * 4;
              data[idx] = r;
              data[idx + 1] = g;
              data[idx + 2] = b;
              data[idx + 3] = 255;
            }
          }
          offCtx.putImageData(img, 0, 0);
        }
        fallbackBufferRef.current = { canvas: off, key: cacheKey };
      }

      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
      ctx.drawImage(fallbackBufferRef.current.canvas, 0, 0, LOGICAL_W, LOGICAL_H);

      const toPx = (wx: number, wy: number) => [
        ((wx / ASPECT + 1) * 0.5) * LOGICAL_W,
        ((1 - wy) * 0.5) * LOGICAL_H,
      ] as const;

      if (lit) {
        const pts = [CRATER_C, MID_RIGHT, CRATER_A, TOP_ARCH, CRATER_B, MID_LEFT, CRATER_C];
        ctx.strokeStyle = '#C6F432';
        ctx.lineWidth = 4;
        ctx.beginPath();
        pts.forEach((pt, idx) => {
          const [sx, sy] = toPx(pt.x, pt.y);
          if (idx === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        });
        ctx.stroke();
      }

      if (!open) {
        const [g1x, g1y] = toPx(-0.465, -0.037);
        const [g2x, g2y] = toPx(-0.335, 0.037);
        ctx.strokeStyle = '#F05945';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(g1x, g1y);
        ctx.lineTo(g2x, g2y);
        ctx.stroke();
      }

      if (!keyTaken) {
        const [kx, ky] = toPx(KEY_POS.x, KEY_POS.y);
        const pulse = isCalm ? 8 : 8 + Math.sin(timeSec * 4) * 2;
        ctx.fillStyle = pal.primary;
        ctx.beginPath();
        ctx.arc(kx, ky, pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      const [kidX, kidY] = toPx(px, py);
      ctx.fillStyle = '#FAF3DF';
      ctx.strokeStyle = keyTaken ? '#C6F432' : '#0C0D10';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(kidX, kidY, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    },
    [isCalm, project.slug]
  );

  // Main Simulation + WebGL2 SDF / Canvas2D Fallback Loop
  useEffect(() => {
    if (isDocHidden) return;
    const glCanvas = canvasRef.current;
    const overlayCanvas = overlayCanvasRef.current;
    if (!glCanvas || !overlayCanvas) return;

    let gl: WebGL2RenderingContext | null = null;
    let program: WebGLProgram | null = null;
    let vao: WebGLVertexArrayObject | null = null;
    let vbo: WebGLBuffer | null = null;
    let vShader: WebGLShader | null = null;
    let fShader: WebGLShader | null = null;

    let uTimeLoc: WebGLUniformLocation | null = null;
    let uAspectLoc: WebGLUniformLocation | null = null;
    let uPlayerLoc: WebGLUniformLocation | null = null;
    let uHasKeyLoc: WebGLUniformLocation | null = null;
    let uGateOpenLoc: WebGLUniformLocation | null = null;
    let uLoopLitLoc: WebGLUniformLocation | null = null;
    let uXrayModeLoc: WebGLUniformLocation | null = null;
    let uCalmLoc: WebGLUniformLocation | null = null;

    let activeBackend: 'webgl2' | 'canvas2d' = 'canvas2d';

    const initWebGL2 = () => {
      if (!useWebGL2) return;
      try {
        const ctx = glCanvas.getContext('webgl2', {
          antialias: true,
          powerPreference: 'default',
          failIfMajorPerformanceCaveat: false,
        });
        if (!ctx) return;

        vShader = compileShader(ctx, ctx.VERTEX_SHADER, VERT_SRC);
        fShader = compileShader(ctx, ctx.FRAGMENT_SHADER, FRAG_SRC);
        if (!vShader || !fShader) return;

        const prog = ctx.createProgram();
        if (!prog) return;
        ctx.attachShader(prog, vShader);
        ctx.attachShader(prog, fShader);
        ctx.linkProgram(prog);
        if (!ctx.getProgramParameter(prog, ctx.LINK_STATUS)) {
          ctx.deleteProgram(prog);
          return;
        }

        const quadVao = ctx.createVertexArray();
        const quadVbo = ctx.createBuffer();
        ctx.bindVertexArray(quadVao);
        ctx.bindBuffer(ctx.ARRAY_BUFFER, quadVbo);
        ctx.bufferData(
          ctx.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
          ctx.STATIC_DRAW
        );
        const posLoc = ctx.getAttribLocation(prog, 'aPos');
        if (posLoc >= 0) {
          ctx.enableVertexAttribArray(posLoc);
          ctx.vertexAttribPointer(posLoc, 2, ctx.FLOAT, false, 0, 0);
        }

        gl = ctx;
        program = prog;
        vao = quadVao;
        vbo = quadVbo;

        uTimeLoc = ctx.getUniformLocation(prog, 'uTime');
        uAspectLoc = ctx.getUniformLocation(prog, 'uAspect');
        uPlayerLoc = ctx.getUniformLocation(prog, 'uPlayer');
        uHasKeyLoc = ctx.getUniformLocation(prog, 'uHasKey');
        uGateOpenLoc = ctx.getUniformLocation(prog, 'uGateOpen');
        uLoopLitLoc = ctx.getUniformLocation(prog, 'uLoopLit');
        uXrayModeLoc = ctx.getUniformLocation(prog, 'uXrayMode');
        uCalmLoc = ctx.getUniformLocation(prog, 'uCalm');

        activeBackend = 'webgl2';
      } catch {
        activeBackend = 'canvas2d';
      }
    };

    initWebGL2();
    setRenderBackend(activeBackend);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      activeBackend = 'canvas2d';
      setRenderBackend('canvas2d');
    };
    glCanvas.addEventListener('webglcontextlost', onContextLost);

    const readGamepad = createGamepadReader();
    let rafId = 0;
    let lastNow = performance.now();
    let elapsed = 0;
    let hudTick = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      elapsed += dt;

      const s = simRef.current;
      const gp = readGamepad();

      // Determine movement input (Keyboard + Gamepad + Click Waypoints)
      let vx =
        (keysRef.current.right ? 1 : 0) - (keysRef.current.left ? 1 : 0) + (gp.connected ? gp.axisX : 0);
      let vy =
        (keysRef.current.up ? 1 : 0) - (keysRef.current.down ? 1 : 0) - (gp.connected ? gp.axisY : 0);

      if (Math.hypot(vx, vy) > 0.05) {
        s.waypoints = [];
        const len = Math.hypot(vx, vy);
        vx /= len;
        vy /= len;
      } else if (s.waypoints.length > 0) {
        const wp = s.waypoints[0]!;
        const dx = wp.x - s.px;
        const dy = wp.y - s.py;
        const d = Math.hypot(dx, dy);
        if (d < 0.04) {
          s.waypoints.shift();
        } else {
          vx = dx / d;
          vy = dy / d;
        }
      }

      if (Math.hypot(vx, vy) > 0.01) {
        const speed = 0.56;
        let nx = s.px + vx * speed * dt;
        let ny = s.py + vy * speed * dt;

        // Gate B collision before key is collected and unlocked
        if (!s.gateOpen) {
          const distToGate = Math.hypot(nx - GATE_POS.x, ny - GATE_POS.y);
          if (distToGate < 0.11 && nx < GATE_POS.x + 0.05) {
            if (s.hasKey) {
              s.gateOpen = true;
              s.loopLit = true;
              setGateOpen(true);
              setLoopLit(true);
              usePlaytestStore.getState().unlockAchievement('backtracking');
              onInteract();
              setStatusMessage(
                'Crater B Gate unlocked! Full Metroidvania backtracking loop illuminated across the moon.'
              );
            } else {
              // Bounce/push back out of locked gate
              nx = s.px;
              ny = s.py;
              s.waypoints = [];
              if (!s.gateInspected) {
                s.gateInspected = true;
                setGateInspected(true);
                setStatusMessage('Crater B is locked! Explore Crater A on the right for the Moon Key.');
              }
            }
          }
        }

        // SDF Cave Wall Collision & Smooth Sliding
        const caveD = evalWalkableCaveSDF(nx, ny, s.gateOpen);
        const playerRadius = 0.04;
        if (caveD > -playerRadius) {
          const [gx, gy] = evalCaveGradient(nx, ny, s.gateOpen);
          const push = caveD + playerRadius;
          nx -= gx * push;
          ny -= gy * push;
        }

        if (evalWalkableCaveSDF(nx, ny, s.gateOpen) <= -playerRadius * 0.5) {
          s.px = nx;
          s.py = ny;
        }
      }

      // Check Key pickup in Crater A
      if (!s.hasKey && Math.hypot(s.px - KEY_POS.x, s.py - KEY_POS.y) < 0.12) {
        s.hasKey = true;
        setHasKey(true);
        onInteract();
        setStatusMessage('Grabbed the Moon Key in Crater A! Now backtrack to locked Crater B on the left.');
      }

      const mode = xrayRef.current;
      const modeInt =
        mode === 'Blockout' ? 1 : mode === 'Systems' ? 2 : mode === 'Numbers' ? 3 : 0;

      // Render WebGL2 or Canvas2D SDF
      if (activeBackend === 'webgl2' && gl && program && vao) {
        const preset = QUALITY_PRESETS[qualityTier] ?? QUALITY_PRESETS.high;
        const dpr = Math.min(window.devicePixelRatio || 1, preset.dprCap) * Math.max(0.7, preset.resolutionScale || 1);
        const w = Math.max(1, Math.round(LOGICAL_W * dpr));
        const h = Math.max(1, Math.round(LOGICAL_H * dpr));
        if (glCanvas.width !== w || glCanvas.height !== h) {
          glCanvas.width = w;
          glCanvas.height = h;
        }
        gl.viewport(0, 0, w, h);
        gl.useProgram(program);
        gl.bindVertexArray(vao);
        gl.uniform1f(uTimeLoc, elapsed);
        gl.uniform1f(uAspectLoc, ASPECT);
        gl.uniform2f(uPlayerLoc, s.px, s.py);
        gl.uniform1f(uHasKeyLoc, s.hasKey ? 1 : 0);
        gl.uniform1f(uGateOpenLoc, s.gateOpen ? 1 : 0);
        gl.uniform1f(uLoopLitLoc, s.loopLit ? 1 : 0);
        gl.uniform1i(uXrayModeLoc, modeInt);
        gl.uniform1f(uCalmLoc, isCalm ? 1 : 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      // Overlay Canvas (draws Canvas2D fallback if active, plus crisp X-ray labels/telemetry)
      const oCtx = syncCanvasResolution(overlayCanvas, LOGICAL_W, LOGICAL_H, qualityTier);
      if (oCtx) {
        if (activeBackend === 'canvas2d') {
          drawCanvas2DFallback(oCtx, elapsed, mode, s.px, s.py, s.hasKey, s.gateOpen, s.loopLit);
        } else {
          oCtx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
        }

        const toPx = (wx: number, wy: number) => [
          ((wx / ASPECT + 1) * 0.5) * LOGICAL_W,
          ((1 - wy) * 0.5) * LOGICAL_H,
        ] as const;

        const [ax, ay] = toPx(CRATER_A.x, CRATER_A.y);
        const [bx, by] = toPx(CRATER_B.x, CRATER_B.y);
        const [cx, cy] = toPx(CRATER_C.x, CRATER_C.y);

        if (mode === 'Systems') {
          oCtx.strokeStyle = '#C6F432';
          oCtx.setLineDash([5, 4]);
          oCtx.lineWidth = 1.5;
          oCtx.beginPath();
          oCtx.moveTo(cx, cy);
          oCtx.lineTo(ax, ay);
          oCtx.moveTo(ax, ay);
          oCtx.lineTo(bx, by);
          oCtx.stroke();
          oCtx.setLineDash([]);
        }

        oCtx.font = '600 10px "Fragment Mono", monospace';
        oCtx.fillStyle = mode === 'Blockout' ? '#E9E7E1' : '#FAF3DF';
        oCtx.fillText('CRATER A (KEY)', ax - 42, ay - 40);
        oCtx.fillText(s.gateOpen ? 'CRATER B (OPEN)' : 'CRATER B (LOCKED)', bx - 50, by - 44);
        oCtx.fillText('START [C]', cx - 28, cy + 44);

        if (mode === 'Numbers') {
          oCtx.fillStyle = '#C6F432';
          oCtx.fillText(`r=${CRATER_A.r.toFixed(2)}`, ax - 20, ay + 42);
          oCtx.fillText(`r=${CRATER_B.r.toFixed(2)}`, bx - 20, by + 44);
          oCtx.fillText(`r=${CRATER_C.r.toFixed(2)}`, cx - 20, cy - 36);
        }
      }

      hudTick += 1;
      if (hudTick % 6 === 0) {
        setTelemetry({
          px: Number(s.px.toFixed(2)),
          py: Number(s.py.toFixed(2)),
          sdf: Number(evalWalkableCaveSDF(s.px, s.py, s.gateOpen).toFixed(3)),
          distKey: Number(Math.hypot(s.px - KEY_POS.x, s.py - KEY_POS.y).toFixed(2)),
          distGate: Number(Math.hypot(s.px - GATE_POS.x, s.py - GATE_POS.y).toFixed(2)),
        });
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      glCanvas.removeEventListener('webglcontextlost', onContextLost);
      if (gl) {
        if (vao) gl.deleteVertexArray(vao);
        if (vbo) gl.deleteBuffer(vbo);
        if (program) gl.deleteProgram(program);
        if (vShader) gl.deleteShader(vShader);
        if (fShader) gl.deleteShader(fShader);
      }
    };
  }, [drawCanvas2DFallback, isCalm, isDocHidden, onInteract, qualityTier, useWebGL2]);

  return (
    <div
      data-toy="moon-is-cheese"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}
    >
      {/* Top Status & Backend Telemetry */}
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
          <span className={`badge ${hasKey ? 'badge-accent' : ''}`}>
            KEY: {hasKey ? 'COLLECTED' : 'IN CRATER A'}
          </span>
          <span className={`badge ${gateOpen ? 'badge-accent' : ''}`}>
            CRATER B: {gateOpen ? 'UNLOCKED' : 'LOCKED'}
          </span>
          <span className="badge">
            {renderBackend === 'webgl2' ? 'WEBGL2 SDF SHADER' : 'CANVAS2D SDF FALLBACK'}
          </span>
        </div>

        <span className="mono" style={{ fontSize: 'var(--text-mono-xs)' }}>
          {xrayMode === 'Numbers'
            ? `SDF(${telemetry.px}, ${telemetry.py})=${telemetry.sdf} · dKey=${telemetry.distKey} · dGate=${telemetry.distGate}`
            : loopLit
              ? 'METROIDVANIA LOOP ILLUMINATED'
              : 'EXPLORE -> KEY -> BACKTRACK'}
        </span>
      </div>

      {/* Layered WebGL2 SDF + Overlay Canvas */}
      <div
        style={{
          position: 'relative',
          border: '1px solid var(--color-border-interactive)',
          backgroundColor: '#141A24',
          width: '100%',
          aspectRatio: '600 / 400',
        }}
      >
        <canvas
          ref={canvasRef}
          width={LOGICAL_W}
          height={LOGICAL_H}
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            display: 'block',
          }}
        />
        <canvas
          ref={overlayCanvasRef}
          width={LOGICAL_W}
          height={LOGICAL_H}
          tabIndex={0}
          onClick={handleCanvasClick}
          aria-label="Moon is Cheese procedural SDF moon canvas. Click any crater or use WASD/Arrows to move the kid explorer."
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            display: 'block',
            cursor: 'pointer',
          }}
        />
      </div>

      {/* Systems X-Ray: Lock-and-Key Backtracking Dependency Graph */}
      {xrayMode === 'Systems' && (
        <section
          aria-label="Lock and key Metroidvania dependency graph"
          style={{
            border: '1px solid var(--color-accent)',
            backgroundColor: 'var(--color-bg-elevated)',
            color: 'var(--color-text-primary)',
            padding: 'var(--space-4)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-2)',
          }}
        >
          <div className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-accent)' }}>
            SYSTEMS // LOCK-AND-KEY BACKTRACKING GRAPH
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
              gap: 'var(--space-2)',
            }}
          >
            {[
              { title: '1. ORIGIN [C]', state: 'ACTIVE', done: true },
              {
                title: '2. LOCKED GATE [B]',
                state: gateOpen ? 'OPENED' : gateInspected ? 'OBSERVED' : 'SEALED',
                done: gateInspected || gateOpen,
              },
              {
                title: '3. MOON KEY [A]',
                state: hasKey ? 'ACQUIRED' : 'WAITING',
                done: hasKey,
              },
              {
                title: '4. BACKTRACK LOOP',
                state: loopLit ? 'ILLUMINATED' : 'PENDING',
                done: loopLit,
              },
            ].map((node) => (
              <div
                key={node.title}
                style={{
                  padding: 'var(--space-2)',
                  border: `1px solid ${node.done ? 'var(--color-accent)' : 'var(--color-border-hairline)'}`,
                  backgroundColor: node.done ? 'var(--color-accent-tint)' : 'var(--color-bg-surface)',
                }}
              >
                <div className="mono" style={{ fontSize: 'var(--text-mono-xs)', fontWeight: 600 }}>
                  {node.title}
                </div>
                <div className="mono" style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                  {node.state}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Numbers X-Ray: Crater SDF Radii & Distances Table */}
      {xrayMode === 'Numbers' && (
        <div
          aria-label="SDF Crater Metrics"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: 'var(--space-2)',
            border: '1px solid var(--color-border-hairline)',
            backgroundColor: 'var(--color-bg-elevated)',
            color: 'var(--color-text-primary)',
            padding: 'var(--space-3)',
          }}
        >
          {[
            ['MOON RADIUS', '0.86 u'],
            ['CRATER A (KEY)', `(${CRATER_A.x}, ${CRATER_A.y}) r=${CRATER_A.r}`],
            ['CRATER B (VAULT)', `(${CRATER_B.x}, ${CRATER_B.y}) r=${CRATER_B.r}`],
            ['CRATER C (START)', `(${CRATER_C.x}, ${CRATER_C.y}) r=${CRATER_C.r}`],
            ['PLAYER SDF', String(telemetry.sdf)],
            ['DIST TO GATE', String(telemetry.distGate)],
          ].map(([label, val]) => (
            <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span className="field-label">{label}</span>
              <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-accent)' }}>
                {val}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Accessible Waypoint & Keyboard/Gamepad Controls */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', alignItems: 'center' }}>
        <button type="button" className="btn btn-sm" onClick={() => steerToCrater('A')}>
          Walk to Crater A (Key)
        </button>
        <button type="button" className="btn btn-sm" onClick={() => steerToCrater('B')}>
          Walk to Crater B (Gate)
        </button>
        <button type="button" className="btn btn-sm" onClick={() => steerToCrater('C')}>
          Return to Crater C
        </button>
        <button type="button" className="btn btn-sm" onClick={resetMoon}>
          Reset Moon
        </button>
      </div>

      <p
        role="status"
        aria-live="polite"
        className="mono"
        style={{ fontSize: 'var(--text-mono-xs)', margin: 0, opacity: 0.92 }}
      >
        {statusMessage}
      </p>
    </div>
  );
}
