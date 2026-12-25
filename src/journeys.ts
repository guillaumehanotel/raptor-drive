import { type Kind, type Site, SPACING } from './atlas';
import { random } from './noise';
import { rankOf } from './site-icons';
import type { World } from './worldgen';

export const TRIPS = { ride: 'Balade', speed: 'Vitesse', explore: 'Exploration' } as const;
export type Trip = keyof typeof TRIPS;

/** What is asked: several places one after the other, or without `trip` a single one, far away. */
export interface Wish { trip: Trip | null; x: number; z: number; /** How many were asked before: another one each time. */ roll: number; /** Places already seen: see `keyOf`. */ known: string[] }

export const keyOf = (site: { x: number; z: number }): string => `${Math.round(site.x)},${Math.round(site.z)}`;

const FAR = { from: 10_000, to: 14_000 }; // m
const TRIES = 10; // directions looked at for a place far away
const CELL = 400; // m within which the same trip is proposed
export const APART = 1200; // m between two stops
const FIRST = 3; // how much the direction counts for the first stop: trips asked in a row part ways
const ASIDE = 260; // m from the edge of a place to a road that serves it

interface Rule {
  stops: number;
  leg: [number, number]; // m
  /** Radians the trip turns by at each stop, on average, and how much that varies. */
  turn: number; sway: number;
  /** How much the direction counts, next to what the places are. */
  hold: number;
  taste: Partial<Record<Kind, number>>;
  /** For a place on a paved road, on a track, and away from both. */
  paved: number; dirt: number; wild: number;
  /** For high ground around. */
  scenery: number;
  /** For a place already seen. */
  known: number;
  /** How much each km between the last stop and the start costs. More than 0: the last leg heads home. */
  back: number;
}

export const RULES: Record<Trip, Rule> = {
  // A loop through what is worth a look, without hurry.
  ride: { stops: 4, leg: [1700, 4200], turn: Math.PI / 2, sway: 0.3, hold: 1.6, paved: 0.8, dirt: 0.3, wild: 0, scenery: 1.6, known: -0.8, back: 1.4,
    taste: { viewpoint: 2.6, oasis: 2.4, fossil: 1.8, pyramid: 2, ships: 1.8, bivouac: 1.5, wind: 1.4, crash: 1, ruins: 1, fuel: 0.8, truckstop: 0.8 } },
  // Straight on along the paved roads.
  speed: { stops: 3, leg: [4200, 8200], turn: 0, sway: 0.25, hold: 2.6, paved: 2.6, dirt: 0, wild: -1.5, scenery: 0, known: 0, back: 0,
    taste: { stunts: 2, truckstop: 1.8, fuel: 1.6, airfield: 1.6, roadblock: 1.2, boneyard: 0.8, wind: 0.6 } },
  // From one unknown place to the next, by the tracks.
  explore: { stops: 5, leg: [1500, 3900], turn: 0.5, sway: 0.9, hold: 0.9, paved: 0, dirt: 1.3, wild: 1, scenery: 0.5, known: -4, back: 0,
    taste: { silo: 2, base: 1.8, radar: 1.8, crash: 1.8, boneyard: 1.8, ruins: 1.8, camp: 1.6, bivouac: 1.8, ships: 1.6, plant: 1.6, railyard: 1.6, scrapyard: 1.6, pump: 1.4, depot: 1.4, fossil: 1.6, pyramid: 1.6, fuel: -0.5, truckstop: -0.5, roadblock: 0 } },
};

