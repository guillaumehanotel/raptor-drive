import type { Dweller } from '../quarter/house';

/** Who lives where, apart from the workshop: the game only needs this, not the tools that sculpt. */
/** Rooms of the flank: m from the stem, m over the keel. */
export const ROOMS = { a: [29.4, 5.0], b: [33.8, 2.3], c: [38.2, 5.3], d: [42.6, 1.6] } as const;
export const FLANK_FOLK: Dweller[] = [
  { who: 'aubergine', at: [ROOMS.a[0] + 0.3, ROOMS.a[1], 14.1], act: 'watch', face: 0.3 }, { who: 'leek', at: [ROOMS.a[0] - 1.2, ROOMS.a[1], 13.9], act: 'knead', face: 0.8 },
  { who: 'onion', at: [ROOMS.c[0] + 0.9, ROOMS.c[1], 13.9], act: 'water', holds: 'watering', face: 0.7 }, { who: 'pear', at: [ROOMS.d[0] + 1.2, ROOMS.d[1], 14.2], act: 'carry', holds: 'crate', face: -0.5 },
];

/** Frame of the winch. */
export const WINCH_FOLK: Dweller[] = [{ who: 'pumpkin', at: [-2.35, 0.27, 0.75], act: 'wrench', face: Math.PI / 2 - 0.15, size: 1.4 }, { who: 'garlic', at: [3.4, 0, -2.75], act: 'wave', face: 0.25, size: 1.25 }, { who: 'mushroom', at: [5.3, 0, -2.3], act: 'stand', face: 0.35, size: 1.3 }];
/** Behind the stalls, then before them. Frame of each row of the market: x along it, the street toward +z. */
export const FRONT_FOLK: Dweller[] = [
  { who: 'garlic', at: [6.8, 0, -1.6], act: 'serve', size: 1.15 }, { who: 'mushroom', at: [3.4, 0, -1.65], act: 'wave', size: 1.1 }, { who: 'onion', at: [0.2, 0, -1.6], act: 'serve' }, { who: 'aubergine', at: [-3.5, 0, -1.6], act: 'stand', size: 1.1 }, { who: 'pear', at: [-7.1, 0, -1.7], act: 'knead' },
  { who: 'beet', at: [5.9, 0, 0.75], act: 'talk', face: Math.PI, holds: 'cup' }, { who: 'mushroom', at: [2.2, 0, 1.0], act: 'stand', face: 2.4, size: 1.25 }, { who: 'carrot', at: [-0.8, 0, 0.8], act: 'talk', face: Math.PI + 0.3, holds: 'parcel' }, { who: 'potato', at: [-4.5, 0, 1.2], act: 'watch', face: 2.8, size: 0.9 },
];
export const BACK_FOLK: Dweller[] = [
  { who: 'leek', at: [5.2, 0, -1.6], act: 'serve' }, { who: 'potato', at: [1.8, 0, -1.6], act: 'stand' }, { who: 'garlic', at: [-1.8, 0, -1.7], act: 'serve', size: 0.95 }, { who: 'tomato', at: [-5.2, 0, -1.6], act: 'knead' },
  { who: 'onion', at: [3.6, 0, 0.9], act: 'talk', face: Math.PI - 0.4 }, { who: 'aubergine', at: [-0.4, 0, 1.1], act: 'carry', face: 1.4, holds: 'crate' }, { who: 'pear', at: [-3.6, 0, 0.9], act: 'talk', face: Math.PI + 0.4, size: 0.85 },
];
/** On the balcony of the crane, over the quay: frame of the crane. */
export const CRANE_FOLK: Dweller[] = [{ who: 'pear', at: [-2.2, 17.34, 2.75], act: 'watch', face: 0.2, size: 1.1 }];
/** Frame of the pool: they practise the strokes, for the day when it fills. */
export const SCHOOL_FOLK: Dweller[] = [
  { who: 'leek', at: [2.6, 0.12, 1.2], act: 'bathe', face: -1.2 }, { who: 'potato', at: [-0.6, 0.12, -1.5], act: 'bathe', face: 1.4, size: 0.85 }, { who: 'beet', at: [-3.2, 0.12, 0.9], act: 'cheer', face: 1.2, size: 0.8 }, { who: 'aubergine', at: [5.4, 1.8, 4.3], act: 'wave', face: -2.6 },
  { who: 'garlic', at: [-1.4, 0.97, -5.9], act: 'sit', face: 0 }, { who: 'onion', at: [2.4, 1.39, -6.7], act: 'sit', face: 0 }, { who: 'pear', at: [-8.4, 4.95, 0], act: 'fret', face: Math.PI / 2, size: 0.85 },
];
/** Frame of the house of the new door. */
export const VASES_FOLK: Dweller[] = [{ who: 'mushroom', at: [1.3, 0.1, 1], act: 'sweep', holds: 'broom', face: 0.3 }, { who: 'potato', at: [-3.4, 0, 3.4], act: 'watch', face: 0.9, size: 0.8 }, { who: 'carrot', at: [4.9, 0, 1.4], act: 'talk', face: -0.9 }];
