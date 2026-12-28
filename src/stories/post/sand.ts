import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { Builder } from '../../architecture/mesh';
import { wallShadow } from '../../architecture/material';
import { geometry } from '../../architecture/geometry';
import { perlin } from '../../noise';
import type { Tale } from '../tale';
import { CELLAR, HALL, LEONIE, SAND, SLUICE, SORTING, TRAP } from './plan';

const EVERY = 0.12; // s between two shapes of a sand that runs
export const REST = 0.62; // slope of a sand that has just stopped
const hump = (x: number, z: number, cx: number, cz: number, wx: number, wz: number): number => Math.exp(-(((x - cx) / wx) ** 2) - ((z - cz) / wz) ** 2);

interface Bed { x0: number; x1: number; z0: number; z1: number; cell: number; /** Height for a level. */ height: (x: number, z: number, level: number) => number; /** Nothing is drawn under it, but in its hole. */ floor: number; hole?: (x: number, z: number) => boolean }

/** The sand of a room: what one walks on and what one sees is the same skin, drawn again while it runs. In the frame of the site. */
export class Basin {
  readonly mesh: THREE.Mesh;
  private readonly body: RAPIER.RigidBody;
  private collider: RAPIER.Collider | null = null;
  private readonly nx: number; private readonly nz: number;
  private readonly points: Float32Array; private readonly normals: Int8Array; private readonly faces: Uint16Array;
  private wait = 0; private shaped = NaN;
  constructor(private readonly tale: Tale, private readonly bed: Bed, public level: number) {
    const { x0, x1, z0, z1, cell } = bed, nx = this.nx = Math.round((x1 - x0) / cell) + 1, nz = this.nz = Math.round((z1 - z0) / cell) + 1;
    const b = new Builder();
    b.reseed(3); b.sheet((u, v) => [x0 + u * (x1 - x0), 0, z0 + v * (z1 - z0)], nx - 1, nz - 1, 0, { color: SAND, kind: 'sand', wear: 0, bevel: 0 });
    // The paint of a drawing, on points of our own.
    const count = nx * nz, { solid } = b, own = { position: new Float32Array(count * 3), normal: new Int8Array(count * 3), tint: new Float32Array(count * 4), traits: new Float32Array(count * 4), cavity: new Float32Array(count).fill(1), index: new Uint32Array((nx - 1) * (nz - 1) * 6), marks: [0], root: [], count };
    for (let k = 0; k < count; k++) for (let c = 0; c < 4; c++) { own.tint[k * 4 + c] = solid.tint[c]; own.traits[k * 4 + c] = solid.traits[c]; }
    const shape = geometry(own); shape.setIndex(new THREE.BufferAttribute(new Uint16Array((nx - 1) * (nz - 1) * 6), 1).setUsage(THREE.DynamicDrawUsage));
    this.points = shape.attributes.position.array as Float32Array; this.normals = shape.attributes.normal.array as Int8Array; this.faces = shape.index!.array as Uint16Array;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = (j * nx + i) * 3; this.points[k] = x0 + (i / (nx - 1)) * (x1 - x0); this.points[k + 2] = z0 + (j / (nz - 1)) * (z1 - z0); }
    shape.boundingSphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2), Math.hypot(x1 - x0, z1 - z0, 10) / 2);
    this.mesh = new THREE.Mesh(shape, tale.materials.wall);
    this.mesh.receiveShadow = true; this.mesh.customDepthMaterial = wallShadow();
    const { world } = tale;
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(...tale.spot(0, 0, 0).toArray()).setRotation(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), tale.site.heading)));
    tale.keep(() => world.removeRigidBody(this.body));
    this.shape();
  }
  /** m over the floor of the hall, where `x`, `z` is in the room. */
  height(x: number, z: number): number { return this.bed.height(x, z, this.level); }
  holds(x: number, z: number): boolean { const { x0, x1, z0, z1 } = this.bed; return x > x0 && x < x1 && z > z0 && z < z1; }
  /** Called at each step; true when the skin was drawn again. */
  step(dt: number): boolean { this.wait -= dt; if (this.shaped === this.level || this.wait > 0) return false; this.shape(); return true; }

  private shape(): void {
    const { nx, nz, points, normals, faces, bed: { floor, hole, cell }, level, tale: { world }, mesh } = this;
    this.wait = EVERY; this.shaped = level;
    for (let k = 0; k < points.length; k += 3) points[k + 1] = this.bed.height(points[k], points[k + 2], level);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, dx = points[(j * nx + Math.min(nx - 1, i + 1)) * 3 + 1] - points[(j * nx + Math.max(0, i - 1)) * 3 + 1], dz = points[(Math.min(nz - 1, j + 1) * nx + i) * 3 + 1] - points[(Math.max(0, j - 1) * nx + i) * 3 + 1], long = Math.hypot(dx, dz, 2 * cell);
      normals[k * 3] = (-dx / long) * 127; normals[k * 3 + 1] = ((2 * cell) / long) * 127; normals[k * 3 + 2] = (-dz / long) * 127;
    }
    let n = 0;
    for (let j = 0; j + 1 < nz; j++) for (let i = 0; i + 1 < nx; i++) {
      const a = j * nx + i, c = a + nx, top = Math.max(points[a * 3 + 1], points[a * 3 + 4], points[c * 3 + 1], points[c * 3 + 4]);
      if (top < floor && !(hole?.(points[a * 3] + cell / 2, points[a * 3 + 2] + cell / 2) && top > floor - 0.6)) continue;
      faces[n++] = a; faces[n++] = c; faces[n++] = a + 1; faces[n++] = a + 1; faces[n++] = c; faces[n++] = c + 1;
    }
    const { geometry: g } = mesh;
    g.setDrawRange(0, n); g.index!.needsUpdate = g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    if (this.collider) world.removeCollider(this.collider, false);
    this.collider = n ? world.createCollider(RAPIER.ColliderDesc.trimesh(points, Uint32Array.from(faces.subarray(0, n))).setFriction(0.9), this.body) : null;
  }
}

