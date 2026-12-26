import { BIOMES } from './biomes';
import { fbm, random, smoothstep } from './noise';

/**
 * Which deserts meet at a place, and in what proportions. A pure function of the seed and of the position in the
 * geography: it knows nothing of the relief, the roads or the truck, and any place can be asked, however far.
 */
export const COUNT = BIOMES.length;
export type Weights = ArrayLike<number>; // one per desert, in the order of BIOMES, 1 in all

export interface BiomeMap {
  /** Shares of the deserts at a place. The same array may come back every time: read it at once. */
  weights(x: number, z: number): Weights;
  /** The desert with the largest share. */
  dominant(x: number, z: number): number;
}

/**
 * Version of the generator, carried by the links. 1: a single desert, picked by the seed. 2: all of them, by position.
 * 3: the roads are a network of their own, and no longer follow a grid. 4: curiosity. How the drive begins, where places
 * hide, what one does there and what lies between the roads are composed.
 */
export type Generation = 1 | 2 | 3 | 4 | 5;
export const LATEST: Generation = 5;
/** The one a link asks for. Links older than `gen` have a seed alone. */
export const generationOf = (gen: string | null): Generation => (gen === '5' ? 5 : gen === '4' ? 4 : gen === '3' ? 3 : gen === '2' ? 2 : 1);

export const pure = (biome: number): Weights => PURE[biome];
const PURE = BIOMES.map((_, n) => Float64Array.from(BIOMES, (_, k) => +(k === n)));

/** Shares of the deserts at a vertex of a tile. */
export function sharesOf({ biomes, climate }: { biomes: Uint8Array; climate: number }, vertex: number): Weights {
  if (!biomes.length) return pure(climate);
  const shares = Array.from(biomes.subarray(vertex * 8, vertex * 8 + COUNT)), total = shares.reduce((sum, n) => sum + n, 0);
  return shares.map((n) => n / total);
}

export function strongest(weights: Weights): number {
  let best = 0;
  for (let n = 1; n < COUNT; n++) if (weights[n] > weights[best]) best = n;
  return best;
}

/** Mean of a number of the deserts, by their shares. */
export function blend(weights: Weights, of: (biome: (typeof BIOMES)[number]) => number): number {
  let sum = 0;
  for (let n = 0; n < COUNT; n++) if (weights[n]) sum += weights[n] * of(BIOMES[n]);
  return sum;
}

class SingleMap implements BiomeMap {
  constructor(private readonly biome: number) {}
  weights(): Weights { return pure(this.biome); }
  dominant(): number { return this.biome; }
}

export const SPACING = 18000; // m between the middles of two deserts, before they are moved
const JITTER = 0.25; // of the spacing, each way
const BEND = { size: 7200, most: 1500 }; // m, the borders wander
/** A desert gives way when another middle is this much closer. The passage is about as wide: less than the view, to see both sides. */
const MARGIN = 900; // m
const GROUP = { x: 3, z: 2 }; // cells that share out the six deserts between them

/** Middles scattered on a grid. Each group of six cells holds the six deserts, shuffled. */
export class MixedMap implements BiomeMap {
  private readonly cells = new Map<string, { x: number; z: number; biome: number }>();
  private readonly found = new Float64Array(COUNT);
  private readonly near: { x: number; z: number; biome: number }[] = [];
  private readonly away: Float64Array;
  private nearI = NaN;
  private nearJ = NaN;
  private readonly cos: number;
  private readonly sin: number;

  constructor(private readonly seed: number, private readonly spacing = SPACING, private readonly around = 2) {
    this.away = new Float64Array((2 * around + 1) ** 2);
    // The grid is turned, so that no border follows the roads.
    const turn = random(0, 0, seed + 6) * Math.PI * 2;
    [this.cos, this.sin] = [Math.cos(turn), Math.sin(turn)];
  }

  weights(x: number, z: number): Weights {
    const bx = x + this.bend(x, z, 1), bz = z + this.bend(x, z, 2), { around, found, near, away } = this;
    const wx = bx * this.cos - bz * this.sin, wz = bx * this.sin + bz * this.cos;
    const ci = Math.floor(wx / this.spacing), cj = Math.floor(wz / this.spacing);
    if (ci !== this.nearI || cj !== this.nearJ) {
      let n = 0;
      for (let j = cj - around; j <= cj + around; j++) for (let i = ci - around; i <= ci + around; i++) near[n++] = this.cell(i, j);
      [this.nearI, this.nearJ] = [ci, cj];
    }
    let nearest = Infinity, total = 0;
    for (let n = 0; n < away.length; n++) {
      away[n] = Math.hypot(near[n].x - wx, near[n].z - wz);
      if (away[n] < nearest) nearest = away[n];
    }
    found.fill(0);
    for (let n = 0; n < away.length; n++) {
      const weight = smoothstep(MARGIN, 0, away[n] - nearest);
      if (!weight) continue;
      found[near[n].biome] += weight;
      total += weight;
    }
    for (let n = 0; n < COUNT; n++) found[n] /= total;
    return found;
  }

  dominant(x: number, z: number): number { return strongest(this.weights(x, z)); }

  /** The middle of a cell, in the turned grid, and its desert. */
  cell(i: number, j: number): { x: number; z: number; biome: number } {
    const key = `${i},${j}`;
    let cell = this.cells.get(key);
    if (!cell) {
      // One row out of two is half a cell further, like bricks: otherwise the deserts look like a chessboard.
      const at = (n: number, c: number) => (c + 0.5 + JITTER * (2 * random(i, j, this.seed + n) - 1)) * this.spacing;
      const bi = Math.floor(i / GROUP.x), bj = Math.floor(j / GROUP.z);
      cell = { x: at(3, i + (j % 2 ? 0.25 : -0.25)), z: at(4, j), biome: this.shuffled(bi, bj)[(j - bj * GROUP.z) * GROUP.x + i - bi * GROUP.x] };
      if (this.cells.size >= 2000) this.cells.clear();
      this.cells.set(key, cell);
    }
    return cell;
  }

  /** Where the middle of a cell stands in the geography, once the borders are bent back. */
  middle(i: number, j: number): { x: number; z: number; biome: number } {
    const c = this.cell(i, j), bx = c.x * this.cos + c.z * this.sin, bz = c.z * this.cos - c.x * this.sin;
    let [x, z] = [bx, bz];
    for (let n = 0; n < 30; n++) [x, z] = [bx - this.bend(x, z, 1), bz - this.bend(x, z, 2)];
    return { x, z, biome: c.biome };
  }

  private shuffled(bi: number, bj: number): number[] {
    const deck = BIOMES.map((_, n) => n);
    for (let n = COUNT - 1; n > 0; n--) {
      const k = Math.floor(random(bi * COUNT + n, bj, this.seed + 5) * (n + 1));
      [deck[n], deck[k]] = [deck[k], deck[n]];
    }
    return deck;
  }

  private bend(x: number, z: number, n: number): number {
    return BEND.most * Math.max(-1, Math.min(1, 1.8 * fbm(x / BEND.size, z / BEND.size, 3, this.seed + 10 * n)));
  }
}

export const biomeMapOf = (seed: number, gen: Generation): BiomeMap =>
  gen === 1 ? new SingleMap(((seed % COUNT) + COUNT) % COUNT) : new MixedMap(seed * 1000 + 700);
