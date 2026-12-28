import { cliffShape, strata } from '../architecture/clay/masonry';
import type { Builder, Look, P3 } from '../architecture/mesh';
import { balk, box, capsule, drift, fence, fuse, H, lampPost, mixed, noise, rock, rope, small, tinted, bollard, coil, smoothClay } from './kit';
import { meet } from '../architecture/clay/sdf';
import { BEND, harbourLand, LANDING, paved, QUAY, ROAD, roadLevel, WAY } from './plan';

/** All that goes along the road, in the frame of the town: its edges, its rails, its lanterns, the rock it climbs on. */
const spot = (s: number, off: number, up = 0): P3 => { const [x, z] = WAY.beside(s, off); return [x, roadLevel(s) + up, z]; };
const WOOD: Look = { color: 0x74462c, kind: 'wood', wear: 0.3 };
export const LONG = WAY.length;
const S = { bend: BEND, quay: WAY.locate(4.5, 60, 12)!.s };

/** A low wall of great stones along an edge, each set by hand, some gone. */
function border(b: Builder, from: number, to: number, side: 1 | -1, h = 0.34): void {
  for (let s = from; s < to; ) {
    const long = b.between(0.7, 1.35), m = s + long / 2, edge = side > 0 ? paved(m)[0] : paved(m)[1], tall = h * b.between(0.8, 1.15);
    s += long;
    if (b.random() < 0.05) continue;
    const [x, y, z] = spot(m, side * (edge + 0.22)); b.at([x, y - 0.35, z], WAY.heading(m) + Math.PI / 2 + b.between(-0.03, 0.03), () => small(b, box(long - 0.03, tall + 0.35, 0.44, 0.07).uneven(0.03, 0.5, Math.floor(m * 7)), { color: tinted(b, 0xc7a491, 0.08), kind: 'stone', wear: 0.16 }, 0.075));
  }
}
function rail(b: Builder, from: number, to: number, side: 1 | -1): void {
  const n = Math.max(1, Math.round((to - from) / 1.75)), line: P3[] = []; for (let k = 0; k <= n; k++) { const s = from + ((to - from) * k) / n; line.push(spot(s, side * ((side > 0 ? paved(s)[0] : paved(s)[1]) + 0.22), 0.1)); }
  fence(b, line, 0.92, WOOD);
}
/** Light that comes from everything at once, under the hull and against the walls: x, y over the quay, z, how far, how much. No lamp is seen there. */
const GLOW: [x: number, y: number, z: number, reach: number, level: number][] = [
  [-8.5, 5, -9, 12, 0.5], [-8, 6, -16, 13, 0.55], [-7, 6, -23, 13, 0.55], [-3.5, 6, -30, 13, 0.5], [-15, 5, -16, 12, 0.4], [-16, 5, -24, 12, 0.4], [-4, 8.5, -21, 14, 0.4], [-9, 8.5, -11, 13, 0.4], [1, 10, -31, 14, 0.4], [6, 12, -41, 14, 0.45],
  [-9.5, 5.5, 0.5, 9, 0.6], [-6.5, 3.6, -1, 8, 0.6], [-12.5, 4.5, -2.5, 9, 0.55], [-3, 3, 1.5, 7, 0.3], [2, 5, -42, 12, 0.5], [10, 7, -40, 11, 0.4], [-9, 5, -36, 13, 0.35], [2, 5, -55, 14, 0.35], [15.5, 13, -62, 13, 0.6],
];
/** `part` 0: along the quay; 1: the climb. */
export function edges(b: Builder, part: number): void {
  if (part === 0) {
    for (const [x, y, z, reach, level] of GLOW) b.lamp([x, QUAY + y, z], reach, level);
    border(b, S.bend - 2, S.bend + 8, -1);
    rail(b, S.bend - 9.5, S.bend - 1.5, -1); rail(b, S.bend, S.bend + 8, -1);
    for (const s of [S.bend - 1, S.bend + 8.6]) { const [x, y, z] = spot(s, -paved(s)[1] - 0.25); b.at([x, y, z], WAY.heading(s), () => lampPost(b, 1.5, 1.25)); }
    for (const s of [S.bend + 12, S.bend + 20]) { const [x, y, z] = spot(s, paved(s)[0] + 0.35); b.at([x, y, z], WAY.heading(s), () => lampPost(b, 1.6, 1.15)); }
    // The quay toward the south: bollards, a rope between them, stones.
    for (let s = S.quay; s < S.bend - 27; s += 7.4) { const [x, y, z] = spot(s, -paved(s)[1] - 0.5); b.at([x, y, z], b.random(), () => bollard(b)); if (Math.round(s) % 3 === 0) b.at([x - 0.7, y, z + 0.5], 0, () => coil(b, 0.36, 5, 0.04)); }
    return;
  }
  const end = LONG - 8;
  border(b, S.bend + 8, end, -1); border(b, S.bend + 27, end, 1);
  rail(b, S.bend + 9.4, end, -1); rail(b, S.bend + 27, end, 1);
  for (let s = S.bend + 17, k = 0; s < end; s += 8.5, k++) { const side = k % 2 ? 1 : -1, [x, y, z] = spot(s, side * ((side > 0 ? paved(s)[0] : paved(s)[1]) + 0.3)); if (side > 0 && s < S.bend + 28) continue; b.at([x, y, z], WAY.heading(s), () => lampPost(b, 1.55, 1.2)); }
  // The landing: a ring of posts, two great lamps at the door.
  const toDoor = Math.atan2(-Math.sin(0.96), -Math.cos(0.96)), line: P3[] = [];
  for (let k = 0; k <= 9; k++) { const a = toDoor + 1.9 - (k / 9) * 2.35 + Math.PI * 1.02 + 0.28; line.push([LANDING.x + Math.sin(a) * (LANDING.half - 0.25), LANDING.y - 0.02, LANDING.z + Math.cos(a) * (LANDING.half - 0.25)]); }
  fence(b, line, 0.95, WOOD);
  for (const k of [2, 6]) b.at(line[k], 0.3, () => lampPost(b, 1.7, 1.25));
}

