import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import type { Material } from './audio/impacts';
import { loadModel } from './loading';
import { render } from './benchmark';
import { cactusModels } from './cactus';
import { CLOUDS, CLOUD_SHADE_GLSL } from './clouds';
import { InstanceFilter } from './instance-filter';
import { Debris, FALLEN, type Loose } from './debris';
import { dimSun, SUN_HOUR, SUNLIT_GLSL } from './ground';
import type { Item, Junk, Kind } from './scatter';
import { linkSky, SKY } from './sky';
import { SUN, sunlit } from './sun';
import type { Tile } from './survey';
import { lend } from './gilbert/pile';
import type { Terrain } from './terrain';
import { CHUNK } from './worldgen';
import type { Vehicle } from './vehicle';
import { BREEZE, DRAUGHT, SWAY_GLSL } from './wind';

const REFRESH = 6; // m driven between two updates of what is drawn
const NEAR = 48; // m, detailed meshes, which also cast real shadows
const DISTANT = 200; // m, from there on the lightest copy of what has one: an outline, a metre of it is five pixels
const LUMP = 3; // cells across a stone seen from that far
const LUMPS = /^(boulder|mound|tufa)_/;
const SOLID = 90; // m, boulders with collisions
const REACH: Record<Kind, number> = { boulder: Infinity, tree: Infinity, bush: 260, branch: 200 }; // m, within the view
const PATCH_REACH = 560; // m, shadows on the ground
const JUNK_IN = 240; // m, left-behind objects appear
const JUNK_OUT = 300;
const SOLID_BOULDER = 0.6; // m tall: the truck rolls over anything lower
const TRUCK = { halfWidth: 1.1, halfLength: 3 }; // m
const JUNK_SCALE = { barrel: 1.05, tire: 1.35, jerrycan: 1.2, crate: 1.45 };
const CAPACITY = { near: 220, far: 1600, distant: 3200, shadow: 1600 };

const UP = new THREE.Vector3(0, 1, 0);
const SUN_STEP = 0.1; // hours between two updates of the shadows on the ground
const LONGEST_SHADOW = 7; // times the height

interface Batch {
  filter?: InstanceFilter;
  meshes: THREE.InstancedMesh[]; // one per material, sharing the same instances
  light: THREE.InstancedBufferAttribute;
  ground: THREE.InstancedBufferAttribute;
  count: number;
  capacity: number;
}

interface Model {
  size: THREE.Vector3;
  near: THREE.Mesh[];
  hull: Float32Array;
  batches: { near: Batch; far: Batch; distant?: Batch } | null;
}

/** Draws the scattered plants and stones, gives them a body, and lets the truck wreck them. */
export class Props {
  /** A tree or a branch was hit: strength 0..1. */
  onKnock: (material: Material, strength: number, at: THREE.Vector3) => void = () => {};
  private readonly models = new Map<string, Model>();
  /** The level of the ground on which the things of a tile were put. */
  private readonly laid = new WeakMap<Tile, number>();
  private readonly boulders = new Map<Item, RAPIER.Collider>();
  private readonly junk = new Map<Tile, Loose[]>();
  private readonly fallen: Loose[] = [];
  private readonly shadows: THREE.InstancedMesh;
  private readonly frustum = new THREE.Frustum();
  private readonly projection = new THREE.Matrix4();
  private readonly shadowFilter?: InstanceFilter;
  private readonly shadowAlpha: THREE.InstancedBufferAttribute;
  private readonly close: Item[] = [];
  private readonly solid = new Set<Item>();
  private readonly loaded = new Set<Tile>();
  private readonly last = new THREE.Vector2(Infinity, Infinity);
  private lastRevision = -1;
  private lastHour = Infinity;

  static async load(scene: THREE.Scene, world: RAPIER.World, terrain: Terrain, debris: Debris): Promise<Props> {
    const { scene: models } = await loadModel('props.glb');
    models.add(...cactusModels());
    return new Props(scene, world, terrain, debris, models);
  }

