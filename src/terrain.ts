import { kitExtras } from './kit';
import { type BuiltSite, buildSite, type Frail } from './sites';
import { bench, render, ride, trial } from './benchmark';
import * as THREE from 'three';
import { COUNT, type Generation, LATEST, pure, sharesOf, type Weights } from './biome-map';
import RAPIER from '@dimforge/rapier3d-compat';
import { CELLS, CHUNK, SIDE, WIND, World } from './worldgen';
import { BEND_SCALE, exposure, LEVEL_BEND, MASK_STRIDE } from './surface-masks';
import { facets, ROOM } from './facets';
import { goesUnder, LANDMARK_RADIUS } from './landmarks';
import { ROOT_MATERIAL } from './roots';
import { type BiomeAttributes, FADE, FADING, type GroundMaterials, GroundMesh, MIXED, type Spare, SUN_HOUR } from './ground';
import { SETTLED } from './settled-sand';
import { sunlit } from './sun';
import { COARSE, DAY, FAR, HEM, id, LEVELS, POINTS, type Sheet, sizeOf, Survey, type Tile, TILES } from './survey';
import type { Skyline } from './skyline';
import type { Delivery, Order } from './survey.worker';
import type { TileLog } from './tile-log';
import SurveyWorker from './survey.worker?worker';

/** How far the world is drawn, in meters: a setting, within these bounds. */
export const VIEW_DISTANCES = { min: 600, max: 2000, step: 200, default: 1200 };
const VIEW_DISTANCE_KEY = 'raptor-drive:view-distance';
const START_DISTANCE = 620; // m, loaded before the game starts, the rest comes out of the haze
/** m, computed beyond what is drawn: the haze never has to come closer, and the ground gets finer in time. */
const AHEAD = [40, 40, 192, 192];
const LEAD = 1.2; // s, and as much around the place where the truck will be by then
const KEPT = 64; // m further, before a square is thrown away
const SOLID_DISTANCE = 100; // m, ground with collisions around the truck
const URGENT_DISTANCE = 24; // m, never wait for a worker this close
const SURE_DISTANCE = 60; // m, where the finest ground is drawn, whatever is late beyond
const EXACT_DISTANCE = 32; // m, where every triangle driven on is drawn; farther, those that show
const THREADS = 1;
const ORDERS = 2; // given in advance to a thread, so that it never waits
const INSTALLING = 0.08; // share of the time, to put in place what has been computed
const SHARPENING = 90; // m/s, how fast a level takes back the ground it had left to the next one
const HANG = 2; // m, plus half a cell: how far the ground hangs behind the joints
/** How much closer to a sheet the eye comes before its triangles are chosen again: m, and share of the distance to it. */
const CLOSER = { least: 12, share: 0.2 };
const CHOICES = 6; // sheets per image, at most: a late one hardly shows
const USUAL_LINES = 1080; // of the picture for which `sight` is computed

/** Buffers that every sheet shares, on the graphics card too. */
const SHARED = new Set<THREE.BufferAttribute | THREE.InterleavedBufferAttribute>();
const share = <T extends THREE.BufferAttribute | THREE.InterleavedBufferAttribute>(attribute: T): T => {
  SHARED.add(attribute);
  return attribute;
};
/** Where the points of a sheet are around its middle, the same for all those of a level. */
const GRIDS = LEVELS.map(({ cell }, level) => {
  const position = new Float32Array(POINTS * 3), piece = new Float32Array(POINTS * 3), half = CELLS / 2;
  for (let k = 0; k < POINTS; k++) {
    const hangs = k >= SIDE * SIDE, from = hangs ? HEM[k - SIDE * SIDE] : k;
    position.set([((from % SIDE) - half) * cell, 0, (Math.floor(from / SIDE) - half) * cell], k * 3);
    piece.set([level, hangs ? HANG + cell / 2 : 0, 0], k * 3);
  }
  return { position: share(new THREE.BufferAttribute(position, 3)), piece: share(new THREE.BufferAttribute(piece, 3)) };
});
/** Never read: but without normals of their own, sheets would need other shaders than rocks. */
const NORMALS = share(new THREE.BufferAttribute(new Float32Array(POINTS * 3), 3));
const NO_ROUTE = share(new THREE.BufferAttribute(new Float32Array(POINTS * 4), 4));
const NO_MASKS = share(new THREE.BufferAttribute(new Uint8Array(POINTS * MASK_STRIDE), MASK_STRIDE));
/** Sheets inside a single desert, nearly all of them, share the same two buffers. */
const WHOLE = Array.from({ length: COUNT }, (_, n) => {
  const shares = new Uint8Array(POINTS * 8);
  for (let k = n; k < shares.length; k += 8) shares[k] = 255;
  return biomeAttributes(shares).map(share) as BiomeAttributes;
});
function biomeAttributes(shares: Uint8Array): BiomeAttributes {
  const buffer = new THREE.InterleavedBuffer(shares, 8);
  return [new THREE.InterleavedBufferAttribute(buffer, 4, 0, true), new THREE.InterleavedBufferAttribute(buffer, 4, 4, true)];
}
function setBiomes(geometry: THREE.BufferGeometry, [a, b]: BiomeAttributes): void {
  geometry.setAttribute('biomeA', a).setAttribute('biomeB', b);
}
/** What the graphics card gets of a sheet. */
function dress({ level, heights, slopes, light, surface, masks, routes, biomes, climate }: Omit<Sheet, 'i' | 'j' | 'least' | 'most' | 'trail' | 'plain' | 'sight'>): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(ROOM), 1));
  geometry.setAttribute('position', GRIDS[level].position).setAttribute('piece', GRIDS[level].piece).setAttribute('normal', NORMALS);
  geometry.setAttribute('heights', new THREE.BufferAttribute(heights, 2));
  geometry.setAttribute('slopes', new THREE.BufferAttribute(slopes, 4, true));
  geometry.setAttribute('light', new THREE.BufferAttribute(light, 4, true));
  geometry.setAttribute('surface', new THREE.BufferAttribute(surface, 4, true));
  geometry.setAttribute('masks', masks.length ? new THREE.BufferAttribute(masks, MASK_STRIDE) : NO_MASKS);
  geometry.setAttribute('route', routes.length ? new THREE.BufferAttribute(routes, 4) : NO_ROUTE);
  setBiomes(geometry, biomes.length ? biomeAttributes(biomes) : WHOLE[climate]);
  return geometry;
}

