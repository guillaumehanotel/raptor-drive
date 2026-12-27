import type { Site } from './atlas';
import { blend } from './biome-map';
import { BIOMES } from './biomes';
import { lerp, perlin, random, smoothstep } from './noise';
import { LEVELS, type Survey } from './survey';
import { SPAN } from './tableaux';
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
export const MOST = 24; // isolated things in one chunk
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
const SAHARA = 0, MOJAVE = 1, OUTBACK = 2, ATACAMA = 3, NAMIB = 4, ARIZONA = 5; // in the order of BIOMES
/** Things that gather, from the fifth generation on: as many more in a chunk, where a group stands. */
const FALLEN = 8; // places looked at in each tile for the rubble of a wall
export const GATHERED = 64;
const GROVE = 176; // m, at most one grove in each cell
/** How many of the cells hold a grove, at their most, desert by desert. */
const GROVES = [0.3, 0.62, 0.7, 0.07, 0.2, 0.55];
const TUFAS = ['tufa_a', 'tufa_b', 'tufa_c'], MOUNDS = ['mound_a', 'mound_b', 'mound_c'], SPINIFEX = ['spinifex_a', 'spinifex_b'], BIG_STONES = ['boulder_3', 'boulder_4', 'boulder_4', 'boulder_2'];
/** Cactuses, at their thickest: tall ones, then low ones, then Joshua trees. They came with the fifth generation of the world. */
const CACTUS = { tall: 0.3, low: 0.42, joshua: 0.75 };
/** Their models, made in cactus.ts (not read from here: this runs in a worker, which has no use for three.js). */
const SAGUAROS = ['saguaro_a', 'saguaro_b', 'saguaro_c', 'saguaro_d'], BARRELS = ['barrel_a', 'barrel_b'], JOSHUAS = ['joshua_a', 'joshua_b', 'joshua_c', 'joshua_d', 'joshua_e'], SNAGS = ['snag_a', 'snag_b', 'snag_c'];
const WOOD = { share: 0.42, least: 70, most: 190, room: 95 }; // of the groves of the Mojave and of Arizona; m across; m² for each thing in it
const VLEI = 78; // how many trees a cell of white pan would hold in the Namib, were it all clay: a dead forest

export function scatter(survey: Survey, cx: number, cz: number): Item[] {
  const { world } = survey, seed = world.seed * 1000 + 800, items: Item[] = [];
  const middle = [(cx + 0.5) * CHUNK, (cz + 0.5) * CHUNK] as const;
  const { form } = world.region(...middle).kind;
  // Over a kilometre or two, plains are either dotted or bare. Nothing at all is also a landscape.
  const flat = form === 'plain' || form === 'salt' || form === 'sand';
  const life = flat ? 0.12 + 1.3 * smoothstep(-0.12, 0.3, perlin(middle[0] / 1300, middle[1] / 1300, seed + 5)) : 1;
  const { cell } = LEVELS.at(-1)!, { heights, rock: stone, side } = survey.outline(cx, cz, MARGIN + 1);
  const marks = world.landmarksNear(cx, cz);
  const landmark = marks.find((l) => Math.floor(l.x / CHUNK) === cx && Math.floor(l.z / CHUNK) === cz);
  const read = world.gen > 4 ? (x: number, z: number) => survey.seedbed(x, z) : (x: number, z: number) => world.place(x, z);
  const steep = (q: number) => Math.max(...[1, -1, side, -side].map((o) => Math.abs(heights[q + o] - heights[q]))) > STEEP * cell;
  /** What is there, unless nothing may stand on it. */
  const free = (x: number, z: number) => {
    if (Math.hypot(x, z) < CLEAR_START || (landmark && Math.hypot(x - landmark.x, z - landmark.z) < 16 * landmark.size)) return null;
    if (world.gen > 4) for (const l of marks) {
      if (l !== landmark && (x - l.x) ** 2 + (z - l.z) ** 2 < (12 * l.size) ** 2) return null;
    }
    const here = read(x, z);
    // (Nothing grows nor lies in the brine of a lagoon.)
    return here.reserve > 0.01 || (here.mud > 0.04 && here.salt > 0.5) ? null : here;
  };
  const holds = (x: number, z: number) => {
    if (world.gen > 4) {
      const i = Math.floor((x - cx * CHUNK) / cell), j = Math.floor((z - cz * CHUNK) / cell);
      const k = (j + MARGIN + 1) * side + i + MARGIN + 1;
      const low = Math.min(heights[k], heights[k + 1], heights[k + side], heights[k + side + 1]);
      const high = Math.max(heights[k], heights[k + 1], heights[k + side], heights[k + side + 1]);
      if (high - low < cell * 0.29) return true;
      if (high - low > cell * 1.4) return false;
    }
    return Math.hypot(world.place(x + 2, z).height - world.place(x - 2, z).height, world.place(x, z + 2).height - world.place(x, z - 2).height) < 4 * CLINGING;
  };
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
      if (holds(at.x, at.z)) items.push({ kind, prop, scale, ...at, y: 0, sink, yaw, tilt: lean, tint, light: [0, 24], ground: groundColor(ground.rock, ground.salt, ground.gravel, ground.heat, world.biomesAt(at.x, at.z), world.gen < 5), state: 'standing' });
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
        const gx = read(x + 2, z).trail - read(x - 2, z).trail, gz = read(x, z + 2).trail - read(x, z - 2).trail, slope = Math.hypot(gx, gz);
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
  if (world.gen > 4) gather(world, cx, cz, items, free, holds, read);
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
        tint: tree ? 0.95 + 0.35 * rnd(7) : 1.4 + 0.6 * rnd(7), light: [0, 24], ground: groundColor(rock, salt, gravel, heat, world.biomesAt(x, z), world.gen < 5), state: 'standing',
      });
    }
  }
  return items;
}

