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
const NEAR = 34, LEAVE = 40, FETCH = 70;
/** A model sculpted beforehand, by the name of its file. */
export const fetchModel = async (name: string): Promise<Packed> => { const answer = await fetch(`${HOME}${name}.bin`); if (!answer.ok) throw new Error(`Modèle absent : ${name}`); return unpack(new Uint8Array(await answer.arrayBuffer())); };

/** The three of them: close, away, on the skyline. */
export const fetchAll = (name: string) => Promise.all(['', '.far', '.low'].map((away) => fetchModel(name + away)));

/** Something that has two models: one for whoever is at its foot. */
export interface Part { name: string; group: THREE.Group; middle: THREE.Vector3; reach: number; far: Model | null; near: Model | null; sharp: boolean; asked: boolean; close: boolean }

/** What every town is made of: sculpted parts that sharpen as one comes, what it has by the hundred, its people, the light under its roofs. */
export class Ensemble {
  readonly group = new THREE.Group();
  readonly crowd: Crowd;
  readonly folk: Person[] = [];
  readonly throng: Throng;
  readonly materials: { wall: THREE.Material; plant: THREE.Material };
  protected readonly parts: Part[] = [];
  private readonly baked: { position: number[]; index: number[]; lamps: Lamp[] } = { position: [], index: [], lamps: [] };

  /** `level`: where one stands, for the people. */
  constructor(readonly mood: Mood, readonly world: RAPIER.World, level: (x: number, z: number, y: number) => number) {
    this.materials = { wall: wallMaterial(mood), plant: plantMaterial(mood) };
    this.throng = new Throng(mood, this.materials);
    this.crowd = new Crowd(mood, level);
    this.group.add(this.crowd.group, this.throng.group);
  }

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
    const sphere = (group.children[0] as THREE.Mesh).geometry.boundingSphere!, part: Part = { name, group, middle: reach ? at.clone() : sphere.center.clone(), reach: reach || sphere.radius, far, near: null, sharp, asked: !sharp, close: false };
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
      const { middle, reach, near, far, close } = part, away = Math.hypot(middle.x - eye.x, middle.y - eye.y, middle.z - eye.z) - reach;
      if (!part.asked && away < FETCH) { part.asked = true; void this.sharpen(part); }
      if (!near || !far) continue;
      const next = away < (close ? LEAVE : NEAR);
      if (next === close) continue;
      part.close = next;
      for (const mesh of far.group.children) if (mesh !== near.group) mesh.visible = !next;
      near.group.visible = next;
    }
  }
  private async sharpen(part: Part): Promise<void> {
    const near = new Model(await fetchModel(part.name), this.mood, this.materials);
    near.group.visible = false;
    part.far!.group.add(near.group);
    near.group.updateMatrixWorld(true);
    part.near = near;
  }
  get triangles(): number { return this.parts.reduce((sum, { far, near, close }) => sum + ((close ? near : far)?.triangles ?? 0), 0); }
  /** What is still on its way for whoever stands there. */
  get waiting(): boolean { return this.parts.some(({ asked, near, sharp }) => sharp && asked && !near); }
}
