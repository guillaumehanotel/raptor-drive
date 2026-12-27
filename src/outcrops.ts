import { perlin, random, smoothstep } from './noise';

/**
 * What stands between a pebble and a mesa, from generation 5 on: rocks of 4 to 60 m. They come in families, the small
 * ones gathered around a large one along the grain of the land, with wide empty ground between two families: nothing
 * is sprinkled. They are laid on the ground once the roads are cut, and come up to the verge.
 */
export type Stone = 'tower' | 'pile' | 'whale' | 'cone';

/** What a family is made of where it stands, and how many of the families that could be there are (0..1). */
export interface Stand { stone: Stone; crowd: number }

/** What a rock does to a place: m above the ground, and what the ground becomes. */
export interface Outcrop { rise: number; rock: number; scree: number }

/** What is known of a rock from outside. */
export interface Standing { x: number; z: number; radius: number; height: number; stone: Stone; seed: number; long: number; cos: number; sin: number }
interface Rock {
  x: number; z: number; radius: number; height: number; stone: Stone; seed: number;
  cos: number; sin: number; long: number; // its grain, and how much longer it is along it
  reach: number; // m, nothing of it lies further
  lobes?: Float32Array; // a pile: x, z, radius and height of the middle of each boulder
}
interface Family { x: number; z: number; rocks: Rock[] }
const keyOf = (a: number, b: number): number => (a + 32768) * 65536 + b + 32768;

const CELL = 230; // m, at most one family in each
const FAR = 150; // m from the parent to the furthest of its children
/** Out of the families that have a road within reach, how many stand astride it. */
const GATES: Record<Stone, number> = { tower: 0.7, pile: 0.6, whale: 0.5, cone: 0.4 };
/** How far the rubble of each kind goes, in radii. */
const APRON: Record<Stone, number> = { tower: 2, pile: 1.5, whale: 1.15, cone: 1.05 };

export class Outcrops {
  private readonly families = new Map<number, Family | null>();
  /** The rocks that reach into a cell, whichever family they are of. */
  private readonly reaching = new Map<number, Rock[]>();
  private lastCell = NaN;
  private lastRocks: Rock[] = [];

  /** `clear`: m from a place to the closest road or building. */
  constructor(private readonly seed: number, private readonly standAt: (x: number, z: number) => Stand | null, private readonly clear: (x: number, z: number) => number) {}

  at(x: number, z: number): Outcrop | null {
    const a = Math.floor(x / CELL), b = Math.floor(z / CELL), key = keyOf(a, b);
    if (key !== this.lastCell) {
      this.lastRocks = this.rocksOver(a, b, key);
      this.lastCell = key;
    }
    let found: Outcrop | null = null;
    for (const rock of this.lastRocks) {
      const dx = x - rock.x, dz = z - rock.z;
      if (dx * dx + dz * dz > rock.reach ** 2) continue;
      const one = shape(rock, x, z, dx, dz);
      if (!one) continue;
      if (!found) found = one;
      else {
        found.rise = Math.max(found.rise, one.rise);
        found.rock = Math.max(found.rock, one.rock);
        found.scree = Math.max(found.scree, one.scree);
      }
    }
    return found;
  }

  /** (Two cells away and not one: a family astride a road goes further than its neighbours, and would be cut at a border.) */
  private rocksOver(a: number, b: number, key: number): Rock[] {
    let rocks = this.reaching.get(key);
    if (rocks) return rocks;
    rocks = [];
    const x0 = a * CELL, z0 = b * CELL;
    for (let j = b - 2; j <= b + 2; j++) for (let i = a - 2; i <= a + 2; i++) for (const rock of this.family(i, j)?.rocks ?? []) {
      const dx = Math.max(x0 - rock.x, 0, rock.x - x0 - CELL), dz = Math.max(z0 - rock.z, 0, rock.z - z0 - CELL);
      if (dx * dx + dz * dz <= rock.reach ** 2) rocks.push(rock);
    }
    if (this.reaching.size >= 4096) this.reaching.delete(this.reaching.keys().next().value!);
    this.reaching.set(key, rocks);
    return rocks;
  }

  /** The rocks that stand inside a box: stones gather at their foot, and plants in their shelter. */
  within(x0: number, z0: number, x1: number, z1: number): Standing[] {
    const found: Standing[] = [], far = FAR + 260;
    for (let b = Math.floor((z0 - far) / CELL); b <= Math.floor((z1 + far) / CELL); b++) for (let a = Math.floor((x0 - far) / CELL); a <= Math.floor((x1 + far) / CELL); a++) {
      for (const rock of this.family(a, b)?.rocks ?? []) if (rock.x >= x0 && rock.x <= x1 && rock.z >= z0 && rock.z <= z1) found.push(rock);
    }
    return found;
  }

  private family(a: number, b: number): Family | null {
    const key = keyOf(a, b);
    let family = this.families.get(key);
    if (family === undefined) {
      if (this.families.size >= 4096) this.families.delete(this.families.keys().next().value!);
      this.families.set(key, (family = this.gather(a, b)));
    }
    return family;
  }

