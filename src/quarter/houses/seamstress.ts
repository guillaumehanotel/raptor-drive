import { adobe, rubble, vigas } from '../../architecture/clay/masonry';
import { archway, box, rect } from '../../architecture/clay/sdf';
import { curve, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { basket, climber, door, foliage, HUE, lantern, pot, sash, shutters, sill, timber } from '../fittings';
import type { House } from '../house';
import { blossom, bolt, chain, cup, deck, lerp, log, railing, rope, shade, stool, table, tool, washingLine } from '../parts-a';

const OCHRE = 0xdf9f5c, CREAM = 0xead2a4, RED = 0xa83a2c, BEAM: Look = { color: 0x6b4632, kind: 'wood', wear: 0.2 }, FLIGHT: Look = { color: 0xa5402e, kind: 'wood', wear: 0.34 };
const cloth = (color: number, wear = 0.18): Look => ({ color, kind: 'cloth', wear, ghost: true });
/** The tower: its middle, its half, its front over the workshop, the floors one walks on. */
const TX = -1.2, HALF = 1.62, FACE = -1.12, F1 = 2.42, F2 = 4.66, ROOF = 6.72;
/** The cloth that is being sewn: strips side by side, and how far up each seam the beans have come. */
const CLOTH = { x: -2.68, strip: 0.31, n: 6, top: 7.35, low: 3.02, z: -0.78, sewn: [4.6, 5.35, 3.95, 5.0, 4.25] };

/**
 * Ninon, a tomato, mends the awnings of the whole street. At the foot of each seam she plants a bean: it climbs from eyelet
 * to eyelet and closes the seam behind it, a hand a day. When the pods are ripe the awning is done; one eats the thread that is left over.
 * Her own awning came down in the wind two summers ago. She will see to it.
 */
export const house: House = {
  name: 'La couturière de stores', w: 6, deep: 4.6,
  draw(b) { walls(b); mended(b); stairs(b); sewn(b); spool(b); workshop(b); own(b); high(b); foot(b); },
  folk: [
    { who: 'tomato', at: [-1.46, 0.33, -0.86], face: -0.55, act: 'knead' },
    { who: 'garlic', at: [1.72, 0.2, 0.3], face: -0.45, act: 'sit' },
  ],
};

/** A ball of wool, resting on y = 0, with the last turns of its thread. */
function ball(b: Builder, r: number, color: number): void {
  b.at([0, r, 0], 0, () => {
    b.lathe(Array.from({ length: 11 }, (_, k) => [Math.sin((k / 10) * Math.PI) * r, -Math.cos((k / 10) * Math.PI) * r] as P2), 18, { color, kind: 'cloth', ghost: true });
    for (let k = 0; k < 5; k++) { const lean = k * 1.3, turn = k * 2.1; b.tube(Array.from({ length: 17 }, (_, n) => { const a = (n / 16) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a) * Math.sin(lean), z = Math.sin(a) * Math.cos(lean); return [(x * Math.cos(turn) + z * Math.sin(turn)) * r, y * r, (z * Math.cos(turn) - x * Math.sin(turn)) * r] as P3; }), r * 0.05, 4, { color, kind: 'cloth', ghost: true, fine: true }, false); }
  });
}
function walls(b: Builder): void {
  adobe(b, {
    look: { color: OCHRE, wear: 0.17 }, foot: { h: 0.5, look: { color: 0x8f4a38, wear: 0.24 }, out: 0.04 }, reveal: { color: CREAM, wear: 0.15 }, trim: { color: CREAM, wear: 0.15 }, soft: 0.05, chips: 4, cell: 0.082,
    bodies: [
      { w: 3.4, h: 2.84, d: 4.3, at: [TX, 0, -2.15], parapet: [0.42, 0.24], batter: 0.08, round: 0.2 },
      { w: HALF * 2, h: ROOF + 0.44, d: 3.1, at: [TX, 0, FACE - 1.55], parapet: [0.44, 0.24], batter: 0.16, round: 0.24, worn: 1 },
      { w: 1.35, h: 8.35, d: 1.35, at: [TX + 0.72, 0, FACE - 2.3], parapet: [0.24, 0.2], batter: 0.05, round: 0.2 },
    ],
    holes: [
      { flat: archway(2.3, 2.02, 0, 0, 0.55), at: [TX - 0.12, 0.04, 0], deep: 2.9 },
      { flat: archway(0.78, 1.78, 0, 0, 0.36), at: [0.0 - 0.14, F1 + 0.02, FACE], deep: 0.34, flare: 0.05 },
      { flat: rect(0.72, 0.96, 0, 0.48, 0.06), at: [-0.2, F2 + 0.34, FACE], deep: 0.3, flare: 0.04 },
      { flat: rect(0.5, 0.5, 0, 0.25, 0.24), at: [TX + 0.72, 7.35, FACE - 2.3 + 0.675], deep: 0.25 },
      { flat: rect(0.6, 0.8, 0, 0.4, 0.06), at: [TX - HALF, F1 + 1.0, -1.62], yaw: -Math.PI / 2, deep: 0.28, flare: 0.04 }, { flat: rect(0.5, 0.62, 0, 0.31, 0.06), at: [TX - HALF, F2 + 0.75, -3.3], yaw: -Math.PI / 2, deep: 0.28, flare: 0.04 },
      { flat: archway(0.7, 1.7, 0, 0, 0.3), at: [TX + HALF, F2 + 0.02, -2.0], yaw: Math.PI / 2, deep: 0.3 },
    ],
    cut: [box(0.9, 1.2, 0.86, 0.05).at(TX + HALF, ROOF, -2.62)],
    scars: [{ at: [0.2, 4.35, FACE + 0.05], size: 0.7, tall: 0.75 }, { at: [-2.75, 1.0, 0.05], size: 0.55, tall: 1.1 }, { at: [TX - HALF - 0.02, 4.9, -1.7], size: 0.6, tall: 0.6 }, { at: [TX - HALF - 0.08, 1.2, -3.2], size: 0.9, tall: 0.6 }],
  });
  b.at([-0.14, F1 + 0.02, FACE - 0.32], 0, () => door(b, 0.76, 1.76, 0x5d7f5c, { arch: 0.36, pane: true, ajar: 0.2 }));
  b.at([-0.2, F2 + 0.34, FACE - 0.28], 0, () => sash(b, 0.72, 0.96, { bars: [2, 3], lit: 0.8 }));
  b.at([-0.2, F2 + 0.32, FACE], 0, () => { sill(b, 0.8, 0.44, { color: CREAM, kind: 'stone' }); shutters(b, 0.76, 0.98, 0x5d7f5c, [0.25, 0.12]); });
  b.at([TX + 0.72, 7.35, FACE - 1.84], 0, () => sash(b, 0.5, 0.5, { round: 0.24 }));
  b.at([TX + HALF - 0.28, F2 + 0.02, -2.0], Math.PI / 2, () => door(b, 0.68, 1.68, 0x8a4a34, { arch: 0.3 }));
  b.at([-0.2, 6.42, FACE + 0.04], 0, () => vigas(b, 0.95, 2, 0.3, 0.07)); b.at([TX - HALF - 0.03, 6.3, -2.7], -Math.PI / 2, () => vigas(b, 2.6, 4, 0.3, 0.07)); b.at([TX, 2.28, 0.03], 0, () => vigas(b, 3.0, 5, 0.24, 0.06));
}

