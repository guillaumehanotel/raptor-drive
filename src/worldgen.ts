import { type Atlas, SPACING } from './atlas';
import { type BiomeMap, biomeMapOf, type Generation, LATEST, strongest, type Weights } from './biome-map';
import { type Biome, BIOMES, LAGOON } from './biomes';
import { CLIFF, type Feature, featureIn, type FeatureKind, featureOf, shapeOf } from './features';
import { Geography, type Region } from './geography';
import { GridAtlas } from './grid-atlas';
import { Network, type Triangle, triangleOf } from './network';
import { NetworkAtlas } from './network-atlas';
import { GIANT, type Landmark, landmarkInCell, LANDMARK_RADIUS, LANDMARK_REACH, LANDMARK_SHADOW, shadowOf } from './landmarks';
import { type Step, stepAt } from './ledges';
import { type Ridge, ridgeAt, ridgeLand } from './ridges';
import { Outcrops, type Stand, type Standing, type Stone } from './outcrops';
import { fbm, hash, lerp, perlin, random, smoothstep, spline, worleyBorder } from './noise';
import { type Around, FITS, type Natural, type Opening, openingOf } from './start-scenarios';
import { infestation, sculpt, SPAN, Tableaux } from './tableaux';
import { follows } from './themes';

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
export const CHUNK = 128; // m
export const CELLS = 64; // per chunk side
export const CELL = CHUNK / CELLS;
export const SIDE = CELLS + 1;

/** Horizontal wind (x, z): gentle dune slopes face it, steep ones look away. */
export const WIND = { x: 0.414, z: 0.91 };

const LANDMARK_CELL = 520; // m
/** m: at most one giant in each, an arch astride a road or roots of the Chiendent come out of the ground. From the fifth generation on. */
const GIANT_CELL = 1150;
/** The rocks of each desert, in the order of BIOMES, and how many of the places that could have a family have one. */
const STONES: { stone: Stone; crowd: number }[] = [
  { stone: 'tower', crowd: 0.4 }, { stone: 'pile', crowd: 0.85 }, { stone: 'whale', crowd: 0.62 },
  { stone: 'cone', crowd: 0.55 }, { stone: 'whale', crowd: 0.16 }, { stone: 'tower', crowd: 0.75 },
];
const MOJAVE = 1, OUTBACK = 2, ATACAMA = 3; // in the order of BIOMES
const CLEARING = 520; // m of open ground around a great shape, where no ridge rises
const FLARE = { foot: 9, gain: 1.08 }; // m of height over which a ridge leaves the plain; what it grows to make up for it
/** The great shapes that keep a court of lesser rocks around them. */
const COURTS: FeatureKind[] = ['split', 'gates', 'monolith', 'dryfall', 'cirque', 'forest', 'amphitheatre'];
const START = { flat: 16, blend: 60 }; // m, level ground at the start

const VALE = 34; // m, how deep the valley of a dry river is at its deepest
const WALL = 0.5; // of that depth, how much falls at once where the valley is a canyon
// The vleis of the Namib, white pans closed in by the dunes: one in most cells of `cell` m, `least` to `most` m long from
// its middle to its end, the dunes back at their full height `rise` m from its shore.
const VLEI = { cell: 2000, share: 0.75, least: 190, most: 330, rise: 330 };
const ALTITUDE = spline([[-0.8, -20], [-0.4, -9], [-0.12, -1], [0.12, 2], [0.28, 15], [0.6, 22], [0.9, 34]]);
const RUGGED = spline([[-0.45, 1], [-0.22, 0.75], [-0.02, 0], [1, 0]]);
const WORN = spline([[0.08, 0], [0.32, 1]]);
const SAND = spline([[-0.4, 0], [-0.12, 0.45], [0.15, 0.9], [0.4, 1]]);
// Talus at the foot, cliff, ledge, second cliff, flat top.
const MESA = spline([[0.16, 0], [0.3, 6], [0.335, 9], [0.39, 27], [0.56, 31], [0.6, 47], [1.1, 52]]);
/** From generation 5 on: the foot keeps its place, then a cone of rubble, the wall of the hard cap, and its top. In 0..1 each. */
const APRON = spline([[0.16, 0], [0.3, 6]]), TALUS = spline([[0.3, 0], [0.4, 1]]), CAP = spline([[0.4, 0], [0.418, 0.9], [0.5, 1]]);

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
  /** m to the closest road or building, once the roads are cut. */
  away?: number;
  /** 0..1: how much the banks of a road have reshaped the ground, once the roads are cut. */
  bank?: number;
  /** 0..1: how much of a mountain chain stands here. Its skirt does not count: foothills come up through it. */
  massif?: number;
  /** Share of the Chiendent on the surface, from the fifth generation on. */
  blight?: number;
  /** Height of the windward rim of a clay pan, applied after cutting the roads. */
  rim?: number;
}

export class World {
  private offsetX = 0;
  private offsetZ = 0;
  private startHeight = 0;
  /** How the drive begins, from generation 4 on. */
  opening: Opening | null = null;
  private arch: Landmark | null = null;
  private readonly landmarks = new Map<string, Landmark | null>();
  private readonly giants = new Map<string, Landmark | null>();

  private readonly features = new Map<string, Feature[]>();
  private readonly shapes = new Map<string, Feature | null>();
  private readonly reaches = new WeakMap<Feature, { x: number; z: number; radius: number }>();
  private readonly network: Network | null = null;
  private featureI = NaN;
  private featureJ = NaN;
  private featuresHere: Feature[] = [];
  private settled = false; // the start is chosen, features have their place
  private seeking = true; // the start is being looked for: on the broad relief, as it was before the dry rivers cut their valleys
  /** From generation 5 on: the rocks that stand between a pebble and a mesa. */
  private outcrops: Outcrops | null = null;

  readonly tableaux?: Tableaux;
  readonly atlas: Atlas;
  private readonly biomes: BiomeMap;
  private readonly geography: Geography;

