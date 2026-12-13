'use client';

import { useEffect, useRef } from 'react';
import type { LabInstrumentVisualProps } from '@/components/lab/LabInstrumentSlot';
import { usePlaytestStore } from '@/lib/store';

interface AiRacer {
  label: string;
  relMeters: number; // negative = trailing behind player, positive = leading ahead
  baseOffset: number;
  speedMult: number;
  laneY: number;
  color: string;
}

const W = 680;
const H = 264;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function computeSpeedMultiplier(
  relMeters: number,
  catchUpGain: number,
  leaderDrag: number,
  deadzone: number
): number {
  const absGap = Math.abs(relMeters);
  if (absGap <= deadzone) return 1.0;
  const excess = absGap - deadzone;
  if (relMeters < 0) {
    // Trailing behind player -> speed boost
    return clamp(1 + (excess / 10) * (catchUpGain / 100), 1.0, 1.85);
  }
  // Leading ahead of player -> pace damping
  return clamp(1 - (excess / 40) * (leaderDrag / 100), 0.72, 1.0);
}

export function RubberBandRacerVisual({ values }: LabInstrumentVisualProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const motionMode = usePlaytestStore((s) => s.motionMode);
  const calm = motionMode === 'calm' || motionMode === 'reduced';

  const paramsRef = useRef(values);
  paramsRef.current = values;

  const simRef = useRef({
    playerTrackPos: 0.54, // draggable normalized position along mini track (0.2..0.82)
    dragging: false,
    phase: 0,
    racers: [
      { label: 'AI-1', relMeters: -42, baseOffset: -42, speedMult: 1, laneY: 42, color: '#F5A623' },
      { label: 'AI-2', relMeters: -22, baseOffset: -22, speedMult: 1, laneY: 62, color: '#38A3A5' },
      { label: 'AI-3', relMeters: 34, baseOffset: 34, speedMult: 1, laneY: 82, color: '#E85D3F' },
    ] as AiRacer[],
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

      const s = simRef.current;
      const catchUp = paramsRef.current.catchUpGain ?? 14;
      const drag = paramsRef.current.leaderDrag ?? 6;
      const deadzone = paramsRef.current.assistDeadzoneMeters ?? 16;

      if (!calm) {
        s.phase += dt;
      }

      // Simulate AI racers compressing/relaxing relative to player
      for (let i = 0; i < s.racers.length; i += 1) {
        const r = s.racers[i];
        if (!r) continue;
        r.speedMult = computeSpeedMultiplier(r.relMeters, catchUp, drag, deadzone);

        if (!calm) {
          // Natural pace drift + rubber-band spring pull toward deadzone boundary
          const naturalDrift = (i === 2 ? 3.5 : -2.6) + Math.sin(s.phase * 0.9 + i * 2.1) * 4.5;
          const rubberVel = (r.speedMult - 1.0) * 38;
          r.relMeters = clamp(r.relMeters + (naturalDrift + rubberVel) * dt, -72, 72);
        } else {
          // Static deterministic preview offsets in calm mode
          r.relMeters = r.baseOffset * (1 - catchUp / 120);
        }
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

      // 8-pt drafting grid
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

      // --- TOP BAND: MINI TRACK + DRAGGABLE PLAYER LEAD MARKER ---
      const trackX = 36;
      const trackW = W - 72;
      const trackY = 26;
      const trackH = 74;

      ctx.fillStyle = '#151820';
      ctx.fillRect(trackX, trackY, trackW, trackH);
      ctx.strokeStyle = '#2A2D36';
      ctx.strokeRect(trackX + 0.5, trackY + 0.5, trackW - 1, trackH - 1);

      // Track distance ticks
      ctx.strokeStyle = '#2A2D36';
      for (let m = 0; m <= 16; m += 1) {
        const tx = trackX + (m / 16) * trackW;
        ctx.beginPath();
        ctx.moveTo(tx, trackY + trackH - 6);
        ctx.lineTo(tx, trackY + trackH);
        ctx.stroke();
      }

      const playerX = trackX + s.playerTrackPos * trackW;
      const pxPerMeter = trackW / 160;
      const dzPx = deadzone * pxPerMeter;

      // Fairness Deadzone Band centered on player
      const dzLeft = clamp(playerX - dzPx, trackX, trackX + trackW);
      const dzRight = clamp(playerX + dzPx, trackX, trackX + trackW);
      ctx.fillStyle = 'rgba(198, 244, 50, 0.10)';
      ctx.fillRect(dzLeft, trackY, dzRight - dzLeft, trackH);
      ctx.strokeStyle = '#C6F432';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(dzLeft, trackY);
      ctx.lineTo(dzLeft, trackY + trackH);
      ctx.moveTo(dzRight, trackY);
      ctx.lineTo(dzRight, trackY + trackH);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '10px "Fragment Mono", monospace';
      ctx.fillStyle = '#8A8F98';
      ctx.fillText(`MINI TRACK (DRAG PLAYER MARKER)  |  DEADZONE ±${deadzone}m`, trackX, 18);

      // AI racers on mini track + rubber-band tether line
      for (let i = 0; i < s.racers.length; i += 1) {
        const r = s.racers[i];
        if (!r) continue;
        const rx = clamp(playerX + r.relMeters * pxPerMeter, trackX + 10, trackX + trackW - 10);

        // Elastic tether line when outside deadzone
        if (Math.abs(r.relMeters) > deadzone) {
          ctx.strokeStyle = r.relMeters < 0 ? '#F5A623' : '#E85D3F';
          ctx.lineWidth = 1.25;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(rx, r.laneY);
          ctx.lineTo(playerX, r.laneY);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.fillStyle = r.color;
        ctx.fillRect(rx - 8, r.laneY - 5, 16, 10);
        ctx.font = '9px "Fragment Mono", monospace';
        ctx.fillStyle = '#E9E7E1';
        ctx.fillText(`${r.label} ${r.speedMult.toFixed(2)}x`, rx + 11, r.laneY + 3);
      }

      // Draggable Player Lead Marker
      ctx.strokeStyle = '#C6F432';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(playerX, trackY - 2);
      ctx.lineTo(playerX, trackY + trackH + 2);
      ctx.stroke();

      ctx.fillStyle = '#C6F432';
      ctx.fillRect(playerX - 18, trackY + 2, 36, 14);
      ctx.font = '9px "Fragment Mono", monospace';
      ctx.fillStyle = '#0C0D10';
      ctx.textAlign = 'center';
      ctx.fillText('PLAYER', playerX, trackY + 12);
      ctx.textAlign = 'left';

      // --- BOTTOM BAND: SPEED MULTIPLIER VS GAP RESPONSE CURVE ---
      const plotX = 52;
      const plotY = 126;
      const plotW = W - 88;
      const plotH = 112;

      ctx.strokeStyle = '#8A8F98';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plotX, plotY);
      ctx.lineTo(plotX, plotY + plotH);
      ctx.lineTo(plotX + plotW, plotY + plotH);
      ctx.stroke();

      // 1.00x baseline
      const baseY = plotY + plotH * 0.58;
      ctx.strokeStyle = '#2A2D36';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(plotX, baseY);
      ctx.lineTo(plotX + plotW, baseY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Zero-gap center vertical
      const midX = plotX + plotW * 0.5;
      ctx.strokeStyle = '#2A2D36';
      ctx.beginPath();
      ctx.moveTo(midX, plotY);
      ctx.lineTo(midX, plotY + plotH);
      ctx.stroke();

      // Shaded deadzone band on curve
      const curveDzPx = (deadzone / 80) * (plotW * 0.5);
      ctx.fillStyle = 'rgba(198, 244, 50, 0.08)';
      ctx.fillRect(midX - curveDzPx, plotY, curveDzPx * 2, plotH);

      // Response curve polyline (-80m trailing .. +80m leading)
      ctx.strokeStyle = '#C6F432';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const samples = 80;
      for (let i = 0; i <= samples; i += 1) {
        const t = i / samples;
        const meters = (t * 2 - 1) * 80;
        const mult = computeSpeedMultiplier(meters, catchUp, drag, deadzone);
        const cx = plotX + t * plotW;
        const cy = plotY + plotH - ((mult - 0.65) / 1.25) * plotH;
        if (i === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      }
      ctx.stroke();

      // Plot live AI racer positions directly onto response curve
      for (let i = 0; i < s.racers.length; i += 1) {
        const r = s.racers[i];
        if (!r) continue;
        const t = clamp((r.relMeters + 80) / 160, 0, 1);
        const cx = plotX + t * plotW;
        const cy = plotY + plotH - ((r.speedMult - 0.65) / 1.25) * plotH;
        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Axis labels
      ctx.font = '9px "Fragment Mono", monospace';
      ctx.fillStyle = '#8A8F98';
      ctx.fillText('1.8x', 16, plotY + 8);
      ctx.fillText('1.0x', 16, baseY + 3);
      ctx.fillText('0.7x', 16, plotY + plotH);
      ctx.fillText('-80m TRAILING (BOOST)', plotX, plotY + plotH + 15);
      ctx.textAlign = 'center';
      ctx.fillText('0m PLAYER', midX, plotY + plotH + 15);
      ctx.textAlign = 'right';
      ctx.fillText('+80m LEADING (DRAG)', plotX + plotW, plotY + plotH + 15);
      ctx.textAlign = 'left';

      ctx.restore();
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [calm]);

  const updatePlayerDrag = (clientX: number, rect: DOMRect) => {
    const x = ((clientX - rect.left) / rect.width) * W;
    const prevPos = simRef.current.playerTrackPos;
    const nextPos = clamp((x - 36) / (W - 72), 0.18, 0.82);
    const deltaMeters = (nextPos - prevPos) * 160;
    simRef.current.playerTrackPos = nextPos;
    // Shifting player marker immediately shifts relative gaps for AI racers
    for (const r of simRef.current.racers) {
      r.relMeters = clamp(r.relMeters - deltaMeters, -72, 72);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      tabIndex={0}
      role="application"
      aria-label="Rubber-band Racer interactive track and speed response curve. Drag horizontally or press Left and Right arrow keys to shift the player lead marker."
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        simRef.current.dragging = true;
        updatePlayerDrag(e.clientX, e.currentTarget.getBoundingClientRect());
      }}
      onPointerMove={(e) => {
        if (simRef.current.dragging) {
          updatePlayerDrag(e.clientX, e.currentTarget.getBoundingClientRect());
        }
      }}
      onPointerUp={() => {
        simRef.current.dragging = false;
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          simRef.current.playerTrackPos = clamp(simRef.current.playerTrackPos - 0.04, 0.18, 0.82);
          for (const r of simRef.current.racers) r.relMeters = clamp(r.relMeters + 6.4, -72, 72);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          simRef.current.playerTrackPos = clamp(simRef.current.playerTrackPos + 0.04, 0.18, 0.82);
          for (const r of simRef.current.racers) r.relMeters = clamp(r.relMeters - 6.4, -72, 72);
        }
      }}
      style={{
        width: '100%',
        height: 'auto',
        aspectRatio: `${W} / ${H}`,
        display: 'block',
        cursor: 'ew-resize',
        touchAction: 'none',
      }}
    />
  );
}
