'use client';

import { useState } from 'react';
import { computePlaytestArchetype, usePlaytestStore } from '@/lib/store';
import { getAchievementsContent, getCopy } from '@/lib/content';

export function PlaytestReport() {
  const copy = getCopy();
  const achievements = getAchievementsContent();
  const telemetry = usePlaytestStore((s) => s.telemetry);
  const unlocked = usePlaytestStore((s) => s.unlockedAchievements);
  const mode = usePlaytestStore((s) => s.mode);
  const [downloaded, setDownloaded] = useState(false);

  const archetypeId = computePlaytestArchetype(telemetry, unlocked.length, mode);
  const archetype =
    copy.playtestReport.archetypes.find((a) => a.id === archetypeId) ??
    copy.playtestReport.archetypes[0]!;

  const elapsedSec = Math.max(1, Math.round((Date.now() - telemetry.startedAt) / 1000));
  const texturedPercent = Math.round((telemetry.paintedWorlds.length / 8) * 100);

  const handleExportPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Matte Ink drafting background (zero decorative gradients)
    ctx.fillStyle = '#0C0D10';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle 32px drafting grid
    ctx.strokeStyle = '#2A2D36';
    ctx.lineWidth = 1;
    for (let x = 0; x <= canvas.width; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Outer frame
    ctx.strokeStyle = '#C6F432';
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 48, 1104, 534);

    // Header
    ctx.fillStyle = '#C6F432';
    ctx.font = '600 22px monospace';
    ctx.fillText('PLAYTEST REPORT // KARTHIC CHANDRAN PORTFOLIO', 84, 112);

    // Archetype title
    ctx.fillStyle = '#E9E7E1';
    ctx.font = '700 68px sans-serif';
    ctx.fillText(`Archetype: ${archetype.name}`, 84, 210);

    // Summary
    ctx.fillStyle = '#8A8F98';
    ctx.font = '400 26px sans-serif';
    ctx.fillText(archetype.summary, 84, 266, 1020);

    // Metrics boxes
    const stats = [
      { label: 'SESSION TIME', value: `${elapsedSec}s` },
      { label: 'ROUTES VISITED', value: `${telemetry.visitedRoutes.length}` },
      { label: 'WORLDS TEXTURED', value: `${texturedPercent}%` },
      { label: 'ACHIEVEMENTS', value: `${unlocked.length}/${achievements.totalCount}` },
    ];

    stats.forEach((stat, i) => {
      const bx = 84 + i * 260;
      const by = 340;
      ctx.fillStyle = '#1A1C22';
      ctx.fillRect(bx, by, 240, 130);
      ctx.strokeStyle = '#8A8F98';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, 240, 130);

      ctx.fillStyle = '#8A8F98';
      ctx.font = '400 16px monospace';
      ctx.fillText(stat.label, bx + 20, by + 40);

      ctx.fillStyle = '#C6F432';
      ctx.font = '700 44px monospace';
      ctx.fillText(stat.value, bx + 20, by + 98);
    });

    // Footer
    ctx.fillStyle = '#8A8F98';
    ctx.font = '400 18px monospace';
    ctx.fillText(
      'Local-only browser telemetry · Designed and tuned by Karthic. Playtested by you.',
      84,
      540
    );

    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `karthic-playtest-${archetype.id}.png`;
    link.click();
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2500);
  };

  return (
    <section
      aria-labelledby="playtest-report-heading"
      className="bracket-frame"
      style={{
        padding: 'var(--space-6)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-6)',
        borderTop: '3px solid var(--color-accent)',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 'var(--space-4)',
        }}
      >
        <div>
          <span className="badge badge-accent">LOCAL ONLY</span>
          <h2 id="playtest-report-heading" style={{ marginTop: 8 }}>
            {copy.playtestReport.title}: {archetype.name}
          </h2>
          <p style={{ color: 'var(--color-text-muted)', marginTop: 6 }}>
            {archetype.summary}
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={handleExportPng}
        >
          {downloaded ? 'Saved PNG Card' : copy.playtestReport.shareImageCta}
        </button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: 'var(--space-3)',
        }}
      >
        <div style={{ padding: 'var(--space-4)', backgroundColor: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-hairline)' }}>
          <div className="field-label">Session Time</div>
          <div className="mono" style={{ fontSize: 'var(--text-heading-sm)', color: 'var(--color-accent)', marginTop: 4 }}>
            {elapsedSec}s
          </div>
        </div>
        <div style={{ padding: 'var(--space-4)', backgroundColor: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-hairline)' }}>
          <div className="field-label">Routes Explored</div>
          <div className="mono" style={{ fontSize: 'var(--text-heading-sm)', marginTop: 4 }}>
            {telemetry.visitedRoutes.length}
          </div>
        </div>
        <div style={{ padding: 'var(--space-4)', backgroundColor: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-hairline)' }}>
          <div className="field-label">Overworld Textured</div>
          <div className="mono" style={{ fontSize: 'var(--text-heading-sm)', marginTop: 4 }}>
            {texturedPercent}%
          </div>
        </div>
        <div style={{ padding: 'var(--space-4)', backgroundColor: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-hairline)' }}>
          <div className="field-label">Toys & Lab Touched</div>
          <div className="mono" style={{ fontSize: 'var(--text-heading-sm)', marginTop: 4 }}>
            {telemetry.toysInteracted.length}
          </div>
        </div>
        <div style={{ padding: 'var(--space-4)', backgroundColor: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-hairline)' }}>
          <div className="field-label">Achievements</div>
          <div className="mono" style={{ fontSize: 'var(--text-heading-sm)', color: 'var(--color-rare)', marginTop: 4 }}>
            {unlocked.length} / {achievements.totalCount}
          </div>
        </div>
      </div>

      <p className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
        {copy.playtestReport.localOnlyNotice}
      </p>
    </section>
  );
}
