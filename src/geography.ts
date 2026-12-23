import type { BiomeMap } from './biome-map';
import { BIOMES, FIELDS, type Recipe, type RegionKind } from './biomes';
import { perlin, random, smoothstep } from './noise';

const CELL = 3000; // m, about one region per cell
const BLEND = 420; // m, over which a region turns into the next
const KNOT = 96; // m between two blended recipes, interpolated in between
const BLOCK = 10; // knots per side of a cached block
const COUNT = FIELDS.length;
const CLUSTER = 7200; // m, neighbouring regions within this distance tend to be of the same kind

export interface Region {
  kind: RegionKind;
  biome: number; // the desert its middle belongs to
  x: number;
  z: number;
  recipe: Float64Array; // of the kind, in the order of FIELDS
  id: number; // draws whatever is its own: name, features
}

/**
 * The regions of the deserts, decided before any relief: mountain chains, dune seas, plains.
 * A pure function of the seed. The caches only save time, any place can be asked first.
 */
export class Geography {
  private readonly regions = new Map<string, Region>();
  private readonly blocks = new Map<string, Float64Array>();
  private readonly recipe = {} as Recipe;
  private lastX = NaN;
  private lastZ = NaN;
  private last!: Float64Array;

  constructor(private readonly seed: number, private readonly biomes: BiomeMap) {}

  /** The blended recipe of a place. The same object every time: read it at once. */
  at(x: number, z: number): Recipe {
    const [gx, gz] = [x / KNOT, z / KNOT];
    const [ix, iz] = [Math.floor(gx), Math.floor(gz)];
    const [bx, bz] = [Math.floor(ix / BLOCK), Math.floor(iz / BLOCK)];
    if (bx !== this.lastX || bz !== this.lastZ) {
      this.last = this.block(bx, bz);
      [this.lastX, this.lastZ] = [bx, bz];
    }
    const block = this.last;
    const [u, v] = [gx - ix, gz - iz];
    const k = ((iz - bz * BLOCK) * (BLOCK + 1) + ix - bx * BLOCK) * COUNT;
    const below = k + (BLOCK + 1) * COUNT;
    const [a, b, c, d] = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v];
    for (let f = 0; f < COUNT; f++) {
      this.recipe[FIELDS[f]] = block[k + f] * a + block[k + COUNT + f] * b + block[below + f] * c + block[below + COUNT + f] * d;
    }
    return this.recipe;
  }

  /** The region a place belongs to. `current` keeps a small lead, so that nothing flickers on a border. */
  region(x: number, z: number, current?: Region): Region {
    const [wx, wz] = this.bend(x, z);
    const [cx, cz] = [Math.floor(wx / CELL), Math.floor(wz / CELL)];
    let best!: Region, nearest = Infinity;
    for (let j = cz - 1; j <= cz + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) {
      const r = this.cell(i, j), d = Math.hypot(r.x - wx, r.z - wz) - (r === current ? 90 : 0);
      if (d < nearest) [nearest, best] = [d, r];
    }
    return best;
  }

  /** Borders wander instead of following straight lines. */
  private bend(x: number, z: number): [number, number] {
    return [x + 520 * perlin(x / 1700, z / 1700, this.seed + 3), z + 520 * perlin(x / 1700, z / 1700, this.seed + 4)];
  }

  private cell(i: number, j: number): Region {
    const key = `${i},${j}`;
    const known = this.regions.get(key);
    if (known) return known;
    const x = (i + 0.2 + 0.6 * random(i, j, this.seed + 5)) * CELL, z = (j + 0.2 + 0.6 * random(i, j, this.seed + 6)) * CELL;
    // One slow field orders the regions: chains and dune seas span several cells, and what lies next to them makes sense.
    const slow = perlin(x / CLUSTER, z / CLUSTER, this.seed + 7) / 0.36 + (random(i, j, this.seed + 8) - 0.5) * 1.5;
    let roll = 1 / (1 + Math.exp(-1.6 * slow)); // spread evenly over 0..1
    // A region is made of what its own desert has, whole: only its borders blend into the next ones.
    const biome = this.biomes.dominant(x, z), { regions } = BIOMES[biome];
    const kind = regions.find((r) => (roll -= r.share) < 0) ?? regions[regions.length - 1];
    const region = { kind, biome, x, z, recipe: Float64Array.from(FIELDS, (field) => kind.recipe[field]), id: Math.floor(random(i, j, this.seed + 9) * 1e9) };
    this.regions.set(key, region);
    return region;
  }

  private block(bx: number, bz: number): Float64Array {
    const key = `${bx},${bz}`;
    const known = this.blocks.get(key);
    if (known) return known;
    const out = new Float64Array((BLOCK + 1) ** 2 * COUNT);
    const distances = new Float64Array(9), near: Region[] = [];
    let nearX = NaN, nearZ = NaN;
    for (let v = 0; v <= BLOCK; v++) for (let u = 0; u <= BLOCK; u++) {
      const [x, z] = this.bend((bx * BLOCK + u) * KNOT, (bz * BLOCK + v) * KNOT);
      const [cx, cz] = [Math.floor(x / CELL), Math.floor(z / CELL)];
      if (cx !== nearX || cz !== nearZ) {
        for (let n = 0; n < 9; n++) near[n] = this.cell(cx + (n % 3) - 1, cz + Math.floor(n / 3) - 1);
        [nearX, nearZ] = [cx, cz];
      }
      let nearest = Infinity;
      for (let n = 0; n < 9; n++) {
        distances[n] = Math.hypot(near[n].x - x, near[n].z - z);
        nearest = Math.min(nearest, distances[n]);
      }
      let total = 0;
      const k = (v * (BLOCK + 1) + u) * COUNT;
      for (let n = 0; n < 9; n++) {
        const weight = smoothstep(BLEND * 2, 0, distances[n] - nearest); // both sides of a border give and take
        if (!weight) continue;
        total += weight;
        const { recipe } = near[n];
        for (let f = 0; f < COUNT; f++) out[k + f] += weight * recipe[f];
      }
      for (let f = 0; f < COUNT; f++) out[k + f] /= total;
    }
    if (this.blocks.size >= 400) this.blocks.delete(this.blocks.keys().next().value!);
    this.blocks.set(key, out);
    return out;
  }
}
