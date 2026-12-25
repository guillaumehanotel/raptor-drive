import type { Kind } from './atlas';
import type { Landform } from './biomes';
import { random } from './noise';

/**
 * Why there is something here. Neighbouring districts share a theme, so that places tell the same story:
 * an oil field, then its refinery, then the road stop that lived from it.
 */
export type Theme = 'industry' | 'dry' | 'military' | 'ghost' | 'open';

interface Rule {
  stops: Kind[]; // by the road
  alone: number; // share of the districts without a stop
  places: [Kind, number][]; // the main place of a district, with its weight
  empty: number; // share of the districts without one
  crossings: Kind[];
}

export const THEMES: Record<Theme, Rule> = {
  industry: {
    stops: ['fuel', 'fuel', 'truckstop'], alone: 0.2, empty: 0.06, crossings: ['bridge', 'broken'],
    places: [['pump', 3], ['depot', 2.8], ['railyard', 2.2], ['plant', 2], ['pipes', 1], ['wind', 0.8]],
  },
  // Where there was water.
  dry: {
    stops: ['truckstop', 'fuel'], alone: 0.3, empty: 0.12, crossings: ['aqueduct', 'aqueduct', 'bridge'],
    places: [['ships', 2.8], ['oasis', 2.4], ['pipes', 1.8], ['fossil', 1.8], ['camp', 0.8]],
  },
  military: {
    stops: ['roadblock', 'roadblock', 'fuel'], alone: 0.25, empty: 0.1, crossings: ['bridge', 'broken'],
    places: [['base', 2.8], ['silo', 2.2], ['airfield', 2.2], ['boneyard', 1.8], ['radar', 1.6]],
  },
  ghost: {
    stops: ['truckstop', 'fuel', 'fuel'], alone: 0.18, empty: 0.06, crossings: ['broken', 'broken', 'aqueduct'],
    places: [['ruins', 3.2], ['scrapyard', 3.2], ['camp', 2.4]],
  },
  // Hardly anything: what stands there is seen from far.
  open: {
    stops: ['fuel', 'truckstop'], alone: 0.6, empty: 0.34, crossings: ['bridge', 'broken'],
    places: [['wind', 2], ['crash', 2.2], ['radar', 1.4], ['fossil', 1.6], ['boneyard', 0.8]],
  },
};

/**
 * From generation 4 on, a group of districts tells its story in this order, from one end to the other: what one finds
 * next is what the last place led to. The oil leaves the wells, is refined, stored, then goes away by train.
 */
const CHAINS: Partial<Record<Theme, Kind[]>> = {
  industry: ['pump', 'pipes', 'plant', 'depot', 'railyard'],
  dry: ['pipes', 'oasis', 'ships', 'camp', 'fossil'],
  military: ['radar', 'base', 'silo', 'airfield', 'boneyard'],
  ghost: ['ruins', 'camp', 'scrapyard'],
};
const OIL: (Kind | null)[] = ['pump', 'pipes', 'plant', 'depot'];
/** Two places of the same story, a pipeline apart. */
export const piped = (a: Programme, b: Programme): boolean => a.theme === 'industry' && b.theme === 'industry' && OIL.includes(a.place) && OIL.includes(b.place);
/** Two places that follow each other in it. */
export const follows = (a: Programme, b: Programme): boolean => {
  const chain = CHAINS[a.theme] ?? [], [p, q] = [a.place, b.place].map((kind) => (kind ? chain.indexOf(kind) : -1));
  return a.theme === b.theme && p >= 0 && q >= 0 && Math.abs(p - q) === 1;
};

const GROUP = 2.6; // districts from the middle of one theme to the next

function draw<T>(entries: readonly (readonly [T, number])[], roll: number): T {
  let left = roll * entries.reduce((sum, [, weight]) => sum + weight, 0);
  for (const [value, weight] of entries) if ((left -= weight) < 0) return value;
  return entries[0][0];
}