/** A square of ground in place. */
interface Ground {
  sheet: Sheet;
  mesh: GroundMesh;
  /** Quarters it draws itself, the others being left to the level below. */
  mask: number;
  /** Its triangles were chosen with the truck there, the eye that far from the truck, for a picture of so many lines, and hold until it comes closer by `spare`. */
  chosen: { x: number; z: number; away: number; lines: number; spare: number };
  collider: RAPIER.Collider | null; // finest level only
  closest: number; // m, for the log
}

/** What stands on a tile, in place. */
interface Standing {
  tile: Tile;
  landmark: GroundMesh | null;
  /** Roots of the Chiendent: not rock, and not drawn as the ground is. */
  root: THREE.Mesh | null;
  colliders: RAPIER.Collider[];
  sites: BuiltSite[];
  reach: number;
  closest: number;
}

/** Filled by `Terrain.probe`. */
export interface Probe {
  height: number;
  rock: number;
  salt: number;
  gravel: number;
  heat: number;
  /** Road, track, mud or basalt: 0 where the ground is the plain one. */
  route: number;
  /** Hours between which the sun reaches the place. */
  from: number;
  to: number;
  /** 0 flat, 1 a wall. */
  steep: number;
  /** 0..1, curvature on opposite sides, windward exposure and the spread of the weed. */
  crest: number;
  cavity: number;
  exposure: number;
  blight: number;
  sheet: Sheet | null;
  point: number;
}
export const newProbe = (): Probe => ({
  height: 0, rock: 0, salt: 0, gravel: 0, heat: 0, route: 0, from: 0, to: 24, steep: 0, sheet: null, point: 0,
  crest: 0, cavity: 0, exposure: 0.5, blight: 0,
});

export interface Surface {
  rock: number;
  salt: number;
  gravel: number;
  heat: number;
  asphalt: number;
  dirt: number;
  mud: number;
  /** 0 = soft sand, 1 = hard ground. */
  firm: number;
  /** Shares of the deserts. */
  biomes: Weights;
}

/**
 * Endless ground, at three levels of detail: a worker computes each square a little before it is needed, the ones left
 * behind are thrown away. A coarse square stays until finer ones replace it, quarter by quarter. Rendering and physics
 * share the same heights.
 */
export class Terrain {
  /** Handles of the colliders that are neither ground nor rock. */
  readonly buildings = new Set<number>();
  generator: World;
  /** Slippery patches laid by the events, said again at each image: mud, a sheet of water, ice. */
  readonly slicks: { x: number; z: number; radius: number; strength: number }[] = [];
  /** How much of the grip is lost here, 0..1. */
  slick(x: number, z: number): number {
    let most = 0;
    for (const s of this.slicks) most = Math.max(most, s.strength * Math.min(1, 2 - (2 * Math.hypot(x - s.x, z - s.z)) / s.radius));
    return most;
  }
  /** Something solid stands here. Set by the props. */
  blocked: (x: number, z: number) => boolean = () => false;
  /** Everything closer than this is loaded. */
  loadedDistance = 0;
  /** How far the world is drawn, in meters. */
  viewDistance = clampViewDistance(Number.parseFloat(localStorage.getItem(VIEW_DISTANCE_KEY) ?? ''));
  private readonly grounds = LEVELS.map(() => new Map<number, Ground>());
  private readonly standing = new Map<number, Standing>();
  /** Asked from the workers, by layer. */
  private readonly pending = Array.from({ length: TILES + 1 }, () => new Set<number>());
  /** Since the start, for the performance journal. */
  readonly installed = { chunks: 0, sites: 0 };
  /** Changes with what is in place. */
  revision = 0;

  get ordered(): number { return this.pending.reduce((sum, layer) => sum + layer.size, 0); }
  private readonly arrived: Delivery[] = [];
  /** Computed, and waiting to be put in place. */
  get waiting(): number { return this.arrived.length; }
  /** 1 when all the ground is as fine as its distance calls for. */
  get sharpness(): number { return Math.min(...LEVELS.slice(0, COARSE).map(({ reach }, level) => FADE.uReach.value.getComponent(level) / reach)); }
  /** For the measured rides only. */
  log: TileLog | null = null;
  /** The same: what has been computed beforehand, by name. */
  stock: Map<string, Delivery> | null = null;
  /** What rises above the haze, further than the ground. */
  skyline: Skyline | null = null;
  private readonly outlines = new Set<number>(); // asked
  private readonly crew: { worker: Worker; orders: number }[] = [];
  /** The same computation on this thread, for what cannot wait. */
  private survey: Survey | null = null;
  private complete: (() => void) | null = null;
  /** Nobody sees the ground yet. */
  private loading = true;
  private wanted = START_DISTANCE;
  private before = performance.now();
  /** Where the truck is, and where it will be in a moment. */
  private readonly here = new THREE.Vector2();
  private readonly soon = new THREE.Vector2();
  /** What is not there yet, the closest to being seen first. */
  private readonly missing: { layer: number; i: number; j: number; late: number }[] = [];
  /** One pass to find how far refinement can go, one to reveal those quarters. Reused across levels and frames. */
  private readonly quarters: (Ground | undefined)[] = [];
  private readonly distances: number[] = [];

