import * as THREE from 'three';
import { archway, patch, tinted } from '../architecture/clay/masonry';
import { box, carve, noise, outline, Path, peel, prism, type Flat, type Shape } from '../architecture/clay/sdf';
import type { Builder, Look, P3 } from '../architecture/mesh';
import { foliage, HUE } from './fittings';

/** What holds the earth and the water between the last house and the tower: walls, flights of steps, sheets of water. */
export const PALE: Look = { color: 0xe8d3ab, wear: 0.12 }, COPE: Look = { color: HUE.foot, kind: 'terracotta', wear: 0.14 };
/** m along the wall, m over its foot. Without `deep` it goes through. */
export interface Opening { x: number; y?: number; flat: Flat; deep?: number }
interface Wall { thick?: number; look?: Look; /** m, its painted foot. */ foot?: number; holes?: readonly Opening[]; cope?: boolean; /** m, how far down it goes. */ sink?: number; cell?: number; each?: number; seed?: number; scars?: number }

/** In the frame of a wall that follows a path: x along it, y over it, z out of its face. */
export function onWall(b: Builder, path: Path, x: number, y: number, z: number, draw: () => void, turn = 0): void {
  const { at, yaw } = path.spot(x);
  b.at([at[0] + Math.sin(yaw) * z, at[1] + y, at[2] + Math.cos(yaw) * z], yaw + turn, draw);
}
/** The same path, `z` m out of it and `up` m over it. */
export function beside(path: Path, z: number, up: number | ((x: number) => number) = 0, from = 0, to = path.long): Path {
  const n = Math.max(2, Math.ceil((to - from) / 0.4)), rise = typeof up === 'number' ? () => up : up;
  return new Path(Array.from({ length: n + 1 }, (_, k): P3 => { const x = from + ((to - from) * k) / n, { at, yaw } = path.spot(x), past = x < 0 ? x : Math.max(0, x - path.long); return [at[0] + Math.sin(yaw) * z + Math.cos(yaw) * past, at[1] + rise(x), at[2] + Math.cos(yaw) * z - Math.sin(yaw) * past]; }));
}
/** Long worn stones along a path: the back of a wall, the edge of a basin. */
export function coping(b: Builder, path: Path, { wide = 0.4, h = 0.16, each = 1.3, look = COPE }: { wide?: number; h?: number; each?: number; look?: Look } = {}): void {
  const count = Math.max(1, Math.round(path.long / each)), step = path.long / count;
  for (let k = 0; k < count; k++) {
    const { at, yaw } = path.spot((k + 0.5) * step), [, y0] = path.spot(k * step).at, [, y1] = path.spot((k + 1) * step).at;
    b.at([at[0], at[1] - 0.06 + b.between(-0.014, 0.014), at[2]], yaw + b.between(-0.012, 0.012), () => b.box(step + 0.015, h + 0.06, wide + b.between(-0.04, 0.05), { ...look, color: tinted(b, look.color, 0.08), soft: true, bevel: 0.045 }), 0, Math.atan2(y1 - y0, step));
  }
}
/** A balustrade of clay, pierced, under a round coping, a pier at each end. Seen from the street, not from the table beside it. */
export function rail(b: Builder, path: Path, { h = 0.86, thick = 0.34, bay = 1.08, look = PALE, cap = COPE, ends = true }: { h?: number; thick?: number; bay?: number; look?: Look; cap?: Look; ends?: boolean } = {}): void {
  const count = Math.max(1, Math.round(path.long / bay)), step = path.long / count, under = h - 0.2, hole = prism(archway(step * 0.54, under * 0.74, 0, 0.12), -2, 2);
  for (let k = 0; k < count; k += 3) {
    const n = Math.min(3, count - k), holes = Array.from({ length: n }, (_, i) => hole.at((i + 0.5 - n / 2) * step, 0, 0));
    b.clay(carve(0.05, box(n * step - 0.01, under + 0.3, thick, 0.03), ...holes.map((one) => one.at(0, 0.3, 0))).at((k + n / 2) * step, -0.3, 0).wobble(0.02, 0.9, k).bend(path), { ...look, color: tinted(b, look.color, 0.04) }, { cell: 0.12, error: 0.02, care: 0.6, bump: 0.12, floor: -0.25 });
  }
  const stones = Math.max(1, Math.round(path.long / 1.35)), run = path.long / stones, half = thick / 2 + 0.07;
  for (let k = 0; k < stones; k++) {
    const { at, yaw } = path.spot((k + 0.5) * run), [, y0] = path.spot(k * run).at, [, y1] = path.spot((k + 1) * run).at;
    b.at([at[0], at[1] + under - 0.02 + b.between(-0.008, 0.008), at[2]], yaw, () => b.box(run + 0.015, 0.2, half * 2, { ...cap, color: tinted(b, cap.color, 0.07), soft: true, bevel: 0.065 }), 0, Math.atan2(y1 - y0, run));
  }
  if (ends) for (const s of [0, path.long]) { const { at, yaw } = path.spot(s); b.at([at[0], at[1] - 0.3, at[2]], yaw, () => { b.clay(box(0.56, h + 0.32, thick + 0.2, 0.07).uneven(0.012, 0.3, 5, 2), look, { cell: 0.1, error: 0.012 }); b.at([0, h + 0.3, 0], 0, () => b.clay(box(0.7, 0.17, thick + 0.32, 0.06).uneven(0.012, 0.3, 8, 2), cap, { cell: 0.09, error: 0.011 })); }); }
}
/** A thick wall along a path, its face on the left of it at z = 0, `h` m over it. */
export function rampart(b: Builder, path: Path, h: number, { thick = 0.95, look = PALE, foot = 0.42, holes = [], cope = true, sink = 1, cell = 0.2, each = 4.6, seed = 3, scars = 0.35 }: Wall = {}): void {
  const count = Math.max(1, Math.round(path.long / each)), step = path.long / count, base = box(path.long + 3, foot + 3, thick * 2 + 4).at(path.long / 2, -3, 0).uneven(0.1, 0.8, seed, 2).bend(path);
  for (let k = 0; k < count; k++) {
    const mid = (k + 0.5) * step, near = holes.filter(({ x, flat }) => x + flat.box[2] > mid - step / 2 - 0.4 && x + flat.box[0] < mid + step / 2 + 0.4);
    let body: Shape = box(step + 0.36, h + sink, thick, 0.07).at(mid, -sink, -thick / 2).swell((y) => 0.1 * Math.min(1, Math.max(0, 1 - y / h)) ** 2, 0.1, 0.1);
    if (near.length) body = carve(0.07, body, ...near.map(({ x, y = 0, flat, deep = 9 }) => prism(flat, -deep, 1, 0, 0.12, -Math.min(deep, 0.4)).at(x, y, 0)));
    body = body.wobble(0.06, 2.3, seed + k).uneven(0.018, 0.5, seed + k, 2);
    const zones = [{ in: base as Shape, look: { color: HUE.foot, wear: 0.2 } as Look }];
    if (b.random() < scars && !near.length) { const gone = patch([mid + b.between(-1, 1), h * b.between(0.3, 0.8), 0], b.between(0.5, 1), 0.8, seed + k); body = peel(body, gone, 0.045); zones.unshift({ in: gone.bend(path), look: { color: HUE.foot, kind: 'brick', wear: 0.1 } }); }
    b.clay(body.bend(path), look, { cell, error: 0.032, care: 0.6, bump: 0.12, zones });
  }
  if (cope) coping(b, beside(path, -thick / 2, h - 0.04), { wide: thick + 0.2, h: 0.17 });
}
/** The room behind an opening: a floor of nothing, three walls, a ceiling. `z`: where it starts, behind the wall. */
export function room(b: Builder, w: number, h: number, z: number, deep: number, color = 0x9a6644): void {
  const look: Look = { color, wear: 0.25, bevel: 0 };
  b.at([0, -0.2, z - deep], 0, () => b.box(w + 0.3, h + 0.4, 0.16, look));
  for (const s of [-1, 1]) b.at([s * (w / 2 + 0.08), -0.2, z - deep / 2], 0, () => b.box(0.16, h + 0.4, deep + 0.2, look));
  b.at([0, h, z - deep / 2], 0, () => b.box(w + 0.3, 0.14, deep + 0.2, { ...look, color: 0x6b452e }));
}
/** Broad steps that follow a path and turn with it, between two balustrades. The path is the ground they start from. */
export function flight(b: Builder, path: Path, count: number, wide: number, rise: number, look: Look = PALE): void {
  const go = path.long / count, top = count * rise, half = wide / 2 + 0.36;
  const side = prism(outline([[0.05, -0.6], [path.long, -0.6], [path.long, top - 0.1], [go * 0.8, -0.02], [0.05, -0.05]]), -half, half, 0.05), nook = [half - 0.55, -half - 1].map((z) => prism({ box: [path.long * 0.72, -0.05, path.long * 0.72 + 1.1, 1.7], d: (x, y) => { const u = Math.abs(x - path.long * 0.72 - 0.55); return Math.max(y > 1.15 ? Math.hypot(u, y - 1.15) - 0.55 : u - 0.55, -0.05 - y); } }, z, z + 1.55));
  b.clay(carve(0.06, side, ...nook).wobble(0.03, 1.8, 4).uneven(0.012, 0.5, 4, 2).bend(path), look, { cell: 0.14, error: 0.018, zones: [{ in: box(path.long + 4, 3.4, 9).at(path.long / 2, -3, 0).uneven(0.08, 0.7, 7, 2).bend(path), look: { color: HUE.foot, wear: 0.2 } }] });
  for (let k = 0; k < count; k++) for (const s of [-1, 1]) {
    const cut = wide * b.between(-0.14, 0.14), long = wide / 2 - s * cut;
    const { at, yaw } = path.spot((k + 0.5) * go);
    b.at([at[0], at[1] + k * rise, at[2]], yaw, () => b.at([-0.02, -0.1, (s * wide) / 2 - (s * long) / 2], 0, () => b.box(go + 0.08, rise + 0.1, long - 0.014, { ...COPE, color: tinted(b, 0xbd6a4d, 0.07), ghost: true, soft: true, bevel: 0.035 })));
  }
  // The feet meet a slope, not twenty edges.
  for (let k = 0; k < count; k++) { const { at, yaw } = path.spot((k + 0.5) * go); b.at([at[0], at[1] + (k + 1.1) * rise, at[2]], yaw - Math.PI / 2, () => b.stopPlate(wide + 0.1, Math.hypot(go, rise) * 1.03), -Math.PI / 2 + Math.atan2(rise, go)); }
  const slope = (x: number) => Math.min(top, Math.max(0, x / go) * rise) + 0.04;
  for (const s of [-1, 1]) rail(b, beside(path, s * (wide / 2 + 0.18), slope, 0.1, path.long), { h: 0.84, thick: 0.32, bay: 0.98, look });
}
/** Water over a lip, from the origin toward +z: strands that part on their way, white where they break, foam below. */
export function veil(b: Builder, wide: number, drop: number, out = 0.5, strands = Math.max(3, Math.round(wide / 0.42))): void {
  const clear = new THREE.Color(0x86d2d6), white = new THREE.Color(0xf4fffc), tone = new THREE.Color(), phase = b.random() * 90;
  // One broad body and a thinner one or two beside it, each a skin with folds that slide down and open as they fall.
  const shares = strands < 3 ? [1] : wide < 1.2 ? [0.62, 0.34] : [0.56, 0.14, 0.26], spare = strands < 3 ? 0 : 0.05;
  let left = -0.5;
  for (const [k, share] of shares.entries()) {
    const own = wide * share, middle = (left + share / 2) * wide, end = share < 0.2 ? 0.86 : 1, far = b.between(0.94, 1.08), nu = Math.max(3, Math.round(own / 0.13)), folds = b.random() * 6;
    left += share + spare / 2;
    const at = (u: number, v: number): P3 => {
      const t = v * end, x0 = (u - 0.5) * own, rag = 1 - 0.2 * t + (Math.abs(u - 0.5) > 0.4 ? 0.16 * (noise(t * drop * 1.6, k * 7 + Math.sign(u - 0.5), phase) - 0.5) : 0) - (end < 1 ? 0.8 * v ** 7 : 0);
      return [middle * (1 + 0.05 * t) + x0 * rag, 0.03 - drop * t ** 1.7, out * far * (t < 0.06 ? t * 4 : 0.24 + 0.76 * ((t - 0.06) / 0.94) ** 0.75) - 0.06 + (0.035 + 0.05 * t) * Math.sin(x0 * 13 + folds + Math.sin(t * 5 + k)) - 0.09 * (2 * u - 1) ** 2];
    };
    b.sheet((u, v) => at(u, 1 - v), nu, Math.max(6, Math.round(drop * 3.4)), 0.03, { color: 0xd8f2f1, kind: 'plain', wear: -0.3, ghost: true }, undefined, (u, v) => { const t = 1 - v, n = noise((u * own) / 0.17 + k * 9, t * drop * 0.55 + phase, phase), m = noise((u * own) / 0.5, t * drop * 1.3, k + phase); return tone.copy(clear).lerp(white, Math.min(1, Math.max(0, 0.5 + 1.1 * (n - 0.42) + 0.5 * (m - 0.5) + 0.45 * t ** 3 + (t < 0.05 ? 0.2 : 0)))).getHex(); });
  }
  b.at([0, -drop, out], 0, () => { for (let k = 0; k < strands * 5; k++) { const s = b.between(0.05, 0.16) * (1 + drop * 0.08); b.at([b.between(-0.56, 0.56) * wide, 0, b.between(-0.25, 0.4)], 0, () => b.lathe([[s * 1.3, -0.02], [s, s * 0.45], [0, s * 0.75]], 7, { color: 0xeefbf7, kind: 'plain', wear: -0.3, ghost: true, fine: k % 2 > 0 })); } });
}
/** A small tree with a round crown and fruit in it. */
export function citrus(b: Builder, h = 2.1, r = 0.75, fruit = 0xe8b62f): void {
  const bark: Look = { color: 0x7a5a40, kind: 'wood', wear: 0.2 }, clumps: { at: P3; r: number }[] = [{ at: [0, h + r * 0.25, 0], r: r * 0.72 }];
  b.tube([[0, -0.2, 0], [0.05, h * 0.35, 0.02], [-0.03, h * 0.7, 0], [0, h, 0]], (t) => 0.085 - 0.035 * t, 8, bark);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283 + b.between(-0.3, 0.3), out = r * b.between(0.55, 0.75), y = h + r * b.between(-0.35, 0.2); b.tube([[0, h * 0.62, 0], [Math.sin(a) * out * 0.5, h * 0.85, Math.cos(a) * out * 0.5], [Math.sin(a) * out, y, Math.cos(a) * out]], (t) => 0.045 - 0.03 * t, 5, { ...bark, ghost: true }); clumps.push({ at: [Math.sin(a) * out, y, Math.cos(a) * out], r: r * b.between(0.46, 0.6) }); }
  foliage(b, clumps, { leaf: 0.2, thick: 0.45, low: 0x3f6034, high: 0x86a83c });
  for (const { at, r: own } of clumps) for (let k = 0; k < 3; k++) { const a = b.random() * 6.283, y = b.between(-0.7, 0.3), f = Math.sqrt(1 - y * y) * own * 1.02; b.bud([at[0] + Math.sin(a) * f, at[1] + y * own * 0.9 - 0.1, at[2] + Math.cos(a) * f], 0.062, 0.14, tinted(b, fruit, 0.08)); }
}
/** A great jar among others: its shoulder glazed, its foot bare. */
export function jar(b: Builder, r: number, h: number, color: number): void {
  const bare: Look = { color: 0xc08a52, kind: 'terracotta', wear: 0.15 }, glaze: Look = { color, kind: 'terracotta', wear: 0.15 };
  b.lathe([[r * 0.5, 0], [r * 0.56, 0.02], [r * 0.82, h * 0.25], [r * 0.97, h * 0.44]], 18, bare);
  b.lathe([[r * 0.97, h * 0.44], [r, h * 0.56], [r * 0.9, h * 0.72], [r * 0.6, h * 0.86], [r * 0.5, h * 0.9], [r * 0.5, h * 0.95], [r * 0.62, h * 0.98], [r * 0.6, h], [r * 0.46, h], [r * 0.42, h * 0.9]], 18, glaze);
  b.lathe([[r * 0.44, h * 0.94], [0, h * 0.94]], 12, { color: 0x3a2a20, ghost: true });
  b.lathe([[r * 0.985, h * 0.43], [r * 1.03, h * 0.45], [r * 1.01, h * 0.48]], 18, { color: 0xe8d3ab, kind: 'terracotta', ghost: true, fine: true });
  for (const s of [-1, 1]) b.tube([[s * r * 0.56, h * 0.93, 0], [s * r * 0.86, h * 0.92, 0], [s * r * 0.84, h * 0.76, 0]], 0.028, 5, glaze);
}
/** Leaves about a dark heart: a mass with few of them. */
export function mass(b: Builder, clumps: { at: P3; r: number }[], flower: number): void {
  for (const { at: [x, y, z], r } of clumps) b.at([x, y - r * 0.6, z], b.random() * 6, () => b.lathe([[r * 0.45, 0], [r * 0.76, r * 0.45], [r * 0.62, r * 0.95], [0, r * 1.25]], 9, { color: 0x40602f, kind: 'plain', wear: 0.3, ghost: true }));
  foliage(b, clumps, { flower, leaf: 0.23, thick: 0.62 });
}
