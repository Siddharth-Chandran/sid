'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ArtContent, ArtGalleryCollection } from '@content/schema';
import { getArtContent, isNeedsMarker } from '@/lib/content';
import { usePlaytestStore } from '@/lib/store';
import { NeedsNote } from '@/components/chrome/NeedsNote';
import { PlayIcon, WatchIcon } from '@/components/icons';
import {
  syncCanvasResolution,
  useDocumentHidden,
  usePrefersReducedMotion,
} from '@/components/toys/batchB/toyUtils';

export interface ArtInteractiveViewerProps {
  art?: ArtContent;
  collections?: ArtGalleryCollection[];
}

type RenderMode = 'clay-wire' | 'clay' | 'wireframe';

interface Mesh3D {
  name: string;
  vertices: Array<[number, number, number]>;
  faces: Array<[number, number, number]>;
}

/**
 * Generates procedural 3D stand-in geometry (lathe vessel & faceted poly-head)
 * until Karthic's exported .glb assets from Behance 157767925 are dropped in.
 */
function buildLatheMesh(
  name: string,
  profile: Array<[number, number]>,
  segments: number
): Mesh3D {
  const vertices: Array<[number, number, number]> = [];
  const faces: Array<[number, number, number]> = [];

  for (let ring = 0; ring < profile.length; ring += 1) {
    const [r, y] = profile[ring]!;
    for (let s = 0; s < segments; s += 1) {
      const theta = (s / segments) * Math.PI * 2;
      vertices.push([Math.cos(theta) * r, y, Math.sin(theta) * r]);
    }
  }

  for (let ring = 0; ring < profile.length - 1; ring += 1) {
    const rowA = ring * segments;
    const rowB = (ring + 1) * segments;
    for (let s = 0; s < segments; s += 1) {
      const next = (s + 1) % segments;
      const a = rowA + s;
      const b = rowA + next;
      const c = rowB + next;
      const d = rowB + s;
      faces.push([a, b, c]);
      faces.push([a, c, d]);
    }
  }

  return { name, vertices, faces };
}

const PROCEDURAL_MESHES: Mesh3D[] = [
  buildLatheMesh(
    'Stand-in 01 // Sculpted Bust Blockout',
    [
      [0.01, -1.0],
      [0.62, -0.95],
      [0.45, -0.68],
      [0.26, -0.45],
      [0.24, -0.22],
      [0.54, -0.05],
      [0.62, 0.28],
      [0.56, 0.65],
      [0.34, 0.92],
      [0.01, 1.0],
    ],
    12
  ),
  buildLatheMesh(
    'Stand-in 02 // Turned Kiln Vessel',
    [
      [0.01, -0.95],
      [0.48, -0.95],
      [0.78, -0.45],
      [0.82, 0.08],
      [0.58, 0.52],
      [0.36, 0.78],
      [0.46, 0.94],
      [0.34, 0.94],
      [0.01, 0.72],
    ],
    14
  ),
];

const TOTAL_FRAMES = 24;
const VIEW_W = 520;
const VIEW_H = 340;

