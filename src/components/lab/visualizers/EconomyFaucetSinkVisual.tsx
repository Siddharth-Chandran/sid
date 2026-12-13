'use client';

import { useEffect, useRef } from 'react';
import type { LabInstrumentVisualProps } from '@/components/lab/LabInstrumentSlot';
import { usePlaytestStore } from '@/lib/store';

const W = 680;
const H = 264;
const PARTICLE_POOL = 24;
const MINUTES = 60;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function EconomyFaucetSinkVisual({ values }: LabInstrumentVisualProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const motionMode = usePlaytestStore((s) => s.motionMode);
  const calm = motionMode === 'calm' || motionMode === 'reduced';

  const paramsRef = useRef(values);
  paramsRef.current = values;

  // Pre-allocated particle phase pool + curve buffer (zero allocs per frame)
  const simRef = useRef({
    inflowT: new Float32Array(PARTICLE_POOL).map((_, i) => i / PARTICLE_POOL),
    drainT: new Float32Array(PARTICLE_POOL).map((_, i) => i / PARTICLE_POOL),
    netCurve: new Float32Array(MINUTES + 1),
    sinkCurve: new Float32Array(MINUTES + 1),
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

      const faucet = paramsRef.current.faucetRate ?? 8;
      const drain = paramsRef.current.baseDrain ?? 4;
      const mult = paramsRef.current.upgradeSinkMultiplier ?? 1.45;
      const s = simRef.current;

      // Compute 60-minute illustrative net wallet curve
      let wallet = 120;
      let nextUpgradeCost = 90;
      let upgradesBought = 0;
      let maxVal = 250;
      let minVal = 0;

      for (let m = 0; m <= MINUTES; m += 1) {
        if (m > 0) {
          // 1 simulated minute = 10 scaled ticks
          wallet += (faucet - drain) * 10;
          // Attempt upgrade sink every 6 minutes if affordable
          if (m % 6 === 0 && wallet >= nextUpgradeCost) {
            wallet -= nextUpgradeCost;
            upgradesBought += 1;
            nextUpgradeCost *= mult;
          }
        }
        s.netCurve[m] = wallet;
        s.sinkCurve[m] = nextUpgradeCost;
        if (wallet > maxVal) maxVal = wallet;
        if (wallet < minVal) minVal = wallet;
      }

      const endWallet = s.netCurve[MINUTES] ?? 0;
      let stateLabel: 'STUCK (STARVED)' | 'BALANCED' | 'INFLATED' = 'BALANCED';
      let stateColor = '#C6F432';
      if (endWallet <= 10 || faucet <= drain * 1.02) {
        stateLabel = 'STUCK (STARVED)';
        stateColor = '#FF2BD6';
      } else if (endWallet > 1400 || upgradesBought >= 8) {
        stateLabel = 'INFLATED';
        stateColor = '#F5A623';
      }

      // Advance discrete flow particles
      if (!calm) {
        const inSpeed = clamp(faucet / 18, 0.15, 1.5);
        const outSpeed = clamp(drain / 14, 0.12, 1.4);
        for (let i = 0; i < PARTICLE_POOL; i += 1) {
          s.inflowT[i] = ((s.inflowT[i] ?? 0) + inSpeed * dt) % 1;
          s.drainT[i] = ((s.drainT[i] ?? 0) + outSpeed * dt) % 1;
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

      // Drafting grid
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

      // --- LEFT: FAUCET -> WALLET -> SINK PIPELINE ---
      const pipeX = 20;
      const pipeW = 248;

      ctx.font = '10px "Fragment Mono", monospace';
      ctx.fillStyle = '#8A8F98';
      ctx.fillText('FAUCET -> WALLET -> SINK FLOW', pipeX, 20);

      // State badge
      ctx.fillStyle = '#1A1C22';
      ctx.strokeStyle = stateColor;
      ctx.lineWidth = 1.5;
      ctx.fillRect(pipeX, 28, 152, 22);
      ctx.strokeRect(pipeX + 0.5, 28.5, 151, 21);
      ctx.fillStyle = stateColor;
      ctx.fillText(`STATE: ${stateLabel}`, pipeX + 8, 43);

      // Faucet Box
      ctx.fillStyle = '#1A1C22';
      ctx.strokeStyle = '#6CCB5F';
      ctx.fillRect(pipeX, 72, 74, 44);
      ctx.strokeRect(pipeX + 0.5, 72.5, 73, 43);
      ctx.fillStyle = '#6CCB5F';
      ctx.fillText('FAUCET', pipeX + 14, 90);
      ctx.fillStyle = '#E9E7E1';
      ctx.fillText(`+${faucet.toFixed(1)}/s`, pipeX + 12, 106);

      // Wallet Reservoir Box
      const walletX = pipeX + 106;
      const walletY = 66;
      const walletW = 68;
      const walletH = 128;
      const fillNorm = clamp((endWallet + 200) / 1800, 0.05, 1);

      ctx.fillStyle = '#151820';
      ctx.strokeStyle = '#8A8F98';
      ctx.fillRect(walletX, walletY, walletW, walletH);
      ctx.fillStyle = stateColor === '#FF2BD6' ? '#3A1A2B' : '#202712';
      ctx.fillRect(
        walletX + 2,
        walletY + walletH - fillNorm * (walletH - 4) - 2,
        walletW - 4,
        fillNorm * (walletH - 4)
      );
      ctx.strokeRect(walletX + 0.5, walletY + 0.5, walletW - 1, walletH - 1);
      ctx.fillStyle = '#E9E7E1';
      ctx.textAlign = 'center';
      ctx.fillText('WALLET', walletX + walletW / 2, walletY + 16);
      ctx.fillStyle = stateColor;
      ctx.fillText(`${Math.round(endWallet)}`, walletX + walletW / 2, walletY + walletH / 2 + 4);
      ctx.fillStyle = '#8A8F98';
      ctx.fillText(`UPG: ${upgradesBought}`, walletX + walletW / 2, walletY + walletH - 10);
      ctx.textAlign = 'left';

      // Passive Drain Sink Box
      const sinkX = pipeX + 202;
      ctx.fillStyle = '#1A1C22';
      ctx.strokeStyle = '#4BB3E3';
      ctx.fillRect(sinkX, 72, 66, 44);
      ctx.strokeRect(sinkX + 0.5, 72.5, 65, 43);
      ctx.fillStyle = '#4BB3E3';
      ctx.fillText('DRAIN', sinkX + 14, 90);
      ctx.fillStyle = '#E9E7E1';
      ctx.fillText(`-${drain.toFixed(1)}/s`, sinkX + 10, 106);

      // Upgrade Escalation Sink Box
      ctx.fillStyle = '#1A1C22';
      ctx.strokeStyle = '#F5A623';
      ctx.fillRect(sinkX, 146, 66, 48);
      ctx.strokeRect(sinkX + 0.5, 146.5, 65, 47);
      ctx.fillStyle = '#F5A623';
      ctx.fillText('UPG SINK', sinkX + 7, 165);
      ctx.fillStyle = '#E9E7E1';
      ctx.fillText(`×${mult.toFixed(2)}`, sinkX + 16, 182);

      // Connecting pipes + flow tokens
      ctx.strokeStyle = '#6CCB5F';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pipeX + 74, 94);
      ctx.lineTo(walletX, 94);
      ctx.stroke();

      ctx.strokeStyle = '#4BB3E3';
      ctx.beginPath();
      ctx.moveTo(walletX + walletW, 94);
      ctx.lineTo(sinkX, 94);
      ctx.stroke();

      ctx.strokeStyle = '#F5A623';
      ctx.beginPath();
      ctx.moveTo(walletX + walletW, 170);
      ctx.lineTo(sinkX, 170);
      ctx.stroke();

      const activeInCount = clamp(Math.round(faucet / 2), 2, 10);
      ctx.fillStyle = '#6CCB5F';
      for (let i = 0; i < activeInCount; i += 1) {
        const t = s.inflowT[i] ?? 0;
        const px = pipeX + 76 + t * (walletX - (pipeX + 78));
        ctx.fillRect(px - 2, 91, 4, 6);
      }

      const activeOutCount = clamp(Math.round(drain / 1.8), 2, 10);
      ctx.fillStyle = '#4BB3E3';
      for (let i = 0; i < activeOutCount; i += 1) {
        const t = s.drainT[i] ?? 0;
        const px = walletX + walletW + 2 + t * (sinkX - (walletX + walletW + 4));
        ctx.fillRect(px - 2, 91, 4, 6);
      }

      // Summary footer left
      ctx.font = '9px "Fragment Mono", monospace';
      ctx.fillStyle = '#8A8F98';
      ctx.fillText(
        `NET FLOW: ${(faucet - drain >= 0 ? '+' : '')}${(faucet - drain).toFixed(1)}/s (PRE-SINK)`,
        pipeX,
        220
      );
      ctx.fillText(`NEXT TIER COST: ${Math.round(nextUpgradeCost)} u`, pipeX, 236);

      // --- RIGHT: 60-MIN NET WALLET CURVE ---
      const chartX = pipeX + pipeW + 64;
      const chartY = 44;
      const chartW = W - chartX - 24;
      const chartH = 182;

      ctx.font = '10px "Fragment Mono", monospace';
      ctx.fillStyle = '#8A8F98';
      ctx.fillText('60-MIN NET WALLET CURVE', chartX, 20);
      ctx.fillStyle = '#C6F432';
      ctx.fillText('■ NET BALANCE', chartX, 34);
      ctx.fillStyle = '#F5A623';
      ctx.fillText('--- NEXT SINK COST', chartX + 102, 34);

      // Axes
      ctx.strokeStyle = '#8A8F98';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(chartX, chartY);
      ctx.lineTo(chartX, chartY + chartH);
      ctx.lineTo(chartX + chartW, chartY + chartH);
      ctx.stroke();

      const rangeMin = Math.min(-50, minVal);
      const rangeMax = Math.max(400, maxVal * 1.1);
      const mapY = (val: number) =>
        chartY + chartH - clamp((val - rangeMin) / (rangeMax - rangeMin), 0, 1) * chartH;

      // Zero line
      const zeroY = mapY(0);
      ctx.strokeStyle = '#FF2BD6';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(chartX, zeroY);
      ctx.lineTo(chartX + chartW, zeroY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Upgrade cost threshold curve
      ctx.strokeStyle = '#F5A623';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      for (let m = 0; m <= MINUTES; m += 1) {
        const x = chartX + (m / MINUTES) * chartW;
        const y = mapY(s.sinkCurve[m] ?? 0);
        if (m === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Net wallet curve
      ctx.strokeStyle = stateColor;
      ctx.lineWidth = 2.25;
      ctx.beginPath();
      for (let m = 0; m <= MINUTES; m += 1) {
        const x = chartX + (m / MINUTES) * chartW;
        const y = mapY(s.netCurve[m] ?? 0);
        if (m === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Axis labels
      ctx.font = '9px "Fragment Mono", monospace';
      ctx.fillStyle = '#8A8F98';
      ctx.fillText('0m', chartX, chartY + chartH + 14);
      ctx.fillText('30m', chartX + chartW * 0.5 - 10, chartY + chartH + 14);
      ctx.fillText('60m', chartX + chartW - 18, chartY + chartH + 14);
      ctx.fillText(`${Math.round(rangeMax)}`, chartX - 32, chartY + 8);
      ctx.fillText('0', chartX - 14, zeroY + 3);

      ctx.restore();
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [calm]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="Economy Faucet and Sink animated flow visualizer and 60-minute net wallet trajectory."
      style={{
        width: '100%',
        height: 'auto',
        aspectRatio: `${W} / ${H}`,
        display: 'block',
      }}
    />
  );
}
