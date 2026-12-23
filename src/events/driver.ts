import * as THREE from 'three';
import type { Lane } from '../atlas';
import { kitExtras, kitParts } from '../kit';
import { clamp, mix, smooth } from './climate';
import type { Field } from './field';

const lerp = THREE.MathUtils.lerp, limit = THREE.MathUtils.clamp;
const turnTo = (from: number, to: number, most: number) => from + limit(Math.atan2(Math.sin(to - from), Math.cos(to - from)), -most, most);

/** m, the deck of a flat wagon or truck. */
export function deckOf(name: string): number {
  let known = decks.get(name);
  if (known === undefined) {
    const heights: number[] = [];
    for (const { geometry } of kitParts(name)) { const p = geometry.attributes.position; for (let k = 0; k < p.count; k++) if (Math.abs(p.getX(k)) < 1 && p.getZ(k) < 0 && p.getZ(k) > -2.6) heights.push(p.getY(k)); }
    if (!heights.length) return 1.2;
    heights.sort((a, b) => a - b);
    decks.set(name, known = heights[Math.floor(heights.length * 0.95)]);
  }
  return known;
}
const decks = new Map<string, number>();

export interface Way { kind: 'main' | 'side'; index: number; at: number; way: number }
interface Look { name: string; trailer?: string; lights?: number; sound?: number; loud?: number; careful?: boolean }

/** Somebody driving along a road. Slows down behind the truck, waits for trains, turns back where the road ends. */
export class Driver {
  x = 0; y = 0; z = 0; yaw = 0;
  offset = 0; // m to the right of the middle
  rolled = 0;
  /** s since something hit it. */
  crashed = -1;
  readonly matrix = new THREE.Matrix4();
  readonly back = new THREE.Matrix4(); // of the trailer
  readonly box: number[];
  lane!: Lane;
  braking = false;
  private slid = 0;
  private honk = 0;
  private stuck = 0;
  private readonly owner = {};
  private readonly tail = {};

  constructor(readonly field: Field, readonly way: Way, readonly look: Look, public speed: number, private readonly key: string) {
    this.box = field.boxOf(look.name);
    const lane = field.land.follow(way.kind, way.index, way.at);
    if (lane) { this.lane = lane; this.yaw = lane.yaw + (way.way < 0 ? Math.PI : 0); this.offset = lane.width * 0.45; this.place(); }
  }

  /** A point of its path, `ahead` m further. */
  point(ahead: number, offset = this.offset): { x: number; y: number; z: number; yaw: number } | null {
    const { way, field } = this, along = way.kind === 'main' ? Math.cos(this.lane.yaw) : Math.sin(this.lane.yaw), lane = field.land.follow(way.kind, way.index, way.at + way.way * ahead * Math.abs(along));
    if (!lane) return null;
    const yaw = lane.yaw + (way.way < 0 ? Math.PI : 0);
    return { x: lane.x - Math.cos(yaw) * offset, y: lane.y, z: lane.z + Math.sin(yaw) * offset, yaw };
  }

  private place(): void {
    const p = this.point(0);
    if (p) { this.x = p.x; this.y = this.field.floor(p.x, p.z, p.y + 1); this.z = p.z; }
  }

