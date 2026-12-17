import { buildSite } from './sites';
import { bench } from './benchmark';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { CELL, CELLS, CHUNK, type ChunkData, SIDE, World } from './worldgen';
import { type GroundMaterials, GroundMesh, SUN_HOUR } from './ground';
import { sunlit } from './sun';
import GeneratorWorker from './worldgen.worker?worker';

/** How far the world is drawn, in meters: a setting, within these bounds. */
export const VIEW_DISTANCES = { min: 600, max: 2000, step: 200, default: 1200 };
const VIEW_DISTANCE_KEY = 'raptor-drive:view-distance';
const START_DISTANCE = 620; // m, loaded before the game starts, the rest comes out of the haze
/** Distance from which a chunk is drawn with one vertex out of 1, 2, 4. Collisions always use them all. */
const DETAIL = [{ from: 0, stride: 1 }, { from: 280, stride: 2 }, { from: 560, stride: 4 }];
const DETAIL_MARGIN = 20; // m, so a chunk at the limit does not flicker between two levels
const MAX_SPARE = 40;
const AHEAD = 1.5 * CHUNK; // computed beyond the view, so the haze never has to come closer
const SOLID_DISTANCE = 100; // m, ground with collisions around the truck
const URGENT_DISTANCE = 24; // m, never wait for a worker this close
const INSTALLS_PER_FRAME = 2;
const EMPTY_ROUTE = new Float32Array(SIDE * SIDE * 4);

interface Chunk {
  data: ChunkData;
  mesh: GroundMesh;
  detail: number; // index in DETAIL
  landmark: GroundMesh | null;
  colliders: RAPIER.Collider[];
  sites: ReturnType<typeof buildSite>[];
  reach: number;
}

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
}

/**
 * Endless ground, streamed by chunks: workers compute them ahead of the truck, the ones left
 * behind are recycled. Rendering and physics share the same height grid.
 */
export class Terrain {
  generator: World;
  /** Something solid stands here. Set by the props. */
  blocked: (x: number, z: number) => boolean = () => false;
  /** Everything closer than this is loaded. */
  loadedDistance = 0;
  /** How far the world is drawn, in meters. */
  viewDistance = clampViewDistance(Number.parseFloat(localStorage.getItem(VIEW_DISTANCE_KEY) ?? ''));
  private readonly chunks = new Map<string, Chunk>();
  private readonly pending = new Set<string>();
  private readonly arrived: ChunkData[] = [];
  private readonly idle: Worker[] = [];
  private readonly spare: GroundMesh[] = [];
  private readonly indices = DETAIL.map(({ stride }) => gridIndex(stride));
  private complete: (() => void) | null = null;
  private wanted = START_DISTANCE;

  constructor(
    private readonly scene: THREE.Scene,
    private readonly world: RAPIER.World,
    private readonly materials: GroundMaterials,
    seed: number,
  ) {
    this.generator = new World(seed);
    const count = THREE.MathUtils.clamp((navigator.hardwareConcurrency || 4) - 2, 1, 6);
    for (let i = 0; i < count; i++) {
      const worker = new GeneratorWorker();
      worker.onmessage = ({ data }: MessageEvent<{ seed: number; chunk: ChunkData }>) => {
        if (data.seed === this.generator.seed) this.arrived.push(data.chunk); // else asked for the desert left behind
        this.idle.push(worker);
      };
      worker.onerror = (e) => console.error('Terrain worker failed', e.message);
      this.idle.push(worker);
    }
  }

  /** Resolves once the surroundings are there. Needs `follow` to be called meanwhile. */
  ready(distance = START_DISTANCE): Promise<void> {
    this.wanted = Math.min(distance, this.viewDistance); // never more than what can be loaded
    return new Promise((resolve) => { this.complete = resolve; });
  }

  setViewDistance(distance: number): void {
    this.viewDistance = clampViewDistance(distance);
    this.wanted = Math.min(this.wanted, this.viewDistance);
    if (!bench) localStorage.setItem(VIEW_DISTANCE_KEY, String(this.viewDistance));
  }