/** A crack goes up the side of the house. She did with it what she does with everything. */
function mended(b: Builder): void {
  const x = (y: number) => TX - (y > 2.75 ? HALF + 0.02 : 1.72) - 0.12 * Math.max(0, 1 - y / 4) ** 2, line: P3[] = Array.from({ length: 17 }, (_, k) => { const y = 0.75 + k * 0.33; return [x(y), y, -2.75 + 0.05 * k + 0.13 * Math.sin(k * 2.1) + 0.12 * Math.sin(k * 0.7)]; });
  b.tube(line, (t) => 0.035 * Math.sin(Math.PI * (0.06 + t * 0.9)), 5, { color: 0x5b3526, kind: 'plain', ghost: true });
  for (let k = 0; k < 16; k++) { const [, y, z] = line[k], s = k % 2 ? 1 : -1, w = b.between(0.17, 0.25); b.tube(curve([[x(y) + 0.02, y - 0.05 * s, z - w], [x(y) - 0.045, y, z - w * 0.6], [x(y) - 0.05, y + 0.03 * s, z + w * 0.6], [x(y) + 0.02, y + 0.07 * s, z + w]], 7), 0.026, 6, { color: RED, kind: 'cloth', wear: 0.2, ghost: true }); }
  const end = line[16]; b.tube(curve([end, [end[0] - 0.08, end[1] - 0.1, end[2] + 0.2], [end[0] - 0.1, end[1] - 0.55, end[2] + 0.28], [end[0] - 0.07, end[1] - 1.0, end[2] + 0.2]], 10), 0.022, 6, { color: RED, kind: 'cloth', ghost: true });
  // The needle stayed on its thread.
  b.tube([[end[0] - 0.07, end[1] - 0.98, end[2] + 0.2], [end[0] - 0.06, end[1] - 1.62, end[2] + 0.24]], (t) => 0.024 * (1 - t) + 0.004, 7, { color: 0xb8b0a4, kind: 'metal', wear: 0.05, ghost: true });
  b.at([TX - HALF + 0.24, F1 + 1.0, -1.62], -Math.PI / 2, () => sash(b, 0.6, 0.8, { bars: [2, 2] })); b.at([TX - HALF - 0.02, F1 + 0.98, -1.62], -Math.PI / 2, () => { sill(b, 0.66, 0.4, { color: CREAM, kind: 'stone' }); shutters(b, 0.64, 0.82, 0x5d7f5c, [0.15, 0.3]); b.at([0, 0, 0.12], 0, () => pot(b, 0.1, 0.17, HUE.tile, 'flower')); });
  b.at([TX - HALF + 0.24, F2 + 0.75, -3.3], -Math.PI / 2, () => sash(b, 0.5, 0.62, { bars: [2, 2], lit: 0.7 })); b.at([TX - HALF, F2 + 0.73, -3.3], -Math.PI / 2, () => sill(b, 0.56, 0.4, { color: CREAM, kind: 'stone' }));
  climber(b, [[TX - 1.95, 0, -3.9], [TX - 1.85, 1.4, -3.75], [TX - 1.74, 2.7, -3.9], [TX - 1.72, 4.2, -3.6], [TX - 1.7, 5.2, -4.0]], { r: 0.34, hang: 0.4, flower: 0.15 });
}
/** Three flights, back and forth, their strings cut like the teeth of a rack. */
function stairs(b: Builder): void {
  const left = 0.66, right = 2.62, wide = 0.68;
  const flight = (from: P2, to: P2, z: number, n: number) => {
    const go = (to[0] - from[0]) / n, rise = (to[1] - from[1]) / n, teeth: P2[] = [];
    for (let k = 0; k < n; k++) { teeth.push([from[0] + go * k, from[1] + rise * (k + 1) - 0.045], [from[0] + go * (k + 1), from[1] + rise * (k + 1) - 0.045]); }
    const s = Math.sign(go), ring: P2[] = [[from[0], from[1] - 0.02], ...teeth, [to[0], to[1] - 0.36], [from[0] + s * 0.3, from[1] - 0.02]];
    for (const d of [-1, 1]) b.at([0, 0, z + d * (wide / 2 - 0.05) - 0.03], 0, () => b.slab(s > 0 ? [...ring].reverse() : ring, 0.06, { ...FLIGHT, bevel: 0.012 }));
    for (let k = 0; k < n; k++) b.at([from[0] + go * (k + 0.5) - s * 0.02, from[1] + rise * (k + 1) - 0.045, z + b.between(-0.012, 0.012)], b.between(-0.02, 0.02), () => b.box(Math.abs(go) + 0.06, 0.045, wide + b.between(0, 0.05), { color: b.pick([0xa07d58, 0x92704f, 0xb08a60]), kind: 'wood', wear: 0.35, bevel: 0.012, soft: true }));
    railing(b, [[from[0] + go * 0.5, from[1] + rise * 0.6, z + wide / 2 - 0.02], [to[0] - go * 0.3, to[1] - rise * 0.4, z + wide / 2 - 0.02]], 0.74, { each: 0.36, look: BEAM });
  };
  flight([right + 0.24, 0.02], [left + 0.02, F1], -0.62, 12); flight([left + 0.1, F1], [right - 0.18, F2], -1.36, 11); flight([right - 0.2, F2], [left - 0.02, ROOF], -2.62, 10);
  // The landings, and what holds them up: three trunks that were straight once.
  const landing = (x: number, y: number, z: number, w: number, d: number) => { b.at([x, y, z], 0, () => deck(b, w, d, { color: 0x92704f, kind: 'wood', wear: 0.3 })); for (const s of [-1, 1]) timber(b, [x - w / 2, y - 0.12, z + s * (d / 2 - 0.08)], [x + w / 2, y - 0.12, z + s * (d / 2 - 0.08)], 0.1, 0.13, BEAM); };
  landing(0.56, F1, -1.0, 0.44, 1.46); landing(2.62, F2, -2.0, 0.66, 1.98);
  landing(1.35, F2, -2.0, 1.9, 0.5);
  railing(b, [[2.92, F2, -1.04], [2.92, F2, -2.96]], 0.76, { each: 0.3, look: BEAM }); railing(b, [[2.36, F2, -1.03], [2.92, F2, -1.04]], 0.76, { each: 0.3, look: BEAM });
  for (const [x, z, h, x1] of [[2.88, -1.12, F2 - 0.15, 2.84], [2.9, -2.92, F2 - 0.15, 2.86], [0.72, -0.34, F1 - 0.15, 0.7], [1.5, -2.95, F2 - 0.15, 1.45]] as const) log(b, [x, -0.5, z], [x1, h, z], 0.095, 0.08, BEAM);
  log(b, [2.86, F2 - 1.0, -1.12], [2.4, F2 - 0.16, -1.12], 0.05, 0.045, BEAM);
}