export function ArtInteractiveViewer({ art, collections }: ArtInteractiveViewerProps) {
  const resolvedContent = useMemo(() => art ?? getArtContent(), [art]);
  const resolvedCollections = collections ?? resolvedContent.collections;

  const modelCollection =
    resolvedCollections.find((c) => c.id === '3d-models') ?? resolvedCollections[0];
  const stopMotionCollection =
    resolvedCollections.find((c) => c.id === 'stop-motion') ?? resolvedCollections[1];

  const motionMode = usePlaytestStore((s) => s.motionMode);
  const resolvedTier = usePlaytestStore((s) => s.resolvedTier);
  const reducedMotion = usePrefersReducedMotion();
  const isDocHidden = useDocumentHidden();
  const isCalm = motionMode === 'calm' || motionMode === 'reduced' || reducedMotion;

  // --- (A) 3D Turntable State ---
  const [selectedSlotIdx, setSelectedSlotIdx] = useState(0);
  const [renderMode, setRenderMode] = useState<RenderMode>('clay-wire');
  const [autoSpin, setAutoSpin] = useState(false);
  const [zoom, setZoom] = useState(1.0);
  const [orbitDeg, setOrbitDeg] = useState({ yaw: 34, pitch: 18 });

  const orbitRef = useRef({
    yaw: (34 * Math.PI) / 180,
    pitch: (18 * Math.PI) / 180,
    velYaw: 0,
    velPitch: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });
  const canvas3DRef = useRef<HTMLCanvasElement | null>(null);

  // Respect calm / reduced motion for auto-spin default
  useEffect(() => {
    setAutoSpin(!isCalm);
  }, [isCalm]);

  // 3D Turntable Render Loop
  useEffect(() => {
    if (isDocHidden) return;
    const canvas = canvas3DRef.current;
    if (!canvas) return;

    let rafId = 0;
    let lastNow = performance.now();
    let hudFrame = 0;
    const mesh = PROCEDURAL_MESHES[selectedSlotIdx % PROCEDURAL_MESHES.length]!;

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const orb = orbitRef.current;
      if (!orb.dragging) {
        if (autoSpin && !isCalm) {
          orb.yaw += dt * 0.55;
        }
        if (!isCalm) {
          orb.yaw += orb.velYaw * dt;
          orb.pitch += orb.velPitch * dt;
          orb.velYaw *= Math.pow(0.06, dt);
          orb.velPitch *= Math.pow(0.06, dt);
        } else {
          orb.velYaw = 0;
          orb.velPitch = 0;
        }
        orb.pitch = Math.max(-1.1, Math.min(1.1, orb.pitch));
      }

      const tier = resolvedTier === 'off' ? 'medium' : resolvedTier;
      const ctx = syncCanvasResolution(canvas, VIEW_W, VIEW_H, tier);
      if (ctx) {
        // Solid Ink ground (zero gradients)
        ctx.fillStyle = '#0C0D10';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);

        // Drafting floor grid
        ctx.strokeStyle = '#1D2028';
        ctx.lineWidth = 1;
        for (let gx = 0; gx <= VIEW_W; gx += 32) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, VIEW_H);
          ctx.stroke();
        }
        for (let gy = 0; gy <= VIEW_H; gy += 32) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(VIEW_W, gy);
          ctx.stroke();
        }

        const cy = Math.cos(orb.yaw);
        const sy = Math.sin(orb.yaw);
        const cp = Math.cos(orb.pitch);
        const sp = Math.sin(orb.pitch);

        const cxMid = VIEW_W * 0.5;
        const cyMid = VIEW_H * 0.52;
        const fovScale = 230 * zoom;
        const camDist = 3.2;

        // Draw turntable base ellipse
        ctx.strokeStyle = '#8A8F98';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.ellipse(cxMid, cyMid + 96 * zoom, 118 * zoom, 32 * zoom * Math.max(0.25, Math.abs(cp)), 0, 0, Math.PI * 2);
        ctx.stroke();

        // Transform vertices
        const projected: Array<[number, number, number]> = new Array(mesh.vertices.length);
        const worldRotated: Array<[number, number, number]> = new Array(mesh.vertices.length);

        for (let i = 0; i < mesh.vertices.length; i += 1) {
          const [vx, vy, vz] = mesh.vertices[i]!;
          const x1 = vx * cy + vz * sy;
          const z1 = -vx * sy + vz * cy;
          const y2 = vy * cp - z1 * sp;
          const z2 = vy * sp + z1 * cp;

          worldRotated[i] = [x1, y2, z2];
          const depth = Math.max(0.6, camDist - z2);
          projected[i] = [cxMid + (x1 * fovScale) / depth, cyMid - (y2 * fovScale) / depth, z2];
        }

        // Collect visible faces & sort back-to-front
        const drawList: Array<{
          i0: number;
          i1: number;
          i2: number;
          zAvg: number;
          shade: number;
        }> = [];

        const lx = -0.48;
        const ly = 0.72;
        const lz = 0.5;

        for (let f = 0; f < mesh.faces.length; f += 1) {
          const [i0, i1, i2] = mesh.faces[f]!;
          const p0 = projected[i0]!;
          const p1 = projected[i1]!;
          const p2 = projected[i2]!;

          // Screen-space winding check
          const cross2D = (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p1[1] - p0[1]) * (p2[0] - p0[0]);
          if (renderMode !== 'wireframe' && cross2D >= 0) continue;

          const w0 = worldRotated[i0]!;
          const w1 = worldRotated[i1]!;
          const w2 = worldRotated[i2]!;

          const ux = w1[0] - w0[0];
          const uy = w1[1] - w0[1];
          const uz = w1[2] - w0[2];
          const vx = w2[0] - w0[0];
          const vy = w2[1] - w0[1];
          const vz = w2[2] - w0[2];

          const nx = uy * vz - uz * vy;
          const ny = uz * vx - ux * vz;
          const nz = ux * vy - uy * vx;
          const nLen = Math.hypot(nx, ny, nz) || 1;
          const ndotl = (nx * lx + ny * ly + nz * lz) / nLen;
          const shade = Math.max(0.22, Math.min(1, 0.42 + ndotl * 0.58));

          drawList.push({
            i0,
            i1,
            i2,
            zAvg: (p0[2] + p1[2] + p2[2]) / 3,
            shade,
          });
        }

        drawList.sort((a, b) => a.zAvg - b.zAvg);

        for (let d = 0; d < drawList.length; d += 1) {
          const item = drawList[d]!;
          const a = projected[item.i0]!;
          const b = projected[item.i1]!;
          const c = projected[item.i2]!;

          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.lineTo(c[0], c[1]);
          ctx.closePath();

          if (renderMode !== 'wireframe') {
            const base = Math.round(62 + item.shade * 145);
            ctx.fillStyle = `rgb(${base}, ${base + 2}, ${base + 8})`;
            ctx.fill();
          }

          if (renderMode === 'clay-wire') {
            ctx.strokeStyle = 'rgba(12, 13, 16, 0.72)';
            ctx.lineWidth = 1;
            ctx.stroke();
          } else if (renderMode === 'wireframe') {
            ctx.strokeStyle = '#C6F432';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        // HUD telemetry stamp inside viewport
        ctx.fillStyle = '#8A8F98';
        ctx.font = '11px "Fragment Mono", monospace';
        ctx.fillText(mesh.name.toUpperCase(), 14, 22);
      }

      hudFrame += 1;
      if (hudFrame % 12 === 0) {
        const yDeg = Math.round((((orb.yaw * 180) / Math.PI) % 360 + 360) % 360);
        const pDeg = Math.round((orb.pitch * 180) / Math.PI);
        setOrbitDeg({ yaw: yDeg, pitch: pDeg });
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [autoSpin, isCalm, isDocHidden, renderMode, resolvedTier, selectedSlotIdx, zoom]);

  const handle3DPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    orbitRef.current.dragging = true;
    orbitRef.current.lastX = e.clientX;
    orbitRef.current.lastY = e.clientY;
    orbitRef.current.velYaw = 0;
    orbitRef.current.velPitch = 0;
  };

  const handle3DPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!orbitRef.current.dragging) return;
    const dx = e.clientX - orbitRef.current.lastX;
    const dy = e.clientY - orbitRef.current.lastY;
    orbitRef.current.lastX = e.clientX;
    orbitRef.current.lastY = e.clientY;
    orbitRef.current.yaw += dx * 0.01;
    orbitRef.current.pitch = Math.max(-1.1, Math.min(1.1, orbitRef.current.pitch + dy * 0.008));
    orbitRef.current.velYaw = dx * 0.08;
    orbitRef.current.velPitch = dy * 0.06;
  };

  const handle3DPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    orbitRef.current.dragging = false;
  };

  const nudgeOrbit = useCallback((dYawDeg: number, dPitchDeg: number) => {
    orbitRef.current.yaw += (dYawDeg * Math.PI) / 180;
    orbitRef.current.pitch = Math.max(
      -1.1,
      Math.min(1.1, orbitRef.current.pitch + (dPitchDeg * Math.PI) / 180)
    );
    setOrbitDeg({
      yaw: Math.round((((orbitRef.current.yaw * 180) / Math.PI) % 360 + 360) % 360),
      pitch: Math.round((orbitRef.current.pitch * 180) / Math.PI),
    });
  }, []);

  const resetOrbit = useCallback(() => {
    orbitRef.current.yaw = (34 * Math.PI) / 180;
    orbitRef.current.pitch = (18 * Math.PI) / 180;
    orbitRef.current.velYaw = 0;
    orbitRef.current.velPitch = 0;
    setZoom(1.0);
    setOrbitDeg({ yaw: 34, pitch: 18 });
  }, []);

  // --- (B) Stop Motion Frame-Sequence Scrubber State ---
  const [frame, setFrame] = useState(1); // 1..24
  const [isPlaying, setIsPlaying] = useState(false);
  const [fps, setFps] = useState<12 | 24>(12);
  const [onionSkin, setOnionSkin] = useState(true);
  const canvasStopRef = useRef<HTMLCanvasElement | null>(null);
  const scrubberStripRef = useRef<HTMLDivElement | null>(null);
  const scrubDragRef = useRef<{ active: boolean; startX: number; startFrame: number }>({
    active: false,
    startX: 0,
    startFrame: 1,
  });

  // Playback timer at exact stop-motion FPS (pauses on document hidden or calm)
  useEffect(() => {
    if (!isPlaying || isDocHidden) return;
    const ms = Math.round(1000 / fps);
    const id = window.setInterval(() => {
      setFrame((prev) => (prev >= TOTAL_FRAMES ? 1 : prev + 1));
    }, ms);
    return () => window.clearInterval(id);
  }, [fps, isDocHidden, isPlaying]);

  // Draw Stop-Motion Frame Canvas
  useEffect(() => {
    const canvas = canvasStopRef.current;
    if (!canvas) return;
    const tier = resolvedTier === 'off' ? 'medium' : resolvedTier;
    const ctx = syncCanvasResolution(canvas, VIEW_W, VIEW_H, tier);
    if (!ctx) return;

    // Physical studio stage ground
    ctx.fillStyle = '#14171D';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Stage horizon tabletop
    ctx.fillStyle = '#23262F';
    ctx.fillRect(0, 245, VIEW_W, VIEW_H - 245);
    ctx.strokeStyle = '#8A8F98';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 245);
    ctx.lineTo(VIEW_W, 245);
    ctx.stroke();

    // Physical animation pegbar at bottom
    ctx.fillStyle = '#E9E7E1';
    ctx.fillRect(VIEW_W * 0.5 - 110, 294, 220, 12);
    ctx.fillStyle = '#0C0D10';
    ctx.fillRect(VIEW_W * 0.5 - 85, 297, 14, 6);
    ctx.fillRect(VIEW_W * 0.5 - 7, 297, 14, 6);
    ctx.fillRect(VIEW_W * 0.5 + 71, 297, 14, 6);

    const drawArmaturePose = (fNum: number, alpha: number, color: string) => {
      const t = ((fNum - 1) / TOTAL_FRAMES) * Math.PI * 2;
      const walkX = 110 + ((fNum - 1) / (TOTAL_FRAMES - 1)) * 300;
      const squash = 1 - Math.abs(Math.sin(t * 2)) * 0.1;
      const bounceY = Math.abs(Math.sin(t * 2)) * 18;
      const legAngle = Math.sin(t * 2) * 0.55;
      const armAngle = -Math.sin(t * 2) * 0.65;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(walkX, 245 - bounceY);

      // Contact shadow
      ctx.fillStyle = '#0C0D10';
      ctx.beginPath();
      ctx.ellipse(0, bounceY, 22 * squash, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Legs
      ctx.strokeStyle = color;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4, -36);
      ctx.lineTo(-4 + Math.sin(legAngle) * 24, -4);
      ctx.moveTo(4, -36);
      ctx.lineTo(4 - Math.sin(legAngle) * 24, -4);
      ctx.stroke();

      // Clay torso block
      ctx.fillStyle = color;
      ctx.fillRect(-14, -84 * squash, 28, 48 * squash);

      // Articulated arm
      ctx.strokeStyle = color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, -76 * squash);
      ctx.lineTo(Math.sin(armAngle) * 26, -76 * squash + 26);
      ctx.stroke();

      // Clay head
      ctx.beginPath();
      ctx.arc(4, -100 * squash, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    if (onionSkin) {
      const prevF = frame <= 1 ? TOTAL_FRAMES : frame - 1;
      drawArmaturePose(prevF, 0.25, '#8A8F98');
    }
    drawArmaturePose(frame, 1.0, '#E9E7E1');

    // Frame exposure stamp
    ctx.fillStyle = '#C6F432';
    ctx.font = '12px "Fragment Mono", monospace';
    ctx.fillText(
      `FRAME ${String(frame).padStart(2, '0')} / ${TOTAL_FRAMES}  [${fps} FPS]`,
      16,
      24
    );
    ctx.fillStyle = '#8A8F98';
    ctx.font = '10px "Fragment Mono", monospace';
    ctx.fillText('DRAG CANVAS OR SCRUB TIMELINE · PROCEDURAL CLAY TEST REEL', 16, 42);
  }, [fps, frame, onionSkin, resolvedTier]);

  const handleStopPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsPlaying(false);
    scrubDragRef.current = { active: true, startX: e.clientX, startFrame: frame };
  };

  const handleStopPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!scrubDragRef.current.active) return;
    const deltaPx = e.clientX - scrubDragRef.current.startX;
    const frameDelta = Math.round(deltaPx / 14);
    const wrapped =
      ((((scrubDragRef.current.startFrame - 1 + frameDelta) % TOTAL_FRAMES) + TOTAL_FRAMES) %
        TOTAL_FRAMES) +
      1;
    setFrame(wrapped);
  };

  const handleStopPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    scrubDragRef.current.active = false;
  };

  const stepFrame = useCallback((delta: number) => {
    setIsPlaying(false);
    setFrame((prev) => ((((prev - 1 + delta) % TOTAL_FRAMES) + TOTAL_FRAMES) % TOTAL_FRAMES) + 1);
  }, []);

  // Non-passive wheel listener on scrubber strip so Shift+Wheel or horizontal trackpad scrubs cleanly without console warnings
  useEffect(() => {
    const el = scrubberStripRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
        e.preventDefault();
        stepFrame(e.deltaX + e.deltaY > 0 ? 1 : -1);
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [stepFrame]);

  const active3DSlot = modelCollection?.assetSlots[selectedSlotIdx];
  const activeStopSlot = stopMotionCollection?.assetSlots[0];

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
        gap: 'var(--space-6)',
      }}
    >
      {/* (A) 3D Models Drag-to-Orbit Clay/Wireframe Turntable */}
      <section
        aria-labelledby="art-3d-viewer-heading"
        className="bracket-frame"
        style={{
          padding: 'var(--space-6)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 'var(--space-4)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <span className="badge badge-accent">3D TURNTABLE // GLB SLOT</span>
              <span className="badge">
                Behance #{modelCollection?.behanceGalleryId ?? '157767925'}
              </span>
            </div>
            <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
              YAW {orbitDeg.yaw}° · PITCH {orbitDeg.pitch}°
            </span>
          </div>

          <h2 id="art-3d-viewer-heading" style={{ fontSize: 'var(--text-heading-sm)' }}>
            {modelCollection?.title ?? '3D Models'}
          </h2>

          {/* Slot Switcher */}
          {modelCollection && modelCollection.assetSlots.length > 0 && (
            <div role="group" aria-label="Select 3D model asset slot" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
              {modelCollection.assetSlots.map((slot, idx) => (
                <button
                  key={slot.id}
                  type="button"
                  className={`btn btn-sm ${selectedSlotIdx === idx ? 'btn-primary' : ''}`}
                  aria-pressed={selectedSlotIdx === idx}
                  onClick={() => setSelectedSlotIdx(idx)}
                >
                  Model Slot 0{idx + 1}
                </button>
              ))}
            </div>
          )}

          {/* Drag-to-Orbit Canvas */}
          <div style={{ border: '1px solid var(--color-border-interactive)', backgroundColor: '#0C0D10' }}>
            <canvas
              ref={canvas3DRef}
              width={VIEW_W}
              height={VIEW_H}
              tabIndex={0}
              onPointerDown={handle3DPointerDown}
              onPointerMove={handle3DPointerMove}
              onPointerUp={handle3DPointerUp}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  nudgeOrbit(-15, 0);
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  nudgeOrbit(15, 0);
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  nudgeOrbit(0, -10);
                } else if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  nudgeOrbit(0, 10);
                }
              }}
              aria-label={`Interactive 3D clay and wireframe turntable preview. Drag or use arrow keys to orbit. Current yaw ${orbitDeg.yaw} degrees, pitch ${orbitDeg.pitch} degrees.`}
              style={{
                width: '100%',
                height: 'auto',
                display: 'block',
                aspectRatio: '520 / 340',
                cursor: 'grab',
                touchAction: 'none',
              }}
            />
          </div>

          {/* Render Mode & Orbit Controls */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', alignItems: 'center' }}>
            {(['clay-wire', 'clay', 'wireframe'] as RenderMode[]).map((m) => (
              <button
                key={m}
                type="button"
                className={`btn btn-sm ${renderMode === m ? 'btn-primary' : ''}`}
                aria-pressed={renderMode === m}
                onClick={() => setRenderMode(m)}
              >
                {m === 'clay-wire' ? 'Clay + Wire' : m === 'clay' ? 'Clay' : 'Wireframe'}
              </button>
            ))}
            <button
              type="button"
              className={`btn btn-sm ${autoSpin ? 'btn-primary' : ''}`}
              aria-pressed={autoSpin}
              onClick={() => setAutoSpin((v) => !v)}
            >
              {autoSpin ? 'Turntable: On' : 'Turntable: Off'}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))} aria-label="Zoom in 3D preview">
              Zoom +
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))} aria-label="Zoom out 3D preview">
              Zoom −
            </button>
            <button type="button" className="btn btn-sm" onClick={resetOrbit}>
              Reset View
            </button>
          </div>

          {/* Honest .glb Drop-In Note */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
              Procedural clay/wireframe stand-in active. Drop Karthic&apos;s exported `.glb` files into `public/art/` to load directly:
            </span>
            {active3DSlot && isNeedsMarker(active3DSlot.src) && (
              <NeedsNote value={active3DSlot.src} label="GLB EXPORT" />
            )}
          </div>
        </div>

        <a
          href={modelCollection?.behanceUrl ?? 'https://behance.net/gallery/157767925'}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary"
          style={{ alignSelf: 'flex-start' }}
        >
          <WatchIcon size={18} />
          <span>Open 3D Models on Behance (157767925)</span>
        </a>
      </section>

      {/* (B) Stop Motion Interactive Frame-Sequence Scrubber */}
      <section
        aria-labelledby="art-stopmotion-heading"
        className="bracket-frame"
        style={{
          padding: 'var(--space-6)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 'var(--space-4)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <span className="badge badge-accent">FRAME SCRUBBER // 12–24 FPS</span>
              <span className="badge">
                Behance #{stopMotionCollection?.behanceGalleryId ?? '157743783'}
              </span>
            </div>
            <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-accent)' }}>
              FRAME {String(frame).padStart(2, '0')} / {TOTAL_FRAMES} · {(frame / fps).toFixed(2)}s
            </span>
          </div>

          <h2 id="art-stopmotion-heading" style={{ fontSize: 'var(--text-heading-sm)' }}>
            {stopMotionCollection?.title ?? 'Stop Motion'}
          </h2>

          {/* Stop-Motion Canvas (Drag to Scrub) */}
          <div style={{ border: '1px solid var(--color-border-interactive)', backgroundColor: '#14171D' }}>
            <canvas
              ref={canvasStopRef}
              width={VIEW_W}
              height={VIEW_H}
              onPointerDown={handleStopPointerDown}
              onPointerMove={handleStopPointerMove}
              onPointerUp={handleStopPointerUp}
              aria-label={`Stop motion frame sequence preview, showing frame ${frame} of ${TOTAL_FRAMES}. Drag horizontally to scrub frames.`}
              style={{
                width: '100%',
                height: 'auto',
                display: 'block',
                aspectRatio: '520 / 340',
                cursor: 'ew-resize',
                touchAction: 'none',
              }}
            />
          </div>

          {/* Scrubber Timeline Slider + Wheel Scrub Strip */}
          <div
            ref={scrubberStripRef}
            style={{
              padding: 'var(--space-3)',
              border: '1px solid var(--color-border-hairline)',
              backgroundColor: 'var(--color-bg-ground)',
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-2)',
            }}
          >
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="field-label">Exposure Scrubber</span>
                <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
                  01 — 24 frames
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={TOTAL_FRAMES}
                step={1}
                value={frame}
                aria-label="Scrub stop motion frame sequence"
                aria-valuetext={`Frame ${frame} of ${TOTAL_FRAMES}`}
                onChange={(e) => {
                  setIsPlaying(false);
                  setFrame(Number(e.target.value));
                }}
                style={{ minHeight: 44 }}
              />
            </label>

            {/* Exposure Ruler Ticks */}
            <div aria-hidden="true" style={{ display: 'flex', justifyContent: 'space-between', paddingInline: 4 }}>
              {Array.from({ length: TOTAL_FRAMES }, (_, idx) => (
                <span
                  key={idx}
                  style={{
                    width: 2,
                    height: idx + 1 === frame ? 12 : idx % 4 === 0 ? 8 : 4,
                    backgroundColor:
                      idx + 1 === frame ? 'var(--color-accent)' : 'var(--color-border-interactive)',
                  }}
                />
              ))}
            </div>
          </div>

          {/* Playback & Frame Step Controls */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', alignItems: 'center' }}>
            <button
              type="button"
              className={`btn btn-sm ${isPlaying ? 'btn-primary' : ''}`}
              aria-pressed={isPlaying}
              onClick={() => setIsPlaying((p) => !p)}
            >
              <PlayIcon size={14} />
              <span>{isPlaying ? 'Pause' : 'Play Sequence'}</span>
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => stepFrame(-1)}
              aria-label="Previous stop motion frame"
            >
              ◀ Prev
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => stepFrame(1)}
              aria-label="Next stop motion frame"
            >
              Next ▶
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setFps((f) => (f === 12 ? 24 : 12))}
            >
              {fps} FPS
            </button>
            <button
              type="button"
              className={`btn btn-sm ${onionSkin ? 'btn-primary' : ''}`}
              aria-pressed={onionSkin}
              onClick={() => setOnionSkin((o) => !o)}
            >
              Onion Skin
            </button>
          </div>

          {/* Honest Frame Sequence Drop-In Note */}
          {activeStopSlot && isNeedsMarker(activeStopSlot.src) && (
            <NeedsNote value={activeStopSlot.src} label="FRAME REEL" />
          )}
        </div>

        <a
          href={stopMotionCollection?.behanceUrl ?? 'https://behance.net/gallery/157743783'}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary"
          style={{ alignSelf: 'flex-start' }}
        >
          <WatchIcon size={18} />
          <span>Open Stop Motion on Behance (157743783)</span>
        </a>
      </section>
    </div>
  );
}

export default ArtInteractiveViewer;
