import { fbm, smoothstep } from '../../noise';
import type { Land } from '../ground';

/** The canyon of the leap, cut in two by an island of rock; z grows along the road. */
export const CANYON = { near: 0, isle: 46, back: 84, far: 124, deep: 26 };
export const ISLE = { half: 30 };
export const ALLEY = { x: -64, z: -40 };
export const PUMP = { x: 58, z: -46 };

const wobble = (x: number, seed: number) => (Math.abs(x) < 9 ? 0 : smoothstep(9, 26, Math.abs(x))) * (7 * fbm(x * 0.045, seed, 3, seed) + 3.4 * fbm(x * 0.16, seed * 3, 2, seed + 2));
/** m inside the void, from the closest edge: negative on firm ground. */
export function depthIn(x: number, z: number): number {
  const near = CANYON.near + wobble(x, 3), far = CANYON.far + wobble(x, 7), whole = Math.min(z - near, far - z);
  // The island: a table with rounded ends.
  const cz = (CANYON.isle + CANYON.back) / 2, dz = (CANYON.back - CANYON.isle) / 2, dx = ISLE.half + 3 * fbm(z * 0.14, 5, 2, 9), ex = Math.max(0, Math.abs(x) - (dx - dz)), out = Math.hypot(ex, Math.abs(z - cz)) - dz + (Math.abs(x) < 9 ? 0 : 1.4 * fbm(x * 0.2, z * 0.2, 2, 6));
  return Math.min(whole, Math.abs(x) < dx - dz ? Math.abs(z - cz) - dz : out);
}
/** 0 at the rim, 1 on the floor, by beds of rock: steep, a ledge, steep again. */
function fallen(m: number): number {
  if (m <= 0) return 0;
  const t = Math.min(1, m / 9), beds = 4, k = Math.floor(t * beds), part = t * beds - k;
  return Math.min(1, (k + smoothstep(0, 0.62, part)) / beds);
}
const road = (x: number, z: number) => (z < CANYON.isle - 20 || z > CANYON.far - 1 ? 1 : 0) * (1 - smoothstep(3.6, 5.6, Math.abs(x) + 0.7 * fbm(x * 0.4, z * 0.12, 2, 3)));

export const CANYON_LAND: Land = {
  biome: 5, cell: 1.5, sight: 1500,
  height(x, z) {
    const m = depthIn(x, z), away = Math.hypot(x, z - 40), far = smoothstep(150, 330, Math.max(Math.abs(x) * 0.8, Math.abs(z - 40) - 40));
    const flat = 1 - smoothstep(4, 14, Math.abs(x)), beside = Math.min(1, 0.25 + 0.75 * (1 - flat));
    // Mesas on the horizon, never where one plays.
    const table = smoothstep(0.12, 0.2, fbm(x * 0.0052, z * 0.0052, 3, 21)) * smoothstep(210, 420, away) * 46;
    const ground = far * (3 + 9 * fbm(x * 0.009, z * 0.009, 3, 11)) + 0.35 * beside * fbm(x * 0.06, z * 0.06, 3, 2) + table * (0.8 + 0.2 * smoothstep(0.24, 0.3, fbm(x * 0.0052, z * 0.0052, 3, 21)));
    // The road rises to the rim: whoever comes fast is thrown a little.
    const lip = 1.3 * smoothstep(-26, -2, z) * (z < 8 ? 1 : 0) * flat;
    return ground + lip - (CANYON.deep + 3 * fbm(x * 0.03, z * 0.03, 2, 14)) * fallen(m);
  },
  surface(x, z) {
    const m = depthIn(x, z);
    return { rock: smoothstep(-1.5, 1, m) * (1 - 0.7 * smoothstep(10, 14, m)), gravel: 0.35, heat: 0.6, dirt: 0.6 * road(x, z) };
  },
  tint(x, z) {
    const m = depthIn(x, z);
    if (m > 0.3 && m < 10.5) { // the beds, seen from the side
      const bed = Math.sin(m * 3.3 + 0.6 * fbm(x * 0.1, z * 0.1, 2, 8)) * 0.5 + 0.5;
      return [0.42 + 0.14 * bed, 0.17 + 0.09 * bed, 0.075 + 0.05 * bed, 0.75];
    }
    const r = road(x, z);
    if (r < 0.02) return null;
    const rut = Math.exp(-(((Math.abs(x) - 1.15) / 0.42) ** 2));
    return [0.5 - 0.12 * rut, 0.29 - 0.08 * rut, 0.15 - 0.05 * rut, 0.8 * r];
  },
};
