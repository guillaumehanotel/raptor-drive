import * as THREE from 'three';
import { smoothstep } from '../noise';
import type { P2 } from '../architecture/mesh';

/**
 * Les Trois-Gouttes, seen from the road: the station on the left, the bakery on the right, the canal between them.
 * In its own frame: x to the right, z toward the road, y = 0 the level of the court.
 */
export interface Site { at: THREE.Vector3; heading: number }
export const RADIUS = 64; // m, where the land is its own again

export const PLACE = {
  canopy: [-5, 1], garage: [-9.5, -6], bakery: [20.8, -4.5], pump: [-17, 7.4], break: [-7.2, 9.3], tower: [-19.5, 0], fallen: [-20.4, 7.2],
  valve: [-13.4, -8.2], hook: [-14.6, -5.75], crates: [27.5, 3.2], counter: [18.4, -3.6], tree: [6.5, -9.5], park: [-31, 15], bridge: [11.9, 0.6],
} satisfies Record<string, P2>;
export const ROOF = 3.86;

const line = new THREE.CatmullRomCurve3([[-1.8, 9.3], [3.5, 9.2], [8.8, 6.6], [11.6, 1.2], [12.2, -5.5], [10.4, -13], [9.6, -21], [13.5, -30], [22, -40]].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
export const CANAL: P2[] = line.getSpacedPoints(110).map(({ x, z }) => [x, z]);
export const CANAL_LONG = line.getLength();
export const DEEP = 1.15, HALF = 1.25; // m, of the floor and to the walls
const ROADS: { line: P2[]; half: number }[] = [
  { half: 3.6, line: [[-150, 46], [-90, 30], [-45, 22], [0, 20.5], [45, 22], [90, 30], [150, 46]] },
  { half: 2.6, line: [[-30, 20], [-26, 12], [-21, 6], [-12, 3], [2, 3.5], [7, 0]] },
];

/** Distance to a broken line, and how far along it, 0..1. */
export function along(path: P2[], x: number, z: number): [gap: number, t: number] {
  let gap = Infinity, t = 0;
  for (let k = 0; k + 1 < path.length; k++) {
    const [ax, az] = path[k], bx = path[k + 1][0] - ax, bz = path[k + 1][1] - az, s = Math.min(1, Math.max(0, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz))), d = Math.hypot(x - ax - bx * s, z - az - bz * s);
    if (d < gap) { gap = d; t = (k + s) / (path.length - 1); }
  }
  return [gap, t];
}

/** What the wind brought in eleven years: x, z, width, depth, height, turn. */
const DRIFTS = [
  [-3.2, 4.6, 3.4, 2.2, 1.0, 0.3], [3.4, 3.8, 3, 1.9, 0.85, -0.2], [-10.5, -4.6, 4.2, 1.8, 1.05, 0.1], [-16.5, -4, 3, 2.6, 1.3, 0.8], [15.4, -2.4, 3.2, 2.6, 1.55, 0.7], [23.6, -2.6, 3.6, 1.7, 0.8, -0.2],
  [27, -5, 3.4, 4.6, 1.9, 0.2], [0.5, -6, 5, 3, 0.9, 0.5], [-28, -6.5, 4.4, 2.4, 1.2, 0.1], [-2, -19, 5, 3, 1.3, -0.3], [20, 5, 4.6, 2.4, 0.7, 0.2], [-24, 12, 5, 2, 0.5, 0.4], [6, 13, 6, 1.8, 0.55, -0.1],
];
/** The relief of the place itself, whatever the wind does: x, z, width, depth, height, turn. It closes the view behind the roofs. */
const HILLS = [
  [38, -20, 15, 20, 3.4, 0.2], [-42, -22, 15, 18, 3.0, -0.3], [4, -47, 30, 11, 4.6, 0.1], [-22, -36, 14, 9, 2.4, 0.25], [27, -9, 7, 6.5, 1.5, -0.2], [44, 6, 13, 10, 1.5, 0.3], [-46, 4, 12, 9, 1.1, -0.2],
];
const HOME = 4.6; // m kept clear of the canal by the relief around

