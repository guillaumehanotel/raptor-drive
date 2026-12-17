import { Atlas, type Site } from './atlas';
import { type Landmark, landmarkDistance, landmarkInCell, type LandmarkMesh, LANDMARK_RADIUS, landmarkSand, meshLandmark } from './landmarks';
import { hoursFromNoon, sunDirection } from './sun';
import { fbm, lerp, perlin, random, smoothstep, spline, worleyBorder } from './noise';

/**
 * The desert, as a pure function of a seed. Runs in workers (no three.js here).
 *
 * Like Minecraft's multi-noise: five slow, independent noise maps describe a place, then
 * transfer curves turn them into relief. Regions are never picked, they are blended.
 *   - altitude: basins, plains, high plateaus
 *   - erosion: low = mesas and canyons, high = worn flat
 *   - sand: how much there is to build dunes with
 *   - weirdness: folded around 0 into dry river beds, which cut canyons through the rock
 *   - heat: pale or red sand
 */
const DEG = Math.PI / 180;
export const CHUNK = 128; // m
export const CELLS = 64; // per chunk side
export const CELL = CHUNK / CELLS;
export const SIDE = CELLS + 1;

/** Horizontal wind (x, z): gentle dune slopes face it, steep ones look away. */
export const WIND = { x: 0.414, z: 0.91 };

const EROSION_STEPS = 12;
const PAD = EROSION_STEPS * 2; // what happens further away cannot reach the chunk: borders match exactly
const REPOSE = 0.64 * CELL; // sand slides above about 33°
const LANDMARK_CELL = 520; // m
const LANDMARK_SHADOW = 130; // m, how far it can fall
/** Elevations (degrees) where the shadow of a landmark is looked for, the last one is the horizon. */
const SUN_STOPS = [80, 64, 50, 38, 28, 20, 13, 7, 2];
const START = { flat: 16, blend: 60 }; // m, level ground at the start

const ALTITUDE = spline([[-0.8, -20], [-0.4, -9], [-0.12, -1], [0.12, 2], [0.28, 15], [0.6, 22], [0.9, 34]]);
const RUGGED = spline([[-0.45, 1], [-0.22, 0.75], [-0.02, 0], [1, 0]]);
const WORN = spline([[0.08, 0], [0.32, 1]]);
// Sahara, Mojave, Outback, Atacama, Namib and Arizona.
const SAND_BIAS = [0.2, -0.05, -0.1, -0.15, 0.18, -0.08];
const HEAT_BIAS = [-0.28, -0.06, 0.36, -0.16, 0.26, 0.32];
const SAND = spline([[-0.4, 0], [-0.12, 0.45], [0.15, 0.9], [0.4, 1]]);
// Talus at the foot, cliff, ledge, second cliff, flat top.
const MESA = spline([[0.16, 0], [0.3, 6], [0.335, 9], [0.39, 27], [0.56, 31], [0.6, 47], [1.1, 52]]);

export interface Place {
  height: number;
  rock: number; // surface weights, 0..1
  salt: number;
  gravel: number;
  heat: number; // 0 = pale sand, 1 = red sand
  road: number;
  axis: number;
  width: number;
  mud: number;
  reserve: number;
  trail: number; // dry river bed: the natural way through
}

export interface ChunkData {
  cx: number;
  cz: number;
  // Empty outside the network and special soils. Otherwise coverage, lateral offset, signed half-width and mud or negative basalt.
  routes: Float32Array;
  reserved: Uint8Array;
  sites: Site[];
  heights: Float32Array; // SIDE × SIDE, rows along z
  normals: Float32Array;
  trail: Float32Array;
  light: Float32Array; // hours when the sun comes over the relief, then goes behind it
  surface: Float32Array; // rock, salt, gravel, heat
  landmark: (LandmarkMesh & Landmark) | null;
}

export class World {
  private offsetX = 0;
  private offsetZ = 0;
  private startHeight = 0;
  private readonly landmarks = new Map<string, Landmark | null>();

  readonly atlas: Atlas;

  constructor(readonly seed: number) {
    this.findStart();
    this.atlas = new Atlas(seed, (x, z) => {
      if (!x && !z) return this.startHeight;
      const h = this.raw(x + this.offsetX, z + this.offsetZ).height;
      return Math.max(-18, Math.min(60, h));
    });
  }

  /** Terrain before sand slides, with the level start area. */
  place(x: number, z: number): Place {
    const p = this.raw(x + this.offsetX, z + this.offsetZ);
    const r = Math.hypot(x, z);
    if (r < START.blend) p.height = lerp(this.startHeight, p.height, smoothstep(START.flat, START.blend, r));
    this.atlas.shape(p, x, z);
    return p;
  }