  follow(x: number, z: number): void {
    for (let n = 0; n < (this.complete ? 8 : INSTALLS_PER_FRAME) && this.arrived.length; n++) this.install(this.arrived.shift()!);

    const time = performance.now() / 1000;
    for (const [key, chunk] of this.chunks) {
      const d = distanceTo(chunk.data.cx, chunk.data.cz, x, z);
      if (d > this.viewDistance + AHEAD + CHUNK) {
        this.remove(key, chunk);
        continue;
      }
      this.refine(chunk, d);
      for (const site of chunk.sites) site.update(d, time);
      if (d > chunk.reach + 30) this.soften(chunk);
      else if (d < chunk.reach) this.solidify(chunk);
    }

    const missing: { cx: number; cz: number; d: number }[] = [];
    const reach = Math.ceil((this.viewDistance + AHEAD) / CHUNK);
    const [cx0, cz0] = [Math.floor(x / CHUNK), Math.floor(z / CHUNK)];
    for (let cz = cz0 - reach; cz <= cz0 + reach; cz++) {
      for (let cx = cx0 - reach; cx <= cx0 + reach; cx++) {
        const key = `${cx},${cz}`;
        if (this.chunks.has(key)) continue;
        const d = distanceTo(cx, cz, x, z);
        if (d < URGENT_DISTANCE) this.solidify(this.install(this.generator.generate(cx, cz)));
        else if (d < this.viewDistance + AHEAD) missing.push({ cx, cz, d });
      }
    }
    // Closest first.
    missing.sort((a, b) => a.d - b.d);
    this.loadedDistance = Math.min(missing[0]?.d ?? Infinity, this.viewDistance);
    // Include the prefetch ring in the benchmark so its installation cannot skew the first samples.
    if (this.complete && this.loadedDistance >= this.wanted && (!bench || !missing.length)) {
      this.complete();
      this.complete = null;
    }
    for (const { cx, cz } of missing) {
      if (!this.idle.length) break;
      const key = `${cx},${cz}`;
      if (this.pending.has(key)) continue;
      this.pending.add(key);
      this.idle.pop()!.postMessage({ seed: this.generator.seed, cx, cz });
    }
  }

  /** Called after updating the camera matrices, once per rendered view. */
  aim(camera: THREE.Camera): void {
    for (const { mesh, landmark } of this.chunks.values()) {
      this.materials.select(mesh, camera.matrixWorldInverse);
      if (landmark) this.materials.select(landmark, camera.matrixWorldInverse);
    }
  }

  /** Another desert: forgets everything about this one. */
  change(seed: number): void {
    for (const [key, chunk] of this.chunks) this.remove(key, chunk);
    this.pending.clear();
    this.arrived.length = 0;
    this.loadedDistance = 0;
    this.generator = new World(seed);
  }

  *loadedChunks(): Iterable<ChunkData> {
    for (const { data } of this.chunks.values()) yield data;
  }

  /** Ground height, on the same triangles as the mesh and the collider. */
  height(x: number, z: number): number {
    const [cx, cz] = [Math.floor(x / CHUNK), Math.floor(z / CHUNK)];
    const chunk = this.chunks.get(`${cx},${cz}`);
    if (!chunk) return this.generator.place(x, z).height;
    const h = chunk.data.heights;
    const gx = (x - cx * CHUNK) / CELL;
    const gz = (z - cz * CHUNK) / CELL;
    const ix = Math.min(Math.floor(gx), CELLS - 1);
    const iz = Math.min(Math.floor(gz), CELLS - 1);
    const [u, v] = [gx - ix, gz - iz];
    const k = iz * SIDE + ix;
    if (u + v <= 1) return h[k] + (h[k + 1] - h[k]) * u + (h[k + SIDE] - h[k]) * v;
    const h11 = h[k + SIDE + 1];
    return h11 + (h[k + SIDE] - h11) * (1 - u) + (h[k + 1] - h11) * (1 - v);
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
    const u = Math.abs(x - s.x), v = Math.abs(z - s.z);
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
    const { chunk, k } = this.nearestVertex(x, z);
    const [rock, salt, gravel, heat] = chunk ? chunk.data.surface.subarray(k * 4, k * 4 + 4) : [0, 0, 0, 0];
    const route = chunk?.data.routes;
    const width = route?.[k * 4 + 2] ?? 0;
    const onDeck = y !== undefined && this.deck(x, z, y) !== undefined;
    const asphalt = onDeck ? 1 : width > 0 ? route![k * 4] : 0;
    const dirt = width < 0 ? route![k * 4] : 0;
    const mud = Math.max(0, route?.[k * 4 + 3] ?? 0);
    const firm = Math.max(rock, salt, gravel * 0.7, asphalt) * (1 - mud);
    return { rock, salt, gravel, heat, asphalt, dirt, mud, firm };
  }

  /** 1 in the sun, 0 in the shadow of a dune or a cliff. */
  sunlight(x: number, z: number): number {
    const { chunk, k } = this.nearestVertex(x, z);
    return chunk ? sunlit(chunk.data.light[k * 2], chunk.data.light[k * 2 + 1], SUN_HOUR.value) : 1;
  }