  constructor(
    private readonly scene: THREE.Scene,
    private readonly world: RAPIER.World,
    private readonly materials: GroundMaterials,
    seed: number,
    gen: Generation = LATEST,
  ) {
    this.generator = new World(seed, gen);
    LEVELS.forEach(({ reach }, level) => FADE.uReach.value.setComponent(level, Math.min(reach, 1e6)));
    for (let i = 0; i < (trial.workers || THREADS); i++) {
      const hand = { worker: new SurveyWorker(), orders: 0 };
      hand.worker.onmessage = ({ data }: MessageEvent<Delivery>) => {
        const { order } = data;
        hand.orders--;
        if (order.layer === FAR) {
          if (this.generator.is(order.seed, order.gen) && this.outlines.delete(id(order.i, order.j))) this.skyline?.add(order.i, order.j, data.outline!);
        } else if (this.generator.is(order.seed, order.gen)) { // else asked for the desert left behind
          this.arrived.push(data);
          this.log?.computed(nameOf(order.layer, order.i, order.j), data.ms);
        }
        this.send(); // whatever the pace of the images
      };
      hand.worker.onerror = (e) => {
        console.error('Terrain worker failed', e.message);
        hand.orders--; // this square stays missing, not all those after it
      };
      this.crew.push(hand);
    }
  }

  /** Resolves once the surroundings are there. Needs `follow` to be called meanwhile. */
  ready(distance = START_DISTANCE): Promise<void> {
    this.wanted = Math.min(distance, this.viewDistance); // never more than what can be loaded
    this.loading = true;
    return new Promise((resolve) => { this.complete = resolve; });
  }

  /** An empty sheet for each shader of the ground: the graphics card prepares them while the first ones are being computed. */
  samples(materials = this.materials.samples()): THREE.Object3D {
    const root = new THREE.Group(), geometry = dress({
      level: 0, heights: new Float32Array(POINTS * 2), slopes: new Int16Array(POINTS * 4), light: new Uint16Array(POINTS * 4),
      surface: new Uint8ClampedArray(POINTS * 4), masks: new Uint8Array(0), routes: new Float32Array(0), biomes: new Uint8Array(0), climate: 0,
    });
    for (const material of materials) root.add(new THREE.Mesh(geometry, material));
    return root;
  }

  /** The lighter shaders of the ground, prepared once the game is on screen. */
  spares(kind: Spare): THREE.Object3D { return this.samples(this.materials.spares(kind)); }
  adopt(kind: Spare): void { this.materials.adopt(kind); }

  /** Squares in place, out of those `ready` waits for. */
  progress(): { done: number; total: number } {
    let done = 0, total = 0;
    this.around((layer) => this.needed(layer), (layer, i, j) => {
      total++;
      if (this.has(layer, i, j)) done++;
    });
    return { done, total };
  }

  setViewDistance(distance: number): void {
    this.viewDistance = clampViewDistance(distance);
    this.wanted = Math.min(this.wanted, this.viewDistance);
    if (!bench && !ride) localStorage.setItem(VIEW_DISTANCE_KEY, String(this.viewDistance));
  }

  private reachOf(layer: number): number { return Math.min(LEVELS[layer]?.reach ?? Infinity, this.viewDistance); }
  /** What `ready` waits for: the ground up to some distance, and as fine as it will be drawn. */
  private needed(layer: number): number { return layer < COARSE ? this.reachOf(layer) : this.wanted; }
  /** m from the truck to a square, now or in a moment. */
  private gap(layer: number, i: number, j: number): number {
    const { here, soon } = this, size = sizeOf(layer);
    return Math.min(distanceTo(i, j, here.x, here.y, size), distanceTo(i, j, soon.x, soon.y, size));
  }
  private has(layer: number, i: number, j: number): boolean { return (layer === TILES ? this.standing : this.grounds[layer]).has(id(i, j)); }

  /** What a truck asks for along a way, in the order it comes. */
  squares(way: { x: number; z: number }[]): Pick<Order, 'layer' | 'i' | 'j'>[] {
    const found = new Map<string, Pick<Order, 'layer' | 'i' | 'j'>>();
    for (const { x, z } of way) for (let layer = TILES; layer >= 0; layer--) {
      const size = sizeOf(layer), reach = this.reachOf(layer) + AHEAD[layer];
      for (let j = Math.floor((z - reach) / size); j * size < z + reach; j++) for (let i = Math.floor((x - reach) / size); i * size < x + reach; i++) {
        if (distanceTo(i, j, x, z, size) < reach && !this.has(layer, i, j)) found.set(nameOf(layer, i, j), { layer, i, j });
      }
    }
    return [...found.values()];
  }

  /** Every square closer than a distance, which depends on the layer. No temporary object per visited tile. */
  private around(far: (layer: number) => number, visit: (layer: number, i: number, j: number, gap: number, now: number) => void): void {
    const { here, soon } = this;
    const still = here.x === soon.x && here.y === soon.y;
    for (let layer = TILES; layer >= 0; layer--) {
      const size = sizeOf(layer), reach = far(layer), x1 = Math.max(here.x, soon.x) + reach, z1 = Math.max(here.y, soon.y) + reach;
      for (let j = Math.floor((Math.min(here.y, soon.y) - reach) / size); j * size < z1; j++) for (let i = Math.floor((Math.min(here.x, soon.x) - reach) / size); i * size < x1; i++) {
        const now = distanceTo(i, j, here.x, here.y, size);
        const gap = still ? now : Math.min(now, distanceTo(i, j, soon.x, soon.y, size));
        if (gap < reach) visit(layer, i, j, gap, now);
      }
    }
  }

