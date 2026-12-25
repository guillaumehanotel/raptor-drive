import type { Kind } from './atlas';
import { type Feature } from './features';
import type { Landmark } from './landmarks';
import { random, smoothstep } from './noise';

/**
 * How the drive begins, from generation 4 on. The place is not only the most level one with the best view: each world
 * opens on a scene of its own. Three scenes are looked for in the relief, the others are built where the ground is easy.
 * World coordinates: the truck is at (0, 0), its road goes along +Z.
 */
export type Scenario = 'openRoad' | 'ridge' | 'downhill' | 'canyonExit' | 'arch' | 'ghostTown' | 'buriedRoad' | 'unusual';

/** Weight of each scene. */
export const SCENARIOS: Record<Scenario, number> = { openRoad: 20, ridge: 15, canyonExit: 15, arch: 10, downhill: 10, ghostTown: 10, buriedRoad: 10, unusual: 10 };
/** Those that ask something of the relief, and the least they are worth. */
export const NATURAL = { openRoad: -Infinity, ridge: 0.5, downhill: 0.5 } as const;
export type Natural = keyof typeof NATURAL;
const isNatural = (scenario: Scenario): scenario is Natural => scenario in NATURAL;

export interface Opening {
  scenario: Scenario;
  /** m from the truck, along its road. */
  stop: number;
  place: number;
  /** The first main place, when the scene asks for one. `through`: the road crosses it. */
  kind: Kind | null;
  through: boolean;
  /** m of level road on each side of the truck. */
  level: number;
  /** Stretches of road under the sand: middle and half length, m from the truck. */
  buried: [number, number][];
  /** A great shape around the road. */
  shape: Feature | null;
  /** An arch over the road. */
  arch: Omit<Landmark, 'y'> | null;
  /** The great shape near the start stands to the left of the road. */
  mirror: boolean;
}

/** What one finds nowhere else, in the order of the deserts: Sahara, Mojave, Outback, Atacama, Namib, Arizona. */
const ODDITIES: Kind[][] = [['pyramid', 'crash'], ['boneyard', 'crash'], ['fossil', 'crash'], ['radar', 'crash'], ['ships', 'fossil'], ['boneyard', 'fossil']];

/** Heights around a place that could be the start, m above it. `ahead`: along the road, `aside`: to its right. */
export type Around = (aside: number, ahead: number) => number;

/** How well the relief around a place suits a scene, 0 to 1. */
export const FITS: Record<Exclude<Natural, 'openRoad'>, (at: Around) => number> = {
  // The ground falls away on both sides, and further on ahead.
  ridge: (at) => {
    const side = (way: number) => {
      let below = 0; // of the highest thing on that side
      for (const z of [-60, 60, 200]) below -= Math.max(at(way * 130, z), at(way * 230, z), at(way * 340, z)) / 3;
      return below;
    };
    const lower = Math.min(side(1), side(-1)), front = -Math.max(at(-200, 420), at(200, 420), at(-260, 700), at(260, 700));
    return smoothstep(0, 13, lower) * 0.7 + smoothstep(-6, 16, front) * 0.3;
  },
  // A long way down, gentle enough for a road, that one sees whole.
  downhill: (at) => {
    let fit = smoothstep(12, 38, -at(0, 760)), before = 0;
    for (const z of [90, 180, 300, 450, 620, 760]) {
      const drop = -at(0, z);
      if (drop < before - 2.5) fit -= 0.22; // it goes up again
      fit -= 0.05 * Math.max(0, drop - 0.076 * (z - 30) - 5); // the road would be up in the air
      before = Math.max(before, drop);
    }
    return fit;
  },
};

/** The scene of a world, among those its relief allows. */
export function openingOf(seed: number, desert: number, fits: Record<Natural, number>): Opening {
  const roll = (n: number) => random(n, 11, seed * 1000 + 4000), between = (n: number, low: number, high: number) => low + (high - low) * roll(n);
  const open = (Object.keys(SCENARIOS) as Scenario[]).filter((name) => !isNatural(name) || fits[name] >= NATURAL[name]);
  let left = roll(0) * open.reduce((sum, name) => sum + SCENARIOS[name], 0);
  const scenario = open.find((name) => (left -= SCENARIOS[name]) < 0) ?? 'openRoad';
  // Sometimes the stop first, sometimes the place: nobody knows the way before driving it.
  const first = roll(1) < 0.55;
  const opening: Opening = {
    scenario, kind: null, through: false, level: 150, buried: [], shape: null, arch: null, mirror: roll(2) < 0.5,
    stop: first ? between(3, 300, 560) : between(3, 760, 960), place: first ? between(4, 640, 960) : between(4, 330, 520),
  };
  if (first) opening.place = Math.max(opening.place, opening.stop + 270);
  switch (scenario) {
    case 'openRoad': break;
    case 'ridge': opening.level = 110; break;
    case 'downhill':
      // The place waits at the bottom, in sight all the way down.
      Object.assign(opening, { level: 45, stop: between(3, 380, 520), place: between(4, 780, 960) });
      break;
    case 'canyonExit': {
      const radius = between(5, 300, 345);
      opening.shape = { kind: 'gates', x: 0, z: 215 - radius * 0.6, radius, height: between(6, 58, 88), yaw: Math.PI / 2, seed: Math.floor(roll(7) * 1e6) };
      break;
    }
    case 'arch':
      opening.arch = { kind: 'arch', x: 0, z: between(5, 235, 300), yaw: between(6, -0.22, 0.22), size: between(7, 1.9, 2.3), seed: ringSeed(seed), clear: 0 };
      if (opening.stop < 400) opening.stop += 130;
      opening.place = Math.max(opening.place, 420);
      break;
    case 'ghostTown':
      Object.assign(opening, { kind: 'ruins', through: true, place: between(4, 270, 330), stop: between(3, 640, 900) });
      break;
    case 'buriedRoad': {
      let z = 34;
      for (let n = 0; n < 4; n++) {
        const half = between(10 + n, 34, 78);
        opening.buried.push([z + half, half]);
        z += half * 2 + between(20 + n, 26, 60);
      }
      Object.assign(opening, { stop: between(3, 700, 900), place: between(4, 360, 440) });
      break;
    }
    case 'unusual': {
      const kinds = ODDITIES[desert] ?? ODDITIES[0];
      Object.assign(opening, { kind: kinds[Math.floor(roll(5) * kinds.length)], place: between(4, 60, 190), stop: between(3, 520, 900) });
      break;
    }
    default: scenario satisfies never;
  }
  return opening;
}

/** The first seed of a world that gives a whole ring, wide enough for a truck, and not a fin of rock with a window. */
function ringSeed(seed: number): number {
  for (let k = 0; ; k++) {
    const own = Math.floor(random(k, 12, seed * 1000 + 4000) * 10000), r = (n: number) => random(own, n, 4049);
    if (r(7) < 0.5 && r(150) > 0.35 && r(151) > 0.25 && r(152) < 0.75) return own;
  }
}
