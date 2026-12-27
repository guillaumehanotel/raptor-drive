import type { Site } from './atlas';
import { COUNT, strongest } from './biome-map';
import { BIOMES, LAGOON } from './biomes';
import { sights } from './facets';
import { lava } from './ground-detail';
import { distanceTo, type Landmark, type LandmarkMesh, LANDMARK_RADIUS, landmarkSand, meshLandmark, shadowOf, type Volume, volumeOf } from './landmarks';
import { lerp, smoothstep } from './noise';
import { abandoned, type Item, type Junk, scatter } from './scatter';
import type { Outline } from './skyline';
import { hoursFromNoon, sunDirection } from './sun';
import { bendAt, MASK_STRIDE } from './surface-masks';
import { CELLS, CHUNK, type Place, SIDE, WIND, type World } from './worldgen';

/**
 * How finely the ground is known, by distance from the truck. Each level is made of squares of 64 cells, four of which
 * cover one of the level above. `reach` is how far a level is drawn. Sand slides over the same distance whatever the
 * cell: coarse levels need few steps. Each step makes one more line of points wrong around a square, and slopes need
 * one more: hence the margin (`pad`), for neighbours to agree.
 */
export const LEVELS = [
  { cell: 2, reach: 280, pad: 14, steps: 12, rate: 0.22 },
  { cell: 4, reach: 560, pad: 5, steps: 3, rate: 0.22 },
  { cell: 8, reach: Infinity, pad: 3, steps: 1, rate: 0.165 },
] as const;
export const COARSE = LEVELS.length - 1;
/** After the levels of ground, a last layer: what stands on it, by tiles of 128 m. */
export const TILES = LEVELS.length;
/** The relief seen from far, by squares of a kilometre: see skyline.ts. */
export const FAR = TILES + 1;
export const FAR_CELLS = 16;
export const FAR_SIDE = FAR_CELLS + 1;
export const FAR_SIZE = 1024; // m
export const sizeOf = (layer: number): number => (layer === FAR ? FAR_SIZE : layer === TILES ? CHUNK : LEVELS[layer].cell * CELLS); // m
/** One number for a square of the ground, whatever its size. */
export const id = (i: number, j: number): number => i * 0x400000 + j;

const CORE = SIDE * SIDE;
const LINES = [0, CELLS / 2, CELLS];
/** Points given a second time: the ground hangs from the edges and the middle lines of a sheet, behind the joints. */
export const HEM = [...LINES.flatMap((i) => Array.from({ length: SIDE }, (_, k) => k * SIDE + i)), ...LINES.flatMap((j) => Array.from({ length: SIDE }, (_, k) => j * SIDE + k))];
export const POINTS = CORE + HEM.length;
/** 1 in the slopes of a sheet, and 24 hours in its light. */
export const FULL = 32767;
export const DAY = 65535 / 24;
/**
 * How much the drawing may be off, seen from 1 m away, twice as much from 2 m. For the heights, half a point of a picture
 * of 1080 lines. For the others, which make the colors, what does not show on pictures at sunrise.
 */
const UNSEEN = { heights: 0.0005, slopes: 0.00012 * FULL, light: 0.0003 * DAY, surface: 0.0002 * 255, routes: 0.0005, biomes: 0.0002 * 255 };

/** A square of ground, ready to be drawn and driven on. The joints match: what a level says fades into the level above. */
export interface Sheet {
  level: number;
  i: number;
  j: number;
  least: number; // m
  most: number;
  /** For each point its height, and the height the level above has there. */
  heights: Float32Array;
  /** x and z of the normal, then those of the level above. */
  slopes: Int16Array;
  /** Hours when the sun comes over the relief and goes behind it, then those of the level above. */
  light: Uint16Array;
  /** Rock, salt, gravel, heat. 255 is all of it. */
  surface: Uint8ClampedArray;
  /** Curvature at the two resolutions and contamination. Empty before generation five. */
  masks: Uint8Array;
  trail: Uint8ClampedArray;
  /** No water, no lava and no weed anywhere on it. */
  plain: boolean;
  /** Empty outside the network and special soils. Otherwise coverage, lateral offset, signed half-width and mud or negative basalt. */
  routes: Float32Array;
  /** Shares of the deserts, 8 numbers of which the first ones serve. Empty: all of it is in `climate`. */
  biomes: Uint8Array;
  climate: number;
  /** m, how far away each point would still be missed from: the triangles of the ground are chosen with it. */
  sight: Uint16Array;
}

/** What stands on 128 m of ground. */
export interface Tile {
  cx: number;
  cz: number;
  sites: Site[];
  landmark: (LandmarkMesh & Landmark) | null;
  items: Item[];
  junk: Junk[];
}

