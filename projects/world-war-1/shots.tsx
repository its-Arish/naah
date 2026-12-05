/** The Entire History of World War One: shot index. Beats come from tools/make_beats.py (one shot per voice line, k001–k369). */
import React from 'react';
// the creator wants smooth 30 fps motion, not poses held on twos
(globalThis as any).__SMOOTH__ = true;
import { makeOpening, makeEnd, type ShotMap } from '@engine/kit';
import { cuts } from './src/Cuts';
import { PILOT } from './src/Pilot';
import { SC2 } from './src/Era2';
import { SC3 } from './src/Era3';
import { SC4 } from './src/Era4';

export { Overlay } from './src/Timeline';

const mk = (sc: Record<number, any>) => Object.fromEntries(Object.entries(sc).map(([n, parts]) => [`k${String(n).padStart(3, '0')}`, cuts(parts)]));

export const SHOTS: ShotMap = {
  opening: makeOpening('', ''),
  end: makeEnd('The Entire History of World War One'),
  ...PILOT,
  ...mk(SC2),
  ...mk(SC3),
  ...mk(SC4),
};
