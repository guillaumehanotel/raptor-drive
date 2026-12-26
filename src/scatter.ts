import type { Site } from './atlas';
import { blend } from './biome-map';
import { BIOMES } from './biomes';
import { lerp, perlin, random, smoothstep } from './noise';
import { LEVELS, type Survey } from './survey';
import { groundColor } from './tones';
import { CHUNK, type Place, type World } from './worldgen';

/**
 * What grows and lies where, as a pure function of the seed. Things come together, for a reason: scree that thins out
 * below a cliff, bushes in a row along a dry river, dead trees where a pond was. The great plains stay empty.
 */
export type Kind = 'boulder' | 'tree' | 'bush' | 'branch';

export interface Item {
  prop: string;
  kind: Kind;
  x: number;
  y: number; // known once it is put on the ground
  z: number;
  sink: number; // m, buried part
  yaw: number;
  tilt: number; // rad
  scale: number;
  tint: number; // brightness
  light: [number, number]; // hours between which the sun reaches it, known with the ground too
  ground: number[]; // color of the ground around its foot
  /** Bushes: driven over. Trees and branches: knocked away, no longer drawn here. */
  state: 'standing' | 'flat' | 'gone';
}

export interface Junk {
  prop: 'barrel' | 'tire' | 'jerrycan' | 'crate';
  x: number;
  z: number;
  yaw: number;
  level: number; // stacked on this many of the same
  lying: boolean;
}

const CANDIDATES = 80; // per chunk, most of them give nothing
/** How full the desert is. Emptiness is the point: 1 is already crowded. */
const DENSITY = 0.12;
const MOST = 24; // things in one chunk
const CLUMP = 2.1; // in the middle of a group, against 0.1 between two
const PLANTS = Math.max(1, ...BIOMES.map((biome) => biome.plants));
const CAMPS = 0.015; // share of the chunks where somebody left things
const CLEAR_START = 32; // m
/** Where to look for a cliff: scree thins out with the distance. Metres, then share. */
const SCREE = [[8, 1], [16, 0.62], [28, 0.3], [42, 0.12]] as const;
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7]] as const;

const MARGIN = 6; // points of the coarse ground around the tile, as far as cliffs are looked for
const STEEP = 0.6; // m per m: only rock steeper than that sheds stones
const CLINGING = 0.64; // m per m: nothing holds on steeper ground
const MOJAVE = 1, ARIZONA = 5; // in the order of BIOMES
/** Cactuses, at their thickest: tall ones, then low ones, then Joshua trees. They came with the fifth generation of the world. */
const CACTUS = { tall: 0.3, low: 0.42, joshua: 0.75 };
/** Their models, made in cactus.ts (not read from here: this runs in a worker, which has no use for three.js). */
const SAGUAROS = ['saguaro_a', 'saguaro_b', 'saguaro_c', 'saguaro_d'], BARRELS = ['barrel_a', 'barrel_b'], JOSHUAS = ['joshua_a', 'joshua_b', 'joshua_c', 'joshua_d', 'joshua_e'];