  private nearestVertex(x: number, z: number): { chunk: Chunk | undefined; k: number } {
    const [cx, cz] = [Math.floor(x / CHUNK), Math.floor(z / CHUNK)];
    const k = Math.round((z - cz * CHUNK) / CELL) * SIDE + Math.round((x - cx * CHUNK) / CELL);
    return { chunk: this.chunks.get(`${cx},${cz}`), k };
  }

  private install(data: ChunkData): Chunk {
    const key = `${data.cx},${data.cz}`;
    this.pending.delete(key);
    const existing = this.chunks.get(key);
    if (existing) return existing;

    const mesh = this.spare.pop() ?? this.newMesh();
    const { position, normal, light, surface, route } = mesh.geometry.attributes as Record<string, THREE.BufferAttribute>;
    for (let k = 0; k < SIDE * SIDE; k++) position.setY(k, data.heights[k]);
    (normal.array as Float32Array).set(data.normals);
    (light.array as Float32Array).set(data.light);
    (surface.array as Float32Array).set(data.surface);
    route.array = data.routes.length ? data.routes : EMPTY_ROUTE;
    route.needsUpdate = position.needsUpdate = normal.needsUpdate = light.needsUpdate = surface.needsUpdate = true;
    mesh.place(data.cx * CHUNK, 0, data.cz * CHUNK);
    this.scene.add(mesh);

    mesh.geometry.setIndex(this.indices[0]);
    const sites = data.sites.map(buildSite);
    for (const site of sites) this.scene.add(site.root);
    const reach = SOLID_DISTANCE + data.sites.reduce((r, s) => Math.max(r, s.radius), 0);
    const chunk: Chunk = { data, mesh, detail: 0, landmark: null, colliders: [], sites, reach };
    if (data.landmark) {
      const { position: p, normal: n, index, x, y, z } = data.landmark;
      const geometry = new THREE.BufferGeometry();
      geometry.setIndex(new THREE.BufferAttribute(index, 1));
      geometry.setAttribute('position', new THREE.BufferAttribute(p, 3));
      geometry.setAttribute('normal', new THREE.BufferAttribute(n, 3));
      const count = p.length / 3;
      const { heat } = this.generator.place(x, z);
      const rock = new Float32Array(count * 4);
      for (let i = 0; i < count; i++) rock.set([1, 0, 0, heat], i * 4);
      geometry.setAttribute('route', new THREE.BufferAttribute(new Float32Array(count * 4), 4));
      geometry.setAttribute('surface', new THREE.BufferAttribute(rock, 4));
      const always = new Float32Array(count * 2);
      for (let i = 0; i < count; i++) always[i * 2 + 1] = 24;
      geometry.setAttribute('light', new THREE.BufferAttribute(always, 2));
      chunk.landmark = new GroundMesh(geometry, this.materials.near);
      chunk.landmark.place(x, y, z);
      chunk.landmark.castShadow = chunk.landmark.receiveShadow = true;
      this.scene.add(chunk.landmark);
    }
    this.chunks.set(key, chunk);
    return chunk;
  }

