import { random } from '../noise';
import { clamp, mix, smooth } from './climate';
import { type Field, type Rgb, SMOKE } from './field';
import type { Happening } from './types';

export interface Front {
  /** m/s, and m: how far it starts from the point it is aimed at, how tall it is, how thick. */
  speed: number; from: number; height: number; deep: number;
  /** Most of the sight it takes, 0..1. */
  blind: number;
  red?: number;
  /** Lightning inside: flashes per second. */
  sparks?: number;
}
export interface Passage { ahead: number; inside: number; k: number }

const CELL = 170, COLUMNS = 34, NEAR = 330; // m between two columns, columns drawn, m from which the wall is the air itself

/**
 * A wall of sand that crosses the country in a straight line. Everything follows from how far it still is from the truck:
 * the colour of the sky, the wind, what flies, then the dark, then the calm.
 */
export function front(field: Field, h: Happening, age: number, o: Front): Passage {
  const { truck, puffs, weather, eye, time } = field, fx = Math.sin(h.yaw), fz = Math.cos(h.yaw);
  const along = (truck.x - h.x) * fx + (truck.z - h.z) * fz, aside = (truck.x - h.x) * fz - (truck.z - h.z) * fx;
  const at = age * o.speed - o.from, ahead = along - at, k = smooth(0, 14, age) * smooth(0, 1, (h.duration - age) / 22);
  h.at.x = h.x + fx * at + fz * aside; h.at.z = h.z + fz * at - fx * aside;
  const inside = smooth(70, -130, ahead) * smooth(-o.deep, -o.deep + 420, ahead) * k, passed = smooth(-o.deep + 420, -o.deep, ahead);
  const near = smooth(2600, 200, ahead) * (1 - passed) * k, close = smooth(900, 0, ahead) * (1 - passed) * k;
  const red = o.red ?? 0;
  weather.add({
    red: Math.min(1, (0.16 + red) * near), dark: 0.42 * close + 0.25 * inside, wind: 0.7 * near + 1.5 * close + 1.3 * inside,
    sand: 0.22 * near + 0.5 * close, storm: o.blind * inside,
  });
  if (near + inside > 0.05) weather.blow(fx, fz);
  field.sound.loop(`front ${h.id}`, 'rumble', { x: h.at.x, y: truck.y, z: h.at.z }, 0.7 * k * (1 - passed), 420, 0.55);

  // The wall itself: always across the whole horizon, but each billow keeps its own place.
  if (ahead > -60 && ahead < 9000) {
    // (It stands in its own shade: darker and duller than the sunlit sand in front of it.)
    const ground = field.dust(truck.x, truck.z), day = 0.7 * (1 - 0.82 * field.night), tone: Rgb = [mix(ground.r, 0.62, 0.4) * day, mix(ground.g, 0.4, 0.4) * day * (1 - 0.55 * red), mix(ground.b, 0.22, 0.4) * day * (1 - 0.7 * red)];
    const first = Math.round(aside / CELL) - COLUMNS / 2, haze = 0.85 * (0.12 + 0.75 * (1 - Math.exp(-Math.max(0, ahead) / 9500))); // by its distance alone: the sight it takes away is itself
    for (let c = 0; c < COLUMNS; c++) for (let row = 0; row < 5; row++) {
      const id = (first + c) * 5 + row, r = (n: number) => random(id & 0xffff, n, h.seed & 0xffff), u = row / 4;
      const turn = time * (0.02 + 0.02 * r(1)) + r(2) * 6.28, size = o.height * (0.62 + 0.4 * r(3)) * (1 - 0.3 * u), top = o.height * (0.72 + 0.4 * random(first + c, 9, h.seed & 0xffff));
      const lateral = (first + c + 0.5 * (row % 2) + 0.5 * (r(4) - 0.5)) * CELL, push = (row - 1) * -0.11 * o.height + 26 * Math.sin(turn * 2) + 70 * r(5) - (row === 0 ? 40 : 0);
      const v = at - push - 0.35 * size, x = h.x + fx * v + fz * lateral, z = h.z + fz * v - fx * lateral, y = field.height(x, z) + u * top + 16 * Math.sin(turn * 1.7 + row);
      const d = Math.hypot(x - eye.x, z - eye.z), light = 0.56 + 0.5 * u + 0.26 * (r(6) - 0.5);
      puffs.add(x, y, z, { look: (id + row) % 3 ? 'smoke' : 'dust', size, spin: turn, color: [tone[0] * light, tone[1] * light, tone[2] * light], alpha: 0.96 * k * smooth(NEAR * 0.35, NEAR, d + 0.15 * size), haze });
    }
    // Its foot runs ahead of it, low and pale.
    for (let c = 0; c < 26; c++) {
      const id = Math.round(aside / 70) - 13 + c, u = (time * 0.09 + random(id & 0xffff, 1, 7)) % 1, lateral = (id + random(id & 0xffff, 2, 7)) * 70, v = at + 40 + 110 * u, x = h.x + fx * v + fz * lateral, z = h.z + fz * v - fx * lateral, s = 26 + 44 * u;
      puffs.add(x, field.height(x, z) + s * 0.25, z, { look: 'dust', size: s, spin: u + c, color: [tone[0] * 1.08, tone[1] * 1.08, tone[2] * 1.05], alpha: 0.6 * k * Math.sin(u * Math.PI) * smooth(40, 190, Math.hypot(x - eye.x, z - eye.z)), haze });
    }
  }
  if (o.sparks && k > 0.2) sparks(field, h, o, ahead, inside, fx, fz, at, aside);
  return { ahead, inside, k };
}

