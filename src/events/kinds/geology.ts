import * as THREE from 'three';
import { clamp, during, mix, smooth } from '../climate';
import { SMOKE, type Field } from '../field';
import type { Land } from '../land';
import type { Actor, Context, EventKind, Happening, Spot } from '../types';
import { between, openGround, rolls } from './util';

const ROCKS = ['rock_a', 'rock_b', 'rock_c'] as const;
const ROCK = [-0.44, -0.4, -0.44, 0.44, 0.4, 0.44]; // of a rock of size 1
const spread = (h: { x: number; z: number; yaw: number }, u: number, v: number) => ({ x: h.x + Math.cos(h.yaw) * u + Math.sin(h.yaw) * v, z: h.z - Math.sin(h.yaw) * u + Math.cos(h.yaw) * v });
/** The colour of the ground itself, greyer than its dust. */
const soil = (field: Field, x: number, z: number, light = 1): number[] => { const c = field.dust(x, z), grey = (c.r + c.g + c.b) / 3, k = 0.35 * smooth(0.86, 0.6, 1 - c.b / Math.max(0.01, c.r)); return [mix(c.r, grey, k) * light, mix(c.g, grey, k) * light, mix(c.b, grey, k * 0.8) * light, 0]; };
const steepLand = (c: Context) => (['mountain', 'rocks', 'plateau'].includes(c.form) ? 1 : 0.25);

/** A wall above the road: `side` where it is, `foot` and `top` how far, `high` how tall. */
function wall(spot: Spot, land: Land, roll: (n: number) => number, least: number): (Spot & { data: Record<string, number> }) | null {
  for (let n = 0; n < 14; n++) {
    const road = land.lane(spot.x + (roll(n) - 0.5) * 460 * (n > 0 ? 1 : 0), spot.z + (roll(n + 20) - 0.5) * 460 * (n > 0 ? 1 : 0), 500);
    if (!road || road.lane.crossing.away < 60) continue;
    const { lane } = road, first = roll(n + 40) < 0.5 ? 1 : -1;
    if (land.sites(lane.x, lane.z, 240).some((s) => Math.hypot(s.x - lane.x, s.z - lane.z) < s.radius + 50)) continue;
    for (const side of [first, -first]) {
      const up = (off: number) => land.height(lane.x + Math.cos(lane.yaw) * off * side, lane.z - Math.sin(lane.yaw) * off * side) - lane.y;
      let foot = 0, top = 0;
      for (let off = lane.width + 3; off < 110; off += 4) {
        if (!foot && up(off + 4) - up(off) > 1.5) foot = off;
        if (foot && up(off) > least) { top = off; if (up(off) > least * 2.2) break; }
      }
      if (top && foot < 65) return { x: lane.x, y: lane.y, z: lane.z, yaw: lane.yaw, data: { side, foot, top, high: up(top), width: lane.width, road: road.index, main: road.kind === 'main' ? 1 : 0, at: road.at } };
    }
  }
  return null;
}

interface Fall { name: typeof ROCKS[number]; size: number; from: [number, number]; to: [number, number]; when: number; takes: number; spin: number; tint: number[] }

/** Rocks that come down a slope along a computed path, then stay where they are. */
class Rocks {
  private readonly matrix = new THREE.Matrix4();
  private readonly scale = new THREE.Vector3();
  private readonly owners: object[];
  constructor(private readonly field: Field, private readonly h: Happening, readonly falls: Fall[], private readonly low = false) { this.owners = falls.map(() => ({})); }

  update(t: number): void {
    const { field, h } = this;
    for (const [k, f] of this.falls.entries()) {
      const u = clamp((t - f.when) / f.takes), go = u < 1 ? u ** 1.7 / (u ** 1.7 + (1 - u) ** 1.25) : 1;
      if (t < f.when && this.low) continue;
      const at = spread(h, mix(f.from[0], f.to[0], go), mix(f.from[1], f.to[1], go)), ground = field.height(at.x, at.z);
      const hop = u > 0 && u < 1 ? Math.abs(Math.sin(u * 9 + k)) * f.size * 0.9 * (1 - u) + (u < 0.3 ? 1.5 * Math.sin((u / 0.3) * Math.PI) : 0) : 0;
      if (u <= 0 && field.away(at.x, at.z) > 900) continue;
      this.matrix.copy(field.compose(at.x, ground + f.size * 0.3 + hop, at.z, f.spin + go * 2, f.spin * 2 + go * f.takes * 5 / Math.max(0.7, f.size), k)).scale(this.scale.setScalar(f.size));
      field.stage.shape(f.name, this.matrix, undefined, f.tint);
      if (f.size > 0.8) field.solid(this.owners[k], this.matrix, ROCK, true);
      if (u > 0 && u < 1 && f.size > 1) {
        const s = f.size * (1 + u);
        field.puffs.add(at.x, ground + s * 0.4, at.z, { look: k % 2 ? 'dust' : 'smoke', size: s * 1.8, spin: k + t, color: field.dust(at.x, at.z), alpha: 0.4, haze: field.haze(field.from(at.x, ground, at.z)) });
      }
    }
  }
}

