import type { Dweller } from '../quarter/house';

/** Who lives where, apart from the workshop: the game only needs this, not the tools that sculpt. */
/** Rooms of the flank: m from the stem, m over the keel. */
export const ROOMS = { a: [29.4, 5.0], b: [33.8, 2.3], c: [38.2, 5.3], d: [42.6, 1.6] } as const;
export const FLANK_FOLK: Dweller[] = [
  { who: 'aubergine', at: [ROOMS.a[0] + 0.3, ROOMS.a[1], 14.1], act: 'watch', face: 0.3 }, { who: 'leek', at: [ROOMS.a[0] - 1.2, ROOMS.a[1], 13.9], act: 'knead', face: 0.8 },
  { who: 'onion', at: [ROOMS.c[0] + 0.9, ROOMS.c[1], 13.9], act: 'water', holds: 'watering', face: 0.7 }, { who: 'pear', at: [ROOMS.d[0] + 1.2, ROOMS.d[1], 14.2], act: 'carry', holds: 'crate', face: -0.5 },
];

/** Frame of the winch. */
export const WINCH_FOLK: Dweller[] = [{ who: 'pumpkin', at: [-2.0, 0.27, 0.62], act: 'wrench', face: Math.PI / 2 - 0.5, size: 1.18 }, { who: 'garlic', at: [1.4, 0, -3.3], act: 'watch', face: 0.5 }];