  private raw(x: number, z: number): Place {
    const s = this.seed * 1000;
    // Domain warping: bend the coordinates so that no region border or river is ever straight.
    const wx = x + 90 * fbm(x / 520, z / 520, 3, s + 1);
    const wz = z + 90 * fbm(x / 520, z / 520, 3, s + 2);

    const altitude = fbm(wx / 1900, wz / 1900, 3, s + 10) * 1.7;
    const erosion = fbm(wx / 1050, wz / 1050, 3, s + 20) * 1.5;
    const climate = ((this.seed % 6) + 6) % 6;
    // Opposite tails of one broad noise field. Exceptional dunes and ranges occur in
    // isolated groups, with several kilometres of ordinary desert between them.
    const relief = perlin(x / 2800, z / 2800, s + 55);
    const alpine = smoothstep(0.44, 0.8, relief);
    const erg = smoothstep(0.43, 0.78, -relief);
    const sand = SAND(fbm(wx / 1250, wz / 1250, 3, s + 30) * 1.5 + SAND_BIAS[climate]);
    const weirdness = fbm(wx / 820, wz / 820, 3, s + 40) * 1.6;
    const heat = smoothstep(-0.35, 0.35, fbm(x / 2300, z / 2300, 2, s + 50) * 1.6 + HEAT_BIAS[climate]);

    const rugged = RUGGED(erosion);
    const worn = WORN(erosion);
    const river = Math.abs(weirdness); // 0 in the middle of a river bed
    const basin = smoothstep(-0.12, -0.34, altitude - (climate === 3 ? 0.12 : 0));
    const salt = worn * basin * smoothstep(0.75, 0.5, sand);

    // Mesas: fractal outline, split into blocks by Worley cracks, opened by the rivers.
    const crack = smoothstep(0.15, 0.03, worleyBorder(wx / 190, wz / 190, s + 60));
    const outline = fbm(wx / 330, wz / 330, 4, s + 70) * 1.3 + (rugged - 0.62) * 0.75 - crack * 0.4 - 0.075 * (1 - alpine);
    let mesa = MESA(outline) * smoothstep(0.05, 0.1, river);
    // Strata: hard layers stand out as small steps.
    const layer = mesa / 5.5;
    mesa = lerp(mesa, 5.5 * (Math.floor(layer) + smoothstep(0.1, 0.7, layer - Math.floor(layer))), 0.6);
    const rock = smoothstep(5, 9, mesa);
    const volcanic = climate === 3 ? smoothstep(0, 0.33, erosion * -1 + altitude * 0.45) : 0;
    const massif = alpine * (climate === 3 || climate === 5 ? 155 : 105)
      * (0.72 + 0.28 * rugged) * (0.78 + 0.22 * smoothstep(0.02, 0.35, river)) * (1 - basin);
    const badlands = 0.76 + (climate === 5 || climate === 1 ? 0.68 : 0.32) * alpine;
    const sea = climate === 0 || climate === 4 ? 1 : 0.38;
    const greatDune = erg * sea * 98 * duneProfile((x * WIND.x + z * WIND.z) / 620 + wx / 3100, 0.31)
      * smoothstep(0.4, 0.95, sand) * (1 - worn) * (1 - salt);

    const bed = smoothstep(0.085, 0.02, river) * (1 - 0.85 * sand * (1 - rugged)) * (1 - basin);
    const dunes = this.dunes(x, z, s) * sand * (1 - worn * 0.93) * (1 - rugged * 0.7) * (1 - rock) * (1 - 0.8 * bed) * (1 - salt);
    const gravel = Math.max((1 - smoothstep(0.1, 0.5, sand)) * (1 - salt), bed * 0.8) * (1 - rock);
    const detail = fbm(x / 48, z / 48, 4, s + 80) * (0.5 + 1.3 * rugged + 0.8 * gravel + 1.2 * rock) * (1 - 0.95 * salt);

    return {
      height: ALTITUDE(altitude) + 0.86 * dunes + greatDune + massif + mesa * badlands
        - bed * (6 + 10 * alpine) + detail * (0.85 + 0.32 * volcanic),
      rock, salt, gravel, heat, trail: bed, road: 0, axis: 0, width: 0, reserve: 0, mud: -volcanic,
    };
  }

