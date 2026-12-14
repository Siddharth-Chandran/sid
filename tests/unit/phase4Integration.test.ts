import { describe, expect, it } from 'vitest';
import { getAllProjectSlugs } from '@/lib/content';
import { getRegisteredProjectToy } from '@/components/toys/registry';
import { registerBatchAToys } from '@/components/toys/batchA/registerBatchA';
import { registerBatchBToys } from '@/components/toys/batchB/registerBatchB';
import { registerAllLabVisualizers } from '@/components/lab/visualizers/registerLabVisualizers';
import { usePlaytestStore } from '@/lib/store';

describe('Phase 4 Integration & Phase 5 Motion Contracts', () => {
  it('registers all 8 project toys across Batch A and Batch B idempotently', () => {
    registerBatchAToys();
    registerBatchBToys();

    const slugs = getAllProjectSlugs();
    expect(slugs).toHaveLength(8);
    for (const slug of slugs) {
      const toy = getRegisteredProjectToy(slug);
      expect(toy, `Missing registered toy for ${slug}`).not.toBeNull();
    }
  });

  it('registers all 5 Systems Lab visualizers without throwing', () => {
    expect(() => registerAllLabVisualizers()).not.toThrow();
    expect(() => registerAllLabVisualizers()).not.toThrow();
  });

  it('keeps audio strictly muted by default and tracks keyboard vs pointer modal triggers', () => {
    const store = usePlaytestStore.getState();
    expect(store.sound.muted).toBe(true);
    expect(store.sound.enabled).toBe(false);

    store.setPauseOpen(true, 'graphics', 'keyboard');
    expect(usePlaytestStore.getState().pauseOpen).toBe(true);
    expect(usePlaytestStore.getState().modalTrigger).toBe('keyboard');

    store.setFastTravelOpen(true, 'pointer');
    expect(usePlaytestStore.getState().fastTravelOpen).toBe(true);
    expect(usePlaytestStore.getState().pauseOpen).toBe(false);
    expect(usePlaytestStore.getState().modalTrigger).toBe('pointer');

    store.setFastTravelOpen(false, 'keyboard');
    expect(usePlaytestStore.getState().fastTravelOpen).toBe(false);
  });

  it('unlocks missing-texture and third-place-first-try achievements cleanly', () => {
    const store = usePlaytestStore.getState();
    store.unlockAchievement('missing-texture');
    store.unlockAchievement('third-place-first-try');

    const unlocked = usePlaytestStore.getState().unlockedAchievements;
    expect(unlocked).toContain('missing-texture');
    expect(unlocked).toContain('third-place-first-try');
  });
});
