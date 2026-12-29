import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { pure, type Weights } from '../biome-map';
import { CLOUDS, CLOUD_SHADE_GLSL } from '../clouds';
import { dimSun } from '../ground';
import { smoothstep } from '../noise';
import { linkSky } from '../sky';
import type { Surface } from '../terrain';
import { groundColor } from '../tones';

/** The land of a lab: pure functions of the place, as the generator of the game is. */
export interface Land {
  height(x: number, z: number): number;
  /** What the ground is made of, 0..1 each. Sand where nothing is said. */
  surface?(x: number, z: number): Partial<Omit<Surface, 'biomes' | 'firm'>>;
  /** Replaces the colour of the ground, linear, 0..1 each, by the share given. */
  tint?(x: number, z: number): [r: number, g: number, b: number, share: number] | null;
  /** Rank of the desert in BIOMES: Sahara, Mojave, Outback, Atacama, Namib, Arizona. Mojave by default. */
  biome?: number;
  /** Shares of the deserts at a place, where several meet: goes before `biome`. */
  biomesAt?(x: number, z: number): Weights;
  /** m between two points where one stands. 2 by default. */
  cell?: number;
  /** m, how far it is drawn. */
  sight?: number;
  /** m, where the haze starts. A quarter of the sight by default, and no more than 140. */
  haze?: number;
  /** Sizes of squares, each twice the one before: 4 by default. One more with each halving of `cell`. */
  levels?: number;
  /** How far the finest squares go, in times their half side: 1.6 by default. */
  fine?: number;
  /** Whether the finest squares serve at a place, a square of `side` metres around it. Everywhere without it. */
  finest?(x: number, z: number, side: number): boolean;
  /** The coarsest squares allowed at a place, however far the eye: 0 the finest. A town cut in terraces melts without it. */
  detail?(x: number, z: number, side: number): number | undefined;
}

const CELLS = 32, SIDE = CELLS + 1, LEVELS = 4, SOLID = 1; // each level is twice as coarse, squares twice as wide
const NEAR = 1.6; // a square is cut in four when the eye is closer than this many times its side
interface Square { level: number; mesh: THREE.Mesh; collider: RAPIER.Collider | null }

/** Answers what the vehicles and Pete ask of the desert (src/terrain.ts), and draws it: squares cut finer near the eye. */
export class LabGround {
  readonly buildings = new Set<number>();
  readonly slicks = [];
  readonly loadedDistance: number;
  readonly viewDistance: number;
  get haze(): number { return this.land.haze ?? Math.min(140, 0.25 * this.viewDistance); }
  readonly material: THREE.MeshLambertMaterial;
  /** Decks over the ground: bridges, floors one drives on. Asked by the wheels, which otherwise take the ground below for theirs. */
  readonly decks: ((x: number, z: number, y: number) => number | undefined)[] = [];
  private readonly squares = new Map<string, Square>();
  /** Those whose land has changed: drawn again a few at a time, the old ones staying until then. */
  private readonly stale = new Set<string>();
  private readonly biomes: Weights;
  private readonly cell: number;

  constructor(protected readonly scene: THREE.Scene, protected readonly world: RAPIER.World, public land: Land, material = groundMaterial()) {
    this.cell = land.cell ?? 2;
    this.loadedDistance = this.viewDistance = land.sight ?? 1600;
    this.biomes = pure(land.biome ?? 1);
    this.material = material;
  }

  height(x: number, z: number): number { return this.land.height(x, z); }
  drawn(x: number, z: number): number { return this.land.height(x, z); }
  normal(x: number, z: number, target = new THREE.Vector3()): THREE.Vector3 {
    const d = 1;
    return target.set(this.height(x - d, z) - this.height(x + d, z), 2 * d, this.height(x, z - d) - this.height(x, z + d)).normalize();
  }
  deck(x: number, z: number, y: number): number | undefined {
    for (const one of this.decks) { const level = one(x, z, y); if (level !== undefined) return level; }
  }
  surface(x: number, z: number, y?: number): Surface {
    const { rock = 0, salt = 0, gravel = 0.25, heat = 0.4, asphalt = 0, dirt = 0, mud = 0 } = this.land.surface?.(x, z) ?? {};
    const paved = y !== undefined && this.deck(x, z, y) !== undefined ? 1 : asphalt;
    return { rock, salt, gravel, heat, asphalt: paved, dirt, mud, firm: Math.max(rock, salt, gravel * 0.7, paved) * (1 - mud), biomes: this.land.biomesAt?.(x, z) ?? this.biomes };
  }
  slick(): number { return 0; }
  blocked: (x: number, z: number) => boolean = () => false;
  sunlight(): number { return 1; }
  daytime(): [number, number] { return [0, 24]; }
  throughArch(): boolean { return false; }

