import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Packed } from '../architecture/clay/pack';
import { plantMaterial, wallMaterial, type Mood } from '../architecture/material';
import type { Lamp } from '../architecture/mesh';
import { Model } from '../architecture/model';
import { paced } from '../architecture/pace';
import { solidify } from '../architecture/tiles';
import { Crowd, type Person } from '../folk/crowd';
import type { Dweller } from './house';
import { cutTiles, sculpt } from './sculptor';
import { Throng } from './throng';

const HOME = `${import.meta.env.BASE_URL}models/quarter/`;
/** m: a house is drawn with everything from here, and gives it up a little farther. */
const NEAR = 20, LEAVE = 24, FETCH = 60;
/** m: what is longer than this sharpens by lengths, not as a whole. */
const CELL = 14;
/** A model sculpted beforehand, by the name of its file. */
export const fetchModel = (name: string): Promise<Packed> => sculpt(`${HOME}${name}.bin`);

/** The three of them: close, away, on the skyline. */
export const fetchAll = (name: string) => Promise.all(['', '.far', '.low'].map((away) => fetchModel(name + away)));

/** One length of a part: what is drawn of it from afar, and from its foot. The first also casts the shadow of both. */
interface Slice { middle: THREE.Vector3; radius: number; far: THREE.Mesh[]; near: THREE.Mesh[]; close: boolean }
export interface Part { name: string; group: THREE.Group; middle: THREE.Vector3; reach: number; far: Model; sharp: boolean; asked: boolean; done: boolean; /** m, the lengths it is cut by. */ cell: number; slices: Map<number, Slice> }

const whole = function (this: THREE.Mesh) { this.geometry.drawRange.count = Infinity; }, none = function (this: THREE.Mesh) { this.geometry.drawRange.count = 0; };
/** The mesh again, by lengths of `cell` m: they share its points. */
function cut(mesh: THREE.Mesh, cell: number): Map<number, THREE.Mesh> {
  const pieces = new Map<number, THREE.Mesh>();
  if (!Number.isFinite(cell)) return pieces.set(0, mesh);
  const from = mesh.geometry, index = from.index!.array, at = from.attributes.position.array, lists = new Map<number, number[]>();
  for (let k = 0; k < index.length; k += 3) {
    const x = (at[index[k] * 3] + at[index[k + 1] * 3] + at[index[k + 2] * 3]) / 3, z = (at[index[k] * 3 + 2] + at[index[k + 1] * 3 + 2] + at[index[k + 2] * 3 + 2]) / 3, key = (Math.floor(x / cell) + 512) * 1024 + Math.floor(z / cell) + 512;
    let list = lists.get(key);
    if (!list) lists.set(key, list = []);
    list.push(index[k], index[k + 1], index[k + 2]);
  }
  const box = new THREE.Box3(), v = new THREE.Vector3();
  for (const [key, list] of lists) {
    const own = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(from.attributes)) own.setAttribute(name, attribute);
    own.setIndex(from.index!.array instanceof Uint16Array ? new THREE.BufferAttribute(Uint16Array.from(list), 1) : new THREE.BufferAttribute(Uint32Array.from(list), 1));
    box.makeEmpty();
    for (const k of list) box.expandByPoint(v.set(at[k * 3], at[k * 3 + 1], at[k * 3 + 2]));
    own.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const piece = new THREE.Mesh(own, mesh.material);
    piece.customDepthMaterial = mesh.customDepthMaterial;
    piece.castShadow = mesh.castShadow; piece.receiveShadow = true;
    pieces.set(key, piece);
  }
  return pieces;
}

/** What every town is made of: sculpted parts that sharpen as one comes, what it has by the hundred, its people, the light under its roofs. */
export class Ensemble {
  readonly group = new THREE.Group();
  readonly crowd: Crowd;
  readonly folk: Person[] = [];
  readonly throng: Throng;
  readonly materials: { wall: THREE.Material; plant: THREE.Material };
  protected readonly parts: Part[] = [];
  /** Solid models that are no parts: given back with the rest. */
  protected readonly others: Model[] = [];
  private gone = false;
  private readonly still: RAPIER.Collider[] = [];
  /** What holds the solids of the parts, and of the floors. */
  private readonly bodies: RAPIER.RigidBody[] = [];
  private readonly baked: { list: { position: ArrayLike<number>; index: ArrayLike<number>; at: THREE.Matrix4 }[]; lamps: Lamp[] } = { list: [], lamps: [] };

