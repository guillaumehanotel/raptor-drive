import * as THREE from 'three';
import { random } from '../../noise';
import type { Field } from '../field';
import type { Land } from '../land';
import type { Context, Happening, Spot } from '../types';

/** The numbers of one event: the same each time it is shown. */
export const rolls = (h: Happening) => (n: number): number => random(h.seed & 0xffff, n, h.seed >>> 16);
export const between = (roll: number, a: number, b: number): number => a + (b - a) * roll;
export const one = <T>(roll: number, list: readonly T[]): T => list[Math.min(list.length - 1, Math.floor(roll * list.length))];

/** On the side of the road, `gap` m from its edge. */
export function roadside(c: Context, spot: Spot, land: Land, roll: (n: number) => number, gap = 4, reach = 400): Spot | null {
  const road = land.lane(spot.x, spot.z, reach);
  if (!road) return null;
  const { lane } = road, side = roll(90) < 0.5 ? -1 : 1, off = side * (lane.width + gap), x = lane.x + Math.cos(lane.yaw) * off, z = lane.z - Math.sin(lane.yaw) * off;
  return { x, y: land.height(x, z), z, yaw: lane.yaw, data: { side, road: road.index, main: road.kind === 'main' ? 1 : 0, at: road.at } };
}
/** In the middle of the road. */
export function onRoad(spot: Spot, land: Land, reach = 400): Spot | null {
  const road = land.lane(spot.x, spot.z, reach);
  if (!road) return null;
  const { lane } = road;
  return { x: lane.x, y: lane.y, z: lane.z, yaw: lane.yaw, data: { road: road.index, main: road.kind === 'main' ? 1 : 0, at: road.at, width: lane.width, clear: lane.crossing.away } };
}
/** Level ground away from roads and places. */
export function openGround(spot: Spot, land: Land, roll: (n: number) => number, most = 0.2, away = 45, tries = 9, spread = 260): Spot | null {
  for (let n = 0; n < tries; n++) {
    const x = spot.x + (n ? (roll(100 + n) - 0.5) * 2 * spread : 0), z = spot.z + (n ? (roll(120 + n) - 0.5) * 2 * spread : 0);
    if (land.steep(x, z, 12) > most || land.lane(x, z, away) || land.sites(x, z, 260).some((s) => Math.hypot(s.x - x, s.z - z) < s.radius + 20)) continue;
    return { x, y: land.height(x, z), z, yaw: spot.yaw };
  }
  return null;
}

const scratch = new THREE.Matrix4(), tilt = new THREE.Matrix4();
/** Turned around its own origin, on top of a place. */
export const local = (base: THREE.Matrix4, x: number, y: number, z: number, yaw = 0, pitch = 0, roll = 0, target = new THREE.Matrix4()): THREE.Matrix4 =>
  target.copy(base).multiply(scratch.makeTranslation(x, y, z)).multiply(tilt.makeRotationFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')));

/** The remains of a cow or a camel. */
export function carcass(field: Field, matrix: THREE.Matrix4): void {
  field.stage.put('ribs', matrix);
}
export const SKIP = null;