  private constructor(
    scene: THREE.Scene,
    private readonly world: RAPIER.World,
    private readonly terrain: Terrain,
    private readonly debris: Debris,
    source: THREE.Group,
  ) {
    const materials = new Set<THREE.Material>();
    const meshesOf = (name: string): THREE.Mesh[] => {
      const found: THREE.Mesh[] = [];
      source.getObjectByName(name)?.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.castShadow = o.receiveShadow = true;
        materials.add(o.material);
        found.push(o);
      });
      return found;
    };
    const names = source.children.map((o) => o.name).filter((name) => name.endsWith('_near')).map((name) => name.slice(0, -5));
    for (const name of names) {
      const near = meshesOf(`${name}_near`);
      const far = meshesOf(`${name}_far`);
      // (Trees bring their own copy for the distance; a stone is easy to make one for.)
      const distant = source.getObjectByName(`${name}_distant`) ? meshesOf(`${name}_distant`) : LUMPS.test(name) ? far.map(lump) : [];
      const box = new THREE.Box3();
      for (const mesh of near) box.union(mesh.geometry.computeBoundingBox() ?? mesh.geometry.boundingBox!);
      this.models.set(name, {
        near,
        size: box.getSize(new THREE.Vector3()),
        hull: outline((far[0] ?? near[0]).geometry.getAttribute('position')),
        batches: far.length ? {
          near: createBatch(scene, near, CAPACITY.near, true), far: createBatch(scene, far, CAPACITY.far, false),
          distant: distant.length ? createBatch(scene, distant, CAPACITY.distant, false) : undefined,
        } : null,
      });
    }
    for (const material of materials) blendWithGround(material);
    // Gilbert piles them up beside the start: hundreds of them take the light copies.
    for (const name of ['crate', 'tire', 'barrel', 'jerrycan']) for (const [level, as] of [['near', name], ['light', `${name}_light`]]) {
      const parts = meshesOf(`${name}_${level}`);
      if (parts.length) lend(as, parts.map(({ geometry, material }) => ({ geometry, material: material as THREE.Material })));
    }

    // The real shadows stop about 25 m from the truck: beyond, a soft dark patch holds things on the ground.
    const quad = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.shadowAlpha = new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY.shadow), 1);
    quad.setAttribute('alpha', this.shadowAlpha);
    this.shadows = new THREE.InstancedMesh(quad, patchMaterial(), CAPACITY.shadow);
    this.shadows.frustumCulled = false;
    this.shadows.renderOrder = 1;
    this.shadows.count = 0;
    if (render.cullProps) this.shadowFilter = new InstanceFilter([this.shadows], [this.shadowAlpha], false);
    scene.add(this.shadows);

    terrain.blocked = (x, z) => this.close.some((o) => o.kind === 'boulder' && Math.hypot(o.x - x, o.z - z) < this.width(o) / 2 + 3.2);
  }

  /** Round places where nothing grows, m: `around` holds them all. */
  clear(places: { x: number; z: number; r: number }[]): void {
    this.clearings = places;
    const [first] = places, box = this.around;
    box.r = first ? Math.max(...places.map(({ x, z, r }) => Math.hypot(x - first.x, z - first.z) + r)) : 0;
    if (first) [box.x, box.z] = [first.x, first.z];
    this.last.set(Infinity, Infinity);
  }
  private clearings: { x: number; z: number; r: number }[] = [];
  private readonly around = { x: 0, z: 0, r: 0 };
  private cleared(x: number, z: number): boolean {
    const { around } = this;
    return (x - around.x) ** 2 + (z - around.z) ** 2 < around.r ** 2 && this.clearings.some((c) => (x - c.x) ** 2 + (z - c.z) ** 2 < c.r ** 2);
  }

  /** Another desert is loaded: nothing is left of the last one. */
  reset(): void {
    for (const loose of [...this.fallen, ...Array.from(this.junk.values()).flat()]) this.debris.remove(loose);
    this.fallen.length = 0;
    this.junk.clear();
    this.solidify(new Set());
    this.close.length = 0;
    this.solid.clear();
    this.loaded.clear();
    this.last.set(Infinity, Infinity);
  }

  /** Someone on foot goes round the trunks, and through the bushes. True when one stopped him. */
  block(at: THREE.Vector3, radius: number): boolean {
    let stopped = false;
    for (const item of this.close) {
      if (item.state !== 'standing' || item.kind !== 'tree' || at.y > item.y + this.models.get(item.prop)!.size.y * item.scale) continue;
      const dx = at.x - item.x, dz = at.z - item.z, reach = radius + 0.1 * item.scale, d = Math.hypot(dx, dz);
      if (d >= reach) continue;
      at.x = item.x + (d > 1e-3 ? dx / d : 1) * reach;
      at.z = item.z + (d > 1e-3 ? dz / d : 0) * reach;
      stopped = true;
    }
    return stopped;
  }

  /** m along a way of length 1 to the first trunk that stands on it, Infinity when there is none. */
  trunk(from: THREE.Vector3, way: THREE.Vector3): number {
    let first = Infinity;
    const flat = Math.hypot(way.x, way.z);
    if (flat < 1e-3) return first;
    for (const item of this.close) {
      if (item.state !== 'standing' || item.kind !== 'tree') continue;
      const x = item.x - from.x, z = item.z - from.z, wide = 0.08 * item.scale;
      const along = (x * way.x + z * way.z) / flat, aside = Math.abs(x * way.z - z * way.x) / flat;
      if (along < 0 || aside > wide) continue;
      const t = Math.max(0, along - Math.sqrt(wide * wide - aside * aside)) / flat, y = from.y + way.y * t - item.y;
      if (t < first && y > 0 && y < this.models.get(item.prop)!.size.y * item.scale) first = t;
    }
    return first;
  }

  /** Once per physics step: what does the truck run over? */
  step(vehicle: Vehicle): void {
    const t = vehicle.chassis.translation();
    const heading = vehicle.drawnHeading;
    const [sin, cos] = [Math.sin(heading), Math.cos(heading)];
    let changed = false;
    for (const item of this.close) {
      if (item.state !== 'standing' || item.kind === 'boulder') continue;
      const [dx, dz] = [item.x - t.x, item.z - t.z];
      const margin = item.kind === 'tree' ? 0.12 * item.scale : 0.1 * item.scale;
      if (Math.abs(dx * cos - dz * sin) > TRUCK.halfWidth + margin || Math.abs(dx * sin + dz * cos) > TRUCK.halfLength + margin) continue;
      if (t.y > item.y + this.models.get(item.prop)!.size.y * item.scale) continue; // flying over it
      const v = vehicle.chassis.linvel();
      const speed = Math.hypot(v.x, v.z);
      if (item.kind === 'bush') {
        item.state = 'flat';
        this.onKnock('bush', Math.min(1, speed / 25), new THREE.Vector3(item.x, item.y, item.z));
      }
      else if (speed > 1.5) {
        item.state = 'gone';
        this.fell(item, v, speed);
        // Wood is light next to the truck: a jolt, not a wall.
        const keep = item.kind === 'tree' ? 1 - 0.035 * item.scale : 0.99;
        vehicle.chassis.setLinvel({ x: v.x * keep, y: v.y, z: v.z * keep }, true);
        this.onKnock('tree', Math.min(1, (speed / 30) * (item.kind === 'tree' ? 1 : 0.4)), new THREE.Vector3(item.x, item.y + 1, item.z));
      } else continue;
      changed = true;
    }
    if (changed) this.last.set(Infinity, Infinity);
  }

  /** Once per drawn frame. */
  update(x: number, z: number): void {
    const { revision } = this.terrain;
    const settled = revision === this.lastRevision && Math.abs(SUN_HOUR.value - this.lastHour) < SUN_STEP;
    if (settled && Math.hypot(x - this.last.x, z - this.last.y) < REFRESH) return;
    this.lastHour = SUN_HOUR.value;
    this.last.set(x, z);
    this.lastRevision = revision;

    for (const { batches } of this.models.values()) if (batches) for (const batch of [batches.near, batches.far, batches.distant]) if (batch) batch.count = 0;
    this.close.length = 0;
    let patches = 0;
    const { solid, loaded } = this;
    solid.clear();
    loaded.clear();
    const view = this.terrain.viewDistance;
    for (const tile of this.terrain.tiles()) {
      loaded.add(tile);
      if (tile.items.length) this.settle(tile);
      // (Thousands of things, most of them too far: the cheapest questions first.)
      if (Math.hypot(Math.max(tile.cx * CHUNK - x, x - (tile.cx + 1) * CHUNK, 0), Math.max(tile.cz * CHUNK - z, z - (tile.cz + 1) * CHUNK, 0)) > view) continue;
      for (const item of tile.items) {
        const reach = Math.min(REACH[item.kind], view), dx = item.x - x, dz = item.z - z, away = dx * dx + dz * dz;
        if (away > reach * reach || item.state === 'gone' || this.cleared(item.x, item.z)) continue;
        const d = Math.sqrt(away);
        const model = this.models.get(item.prop)!;
        const grow = 1 - THREE.MathUtils.smoothstep(d, reach * 0.85, reach); // rises from the ground instead of popping up
        place(item, grow);
        const { near, far, distant } = model.batches!;
        this.put(d < NEAR ? near : distant && d > DISTANT ? distant : far, item);
        if (d < PATCH_REACH && patches < CAPACITY.shadow && item.state === 'standing') this.patch(patches++, item, model, d, grow);
        if (d < 24) this.close.push(item);
        if (item.kind === 'boulder' && d < SOLID && model.size.y * item.scale > SOLID_BOULDER) solid.add(item);
      }
    }
    for (const { batches } of this.models.values()) if (batches) for (const batch of [batches.near, batches.far, batches.distant]) if (batch) flush(batch);
    if (this.shadowFilter) this.shadowFilter.capture(patches);
    else {
      this.shadows.count = patches;
      this.shadows.instanceMatrix.needsUpdate = this.shadowAlpha.needsUpdate = true;
    }

    this.solidify(solid);
    this.leaveJunk(loaded, x, z);
  }

  /** Each mirror and the main camera need their own selection, even at a standstill. */
  aim(camera: THREE.Camera): void {
    this.frustum.setFromProjectionMatrix(this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const { batches } of this.models.values()) {
      batches?.far.filter?.select(this.frustum);
      batches?.distant?.filter?.select(this.frustum);
    }
    this.shadowFilter?.select(this.frustum);
  }

  /** Puts the things of a tile on the finest ground known there, again when a finer one comes. */
  private settle(tile: Tile): void {
    const level = this.terrain.finest(tile.cx, tile.cz);
    if (this.laid.get(tile) === level) return;
    this.laid.set(tile, level);
    for (const item of tile.items) {
      item.y = this.terrain.drawn(item.x, item.z) - item.sink;
      item.light = this.terrain.daytime(item.x, item.z);
    }
  }

  private width(item: Item): number {
    const { size } = this.models.get(item.prop)!;
    return Math.max(size.x, size.z) * item.scale;
  }

  /** Uses the matrix left by `place`. */
  private put(batch: Batch, item: Item): void {
    if (batch.count >= batch.capacity) return;
    const n = batch.count++, k = n * 3, mesh = batch.meshes[0], colors = mesh.instanceColor!.array, light = batch.light.array, ground = batch.ground.array;
    mesh.setMatrixAt(n, matrix);
    colors[k] = colors[k + 1] = colors[k + 2] = item.tint;
    light[n * 2] = item.light[0];
    light[n * 2 + 1] = item.light[1];
    ground[k] = item.ground[0];
    ground[k + 1] = item.ground[1];
    ground[k + 2] = item.ground[2];
  }

  /** The long shadow of the morning or the evening, laid on the slope. */
  private patch(n: number, item: Item, model: Model, d: number, grow: number): void {
    const height = model.size.y * item.scale * grow;
    const width = Math.max(model.size.x, model.size.z) * item.scale * (item.kind === 'tree' ? 0.75 : 1.15);
    const flat = Math.hypot(SUN.x, SUN.z), ux = flat > 1e-5 ? SUN.x / flat : 0, uz = flat > 1e-5 ? SUN.z / flat : 1;
    const cast = THREE.MathUtils.smoothstep(d, 18, 27) * sunlit(...item.light, SUN_HOUR.value) * THREE.MathUtils.smoothstep(SUN.y, 0, 0.12);
    // At the foot, just contact. Beyond the dynamic map, project onto the plane through the foot and
    // the tip. Use the triangles actually drawn, even where physics would have queried the generator.
    const back = 0.5 * cast * height * Math.min(flat / Math.max(SUN.y, 0.01), LONGEST_SHADOW);
    const length = back * 2 + width * 0.7;
    const x = item.x - ux * back, z = item.z - uz * back, center = this.terrain.drawn(x, z);
    const half = Math.max(0.65, width * 0.38);
    const side = (this.terrain.drawn(x + uz * half, z - ux * half) - this.terrain.drawn(x - uz * half, z + ux * half)) / (2 * half);
    const slope = back > half
      ? (item.y + item.sink - this.terrain.drawn(x - ux * back, z - uz * back)) / (2 * back)
      : (this.terrain.drawn(x + ux * half, z + uz * half) - this.terrain.drawn(x - ux * half, z - uz * half)) / (2 * half);
    const anchored = item.y + item.sink - back * slope;
    const crease = Math.abs(center - anchored);
    matrix.set(uz * width, 0, ux * length, x,
      side * width, 1, slope * length, Math.min(center, anchored) + 0.036,
      -ux * width, 0, uz * length, z, 0, 0, 0, 1);
    this.shadows.setMatrixAt(n, matrix);
    const density = item.kind === 'boulder' ? 0.62 : item.kind === 'tree' ? 0.42 : 0.4;
    const contact = 0.34 * (1 - THREE.MathUtils.smoothstep(d, 15, 55));
    this.shadowAlpha.setX(n, density * Math.max(contact, cast) * (1 - THREE.MathUtils.smoothstep(crease, 0.18, 1.15)));
  }

  private solidify(wanted: Set<Item>): void {
    for (const [item, collider] of this.boulders) {
      if (wanted.has(item)) continue;
      this.world.removeCollider(collider, false);
      this.boulders.delete(item);
    }
    for (const item of wanted) {
      if (this.boulders.has(item)) continue;
      const points = this.models.get(item.prop)!.hull.map((v) => v * item.scale);
      const hull = RAPIER.ColliderDesc.convexHull(points);
      if (!hull) continue;
      place(item, 1);
      this.boulders.set(item, this.world.createCollider(hull.setTranslation(item.x, item.y, item.z).setRotation(turn).setFriction(0.6)));
    }
  }

  private fell(item: Item, v: { x: number; y: number; z: number }, speed: number): void {
    const model = this.models.get(item.prop)!;
    place(item, 1);
    const height = model.size.y * item.scale;
    const radius = 0.09 * item.scale;
    // The body turns around the middle of the trunk, the mesh hangs from its foot.
    const middle = new THREE.Vector3(0, height / 2, 0);
    const mesh = this.copy(model, item.scale, middle);
    const at = new THREE.Vector3(item.x, item.y, item.z).add(middle.clone().applyQuaternion(turn));
    at.y += 0.15;
    const shape = RAPIER.ColliderDesc.capsule(Math.max(height / 2 - radius, 0.1), radius).setDensity(300).setCollisionGroups(FALLEN);
    const loose = this.debris.add(mesh, shape, at, turn.clone(), 'tree');
    const push = Math.min(speed, 30);
    const [dx, dz] = [v.x / speed, v.z / speed];
    // Hit at the foot: it flies forward while the crown falls back over the hood.
    loose.body.setLinvel({ x: dx * push * 0.75, y: 2 + push * 0.16, z: dz * push * 0.75 }, true);
    const spin = Math.min(5, 1 + push * 0.14);
    loose.body.setAngvel({ x: -dz * spin, y: (item.yaw % 1) * 2 - 1, z: dx * spin }, true);
    this.fallen.push(loose);
    if (this.fallen.length > 24) this.debris.remove(this.fallen.shift()!);
  }

  private leaveJunk(loaded: Set<Tile>, x: number, z: number): void {
    for (const [tile, things] of this.junk) {
      const [j] = tile.junk;
      if (loaded.has(tile) && Math.hypot(j.x - x, j.z - z) < JUNK_OUT) continue;
      things.forEach((loose) => this.debris.remove(loose));
      this.junk.delete(tile);
    }
    for (const tile of loaded) {
      const { junk } = tile;
      if (!junk.length || this.junk.has(tile) || Math.hypot(junk[0].x - x, junk[0].z - z) > JUNK_IN) continue;
      this.junk.set(tile, junk.map((j) => this.drop(j)));
    }
  }

  private drop(j: Junk): Loose {
    const model = this.models.get(j.prop)!;
    const s = JUNK_SCALE[j.prop];
    const half = model.size.clone().multiplyScalar(s / 2);
    const q = new THREE.Quaternion().setFromAxisAngle(UP, j.yaw);
    let rise = half.y;
    let shape: RAPIER.ColliderDesc;
    if (j.prop === 'barrel') {
      shape = RAPIER.ColliderDesc.cylinder(half.y, half.x).setDensity(45);
      if (j.lying) {
        q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2));
        rise = half.x;
      }
    } else if (j.prop === 'tire') {
      // Modelled standing, with its axle along z: laid flat here.
      shape = RAPIER.ColliderDesc.cylinder(half.z, half.x).setRotation(LAID).setDensity(90);
      q.multiply(LAID);
      rise = half.z;
    } else shape = RAPIER.ColliderDesc.cuboid(half.x, half.y, half.z).setDensity(j.prop === 'crate' ? 45 : 150);
    const at = new THREE.Vector3(j.x, this.terrain.height(j.x, j.z) + rise * (1 + 2 * j.level) + 0.03, j.z);
    return this.debris.add(this.copy(model, s, new THREE.Vector3(0, j.prop === 'tire' ? 0 : half.y, 0)), shape, at, q, j.prop);
  }

  /** The loose version of every object: drawn differently from the instanced one, so prepared separately. */
  samples(): THREE.Object3D {
    const root = new THREE.Group();
    for (const model of this.models.values()) root.add(this.copy(model, 1, new THREE.Vector3()));
    return root;
  }

  private copy(model: Model, size: number, origin: THREE.Vector3): THREE.Object3D {
    const group = new THREE.Group();
    for (const mesh of model.near) {
      const part = new THREE.Mesh(mesh.geometry, mesh.material);
      part.castShadow = part.receiveShadow = true;
      part.scale.setScalar(size);
      part.position.copy(origin).negate();
      group.add(part);
    }
    return group;
  }
}

