import * as THREE from 'three';
import { tinted, worn } from '../architecture/clay/masonry';
import { archway, box, carve, prism } from '../architecture/clay/sdf';
import { bent, curve, rectangle, type Builder, type Look, type P2, type P3 } from '../architecture/mesh';
import { HUE, timber } from '../quarter/fittings';
import { DOWN, envelope, PAPER } from '../quarter/parts-C';
import type { Own } from './design';

/** What the buildings of everybody have in common: the post, the town hall, the baths, the water, the market. */
export const TAU = Math.PI * 2;
export const BRASS: Look = { color: HUE.brass, kind: 'metal', wear: 0.1, ghost: true };
export const IRON: Look = { color: HUE.iron, kind: 'metal', wear: 0.2, ghost: true };
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const mirror = ([x, y, z]: P3, s: number): P3 => [x * s, y, z];
/** One side or the other, from the dice of the building. */
export const side = (b: Builder): 1 | -1 => (b.random() < 0.5 ? 1 : -1);
/** The paint of iron things of the house: bright while somebody looks after them. */
export const painted = (own: Own, color: number = own.dress.bright, wear = 0): Look => ({ color, kind: 'metal', wear: (own.alive ? 0.14 : 0.4) + own.design.wear * 0.15 + wear });

/** A flight of dressed steps in front of a door, along x, coming down toward +z from z = 0. Each block by hand, hollow where one walks. */
export function perron(b: Builder, w: number, count: number, look: Look, { rise = 0.16, go = 0.32, wider = 0.24, each = 1.1, bow = 0 }: { rise?: number; go?: number; wider?: number; each?: number; bow?: number } = {}): void {
  for (let k = 0; k < count; k++) {
    // k = 0 is the highest.
    const wide = w + k * wider * 2, n = Math.max(2, Math.round(wide / each) + (k % 2)), y = (count - 1 - k) * rise, step = wide / n;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * step - wide / 2, t = (x / wide) * 2, use = 0.028 * Math.exp(-((x / 0.7) ** 2));
      b.at([x, y - use - 0.12, k * go + go / 2 - 0.1 + bow * (1 - t * t)], b.between(-0.012, 0.012) - bow * t * 1.2 / wide, () => b.clay(worn(b, box(step - 0.014, rise + 0.12, go + 0.24, 0.035), { bites: 4, deep: 0.05, nicks: 1 }), { ...look, color: tinted(b, look.color, 0.07) }, { cell: 0.07, error: 0.011, care: 0.35, bump: 0.05 }));
    }
  }
}

// --- Mail ---------------------------------------------------------------------------------------------------------

