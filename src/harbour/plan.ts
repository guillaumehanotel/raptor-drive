import { Way } from '../architecture/street';
import { fbm, smoothstep } from '../noise';
import type { Form } from './hull';

/**
 * PORT-À-SEC AS IT IS DRAWN BY HAND. Metres, in a frame of its own: the picture is taken from the origin, looking toward -z;
 * +x to the right, where the sea was. y = 0 is the bed of the sea, far from the quays; the quay is QUAY higher.
 */
export const QUAY = 3;
/** m: beyond it, the land is that of whoever sets the town down. */
export const RADIUS = 250;
/** The great cargo on its cradles: where its stem is, and the way it goes from there. */
export const CARGO = { x: -28.7, z: -17.5, yaw: 0.96, keel: QUAY + 7.5, form: { long: 122, beam: 22, depth: 16.5, rake: 9, counter: 9, sheer: [3.4, 1.8], bow: [0.34, 0.2], run: [0.32, 0.15], bilge: 3, flare: 0.22 } satisfies Form } as const;
/** From the frame of the cargo (x from the stem, z to its lit side) to that of the town. */
export const aboard = (x: number, z: number): [number, number] => [CARGO.x + x * Math.cos(CARGO.yaw) + z * Math.sin(CARGO.yaw), CARGO.z - x * Math.sin(CARGO.yaw) + z * Math.cos(CARGO.yaw)];
/** The door cut in its side, m from the stem, m over the keel. */
export const GATE = { x: 62, wide: 9, low: 1.1, high: 9.4, floor: 1.1, deep: 17 } as const;
const [gx, gz] = aboard(GATE.x, 11), nx = Math.sin(CARGO.yaw), nz = Math.cos(CARGO.yaw);
/** Before the door: a terrace over the bed of the sea. */
export const LANDING = { x: gx + nx * 7, z: gz + nz * 7, y: CARGO.keel + GATE.floor, half: 7.4 } as const;

/** The road: along the quay from the south, then up around the market to the door of the ship. */
export const WAY = new Way([[7, 128], [6, 96], [5, 66], [3.4, 40], [1.6, 20], [0.3, 6], [-0.5, -6], [-0.6, -17], [1.2, -27.5], [5.8, -36.5], [12.4, -44], [18.6, -50.2], [LANDING.x + 0.4, LANDING.z + 1.5]]);
export const ROAD = { half: 2.9, start: WAY.locate(-0.5, -12, 9)!.s, end: WAY.length } as const;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** m: the height of the road, `s` along it. */
export function roadLevel(s: number): number {
  const up = Math.max(0, Math.min(1, (s - ROAD.start) / (ROAD.end - 5 - ROAD.start))), arrive = smoothstep(30, 2, s);
  return lerp(QUAY + (LANDING.y - QUAY) * (up * up * (2.2 - 1.2 * up) * 0.6 + up * 0.4), 0.25, arrive);
}
/** Half the width of what is paved, on the left and on the right: the yard where one parks. */
export function paved(s: number): [left: number, right: number] {
  const z = WAY.at(s).z, yard = smoothstep(-4.2, -1.4, z) * (1 - smoothstep(15, 22, z));
  return [ROAD.half - 1.25 * smoothstep(-3, 1, z) * smoothstep(22, 9, z), ROAD.half + 4.6 * yard];
}

/** Distance to a rounded box, negative inside. */
const block = (x: number, z: number, x0: number, z0: number, x1: number, z1: number, r: number) => { const a = Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + r, b = Math.abs(z - (z0 + z1) / 2) - (z1 - z0) / 2 + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; };
/** m from the edge of the quay, negative on it. */
export const quayEdge = (x: number, z: number): number => Math.min(block(x, z, -24, -41, 1.5, 70, 5), block(x, z, -14, -6, 8.6, 16, 3), block(x, z, 0, 60, 14, 96, 4));
/** The second ship, on its shelf of salt: its stem, the way it goes from there, its keel. */
export const LIGHT = { x: 97, z: -86, yaw: Math.PI - 0.42, y: QUAY + 6.2, form: { long: 66, beam: 14, depth: 11.5, rake: 7, counter: 5, sheer: [3.6, 1.2], bow: [0.36, 0.24], run: [0.34, 0.18], bilge: 2, flare: 0.28 } satisfies Form } as const;
/** The crane one lives in, and where its jib goes. */
export const CRANE = { x: 31.5, z: -55, yaw: -0.35 } as const;
/** m from the edge of the shelf, negative on it: an old bank that the sea has cut. */
export function shelfEdge(x: number, z: number): number { return Math.min(Math.hypot((x - 92) * 0.72, z + 112) - 44 + 5 * Math.sin(x * 0.09) + 3 * Math.sin(z * 0.17 + 1), Math.hypot((x - 150) * 0.6, z + 60) - 42 + 4 * Math.sin(z * 0.11)); }
export const SHELF = QUAY + 2.6;
/** The swimming school: an empty basin sunk in the salt. */
export const SCHOOL = { x: 24, z: 30, yaw: -0.35 } as const;