const LAID = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);

// Scratch objects: thousands of instances are placed at once.
const matrix = new THREE.Matrix4();
const position = new THREE.Vector3();
const scale = new THREE.Vector3();
const turn = new THREE.Quaternion();

/** The farthest points of a mesh in 40 directions. The full mesh has near-duplicate points, which crash Rapier's convex hull. */
function outline(points: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): Float32Array {
  const found: THREE.Vector3[] = [];
  for (let k = 0; k < 40; k++) {
    const y = 1 - (2 * k + 1) / 40;
    const ring = Math.sqrt(1 - y * y);
    const [dx, dz] = [Math.cos(k * 2.39996) * ring, Math.sin(k * 2.39996) * ring];
    let best = 0;
    let far = -Infinity;
    for (let i = 0; i < points.count; i++) {
      const d = points.getX(i) * dx + points.getY(i) * y + points.getZ(i) * dz;
      if (d > far) [far, best] = [d, i];
    }
    const p = new THREE.Vector3().fromBufferAttribute(points, best);
    if (found.every((o) => o.distanceTo(p) > 0.06)) found.push(p);
  }
  return new Float32Array(found.flatMap((p) => p.toArray()));
}

/** Fills `matrix` and `turn`. */
function place(item: Item, grow: number): void {
  // The product of a tilt about x and a turn about y, written out.
  const a = item.tilt / 2, b = item.yaw / 2, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b);
  turn.set(sa * cb, ca * sb, sa * sb, ca * cb);
  const s = item.scale * grow;
  matrix.compose(position.set(item.x, item.y, item.z), turn, scale.set(s, item.state === 'flat' ? s * 0.22 : s, s));
}

