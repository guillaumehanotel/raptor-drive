import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { unpack, type Packed } from '../architecture/clay/pack';
import { floorMaterial } from '../architecture/ground';
import { plantMaterial, wallMaterial, type Mood } from '../architecture/material';
import { Builder, type Lamp } from '../architecture/mesh';
import { Model } from '../architecture/model';
import { Crowd, type Person } from '../folk/crowd';
import { BLOCKS, GROVES } from './blocks';
import { RING, THREADS } from './collector';
import { HOUSES } from './houses';
import { HOLDS, LOTS, SEATS, SQUARE, streetLevel, townLand, WAY } from './plan';
import { STREET, streetFloor, streetWater } from './street';
import { Throng } from './throng';
import { threads } from './threads';

const HOME = `${import.meta.env.BASE_URL}models/quarter/`;
/** m: a house is drawn with everything from here, and gives it up a little farther. */
const NEAR = 34, LEAVE = 40, FETCH = 70;
const fetchModel = async (name: string): Promise<Packed> => { const answer = await fetch(`${HOME}${name}.bin`); if (!answer.ok) throw new Error(`Modèle absent : ${name}`); return unpack(new Uint8Array(await answer.arrayBuffer())); };

const fetchAll = (name: string) => Promise.all(['', '.far', '.low'].map((away) => fetchModel(name + away)));

/** Something that has two models: one for whoever is at its foot. */
interface Part { name: string; group: THREE.Group; middle: THREE.Vector3; reach: number; far: Model | null; near: Model | null; asked: boolean; close: boolean }

/** The street of the Clock, with what one sees from it: the collector, the ring, the hill and the plain. */
export class Quarter {
  readonly group = new THREE.Group();
  readonly crowd: Crowd;
  readonly folk: Person[] = [];
  readonly throng: Throng;
  private readonly parts: Part[] = [];
  private readonly materials: { wall: THREE.Material; plant: THREE.Material };
  private readonly baked: { position: number[]; index: number[]; lamps: Lamp[] } = { position: [], index: [], lamps: [] };

  private constructor(private readonly mood: Mood, private readonly world: RAPIER.World) {
    this.materials = { wall: wallMaterial(mood), plant: plantMaterial(mood) };
    this.throng = new Throng(mood, this.materials);
    this.crowd = new Crowd(mood, (x, z) => this.level(x, z));
    this.group.add(this.crowd.group, this.throng.group);
  }
  /** Where one stands: the paving, or the land. */
  level(x: number, z: number): number { return townLand(x, z); }

