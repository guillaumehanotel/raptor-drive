import * as THREE from 'three';
import type { Field } from './field';
import type { Land } from './land';
import type { Context, Spot } from './types';

interface Thing { name: string; matrix: THREE.Matrix4; car: boolean; solid: boolean; box: number[]; x: number; z: number }

/** A still scene around a point of the road: `u` m to the left of the way it faces, `v` m further on. */
export class Scene {
  readonly things: Thing[] = [];
  private readonly drops: { name: string; matrix: THREE.Matrix4 }[] = [];
  /** `across`: those who drive cannot pass. */
  constructor(private readonly field: Field, readonly base: { x: number; y: number; z: number; yaw: number }, private readonly across = true) {}

  spot(u: number, v: number, lift = 0): { x: number; y: number; z: number } {
    const { x, y, z, yaw } = this.base, c = Math.cos(yaw), s = Math.sin(yaw), px = x + c * u + s * v, pz = z - s * u + c * v;
    return { x: px, y: this.field.floor(px, pz, y + 3) + lift, z: pz };
  }
  /** On the ground, leaning with it, then turned over by `pitch` and `roll`. */
  put(name: string, u: number, v: number, yaw = 0, o: { lift?: number; pitch?: number; roll?: number; solid?: boolean; car?: boolean; scale?: number } = {}): THREE.Matrix4 {
    const { x, y, z } = this.spot(u, v), matrix = this.field.laid(x, z, this.base.yaw + yaw, undefined, o.lift ?? 0, y);
    if (o.pitch || o.roll) matrix.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.pitch ?? 0, 0, o.roll ?? 0, 'YXZ')));
    if (o.scale) matrix.scale(new THREE.Vector3(o.scale, o.scale, o.scale));
    this.things.push({ name, matrix, car: o.car ?? false, solid: o.solid ?? true, box: this.field.boxOf(name), x, z });
    return matrix;
  }
  /** Something light: a real body as soon as the truck comes. */
  loose(name: string, u: number, v: number, yaw = 0, lift = 0.03): void {
    const { x, y, z } = this.spot(u, v);
    this.drops.push({ name, matrix: this.field.laid(x, z, yaw, undefined, lift, y) });
  }

  update(): void {
    const { field } = this;
    if (this.across) field.blocks.push(this.base);
    for (const one of this.things) {
      if (one.car) field.car(one.name, one.matrix); else field.stage.put(one.name, one.matrix);
      if (one.solid && field.away(one.x, one.z) < 110) field.solid(one, one.matrix, one.box);
    }
    for (let k = this.drops.length - 1; k >= 0; k--) {
      const { name, matrix } = this.drops[k], e = matrix.elements;
      if (field.away(e[12], e[14]) < 70 && field.drop(name, matrix)) this.drops.splice(k, 1);
      else field.stage.put(name, matrix);
    }
  }

  /** Black marks of the tires, from one point to another, pieces of 2.4 m laid on the ground. */
  marks(points: [number, number][], wide = 1.5): void {
    const { field } = this;
    if (field.away(this.base.x, this.base.z) > 220) return;
    this.lines ??= points.slice(1).flatMap(([u1, v1], k) => {
      const [u0, v0] = points[k], length = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(length / 2.4)), yaw = Math.atan2(u1 - u0, v1 - v0), out: THREE.Matrix4[] = [];
      for (let i = 0; i < n; i++) for (const side of [-wide / 2, wide / 2]) {
        const t = (i + 0.5) / n, { x, y, z } = this.spot(u0 + (u1 - u0) * t + Math.cos(yaw) * side, v0 + (v1 - v0) * t - Math.sin(yaw) * side);
        out.push(field.laid(x, z, this.base.yaw + yaw, undefined, 0.025, y).scale(new THREE.Vector3(0.2, 0.012, length / n + 0.05)));
      }
      return out;
    });
    for (const line of this.lines) field.stage.shape('box', line, undefined, [0.075, 0.07, 0.066, 0]);
  }
  private lines?: THREE.Matrix4[];
}

/** A piece of road where something may lie across: straight, on the ground, and one can always drive around it. */
export function clearRoad(c: Context, spot: Spot, land: Land, shoulder = 9): (Spot & { data: Record<string, number> }) | null {
  const road = land.lane(spot.x, spot.z, 400);
  if (!road) return null;
  const { lane } = road, cos = Math.cos(lane.yaw), sin = Math.sin(lane.yaw);
  if (lane.crossing.away < 170 || (lane.lost ?? 0) > 0.6 || Math.abs(lane.pitch) > 0.09) return null;
  if (land.sites(lane.x, lane.z, 260).some((s) => Math.hypot(s.x - lane.x, s.z - lane.z) < s.radius + 45)) return null;
  const free = (side: number) => {
    for (const v of [-14, 0, 14]) {
      let last = land.height(lane.x + cos * side * lane.width + sin * v, lane.z - sin * side * lane.width + cos * v);
      for (const off of [3, 6, shoulder]) {
        const u = side * (lane.width + off), y = land.height(lane.x + cos * u + sin * v, lane.z - sin * u + cos * v);
        if (Math.abs(y - last) > 1.25) return false;
        last = y;
      }
    }
    return true;
  };
  const left = free(1), right = free(-1);
  void c;
  if (!left && !right) return null;
  // `side`: where the wreckage may spread. The other one stays free.
  return { x: lane.x, y: lane.y, z: lane.z, yaw: lane.yaw, data: { side: right ? 1 : -1, both: left && right ? 1 : 0, width: lane.width, road: road.index, main: road.kind === 'main' ? 1 : 0, at: road.at } };
}

/** Where the ground falls away beside the road. `side` tells which one, `edge` how far, `depth` how deep. */
export function brink(spot: Spot, land: Land, least = 9): (Spot & { data: Record<string, number> }) | null {
  const near = land.lane(spot.x, spot.z, 400);
  if (!near) return null;
  for (let n = 0; n < 30; n++) {
    const at = near.at + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 40, lane = land.follow(near.kind, near.index, at);
    if (!lane || lane.crossing.away < 150) continue;
    for (const side of [-1, 1]) {
      const heightAt = (off: number) => land.height(lane.x + Math.cos(lane.yaw) * side * off, lane.z - Math.sin(lane.yaw) * side * off);
      const top = heightAt(lane.width + 2);
      let edge = 0;
      for (let off = lane.width + 3; off < lane.width + 30; off += 1.5) {
        if (!edge && heightAt(off + 3) < heightAt(off) - 1.9) edge = off;
        if (edge && top - heightAt(edge + 13) > least) return { x: lane.x, y: lane.y, z: lane.z, yaw: lane.yaw, data: { side, edge, depth: top - heightAt(edge + 13), width: lane.width } };
      }
    }
  }
  return null;
}
