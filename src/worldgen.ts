import { type Atlas, type Site, SPACING } from './atlas';
import { type BiomeMap, biomeMapOf, COUNT, type Generation, LATEST, strongest, type Weights } from './biome-map';
import { type Biome, BIOMES } from './biomes';
import { CLIFF, type Feature, featureIn, featureOf, shapeOf } from './features';
import { Geography, type Region } from './geography';
import { GridAtlas } from './grid-atlas';
import { Network, type Triangle, triangleOf } from './network';
import { NetworkAtlas } from './network-atlas';
import { distanceTo, type Landmark, landmarkInCell, type LandmarkMesh, LANDMARK_RADIUS, LANDMARK_SHADOW, landmarkSand, meshLandmark } from './landmarks';
import { hoursFromNoon, sunDirection } from './sun';
import { fbm, lerp, perlin, random, smoothstep, spline, worleyBorder } from './noise';

/**
 * The desert, as a pure function of a seed. Runs in workers (no three.js here).
 *
 * The map of the deserts comes first (biome-map.ts), then the geography (geography.ts): regions a few kilometers wide, each with the recipe of
 * a kind of relief (biomes.ts), blended at their borders. Then, like Minecraft's multi-noise, five slow,
 * independent noise maps vary the recipe from place to place, through transfer curves.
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
/** Elevations (degrees) where the shadow of a landmark is looked for, the last one is the horizon. */
const SUN_STOPS = [80, 64, 50, 38, 28, 20, 13, 7, 2];
/** The deserts blend over more than a kilometre: a few points per tile are enough, straight lines in between. */
const KNOT = 16; // cells
const KNOTS = CELLS / KNOT + 1;
const NO_BIOMES = new Uint8Array(0);
const START = { flat: 16, blend: 60 }; // m, level ground at the start

const ALTITUDE = spline([[-0.8, -20], [-0.4, -9], [-0.12, -1], [0.12, 2], [0.28, 15], [0.6, 22], [0.9, 34]]);
const RUGGED = spline([[-0.45, 1], [-0.22, 0.75], [-0.02, 0], [1, 0]]);
const WORN = spline([[0.08, 0], [0.32, 1]]);
const SAND = spline([[-0.4, 0], [-0.12, 0.45], [0.15, 0.9], [0.4, 1]]);
// Talus at the foot, cliff, ledge, second cliff, flat top.
const MESA = spline([[0.16, 0], [0.3, 6], [0.335, 9], [0.39, 27], [0.56, 31], [0.6, 47], [1.1, 52]]);

/** Edge of the tablelands, from the share of the region to the share of the height: two walls and a ledge. */
const BRINK = spline([[0.36, 0], [0.47, 0.1], [0.49, 0.16], [0.512, 0.54], [0.565, 0.58], [0.59, 0.97], [0.62, 1]]);
const TABLE = 84; // m, height of the tablelands
/** Canyons: m from the middle to the foot of the walls, across the walls, and across the slopes where one can climb out. */
const CANYON = { least: 9, most: 30, wall: 38, ramp: 250 };

/** Steepest slope of `fbm` with two octaves, per unit, with some margin: 3.81 is the most seen over ten million places. */
const STEEPEST = 5;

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
  /** Shares of the deserts at each vertex, 0..255, 8 numbers of which the first ones serve. Empty: all of it is in `climate`. */
  biomes: Uint8Array;
  climate: number;
  landmark: (LandmarkMesh & Landmark) | null;
}

export class World {
  private offsetX = 0;
  private offsetZ = 0;
  private startHeight = 0;
  private readonly landmarks = new Map<string, Landmark | null>();

  private readonly features = new Map<string, Feature[]>();
  private readonly shapes = new Map<string, Feature | null>();
  private readonly network: Network | null = null;
  private featureI = NaN;
  private featureJ = NaN;
  private featuresHere: Feature[] = [];
  private settled = false; // the start is chosen, features have their place

