'use client';

import { useEffect, useRef } from 'react';
import type { LabInstrumentVisualProps } from '@/components/lab/LabInstrumentSlot';
import { usePlaytestStore } from '@/lib/store';

const W = 680;
const H = 264;
const SAMPLES = 96;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function DifficultyVsSkillVisual({ values }: LabInstrumentVisualProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const motionMode = usePlaytestStore((s) => s.motionMode);
  const calm = motionMode === 'calm' || motionMode === 'reduced';

  const paramsRef = useRef(values);
  paramsRef.current = values;

  const simRef = useRef({
    probeT: 0.35,
    waveY: new Float32Array(SAMPLES + 1),
    flowLowY: new Float32Array(SAMPLES + 1),
    flowHighY: new Float32Array(SAMPLES + 1),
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

      const slope = paramsRef.current.onboardingSlope ?? 0.8;
      const amp = (paramsRef.current.sawtoothAmplitude ?? 18) / 100;
      const variance = paramsRef.current.skillVariance ?? 0.45;
      const s = simRef.current;

      if (!calm) {
        s.probeT = (s.probeT + dt * 0.14) % 1;
      }

      // Compute Flow Channel bounds & Sawtooth pacing curve
      const halfBand = clamp(0.11 + variance * 0.1, 0.1, 0.27);
      let inFlowCount = 0;
      let anxietyCount = 0;
      let boredomCount = 0;

      for (let i = 0; i <= SAMPLES; i += 1) {
        const t = i / SAMPLES; // progression 0..1
        // Expected player mastery ramps diagonally
        const mastery = 0.14 + t * 0.72;
        const low = clamp(mastery - halfBand, 0.02, 0.96);
        const high = clamp(mastery + halfBand, 0.04, 0.98);
        s.flowLowY[i] = low;
        s.flowHighY[i] = high;

        // Sawtooth relief-and-peak pacing wave
        const cycle = (t * 5.5) % 1;
        const saw = (cycle < 0.72 ? (cycle / 0.72) * 2 - 1 : 1 - ((cycle - 0.72) / 0.28) * 2) * amp;
        const difficulty = clamp(0.14 + t * slope * 0.75 + saw, 0.04, 0.96);
        s.waveY[i] = difficulty;

        if (difficulty > high) anxietyCount += 1;
        else if (difficulty < low) boredomCount += 1;
        else inFlowCount += 1;
      }

      const flowPct = Math.round((inFlowCount / (SAMPLES + 1)) * 100);
      const anxietyPct = Math.round((anxietyCount / (SAMPLES + 1)) * 100);
      const boredomPct = Math.round((boredomCount / (SAMPLES + 1)) * 100);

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

      const padL = 56;
      const padR = 24;
      const padT = 38;
      const padB = 34;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;

      // Drafting grid inside plot
      ctx.strokeStyle = '#1B1E26';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = padL; x <= padL + plotW; x += 32) {
        ctx.moveTo(x + 0.5, padT);
        ctx.lineTo(x + 0.5, padT + plotH);
      }
      for (let y = padT; y <= padT + plotH; y += 24) {
        ctx.moveTo(padL, y + 0.5);
        ctx.lineTo(padL + plotW, y + 0.5);
      }
      ctx.stroke();

      const mapX = (t: number) => padL + t * plotW;
      const mapY = (v: number) => padT + plotH - v * plotH;

      // Optimal Flow Channel Polygon
      ctx.fillStyle = 'rgba(198, 244, 50, 0.11)';
      ctx.beginPath();
      for (let i = 0; i <= SAMPLES; i += 1) {
        const x = mapX(i / SAMPLES);
        const y = mapY(s.flowHighY[i] ?? 0.5);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let i = SAMPLES; i >= 0; i -= 1) {
        const x = mapX(i / SAMPLES);
        const y = mapY(s.flowLowY[i] ?? 0.5);
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();

      // Flow boundary lines
      ctx.strokeStyle = '#38A3A5';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let i = 0; i <= SAMPLES; i += 1) {
        const x = mapX(i / SAMPLES);
        const y = mapY(s.flowHighY[i] ?? 0.5);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.beginPath();
      for (let i = 0; i <= SAMPLES; i += 1) {
        const x = mapX(i / SAMPLES);
        const y = mapY(s.flowLowY[i] ?? 0.5);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Zone Annotations
      ctx.font = '10px "Fragment Mono", monospace';
      ctx.fillStyle = '#E85D3F';
      ctx.fillText('ANXIETY / FRUSTRATION ZONE', padL + 12, padT + 18);
      ctx.fillStyle = '#4BB3E3';
      ctx.fillText('BOREDOM / DROP-OFF ZONE', padL + plotW - 172, padT + plotH - 12);
      ctx.fillStyle = '#C6F432';
      ctx.fillText('OPTIMAL FLOW CHANNEL', padL + plotW * 0.42, padT + plotH * 0.5);

      // Sawtooth pacing wave colored segment-by-segment by zone state
      for (let i = 1; i <= SAMPLES; i += 1) {
        const x0 = mapX((i - 1) / SAMPLES);
        const y0 = mapY(s.waveY[i - 1] ?? 0.5);
        const x1 = mapX(i / SAMPLES);
        const y1 = mapY(s.waveY[i] ?? 0.5);
        const val = s.waveY[i] ?? 0.5;
        const hi = s.flowHighY[i] ?? 0.7;
        const lo = s.flowLowY[i] ?? 0.3;

        ctx.strokeStyle = val > hi ? '#E85D3F' : val < lo ? '#4BB3E3' : '#C6F432';
        ctx.lineWidth = 2.25;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }

      // Playtester Probe Dot
      const pIdx = clamp(Math.round(s.probeT * SAMPLES), 0, SAMPLES);
      const px = mapX(pIdx / SAMPLES);
      const pyVal = s.waveY[pIdx] ?? 0.5;
      const py = mapY(pyVal);
      const pHi = s.flowHighY[pIdx] ?? 0.7;
      const pLo = s.flowLowY[pIdx] ?? 0.3;
      const pState = pyVal > pHi ? 'ANXIETY' : pyVal < pLo ? 'BOREDOM' : 'FLOW';
      const pCol = pState === 'ANXIETY' ? '#E85D3F' : pState === 'BOREDOM' ? '#4BB3E3' : '#C6F432';

      ctx.strokeStyle = 'rgba(233, 231, 225, 0.3)';
      ctx.beginPath();
      ctx.moveTo(px, padT);
      ctx.lineTo(px, padT + plotH);
      ctx.stroke();

      ctx.fillStyle = pCol;
      ctx.strokeStyle = '#0C0D10';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Axes & Header Telemetry
      ctx.strokeStyle = '#8A8F98';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + plotH);
      ctx.lineTo(padL + plotW, padT + plotH);
      ctx.stroke();

      ctx.font = '10px "Fragment Mono", monospace';
      ctx.fillStyle = '#C6F432';
      ctx.fillText(`IN FLOW: ${flowPct}%`, padL, 20);
      ctx.fillStyle = '#E85D3F';
      ctx.fillText(`ANXIETY: ${anxietyPct}%`, padL + 112, 20);
      ctx.fillStyle = '#4BB3E3';
      ctx.fillText(`BOREDOM: ${boredomPct}%`, padL + 224, 20);
      ctx.fillStyle = '#E9E7E1';
      ctx.fillText(`PROBE: ${pState}`, padL + 338, 20);

      ctx.font = '9px "Fragment Mono", monospace';
      ctx.fillStyle = '#8A8F98';
      ctx.fillText('HIGH', 14, padT + 8);
      ctx.fillText('CHALL.', 10, padT + plotH * 0.5);
      ctx.fillText('LOW', 18, padT + plotH);
      ctx.fillText('LEVEL 1 (ONBOARDING)', padL, padT + plotH + 18);
      ctx.textAlign = 'right';
      ctx.fillText('LATE-GAME MASTERY ->', padL + plotW, padT + plotH + 18);
      ctx.textAlign = 'left';

      ctx.restore();
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [calm]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="Difficulty versus Skill Flow Channel visualizer with Anxiety and Boredom corridors and live sawtooth pacing wave."
      style={{
        width: '100%',
        height: 'auto',
        aspectRatio: `${W} / ${H}`,
        display: 'block',
      }}
    />
  );
}
