'use client';

import { registerProjectToy } from '@/components/toys/registry';
import { ThunderWarriorToy } from './ThunderWarriorToy';
import { SoccerSuperStrikerToy } from './SoccerSuperStrikerToy';
import { TeliXPotToy } from './TeliXPotToy';
import { RootInLoveToy } from './RootInLoveToy';

let registered = false;

/**
 * Idempotently registers all 4 Batch A interactive toys (Client IP + Personal + Jam).
 */
export function registerBatchAToys(): void {
  if (registered) return;
  registered = true;

  registerProjectToy('thunder-warrior', ThunderWarriorToy);
  registerProjectToy('soccer-super-striker', SoccerSuperStrikerToy);
  registerProjectToy('teli-x-pot', TeliXPotToy);
  registerProjectToy('root-in-love', RootInLoveToy);
}