  readonly atlas: Atlas;
  private readonly biomes: BiomeMap;
  private readonly geography: Geography;

  constructor(readonly seed: number, readonly gen: Generation = LATEST) {
    this.biomes = biomeMapOf(seed, gen);
    this.geography = new Geography(seed * 1000 + 400, this.biomes);
    this.findStart();
    const height = (x: number, z: number, shapes = true) => (!x && !z ? this.startHeight : this.raw(x + this.offsetX, z + this.offsetZ, shapes).height);
    const formAt = (x: number, z: number) => this.region(x, z).kind.form, themesAt = (x: number, z: number) => this.biomeAt(x, z).themes;
    if (gen > 2) {
      const network = new Network(seed, (x, z) => height(x, z, false), formAt, (a, b) => {
        const { theme } = this.atlas.programme(a.i, a.j);
        return theme !== 'open' && theme === this.atlas.programme(b.i, b.j).theme;
      });
      this.network = network;
      this.atlas = new NetworkAtlas(seed, height, network, (t) => this.shapeIn(t), formAt, themesAt, (x, z) => this.climateAt(x, z));
    } else this.atlas = new GridAtlas(seed, height, (i, j) => this.feature(i, j), formAt, themesAt);
    this.settled = true;
  }

  /** Same place, same world: the seed is not enough since the generator has versions. */
  is(seed: number, gen: Generation): boolean { return this.seed === seed && this.gen === gen; }

  /** Shares of the deserts that meet here, in the order of BIOMES. Read it at once: the array is used again. */
  biomesAt(x: number, z: number): Weights { return this.biomes.weights(x + this.offsetX, z + this.offsetZ); }
  /** Number of the desert that rules here. */
  climateAt(x: number, z: number): number { return strongest(this.biomesAt(x, z)); }
  biomeAt(x: number, z: number): Biome { return BIOMES[this.climateAt(x, z)]; }

  /** The great shapes that reach a road district. */
  featuresOf(i: number, j: number): Feature[] {
    if (i === this.featureI && j === this.featureJ) return this.featuresHere;
    const key = `${i},${j}`;
    let found = this.features.get(key);
    if (!found) {
      if (this.network) found = this.shapesNear(this.network, i, j);
      else {
        // What may stand there depends on the desert in the middle of the district, whatever the size of the thing.
        const rules = this.biomeAt((i + 0.5) * SPACING, (j + 0.5) * SPACING - 512).features;
        const feature = featureOf(i, j, i * SPACING, j * SPACING - 512, this.seed * 1000 + 600, rules, (x, z) => this.region(x, z).kind.form, this.gen > 1);
        found = feature ? [feature] : [];
      }
      this.features.set(key, found);
    }
    [this.featureI, this.featureJ, this.featuresHere] = [i, j, found];
    return found;
  }
  /** The one of a district, in the worlds where roads follow a grid. */
  feature(i: number, j: number): Feature | null { return this.featuresOf(i, j)[0] ?? null; }

  /** The one around a place, seen in world coordinates. */
  featureAt(x: number, z: number): Feature | null {
    const all = this.featuresOf(Math.floor(x / SPACING), Math.floor((z + 512) / SPACING));
    if (!this.network) return all[0] ?? null;
    for (const f of all) if ((x - f.x) ** 2 + (z - f.z) ** 2 < f.radius ** 2) return f;
    return null;
  }

  private shapesNear({ mesh }: Network, i: number, j: number): Feature[] {
    const found = new Set<Feature>(), [x0, z0] = [i * SPACING, j * SPACING - 512];
    for (let p = i - 1; p <= i + 2; p++) for (let q = j - 1; q <= j + 2; q++) {
      const n = mesh.node(p, q);
      for (const o of mesh.ring(n)) {
        const t = triangleOf(n, o, mesh.rightOf(n, o));
        if (t.x < x0 - t.radius || t.x > x0 + SPACING + t.radius || t.z < z0 - t.radius || t.z > z0 + SPACING + t.radius) continue;
        const f = this.shapeIn(t);
        if (f) found.add(f);
      }
    }
    return [...found];
  }

