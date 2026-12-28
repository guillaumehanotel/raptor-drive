import { fbm, smoothstep } from '../noise';
import type { P3 } from '../architecture/mesh';

/**
 * Pete's garage, in its own frame: the middle of the truck door at the origin, on the ground, the door looking along +z.
 * The road passes in front, along x.
 */
export type State = 0 | 1 | 2;
/** m: beyond it, nothing of the place. */
export const RADIUS = 46;
/** The hall: outside width, depth, thickness of its walls, its floor. */
export const HALL = { w: 7.9, d: 9.4, wall: 0.44, floor: 0.06 } as const;
export const DOOR = { w: 3.3, h: 2.65, rise: 0.5 } as const;
/** The two round windows. */
export const EYES = { x: 1.22, y: 3.72, r: 0.4 } as const;
/** The hat: its middle, half its brim along x and z. It leans a little, as he wears his. */
const HAT = { z: -4.7, a: 5.75, b: 6.85 } as const;
/** The room he sleeps in: a caravan whose side has been cut open and set against the wall. */
export const CARAVAN = { x0: -6.35, x1: -3.75, z0: -7.9, z1: -3.1, h: 2.42 } as const;
/** The lean-to, on the other side: its posts, and the arch that leads to it. */
export const SHED = { x: 8.1, z0: -8.6, z1: -1.9 } as const;
export const ARCH = { z: -6.75, w: 2.3, h: 2.25 } as const;
export const ROAD = { z: 17.5, half: 2.6 } as const;
/** Where the truck sleeps, its nose to the wall. */
export const BAY = { x: 0.15, z: -3.35 } as const;

const wide = (c: number, s: number) => (Math.abs(c) ** 2.5 + Math.abs(s) ** 2.5) ** (-1 / 2.5);
/** From the crown (0.34) to the rim (1), at an angle: 0 looks at the road, a quarter turn at +x. */
export function brim(turn: number, out: number): P3 {
  const s = Math.sin(turn), c = Math.cos(turn), k = out * (1 + (wide(c, s) - 1) * smoothstep(0.4, 0.95, out)), x = HAT.a * s * k, z = HAT.z + HAT.b * c * k;
  const side = s * s, up = 5.0 - 1.02 * smoothstep(0.3, 0.86, out) + (0.34 + 0.5 * side) * Math.max(0, (out - 0.8) / 0.2) ** 2 + 0.42 * Math.max(0, c) ** 5 * smoothstep(0.45, 1, out);
  return [x, up + 0.045 * x - 0.02 * (z - HAT.z) + 0.05 * Math.sin(turn * 3 + 1) * out, z];
}
/** Height of the hat over a point. */
export function hatOver(x: number, z: number): number {
  const u = x / HAT.a, v = (z - HAT.z) / HAT.b, turn = Math.atan2(u, v), far = Math.hypot(u, v);
  let out = far;
  for (let k = 0; k < 5; k++) out = far / (1 + (wide(Math.cos(turn), Math.sin(turn)) - 1) * smoothstep(0.4, 0.95, out));
  return brim(turn, Math.min(1, out))[1];
}
/** The crown, from its foot (0) to its top (1): taller than wide, pinched where fingers take it. */
export function crown(turn: number, up: number, off = 0): P3 {
  const s = Math.sin(turn), c = Math.cos(turn), slim = 0.43 - 0.1 * up - 0.33 * Math.max(0, (up - 0.72) / 0.28) ** 2.2, pinch = 1 - 0.2 * smoothstep(0.45, 0.9, up) * Math.max(0, Math.cos((Math.abs(turn > Math.PI ? turn - Math.PI * 2 : turn) - 0.75) * 2.1)) ** 2;
  const x = HAT.a * s * slim * pinch * 1.04 + s * off, z = HAT.z + HAT.b * c * slim * pinch + c * off, y = 4.88 + 3.65 * up - 0.5 * Math.max(0, (up - 0.86) / 0.14) ** 2;
  return [x + 0.09 * up, y + 0.045 * x - 0.02 * (z - HAT.z), z + 0.1 * up];
}

// --- The land -------------------------------------------------------------------------------------------------------