const at = (x: number, y: number): P3 => [x, y, CLOTH.z + 0.05 * Math.sin(x * 3 + y * 0.9) + 0.06 * Math.sin(y * 1.7)];
/** An awning on its way: red and cream strips, held together below, loose above. */
function sewn(b: Builder): void {
  const { x: x0, strip, n, top, low, sewn: up } = CLOTH, loose = (i: number, y: number) => { const g = i < 0 || i >= n - 1 ? 0.25 : Math.min(1, Math.max(0, (y - up[i]) / 0.5)); return g * Math.sin(Math.min(1, Math.max(0, (top - y) / (top - (up[i] ?? low)))) * Math.PI) ** 0.7; };
  for (let i = 0; i < n; i++) {
    const color = i % 2 ? CREAM : RED;
    b.sheet((u, v) => {
      const y = lerp(low, top, v), l = loose(i - 1, y), r = loose(i, y), g = (l + r) / 2, x = x0 + strip * (i + 0.5) + (u - 0.5) * strip + (u < 0.5 ? l * 0.055 * (1 - u * 2) : -r * 0.055 * (u * 2 - 1)) + 0.05 * g * Math.sin(y * 1.9 + i * 2.2), p = at(x, y);
      return [p[0], y, p[2] + g * (0.13 * Math.sin(y * 2.3 + i * 1.9) + 0.09 * Math.sin((u - 0.5) * 3 + y * 3 + i)) + 0.012 * Math.sin(u * Math.PI)];
    }, 5, 34, 0.014, cloth(color), cloth(i % 2 ? 0xd3b98a : 0x8a2f25));
  }
  // The sewn end winds on a second roll, on two crutches.
  b.at([x0 + (strip * n) / 2, low - 0.2, CLOTH.z - 0.02], 0, () => bolt(b, strip * n + 0.02, 0.13, RED, CREAM)); b.tube([[x0 - 0.14, low - 0.07, CLOTH.z - 0.02], [x0 + strip * n + 0.14, low - 0.07, CLOTH.z - 0.02]], 0.03, 7, { ...BEAM, ghost: true });
  for (const x of [x0 - 0.09, x0 + strip * n + 0.09]) { b.tube([[x, F1, CLOTH.z], [x, low - 0.1, CLOTH.z - 0.02]], 0.03, 6, BEAM); for (const s of [-1, 1]) b.tube([[x, low - 0.12, CLOTH.z - 0.02], [x, low - 0.02, CLOTH.z - 0.02 + s * 0.08]], 0.02, 5, BEAM); }
  // The seams: a bean in each, through the brass eyelets, first left, then right.
  const vine: Look = { color: 0x6f8a3a, kind: 'plain', ghost: true };
  up.forEach((h, i) => {
    const x = x0 + strip * (i + 1), step = 0.15, holes = Math.floor((Math.min(top - 0.4, h + 1.0) - low - 0.1) / step), path: P3[] = [];
    b.at([x + 0.02, 2.8, -0.15], i, () => pot(b, 0.1 + 0.02 * (i % 2), 0.17, i % 2 ? 0xc77a4a : HUE.tile, 'none'));
    path.push([x + 0.02, 2.96, -0.15], [x + 0.03, 3.06, -0.4]);
    for (let k = 0; k < holes; k++) { const y = low + 0.12 + k * step; for (const s of [-1, 1]) { const g = Math.min(1, Math.max(0, (y - h) / 0.5)), p = at(x + s * (0.045 + g * 0.05), y); if (y < h || k % 2) b.at([p[0], p[1], p[2] + 0.022 + g * 0.05], 0, () => b.stamp('eyelet', (one) => one.at([0, 0, 0], 0, () => one.lathe([[0.011, 0], [0.013, 0.008], [0.022, 0.008], [0.024, 0]], 8, { color: HUE.brass, kind: 'metal', wear: 0.1, ghost: true, fine: true }), Math.PI / 2))); } if (y < h) { const p = at(x + (k % 2 ? 0.05 : -0.05), y); path.push([p[0], y, p[2] + 0.035]); } }
    const tip = at(x, h + 0.16); path.push([tip[0] + 0.05, h + 0.1, tip[2] + 0.12], [tip[0] - 0.03, h + 0.24, tip[2] + 0.18]);
    b.tube(curve(path, path.length * 4), (t) => 0.019 * (1 - 0.6 * t), 5, vine);
    for (let k = 2; k < path.length; k++) if (k % 2 || k > path.length - 4) { const p = path[k], s = k % 4 < 2 ? 1 : -1; for (const [turn, lift] of [[-0.9, 0.5], [0, 0.9], [0.9, 0.5]] as const) b.blade([p[0] + s * 0.03, p[1], p[2] + 0.02], s * 0.9 + turn, lift, b.between(0.14, 0.23), 0.13, 0.45, HUE.leaf, HUE.young, 2); }
    // Ripe at the bottom, in flower at the top.
    for (let y = low + 0.35, k = 0; y < h - 0.2; y += b.between(0.24, 0.42), k++) { const p = at(x + b.between(-0.06, 0.06), y); if (y < h - 0.85) { for (let j = 0; j < 2; j++) b.tube(curve([[p[0] + j * 0.04, y, p[2] + 0.05], [p[0] + j * 0.05 + 0.02, y - 0.1, p[2] + 0.09], [p[0] + j * 0.06, y - b.between(0.18, 0.26), p[2] + 0.07]], 6), (t) => 0.014 * Math.sin(Math.PI * (0.12 + t * 0.8)) + 0.003, 5, { color: j ? 0x9db04a : 0x86a040, kind: 'plain', ghost: true }); } else b.at([p[0], y, p[2] + 0.07], 0, () => blossom(b, 0.075, 0xe0563a, 0xf2c14e, 4)); }
  });
}

