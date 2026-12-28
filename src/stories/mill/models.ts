import type { Source } from '../../quarter/models';
import { board, brake, knot, level, lower, pour, sack, sails, shaft, stream, stump, tapWheel, upper } from './moving';
import { attic, cellar, stones } from './rooms';
import { gallery, tower } from './tower';
import { flour, root, sand, wet, yard } from './yard';

/** What tools/build-quarter.mjs sculpts for the mill: `node tools/build-quarter.mjs 'stories.mill.*'`. In the frame of its site; what moves, about its own axis. */
const both = (draw: Source['draw']) => () => Promise.resolve<Source>({ draw, near: true, far: true }), one = (draw: Source['draw']) => () => Promise.resolve<Source>({ draw, near: true });
export const MODELS: Record<string, () => Promise<Source>> = {
  'stories.mill.tower': both(tower), 'stories.mill.gallery': both(gallery), 'stories.mill.attic': both(attic), 'stories.mill.stones': both(stones), 'stories.mill.cellar': both(cellar), 'stories.mill.yard': both(yard), 'stories.mill.root': both(root),
  'stories.mill.sand': one(sand), 'stories.mill.wet': one(wet), 'stories.mill.flour': one(flour), 'stories.mill.sails': both(sails), 'stories.mill.shaft': one(shaft), 'stories.mill.board': one(board), 'stories.mill.brake': one(brake), 'stories.mill.tap': one(tapWheel),
  'stories.mill.level': one(level), 'stories.mill.sack': one(sack), 'stories.mill.upper': one(upper), 'stories.mill.lower': one(lower), 'stories.mill.knot': one(knot), 'stories.mill.stump': one(stump), 'stories.mill.stream': one(stream), 'stories.mill.pour': one(pour),
};