const FLUFF: Look = { color: DOWN, kind: 'cloth', wear: -0.1, ghost: true, bevel: 0, front: true };
const star = (b: Builder, r: number, points: number, depth = 0.014): void => b.slab(Array.from({ length: points * 2 }, (_, k) => { const a = (k / points) * Math.PI, q = k % 2 ? r * 0.5 : r; return [Math.cos(a) * q, Math.sin(a) * q] as P2; }), depth, FLUFF);
/** A dandelion clock on its stalk, bent by the wind: a small dark heart, two score spokes, a flat star at the end of each. `bare`: below 0 a bud still shut, 0 full, 0.5 half blown on the side of the wind, 1 nothing but its heart. */
export function puff(b: Builder, h: number, r: number, bare = 0, lean: P2 = [0, 0], dry = false): void {
  b.tube(curve([[0, 0, 0], [lean[0] * 0.25, h * 0.55, lean[1] * 0.25], [lean[0], h, lean[1]]], 6), (t) => 0.026 - 0.011 * t, 5, { color: dry ? 0xa58a56 : 0x93a45c, kind: 'plain', ghost: true });
  const kind = bare < 0 ? 3 : bare > 0.8 ? 2 : bare > 0.2 ? 1 : 0, tilt = Math.atan2(Math.abs(lean[0]) * 1.6, h);
  b.at([lean[0], h, lean[1]], lean[0] < 0 ? Math.PI : 0, () => b.stamp(`puff ${kind}`, (s) => {
    if (kind === 3) {
      s.lathe([[0.1, -0.06], [0.24, 0.12], [0.25, 0.4], [0.16, 0.66], [0, 0.72]], 9, { color: 0x7f9148, kind: 'plain', ghost: true });
      for (let q = 0; q < 8; q++) s.blade([Math.sin(q * 0.785) * 0.16, 0.05, Math.cos(q * 0.785) * 0.16], q * 0.785, q % 2 ? 1.5 : -0.2, q % 2 ? 0.72 : 0.42, 0.2, q % 2 ? -0.2 : 1.3, 0x5f7a38, 0x93a45c, 2);
      for (let q = 0; q < 7; q++) s.blade([0, 0.55, 0], q * 0.9, 1.25, 0.42, 0.12, 0.3, 0xe6d6ae, 0xfff6e0, 1);
      return;
    }
    s.lathe([[0, -0.14], [0.11, -0.09], [0.135, 0.01], [0.08, 0.11], [0, 0.13]], 8, { color: 0x6b4a2c, kind: 'plain', ghost: true });
    for (let q = 0; q < 6; q++) s.blade([0, -0.09, 0], q * 1.047, -0.5, 0.3, 0.09, 0.6, 0x6f8440, 0x93a45c, 1);
    for (let k = 0, n = s.far ? 20 : 44; k < n; k++) {
      const y = 1 - (1.86 * (k + 0.5)) / n, a = k * 2.39996, f = Math.sqrt(1 - y * y), u: P3 = [Math.sin(a) * f, y, Math.cos(a) * f], out = s.between(0.86, 1);
      if (kind === 2 ? k % 13 !== 5 : kind === 1 && u[0] * 0.9 - u[1] * 0.25 < -0.05) continue;
      s.blade([u[0] * 0.1, u[1] * 0.1, u[2] * 0.1], a, Math.asin(y), out - 0.1, s.far ? 0.05 : 0.026, 0, 0xcdb88a, 0xf6ead0, 1);
      // Its star, flat to the sphere: three rays.
      s.at([u[0] * out, u[1] * out, u[2] * out], a, () => { for (let q = 0; q < 3; q++) s.blade([0, 0, 0], (q / 3) * TAU + k, 0.3, 0.25, s.far ? 0.16 : 0.12, 0, 0xfff3d8, 0xfffaf0, 1); }, Math.PI / 2 - Math.asin(y));
    }
  }), 0, -tilt, r);
}
/** A wall of pigeonholes, its foot at y = 0, its back at z = 0: a box for each door of the town. */
export function pigeonholes(b: Builder, w: number, h: number, full = 0.8, cell = 0.36, { gone = 0, held = 0 }: { gone?: number; held?: number } = {}): void {
  const cols = Math.max(2, Math.round(w / cell)), rows = Math.max(2, Math.round(h / (cell * 0.94))), cw = w / cols, ch = h / rows, wood: Look = { color: 0x8a5a34, kind: 'wood', wear: 0.05, bevel: 0, ghost: true, front: true }, plate = (x: number, y: number, pw: number, ph: number, d: number, look: Look) => b.at([x, y, 0.03], 0, () => b.slab(rectangle(pw, ph), d, look));
  plate(0, h / 2, w, h, 0.01, { ...wood, color: 0x4a2c1a });
  for (let k = 0; k <= cols; k++) plate(k * cw - w / 2, h / 2, 0.03, h, 0.28, wood);
  for (let k = 0; k <= rows; k++) plate(0, k * ch, w + 0.03, 0.032, 0.29, wood);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = (i + 0.5) * cw - w / 2, y = j * ch + 0.02, kind = b.random();
    if (b.random() > full || (i + 0.5) / cols + 0.12 * Math.sin(j * 2.3) < gone) continue;
    if (kind < 0.3) b.at([x, y, 0.17], b.between(-0.2, 0.2), () => b.box(cw * 0.7, ch * b.between(0.4, 0.75), 0.24, { color: b.pick([0xc69558, 0xb07f48, 0x9c6a42]), kind: 'plain', bevel: 0, ghost: true }));
    else if (kind < 0.6) for (let n = 0, m = 3 + Math.floor(b.random() * 3); n < m; n++) b.at([x - cw * 0.32 + n * 0.05, y, 0.18], 0, () => b.box(0.02, ch * b.between(0.55, 0.8), 0.24, { color: b.pick([PAPER, 0xdcc08c, 0xe8b9a0, 0xc9d2c4]), kind: 'cloth', bevel: 0, ghost: true }), 0, b.between(-0.2, 0.04));
    else for (let n = 0, m = 1 + Math.floor(b.random() * 3); n < m; n++) b.at([x, y + n * 0.075, 0.18], b.between(-0.1, 0.1), () => { b.box(cw * 0.74, 0.068, 0.24, { color: n % 2 ? 0xe2cd9e : PAPER, kind: 'cloth', bevel: 0, ghost: true }); b.box(0.03, 0.071, 0.245, { color: HUE.red, kind: 'cloth', bevel: 0, ghost: true, fine: true }); });
  }
  // Held: the sap has found the joints, and runs from hole to hole.
  if (held > 0.02) for (let n = 0, m = 2 + Math.round(held * 5); n < m; n++) b.apart(() => {
    let i = Math.floor(b.random() * cols), j = rows; const line: P3[] = [[i * cw - w / 2, h, 0.33]];
    while (j > 0 && line.length < 9) { if (b.random() < 0.6) j--; else i = Math.max(0, Math.min(cols, i + (b.random() < 0.5 ? 1 : -1))); line.push([i * cw - w / 2, j * ch, 0.33]); }
    b.tube(line, (t) => 0.026 * (1.1 - t) + 0.006 * Math.sin(t * 40), 5, { color: 0xd873e6, kind: 'lamp', glow: 0.6, ghost: true }); const end = line[line.length - 1]; b.at(end, 0, () => b.lathe([[0, -0.12], [0.03, -0.09], [0.022, -0.03], [0, 0.03]], 7, { color: 0xd873e6, kind: 'lamp', glow: 0.6, ghost: true }));
  });
}
/** An iron box on the wall, its back at z = 0, its brass mouth polished by one size of hands. */
export function letterBox(b: Builder, w: number, paint: Look, over = 0): void {
  const h = w * 1.14, d = w * 0.62, rise = w * 0.4;
  b.clay(carve(0, prism(archway(w + 0.05, h + 0.035, 0, 0, rise + 0.02), -0.08, d + 0.06, 0.028), prism(archway(w, h - 0.02, 0, -1, rise), d, d + 0.3), box(1, h - rise * 1.1, 0.4).at(0, -0.1, d + 0.2)).uneven(0.004, 0.2, 2), { ...paint, color: tinted(b, paint.color, 0.12) }, { cell: 0.045, error: 0.009, care: 0.35, bump: 0.08 });
  b.at([0, h - rise * 0.9, d + 0.058], 0, () => { b.slab(rectangle(w * 0.78, w * 0.3, 0.03), 0.02, { ...BRASS, bevel: 0.007, soft: true, wear: 0 }, [rectangle(w * 0.58, w * 0.1, 0.01)]); b.slab(rectangle(w * 0.62, w * 0.14), 0.005, { color: 0x1c1210, kind: 'plain', bevel: 0, front: true, ghost: true }); for (let k = 0; k < over; k++) b.at([(k - (over - 1) / 2) * w * 0.12, 0.008 * k, 0.05], 0, () => envelope(b, w * 0.5), -1.15 + k * 0.12, (k - over / 2) * 0.25); });
  b.at([0, h * 0.2, d - 0.02], 0, () => b.box(w * 0.5, 0.02, 0.06, { ...BRASS, bevel: 0.004 }));
}
/** The bell of a tube, its throat at the origin, opening toward +y. */
export function horn(b: Builder, r: number, long = r * 1.9, look: Look = BRASS): void {
  const line: P2[] = Array.from({ length: 6 }, (_, k) => { const t = Math.sqrt(k / 5); return [r * (1 + 0.95 * t ** 3.2), t * long]; });
  b.lathe([...line, [r * 2.02, long + 0.015], [r * 1.97, long + 0.05], [r * 1.86, long + 0.03], ...line.slice(0, 5).reverse().map(([x, y]) => [x - 0.03, y + 0.02] as P2)], 18, { ...look, ghost: false });
  b.lathe([[r * 0.98, 0.1], [0, 0.1]], 16, { color: 0x1c1210, kind: 'plain', ghost: true });
  b.lathe([[r, -0.06], [r * 1.16, -0.05], [r * 1.18, 0], [r * 1.16, 0.05], [r, 0.06]], 20, look);
}
/** A sock for somebody whose foot is five roots, large enough to tell the wind: hung by its hoop at the origin, blown toward +x. `up`: 1 in the wind, 0 without any. */
export function windsock(b: Builder, long: number, r: number, [a, c]: readonly [number, number], up = 1): void {
  const drop = 1 - up, path = curve([[0, 0, 0], [long * 0.3 * (0.35 + 0.65 * up), -long * (0.03 + 0.2 * drop), 0.02], [long * 0.62 * (0.25 + 0.75 * up), -long * (0.02 + 0.52 * drop), 0.06], [long * 0.8 * (0.2 + 0.8 * up), -long * (0.05 + 0.68 * drop), 0.02]], 30), size = (t: number) => r * (1 - 0.36 * Math.min(1, t * 1.7) + 0.16 * Math.max(0, t - 0.6) * 2.5) * (up > 0.5 ? 1 : 0.8 + 0.12 * Math.sin(t * 40));
  for (let k = 0; k < 5; k++) { const from = k * 6; b.tube(path.slice(from, from + 7), (t) => size((from + t * 6) / 30), 12, { color: k % 2 ? c : a, kind: 'cloth', wear: 0.1, ghost: true }, k === 4); }
  // The foot, and its five toes: the wind takes each one its own way.
  const [x, y, z] = path[30], wide = size(1);
  for (let k = 0; k < 5; k++) { const s = (k - 2) / 2, l = long * (0.3 - 0.05 * Math.abs(s)), way = up * 0.9; b.tube(curve([[x - 0.05, y + s * wide * 0.5, z], [x + l * 0.5 * (0.3 + way * 0.7), y + s * wide * 1.15 - l * 0.45 * drop, z + 0.05 * Math.sin(k * 2)], [x + l * (0.3 + way * 0.7), y + s * wide * 1.5 - l * drop + 0.04 * Math.sin(k * 3), z + 0.1 * Math.sin(k * 2.6)]], 7), (t) => wide * (0.42 - 0.1 * t) * Math.sqrt(1.02 - t ** 3), 8, { color: k % 2 ? c : a, kind: 'cloth', wear: 0.1, ghost: true }); }
  b.tube(Array.from({ length: 19 }, (_, k) => { const q = (k / 18) * TAU; return [0, Math.sin(q) * r * 1.02, Math.cos(q) * r * 1.02] as P3; }), 0.022, 6, IRON, false);
}
/** A pole and what holds it: stands on y = 0. */
export function mast(b: Builder, h: number, r = 0.05, look: Look = { color: HUE.wood, kind: 'wood', wear: 0.15 }): void {
  b.tube([[0, 0, 0], [0.01, h * 0.5, 0.01], [0.03, h, 0]], (t) => r * (1.15 - 0.4 * t), 8, { ...look, ghost: true });
  b.at([0.03, h, 0], 0, () => b.lathe([[r * 0.6, -0.03], [r * 1.5, 0.02], [r * 1.3, 0.09], [0, 0.14]], 9, BRASS));
}
/** A window cut in a wall of boards or of iron, seen from inside a frame: posts, a sill, what holds the counter. */
export function counter(b: Builder, w: number, deep: number, look: Look, worn2 = 0): void {
  b.clay(carve(0.04, box(w, 0.1, deep, 0.035).at(0, -0.1, 0), ...(worn2 ? [box(w * 0.26, 0.06, deep * 0.5, 0.03).at(w * 0.08, -0.016, deep * 0.42)] : [])).uneven(0.007, 0.3, 3), look, { cell: 0.05, error: 0.006, care: 0.5 });
  for (const s of [-1, 1]) timber(b, [s * w * 0.36, -0.42, -deep * 0.3], [s * w * 0.36, -0.1, deep * 0.36], 0.08, 0.1, look);
}
/** One seed under its parachute, the letter it carries under it. Centred on the parachute. */
export function seedling(b: Builder, at: P3, yaw: number, r: number, letter: number, seal: number, pitch = 0, roll = 0): void {
  b.at(at, yaw, () => { b.stamp('seedling', (s) => {
    for (let k = 0, n = s.far ? 5 : 8; k < n; k++) { const a = (k / n) * TAU; s.at([Math.sin(a) * 0.6, 0.12, Math.cos(a) * 0.6], a, () => star(s, 0.5, 5, 0.03), -Math.PI / 2 + 0.45); s.tube([[0, -0.15, 0], [Math.sin(a) * 0.6, 0.12, Math.cos(a) * 0.6]], 0.016, 3, { color: DOWN, kind: 'straw', ghost: true, fine: true }, false); }
    s.at([0, 0.2, 0], 0.3, () => star(s, 0.6, 5, 0.03), -Math.PI / 2); s.tube([[0, 0.2, 0], [0, -0.95, 0]], 0.022, 4, { color: 0xb9a067, kind: 'straw', ghost: true });
  });
  b.at([0, -0.95 - (letter / r) * 0.34, 0], 0, () => envelope(b, letter / r, seal), 0, 0.12); }, pitch, roll, r);
}
/** A sack full of `fill`, felt with large cubes: there are always several of them. */
export function bag(b: Builder, h: number, color: number, fill: number): void {
  const r = h * 0.42, seed = Math.floor(b.random() * 99), lean = b.between(-0.08, 0.08);
  // Fold it as cloth: heavy at its foot, its neck rolled down over what it holds.
  const form = (u: number, v: number): P3 => { const a = u * TAU, slump = 1 + 0.1 * Math.cos(a * 2 + seed) * (1 - v), q = v < 0.8 ? r * (0.9 + 0.22 * Math.sin(Math.min(1, v / 0.55) * 2.2) - 0.28 * v) * slump : r * (0.86 + 0.18 * Math.sin((v - 0.8) * 15)), fold = 1 + (0.02 + 0.06 * v) * Math.sin(a * 7 + seed + v * 2.5) + 0.03 * Math.sin(a * 3 - v * 4); return [Math.sin(a) * q * fold + lean * v * h, h * (v < 0.9 ? v / 0.9 : 1 - (v - 0.9) * 0.9), Math.cos(a) * q * fold]; };
  b.sheet((u, v) => form(u, v), 15, 7, 0.018, { color: tinted(b, color, 0.08), kind: 'cloth', wear: 0.2 });
  b.at([lean * h, h * 0.84, 0], 0, () => { b.lathe([[r * 0.8, 0], [r * 0.5, 0.05], [0, 0.07]], 9, { color: fill, kind: 'cloth', ghost: true }); for (let k = 0; k < 4; k++) b.at([b.between(-0.4, 0.4) * r, 0.05 + k * 0.012, b.between(-0.4, 0.4) * r], b.random() * 3, () => b.box(r * 0.75, 0.02, r * 0.5, { color: tinted(b, k % 2 ? 0xdcc08c : fill, 0.06), kind: 'cloth', bevel: 0, ghost: true }), b.between(-0.5, 0.5), b.between(-0.4, 0.4)); });
}
/** A long open box of boards, its bottom at y = 0: seeds, parcels, earth. */
export function trough(b: Builder, w: number, d: number, h: number, look: Look, fill?: Look): void {
  const plank: Look = { ...look, bevel: 0, ghost: true };
  for (const s of [-1, 1]) { b.at([0, 0, s * (d / 2 - 0.015)], b.between(-0.01, 0.01), () => b.box(w, h, 0.03, { ...plank, color: tinted(b, look.color, 0.1) })); b.at([s * (w / 2 - 0.02), 0, 0], 0, () => b.box(0.03, h * 1.1, d - 0.05, plank)); }
  b.box(w - 0.06, h * 0.7, d - 0.06, fill ?? { ...plank, color: HUE.dark });
}
/** A shutter of slats hung by its top edge at the origin, `h` long downward. */
export function slats(b: Builder, w: number, h: number, look: Look): void {
  const wood: Look = { ...look, bevel: 0, ghost: true };
  for (const s of [-1, 1]) b.at([s * (w / 2 - 0.035), -h, 0], 0, () => b.box(0.07, h, 0.045, wood));
  for (const y of [-0.08, -h]) b.at([0, y, 0], 0, () => b.box(w - 0.1, 0.08, 0.04, wood));
  for (let k = 0, n = Math.round((h - 0.16) / 0.15); k < n; k++) b.at([0, -0.1 - ((k + 0.5) * (h - 0.2)) / n, 0], 0, () => b.at([0, -0.057, 0], 0, () => b.box(w - 0.12, 0.115, 0.016, { ...wood, color: tinted(b, look.color, 0.1) })), -0.62 + b.between(-0.06, 0.06), k === 2 ? 0.02 : 0);
}
/** Four slopes of big tiles over a rectangle, a little hollow, the eaves at y = 0. */
export function hip(b: Builder, w: number, d: number, h: number, color: number, { tile = 0.31, step = 0.4, moss = 0.2, hollow = 0.38 }: { tile?: number; step?: number; moss?: number; hollow?: number } = {}): void {
  const at = (t: number) => h * (t * (1 - hollow) + hollow * t * t), ridge = Math.max(0, (w - d) / 2), green = new THREE.Color(HUE.moss), tone = new THREE.Color(), phase = b.random() * 9;
  const sag = (x: number, t: number) => at(t) - 0.05 * Math.sin((x / w + 0.5) * Math.PI) * (1 - t * 0.5) + 0.012 * Math.sin(x * 3 + phase + t * 5);
  for (let turn = 0; turn < 4; turn++) b.at([0, 0, 0], (turn * Math.PI) / 2, () => {
    const long = turn % 2 === 0, half = (long ? w : d) / 2, run = d / 2, end = long ? ridge : 0, out = long ? d / 2 : w / 2, rows = Math.max(3, Math.round(Math.hypot(run, h) / step));
    b.sheet((u, v) => { const x = (u * 2 - 1) * lerp(half, end, v); return [x, sag(x, v) - 0.06, out - run * v]; }, 3, 4, 0.04, { color: HUE.dark, kind: 'wood', ghost: true });
    for (let row = 0; row < rows; row++) {
      const t = (row + 0.45) / rows, wide = lerp(half, end, t) * 2, cols = Math.max(1, Math.round(wide / tile)), lean = Math.atan2(at(Math.min(1, t + 0.05)) - at(t - 0.05), 0.1 * run), r = Math.min(tile, wide / cols) * 0.57, deep = Math.hypot(run, h) / rows + 0.12;
      for (let k = 0; k < cols; k++) {
        const x = ((k + 0.5) / cols - 0.5) * wide; if (row && b.random() < 0.012) continue;
        const hue = tone.setHex(tinted(b, color, 0.17)).lerp(green, b.random() < moss ? b.between(0.1, 0.55) : 0).getHex();
        b.at([x, sag(x, t) + b.between(0, 0.02), out - run * t + (row ? 0 : 0.05)], b.between(-0.05, 0.05), () => b.sheet((p, q) => { const a = (0.03 + p * 0.94) * Math.PI, wd = r * (0.84 + 0.18 * q); return [Math.cos(a) * wd, Math.sin(a) * wd * 0.74 - 0.045, (q - 0.5) * deep]; }, row ? 3 : 5, 1, row ? 0.024 : 0.034, { color: hue, kind: 'terracotta', wear: 0.12, ghost: true }), lean);
      }
    }
  });
  for (const x of [-1, 1]) for (const z of [-1, 1]) for (let k = 0, n = Math.round(Math.hypot(d / 2, d / 2, h) / 0.36); k < n; k++) {
    const t = (k + 0.4) / n, lean = Math.atan2(at(Math.min(1, t + 0.05)) - at(Math.max(0, t - 0.05)), 0.1 * (d / 2) * Math.SQRT2);
    b.at([x * lerp(w / 2, ridge, t), at(t) + 0.02, z * (d / 2) * (1 - t)], Math.atan2(x, z), () => b.sheet((p, q) => { const a = p * Math.PI, wd = 0.12 * (0.85 + 0.2 * q); return [Math.cos(a) * wd, Math.sin(a) * wd * 0.8, (q - 0.5) * 0.44]; }, 4, 1, 0.026, { color: tinted(b, color, 0.13), kind: 'terracotta', wear: 0.12, ghost: true }), lean);
  }
  if (ridge > 0.1) for (let k = 0, n = Math.round((ridge * 2) / 0.42) + 1; k < n; k++) b.at([lerp(-ridge, ridge, k / Math.max(1, n - 1)), h + 0.02, 0], Math.PI / 2 + b.between(-0.05, 0.05), () => b.sheet((p, q) => { const a = p * Math.PI; return [Math.cos(a) * 0.15, Math.sin(a) * 0.12, (q - 0.5) * 0.5]; }, 5, 1, 0.03, { color: tinted(b, color, 0.13), kind: 'terracotta', wear: 0.12, ghost: true }));
}
export interface Gap { x: number; y: number; w: number; h: number }
/** Upright boards nailed by several hands in the xy plane, from y = 0, open where `gaps` say: a cabin has four of these. */
export function planks(b: Builder, w: number, h: number, look: Look, gaps: Gap[] = [], { each = 0.24, ragged = 0.03, thick = 0.05, tilt = 1 }: { each?: number; ragged?: number; thick?: number; tilt?: number } = {}): void {
  const n = Math.max(2, Math.round(w / each)), step = w / n;
  for (let k = 0; k < n; k++) {
    const x = (k + 0.5) * step - w / 2, cut = gaps.filter((g) => Math.abs(x - g.x) < g.w / 2 + step * 0.1).sort((p, q) => p.y - q.y); let y = b.between(-ragged, ragged) * 0.6;
    const top = h + b.between(-ragged, ragged), piece = (y0: number, y1: number) => { if (y1 - y0 > 0.05) b.at([x, y0, b.between(-0.008, 0.012)], 0, () => b.box(step - 0.012, y1 - y0, thick, { ...look, color: tinted(b, look.color, 0.12), bevel: 0.008 }), 0, b.between(-0.006, 0.006) * tilt); };
    for (const g of cut) { piece(y, g.y); y = g.y + g.h; }
    piece(y, top);
  }
}
/** Rungs between two poles, from one point to another. */
export function ladder(b: Builder, from: P3, to: P3, w: number, look: Look): void {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]), yaw = Math.atan2(to[0] - from[0], to[2] - from[2]), pitch = Math.atan2(Math.hypot(to[0] - from[0], to[2] - from[2]), to[1] - from[1]);
  b.at(from, yaw, () => {
    for (const s of [-1, 1]) b.tube([[s * w / 2, -0.03, 0], [s * w * 0.48, long / 2, 0.012], [s * w * 0.44, long + 0.12, 0]], 0.035, 6, { ...look, ghost: true });
    for (let k = 0, n = Math.round(long / 0.3); k < n; k++) b.at([0, (k + 0.6) * (long / n), 0], 0, () => b.tube([[-w / 2 - 0.05, 0, 0.02], [w / 2 + 0.05, b.between(-0.015, 0.015), 0.02]], 0.024, 5, { ...look, color: tinted(b, look.color, 0.15), ghost: true }));
  }, pitch);
}
/** A trunk that has kept its knots, on its foot at `from`, forked under what it carries at `to`. */
export function trunk(b: Builder, from: P3, to: P3, r: number, look: Look, fork = 0.35): void {
  const bow = b.between(-0.09, 0.09), at = (t: number): P3 => [lerp(from[0], to[0], t) + bow * Math.sin(t * Math.PI), lerp(from[1], to[1], t), lerp(from[2], to[2], t) + bow * 0.6 * Math.sin(t * 5)], neck = Math.max(0.5, 1 - (fork * 1.7) / Math.max(1, to[1] - from[1]));
  b.tube(Array.from({ length: 8 }, (_, k) => at((k / 7) * (fork ? neck : 1))), (t) => r * (1.12 - 0.26 * t + 0.05 * Math.sin(t * 21)), 9, look);
  if (fork) for (const s of [-1, 1]) { const n = at(neck - 0.02); b.tube([n, [n[0] + s * fork * 0.55, lerp(n[1], to[1], 0.5), n[2]], [to[0] + s * fork, to[1], to[2]]], (t) => r * (0.72 - 0.16 * t), 7, look); }
}
/** Two posts and rope or rail between points given on a deck. */
export function guard(b: Builder, line: P3[], h: number, look: Look, each = 0.95): void {
  for (let k = 1; k < line.length; k++) {
    const a = line[k - 1], c = line[k], long = Math.hypot(c[0] - a[0], c[2] - a[2]), n = Math.max(1, Math.round(long / each));
    for (let i = k === 1 ? 0 : 1; i <= n; i++) { const t = i / n; b.at([lerp(a[0], c[0], t), lerp(a[1], c[1], t) - 0.05, lerp(a[2], c[2], t)], 0, () => b.box(0.075, h + 0.05 + b.between(-0.02, 0.05), 0.075, { ...look, ghost: true, bevel: 0.008 }), b.between(-0.03, 0.03), b.between(-0.03, 0.03)); }
    for (const [q, r] of [[1, 0.035], [0.52, 0.024]]) b.tube([[a[0], a[1] + h * q, a[2]], [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 + h * q - 0.02, (a[2] + c[2]) / 2], [c[0], c[1] + h * q, c[2]]], r, 6, { ...look, ghost: true });
  }
}
/** Boards laid across a frame, their upper side at y = 0: along x, `d` deep. */
export function floorboards(b: Builder, w: number, d: number, look: Look, each = 0.26): void {
  const n = Math.max(2, Math.round(w / each)), step = w / n;
  for (let k = 0; k < n; k++) b.at([(k + 0.5) * step - w / 2, -0.055 + b.between(-0.006, 0.006), b.between(-0.04, 0.04)], b.between(-0.006, 0.006), () => b.box(step - 0.014, 0.055, d, { ...look, color: tinted(b, look.color, 0.13), bevel: 0.008 }));
}
/** A pipe through `points`, its collars where it turns and every few metres: the light version of `main`, for a building that has many. */
export function pipe(b: Builder, points: P3[], r: number, look: Look, { every = 2.4, mended = -1, sides = 14 }: { every?: number; mended?: number; sides?: number } = {}): void {
  b.tube(bent(points, r * 2.1), r, sides, look);
  let n = 0;
  const from = new THREE.Vector3(), way = new THREE.Vector3();
  for (let k = 0; k + 1 < points.length; k++) {
    from.set(...points[k]); way.set(...points[k + 1]).sub(from); const long = way.length(); way.normalize();
    const free = long - r * 4.6, spots = long < r * 3.4 ? [long / 2] : Array.from({ length: Math.max(1, Math.round(free / every)) + 1 }, (_, i, { length } = { length: Math.max(1, Math.round(free / every)) + 1 }) => (k ? r * 2.3 : r * 0.6) + (i / (length - 1)) * (long - (k ? r * 2.3 : r * 0.6) - (k + 2 < points.length ? r * 2.3 : r * 0.6)));
    for (const s of spots) {
      const own: Look = n++ === mended ? { color: HUE.mended, kind: 'metal' } : look, p = from.clone().addScaledVector(way, s);
      b.at([p.x, p.y, p.z], Math.atan2(way.x, way.z), () => b.lathe([[r * 0.96, -r * 0.26], [r * 1.38, -r * 0.24], [r * 1.38, -r * 0.03], [r * 1.22, 0], [r * 1.38, r * 0.03], [r * 1.38, r * 0.24], [r * 0.96, r * 0.26]], sides, { ...own, ghost: true }), Math.PI / 2 - Math.asin(THREE.MathUtils.clamp(way.y, -1, 1)));
    }
  }
}
/** Another coat where `there` says so, over the wall of the house: its edge is the one of a brush. */
export function coat(own: Own, color: number, there: (x: number, y: number, z: number) => boolean): Look {
  if (own.wall.kind !== 'plaster') return own.wall; // Two kinds in one triangle make a third one.
  const other: Look = { ...own.wall, color };
  return ((x: number, y: number, z: number) => (there(x, y + 0.05 * Math.sin(x * 5.1 + z * 3) + 0.03 * Math.sin(x * 13 + z * 9), z) ? other : own.wall)) as unknown as Look;
}
/** The same colour, lighter or darker. */
export const toward = (color: number, other: number, by: number): number => new THREE.Color(color).lerp(new THREE.Color(other), by).getHex();
/** A squared length of wood from one point to another: `timber` for what is thin, or far from the eye. */
export function beam(b: Builder, from: P3, to: P3, w: number, h: number, look: Look): void {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  b.at(from, Math.atan2(to[0] - from[0], to[2] - from[2]), () => b.at([0, -h / 2, long / 2], 0, () => b.box(w, h, long + 0.02, { ...look, color: tinted(b, look.color, 0.08), bevel: Math.min(0.015, w * 0.14), ghost: true })), -Math.asin((to[1] - from[1]) / long));
}