function createBatch(scene: THREE.Scene, parts: THREE.Mesh[], capacity: number, casts: boolean): Batch {
  const light = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 2), 2);
  const ground = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
  const colors = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
  const meshes = parts.map((part) => {
    // Own geometry object, same buffers: the loose copies must not carry instance data.
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(part.geometry.index);
    for (const [name, attribute] of Object.entries(part.geometry.attributes)) geometry.setAttribute(name, attribute);
    geometry.setAttribute('instanceLight', light);
    geometry.setAttribute('instanceGround', ground);
    const mesh = new THREE.InstancedMesh(geometry, part.material, capacity);
    mesh.instanceColor = colors;
    mesh.castShadow = casts;
    mesh.receiveShadow = casts;
    mesh.frustumCulled = render.cullProps && casts;
    if (mesh.frustumCulled) {
      // Pad the local sphere once. InstancedMesh then scales it for each plant.
      geometry.computeBoundingSphere();
      const bounds = part.geometry.boundingBox!;
      geometry.boundingSphere!.radius += 0.2 * Math.max(Math.abs(bounds.min.y), Math.abs(bounds.max.y));
    }
    mesh.count = 0;
    scene.add(mesh);
    return mesh;
  });
  for (const mesh of meshes) mesh.instanceMatrix = meshes[0].instanceMatrix;
  const filter = render.cullProps && !casts ? new InstanceFilter(meshes, [colors, light, ground], true) : undefined;
  return { meshes, light, ground, count: 0, capacity, filter };
}