/** What feeds it: a reel as large as she is, on the edge of the roof. */
function spool(b: Builder): void {
  const mid = CLOTH.x + (CLOTH.strip * CLOTH.n) / 2, long = CLOTH.strip * CLOTH.n + 0.12, y = 7.86, z = CLOTH.z - 0.42;
  b.at([mid, y, z], 0, () => {
    for (let i = 0; i < CLOTH.n; i++) b.at([(i - CLOTH.n / 2) * CLOTH.strip, 0, 0], 0, () => b.lathe([[0.4, 0], [0.435 + 0.01 * (i % 3), 0.01], [0.44, CLOTH.strip / 2], [0.435, CLOTH.strip - 0.006], [0.4, CLOTH.strip]], 26, { ...cloth(i % 2 ? CREAM : RED), ghost: false }), 0, -Math.PI / 2);
    for (const s of [-1, 1]) b.at([(s * long) / 2, 0, 0], 0, () => b.lathe([[0.09, 0.1], [0.3, 0.1], [0.36, 0.075], [0.66, 0.07], [0.7, 0.035], [0.66, 0], [0.09, 0]], 28, { color: s < 0 ? 0xb8844f : 0xc0905a, kind: 'wood', wear: 0.25 }), 0, (-s * Math.PI) / 2);
    b.tube([[-long / 2 - 0.36, 0, 0], [long / 2 + 0.36, 0, 0]], 0.05, 9, BEAM);
    // A crank, that one turns by hand.
    b.tube([[long / 2 + 0.34, 0, 0], [long / 2 + 0.34, 0.24, 0.2], [long / 2 + 0.56, 0.24, 0.2]], 0.024, 7, { color: HUE.hand, kind: 'metal', wear: 0.1 });
  }, 0, 0.012);
  for (const s of [-1, 1]) { const x = mid + s * (long / 2 + 0.24); for (const d of [-1, 1]) timber(b, [x, ROOF - 0.02 + (d > 0 ? 0.42 : 0), z + d * 0.4 - (d > 0 ? 0.04 : 0)], [x, y + 0.1, z - d * 0.05], 0.09, 0.09, BEAM); timber(b, [x, ROOF + 0.5, z - 0.34], [x, ROOF + 0.5, z + 0.36], 0.07, 0.07, BEAM); }
  // The cloth leaves the reel over the edge.
  for (let i = 0; i < CLOTH.n; i++) b.sheet((u, v) => { const x = CLOTH.x + CLOTH.strip * (i + u), a = lerp(0.5, Math.PI / 2, Math.min(1, v * 2)), end = at(x, CLOTH.top), t = Math.max(0, v * 2 - 1); return t ? [x, lerp(y, CLOTH.top, t), lerp(z + 0.45, end[2], t)] : [x, y + Math.cos(a) * 0.45, z + Math.sin(a) * 0.45]; }, 2, 12, 0.012, cloth(i % 2 ? CREAM : RED), undefined);
}