/** Points of the world that nobody will compute again, 16 × 16 at once, before the sand slides. */
interface Block {
  /** Metres to a road or structure. Only kept on the coarsest grid for the seeds of plants. */
  free?: Uint8ClampedArray;
  heights: Float32Array;
  hard: Float32Array;
  surface: Uint8ClampedArray;
  trail: Uint8ClampedArray;
  blight: Uint8ClampedArray | null;
  routes: Float32Array | null;
}
const N = 16;

/** The ground of one square, for itself and for the four squares of the level below. */
export interface Draft {
  heights: Float32Array;
  slopes: Float32Array;
  bend: Uint8Array | null;
  light: Float32Array;
}

const DEG = Math.PI / 180;
const HORIZON = { reach: 260, step: 1.16, first: 12 * DEG, steep: 22 * DEG, low: 0.05, closer: 3 }; // m, where hills are looked for; `low`: a rise too slight to throw a shadow worth sharpening
const REPOSE = 0.64; // sand slides above about 33°
/** The deserts blend over more than a kilometre: a few points per sheet are enough, straight lines in between. */
const KNOT = 16; // cells
const KNOTS = CELLS / KNOT + 1;
function isPlain(routes: Float32Array, masks: Uint8Array): boolean {
  for (let k = 3; k < routes.length; k += 4) if (routes[k]) return false;
  for (let k = 2; k < masks.length; k += MASK_STRIDE) if (masks[k]) return false;
  return true;
}

const NONE = { routes: new Float32Array(0), biomes: new Uint8Array(0), masks: new Uint8Array(0) };
const FAR_TONES = BIOMES.map(({ palette }) => {
  const mid = ([a, b]: readonly (readonly number[])[]) => a.map((v, k) => (v + b[k]) / 2);
  return {
    sand: mid(palette.sand), warm: mid(palette.warmSand), gravel: mid(palette.gravel),
    salt: mid(palette.salt), rock: mid(palette.rock), burnt: mid(palette.warmRock),
  };
});
const RIM_POINTS = 4096; // a few rows of the travelling horizon, never the whole journey

/**
 * The ground of the world, computed at the fineness its distance calls for. A point that several levels share is
 * asked from the world once, and three new ones out of four are enough each time the ground gets twice as fine.
 * Runs in a worker (no three.js here).
 */
export class Survey {
  private readonly blocks = LEVELS.map(() => new Map<number, Block>());
  private readonly drafts = LEVELS.map(() => new Map<number, Draft>());
  private readonly volumes = new Map<Landmark, Volume>();
  private readonly rim = new Map<number, Place>();

  constructor(readonly world: World) {}