  /** Once per image. The velocity is in m/s. The eye: how far it is from the truck, in m, and how many lines its picture has. */
  follow(x: number, z: number, velocity = { x: 0, z: 0 }, eye = { away: 0, lines: USUAL_LINES }): void {
    const now = performance.now(), elapsed = Math.min(100, now - this.before), { loading } = this;
    this.before = now;
    this.here.set(x, z);
    this.soon.set(x + velocity.x * LEAD, z + velocity.z * LEAD);
    SETTLED.follow(this.generator, x, z);
    FADE.uFocus.value.set(x, z);
    // At least one, then a share of the time: whatever the pace of the images, the ground keeps up.
    do {
      const next = this.arrived.shift();
      if (!next) break;
      this.install(next);
    } while (loading || performance.now() - now < elapsed * INSTALLING);
    this.clear();
    this.request();
    this.arrange(loading ? Infinity : (elapsed / 1000) * SHARPENING);
    this.choose(eye);
    this.touch(x, z);
  }

  /** Throws away what is behind. */
  private clear(): void {
    const { x, y: z } = this.here, { soon } = this;
    for (let layer = 0; layer <= TILES; layer++) {
      const far = this.kept(layer), size = sizeOf(layer);
      if (layer === TILES) for (const one of this.standing.values()) {
        const { cx, cz } = one.tile, d = distanceTo(cx, cz, x, z);
        one.closest = Math.min(one.closest, d);
        if (d > far && distanceTo(cx, cz, soon.x, soon.y) > far) this.dismantle(id(cx, cz), one);
      } else for (const one of this.grounds[layer].values()) {
        const { i, j } = one.sheet, d = distanceTo(i, j, x, z, size);
        one.closest = Math.min(one.closest, d);
        if (d > far && distanceTo(i, j, soon.x, soon.y, size) > far) this.remove(id(i, j), one);
      }
    }
  }
  private kept(layer: number): number { return this.reachOf(layer) + AHEAD[layer] + KEPT; }

  private request(): void {
    let nearest = Infinity, wanting = false, count = 0;
    this.around((layer) => this.reachOf(layer) + AHEAD[layer], (layer, i, j, d, away) => {
      if (this.has(layer, i, j)) return;
      const needed = away < this.needed(layer);
      if (away < URGENT_DISTANCE && (!layer || layer === TILES)) {
        this.hurry(layer, i, j);
        return;
      }
      // While loading, first what the start waits for.
      const late = d - this.reachOf(layer) + (this.loading && !needed ? 1e5 : 0), entry = this.missing[count++];
      if (entry) {
        entry.layer = layer;
        entry.i = i;
        entry.j = j;
        entry.late = late;
      } else this.missing.push({ layer, i, j, late });
      if (layer >= COARSE) nearest = Math.min(nearest, away);
      wanting ||= needed;
    });
    this.missing.length = count;
    this.missing.sort((a, b) => a.late - b.late);
    this.loadedDistance = Math.min(nearest, this.viewDistance);
    // Include what lies beyond the view in the benchmark so its installation cannot skew the first samples.
    if (this.complete && !wanting && (!(bench || ride) || !this.missing.length)) {
      this.complete();
      this.complete = null;
      this.loading = false;
    }
    this.send();
  }

  /** Keeps the workers busy. */
  private send(): void {
    const { seed, gen } = this.generator, { x, y: z } = this.here, root = sizeOf(COARSE);
    for (const { layer, i, j } of this.missing) {
      if (this.pending[layer].has(id(i, j)) || this.has(layer, i, j)) continue;
      const known = this.stock?.get(nameOf(layer, i, j));
      if (known) {
        this.pending[layer].add(id(i, j));
        this.arrived.push(known);
        this.stock!.delete(nameOf(layer, i, j));
        continue;
      }
      // The same thread for a whole coarse square: it knows its points already.
      const size = sizeOf(layer), hand = this.crew[Math.abs(Math.floor((i * size) / root) + Math.floor((j * size) / root)) % this.crew.length];
      if (hand.orders >= ORDERS) {
        if (this.crew.every(({ orders }) => orders >= ORDERS)) break;
        continue;
      }
      hand.orders++;
      this.pending[layer].add(id(i, j));
      this.log?.asked(nameOf(layer, i, j), this.reachOf(layer));
      hand.worker.postMessage({ seed, gen, layer, i, j, x, z, view: this.viewDistance, slow: trial.slow } satisfies Order);
    }
    // The far relief comes last, when a thread has nothing else to do.
    const idle = this.loading ? undefined : this.crew.find(({ orders }) => !orders), far = idle && this.skyline?.next(x, z, this.outlines);
    if (!idle || !far) return;
    idle.orders++;
    this.outlines.add(id(far.i, far.j));
    idle.worker.postMessage({ seed, gen, layer: FAR, ...far, x, z, view: this.viewDistance, slow: trial.slow } satisfies Order);
  }

  /** The truck is about to drive there: computed on the spot. */
  private hurry(layer: number, i: number, j: number): void {
    const { seed, gen } = this.generator;
    this.survey ??= new Survey(this.generator);
    const place = (layer: number, i: number, j: number) => {
      const start = performance.now(), sheet = layer === TILES ? null : this.survey!.sheet(layer, i, j), tile = layer === TILES ? this.survey!.tile(i, j) : null, ms = performance.now() - start;
      this.log?.computed(nameOf(layer, i, j), ms);
      this.install({ order: { seed, gen, layer, i, j, x: 0, z: 0, view: 0, slow: 0 }, sheet, tile, ms }, true);
    };
    place(layer, i, j);
    // It only shows on top of the levels above.
    if (!layer && !this.loading) for (let level = 1; level <= COARSE; level++) if (!this.has(level, i >> level, j >> level)) place(level, i >> level, j >> level);
    this.survey.forget((i + 0.5) * CHUNK, (j + 0.5) * CHUNK, 0);
  }