  /** Height of the dunes where sand is plentiful. Three sizes, whose mix changes from place to place. */
  private dunes(x: number, z: number, s: number): number {
    const across = x * WIND.x + z * WIND.z;
    const bend = fbm(x / 430, z / 430, 2, s + 90) * 1.15;
    const kind = fbm(x / 900, z / 900, 2, s + 91) * 1.7;
    const crest = smoothstep(-0.5, 0.45, perlin(x / 150, z / 150, s + 92)); // uneven crests, with passes
    const giants = smoothstep(-0.1, 0.35, kind);
    const big = duneProfile(across / 135 + bend + perlin(x / 120, z / 120, s + 93) * 0.14, 0.27);
    const medium = duneProfile(across / 62 + bend * 1.9 + perlin(x / 70, z / 70, s + 94) * 0.2, 0.29);
    const small = duneProfile((across + x * 0.35) / 25 + bend * 3 + perlin(x / 40, z / 40, s + 95) * 0.35, 0.32);
    return big * giants * (7 + 14 * crest) + medium * (1 - 0.65 * giants) * (2 + 6.5 * crest) + small * 1.3 * (1 - 0.5 * big);
  }

  generate(cx: number, cz: number): ChunkData {
    const grid = SIDE + PAD * 2;
    const heights = new Float32Array(grid * grid);
    const hard = new Float32Array(grid * grid);
    const surface = new Float32Array(SIDE * SIDE * 4);
    const trail = new Float32Array(SIDE * SIDE);
    let routes: Float32Array | undefined;
    const reserved = new Uint8Array(SIDE * SIDE);
    const landmarks = this.landmarksNear(cx, cz);
    for (let j = 0; j < grid; j++) {
      for (let i = 0; i < grid; i++) {
        const [wx, wz] = [cx * CHUNK + (i - PAD) * CELL, cz * CHUNK + (j - PAD) * CELL];
        const p = this.place(wx, wz);
        // Sand banked against the rocks: their feet disappear into the desert instead of standing on it.
        for (const l of landmarks) {
          const sand = landmarkSand(l, wx, wz, WIND.x, WIND.z);
          if (sand > 0) p.height = lerp(p.height, Math.max(p.height, l.y - 0.4 * l.size + sand), smoothstep(0, 0.6 * l.size, sand));
        }
        heights[j * grid + i] = p.height;
        hard[j * grid + i] = p.reserve === 1 ? 2 : Math.max(p.rock, p.reserve);
        const [u, v] = [i - PAD, j - PAD];
        if (u < 0 || v < 0 || u >= SIDE || v >= SIDE) continue;
        surface.set([p.rock, p.salt, p.gravel, p.heat], (v * SIDE + u) * 4);
        const k = v * SIDE + u;
        trail[k] = p.trail;
        if (p.width || p.mud) {
          routes ??= new Float32Array(SIDE * SIDE * 4);
          routes[k * 4] = p.road;
          routes[k * 4 + 1] = p.axis;
          routes[k * 4 + 2] = p.width;
          routes[k * 4 + 3] = p.mud;
        }
        reserved[k] = p.reserve > 0.01 ? 1 : 0;
      }
    }
    slideSand(heights, hard, grid);

    const out = new Float32Array(SIDE * SIDE);
    const normals = new Float32Array(SIDE * SIDE * 3);
    for (let v = 0; v < SIDE; v++) {
      for (let u = 0; u < SIDE; u++) {
        const g = (v + PAD) * grid + u + PAD;
        const k = v * SIDE + u;
        out[k] = heights[g];
        const nx = heights[g - 1] - heights[g + 1];
        const nz = heights[g - grid] - heights[g + grid];
        const len = Math.hypot(nx, 2 * CELL, nz);
        normals.set([nx / len, (2 * CELL) / len, nz / len], k * 3);
      }
    }
    const own = landmarks.find((l) => Math.floor(l.x / CHUNK) === cx && Math.floor(l.z / CHUNK) === cz);
    return {
      cx, cz, heights: out, normals, surface, trail, routes: routes ?? new Float32Array(0), reserved, sites: this.atlas.sites(cx, cz),
      light: this.bakeLight(cx, cz, heights, grid, landmarks),
      landmark: own ? { ...own, ...meshLandmark(own) } : null,
    };
  }