const BEDS = strata([0, 0.8, 1.9, 2.6, 4, 4.7, 6.2, 8, 10], [0xd9b7b0, 0xb0604e, 0xd8a392, 0x9f4f42, 0xc98476, 0xecdcd8, 0xb0604e, 0xd8a392, 0xe9d8d4], { color: 0, kind: 'rock', wear: 0 });
/** What the road climbs on: an old bank that the sea has gnawed, red under its salt. Around a point of the road, along x, its face toward +z. */
export function bank(b: Builder, from: number, to: number, side: 1 | -1): void {
  const m = (from + to) / 2, [x, y, z] = spot(m, side * ((side > 0 ? paved(m)[0] : paved(m)[1]) + 0.2)), [a, , c] = spot(from, side * ((side > 0 ? paved(from)[0] : paved(from)[1]) + 0.2)), [d, , e] = spot(to, side * ((side > 0 ? paved(to)[0] : paved(to)[1]) + 0.2));
  const yaw = Math.atan2(-(e - c), d - a) + (side > 0 ? Math.PI : 0), long = Math.hypot(d - a, e - c) + 1.6, foot = Math.min(harbourLand(x + Math.sin(yaw) * 5, z + Math.cos(yaw) * 5), y - 0.6), h = y - foot, tilt = ((roadLevel(to) - roadLevel(from)) / (long - 1.6)) * (side > 0 ? -1 : 1);
  b.at([x, foot, z], yaw, () => {
    const shape = cliffShape(b, long, h + 0.05, { deep: 1.6, bed: 1.5, column: 2.6, rough: 0.7, lean: (t: number) => -0.16 * t }).shape;
    smoothClay(b, meet(0.12, shape, box(long + 9, 40, 30, 0.1).at(0, -40, -14.2 + 0.0).at(0, h - 0.3, 0, 0, 0, Math.atan(tilt))), (px, py, pz) => { const own = BEDS(px, py + foot, pz), top = Math.max(0, 1 - (h - py) / 0.7); return { ...own, color: mixed(own.color, 0xf0e4e4, Math.min(0.92, top * 1.2 + 0.25 * Math.max(0, noise(px * 0.8, py * 1.2, pz)))) }; }, 0.19);
    b.at([0, 0, 1.4], 0, () => drift(b, long, 3, Math.min(1.2, h * 0.22), Math.round(from)));
    for (let k = 0; k < 3; k++) b.at([b.between(-long / 2, long / 2), 0, b.between(2, 4)], b.random() * 3, () => rock(b, b.between(0.3, 0.8), 0xb87565));
  });
}
/** The round head of the bank, under the landing. */
export function head(b: Builder): void {
  const n = 7; for (let k = 0; k < n; k++) { const a = -0.62 + (k / (n - 1)) * 2.75, r = LANDING.half + 0.1, x = LANDING.x + Math.sin(a) * r, z = LANDING.z + Math.cos(a) * r, foot = harbourLand(LANDING.x + Math.sin(a) * 12, LANDING.z + Math.cos(a) * 12), h = LANDING.y - foot;
    b.at([x, foot, z], a, () => { smoothClay(b, meet(0.12, cliffShape(b, 5, h, { deep: 1.8, bed: 1.7, column: 2.4, rough: 0.8, lean: (t: number) => -0.14 * t }).shape, box(7, h + 0.8, 30, 0.1).at(0, -1, -14)), (px, py, pz) => { const own = BEDS(px, py + foot, pz), top = Math.max(0, 1 - (h - py) / 0.8); return { ...own, color: mixed(own.color, 0xf0e4e4, Math.min(0.92, top + 0.25 * Math.max(0, noise(px * 0.8, py * 1.2, pz)))) }; }, 0.22); b.at([0, 0, 1.6], 0, () => drift(b, 6, 3.4, 1.2, k)); }); }
}
/** The face of the quay toward the sea: great blocks, rings, the ladder of the pilots, the green line that is now a white one. */
export function quayWall(b: Builder, long: number, h = QUAY): void {
  for (let r = 0; r < 4; r++) for (let x = -long / 2, k = 0; x < long / 2 - 0.3; k++) { const w = Math.min(long / 2 - x, b.between(1.1, 2.1)); b.at([x + w / 2, (r * h) / 4 - 0.1, 0.18 - 0.05 * r], 0, () => small(b, box(w - 0.025, h / 4 + 0.02 + (r ? 0 : 0.1), 0.9, 0.06).at(0, 0, -0.42).uneven(0.035, 0.7, k * 5 + r), { color: mixed(tinted(b, 0xc09c8c, 0.08), 0xf0e6e4, r > 1 ? 0.25 : 0.05), kind: 'stone', wear: 0.2 }, 0.1)); x += w; }
  b.at([long * 0.2, 0, 0.42], 0, () => { for (const s of [-0.24, 0.24]) balk(b, [s, -0.2, 0.04], [s, h + 0.2, -0.12], 0.08, 0.08, WOOD); for (let y = 0.2; y < h; y += 0.3) b.tube([[-0.24, y, 0.02], [0.24, y, 0.02]], 0.025, 5, { ...WOOD, ghost: true }); });
  b.at([-long * 0.25, h * 0.62, 0.36], 0, () => { b.tube(Array.from({ length: 15 }, (_, k): P3 => [Math.sin((k / 14) * 6.283) * 0.24, -0.24 + Math.cos((k / 14) * 6.283) * 0.24, 0.08]), 0.04, 6, { color: H.rust, kind: 'metal', wear: 0.5, ghost: true }, false); });
  b.at([0, 0, 0.5], 0, () => drift(b, long, 1.8, 0.5, Math.round(long)));
}
void fuse; void capsule; void rope; void ROAD;
