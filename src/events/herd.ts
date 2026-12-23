import * as THREE from 'three';
import { type Gait, eyeOf, type Species } from './beasts';
import { smooth } from './climate';
import type { Field } from './field';
import type { Actor, Happening } from './types';

interface Nature { height: number; walk: number; run: number; fear: number; stride: number; bound: number }
export const NATURE: Record<Species, Nature> = {
  horse: { height: 2.15, walk: 1.6, run: 16.5, fear: 34, stride: 2.0, bound: 5.6 },
  camel: { height: 2.25, walk: 1.3, run: 11, fear: 22, stride: 2.2, bound: 4.2 },
  oryx: { height: 1.75, walk: 1.2, run: 15, fear: 55, stride: 1.6, bound: 4.6 },
  gazelle: { height: 1.15, walk: 1.1, run: 19, fear: 65, stride: 1.1, bound: 4.4 },
  goat: { height: 1.05, walk: 0.9, run: 9, fear: 38, stride: 1, bound: 2.6 },
  vicuna: { height: 1.7, walk: 1.1, run: 13, fear: 50, stride: 1.4, bound: 3.8 },
  kangaroo: { height: 1.55, walk: 2.2, run: 13, fear: 42, stride: 1.6, bound: 5.2 },
  coyote: { height: 0.82, walk: 1.5, run: 13, fear: 26, stride: 1, bound: 2.8 },
  jackal: { height: 0.66, walk: 1.3, run: 12, fear: 28, stride: 0.9, bound: 2.4 },
  fennec: { height: 0.44, walk: 0.9, run: 9, fear: 30, stride: 0.55, bound: 1.6 },
  dog: { height: 0.74, walk: 1.3, run: 11, fear: 9, stride: 0.9, bound: 2.4 },
  meerkat: { height: 0.36, walk: 0.6, run: 4, fear: 24, stride: 0.3, bound: 0.7 },
};
export interface Pack {
  species: Species;
  count: number;
  /** m between two animals. */
  apart?: number;
  /** graze: stays, cross: goes along its yaw, along: gallops beside the truck, watch: sits and looks, chase: after the truck. */
  mood: 'graze' | 'cross' | 'along' | 'watch' | 'chase' | 'flee';
  /** Pace of the leader when crossing, m/s. */
  pace?: number;
  young?: number;
}
interface Member { x: number; z: number; y: number; yaw: number; v: number; turn: number; ox: number; oz: number; size: number; shade: number; scared: number; side: number; whim: number }

const matrix = new THREE.Matrix4(), spot = new THREE.Vector3(), axis = new THREE.Vector3(), lean = new THREE.Quaternion(), spin = new THREE.Quaternion(), scale = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const clamp = THREE.MathUtils.clamp;
const wrap = (a: number) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;

/** One leads, the others keep their place around it, and all of them get out of the way: a herd splits in front of the truck. */
export class Herd implements Actor {
  readonly members: Member[];
  private readonly nature: Nature;
  private readonly goal: { x: number; z: number; yaw: number; v: number };
  private frame = 0;
  private alarm = 0;
  /** Called once when they run away. */
  onFlight: (() => void) | null = null;

  constructor(private readonly h: Happening, private readonly field: Field, readonly pack: Pack) {
    const { species, count, apart = NATURE[species].height * 1.9 } = pack;
    this.nature = NATURE[species];
    this.goal = { x: h.at.x, z: h.at.z, yaw: h.yaw, v: 0 };
    this.members = Array.from({ length: count }, (_, k) => {
      const r = (n: number) => field.roll(h.seed + k * 17, n), ring = Math.sqrt(k + 0.3 * r(1)) * apart * 0.72, a = k * 2.399 + r(2);
      const long = pack.mood === 'cross' || pack.mood === 'along' ? 1.8 : 1, ox = Math.sin(a) * ring, oz = -Math.abs(Math.cos(a) * ring) * long * (k ? 1 : 0) + (pack.mood === 'graze' ? Math.cos(a) * ring : 0);
      const x = h.at.x + ox * Math.cos(h.yaw) + oz * Math.sin(h.yaw), z = h.at.z - ox * Math.sin(h.yaw) + oz * Math.cos(h.yaw);
      return { x, z, y: field.height(x, z), yaw: pack.mood === 'graze' || pack.mood === 'watch' ? r(3) * 6.28 : h.yaw, v: 0, turn: r(4), ox, oz, size: k && r(5) < (pack.young ?? 0.15) ? 0.58 + 0.15 * r(6) : 0.9 + 0.2 * r(6), shade: 0.78 + 0.45 * r(7), scared: 0, side: 0, whim: r(8) * 20 };
    });
  }

