import * as THREE from 'three';
import { clamp, during, smooth } from '../climate';
import { LIGHT, SMOKE } from '../field';
import type { EventKind } from '../types';
import { whirl } from '../whirl';
import { between, openGround, roadside, rolls } from './util';
import { gust } from './micro';

/** Weather one can cross in a minute, and smoke one sees from far. */
export const SKIES: EventKind[] = [
  { type: 'dust-devil', family: 'whirl', scale: 'local', every: 150, range: 2600, duration: (roll) => between(roll(1), 55, 120),
    weight: (c) => 3 * during(c.hour, 10.5, 17.5) * (1 - c.rain) * (c.form === 'mountain' ? 0.2 : c.form === 'salt' || c.form === 'plain' ? 1.4 : 1),
    act: (h, field) => {
      const roll = rolls(h), group = roll(2) < 0.32 ? 2 + Math.floor(roll(3) * 3) : 1, tall = roll(4) ** 2, speed = between(roll(5), 2.5, 6), direction = field.weather.direction.clone();
      const each = Array.from({ length: group }, (_, k) => ({ x: (roll(10 + k) - 0.5) * 90 * (k ? 1 : 0), z: (roll(20 + k) - 0.5) * 90 * (k ? 1 : 0), late: k * 5 * roll(30 + k), height: between(k ? tall * roll(40 + k) : tall, 14, 100), color: field.dust(h.x, h.z).clone() }));
      return { update: (age) => {
        const s = speed * age;
        h.at.x = h.x + direction.x * s; h.at.z = h.z + direction.y * s;
        for (const [k, one] of each.entries()) {
          const wander = 9 * Math.sin(age * 0.16 + k * 2 + roll(6) * 6), x = h.at.x + one.x + direction.y * wander, z = h.at.z + one.z - direction.x * wander;
          whirl(field, { x, y: field.height(x, z), z }, { height: one.height, radius: 0.9 + one.height * 0.055, strength: smooth(0, 7, age - one.late) * smooth(0, 9, h.duration - age), seed: k * 7 + roll(7) * 40, color: one.color, litter: field.litter, key: `${h.id}${k}` });
        }
      } };
    } },
  { type: 'blown-sand', family: 'gust', scale: 'local', duration: 42, weight: (c) => (c.form === 'sand' ? 1.6 : c.form === 'rocks' || c.form === 'mountain' ? 0.4 : 1) * (0.4 + 0.6 * during(c.hour, 14, 19)) * (1 - c.rain),
    act: (h, field) => ({ update: (age) => { const k = Math.sin(clamp(age / 42) * Math.PI) ** 0.7; h.at.x = field.truck.x; h.at.z = field.truck.z; field.weather.add({ wind: 1.9 * k, sand: 0.34 * k }); } }) },
  { type: 'sand-wave', family: 'gust', scale: 'local', duration: 15, every: 120, weight: (c) => (c.road ? 1.1 : 0.7) * (1 - c.rain),
    place: (_c, spot, _roll, land) => ({ ...spot, x: spot.x - 0.414 * 60, z: spot.z - 0.91 * 60, y: land.height(spot.x, spot.z) }), act: (h, field) => gust(h, field, 70, 70, 15) },
  { type: 'cliff-dust', family: 'rocks', scale: 'local', duration: 16, every: 180, weight: (c) => (c.form === 'plateau' || c.form === 'rocks' || c.form === 'mountain' ? 1.6 : 0.2),
    place: (_c, spot, roll, land) => { for (let k = 0; k < 14; k++) { const x = spot.x + (roll(100 + k) - 0.5) * 300, z = spot.z + (roll(130 + k) - 0.5) * 300; if (land.steep(x, z, 5) > 0.85) return { x, y: land.height(x, z), z, yaw: 0 }; } return null; },
    act: (h, field) => { let heard = false; const color = field.dust(h.x, h.z).clone(); return { update: (age) => {
      if (!heard) { heard = true; field.sound.play('slide', h, 0.5, 90, 1.3); }
      const n = field.terrain.normal(h.x, h.z), haze = field.haze(field.from(h.x, h.y, h.z));
      for (let k = 0; k < 14; k++) {
        const u = (age * 0.11 + k * 0.07 * (k % 3)) % 1.2, late = k * 0.35, t = clamp((age - late) / 9), far = t * 13, x = h.x + n.x * far + (k % 5 - 2) * 2.2, z = h.z + n.z * far + ((k * 3) % 5 - 2) * 2.2, s = 2 + 6 * t;
        if (age > late) field.puffs.add(x, field.height(x, z) + s * 0.4, z, { look: k % 2 ? 'dust' : 'smoke', size: s, spin: k + u, color, alpha: 0.5 * smooth(0, 0.08, t) * (1 - t), haze });
      }
    } }; } },
  { type: 'salt-fog', family: 'mist', scale: 'local', duration: 80, weight: (c) => (c.form === 'salt' ? 1.8 * (0.5 + during(c.hour, 4, 10)) : 0),
    act: (h, field) => ({ update: (age) => {
      const k = Math.sin(clamp(age / 80) * Math.PI) ** 0.6, here = clamp(1.4 - field.away(h.x, h.z) / 420);
      field.weather.add({ mist: 0.85 * k * here });
      banks(field, h, 330, k, [0.86, 0.85, 0.82]);
    } }) },
  { type: 'morning-mist', family: 'mist', scale: 'regional', every: 700, duration: 330, weight: (c) => 6 * during(c.hour, 4, 7.5) * (1 - c.wind * 0.2),
    act: (h, field) => ({ update: (age) => {
      const k = smooth(0, 30, age) * smooth(0, 60, h.duration - age) * during(field.hour, 3.5, 8.5);
      h.at.x = field.truck.x; h.at.z = field.truck.z;
      field.weather.add({ mist: 0.42 * k * smooth(26, -4, field.truck.y) });
      banks(field, { x: Math.round(field.truck.x / 150) * 150, z: Math.round(field.truck.z / 150) * 150 }, 520, k, [0.8, 0.8, 0.83], true);
    } }) },
  { type: 'passing-clouds', family: 'clouds', scale: 'regional', every: 420, duration: 300, weight: (c) => 1.1 * (1 - c.night),
    act: (h, field) => ({ update: (age) => { h.at.x = field.truck.x; h.at.z = field.truck.z; field.air.clouds = Math.max(field.air.clouds, smooth(0, 25, age) * smooth(0, 40, h.duration - age)); } }) },
  { type: 'shower', family: 'rain', scale: 'regional', every: 800, duration: 170, weight: (c) => (c.climate === 'Atacama' ? 0.25 : 0.8) * (1 - c.rain),
    act: (h, field) => ({ update: (age) => {
      const direction = { x: h.data.wx ??= field.weather.direction.x, y: h.data.wz ??= field.weather.direction.y }, x = h.at.x = h.x + direction.x * age * 6, z = h.at.z = h.z + direction.y * age * 6, k = smooth(0, 15, age) * smooth(0, 25, h.duration - age), radius = 420, away = field.away(x, z);
      const here = smooth(radius * 1.05, radius * 0.6, away) * k;
      field.air.shower = { x, z, radius, strength: 0.75 * k };
      field.weather.add({ rain: 0.55 * here, dark: 0.45 * here });
      field.air.clouds = Math.max(field.air.clouds, 0.8 * k);
      curtain(field, { x, z }, radius, k, away);
    } }) },
  { type: 'far-smoke', family: 'smoke', scale: 'regional', every: 420, duration: 480, range: 6500, weight: (c) => 2.2 * (1 - c.sand),
    act: (h, field) => { const roll = rolls(h), dark = roll(1) < 0.6, tall = between(roll(2), 260, 560); return { update: (age) => {
      const k = smooth(0, 40, age) * smooth(0, 90, h.duration - age);
      field.column(h, { height: tall, from: 7, to: 75, count: 34, rise: 13, color: dark ? SMOKE.black : SMOKE.grey, alpha: 0.85 * k, seed: h.seed & 255, lean: 0.35, age, fire: 0.5 });
      if (field.away(h.x, h.z) < 1500) for (let n = 0; n < 4; n++) { const x = h.x + (roll(10 + n) - 0.5) * 14, z = h.z + (roll(20 + n) - 0.5) * 14; field.fire({ x, y: field.height(x, z), z }, 2 + 3 * roll(30 + n), k, `${h.id}${n}`); }
      else if (field.night > 0.3) field.lamp({ x: h.x, y: h.y + 12, z: h.z }, LIGHT.ember, 0.7 * k * field.night, 20);
    } }; } },
  { type: 'horizon-fire', family: 'smoke', scale: 'regional', every: 900, duration: 420, range: 7500, weight: (c) => 2.4 * c.night,
    act: (h, field) => ({ update: (age) => {
      const k = smooth(0, 30, age) * smooth(0, 60, h.duration - age) * (0.85 + 0.15 * Math.sin(age * 5.1) * Math.sin(age * 3.3));
      for (let n = -3; n <= 3; n++) {
        const x = h.x + Math.cos(h.yaw) * n * 90, z = h.z + Math.sin(h.yaw) * n * 90, y = field.height(x, z);
        field.puffs.add(x, y + 40, z, { look: 'halo', size: 210 + 40 * Math.sin(n * 3 + age * 0.4), color: [1.2, 0.17, 0.01], alpha: 0.3 * k * field.night, glow: 1, haze: 0.1 });
        if (n % 2) field.column({ x, y, z }, { height: 340, from: 10, to: 80, count: 14, rise: 12, color: [0.09, 0.04, 0.03], alpha: 0.7 * k, seed: n, lean: 0.4, fire: 1.4 });
      }
    } }) },
  { type: 'burning-wreck', family: 'smoke', scale: 'encounter', duration: 420, lasting: true, weight: (c) => (c.road ? 1.5 : 0.8) * (1 - c.rain),
    place: (c, spot, roll, land) => roadside(c, spot, land, roll, 3.5, 60) ?? openGround(spot, land, roll),
    act: (h, field) => { const roll = rolls(h), name = ['pickup50', 'pickup70', 'pickup90', 'covered_car'][Math.floor(roll(1) * 4)], matrix = field.laid(h.x, h.z, h.yaw + (roll(2) - 0.5) * 2.4), owner = {}; return { update: (age) => {
      const burn = smooth(330, 200, age);
      field.stage.put(name, matrix);
      field.solid(owner, matrix, field.boxOf(name));
      field.fire({ x: h.x, y: h.y + 0.7, z: h.z }, 2.6, burn, h.id);
      field.column({ x: h.x, y: h.y + 1.4, z: h.z }, { height: 120 + 60 * roll(3), from: 1.6, to: 26, count: 30, rise: 7, color: SMOKE.black, alpha: 0.9 * smooth(900, 300, age), seed: h.seed & 255, lean: 0.5, fire: 0.9 * burn });
    } }; } },
];