  /** `biomes`: a map of the deserts of its own, for a world with borders (src/realm). */
  constructor(readonly seed: number, readonly gen: Generation = LATEST, biomes: BiomeMap = biomeMapOf(seed, gen)) {
    this.biomes = biomes;
    this.geography = new Geography(seed * 1000 + 400, this.biomes);
    this.findStart();
    this.seeking = false;
    if (gen > 4) this.startHeight = this.raw(this.offsetX, this.offsetZ).height; // (a valley may run there)
    const height = (x: number, z: number, shapes = true) => (!x && !z ? this.startHeight : this.raw(x + this.offsetX, z + this.offsetZ, shapes).height);
    const formAt = (x: number, z: number) => this.region(x, z).kind.form, themesAt = (x: number, z: number) => this.biomeAt(x, z).themes;
    if (gen > 2) {
      const network = new Network(seed, (x, z) => height(x, z, false), formAt, (a, b) => {
        const [p, q] = [a, b].map((n) => this.atlas.programme(n.i, n.j));
        return p.theme === 'open' || p.theme !== q.theme ? 0 : this.opening && follows(p, q) ? 0.55 : 0.2;
      }, this.opening?.mirror);
      this.network = network;
      this.atlas = new NetworkAtlas(seed, height, (x, z) => height(x, z, false), network, (t) => this.shapeIn(t), formAt, themesAt, (x, z) => this.climateAt(x, z), this.opening, gen > 4);
    } else this.atlas = new GridAtlas(seed, height, (i, j) => this.feature(i, j), formAt, themesAt);
    this.settled = true;
    if (gen > 4) this.outcrops = new Outcrops(seed * 1000 + 700, (x, z) => this.standAt(x, z), (x, z) => this.clearance(x, z));
    if (gen > 4) this.tableaux = new Tableaux(this, (x, z) => this.raw(x + this.offsetX, z + this.offsetZ), (x, z) => {
      let gap = Infinity;
      for (const f of this.featuresOf(Math.floor(x / SPACING), Math.floor((z + 512) / SPACING))) gap = Math.min(gap, Math.hypot(x - f.x, z - f.z) - f.radius);
      return gap;
    });
    const arch = this.opening?.arch;
    if (arch) this.arch = { ...arch, y: this.place(arch.x, arch.z).height };
  }