/** A stone from afar: its corners gathered on a coarse grid, and the faces that are left of it. A few dozen triangles. */
function lump(part: THREE.Mesh): THREE.Mesh {
  const from = part.geometry, at = from.getAttribute('position'), box = new THREE.Box3().setFromBufferAttribute(at as THREE.BufferAttribute);
  const size = box.getSize(new THREE.Vector3()), cell = (v: number, low: number, wide: number) => Math.min(LUMP - 1, Math.floor(((v - low) / (wide || 1)) * LUMP));
  const slots = new Map<number, number>(), into = new Int32Array(at.count), shares: number[] = [];
  for (let i = 0; i < at.count; i++) {
    const key = cell(at.getX(i), box.min.x, size.x) + LUMP * (cell(at.getY(i), box.min.y, size.y) + LUMP * cell(at.getZ(i), box.min.z, size.z));
    let slot = slots.get(key);
    if (slot === undefined) { slots.set(key, slot = slots.size); shares.push(0); }
    into[i] = slot;
    shares[slot]++;
  }
  const geometry = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(from.attributes)) {
    const n = attribute.itemSize, mean = new Float32Array(slots.size * n);
    for (let i = 0; i < at.count; i++) for (let k = 0; k < n; k++) mean[into[i] * n + k] += attribute.getComponent(i, k) / shares[into[i]];
    geometry.setAttribute(name, new THREE.BufferAttribute(mean, n));
  }
  const index: number[] = [], seen = new Set<number>(), corners = from.index;
  for (let i = 0; i < (corners ? corners.count : at.count); i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => into[corners ? corners.getX(i + k) : i + k]), [low, mid, high] = [a, b, c].sort((p, q) => p - q);
    if (low === mid || mid === high || seen.has(low + 32 * (mid + 32 * high))) continue;
    seen.add(low + 32 * (mid + 32 * high));
    index.push(a, b, c);
  }
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  const mesh = new THREE.Mesh(geometry, part.material);
  mesh.name = part.name;
  return mesh;
}