  /** Which squares are drawn: the finest that are there, each within the reach of its level. `growth`: m that a level can take back. */
  private arrange(growth: number): void {
    const { value: reach } = FADE.uReach, { x, y: z } = this.here, { quarters, distances, grounds } = this;
    // At first only the coarsest level is showing. Every finer sheet must be invited by its parent.
    for (let level = COARSE; level >= 0; level--) for (const one of grounds[level].values()) one.mesh.visible = level === COARSE;
    for (let level = COARSE - 1; level >= 0; level--) {
      const size = sizeOf(level), above = grounds[level + 1], finer = grounds[level];
      let n = 0;
      // Its edges have the shape of the level above, which must not have started to fade there.
      let most = Math.min(LEVELS[level].reach, Math.max(SURE_DISTANCE, reach.getComponent(level + 1) * (1 - FADING) - size * Math.SQRT2));
      for (const one of above.values()) {
        if (!one.mesh.visible) continue;
        const { i, j } = one.sheet;
        for (let q = 0; q < 4; q++, n++) {
          const a = i * 2 + (q & 1), b = j * 2 + (q >> 1);
          distances[n] = distanceTo(a, b, x, z, size);
          quarters[n] = finer.get(id(a, b));
          if (!quarters[n]) most = Math.min(most, distances[n]); // late: the level ends before it
        }
      }
      const far = Math.max(1, Math.min(most, reach.getComponent(level) + growth));
      reach.setComponent(level, far);
      n = 0;
      for (const one of above.values()) {
        if (!one.mesh.visible) continue;
        let mask = 15;
        for (let q = 0; q < 4; q++, n++) {
          const ground = quarters[n];
          quarters[n] = undefined; // never retain a discarded sheet
          if (!ground || distances[n] >= far) continue;
          mask &= ~(1 << q);
          ground.mesh.visible = true;
        }
        this.uncover(one, mask);
        one.mesh.visible = mask !== 0;
      }
    }
  }

  private uncover(ground: Ground, mask: number): void {
    if (mask === ground.mask) return;
    ground.mask = mask;
    ground.chosen.spare = -1;
    if (mask) ground.mesh.bounds.copy(boundsOf(ground.sheet, mask));
  }

  /** The triangles of what is drawn, chosen again as the truck comes closer. */
  private choose({ away, lines }: { away: number; lines: number }): void {
    const { x, y: z } = this.here;
    let left = CHOICES;
    for (const [level, grounds] of this.grounds.entries()) for (const { sheet: { i, j, sight }, mesh: { visible, geometry }, mask, chosen } of grounds.values()) {
      if (!visible) continue;
      const { cell } = LEVELS[level], size = sizeOf(level), index = geometry.index!, d = distanceTo(i, j, x, z, size);
      // Seen from its closest point. Nothing to do for what is left behind.
      const closer = Math.hypot(THREE.MathUtils.clamp(x, i * size, (i + 1) * size) - chosen.x, THREE.MathUtils.clamp(z, j * size, (j + 1) * size) - chosen.z) - chosen.away - (d - away);
      if (chosen.spare >= 0 && ((closer < chosen.spare && chosen.lines === lines) || left-- <= 0)) continue;
      const spare = Math.max(CLOSER.least, CLOSER.share * d);
      const count = facets(sight, mask, { x: x / cell - i * CELLS, z: z / cell - j * CELLS, cell, slack: spare + away, near: EXACT_DISTANCE, blur: USUAL_LINES / lines }, index.array as Uint16Array);
      Object.assign(chosen, { x, z, away, lines, spare });
      geometry.setDrawRange(0, count);
      index.clearUpdateRanges();
      index.addUpdateRange(0, count);
      index.needsUpdate = true;
    }
  }

  /** What can be touched, and what moves. */
  private touch(x: number, z: number): void {
    const time = performance.now() / 1000;
    for (const ground of this.grounds[0].values()) {
      const d = distanceTo(ground.sheet.i, ground.sheet.j, x, z);
      if (d < SOLID_DISTANCE) ground.collider ??= this.solid(ground.sheet);
      else if (ground.collider && d > SOLID_DISTANCE + 30) {
        this.world.removeCollider(ground.collider, false);
        ground.collider = null;
      }
    }
    for (const one of this.standing.values()) {
      if (!one.sites.length && !one.landmark && !one.root) continue;
      const d = distanceTo(one.tile.cx, one.tile.cz, x, z);
      for (const site of one.sites) site.update(d, time);
      if (d > one.reach + 30) this.soften(one);
      else if (d < one.reach) this.solidify(one);
    }
  }

  /** Called after updating the camera matrices, once per rendered view. */
  aim(camera: THREE.Camera): void {
    this.materials.look();
    for (const grounds of this.grounds) for (const { mesh } of grounds.values()) if (mesh.visible) this.materials.select(mesh, camera.matrixWorldInverse);
    for (const { landmark } of this.standing.values()) if (landmark) this.materials.select(landmark, camera.matrixWorldInverse);
  }

  /** Another desert: forgets everything about this one. */
  change(seed: number, gen: Generation = LATEST): void {
    for (const grounds of this.grounds) for (const [key, ground] of grounds) this.remove(key, ground);
    for (const [key, one] of this.standing) this.dismantle(key, one);
    for (const layer of this.pending) layer.clear();
    this.outlines.clear();
    this.skyline?.clear();
    this.arrived.length = this.missing.length = 0;
    this.loadedDistance = 0;
    this.loading = true;
    this.survey = null;
    this.generator = new World(seed, gen);
  }

  /** What stands around, tile by tile. */
  *tiles(): Iterable<Tile> {
    for (const { tile } of this.standing.values()) yield tile;
  }