const tone = (field: Field, h: Happening, k: number): number[] => { const [r, g, b] = soil(field, h.x, h.z), n = 0.6 + 0.4 * field.roll(h.seed, k + 900); return [r * n, g * n, b * n, 0]; };

/** First the small ones trickle, then the wall lets go. */
function slide(h: Happening, field: Field, o: { small: number; large: number; size: [number, number]; dust: number }): Actor {
  const roll = rolls(h), { side = 1, foot = 14, top = 40, width = 5, high = 14 } = h.data, falls: Fall[] = [];
  for (let k = 0; k < o.small + o.large; k++) {
    const big = k >= o.small, size = big ? between(roll(k) ** 1.8, ...o.size) : between(roll(k), 0.18, 0.5), v = (roll(k + 100) + roll(k + 200) - 1) * (big ? 20 : 14);
    // On the road only on the side of the wall: one can always drive past.
    const r = roll(k + 300), end = r < 0.6 ? mix(width + 2, foot + 3, roll(k + 400)) : r < 0.82 ? -(width + 2.5 + 7 * roll(k + 400)) : width * mix(0.25, 1, roll(k + 400));
    falls.push({ name: ROCKS[k % 3], size, from: [side * mix(foot + (top - foot) * 0.55, top, roll(k + 500)), v * 0.7], to: [side * end, v * 1.2 + (roll(k + 600) - 0.5) * 6], when: big ? 1.7 + 2.2 * roll(k + 700) : 1.6 * roll(k + 700), takes: between(roll(k + 800), 2.4, 4.4), spin: roll(k + 50) * 6, tint: tone(field, h, k) });
  }
  const rocks = new Rocks(field, h, falls), source = spread(h, side * top * 0.9, 0), middle = spread(h, side * (foot * 0.6), 0), color = field.dust(h.x, h.z).clone();
  return { update: (age, dt) => {
    const near = field.away(h.x, h.z);
    // Set off by the engine, by a tremor, or by nothing at all.
    if (!h.data.go && (near < 105 + 1.4 * field.truck.speed || (field.shake > 0.25 && near < 500) || age > 130)) { h.data.go = field.time; field.sound.play('slide', { ...source, y: h.y + high * 0.6 }, 0.4, 60, 1.9); }
    const t = h.data.go ? field.time - h.data.go : 0;
    if (t && t - dt < 1.7 && t >= 1.7) { field.sound.play('crack', { ...source, y: h.y + high }, 1.5, 180, 0.85); field.sound.play('slide', { ...middle, y: h.y + 3 }, 1.4, 190, 0.75, 0.3); }
    if (t > 1.6 && t < 7) field.shake = Math.max(field.shake, 0.6 * smooth(7, 3, t) * smooth(240, 40, near));
    rocks.update(t);
    if (t > 1.7 && t < 34) for (let k = 0; k < 26; k++) {
      const e = clamp((t - 1.7 - k * 0.09) / 3), late = (t - 1.7) / 32, r = (n: number) => field.roll(h.seed + k, n + 40), at = spread(h, side * mix(top, -6 + 12 * r(1), e * (0.45 + 0.55 * r(2))), (r(3) - 0.5) * 36 * (0.4 + late)), s = (4 + 10 * smooth(0, 0.5, late) + 5 * e) * o.dust;
      field.puffs.add(at.x + field.weather.direction.x * late * 26, field.height(at.x, at.z) + s * 0.42 + late * 9 * r(4), at.z + field.weather.direction.y * late * 26, { look: k % 3 ? 'smoke' : 'dust', size: s, spin: k + t * 0.05, color, alpha: 0.8 * e * (1 - late) ** 1.6, haze: field.haze(field.from(at.x, h.y, at.z)) });
    }
  } };
}

/** Lines of broken ground, laid on it. They run from their origin as `t` grows. */
class Cracks {
  private readonly pieces: { m: THREE.Matrix4; reach: number; x: number; z: number }[] = [];
  reach = 0;
  constructor(private readonly field: Field, h: Happening, length: number, wide: number, branches = 7) {
    const line = (x: number, z: number, yaw: number, long: number, thick: number, from: number, seed: number, deep: number) => {
      let done = 0, a = yaw;
      for (let k = 0; done < long; k++) {
        const r = (n: number) => field.roll(h.seed + seed * 97 + k * 3, n), step = between(r(1), 1.6, 3.4), w = thick * (1 - 0.8 * (done / long)) * between(r(2), 0.6, 1.3);
        a += (r(3) - 0.5) * 1.1; a += (yaw - a) * 0.35;
        const mx = x + (Math.sin(a) * step) / 2, mz = z + (Math.cos(a) * step) / 2;
        this.pieces.push({ m: field.laid(mx, mz, a, undefined, 0.03).scale(new THREE.Vector3(w, 0.015, step + w * 0.7)), reach: from + done, x: mx, z: mz });
        x += Math.sin(a) * step; z += Math.cos(a) * step; done += step;
        if (deep && r(4) < branches / (long / 2.5)) line(x, z, a + (r(5) < 0.5 ? 1 : -1) * between(r(6), 0.5, 1.2), long * between(r(7), 0.12, 0.3), w * 0.65, from + done, seed * 11 + k + 1, 0);
      }
      this.reach = Math.max(this.reach, from + done);
    };
    line(h.x, h.z, h.yaw, length, wide, 0, 1, 1);
  }
  update(far: number): void {
    for (const p of this.pieces) if (p.reach < far) this.field.stage.shape('box', p.m, undefined, [0.055, 0.045, 0.04, 0]);
  }
  /** Where it has got to. */
  head(far: number): { x: number; z: number } { let last = this.pieces[0]; for (const p of this.pieces) if (p.reach < far && p.reach > last.reach) last = p; return last; }
}