  /** The great shape standing between three junctions, clear of the roads around and of the railways. */
  private shapeIn(t: Triangle): Feature | null {
    let shape = this.shapes.get(t.key);
    if (shape === undefined) {
      const { mesh } = this.network!, link = mesh.link(mesh.node(0, 0), mesh.node(0, 1)), start = t.key === triangleOf(link.a, link.b, link.right).key;
      const roll = (n: number) => random(Math.round(t.x), Math.round(t.z), this.seed * 1000 + 600 + n);
      shape = this.network!.crossed(t) ? null : featureIn(t, 175, this.biomeAt(t.x, t.z).features, (x, z) => this.region(x, z).kind.form, roll, start);
      this.shapes.set(t.key, shape);
    }
    return shape;
  }

  /** Terrain before sand slides, with the level start area. */
  place(x: number, z: number): Place {
    const p = this.raw(x + this.offsetX, z + this.offsetZ);
    const r = Math.hypot(x, z);
    if (r < START.blend) p.height = lerp(this.startHeight, p.height, smoothstep(START.flat, START.blend, r));
    this.atlas.shape(p, x, z);
    return p;
  }

  /** The region around a place, whatever stands there. */
  region(x: number, z: number, current?: Region): Region {
    return this.geography.region(x + this.offsetX, z + this.offsetZ, current);
  }