  /** The eye in the frame of the town, when that one is set down somewhere else than at the origin of the world. */
  private readonly inner = new THREE.PerspectiveCamera();
  /** `level`: where one stands, for the people. `origin`: where the zero of the town is in the world; it is never turned. */
  constructor(readonly mood: Mood, readonly world: RAPIER.World, level: (x: number, z: number, y: number) => number, readonly origin = new THREE.Vector3()) {
    this.group.position.copy(origin);
    this.group.updateMatrixWorld(true);
    this.materials = { wall: wallMaterial(mood), plant: plantMaterial(mood) };
    this.throng = new Throng(mood, this.materials);
    this.crowd = new Crowd(mood, level);
    this.group.add(this.crowd.group, this.throng.group);
  }

  /** A solid that belongs to no part: a floor, a bed of water. */
  stop(shape: RAPIER.ColliderDesc): void { const { x, y, z } = shape.translation, { origin } = this; this.still.push(this.world.createCollider(shape.setTranslation(x + origin.x, y + origin.y, z + origin.z))); }

  /** A floor, square by square: for one of thousands of faces. In the frame of the town. */
  async pave(position: ArrayLike<number>, index: ArrayLike<number>): Promise<void> { const all = await cutTiles(position, index); await solidify(this.world, this.stand(this.origin), all, () => this.gone); }
  private stand({ x, y, z }: THREE.Vector3, turn = new THREE.Quaternion()): RAPIER.RigidBody { const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z).setRotation(turn)); this.bodies.push(body); return body; }

  /** The camera as the town sees it: what `crowd.update` wants. The same one when the town is at the origin. */
  eye(camera: THREE.Camera): THREE.Camera {
    const { inner, origin } = this;
    if (!origin.lengthSq()) return camera;
    inner.position.copy(camera.position).sub(origin); inner.quaternion.copy(camera.quaternion);
    inner.projectionMatrix.copy(camera.projectionMatrix); inner.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    inner.matrixWorldInverse.makeTranslation(origin).premultiply(camera.matrixWorldInverse); inner.matrixWorld.copy(inner.matrixWorldInverse).invert();
    return inner;
  }

  /** Sets a part down. `sharp`: whether `<name>.bin` is fetched for whoever comes close, over `<name>.far.bin`; else only `<name>.bin` is. `reach`: m, half its size, 0 to measure it. */
  async part(name: string, at: THREE.Vector3, yaw = 0, { sharp = true, reach = 0, solid = true, lit = true, cell = CELL }: { /** m, the lengths it is cut by: a country of 3 km cut by those of a street is 25 000 meshes. */ cell?: number; sharp?: boolean; reach?: number; /** Stops people and wheels. */ solid?: boolean; /** Counts in the light under the roofs. */ lit?: boolean } = {}): Promise<Part> {
    const file = sharp ? `${name}.far` : name, packed = await fetchModel(file), far = await paced(() => new Model(packed, this.mood, this.materials)), group = far.group;
    group.position.copy(at); group.rotation.y = yaw;
    this.group.add(group);
    group.updateMatrixWorld(true);
    if (solid && packed.tiles?.length && !this.gone) await solidify(this.world, this.stand(group.getWorldPosition(new THREE.Vector3()), group.getWorldQuaternion(new THREE.Quaternion())), packed.tiles, () => this.gone);
    // What the light is worked out from.
    if (lit) {
    this.baked.list.push({ position: packed.solid.position, index: packed.solid.index, at: group.matrixWorld.clone() });
    for (const { at: spot, reach: r, level } of packed.lamps) this.baked.lamps.push({ at: spot.clone().applyMatrix4(group.matrixWorld), reach: r, level });
    }
    const sphere = (group.children[0] as THREE.Mesh).geometry.boundingSphere!, part: Part = { name, group, middle: reach ? at.clone().add(this.origin) : sphere.center.clone().applyMatrix4(group.matrixWorld), reach: reach || sphere.radius, far, sharp, asked: !sharp, done: !sharp, cell, slices: new Map() };
    await paced(() => this.slice(part, far, 'far'));
    this.parts.push(part);
    return part;
  }

  /** Its people, given in the frame of the part. */
  settle(folk: readonly Dweller[], { x, y, z }: { x: number; y: number; z: number }, yaw: number): Person[] {
    const first = this.folk.length;
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    for (const { at: [px, py, pz], face = 0, who, act, holds, size, hours } of folk) this.folk.push(this.crowd.add({ who, size, hours, stops: [{ at: [x + px * cos + pz * sin, z - px * sin + pz * cos, y + py], face: yaw + face, act, holds }] }));
    return this.folk.slice(first);
  }
  /** Its flames, in its own frame, once the light is worked out. */
  protected lanterns: Lamp[] = [];
  /** The light under the arches. Once, before the first image. `ground`: the floor, where the sky starts. */
  async bake(ground: (x: number, z: number) => number, cell = 0.32): Promise<void> {
    const { baked: { list, lamps }, origin } = this, position = new Float32Array(list.reduce((sum, one) => sum + one.position.length, 0)), index = new Uint32Array(list.reduce((sum, one) => sum + one.index.length, 0));
    let points = 0, faces = 0;
    for (const { position: p, index: own, at: { elements: m } } of list) await paced(() => {
      const first = points / 3;
      for (let k = 0; k < p.length; k += 3) { const x = p[k], y = p[k + 1], z = p[k + 2]; position[points++] = m[0] * x + m[4] * y + m[8] * z + m[12]; position[points++] = m[1] * x + m[5] * y + m[9] * z + m[13]; position[points++] = m[2] * x + m[6] * y + m[10] * z + m[14]; }
      for (let k = 0; k < own.length; k++) index[faces++] = first + own[k];
    });
    await this.mood.bake(position, index, lamps, (x, z) => ground(x - origin.x, z - origin.z) + origin.y, cell);
    this.lanterns = lamps.map((one) => ({ ...one, at: one.at.clone().sub(origin) }));
    this.baked.list = []; this.baked.lamps = [];
  }

  /** Once per image: who is close is drawn with everything. */
  watch(camera: THREE.Camera): void {
    const eye = camera.position;
    this.throng.update(this.eye(camera));
    for (const part of this.parts) {
      if (!part.sharp) continue;
      if (!part.asked && part.middle.distanceTo(eye) - part.reach < FETCH) { part.asked = true; void this.sharpen(part); }
      if (!part.done) continue;
      for (const slice of part.slices.values()) {
        const next = slice.near.length > 0 && slice.middle.distanceTo(eye) - slice.radius < (slice.close ? LEAVE : NEAR);
        if (next === slice.close) continue;
        slice.close = next;
        for (const mesh of slice.near) mesh.visible = next;
        // Out of the picture, still in the shadows: the eye cannot tell which of the two models casts them.
        for (const mesh of slice.far) mesh.onBeforeRender = next ? none : whole;
      }
    }
  }
  private slice(part: Part, model: Model, side: 'far' | 'near'): void {
    const long = part.reach > part.cell ? part.cell : Infinity;
    for (const mesh of [...model.group.children] as THREE.Mesh[]) {
      const pieces = cut(mesh, long);
      if (Number.isFinite(long)) mesh.removeFromParent();
      for (const [key, piece] of pieces) {
        part.group.add(piece);
        piece.updateMatrixWorld(true);
        const { center, radius } = piece.geometry.boundingSphere!;
        let slice = part.slices.get(key);
        if (!slice) part.slices.set(key, slice = { middle: center.clone().applyMatrix4(piece.matrixWorld), radius: Number.isFinite(long) ? radius : part.reach, far: [], near: [], close: false });
        slice[side].push(piece);
        if (side === 'near') { piece.visible = false; piece.castShadow = !slice.far.length; } else piece.onBeforeShadow = whole;
      }
    }
  }
  private async sharpen(part: Part): Promise<void> {
    const packed = await fetchModel(part.name);
    if (this.gone) return;
    await paced(() => { if (!this.gone) this.slice(part, new Model(packed, this.mood, this.materials), 'near'); });
    part.done = true;
  }
  /** Of what is drawn now, before what the eye does not see is left out. */
  get triangles(): number { let sum = 0; for (const { slices } of this.parts) for (const { far, near, close } of slices.values()) for (const mesh of close ? near : far) sum += mesh.geometry.index!.count / 3; return sum; }
  /** Everything back: the memory of the card, the solids. Nothing of it can be used after. */
  dispose(): void {
    this.gone = true;
    for (const { far } of this.parts) far.dispose(this.world);
    for (const one of this.others.splice(0)) one.soften(this.world);
    for (const one of this.still.splice(0)) this.world.removeCollider(one, false);
    for (const one of this.bodies.splice(0)) this.world.removeRigidBody(one);
    this.parts.length = 0;
    this.group.removeFromParent();
    this.group.traverse((o) => { if (!(o instanceof THREE.Mesh)) return; o.geometry.dispose(); if (o instanceof THREE.InstancedMesh) o.dispose(); for (const one of Array.isArray(o.material) ? o.material : [o.material]) one.dispose(); });
    this.crowd.dispose();
    this.mood.dispose();
  }
  /** What is still on its way for whoever stands there. */
  get waiting(): boolean { return this.parts.some(({ asked, done }) => asked && !done); }
}