export function scatter(survey: Survey, cx: number, cz: number): Item[] {
  const { world } = survey, seed = world.seed * 1000 + 800, items: Item[] = [];
  const middle = [(cx + 0.5) * CHUNK, (cz + 0.5) * CHUNK] as const;
  const { form } = world.region(...middle).kind;
  // Over a kilometre or two, plains are either dotted or bare. Nothing at all is also a landscape.
  const flat = form === 'plain' || form === 'salt' || form === 'sand';
  const life = flat ? 0.12 + 1.3 * smoothstep(-0.12, 0.3, perlin(middle[0] / 1300, middle[1] / 1300, seed + 5)) : 1;
  const { cell } = LEVELS.at(-1)!, { heights, rock: stone, side } = survey.outline(cx, cz, MARGIN + 1);
  const landmark = world.landmarksNear(cx, cz).find((l) => Math.floor(l.x / CHUNK) === cx && Math.floor(l.z / CHUNK) === cz);
  const steep = (q: number) => Math.max(...[1, -1, side, -side].map((o) => Math.abs(heights[q + o] - heights[q]))) > STEEP * cell;
  /** What is there, unless nothing may stand on it. */
  const free = (x: number, z: number) => {
    if (Math.hypot(x, z) < CLEAR_START || (landmark && Math.hypot(x - landmark.x, z - landmark.z) < 16 * landmark.size)) return null;
    const here = world.place(x, z);
    return here.reserve > 0.01 ? null : here;
  };
  const holds = (x: number, z: number) => Math.hypot(world.place(x + 2, z).height - world.place(x - 2, z).height, world.place(x, z + 2).height - world.place(x, z - 2).height) < 4 * CLINGING;
  // Most candidates give nothing, whatever the ground is like: their draw is beyond all the shares below at their highest.
  const highest = (stone.some((s) => s > 0) ? 2.4 : 0) + 0.054 * Math.max(1, life) + (0.055 * life + 0.16) * CLUMP + (0.36 * life * CLUMP + 0.34) + (0.034 * life + 0.11)
    + (world.gen > 4 ? (CACTUS.tall + CACTUS.low + CACTUS.joshua) * Math.max(1, life) * CLUMP : 0);
  for (let n = 0; n < CANDIDATES && items.length < MOST; n++) {
    let draw = 0;
    const rnd = () => random(cx * 131 + n, cz * 137 + draw, seed + draw++);
    const [u, v] = [rnd() * CHUNK, rnd() * CHUNK];
    if (random(cx * 131 + n, cz * 137 + draw, seed + draw) / DENSITY >= highest * PLANTS) continue;
    const [x, z] = [cx * CHUNK + u, cz * CHUNK + v];
    const here = free(x, z);
    if (!here) continue;

    const { rock, salt, gravel } = here, i = Math.round(u / cell) + MARGIN + 1, j = Math.round(v / cell) + MARGIN + 1, k = j * side + i;
    let cliff = 0, rim = 0; // rock close by, and mean height 34 m around
    for (const [dx, dz] of AROUND) {
      for (const [far, share] of SCREE) {
        const q = k + Math.round((dz * far) / cell) * side + Math.round((dx * far) / cell);
        // Only steep rock sheds stones, and only downhill.
        if (share * stone[q] > cliff && heights[q] > heights[k] && steep(q)) cliff = share * stone[q];
      }
      rim += heights[k + Math.round((dz * 34) / cell) * side + Math.round((dx * 34) / cell)] / AROUND.length;
    }
    const bed = here.trail;
    // Where water last stood: a hollow, or the shore of a dry lake.
    const hollow = Math.max(smoothstep(0.5, 2.2, rim - heights[k]), smoothstep(0.02, 0.12, salt) * smoothstep(0.5, 0.25, salt));
    // Small groups with wide empty stretches in between, rather than an even sprinkle.
    const clump = CLUMP - 2 + 2 * smoothstep(0.05, 0.45, perlin(x / 85, z / 85, seed));
    const shares = world.biomesAt(x, z);
    const bare = (1 - 0.97 * smoothstep(0.1, 0.4, salt)) * blend(shares, (biome) => biome.plants);
    // River beds are the roads of this desert: no boulder in the middle.
    const boulder = (2.4 * cliff * (1 - rock * 0.7) + (0.05 * gravel + 0.004) * life) * (1 - 0.92 * smoothstep(0.2, 0.6, bed)) * bare;
    const tree = (0.05 * gravel * life + 0.16 * bed + 0.005 * life) * clump * (1 - rock) * bare;
    // Bushes hold the banks and leave the bed free.
    const bank = smoothstep(0.08, 0.3, bed) * smoothstep(0.85, 0.5, bed);
    const bush = ((0.26 * gravel + 0.02 + 0.08 * rock) * life * clump + 0.34 * bank) * bare;
    const dead = ((0.012 + 0.022 * gravel) * life + 0.11 * hollow) * lerp(1, 0.5, rock) * (salt > 0.6 ? 0.3 : 1);
    // Cactuses: tall ones stand in loose stands on the stony ground of Arizona, at the foot of its cliffs above all;
    // barrels dot it, and the Mojave. None on the sand, on salt or in a river bed.
    // Joshua trees are the Mojave: open woods of them on its stony flats, thinner and thinner toward the sand.
    let tall = 0, low = 0, yucca = 0;
    if (world.gen > 4 && shares[ARIZONA] + shares[MOJAVE] > 0.02) {
      const open = (1 - smoothstep(0.1, 0.4, salt)) * (1 - 0.9 * smoothstep(0.2, 0.6, bed)), stand = 0.05 + smoothstep(-0.1, 0.4, perlin(x / 240, z / 240, seed + 7));
      tall = CACTUS.tall * shares[ARIZONA] * (0.16 + 0.84 * smoothstep(0.05, 0.6, gravel)) * life * stand * (1 - rock) * open;
      low = CACTUS.low * (shares[ARIZONA] + 0.7 * shares[MOJAVE]) * (0.14 + 0.6 * gravel + 0.26 * rock) * life * clump * open / CLUMP;
      if (shares[MOJAVE] > 0.02) yucca = CACTUS.joshua * shares[MOJAVE] * (0.12 + 0.88 * smoothstep(0.03, 0.45, gravel)) * life * (0.04 + smoothstep(-0.15, 0.35, perlin(x / 310, z / 310, seed + 9))) * (1 - rock) * open;
    }

    let roll = rnd() / DENSITY;
    const item = (kind: Kind, prop: string, scale: number, tilt: number, sink: number, tint = 0.85 + 0.3 * rnd(), at = { x, z }, ground: Place = here): void => {
      const yaw = rnd() * Math.PI * 2, lean = (rnd() - 0.5) * 2 * tilt;
      if (holds(at.x, at.z)) items.push({ kind, prop, scale, ...at, y: 0, sink, yaw, tilt: lean, tint, light: [0, 24], ground: groundColor(ground.rock, ground.salt, ground.gravel, ground.heat, world.biomesAt(at.x, at.z)), state: 'standing' });
    };
    /** More of the same nearby, inside this tile only. */
    const beside = (dx: number, dz: number, place: (at: { x: number; z: number }, ground: Place) => void) => {
      if (u + dx < 0 || v + dz < 0 || u + dx > CHUNK || v + dz > CHUNK || items.length >= MOST) return;
      const ground = free(x + dx, z + dz);
      if (ground) place({ x: x + dx, z: z + dz }, ground);
    };
    if ((roll -= boulder) < 0) {
      // Many stones, few giants.
      const size = 0.35 + 2.5 * rnd() ** 3.2 * (cliff > 0.3 ? 1 : 0.7);
      const prop = `boulder_${2 + Math.floor(rnd() * 5)}`;
      const small = prop === 'boulder_5' || prop === 'boulder_6' ? 2 : 1;
      if (items.some((o) => o.kind === 'boulder' && Math.hypot(o.x - x, o.z - z) < (o.scale + size) * 1.3)) continue;
      item('boulder', prop, size * small, 0.16, 0.16 * size);
      // A big one has lost some pieces.
      if (cliff > 0.25 && size > 0.6) for (let m = 0; m < 3; m++) {
        const turn = rnd() * Math.PI * 2, r = size * 1.6 + rnd() * 5, piece = size * (0.2 + 0.2 * rnd());
        beside(Math.cos(turn) * r, Math.sin(turn) * r, (at, ground) => item('boulder', `boulder_${2 + Math.floor(rnd() * 3)}`, piece, 0.3, 0.2 * piece, undefined, at, ground));
      }
    } else if ((roll -= tree) < 0) {
      if (rnd() < 0.25 + 0.6 * bed) item('tree', rnd() < 0.5 ? 'searsia_a' : 'searsia_b', 1.5 + rnd() * 1.1, 0.05, 0.05);
      else item('tree', rnd() < 0.6 ? 'quiver_a' : 'quiver_b', 1.6 + rnd() * 1.3, 0.07, 0.1);
    } else if ((roll -= bush) < 0) {
      item('bush', rnd() < 0.5 ? 'bush_a' : 'bush_b', 1.3 + rnd() * 1.5, 0.12, 0.03, 1.5 + 0.8 * rnd());
      // Along a river, the others follow the bank.
      if (bank > 0.4) {
        const gx = world.place(x + 2, z).trail - world.place(x - 2, z).trail, gz = world.place(x, z + 2).trail - world.place(x, z - 2).trail, slope = Math.hypot(gx, gz);
        if (slope > 1e-4) for (const way of [-1, 1]) {
          const r = way * (5 + rnd() * 5), off = rnd() * 2 - 1;
          beside((-gz * r + gx * off) / slope, (gx * r + gz * off) / slope,
            (at, ground) => item('bush', rnd() < 0.5 ? 'bush_a' : 'bush_b', 1 + rnd() * 1.4, 0.12, 0.03, 1.5 + 0.8 * rnd(), at, ground));
        }
      }
    } else if ((roll -= dead) < 0) {
      if (rnd() < 0.45 + 0.35 * hollow) {
        item('tree', 'dead_trunk', 1.2 + rnd() * 1.1, 0.14, 0.1);
        if (hollow > 0.5) {
          const turn = rnd() * Math.PI * 2, r = 3 + rnd() * 6;
          beside(Math.cos(turn) * r, Math.sin(turn) * r, (at, ground) => item('branch', 'dead_branch', 1.6 + rnd() * 1.6, 0.5, 0.05, undefined, at, ground));
        }
      }
      else item('branch', 'dead_branch', 1.8 + rnd() * 2, 0.5, 0.05);
    } else if ((roll -= tall) < 0) {
      // Old ones have arms, young ones are a single column: most are neither very old nor very young.
      const age = rnd();
      item('tree', SAGUAROS[age < 0.22 ? 1 : age < 0.5 ? 3 : age < 0.8 ? 0 : 2], 2.3 + 1.5 * rnd(), 0.035, 0.05, 0.9 + 0.2 * rnd());
    } else if ((roll -= low) < 0) {
      item('bush', BARRELS[rnd() < 0.6 ? 0 : 1], 0.9 + 1.1 * rnd(), 0.08, 0.02, 0.9 + 0.2 * rnd());
    } else if ((roll -= yucca) < 0) {
      // A wood has trees of every age: a few old ones with many heads, more that have forked once or twice, and young spikes.
      const age = rnd();
      item('tree', JOSHUAS[age < 0.14 ? 0 : age < 0.4 ? 1 : age < 0.64 ? 2 : age < 0.84 ? 3 : 4], 2.4 + 1.4 * rnd(), 0.05, 0.04, 0.9 + 0.2 * rnd());
    }
  }
  // Water: a ring of trees and bushes, on ground kept clear of everything else.
  for (const pond of world.atlas.around(cx, cz)) {
    if (pond.kind !== 'oasis') continue;
    for (let n = 0; n < 58; n++) {
      const rnd = (k: number) => random(n, k, pond.seed + 4000), a = rnd(0) * Math.PI * 2;
      // The tents are on this side, the way in on the other one.
      const side = Math.cos(a - pond.yaw), r = 37.5 + 17 * rnd(1) ** 1.6;
      if (side < -0.93 || (side > 0.9 && r > 40)) continue;
      const [x, z] = [pond.x + Math.cos(a) * r, pond.z - Math.sin(a) * r];
      if (x <= cx * CHUNK || z <= cz * CHUNK || x >= (cx + 1) * CHUNK || z >= (cz + 1) * CHUNK) continue;
      const tree = rnd(2) < 0.42, { rock, salt, gravel, heat } = world.place(x, z);
      items.push({
        kind: tree ? 'tree' : 'bush', prop: tree ? rnd(3) < 0.5 ? 'searsia_a' : 'searsia_b' : rnd(3) < 0.5 ? 'bush_a' : 'bush_b',
        scale: tree ? 2.2 + 1.7 * rnd(4) : 1.4 + 1.6 * rnd(4), x, z, y: 0, sink: 0.06, yaw: rnd(5) * 6.28, tilt: 0.05 * (rnd(6) - 0.5),
        tint: tree ? 0.95 + 0.35 * rnd(7) : 1.4 + 0.6 * rnd(7), light: [0, 24], ground: groundColor(rock, salt, gravel, heat, world.biomesAt(x, z)), state: 'standing',
      });
    }
  }
  return items;
}