  /** Builds what is missing around the eye. `most`: squares per call, so that no image waits. */
  follow(eye: { x: number; z: number }, most = 3): number {
    const wanted = new Map<string, [level: number, i: number, j: number, gap: number]>(), top = (this.land.levels ?? LEVELS) - 1, wide = this.side(top);
    const visit = (level: number, i: number, j: number) => {
      const side = this.side(level), gap = Math.hypot(Math.max(0, i * side - eye.x, eye.x - (i + 1) * side), Math.max(0, j * side - eye.z, eye.z - (j + 1) * side));
      if (gap > this.viewDistance) return;
      const least = level > 1 ? this.land.detail?.((i + 0.5) * side, (j + 0.5) * side, side) : undefined;
      if (level && (gap < (this.land.fine ?? NEAR) * side / 2 || (least !== undefined && level > least)) && (level > 1 || (this.land.finest?.((i + 0.5) * side, (j + 0.5) * side, side) ?? true))) for (let k = 0; k < 4; k++) visit(level - 1, i * 2 + (k & 1), j * 2 + (k >> 1));
      else wanted.set(`${level}:${i}:${j}`, [level, i, j, gap]);
    };
    const reach = Math.ceil(this.viewDistance / wide), ci = Math.floor(eye.x / wide), cj = Math.floor(eye.z / wide);
    for (let j = cj - reach; j <= cj + reach; j++) for (let i = ci - reach; i <= ci + reach; i++) visit(top, i, j);
    const missing = [...wanted].filter(([key]) => !this.squares.has(key)).sort((a, b) => a[1][3] - b[1][3]);
    // While one plays, whatever the land costs: a square at least, and no more than there is time for.
    const start = performance.now(), late = () => most < 30 && performance.now() - start > 3;
    let made = 0;
    for (const [key, [level, i, j]] of missing.slice(0, most)) { if (made && late()) break; this.squares.set(key, this.build(level, i, j)); made++; }
    if (this.stale.size && !(made && late())) for (const key of this.stale) {
      this.stale.delete(key);
      const one = this.squares.get(key);
      if (!one) continue;
      const [level, i, j] = key.split(':').map(Number);
      this.drop(key, one);
      this.squares.set(key, this.build(level, i, j));
      if (late()) break;
    }
    // The old ones leave once all the new ones are there: no hole in between.
    if (missing.length <= made) for (const [key, one] of this.squares) if (!wanted.has(key)) this.drop(key, one);
    return missing.length - made + this.stale.size;
  }

  /** The land has changed inside a circle (everywhere, without one). */
  refresh(x = 0, z = 0, radius = Infinity): void {
    for (const [key, one] of [...this.squares]) {
      const [level, i, j] = key.split(':').map(Number), side = this.side(level);
      if (Math.hypot(Math.max(0, i * side - x, x - (i + 1) * side), Math.max(0, j * side - z, z - (j + 1) * side)) > radius) continue;
      if (one) this.stale.add(key);
    }
  }

  dispose(): void { for (const [key, one] of this.squares) this.drop(key, one); this.material.dispose(); }

  private side(level: number): number { return this.cell * CELLS * 2 ** level; }

  private drop(key: string, one: Square): void {
    this.scene.remove(one.mesh);
    one.mesh.geometry.dispose();
    if (one.collider) this.world.removeCollider(one.collider, false);
    this.squares.delete(key);
  }

