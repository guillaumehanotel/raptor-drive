import type { Source } from '../../quarter/models';
import { house, spout } from './house';
import { ground } from './plan';
import { coil, crown, roots, windlass } from './roots';
import { bicycle, boat, cans, chairOf, drum, handcar, handle, pot, shutter, soup, tapOf, trophyLadle, upsideCart } from './things';
import { garden, grounds, laneOf, post, sign, terrace, water, wetHouse, wetRoot } from './yard';
import { FINDS } from './secrets/models';

/** What tools/build-quarter.mjs sculpts for the bistro: `node tools/build-quarter.mjs 'stories.bistro.*'`. In the frame of its site; what moves, about its own axis. */
const both = (draw: Source['draw']) => () => Promise.resolve<Source>({ draw, near: true, far: true }), one = (draw: Source['draw']) => () => Promise.resolve<Source>({ draw, near: true });
const all: Record<string, () => Promise<Source>> = {
  house: both(house), spout: both(spout), terrace: both(terrace), roots: both(roots), crown: both(crown), windlass: both(windlass), water: both(water), garden: both(garden), grounds: both(grounds), lane: both(laneOf(12, 86, (x, z) => ground(x, z) + 0.04)), post: both(post), sign: both(sign),
  'wet-root': one(wetRoot), 'wet-house': one(wetHouse), coil: one(coil), pot: both(pot), soup: one(soup), shutter: one(shutter), handle: one(handle), 'tap-house': one(tapOf(0xf0b81e)), 'tap-root': one(tapOf(0x6f9a3a)), drum: one(drum), ladle: one(trophyLadle),
  'cart-gaspard': both(cans), 'cart-philibert': both(upsideCart), 'cart-train': both(handcar), 'cart-dam': both(boat), 'cart-gilbert': both(bicycle),
  ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((k) => [`chair${k}`, one(chairOf(k))])), ...FINDS,
};
export const MODELS: Record<string, () => Promise<Source>> = Object.fromEntries(Object.entries(all).map(([name, make]) => [`stories.bistro.${name}`, make]));
