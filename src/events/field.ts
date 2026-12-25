import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import type { WorldAudio } from '../audio/world';
import type { Debris, Loose } from '../debris';
import { dustColor } from '../ground';
import { kitExtras } from '../kit';
import { release } from '../kit-debris';
import type { Terrain } from '../terrain';
import type { Vehicle } from '../vehicle';
import type { Zombies } from '../zombies';
import { random } from '../noise';
import type { Air } from './air';
import { clamp, mix, smooth } from './climate';
import type { Land } from './land';
import type { Litter } from './litter';
import type { Puffs } from './puffs';
import type { SiteLife } from './site-life';
import type { Stage } from './stage';
import type { Weather } from './weather';

type Point = { x: number; y: number; z: number };
export type Rgb = readonly [number, number, number];
const MOST_BODIES = 24; // things thrown by the events, at once
const SOLID = 130; // m, big things block the truck within
const UP = new THREE.Vector3(0, 1, 0);

export const SMOKE = { black: [0.035, 0.032, 0.03], grey: [0.2, 0.19, 0.18], pale: [0.55, 0.53, 0.5], white: [0.85, 0.86, 0.88] } as const satisfies Record<string, Rgb>;
export const LIGHT = { fire: [2.7, 0.95, 0.2], ember: [1.5, 0.27, 0.03], head: [2.4, 2.2, 1.75], tail: [1.6, 0.07, 0.04], lamp: [2.2, 1.6, 0.8], red: [2.4, 0.12, 0.06], white: [2.2, 2.4, 2.8], green: [0.2, 2, 0.6], flare: [3.4, 0.5, 0.35] } as const satisfies Record<string, Rgb>;

/**
 * What glare adds to the size of a lamp seen from d metres. It grows, then hardly: far away a lamp is a point,
 * with just enough left to cover a few pixels. In proportion to the distance, lamps on the horizon were as big as near ones.
 */
export const spread = (d: number): number => (0.9 * d) / (d + 90) + 0.0042 * d;
/** Less light gets here from far away. */
const dim = (d: number): number => 1 - 0.5 * smooth(80, 900, d);

/** Whoever is pushed by the wind, the water and the blasts: a vehicle, or Pete. */
export interface Subject {
  mass(): number;
  linvel(): { x: number; y: number; z: number };
  applyImpulse(impulse: { x: number; y: number; z: number }, wake: boolean): void;
}

/** The player out of his vehicle. */
export interface Walker {
  readonly position: THREE.Vector3; // his feet
  readonly velocity: THREE.Vector3;
  readonly heading: number;
  readonly view: number; // rad, where the camera looks
  readonly subject: Subject;
}
const PETE = new THREE.Box3(new THREE.Vector3(-0.32, -0.7, -0.32), new THREE.Vector3(0.32, 0.72, 0.32)); // around his middle

export interface Drive { roll?: number; steer?: number; lights?: number; braking?: boolean; bounce?: number }