  update(age: number, dt: number): void {
    const { h, field, nature, goal, pack } = this, { truck } = field, step = Math.min(dt, 0.05);
    this.frame++;
    const toward = Math.hypot(goal.x - truck.x, goal.z - truck.z), loud = field.honked < 1.2 || field.shake > 0.25;
    if (loud && toward < 140) this.alarm = 9;
    this.alarm -= step;
    this.lead(age, step, toward);
    h.at.x = goal.x; h.at.z = goal.z;
    const { members } = this, sx = Math.sin(truck.heading), cx = Math.cos(truck.heading), running = pack.mood === 'along' || (pack.mood === 'cross' && goal.v > nature.walk * 1.5) || pack.mood === 'flee';
    let fast = 0, noise = 0;
    for (const [k, m] of members.entries()) {
      const dx = m.x - truck.x, dz = m.z - truck.z, d = Math.hypot(dx, dz) + 0.01, ahead = dx * sx + dz * cx, aside = dx * cx - dz * sx;
      let want = Math.atan2(goal.x - m.x, goal.z - m.z), pace = 0;
      if (pack.mood !== 'graze' && pack.mood !== 'watch') {
        const tx = goal.x + m.ox * Math.cos(goal.yaw) + m.oz * Math.sin(goal.yaw), tz = goal.z - m.ox * Math.sin(goal.yaw) + m.oz * Math.cos(goal.yaw), late = (tx - m.x) * Math.sin(goal.yaw) + (tz - m.z) * Math.cos(goal.yaw);
        const off = Math.hypot(tx - m.x, tz - m.z);
        want = goal.yaw + clamp(((tx - m.x) * Math.cos(goal.yaw) - (tz - m.z) * Math.sin(goal.yaw)) / 9, -0.7, 0.7);
        pace = clamp(goal.v + late * 0.35, 0, nature.run * 1.1);
        if (goal.v < 0.2 && off < 3) pace = 0;
      } else if (Math.sin(age * 0.17 + m.whim) > 0.82) { pace = nature.walk * 0.7; want = m.yaw + Math.sin(age * 0.6 + m.whim) * 0.5; }
      // The truck comes: everybody leaves its way, on their own side of it.
      const reach = nature.fear * (0.55 + 0.45 * Math.min(1, truck.speed / 14)) + truck.speed * (pack.mood === 'along' ? 0.25 : 0.9);
      if ((d < reach && (truck.speed > 2 || d < nature.fear * 0.35)) || (this.alarm > 0 && d < 160)) {
        if (m.scared <= 0) { m.side = Math.sign(aside) || (k % 2 ? 1 : -1); if (this.onFlight) { this.onFlight(); this.onFlight = null; } }
        m.scared = pack.mood === 'along' ? 0.3 : 5 + 3 * Math.abs(Math.sin(m.whim));
      }
      if (m.scared > 0) {
        m.scared -= step;
        const danger = clamp(1 - Math.abs(aside) / 26, 0, 1) * (ahead > -3 ? 1 : 0), out = Math.atan2(cx * m.side, -sx * m.side), home = pack.mood === 'along' || pack.mood === 'cross' ? goal.yaw : Math.atan2(dx, dz);
        want = home + wrap(out - home) * Math.max(0.35 * +(pack.mood !== 'along'), danger);
        pace = Math.max(pace, nature.run * (0.75 + 0.25 * danger + 0.12 * Math.sin(m.whim)));
      }
      // Neither through each other…
      for (let n = 1; n <= 3; n++) {
        const o = members[(k + n + (this.frame % 5)) % members.length];
        if (o === m) continue;
        const px = m.x - o.x, pz = m.z - o.z, gap = Math.hypot(px, pz), least = nature.height * 0.85;
        if (gap < least && gap > 0.001) { const push = (least - gap) * 1.6 * step; m.x += (px / gap) * push; m.z += (pz / gap) * push; }
      }
      // …nor up the cliffs.
      if (pace > 0.3 && (this.frame + k) % 7 === 0) {
        const probe = 4 + m.v * 0.5, rise = Math.abs(field.height(m.x + Math.sin(want) * probe, m.z + Math.cos(want) * probe) - m.y) / probe, most = pack.species === 'goat' ? 1.3 : 0.7;
        if (rise > most) m.whim += 3, m.yaw += (m.whim % 2 > 1 ? 1 : -1) * 0.5;
      }
      const hurry = m.scared > 0 ? 4.6 : 2.2;
      m.yaw += clamp(wrap(want - m.yaw), -hurry * step, hurry * step) * (pace > 0.05 ? 1 : 0);
      m.v += clamp(pace - m.v, -9 * step, (m.scared > 0 ? 11 : 4) * step);
      m.x += Math.sin(m.yaw) * m.v * step; m.z += Math.cos(m.yaw) * m.v * step;
      const reachable = Math.max(0, truck.half.x + 0.5 + nature.height * 0.25 - Math.abs(aside));
      if (reachable > 0 && Math.abs(ahead) < truck.half.z + 2.5 && truck.speed > 1) { // a last leap aside: nobody gets hurt
        const s = Math.sign(aside) || m.side || 1, leap = (6 + truck.speed * 0.8) * step;
        m.x += cx * s * Math.min(leap, reachable + 0.4); m.z -= sx * s * Math.min(leap, reachable + 0.4);
      }
      const from = field.from(m.x, m.y, m.z);
      if (from < 260 || (this.frame + k) % 4 === 0) m.y = field.height(m.x, m.z);
      if (m.v > nature.walk * 1.6) { fast++; noise += 1 / (1 + from / 25); }
      this.show(m, from, age, step, k);
    }
    if (fast > 1 && nature.height > 0.9) field.sound.loop(`hooves ${h.id}`, 'hooves', { x: goal.x, y: this.members[0].y, z: goal.z }, Math.min(1.1, 0.16 * Math.sqrt(fast) * (0.5 + noise)), 26, pack.species === 'horse' ? 1 : 1.25);
    if (running && fast > 3 && toward < 1300) this.dust(fast);
  }