  static async open(mood: Mood, world: RAPIER.World): Promise<Quarter> {
    const self = new Quarter(mood, world), town = new THREE.Group();
    const floor = new THREE.Mesh(streetFloor(), floorMaterial(mood, { paving: 'flags' }));
    floor.receiveShadow = true;
    self.group.add(floor, town);
    const { attributes, index } = floor.geometry;
    world.createCollider(RAPIER.ColliderDesc.trimesh(Float32Array.from(attributes.position.array), Uint32Array.from(index!.array), RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(0.9));
    const water = new Builder(false, 0);
    streetWater(water);
    self.group.add(new Model(water, mood, self.materials).group);

    const away = Object.keys(STREET), ids = Object.keys(HOUSES).filter((id) => SEATS.has(id));
    const seated = async (id: string) => {
      const seat = SEATS.get(id)!, house = await HOUSES[id](), part = await self.part(id, `${id}.far`, new THREE.Vector3(seat.x, seat.y, seat.z), seat.yaw, seat.w * 0.5);
      if (!part) return;
      const sin = Math.sin(seat.yaw), cos = Math.cos(seat.yaw);
      for (const { at: [x, y, z], face = 0, who, act, holds, size, hours } of house.folk ?? []) self.folk.push(self.crowd.add({ who, size, hours, stops: [{ at: [seat.x + x * cos + z * sin, seat.z - x * sin + z * cos, seat.y + y], face: seat.yaw + face, act, holds }] }));
    };
    const zero = new THREE.Vector3();
    await Promise.all([
      ...ids.map((id) => seated(id).catch((error) => console.warn(id, error))),
      ...away.map((id) => self.part(`street.${id}`, ['canal', 'bridge', 'things'].includes(id) ? `street.${id}.far` : `street.${id}`, zero, 0, 0)),
      self.monument(town), self.ring(town), self.hill(),
    ]);
    return self;
  }

  private async part(name: string, file: string, at: THREE.Vector3, yaw: number, reach: number): Promise<Part | null> {
    const packed = await fetchModel(file), far = new Model(packed, this.mood, this.materials), group = far.group;
    group.position.copy(at); group.rotation.y = yaw;
    this.group.add(group);
    far.solidify(this.world);
    group.updateMatrixWorld(true);
    // What the light is worked out from.
    const first = this.baked.position.length / 3, p = packed.solid.position, v = new THREE.Vector3();
    for (let k = 0; k < p.length; k += 3) { v.set(p[k], p[k + 1], p[k + 2]).applyMatrix4(group.matrixWorld); this.baked.position.push(v.x, v.y, v.z); }
    for (const k of packed.solid.index) this.baked.index.push(first + k);
    for (const { at: spot, reach: r, level } of packed.lamps) this.baked.lamps.push({ at: spot.clone().applyMatrix4(group.matrixWorld), reach: r, level });
    const sphere = (group.children[0] as THREE.Mesh).geometry.boundingSphere!, part: Part = { name, group, middle: reach ? at.clone() : sphere.center.clone(), reach: reach || sphere.radius, far, near: null, asked: !file.endsWith('.far'), close: false };
    this.parts.push(part);
    return part;
  }

  /** The collector, its terraces and its water. */
  private async monument(to: THREE.Group): Promise<void> {
    const foot = townLand(0, 0);
    const group = new THREE.Group();
    group.position.y = foot;
    for (const model of await Promise.all(['collector.trunk', 'collector.cups', 'collector.terraces.far'].map(fetchModel))) { const one = new Model(model, this.mood, this.materials); one.group.traverse((mesh) => { mesh.castShadow = false; }); group.add(one.group); }
    group.add(threads(this.mood, THREADS));
    to.add(group);
  }
  private async ring(to: THREE.Group): Promise<void> {
    const [bay, gate] = await Promise.all([fetchAll('collector.bay'), fetchModel('collector.gate')]), start = WAY.at(0), zero = Math.atan2(start.x, start.z), places: THREE.Matrix4[] = [], up = streetLevel(0) - 0.1;
    for (let k = 1; k < RING.bays; k++) { const a = zero + (k / RING.bays) * Math.PI * 2; places.push(new THREE.Matrix4().makeRotationY(a).setPosition(Math.sin(a) * RING.r, up, Math.cos(a) * RING.r)); }
    this.throng.add(bay, places);
    const own = new Model(gate, this.mood, this.materials);
    own.group.position.set(Math.sin(zero) * (RING.r + 3), up, Math.cos(zero) * (RING.r + 3)); own.group.rotation.y = zero;
    to.add(own.group);
    own.solidify(this.world);
  }
  /** The houses one never goes into, their gardens and the walls that hold them: in rows on the hill, scattered in the plain. */
  private async hill(): Promise<void> {
    const [models, groves, hold] = await Promise.all([Promise.all(BLOCKS.map((_, k) => fetchAll(`blocks.${k}`))), Promise.all(GROVES.map((_, k) => fetchAll(`groves.${k}`))), fetchAll('collector.hold')]);
    const houses: THREE.Matrix4[][] = BLOCKS.map(() => []), greens: THREE.Matrix4[][] = GROVES.map(() => []), walls: THREE.Matrix4[] = [], dice = new Builder(true).reseed(41), up = new THREE.Vector3(0, 1, 0), TAU = Math.PI * 2;
    /** m from the street, or far enough: nothing stands on it, nor in its houses. */
    const free = (x: number, z: number, wide: number) => { if (Math.abs(x) > 100 || z > -20) return true; const near = WAY.locate(x, z, 70); if (!near) return true; const { s, off } = near, square = s > SQUARE.s0 - 8 && s < SQUARE.s1 + 8 && off < 0; return Math.abs(off) > (square ? 38 : s > 126 ? 6 : 16) + wide; };
    const put = (list: THREE.Matrix4[], r: number, a: number, turn: number, size: number, wide: number, sink = 0.25) => {
      const x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (!free(x, z, wide)) return;
      const down = Math.min(...[[-3, 0], [3, 0], [0, 3], [0, -3], [0, 0]].map(([dx, dz]) => townLand(x + dx, z + dz)));
      list.push(new THREE.Matrix4().compose(new THREE.Vector3(x, down + sink, z), new THREE.Quaternion().setFromAxisAngle(up, a + turn), new THREE.Vector3(size, size * dice.between(0.92, 1.15), size)));
    };
    const some = <T>(list: T[]) => list[Math.floor(dice.random() * list.length)];
    // Two rows to a terrace: one on the edge, that sees far, one against the next wall.
    const edges = [62, ...[...HOLDS].sort((a, b) => a - b), 240];
    for (let k = 0; k + 1 < edges.length; k++) for (const r of [edges[k] + 7, edges[k + 1] - 7.5]) {
      const count = Math.floor((r * TAU) / 15.5);
      for (let n = 0; n < count; n++) { const a = ((n + dice.between(-0.16, 0.16)) / count) * TAU; if (dice.random() < 0.74) put(some(houses), r + dice.between(-1.2, 1.2), a, dice.between(-0.2, 0.2), dice.between(0.86, 1.08), 7); else put(some(greens), r, a, dice.random() * TAU, dice.between(0.85, 1.15), 5, 0); }
      const between = Math.floor((r * TAU) / 22);
      for (let n = 0; n < between; n++) put(some(greens), r + (r < edges[k] + 9 ? 6 : -5), ((n + dice.random()) / between) * TAU, dice.random() * TAU, dice.between(0.55, 0.85), 4, 0);
    }
    for (const r of HOLDS) { const count = Math.round((r * TAU) / 12); for (let n = 0; n < count; n++) { const a = (n / count) * TAU, x = Math.sin(a) * r, z = Math.cos(a) * r; if (free(x, z, 22)) walls.push(new THREE.Matrix4().makeRotationY(a).setPosition(Math.sin(a) * (r + 1.6), townLand(Math.sin(a) * (r - 3), Math.cos(a) * (r - 3)) + 0.1, Math.cos(a) * (r + 1.6))); } }
    for (let r = 284; r < 900; r += 24 + (r - 284) * 0.05) {
      const count = Math.floor((r * TAU) / (17 + (r - 280) * 0.06));
      for (let n = 0; n < count; n++) { const a = ((n + dice.between(-0.35, 0.35)) / count) * TAU, roll = dice.random(); if (roll < 0.42) put(some(houses), r + dice.between(-9, 9), a, dice.between(-0.8, 0.8), dice.between(0.85, 1.1), 7); else if (roll < 0.95) put(some(greens), r + dice.between(-10, 10), a, dice.random() * TAU, dice.between(0.8, 1.3), 4, 0); }
    }
    models.forEach((model, k) => this.throng.add(model, houses[k]));
    groves.forEach((model, k) => this.throng.add(model, greens[k]));
    this.throng.add(hold, walls);
  }

  /** The light under the arches. Once, before the first image. */
  async bake(): Promise<void> {
    const { position, index, lamps } = this.baked;
    await this.mood.bake(position, index, lamps, (x, z) => { const near = WAY.locate(x, z, 40); return near ? streetLevel(near.s) : townLand(x, z); }, 0.32);
    this.baked.position = []; this.baked.index = [];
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
  get waiting(): boolean { return this.parts.some(({ asked, near, far, name }) => asked && !near && !!far && (LOTS.some((lot) => lot.id === name) || /canal|bridge|things/.test(name))); }
}