// --- Water --------------------------------------------------------------------------------------------------------

export const WET: Look = { color: 0x3fb8c8, kind: 'water', ghost: true, front: true };
export const BLUE: Look = { color: HUE.water, kind: 'metal', wear: 0.2 };
/** A jar somebody has carried there, two bands painted on its belly. `dry`: nothing in it. */
export function urn(b: Builder, h: number, color: number, stripe: number, full = true): void {
  const r = h * 0.38, sides = 14, clay: Look = { color: tinted(b, color, 0.1), kind: 'terracotta', wear: 0.12 }, paint: Look = { ...clay, color: stripe }, line: P2[] = [[r * 0.6, 0], [r * 0.84, h * 0.18], [r, h * 0.42], [r * 1.0, h * 0.5], [r * 0.95, h * 0.6], [r * 0.9, h * 0.66], [r * 0.66, h * 0.84], [r * 0.62, h * 0.9], [r * 0.76, h], [r * 0.66, h], [r * 0.5, h * 0.88]];
  b.lathe(line.slice(0, 3), sides, clay); b.lathe(line.slice(2, 4), sides, paint); b.lathe(line.slice(3, 5), sides, clay); b.lathe(line.slice(4, 6), sides, paint); b.lathe(line.slice(5), sides, clay);
  b.at([0, h * 0.88, 0], 0, () => b.lathe([[r * 0.55, 0], [0, 0]], 10, full ? WET : { color: 0x2a1c16, kind: 'plain', ghost: true }));
  for (const s of [-1, 1]) if (b.random() < 0.8) b.tube(curve([[s * r * 0.92, h * 0.62, 0], [s * r * 1.32, h * 0.76, 0], [s * r * 0.98, h * 0.93, 0], [s * r * 0.68, h * 0.92, 0]], 7), h * 0.032, 5, clay);
}
/** A round wall of plates or staves between two heights, each with its own paint, none quite flush. */
export function hoopwall(b: Builder, count: number, r: (y: number) => number, y0: number, y1: number, paint: (k: number) => Look, { rows = 4, lap = 0.02, thick = 0.03 }: { rows?: number; lap?: number; thick?: number } = {}): void {
  for (let k = 0; k < count; k++) { const out = b.between(0, lap), a0 = (k / count) * TAU, a1 = ((k + 1.04) / count) * TAU, low = b.between(-0.02, 0.02); b.sheet((u, v) => { const a = lerp(a0, a1, u), y = lerp(y0 + low, y1 + low * 0.5, v), q = r(y) + out + 0.012 * u; return [Math.sin(a) * q, y, Math.cos(a) * q]; }, Math.max(2, Math.round(32 / count)), rows, thick, paint(k)); }
}
/** An iron strap about y with the heads of its bolts. */
export function strap(b: Builder, r: number, h: number, look: Look, bolts = 0): void {
  b.lathe([[r - 0.05, -h / 2], [r + 0.03, -h / 2], [r + 0.04, 0], [r + 0.03, h / 2], [r - 0.05, h / 2]], 32, { ...look, ghost: true });
  for (let k = 0; k < bolts; k++) { const a = ((k + 0.5) / bolts) * TAU; b.at([Math.sin(a) * (r + 0.03), 0, Math.cos(a) * (r + 0.03)], a, () => b.lathe([[0.034, 0], [0.028, 0.022], [0, 0.03]], 6, { ...look, ghost: true, fine: true }), Math.PI / 2); }
}
/** A trough hewn in one stone, along x, its back at z = 0, somebody's elbow worn in its rim. */
export function basin(b: Builder, w: number, d: number, h: number, look: Look, full = true): void {
  const inner = box(w - 0.24, 1, d - 0.22, 0.1).at(0, h * 0.4, d / 2);
  b.clay(carve(0.04, box(w, h + 0.2, d, 0.09).at(0, -0.2, d / 2), inner, box(0.36, 0.09, 0.4, 0.04).at(w * 0.16, h - 0.035, d)).uneven(0.014, 0.35, Math.floor(b.random() * 99), 2), look, { cell: 0.07, error: 0.009, care: 0.5, floor: -0.1, zones: [{ in: inner.grow(0.012), look: { color: full ? 0x6f9184 : 0xb59a78, kind: 'stone', wear: 0.1 } }] });
  if (full) b.at([0, h - 0.11, d / 2], 0, () => b.slabFlat(w - 0.2, d - 0.18, WET));
}
/** Drops one behind the other: a leak that has been there for years. */
export function leak(b: Builder, at: P3, fall: number): void { for (let y = 0.05, k = 0; y < fall; k++) { b.at([at[0], at[1] - y, at[2]], 0, () => b.lathe([[0, -0.05], [0.016, -0.015], [0.009, 0.02], [0, 0.05]], 5, { color: 0xbfeeea, kind: 'plain', wear: -0.3, ghost: true, fine: true })); y += 0.16 + 0.07 * k; } }
/** The wall of the house, but where `hue` gives another paint. Only over a coat: brick and stone keep their own. */
export function coats(own: Own, hue: (x: number, y: number, z: number) => number | null, wear = own.wall.wear): Look {
  if (own.wall.kind !== 'plaster') return own.wall;
  return ((x: number, y: number, z: number) => { const c = hue(x, y, z); return { ...own.wall, wear, color: c ?? own.wall.color }; }) as unknown as Look;
}
/** The stones of an arch cut in a round wall: `r` its radius at a height, `yaw` where it opens, `top` the height of its crown. Cut as wedges, a finger of joint between them. */
export function archRing(b: Builder, [x0, , z0]: P3, r: (y: number) => number, yaw: number, w: number, top: number, look: Look, tall = 0.24, count = 11): void {
  const half = w / 2, mid = top - half, step = Math.PI / count;
  for (let k = 0; k < count; k++) {
    const q = ((k + 0.5) / count - 0.5) * Math.PI, high = tall * b.between(0.93, 1.08) * (k * 2 + 1 === count ? 1.25 : 1), at = half + high * 0.42, x = Math.sin(q) * at, y = mid + Math.cos(q) * at, out = r(y), a = yaw + Math.asin(Math.max(-0.95, Math.min(0.95, x / out)));
    const low = (half - 0.03) * step - 0.015, up = (half + high) * step - 0.015, ring: P2[] = [[-low / 2, -high / 2], [low / 2, -high / 2], [up / 2, high / 2], [-up / 2, high / 2]];
    b.at([x0 + Math.sin(a) * (out - 0.13), y, z0 + Math.cos(a) * (out - 0.13)], a, () => b.at([0, 0, 0], 0, () => b.slab(ring, 0.17 + b.between(0, 0.025), { ...look, color: tinted(b, look.color, 0.1), bevel: 0.03, soft: true }), 0, -q));
  }
}
/** What tears it in threads and slides them down is in the wall material: water with `wear` 1. In its paint: red, the share fallen; green, how near its edge. */
const FALLING: Look = { color: 0x808080, kind: 'water', wear: 1, ghost: true };
const HEART: Look = { color: 0x58bfcc, kind: 'plain', wear: -0.3, ghost: true };
const foam = (b: Builder, count: number, wide: number, deep: number, size: number): void => { for (let k = 0; k < count; k++) { const s = size * b.between(0.5, 1.1); b.at([b.between(-0.5, 0.5) * wide, 0, b.between(-0.5, 0.5) * deep], 0, () => b.lathe([[s * 1.35, -0.015], [s, s * 0.26], [0, s * 0.38]], 7, { ...FALLING, color: 0xff0000 })); } };
const beads = (b: Builder, at: P3, r: number): void => b.at(at, 0, () => b.lathe([[0, -r * 1.7], [r * 0.95, -r * 0.4], [r * 0.7, r * 0.7], [0, r * 2.2]], 6, { color: 0xcff2ee, kind: 'plain', wear: -0.3, ghost: true, fine: true }));
/** Water that falls straight from a mouth at the origin: a rope which draws in, twists, then tears. */
export function stream(b: Builder, h: number, r = 0.16): void {
  const turn = b.random() * 9, size = (t: number, a: number) => r * (1 - 0.34 * Math.sin(Math.min(1, t * 1.5) * Math.PI) + 0.34 * t * t) * (1 + 0.22 * Math.sin(a * 2 + t * 5 + turn) + 0.12 * Math.sin(a * 5 - t * 9));
  // Whole in its middle whatever the threads do around it.
  b.sheet((u, v) => { const t = 1 - v, a = u * TAU, own = size(t, a) * 0.62; return [Math.sin(a) * own + 0.02 * Math.sin(t * 6 + turn), -h * t, Math.cos(a) * own]; }, 9, Math.max(5, Math.round(h * 3)), 0.01, HEART, undefined, (u, v) => (Math.sin(u * 19 + v * 2 + turn) > 0.8 ? 0xe2f5f1 : v < 0.12 ? 0xa5e2e4 : 0x58bfcc));
  for (const q of [1]) b.sheet((u, v) => { const t = 1 - v, a = u * TAU, own = size(t, a) * q; return [Math.sin(a) * own + 0.02 * Math.sin(t * 6 + turn), -h * t, Math.cos(a) * own]; }, 11, Math.max(5, Math.round(h * 3.4)), 0.012, FALLING, undefined, (_, v) => Math.round(255 * Math.min(0.4, (1 - v) * (q < 1 ? 0.1 : 0.5))) << 16);
  for (let k = 0; k < 9; k++) { const t = b.between(0.5, 0.97), a = b.random() * TAU; beads(b, [Math.sin(a) * r * (1 + t * 0.5), -h * t, Math.cos(a) * r * (1 + t * 0.5)], b.between(0.01, 0.022)); }
  b.at([0, -h, 0], 0, () => { foam(b, 8, r * 4.2, r * 4.2, r * 0.8); for (const [q, w] of [[2.2, 0.04], [3.5, 0.028]]) b.sheet((u, v) => { const a = u * TAU, own = r * q * (1 + 0.03 * Math.sin(a * 3 + q)) + w * (0.5 - v); return [Math.sin(a) * own, 0.008, Math.cos(a) * own]; }, 24, 1, 0.005, { color: 0x9fe0da, kind: 'plain', wear: -0.3, ghost: true, fine: true }); });
}
/** Water over a lip, from the origin toward +z: one skin whose folds open as they fall, foam below. */
export function spill(b: Builder, wide: number, drop: number, out = 0.16): void {
  const folds = b.random() * 6, skin = (out2: number, part: number) => (u: number, w: number): P3 => { const v = 1 - w, x = (u - 0.5) * wide * part; return [x * (1 - 0.12 * v), 0.02 - drop * v ** 1.6, out * (v < 0.08 ? v * 4 - 0.32 : 0.7 * ((v - 0.08) / 0.92) ** 0.7) + (0.012 + 0.04 * v) * Math.sin(x * 9 + folds + v * 3) - out2]; };
  b.sheet(skin(0.02, 0.86), Math.max(6, Math.round(wide / 0.09)), Math.max(4, Math.round(drop * 5)), 0.012, HEART, undefined, (u, w) => (Math.sin(u * wide * 34 + folds + w * 2) > 0.78 ? 0xe2f5f1 : w < 0.15 ? 0xa5e2e4 : 0x58bfcc));
  b.sheet(skin(0, 1), Math.max(5, Math.round(wide / 0.14)), Math.max(5, Math.round(drop * 6)), 0.014, FALLING, undefined, (u, w) => (Math.round(255 * Math.min(0.3, (1 - w) * (0.1 + drop * 0.25))) << 16) | (Math.round(255 * Math.abs(2 * u - 1) ** 2) << 8));
  b.at([0, -drop, out * 0.8], 0, () => foam(b, Math.max(4, Math.round(wide * 8)), wide * 0.95, 0.2, 0.1));
}
/** The hour is a level: a tube of glass from the origin up, `tall` long, twelve rings, a red float. Its open half looks toward +z. */
export function gauge(b: Builder, r: number, tall: number, level: number, alive: boolean, arm: number, reach = 99): void {
  const top = (alive ? level : 0) * tall, each = tall / 12, tube: Look = { color: 0xd3ebe0, kind: 'glass', wear: -0.2, ghost: true };
  b.at([0, top, 0], Math.PI / 2, () => b.lathe([[r, tall - top], [r, 0]], 24, tube, Math.PI)); for (const e of [-1, 1]) b.tube([[e * r, top, 0.01], [e * r, tall, 0.01]], 0.014, 6, { ...tube, color: 0xe9f7f0 });
  if (alive) {
    b.lathe([[r, 0], [r, top]], 24, { color: 0x3fb8bd, kind: 'plain', wear: -0.4, ghost: true }); b.at([0, top, 0], 0, () => { b.lathe([[r + 0.004, -0.045], [r + 0.012, -0.01], [r - 0.02, 0.012], [0, 0.006]], 22, { color: 0xc4f7ee, kind: 'plain', wear: -0.4, ghost: true }); });
    // The light in it, and the air that rises.
    for (const [a, q, long] of [[-0.55, 0.03, 0.94], [-0.38, 0.012, 0.8], [0.9, 0.016, 0.6]] as const) b.at([Math.sin(a) * r, top * (0.97 - long), Math.cos(a) * r], a, () => b.box(q * 2, top * long, 0.012, { color: 0x9fe6e2, kind: 'plain', bevel: 0, ghost: true }));
    for (let k = 0; k < 9; k++) { const a = b.between(-0.9, 0.9); b.at([Math.sin(a) * r, top * b.between(0.08, 0.95), Math.cos(a) * r], a, () => b.lathe([[0, -0.02], [0.02, 0], [0, 0.02]], 7, { color: 0xd8fbf6, kind: 'plain', ghost: true })); }
  } else b.at([0, 0.02, 0], Math.PI / 2, () => b.lathe([[r - 0.006, tall * 0.3], [r - 0.006, 0]], 20, { color: 0xb89c6a, kind: 'glass', wear: 0.4, ghost: true }, Math.PI));
  for (let k = 1; k <= 12; k++) { const y = k * each, great = k % 3 === 0, own = great ? 0.055 : 0.024; if (k === 12) continue; b.at([0, y, 0], 0, () => {
    b.lathe([[r + 0.004, -own], [r + own * 0.9, -own * 0.5], [r + own * 0.9, own * 0.5], [r + 0.004, own]], 20, { ...BRASS, ghost: true });
    if (great) b.at([0, 0, r + own * 0.9], 0, () => { b.box(0.17, 0.15, 0.03, { ...BRASS, bevel: 0.01 }); for (let j = 0; j < k / 3; j++) b.at([(j - (k / 3 - 1) / 2) * 0.05, 0.04, 0.018], 0, () => b.box(0.022, 0.07, 0.012, { color: 0x3a2a1c, kind: 'plain', bevel: 0, ghost: true })); });
    if (great && arm && y < reach) for (const e of [-1, 1]) b.tube([[e * (r + 0.02), 0, -0.03], [e * arm, 0, -0.28]], 0.026, 6, { ...BRASS, ghost: true }); }); }
  b.at([0, tall, 0], 0, () => b.lathe([[r - 0.04, 0], [r + 0.08, 0.02], [r + 0.08, 0.1], [r - 0.06, 0.17], [r * 0.4, 0.27], [r * 0.36, 0.4], [0, 0.4]], 20, BRASS));
  b.at([0, alive ? top + r * 0.42 : r * 0.7, 0], 0, () => { b.lathe([[0, -r * 0.65], [r * 0.5, -r * 0.55], [r * 0.9, -r * 0.16], [r * 0.96, r * 0.08], [r * 0.85, r * 0.32], [r * 0.45, r * 0.62], [0.03, r * 0.74], [0.02, r * 1.05], [0, r * 1.06]], 20, { color: 0xd23a28, kind: 'plain', wear: -0.2, ghost: true }); b.lathe([[r * 0.965, -r * 0.05], [r * 0.99, r * 0.06], [r * 0.94, r * 0.16]], 18, { color: HUE.ivory, kind: 'plain', ghost: true }); }, 0, alive ? 0.05 : 0.2);
}
/** A great leaf of beaten copper, from the origin along +z: brown where the rain leaves it, a rib and its veins riveted under it. */
export function copperBlade(b: Builder, long: number, wide: number, { lift = 0.3, droop = 0.2, cup = 0.25, alive = true }: { lift?: number; droop?: number; cup?: number; alive?: boolean } = {}): void {
  const hue = alive ? 0x78d4b4 : 0xb0b498, brown = 0x8a6444, half = (v: number) => (wide / 2) * Math.sin(Math.PI * Math.min(1, 0.2 + 0.8 * v ** 0.9)) ** 0.75 * (v > 0.98 ? 0.4 : 1), at = (u: number, v: number, off = 0): P3 => { const x = (u - 0.5) * 2, h = half(v); return [x * h, long * (lift * Math.sin(v * 1.9) - droop * v ** 2.4) + cup * Math.abs(x) ** 1.8 * h * (1 - 0.5 * v) + off + 0.018 * Math.sin(u * 19 + v * 7), v * long * (1 - 0.04 * Math.abs(x))]; };
  const paint = (u: number, v: number): number => { const e = Math.max(Math.abs(u - 0.5) * 2, v > 0.9 ? v : 0, v < 0.08 ? 0.95 : 0); return e > 0.82 ? brown : tinted(b, Math.sin(u * 13 + v * 5) > 0.75 ? toward(hue, brown, 0.45) : hue, 0.06); }, look: Look = { color: hue, kind: 'copper', wear: 0.15, ghost: true };
  b.sheet((u, v) => at(1 - u, 1 - v), 8, 10, 0.012, look, look, (u, v) => paint(1 - u, 1 - v)); b.sheet((u, v) => at(u, 1 - v, -0.02), 8, 10, 0.004, look, look, (u, v) => paint(u, 1 - v));
  const rib: Look = { color: brown, kind: 'copper', wear: 0.1, ghost: true }; b.tube(Array.from({ length: 9 }, (_, k) => at(0.5, 0.01 + k * 0.119, -0.045)), (t) => 0.05 - 0.032 * t, 7, rib); b.tube(Array.from({ length: 9 }, (_, k) => at(0.5, 0.01 + k * 0.119, 0.012)), 0.018, 5, rib);
  for (let k = 0; k < 5; k++) for (const e of [-1, 1]) { const v = 0.12 + k * 0.16, line = [0, 0.45, 0.9].map((q) => at(0.5 + e * q * 0.5, Math.min(0.97, v + q * 0.14), -0.035)); b.tube(line, 0.016, 5, rib); b.at(at(0.5 + e * 0.05, v, 0.012), 0, () => b.lathe([[0.022, 0], [0.012, 0.014], [0, 0.016]], 6, { ...rib, fine: true })); }
}
