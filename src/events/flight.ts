import * as THREE from 'three';
import type { WorldSound } from '../audio/world';
import { kitExtras } from '../kit';
import type { Field, Rgb } from './field';
import { LIGHT, SMOKE } from './field';

type Point = { x: number; y: number; z: number };
export type Path = (t: number) => Point;
const SOUND = 340; // m/s
const SHARE = 0.32; // what flies high is drawn at a third of the sight, hardly hazed

/** Something that follows a path known in advance: where it is, where it was, and what is heard of it. */
export class Flight {
  readonly matrix = new THREE.Matrix4();
  private readonly shown = new THREE.Matrix4();
  private readonly part = new THREE.Matrix4();
  constructor(private readonly field: Field, readonly path: Path, private readonly wings = 0.9) {}

  /** The matrix at a moment: nose along the path, banked in the turns. */
  at(t: number, extra: { pitch?: number; roll?: number } = {}): THREE.Matrix4 {
    const a = this.path(t - 0.25), p = this.path(t), b = this.path(t + 0.25), dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, flat = Math.hypot(dx, dz) || 1;
    this.field.focus.set(p.x, p.y, p.z);
    const yaw = Math.atan2(dx, dz), before = Math.atan2(p.x - a.x, p.z - a.z), after = Math.atan2(b.x - p.x, b.z - p.z);
    const turn = Math.atan2(Math.sin(after - before), Math.cos(after - before)) / 0.25;
    return this.matrix.copy(this.field.stage.pose(p.x, p.y, p.z, yaw, -Math.atan2(dy, flat) + (extra.pitch ?? 0), THREE.MathUtils.clamp(-turn * (flat / 0.5) * 0.1 * this.wings, -1, 1) + (extra.roll ?? 0)));
  }

  draw(name: string, matrix = this.matrix): void {
    this.field.stage.put(name, this.field.stage.nearer(this.shown.copy(matrix), SHARE));
  }
  shape(name: Parameters<Field['stage']['shape']>[0], matrix = this.matrix): void {
    this.field.stage.shape(name, this.field.stage.nearer(this.shown.copy(matrix), SHARE));
  }
  /** The rotors of a helicopter, `turn` in radians. */
  rotors(name: 'helicopter' | 'chinook', turn: number): void {
    const joints = name === 'chinook' ? [['front', 'y', 1], ['back', 'y', -1]] as const : [['rotor', 'y', 1], ['tail', 'x', 3]] as const, extras = kitExtras(name) as Record<string, number[]>;
    for (const [joint, axis, way] of joints) {
      const spot = extras[joint];
      if (!spot) continue;
      const own = axis === 'y' ? this.part.makeRotationY(turn * way) : this.part.makeRotationX(turn * way);
      own.setPosition(spot[0], spot[1], spot[2]).premultiply(this.matrix);
      this.draw(`${name}_${joint}`, own);
    }
  }

  /** What reaches the ear now left some time ago: a jet is heard behind itself. */
  heard(t: number, name: WorldSound, level: number, half: number, key: string): void {
    const { eye, sound } = this.field;
    let then = t;
    for (let k = 0; k < 7; k++) { const p = this.path(then); then = t - Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z) / SOUND; }
    const p = this.path(then), q = this.path(then - 0.1), near = Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z), closing = (Math.hypot(q.x - eye.x, q.y - eye.y, q.z - eye.z) - near) / 0.1;
    if (then > 0) sound.loop(key, name, p, level, half, THREE.MathUtils.clamp(1 / (1 - Math.min(closing, 200) / SOUND), 0.6, 1.8));
  }

  /** What it leaves behind: vapour, smoke, fire. `length` s of path. */
  wake(t: number, o: { length: number; count: number; from: number; to: number; color: Rgb; alpha: number; offset?: [number, number, number]; glow?: number; drift?: number; clear?: number }): void {
    const { field } = this, step = o.length / o.count, phase = t % step;
    for (let k = 0; k < o.count; k++) {
      const back = k * step + phase, u = back / o.length;
      if (back > t) return;
      const p = this.path(t - back), size = o.from + (o.to - o.from) * u ** 0.7, key = Math.round((t - back) / step), r = field.roll(key, 5) - 0.5, drift = (o.drift ?? 1) * back;
      const x = p.x + field.weather.direction.x * drift, z = p.z + field.weather.direction.y * drift, y = p.y + (o.offset?.[1] ?? 0) + r * size * 0.3;
      field.puffs.add(x, y, z, { look: key % 3 ? 'smoke' : 'dust', size, spin: key * 2.4, color: o.color, alpha: o.alpha * (1 - u) ** 1.2 * Math.min(1, back / step), haze: field.haze(field.from(x, y, z), o.clear ?? 9000), glow: 0 });
    }
  }

  /** Red, green and white, as on every aircraft. */
  lamps(t: number, wide: number, long: number, strength: number): void {
    if (strength <= 0.02) return;
    const { field } = this, v = new THREE.Vector3(), put = (x: number, y: number, z: number, color: Rgb, k: number, size = 1) => { v.set(x, y, z).applyMatrix4(this.matrix); field.lamp(v, color, k * strength, size); };
    put(wide, 1, 0, LIGHT.red, 0.8, 0.8); put(-wide, 1, 0, LIGHT.green, 0.8, 0.8);
    if (t % 1.1 < 0.09) put(0, 2, -long, LIGHT.white, 1, 2.4);
    if ((t + 0.5) % 1.4 < 0.12) put(0, 0, 0, LIGHT.red, 1, 2);
  }
}
export { SMOKE };
