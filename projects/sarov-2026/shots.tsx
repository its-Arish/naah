/** Sarov: shot index. Beats, alignment and visuals come from tools/make_beats.py (plan in tools/plan.py). */
(globalThis as any).__SMOOTH__ = true;
import { makeOpening, makeEnd, type ShotMap } from '@engine/kit';
import { SAROV } from './src/Sarov';
export { SHOT_IDS } from './src/ShotIds';

export const SHOTS: ShotMap = {
  opening: makeOpening('', ''),
  end: makeEnd('Sarov'),
  ...SAROV,
};