const far = (x: number, z: number) => Math.max(0, Math.max(Math.abs(x + 0.5) - 13, Math.max(-12.5 - z, z - ROAD.z - 1)));
/** Flat where one walks and drives; dunes around; behind, the foot of a rock. 0 at the door. */
export function homeLand(x: number, z: number): number {
  const out = far(x, z), away = smoothstep(0, 16, out), road = Math.exp(-(((z - ROAD.z) / 5.5) ** 2));
  const dunes = 1.5 * fbm(x * 0.045 + 7, z * 0.045, 3, 21) + 3.4 * fbm(x * 0.012, z * 0.012 + 4, 3, 5);
  const rock = 7.5 * smoothstep(-14, -33, z + 0.22 * x) * Math.exp(-(((x + 5) / 27) ** 2)) * (0.75 + 0.5 * fbm(x * 0.07, z * 0.07, 2, 8)), field = 0.13 * fbm(x * 0.24, z * 0.24, 3, 3) * smoothstep(9, 15, Math.hypot(x, z - 3)) * (1 - road);
  // The road has pushed its edges up; the wheels have sunk.
  const edge = 0.2 * Math.exp(-(((Math.abs(z - ROAD.z) - ROAD.half - 0.9) / 0.75) ** 2)) * (0.6 + 0.8 * fbm(x * 0.2, z * 0.2, 2, 12)) * (1 - gap(x, z)), sunk = Math.abs(z) < 40 && z > 1 ? 0.075 * ruts(x, z) : 0;
  return away * (1 - 0.86 * road) * dunes + rock * smoothstep(0, 8, out) + field + Math.max(0, edge) - sunk;
}
/** Where the ways into the yard cut the edge of the road. */
const gap = (x: number, z: number): number => (z < ROAD.z ? Math.exp(-(((Math.abs(x - BAY.x) - 8.6) / 3.4) ** 4)) : 0);
/** What the wheels have worn: 0..1. */
export function ruts(x: number, z: number): number {
  const twin = (off: number, wide = 0.2) => Math.exp(-(((Math.abs(off) - 0.78) / wide) ** 2));
  const road = twin(z - ROAD.z - 0.35 * Math.sin(x * 0.045), 0.24) * 0.95;
  // Two ways into the yard, from each side of the road, which meet before the door.
  let yard = 0;
  if (z > -0.6 && z < ROAD.z) for (const s of [-1, 1]) { const t = Math.max(0, z - 4) / (ROAD.z - 4), at = BAY.x + s * 11.5 * t ** 2.1, slope = (s * 11.5 * 2.1 * t ** 1.1) / (ROAD.z - 4); yard = Math.max(yard, twin((x - at) / Math.hypot(1, slope)) * (0.95 - 0.2 * t)); }
  return Math.max(road, yard);
}
/** Oil and water on the ground of the yard: x, z, radius, how dark. */
const STAINS = [[0.5, 2.3, 0.75, 0.5], [-0.8, 4.4, 0.45, 0.42], [1.6, 5.9, 0.4, 0.4], [5.3, 6.5, 0.6, 0.45], [6.9, 4.4, 0.55, 0.3], [4.9, 1.0, 0.8, 0.36], [3.1, 8.2, 0.3, 0.35], [-2.9, 6.4, 0.42, 0.38]] as const;
/** The yard, beaten by feet and wheels: 0..1. */
export const beaten = (x: number, z: number): number => { const u = (x - 0.6) / 7.4, v = (z - 4.6) / 6.6, n = 0.32 * fbm(x * 0.33 + 3, z * 0.33, 3, 17); return z < -0.5 ? 0 : 1 - smoothstep(0.55, 1.1, Math.hypot(u, v) + n); };
/** Colour of the earth and how much of it, for a ground that asks. */
export function homeSoil(x: number, z: number): [number, number, number, number] {
  const n = fbm(x * 0.05, z * 0.05, 3, 31), road = Math.exp(-(((z - ROAD.z) / (ROAD.half + 0.8)) ** 4)), rock = smoothstep(2.4, 6.5, homeLand(x, z)) * smoothstep(-10, -18, z), near = Math.abs(z) < 40 && Math.abs(x) < 120, worn = near ? ruts(x, z) : 0;
  let k = (1 + 0.16 * n) * (1 - 0.34 * worn), red = 1, blue = 1;
  if (Math.abs(x) < 16 && z > -14 && z < 16) {
    // Packed, darker and redder than what the wind brings; wheels have turned on it from the door to the pump.
    const packed = beaten(x, z), arc = x < 4.8 && z > 2 ? Math.exp(-(((Math.abs(Math.hypot(x - 4.65, z - 2) - 4.4) - 0.72) / 0.2) ** 2)) : 0, back = x > -4.8 && x < 0.4 && z > 2 ? Math.exp(-(((Math.abs(Math.hypot(x + 4.6, z - 2.4) - 4.6) - 0.72) / 0.2) ** 2)) : 0;
    k *= 1 - 0.27 * packed - 0.2 * Math.max(arc, back) * packed; blue = 1 - 0.1 * packed;
    for (const [sx, sz, r, dark] of STAINS) { const d = Math.hypot(x - sx, z - sz) / r + 0.25 * fbm(x * 1.7, z * 1.7, 2, 9); if (d < 1.5) { const s = 1 - smoothstep(0.35, 1.25, d); k *= 1 - dark * s; red -= 0.06 * s; } }
  }
  return [(0.6 + 0.06 * road - 0.2 * rock) * k * red, (0.36 + 0.05 * road - 0.18 * rock) * k, (0.2 + 0.045 * road - 0.1 * rock) * k * blue, 1];
}
/** Is one under its roofs, or on its floor? */
export const within = (x: number, z: number): boolean => (Math.abs(x) < HALL.w / 2 - 0.1 && z < 0.12 && z > -HALL.d + 0.1) || (x > CARAVAN.x0 + 0.1 && x < -HALL.w / 2 + 0.2 && z > CARAVAN.z0 + 0.1 && z < CARAVAN.z1 - 0.1);
/** The floor at a point, if there is one. */
export const floorAt = (x: number, z: number): number | undefined => (within(x, z) ? HALL.floor : undefined);