function workshop(b: Builder): void {
  b.at([TX - 0.12, 0.03, -1.4], 0, () => deck(b, 2.5, 2.8, { color: 0x9a7650, kind: 'wood', wear: 0.3 }, { each: 0.2 }));
  // The machine: a treadle, a wheel, and the strip that comes out of it into the street.
  b.at([-1.86, 0.04, -0.42], -0.75, () => {
    b.at([0, 0.62, 0], 0, () => b.box(1.12, 0.05, 0.42, { color: 0x8a5a38, kind: 'wood', wear: 0.2, bevel: 0.014, soft: true, ghost: true }));
    const iron: Look = { color: 0x3a302e, kind: 'metal', wear: 0.15, ghost: true };
    for (const s of [-1, 1]) { b.tube(curve([[s * 0.44, 0, 0.17], [s * 0.36, 0.2, 0.08], [s * 0.46, 0.4, 0.02], [s * 0.4, 0.62, 0]], 10), 0.018, 6, iron); b.tube(curve([[s * 0.44, 0, -0.17], [s * 0.36, 0.2, -0.08], [s * 0.46, 0.4, -0.02]], 8), 0.018, 6, iron); }
    b.tube([[-0.42, 0.1, 0], [0.42, 0.1, 0]], 0.014, 5, iron); b.at([0, 0.1, 0.02], 0, () => b.box(0.34, 0.02, 0.22, iron), 0.2);
    b.at([0.34, 0.32, 0.05], 0, () => { b.tube(Array.from({ length: 19 }, (_, k) => { const a = (k / 18) * 6.2832; return [Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0] as P3; }), 0.016, 6, iron, false); for (const a of [0, 1.05, 2.1]) b.tube([[Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0], [-Math.cos(a) * 0.17, -Math.sin(a) * 0.17, 0]], 0.01, 5, iron); });
    b.at([0, 0.67, 0], 0, () => { b.at([0, 0, 0], 0, () => b.box(0.56, 0.04, 0.2, iron)); b.tube(curve([[0.2, 0.02, 0], [0.21, 0.2, 0], [0.12, 0.27, 0], [-0.1, 0.27, 0], [-0.2, 0.24, 0], [-0.2, 0.12, 0]], 16), (t) => 0.05 - 0.014 * t, 9, iron); b.tube([[-0.2, 0.14, 0], [-0.2, 0.04, 0]], 0.008, 5, { color: 0xb8b0a4, kind: 'metal', ghost: true }); b.at([0.27, 0.23, 0], 0, () => b.lathe([[0.02, 0], [0.09, 0.005], [0.095, 0.02], [0.09, 0.035], [0.02, 0.04]], 16, { color: HUE.hand, kind: 'metal', wear: 0.1, ghost: true }), 0, -Math.PI / 2); b.at([0.02, 0.31, 0], 0, () => b.lathe([[0.03, 0], [0.022, 0.01], [0.03, 0.03], [0.03, 0.07], [0.022, 0.09], [0.03, 0.1], [0, 0.1]], 9, { color: RED, kind: 'cloth', ghost: true })); });
    b.sheet((u, v) => { const t = v * 1.0, x = -0.2 + (u - 0.5) * 0.3 + 0.12 * t * t; return t < 0.35 ? [x, 0.69 + 0.012 * Math.sin(u * 7), -0.12 + t * 1.0] : [x, 0.69 - Math.min(0.64, (t - 0.35) * 1.4) + 0.015 * Math.sin(u * 9), 0.23 + 0.1 * Math.sin(Math.min(1, (t - 0.35) * 2) * 1.57) + Math.max(0, t - 0.81) * 2.6]; }, 6, 24, 0.012, cloth(CREAM), undefined, (u) => (u > 0.33 && u < 0.67 ? RED : CREAM));
  });
  b.at([-1.45, 0.04, -0.86], -0.75, () => b.box(0.52, 0.28, 0.42, { color: 0xa5733f, kind: 'wood', wear: 0.3, bevel: 0.012 }));
  // Behind: rolls by the dozen, no two of one length.
  const hues = [RED, 0xd9a441, 0x5d7f5c, CREAM, 0x3f7f78, 0xb5533c, 0xc98a6a, 0x7a4f6a, 0xe0b46a];
  b.at([TX - 0.12, 0, -2.62], 0, () => { for (const y of [0.52, 0.98, 1.44]) { b.at([0, y, 0], 0, () => b.box(2.2, 0.04, 0.4, { color: 0x7a5236, kind: 'wood', ghost: true })); for (let k = 0; k < 7; k++) b.at([-0.93 + k * 0.31, y + 0.04, 0.02], 0, () => b.at([0, 0, 0], b.between(-0.08, 0.08), () => { const r = b.between(0.09, 0.145), c = b.pick(hues); b.at([0, r, -0.18], 0, () => b.lathe([[r, 0], [r * 1.01, 0.2], [r, 0.4], [r * 0.5, 0.39], [r * 0.45, 0.405], [0.02, 0.4]], 13, cloth(c)), Math.PI / 2); })); } });
  b.at([-0.55, 0.04, -1.35], 0, () => { table(b, 0.95, 1.1, 0.7, 0x9a7048); b.at([0, 0.7, 0.05], 0, () => { b.sheet((u, v) => [(u - 0.5) * 0.7, 0.012 + 0.012 * Math.sin(u * 8) * Math.sin(v * 5), (v - 0.5) * 1.3 + 0], 6, 8, 0.01, cloth(0xe0b46a), undefined, (u) => ((u * 6) % 2 < 1 ? 0xe0b46a : CREAM)); b.at([0.1, 0.04, 0.2], 0.6, () => tool(b, 'shears', 0.42), -Math.PI / 2); }); });
  // Two dummies, to the measure of her best customers: a pumpkin and a leek.
  b.at([-0.32, 0.04, -0.42], -0.5, () => { b.tube([[0, 0, 0], [0, 0.5, 0]], 0.02, 6, BEAM); for (const a of [0, 2.1, 4.2]) b.tube([[0, 0.12, 0], [Math.sin(a) * 0.17, 0, Math.cos(a) * 0.17]], 0.014, 5, BEAM); b.at([0, 0.44, 0], 0, () => { b.lathe([[0, 0], [0.16, 0.02], [0.27, 0.14], [0.29, 0.27], [0.22, 0.42], [0.1, 0.5], [0.09, 0.56]], 18, cloth(0xcfb283)); b.lathe([[0.1, 0.55], [0.1, 0.58], [0.04, 0.6], [0.035, 0.66], [0.055, 0.69], [0, 0.74]], 12, { color: 0x8a5a38, kind: 'wood', ghost: true }); b.lathe([[0.31, 0.0], [0.32, 0.05], [0.305, 0.2], [0.3, 0.3]], 18, cloth(0x5d7f5c)); for (const s of [-1, 1]) b.sheet((u, v) => { const a = s * 0.35 + (u - 0.5) * 0.24, r = 0.3 - 0.22 * v; return [Math.sin(a) * r, 0.28 + 0.25 * v, Math.cos(a) * r + 0.02]; }, 2, 6, 0.008, cloth(0x5d7f5c)); }); });
  b.at([-2.12, 0.04, -1.75], 0.4, () => { b.tube([[0, 0, 0], [0, 0.4, 0]], 0.02, 6, BEAM); b.at([0, 0.4, 0], 0, () => b.lathe([[0, 0], [0.12, 0.02], [0.13, 0.5], [0.1, 0.8], [0.04, 0.86], [0, 0.88]], 14, cloth(0xd9c79a))); });
  b.at([-1.7, 2.14, -0.62], 0, () => shade(b, 0.36, 0.2, 0x5d7f5c, 1)); b.at([-0.8, 2.14, -1.9], 0, () => shade(b, 0.3, 0.2, 0xb5533c, 0.8));
}