  /** A kilometre of relief as it shows from far: no road, no sand against the rocks. */
  panorama(i: number, j: number): Outline {
    const cell = FAR_SIZE / FAR_CELLS, count = FAR_SIDE * FAR_SIDE, heights = new Float32Array(count), slopes = new Int8Array(count * 2), tones = new Uint8Array(count * 4);
    // The generator reuses the weights array, including during relief(). Keep the four corners independent.
    const corners = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => Array.from(this.world.biomesAt((i + a) * FAR_SIZE, (j + b) * FAR_SIZE)));
    // Both sides of the joint need the same slope. Share a ring of three points (edge and its two neighbours).
    if (this.rim.size > RIM_POINTS) this.rim.clear();
    const sample = (u: number, v: number): Place => {
      const a = i * FAR_CELLS + u, b = j * FAR_CELLS + v;
      if (u > 1 && v > 1 && u < FAR_CELLS - 1 && v < FAR_CELLS - 1) return this.world.relief(a * cell, b * cell);
      const key = id(a, b), found = this.rim.get(key);
      if (found) return found;
      const p = this.world.relief(a * cell, b * cell);
      this.rim.set(key, p);
      return p;
    };
    const tone = [0, 0, 0];
    let middle = 0;
    for (let v = 0, k = 0; v < FAR_SIDE; v++) for (let u = 0; u < FAR_SIDE; u++, k++) {
      const p = sample(u, v), s = u / FAR_CELLS, t = v / FAR_CELLS;
      tone.fill(0);
      heights[k] = p.height;
      middle += p.height / count;
      const { rock, salt, gravel, heat } = p, basalt = Math.max(0, -p.mud);
      for (let n = 0; n < COUNT; n++) {
        const share = lerp(lerp(corners[0][n], corners[1][n], s), lerp(corners[2][n], corners[3][n], s), t);
        if (share < 0.01) continue;
        const colors = FAR_TONES[n];
        for (let c = 0; c < 3; c++) {
          const soil = lerp(lerp(lerp(colors.sand[c], colors.warm[c], heat), colors.gravel[c], 0.6 * gravel), colors.salt[c], salt);
          tone[c] += share * lerp(soil, lerp(colors.rock[c], colors.burnt[c], heat), rock);
        }
      }
      tones[k * 4 + 3] = Math.round(255 * (this.world.gen > 4 ? lava(basalt, salt) : basalt));
      // A lagoon on a pan shows from afar, as what it mirrors and what lies under it.
      const brine = salt > 0.5 ? smoothstep(0.1 * LAGOON, 0.4 * LAGOON, p.mud) : 0;
      if (brine > 0) for (let c = 0; c < 3; c++) tone[c] = lerp(tone[c], [0.1, 0.36, 0.38][c], brine);
      for (let c = 0; c < 3; c++) tones[k * 4 + c] = Math.round(255 * Math.sqrt(Math.min(1, tone[c])));
    }
    const at = (u: number, v: number) => u < 0 || v < 0 || u >= FAR_SIDE || v >= FAR_SIDE
      ? Math.fround(sample(u, v).height) : heights[v * FAR_SIDE + u];
    for (let v = 0, k = 0; v < FAR_SIDE; v++) for (let u = 0; u < FAR_SIDE; u++, k++) {
      const nx = (at(u - 1, v) - at(u + 1, v)) / (2 * cell), nz = (at(u, v - 1) - at(u, v + 1)) / (2 * cell), long = Math.hypot(nx, 1, nz);
      slopes[k * 2] = Math.round(127 * nx / long);
      slopes[k * 2 + 1] = Math.round(127 * nz / long);
    }
    return { heights, slopes, tones, middle };
  }

  sheet(level: number, i: number, j: number): Sheet {
    const own = this.draft(level, i, j), above = level < COARSE ? this.draft(level + 1, i >> 1, j >> 1) : null;
    if (!level) this.drafts[0].delete(id(i, j)); // nothing finer will ask for it
    const heights = new Float32Array(POINTS * 2), slopes = new Int16Array(POINTS * 4), light = new Uint16Array(POINTS * 4);
    const masks = own.bend ? new Uint8Array(POINTS * MASK_STRIDE) : NONE.masks;
    const [left, top] = [(i & 1) * (CELLS / 2), (j & 1) * (CELLS / 2)];
    let least = Infinity, most = -Infinity;
    for (let v = 0, k = 0; v < SIDE; v++) for (let u = 0; u < SIDE; u++, k++) {
      const h = own.heights[k];
      if (h < least) least = h;
      if (h > most) most = h;
      heights[k * 2] = heights[k * 2 + 1] = h;
      if (own.bend) masks[k * MASK_STRIDE] = masks[k * MASK_STRIDE + 1] = own.bend[k];
      for (let n = 0; n < 2; n++) {
        slopes[k * 4 + n] = slopes[k * 4 + 2 + n] = Math.round(own.slopes[k * 2 + n] * FULL);
        light[k * 4 + n] = light[k * 4 + 2 + n] = Math.round(own.light[k * 2 + n] * DAY);
      }
      if (!above) continue;
      // In the middle of an edge of the level above, or of the diagonal that cuts its cells in two.
      const p = (top + (v >> 1)) * SIDE + left + (u >> 1), from = u & v & 1 ? p + 1 : p, to = v & 1 ? p + SIDE : u & 1 ? p + 1 : p;
      const seen = (above.heights[from] + above.heights[to]) / 2;
      if (above.bend) masks[k * MASK_STRIDE + 1] = (above.bend[from] + above.bend[to] + 1) >> 1;
      heights[k * 2 + 1] = seen;
      if (seen < least) least = seen;
      if (seen > most) most = seen;
      for (let n = 0; n < 2; n++) {
        slopes[k * 4 + 2 + n] = Math.round(((above.slopes[from * 2 + n] + above.slopes[to * 2 + n]) / 2) * FULL);
        light[k * 4 + 2 + n] = Math.round(((above.light[from * 2 + n] + above.light[to * 2 + n]) / 2) * DAY);
      }
    }
    const { surface, trail, routes } = this.gather(level, i, j, masks), { biomes, climate } = this.deserts(level, i, j);
    // A bend is derived from the heights and slopes already used to choose triangles. It must not split them again.
    if (masks.length) HEM.forEach((k, n) => masks.copyWithin((CORE + n) * MASK_STRIDE, k * MASK_STRIDE, (k + 1) * MASK_STRIDE));
    const carried = [[heights, 2, UNSEEN.heights], [slopes, 4, UNSEEN.slopes], [light, 4, UNSEEN.light], [surface, 4, UNSEEN.surface], [routes, 4, UNSEEN.routes], [biomes, 8, UNSEEN.biomes]] as const;
    for (const [values, size] of carried) if (values.length) HEM.forEach((k, n) => values.copyWithin((CORE + n) * size, k * size, (k + 1) * size));
    return { level, i, j, least, most, heights, slopes, light, surface, masks, trail, routes, plain: isPlain(routes, masks), biomes, climate, sight: sights(carried) };
  }

  tile(cx: number, cz: number): Tile {
    const sites = this.world.atlas.sites(cx, cz), own = this.world.landmarksNear(cx, cz).find((l) => Math.floor(l.x / CHUNK) === cx && Math.floor(l.z / CHUNK) === cz);
    return {
      cx, cz, sites, landmark: own ? { ...own, ...meshLandmark(own, this.volume(own)) } : null,
      items: scatter(this, cx, cz), junk: abandoned(this.world, cx, cz, sites),
    };
  }

  /** The coarse ground under a tile and `margin` points around it, before the sand slides: heights, and share of rock 0..1. */
  outline(cx: number, cz: number, margin: number): { heights: Float32Array; rock: Float32Array; side: number } {
    const side = CHUNK / LEVELS[COARSE].cell + 1 + 2 * margin, heights = new Float32Array(side * side), rock = new Float32Array(side * side);
    this.copy(COARSE, cx * N - margin, cz * N - margin, side, heights, undefined, rock);
    return { heights, rock, side };
  }

  /**
   * Four samples of the same coarse grid, whatever order the finer sheets arrived in. outline() has
   * already filled these blocks. Fall back to the exact point on built land and at the water's edge.
   * Props takes the final altitude and shadow from the rendered triangles.
   */
  seedbed(x: number, z: number): Place {
    const cell = LEVELS[COARSE].cell, i = Math.floor(x / cell), j = Math.floor(z / cell);
    const u = x / cell - i, v = z / cell - j;
    let height = 0, rock = 0, salt = 0, gravel = 0, heat = 0, trail = 0, blight = 0, away = 255;
    for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) {
      const m = i + a, n = j + b, bi = Math.floor(m / N), bj = Math.floor(n / N);
      const block = this.block(COARSE, bi, bj), k = (n - bj * N) * N + m - bi * N;
      const space = block.free?.[k] ?? 255;
      if (space <= 18 || (block.routes?.[k * 4 + 3] ?? 0) > 0) return this.world.place(x, z);
      away = Math.min(away, space);
      const share = (a ? u : 1 - u) * (b ? v : 1 - v);
      height += share * block.heights[k];
      rock += share * block.surface[k * 4];
      salt += share * block.surface[k * 4 + 1];
      gravel += share * block.surface[k * 4 + 2];
      heat += share * block.surface[k * 4 + 3];
      trail += share * block.trail[k];
      blight += share * (block.blight?.[k] ?? 0);
    }
    return { height, rock: rock / 255, salt: salt / 255, gravel: gravel / 255, heat: heat / 255,
      trail: trail / 255, blight: blight / 255, away, road: 0, width: 0, axis: 0, reserve: 0, mud: 0 };
  }

  /** Lets go of what the truck has left behind. */
  forget(x: number, z: number, view: number): void {
    const keep = LEVELS.map(({ reach }, level) => Math.min(reach, view) + sizeOf(Math.min(level + 1, COARSE)) + HORIZON.reach + 100);
    const prune = (squares: Map<number, unknown>, size: number, far: number) => {
      for (const key of squares.keys()) {
        const i = Math.round(key / 0x400000), j = key - i * 0x400000;
        if (Math.max(Math.abs((i + 0.5) * size - x), Math.abs((j + 0.5) * size - z)) > far) squares.delete(key);
      }
    };
    LEVELS.forEach(({ cell }, level) => {
      prune(this.blocks[level], N * cell, keep[level]);
      prune(this.drafts[level], CELLS * cell, keep[level]);
    });
    for (const l of this.volumes.keys()) if (Math.hypot(l.x - x, l.z - z) > keep[COARSE]) this.volumes.delete(l);
  }

  /** Sand slid, slopes and light known, 65 × 65 points. */
  draft(level: number, i: number, j: number): Draft {
    const key = id(i, j), known = this.drafts[level].get(key);
    if (known) return known;
    const { cell, pad, steps, rate } = LEVELS[level], grid = SIDE + 2 * pad;
    const ground = new Float32Array(grid * grid), hard = new Float32Array(grid * grid);
    this.copy(level, i * CELLS - pad, j * CELLS - pad, grid, ground, hard);
    slide(ground, hard, grid, cell, steps, rate);
    const heights = new Float32Array(CORE), slopes = new Float32Array(CORE * 2), bend = this.world.gen > 4 ? new Uint8Array(CORE) : null;
    for (let v = 0, k = 0; v < SIDE; v++) for (let u = 0; u < SIDE; u++, k++) {
      const g = (v + pad) * grid + u + pad, nx = ground[g - 1] - ground[g + 1], nz = ground[g - grid] - ground[g + grid], long = Math.hypot(nx, 2 * cell, nz);
      heights[k] = ground[g];
      slopes[k * 2] = nx / long;
      slopes[k * 2 + 1] = nz / long;
      if (bend) bend[k] = bendAt(ground, g, grid, cell);
    }
    const draft = { heights, slopes, bend, light: this.light(level, i, j, ground, grid) };
    this.drafts[level].set(key, draft);
    return draft;
  }

  private block(level: number, bi: number, bj: number): Block {
    const key = id(bi, bj), known = this.blocks[level].get(key);
    if (known) return known;
    const { cell } = LEVELS[level], size = N * cell;
    const block: Block = { heights: new Float32Array(N * N), hard: new Float32Array(N * N), surface: new Uint8ClampedArray(N * N * 4), trail: new Uint8ClampedArray(N * N), blight: null, routes: null };
    // One place out of four is a point of the level above.
    const above = level < COARSE ? this.blocks[level + 1].get(id(bi >> 1, bj >> 1)) : undefined, left = (bi & 1) * (N / 2), top = (bj & 1) * (N / 2);
    const landmarks = this.world.landmarksNear(Math.floor((bi * size) / CHUNK), Math.floor((bj * size) / CHUNK));
    for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
      if (above && !(i & 1) && !(j & 1)) {
        const from = (top + j / 2) * N + left + i / 2;
        block.heights[k] = above.heights[from];
        block.hard[k] = above.hard[from];
        block.trail[k] = above.trail[from];
        if (above.blight?.[from]) (block.blight ??= new Uint8ClampedArray(N * N))[k] = above.blight[from];
        for (let n = 0; n < 4; n++) block.surface[k * 4 + n] = above.surface[from * 4 + n];
        // Nothing is kept for a block without a road, whichever level was asked first.
        if (above.routes && (above.routes[from * 4 + 2] || above.routes[from * 4 + 3])) {
          block.routes ??= new Float32Array(N * N * 4);
          for (let n = 0; n < 4; n++) block.routes[k * 4 + n] = above.routes[from * 4 + n];
        }
        continue;
      }
      const x = bi * size + i * cell, z = bj * size + j * cell, p = this.world.place(x, z);
      if (level === COARSE && this.world.gen > 4 && ((p.away ?? Infinity) < 255 || p.reserve > 0)) {
        (block.free ??= new Uint8ClampedArray(N * N).fill(255))[k] = p.reserve > 0 ? 0 : p.away!;
      }
      // Sand banked against the rocks: their feet disappear into the desert instead of standing on it.
      for (const l of landmarks) {
        const sand = landmarkSand(l, x, z, WIND.x, WIND.z);
        if (sand > 0) p.height = lerp(p.height, Math.max(p.height, l.y - 0.4 * l.size + sand), smoothstep(0, 0.6 * l.size, sand));
      }
      block.heights[k] = p.height;
      block.hard[k] = p.reserve === 1 ? 2 : Math.max(p.rock, p.reserve);
      block.trail[k] = 255 * p.trail;
      if (p.blight) (block.blight ??= new Uint8ClampedArray(N * N))[k] = 255 * p.blight;
      block.surface[k * 4] = 255 * p.rock;
      block.surface[k * 4 + 1] = 255 * p.salt;
      block.surface[k * 4 + 2] = 255 * p.gravel;
      block.surface[k * 4 + 3] = 255 * p.heat;
      if (!p.width && !p.mud) continue;
      block.routes ??= new Float32Array(N * N * 4);
      block.routes[k * 4] = p.road;
      block.routes[k * 4 + 1] = p.axis;
      block.routes[k * 4 + 2] = p.width;
      block.routes[k * 4 + 3] = p.mud;
    }
    this.blocks[level].set(key, block);
    return block;
  }

  /** Heights before the sand slides, on a square of `side` points of a level. */
  private copy(level: number, i0: number, j0: number, side: number, heights: Float32Array, hard?: Float32Array, rock?: Float32Array): void {
    for (let bj = Math.floor(j0 / N); bj * N < j0 + side; bj++) for (let bi = Math.floor(i0 / N); bi * N < i0 + side; bi++) {
      const block = this.block(level, bi, bj), left = Math.max(i0, bi * N), right = Math.min(i0 + side, (bi + 1) * N);
      for (let j = Math.max(j0, bj * N); j < Math.min(j0 + side, (bj + 1) * N); j++) {
        const from = (j - bj * N) * N + left - bi * N, to = (j - j0) * side + left - i0;
        heights.set(block.heights.subarray(from, from + right - left), to);
        hard?.set(block.hard.subarray(from, from + right - left), to);
        if (rock) for (let n = 0; n < right - left; n++) rock[to + n] = block.surface[(from + n) * 4] / 255;
      }
    }
  }

  private gather(level: number, i: number, j: number, masks: Uint8Array): Pick<Sheet, 'surface' | 'trail' | 'routes'> {
    const surface = new Uint8ClampedArray(POINTS * 4), trail = new Uint8ClampedArray(CORE), across = CELLS / N;
    let { routes } = NONE;
    for (let b = 0; b <= across; b++) for (let a = 0; a <= across; a++) {
      const block = this.block(level, i * across + a, j * across + b), wide = a === across ? 1 : N;
      for (let row = 0; row < (b === across ? 1 : N); row++) {
        const from = row * N, to = (b * N + row) * SIDE + a * N;
        surface.set(block.surface.subarray(from * 4, (from + wide) * 4), to * 4);
        trail.set(block.trail.subarray(from, from + wide), to);
        if (block.blight) for (let n = 0; n < wide; n++) masks[(to + n) * MASK_STRIDE + 2] = block.blight[from + n];
        if (!block.routes) continue;
        if (!routes.length) routes = new Float32Array(POINTS * 4);
        routes.set(block.routes.subarray(from * 4, (from + wide) * 4), to * 4);
      }
    }
    return { surface, trail, routes };
  }

  private deserts(level: number, i: number, j: number): Pick<Sheet, 'biomes' | 'climate'> {
    const knots: number[][] = [], size = sizeOf(level), step = KNOT * LEVELS[level].cell;
    for (let b = 0; b < KNOTS; b++) for (let a = 0; a < KNOTS; a++) knots.push(Array.from(this.world.biomesAt(i * size + a * step, j * size + b * step)));
    const climate = strongest(knots[(knots.length - 1) / 2]);
    if (knots.every((w) => w[climate] === 1)) return { biomes: NONE.biomes, climate };
    const biomes = new Uint8Array(POINTS * 8);
    for (let v = 0; v < SIDE; v++) for (let u = 0; u < SIDE; u++) {
      const a = Math.min(KNOTS - 2, Math.floor(u / KNOT)), b = Math.min(KNOTS - 2, Math.floor(v / KNOT)), k = b * KNOTS + a, s = u / KNOT - a, t = v / KNOT - b;
      for (let n = 0; n < COUNT; n++) {
        biomes[(v * SIDE + u) * 8 + n] = Math.round(255 * lerp(lerp(knots[k][n], knots[k + 1][n], s), lerp(knots[k + KNOTS][n], knots[k + KNOTS + 1][n], s), t));
      }
    }
    return { biomes, climate };
  }

  /**
   * When the sun reaches each point, morning and evening: the realtime shadow map only covers the surroundings of the
   * truck. The horizon is measured where the sun rises and where it sets, on the finest ground close by, then on the
   * coarse one, whose heights are known anyway.
   */
  private light(level: number, i: number, j: number, fine: Float32Array, grid: number): Float32Array {
    const { cell, pad } = LEVELS[level], wide = LEVELS[COARSE].cell, size = CELLS * cell, border = Math.ceil(HORIZON.reach / wide) + 1, side = size / wide + 2 * border + 2;
    const coarse = new Float32Array(side * side), light = new Float32Array(CORE * 2), ratio = wide / cell, close = pad * cell * 0.95;
    this.copy(COARSE, (i * size) / wide - border, (j * size) / wide - border, side, coarse);
    const own = (k: number) => fine[(Math.floor(k / SIDE) + pad) * grid + (k % SIDE) + pad];

    /** How steeply the ground `d` m away stands above one point, looking that way. */
    const rise = (u: number, v: number, h: number, dx: number, dz: number, d: number): number => {
      const near = d < close, map = near ? fine : coarse, w = near ? grid : side;
      const gx = near ? u + pad + (dx * d) / cell : u / ratio + border + (dx * d) / wide, gz = near ? v + pad + (dz * d) / cell : v / ratio + border + (dz * d) / wide;
      const a = Math.floor(gx), b = Math.floor(gz), q = b * w + a, s = gx - a, high = lerp(map[q], map[q + 1], s), low = lerp(map[q + w], map[q + w + 1], s);
      return (lerp(high, low, gz - b) - h) / d;
    };
    /**
     * The distances looked at are far apart: the brow of a cliff standing between two of them would be seen one step
     * too far, or not, from one point to its neighbour, and its shadow would end in teeth. Look for the brow itself.
     */
    const brow = (k: number, dx: number, dz: number, d: number, best: number): number => {
      const u = k % SIDE, v = Math.floor(k / SIDE), h = own(k);
      let low = d / HORIZON.step, high = d;
      for (let n = 0; n < HORIZON.closer; n++) {
        const middle = (low + high) / 2, there = rise(u, v, h, dx, dz, middle);
        if (there > best) best = there, high = middle;
        else low = middle;
      }
      return best;
    };
    /** Steepest way up toward the sun of that hour, from one point. */
    const climb = (k: number, hour: number): number => {
      const [dx, , dz] = toward(hour), u = k % SIDE, v = Math.floor(k / SIDE), h = own(k);
      let slope = 0, where = 0;
      for (let d = Math.max(3, cell * 0.75); d < HORIZON.reach; d *= HORIZON.step) {
        const there = rise(u, v, h, dx, dz, d);
        if (there > slope) slope = there, where = d;
      }
      return this.world.gen > 4 && where > 0 ? brow(k, dx, dz, where, slope) : slope;
    };

    const slope = new Float32Array(CORE), found = new Float32Array(CORE), column = new Int32Array(SIDE), part = new Float32Array(SIDE), steep = Math.tan(HORIZON.steep);
    for (const way of [-1, 1]) {
      // Everybody looks first the same way, so the points looked at are the same squares of the map, moved.
      const [dx, , dz] = toward(12 + way * hoursFromNoon(HORIZON.first));
      slope.fill(0);
      for (let d = Math.max(3, cell * 0.75); d < HORIZON.reach; d *= HORIZON.step) {
        const near = d < close, map = near ? fine : coarse, w = near ? grid : side, scale = near ? 1 : ratio, shift = near ? pad : border, unit = near ? cell : wide;
        for (let u = 0; u < SIDE; u++) {
          const g = u / scale + shift + (dx * d) / unit;
          column[u] = Math.floor(g);
          part[u] = g - column[u];
        }
        for (let v = 0, k = 0; v < SIDE; v++) {
          const g = v / scale + shift + (dz * d) / unit, b = Math.floor(g), t = g - b, row = b * w, here = (v + pad) * grid + pad;
          for (let u = 0; u < SIDE; u++, k++) {
            const q = row + column[u], s = part[u], high = map[q] + (map[q + 1] - map[q]) * s, low = map[q + w] + (map[q + w + 1] - map[q + w]) * s, up = (high + (low - high) * t - fine[here + u]) / d;
            if (up > slope[k]) slope[k] = up, found[k] = d;
          }
        }
      }
      // Under a high cliff the sun comes out much later, from another direction: look again over there.
      for (let k = 0; k < CORE; k++) {
        if (this.world.gen > 4 && slope[k] > HORIZON.low) slope[k] = brow(k, dx, dz, found[k], slope[k]);
        const edge = slope[k] > steep ? climb(k, 12 + way * hoursFromNoon(Math.atan(slope[k]))) : slope[k];
        light[k * 2 + (way + 1) / 2] = 12 + way * hoursFromNoon(Math.atan(edge));
      }
    }
    const landmarks = new Set<Landmark>();
    for (let cz = Math.floor((j * size) / CHUNK); cz * CHUNK < (j + 1) * size; cz++) for (let cx = Math.floor((i * size) / CHUNK); cx * CHUNK < (i + 1) * size; cx++) {
      for (const l of this.world.landmarksNear(cx, cz)) landmarks.add(l);
    }
    for (const l of landmarks) this.shade(l, light, cell, i * size, j * size, own);
    return light;
  }

  private volume(l: Landmark): Volume {
    let volume = this.volumes.get(l);
    if (!volume) this.volumes.set(l, (volume = volumeOf(l)));
    return volume;
  }

  /** The shadow of a rock on the points it can reach, looked for in the distances already known around it. */
  private shade(l: Landmark, light: Float32Array, cell: number, x0: number, z0: number, own: (k: number) => number): void {
    const volume = this.volume(l), far = shadowOf(l) + 5, first = (c: number, from: number) => Math.max(0, Math.ceil((c - far - from) / cell)), last = (c: number, from: number) => Math.min(CELLS, Math.floor((c + far - from) / cell));
    for (let v = first(l.z, z0); v <= last(l.z, z0); v++) for (let u = first(l.x, x0); u <= last(l.x, x0); u++) {
      const x = x0 + u * cell - l.x, z = z0 + v * cell - l.z;
      if (x * x + z * z > far * far) continue;
      const point = v * SIDE + u, y = own(point) + 0.2 - l.y;
      for (const way of [0, 1]) {
        const k = point * 2 + way, most = Math.abs(light[k] - 12);
        // From noon to the horizon: the last moment before the rock stands in the way.
        let seen = 0, hidden = -1;
        for (let n = 0; n < STOPS.length && STOPS[n].hours <= most; n++) {
          if (hides(l, volume, x, y, z, STOPS[n].suns[way])) {
            hidden = STOPS[n].hours;
            break;
          }
          seen = STOPS[n].hours;
        }
        if (hidden < 0) continue;
        for (let n = 0; n < 4; n++) {
          const middle = (seen + hidden) / 2;
          if (hides(l, volume, x, y, z, toward(12 + (way * 2 - 1) * middle))) hidden = middle;
          else seen = middle;
        }
        light[k] = 12 + (way * 2 - 1) * seen;
      }
    }
  }
}