/** Everything an event may use: the ground, the truck, things to show, sounds, bodies, weather. */
export class Field {
  time = 0;
  dt = 0;
  hour = 12;
  night = 0;
  readonly eye = new THREE.Vector3();
  readonly truck = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, speed: 0, heading: 0, half: new THREE.Vector3(1, 0.8, 2.6), turn: new THREE.Quaternion() };
  vehicle!: Vehicle;
  /** Set when the player is on foot: `truck` above is him then. */
  walker: Walker | null = null;
  get subject(): Subject { return this.walker?.subject ?? this.vehicle.chassis; }
  get extent(): THREE.Box3 { return this.walker ? PETE : this.vehicle.extent; }

  /** Where the player is, at the start of each image. */
  locate(vehicle: Vehicle, walker: Walker | null): void {
    this.vehicle = vehicle;
    this.walker = walker;
    const { truck } = this;
    if (walker) {
      const { position: { x, y, z }, velocity: v, heading } = walker;
      Object.assign(truck, { x, y: y - PETE.min.y, z, vx: v.x, vy: v.y, vz: v.z, speed: Math.hypot(v.x, v.z), heading });
      truck.half.copy(PETE.max);
      truck.turn.setFromAxisAngle(UP, heading);
      return;
    }
    const { x, y, z } = vehicle.body.position, v = vehicle.chassis.linvel();
    Object.assign(truck, { x, y, z, vx: v.x, vy: v.y, vz: v.z, speed: Math.hypot(v.x, v.z), heading: vehicle.drawnHeading });
    truck.half.copy(vehicle.collider.halfExtents()!);
    truck.turn.copy(vehicle.body.quaternion);
  }
  air!: Air;
  litter: Litter | null = null;
  land!: Land;
  places!: SiteLife;
  /** What flies, for the pictures of tools/check-events.mjs. */
  readonly focus = new THREE.Vector3();
  /** What lies across the roads, for those who drive: said again at each image. */
  blocks: { x: number; z: number }[] = [];
  across: { x: number; z: number }[] = [];
  /** Trains on the move by row of the railway, and rows where nothing passes any more. */
  readonly trains = new Map<number, { front: number; back: number; dir: number; time: number }>();
  readonly blockedRows = new Set<number>();
  honked = 0; // s since the horn, large when long ago
  readonly loose: { thing: Loose; name: string; age: number }[] = [];
  private readonly solids = new Map<object, { collider: RAPIER.Collider; seen: boolean; moving: RAPIER.RigidBody | null }>();
  private readonly matrix = new THREE.Matrix4();
  private readonly turn = new THREE.Quaternion();
  private readonly euler = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly spot = new THREE.Vector3();
  private readonly one = new THREE.Vector3(1, 1, 1);
  private readonly tint = new THREE.Color();
  private readonly wheels = new Map<string, { offsets: THREE.Matrix4[]; radius: number }>();
  /** Called when something is destroyed or begins: chains of events. */
  spawn: (type: string, spot: { x: number; y?: number; z: number; yaw?: number }, delay?: number, data?: Record<string, number>) => string = () => '';
  /** Shakes the view: strength 0..1. */
  shake = 0;

  constructor(
    readonly scene: THREE.Scene, readonly world: RAPIER.World, readonly terrain: Terrain, readonly stage: Stage, readonly puffs: Puffs,
    readonly sound: WorldAudio, readonly weather: Weather, readonly debris: Debris, readonly zombies: Zombies,
  ) {}

  get seed(): number { return this.terrain.generator.seed; }
  get atlas() { return this.terrain.generator.atlas; }
  roll(seed: number, n: number): number { return random(seed & 0xffff, n, seed >>> 16); }
  height(x: number, z: number): number { return this.terrain.height(x, z); }
  /** For matrices made and forgotten in one image. */
  readonly poolAt = new THREE.Matrix4();
  readonly poolSize = new THREE.Vector3();
  /** Water thrown by the wheels. Set with the fauna, which has the lakes. */
  splash: () => void = () => {};
  /** A call on the radio, `clarity` 0..1: asked at each image. */
  radio: (name: string, clarity: number) => void = () => {};
  /** The road when there is one above the ground, as on a bridge. */
  floor(x: number, z: number, y: number): number {
    const ground = this.terrain.height(x, z), deck = this.terrain.deck(x, z, y + 1);
    return deck === undefined ? ground : Math.max(ground, deck);
  }
  steep(x: number, z: number, d = 6): number {
    return Math.hypot(this.height(x + d, z) - this.height(x - d, z), this.height(x, z + d) - this.height(x, z - d)) / (2 * d);
  }
  away(x: number, z: number): number { return Math.hypot(x - this.truck.x, z - this.truck.z); }
  /** m from the eye, height included. */
  from(x: number, y: number, z: number): number { return Math.hypot(x - this.eye.x, y - this.eye.y, z - this.eye.z); }

  /** Colour of the dust of a place, before the light. */
  dust(x: number, z: number, target = this.tint): THREE.Color {
    return dustColor(this.terrain.surface(x, z), target);
  }

  /** Haze over what can be seen from far beyond the drawn ground: tall smoke, storms, planes. */
  haze(d: number, clear = 5200): number {
    const { near, far } = this.scene.fog as THREE.Fog, here = smooth(near, far, d);
    const veil = 1 - this.weather.sight;
    return Math.min(1, Math.max(Math.min(here, 0.12 + 0.75 * (1 - Math.exp(-d / clear))), here * veil));
  }

  boxOf(name: string): number[] { return kitExtras(name).box; }

  // ------------------------------------------------------------- vehicles

  private wheelsOf(name: string) {
    let known = this.wheels.get(name);
    if (!known) {
      const { wheels = [] } = kitExtras(name); // their model is around its own centre, seen from the left
      const offsets = wheels.filter((w) => w[3] > 0.2).map(([x, y, z]) => {
        const flip = x < 0 ? Math.PI : 0;
        return new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(flip));
      });
      known = { offsets, radius: wheels.find((w) => w[3] > 0.2)?.[3] ?? 0.5 };
      this.wheels.set(name, known);
    }
    return known;
  }

  /** A vehicle on its wheels. `roll`: m driven, `lights` 0..1. Returns where it stands. */
  car(name: string, matrix: THREE.Matrix4, { roll = 0, steer = 0, lights = 0, braking = false }: Drive = {}): void {
    const body = this.carBody.copy(matrix);
    this.stage.put(name, body);
    const { offsets, radius } = this.wheelsOf(name), d = this.spot.setFromMatrixPosition(body).distanceTo(this.eye);
    if (d < this.stage.limit) {
      const spin = this.wheelSpin.makeRotationX(roll / radius), back = this.wheelBack.makeRotationX(-roll / radius);
      for (const offset of offsets) {
        const mirrored = offset.elements[0] < 0;
        this.wheelAt.multiplyMatrices(body, offset);
        if (steer && offset.elements[14] > 1) this.wheelAt.multiply(this.wheelSteer.makeRotationY(steer));
        this.stage.put(`${name}_wheel`, this.wheelAt.multiply(mirrored ? back : spin));
      }
    }
    if (lights > 0.02) this.lamps(name, body, lights, braking);
  }
  private readonly carBody = new THREE.Matrix4();
  private readonly wheelAt = new THREE.Matrix4();
  private readonly wheelSpin = new THREE.Matrix4();
  private readonly wheelBack = new THREE.Matrix4();
  private readonly wheelSteer = new THREE.Matrix4();

  /** Head and tail lamps: halos and rays, no real light. */
  lamps(name: string, body: THREE.Matrix4, strength: number, braking = false): void {
    const { box: [x0, , z0, x1, y1, z1] } = kitExtras(name), y = Math.min(1.05, y1 * 0.36), wide = (x1 - x0) * 0.33;
    const forward = this.spot.set(0, 0, 1).transformDirection(body), fx = forward.x, fy = forward.y, fz = forward.z;
    for (const side of [-1, 1]) {
      const p = this.lampAt.set(side * wide, y, z1 - 0.12).applyMatrix4(body), d = p.distanceTo(this.eye);
      if (d > 4500) return;
      const facing = ((this.eye.x - p.x) * fx + (this.eye.y - p.y) * fy + (this.eye.z - p.z) * fz) / Math.max(1, d);
      const haze = this.haze(d, 7000);
      if (facing > -0.1) {
        const glare = 0.85 * strength * dim(d) * (0.25 + 0.75 * clamp(facing) ** 2);
        this.puffs.add(p.x + fx * 0.2, p.y, p.z + fz * 0.2, { look: 'halo', size: 0.45 + spread(d) * (0.4 + 0.6 * clamp(facing)), color: LIGHT.head, alpha: glare, glow: 1, haze });
        if (facing > 0.6 && d < 500) this.puffs.add(p.x + fx * 0.3, p.y, p.z + fz * 0.3, { look: 'star', size: 0.6 + 1.6 * spread(d), color: LIGHT.head, alpha: 0.4 * glare * smooth(500, 120, d), glow: 1, haze, spin: 0.2 });
      }
      if (d < 500) {
        const reach = 15;
        this.puffs.beam(p, { x: p.x + fx * reach, y: p.y + fy * reach - 0.75, z: p.z + fz * reach }, { look: 'beam', size: 1.1, color: LIGHT.head, alpha: strength * (0.055 + 0.25 * this.weather.sand + 0.3 * this.weather.storm), glow: 1 });
        const gx = p.x + fx * 9, gz = p.z + fz * 9;
        this.puffs.beam({ x: gx - fx * 6, y: this.height(gx - fx * 6, gz - fz * 6) + 0.12, z: gz - fz * 6 }, { x: gx + fx * 11, y: this.height(gx + fx * 11, gz + fz * 11) + 0.15, z: gz + fz * 11 }, { look: 'halo', size: 2.6, color: LIGHT.head, alpha: 0.12 * strength, glow: 1 });
      }
      const q = this.lampAt.set(side * wide, y, z0 + 0.1).applyMatrix4(body);
      if (facing < 0.25) this.puffs.add(q.x - fx * 0.15, q.y, q.z - fz * 0.15, { look: 'halo', size: (0.3 + 0.6 * spread(d)) * (braking ? 1.8 : 1), color: LIGHT.tail, alpha: strength * (braking ? 1 : 0.7), glow: 1, haze });
    }
  }
  private readonly lampAt = new THREE.Vector3();

  // ------------------------------------------------------------- smoke, fire, dust, light

  /** A column that rises and leans with the wind. `age`: s since it began, so that it grows from the ground. */
  column(at: Point, o: { height: number; from: number; to: number; count: number; rise?: number; color: Rgb | THREE.Color; alpha: number; seed?: number; lean?: number; look?: 'smoke' | 'dust' | 'wisp'; age?: number; fire?: number; ends?: number; lit?: boolean }): void {
    const { puffs, weather, time } = this, d = this.from(at.x, at.y, at.z);
    if (d > 9000 || o.alpha <= 0.01) return;
    const rise = o.rise ?? 6, seed = o.seed ?? 0, count = Math.max(4, Math.round(o.count * (d > 1500 ? 0.75 : 1))), haze = this.haze(d);
    const lean = (o.lean ?? 0.4) * (0.5 + 0.5 * weather.wind), { x: wx, y: wz } = weather.direction;
    for (let i = 0; i < count; i++) {
      const turn = (time * rise) / o.height + i / count, u = turn % 1, lap = Math.floor(turn);
      const born = o.age === undefined ? 1e6 : o.age - (u * o.height) / rise;
      if (born < 0 || (o.ends !== undefined && (o.age ?? 0) - (u * o.height) / rise > o.ends)) continue;
      const r1 = random(i, lap, 7 + seed), r2 = random(i, lap, 91 + seed), h = u ** 1.4 * o.height, size = mix(o.from, o.to, u ** 0.9);
      const drift = lean * h ** 1.12 * (0.6 + 0.4 * u), swirl = size * 0.42;
      const x = at.x + wx * drift + (r1 - 0.5) * swirl * 2, z = at.z + wz * drift + (r2 - 0.5) * swirl * 2, y = at.y + h + size * 0.25;
      const alpha = o.alpha * smooth(0, 0.05, u) * (1 - u) ** 0.9;
      const glow = o.fire ? o.fire * Math.max(0, 1 - u * 9) ** 2 : 0;
      let color: Rgb | THREE.Color = o.color;
      if (glow > 0.02) {
        const [cr, cg, cb] = color instanceof THREE.Color ? [color.r, color.g, color.b] : color;
        color = [cr + 0.95 * glow, cg + 0.3 * glow, cb + 0.05 * glow];
      }
      puffs.add(x, y, z, { look: o.look ?? (i % 3 ? 'smoke' : 'dust'), size, spin: r1 * 6.28 + time * 0.12 * (r2 - 0.5), color, alpha, haze });
    }
  }

  /** Flames on the ground or on a wreck, with their light. `size`: m across. */
  fire(at: Point, size: number, strength = 1, key = ''): void {
    const { puffs, time } = this, d = this.from(at.x, at.y, at.z);
    if (strength <= 0.02 || d > 8000) return;
    const haze = this.haze(d, 9000), count = d < 90 ? 11 : d < 400 ? 6 : 3;
    for (let i = 0; i < count; i++) {
      const turn = time * (0.9 + 0.5 * random(i, 1, 5)) + i * 0.37, u = turn % 1, lap = Math.floor(turn), r1 = random(i, lap, 17), r2 = random(i, lap, 23);
      const high = size * (0.35 + 1.15 * u) * strength, s = size * (0.42 - 0.2 * u) * (0.6 + 0.6 * r2) * strength ** 0.5;
      puffs.add(at.x + (r1 - 0.5) * size * 0.75, at.y + high * 0.75, at.z + (r2 - 0.5) * size * 0.75,
        { look: 'flame', size: s * 1.5, spin: (r1 - 0.5) * 0.7, color: [2.6 - 1.2 * u, 1.05 - 0.8 * u, 0.2 - 0.18 * u], alpha: smooth(0, 0.15, u) * (1 - u) ** 0.8 * strength, glow: 0.3, haze });
    }
    const flicker = 0.8 + 0.2 * Math.sin(time * 17 + at.x) * Math.sin(time * 11.3);
    puffs.add(at.x, at.y + size * 0.6, at.z, { look: 'halo', size: size * (2.2 + 3 * this.night) + 1.5 * spread(d) * this.night, color: LIGHT.ember, alpha: 0.16 * strength * flicker * (0.4 + this.night), glow: 1, haze });
    if (d < 350) {
      if (random(Math.floor(time * 6), 3, 9) < 0.7) for (let i = 0; i < 4; i++) {
        const u = (time * 0.45 + i * 0.25) % 1, r = random(i, Math.floor(time * 0.45 + i * 0.25), 31);
        puffs.add(at.x + (r - 0.5) * size + this.weather.direction.x * u * 3, at.y + size * (0.8 + 2.4 * u), at.z + (random(i, 2, Math.floor(r * 99)) - 0.5) * size, { look: 'halo', size: 0.09, color: LIGHT.fire, alpha: 1 - u, glow: 1 });
      }
      this.sound.loop(`fire ${key || `${Math.round(at.x)},${Math.round(at.z)}`}`, 'fire', at, 0.5 * Math.min(1.6, size / 2.5) * strength, 16 + size * 4);
    }
  }

  /** Dust thrown all around, once. */
  cloud(at: Point, age: number, o: { size: number; life: number; count?: number; color?: Rgb | THREE.Color; alpha?: number; rise?: number; seed?: number }): void {
    if (age < 0 || age > o.life) return;
    const u = age / o.life, d = this.from(at.x, at.y, at.z), haze = this.haze(d), count = o.count ?? 14, seed = o.seed ?? 1;
    const color = o.color ?? this.dust(at.x, at.z).clone(), out = 1 - Math.exp(-u * 5);
    for (let i = 0; i < count; i++) {
      const a = random(i, seed, 3) * 6.283, r = Math.sqrt(random(i, seed, 5)), s = o.size * (0.25 + 0.55 * out) * (0.7 + 0.6 * random(i, seed, 8));
      const drift = age * this.weather.gust * 1.1;
      const x = at.x + Math.sin(a) * r * o.size * out + this.weather.direction.x * drift, z = at.z + Math.cos(a) * r * o.size * out + this.weather.direction.y * drift;
      const y = at.y + s * 0.35 + (o.rise ?? 0.6) * o.size * random(i, seed, 11) * out;
      this.puffs.add(x, y, z, { look: i % 2 ? 'dust' : 'smoke', size: s, spin: a + age * 0.15 * (r - 0.5), color, alpha: (o.alpha ?? 0.7) * smooth(0, 0.04, u) * (1 - u) ** 1.4, haze, ground: at.y - 0.3 });
    }
  }

  /** The trail of what drives on sand, computed from where it was. */
  trail(where: (back: number) => Point | null, speed: number, strength: number, size = 1): void {
    if (speed < 3 || strength < 0.03) return;
    const life = 3.4 + size, count = 13, step = life / count, phase = this.time % step;
    const color = this.trailColor;
    let first = true;
    for (let i = 0; i < count; i++) {
      const back = i * step + phase, p = where(back);
      if (!p) return;
      if (first) { this.dust(p.x, p.z, color); first = false; }
      const u = back / life, key = Math.round((this.time - back) / step), r = random(key, 3, 5) - 0.5, s = size * (0.7 + 4.2 * u ** 0.7);
      const d = this.from(p.x, p.y, p.z);
      this.puffs.add(p.x + r * size * 1.2 + this.weather.direction.x * back * 0.9 * this.weather.gust, p.y + s * 0.42, p.z + r * size + this.weather.direction.y * back * 0.9 * this.weather.gust,
        { look: key % 2 ? 'dust' : 'smoke', size: s, spin: key * 1.7, color, alpha: Math.min(0.85, strength * Math.min(1, speed / 16)) * smooth(0, 0.05, u) * (1 - u) ** 1.3 * 0.75, haze: this.haze(d), ground: p.y - 0.4 });
    }
  }
  private readonly trailColor = new THREE.Color();

  /** A lamp seen from far: halo, and a star when bright. `reach`: m of light on the ground around. */
  lamp(at: Point, color: Rgb, strength: number, size = 1, reach = 0): void {
    strength *= 0.4 + 0.6 * Math.max(this.night, this.weather.gloom); // pale in full sun
    if (strength <= 0.01) return;
    const d = this.from(at.x, at.y, at.z), haze = this.haze(d, 8000);
    this.puffs.add(at.x, at.y, at.z, { look: 'halo', size: size * (0.9 + 0.4 * this.night) + spread(d) * Math.min(size, 2), color, alpha: Math.min(1, strength) * dim(d), glow: 1, haze });
    if (strength > 0.4 && size > 0.9 && this.night > 0.3 && d < 500) this.puffs.add(at.x, at.y, at.z, { look: 'star', size: size * 0.7 + spread(d) * Math.min(size, 2), color, alpha: 0.3 * Math.min(1, strength) * smooth(500, 120, d), glow: 1, haze });
    if (reach && d < 450) this.puffs.add(at.x, this.height(at.x, at.z) + 0.4, at.z, { look: 'halo', size: reach, color, alpha: 0.13 * strength, glow: 1 });
  }

  /** A blast: flash, ball of fire, smoke, dust. Pure function of its age, sound and shock included at the right moment. */
  blast(at: Point, age: number, dt: number, size = 6, seed = 3): void {
    if (age < 0 || age > 14) return;
    if (age - dt <= 0) {
      this.sound.play('blast', at, 1.6, 90 + size * 22, 1.1 - Math.min(0.4, size / 60));
      const d = this.away(at.x, at.z);
      this.shake = Math.max(this.shake, clamp(1.1 - d / (size * 14)));
      if (d < size * 2.5) this.push(at, size * 0.9);
    }
    const d = this.from(at.x, at.y, at.z), haze = this.haze(d, 9000);
    if (age < 0.5) this.puffs.add(at.x, at.y + size * 0.4, at.z, { look: 'halo', size: size * (5 + 12 * age) + d * 0.02, color: LIGHT.fire, alpha: (1 - age * 2) * 0.9, glow: 1, haze });
    for (let i = 0; i < 16; i++) {
      const a = random(i, seed, 1) * 6.283, e = random(i, seed, 2), out = (1 - Math.exp(-age * 3.2)) * size * (0.35 + 0.65 * e), u = age / (1 + 0.8 * e);
      const x = at.x + Math.sin(a) * out, z = at.z + Math.cos(a) * out, y = at.y + size * 0.3 + out * random(i, seed, 4) * 1.2 + age * 2.2;
      const s = size * (0.35 + 0.4 * e) * (0.5 + 0.8 * (1 - Math.exp(-age * 4)));
      if (u < 1) this.puffs.add(x, y, z, { look: 'smoke', size: s, spin: a + age, color: [LIGHT.fire[0] * (1.2 - u), LIGHT.fire[1] * (1.1 - u) ** 2, LIGHT.fire[2] * (1 - u) ** 3], alpha: (1 - u) * 0.95, glow: 0.6, haze });
      this.puffs.add(x, y + age * 1.6, z, { look: 'smoke', size: s * 1.35, spin: a - age * 0.2, color: SMOKE.black, alpha: smooth(0.15, 0.9, age) * Math.max(0, 1 - age / 14) ** 1.6 * 0.85, haze });
    }
    this.cloud(at, age, { size: size * 2.4, life: 7, seed, count: 12, rise: 0.12, alpha: 0.5 });
  }

  // ------------------------------------------------------------- bodies

  /** Throws the truck and the loose things away from a point. */
  push(at: Point, strength: number): void {
    const { subject, truck } = this, dx = truck.x - at.x, dz = truck.z - at.z, d = Math.max(2, Math.hypot(dx, dz)), kick = subject.mass() * Math.min(5, strength * 3 / d);
    subject.applyImpulse({ x: (dx / d) * kick, y: kick * 0.7, z: (dz / d) * kick }, true);
    for (const { thing } of this.loose) {
      const q = thing.body.translation(), x = q.x - at.x, z = q.z - at.z, e = Math.max(1, Math.hypot(x, z)), k = thing.body.mass() * Math.min(14, strength * 9 / e);
      if (e < strength * 6) thing.body.applyImpulse({ x: (x / e) * k, y: k * 0.8, z: (z / e) * k }, true);
    }
  }

  /** A real body for a thing of the kit, within the budget: the oldest far away gives its place. */
  drop(name: string, matrix: THREE.Matrix4, velocity?: Point, spin?: Point): Loose | null {
    if (this.loose.length >= MOST_BODIES) {
      const far = this.loose.findIndex(({ thing, age }) => age > 12 && this.away(thing.to.p.x, thing.to.p.z) > 60);
      if (far < 0) return null;
      this.debris.remove(this.loose[far].thing);
      this.loose.splice(far, 1);
    }
    const thing = release(this.debris, name, matrix);
    if (velocity) { thing.body.setLinvel(velocity, true); thing.body.setAngvel(spin ?? { x: velocity.z * 0.4, y: 0, z: -velocity.x * 0.4 }, true); }
    this.loose.push({ thing, name, age: 0 });
    return thing;
  }

  forget(thing: Loose): void {
    const k = this.loose.findIndex((l) => l.thing === thing);
    if (k < 0) return;
    this.debris.remove(thing);
    this.loose.splice(k, 1);
  }

  /** A box the truck cannot cross while it is near. Asked again at each image by its owner. `moving`: pushes what it meets. */
  solid(owner: object, matrix: THREE.Matrix4, box: number[], moving = false): RAPIER.Collider | null {
    const at = this.spot.setFromMatrixPosition(matrix), known = this.solids.get(owner);
    if (this.away(at.x, at.z) > SOLID) return null;
    const scale = this.solidScale;
    matrix.decompose(this.solidAt, this.turn, scale);
    const half = { x: ((box[3] - box[0]) / 2) * scale.x, y: ((box[4] - box[1]) / 2) * scale.y, z: ((box[5] - box[2]) / 2) * scale.z };
    const middle = this.spot.set((box[0] + box[3]) / 2, (box[1] + box[4]) / 2, (box[2] + box[5]) / 2).applyMatrix4(matrix);
    if (known) {
      known.seen = true;
      if (known.moving) {
        known.moving.setNextKinematicTranslation(middle);
        known.moving.setNextKinematicRotation(this.turn);
      }
      return known.collider;
    }
    const shape = RAPIER.ColliderDesc.cuboid(half.x, half.y, half.z).setFriction(0.6);
    const body = moving ? this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(middle.x, middle.y, middle.z).setRotation(this.turn)) : null;
    if (!body) shape.setTranslation(middle.x, middle.y, middle.z).setRotation(this.turn);
    const collider = this.world.createCollider(shape, body ?? undefined);
    this.terrain.buildings.add(collider.handle);
    this.solids.set(owner, { collider, seen: true, moving: body });
    return collider;
  }
  private readonly solidAt = new THREE.Vector3();
  private readonly solidScale = new THREE.Vector3();

  /** How far the truck's box is into a box, seen from above: 0 when apart. */
  touching(matrix: THREE.Matrix4, box: number[], margin = 0.1): boolean {
    const { truck } = this, local = this.spot.set(truck.x, truck.y, truck.z).applyMatrix4(this.matrix.copy(matrix).invert());
    if (local.y > box[4] + 1.5 || local.y < box[1] - 2.5) return false;
    // The truck as a few discs along its length: enough, and never late.
    const heading = truck.heading - Math.atan2(matrix.elements[8], matrix.elements[10]);
    for (const k of [-0.75, 0, 0.75]) {
      const x = local.x + Math.sin(heading) * k * truck.half.z, z = local.z + Math.cos(heading) * k * truck.half.z;
      const dx = Math.max(box[0] - x, 0, x - box[3]), dz = Math.max(box[2] - z, 0, z - box[5]);
      if (dx * dx + dz * dz < (truck.half.x + margin) ** 2) return true;
    }
    return false;
  }

  compose(x: number, y: number, z: number, yaw = 0, pitch = 0, roll = 0, scale = 1): THREE.Matrix4 {
    return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(this.euler.set(pitch, yaw, roll)), scale === 1 ? this.one : new THREE.Vector3(scale, scale, scale));
  }

  /** How much a flat disc must be raised for no hump of the ground to come through it. */
  above(x: number, z: number, radius: number): number {
    const e = this.laid(x, z, 0).elements, up = Math.max(0.3, e[5]), y = this.height(x, z);
    let most = 0;
    for (let k = 0; k < 30; k++) {
      const a = k * 2.399, r = radius * Math.sqrt((k + 1) / 30), dx = Math.sin(a) * r, dz = Math.cos(a) * r;
      most = Math.max(most, this.height(x + dx, z + dz) - (y - (e[4] * dx + e[6] * dz) / up));
    }
    return Math.min(1.6, most);
  }

  /** On the ground, along its slope. */
  laid(x: number, z: number, yaw: number, target = new THREE.Matrix4(), lift = 0, y = this.height(x, z)): THREE.Matrix4 {
    const normal = this.terrain.normal(x, z, this.spot), lean = this.turn.setFromUnitVectors(UP, normal);
    return target.compose(this.solidAt.set(x, y + lift, z), lean.multiply(this.spin.setFromAxisAngle(UP, yaw)), this.one);
  }
  private readonly spin = new THREE.Quaternion();

  /** Whether a train is about to pass here, or passes. */
  trainNear(x: number, z: number, ahead = 420): boolean {
    for (const [row, { front, back, dir, time }] of this.trains) {
      if (this.time - time > 1) continue;
      // From a little behind the last wagon to where the engine will soon be.
      const from = back - dir * 25, reach = (front - from) * dir + ahead;
      for (let d = 0; d < reach; d += 40) {
        const lane = this.atlas.rails(row, from + dir * d);
        if (lane && Math.abs(lane.x - x) < 45 && Math.abs(lane.z - z) < 45) return true;
      }
    }
    return false;
  }

  begin(): void {
    this.terrain.slicks.length = 0;
    for (const solid of this.solids.values()) solid.seen = false;
  }

  end(dt: number): void {
    for (const [owner, solid] of this.solids) if (!solid.seen) this.soften(owner, solid);
    for (let i = this.loose.length - 1; i >= 0; i--) {
      const one = this.loose[i];
      one.age += dt;
      if (this.away(one.thing.to.p.x, one.thing.to.p.z) < 260) continue;
      this.debris.remove(one.thing);
      this.loose.splice(i, 1);
    }
  }

  private soften(owner: object, { collider, moving }: { collider: RAPIER.Collider; moving: RAPIER.RigidBody | null }): void {
    this.terrain.buildings.delete(collider.handle);
    if (moving) this.world.removeRigidBody(moving);
    else this.world.removeCollider(collider, false);
    this.solids.delete(owner);
  }

  clear(): void {
    this.terrain.slicks.length = 0;
    this.trains.clear();
    this.blockedRows.clear();
    this.blocks.length = 0;
    for (const [owner, solid] of this.solids) this.soften(owner, solid);
    for (const { thing } of this.loose) this.debris.remove(thing);
    this.loose.length = 0;
    this.shake = 0;
  }
}