  /** The relief alone, without roads, and without the great `shapes` when they are being placed. */
  private raw(x: number, z: number, shapes = true): Place {
    const s = this.seed * 1000;
    const r = this.geography.at(x, z);
    // Domain warping: bend the coordinates so that no region border or river is ever straight.
    const wx = x + 90 * fbm(x / 520, z / 520, 3, s + 1);
    const wz = z + 90 * fbm(x / 520, z / 520, 3, s + 2);

    const altitude = fbm(wx / 1900, wz / 1900, 3, s + 10) * 1.7;
    const erosion = fbm(wx / 1050, wz / 1050, 3, s + 20) * 1.5;
    const weirdness = fbm(wx / 820, wz / 820, 3, s + 40) * 1.6;
    const river = Math.abs(weirdness); // 0 in the middle of a river bed
    const rugged = RUGGED(erosion);
    const worn = WORN(erosion);
    const heat = smoothstep(-0.45, 0.45, fbm(x / 2300, z / 2300, 2, s + 50) * 1.3 + r.heat);
    let sand = SAND(fbm(wx / 1250, wz / 1250, 3, s + 30) * 1.1 + r.sand);

    // Dead flat pans, whose shores wander.
    let salt = r.salt > 0 ? smoothstep(0.42, 0.62, r.salt + 0.22 * erosion) : 0;
    const basin = smoothstep(-0.12, -0.34, altitude);
    if (r.lakes > 0) salt = Math.max(salt, r.lakes * worn * basin * smoothstep(0.75, 0.5, sand));
    const live = 1 - salt;
    const level = r.base + ALTITUDE(altitude) * r.swell * (1 - 0.85 * r.salt); // now: looking for a great shape asks for other places, and `r` with them
    let height = level;

    // Mountain chains: spines several kilometers long, side by side, with spurs, ravines and a gravel skirt.
    let rock = 0, skirt = 0;
    if (r.range > 0) {
      const spine = 1 - Math.abs(perlin((wx * 0.94 + wz * 0.34) / 2100, (wz * 0.94 - wx * 0.34) / 5600, s + 55)) * 3;
      const strength = r.range * live;
      const crest = Math.max(0, (spine - 0.05) / 0.95) ** 1.1;
      skirt = smoothstep(-0.9, 0.4, spine) * Math.min(1, r.range / 60);
      if (crest > 0) {
        const spurs = 1 - Math.abs(perlin(wx / 520, wz / 520, s + 56)) * 2.1;
        const ravines = 1 - Math.abs(perlin(wx / 190, wz / 190, s + 57)) * 2.1;
        const passes = 0.55 + 0.45 * smoothstep(-0.35, 0.3, perlin(x / 1500, z / 1500, s + 58));
        height += strength * crest * passes * (0.72 + 0.34 * spurs + 0.13 * ravines);
        rock = smoothstep(0.09, 0.2, crest * (0.7 + 0.5 * spurs + 0.2 * ravines)) * smoothstep(20, 60, r.range) * live;
      }
      height += 0.09 * strength * skirt;
      sand *= 1 - 0.5 * skirt;
    }

    // Mesas: fractal outline, split into blocks by Worley cracks, opened by the rivers.
    if (r.mesa > 0) {
      let outline = 0;
      if (r.bold < 1) {
        const crack = smoothstep(0.15, 0.03, worleyBorder(wx / 190, wz / 190, s + 60));
        outline = (1 - r.bold) * (fbm(wx / 330, wz / 330, 4, s + 70) * 1.3 + (rugged - 0.62) * 0.75 - crack * 0.4 - 0.075);
      }
      if (r.bold > 0) {
        const crack = smoothstep(0.16, 0.07, worleyBorder(wx / 620, wz / 620, s + 61));
        outline += r.bold * (fbm(wx / 980, wz / 980, 2, s + 71) * 1.1 + 0.1 * perlin(wx / 120, wz / 120, s + 72) - crack * 0.7);
      }
      outline += r.cover;
      let mesa = MESA(outline) * smoothstep(0.05, 0.1, river) * live;
      if (mesa > 0) {
        // Strata: hard layers stand out as small steps.
        const layer = mesa / 5.5;
        mesa = lerp(mesa, 5.5 * (Math.floor(layer) + smoothstep(0.1, 0.7, layer - Math.floor(layer))), 0.6);
        rock = Math.max(rock, smoothstep(5, 9, mesa) * smoothstep(0.1, 0.4, r.mesa));
        height += mesa * r.mesa;
      }
    }
    // Tablelands, cut by two networks of canyons that cross each other: whoever enters by one finds a way out.
    let gorge = 0;
    if (r.table > 0) {
      const rise = BRINK(r.table + 0.2 * fbm(wx / 640, wz / 640, 2, s + 73));
      if (rise > 0) {
        const half = lerp(CANYON.least, CANYON.most, smoothstep(-0.45, 0.45, perlin(x / 420, z / 420, s + 74)));
        const ramp = smoothstep(0.22, 0.42, perlin(x / 560, z / 560, s + 75));
        const wall = this.canyon(x, z, s, half + (ramp > 0 ? CANYON.ramp : CANYON.wall)) - half;
        const cut = lerp(CLIFF(wall / CANYON.wall), smoothstep(-0.12, 1, wall / CANYON.ramp), ramp);
        const top = rise * cut;
        const layer = top * 15;
        height += TABLE * lerp(top, (Math.floor(layer) + smoothstep(0.1, 0.7, layer - Math.floor(layer))) / 15, 0.6 * (1 - ramp)) * live;
        // Bare walls, then sand and bare slabs in turn on the top.
        const bare = lerp(1 - 0.8 * ramp, 0.75 * smoothstep(-0.05, 0.3, weirdness), smoothstep(0.93, 0.98, top));
        rock = Math.max(rock, smoothstep(0.03, 0.1, top) * bare * live);
        gorge = rise * smoothstep(5, -4, wall);
      }
    }
    let basalt = r.basalt > 0 ? smoothstep(0.42, 0.6, r.basalt * 0.95 + 0.28 * weirdness) * live : 0;

    // Giant dunes. Where the wind keeps one direction they line up along it, otherwise they are waves across it.
    const along = x * WIND.x + z * WIND.z;
    let giant = 0;
    if (r.waves > 0) {
      const wave = duneProfile(along / 640 + wx / 3100 + 0.5 * perlin(x / 1000, z / 1000, s + 96), 0.31);
      const uneven = 0.25 + 0.9 * smoothstep(-0.5, 0.4, perlin(x / 620, z / 620, s + 97));
      giant += r.waves * Math.max(0, wave * 1.22 - 0.22) * uneven;
    }
    if (r.lines > 0) {
      const phase = (x * WIND.z - z * WIND.x) / 860 + 0.22 * perlin(x / 800, z / 800, s + 98) + 0.05 * perlin(x / 210, z / 210, s + 99);
      const side = 1 - Math.abs(2 * (phase - Math.floor(phase)) - 1); // 0 in the corridor, 1 on the crest
      const body = Math.max(0, (side - 0.26) / 0.74);
      giant += r.lines * body ** 1.2 * (0.68 + 0.42 * smoothstep(-0.5, 0.45, perlin(along / 620, Math.floor(phase) * 7.3, s + 100)));
      const hollow = smoothstep(0.24, 0.12, side) * smoothstep(0.02, 0.2, perlin(along / 900, Math.floor(phase + 0.5) * 5.1, s + 101)) * r.pans;
      salt = Math.max(salt, hollow * smoothstep(0.5, 0.9, r.pans));
      height -= 4 * hollow;
    }
    giant *= (1 - rock) * live * smoothstep(0.3, 0.7, sand);

    const dry = smoothstep(0.085, 0.02, river) * (1 - 0.85 * sand * (1 - rugged)) * (1 - basin) * (1 - salt);
    const bed = Math.max(dry * (1 - r.table), gorge);
    let dunes = 0;
    if (r.dunes > 0) dunes = this.dunes(x, z, s) * r.dunes * sand * (1 - worn * 0.6) * (1 - rugged * 0.5) * (1 - rock) * (1 - 0.8 * bed) * (1 - salt);
    let gravel = Math.max((1 - smoothstep(0.1, 0.5, sand)) * (1 - salt), bed * 0.8) * (1 - rock);
    const detail = fbm(x / 48, z / 48, 4, s + 80) * (0.5 + 1.3 * rugged + 0.8 * gravel + 1.2 * rock) * (1 - 0.95 * salt) * r.rough;

    height += 0.86 * dunes + giant - bed * (1 - gorge) * 6 * Math.min(1, r.swell * 1.5) + detail * (0.85 + 0.32 * basalt) * (1 - 0.7 * gorge);
    const feature = shapes && this.settled ? this.featureAt(x - this.offsetX, z - this.offsetZ) : null;
    const shape = feature && shapeOf(feature, x - this.offsetX, z - this.offsetZ);
    if (shape) {
      height = lerp(height, level + detail * 0.8, shape.cover) + shape.height;
      rock = Math.max(rock * (1 - shape.cover), shape.rock);
      basalt = Math.max(basalt, shape.basalt);
      if (shape.basalt) salt *= 1 - shape.basalt;
      gravel = Math.max(gravel * (1 - shape.rock), 0.6 * shape.basalt);
      return { height, rock, salt: salt * (1 - shape.cover), gravel, heat, trail: Math.max(bed * (1 - shape.cover), shape.floor), road: 0, axis: 0, width: 0, reserve: 0, mud: -basalt };
    }

    return {
      height, rock, salt, gravel, heat, trail: bed, road: 0, axis: 0, width: 0, reserve: 0, mud: -basalt,
    };
  }