  private landmarksNear(cx: number, cz: number): Landmark[] {
    const found: Landmark[] = [];
    const reach = LANDMARK_SHADOW; // m
    const cells = (c: number) => [Math.floor((c * CHUNK - reach) / LANDMARK_CELL), Math.floor(((c + 1) * CHUNK + reach) / LANDMARK_CELL)];
    const [x0, x1] = cells(cx);
    const [z0, z1] = cells(cz);
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        const key = `${x},${z}`;
        if (!this.landmarks.has(key)) {
          this.landmarks.set(key, landmarkInCell(x, z, LANDMARK_CELL, this.seed * 1000 + 200, (px, pz, roll) => this.landmarkSpot(px, pz, roll)));
        }
        const l = this.landmarks.get(key);
        if (l) found.push(l);
      }
    }
    return found;
  }

  /** Landmarks stand on open, fairly level ground, away from big dunes and the start. */
  private landmarkSpot(x: number, z: number, roll: number): { y: number; kind: Landmark['kind'] } | null {
    if (Math.hypot(x, z) < 110) return null;
    const p = this.place(x, z);
    if (p.reserve > 0 || Math.abs(p.width) > 0 || p.rock > 0.02 || p.salt > 0.5) return null;
    let [low, high] = [p.height, p.height];
    for (let k = 0; k < 8; k++) {
      const h = this.place(x + Math.cos(k * 0.785) * 15, z + Math.sin(k * 0.785) * 15).height;
      low = Math.min(low, h);
      high = Math.max(high, h);
    }
    if (high - low > 4.5) return null;
    return { y: (low + p.height) / 2, kind: roll < 0.6 ? 'arch' : 'mushroom' };
  }

  /**
   * When the sun reaches each vertex, morning and evening: the realtime shadow map only covers the
   * surroundings of the truck. The horizon is measured where the sun rises and where it sets.
   */
  private bakeLight(cx: number, cz: number, fine: Float32Array, grid: number, landmarks: Landmark[]): Float32Array {
    const reach = 260; // m
    const coarse = 8;
    const [x0, z0] = [cx * CHUNK - reach - coarse, cz * CHUNK - reach - coarse];
    const n = Math.ceil((CHUNK + 2 * (reach + coarse)) / coarse) + 2;
    const far = new Float32Array(n * n).fill(NaN); // only filled where a ray passes
    const farAt = (i: number, j: number) => {
      const k = j * n + i;
      if (Number.isNaN(far[k])) far[k] = this.place(x0 + i * coarse, z0 + j * coarse).height;
      return far[k];
    };
    const farHeight = (x: number, z: number) => {
      const [gx, gz] = [(x - x0) / coarse, (z - z0) / coarse];
      const [i, j] = [Math.floor(gx), Math.floor(gz)];
      return lerp(lerp(farAt(i, j), farAt(i + 1, j), gx - i), lerp(farAt(i, j + 1), farAt(i + 1, j + 1), gx - i), gz - j);
    };
    const casters = landmarks.filter((l) => Math.hypot(l.x - (cx + 0.5) * CHUNK, l.z - (cz + 0.5) * CHUNK) < LANDMARK_SHADOW + 100);

    /** Elevation of the relief (rad) toward the sun as it stands at `hour`. */
    const horizon = (u: number, v: number, hour: number): number => {
      const sun = sunDirection(hour);
      const flat = Math.hypot(sun.x, sun.z);
      const [dx, dz] = [sun.x / flat, sun.z / flat];
      const h = fine[(v + PAD) * grid + u + PAD];
      const [x, z] = [cx * CHUNK + u * CELL, cz * CHUNK + v * CELL];
      let slope = 0;
      for (let d = 3; d < reach; d *= 1.16) {
        let ground: number;
        if (d < PAD * CELL * 0.95) {
          const [gx, gz] = [u + PAD + (dx * d) / CELL, v + PAD + (dz * d) / CELL];
          const [i, j] = [Math.floor(gx), Math.floor(gz)];
          const k = j * grid + i;
          ground = lerp(lerp(fine[k], fine[k + 1], gx - i), lerp(fine[k + grid], fine[k + grid + 1], gx - i), gz - j);
        } else {
          ground = farHeight(x + dx * d, z + dz * d);
        }
        slope = Math.max(slope, (ground - h) / d);
      }
      return Math.atan(slope);
    };
    const hidden = (x: number, y: number, z: number, hour: number): boolean => {
      const sun = sunDirection(hour);
      const flat = Math.hypot(sun.x, sun.z);
      return casters.some((l) => landmarkShade(l, x, y, z, sun.x / flat, sun.y / flat, sun.z / flat) < 0.5);
    };

    const light = new Float32Array(SIDE * SIDE * 2);
    for (let v = 0; v < SIDE; v++) {
      for (let u = 0; u < SIDE; u++) {
        const [x, z] = [cx * CHUNK + u * CELL, cz * CHUNK + v * CELL];
        const y = fine[(v + PAD) * grid + u + PAD] + 0.2;
        for (const side of [-1, 1]) {
          // The sun climbs almost straight up: one look around 12° is enough, a second one corrects high horizons.
          let edge = horizon(u, v, 12 + side * hoursFromNoon(12 * DEG));
          if (edge > 22 * DEG) edge = horizon(u, v, 12 + side * hoursFromNoon(edge));
          let away = hoursFromNoon(edge);
          if (casters.length) {
            let seen = 0;
            for (const stop of SUN_STOPS) {
              const hours = hoursFromNoon(stop * DEG);
              if (hours > away) break;
              if (!hidden(x, y, z, 12 + side * hours)) {
                seen = hours;
                continue;
              }
              let blocked = hours;
              for (let n = 0; n < 4; n++) {
                const middle = (seen + blocked) / 2;
                if (hidden(x, y, z, 12 + side * middle)) blocked = middle;
                else seen = middle;
              }
              away = seen;
              break;
            }
          }
          light[(v * SIDE + u) * 2 + (side + 1) / 2] = 12 + side * away;
        }
      }
    }
    return light;
  }

  /** Move the origin to a good place to begin: sand, level, with several regions close by. */
  private findStart(): void {
    let best = -Infinity;
    for (let k = 0; k < 700; k++) {
      const x = (random(k, 1, this.seed) - 0.5) * 9000;
      const z = (random(k, 2, this.seed) - 0.5) * 9000;
      const here = this.raw(x, z);
      if (here.rock + here.salt + here.gravel > 0.15 || here.height > 29) continue;
      let [rock, salt, sand, spread] = [0, 0, 0, 0];
      for (let i = 0; i < 16; i++) {
        const reach = i < 4 ? 30 : i < 10 ? 170 : 380;
        const p = this.raw(x + Math.cos(i * 2.4) * reach, z + Math.sin(i * 2.4) * reach);
        if (i < 4) spread += Math.abs(p.height - here.height);
        else {
          rock += p.rock;
          salt += p.salt + p.gravel * 0.5;
          sand += Math.max(0, 1 - p.rock - p.salt - p.gravel);
        }
      }
      const score = Math.min(rock, 2.5) + Math.min(salt, 2) + Math.min(sand, 6) * 0.6 - spread * 0.15
        - Math.abs(this.raw(x, z + 640).height - here.height) * 0.035;
      if (score > best) {
        best = score;
        [this.offsetX, this.offsetZ, this.startHeight] = [x, z, here.height];
      }
    }
  }
}

