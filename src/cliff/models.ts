import type { Source } from '../quarter/models';
import { PIECES, piece } from './rock';
import { WORKS } from './works';

/** What tools/build-quarter.mjs sculpts for Les Balcons: `node tools/build-quarter.mjs 'cliff.*'`. */
const now = (one: Source) => () => Promise.resolve(one);
export const MODELS: Record<string, () => Promise<Source>> = {
  // The gorge itself: those one walks along have a close model over the far one.
  ...Object.fromEntries(Object.entries(PIECES).map(([name, { sharp }]) => [`cliff.rock-${name}`, now({ draw: (b) => piece(b, name), near: true, far: sharp })])),
  ...Object.fromEntries(Object.entries(WORKS).map(([name, own]) => [`cliff.${name}`, now({ near: true, far: true, ...own })])),
};
