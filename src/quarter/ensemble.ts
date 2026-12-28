import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { unpack, type Packed } from '../architecture/clay/pack';
import { plantMaterial, wallMaterial, type Mood } from '../architecture/material';
import type { Lamp } from '../architecture/mesh';
import { Model } from '../architecture/model';
import { Crowd, type Person } from '../folk/crowd';
import type { Dweller } from './house';
import { Throng } from './throng';

const HOME = `${import.meta.env.BASE_URL}models/quarter/`;
/** m: a house is drawn with everything from here, and gives it up a little farther. */
const NEAR = 20, LEAVE = 24, FETCH = 60;
/** m: what is longer than this sharpens by lengths, not as a whole. */
const CELL = 14;
/** A model sculpted beforehand, by the name of its file. */
export const fetchModel = async (name: string): Promise<Packed> => { const answer = await fetch(`${HOME}${name}.bin`); if (!answer.ok) throw new Error(`Modèle absent : ${name}`); return unpack(new Uint8Array(await answer.arrayBuffer())); };

/** The three of them: close, away, on the skyline. */
export const fetchAll = (name: string) => Promise.all(['', '.far', '.low'].map((away) => fetchModel(name + away)));

/** One length of a part: what is drawn of it from afar, and from its foot. The first also casts the shadow of both. */
interface Slice { middle: THREE.Vector3; radius: number; far: THREE.Mesh[]; near: THREE.Mesh[]; close: boolean }
export interface Part { name: string; group: THREE.Group; middle: THREE.Vector3; reach: number; far: Model; sharp: boolean; asked: boolean; done: boolean; slices: Map<number, Slice> }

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
  private gone = false;
  private readonly still: RAPIER.Collider[] = [];
  private readonly baked: { position: number[]; index: number[]; lamps: Lamp[] } = { position: [], index: [], lamps: [] };

  /** `level`: where one stands, for the people. */
  constructor(readonly mood: Mood, readonly world: RAPIER.World, level: (x: number, z: number, y: number) => number) {
    this.materials = { wall: wallMaterial(mood), plant: plantMaterial(mood) };
    this.throng = new Throng(mood, this.materials);
    this.crowd = new Crowd(mood, level);
    this.group.add(this.crowd.group, this.throng.group);
  }

  /** A solid that belongs to no part: a floor, a bed of water. */
  stop(shape: RAPIER.ColliderDesc): void { this.still.push(this.world.createCollider(shape)); }

  /** Sets a part down. `sharp`: whether `<name>.bin` is fetched for whoever comes close, over `<name>.far.bin`; else only `<name>.bin` is. `reach`: m, half its size, 0 to measure it. */
  async part(name: string, at: THREE.Vector3, yaw = 0, { sharp = true, reach = 0, solid = true, lit = true }: { sharp?: boolean; reach?: number; /** Stops people and wheels. */ solid?: boolean; /** Counts in the light under the roofs. */ lit?: boolean } = {}): Promise<Part> {
    const file = sharp ? `${name}.far` : name, packed = await fetchModel(file), far = new Model(packed, this.mood, this.materials), group = far.group;
    group.position.copy(at); group.rotation.y = yaw;
    this.group.add(group);
    if (solid) far.solidify(this.world);
    group.updateMatrixWorld(true);
    // What the light is worked out from.
    if (lit) {
    const first = this.baked.position.length / 3, p = packed.solid.position, v = new THREE.Vector3();
    for (let k = 0; k < p.length; k += 3) { v.set(p[k], p[k + 1], p[k + 2]).applyMatrix4(group.matrixWorld); this.baked.position.push(v.x, v.y, v.z); }
    for (const k of packed.solid.index) this.baked.index.push(first + k);
    for (const { at: spot, reach: r, level } of packed.lamps) this.baked.lamps.push({ at: spot.clone().applyMatrix4(group.matrixWorld), reach: r, level });
    }
    const sphere = (group.children[0] as THREE.Mesh).geometry.boundingSphere!, part: Part = { name, group, middle: reach ? at.clone() : sphere.center.clone().applyMatrix4(group.matrixWorld), reach: reach || sphere.radius, far, sharp, asked: !sharp, done: !sharp, slices: new Map() };
    this.slice(part, far, 'far');
    this.parts.push(part);
    return part;
  }

  /** Its people, given in the frame of the part. */
  settle(folk: readonly Dweller[], { x, y, z }: { x: number; y: number; z: number }, yaw: number): void {
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    for (const { at: [px, py, pz], face = 0, who, act, holds, size, hours } of folk) this.folk.push(this.crowd.add({ who, size, hours, stops: [{ at: [x + px * cos + pz * sin, z - px * sin + pz * cos, y + py], face: yaw + face, act, holds }] }));
  }
  /** The light under the arches. Once, before the first image. `ground`: the floor, where the sky starts. */
  async bake(ground: (x: number, z: number) => number, cell = 0.32): Promise<void> {
    const { position, index, lamps } = this.baked;
    await this.mood.bake(position, index, lamps, ground, cell);
    this.baked.position = []; this.baked.index = []; this.baked.lamps = [];
  }

  /** Once per image: who is close is drawn with everything. */
  watch(camera: THREE.Camera): void {
    const eye = camera.position;
    this.throng.update(camera);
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
    const long = part.reach > CELL ? CELL : Infinity;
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
    this.slice(part, new Model(packed, this.mood, this.materials), 'near');
    part.done = true;
  }
  /** Of what is drawn now, before what the eye does not see is left out. */
  get triangles(): number { let sum = 0; for (const { slices } of this.parts) for (const { far, near, close } of slices.values()) for (const mesh of close ? near : far) sum += mesh.geometry.index!.count / 3; return sum; }
  /** Everything back: the memory of the card, the solids. Nothing of it can be used after. */
  dispose(): void {
    this.gone = true;
    for (const { far } of this.parts) far.dispose(this.world);
    for (const one of this.still.splice(0)) this.world.removeCollider(one, false);
    this.parts.length = 0;
    this.group.removeFromParent();
    this.group.traverse((o) => { if (!(o instanceof THREE.Mesh)) return; o.geometry.dispose(); if (o instanceof THREE.InstancedMesh) o.dispose(); for (const one of Array.isArray(o.material) ? o.material : [o.material]) one.dispose(); });
    this.mood.dispose();
  }
  /** What is still on its way for whoever stands there. */
  get waiting(): boolean { return this.parts.some(({ asked, done }) => asked && !done); }
}