/** The ground gives way: a black hole inside a raised edge, slabs tipped into it. */
function pit(h: Happening, field: Field, o: { radius: number; props: string[]; slabs: number }): Actor {
  const roll = rolls(h), { radius } = o, lift = field.above(h.x, h.z, radius), color = field.dust(h.x, h.z).clone(), owners: object[] = [];
  const stones = Array.from({ length: 22 }, (_, k) => { const a = (k / 22) * 6.283 + roll(k) * 0.3, r = radius * between(roll(k + 30), 0.92, 1.5); return { a, r, size: between(roll(k + 60) ** 2, 0.4, 2.1), name: ROCKS[k % 3], tint: tone(field, h, k) }; });
  const things = o.props.map((name, k) => { const a = roll(k + 100) * 6.28, r = radius * between(roll(k + 130), 0.45, 0.95); return { name, a, r, tip: between(roll(k + 160), 0.35, 0.9) }; });
  const slabs = Array.from({ length: o.slabs }, (_, k) => ({ a: (k / o.slabs) * 6.283 + roll(k + 200) * 0.4, r: radius * between(roll(k + 230), 0.62, 0.86), size: between(roll(k + 260), 0.3, 0.55) * radius, tint: tone(field, h, k + 50) }));
  for (let k = 0; k < 40; k++) owners.push({});
  return { update: (age, dt) => {
    const near = field.away(h.x, h.z);
    if (!h.data.go && (near < 90 || field.shake > 0.3 || age > 90)) { h.data.go = field.time; field.sound.play('crack', h, 1.4, 130, 0.7); field.sound.play('slide', h, 1.2, 140, 0.6, 0.7); }
    if (!h.data.go) return;
    const t = field.time - h.data.go, open = smooth(0.4, 3.4, t);
    if (t < 6) field.shake = Math.max(field.shake, 0.5 * smooth(6, 2, t) * smooth(190, 30, near));
    if (open > 0.05) {
      const m = field.laid(h.x, h.z, 0, undefined, 0.05 + lift * open).scale(new THREE.Vector3(radius * open * 2.05, 1, radius * open * 2.05));
      field.stage.shape('plate', m, undefined, [0.012, 0.01, 0.009, 0]);
      field.stage.shape('rim', field.laid(h.x, h.z, 0, undefined, lift * open * 0.5).scale(new THREE.Vector3(radius * open, radius * 0.75 * open, radius * open)), undefined, soil(field, h.x, h.z, 0.8));
    }
    for (const [k, s] of slabs.entries()) {
      const r = s.r * (0.6 + 0.4 * open), x = h.x + Math.sin(s.a) * r, z = h.z + Math.cos(s.a) * r, m = field.compose(x, field.height(x, z) + 0.25 - 0.35 * open, z, s.a, -0.52 * open - 0.1 * roll(k)).scale(new THREE.Vector3(s.size, 0.35, s.size * 0.8));
      field.stage.shape('box', m, undefined, s.tint);
      field.solid(owners[k], m, [-0.5, -0.5, -0.5, 0.5, 0.5, 0.5]);
    }
    for (const [k, s] of stones.entries()) {
      const x = h.x + Math.sin(s.a) * s.r * open, z = h.z + Math.cos(s.a) * s.r * open, m = field.compose(x, field.height(x, z) + s.size * 0.25, z, s.a * 3, k, k * 2).scale(new THREE.Vector3(s.size, s.size, s.size));
      if (open < 0.2) continue;
      field.stage.shape(s.name, m, undefined, s.tint);
      if (s.size > 0.8 && t > 4) field.solid(owners[k + 12], m, ROCK);
    }
    for (const s of things) { const x = h.x + Math.sin(s.a) * s.r, z = h.z + Math.cos(s.a) * s.r; field.stage.put(s.name, field.compose(x, field.height(x, z) - 0.7 * open, z, s.a + 1.2, s.tip * open, 0.3 * s.tip * open)); }
    if (t < 40) field.column({ x: h.x, y: h.y, z: h.z }, { height: 46, from: radius * 0.7, to: radius * 2.6, count: 18, rise: 3.6, color, alpha: 0.75 * smooth(40, 14, t), seed: h.seed % 97, age: t, ends: 9 });
    field.cloud(h, t - 0.6, { size: radius * 3, life: 11, count: 16, alpha: 0.65, rise: 0.15 });
    void dt;
  } };
}

