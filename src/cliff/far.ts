import { boulder } from '../architecture/clay/masonry';
import { noise, rule } from '../architecture/clay/sdf';
import type { Builder, Look, P3, Tone } from '../architecture/mesh';
import { BED, cliffLand, ease, EDGE, northZ, QUAY, riverZ, roadZ } from './plan';
import { strataAt } from './rock';

const WATER: Look = { color: 0x9fd0d6, kind: 'water', glow: 0.16, ghost: true };
/** Half the width of the river. */
export const riverHalf = (x: number): number => 3.1 + 0.8 * Math.sin(x * 0.05) + 5 * ease(60, 260, Math.abs(x + 40));
/** The bottom of the gorge: gravel, its bars, the river that shines between them. */
export function floor(b: Builder): void {
  const X0 = -640, X1 = 320, nx = 200, xAt = (t: number) => X0 + (X1 - X0) * t, level = (x: number, z: number) => { const bank = ease(0.75, 1.9, Math.abs(z - riverZ(x)) / riverHalf(x)); const flat = ease(24, 14, Math.hypot(x - QUAY[0], z - QUAY[2])); return BED + 0.4 + bank * (1 - flat) * (2.4 + 0.8 * noise(x * 0.09, 1, z * 0.09) + 1.2 * noise(x * 0.03, 4, z * 0.05)) + bank * flat * 2.85; };
  const land = (from: (x: number) => number, to: (x: number) => number, n: number) => b.sheet((u, v): P3 => { const x = xAt(u), z = from(x) + (to(x) - from(x)) * v; return [x, Math.max(level(x, z), cliffLand(x, z) + 0.15), z]; }, nx, n, 0.2, { color: 0xa8674c, kind: 'sand', ghost: true }, undefined, (u, v) => { const x = xAt(u), z = from(x) + (to(x) - from(x)) * v, damp = 1 - ease(1, 2.2, Math.abs(z - riverZ(x)) / riverHalf(x)), green = noise(x * 0.05, 9, z * 0.08); return damp > 0.5 ? 0x6d4a38 : green > 0.2 ? 0x5f7034 : green > 0.05 ? 0x7d6038 : 0x8a5040; });
  land((x) => roadZ(x) - EDGE + 4, riverZ, 12); land(riverZ, (x) => northZ(x) - 6, 12);
  b.sheet((u, v): P3 => { const x = xAt(u), z = riverZ(x) + (0.5 - v) * 2 * riverHalf(x) * 1.25; return [x, BED + 1.5, z]; }, nx, 3, 0.05, WATER);
  for (let k = 0; k < 46; k++) { const x = b.between(-230, 120), side = b.random() < 0.5 ? -1 : 1, z = riverZ(x) + side * riverHalf(x) * b.between(0.8, 3.2), r = b.between(0.7, 2.6); b.at([x, level(x, z) - 0.2 * r, z], b.random() * 6, () => boulder(b, r, { color: 0x9a5540, kind: 'rock' })); }
}
/** Tables of rock on the plateau, toward the evening: [x, z, half length, half width, height over the plateau, turn]. */
const TABLES: readonly [number, number, number, number, number, number][] = [
  [-760, -330, 120, 60, 62, 0.4], [-930, -150, 90, 70, 84, 0.1], [-1180, -420, 190, 90, 96, 0.3], [-1240, 60, 160, 80, 74, -0.2], [-820, 190, 80, 50, 48, 0.2], [-560, -520, 120, 70, 70, 0.7], [-250, -640, 150, 80, 78, 0.1], [240, -560, 130, 70, 60, -0.3], [640, -260, 110, 70, 72, 0.5], [700, 220, 150, 80, 64, 0], [180, 560, 160, 70, 58, 0.2], [-420, 560, 140, 70, 66, -0.3],
];
export function horizon(b: Builder): void {
  const raw = b as unknown as { far: boolean }, far = raw.far, tone: Tone = (x, y, z) => { const c = strataAt(x * 0.4, y * 0.8 - 8, z * 0.4); let own = TONES.get(c); if (!own) TONES.set(c, (own = { color: c, kind: 'rock', wear: 0 })); return own; };
  raw.far = false;
  for (const [x, z, a, c, h, turn] of TABLES) b.at([x, 0, z], turn, () => b.clay(rule((px, y, pz) => {
    const wx = px + x, wz = pz + z, up = (y - 30) / h, slope = up < 0.42 ? (0.42 - up) * 62 : up < 0.6 ? 4 * (0.6 - up) : 0, out = 11 * noise(wx * 0.022, y * 0.006, wz * 0.022) + 5 * noise(wx * 0.06, y * 0.02, wz * 0.06) + 3 * noise(2, y * 0.11, 3);
    return Math.max((Math.hypot(px / a, pz / c) - 1) * Math.min(a, c) * 0.9 - slope - out, y - 30 - h - 3 * noise(wx * 0.03, 5, wz * 0.03), 20 - y);
  }, [-a - 60, 18, -c - 60, a + 60, 40 + h, c + 60], 2.4), tone, { cell: 5, error: 0.9, care: 0.2, bump: 0 }));
  raw.far = far;
}
const TONES = new Map<number, Look>();