function flush(batch: Batch): void {
  if (batch.filter) return batch.filter.capture(batch.count);
  for (const mesh of batch.meshes) {
    mesh.count = batch.count;
    mesh.visible = batch.count > 0;
    // Nearby casters must also be tested independently against the light's frustum.
    if (mesh.frustumCulled && batch.count) mesh.computeBoundingSphere();
  }
  batch.meshes[0].instanceMatrix.needsUpdate = true;
  batch.meshes[0].instanceColor!.needsUpdate = true;
  batch.light.needsUpdate = batch.ground.needsUpdate = true;
}

const SUPPLE = /quiver_tree|searsia|rooibos|spinifex/;

/** Baked sun shade, like the terrain, wind in the plants, and sand gathered around the foot. */
function blendWithGround(material: THREE.Material): void {
  const supple = SUPPLE.test(material.name);
  const stone = /boulder|mound/.test(material.name);
  material.onBeforeCompile = (shader) => {
    linkSky(shader);
    shader.uniforms.uSunHour = SUN_HOUR;
    shader.uniforms.uDraught = DRAUGHT;
    shader.uniforms.uNight = SKY.uNight;
    Object.assign(shader.uniforms, BREEZE, CLOUDS);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        #ifdef USE_INSTANCING
          attribute vec2 instanceLight;
          attribute vec3 instanceGround;
          ${supple ? SWAY_GLSL : ''}
          uniform vec4 uDraught;
        #endif
        varying vec2 vPropLight;
        varying vec4 vPropGround;
        varying float vPropCloud;
        ${CLOUD_SHADE_GLSL}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vPropLight = instanceLight;
          vPropGround = vec4(instanceGround, position.y * length(instanceMatrix[1].xyz));
          // Under a cloud, the whole plant at once: read where it stands, once per point of its shape.
          vPropCloud = cloudShade(instanceMatrix[3].xz);
          ${supple ? `{
            // Gusts cross the desert: neighbors bend one after the other. The foot does not move.
            float bend = 0.03 * min(position.y * position.y, 6.0 * position.y);
            vec2 apart = instanceMatrix[3].xz - uDraught.xy;
            float blown = uDraught.w * exp(-dot(apart, apart) / (uDraught.z * uDraught.z)) * min(position.y, 1.5);
            // Straight aside, whatever way the plant is turned.
            vec2 push = normalize(apart + 0.001) * blown;
            transformed.xz += vec2(dot(push, instanceMatrix[0].xz), dot(push, instanceMatrix[2].xz)) / max(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), 0.01);
            transformed.y -= 0.3 * blown;
            transformed.xz += sway(instanceMatrix, bend);
          }` : ''}
        #else
          vPropLight = vec2(0.0, 24.0);
          vPropGround = vec4(0.0, 0.0, 0.0, 9.0);
          vPropCloud = 1.0;
        #endif`);
    shader.fragmentShader = `varying vec2 vPropLight;\nvarying vec4 vPropGround;\nvarying float vPropCloud;\nuniform float uNight;\n${SUNLIT_GLSL}\n${dimSun(shader.fragmentShader, 'sunlit(vPropLight) * vPropCloud')}`
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${stone ? `{
          // A stone comes from the cliff above it: the relief of the photo, the color of the place.
          float grey = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)), local = dot(vPropGround.rgb, vec3(0.3, 0.59, 0.11));
          diffuseColor.rgb = mix(diffuseColor.rgb, vPropGround.rgb * 1.15 * grey / max(local, 0.02), 0.8);
        }` : ''}
        diffuseColor.rgb = mix(vPropGround.rgb, diffuseColor.rgb, smoothstep(0.02, 0.42, vPropGround.a) * 0.8 + 0.2);`)
      // Leaves stand upright: under a low sun they would take its light full on and glow above ground that hardly gets any.
      // A plant is lit as a whole, mostly like the ground it grows on.
      // Under the moon, which is low and set for the ground, so is everything: an upright side would take it full on and shine in the dark.
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(mix(normal, normalize(viewMatrix[1].xyz), ${supple ? '0.75' : '0.75 * smoothstep(0.0, 0.25, uNight)'}));`)
      // Smaller images average the leaves with the holes: without this, bushes fade away and leave their shadow behind.
      .replace('#include <alphatest_fragment>', `
        #if defined(USE_ALPHATEST) && defined(USE_MAP)
          vec2 texel = vMapUv * vec2(textureSize(map, 0)), across = dFdx(texel), down = dFdy(texel);
          diffuseColor.a *= 1.0 + 0.35 * max(0.0, 0.5 * log2(max(dot(across, across), dot(down, down))));
        #endif
        #include <alphatest_fragment>`);
  };
  material.customProgramCacheKey = () => (supple ? 'props-supple' : stone ? 'props-stone' : 'props');
}

function patchMaterial(): THREE.Material {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    vertexShader: `
      attribute float alpha;
      varying vec2 vAt;
      varying float vAlpha;
      void main() {
        vAt = uv * 2.0 - 1.0;
        vec4 view = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
        vAlpha = alpha * (1.0 - smoothstep(80.0, ${PATCH_REACH.toFixed(1)}, -view.z));
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      varying vec2 vAt;
      varying float vAlpha;
      void main() {
        float a = vAlpha * (1.0 - smoothstep(0.35, 1.0, length(vAt)));
        if (a < 0.01) discard;
        gl_FragColor = vec4(0.07, 0.045, 0.05, a);
      }`,
  });
}