  /** `wanted` m/s. False when the road is over. */
  update(dt: number, wanted: number, side = this.lane?.width * 0.45, hurry = 3): boolean {
    const { field, way, look } = this, { truck, time } = field;
    if (!this.lane) return false;
    if (this.crashed >= 0) return this.wrecked(dt);
    const p = this.point(0);
    if (!p) return false;
    const dx = truck.x - this.x, dz = truck.z - this.z, sin = Math.sin(this.yaw), cos = Math.cos(this.yaw), ahead = dx * sin + dz * cos, aside = -(dx * cos - dz * sin); // to the right
    const { crossing } = this.lane, further = this.point(12);
    let most = wanted * (this.lane.dirt ? 0.75 : 1), offset = side;
    if (look.careful !== false) {
      const same = truck.vx * sin + truck.vz * cos;
      if (ahead > 0 && ahead < 14 + this.speed * 1.6 && Math.abs(aside) < 2.6) {
        if (same > -2) { most = Math.min(most, Math.max(0, same + (ahead - 13) * 0.4)); this.stuck += dt; } // behind it
        else offset += aside < 0 ? 2.2 : -3.4;
        if (time - this.honk > 4.5 && this.speed > 3) { this.honk = time; field.sound.play('horn', this, 1, 90, look.sound && look.sound < 0.8 ? 0.75 : 1); }
        if (this.stuck > 3) offset = -this.lane.width * 0.5; // goes round
      } else this.stuck = Math.max(0, this.stuck - dt);
    }
    // The end of the road, a wreck across it, a train.
    const lost = crossing.kind === 'broken' && crossing.away < 105 && this.nearer();
    const blocked = field.across.some((b) => { const u = b.x - this.x, v = b.z - this.z; return u * sin + v * cos > 0 && u * sin + v * cos < 46 && Math.abs(u * cos - v * sin) < 14; });
    const train = crossing.kind === 'rail' && crossing.away > 11 && crossing.away < 44 && this.nearer() && field.trainNear(this.x, this.z);
    if (lost || blocked) { most = 0; if (this.speed < 0.6) { this.way.way = -this.way.way; this.offset = -this.offset; } }
    if (train) most = 0;
    this.braking = most < this.speed - 1;
    this.speed += limit(most - this.speed, -7 * dt, hurry * dt);
    const along = way.kind === 'main' ? Math.cos(this.lane.yaw) : Math.sin(this.lane.yaw), step = this.speed * dt;
    way.at += way.way * step * Math.abs(along);
    const lane = field.land.follow(way.kind, way.index, way.at);
    if (!lane) return false;
    this.lane = lane;
    const before = this.offset;
    this.offset = lerp(this.offset, offset, 1 - Math.exp(-dt * Math.min(1.6, 0.15 + this.speed * 0.12)));
    const drift = step > 0.001 ? Math.atan2(this.offset - before, step) : 0, target = (further ?? p).yaw - drift;
    this.yaw = turnTo(this.yaw, target, dt * (0.35 + 2.2 * clamp(1 - this.speed / 12)));
    this.rolled += step;
    this.place();
    this.settle();
    if (field.away(this.x, this.z) < 60 && (field.touching(this.matrix, this.box, 0.12) || (look.trailer && field.touching(this.back, field.boxOf(look.trailer), 0.12)))) this.hit();
    return true;
  }

  private nearer(): boolean {
    const p = this.field.land.follow(this.way.kind, this.way.index, this.way.at + this.way.way * 8);
    return !!p && p.crossing.away < this.lane.crossing.away;
  }

  private settle(): void {
    const { field, look } = this;
    field.laid(this.x, this.z, this.yaw, this.matrix, 0, this.y);
    if (!look.trailer) return;
    const at = field.boxOf(look.name)[2] + 1.9, half = field.boxOf(look.trailer)[5], hitch = { x: this.x + Math.sin(this.yaw) * at, z: this.z + Math.cos(this.yaw) * at };
    const end = this.crashed < 0 ? this.point(at - half * 1.75) : null;
    if (end) { this.bend = Math.atan2(hitch.x - end.x, hitch.z - end.z) - this.yaw; }
    const yaw = this.yaw + this.bend, x = hitch.x - Math.sin(yaw) * (half - 0.9), z = hitch.z - Math.cos(yaw) * (half - 0.9);
    field.laid(x, z, yaw, this.back, 0, field.floor(x, z, this.y + 1));
  }
  private bend = 0;

  hit(): void {
    const { field } = this, relative = Math.hypot(field.truck.vx - Math.sin(this.yaw) * this.speed, field.truck.vz - Math.cos(this.yaw) * this.speed);
    if (relative < 3.5) return;
    this.crashed = 0;
    this.slid = (field.roll(Math.round(this.x), 3) - 0.5) * 0.9;
    field.sound.play('bang', this, 1.4, 90, 0.7);
    field.shake = Math.max(field.shake, clamp(relative / 30));
  }

