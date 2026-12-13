import {
  getRegisteredProjectToy,
  registerProjectToy,
} from '@/components/toys/registry';
import { BoneVoyageToy } from './BoneVoyageToy';
import { PressStartToy } from './PressStartToy';
import { TopOfTetrisToy } from './TopOfTetrisToy';
import { MoonIsCheeseToy } from './MoonIsCheeseToy';

let registered = false;

/**
 * Idempotently registers all Phase 4 Batch B interactive toys
 * (Bone Voyage, Press Start to Play, Top of Tetris, Moon is Cheese).
 */
export function registerBatchBToys(): void {
  if (
    registered &&
    getRegisteredProjectToy('bone-voyage') === BoneVoyageToy &&
    getRegisteredProjectToy('press-start-to-play') === PressStartToy &&
    getRegisteredProjectToy('top-of-tetris') === TopOfTetrisToy &&
    getRegisteredProjectToy('moon-is-cheese') === MoonIsCheeseToy
  ) {
    return;
  }

  registerProjectToy('bone-voyage', BoneVoyageToy);
  registerProjectToy('press-start-to-play', PressStartToy);
  registerProjectToy('top-of-tetris', TopOfTetrisToy);
  registerProjectToy('moon-is-cheese', MoonIsCheeseToy);
  registered = true;
}

export { BoneVoyageToy, PressStartToy, TopOfTetrisToy, MoonIsCheeseToy };