/** A few places where somebody left things behind, off the steep ground. */
export function abandoned(world: World, cx: number, cz: number, sites: Site[]): Junk[] {
  let draw = 0;
  const rnd = () => random(cx * 31 + draw, cz * 37, world.seed * 1000 + 900 + draw++);
  // Whoever left a wreck by the road left the rest too: a wheel, a can, what fell off the bed.
  const wreck = sites.find((site) => site.kind === 'wreck');
  if (wreck) {
    const things: Junk[] = [];
    for (const prop of ['tire', 'jerrycan', rnd() < 0.5 ? 'crate' : 'barrel', 'tire'] as const) {
      const turn = rnd() * Math.PI * 2, r = 3.6 + rnd() * 3.4;
      const [x, z] = [wreck.x + Math.cos(turn) * r, wreck.z + Math.sin(turn) * r];
      const inside = x > cx * CHUNK && z > cz * CHUNK && x < (cx + 1) * CHUNK && z < (cz + 1) * CHUNK;
      if (rnd() < 0.75 && inside) things.push({ prop, x, z, yaw: rnd() * 6.28, level: 0, lying: prop === 'barrel' });
    }
    return things;
  }
  if (rnd() > CAMPS) return [];
  const [x, z] = [(cx + 0.2 + 0.6 * rnd()) * CHUNK, (cz + 0.2 + 0.6 * rnd()) * CHUNK];
  const here = world.place(x, z), slope = Math.hypot(world.place(x + 2, z).height - here.height, world.place(x, z + 2).height - here.height) / 2;
  if (here.reserve > 0.01 || Math.hypot(x, z) < 90 || slope > 0.33 || here.rock > 0.3) return [];
  const junk: Junk[] = [];
  const props = ['barrel', 'barrel', 'crate', 'tire', 'jerrycan'] as const;
  const spots = 4 + Math.floor(rnd() * 4);
  for (let n = 0; n < spots; n++) {
    const angle = (n / spots) * Math.PI * 2 + rnd();
    const r = 1.8 + rnd() * 3;
    const prop = props[Math.floor(rnd() * props.length)];
    const stack = prop === 'tire' ? 1 + Math.floor(rnd() * 4) : prop === 'crate' && rnd() < 0.4 ? 2 : 1;
    const base = { prop, x: x + Math.cos(angle) * r, z: z + Math.sin(angle) * r, yaw: rnd() * 6.28, lying: prop === 'barrel' && rnd() < 0.25 };
    for (let level = 0; level < stack; level++) junk.push({ ...base, level });
  }
  return junk;
}