/** Her awning. One arm still holds. */
function own(b: Builder): void {
  const x0 = TX - 0.12 - 1.42, w = 2.84, y = 2.3, fall = (u: number) => { const t = Math.min(1, Math.max(0, (u - 0.42) / 0.3)); return t * t * (3 - 2 * t); };
  const form = (u: number, v: number): P3 => { const f = fall(u), x = x0 + u * w - 0.16 * f * v, out = lerp(0.98, 0.13 + 0.05 * Math.sin(u * 30), f) * Math.min(1, v * 1.15) + 0.03, drop = lerp(0.42 * v + 0.16 * Math.max(0, v - 0.86) * 5, 1.18 * v * (0.86 + 0.2 * Math.sin(u * 11)), f); return [x, y - drop - 0.03 * Math.sin(u * 16) * v * (1 - f) - 0.12 * f * (1 - v) * Math.max(0, u - 0.8) * 4, out + 0.02 * Math.sin(u * 22) * f]; };
  const faded = [0xc98a5a, 0xdcc79c];
  for (let k = 0; k < 9; k++) { if (k === 5) continue; const from = k / 9, tall = k === 4 ? 0.72 : k === 6 ? 0.9 : 1; b.sheet((u, v) => form(from + (u * 0.995) / 9, v * tall), 4, 14, 0.012, cloth(faded[k % 2], 0.45), cloth(k % 2 ? 0xb09a70 : 0x9a6440, 0.4)); }
  b.tube([[x0 - 0.05, y + 0.02, 0.05], [x0 + w * 0.6, y + 0.02, 0.05]], 0.022, 7, { ...BEAM, ghost: true }); b.tube([[x0 + w * 0.6, y + 0.02, 0.06], [x0 + w + 0.02, y - 0.2, 0.12]], 0.022, 7, { ...BEAM, ghost: true });
  const a = form(0.02, 0.86), c = form(0.44, 0.86); b.tube([a, c], 0.018, 6, { ...BEAM, ghost: true }); b.tube([[x0 + 0.05, y - 0.75, 0.05], a], 0.014, 6, { color: HUE.iron, kind: 'metal', ghost: true });
}

