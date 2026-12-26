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
  private readonly recipe = Object.fromEntries(FIELDS.map((field) => [field, 0.5])) as unknown as Recipe;
  private lastX = NaN;
  private lastZ = NaN;
  private last!: Float64Array;

  constructor(private readonly seed: number, private readonly biomes: BiomeMap) {}

  /** The blended recipe of a place. The same object every time: read it at once. */
  at(x: number, z: number): Recipe {
    const gx = x / KNOT, gz = z / KNOT, ix = Math.floor(gx), iz = Math.floor(gz), bx = Math.floor(ix / BLOCK), bz = Math.floor(iz / BLOCK);
    if (bx !== this.lastX || bz !== this.lastZ) {
      this.last = this.block(bx, bz);
      this.lastX = bx;
      this.lastZ = bz;
    }
    const { last: m, recipe } = this, u = gx - ix, v = gz - iz, a = (1 - u) * (1 - v), b = u * (1 - v), c = (1 - u) * v, d = u * v;
    const i = ((iz - bz * BLOCK) * (BLOCK + 1) + ix - bx * BLOCK) * COUNT, j = i + COUNT, k = i + (BLOCK + 1) * COUNT, l = k + COUNT;
    // One line per field, in the order of FIELDS. Every point of the ground asks for them: a loop on their names took a twentieth of it all.
    recipe.base = m[i] * a + m[j] * b + m[k] * c + m[l] * d;
    recipe.swell = m[i + 1] * a + m[j + 1] * b + m[k + 1] * c + m[l + 1] * d;
    recipe.sand = m[i + 2] * a + m[j + 2] * b + m[k + 2] * c + m[l + 2] * d;
    recipe.heat = m[i + 3] * a + m[j + 3] * b + m[k + 3] * c + m[l + 3] * d;
    recipe.dunes = m[i + 4] * a + m[j + 4] * b + m[k + 4] * c + m[l + 4] * d;
    recipe.waves = m[i + 5] * a + m[j + 5] * b + m[k + 5] * c + m[l + 5] * d;
    recipe.lines = m[i + 6] * a + m[j + 6] * b + m[k + 6] * c + m[l + 6] * d;
    recipe.pans = m[i + 7] * a + m[j + 7] * b + m[k + 7] * c + m[l + 7] * d;
    recipe.mesa = m[i + 8] * a + m[j + 8] * b + m[k + 8] * c + m[l + 8] * d;
    recipe.cover = m[i + 9] * a + m[j + 9] * b + m[k + 9] * c + m[l + 9] * d;
    recipe.bold = m[i + 10] * a + m[j + 10] * b + m[k + 10] * c + m[l + 10] * d;
    recipe.table = m[i + 11] * a + m[j + 11] * b + m[k + 11] * c + m[l + 11] * d;
    recipe.range = m[i + 12] * a + m[j + 12] * b + m[k + 12] * c + m[l + 12] * d;
    recipe.salt = m[i + 13] * a + m[j + 13] * b + m[k + 13] * c + m[l + 13] * d;
    recipe.lakes = m[i + 14] * a + m[j + 14] * b + m[k + 14] * c + m[l + 14] * d;
    recipe.basalt = m[i + 15] * a + m[j + 15] * b + m[k + 15] * c + m[l + 15] * d;
    recipe.rough = m[i + 16] * a + m[j + 16] * b + m[k + 16] * c + m[l + 16] * d;
    recipe.ridges = m[i + 17] * a + m[j + 17] * b + m[k + 17] * c + m[l + 17] * d;
    recipe.hard = m[i + 18] * a + m[j + 18] * b + m[k + 18] * c + m[l + 18] * d;
    recipe.lofty = m[i + 19] * a + m[j + 19] * b + m[k + 19] * c + m[l + 19] * d;
    recipe.beads = m[i + 20] * a + m[j + 20] * b + m[k + 20] * c + m[l + 20] * d;
    recipe.ledges = m[i + 21] * a + m[j + 21] * b + m[k + 21] * c + m[l + 21] * d;
    recipe.pavement = m[i + 22] * a + m[j + 22] * b + m[k + 22] * c + m[l + 22] * d;
    return recipe;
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