/** Thermal erosion: wherever sand is steeper than its angle of repose, it slides down. Rock holds. */
function slideSand(heights: Float32Array, hard: Float32Array, grid: number): void {
  const delta = new Float32Array(heights.length);
  const around = [1, -1, grid, -grid];
  for (let step = 0; step < EROSION_STEPS; step++) {
    delta.fill(0);
    for (let j = 1; j < grid - 1; j++) {
      for (let i = 1; i < grid - 1; i++) {
        const k = j * grid + i;
        if (hard[k] > 0.98) continue;
        for (const o of around) {
          // Graded surfaces cannot receive material from an adjacent dune.
          if (hard[k + o] > 1) continue;
          const excess = heights[k] - heights[k + o] - REPOSE;
          if (excess <= 0) continue;
          const moved = excess * 0.22 * (1 - hard[k]);
          delta[k] -= moved;
          delta[k + o] += moved;
        }
      }
    }
    for (let k = 0; k < heights.length; k++) heights[k] += delta[k];
  }
}

/** One dune across the wind, 0 to 1: long gentle climb, sharp crest, short steep slip face. */
function duneProfile(phase: number, lee: number): number {
  const f = phase - Math.floor(phase);
  const up = 1 - lee;
  if (f < up) {
    const t = f / up;
    return t * t * (1.9 - 0.9 * t);
  }
  const t = (f - up) / lee;
  return 1 - t * (1.28 - 0.28 * t * t * t); // straight slope, eased at the foot
}

function landmarkShade(l: Landmark, x: number, y: number, z: number, dx: number, rise: number, dz: number): number {
  const along = (l.x - x) * dx + (l.z - z) * dz;
  const radius = LANDMARK_RADIUS * l.size;
  if (along < -radius || along > LANDMARK_SHADOW) return 1;
  if (Math.abs((l.x - x) * dz - (l.z - z) * dx) > radius) return 1;
  const len = Math.hypot(1, rise);
  let lit = 1;
  for (let t = Math.max(0.5, (along - radius) * len), n = 0; n < 40 && t < (along + radius) * len; n++) {
    const d = landmarkDistance(l, x + (dx * t) / len, y + (rise * t) / len, z + (dz * t) / len);
    lit = Math.min(lit, d / (0.05 * t + 0.1));
    if (lit <= 0) return 0;
    t += Math.max(d * 0.7, 0.5);
  }
  return lit;
}
