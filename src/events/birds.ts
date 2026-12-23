import * as THREE from 'three';
import { clamp, smooth } from './climate';
import type { Field } from './field';
import type { ShapeName } from './shapes';

const pose = [0, 0, 0, 0], matrix = new THREE.Matrix4();

/** One bird in the air. `flap` in cycles, `open` 1 = wings spread and still, 0 = beating fully. */
export function bird(field: Field, shape: ShapeName, x: number, y: number, z: number, yaw: number, o: { flap: number; soar?: number; bank?: number; climb?: number; scale?: number }): void {
  const d = field.from(x, y, z);
  if (d > field.stage.limit * 1.6) return;
  const beat = Math.sin(o.flap * Math.PI * 2), strength = 1 - (o.soar ?? 0);
  pose[0] = 0.12 + beat * 0.75 * strength; pose[1] = -0.1 - 0.55 * strength * Math.cos(o.flap * Math.PI * 2) + 0.14 * (o.soar ?? 0); pose[2] = 0;
  field.stage.shape(shape, field.stage.nearer(matrix.copy(field.stage.pose(x, y + beat * -0.05 * strength, z, yaw, -(o.climb ?? 0), o.bank ?? 0, o.scale ?? 1)), 0.45), pose);
}

/** A bird on its feet. */
export function perched(field: Field, shape: ShapeName, x: number, y: number, z: number, yaw: number, scale = 1, nod = 0): void {
  if (field.from(x, y, z) > 420) return;
  pose[0] = 0; pose[1] = 0; pose[2] = 1;
  field.stage.shape(shape, field.stage.pose(x, y + 0.16 * scale, z, yaw, nod - 0.55, 0, scale), pose);
}

/** Birds on the ground or on a wreck that take off when one comes near, all together, and go away. */
export class Flock {
  private left = -1; // s since they took off
  private away = 0;
  constructor(private readonly o: { shape: ShapeName; count: number; seed: number; scale: number; spots: (k: number) => { x: number; y: number; z: number }; fear: number; speed: number; beat: number; cry: 'caw' | 'screech' | null; stand?: ShapeName; hidden?: boolean }) {}

  get gone(): boolean { return this.left > 26; }
  get flying(): boolean { return this.left >= 0; }
  fly(field: Field, x: number, z: number): void {
    if (this.left >= 0) return;
    this.left = 0;
    this.away = Math.atan2(x - field.truck.x, z - field.truck.z);
    if (this.o.cry) field.sound.play(this.o.cry, { x, y: field.height(x, z) + 2, z }, 0.9, 30);
    field.sound.play('flap', { x, y: field.height(x, z) + 1, z }, 0.7, 14, 1.4);
  }

  update(field: Field, at: { x: number; z: number }, dt: number): void {
    const { o } = this, { truck } = field, near = field.away(at.x, at.z);
    if (this.left < 0 && (near < o.fear + truck.speed * 0.9 || (field.honked < 1 && near < 120) || (field.shake > 0.3 && near < 200))) this.fly(field, at.x, at.z);
    if (this.left >= 0) this.left += dt;
    for (let k = 0; k < o.count; k++) {
      const r = (n: number) => field.roll(o.seed + k * 13, n), from = o.spots(k), t = this.left - r(1) * 0.9;
      if (t <= 0) {
        if (o.hidden) continue;
        const nod = Math.max(0, Math.sin(field.time * (0.7 + r(2)) + k * 5)) ** 6 * 0.9;
        if (o.stand) field.stage.shape(o.stand, field.stage.pose(from.x, from.y, from.z, r(3) * 6.28 + 0.3 * Math.sin(field.time * 0.3 + k), 0, 0, o.scale * (0.85 + 0.3 * r(4))));
        else perched(field, o.shape, from.x, from.y, from.z, r(3) * 6.28 + 0.5 * Math.sin(field.time * 0.4 + k), o.scale * (0.9 + 0.2 * r(4)), nod);
        continue;
      }
      // Up and away, turning together, each with its own hesitation.
      const a = this.away + (r(5) - 0.5) * 1.5 + 0.5 * Math.sin(t * 0.5 + r(6) * 3), speed = o.speed * (0.85 + 0.3 * r(7)), run = speed * (t - (1 - Math.exp(-t * 1.6)) / 1.6), y = from.y + 9 * smooth(0, 5, t) + t * (1.5 + 1.2 * r(8)) + 0.8 * Math.sin(t * 1.3 + k);
      const x = from.x + Math.sin(a) * run, z = from.z + Math.cos(a) * run;
      bird(field, o.shape, x, y, z, a + 0.25 * Math.cos(t * 0.5 + r(6) * 3), { flap: t * o.beat * (1 + 0.15 * r(9)) + r(10), soar: clamp((t - 5) / 8) * 0.5 * Math.max(0, Math.sin(t * 0.8 + k)), climb: 0.35 * smooth(6, 0, t), bank: 0.3 * Math.sin(t * 0.5 + k), scale: o.scale });
    }
    if (o.cry && this.left > 0.5 && this.left < 12 && field.roll(Math.floor(field.time * 1.6), o.seed) < 0.3) field.sound.play(o.cry, { x: at.x + Math.sin(this.away) * o.speed * this.left, y: field.height(at.x, at.z) + 12, z: at.z + Math.cos(this.away) * o.speed * this.left }, 0.5, 40, 0.9 + 0.2 * field.roll(Math.floor(field.time), 5));
  }
}