/** Toward the sun, for one metre walked on the ground: east, up, south. */
function toward(hour: number): [number, number, number] {
  const sun = sunDirection(hour), flat = Math.hypot(sun.x, sun.z);
  return [sun.x / flat, sun.y / flat, sun.z / flat];
}

/** Elevations where the shadow of a landmark is looked for, the last one is the horizon. In hours from noon, morning then evening. */
const STOPS = [80, 64, 50, 38, 28, 20, 13, 7, 2].map((elevation) => {
  const hours = hoursFromNoon(elevation * DEG);
  return { hours, suns: [toward(12 - hours), toward(12 + hours)] };
});

/** Does the rock stand between the sun and a point? The point is given from the foot of the rock. */
function hides(l: Landmark, { field, nx, ny, nz, half, low, step }: Volume, x: number, y: number, z: number, [dx, rise, dz]: [number, number, number]): boolean {
  const along = -(x * dx + z * dz), radius = LANDMARK_RADIUS * l.size;
  if (along < -radius || along > shadowOf(l) || Math.abs(x * dz - z * dx) > radius) return false;
  if (y + rise * Math.max(0, along - radius) > 23 * l.size) return false; // over the top
  const long = Math.hypot(1, rise), [ex, ey, ez] = [dx / long, rise / long, dz / long], end = (along + radius) * long, layer = nx * ny;
  for (let t = Math.max(0.5, (along - radius) * long), n = 0; n < 60 && t < end; n++) {
    const px = x + ex * t, py = y + ey * t, pz = z + ez * t, gx = px / step + half, gy = py / step + low, gz = pz / step + half, close = 0.025 * t + 0.05;
    if (gy >= ny - 1) return false;
    let d = 0;
    if (gx >= 0 && gy >= 0 && gz >= 0 && gx < nx - 1 && gz < nz - 1) {
      const a = Math.floor(gx), b = Math.floor(gy), c = Math.floor(gz), u = gx - a, v = gy - b, k = (c * ny + b) * nx + a;
      const plane = (q: number) => lerp(lerp(field[q], field[q + 1], u), lerp(field[q + nx], field[q + nx + 1], u), v);
      d = lerp(plane(k), plane(k + layer), gz - c);
    }
    // Away from the surface the volume only knows a minimum: whatever looks close has to be measured.
    if (d < close) d = distanceTo(l)(l.x + px, l.y + py, l.z + pz);
    if (d < close) return true;
    t += Math.max(d * 0.7, 0.5);
  }
  return false;
}

/** Thermal erosion: wherever sand is steeper than its angle of repose, it slides down. Rock holds. */
function slide(heights: Float32Array, hard: Float32Array, grid: number, cell: number, steps: number, rate: number): void {
  const delta = new Float32Array(heights.length), around = [1, -1, grid, -grid], repose = REPOSE * cell;
  for (let step = 0; step < steps; step++) {
    delta.fill(0);
    for (let j = 1; j < grid - 1; j++) {
      for (let i = 1; i < grid - 1; i++) {
        const k = j * grid + i;
        if (hard[k] > 0.98) continue;
        for (const o of around) {
          // Graded surfaces cannot receive material from an adjacent dune.
          if (hard[k + o] > 1) continue;
          const excess = heights[k] - heights[k + o] - repose;
          if (excess <= 0) continue;
          const moved = excess * rate * (1 - hard[k]);
          delta[k] -= moved;
          delta[k + o] += moved;
        }
      }
    }
    for (let k = 0; k < heights.length; k++) heights[k] += delta[k];
  }
}