  private lead(age: number, dt: number, toward: number): void {
    const { goal, field, pack, nature, h } = this, { truck } = field;
    let pace = 0;
    if (pack.mood === 'cross') pace = pack.pace ?? nature.walk;
    else if (pack.mood === 'flee') pace = nature.run * 0.92;
    else if (pack.mood === 'along') {
      // Beside the truck, at its speed, never quite on its path.
      const s = Math.sin(truck.heading), c = Math.cos(truck.heading), dx = goal.x - truck.x, dz = goal.z - truck.z, ahead = dx * s + dz * c, aside = dx * c - dz * s, side = Math.sign(aside) || 1;
      pace = toward < 260 ? clamp(truck.speed + (6 - ahead) * 0.12, nature.run * 0.35, nature.run * 1.08) : nature.run * 0.55;
      if (toward < 220) goal.yaw += clamp(wrap(truck.heading + clamp((24 * side - aside) * 0.035, -0.5, 0.5) - goal.yaw), -0.9 * dt, 0.9 * dt);
      pace *= smooth(h.duration, h.duration - 12, age) * 0.75 + 0.25;
    } else if (pack.mood === 'chase') {
      const want = Math.atan2(truck.x - goal.x, truck.z - goal.z);
      goal.yaw += clamp(wrap(want - goal.yaw), -2.5 * dt, 2.5 * dt);
      pace = toward > 9 && toward < 90 && age < 45 ? Math.min(nature.run, truck.speed + 3) : toward < 90 && age < 45 ? truck.speed * 0.8 : nature.walk * 0.4;
    }
    if (pace > 0) {
      const look = 9, rise = (a: number) => Math.abs(field.height(goal.x + Math.sin(a) * look, goal.z + Math.cos(a) * look) - field.height(goal.x, goal.z)) / look;
      if (this.frame % 6 === 0 && rise(goal.yaw) > 0.5) goal.yaw += rise(goal.yaw + 0.7) < rise(goal.yaw - 0.7) ? 0.35 : -0.35;
    }
    goal.v += clamp(pace - goal.v, -5 * dt, 5 * dt);
    goal.x += Math.sin(goal.yaw) * goal.v * dt; goal.z += Math.cos(goal.yaw) * goal.v * dt;
  }