  /**
   * A road close by: the family stands astride it, a large rock on each side with its long side along the way. From
   * the road they are a door, seen a kilometre ahead. Says whether it did.
   */
  private gate(x: number, z: number, stone: Stone, radius: number, dice: (n: number) => number, rocks: Rock[]): boolean {
    const room = this.clear(x, z);
    if (!(room >= 24 && room <= 115) || dice(7) > GATES[stone]) return false;
    // Toward the road: where the room shrinks fastest.
    const e = 6, gx = this.clear(x + e, z) - this.clear(x - e, z), gz = this.clear(x, z + e) - this.clear(x, z - e), steep = Math.hypot(gx, gz);
    if (!(steep >= 9 && steep < 14)) return false; // two roads, a building, or the end of what is known: no single way to go
    const ux = -gx / steep, uz = -gz / steep, yaw = Math.atan2(-ux, -uz), wide = Math.max(12, radius * 0.85), foot = wide + 13 + 9 * dice(8);
    // Across the road: where the room comes back.
    let across = 0;
    for (let t = room + 6; t < room + 70 && !across; t += 3) if (this.clear(x + ux * t, z + uz * t) > 1) across = t;
    if (!across) return false;
    for (const [k, t] of [room - foot, across + foot].entries()) {
      const px = x + ux * t, pz = z + uz * t;
      if (!(this.clear(px, pz) >= wide + 8)) continue;
      rocks.push(rockOf(stone, px, pz, wide * (k ? 0.75 + 0.4 * dice(9) : 1), yaw + (dice(11 + k) - 0.5) * 0.3, Math.floor(dice(13 + k) * 1e6), 1.7));
    }
    return rocks.length > 0;
  }

  private gather(a: number, b: number): Family | null {
    const dice = (n: number) => random(a, b, this.seed + n);
    const x = (a + 0.15 + 0.7 * dice(1)) * CELL, z = (b + 0.15 + 0.7 * dice(2)) * CELL, stand = this.standAt(x, z);
    if (!stand || dice(3) > stand.crowd) return null;
    const { stone } = stand, grain = dice(4) * Math.PI, big = dice(5) ** 1.6; // most are modest, a few are giants
    const rocks: Rock[] = [];
    /** A rock is whole or is not there: one that would reach the road stays small, or leaves its place. */
    const add = (px: number, pz: number, radius: number, n: number) => {
      const room = this.clear(px, pz), fit = smoothstep(radius * 0.8 + 5, radius * 1.3 + 22, room);
      if (fit < 0.25) return;
      rocks.push(rockOf(stone, px, pz, radius * (0.55 + 0.45 * fit), grain + (dice(n) - 0.5) * 0.9, Math.floor(dice(n + 1) * 1e6), 1));
    };
    const parent = stone === 'tower' ? 14 + 22 * big : stone === 'pile' ? 19 + 29 * big : stone === 'whale' ? 18 + 30 * big : 30 + 46 * big;
    if (!this.gate(x, z, stone, parent, dice, rocks)) add(x, z, parent, 10);
    // The children stand close, along the grain: joints open in one direction.
    const count = 3 + Math.floor(dice(6) * 7);
    for (let k = 0; k < count; k++) {
      const n = 20 + k * 5, side = dice(n) < 0.5 ? 0 : Math.PI, angle = grain + side + (dice(n + 1) - 0.5) * 1.5;
      const away = Math.min(FAR, parent * (1.25 + 3.4 * dice(n + 2) ** 1.7));
      add(x + Math.sin(angle) * away, z + Math.cos(angle) * away, Math.max(6, parent * (0.28 + 0.45 * dice(n + 3) ** 1.5)), n + 4);
    }
    if (!rocks.length) return null;
    return { x, z, rocks };
  }
}

/** `tall`: how much higher than its like it stands. A door is made of the tallest. */
function rockOf(stone: Stone, x: number, z: number, radius: number, yaw: number, seed: number, tall: number): Rock {
  const roll = (n: number) => random(seed, n, 977);
  const rock: Rock = { x, z, radius, height: 0, stone, seed, cos: Math.cos(yaw), sin: Math.sin(yaw), long: 1, reach: radius * APRON[stone] };
  if (stone === 'tower') {
    // Tables, and one out of three a chimney: thin, and as high as a large one.
    const thin = tall === 1 && roll(1) < 0.34;
    rock.long = thin ? 1 : 1 + 0.9 * roll(2);
    if (thin) rock.radius = radius = Math.min(11, Math.max(6.5, radius * 0.5));
    rock.height = thin ? Math.min(64, radius * (3.4 + 3 * roll(3))) : Math.min(78, radius * (0.9 + 1.5 * roll(3)) * tall);
    rock.reach = radius * rock.long * APRON.tower * 1.22; // (its outline is squarer than a circle, and wavers)
  } else if (stone === 'pile') {
    // Boulders heaped on one another: a large one, others leaning on it, sometimes one perched on top.
    const count = 5 + Math.floor(roll(1) * 7), lobes = new Float32Array(count * 4), main = radius * (0.5 + 0.12 * roll(2)) * Math.min(1.25, tall);
    lobes.set([0, 0, main, -0.1 * main]);
    for (let k = 1; k < count; k++) {
      const angle = roll(10 + k) * Math.PI * 2, far = radius * (0.3 + 0.55 * roll(20 + k)), r = Math.max(4, radius * (0.2 + 0.3 * roll(30 + k)));
      const perched = k < 3 && roll(3 + k) < 0.6;
      lobes.set(perched ? [far * 0.3 * Math.cos(angle), far * 0.3 * Math.sin(angle), r, 0.78 * main + 0.3 * r] : [far * Math.cos(angle), far * Math.sin(angle), r, r * (-0.2 + 0.75 * roll(40 + k))], k * 4);
    }
    rock.lobes = lobes;
    rock.reach *= 1.13; // (its rubble wavers)
    rock.height = main;
  } else if (stone === 'whale') {
    rock.long = 1.5 + 1.2 * roll(2);
    rock.height = radius * (0.34 + 0.26 * roll(3)) * Math.min(1.4, tall);
    rock.reach = radius * rock.long * APRON.whale;
  } else {
    // (Ash lies at the slope where it stops sliding: a cone is wide for its height.)
    rock.height = radius * (0.42 + 0.2 * roll(3)) * Math.min(1.3, tall);
    rock.reach = radius * 1.25;
  }
  return rock;
}