  private build(level: number, i: number, j: number): Square {
    const { land, biomes } = this, side = this.side(level), step = side / CELLS, x0 = i * side, z0 = j * side;
    // One more ring all around: the normals of the edge are those of the neighbour, and a skirt hides the cracks.
    const wide = SIDE + 2, heights = new Float32Array(wide * wide);
    for (let b = 0; b < wide; b++) for (let a = 0; a < wide; a++) heights[b * wide + a] = land.height(x0 + (a - 1) * step, z0 + (b - 1) * step);
    const count = SIDE * SIDE + 4 * SIDE, position = new Float32Array(count * 3), normal = new Float32Array(count * 3), color = new Float32Array(count * 3), kind = new Float32Array(count * 4);
    for (let b = 0; b < SIDE; b++) for (let a = 0; a < SIDE; a++) {
      const k = b * SIDE + a, h = (b + 1) * wide + a + 1, x = x0 + a * step, z = z0 + b * step;
      position.set([a * step, heights[h], b * step], k * 3);
      const nx = heights[h - 1] - heights[h + 1], nz = heights[h - wide] - heights[h + wide], long = Math.hypot(nx, 2 * step, nz);
      normal.set([nx / long, (2 * step) / long, nz / long], k * 3);
      const { rock = 0, salt = 0, gravel = 0.25, heat = 0.4, asphalt = 0, dirt = 0, mud = 0 } = land.surface?.(x, z) ?? {};
      const cliff = Math.max(rock, smoothstep(0.84, 0.68, (2 * step) / long)), rgb = groundColor(cliff, salt, gravel, heat, land.biomesAt?.(x, z) ?? biomes);
      const own = land.tint?.(x, z);
      if (own) for (let c = 0; c < 3; c++) rgb[c] += (own[c] - rgb[c]) * own[3];
      for (let c = 0; c < 3; c++) color[k * 3 + c] = (rgb[c] * (1 - asphalt) + [0.11, 0.1, 0.098][c] * asphalt) * (1 - 0.18 * dirt - 0.5 * mud);
      kind.set([cliff, asphalt, salt, mud], k * 4);
    }
    const index: number[] = [];
    for (let b = 0; b < CELLS; b++) for (let a = 0; a < CELLS; a++) { const k = b * SIDE + a; index.push(k, k + SIDE, k + 1, k + 1, k + SIDE, k + SIDE + 1); }
    const drop = 0.5 + step * 1.2;
    const rims: ((n: number) => number)[] = [(n) => n, (n) => CELLS * SIDE + CELLS - n, (n) => (CELLS - n) * SIDE, (n) => n * SIDE + CELLS];
    rims.forEach((rim, r) => {
      const first = SIDE * SIDE + r * SIDE;
      for (let n = 0; n < SIDE; n++) {
        const from = rim(n), to = first + n;
        for (const [list, size] of [[position, 3], [normal, 3], [color, 3], [kind, 4]] as const) for (let c = 0; c < size; c++) list[to * size + c] = list[from * size + c];
        position[to * 3 + 1] -= drop;
        if (n) index.push(rim(n - 1), from, to - 1, from, to, to - 1);
      }
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(color, 3));
    geometry.setAttribute('kind', new THREE.BufferAttribute(kind, 4));
    geometry.setIndex(index);
    const mesh = new THREE.Mesh(geometry, this.material);
    mesh.position.set(x0, 0, z0);
    mesh.receiveShadow = true;
    mesh.name = 'ground';
    this.scene.add(mesh);
    let collider: RAPIER.Collider | null = null;
    if (level <= SOLID) {
      const matrix = new Float32Array(SIDE * SIDE);
      for (let a = 0; a < SIDE; a++) for (let b = 0; b < SIDE; b++) matrix[a * SIDE + b] = position[(b * SIDE + a) * 3 + 1];
      collider = this.world.createCollider(RAPIER.ColliderDesc.heightfield(CELLS, CELLS, matrix, { x: side, y: 1, z: side }, RAPIER.HeightFieldFlags.FIX_INTERNAL_EDGES).setTranslation(x0 + side / 2, 0, z0 + side / 2).setFriction(0.9));
    }
    return { level, mesh, collider };
  }
}

/** The sand of the labs: ripples, grain, layers of rock on what is steep. Far simpler than that of the game (src/ground.ts). */
function groundMaterial(): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = (shader) => {
    linkSky(shader);
    Object.assign(shader.uniforms, CLOUDS);
    shader.vertexShader = `attribute vec4 kind;\nvarying vec4 vKind;\nvarying vec3 vAt;\nvarying float vCloud;\n${CLOUD_SHADE_GLSL}\n${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      vKind = kind;
      vAt = (modelMatrix * vec4(position, 1.0)).xyz;
      vCloud = cloudShade(vAt.xz);`);
    shader.fragmentShader = dimSun(`varying vec4 vKind;\nvarying vec3 vAt;\nvarying float vCloud;
      float labHash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float labNoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(labHash(i), labHash(i + vec2(1.0, 0.0)), f.x), mix(labHash(i + vec2(0.0, 1.0)), labHash(i + 1.0), f.x), f.y);
      }
      ${shader.fragmentShader}`.replace('#include <color_fragment>', `#include <color_fragment>
      float away = length(vViewPosition), loose = (1.0 - vKind.x) * (1.0 - vKind.y);
      float broad = labNoise(vAt.xz * 0.045), middle = labNoise(vAt.xz * 0.33), fine = away < 60.0 ? labNoise(vAt.xz * 9.0) : 0.5;
      diffuseColor.rgb *= 0.86 + 0.16 * broad + 0.1 * middle + 0.09 * fine;
      if (vKind.x > 0.02) {
        float bed = labNoise(vec2(vAt.y * 1.1 + 2.0 * broad, 3.0)) * 0.6 + labNoise(vec2(vAt.y * 4.2 + middle, 9.0)) * 0.4;
        diffuseColor.rgb *= mix(1.0, 0.72 + 0.52 * bed, vKind.x);
      }`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (away < 55.0) {
        // Ripples across the wind, bent by the broad noise.
        float phase = dot(vAt.xz, vec2(0.414, 0.91)) * 17.0 + 7.0 * middle + 9.0 * broad;
        float ripple = cos(phase) * loose * (1.0 - vKind.z) * (1.0 - smoothstep(12.0, 55.0, away)) * smoothstep(0.3, 0.6, broad + 0.25 * middle);
        normal = normalize(normal + (viewMatrix * vec4(0.414, 0.0, 0.91, 0.0)).xyz * ripple * 0.13);
      }`), 'vCloud');
  };
  return material;
}
