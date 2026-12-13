'use client';

import { registerLabInstrument } from '@/components/lab/LabInstrumentSlot';
import { RubberBandRacerVisual } from './RubberBandRacerVisual';
import { EconomyFaucetSinkVisual } from './EconomyFaucetSinkVisual';
import { DifficultyVsSkillVisual } from './DifficultyVsSkillVisual';
import { SplineTrackBuilderVisual } from './SplineTrackBuilderVisual';
import { FormationIntentVisual } from './FormationIntentVisual';

let registered = false;

/**
 * Idempotently registers all 5 upgraded Systems Lab visualizers.
 */
export function registerAllLabVisualizers(): void {
  if (registered) return;
  registered = true;

  registerLabInstrument('rubber-band-racer', RubberBandRacerVisual);
  registerLabInstrument('economy-faucet-sink', EconomyFaucetSinkVisual);
  registerLabInstrument('difficulty-vs-skill', DifficultyVsSkillVisual);
  registerLabInstrument('spline-track-builder', SplineTrackBuilderVisual);
  registerLabInstrument('formation-intent-sandbox', FormationIntentVisual);
}