  private show(m: Member, from: number, age: number, dt: number, k: number): void {
    const { field, nature, pack } = this, { stage } = field;
    if (from > stage.limit) return;
    const still = m.v < 0.22, run = m.v > nature.walk * 1.7;
    const gait: Gait = still ? (pack.mood === 'graze' && Math.sin(age * 0.23 + m.whim * 3) > -0.2 && m.scared <= 0 ? 'eat' : 'idle') : run ? 'run' : 'walk';
    m.turn += still ? dt * 0.28 : (m.v * dt) / ((run ? nature.bound : nature.stride) * m.size);
    const slope = from < 120 ? lean.setFromUnitVectors(UP, field.terrain.normal(m.x, m.z, axis)).slerp(spin.identity(), 0.45) : lean.identity();
    matrix.compose(spot.set(m.x, m.y, m.z), slope.multiply(spin.setFromAxisAngle(UP, m.yaw)), scale.setScalar(m.size));
    stage.beast(pack.species, matrix, gait, m.turn, [m.shade, m.shade, m.shade, 0]);
    // Eyes in the headlights.
    if (field.night > 0.35 && from < 130 && from > 5) {
      const dx = m.x - field.truck.x, dz = m.z - field.truck.z, d = Math.hypot(dx, dz) || 1, lit = (dx * Math.sin(field.truck.heading) + dz * Math.cos(field.truck.heading)) / d;
      const facing = -(Math.sin(m.yaw) * dx + Math.cos(m.yaw) * dz) / d;
      if (lit > 0.82 && facing > 0.1 && Math.sin(age * 0.9 + k * 4) > -0.93) {
        const [, ey, ez] = eyeOf(pack.species), wide = nature.height * 0.035 + 0.02;
        for (const side of [-1, 1]) {
          spot.set(side * wide, ey, ez).applyMatrix4(matrix);
          field.puffs.add(spot.x, spot.y, spot.z, { look: 'halo', size: 0.05 + from * 0.0024, color: [1.9, 2.3, 1.1], alpha: clamp((lit - 0.82) * 12, 0, 1) * field.night * clamp(1.3 - from / 110, 0, 1), glow: 1 });
        }
      }
    }
  }

  private dust(fast: number): void {
    const { field, members, nature } = this, { puffs, time } = field, size = nature.height, count = Math.min(26, 6 + fast);
    const color = field.dust(this.goal.x, this.goal.z).clone().multiplyScalar(0.88);
    for (let i = 0; i < count; i++) {
      const u = (time * 0.42 + i * 0.618) % 1, m = members[(i * 7 + Math.floor(time * 0.42 + i * 0.618)) % members.length];
      if (m.v < 4) continue;
      const back = u * 2.4 * m.v * 0.8, x = m.x - Math.sin(m.yaw) * back, z = m.z - Math.cos(m.yaw) * back, s = size * (0.35 + 1.7 * u), y = field.height(x, z);
      puffs.add(x + field.weather.direction.x * u * 2, y + s * 0.4, z + field.weather.direction.y * u * 2, { look: i % 2 ? 'dust' : 'smoke', size: s, spin: i + u, color, alpha: 0.55 * smooth(0, 0.1, u) * (1 - u) ** 1.2, haze: field.haze(field.from(x, y, z)), ground: y - 0.3 });
    }
  }
}