  /** Off it goes, then smokes. */
  private wrecked(dt: number): boolean {
    const { field } = this;
    this.crashed += dt;
    this.speed = Math.max(0, this.speed - 7.5 * dt);
    this.yaw += this.slid * dt * clamp(this.speed / 12);
    this.x += Math.sin(this.yaw) * this.speed * dt;
    this.z += Math.cos(this.yaw) * this.speed * dt;
    this.y = field.floor(this.x, this.z, this.y + 1);
    this.rolled += this.speed * dt;
    this.settle();
    const nose = { x: this.x + Math.sin(this.yaw) * this.box[5] * 0.75, y: this.y + 1.2, z: this.z + Math.cos(this.yaw) * this.box[5] * 0.75 };
    field.column(nose, { height: 42, from: 1, to: 9, count: 13, rise: 3.5, color: [0.2, 0.19, 0.18], alpha: 0.7 * smooth(400, 200, this.crashed), age: this.crashed, seed: 3 });
    return true;
  }

  draw(lights = this.look.lights ?? 1): void {
    const { field, look } = this, d = field.away(this.x, this.z), wounded = this.crashed >= 0;
    const on = wounded ? (this.crashed % 0.7 < 0.35 ? 0.4 : 0) * smooth(60, 30, this.crashed) : lights * Math.max(field.night, field.weather.gloom, 0.25);
    field.car(look.name, this.matrix, { roll: this.rolled, lights: on, braking: this.braking });
    if (look.trailer) { field.car(look.trailer, this.back, { roll: this.rolled }); if (d < 120) field.solid(this.tail, this.back, field.boxOf(look.trailer), true); }
    if (d < 120) field.solid(this.owner, this.matrix, this.box, true);
    if (!wounded) field.sound.loop(this.key, 'engine', { x: this.x, y: this.y + 1, z: this.z }, (look.loud ?? 0.8) * (0.55 + this.speed / 45), 55, (look.sound ?? 1) * (0.55 + this.speed / 38));
    else if (this.speed > 1) field.sound.loop(this.key, 'slide', this, 1, 60);
    if (!this.lane) return;
    const surface = field.away(this.x, this.z) < 1500 ? (this.lane.dirt || Math.abs(this.offset) > this.lane.width || wounded ? 1 : 0.16) : 0;
    if (surface) field.trail((back) => (wounded ? { x: this.x - Math.sin(this.yaw) * this.speed * back, y: this.y, z: this.z - Math.cos(this.yaw) * this.speed * back } : this.point(this.box[2] - this.speed * back)), this.speed, surface, this.box[5] > 3 ? 1.5 : 1);
  }
}

/** Somebody who drives where there is no road, and leaves the ground on the crests. */
export class Rover {
  y: number; vy = 0; rolled = 0; grounded = true; crashed = -1; steer = 0;
  readonly matrix = new THREE.Matrix4();
  readonly box: number[];
  private readonly past: { x: number; y: number; z: number; t: number }[] = [];
  private readonly owner = {};
  private pitch = 0; private lean = 0;
  constructor(readonly field: Field, readonly name: string, public x: number, public z: number, public yaw: number, public speed: number, private readonly key: string, private readonly o: { sound?: number; springs?: number; gravity?: number } = {}) {
    this.y = field.floor(x, z, field.height(x, z) + 2);
    this.box = field.boxOf(name);
  }