function high(b: Builder): void {
  // Socks of a tomato: five roots each.
  log(b, [TX - HALF + 0.12, ROOF, -3.9], [TX - HALF + 0.08, ROOF + 1.6, -3.9], 0.05, 0.04, BEAM); log(b, [1.05, ROOF - 0.4, -2.95], [1.12, ROOF + 1.2, -2.95], 0.05, 0.04, BEAM);
  washingLine(b, [TX + 1.3, 8.05, -2.75], [2.86, 6.05, -1.12], 0.18, [['sock', RED, CREAM], ['sock', RED, CREAM], ['sock', 0x5d7f5c, 0xd9a441], ['pants', 0xc98a6a, CREAM], ['sock', CREAM, 0x3f7f78], ['sock', 0xd9a441, RED]]);
  log(b, [2.88, F2, -1.12], [2.86, 6.1, -1.12], 0.055, 0.045, BEAM);
  // Rolls too long for the room lie through its window.
  for (const [x, r, c, d] of [[-0.38, 0.09, 0x3f7f78, 0.1], [-0.17, 0.11, 0xd9a441, -0.05], [0.04, 0.08, RED, 0.06]] as const) b.at([x, F2 + 0.36 + r, FACE - 0.25], d, () => b.lathe([[0, 0], [r, 0], [r, 0.62], [r * 0.5, 0.61], [r * 0.45, 0.63], [0.02, 0.62]], 13, cloth(c)), Math.PI / 2 - 0.05);
  b.tube([[-2.76, F1, -0.32], [-2.78, 3.42, -0.32], [-2.6, 3.46, -0.3]], 0.024, 6, BEAM); b.at([-2.62, 3.45, -0.3], 0, () => lantern(b, 0.05, 0.62, 0.8, 4));
  // On her terrace: reels, and a cup she forgot.
  for (const [x, z, c, s] of [[-0.62, -0.13, 0x3f7f78, 1], [-0.34, -0.15, 0xd9a441, 0.75], [0.12, -0.13, RED, 1.1]] as const) b.at([x, 2.82, z], 0, () => { b.lathe([[0, 0], [0.12 * s, 0], [0.12 * s, 0.03 * s], [0.07 * s, 0.05 * s]], 13, { color: 0xb8844f, kind: 'wood', ghost: true }); b.lathe([[0.06 * s, 0.05 * s], [0.1 * s, 0.07 * s], [0.105 * s, 0.15 * s], [0.1 * s, 0.23 * s], [0.06 * s, 0.25 * s]], 13, cloth(c)); b.lathe([[0.07 * s, 0.25 * s], [0.12 * s, 0.27 * s], [0.12 * s, 0.3 * s], [0, 0.3 * s]], 13, { color: 0xb8844f, kind: 'wood', ghost: true }); });
  b.at([0.2, F1, -0.62], 0.4, () => { stool(b, 0.36); b.at([0, 0.36, 0], 0, () => cup(b)); });
  b.at([0.36, F1 + 1.72, FACE + 0.05], 0, () => { b.tube([[0, 0.25, 0], [0, 0.25, 0.34]], 0.016, 6, { color: HUE.iron, kind: 'metal', ghost: true }); b.at([0, 0.25, 0.3], 0, () => lantern(b, 0.1, 0.8, 1, 5)); });
  for (const [x, r] of [[TX + HALF - 0.3, 0.14], [TX + HALF - 0.62, 0.1]] as const) b.at([x, ROOF + 0.42, FACE - 0.14], 0, () => pot(b, r, r * 1.7, HUE.tile, r > 0.12 ? 'agave' : 'herb'));
  climber(b, [[2.95, 0.1, -1.0], [2.98, 1.6, -1.02], [2.94, 3.2, -1.02], [2.96, 4.5, -1.02], [2.94, 5.3, -1.3]], { r: 0.22, hang: 0.5, flower: 0.4 });
  climber(b, [[TX + 0.2, 8.3, -2.8], [TX + 0.7, 8.38, -2.7], [TX + 1.3, 8.3, -2.8]], { r: 0.2, hang: 0.8, flower: 0 });
}