  /** Where (0, 0) stands in the geography. */
  get origin(): { x: number; z: number } { return { x: this.offsetX, z: this.offsetZ }; }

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
      if (this.features.size >= 256) this.features.delete(this.features.keys().next().value!);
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
    const around = this.opening?.shape;
    if (around && Math.abs(around.x - x0 - SPACING / 2) < SPACING / 2 + around.radius && Math.abs(around.z - z0 - SPACING / 2) < SPACING / 2 + around.radius) found.add(around);
    return [...found];
  }

  /** The great shape standing between three junctions, clear of the roads around and of the railways. */
  private shapeIn(t: Triangle): Feature | null {
    let shape = this.shapes.get(t.key);
    if (shape === undefined) {
      const { mesh } = this.network!, link = mesh.link(mesh.node(0, 0), mesh.node(0, 1)), { opening } = this, start = t.key === triangleOf(link.a, link.b, opening?.mirror ? link.left : link.right).key;
      const roll = (n: number) => random(Math.round(t.x), Math.round(t.z), this.seed * 1000 + 600 + n);
      const { features, formations } = this.biomeAt(t.x, t.z);
      shape = this.network!.crossed(t) ? null : featureIn(t, 175, opening ? formations : features, (x, z) => this.region(x, z).kind.form, roll, start, opening ? this.network!.gate(t, roll(9))?.foot ?? null : undefined);
      // From generation 5 on the Atacama is a land of volcanoes: a triangle of roads left empty has a second chance at
      // one, a better one on a salt flat. (Only one shape out of five may stand on salt: the flats had none, where a
      // black cone above the white is what the desert is known for.)
      if (!shape && this.gen > 4 && opening && !start && !this.network!.crossed(t)) {
        const rule = formations.find((f) => f.kind === 'volcano');
        if (rule) shape = featureIn(t, 175, [{ ...rule, chance: this.region(t.x, t.z).kind.form === 'salt' ? 0.75 : 0.45 }], (x, z) => this.region(x, z).kind.form, (n) => roll(n + 20), false, this.network!.gate(t, roll(9))?.foot ?? null);
      }
      if (shape && opening?.shape && Math.hypot(shape.x - opening.shape.x, shape.z - opening.shape.z) < shape.radius + opening.shape.radius) shape = null;
      if (this.shapes.size >= 2048) this.shapes.delete(this.shapes.keys().next().value!);
      this.shapes.set(t.key, shape);
      if (shape) this.reaches.set(shape, t);
    }
    return shape;
  }

  /**
   * How much of its wide open ground a great shape keeps at a place: all of it, then less and less toward where the
   * districts stop knowing the shape. A district only knows the shapes standing within their own triangle of roads.
   */
  private court(f: Feature, x: number, z: number): number {
    const t = this.reaches.get(f);
    return t ? smoothstep(t.radius, t.radius - 200, Math.max(Math.abs(x - t.x), Math.abs(z - t.z))) : 0;
  }

  /** Terrain before sand slides, with the level start area. */
  place(x: number, z: number): Place {
    const p = this.raw(x + this.offsetX, z + this.offsetZ);
    const r = Math.hypot(x, z), pan = this.pan;
    if (r < START.blend) p.height = lerp(this.startHeight, p.height, smoothstep(START.flat, START.blend, r));
    const level = p.height, salty = p.salt;
    this.atlas.shape(p, x, z);
    if (this.gen > 4) {
      // (On a salt lake the crust comes up to the road, and what has drifted over the asphalt is salt: no bank of sand.)
      if (salty > p.salt && p.bank) p.salt = lerp(p.salt, salty, smoothstep(0, 0.15, p.bank));
      this.finish(p, x, z, p.away ?? 1e9, level, salty, pan);
    }
    return p;
  }

  /** Shared with the horizon. Neither finding the start nor laying out roads can read these late layers. */
  private finish(p: Place, x: number, z: number, away: number, level: number, salty: number, pan: number): void {
    const bare = p.rock;
    this.ridge(p, x, z, away);
    this.terrace(p, x, z, away, bare);
    const moved = Math.abs(p.height - level);
    if (moved > 0.3 && salty > 0) {
      const gone = Math.min(p.salt, salty) * smoothstep(0.3, 1.5, moved);
      p.salt -= gone;
      if (pan > 0) p.gravel = Math.max(p.gravel, 0.8 * Math.min(pan, gone) * (1 - p.rock));
    }
    this.wash(p, x, z, away);
    if (p.rim) p.height += p.rim * smoothstep(13, 118, away) * (1 - p.rock);
    const scene = this.tableaux!.at(x, z);
    if (scene) sculpt(scene, p, x, z, away);
    if (!scene || scene.kind !== 'oasis') this.lagoon(p, x, z, away);
    let keep = smoothstep(3, 14, away);
    if (scene) keep *= smoothstep(scene.radius * 0.68, scene.radius, Math.hypot(x - scene.x, z - scene.z));
    this.stand(p, x, z, keep);
  }

  /** Brine left on the pans of the Atacama, a hand deep: lagoons of a few hundred metres, clear of the roads. */
  private lagoon(p: Place, x: number, z: number, away: number): void {
    if (p.salt < 0.55 || away < 30) return;
    const gx = x + this.offsetX, gz = z + this.offsetZ, s = this.seed * 1000 + 770;
    // Pools of one to four hundred metres, in strings: whole reaches of the pan have none.
    const strung = smoothstep(-0.3, 0.1, perlin(gx / 1100, gz / 1100, s + 3));
    if (strung <= 0) return;
    const field = perlin(gx / 310, gz / 310, s) + 0.3 * perlin(gx / 80, gz / 80, s + 1) + 0.09 * perlin(gx / 21, gz / 21, s + 2) - 0.45 * (1 - strung);
    const wet = smoothstep(0.1, 0.5, field) * smoothstep(0.55, 0.9, p.salt) * smoothstep(30, 70, away);
    if (wet <= 0) return;
    // (Which desert this is, asked last: it is the costly question.)
    const water = wet * smoothstep(0.25, 0.6, this.biomesAt(x, z)[ATACAMA]);
    if (water <= 0) return;
    const shape = this.settled ? this.featureAt(x, z) : null;
    if (shape && Math.hypot(x - shape.x, z - shape.z) < shape.radius) return; // the white cap of a volcano is not a pan
    p.mud = Math.max(p.mud, LAGOON * water);
    p.height -= 0.3 * smoothstep(0, 0.3, water);
  }

  private readonly step: Step = { rise: 0, rock: 0, scree: 0 };
  private readonly crest: Ridge = { rise: 0, rock: 0, scree: 0 };
  private pan = 0; // how much of the salt of the last point of raw() is a claypan of the hard ground
  /**
   * An arroyo cut into the wide bed of a dry river: a flat floor of gravel between two banks a few metres high, that
   * shows from far where the water ran. A road fords it.
   */
  private wash(p: Place, x: number, z: number, away: number): void {
    if (p.trail < 0.36 || p.salt > 0.3 || away < 14) return;
    const gx = x + this.offsetX, gz = z + this.offsetZ, s = this.seed * 1000 + 790;
    const cut = smoothstep(0.44, 0.6, p.trail + 0.06 * perlin(gx / 31, gz / 31, s)) * smoothstep(14, 50, away) * (1 - smoothstep(0.1, 0.3, p.salt));
    if (cut <= 0) return;
    const bank = 4 * cut * (1 - cut);
    p.height -= (3.6 + 2.8 * (0.5 + 0.5 * perlin(gx / 600, gz / 600, s + 1))) * cut;
    p.rock = Math.max(p.rock, 0.75 * bank);
    p.gravel = Math.max(p.gravel * (1 - bank), 0.85 * smoothstep(0.6, 1, cut));
  }

  /** Hogbacks, hills and strings of domes across the plains: see ridges.ts. A road that meets a line goes through it by a gate. */
  private ridge(p: Place, x: number, z: number, away: number): void {
    if (away < 13) return; // the gate itself
    // (The cheap reasons to have none come first: this runs for every point of the ground.)
    const gx = x + this.offsetX, gz = z + this.offsetZ, r = this.geography.at(gx, gz), amount = r.ridges;
    if (amount < 0.02) return;
    let keep = (1 - smoothstep(0.3, 0.55, r.dunes)) * (1 - smoothstep(0, 30, r.waves + r.lines)) * (1 - (p.massif ?? 0)) * (1 - smoothstep(0.1, 0.5, r.table)) * (1 - smoothstep(0.5, 1.1, r.mesa));
    keep *= (1 - smoothstep(0.1, 0.4, p.salt)) * (1 - smoothstep(0.15, 0.5, p.rock)) * smoothstep(260, 520, Math.hypot(x, z)) * Math.min(1, amount);
    if (keep <= 0) return;
    const hard = r.hard / amount, lofty = r.lofty / amount, beads = r.beads / amount, land = ridgeLand(this.seed, gx, gz);
    if (land === 0) return;
    // (A monument stands on open ground: it is seen whole from afar, and nothing rises in front of it. Only the shapes
    // this district already knows; `court` keeps that without a step where the next district takes over.)
    for (const f of this.featuresOf(Math.floor(x / SPACING), Math.floor((z + 512) / SPACING))) {
      const beyond = Math.hypot(x - f.x, z - f.z) - f.radius;
      if (beyond < CLEARING) keep *= lerp(smoothstep(60, 160, beyond), smoothstep(CLEARING * 0.38, CLEARING, beyond), this.court(f, x, z));
    }
    if (keep <= 0) return;
    const found = ridgeAt(this.seed, gx, gz, land, hard, lofty, beads, this.crest);
    if (!found) return;
    // (A gate: its walls stand close to the road, and lean back a little the higher they are.)
    const side = 13 + 12 * (0.5 + 0.5 * perlin(gx / 70, gz / 70, this.seed * 1000 + 785));
    const wall = smoothstep(side, side + 7 + 0.4 * found.rise, away);
    if (wall <= 0) return;
    keep *= wall;
    // Rock never comes out of the plain at an angle: it flares into it, over a skirt of rubble. (A wall standing
    // straight on flat ground would be drawn in teeth, the ground being a grid of points 2 to 8 m apart.)
    const straight = found.rise * keep, rise = FLARE.gain * straight * straight / (straight + FLARE.foot), skirt = smoothstep(1, 5, rise);
    const rock = Math.max(found.rock * wall, 4 * wall * (1 - wall) * Math.min(1, found.rise / 9)) * keep * skirt;
    p.height += rise;
    p.rock = Math.max(p.rock, rock);
    p.gravel = Math.max(p.gravel * (1 - rock), found.scree * keep, smoothstep(0.2, 1, rise) * (1 - skirt));
    p.trail *= (1 - Math.max(rock, found.scree * keep)) * (1 - smoothstep(0, 3, rise));
  }

  /**
   * The breakaways, laid on the ground once the roads are cut. A road keeps its own level: where it meets a step it
   * goes through a cutting, whose walls stand `away` from it. Only where the land is a plain: dunes, pans, mountains
   * and mesas have their own relief. `bare`: the rock of the land before the ridges rose, which stand on the steps
   * (a step that stopped at their foot would leave a moat around each of them).
   */
  private terrace(p: Place, x: number, z: number, away: number, bare: number): void {
    if (away < 12) return; // the cutting itself
    const gx = x + this.offsetX, gz = z + this.offsetZ, r = this.geography.at(gx, gz);
    let keep = (1 - smoothstep(0.3, 0.55, r.dunes)) * (1 - smoothstep(0, 30, r.waves + r.lines)) * (1 - smoothstep(0, 40, r.range)) * (1 - smoothstep(0.1, 0.5, r.table)) * (1 - smoothstep(0.5, 1.1, r.mesa));
    keep *= (1 - smoothstep(0.1, 0.4, p.salt)) * (1 - smoothstep(0.15, 0.5, bare)) * smoothstep(150, 320, Math.hypot(x, z)) * Math.min(1, r.ledges);
    if (keep <= 0) return;
    const found = stepAt(this.seed, gx, gz, this.step);
    if (!found) return;
    // (The walls of a cutting come closer here, stand back there.)
    const side = 12 + 14 * (0.5 + 0.5 * perlin(gx / 70, gz / 70, this.seed * 1000 + 765));
    const wall = smoothstep(side, side + 8, away);
    for (const f of this.featuresOf(Math.floor(x / SPACING), Math.floor((z + 512) / SPACING))) keep *= smoothstep(20, 110, Math.hypot(x - f.x, z - f.z) - f.radius);
    if (keep <= 0 || wall <= 0) return;
    // (The wall of a cutting is rock, as high as the step it cuts through.)
    const rock = Math.max(found.rock * wall, 4 * wall * (1 - wall) * Math.min(1, found.rise / 7)) * keep;
    keep *= wall;
    p.height += found.rise * keep;
    p.rock = Math.max(p.rock, rock);
    p.gravel = Math.max(p.gravel * (1 - rock), 0.85 * found.scree * keep);
    p.trail *= 1 - rock;
  }

  /** Rocks rise from the ground as it is. `keep`: how much of them the place allows. */
  private stand(p: Place, x: number, z: number, keep: number): void {
    const found = keep > 0 ? this.outcrops!.at(x, z) : null;
    if (!found) return;
    const rock = found.rock * keep;
    p.height += found.rise * keep;
    p.rock = Math.max(p.rock, rock);
    p.gravel = Math.max(p.gravel * (1 - rock), 0.9 * found.scree * keep);
    p.salt *= 1 - rock;
    p.trail *= 1 - rock;
  }

  /** What kind of rocks could stand around a place, if any: open, fairly level ground, clear of the great shapes. */
  private standAt(x: number, z: number): Stand | null {
    if (Math.hypot(x, z) < 170) return null;
    const p = this.raw(x + this.offsetX, z + this.offsetZ);
    if (p.salt > 0.25 || p.rock > 0.2 || p.trail > 0.55) return null;
    for (let k = 0; k < 4; k++) if (Math.abs(this.raw(x + this.offsetX + (k < 2 ? 26 : 0) * (k % 2 ? 1 : -1), z + this.offsetZ + (k < 2 ? 0 : 26) * (k % 2 ? 1 : -1)).height - p.height) > 5.5) return null;
    // Around a great shape, what the same erosion left standing: its court.
    let court = 0;
    for (const f of this.featuresOf(Math.floor(x / SPACING), Math.floor((z + 512) / SPACING))) {
      const d = Math.hypot(x - f.x, z - f.z) - f.radius;
      if (d < 30) return null;
      if (COURTS.includes(f.kind)) court = Math.max(court, smoothstep(360, 60, d));
    }
    const desert = this.climateAt(x, z), { stone, crowd } = STONES[desert] ?? STONES[0], form = this.region(x, z).kind.form;
    // Wide lands with rocks, wide lands without: a field, not a sprinkling.
    const field = smoothstep(-0.14, 0.1, perlin((x + this.offsetX) / 760, (z + this.offsetZ) / 760, this.seed * 1000 + 710));
    const land = form === 'sand' ? 0.2 : form === 'rocks' || form === 'plateau' ? 1.25 : 1;
    return { stone, crowd: Math.max(crowd * field * land, 0.9 * court) };
  }

  /** The rocks of middle size that stand inside a box, in the coordinates of the game. */
  rocksIn(x0: number, z0: number, x1: number, z1: number): Standing[] { return this.outcrops?.within(x0, z0, x1, z1) ?? []; }

  /** m from a place to the closest road or building. */
  private clearance(x: number, z: number): number {
    const p = this.raw(x + this.offsetX, z + this.offsetZ);
    this.atlas.shape(p, x, z);
    return p.away ?? Infinity;
  }

  /** The region around a place, whatever stands there. */
  region(x: number, z: number, current?: Region): Region {
    return this.geography.region(x + this.offsetX, z + this.offsetZ, current);
  }

  /** The ground without the roads, which do not show from far. */
  relief(x: number, z: number): Place {
    const p = this.raw(x + this.offsetX, z + this.offsetZ);
    if (this.gen > 4) this.finish(p, x, z, 1e9, p.height, p.salt, this.pan);
    return p;
  }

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
    const plain = r.base + ALTITUDE(altitude) * r.swell * (1 - 0.85 * r.salt); // now: looking for a great shape asks for other places, and `r` with them
    // From the fifth generation on, the dry rivers run in valleys: a few hundred metres wide, the plain above them on
    // both sides. A road that crosses one goes down into it and up again, and from one rim the other is a landscape.
    // Hardly a dip here, a canyon there. None in the sand seas nor on the pans.
    let vale = 0, rim = 0, foot = 0;
    const cut = this.gen > 4 && !this.seeking ? smoothstep(0.34, 0.07, river) : 0; // 0 on the plain, 1 on the floor of the valley
    if (cut > 0) {
      const deep = VALE * (0.2 + smoothstep(-0.35, 0.45, perlin(x / 2600, z / 2600, s + 12))) * (1 - smoothstep(0.5, 0.9, sand)) * live;
      vale = deep * cut;
      // In hard country, part of the way down is a wall of bare rock under the rim, notched, rubble at its foot. It
      // gives way every few hundred metres: a valley is entered anywhere, a canyon by its breaches.
      // (Over the whole way down: stopping it at the foot of the wall left a bare step of several metres in the slope.)
      const wall = deep > 3 && r.ledges > 0 ? smoothstep(3, 6, deep) * WALL * r.ledges * smoothstep(-0.25, 0.3, perlin(x / 1700, z / 1700, s + 13)) * smoothstep(-0.12, 0.1, perlin(wx / 240, wz / 240, s + 14)) : 0;
      if (wall > 0) {
        const at = cut + 0.03 * perlin(wx / 41, wz / 41, s + 15), high = smoothstep(2.5, 7, deep * wall);
        vale = deep * (cut * (1 - wall) + wall * smoothstep(0.2, 0.26, at));
        rim = high * smoothstep(0.17, 0.2, at) * (1 - smoothstep(0.27, 0.3, at));
        foot = high * smoothstep(0.26, 0.29, at) * (1 - smoothstep(0.33, 0.48, at));
      }
    }
    const level = plain - vale;
    let height = level;

    // Mountain chains: spines several kilometers long, side by side, with spurs, ravines and a gravel skirt.
    let rock = 0, skirt = 0, scree = 0, massif = 0; // scree: rubble at the foot of a cliff
    if (r.range > 0) {
      const spine = 1 - Math.abs(perlin((wx * 0.94 + wz * 0.34) / 2100, (wz * 0.94 - wx * 0.34) / 5600, s + 55)) * 3;
      const strength = r.range * live;
      const crest = Math.max(0, (spine - 0.05) / 0.95) ** 1.1;
      skirt = smoothstep(-0.9, 0.4, spine) * Math.min(1, r.range / 60);
      if (crest > 0) {
        massif = smoothstep(0, 0.08, crest) * smoothstep(10, 40, r.range);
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
      const open = smoothstep(0.05, 0.1, river) * live;
      if (this.gen > 4) {
        if (outline > 0.16 && open > 0) {
          // A hard cap on a slope of soft beds. No two alike: the slope climbs more or less high, the cap is more or less thick, some have a second one.
          let mesa = APRON(outline), bare = 0;
          if (outline > 0.3) {
            // Soft beds wear into small steps.
            const up = TALUS(outline), bed = 19 * (0.55 + 0.9 * smoothstep(-0.4, 0.4, perlin(wx / 800, wz / 800, s + 63))) * up ** 1.2 / 4.5;
            mesa += 4.5 * (bed + 0.5 * (Math.floor(bed) + smoothstep(0.15, 0.75, bed - Math.floor(bed)) - bed));
            bare = 0.85 * smoothstep(0.3, 0.55, up);
            scree = smoothstep(0.3, 0.33, outline);
          }
          if (outline > 0.34) {
            // Alcoves go into the wall, and what is left between two of them stands out as a buttress.
            const notched = outline + 0.03 * smoothstep(0.34, 0.38, outline) * (0.4 - 2.1 * Math.abs(perlin(wx / 37, wz / 37, s + 62)));
            const wall = CAP(notched);
            if (wall > 0) {
              const cap = 21 * (0.7 + 1.1 * smoothstep(-0.4, 0.4, perlin(wx / 610, wz / 610, s + 64)));
              mesa += cap * wall + 5 * smoothstep(0.5, 1.1, outline);
              if (notched > 0.6) mesa += 0.6 * cap * smoothstep(-0.1, 0.25, perlin(wx / 700, wz / 700, s + 65)) * smoothstep(0.6, 0.618, notched);
              bare = Math.max(bare, smoothstep(0.1, 0.5, wall));
            }
          }
          const share = smoothstep(0.1, 0.4, r.mesa); // (no rubble either where there is hardly a mesa)
          bare *= share * open;
          rock = Math.max(rock, bare);
          scree *= (1 - bare) * open * share;
          mesa *= open;
          height += mesa * r.mesa;
        }
      } else {
        let mesa = MESA(outline) * open;
        if (mesa > 0) {
          // Strata: hard layers stand out as small steps.
          const layer = mesa / 5.5;
          mesa = lerp(mesa, 5.5 * (Math.floor(layer) + smoothstep(0.1, 0.7, layer - Math.floor(layer))), 0.6);
          rock = Math.max(rock, smoothstep(5, 9, mesa) * smoothstep(0.1, 0.4, r.mesa));
          height += mesa * r.mesa;
        }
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
    let giant = 0, duneWall = 0;
    if (r.waves > 0) {
      const uneven = 0.25 + 0.9 * smoothstep(-0.5, 0.4, perlin(x / 620, z / 620, s + 97));
      // (From the fifth generation on their lee side is a slip face: as long as the dune is high, and a crest above it.)
      const lee = this.gen > 4 ? slipFace(1.22 * r.waves * uneven * (1 - rock) * live * smoothstep(0.3, 0.7, sand), 640, 0.09, 0.4) : 0.31;
      const wave = duneProfile(along / 640 + wx / 3100 + 0.5 * perlin(x / 1000, z / 1000, s + 96), lee);
      giant += r.waves * Math.max(0, wave * 1.22 - 0.22) * uneven;
    }
    if (r.lines > 0) {
      const phase = (x * WIND.z - z * WIND.x) / 860 + 0.22 * perlin(x / 800, z / 800, s + 98) + 0.05 * perlin(x / 210, z / 210, s + 99);
      let side = 1 - Math.abs(2 * (phase - Math.floor(phase)) - 1); // 0 in the corridor, 1 on the crest
      const varied = 0.68 + 0.42 * smoothstep(-0.5, 0.45, perlin(along / 620, Math.floor(phase) * 7.3, s + 100));
      let tall = r.lines * varied;
      if (this.gen > 4) {
        // The dune rises to peaks and drops to saddles, as star dunes do. And its crest wanders from one flank to the
        // other: the flank it leans over is a slip face, the other a long climb. The higher the dune, the less it can lean.
        const f = phase - Math.floor(phase), dune = Math.floor(phase) * 3.7;
        tall *= 0.78 + 0.34 * smoothstep(-0.35, 0.45, perlin(along / 180, dune * 1.9, s + 103));
        // And here and there one of them soars: a third higher again, as steep as sand holds. (Not while the start is looked for.)
        if (!this.seeking) tall *= 1 + 0.36 * smoothstep(-0.1, 0.5, perlin(along / 1300, dune * 2.3, s + 104));
        const least = slipFace(1.2 / 1.28 / 0.74 * tall * (1 - rock) * live * smoothstep(0.3, 0.7, sand), 860, 0.2, 0.5);
        const lean = 0.5 + (0.5 - least) * Math.max(-1, Math.min(1, 1.8 * perlin(along / 330, dune, s + 102)));
        side = f < lean ? f / lean : (1 - f) / (1 - lean);
      }
      const body = Math.max(0, (side - 0.26) / 0.74);
      giant += this.gen > 4 ? tall * body ** 1.2 : r.lines * body ** 1.2 * varied; // (the older order of the products, to the last bit)
      const hollow = smoothstep(0.24, 0.12, side) * smoothstep(0.02, 0.2, perlin(along / 900, Math.floor(phase + 0.5) * 5.1, s + 101)) * r.pans;
      salt = Math.max(salt, hollow * smoothstep(0.5, 0.9, r.pans));
      height -= 4 * hollow;
      if (this.gen > 4 && !this.seeking && r.pans > 0.5) {
        // A vlei: where a river died among the dunes, a white floor of clay, and the dunes standing around it.
        const out = this.vlei(x, z, s);
        if (out < VLEI.rise) {
          const t = Math.max(0, out / VLEI.rise), share = smoothstep(0.5, 0.9, r.pans), floor = smoothstep(14, -14, out) * share * (1 - smoothstep(0.05, 0.35, rock)); // (no clay on a hill of rock)
          giant *= lerp(1, 0.5 * t + 0.5 * t * t * (3 - 2 * t), share);
          // A bright, scalloped edge backing the white clay. The long back runs out into the surrounding
          // dunes. Leave a saddle where the dead river used to come in.
          const wall = smoothstep(-0.25, 0.14, perlin(x / 575, z / 575, s + 118));
          const lip = 147 + 23 * perlin(x / 220, z / 220, s + 119);
          const face = out <= lip ? smoothstep(7, lip, out) : smoothstep(VLEI.rise, lip, out);
          duneWall = 63 * wall * share * face * (1 - hollow) * smoothstep(320, 620, Math.hypot(x - this.offsetX, z - this.offsetZ));
          salt = Math.max(salt, floor);
          height -= 3 * floor;
        }
      }
    }
    if (rim > 0) rock = Math.max(rock, rim);
    if (foot > 0) scree = Math.max(scree, foot * (1 - rock));
    giant *= (1 - rock) * live * smoothstep(0.3, 0.7, sand);

    // Hard ground in sheets between the sand: packed earth and gravel, and at the heart of the widest a claypan.
    let sheet = 0;
    this.pan = 0;
    if (this.gen > 4 && !this.seeking && r.pavement > 0.02) {
      const wide = perlin(x / 330, z / 330, s + 86) + 0.4 * perlin(x / 90, z / 90, s + 87) + 0.45 * (r.pavement - 1);
      sheet = smoothstep(-0.08, 0.14, wide) * Math.min(1, r.pavement * 1.4) * (1 - smoothstep(0.2, 0.7, r.dunes));
      const pan = smoothstep(0.44, 0.54, wide) * live * (1 - rock) * (1 - scree);
      if (pan > 0) {
        if (pan > salt) { this.pan = pan - salt; salt = pan; }
        height -= 0.7 * pan;
      }
    }
    const dry = smoothstep(0.085, 0.02, river) * (1 - 0.85 * sand * (1 - rugged)) * (1 - basin) * (1 - salt);
    const bed = Math.max(dry * (1 - r.table), gorge);
    let dunes = 0;
    if (r.dunes > 0 && this.gen > 4) {
      const strength = r.dunes * sand * (1 - worn * 0.6) * (1 - rugged * 0.5) * (1 - rock) * (1 - 0.8 * bed) * (1 - salt) * (1 - scree);
      dunes = this.dunes(x, z, s, strength) * strength;
    } else if (r.dunes > 0) dunes = this.dunes(x, z, s) * r.dunes * sand * (1 - worn * 0.6) * (1 - rugged * 0.5) * (1 - rock) * (1 - 0.8 * bed) * (1 - salt) * (1 - scree);
    let gravel = Math.max((1 - smoothstep(0.1, 0.5, sand)) * (1 - salt), bed * 0.8, 0.9 * scree, 0.8 * sheet * (1 - salt)) * (1 - rock);
    const detail = fbm(x / 48, z / 48, 4, s + 80) * (0.5 + 1.3 * rugged + 0.8 * gravel + 1.2 * rock) * (1 - 0.95 * salt) * r.rough;

    height += 0.86 * dunes + giant - bed * (1 - gorge) * 6 * Math.min(1, r.swell * 1.5) + detail * (0.85 + 0.32 * basalt) * (1 - 0.7 * gorge);
    const feature = shapes && this.settled ? this.featureAt(x - this.offsetX, z - this.offsetZ) : null;
    const shape = feature && shapeOf(feature, x - this.offsetX, z - this.offsetZ, this.gen > 4);
    if (shape) {
      const pan = shape.salt ?? 0;
      height = lerp(height, level + detail * 0.8 * (1 - 0.95 * pan), shape.cover) + shape.height;
      rock = Math.max(rock * (1 - shape.cover), shape.rock);
      basalt = Math.max(basalt, shape.basalt);
      if (shape.basalt) salt *= 1 - shape.basalt;
      gravel = Math.max(gravel * (1 - shape.rock), 0.6 * shape.basalt, 0.9 * (shape.scree ?? 0));
      // (Salt lies level: from the fifth generation on, none climbs the talus of what stands on a pan.)
      if (this.gen > 4 && !this.seeking) salt *= 1 - smoothstep(0.3, 1.5, Math.abs(shape.height));
      const place: Place = { height, rock, salt: Math.max(pan, salt * (1 - shape.cover)), gravel: gravel * (1 - pan), heat, trail: Math.max(bed * (1 - shape.cover), shape.floor), road: 0, axis: 0, width: 0, reserve: 0, mud: -basalt };
      if (this.gen > 4) place.massif = massif;
      return place;
    }

    const place: Place = { height, rock, salt, gravel, heat, trail: bed, road: 0, axis: 0, width: 0, reserve: 0, mud: -basalt };
    if (this.gen > 4) place.massif = massif;
    if (duneWall > 0) place.rim = duneWall;
    return place;
  }

  /** Meters beyond the shore of the vlei of this cell, less than nothing on its floor. Infinity where the cell has none. */
  private vlei(x: number, z: number, s: number): number {
    const a = Math.floor(x / VLEI.cell), b = Math.floor(z / VLEI.cell), dice = (n: number) => random(a, b, s + 110 + n);
    if (dice(0) > VLEI.share) return Infinity;
    // (Well inside its cell: no other cell has to be looked at.)
    const dx = x - (a + 0.35 + 0.3 * dice(1)) * VLEI.cell, dz = z - (b + 0.35 + 0.3 * dice(2)) * VLEI.cell;
    const long = lerp(VLEI.least, VLEI.most, dice(3)), wide = long * (0.5 + 0.3 * dice(4)), turn = dice(5) * Math.PI;
    const u = dx * Math.cos(turn) + dz * Math.sin(turn), v = dz * Math.cos(turn) - dx * Math.sin(turn), ratio = Math.hypot(u / long, v / wide);
    return (ratio > 1e-6 ? Math.hypot(u, v) * (1 - 1 / ratio) : -wide) + 28 * perlin(x / 130, z / 130, s + 111);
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
  private dunes(x: number, z: number, s: number, strength = 0): number {
    const across = x * WIND.x + z * WIND.z;
    const bend = fbm(x / 430, z / 430, 2, s + 90) * 1.15;
    const kind = fbm(x / 900, z / 900, 2, s + 91) * 1.7;
    const crest = smoothstep(-0.5, 0.45, perlin(x / 150, z / 150, s + 92)); // uneven crests, with passes
    const giants = smoothstep(-0.1, 0.35, kind);
    // (From the fifth generation on the lee side is a slip face, as long as the dune is high: the crest is an edge.
    // `strength` is what the place then makes of these heights.)
    const sharp = this.gen > 4;
    const big = duneProfile(across / 135 + bend + perlin(x / 120, z / 120, s + 93) * 0.14, sharp ? slipFace(0.86 * strength * giants * (7 + 14 * crest), 135, 0.07, 0.4) : 0.27);
    const medium = duneProfile(across / 62 + bend * 1.9 + perlin(x / 70, z / 70, s + 94) * 0.2, sharp ? slipFace(0.86 * strength * (1 - 0.65 * giants) * (2 + 6.5 * crest), 62, 0.1, 0.4) : 0.29);
    const small = duneProfile((across + x * 0.35) / 25 + bend * 3 + perlin(x / 40, z / 40, s + 95) * 0.35, 0.32);
    return big * giants * (7 + 14 * crest) + medium * (1 - 0.65 * giants) * (2 + 6.5 * crest) + small * 1.3 * (1 - 0.5 * big);
  }

  /** Those whose sand or shadow may reach a tile. */
  landmarksNear(cx: number, cz: number): Landmark[] {
    const found: Landmark[] = [], { arch } = this;
    if (arch && Math.abs((cx + 0.5) * CHUNK - arch.x) < CHUNK / 2 + LANDMARK_SHADOW && Math.abs((cz + 0.5) * CHUNK - arch.z) < CHUNK / 2 + LANDMARK_SHADOW) found.push(arch);
    // The giants first: a tile holds one monument, including in the shadow pass.
    if (this.gen > 4) {
      const reach = LANDMARK_REACH + CHUNK / 2, px = (cx + 0.5) * CHUNK, pz = (cz + 0.5) * CHUNK;
      for (let b = Math.floor((pz - reach) / SPAN); b <= Math.floor((pz + reach) / SPAN); b++)
        for (let a = Math.floor((px - reach) / SPAN); a <= Math.floor((px + reach) / SPAN); a++) {
          const t = this.tableaux!.inCell(a, b);
          if (!t || Math.abs(t.x - px) > t.radius + reach || Math.abs(t.z - pz) > t.radius + reach) continue;
          for (const l of this.tableaux!.landmarks(t)) {
            const range = CHUNK / 2 + shadowOf(l);
            if (Math.abs(l.x - px) < range && Math.abs(l.z - pz) < range) found.push(l);
          }
        }
      const cells = (c: number) => [Math.floor((c * CHUNK - LANDMARK_REACH) / GIANT_CELL), Math.floor(((c + 1) * CHUNK + LANDMARK_REACH) / GIANT_CELL)];
      const [x0, x1] = cells(cx), [z0, z1] = cells(cz);
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const giant = this.giantIn(x, z);
        if (giant && Math.abs((cx + 0.5) * CHUNK - giant.x) < CHUNK / 2 + shadowOf(giant) && Math.abs((cz + 0.5) * CHUNK - giant.z) < CHUNK / 2 + shadowOf(giant)) found.push(giant);
      }
    }
    const reach = LANDMARK_SHADOW; // m
    const cells = (c: number) => [Math.floor((c * CHUNK - reach) / LANDMARK_CELL), Math.floor(((c + 1) * CHUNK + reach) / LANDMARK_CELL)];
    const [x0, x1] = cells(cx);
    const [z0, z1] = cells(cz);
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        const key = `${x},${z}`;
        if (!this.landmarks.has(key)) {
          if (this.landmarks.size >= 1536) this.landmarks.delete(this.landmarks.keys().next().value!);
          this.landmarks.set(key, landmarkInCell(x, z, LANDMARK_CELL, this.seed * 1000 + 200, (px, pz, roll) => this.landmarkSpot(px, pz, roll)));
        }
        const l = this.landmarks.get(key);
        if (l) found.push(l);
      }
    }
    return found;
  }

  /**
   * The giant of a cell, if it has one. Where a paved road crosses the cell, an arch stands astride it: whoever drives
   * there sees it a kilometre ahead and goes under it. Elsewhere, or beside the road, roots of the Chiendent, or a
   * tree of another age turned to stone: the Mojave is the country of those.
   */
  private giantIn(a: number, b: number): Landmark | null {
    const key = `${a},${b}`, known = this.giants.get(key);
    if (known !== undefined) return known;
    const s = this.seed * 1000 + 230, dice = (n: number) => random(a, b, s + n), edge = 140;
    const [x0, z0] = [a * GIANT_CELL + edge, b * GIANT_CELL + edge], side = GIANT_CELL - 2 * edge;
    // A giant must stay in its own cell, including one shifted sideways from a road.
    const roads = this.atlas.paved(x0, z0, x0 + side, z0 + side);
    const weed = infestation(x0 + side / 2, z0 + side / 2, this.seed);
    /** Nothing built within `far` m, and far enough from the start. */
    const open = (x: number, z: number, far: number) => x >= x0 - 20 && x <= x0 + side + 20 && z >= z0 - 20 && z <= z0 + side + 20
      && !this.tableaux!.at(x, z) && Math.hypot(x, z) > 420 && !(this.arch && Math.hypot(x - this.arch.x, z - this.arch.z) < 400)
      && !this.atlas.around(Math.floor(x / CHUNK), Math.floor(z / CHUNK)).some((site) => Math.hypot(site.x - x, site.z - z) - site.radius < far);
    let found: Landmark | null = null;
    const size = 2.6 + (GIANT - 2.6) * dice(1) ** 1.5, seed = hash(a, b, s) % 10000;
    if (roads.length && dice(2) < 0.85) for (let k = 0; k < 6 && !found; k++) {
      const road = roads[Math.floor(dice(10 + k) * roads.length)], long = Math.hypot(road.dx, road.dz) || 1, [ux, uz] = [road.dx / long, road.dz / long];
      const x = road.x + road.dx / 2, z = road.z + road.dz / 2, room = road.width + 8, feet = room + 4.5 * size;
      if (road.width > 9 || !open(x, z, 130)) continue;
      // Straight on for a while, both ways, and level ground for its feet.
      const here = this.place(x, z);
      if ([-70, -35, 35, 70].some((t) => {
        const along = this.place(x + ux * t, z + uz * t);
        return along.width <= 0 || Math.abs(along.axis) > 4 || (along.away ?? Infinity) > 0;
      })) continue;
      if ([-1, 1].some((way) => { const foot = this.place(x + uz * feet * way, z - ux * feet * way); return foot.rock > 0.25 || Math.abs(foot.height - here.height) > 4 || foot.reserve > 0.01; })) continue;
      const yaw = Math.atan2(ux, uz);
      found = { x, z, y: here.height, yaw, size, kind: dice(80) < 0.07 + 0.65 * weed ? 'rootArch' : 'arch', seed, clear: yaw, room };
    }
    // Roots come up by districts, where the Chiendent is at work under the ground: many there, hardly any elsewhere.
    const shares = this.biomesAt(x0 + side / 2, z0 + side / 2), stone = dice(4) < 0.04 + 0.6 * shares[MOJAVE] + 0.22 * shares[OUTBACK];
    if (!found && (stone ? dice(5) < 0.7 : dice(3) < 0.05 + 0.5 * weed)) for (let k = 0; k < 6 && !found; k++) {
      // Beside a road if there is one, where it will be seen: but well off it.
      let x = x0 + dice(20 + k) * side, z = z0 + dice(30 + k) * side;
      if (roads.length) {
        const road = roads[Math.floor(dice(40 + k) * roads.length)], long = Math.hypot(road.dx, road.dz) || 1, far = (120 + 170 * dice(50 + k)) * (dice(60 + k) < 0.5 ? -1 : 1);
        [x, z] = [road.x + (road.dz / long) * far, road.z - (road.dx / long) * far];
      }
      const p = this.place(x, z), foot = LANDMARK_RADIUS * size * 0.8;
      if (!open(x, z, foot + 40) || p.reserve > 0 || p.rock > 0.25 || (p.away ?? Infinity) < foot + 25) continue;
      let [low, high] = [p.height, p.height];
      for (let n = 0; n < 8; n++) {
        const h = this.place(x + Math.cos(n * 0.785) * foot * 0.6, z + Math.sin(n * 0.785) * foot * 0.6).height;
        [low, high] = [Math.min(low, h), Math.max(high, h)];
      }
      if (high - low > 3.2 * size) continue;
      found = { x, z, y: (low + p.height) / 2, yaw: dice(70 + k) * 6.28, size, kind: stone ? 'tree' : 'root', seed };
    }
    if (this.giants.size >= 768) this.giants.delete(this.giants.keys().next().value!);
    this.giants.set(key, found);
    return found;
  }

  /** Landmarks stand on open, fairly level ground, away from big dunes and the start. */
  private landmarkSpot(x: number, z: number, roll: number): { y: number; kind: Landmark['kind'] } | null {
    if (Math.hypot(x, z) < 110 || (this.arch && Math.hypot(x - this.arch.x, z - this.arch.z) < 130)) return null;
    if (this.tableaux?.at(x, z)) return null;
    if (this.gen > 4) for (let b = Math.floor((z - 300) / GIANT_CELL); b <= Math.floor((z + 300) / GIANT_CELL); b++) for (let a = Math.floor((x - 300) / GIANT_CELL); a <= Math.floor((x + 300) / GIANT_CELL); a++) {
      const giant = this.giantIn(a, b);
      if (giant && Math.hypot(x - giant.x, z - giant.z) < LANDMARK_RADIUS * giant.size + 90) return null;
    }
    const p = this.place(x, z);
    if (p.reserve > 0 || Math.abs(p.width) > 0 || p.rock > 0.02 || p.salt > 0.5 || p.trail > 0.3) return null;
    let [low, high] = [p.height, p.height];
    for (let k = 0; k < 8; k++) {
      const h = this.place(x + Math.cos(k * 0.785) * 15, z + Math.sin(k * 0.785) * 15).height;
      low = Math.min(low, h);
      high = Math.max(high, h);
    }
    if (high - low > 4.5) return null;
    // Where the Chiendent is at work under the ground, some of what stands is its roots: whole districts of them.
    const weed = this.gen > 4 ? infestation(x, z, this.seed) : 0;
    if ((roll * 977) % 1 < 0.6 * weed) return { y: (low + p.height) / 2, kind: 'root' };
    // And in the Mojave, some of it is a tree of another age, turned to stone.
    if (this.gen > 4 && (roll * 613) % 1 < 0.45 * this.biomesAt(x, z)[MOJAVE]) return { y: (low + p.height) / 2, kind: 'tree' };
    return { y: (low + p.height) / 2, kind: roll < 0.6 ? 'arch' : 'mushroom' };
  }

  /**
   * Move the origin to a good place to begin: level sand, looking out on what makes this desert. It is the desert
   * around the origin of the geography, well inside, so that none is favoured for having better views.
   */
  private findStart(): void {
    const home = this.biomes.dominant(0, 0);
    if (this.gen > 3) return this.findOpening(home);
    if (!this.seekStart(BIOMES[home], (x, z) => this.biomes.weights(x, z)[home] > 0.999)
      && !this.seekStart(BIOMES[home], () => true)) this.startHeight = this.raw(0, 0).height;
  }

  /**
   * The same from generation 4 on, for the scene the drive begins with. A place is worth its easy road, what makes this
   * desert in sight, something high ahead and something still hidden behind the relief.
   */
  private findOpening(home: number): void {
    const { view } = BIOMES[home], none = { score: -Infinity, fit: -Infinity, x: 0, z: 0, height: this.raw(0, 0).height };
    const best: Record<Natural, typeof none> = { openRoad: none, ridge: none, downhill: none };
    for (const inside of [true, false]) {
      for (let k = 0; k < 900; k++) {
        const x = (random(k, 1, this.seed) - 0.5) * 16000, z = (random(k, 2, this.seed) - 0.5) * 16000;
        if (inside && this.biomes.weights(x, z)[home] <= 0.999) continue;
        const here = this.raw(x, z);
        if (here.rock + here.salt * (view.salt > 1 ? 0.3 : 1) + here.gravel * 0.4 > 0.45) continue;
        const known = new Map<number, number>();
        const at: Around = (aside, ahead) => {
          const key = aside * 4096 + ahead;
          let h = known.get(key);
          if (h === undefined) known.set(key, h = this.raw(x + aside, z + ahead).height - here.height);
          return h;
        };
        // The first metres are always easy.
        let cut = 0;
        for (const [dx, dz] of [[25, 0], [-25, 0], [0, 45], [0, -90]] as const) cut += Math.min(30, Math.abs(at(dx, dz))) * 0.12;
        if (cut > 2.6) continue;
        const fits = { ridge: FITS.ridge(at), downhill: FITS.downhill(at) };
        for (const dz of [180, 330, 640, 1000]) cut += Math.min(30, Math.abs(at(0, dz))) * 0.03;
        const level = cut <= 5;
        if (!level && fits.ridge < 0.5 && fits.downhill < 0.5) continue;
        let sight = 0, high = 0, hidden = 0;
        for (let i = 0; i < 18; i++) {
          const angle = (i % 2 ? 1 : -1) * (0.3 + 1.1 * random(i, 3, 7)), reach = 170 + 34 * i;
          const p = this.raw(x + Math.sin(angle) * reach, z + Math.cos(angle) * reach), h = p.height - here.height;
          sight += Math.min(1.6, view.rock * p.rock * 0.5 + view.salt * p.salt * 0.4 - view.basalt * p.mud * 0.3 + view.high * Math.max(0, h - 8) / 50);
        }
        // Three looks ahead: the highest thing, and the share of the ground that one does not see yet.
        for (const angle of [-0.45, 0, 0.45]) for (let d = 150, slope = -Infinity; d <= 950; d += 160) {
          const h = at(Math.round(Math.sin(angle) * d), Math.round(Math.cos(angle) * d)) - 2;
          if (h / d < slope) hidden += 1 / 18;
          slope = Math.max(slope, h / d);
          if (d > 300) high = Math.max(high, h);
        }
        const worth = sight * 0.5 + 0.9 * smoothstep(8, 45, high) + 0.7 * (1 - Math.min(1, Math.abs(hidden - 0.4) / 0.4));
        const keep = (name: Natural, score: number, fit: number) => { if (score > best[name].score) best[name] = { score, fit, x, z, height: here.height }; };
        if (level) keep('openRoad', worth - cut, 1);
        if (fits.ridge >= 0.5) keep('ridge', fits.ridge * 5 + worth * 0.5, fits.ridge);
        if (fits.downhill >= 0.5) keep('downhill', fits.downhill * 5 + worth * 0.5, fits.downhill);
      }
      if (best.openRoad.fit > 0) break;
    }
    this.opening = openingOf(this.seed, home, { openRoad: best.openRoad.fit, ridge: best.ridge.fit, downhill: best.downhill.fit });
    const { scenario } = this.opening, { x, z, height } = best[scenario === 'ridge' || scenario === 'downhill' ? scenario : 'openRoad'];
    [this.offsetX, this.offsetZ, this.startHeight] = [x, z, height];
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

/** Sand comes to rest at one angle: steeper, the ground would be taken for rock. Bends of the dune steepen it further. */
const SLIP = 0.42;
/** The share of a dune's length that its slip face takes, for a dune `height` m high every `length` m. */
const slipFace = (height: number, length: number, least: number, most: number): number => Math.min(most, Math.max(least, 1.28 * height / (SLIP * length)));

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