/** Height of the land once the relay stands on it. `base`: what was there, in the world; `sand`: 1 = eleven years without a broom. */
export function shape(site: Site, x: number, z: number, base: number, sand: number): number {
  const [u, v] = local(site, x, z), far = Math.hypot(u, v);
  if (far > RADIUS) return base;
  const flat = 1 - smoothstep(RADIUS * 0.62, RADIUS, far);
  let y = 0.045 * Math.sin(u * 0.4 + v * 0.13) * Math.sin(v * 0.31);
  const [gap] = along(CANAL, u, v);
  if (sand > 0) for (const [dx, dz, w, d, h, turn] of DRIFTS) {
    const a = u - dx, b = v - dz, p = (a * Math.cos(turn) + b * Math.sin(turn)) / w, q = (b * Math.cos(turn) - a * Math.sin(turn)) / d, r = p * p + q * q;
    if (r < 1) y += h * sand * (1 - r) ** 2 * (1 + 0.25 * p);
  }
  for (const [dx, dz, w, d, h, turn] of HILLS) {
    const a = u - dx, b = v - dz, p = (a * Math.cos(turn) + b * Math.sin(turn)) / w, q = (b * Math.cos(turn) - a * Math.sin(turn)) / d, r = p * p + q * q;
    if (r < 1) y += h * (1 - r) ** 2 * (1 + 0.2 * Math.sin(p * 4 + q * 3));
  }
  if (gap < HOME) y *= smoothstep(1.7, HOME, gap);
  if (gap < 1.62) y = -(DEEP + 0.35) + sand * (0.75 + 0.3 * Math.sin(u * 0.7 + v * 0.9)) * (1 - 0.35 * (gap / 1.62) ** 2);
  return base + (site.at.y + y - base) * flat;
}
export function local({ at, heading }: Site, x: number, z: number): P2 {
  const dx = x - at.x, dz = z - at.z, sin = Math.sin(heading), cos = Math.cos(heading);
  return [dx * cos - dz * sin, dx * sin + dz * cos];
}
export function world({ at, heading }: Site, [x, z]: readonly number[], y = 0, target = new THREE.Vector3()): THREE.Vector3 {
  const sin = Math.sin(heading), cos = Math.cos(heading);
  return target.set(at.x + x * cos + z * sin, at.y + y, at.z - x * sin + z * cos);
}
/** 0..1: tar of the road, trodden earth of the court. */
export function paving(site: Site, x: number, z: number): { asphalt: number; dirt: number } {
  const [u, v] = local(site, x, z);
  if (Math.hypot(u, v) > 160) return { asphalt: 0, dirt: 0 };
  const [a] = along(ROADS[0].line, u, v), [b] = along(ROADS[1].line, u, v);
  return { asphalt: 0.85 * smoothstep(ROADS[0].half + 0.4, ROADS[0].half - 0.4, a), dirt: Math.max(0.75 * smoothstep(ROADS[1].half + 1.6, ROADS[1].half - 1, b), 0.6 * smoothstep(13, 9, Math.hypot((u + 3) * 0.8, v + 1))) };
}
/** The ground drinks: darker and greener along the canal. Null where it is still sand. */
export function moss(site: Site, x: number, z: number, sand: number): [number, number, number, number] | null {
  if (sand > 0.95) return null;
  const [u, v] = local(site, x, z);
  if (Math.hypot(u, v) > RADIUS) return null;
  const [gap] = along(CANAL, u, v), share = (1 - sand) * smoothstep(7.5, 1.8, gap + 1.2 * Math.sin(u * 0.9) * Math.sin(v * 0.7)) * 0.8;
  return share < 0.02 ? null : [0.13, 0.15, 0.045, share];
}
