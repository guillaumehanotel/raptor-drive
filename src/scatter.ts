import { blend, sharesOf } from './biome-map';
import { lerp, perlin, random, smoothstep } from './noise';
import type { Terrain } from './terrain';
import { CELL, CHUNK, type ChunkData, SIDE } from './worldgen';

/**
 * What grows and lies where, as a pure function of the seed. Things come together, for a reason: scree that thins out
 * below a cliff, bushes in a row along a dry river, dead trees where a pond was. The great plains stay empty.
 */
export type Kind = 'boulder' | 'tree' | 'bush' | 'branch';

export interface Item {
  prop: string;
  kind: Kind;
  x: number;
  y: number;
  z: number;
  yaw: number;
  tilt: number; // rad
  scale: number;
  tint: number; // brightness
  light: [number, number]; // hours between which the sun reaches it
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
const CAMPS = 0.015; // share of the chunks where somebody left things
const CLEAR_START = 32; // m
/** Where to look for a cliff: scree thins out with the distance. Metres, then share. */
const SCREE = [[8, 1], [16, 0.62], [28, 0.3], [42, 0.12]] as const;
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7]] as const;

export function scatter(data: ChunkData, terrain: Terrain): Item[] {
  const { cx, cz, surface, normals, trail, light, landmark } = data;
  const seed = terrain.generator.seed * 1000 + 800;
  const items: Item[] = [];
  const middle = [(cx + 0.5) * CHUNK, (cz + 0.5) * CHUNK] as const;
  const { form } = terrain.generator.region(...middle).kind;
  // Over a kilometre or two, plains are either dotted or bare. Nothing at all is also a landscape.
  const flat = form === 'plain' || form === 'salt' || form === 'sand';
  const life = flat ? 0.12 + 1.3 * smoothstep(-0.12, 0.3, perlin(middle[0] / 1300, middle[1] / 1300, seed + 5)) : 1;
  const inside = (i: number, j: number) => i >= 0 && j >= 0 && i < SIDE && j < SIDE;
  for (let n = 0; n < CANDIDATES && items.length < MOST; n++) {
    let draw = 0;
    const rnd = () => random(cx * 131 + n, cz * 137 + draw, seed + draw++);
    const [u, v] = [rnd() * CHUNK, rnd() * CHUNK];
    const [i, j] = [Math.round(u / CELL), Math.round(v / CELL)];
    const k = j * SIDE + i;
    const [x, z] = [cx * CHUNK + u, cz * CHUNK + v];
    const allowed = (x: number, z: number, k: number) => !data.reserved[k] && normals[k * 3 + 1] >= 0.84 && Math.hypot(x, z) >= CLEAR_START
      && !(landmark && Math.hypot(x - landmark.x, z - landmark.z) < 16 * landmark.size);
    if (!allowed(x, z, k)) continue;

    const [rock, salt, gravel] = surface.subarray(k * 4, k * 4 + 3);
    let cliff = 0, rim = 0, rims = 0; // rock close by, and mean height 34 m around
    for (const [dx, dz] of AROUND) {
      for (const [far, share] of SCREE) {
        const a = Math.round(i + dx * far / CELL), b = Math.round(j + dz * far / CELL);
        if (!inside(a, b)) break;
        const q = b * SIDE + a;
        // Only steep rock sheds stones, and only downhill.
        if (normals[q * 3 + 1] < 0.86 && data.heights[q] > data.heights[k]) cliff = Math.max(cliff, share * surface[q * 4]);
      }
      const a = Math.round(i + dx * 17), b = Math.round(j + dz * 17);
      if (inside(a, b)) { rim += data.heights[b * SIDE + a]; rims++; }
    }
    const bed = trail[k];
    // Where water last stood: a hollow, or the shore of a dry lake.
    const hollow = Math.max(smoothstep(0.5, 2.2, rims ? rim / rims - data.heights[k] : 0), smoothstep(0.02, 0.12, salt) * smoothstep(0.5, 0.25, salt));
    // Small groups with wide empty stretches in between, rather than an even sprinkle.
    const clump = 0.1 + 2 * smoothstep(0.05, 0.45, perlin(x / 85, z / 85, seed));
    const bare = (1 - 0.97 * smoothstep(0.1, 0.4, salt)) * blend(sharesOf(data, k), (biome) => biome.plants);
    // River beds are the roads of this desert: no boulder in the middle.
    const boulder = (2.4 * cliff * (1 - rock * 0.7) + (0.05 * gravel + 0.004) * life) * (1 - 0.92 * smoothstep(0.2, 0.6, bed)) * bare;
    const tree = (0.05 * gravel * life + 0.16 * bed + 0.005 * life) * clump * (1 - rock) * bare;
    // Bushes hold the banks and leave the bed free.
    const bank = smoothstep(0.08, 0.3, bed) * smoothstep(0.85, 0.5, bed);
    const bush = ((0.26 * gravel + 0.02 + 0.08 * rock) * life * clump + 0.34 * bank) * bare;
    const dead = ((0.012 + 0.022 * gravel) * life + 0.11 * hollow) * lerp(1, 0.5, rock) * (salt > 0.6 ? 0.3 : 1);

    let roll = rnd() / DENSITY;
    const item = (kind: Kind, prop: string, scale: number, tilt: number, sink: number, tint = 0.85 + 0.3 * rnd(), at = { x, z, k }): void => {
      items.push({
        kind, prop, scale, x: at.x, z: at.z, y: terrain.height(at.x, at.z) - sink, yaw: rnd() * Math.PI * 2, tilt: (rnd() - 0.5) * 2 * tilt,
        tint, light: [light[at.k * 2], light[at.k * 2 + 1]], state: 'standing',
      });
    };
    /** More of the same nearby, inside this chunk only: the ground of the next one may not be there yet. */
    const beside = (dx: number, dz: number, place: (at: { x: number; z: number; k: number }) => void) => {
      const a = Math.round((u + dx) / CELL), b = Math.round((v + dz) / CELL);
      if (u + dx < 0 || v + dz < 0 || u + dx > CHUNK || v + dz > CHUNK || items.length >= MOST) return;
      if (allowed(x + dx, z + dz, b * SIDE + a)) place({ x: x + dx, z: z + dz, k: b * SIDE + a });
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
        beside(Math.cos(turn) * r, Math.sin(turn) * r, (at) => item('boulder', `boulder_${2 + Math.floor(rnd() * 3)}`, piece, 0.3, 0.2 * piece, undefined, at));
      }
    } else if ((roll -= tree) < 0) {
      if (rnd() < 0.25 + 0.6 * bed) item('tree', rnd() < 0.5 ? 'searsia_a' : 'searsia_b', 1.5 + rnd() * 1.1, 0.05, 0.05);
      else item('tree', rnd() < 0.6 ? 'quiver_a' : 'quiver_b', 1.6 + rnd() * 1.3, 0.07, 0.1);
    } else if ((roll -= bush) < 0) {
      item('bush', rnd() < 0.5 ? 'bush_a' : 'bush_b', 1.3 + rnd() * 1.5, 0.12, 0.03, 1.5 + 0.8 * rnd());
      // Along a river, the others follow the bank.
      if (bank > 0.4 && inside(i - 1, j - 1) && inside(i + 1, j + 1)) {
        const gx = trail[k + 1] - trail[k - 1], gz = trail[k + SIDE] - trail[k - SIDE], slope = Math.hypot(gx, gz);
        if (slope > 1e-4) for (const way of [-1, 1]) {
          const r = way * (5 + rnd() * 5), off = rnd() * 2 - 1;
          beside((-gz * r + gx * off) / slope, (gx * r + gz * off) / slope,
            (at) => item('bush', rnd() < 0.5 ? 'bush_a' : 'bush_b', 1 + rnd() * 1.4, 0.12, 0.03, 1.5 + 0.8 * rnd(), at));
        }
      }
    } else if ((roll -= dead) < 0) {
      if (rnd() < 0.45 + 0.35 * hollow) {
        item('tree', 'dead_trunk', 1.2 + rnd() * 1.1, 0.14, 0.1);
        if (hollow > 0.5) {
          const turn = rnd() * Math.PI * 2, r = 3 + rnd() * 6;
          beside(Math.cos(turn) * r, Math.sin(turn) * r, (at) => item('branch', 'dead_branch', 1.6 + rnd() * 1.6, 0.5, 0.05, undefined, at));
        }
      }
      else item('branch', 'dead_branch', 1.8 + rnd() * 2, 0.5, 0.05);
    }
  }
  // Water: a ring of trees and bushes, on ground kept clear of everything else.
  for (const pond of terrain.generator.atlas.around(cx, cz)) {
    if (pond.kind !== 'oasis') continue;
    for (let n = 0; n < 58; n++) {
      const rnd = (k: number) => random(n, k, pond.seed + 4000), a = rnd(0) * Math.PI * 2;
      // The tents are on this side, the way in on the other one.
      const side = Math.cos(a - pond.yaw), r = 37.5 + 17 * rnd(1) ** 1.6;
      if (side < -0.93 || (side > 0.9 && r > 40)) continue;
      const [x, z] = [pond.x + Math.cos(a) * r, pond.z - Math.sin(a) * r];
      if (x <= cx * CHUNK || z <= cz * CHUNK || x >= (cx + 1) * CHUNK || z >= (cz + 1) * CHUNK) continue;
      const tree = rnd(2) < 0.42, k = Math.round((z - cz * CHUNK) / CELL) * SIDE + Math.round((x - cx * CHUNK) / CELL);
      items.push({
        kind: tree ? 'tree' : 'bush', prop: tree ? rnd(3) < 0.5 ? 'searsia_a' : 'searsia_b' : rnd(3) < 0.5 ? 'bush_a' : 'bush_b',
        scale: tree ? 2.2 + 1.7 * rnd(4) : 1.4 + 1.6 * rnd(4), x, z, y: terrain.height(x, z) - 0.06, yaw: rnd(5) * 6.28, tilt: 0.05 * (rnd(6) - 0.5),
        tint: tree ? 0.95 + 0.35 * rnd(7) : 1.4 + 0.6 * rnd(7), light: [light[k * 2], light[k * 2 + 1]], state: 'standing',
      });
    }
  }
  return items;
}

/** A few places where somebody left things behind, off the steep ground. */
export function abandoned(data: ChunkData, terrain: Terrain): Junk[] {
  const { cx, cz } = data;
  let draw = 0;
  const rnd = () => random(cx * 31 + draw, cz * 37, terrain.generator.seed * 1000 + 900 + draw++);
  // Whoever left a wreck by the road left the rest too: a wheel, a can, what fell off the bed.
  const wreck = data.sites.find((site) => site.kind === 'wreck');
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
  const k = Math.round((z - cz * CHUNK) / CELL) * SIDE + Math.round((x - cx * CHUNK) / CELL);
  if (data.reserved[k] || Math.hypot(x, z) < 90 || data.normals[k * 3 + 1] < 0.95 || data.surface[k * 4] > 0.3) return [];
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
