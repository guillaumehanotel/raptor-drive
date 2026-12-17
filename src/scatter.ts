import { lerp, perlin, random, smoothstep } from './noise';
import type { Terrain } from './terrain';
import { CELL, CHUNK, type ChunkData, SIDE } from './worldgen';

/**
 * What grows and lies where, as a pure function of the seed: boulders at the foot of the cliffs,
 * bushes and trees where water once ran, next to nothing on the dunes and the salt.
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
const CAMPS = 0.015; // share of the chunks where somebody left things
const CLEAR_START = 32; // m

export function scatter(data: ChunkData, terrain: Terrain): Item[] {
  const { cx, cz, surface, normals, trail, light, landmark } = data;
  const seed = terrain.generator.seed * 1000 + 800;
  const items: Item[] = [];
  for (let n = 0; n < CANDIDATES; n++) {
    let draw = 0;
    const rnd = () => random(cx * 131 + n, cz * 137 + draw, seed + draw++);
    const [u, v] = [rnd() * CHUNK, rnd() * CHUNK];
    const [i, j] = [Math.round(u / CELL), Math.round(v / CELL)];
    const k = j * SIDE + i;
    const [x, z] = [cx * CHUNK + u, cz * CHUNK + v];
    if (data.reserved[k] || normals[k * 3 + 1] < 0.84 || Math.hypot(x, z) < CLEAR_START) continue;
    if (landmark && Math.hypot(x - landmark.x, z - landmark.z) < 16 * landmark.size) continue;

    const [rock, salt, gravel] = surface.subarray(k * 4, k * 4 + 3);
    let cliff = 0; // rock within 14 m
    for (const [di, dj] of [[7, 0], [-7, 0], [0, 7], [0, -7], [4, 4], [-4, -4], [4, -4], [-4, 4]]) {
      const [a, b] = [i + di, j + dj];
      if (a >= 0 && b >= 0 && a < SIDE && b < SIDE) cliff = Math.max(cliff, surface[(b * SIDE + a) * 4]);
    }
    const bed = trail[k];
    // Small groups with wide empty stretches in between, rather than an even sprinkle.
    const clump = 0.1 + 2 * smoothstep(0.05, 0.45, perlin(x / 85, z / 85, seed));
    const bare = (1 - 0.97 * smoothstep(0.1, 0.4, salt)) * [0.43, 1, 1.3, 0.23, 0.36, 0.85][terrain.generator.atlas.climate];
    // River beds are the roads of this desert: no boulder in the middle.
    const boulder = (0.4 * cliff * (1 - rock * 0.7) + 0.07 * gravel + 0.006) * (1 - 0.92 * smoothstep(0.2, 0.6, bed)) * bare;
    const tree = (0.07 * gravel + 0.14 * bed + 0.007) * clump * (1 - rock) * bare;
    const bush = (0.42 * gravel + 0.3 * bed + 0.03 + 0.1 * rock) * clump * bare;
    const dead = (0.016 + 0.03 * gravel) * lerp(1, 0.5, rock) * (salt > 0.6 ? 0.3 : 1);

    let roll = rnd() / DENSITY;
    const item = (kind: Kind, prop: string, scale: number, tilt: number, sink: number, tint = 0.85 + 0.3 * rnd()): void => {
      items.push({
        kind, prop, scale, x, z, y: terrain.height(x, z) - sink, yaw: rnd() * Math.PI * 2, tilt: (rnd() - 0.5) * 2 * tilt,
        tint, light: [light[k * 2], light[k * 2 + 1]], state: 'standing',
      });
    };
    if ((roll -= boulder) < 0) {
      // Many stones, few giants.
      const size = 0.35 + 2.5 * rnd() ** 3.2 * (cliff > 0.3 ? 1 : 0.7);
      const prop = `boulder_${2 + Math.floor(rnd() * 5)}`;
      const small = prop === 'boulder_5' || prop === 'boulder_6' ? 2 : 1;
      if (items.some((o) => o.kind === 'boulder' && Math.hypot(o.x - x, o.z - z) < (o.scale + size) * 1.3)) continue;
      item('boulder', prop, size * small, 0.16, 0.16 * size);
    } else if ((roll -= tree) < 0) {
      if (rnd() < 0.25 + 0.6 * bed) item('tree', rnd() < 0.5 ? 'searsia_a' : 'searsia_b', 1.5 + rnd() * 1.1, 0.05, 0.05);
      else item('tree', rnd() < 0.6 ? 'quiver_a' : 'quiver_b', 1.6 + rnd() * 1.3, 0.07, 0.1);
    } else if ((roll -= bush) < 0) {
      item('bush', rnd() < 0.5 ? 'bush_a' : 'bush_b', 1.3 + rnd() * 1.5, 0.12, 0.03, 1.5 + 0.8 * rnd());
    } else if ((roll -= dead) < 0) {
      if (rnd() < 0.45) item('tree', 'dead_trunk', 1.2 + rnd() * 1.1, 0.14, 0.1);
      else item('branch', 'dead_branch', 1.8 + rnd() * 2, 0.5, 0.05);
    }
  }
  return items;
}

/** A few places where somebody left things behind, off the steep ground. */
export function abandoned(data: ChunkData, terrain: Terrain): Junk[] {
  const { cx, cz } = data;
  let draw = 0;
  const rnd = () => random(cx * 31 + draw, cz * 37, terrain.generator.seed * 1000 + 900 + draw++);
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