/** Low white banks which stay in the hollows. */
export function banks(field: import('../field').Field, at: { x: number; z: number }, wide: number, strength: number, color: [number, number, number], low = false): void {
  for (let k = 0; k < 34; k++) {
    const cell = Math.round(at.x) * 3 + Math.round(at.z) + k, x = at.x + (field.roll(cell & 0xffff, 1) - 0.5) * 2 * wide, z = at.z + (field.roll(cell & 0xffff, 2) - 0.5) * 2 * wide, y = field.height(x, z);
    const deep = low ? smooth(20, -6, y) : 1, s = 26 + 22 * field.roll(cell & 0xffff, 3), d = field.from(x, y, z);
    field.puffs.add(x + 6 * Math.sin(field.time * 0.05 + k), y + s * 0.24, z, { look: 'dust', size: s, spin: field.time * 0.01 + k, color, alpha: 0.6 * strength * deep * smooth(14, 80, d), ground: y - 2.5 });
  }
}

/** Rain seen from outside: grey rays under a dark cloud. */
/** Rain seen from outside: grey veils that hang from the cloud and lean with the wind. */
export function curtain(field: import('../field').Field, at: { x: number; z: number }, radius: number, strength: number, away: number): void {
  const out = smooth(radius * 0.5, radius * 1.3, away), ground = field.height(at.x, at.z), dim = 1 - 0.75 * field.night, { direction, gust } = field.weather, lean = 34 + 22 * gust, count = Math.round(20 + radius / 45);
  for (let k = 0; k < count; k++) {
    const a = (k / count) * 6.283 + field.roll(k, 7), r = radius * (0.2 + 0.72 * field.roll(k, 3)), x = at.x + Math.sin(a) * r, z = at.z + Math.cos(a) * r, haze = field.haze(field.from(x, ground, z), 6000);
    // Some veils thin out while others fill: the wind passes through.
    const thick = 0.65 + 0.35 * Math.sin(field.time * (0.11 + 0.1 * field.roll(k, 5)) + k * 2.1), wide = radius * (0.12 + 0.1 * field.roll(k, 9));
    field.puffs.beam({ x: x + direction.x * lean, y: ground - 20, z: z + direction.y * lean }, { x: x - direction.x * lean, y: ground + 340, z: z - direction.y * lean }, { look: 'beam', size: wide, color: [0.33 * dim, 0.36 * dim, 0.42 * dim], alpha: 0.24 * thick * strength * out, haze });
    if (k % 2) field.puffs.add(x - direction.x * lean, ground + 335 + 20 * Math.sin(k * 5), z - direction.y * lean, { look: 'smoke', size: 0.42 * radius, spin: k, color: [0.24 * dim, 0.25 * dim, 0.29 * dim], alpha: 0.85 * strength, haze });
  }
}
export { THREE };