function shape(r: Rock, x: number, z: number, dx: number, dz: number): Outcrop | null {
  const R = r.radius, H = r.height;
  if (r.stone === 'pile') {
    const lobes = r.lobes!;
    let top = 0;
    for (let k = 0; k < lobes.length; k += 4) {
      const inside = lobes[k + 2] ** 2 - (dx - lobes[k]) ** 2 - (dz - lobes[k + 1]) ** 2;
      if (inside > 0) top = Math.max(top, lobes[k + 3] + Math.sqrt(inside));
    }
    const q = Math.hypot(dx, dz) / R, rubble = 0.1 * R * smoothstep(APRON.pile, 0.75, q + 0.2 * perlin(x / 9, z / 9, r.seed));
    if (top <= 0 && rubble <= 0) return null;
    return { rise: Math.max(top, rubble), rock: smoothstep(0.2, 1.2, top), scree: smoothstep(0, 0.6, rubble) };
  }
  const u = (dx * r.cos - dz * r.sin) / (R * r.long), v = (dx * r.sin + dz * r.cos) / R;
  if (r.stone === 'tower') {
    // A table of hard rock on its rubble. Its outline is all corners: sandstone breaks along its joints.
    const grain = 0.55 * R + 4, q = (Math.abs(u) ** 3 + Math.abs(v) ** 3) ** (1 / 3) + 0.17 * perlin(x / grain, z / grain, r.seed);
    if (q >= APRON.tower) return null;
    const wall = smoothstep(1, 0.84, q), talus = 0.24 * smoothstep(APRON.tower, 1, q) ** 1.5;
    const top = 0.78 + 0.22 * smoothstep(-0.08, 0.14, perlin(x / (grain * 1.6), z / (grain * 1.6), r.seed + 1));
    const rock = smoothstep(0.02, 0.25, wall);
    return { rise: H * (talus + (top - 0.24) * wall), rock, scree: (1 - rock) * smoothstep(APRON.tower, 1.25, q) };
  }
  if (r.stone === 'whale') {
    // A bare back of rock, peeling in sheets.
    const q = u * u + v * v + 0.12 * perlin(x / 14, z / 14, r.seed);
    if (q >= 1) return null;
    const h = H * (1 - q) ** 0.72, sheet = h / 3.2, peeled = 3.2 * (Math.floor(sheet) + smoothstep(0.25, 0.8, sheet - Math.floor(sheet)));
    return { rise: h + 0.4 * (peeled - h), rock: smoothstep(0.4, 2.2, h), scree: 0 };
  }
  // A cinder cone: a ring of ash around its crater, never round, lower on the side where the wind carried the ash
  // away, its flanks rilled by the rare rains.
  const d = Math.hypot(dx, dz), turn = Math.atan2(dz, dx), spin = (r.seed % 628) / 100;
  const q = d / (R * (1 + 0.15 * Math.sin(turn * 2 + spin) + 0.07 * Math.sin(turn * 3 + spin * 1.7)));
  if (q >= 1) return null;
  const rim = 0.24 + 0.1 * Math.sin(spin * 3.1), breached = 1 - 0.34 * (0.5 + 0.5 * Math.cos(turn - spin * 2.3)) ** 2;
  const gully = 1 - 0.3 * Math.abs(perlin(dx / Math.max(d, 1) * 3.4, dz / Math.max(d, 1) * 3.4, r.seed)) * smoothstep(rim, 0.6, q) * smoothstep(1, 0.75, q);
  const flank = ((1 - Math.max(q, rim)) / (1 - rim)) ** 1.3, crater = q < rim ? 0.5 * (1 - (q / rim) ** 2) ** 1.5 : 0;
  const h = H * breached * (flank * gully - crater);
  return { rise: h, rock: 0.6 * smoothstep(0.5, 3, h), scree: 0 };
}
