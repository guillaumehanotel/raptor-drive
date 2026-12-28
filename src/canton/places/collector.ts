import { curve, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';

const PALE: Look = { color: 0xe9d9ba, wear: 0.02, kind: 'plaster' }, RIB: Look = { color: 0xd8c39d, wear: 0.05, kind: 'plaster', ghost: true }, SHELL: Look = { color: 0x4d9a88, kind: 'copper', wear: 0.22 }, UNDER: Look = { color: 0x2f7468, kind: 'copper', wear: 0.3 }, RIM: Look = { color: 0xc99a52, kind: 'metal', wear: 0.3, ghost: true };
/** m, all of it: the canton is composed around this height. */
export const TALL = 330;
/** Which way each arm goes, how far, where its cup opens, how wide. From the balcony of the Crest three of them stand apart from the trunk. */
const ARMS: readonly [turn: number, out: number, y: number, r: number, from: number][] = [
  [0.35, 96, 226, 56, 0.36], [1.75, 84, 182, 43, 0.3], [2.75, 104, 240, 60, 0.4], [4.05, 74, 160, 38, 0.27], [5.2, 100, 206, 51, 0.34],
];

/**
 * The great collector of La Corolle, at its true size: a trunk whose stems part like those of a lily, and cups of
 * copper that drank the dew of the whole basin. It stands at the origin, inside its pool of 20 m.
 */
export function greatCollector(b: Builder): void {
  const fine = b.far ? 0.5 : 1, n = (k: number) => Math.max(6, Math.round(k * fine));
  // The trunk: wide where it leaves the pool, thin at the waist, wide again under its own cup.
  const trunk = (y: number) => 9.4 + 10.6 * Math.exp(-y / 17) + 5 * Math.exp(-(((y - 98) / 46) ** 2)) - 4.2 * Math.min(1, Math.max(0, (y - 140) / 140)), rows = n(30), side: P2[] = [];
  for (let k = 0; k <= rows; k++) { const y = -3 + (TALL - 32) * (k / rows) ** 1.25; side.push([trunk(Math.max(0, y)), y]); }
  b.lathe(side, n(36), PALE);
  // Stems wound together: each leaves the pool on its own, and one out of two leaves the trunk with an arm.
  for (let k = 0; k < 10; k++) {
    const a0 = (k / 10) * Math.PI * 2, turn = 0.5, path: P3[] = [];
    for (let i = 0; i <= 9; i++) { const t = i / 9, y = -2 + t * 276, r = trunk(Math.max(0, y)) + 0.5 - 0.9 * t, a = a0 + turn * t; path.push([Math.sin(a) * r, y, Math.cos(a) * r]); }
    b.tube(curve(path, n(26)), (t) => 2.8 * (1 - 0.62 * t) + 1.2 * Math.exp(-t * 16), n(8), { ...PALE, color: k % 2 ? 0xe2cfa9 : 0xefe1c4, ghost: true });
  }
  const cup = (r: number, deep: number) => {
    const form = (p: number) => deep * (0.16 * p + 0.84 * p ** 2.3), upper: P2[] = [], lower: P2[] = [], steps = n(9);
    for (let k = 0; k <= steps; k++) { const p = k / steps; upper.push([r * (1 - p), form(1 - p) + 0.35]); lower.push([Math.max(1.6, r * p), form(p) - 0.5 * (1 - p)]); }
    b.lathe([...lower, [r * 1.012, deep + 0.1], [r * 1.012, deep + 0.75]], n(56), UNDER);
    b.lathe([[r * 1.012, deep + 0.75], ...upper], n(56), SHELL);
    // Ribs under the leaf and over it, as in an umbrella.
    const ribs = b.far ? 14 : 22;
    for (let k = 0; k < ribs; k++) { const a = (k / ribs) * Math.PI * 2, line = (up: number) => Array.from({ length: 7 }, (_, i) => { const p = 0.06 + (i / 6) * 0.95; return [Math.sin(a) * r * p, form(p) + up, Math.cos(a) * r * p] as P3; }); b.tube(line(-0.9), (t) => (0.35 + r * 0.008) * (1 - 0.55 * t), 5, RIB); if (!b.far) b.tube(line(0.45), 0.2, 4, RIM); }
    b.tube(Array.from({ length: n(49) }, (_, k, ) => { const a = (k / (n(49) - 1)) * Math.PI * 2; return [Math.sin(a) * r * 1.015, deep + 0.4, Math.cos(a) * r * 1.015] as P3; }), 0.4 + r * 0.007, 6, RIM);
    if (!b.far) b.tube(Array.from({ length: 41 }, (_, k) => { const a = (k / 40) * Math.PI * 2; return [Math.sin(a) * r * 0.62, form(0.62) + 0.4, Math.cos(a) * r * 0.62] as P3; }), 0.22, 4, RIM);
  };
  b.at([0, TALL - 37, 0], 0, () => cup(74, 27));
  // The neck that carries the great cup opens under it.
  b.lathe([[5.6, TALL - 74], [6, TALL - 54], [9, TALL - 41], [15.5, TALL - 35], [24, TALL - 32.4]], n(28), PALE);
  for (const [turn, out, y, r, from] of ARMS) b.at([0, 0, 0], turn, () => {
    const root = from * TALL * 0.52, lean = out / 100;
    const line = curve([[0, root - 26, trunk(root) * 0.25], [0, root + 12, trunk(root) * 0.6], [0, root + (y - root) * 0.44, out * 0.3], [0, y - 27, out * 0.68], [0, y - 14, out * 0.93], [0, y + 0.6, out]], n(34));
    b.tube(line, (t) => 8.2 * (1 - t) ** 0.8 + 2.6 + 1.4 * Math.max(0, t - 0.85) * 8, n(16), PALE);
    b.at([0, y, out], 0, () => { cup(r, r * 0.3); b.lathe([[3, -8], [3.7, -4], [8, -0.6], [13, 1.2]], n(18), PALE); }, 0.12 * lean);
    // Its water comes down inside the arm: one sees the pipe where it leaves the cup.
    if (!b.far) b.tube(line.slice(4).map(([x, h, z]) => [x + 3.2, h - 1.2, z] as P3), 0.8, 6, { color: 0x2f55a4, kind: 'metal', ghost: true });
  });
  // Two galleries around the trunk, and the mast with its lamp.
  for (const y of [30, 104]) { const r = trunk(y) + 2.6; b.at([0, y, 0], 0, () => { b.lathe([[r - 2, -1.6], [r + 0.4, -0.3], [r + 0.4, 0.2], [r - 2, 0.3]], n(36), { color: 0xc99772, kind: 'terracotta' }); if (!b.far) for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; b.at([Math.sin(a) * r, 0.2, Math.cos(a) * r], a, () => b.box(0.24, 1.2, 0.24, RIB)); } b.at([0, 1.3, 0], 0, () => b.lathe([[r - 0.15, 0], [r + 0.15, 0], [r + 0.15, 0.2], [r - 0.15, 0.2]], n(36), RIM)); }); }
  b.tube([[0, TALL - 34, 0], [0, TALL + 14, 0]], (t) => 0.7 * (1 - 0.75 * t), 6, RIM);
  b.at([0, TALL + 14, 0], 0, () => b.lathe([[0, 0], [0.9, 0.7], [0.9, 1.5], [0, 2.3]], 10, { color: 0xffb45a, kind: 'lamp', glow: 1 }));
}