/** The house of the new door, and those of the bottom: x, z, yaw. */
export const VASES = { x: 23, z: 62, yaw: 0.35 } as const;
export const LOW_HOUSES: readonly [x: number, z: number, yaw: number][] = [[36, 57, 0.1], [34, 75, 2.7], [21, 80, 2.9], [47, 66, -0.5], [49, 82, 3.4], [61, 58, 0.2], [17, 97, 2.6], [36, 95, 0.4], [62, 76, 2.9]];
/** The boats of the graveyard that have a place of their own: model, x, z, yaw, size. */
export const WRECKS: readonly [model: 0 | 1 | 2 | 3, x: number, z: number, yaw: number, size: number][] = [[0, 15, -10, 2.5, 1], [1, 25, -20, 2.75, 1], [2, 38, -13, 2.2, 1], [0, 22, -5, 0.4, 0.9], [0, 31, -31, 2.9, 1.1], [3, 66, -24, 2.9, 1], [1, 52, 8, 2.4, 1.15], [2, 70, 26, 2.8, 0.95], [3, 112, 34, 2.3, 1.2], [3, 150, -30, 0.5, 1.1], [0, 44, 0, 2.7, 1]];

/** The land under the town, a pure function: 0 at RADIUS and beyond, but for the breath of the salt. */
export function harbourLand(x: number, z: number): number {
  const far = Math.hypot(x, z), rim = 1 - smoothstep(RADIUS * 0.72, RADIUS, far);
  if (rim <= 0) return 0;
  let y = 0.3 * fbm(x * 0.014, z * 0.014, 2, 21) + 0.03 * fbm(x * 0.13, z * 0.13, 2, 4);
  // The bed goes down gently from the quay to the open sea.
  const quay = quayEdge(x, z);
  if (quay < 26) y = lerp(QUAY - 0.12, y, quay < 0 ? 0 : z > -30 && x > 0 ? smoothstep(-0.8, lerp(22, 1.6, smoothstep(15, 23, z)), quay) : smoothstep(-0.6, 1.4, quay));
  const shelf = shelfEdge(x, z);
  if (shelf < 3) y = lerp(SHELF + 0.5 * fbm(x * 0.05, z * 0.05, 2, 7), y, smoothstep(-2.6, 0.6, shelf));
  const near = WAY.locate(x, z, 16);
  if (near) {
    const { s, off } = near, level = roadLevel(s) - 0.2, side = Math.abs(off) - (off > 0 ? paved(s)[0] : paved(s)[1]);
    if (level > QUAY + 0.2) y = lerp(level, y, smoothstep(-0.3, 1.6, side)); else if (side < 9) y = lerp(Math.min(level, y + 9), y, smoothstep(0.2, 8, side) * (s > 34 ? 0 : 1) + (s > 34 ? smoothstep(0, 0.6, side) : 0));
  }
  const landing = Math.hypot(x - LANDING.x, z - LANDING.z) - LANDING.half;
  if (landing < 2) y = Math.max(y, lerp(LANDING.y - 0.4, y, smoothstep(-0.6, 1.5, landing)));
  const pool = Math.hypot(x - SCHOOL.x, z - SCHOOL.z);
  if (pool < 20) y = lerp(0.85, y, smoothstep(12.5, 19, pool));
  return y * rim;
}
/** Where one stands: the road, the landing and the door before the land. */
export function floorAt(x: number, z: number): number | undefined {
  const cx = (x - CARGO.x) * Math.cos(CARGO.yaw) - (z - CARGO.z) * Math.sin(CARGO.yaw), cz = (x - CARGO.x) * Math.sin(CARGO.yaw) + (z - CARGO.z) * Math.cos(CARGO.yaw);
  if (Math.abs(cx - GATE.x) < GATE.wide / 2 + 2 && cz > 11 - GATE.deep && cz < 12) return LANDING.y;
  if (Math.hypot(x - LANDING.x, z - LANDING.z) < LANDING.half - 0.3) return LANDING.y;
  const near = WAY.locate(x, z, 9);
  if (near && near.s > 2) { const [left, right] = paved(near.s); if (near.off < left && near.off > -right) return roadLevel(near.s); }
  return quayEdge(x, z) < -0.8 ? QUAY : undefined;
}
/** The salt of the bed: white, rose where it is thin, red where the wind has bared the rock. Linear colour, then its share. */
export function harbourSoil(x: number, z: number): [r: number, g: number, b: number, share: number] | null {
  const far = Math.hypot(x, z);
  if (far > RADIUS * 1.6) return null;
  const share = 1 - smoothstep(RADIUS, RADIUS * 1.6, far), thin = smoothstep(0.05, 0.45, fbm(x * 0.03, z * 0.03, 3, 11)), fine = fbm(x * 0.2, z * 0.2, 2, 3);
  const pan = 0.86 + 0.16 * fbm(x * 0.07, z * 0.07, 3, 21) + 0.14 * fine; // damp hollows, dry backs
  return [(0.86 - 0.14 * thin) * pan, (0.86 - 0.36 * thin) * pan, (0.7 - 0.32 * thin) * pan, share];
}
/** m along the road: where it leaves the quay. Then the lengths of rock it climbs on, on each side. */
export const BEND = WAY.locate(-0.5, -14, 9)!.s;
export const BANKS: [from: number, to: number, side: 1 | -1][] = [];
for (let s = BEND + 9; s < WAY.length - 9; s += 6) BANKS.push([s, Math.min(WAY.length - 8, s + 6), -1]);
for (let s = BEND + 22; s < WAY.length - 12; s += 6) BANKS.push([s, Math.min(WAY.length - 9, s + 6), 1]);