  /** The ground around, the coarse squares first. */
  *sheets(): Iterable<Sheet> {
    for (let level = COARSE; level >= 0; level--) for (const { sheet } of this.grounds[level].values()) yield sheet;
  }

  /** The arch gone through between two points close to each other, among the rocks already there. */
  throughArch(from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }): boolean {
    const cx = Math.floor(to.x / CHUNK), cz = Math.floor(to.z / CHUNK);
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) {
      const rock = this.standing.get(id(i, j))?.tile.landmark;
      if (rock && goesUnder(rock, from, to)) return true;
    }
    return false;
  }

  /** The finest level known in the middle of a tile. */
  finest(cx: number, cz: number): number {
    for (let level = 0; level <= COARSE; level++) if (this.grounds[level].has(id(cx >> level, cz >> level))) return level;
    return TILES;
  }

  *loadedSites(): Iterable<BuiltSite> {
    for (const { sites } of this.standing.values()) yield* sites;
  }

  /** Knocks something down for good. */
  fell(site: BuiltSite, one: Frail): void {
    site.fell(one);
    const { collider } = one;
    one.collider = undefined;
    if (!collider) return;
    for (const { colliders } of this.standing.values()) {
      const k = colliders.indexOf(collider);
      if (k < 0) continue;
      colliders.splice(k, 1);
      this.buildings.delete(collider.handle);
      this.world.removeCollider(collider, true);
    }
  }

  /** The finest ground known at a place. */
  private under(x: number, z: number): Sheet | undefined {
    const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
    for (let level = 0; level <= COARSE; level++) {
      const ground = this.grounds[level].get(id(cx >> level, cz >> level));
      if (ground) return ground.sheet;
    }
  }

  /** Ground height, on the triangles one drives on. Beyond the two finest levels, what the world says before the sand slides. */
  height(x: number, z: number): number {
    const sheet = this.under(x, z);
    return sheet && sheet.level < COARSE ? heightOn(sheet, x, z) : this.generator.place(x, z).height;
  }

  /** Ground height as it is drawn, coarser from afar. */
  drawn(x: number, z: number): number {
    const sheet = this.under(x, z);
    return sheet ? heightOn(sheet, x, z) : this.generator.place(x, z).height;
  }

  /** Ground normal, smoothed over about a truck's length. */
  normal(x: number, z: number, target = new THREE.Vector3()): THREE.Vector3 {
    const d = 2;
    return target.set(
      this.height(x - d, z) - this.height(x + d, z), 2 * d, this.height(x, z - d) - this.height(x, z + d),
    ).normalize();
  }

  /** The deck and the gully below share XZ coordinates. Pick the layer at wheel height. */
  deck(x: number, z: number, y: number): number | undefined {
    const s = this.generator.atlas.nearby(x, z);
    if (!s || y < s.y - 0.5) return;
    if (s.kind !== 'bridge' && s.kind !== 'broken' && s.kind !== 'interchange') return;
    const dx = x - s.x, dz = z - s.z, c = Math.cos(s.yaw), n = Math.sin(s.yaw), u = Math.abs(dx * c - dz * n), v = Math.abs(dx * n + dz * c);
    if ((s.kind === 'bridge' || s.kind === 'broken') && u < 7.5 && v < 42) {
      if (s.kind === 'broken' && v < 19) return v < 5 ? undefined : s.y + 0.05 + (19 - v) * 0.141;
      return s.y + 0.04;
    }
    if (s.kind === 'interchange' && v < 7 && u < 159) {
      const h = s.y + 9 - Math.max(0, u - 89) * 0.129;
      if (y >= h - 0.5) return h;
    }
  }

  surface(x: number, z: number, y?: number): Surface {
    const { sheet, k } = this.nearestPoint(x, z);
    const [rock, salt, gravel, heat] = sheet ? Array.from(sheet.surface.subarray(k * 4, k * 4 + 4), (n) => n / 255) : [0, 0, 0, 0];
    const route = sheet?.routes;
    const width = route?.[k * 4 + 2] ?? 0;
    const onDeck = y !== undefined && this.deck(x, z, y) !== undefined;
    const asphalt = onDeck ? 1 : width > 0 ? route![k * 4] : 0;
    const dirt = width < 0 ? route![k * 4] : 0;
    const mud = Math.max(0, route?.[k * 4 + 3] ?? 0);
    const firm = Math.max(rock, salt, gravel * 0.7, asphalt) * (1 - mud);
    return { rock, salt, gravel, heat, asphalt, dirt, mud, firm, biomes: sheet ? sharesOf(sheet, k) : pure(0) };
  }

  /** What lies at a place, for small things put there in great numbers: nothing is created. False where no ground is drawn yet. */
  probe(x: number, z: number, out: Probe): boolean {
    const sheet = this.under(x, z);
    if (!sheet) return false;
    const { cell } = LEVELS[sheet.level], k = Math.round(z / cell - sheet.j * CELLS) * SIDE + Math.round(x / cell - sheet.i * CELLS), { surface, routes, light, slopes } = sheet;
    out.height = heightOn(sheet, x, z);
    out.rock = surface[k * 4] / 255;
    out.salt = surface[k * 4 + 1] / 255;
    out.gravel = surface[k * 4 + 2] / 255;
    out.heat = surface[k * 4 + 3] / 255;
    out.route = routes.length ? Math.max(routes[k * 4], Math.abs(routes[k * 4 + 3])) : 0;
    out.from = light[k * 4] / DAY;
    out.to = light[k * 4 + 1] / DAY;
    out.steep = Math.hypot(slopes[k * 4], slopes[k * 4 + 1]) / 32767;
    const masks = sheet.masks, bend = masks.length ? (masks[k * MASK_STRIDE] - LEVEL_BEND) / BEND_SCALE : 0;
    out.crest = Math.max(0, bend);
    out.cavity = Math.max(0, -bend);
    out.exposure = exposure((slopes[k * 4] * WIND.x + slopes[k * 4 + 1] * WIND.z) / 32767, bend);
    out.blight = masks.length ? masks[k * MASK_STRIDE + 2] / 255 : 0;
    out.sheet = sheet;
    out.point = k;
    return true;
  }

  /** Hours when the sun comes over the relief, then goes behind it. */
  daytime(x: number, z: number): [number, number] {
    const { sheet, k } = this.nearestPoint(x, z);
    return sheet ? [sheet.light[k * 4] / DAY, sheet.light[k * 4 + 1] / DAY] : [0, 24];
  }

  /** 1 in the sun, 0 in the shadow of a dune or a cliff. */
  sunlight(x: number, z: number): number { return sunlit(...this.daytime(x, z), SUN_HOUR.value); }

  private nearestPoint(x: number, z: number): { sheet: Sheet | undefined; k: number } {
    const sheet = this.under(x, z);
    if (!sheet) return { sheet, k: 0 };
    const { cell } = LEVELS[sheet.level];
    return { sheet, k: Math.round(z / cell - sheet.j * CELLS) * SIDE + Math.round(x / cell - sheet.i * CELLS) };
  }

  private install({ order: { layer, i, j }, sheet, tile }: Delivery, urgent = false): void {
    this.pending[layer].delete(id(i, j));
    if (this.has(layer, i, j)) return;
    if (!urgent && this.gap(layer, i, j) > this.kept(layer)) { // the truck went elsewhere
      this.log?.gone(nameOf(layer, i, j));
      return;
    }
    this.log?.placed(nameOf(layer, i, j), urgent);
    this.revision++;
    this.installed.chunks++;
    if (sheet) this.grounds[layer].set(id(i, j), { sheet, mesh: this.lay(sheet), mask: 15, chosen: { x: 0, z: 0, away: 0, lines: 0, spare: -1 }, collider: null, closest: Infinity });
    if (tile) this.standing.set(id(i, j), this.build(tile));
  }

  private lay(sheet: Sheet): GroundMesh {
    const { level, i, j } = sheet, size = sizeOf(level), geometry = dress(sheet);
    const mesh = new GroundMesh(geometry, this.materials, sheet.biomes.length ? MIXED : sheet.climate, sheet.plain);
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.position.set((i + 0.5) * size, 0, (j + 0.5) * size);
    mesh.updateMatrix();
    mesh.updateMatrixWorld();
    mesh.bounds.copy(boundsOf(sheet, 15));
    geometry.boundingBox = mesh.bounds.clone().translate(mesh.position.clone().negate());
    geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(new THREE.Sphere());
    this.scene.add(mesh);
    if (!render.ground) hide(mesh);
    return mesh;
  }

  private build(tile: Tile): Standing {
    const sites = tile.sites.map((site) => buildSite(site, this.generator.biomesAt(site.x, site.z)));
    this.installed.sites += sites.length;
    for (const site of sites) this.scene.add(site.root);
    if (!render.sites) for (const site of sites) hide(site.root);
    // (A giant reaches well beyond its tile.)
    const reach = SOLID_DISTANCE + tile.sites.reduce((r, s) => Math.max(r, s.radius), tile.landmark ? LANDMARK_RADIUS * tile.landmark.size * 0.9 : 0);
    const one: Standing = { tile, landmark: null, root: null, colliders: [], sites, reach, closest: Infinity };
    if (!tile.landmark) return one;
    const { position, normal, index, x, y, z } = tile.landmark, count = position.length / 3, geometry = new THREE.BufferGeometry();
    geometry.setIndex(new THREE.BufferAttribute(index, 1));
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    if (tile.landmark.color) {
      geometry.setAttribute('color', new THREE.BufferAttribute(tile.landmark.color, 3));
      one.root = new THREE.Mesh(geometry, ROOT_MATERIAL);
      one.root.position.set(x, y, z);
      one.root.matrixAutoUpdate = false;
      one.root.updateMatrix();
      one.root.castShadow = one.root.receiveShadow = true;
      this.scene.add(one.root);
      if (!render.ground) hide(one.root);
      return one;
    }
    const heat = 255 * this.generator.place(x, z).heat, shares = Array.from(this.generator.biomesAt(x, z));
    const only = shares.findIndex((n) => n === 1);
    const surface = new Uint8ClampedArray(count * 4), piece = new Uint8Array(count * 3), biomes = only < 0 ? new Uint8Array(count * 8) : null;
    for (let k = 0; k < count; k++) {
      surface[k * 4] = 255;
      surface[k * 4 + 3] = heat;
      piece[k * 3 + 2] = 1;
      if (biomes) for (let n = 0; n < COUNT; n++) biomes[k * 8 + n] = 255 * shares[n];
    }
    geometry.setAttribute('piece', new THREE.BufferAttribute(piece, 3));
    geometry.setAttribute('surface', new THREE.BufferAttribute(surface, 4, true));
    if (biomes) setBiomes(geometry, biomeAttributes(biomes));
    one.landmark = new GroundMesh(geometry, this.materials, only < 0 ? MIXED : only, true);
    one.landmark.place(x, y, z);
    one.landmark.castShadow = one.landmark.receiveShadow = true;
    this.scene.add(one.landmark);
    if (!render.ground) hide(one.landmark);
    return one;
  }

  private remove(key: number, { sheet, mesh, collider, closest }: Ground): void {
    if (collider) this.world.removeCollider(collider, false);
    this.log?.gone(nameOf(sheet.level, sheet.i, sheet.j), closest);
    this.scene.remove(mesh);
    release(mesh.geometry);
    this.grounds[sheet.level].delete(key);
    this.revision++;
  }

  private dismantle(key: number, one: Standing): void {
    this.soften(one);
    this.log?.gone(nameOf(TILES, one.tile.cx, one.tile.cz), one.closest);
    for (const rock of [one.landmark, one.root]) if (rock) {
      this.scene.remove(rock);
      release(rock.geometry);
    }
    for (const site of one.sites) site.dispose();
    this.standing.delete(key);
    this.revision++;
  }

  private solid({ i, j, heights }: Sheet): RAPIER.Collider {
    // Rapier stores heightfields column by column: rows run along Z, columns along X.
    const matrix = new Float32Array(SIDE * SIDE);
    for (let ix = 0; ix < SIDE; ix++) {
      for (let iz = 0; iz < SIDE; iz++) matrix[ix * SIDE + iz] = heights[(iz * SIDE + ix) * 2];
    }
    return this.world.createCollider(RAPIER.ColliderDesc
      .heightfield(CELLS, CELLS, matrix, { x: CHUNK, y: 1, z: CHUNK }, RAPIER.HeightFieldFlags.FIX_INTERNAL_EDGES)
      .setTranslation((i + 0.5) * CHUNK, 0, (j + 0.5) * CHUNK)
      .setFriction(0.9));
  }

  private solidify(one: Standing): void {
    if (one.colliders.length) return;
    const { landmark } = one.tile;
    for (const { root, vertices, indices, frail } of one.sites) {
      root.updateMatrixWorld();
      for (const thing of frail) {
        if (thing.down) continue;
        const { box: [x0, y0, z0, x1, y1, z1] } = kitExtras(thing.thing.name), at = new THREE.Vector3(), turn = new THREE.Quaternion(), scale = new THREE.Vector3();
        const slim = y1 > 6 ? 0.8 : 1, middle = new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), place = thing.thing.matrix.clone().premultiply(root.matrixWorld);
        place.decompose(at, turn, scale);
        middle.applyMatrix4(place);
        thing.collider = this.world.createCollider(RAPIER.ColliderDesc.cuboid(((x1 - x0) / 2) * scale.x * slim, ((y1 - y0) / 2) * scale.y, ((z1 - z0) / 2) * scale.z * slim).setTranslation(middle.x, middle.y, middle.z).setRotation(turn).setFriction(0.6));
        this.buildings.add(thing.collider.handle);
        one.colliders.push(thing.collider);
      }
      if (!indices.length) continue;
      const { x, y, z } = root.position;
      const structure = RAPIER.ColliderDesc.trimesh(vertices, indices, RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES)
        .setTranslation(x, y, z).setRotation(root.quaternion).setFriction(0.85);
      const building = this.world.createCollider(structure);
      this.buildings.add(building.handle);
      one.colliders.push(building);
    }
    if (landmark) {
      const rock = RAPIER.ColliderDesc
        .trimesh(landmark.position, landmark.index, RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES)
        .setTranslation(landmark.x, landmark.y, landmark.z)
        .setFriction(0.6);
      one.colliders.push(this.world.createCollider(rock));
    }
  }

  private soften({ colliders }: Standing): void {
    for (const collider of colliders) {
      this.buildings.delete(collider.handle); // the number is used again
      this.world.removeCollider(collider, false);
    }
    colliders.length = 0;
  }
}