/** Middle of the nearest group of districts. */
function groupOf(i: number, j: number, seed: number): [number, number] {
  const ci = Math.floor(i / GROUP), cj = Math.floor(j / GROUP);
  let best = Infinity, found: [number, number] = [0, 0];
  for (let a = ci - 1; a <= ci + 1; a++) for (let b = cj - 1; b <= cj + 1; b++) {
    const x = (a + 0.15 + 0.7 * random(a, b, seed)) * GROUP, y = (b + 0.15 + 0.7 * random(a, b, seed + 1)) * GROUP;
    const d = (x - i) ** 2 + (y - j) ** 2;
    if (d < best) { best = d; found = [a, b]; }
  }
  return found;
}

/** How many districts of the group come before this one, from one end to the other. */
function rankOf(i: number, j: number, a: number, b: number, seed: number): number {
  const angle = random(a, b, seed + 5) * Math.PI * 2, along = (p: number, q: number) => p * Math.cos(angle) + q * Math.sin(angle), own = along(i, j);
  let rank = 0;
  for (let p = i - 6; p <= i + 6; p++) for (let q = j - 6; q <= j + 6; q++) {
    if (along(p, q) >= own) continue;
    const [c, d] = groupOf(p, q, seed);
    if (c === a && d === b) rank++;
  }
  return rank;
}

export type Shares = Record<Theme, number>;
/** Some relief calls for some places, whatever the desert. */
const FITS: Record<Landform, Partial<Shares>> = {
  sand: { industry: 0.6, ghost: 1.3 },
  plain: { industry: 1.3, military: 1.2 },
  salt: { dry: 2.6, ghost: 0.5, industry: 0.7 },
  mountain: { industry: 1.2, ghost: 0.7, open: 1.3 },
  rocks: { open: 1.3 },
  plateau: { dry: 1.4, open: 1.2 },
};

/** What stands in a district. Everything that needs to know asks here. */
export interface Programme {
  theme: Theme;
  bank: number; // side of the main road the places of the group prefer
  stop: Kind | null;
  place: Kind | null;
  hidden: Kind; // at the end of a loop, when there is one
  crossing: Kind;
}

/** Too large, or too shaped, to stand inside a loop. */
const OPEN_AIR: Kind[] = ['oasis', 'ruins', 'plant', 'railyard'];

export function programmeOf(i: number, j: number, seed: number, sharesOf: (i: number, j: number) => Shares, formOf: (i: number, j: number) => Landform, told = false): Programme {
  // Asked at the middle of the group: all its districts then agree on the theme, on both sides of a border.
  const [a, b] = groupOf(i, j, seed + 40), ci = Math.round((a + 0.5) * GROUP), cj = Math.round((b + 0.5) * GROUP);
  const fits = FITS[formOf(ci, cj)], shares = sharesOf(ci, cj);
  const theme = draw((Object.keys(shares) as Theme[]).map((name) => [name, shares[name] * (fits[name] ?? 1)] as const), random(a, b, seed + 42));
  const rule = THEMES[theme], roll = (n: number) => random(i, j, seed + 50 + n);
  const pick = (kinds: Kind[], r: number) => kinds[Math.floor(r * kinds.length)];
  const origin = !i && !j;
  // The first district always has somewhere to go.
  const chain = told ? CHAINS[theme] : undefined;
  const place = !origin && roll(2) < rule.empty ? null : chain ? chain[rankOf(i, j, a, b, seed + 40) % chain.length] : draw(rule.places, roll(3));
  return {
    theme, place,
    bank: random(a, b, seed + 44) < 0.5 ? -1 : 1,
    // One is stopped before a base, and fills up beside a depot.
    stop: chain && place === 'base' ? 'roadblock' : chain && place === 'depot' ? 'fuel' : !origin && roll(0) < rule.alone ? null : pick(rule.stops, roll(1)),
    hidden: draw(rule.places.filter(([kind]) => kind !== place && !OPEN_AIR.includes(kind)), roll(5)),
    crossing: pick(rule.crossings, roll(4)),
  };
}