const flat = (most: number, away = 45) => (_c: Context, spot: Spot, roll: (n: number) => number, land: Land) => openGround(spot, land, roll, most, away);

export const GEOLOGY: EventKind[] = [
  { type: 'canyon-slide', family: 'rocks', scale: 'encounter', every: 480, duration: 1200, range: 1100, lasting: true, weight: (c) => (c.road ? 1.7 * steepLand(c) : 0), place: (_c, spot, roll, land) => wall(spot, land, roll, 11), act: (h, field) => slide(h, field, { small: 16, large: 24, size: [0.8, 4.6], dust: 1.25 }) },
  { type: 'rockfall', family: 'rocks', scale: 'local', every: 240, duration: 700, range: 900, lasting: true, weight: (c) => 1.5 * steepLand(c), place: (_c, spot, roll, land) => wall(spot, land, roll, 7), act: (h, field) => slide(h, field, { small: 8, large: 6, size: [0.6, 1.9], dust: 0.6 }) },
  // The whole face of a dune comes down.
  { type: 'sand-avalanche', family: 'rocks', scale: 'local', every: 260, duration: 200, range: 700, weight: (c) => (c.form === 'sand' ? 1.7 : 0), place: (_c, spot, roll, land) => {
      for (let k = 0; k < 26; k++) { const x = spot.x + (roll(100 + k) - 0.5) * 420, z = spot.z + (roll(130 + k) - 0.5) * 420, d = 5; if (land.steep(x, z, d) < 0.36 || land.steep(x, z, d) > 0.66 || land.steep(x, z, 14) > 0.62) continue; const yaw = Math.atan2(land.height(x - d, z) - land.height(x + d, z), land.height(x, z - d) - land.height(x, z + d)); return { x, y: land.height(x, z), z, yaw }; }
      return null;
    }, act: (h, field) => {
      const color = field.dust(h.x, h.z).clone();
      return { update: (age, dt) => {
        const near = field.away(h.x, h.z);
        if (!h.data.go && (near < 130 || field.shake > 0.3 || age > 60)) { h.data.go = field.time; field.sound.play('slide', h, 1.2, 150, 0.55); }
        if (!h.data.go) return;
        const t = field.time - h.data.go, power = smooth(0, 1.5, t) * smooth(15, 8, t);
        field.sound.loop(`sand ${h.id}`, 'rumble', h, 0.9 * power, 90, 1.2);
        if (t < 20) for (let k = 0; k < 46; k++) {
          const r = (n: number) => field.roll(h.seed + k, n), u = (k % 23) / 22 - 0.5, run = Math.min(48, Math.max(0, t - r(1) * 2.6) ** 1.25 * 3.4), at = spread(h, u * 44 * (0.8 + run / 100), -11 + run * (1 - 0.55 * Math.abs(u))), s = 2 + run * 0.13 + 2 * r(2);
          field.puffs.add(at.x, field.height(at.x, at.z) + s * 0.3, at.z, { look: k % 2 ? 'dust' : 'smoke', size: s, spin: k + run * 0.1, color, alpha: 0.75 * smooth(20, 9, t) * smooth(0, 2, run), haze: field.haze(near) });
        }
        // The truck goes with it.
        const { truck } = field, dx = truck.x - h.x, dz = truck.z - h.z, v = dx * Math.sin(h.yaw) + dz * Math.cos(h.yaw), u = dx * Math.cos(h.yaw) - dz * Math.sin(h.yaw);
        if (power > 0.05 && Math.abs(u) < 24 && v > -14 && v < 40) {
          const { subject } = field, push = subject.mass() * 7 * power * dt;
          subject.applyImpulse({ x: Math.sin(h.yaw) * push, y: 0, z: Math.cos(h.yaw) * push }, true);
          field.terrain.slicks.push({ x: truck.x, z: truck.z, radius: 6, strength: 0.7 * power });
          field.shake = Math.max(field.shake, 0.4 * power);
        }
      } };
    } },
  { type: 'arch-collapse', family: 'rocks', scale: 'encounter', every: 900, duration: 1200, range: 1300, lasting: true, weight: (c) => (['rocks', 'plateau', 'mountain'].includes(c.form) || ['Arizona', 'Mojave'].includes(c.climate) ? 0.8 : 0.15), place: flat(0.18, 26), act: (h, field) => {
    const roll = rolls(h), span = between(roll(1), 9, 13), rise = between(roll(2), 11, 16), falls: { name: typeof ROCKS[number]; size: number; x: number; y: number; when: number; owner: object; tint: number[]; out: number; aside: number }[] = [];
    for (let k = 0; k < 27; k++) {
      const a = Math.PI * (k / 26), foot = Math.abs(k - 13) / 13, x = -Math.cos(a) * span, y = Math.sin(a) ** 0.8 * rise, size = mix(3.6, 7, foot ** 1.3) * between(roll(k + 10), 0.85, 1.2);
      falls.push({ name: ROCKS[k % 3], size, x, y, when: foot * 1.3 + roll(k + 50) * 0.5, owner: {}, tint: tone(field, h, k % 4), out: (roll(k + 90) - 0.5) * 7, aside: (roll(k + 130) - 0.5) * 6 });
    }
    return { update: (_age, dt) => {
      const near = field.away(h.x, h.z);
      if (!h.data.go && (near < 78 || (field.honked < 1 && near < 160) || (field.shake > 0.3 && near < 400))) { h.data.go = field.time; field.sound.play('crack', { x: h.x, y: h.y + rise, z: h.z }, 1.5, 160, 0.7); }
      const t = h.data.go ? field.time - h.data.go : 0;
      // Under it before it comes down.
      const { truck } = field, dx = truck.x - h.x, dz = truck.z - h.z, across = dx * Math.cos(h.yaw) - dz * Math.sin(h.yaw), depth = dx * Math.sin(h.yaw) + dz * Math.cos(h.yaw), was = h.data.depth;
      if (was !== undefined && was > 0 !== depth > 0 && Math.abs(was - depth) < 20 && Math.abs(across) < span && truck.y < h.y + rise && t < 2.6 && !field.walker) field.vehicle.rush();
      h.data.depth = depth;
      if (t && t - dt < 2.6 && t >= 2.6) { field.sound.play('blast', h, 0.9, 170, 0.45); field.shake = Math.max(field.shake, smooth(220, 30, near)); }
      for (const [k, f] of falls.entries()) {
        const s = t - 1.1 - f.when, stays = f.y < rise * 0.42, drop = stays || s < 0 ? 0 : 4.9 * s * s, tremble = t > 0 && s < 0 ? 0.06 * Math.sin(field.time * 40 + k) : 0, floor = f.size * 0.3;
        const fallen = !stays && f.y - drop < floor, y = Math.max(stays ? f.y : floor, f.y - drop), go = stays ? 0 : clamp(1 - (y - floor) / Math.max(1, f.y - floor)), at = spread(h, f.x + f.aside * go + tremble, f.out * go);
        const m = field.compose(at.x, field.height(at.x, at.z) + y, at.z, k * 1.3 + h.yaw, k * 0.7 + go * f.out * 0.3, k + go * f.aside * 0.3).scale(new THREE.Vector3(f.size, f.size * 0.85, f.size));
        field.stage.shape(f.name, m, undefined, f.tint);
        field.solid(f.owner, m, ROCK, true);
        void fallen;
      }
      if (t > 1) field.cloud(h, t - 2.3, { size: 26, life: 14, count: 24, alpha: 0.75, rise: 0.25 });
    } };
  } },
  { type: 'mine-sink', family: 'rocks', scale: 'encounter', every: 900, duration: 1200, range: 1500, lasting: true, weight: (c) => 0.5 * steepLand(c) + (c.near && ['depot', 'plant', 'pump'].includes(c.near.kind) ? 1 : 0), place: flat(0.2, 30), act: (h, field) => pit(h, field, { radius: 13, props: ['log', 'log', 'generator', 'drum', 'log', 'pallet'], slabs: 9 }) },
  { type: 'ground-collapse', family: 'rocks', scale: 'encounter', every: 900, duration: 1200, range: 1200, lasting: true, weight: (c) => (['plain', 'salt', 'plateau'].includes(c.form) ? 0.7 : 0.2), place: flat(0.12, 24), act: (h, field) => {
    // An old gallery: one hole after another, along a line.
    const holes = [0, 1, 2].map((k) => { const at = spread(h, 6 * Math.sin(k * 2 + h.seed), k * 22); return { ...h, ...at, y: field.height(at.x, at.z), seed: h.seed + k * 31, id: `${h.id}${k}`, data: {} as Record<string, number> }; }), pits = holes.map((p, k) => pit(p, field, { radius: 8 - k * 1.6, props: k ? ['log'] : ['log', 'slab'], slabs: 6 }));
    return { update: (age, dt) => {
      if (!h.data.go && (field.away(h.x, h.z) < 95 || field.shake > 0.3 || age > 90)) h.data.go = field.time;
      if (!h.data.go) return;
      for (const [k, p] of pits.entries()) { const t = field.time - h.data.go - k * 1.5; if (t > 0) { holes[k].data.go ??= h.data.go + k * 1.5; p.update(t, dt); } }
    } };
  } },
  // It runs along with the truck, and passes it.
  { type: 'salt-crack', family: 'rocks', scale: 'local', every: 320, duration: 900, range: 700, lasting: true, weight: (c) => (c.form === 'salt' ? 2.6 : 0), place: (c, spot, roll, land) => { const at = openGround(spot, land, roll, 0.05, 40); return at && land.form(at.x, at.z) === 'salt' ? { ...at, yaw: c.truck.heading + Math.PI + (roll(9) - 0.5) * 1.2 } : null; }, act: (h, field) => {
    const cracks = new Cracks(field, h, 190, 0.85, 12), roll = rolls(h), plates = Array.from({ length: 14 }, (_, k) => { const v = 12 + k * 12, r = roll(k), at = cracks.head(v); return { v, m: field.compose(at.x, field.height(at.x, at.z) + 0.05, at.z, r * 6, 0.16 + 0.2 * r, 0.1).scale(new THREE.Vector3(2.2 + 2.4 * r, 0.22, 1.6 + 2 * roll(k + 20))), owner: {}, tint: field.terrain.surface(at.x, at.z).salt > 0.45 ? [0.82, 0.79, 0.74, 0] : soil(field, at.x, at.z, 0.9) }; });
    let last = 0;
    return { update: () => {
      if (!h.data.go && field.away(h.x, h.z) < 190) h.data.go = field.time;
      if (!h.data.go) return;
      const t = field.time - h.data.go, far = Math.min(cracks.reach + 1, t * 24 + 6 * Math.sin(t * 3)), at = cracks.head(far);
      cracks.update(far);
      for (const p of plates) if (p.v < far) { field.stage.shape('box', p.m, undefined, p.tint); field.solid(p.owner, p.m, [-0.5, -0.5, -0.5, 0.5, 0.5, 0.5]); }
      if (far < cracks.reach) {
        if (t - last > 0.9) { last = t; field.sound.play('crack', { ...at, y: h.y }, 1, 110, 1.3 + 0.4 * roll(Math.floor(t))); }
        field.cloud({ ...at, y: field.height(at.x, at.z) }, (t * 1.4) % 1.5, { size: 5, life: 1.6, count: 8, alpha: 0.5, color: [0.85, 0.83, 0.79] });
        field.shake = Math.max(field.shake, 0.32 * smooth(120, 15, field.away(at.x, at.z)));
      }
    } };
  } },
  // Every twenty seconds or so, announced by its breath.
  { type: 'steam-geyser', family: 'vent', scale: 'local', every: 600, duration: 900, range: 1500, weight: (c) => (c.climate === 'Atacama' ? 1.8 : 0.25) * (c.form === 'sand' ? 0.2 : 1), place: flat(0.14, 22), act: (h, field) => {
    const roll = rolls(h), beat = between(roll(1), 17, 26), power = between(roll(2), 0.8, 1.4), pools = [0, 1, 2].map((k) => ({ ...spread(h, Math.sin(k * 2.2 + roll(3) * 6) * (6 + k * 2.5), Math.cos(k * 2.2 + roll(3) * 6) * (6 + k * 2.5)), r: 1.4 + 1.6 * roll(k + 5) }));
    return { update: (age) => {
      const t = age % beat, lap = Math.floor(age / beat), up = smooth(0, 0.8, t) * smooth(6.5, 3, t), near = field.away(h.x, h.z), ring = (r: number, lift: number, tint: number[], at: { x: number; z: number } = h) => field.stage.shape('plate', field.laid(at.x, at.z, 0, undefined, lift).scale(new THREE.Vector3(r * 2, 1, r * 2)), undefined, tint);
      ring(5.4, 0.02, [0.62, 0.44, 0.2, 0]); ring(4, 0.03, [0.78, 0.66, 0.4, 0]); ring(2.7, 0.04, [0.9, 0.86, 0.74, 0]); ring(1.2, 0.05, [0.05, 0.16, 0.17, 0]);
      field.stage.shape('rim', field.laid(h.x, h.z, 1).scale(new THREE.Vector3(1.3, 1.6, 1.3)), undefined, [0.85, 0.78, 0.62, 0]);
      for (const p of pools) { ring(p.r + 0.8, 0.05, [0.7, 0.38, 0.12, 0], p); ring(p.r, 0.075, [0.08, 0.3, 0.31, 0], p); }
      const breath = 0.35 + 0.65 * smooth(beat - 4, beat, t);
      for (let k = 0; k < 9; k++) { const u = (field.time * 0.22 + k / 9) % 1, s = 1 + 3.4 * u; field.puffs.add(h.x + field.weather.direction.x * u * 5 + Math.sin(k * 9) * 1.4, h.y + u * 5.5 * breath, h.z + field.weather.direction.y * u * 5 + Math.cos(k * 7) * 1.4, { look: 'smoke', size: s, spin: k + u, color: SMOKE.white, alpha: 0.4 * breath * Math.sin(u * Math.PI), haze: field.haze(near) }); }
      if (t < 13 && (age > beat || lap > 0 || t < 13)) for (let k = 0; k < 40; k++) {
        const born = k * 0.16, a = t - born; if (a < 0 || a > 6) continue;
        const r = (n: number) => field.roll(h.seed + k + lap * 50, n), v0 = 21 * power * smooth(6.6, 3.5, born) * (0.75 + 0.35 * r(1)), y = Math.max(0, v0 * a * Math.exp(-a * 0.55)), s = 0.9 + 1.6 * a;
        field.puffs.add(h.x + (r(2) - 0.5) * a * 2 + field.weather.direction.x * a * a * 0.8, h.y + y, h.z + (r(3) - 0.5) * a * 2 + field.weather.direction.y * a * a * 0.8, { look: k % 3 ? 'smoke' : 'dust', size: s, spin: k + a * 0.4, color: [0.95, 0.96, 0.97], alpha: 0.75 * smooth(0, 0.15, a) * (1 - a / 6) ** 1.3, haze: field.haze(near) });
      }
      field.sound.loop(`geyser ${h.id}`, 'steam', h, 0.12 * breath + 1.1 * up, 26 + 60 * up, 0.8);
      if (up > 0.3 && near < 3.2) field.push({ x: h.x, y: h.y - 1, z: h.z }, 2.2 * up);
    } };
  } },
  { type: 'mudflow', family: 'rocks', scale: 'local', every: 500, duration: 420, range: 900, weight: (c) => (c.road ? 1 : 0) * (0.12 + 9 * c.rain) * (0.4 + steepLand(c)), place: (_c, spot, roll, land) => wall(spot, land, roll, 4), act: (h, field) => {
    const { side = 1, foot = 12, width = 5 } = h.data, roll = rolls(h), from = side * (foot + 26), to = -side * (width + 7);
    const flow = Array.from({ length: 96 }, (_, k) => ({ u: (k + roll(k)) / 96, v: ((k % 4) - 1.5) * 2.3 + (roll(k + 100) - 0.5) * 1.6, r: between(roll(k + 200), 1.7, 2.7) }));
    return { update: (age) => {
      const reach = smooth(0, 38, age), dry = smooth(420, 300, age);
      for (const [k, f] of flow.entries()) {
        if (f.u > reach) continue;
        const u = mix(from, to, f.u), at = spread(h, u, f.v * (0.45 + 0.75 * f.u) + 2.5 * Math.sin(f.u * 5 + roll(3) * 6)), grown = smooth(0, 0.16, reach - f.u), r = f.r * grown, wet = 0.5 + 0.5 * dry, shine = 0.96 + 0.04 * Math.sin(field.time * 0.8 + k * 0.3);
        field.stage.shape(ROCKS[k % 3], field.laid(at.x, at.z, k * 0.4, undefined, -0.03).scale(new THREE.Vector3(r * 2.3, 0.3 + 0.03 * (k % 4), r * 2)), undefined, [0.15 * wet * shine + 0.2 * (1 - dry), 0.085 * wet * shine + 0.13 * (1 - dry), 0.048 * wet + 0.08 * (1 - dry), 0]);
        field.terrain.slicks.push({ x: at.x, z: at.z, radius: r * 1.15, strength: 0.9 * dry });
        if (k % 5 === 0 && reach < 1) field.puffs.add(at.x, field.height(at.x, at.z) + 0.3, at.z, { look: 'dust', size: 1.6, spin: k, color: [0.24, 0.15, 0.09], alpha: 0.4 * (1 - reach) });
      }
      const middle = spread(h, from * (1 - reach) + to * reach, 0);
      field.sound.loop(`mud ${h.id}`, 'water', { ...middle, y: h.y }, 0.6 * smooth(60, 30, age), 40, 0.5);
      field.sound.loop(`mudslide ${h.id}`, 'rumble', { ...middle, y: h.y }, 0.6 * smooth(48, 30, age), 60, 0.8);
    } };
  } },
  { type: 'earthquake', family: 'quake', scale: 'regional', every: 1500, duration: 24, range: 20000, weight: (c) => (['Atacama', 'Mojave'].includes(c.climate) ? 0.6 : 0.3), place: (c) => ({ x: c.truck.x, y: 0, z: c.truck.z, yaw: c.truck.heading }), act: (h, field) => {
    const roll = rolls(h);
    let told = 0;
    return { update: (age, dt) => {
      const k = smooth(0.5, 3.5, age) * smooth(17, 9, age) * (0.7 + 0.3 * Math.sin(age * 2.3)), { truck } = field;
      h.at.x = truck.x; h.at.z = truck.z;
      field.shake = Math.max(field.shake, 0.75 * k);
      field.sound.loop('quake', 'rumble', null, 1.1 * k, 1, 0.62);
      if (k > 0.2 && field.roll(Math.floor(age * 5), h.seed) < 0.6) {
        const { subject } = field, m = subject.mass() * k * dt * 9;
        subject.applyImpulse({ x: (roll(Math.floor(age * 5)) - 0.5) * m, y: m * 0.35, z: (roll(Math.floor(age * 5) + 200) - 0.5) * m }, true);
      }
      // Dust jumps from the ground, more from the walls.
      for (let n = 0; n < 34; n++) {
        const a = roll(n) * 6.283, d = 14 + 170 * roll(n + 40), x = h.x + Math.sin(a) * d, z = h.z + Math.cos(a) * d, u = (age * 0.5 + roll(n + 80)) % 1, steep = clamp(field.steep(x, z, 5) * 1.6), s = (1.4 + 5 * steep) * (0.6 + 1.6 * u);
        field.puffs.add(x, field.height(x, z) + s * 0.3, z, { look: n % 2 ? 'dust' : 'smoke', size: s, spin: n + u, color: field.dust(x, z), alpha: k * (0.3 + 0.5 * steep) * Math.sin(u * Math.PI), haze: field.haze(field.away(x, z)) });
      }
      for (const { thing } of field.loose) if (k > 0.3 && field.roll(Math.floor(age * 8), 7) < 0.3) thing.body.applyImpulse({ x: 0, y: thing.body.mass() * 0.7 * k, z: 0 }, true);
      // What it brings down.
      if (told === 0 && age > 4.5) { told = 1; const at = { x: truck.x + Math.sin(truck.heading) * 380, z: truck.z + Math.cos(truck.heading) * 380 }; field.spawn(roll(300) < 0.6 ? 'canyon-slide' : 'rockfall', at); }
      if (told === 1 && age > 8) { told = 2; field.spawn('ground-collapse', { x: truck.x + Math.sin(truck.heading + 0.7) * 330, z: truck.z + Math.cos(truck.heading + 0.7) * 330 }); }
    } };
  } },
  // A tongue of sand which takes the road, a hand's breadth at a time.
  { type: 'moving-dune', family: 'dune', scale: 'encounter', every: 420, duration: 1500, range: 1300, lasting: true, weight: (c) => (c.road ? (c.form === 'sand' ? 1.8 : c.form === 'plain' ? 0.5 : 0) * (1 + 2 * c.sand) : 0) * (0.6 + during(c.hour, 12, 19)), place: (_c, spot, roll, land) => {
      const road = land.lane(spot.x, spot.z, 400);
      if (!road || road.lane.crossing.away < 150 || Math.abs(road.lane.pitch) > 0.06) return null;
      const { lane } = road;
      if (land.sites(lane.x, lane.z, 200).some((s) => Math.hypot(s.x - lane.x, s.z - lane.z) < s.radius + 50)) return null;
      return { x: lane.x, y: lane.y, z: lane.z, yaw: lane.yaw, data: { side: roll(2) < 0.5 ? 1 : -1, width: lane.width } };
    }, act: (h, field) => {
      const { side = 1, width = 5 } = h.data, roll = rolls(h), wide = between(roll(1), 11, 16), high = between(roll(2), 1.9, 2.9), long = between(roll(3), 9, 12), owner = {}, back = {};
      return { update: (age) => {
        // It stops at the middle: the other half of the road stays free.
        const edge = side * (0.6 + long * 0.35 + (width * 0.9 + 5) * (1 - smooth(-60, 420, age))), at = spread(h, edge, 0), yaw = h.yaw - side * Math.PI / 2, y = field.height(at.x, at.z) - 0.12, color = field.dust(at.x + Math.cos(h.yaw) * side * 25, at.z - Math.sin(h.yaw) * side * 25);
        const tint = [color.r * 0.98, color.g * 0.98, color.b, 0];
        field.stage.shape('dune', field.compose(at.x, y, at.z, yaw).scale(new THREE.Vector3(wide, high, long)), undefined, tint);
        const second = spread(h, edge + side * 11, 15); field.stage.shape('dune', field.compose(second.x, field.height(second.x, second.z) - 0.1, second.z, yaw + 0.2).scale(new THREE.Vector3(wide * 0.6, high * 0.7, long * 0.7)), undefined, tint);
        // Two ramps for the wheels: up the back, down the face.
        const slope = Math.atan2(high, long * 0.85), cz = -long * 0.46;
        field.solid(back, field.compose(at.x + Math.sin(yaw) * cz, y + high * 0.46, at.z + Math.cos(yaw) * cz, yaw, -slope), [-wide * 0.62, -0.5, -long * 0.47, wide * 0.62, 0, long * 0.47]);
        field.solid(owner, field.compose(at.x + Math.sin(yaw) * long * 0.1, y + high * 0.42, at.z + Math.cos(yaw) * long * 0.1, yaw, 0.62), [-wide * 0.5, -0.5, -high * 0.75, wide * 0.5, 0, high * 0.75]);
        for (let k = 0; k < 10; k++) { const u = (field.time * 0.5 + k * 0.1) % 1, v = (roll(k + 20) - 0.5) * wide * 1.3, x = at.x + Math.cos(yaw) * v + Math.sin(yaw) * (u * 7 - 0.5), z = at.z - Math.sin(yaw) * v + Math.cos(yaw) * (u * 7 - 0.5); field.puffs.add(x, y + high * (1 - 0.6 * u), z, { look: 'wisp', size: 1.6 + 2.4 * u, spin: k, color, alpha: 0.3 * field.weather.gust * Math.sin(u * Math.PI), haze: field.haze(field.away(x, z)) }); }
        field.blocks.push(at);
      } };
    } },
];
