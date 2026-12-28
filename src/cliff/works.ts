import type { Source } from '../quarter/models';
import { aqueduct } from './bridge';
import { cafe, catwalk, lift, rim, verge } from './corniche';
import { deckNorth, deckSouth, laundry, tavern } from './deck';
import { dens, gardens } from './dens';
import { hanging, keeper, mender } from './east';
import { floor, horizon } from './far';
import { grocer } from './grocer';
import { heights, middle, post, round, stairways, twoDoors, wheel, wheelhouse } from './morning';
import { CATWALK } from './plan';
import { bottom, glasshouse, hamlet, landing, viaduct } from './places';
import { porch } from './porch';

/** All that is built in the gorge, by the name of its file (after `cliff.`). */
export const WORKS: Record<string, Source> = {
  bridge: { draw: aqueduct }, floor: { draw: floor }, horizon: { draw: (b) => { horizon(b); hamlet(b); b.at([-352, 0, -52], 1.45, () => viaduct(b)); } },
  grocer: { draw: grocer }, porch: { draw: porch }, cafe: { draw: cafe }, lift: { draw: lift },
  'deck-south': { draw: deckSouth }, tavern: { draw: tavern }, 'deck-north': { draw: deckNorth }, laundry: { draw: laundry },
  'dens-west': { draw: dens(0, 10) }, 'dens-east': { draw: dens(10, 20) }, gardens: { draw: gardens },
  hanging: { draw: hanging }, mender: { draw: mender }, keeper: { draw: keeper },
  landing: { draw: landing }, glasshouse: { draw: glasshouse }, bottom: { draw: bottom },
  heights: { draw: heights }, middle: { draw: middle }, 'two-doors': { draw: twoDoors }, post: { draw: post }, wheel: { draw: wheel }, wheelhouse: { draw: wheelhouse }, round: { draw: round }, stairways: { draw: stairways },
  'rim-0': { draw: (b) => { rim(b, 16, -7.9, [[6.8, 4.5, 0]]); verge(b); catwalk(b, CATWALK[0], CATWALK[1]); } }, 'rim-1': { draw: (b) => rim(b, -12.3, -19.4) }, 'rim-2': { draw: (b) => rim(b, -27.4, -62, [[-49.5, -52, 0.3]]) }, 'rim-3': { draw: (b) => rim(b, 68, 16, [[44, 41, 0.35]]) }, 'rim-4': { draw: (b) => rim(b, -62, -104, [[-74, -78, 0.3]]) },
  // Farther, what is left of it: whoever built the road ran out of lemon plaster.
  'rim-5': { draw: (b) => rim(b, 150, 68, [[146, 138, 0], [129, 124, 0.3], [116, 105, 0], [97, 92, 0.3], [84, 79, 0]]) }, 'rim-6': { draw: (b) => rim(b, -104, -190, [[-109, -114, 0.3], [-122, -132, 0], [-141, -146, 0.3], [-155, -167, 0], [-175, -181, 0.3]]) },
};