const districtOf = (x: number, z: number): [number, number] => [Math.floor(x / SPACING), Math.floor((z + 512) / SPACING)];
const away = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** The same wish always gives the same places. May take a second: a worker does it. */
export function plan(world: World, wish: Wish): Site[] {
  const { trip, roll } = wish, [cx, cz] = [Math.round(wish.x / CELL), Math.round(wish.z / CELL)], salt = world.seed * 1000 + 7700 + roll * 17 + (trip ? 1 + Object.keys(TRIPS).indexOf(trip) : 0) * 5003;
  let drawn = 0;
  const chance = () => random(cx + 31 * drawn++, cz, salt), known = new Set(wish.known);
  if (!trip) return single(world, wish, chance, known);

  const rule = RULES[trip], stops: Site[] = [];
  // One way, then the other, then a little aside.
  const side = (random(cx, cz, world.seed * 1000 + 7699) < 0.5) === (roll % 2 === 0) ? -1 : 1;
  let at: { x: number; z: number } = wish, heading = random(cx, cz, world.seed * 1000 + 7698) * Math.PI * 2 + roll * 2.4; // never the same way twice in a row
  const road = trip === 'speed' ? world.atlas.nearest(wish.x, wish.z, 1500) : null;
  if (road) heading = road.lane.yaw + (side < 0 ? Math.PI : 0) + (roll > 1 ? (chance() - 0.5) * 2.4 : 0);
  while (stops.length < rule.stops) {
    const home = rule.back > 0 && stops.length === rule.stops - 1;
    if (home) heading = Math.atan2(wish.x - at.x, wish.z - at.z);
    else if (stops.length) heading += side * rule.turn + (chance() - 0.5) * 2 * rule.sway;
    let best: Site | null = null, most = -Infinity;
    for (const longer of [1, 1.6]) {
      for (const site of around(world, at, rule.leg[1] * longer, stops.length ? heading : null)) {
        const d = away(site, at);
        if (d < rule.leg[0] || d > rule.leg[1] * longer || stops.some((s) => away(s, site) < APART)) continue;
        const score = worth(world, rule, site, stops, known) + (stops.length ? rule.hold : FIRST) * Math.cos(Math.atan2(site.x - at.x, site.z - at.z) - heading) - (home ? rule.back * away(site, wish) / 1000 : 0) + 0.8 * random(Math.round(site.x), Math.round(site.z), salt);
        if (score > most) [most, best] = [score, site];
      }
      if (best) break;
    }
    if (!best) break;
    heading = Math.atan2(best.x - at.x, best.z - at.z);
    stops.push(best);
    at = best;
  }
  return stops;
}

function worth(world: World, rule: Rule, site: Site, stops: Site[], known: Set<string>): number {
  let score = rule.taste[site.kind] ?? 0.4;
  if (stops.some((s) => s.kind === site.kind)) score -= 2;
  if (known.has(keyOf(site))) score += rule.known;
  const road = world.atlas.nearest(site.x, site.z, site.radius + ASIDE);
  score += !road ? rule.wild : road.lane.dirt ? rule.dirt : rule.paved;
  if (rule.scenery) {
    let top = 0;
    for (let n = 0; n < 8; n++) top = Math.max(top, world.relief(site.x + 650 * Math.cos((n * Math.PI) / 4), site.z + 650 * Math.sin((n * Math.PI) / 4)).height - site.y);
    score += rule.scenery * Math.min(1, top / 60);
  }
  return score;
}

/** The places within `reach`, those behind left out when there is a heading. */
function* around(world: World, at: { x: number; z: number }, reach: number, heading: number | null): Generator<Site> {
  const [i0, j0] = districtOf(at.x - reach, at.z - reach), [i1, j1] = districtOf(at.x + reach, at.z + reach);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = (i + 0.5) * SPACING - at.x, z = (j + 0.5) * SPACING - 512 - at.z, d = Math.hypot(x, z);
    if (d - 0.6 * SPACING > reach || (heading !== null && x * Math.sin(heading) + z * Math.cos(heading) < -0.6 * SPACING)) continue;
    for (const site of world.atlas.places(i, j)) if (rankOf(site.kind)) yield site;
  }
}

/** One district per direction, until there is a place far enough. What was not seen yet comes first. */
function single(world: World, from: Wish, chance: () => number, known: Set<string>): Site[] {
  let spare: Site | null = null, reach = 0;
  for (let n = 0; n < TRIES; n++) {
    const angle = chance() * Math.PI * 2, far = FAR.from + 500 + chance() * (FAR.to - FAR.from - 1000);
    let best: Site | null = null, most = -Infinity;
    for (const site of world.atlas.places(...districtOf(from.x + Math.cos(angle) * far, from.z + Math.sin(angle) * far))) {
      const d = away(site, from);
      if (d > reach && d < FAR.to) [reach, spare] = [d, site];
      const score = rankOf(site.kind) + chance() - (known.has(keyOf(site)) ? 4 : 0);
      if (d >= FAR.from && d <= FAR.to && score > most) [most, best] = [score, site];
    }
    if (best) return [best];
  }
  return spare ? [spare] : [];
}
