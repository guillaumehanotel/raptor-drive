import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Act } from '../folk/acts';
import type { Thing, Who } from '../folk/species';
import { floorMaterial } from '../architecture/ground';
import type { Mood } from '../architecture/material';
import { Builder } from '../architecture/mesh';
import { Model } from '../architecture/model';
import { BLOCKS, GROVES } from './blocks';
import { RING, THREADS } from './collector';
import { Ensemble, fetchAll, fetchModel } from './ensemble';
import { HOUSES } from './houses';
import { CLIMB, floorLevel, HOLDS, SEATS, SHARP, SQUARE, streetLevel, townLand, WAY } from './plan';
import { canalBed, STREET, streetFloor, streetWater } from './street';
import { threads } from './threads';

/** The street of the Clock, with what one sees from it: the collector, the ring, the hill and the plain. */
export class Quarter extends Ensemble {
  static async open(mood: Mood, world: RAPIER.World): Promise<Quarter> {
    const self = new Quarter(mood, world, townLand), town = new THREE.Group();
    const floor = new THREE.Mesh(streetFloor(), floorMaterial(mood, { paving: 'flags' }));
    floor.receiveShadow = true;
    self.group.add(floor, town);
    const { attributes, index } = floor.geometry;
    world.createCollider(RAPIER.ColliderDesc.trimesh(Float32Array.from(attributes.position.array), Uint32Array.from(index!.array), RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(0.9));
    const bed = canalBed();
    world.createCollider(RAPIER.ColliderDesc.trimesh(bed.position, bed.index).setFriction(0.9));
    const water = new Builder(false, 0);
    streetWater(water);
    self.group.add(new Model(water, mood, self.materials).group);

    const away = Object.keys(STREET), ids = Object.keys(HOUSES).filter((id) => SEATS.has(id));
    const seated = async (id: string) => {
      const seat = SEATS.get(id)!, house = await HOUSES[id]();
      await self.part(id, new THREE.Vector3(seat.x, seat.y, seat.z), seat.yaw, { reach: seat.w * 0.5 });
      self.settle(house.folk ?? [], seat, seat.yaw);
    };
    const zero = new THREE.Vector3();
    await Promise.all([
      ...ids.map((id) => seated(id).catch((error) => console.warn(id, error))),
      ...away.map((id) => self.part(`street.${id}`, zero, 0, { sharp: SHARP.includes(id) })),
      self.passers(),
      self.monument(town), self.ring(town), self.hill(),
    ]);
    return self;
  }

  /** Those who go up and down the street on their business, and stop to talk. */
  private passers(): void {
    const at = (s: number, off: number): [number, number, number] => { const [x, z] = WAY.beside(s, off); return [x, z, floorLevel(s, off)]; }, go = (who: Who, stops: [s: number, off: number, act?: Act, time?: number, holds?: Thing][], pace = 0.9, size = 1, hours?: [number, number]) => this.folk.push(this.crowd.add({ who, pace, size, hours, stops: stops.map(([s, off, act, time = 0, holds]) => ({ at: at(s, off), act, time, holds })) }));
    go('tomato', [[36, 2.9, 'talk', 9, 'parcel'], [58, 1.8, 'carry', 0, 'parcel'], [84, 1.2, 'carry', 0, 'parcel'], [92, -2.6, 'talk', 12], [70, -1.6], [50, -1.4]]);
    go('carrot', [[56, 3.2, 'stand', 6, 'letters'], [41, 1.2, 'carry', 0, 'letters'], [24, 0.8, 'wave', 4], [12, 1.4, 'talk', 8], [33, -1.8], [52, 0.6]], 1.25);
    go('onion', [[88, 1.6, 'talk', 14], [104, -1.6, 'watch', 8], [96, 0.4]], 0.6, 1.1);
    go('potato', [[89, 2.6, 'talk', 20], [76, 2.2, 'stand', 6], [82, 0.8]], 0.7);
    go('leek', [[62, -1.9, 'sweep', 22, 'broom'], [66, -2.2, 'sweep', 20, 'broom']], 0.5);
    go('pear', [[108, 1.2, 'carry', 0, 'crate'], [93, -2.4, 'stand', 7], [116, 0.2]], 0.85);
    go('garlic', [[74, -12.4, 'talk', 25], [70, -10, 'watch', 9]], 0.55, 0.95);
    go('pumpkin', [[75.2, -11.6, 'talk', 25], [79, -10.4, 'stand', 12]], 0.5, 1.15);
    go('beet', [[130, 3, 'carry', 0, 'bucket'], [150, -3.6, 'water', 12, 'watering'], [176, 2, 'watch', 10], [140, 4]], 0.8);
    go('aubergine', [[168, 6.6, 'watch', 30], [158, 6, 'stand', 8]], 0.6);
    go('mushroom', [[60, 0.6], [100, 0.9, 'wave', 3], [120, 3.2, 'talk', 9], [80, -0.8]], 1);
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
    const free = (x: number, z: number, wide: number) => { if (Math.abs(x) > 100 || z > -20) return true; const near = WAY.locate(x, z, 70); if (!near) return true; const { s, off } = near, square = s > SQUARE.s0 - 8 && s < SQUARE.s1 + 8 && off < 0; return Math.abs(off) > (square ? 38 : s > CLIMB.s0 && s < CLIMB.s1 ? 8.4 : s >= CLIMB.s1 ? 12 : 16) + wide; };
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

  /** Before the first image. */
  light(): Promise<void> { return this.bake((x, z) => { const near = WAY.locate(x, z, 40); return near ? streetLevel(near.s) : townLand(x, z); }); }
}
