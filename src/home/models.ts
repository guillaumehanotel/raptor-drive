import type { Source } from '../quarter/models';
import { caravan, gate, hat, lids, rock, shed, walls } from './house';
import { room, shop } from './inside';
import { DRAWN } from './kit';
import { inKnown, inSleep, inWake, outKnown, outSleep, outWake } from './states';
import { yard } from './yard';

/** What tools/build-quarter.mjs sculpts for the garage: `node tools/build-quarter.mjs 'home.*'`. In the frame of the house. */
const both = (draw: Source['draw']) => () => Promise.resolve<Source>({ draw, near: true, far: true });
export const MODELS: Record<string, () => Promise<Source>> = {
  'home.walls': both(walls), 'home.gate': both(gate), 'home.hat': both(hat), 'home.caravan': both(caravan), 'home.shed': both(shed), 'home.rock': both(rock),
  'home.shop': both(shop), 'home.room': both(room), 'home.yard': both(yard),
  ...Object.fromEntries([0, 1, 2].map((state) => [`home.lids-${state}`, both((b) => lids(b, state))])),
  'home.sleep-out': both(outSleep), 'home.sleep-in': both(inSleep), 'home.wake-out': both(outWake), 'home.wake-in': both(inWake), 'home.known-out': both(outKnown), 'home.known-in': both(inKnown),
  // What goes on the truck: always seen from close by.
  ...Object.fromEntries(Object.entries(DRAWN).map(([id, draw]) => [`home.kit-${id}`, () => Promise.resolve<Source>({ draw, near: true })])),
};