/**
 * What gathers, and why. Stones fallen from each rock of middle size lie at its foot, half buried, with what grows in
 * its shelter; and groves stand where the ground lets them, each desert its own: Joshua trees, tall cactuses, termite
 * mounds in the spinifex, dead trees on a pan. More of them beside the roads: that is where they are seen from.
 * A group is drawn from its own seed, and each chunk lays the part of it that stands on its ground.
 */
function gather(world: World, cx: number, cz: number, items: Item[], free: (x: number, z: number) => Place | null, holds: (x: number, z: number) => boolean, read: (x: number, z: number) => Place): void {
  const seed = world.seed * 1000 + 830, [x0, z0] = [cx * CHUNK, cz * CHUNK], most = items.length + GATHERED;
  const lay = (kind: Kind, prop: string, x: number, z: number, scale: number, tilt: number, sink: number, tint: number, yaw: number, lean: number): void => {
    if (items.length >= most || x <= x0 || z <= z0 || x >= x0 + CHUNK || z >= z0 + CHUNK) return;
    const ground = free(x, z);
    // (Nothing on a road, nor on its verge: `free` keeps the road itself clear.)
    if (!ground || (ground.away ?? 99) < 4 + 0.6 * scale || !holds(x, z)) return;
    if (kind !== 'bush' && items.some((o) => o.kind !== 'bush' && Math.hypot(o.x - x, o.z - z) < 1.2 + 0.5 * (o.scale + scale))) return;
    items.push({ kind, prop, scale, x, z, y: 0, sink, yaw, tilt: lean * tilt, tint, light: [0, 24], ground: groundColor(ground.rock, ground.salt, ground.gravel, ground.heat, world.biomesAt(x, z)), state: 'standing' });
  };
  const desertAt = (x: number, z: number): number => { const shares = world.biomesAt(x, z); let best = 0; for (let n = 1; n < shares.length; n++) if (shares[n] > shares[best]) best = n; return best; };

  // The old inhabitants planted beside water. The broken posts still follow its shore, the trees
  // have died in groups and the thistles lean towards the last water at the bottom of a sink.
  const tableau = world.tableaux!.inCell(Math.floor(x0 / SPAN), Math.floor(z0 / SPAN));
  if (tableau && (tableau.kind === 'oasis' || tableau.kind === 'sink')) {
    const t = tableau, dry = t.kind === 'oasis', reach = t.radius * 0.8;
    if (Math.abs(t.x - x0 - 64) < reach + 64 && Math.abs(t.z - z0 - 64) < reach + 64) {
      for (let k = 0; k < (dry ? 92 : 108); k++) {
        const dice = (n: number) => random(k, n, t.seed), post = dry && k < 18;
        const angle = post ? 0.4 + k * 0.29 : 6.28 * (Math.floor(k / 9) * 0.382 + 0.09 * dice(1));
        if (post && (k === 3 || k === 4 || k === 13)) continue;
        const radius = t.radius * (post ? 0.59 : dry ? 0.43 + 0.27 * dice(2) : 0.13 + 0.59 * dice(2));
        const u = radius * Math.cos(angle), v = radius * Math.sin(angle) / (dry ? 1.42 : 1);
        const x = t.x + u * t.sin + v * t.cos, z = t.z + u * t.cos - v * t.sin;
        const yaw = Math.atan2(t.x - x, t.z - z), lean = dice(3) * 2 - 1;
        if (post) {
          const broken = dice(4) < 0.45, scale = broken ? 3.8 : 6.6;
          lay('boulder', broken ? 'irrigation_b' : 'irrigation_a', x, z, scale, 0.12, scale * 0.04, 0.96, yaw, lean);
        } else if (dry || dice(5) < 0.25) {
          lay('tree', SNAGS[Math.floor(dice(6) * 3)], x, z, 2.8 + 4.1 * dice(7), 0.17, 0.18, 0.47 + 0.2 * dice(8), yaw, lean);
        } else {
          const scale = 1.7 + 4.6 * dice(7) ** 2;
          lay('tree', dice(6) < 0.5 ? 'blight_a' : 'blight_b', x, z, scale, 0.18, 0.04 * scale, 0.96, yaw, lean);
        }
      }
    }
  }

  // At the foot of the rocks.
  const reach = 90;
  for (const rock of world.rocksIn(x0 - reach, z0 - reach, x0 + CHUNK + reach, z0 + CHUNK + reach)) {
    const r = (n: number) => random(rock.seed, n, seed), desert = desertAt(rock.x, rock.z), size = Math.min(1.5, Math.max(0.6, rock.radius / 18));
    const around = (far: number, angle: number): [number, number] => {
      // The foot of the rock is as long as it is, along its grain.
      const u = Math.cos(angle) * far * rock.long, v = Math.sin(angle) * far;
      return [rock.x + u * rock.cos - v * rock.sin, rock.z + u * rock.sin + v * rock.cos];
    };
    // Fallen blocks: most against the foot, a few rolled further, the largest as tall as the truck twice over.
    const blocks = Math.round((rock.stone === 'pile' ? 7 + 8 * r(1) : rock.stone === 'tower' ? 5 + 7 * r(1) : 2 + 4 * r(1)) * size);
    for (let k = 0; k < blocks; k++) {
      const scale = (0.45 + 1.9 * r(10 + k) ** 2.2) * size, [x, z] = around(rock.radius * (1.02 + 0.85 * r(30 + k) ** 1.8) + scale, r(50 + k) * Math.PI * 2);
      lay('boulder', BIG_STONES[Math.floor(r(70 + k) * BIG_STONES.length)], x, z, scale, 0.22, 0.42 * scale, 0.85 + 0.3 * r(90 + k), r(110 + k) * 6.28, r(130 + k) * 2 - 1);
    }
    // In its shelter, on the side away from the wind and from the afternoon sun: a few, never a ring.
    const side = r(2) * Math.PI * 2, plants = Math.round([3, 7, 9, 1, 2, 6][desert] * (0.5 + r(3)) * size);
    for (let k = 0; k < plants; k++) {
      const [x, z] = around(rock.radius * (1.25 + 1.3 * r(150 + k)) + 3, side + (r(170 + k) - 0.5) * 2.6), pick = r(190 + k), grown = r(210 + k), yaw = r(230 + k) * 6.28, lean = r(250 + k) * 2 - 1;
      if (desert === ARIZONA) {
        if (pick < 0.3) lay('tree', SAGUAROS[Math.floor(grown * 4)], x, z, 2.5 + 2 * grown, 0.035, 0.05, 0.9 + 0.2 * grown, yaw, lean);
        else if (pick < 0.6) lay('bush', BARRELS[grown < 0.6 ? 0 : 1], x, z, 1 + 1.2 * grown, 0.08, 0.02, 0.9 + 0.2 * grown, yaw, lean);
        else lay('bush', grown < 0.5 ? 'bush_a' : 'bush_b', x, z, 1.6 + 2 * grown, 0.12, 0.03, 1.5 + 0.8 * grown, yaw, lean);
      } else if (desert === MOJAVE) {
        if (pick < 0.42) lay('tree', JOSHUAS[Math.floor(grown * 5)], x, z, 2.6 + 1.8 * grown, 0.05, 0.04, 0.9 + 0.2 * grown, yaw, lean);
        else if (pick < 0.55) lay('bush', BARRELS[0], x, z, 1 + grown, 0.08, 0.02, 0.9 + 0.2 * grown, yaw, lean);
        else lay('bush', grown < 0.5 ? 'bush_a' : 'bush_b', x, z, 1.8 + 2.2 * grown, 0.12, 0.03, 1.5 + 0.8 * grown, yaw, lean);
      } else if (desert === OUTBACK) {
        if (pick < 0.2) lay('boulder', MOUNDS[Math.floor(grown * 3)], x, z, 1.4 + 2.6 * grown ** 2, 0.05, 0.05, 0.9 + 0.2 * grown, yaw, lean);
        else lay('bush', SPINIFEX[grown < 0.6 ? 0 : 1], x, z, 0.9 + 1.5 * grown, 0.1, 0.02, 0.9 + 0.25 * grown, yaw, lean);
      } else lay('bush', grown < 0.5 ? 'bush_a' : 'bush_b', x, z, 1.4 + 1.8 * grown, 0.12, 0.03, 1.5 + 0.8 * grown, yaw, lean);
    }
  }

  // At the foot of the walls, on the slope of rubble: what fell from them, the largest as tall as the truck.
  for (let k = 0; k < FALLEN; k++) {
    const r = (n: number) => random(cx * 53 + k, cz * 29 + n, seed + 300), x = x0 + r(0) * CHUNK, z = z0 + r(1) * CHUNK, ground = free(x, z);
    if (!ground || ground.gravel < 0.6 || ground.rock > 0.35 || ground.salt > 0.2) continue;
    // (Gravel alone is a plain: rubble lies on a slope.)
    const steep = Math.max(Math.abs(read(x + 5, z).height - ground.height), Math.abs(read(x, z + 5).height - ground.height));
    if (steep < 1.4) continue;
    // (Only blocks worth seeing from the road: the small stones are the business of the cover of the ground.)
    const scale = 1 + 2.4 * r(2) ** 2;
    lay('boulder', BIG_STONES[Math.floor(r(3) * BIG_STONES.length)], x, z, scale, 0.25, 0.4 * scale, 0.85 + 0.3 * r(4), r(5) * 6.28, r(6) * 2 - 1);
  }

  // Ribbons of trees that stop where the channel widens. Keep the ford and the floor free.
  const desert = desertAt(x0 + 64, z0 + 64);
  if (desert !== ATACAMA && perlin(x0 / 590, z0 / 590, seed + 301) > -0.02) for (let k = 0; k < 21; k++) {
    const r = (n: number) => random(cx * 23 + k, cz, seed + 302 + n);
    const x = x0 + r(0) * CHUNK, z = z0 + r(1) * CHUNK, bank = read(x, z);
    if (bank.trail < 0.14 || bank.trail > 0.48 || bank.rock > 0.35 || bank.salt > 0.35) continue;
    const dry = desert === NAMIB || desert === SAHARA || r(4) < 0.36;
    const species = dry ? SNAGS[Math.floor(3 * r(5))] : desert === MOJAVE ? 'joshua_b' : 'searsia_b';
    lay('tree', species, x, z, 2.2 + 2.7 * r(2), 0.08, 0.12, dry ? 0.68 : 1, r(3) * 6.28, 2 * r(6) - 1);
  }

  // Beside the roads, what one drives past: every few hundred metres a group close to the verge, tall enough to be seen
  // coming from far. A desert is told by what stands along its roads.
  for (const road of world.atlas.paved(x0 - 60, z0 - 60, x0 + CHUNK + 60, z0 + CHUNK + 60)) {
    const r = (n: number) => random(Math.round(road.x * 3) + n, Math.round(road.z * 3), seed + 80 + n), long = Math.hypot(road.dx, road.dz) || 1;
    const lush = 0.3 + 1.5 * smoothstep(-0.2, 0.35, perlin(road.x / 800, road.z / 800, seed + 5));
    if (r(0) > (long / 230) * lush) continue;
    const way = r(1) < 0.5 ? 1 : -1, off = road.width + 13 + 40 * r(2) ** 2, x = road.x + (road.dz / long) * way * off, z = road.z - (road.dx / long) * way * off;
    if (Math.hypot(x, z) < 90) continue;
    const desert = desertAt(x, z), wide = 8 + 13 * r(3), tall = 3 + Math.floor(r(4) * 5), low = 5 + Math.floor(r(5) * 9);
    for (let k = 0; k < tall + low; k++) {
      const big = k < tall, angle = r(10 + k) * Math.PI * 2, out = wide * (big ? 0.75 : 1.2) * r(30 + k) ** 0.7;
      const [px, pz] = [x + Math.cos(angle) * out, z + Math.sin(angle) * out], pick = r(50 + k), grown = r(70 + k), yaw = r(90 + k) * 6.28, lean = r(110 + k) * 2 - 1;
      const stone = () => lay('boulder', BIG_STONES[Math.floor(pick * 4)], px, pz, big ? 1.1 + 1.7 * grown ** 1.6 : 0.4 + 0.7 * grown, 0.2, 0.4 * (big ? 1.1 + 1.7 * grown ** 1.6 : 0.4 + 0.7 * grown), 0.85 + 0.3 * grown, yaw, lean);
      const bush = (least: number) => lay('bush', grown < 0.5 ? 'bush_a' : 'bush_b', px, pz, least + 2 * grown, 0.12, 0.03, 1.5 + 0.8 * grown, yaw, lean);
      if (desert === ARIZONA) {
        if (!big) pick < 0.4 ? lay('bush', BARRELS[grown < 0.6 ? 0 : 1], px, pz, 1.1 + 1.3 * grown, 0.08, 0.02, 0.9 + 0.2 * grown, yaw, lean) : bush(1.8);
        else if (pick < 0.62) lay('tree', SAGUAROS[grown < 0.3 ? 0 : grown < 0.75 ? 2 : 3], px, pz, 3.4 + 2.4 * grown, 0.03, 0.05, 0.9 + 0.2 * grown, yaw, lean);
        else stone();
      } else if (desert === MOJAVE) {
        if (!big) pick < 0.2 ? lay('bush', BARRELS[0], px, pz, 1 + grown, 0.08, 0.02, 0.9 + 0.2 * grown, yaw, lean) : bush(2);
        else if (pick < 0.55) lay('tree', JOSHUAS[grown < 0.5 ? 0 : grown < 0.8 ? 1 : 2], px, pz, 3.3 + 1.9 * grown, 0.05, 0.04, 0.9 + 0.2 * grown, yaw, lean);
        else stone();
      } else if (desert === OUTBACK) {
        if (!big) lay('bush', SPINIFEX[grown < 0.6 ? 0 : 1], px, pz, 1.1 + 1.7 * grown, 0.1, 0.02, 0.9 + 0.25 * grown, yaw, lean);
        else if (pick < 0.72) lay('boulder', MOUNDS[Math.floor(grown * 2.99)], px, pz, 3 + 4.6 * r(130 + k) ** 1.5, 0.05, 0.05, 0.9 + 0.2 * grown, yaw, lean);
        else if (pick < 0.86) lay('tree', SNAGS[Math.floor(grown * 2.99)], px, pz, 2.2 + 1.8 * grown, 0.08, 0.1, 0.8 + 0.3 * grown, yaw, lean);
        else stone();
      } else if (desert === SAHARA) {
        if (!big) bush(1.6);
        else if (pick < 0.5) lay('tree', grown < 0.5 ? 'searsia_a' : 'searsia_b', px, pz, 2.9 + 1.7 * grown, 0.05, 0.05, 0.85 + 0.3 * grown, yaw, lean);
        else stone();
      } else if (desert === NAMIB) {
        if (!big) { if (pick < 0.6) bush(1.4); }
        else if (pick < 0.45) lay('tree', grown < 0.6 ? 'quiver_a' : 'quiver_b', px, pz, 2.5 + 1.5 * grown, 0.07, 0.1, 0.85 + 0.3 * grown, yaw, lean);
        else if (pick < 0.7) lay('tree', SNAGS[Math.floor(grown * 2.99)], px, pz, 2.4 + 2 * grown, 0.08, 0.12, 0.45 + 0.2 * grown, yaw, lean);
        else stone();
      } else if (big || pick < 0.3) stone();
    }
  }

  // The dead forests of the Namib: on the white pans between the dunes, the trees that died when the river stopped
  // coming. Black, by the dozen, each of them on the clay. Whole pans have them, others none.
  for (let b = Math.floor(z0 / GROVE); b <= Math.floor((z0 + CHUNK) / GROVE); b++) for (let a = Math.floor(x0 / GROVE); a <= Math.floor((x0 + CHUNK) / GROVE); a++) {
    if (desertAt((a + 0.5) * GROVE, (b + 0.5) * GROVE) !== NAMIB) continue;
    for (let k = 0; k < VLEI; k++) {
      const g = (n: number) => random(a * 41 + k, b * 43 + n, seed + 90 + n), px = (a + g(1)) * GROVE, pz = (b + g(2)) * GROVE;
      if (px <= x0 || pz <= z0 || px >= x0 + CHUNK || pz >= z0 + CHUNK) continue;
      const thick = smoothstep(-0.25, 0.15, perlin(px / 420, pz / 420, seed + 5));
      if (g(3) > thick || (free(px, pz)?.salt ?? 0) < 0.6) continue;
      const grown = g(4);
      lay('tree', g(5) < 0.05 ? 'snag_d' : SNAGS[Math.floor(g(6) * 2.99)], px, pz, 2.6 + 3.6 * grown * grown, 0.08, 0.12, 0.34 + 0.14 * grown, g(7) * 6.28, g(8) * 2 - 1);
    }
  }

  // The concretions of the salars of the Atacama: towers of salt and lime where springs came up under the old lake,
  // by fields of a few dozen, the tall ones in the middle. Whole districts have them, others none; a road finds more.
  for (let b = Math.floor((z0 - 80) / GROVE); b <= Math.floor((z0 + CHUNK + 80) / GROVE); b++) for (let a = Math.floor((x0 - 80) / GROVE); a <= Math.floor((x0 + CHUNK + 80) / GROVE); a++) {
    const r = (n: number) => random(a * 17 + n, b * 19 + n, seed + 120 + n), x = (a + 0.15 + 0.7 * r(1)) * GROVE, z = (b + 0.15 + 0.7 * r(2)) * GROVE, wide = 18 + 50 * r(3) ** 1.5;
    if (x + wide < x0 || z + wide < z0 || x - wide > x0 + CHUNK || z - wide > z0 + CHUNK || desertAt(x, z) !== ATACAMA) continue;
    const here = world.place(x, z);
    if (here.salt < 0.6 || here.reserve > 0.01 || world.featureAt(x, z)) continue; // (the white cap of a volcano is not a pan)
    const district = smoothstep(-0.1, 0.3, perlin(x / 700, z / 700, seed + 7)), road = smoothstep(260, 90, here.away ?? Infinity);
    if (r(4) > 0.6 * district + 0.35 * road) continue;
    for (let k = 0, count = Math.round((7 + 26 * r(5)) * (wide / 40)); k < count; k++) {
      const g = (n: number) => random(a * 47 + k, b * 53 + n, seed + 130 + n), angle = g(1) * Math.PI * 2, out = wide * g(2) ** 1.3, core = 1 - out / wide;
      // (One in twenty-five is a colossus: a tower as high as a house of several floors, seen from the road.)
      const tall = g(7) < 0.04, scale = tall ? 11 + 12 * g(4) : 1.4 + 8 * g(4) ** 2 * (0.35 + core);
      const prop = tall ? 'tufa_d' : r(6) < 0.32 && g(8) < 0.65 ? 'crystal_a' : TUFAS[Math.floor(g(3) * 2.99)];
      lay('boulder', prop, x + Math.cos(angle) * out, z + Math.sin(angle) * out, scale, 0.04, 0.04 * scale, 0.95 + 0.15 * g(4), g(5) * 6.28, g(6) * 2 - 1);
    }
  }

  // Groves.
  const far = WOOD.most;
  for (let b = Math.floor((z0 - far) / GROVE); b <= Math.floor((z0 + CHUNK + far) / GROVE); b++) for (let a = Math.floor((x0 - far) / GROVE); a <= Math.floor((x0 + CHUNK + far) / GROVE); a++) {
    const r = (n: number) => random(a * 7 + n, b * 13 + n, seed + 40 + n), x = (a + 0.15 + 0.7 * r(1)) * GROVE, z = (b + 0.15 + 0.7 * r(2)) * GROVE;
    // (A grove is a few dozen metres across. Some are woods, hundreds of metres of Joshua trees in the Mojave, of saguaros in Arizona.)
    const grove = 13 + 34 * r(3) ** 1.7, forest = r(6) < WOOD.share, reach = forest ? lerp(WOOD.least, WOOD.most, r(3)) : grove;
    if (x + reach < x0 || z + reach < z0 || x - reach > x0 + CHUNK || z - reach > z0 + CHUNK) continue;
    const here = world.place(x, z), desert = desertAt(x, z), wood = forest && (desert === MOJAVE || desert === ARIZONA) && here.salt < 0.15, wide = wood ? reach : grove;
    if (x + wide < x0 || z + wide < z0 || x - wide > x0 + CHUNK || z - wide > z0 + CHUNK) continue;
    if (here.reserve > 0.01 || here.rock > 0.5 || Math.hypot(x, z) < 60) continue;
    // Whole districts have them, others none; and a road brings them out, as water runs off it.
    const fertile = smoothstep(-0.15, 0.3, perlin(x / 900, z / 900, seed + 3)), road = smoothstep(190, 70, here.away ?? Infinity) * smoothstep(8, 25, here.away ?? Infinity);
    const dry = desert === NAMIB || desert === MOJAVE, pan = dry ? smoothstep(0.3, 0.7, here.salt) : 0, sand = world.region(x, z).kind.form === 'sand' ? 0.25 : 1;
    const salty = dry ? 1 : 1 - smoothstep(0.15, 0.45, here.salt);
    if (r(4) > GROVES[desert] * (0.12 + 0.88 * fertile) * (1 + 0.9 * road + 2.5 * pan) * sand * salty) continue;
    const count = wood ? Math.round(wide * wide / WOOD.room) : Math.round((6 + 24 * r(5)) * (wide / 30) ** 1.3);
    for (let k = 0; k < count; k++) {
      const g = (n: number) => random(a * 31 + k, b * 37 + n, seed + 60 + n), angle = g(1) * Math.PI * 2, out = wide * g(2) ** 0.75;
      const [px, pz] = [x + Math.cos(angle) * out, z + Math.sin(angle) * out], pick = g(3), grown = g(4), yaw = g(5) * 6.28, lean = g(6) * 2 - 1, core = 1 - out / wide;
      if (desert === MOJAVE && pan > 0.5) {
        // On the cracked clay of a dry lake: what is left of the trees that drank from it, and they were giants.
        if (pick < 0.3) g(7) < 0.1 * (0.3 + core) ? lay('tree', 'snag_d', px, pz, 5.5 + 3 * grown, 0.05, 0.12, 0.75 + 0.2 * grown, yaw, lean)
          : lay('tree', SNAGS[Math.floor(g(8) * 2.99)], px, pz, 2.6 + 3.2 * grown * (0.4 + core), 0.08, 0.12, 0.75 + 0.25 * grown, yaw, lean);
        else if (pick < 0.42) lay('boulder', BIG_STONES[Math.floor(grown * 4)], px, pz, 0.5 + 0.9 * grown, 0.2, 0.3 * (0.5 + 0.9 * grown), 0.85 + 0.3 * grown, yaw, lean);
      } else if (wood && desert === MOJAVE) {
        // A wood of Joshua trees: young ones at its edge, and in its heart the ancient ones, as tall as a house.
        if (pick < 0.03 * (0.3 + core)) lay('tree', 'joshua_f', px, pz, 4.4 + 2.6 * grown, 0.03, 0.05, 0.9 + 0.2 * grown, yaw, lean);
        else if (pick < 0.6) lay('tree', JOSHUAS[Math.min(4, Math.floor((1 - (0.35 + 0.65 * core) * grown) * 5))], px, pz, 2.6 + 3.4 * grown * (0.4 + core), 0.05, 0.04, 0.9 + 0.2 * grown, yaw, lean);
        else if (pick < 0.66) lay('bush', BARRELS[grown < 0.6 ? 0 : 1], px, pz, 1 + grown, 0.08, 0.02, 0.9 + 0.2 * grown, yaw, lean);
        else if (pick < 0.96) lay('bush', grown < 0.5 ? 'bush_a' : 'bush_b', px, pz, 1.7 + 2.3 * grown, 0.12, 0.03, 1.5 + 0.8 * grown, yaw, lean);
        else lay('boulder', BIG_STONES[Math.floor(grown * 4)], px, pz, 0.6 + 1.6 * grown, 0.2, 0.4 * (0.6 + 1.6 * grown), 0.85 + 0.3 * grown, yaw, lean);
      } else if (desert === MOJAVE) {
        // An open wood of Joshua trees, the old ones in the middle, over creosote.
        if (pick < 0.4) lay('tree', JOSHUAS[Math.min(4, Math.floor((1 - core * grown) * 5))], px, pz, 2.9 + 2.9 * grown * (0.5 + core), 0.05, 0.04, 0.9 + 0.2 * grown, yaw, lean);
        else if (pick < 0.5) lay('bush', BARRELS[grown < 0.6 ? 0 : 1], px, pz, 1 + grown, 0.08, 0.02, 0.9 + 0.2 * grown, yaw, lean);
        else if (pick < 0.94) lay('bush', grown < 0.5 ? 'bush_a' : 'bush_b', px, pz, 1.7 + 2.3 * grown, 0.12, 0.03, 1.5 + 0.8 * grown, yaw, lean);
        else lay('boulder', BIG_STONES[Math.floor(grown * 4)], px, pz, 0.6 + 1.2 * grown, 0.2, 0.4 * (0.6 + 1.2 * grown), 0.85 + 0.3 * grown, yaw, lean);
      } else if (wood) {
        // A forest of saguaros: columns by the hundred, and in its heart the many-armed old ones, three times a truck's length high.
        if (pick < 0.5) lay('tree', SAGUAROS[grown < 0.25 ? 1 : grown < 0.5 ? 3 : grown < 0.8 ? 0 : 2], px, pz, (2.5 + 2.7 * grown * (0.4 + core)) * (g(7) < 0.1 * (0.3 + core) ? 1.6 : 1), 0.035, 0.05, 0.9 + 0.2 * grown, yaw, lean);
        else if (pick < 0.62) lay('bush', BARRELS[grown < 0.6 ? 0 : 1], px, pz, 1 + 1.2 * grown, 0.08, 0.02, 0.9 + 0.2 * grown, yaw, lean);
        else if (pick < 0.95) lay('bush', grown < 0.5 ? 'bush_a' : 'bush_b', px, pz, 1.5 + 2.1 * grown, 0.12, 0.03, 1.5 + 0.8 * grown, yaw, lean);
        else lay('boulder', BIG_STONES[Math.floor(grown * 4)], px, pz, 0.6 + 1.6 * grown, 0.2, 0.4 * (0.6 + 1.6 * grown), 0.85 + 0.3 * grown, yaw, lean);
      } else if (desert === ARIZONA) {
        // A stand of saguaros, a giant or two among them.
        if (pick < 0.34) lay('tree', SAGUAROS[grown < 0.2 ? 1 : grown < 0.5 ? 3 : grown < 0.8 ? 0 : 2], px, pz, (2.7 + 2.1 * grown) * (g(7) < 0.14 ? 1.5 : 1), 0.035, 0.05, 0.9 + 0.2 * grown, yaw, lean);
        else if (pick < 0.56) lay('bush', BARRELS[grown < 0.6 ? 0 : 1], px, pz, 1 + 1.2 * grown, 0.08, 0.02, 0.9 + 0.2 * grown, yaw, lean);
        else lay('bush', grown < 0.5 ? 'bush_a' : 'bush_b', px, pz, 1.5 + 2.1 * grown, 0.12, 0.03, 1.5 + 0.8 * grown, yaw, lean);
      } else if (desert === OUTBACK) {
        // Termite mounds in the spinifex, and a dead tree.
        if (pick < 0.24) lay('boulder', MOUNDS[Math.floor(g(7) * 2.99)], px, pz, 1.6 + 4.6 * grown ** 2, 0.05, 0.05, 0.9 + 0.2 * grown, yaw, lean);
        else if (pick < 0.3) lay('tree', SNAGS[Math.floor(g(8) * 2.99)], px, pz, 1.8 + 1.8 * grown, 0.08, 0.1, 0.85 + 0.3 * grown, yaw, lean);
        else lay('bush', SPINIFEX[grown < 0.6 ? 0 : 1], px, pz, 0.9 + 1.6 * grown, 0.1, 0.02, 0.9 + 0.25 * grown, yaw, lean);
      } else if (desert === NAMIB) {
        // On a pan, the trees that died when the water left: black, and tall.
        if (here.salt > 0.3) { if (pick < 0.7) lay('tree', g(7) < 0.07 * (0.3 + core) ? 'snag_d' : SNAGS[Math.floor(g(8) * 2.99)], px, pz, 2.2 + 2.8 * grown * (0.5 + core), 0.08, 0.12, 0.4 + 0.15 * grown, yaw, lean); }
        else if (pick < 0.12) lay('tree', grown < 0.6 ? 'quiver_a' : 'quiver_b', px, pz, 1.8 + 1.5 * grown, 0.07, 0.1, 0.85 + 0.3 * grown, yaw, lean);
        else if (pick < 0.6) lay('bush', grown < 0.5 ? 'bush_a' : 'bush_b', px, pz, 1.3 + 1.6 * grown, 0.12, 0.03, 1.5 + 0.8 * grown, yaw, lean);
      } else if (desert === SAHARA) {
        // Thorn trees over low bushes.
        if (pick < 0.16) lay('tree', grown < 0.5 ? 'searsia_a' : 'searsia_b', px, pz, 1.8 + 1.5 * grown, 0.05, 0.05, 0.85 + 0.3 * grown, yaw, lean);
        else if (pick < 0.8) lay('bush', grown < 0.5 ? 'bush_a' : 'bush_b', px, pz, 1.4 + 1.9 * grown, 0.12, 0.03, 1.5 + 0.8 * grown, yaw, lean);
      } else if (desert === ATACAMA && pick < 0.5) lay('bush', grown < 0.5 ? 'bush_a' : 'bush_b', px, pz, 1.2 + 1.3 * grown, 0.12, 0.03, 1.4 + 0.6 * grown, yaw, lean);
    }
  }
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