  update(dt: number, wanted: number, heading: number, hurry = 5): void {
    const { field } = this;
    if (this.crashed >= 0) { this.crashed += dt; wanted = 0; heading = this.yaw; hurry = 9; }
    const slope = (d: number) => (field.height(this.x + Math.sin(this.yaw) * d, this.z + Math.cos(this.yaw) * d) - field.height(this.x, this.z)) / d;
    const steep = slope(9);
    if (steep > 0.62) heading = this.yaw + 1.3 * (field.roll(Math.round(this.rolled / 60), 5) < 0.5 ? 1 : -1); // too steep: round it
    if (this.grounded) {
      this.speed += limit(wanted * (1 - 0.7 * Math.max(0, steep)) - this.speed, -hurry * dt, hurry * dt);
      const turned = turnTo(this.yaw, heading, dt * Math.min(1.1, 0.25 + 9 / Math.max(6, this.speed)));
      this.steer = lerp(this.steer, limit((turned - this.yaw) / Math.max(dt, 0.004), -1, 1) * 0.4, 1 - Math.exp(-dt * 6));
      this.yaw = turned;
    }
    const step = this.speed * dt, before = this.y;
    this.x += Math.sin(this.yaw) * step;
    this.z += Math.cos(this.yaw) * step;
    this.rolled += step;
    const ground = field.floor(this.x, this.z, this.y + 1);
    this.vy -= 13 * dt;
    this.y += this.vy * dt;
    if (this.y <= ground + 0.02) {
      if (!this.grounded && this.vy < -4) { field.sound.play('bang', this, 0.5, 40, 1.4); this.landed = field.time; }
      this.grounded = true;
      this.vy = limit((ground - before) / Math.max(dt, 0.004), -14, 9);
      this.y = ground;
    } else this.grounded = this.y < ground + 0.12;
    const ahead = field.height(this.x + Math.sin(this.yaw) * 1.6, this.z + Math.cos(this.yaw) * 1.6), behind = field.height(this.x - Math.sin(this.yaw) * 1.6, this.z - Math.cos(this.yaw) * 1.6);
    const left = field.height(this.x + Math.cos(this.yaw), this.z - Math.sin(this.yaw)), right = field.height(this.x - Math.cos(this.yaw), this.z + Math.sin(this.yaw)), k = 1 - Math.exp(-dt * 9);
    this.pitch = lerp(this.pitch, this.grounded ? Math.atan2(behind - ahead, 3.2) : Math.atan2(-this.vy, this.speed + 4) * 0.7, k);
    this.lean = lerp(this.lean, this.grounded ? Math.atan2(left - right, 2) + (this.o.springs ?? 0) * this.steer * -this.speed * 0.05 : this.lean * 0.9, k);
    this.matrix.copy(field.stage.pose(this.x, this.y, this.z, this.yaw, this.pitch, this.lean));
    const last = this.past[0];
    if (!last || field.time - last.t > 0.2) { this.past.unshift({ x: this.x, y: this.y, z: this.z, t: field.time }); if (this.past.length > 34) this.past.pop(); }
    if (this.crashed < 0 && field.away(this.x, this.z) < 40 && field.touching(this.matrix, this.box, 0.1) && Math.hypot(field.truck.vx - Math.sin(this.yaw) * this.speed, field.truck.vz - Math.cos(this.yaw) * this.speed) > 4) {
      this.crashed = 0;
      field.sound.play('bang', this, 1.2, 80, 0.9);
    }
  }
  private landed = -100;

  private readonly where = (back: number) => {
    const { past, field } = this, wanted = field.time - back;
    for (let k = 0; k < past.length; k++) if (past[k].t <= wanted) {
      const a = past[k], b = past[k - 1] ?? { x: this.x, y: this.y, z: this.z, t: field.time }, u = clamp((wanted - a.t) / Math.max(0.01, b.t - a.t));
      return { x: mix(a.x, b.x, u), y: mix(a.y, b.y, u), z: mix(a.z, b.z, u) };
    }
    return null;
  };

  draw(dust = 1, lights = 1): void {
    const { field } = this, d = field.away(this.x, this.z), wheels = kitExtras(this.name).wheels?.length;
    if (wheels) field.car(this.name, this.matrix, { roll: this.rolled, steer: this.steer, lights: this.crashed < 0 ? lights * Math.max(field.night, 0.2) : 0 });
    else { field.stage.put(this.name, this.matrix); if (lights && this.crashed < 0) field.lamps(this.name, this.matrix, lights * Math.max(field.night, 0.35)); }
    if (d < 110) field.solid(this.owner, this.matrix, this.box, true);
    field.trail(this.where, this.speed, dust * (this.grounded ? 1 : 0.6), 1.15);
    field.cloud(this, field.time - this.landed, { size: 4, life: 2.6, count: 8 });
    if (this.crashed < 0) field.sound.loop(this.key, 'engine', { x: this.x, y: this.y + 1, z: this.z }, 0.85 * (0.5 + this.speed / 40), 60, (this.o.sound ?? 1.2) * (0.6 + this.speed / 34) * (this.grounded ? 1 : 1.25));
    else field.column({ x: this.x, y: this.y + 0.9, z: this.z }, { height: 30, from: 0.8, to: 7, count: 11, rise: 3, color: [0.2, 0.19, 0.18], alpha: 0.6 * smooth(300, 150, this.crashed), age: this.crashed });
  }
}