function foot(b: Builder): void {
  // Her sign: the shears that cut the sails of the market.
  b.at([0.42, 2.0, 0.06], 0, () => { b.tube(curve([[0, 0.28, 0], [0.02, 0.36, 0.3], [0, 0.28, 0.62]], 8), 0.02, 6, { color: HUE.iron, kind: 'metal', ghost: true }); chain(b, [0, 0.29, 0.56], [0, 0.13, 0.56], 0.03); b.at([0, -0.28, 0.56], 0.55, () => b.at([0, 0, 0], 0, () => tool(b, 'shears', 0.82, { color: 0xb98a4a, kind: 'metal', wear: 0.2 }), 0, Math.PI)); });
  // Under the stair, awnings waiting for their beans, rolled, each with its label.
  b.at([1.05, 0, -0.62], 0, () => { for (const [x, z, h, r, c, d] of [[0, -0.1, 1.25, 0.11, RED, CREAM], [0.22, 0.05, 1.0, 0.09, 0x3f7f78, CREAM], [0.02, 0.18, 0.86, 0.1, 0xd9a441, RED], [0.42, -0.12, 0.72, 0.1, 0x5d7f5c, CREAM]] as const) b.at([x, 0.01, z], x * 5, () => { for (let k = 0; k < 6; k++) b.at([0, (k * h) / 6, 0], 0, () => b.lathe([[r, 0], [r * 1.02, h / 12], [r, h / 6], [k === 5 ? 0 : r, h / 6]], 13, cloth(k % 2 ? d : c))); b.at([0, h * 0.55, 0], 0, () => b.lathe([[r * 1.04, 0], [r * 1.1, 0.012], [r * 1.04, 0.024]], 13, { color: 0xb99a66, kind: 'straw', ghost: true })); }, 0.07, -0.06 + x * 0.1); });
  b.at([0.78, 0, 0.42], 0, () => { basket(b, 0.25, 0.26); for (let k = 0; k < 5; k++) b.at([Math.sin(k * 2.4) * 0.11, 0.24 + 0.03 * (k % 2), Math.cos(k * 2.4) * 0.11], k, () => ball(b, 0.08, [RED, 0xd9a441, CREAM, 0x3f7f78, 0x5d7f5c][k])); });
  b.at([1.72, 0, 0.28], -0.4, () => { b.box(0.62, 0.33, 0.36, { color: 0xa5733f, kind: 'wood', wear: 0.35, bevel: 0.014 }); b.at([0, 0.33, 0], 0, () => b.box(0.5, 0.05, 0.34, { ...cloth(0xc98a45), bevel: 0.02, soft: true })); });
  // Harvest: a sieve of dry beans, and pots of the ones to come.
  b.at([-2.62, 0, 0.42], 0, () => { stool(b, 0.38, 0.17); b.at([0, 0.38, 0], 0, () => { b.lathe([[0.2, 0], [0.24, 0.07], [0.22, 0.07], [0.19, 0.03], [0, 0.03]], 18, { color: 0xb99a66, kind: 'straw', ghost: true }); for (let k = 0; k < 26; k++) { const a = k * 2.4, r = 0.036 * Math.sqrt(k); b.at([Math.sin(a) * r, 0.045, Math.cos(a) * r], a, () => b.box(0.034, 0.02, 0.022, { color: k % 3 ? 0x7a2f3a : 0xe6d3b0, kind: 'plain', bevel: 0.008, soft: true, ghost: true, fine: true })); } }); });
  for (const [x, z, r] of [[2.62, 0.02, 0.17], [2.3, 0.1, 0.13]] as const) b.at([x, 0, z], x, () => { pot(b, r, r * 1.6, HUE.tile, 'none'); foliage(b, [{ at: [0, r * 1.9, 0], r: r * 1.2 }], { leaf: 0.11, thick: 1.1, flower: 0.3, tints: [0xe0563a, 0xf2c14e] }); b.tube([[0, r, 0], [0.02, 0.95, 0]], 0.012, 5, { ...BEAM, ghost: true }); });
  for (const [x, z] of [[-2.95, 0.15], [0.55, 0.12], [2.95, 0.0]] as const) { b.at([x, 0, z], x, () => rubble(b, 0.22, 2, 0.15, { color: 0xb98d62, kind: 'stone' })); for (let k = 0; k < 9; k++) b.blade([x + b.between(-0.12, 0.12), 0, z + b.between(-0.05, 0.05)], b.random() * 6.3, b.between(0.8, 1.4), b.between(0.12, 0.3), 0.03, 0.6, 0x7d7a3a, 0xc2ab5a, 3); }
}