/** Light in the wall, then thunder. */
function sparks(field: Field, h: Happening, o: Front, ahead: number, inside: number, fx: number, fz: number, at: number, aside: number): void {
  const beat = 1 / (o.sparks ?? 1), slot = Math.floor(field.time / beat), t = field.time - slot * beat, r = (n: number) => random(slot & 0xffff, n, h.seed & 0xffff);
  if (r(0) > 0.7 || ahead < -o.deep) return;
  const lateral = aside + (r(1) - 0.5) * (inside > 0.4 ? 260 : 2600), v = inside > 0.4 ? at + ahead + 60 + 130 * r(2) : at - 60 - 130 * r(2), x = h.x + fx * v + fz * lateral, z = h.z + fz * v - fx * lateral, y = field.height(x, z), high = o.height * (0.45 + 0.4 * r(3));
  strike(field, { x, y, z }, high, t, slot, inside > 0.4 ? 1 : 0.8, r(4) < 0.55);
  if (h.data.spark !== slot) { h.data.spark = slot; field.sound.play('thunder', { x, y: y + high / 2, z }, 1.5, 900, 0.8 + 0.4 * r(5)); }
}

/** One flash of lightning, `t` s after it began: a broken line, its branches, and the glow of the clouds around. */
export function strike(field: Field, at: { x: number; y: number; z: number }, high: number, t: number, seed: number, strength = 1, bolt = true): number {
  if (t < 0 || t > 0.55) return 0;
  const { puffs } = field, r = (n: number) => random(seed & 0xffff, n, 71), blink = (t < 0.07 ? 1 : t < 0.13 ? 0.25 : t < 0.2 ? 0.9 : 0.9 * (1 - (t - 0.2) / 0.35)) * strength, d = field.from(at.x, at.y + high / 2, at.z), haze = field.haze(d, 14000) * 0.5;
  for (const [n, s] of [[1, 1.5], [2, 0.9], [3, 0.6]] as const) puffs.add(at.x + (r(n + 20) - 0.5) * high * 0.5, at.y + high * (0.95 - 0.25 * n * r(n + 30)), at.z, { look: 'halo', size: high * s * 1.7, color: [0.72, 0.8, 1.25], alpha: 0.42 * blink, glow: 1, haze });
  if (bolt) {
    const line = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, n: number, wide: number, salt: number) => {
      let a = { x: x0, y: y0, z: z0 };
      for (let k = 1; k <= n; k++) {
        const u = k / n, loose = k === n ? 0 : high * 0.055, b = { x: mix(x0, x1, u) + (r(salt + k) - 0.5) * 2 * loose, y: mix(y0, y1, u), z: mix(z0, z1, u) + (r(salt + k + 40) - 0.5) * 2 * loose };
        puffs.beam(a, b, { look: 'beam', size: wide * 5, color: [0.55, 0.68, 1.3], alpha: 0.5 * blink, glow: 1, haze });
        puffs.beam(a, b, { look: 'beam', size: wide, color: [2.4, 2.6, 3], alpha: blink, glow: 1, haze });
        a = b;
      }
    };
    const wide = Math.max(0.7, d * 0.0022), tx = at.x + (r(50) - 0.5) * high * 0.5, tz = at.z + (r(51) - 0.5) * high * 0.5;
    line(tx, at.y + high, tz, at.x, at.y, at.z, 9, wide, 100);
    line(mix(tx, at.x, 0.45), at.y + high * 0.55, mix(tz, at.z, 0.45), at.x + (r(52) - 0.5) * high * 0.8, at.y + high * 0.22, at.z + (r(53) - 0.5) * high * 0.5, 5, wide * 0.6, 200);
    puffs.add(at.x, at.y + 2, at.z, { look: 'halo', size: 40 + d * 0.03, color: [0.75, 0.85, 1.3], alpha: 0.6 * blink, glow: 1, haze });
  }
  return blink;
}

/** Heavy clouds over a place, seen from everywhere. */
export function ceiling(field: Field, at: { x: number; z: number }, radius: number, strength: number, tone = 0.24): void {
  const ground = field.height(at.x, at.z), dim = tone * (1 - 0.72 * field.night), { direction } = field.weather;
  for (let k = 0; k < 40; k++) {
    const a = k * 2.4, r = radius * Math.sqrt((k + 0.5) / 40), x = at.x + Math.sin(a) * r, z = at.z + Math.cos(a) * r, size = radius * (0.42 + 0.16 * random(k, 3, 5)), d = Math.hypot(x - field.eye.x, z - field.eye.z);
    field.puffs.add(x + direction.x * 14 * Math.sin(field.time * 0.03 + k), ground + 330 + 60 * random(k, 1, 5) + 0.12 * r, z, { look: k % 4 ? 'smoke' : 'dust', size, spin: k + field.time * 0.006, color: [dim, dim * 1.04, dim * 1.16], alpha: clamp(0.88 * strength), haze: field.haze(d, 7000) * 0.75 });
  }
  void SMOKE;
}