  /**
   * Meters to the middle of the closest canyon. Its line is where a slow noise changes sign:
   * value over slope is a distance. Beyond `range`, only known to be further.
   */
  private canyon(x: number, z: number, s: number, range: number): number {
    let nearest = Infinity;
    for (const [seed, size] of [[s + 76, 2000], [s + 78, 2900]]) {
      const here = fbm(x / size, z / size, 2, seed);
      if (Math.abs(here) * size > STEEPEST * range) continue;
      const slope = Math.hypot(fbm((x + 6) / size, z / size, 2, seed) - here, fbm(x / size, (z + 6) / size, 2, seed) - here) / 6;
      nearest = Math.min(nearest, Math.abs(here) / Math.max(slope, 0.35 / size));
    }
    return nearest;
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

  generate(cx: number, cz: number, pad = PAD): ChunkData {
    const grid = SIDE + pad * 2;
    const heights = new Float32Array(grid * grid);
    const hard = new Float32Array(grid * grid);
    const surface = new Float32Array(SIDE * SIDE * 4);
    const trail = new Float32Array(SIDE * SIDE);
    let routes: Float32Array | undefined;
    const reserved = new Uint8Array(SIDE * SIDE);
    const landmarks = this.landmarksNear(cx, cz);
    for (let j = 0; j < grid; j++) {
      for (let i = 0; i < grid; i++) {
        const [wx, wz] = [cx * CHUNK + (i - pad) * CELL, cz * CHUNK + (j - pad) * CELL];
        const p = this.place(wx, wz);
        // Sand banked against the rocks: their feet disappear into the desert instead of standing on it.
        for (const l of landmarks) {
          const sand = landmarkSand(l, wx, wz, WIND.x, WIND.z);
          if (sand > 0) p.height = lerp(p.height, Math.max(p.height, l.y - 0.4 * l.size + sand), smoothstep(0, 0.6 * l.size, sand));
        }
        heights[j * grid + i] = p.height;
        hard[j * grid + i] = p.reserve === 1 ? 2 : Math.max(p.rock, p.reserve);
        const [u, v] = [i - pad, j - pad];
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
        const g = (v + pad) * grid + u + pad;
        const k = v * SIDE + u;
        out[k] = heights[g];
        const nx = heights[g - 1] - heights[g + 1];
        const nz = heights[g - grid] - heights[g + grid];
        const len = Math.hypot(nx, 2 * CELL, nz);
        normals.set([nx / len, (2 * CELL) / len, nz / len], k * 3);
      }
    }
    const { biomes, climate } = this.bakeBiomes(cx, cz);
    const own = landmarks.find((l) => Math.floor(l.x / CHUNK) === cx && Math.floor(l.z / CHUNK) === cz);
    return {
      cx, cz, heights: out, normals, surface, biomes, climate, trail, routes: routes ?? new Float32Array(0), reserved, sites: this.atlas.sites(cx, cz),
      light: this.bakeLight(cx, cz, heights, grid, landmarks, pad),
      landmark: own ? { ...own, ...meshLandmark(own) } : null,
    };
  }

  private bakeBiomes(cx: number, cz: number): { biomes: Uint8Array; climate: number } {
    const knots: number[][] = [];
    for (let j = 0; j < KNOTS; j++) for (let i = 0; i < KNOTS; i++) knots.push(Array.from(this.biomesAt(cx * CHUNK + i * KNOT * CELL, cz * CHUNK + j * KNOT * CELL)));
    const climate = strongest(knots[(knots.length - 1) / 2]);
    if (knots.every((w) => w[climate] === 1)) return { biomes: NO_BIOMES, climate };
    const biomes = new Uint8Array(SIDE * SIDE * 8);
    for (let v = 0; v < SIDE; v++) for (let u = 0; u < SIDE; u++) {
      const i = Math.min(KNOTS - 2, Math.floor(u / KNOT)), j = Math.min(KNOTS - 2, Math.floor(v / KNOT)), k = j * KNOTS + i, s = u / KNOT - i, t = v / KNOT - j;
      for (let n = 0; n < COUNT; n++) {
        biomes[(v * SIDE + u) * 8 + n] = Math.round(255 * lerp(lerp(knots[k][n], knots[k + 1][n], s), lerp(knots[k + KNOTS][n], knots[k + KNOTS + 1][n], s), t));
      }
    }
    return { biomes, climate };
  }

  /** Those whose sand or shadow may reach a tile. */
  landmarksNear(cx: number, cz: number): Landmark[] {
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
    if (p.reserve > 0 || Math.abs(p.width) > 0 || p.rock > 0.02 || p.salt > 0.5 || p.trail > 0.3) return null;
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
  private bakeLight(cx: number, cz: number, fine: Float32Array, grid: number, landmarks: Landmark[], pad: number): Float32Array {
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
      const h = fine[(v + pad) * grid + u + pad];
      const [x, z] = [cx * CHUNK + u * CELL, cz * CHUNK + v * CELL];
      let slope = 0;
      for (let d = 3; d < reach; d *= 1.16) {
        let ground: number;
        if (d < pad * CELL * 0.95) {
          const [gx, gz] = [u + pad + (dx * d) / CELL, v + pad + (dz * d) / CELL];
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
        const y = fine[(v + pad) * grid + u + pad] + 0.2;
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

  /**
   * Move the origin to a good place to begin: level sand, looking out on what makes this desert. It is the desert
   * around the origin of the geography, well inside, so that none is favoured for having better views.
   */
  private findStart(): void {
    const home = this.biomes.dominant(0, 0);
    if (!this.seekStart(BIOMES[home], (x, z) => this.biomes.weights(x, z)[home] > 0.999)
      && !this.seekStart(BIOMES[home], () => true)) this.startHeight = this.raw(0, 0).height;
  }

  private seekStart({ view }: Biome, allowed: (x: number, z: number) => boolean): boolean {
    let best = -Infinity;
    for (let k = 0; k < 900; k++) {
      const x = (random(k, 1, this.seed) - 0.5) * 16000;
      const z = (random(k, 2, this.seed) - 0.5) * 16000;
      if (!allowed(x, z)) continue;
      const here = this.raw(x, z);
      if (here.rock + here.salt + here.gravel * 0.4 > 0.45) continue;
      // The road runs along Z: whatever it would have to cut through counts against the place.
      let cut = 0;
      for (const [dx, dz] of [[25, 0], [-25, 0], [0, 45], [0, -90], [0, -300], [0, 180], [0, 330], [0, 640], [0, 1000]]) {
        cut += Math.min(30, Math.abs(this.raw(x + dx, z + dz).height - here.height)) * (Math.abs(dz) < 200 ? 0.12 : 0.03);
        if (cut > 8) break;
      }
      if (cut > 8) continue;
      let sight = 0;
      for (let i = 0; i < 18; i++) {
        // Mostly ahead, on both sides of the road.
        const angle = (i % 2 ? 1 : -1) * (0.3 + 1.1 * random(i, 3, 7)), reach = 170 + 34 * i;
        const p = this.raw(x + Math.sin(angle) * reach, z + Math.cos(angle) * reach);
        sight += Math.min(1.6, view.rock * p.rock * 0.5 + view.salt * p.salt * 0.4 - view.basalt * p.mud * 0.3
          + view.high * Math.max(0, p.height - here.height - 8) / 50);
      }
      const score = sight * 0.5 - cut;
      if (score > best) {
        best = score;
        [this.offsetX, this.offsetZ, this.startHeight] = [x, z, here.height];
      }
    }
    return best > -Infinity;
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
  const len = Math.hypot(1, rise), distance = distanceTo(l);
  let lit = 1;
  for (let t = Math.max(0.5, (along - radius) * len), n = 0; n < 40 && t < (along + radius) * len; n++) {
    const d = distance(x + (dx * t) / len, y + (rise * t) / len, z + (dz * t) / len);
    lit = Math.min(lit, d / (0.05 * t + 0.1));
    if (lit <= 0) return 0;
    t += Math.max(d * 0.7, 0.5);
  }
  return lit;
}