  private newMesh(): GroundMesh {
    const geometry = new THREE.BufferGeometry();
    const position = new Float32Array(SIDE * SIDE * 3);
    for (let k = 0; k < SIDE * SIDE; k++) {
      position[k * 3] = (k % SIDE) * CELL;
      position[k * 3 + 2] = Math.floor(k / SIDE) * CELL;
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(SIDE * SIDE * 3), 3));
    geometry.setAttribute('light', new THREE.BufferAttribute(new Float32Array(SIDE * SIDE * 2), 2));
    geometry.setAttribute('surface', new THREE.BufferAttribute(new Float32Array(SIDE * SIDE * 4), 4));
    geometry.setAttribute('route', new THREE.BufferAttribute(EMPTY_ROUTE, 4));
    const mesh = new GroundMesh(geometry, this.materials.near);
    mesh.receiveShadow = true;
    return mesh;
  }

  private remove(key: string, chunk: Chunk): void {
    this.soften(chunk);
    this.scene.remove(chunk.mesh);
    if (this.spare.length < MAX_SPARE) this.spare.push(chunk.mesh);
    else {
      chunk.mesh.geometry.setIndex(null); // shared by all chunks, must survive
      chunk.mesh.geometry.dispose();
    }
    if (chunk.landmark) {
      this.scene.remove(chunk.landmark);
      chunk.landmark.geometry.dispose();
    }
    for (const site of chunk.sites) site.dispose();
    this.chunks.delete(key);
  }

  private refine(chunk: Chunk, distance: number): void {
    let detail = chunk.detail;
    while (detail + 1 < DETAIL.length && distance > DETAIL[detail + 1].from + DETAIL_MARGIN) detail++;
    while (detail > 0 && distance < DETAIL[detail].from) detail--;
    if (detail === chunk.detail) return;
    chunk.detail = detail;
    chunk.mesh.geometry.setIndex(this.indices[detail]);
  }

  private solidify(chunk: Chunk): void {
    if (chunk.colliders.length) return;
    const { cx, cz, heights, landmark } = chunk.data;
    // Rapier stores heightfields column by column: rows run along Z, columns along X.
    const matrix = new Float32Array(SIDE * SIDE);
    for (let ix = 0; ix < SIDE; ix++) {
      for (let iz = 0; iz < SIDE; iz++) matrix[ix * SIDE + iz] = heights[iz * SIDE + ix];
    }
    const ground = RAPIER.ColliderDesc
      .heightfield(CELLS, CELLS, matrix, { x: CHUNK, y: 1, z: CHUNK }, RAPIER.HeightFieldFlags.FIX_INTERNAL_EDGES)
      .setTranslation((cx + 0.5) * CHUNK, 0, (cz + 0.5) * CHUNK)
      .setFriction(0.9);
    chunk.colliders.push(this.world.createCollider(ground));
    for (const { root, vertices, indices } of chunk.sites) {
      if (!indices.length) continue;
      const { x, y, z } = root.position;
      const structure = RAPIER.ColliderDesc.trimesh(vertices, indices, RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES)
        .setTranslation(x, y, z).setRotation(root.quaternion).setFriction(0.85);
      chunk.colliders.push(this.world.createCollider(structure));
    }
    if (landmark) {
      const rock = RAPIER.ColliderDesc
        .trimesh(landmark.position, landmark.index, RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES)
        .setTranslation(landmark.x, landmark.y, landmark.z)
        .setFriction(0.6);
      chunk.colliders.push(this.world.createCollider(rock));
    }
  }

  private soften(chunk: Chunk): void {
    for (const collider of chunk.colliders) this.world.removeCollider(collider, false);
    chunk.colliders.length = 0;
  }
}

/** Distance from a point to the square covered by a chunk. */
function distanceTo(cx: number, cz: number, x: number, z: number): number {
  const dx = Math.max(cx * CHUNK - x, 0, x - (cx + 1) * CHUNK);
  const dz = Math.max(cz * CHUNK - z, 0, z - (cz + 1) * CHUNK);
  return Math.hypot(dx, dz);
}

/**
 * Triangles of a chunk using one vertex out of `stride`. The edges keep every vertex: two neighbors
 * with different strides still share the same border, without any gap between them.
 */
function gridIndex(stride: number): THREE.BufferAttribute {
  const index: number[] = [];
  const at = (i: number, j: number) => j * SIDE + i;
  for (let j = 0; j < CELLS; j += stride) {
    for (let i = 0; i < CELLS; i += stride) {
      const [i1, j1] = [i + stride, j + stride];
      if (stride === 1 || (i > 0 && j > 0 && i1 < CELLS && j1 < CELLS)) {
        index.push(at(i, j), at(i, j1), at(i1, j), at(i1, j), at(i, j1), at(i1, j1));
        continue;
      }
      // A fan around the middle, with every vertex along the chunk border and only the corners elsewhere.
      const ring: number[] = [];
      const side = (border: boolean, vertex: (n: number) => number) => {
        for (let n = 0; n < stride; n += border ? 1 : stride) ring.push(vertex(n));
      };
      side(i === 0, (n) => at(i, j + n));
      side(j1 === CELLS, (n) => at(i + n, j1));
      side(i1 === CELLS, (n) => at(i1, j1 - n));
      side(j === 0, (n) => at(i1 - n, j));
      const middle = at(i + stride / 2, j + stride / 2);
      ring.forEach((vertex, n) => index.push(middle, vertex, ring[(n + 1) % ring.length]));
    }
  }
  return new THREE.BufferAttribute(new Uint16Array(index), 1);
}

function clampViewDistance(distance: number): number {
  const { min, max, step } = VIEW_DISTANCES;
  if (!Number.isFinite(distance)) return VIEW_DISTANCES.default;
  return THREE.MathUtils.clamp(Math.round(distance / step) * step, min, max);
}