/** On the triangles of a sheet. */
function heightOn({ level, i, j, heights: h }: Sheet, x: number, z: number): number {
  const { cell } = LEVELS[level], gx = x / cell - i * CELLS, gz = z / cell - j * CELLS;
  const ix = Math.min(Math.floor(gx), CELLS - 1), iz = Math.min(Math.floor(gz), CELLS - 1), u = gx - ix, v = gz - iz;
  const k = (iz * SIDE + ix) * 2, right = k + 2, below = k + SIDE * 2;
  if (u + v <= 1) return h[k] + (h[right] - h[k]) * u + (h[below] - h[k]) * v;
  const h11 = h[below + 2];
  return h11 + (h[below] - h11) * (1 - u) + (h[right] - h11) * (1 - v);
}

/** The box around the quarters of a sheet that are drawn. */
function boundsOf({ level, i, j, least, most }: Sheet, mask: number): THREE.Box3 {
  const size = sizeOf(level), half = size / 2, [x, z] = [i * size, j * size];
  return new THREE.Box3(
    new THREE.Vector3(mask & 0b0101 ? x : x + half, least - HANG - LEVELS[level].cell / 2, mask & 0b0011 ? z : z + half),
    new THREE.Vector3(mask & 0b1010 ? x + size : x + half, most, mask & 0b1100 ? z + size : z + half),
  );
}

export const nameOf = (layer: number, i: number, j: number): string => `${layer === TILES ? 'tile' : `${LEVELS[layer].cell} m`} ${i},${j}`;

/** Frees the memory of a geometry, except what the others use too. */
function release(geometry: THREE.BufferGeometry): void {
  for (const [name, attribute] of Object.entries(geometry.attributes)) if (SHARED.has(attribute as THREE.BufferAttribute)) geometry.deleteAttribute(name);
  geometry.dispose();
}

/** Out of every picture, for a measure. The rest of the game does not notice. */
export function hide(root: THREE.Object3D): void {
  root.traverse((o) => o.layers.disableAll());
}

/** Distance from a point to a square of the ground. */
export function distanceTo(i: number, j: number, x: number, z: number, size = CHUNK): number {
  const dx = Math.max(i * size - x, 0, x - (i + 1) * size);
  const dz = Math.max(j * size - z, 0, z - (j + 1) * size);
  return Math.hypot(dx, dz);
}

function clampViewDistance(distance: number): number {
  const { min, max, step } = VIEW_DISTANCES;
  if (!Number.isFinite(distance)) return VIEW_DISTANCES.default;
  return THREE.MathUtils.clamp(Math.round(distance / step) * step, min, max);
}
