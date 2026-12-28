import type { Builder, Look, P3 } from '../architecture/mesh';
import { rectangle } from '../architecture/mesh';
import { balk, bar, box, bulbs, chain, fence, fuse, gusset, H, IRON, lerp, netting, pulley, rope, shipLamp, small, tin, tinted, washing, drift } from './kit';
import { pot, sash } from './more';
import { load } from './quay';

/** The crane one lives in. Frame: its middle on the ground, the jib toward +x. The cabin at 18 m. */
const YELLOW: Look = { color: H.crane, kind: 'metal', wear: 0.34 };
export const CABIN = 17.6, JIB: P3 = [19, 33.5, 0];
/** Four legs that come together, crossed; `n` bays. */
function lattice(b: Builder, at: (t: number, corner: number) => P3, n: number, w: number, thin: number, look: Look = YELLOW): void {
  for (let c = 0; c < 4; c++) for (let k = 0; k < n; k++) {
    const own = { ...look, color: tinted(b, look.color, 0.1) };
    bar(b, at(k / n, c), at((k + 1) / n, c), w, own); bar(b, at((k + 1) / n, c), at((k + 1) / n, (c + 1) % 4), thin, own);
    bar(b, at(k / n, c), at((k + 1) / n, (c + 1) % 4), thin, own); if (!b.far || k % 2 === 0) bar(b, at(k / n, (c + 1) % 4), at((k + 1) / n, c), thin, own);
  }
}
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
export function crane(b: Builder, foot = 0): void {
  // Feet of stone in the salt, the portal, the tower.
  for (const [x, z] of CORNERS) { b.at([x * 3.6, foot - 0.4, z * 3.6], 0, () => { small(b, box(2, 1.5, 2, 0.18).uneven(0.06, 0.9, x + z * 3 + 9), { color: H.stone, kind: 'stone', wear: 0.2 }, 0.15); }); }
  b.at([0.5, foot, 0.4], 0, () => drift(b, 11, 6, 0.7, 6));
  lattice(b, (t, c) => { const w = lerp(3.6, 1.75, t ** 0.8); return [CORNERS[c][0] * w, lerp(foot + 1, CABIN - 1.6, t), CORNERS[c][1] * w]; }, 5, 0.36, 0.17);
  // The ring it turned on, the floor of the house, a balcony all around.
  b.at([0, CABIN - 1.7, 0], 0, () => b.lathe([[0, 0], [2.5, 0], [2.7, 0.2], [2.7, 0.6], [2.4, 0.75], [2.4, 1.1], [0, 1.1]], 26, { ...YELLOW, color: 0x7b4a2e }));
  b.at([0, CABIN - 0.55, 0], 0, () => b.box(7.6, 0.24, 6.4, { ...YELLOW, bevel: 0.03 }, 0.3)); b.at([0, CABIN - 0.31, 0], 0, () => b.box(7.5, 0.05, 6.3, { color: 0x8a5e3c, kind: 'wood', wear: 0.4 }, 0.3));
  const y = CABIN - 0.26, line: P3[] = []; for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0]]) for (let k = 0; k < 4; k++) line.push([lerp(CORNERS[i][0], CORNERS[j][0], k / 4) * 3.65, y, lerp(CORNERS[i][1], CORNERS[j][1], k / 4) * 3.05]); line.push(line[0]);
  fence(b, line, 1.05, { ...YELLOW, color: 0xa66a2a });
  // His house: sheets of three ships, a window on each side, a stove pipe.
  const wall = (w: number, h: number) => { b.at([0, h / 2, 0], 0, () => b.slab(rectangle(w, h), 0.1, { ...YELLOW, color: tinted(b, 0xc98a34, 0.05), bevel: 0.02 })); for (let x = -w / 2; x < w / 2 - 0.1; x += 1.1) b.at([x + 0.55, 0.05, 0.1], 0, () => b.sheet((u, v) => [(u - 0.5) * 1.12, v * (h - 0.05), 0.01 + (x > 0 ? 0.015 : 0)], 1, 3, 0.02, { color: tinted(b, b.pick([0xc98a34, 0xb9782c, 0xd29a48]), 0.08), kind: 'metal', wear: 0.4 })); };
  const W = 4.6, D = 3.6, T = 2.7;
  for (const [yaw, w, z] of [[0, W, D / 2], [Math.PI, W, D / 2], [Math.PI / 2, D, W / 2], [-Math.PI / 2, D, W / 2]] as const) b.at([Math.sin(yaw) * z, y, Math.cos(yaw) * z], yaw, () => { wall(w, T); for (const x of w > 4 ? [-1.05, 1.05] : [0]) b.at([x, 0.95, 0.15], 0, () => { sash(b, 1.55, 1.2, { lit: 1, frame: 0x6b4128, bars: [3, 2] }); b.lamp([0, 0.6, 1.2], 6, 1); }); });
  b.at([0, y + T, 0], 0, () => { small(b, fuse(0.1, box(W + 0.8, 0.22, D + 0.8, 0.08), box(W - 0.4, 0.5, D - 0.6, 0.2)), { ...YELLOW, color: 0x8a4a2c }, 0.14); b.tube([[-1.5, 0.4, -1], [-1.5, 1.9, -1], [-1.2, 2.2, -1]], 0.13, 8, { color: 0x3d2f2b, kind: 'metal', wear: 0.3 }); });
  // The A-frame, the machinery, the counterweight: a ship's boiler.
  const top = y + T + 0.5, peak: P3 = [-2.6, top + 5.2, 0];
  for (const z of [-1.5, 1.5]) { bar(b, [1.6, top - 0.2, z], [peak[0], peak[1], z * 0.35], 0.26, YELLOW); bar(b, [-3.4, y, z], [peak[0], peak[1], z * 0.35], 0.26, YELLOW); bar(b, [-3.1, top + 1.6, z * 0.8], [-0.4, top + 2.2, z * 0.7], 0.14, YELLOW); }
  b.at([-4.2, y + 0.9, 0], 0, () => b.at([0, 0, -1.6], 0, () => b.lathe([[0, 0], [0.9, 0.05], [1.05, 0.2], [1.05, 3], [0.9, 3.15], [0, 3.2]], 18, { color: 0x7b4a2e, kind: 'metal', wear: 0.5 }), Math.PI / 2));
  b.at([peak[0], peak[1] - 0.1, -0.35], 0, () => b.lathe([[0, 0], [0.55, 0], [0.6, 0.06], [0.48, 0.2], [0.48, 0.5], [0.6, 0.64], [0.55, 0.7], [0, 0.7]], 18, { ...IRON }), Math.PI / 2);
  // The jib, with a balcony halfway where he eats when there is no wind.
  const foot0: P3 = [2.2, top - 1.2, 0], end = JIB, dx = end[0] - foot0[0], dy = end[1] - foot0[1], long = Math.hypot(dx, dy), nx = -dy / long, ny = dx / long;
  lattice(b, (t, c) => { const w = 0.95 * Math.sin(Math.PI * (0.12 + 0.76 * t)) + 0.16, u = CORNERS[c][0] * w, z = CORNERS[c][1] * w; return [lerp(foot0[0], end[0], t) + nx * u, lerp(foot0[1], end[1], t) + ny * u, z]; }, 11, 0.17, 0.085);
  small(b, fuse(0.15, box(2.6, 0.7, 0.9, 0.2).at(0.9, -0.5, 0, 0, 0, -0.2), box(0.9, 1.1, 0.7, 0.15).at(1.9, -1.1, 0)).at(...end), YELLOW, 0.13);
  for (const z of [-0.3, 0.3]) { rope(b, [peak[0], peak[1] + 0.4, z], [lerp(foot0[0], end[0], 0.96), lerp(foot0[1], end[1], 0.96) + 0.5, z], 0.15, 0.04, 0x3d302a); rope(b, [peak[0], peak[1] + 0.2, z], [lerp(foot0[0], end[0], 0.55), lerp(foot0[1], end[1], 0.55) + 0.8, z], 0.1, 0.03, 0x3d302a); rope(b, [peak[0], peak[1] + 0.3, z], [-4.2, y + 2, z], 0, 0.035, 0x3d302a); }
  // The hook of the evening: what the ships of the sand bring, hanging until morning.
  const hook: P3 = [end[0] + 1.9, end[1] - 1.3, 0]; rope(b, hook, [hook[0], hook[1] - 6.6, 0], 0, 0.035, 0x3d302a); rope(b, [hook[0] - 0.3, hook[1], 0], [hook[0] - 0.05, hook[1] - 6.6, 0], 0, 0.03, 0x3d302a);
  b.at([hook[0], hook[1] - 6.4, 0], 0.4, () => { pulley(b, 0.34); b.at([0, -3.9, 0], 0, () => b.at([0, 0, 0], 0, () => { netting(b, 1.2, 2.9, 0.05); b.at([0, 0, 0], 0, () => load(b), 0, 0, 1.9); })); });
  // He lives here: washing, a pot, lamps, a basket that he lets down at noon.
  washing(b, [-3.6, y + 2.2, 3.1], [-0.6, y + 2.3, 3.1], [0xe6dccb, 0x8f3026, 0x7d9db5], 0.2); for (const x of [-3.6, -0.6]) balk(b, [x, y, 3.1], [x, y + 2.4, 3.1], 0.09, 0.09, { color: 0x74462c, kind: 'wood' });
  b.at([3.2, y, 2.6], 0, () => pot(b, 0.26, 0.4, 0xb8694a, 'agave')); b.at([2.5, y, 2.7], 0, () => pot(b, 0.2, 0.3, H.jar, 'agave'));
  for (const [x, z] of [[2.7, 2.2], [-2.7, 2.2], [2.7, -2.2]]) b.at([x, y + 2.5, z], 0, () => shipLamp(b, 1.3, 1.1, 8));
  bulbs(b, [-3.6, y + 1.2, 3.1], [3.6, y + 1.2, 3.1], { sag: 0.4, each: 0.8, size: 1.3, level: 0.4 });
  // The ladder, in three flights with their landings.
  for (let k = 0; k < 3; k++) { const y0 = foot + 1 + k * 5, y1 = y0 + 5, x = 2.5 - k * 0.55; for (const z of [-0.26, 0.26]) bar(b, [x + 0.5, y0, z], [x, y1, z], 0.07, IRON); for (let h = 0.3; h < 5; h += 0.34) bar(b, [lerp(x + 0.5, x, h / 5), y0 + h, -0.26], [lerp(x + 0.5, x, h / 5), y0 + h, 0.26], 0.045, { ...IRON, ghost: true }); }
  rope(b, [3.2, y - 0.1, 3], [3.2, y - 7, 3], 0, 0.02);
  b.at([3.2, y - 7.3, 3], 0, () => b.lathe([[0, 0], [0.24, 0], [0.32, 0.34], [0.29, 0.34], [0.2, 0.06], [0, 0.06]], 12, { color: 0xb0884e, kind: 'straw', ghost: true }));
  for (const [x, z] of CORNERS) for (const h of [0.2, 0.4, 0.6]) { const w = lerp(3.6, 1.75, h ** 0.8); if (z > 0) b.at([x * w, lerp(foot + 1, CABIN - 1.6, h), z * w + 0.2], 0, () => gusset(b, 0.7, 0.7, { ...YELLOW, color: 0x9a5f26 })); }
  void chain; void tin;
}
