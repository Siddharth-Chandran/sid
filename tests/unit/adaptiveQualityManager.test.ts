import { describe, expect, it } from 'vitest';
import { AdaptiveQualityManager } from '@/lib/quality/adaptiveQualityManager';

describe('AdaptiveQualityManager', () => {
  it('forces Off tier immediately when WebGL is unsupported', () => {
    const mgr = new AdaptiveQualityManager({
      webglSupported: false,
      saveData: false,
      prefersReducedMotion: false,
    });
    const snap = mgr.getSnapshot();
    expect(snap.resolvedTier).toBe('off');
    expect(snap.bootComplete).toBe(true);
  });

  it('caps initial tier to low when Save-Data is enabled', () => {
    const mgr = new AdaptiveQualityManager({
      webglSupported: true,
      saveData: true,
      prefersReducedMotion: false,
    });
    for (let i = 0; i < 60; i += 1) {
      mgr.recordFrame(10);
    }
    expect(mgr.getSnapshot().resolvedTier).toBe('low');
  });

  it('completes 60-frame boot benchmark and selects Ultra on fast hardware', () => {
    const mgr = new AdaptiveQualityManager({
      webglSupported: true,
      saveData: false,
      prefersReducedMotion: false,
    });
    for (let i = 0; i < 60; i += 1) {
      mgr.recordFrame(10);
    }
    const snap = mgr.getSnapshot();
    expect(snap.bootComplete).toBe(true);
    expect(snap.resolvedTier).toBe('ultra');
  });

  it('degrades in strict order: resolutionScale -> effects -> tier with hysteresis', () => {
    const mgr = new AdaptiveQualityManager({
      webglSupported: true,
      saveData: false,
      prefersReducedMotion: false,
    });
    // Boot to high (~16.6ms)
    for (let i = 0; i < 60; i += 1) {
      mgr.recordFrame(16.6);
    }
    expect(mgr.getSnapshot().resolvedTier).toBe('high');
    expect(mgr.getSnapshot().resolutionScale).toBe(1.0);

    // 1 slow window (30 frames) should NOT downgrade yet (hysteresis requires 3 windows)
    for (let i = 0; i < 30; i += 1) {
      mgr.recordFrame(32);
    }
    expect(mgr.getSnapshot().resolutionScale).toBe(1.0);

    // 2 more slow windows -> first step down is resolutionScale 1.0 -> 0.85
    for (let i = 0; i < 60; i += 1) {
      mgr.recordFrame(32);
    }
    expect(mgr.getSnapshot().resolutionScale).toBe(0.85);
    expect(mgr.getSnapshot().resolvedTier).toBe('high');

    // Sustained slow frames -> resolutionScale 0.85 -> 0.70
    for (let i = 0; i < 90; i += 1) {
      mgr.recordFrame(34);
    }
    expect(mgr.getSnapshot().resolutionScale).toBe(0.7);

    // Sustained slow frames -> effectsLevel drops before tier drops
    const effectsBefore = mgr.getSnapshot().effectsLevel;
    for (let i = 0; i < 90; i += 1) {
      mgr.recordFrame(34);
    }
    expect(mgr.getSnapshot().effectsLevel).toBe(effectsBefore - 1);
  });

  it('respects user manual override and never auto-changes tier', () => {
    const mgr = new AdaptiveQualityManager({
      webglSupported: true,
      saveData: false,
      prefersReducedMotion: false,
    });
    mgr.setUserSetting('medium');
    expect(mgr.getSnapshot().userOverride).toBe(true);
    expect(mgr.getSnapshot().resolvedTier).toBe('medium');

    // Flood with slow frames; user override must win
    for (let i = 0; i < 300; i += 1) {
      mgr.recordFrame(45);
    }
    expect(mgr.getSnapshot().resolvedTier).toBe('medium');
    expect(mgr.getSnapshot().resolutionScale).toBe(0.85);
  });
});