const around = (x: number, z: number): number => { const dx = Math.max(0, Math.abs(x - TRAP.x) - 0.5), dz = Math.max(0, Math.abs(z - TRAP.z) - 0.5); return Math.hypot(dx, dz); };
const ripple = (x: number, z: number, seed: number): number => 0.09 * perlin(x / 1.6, z / 1.6, seed) + 0.018 * Math.sin(x * 4.2 + z * 7.5 + 2 * perlin(x / 2, z / 2, seed + 1));

/** Levels of the hall: full; what the bag lets go; empty. */
export const FULL = 3.9, JAMMED = -0.32, EMPTY = -5.4;
/** What stays in the corners for ever, and round Léonie. */
const hallRest = (x: number, z: number): number => -0.42 + Math.max(0.95 * hump(x, z, LEONIE[0], LEONIE[2] - 0.15, 1.25, 0.75), 1.5 * hump(x, z, 5.9, 5.2, 1.7, 1.2), 1.2 * hump(x, z, -5.9, -3.7, 1.0, 1.2), 1.15 * hump(x, z, 0, 5.1, 1.8, 0.7), 1.0 * hump(x, z, -3.4, 5.1, 1.6, 0.8)) + ripple(x, z, 41);
export const hallSand = (x: number, z: number, level: number): number => {
  const first = 3.35 + 0.55 * hump(x, z, 0.3, 1.2, 2.4, 2) + 0.35 * hump(x, z, -5.2, -1.6, 2.6, 2.6) + ripple(x, z, 43), run = level + REST * around(x, z) + 0.7 * ripple(x, z, 45);
  return around(x, z) < 1.05 ? Math.min(first, run) : Math.max(hallRest(x, z), Math.min(first, run));
};
export const hallBed: Bed = { x0: HALL.x0 - 0.1, x1: HALL.x1 + 0.1, z0: HALL.z0 - 0.1, z1: HALL.z1 + 0.1, cell: 0.4, height: hallSand, floor: -0.02, hole: (x, z) => Math.abs(x - TRAP.x) < TRAP.half + 0.2 && Math.abs(z - TRAP.z) < TRAP.half + 0.2 };

/** The sorting room empties by its door. */
export const HEAPED = 2.35, SWEPT = -4.6;
export const sortingSand = (x: number, z: number, level: number): number => {
  const far = Math.hypot(x - SLUICE.x, z - SORTING.z1), rest = -0.4 + Math.max(1.35 * hump(x, z, -5.9, -9.5, 1.6, 1.1), 1.0 * hump(x, z, 1.3, -9.6, 1.5, 1.1), 0.9 * hump(x, z, -5.9, -5.0, 0.9, 0.8)) + ripple(x, z, 47);
  return Math.max(rest, Math.min(2.05 + 0.3 * hump(x, z, -3.4, -5.2, 2, 1.4) + ripple(x, z, 49), level + 0.55 * far));
};
export const sortingBed: Bed = { x0: SORTING.x0 - 0.1, x1: SORTING.x1 + 0.1, z0: SORTING.z0 - 0.1, z1: SORTING.z1 + 0.35, cell: 0.4, height: sortingSand, floor: -0.02 };

/** Under the trap, what came down. Level: the top of the heap, over the floor of the cellar. */
export const cellarSand = (x: number, z: number, level: number): number => CELLAR + Math.max(-0.35 + Math.max(0.9 * hump(x, z, -5.9, 4.9, 1.7, 1.5), 0.8 * hump(x, z, 5.9, -2, 1.1, 2)) + ripple(x, z, 51), level - 0.6 * around(x, z) + ripple(x, z, 53));
export const cellarBed: Bed = { x0: -6.1, x1: 6.1, z0: -5.4, z1: HALL.z1 + 0.1, cell: 0.45, height: cellarSand, floor: CELLAR - 0.02 };
