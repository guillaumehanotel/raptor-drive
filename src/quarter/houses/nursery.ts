import { chimney } from '../../architecture/clay/masonry';
import { archway, box, rect } from '../../architecture/clay/sdf';
import { curve, rectangle, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { basket, climber, crate, door, foliage, HUE, jug, lantern, main, pot, sash, sill, tiles, timber, valve } from '../fittings';
import type { House } from '../house';
import { adobeWith, archStones, child, handMark, sock, wheel } from '../parts-C';

const CHALK: Look = { color: 0xf0e4cc, wear: 0.08 }, GREEN = 0x5d7f5c, FOOT: Look = { color: 0xb98d5e, kind: 'stone', wear: 0.15 }, IN: Look = { color: 0xcbb084, wear: 0.15 };
const RIB: Look = { color: 0x2c4a3a, kind: 'metal', wear: 0.22, ghost: true }, PANE = [0x86b8b0, 0x94c4bb, 0x78aca8, 0xa3cdbf], WASH = 0xe6ead6, DUST: Look = { color: 0xcdb48a, kind: 'sand', ghost: true, fine: true }, SHINE: Look = { color: 0xb4d6d2, kind: 'plain', ghost: true };

/**
 * The class is on wheels: at every hour the pear pushes her pupils one bay farther, behind the sun, and in the evening
 * the last bench has rolled out into the street. Recess is rain: whoever pulls the yellow ring gets it for everybody.
 * One pupil has not left; a pane was taken out for him.
 */
export const house: House = {
  name: 'École des Pousses', w: 14, deep: 6,
  draw(b: Builder): void { walls(b); nave(b); pavilion(b); classroom(b); track(b); yard(b); },
  folk: [
    { who: 'pear', at: [-1.85, 0.58, -1.1], face: 0.55, act: 'talk', size: 1.55 },
    { who: 'garlic', at: [2.62, 0.02, 0.92], face: -1.45, act: 'walk', size: 0.95 },
    { who: 'potato', at: [-4.55, 0.02, 0.75], face: 0.5, act: 'wave', size: 0.9 },
    { who: 'onion', at: [6.35, 0.02, -0.15], face: -0.7, act: 'water', holds: 'watering', size: 0.95 },
  ],
};

// --- The glass caterpillar: five rings, none of the same height.
const X0 = -3.35, BAY = 1.38, BAYS = 5, RISE = [0.92, 1.08, 1.17, 1.05, 0.9], LOW = 0.74, MID = -2.2;
/** On the glass: `s` along the bays (0 to 5), `t` from the street over the crown to the back. */
function on(s: number, t: number, out = 0): P3 {
  const k = Math.min(BAYS - 1, Math.max(0, Math.floor(s))), f = s - k, a = t * Math.PI, side = f < 0.5 ? k - 1 : k + 1, near = RISE[Math.min(BAYS - 1, Math.max(0, side))], w = Math.min(1, 2 * Math.min(f, 1 - f)), rise = ((RISE[k] + near) / 2) * (1 - w) + RISE[k] * w, belly = 0.2 * Math.sin(Math.PI * f) ** 0.8;
  const deep = 1.98 + belly * 0.8 + out, high = 2.12 * rise + belly + out;
  return [X0 + s * BAY, LOW + Math.sin(a) ** 0.82 * high, MID + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.88 * deep];
}
const T = [0, 0.042, 0.2, 0.37, 0.5, 0.63, 0.8, 1], OPEN: Record<number, number> = { 0: 0.55, 1: 0.85, 3: 0.68 };
type On = (s: number, t: number, out?: number) => P3;
/** What fills a cell: a full pane, or for a clean one only what shows that it is there. */
function cell(b: Builder, at: On, s0: number, s1: number, t0: number, t1: number, how: 'full' | 'wash' | 'clean' | 'none'): void {
  if (how === 'none') return;
  const m = 0.025;
  if (how !== 'clean') { b.sheet((u, v) => at(s0 + (s1 - s0) * u, t0 + (t1 - t0) * v), 3, 3, 0.012, how === 'wash' ? { color: b.random() < 0.5 ? WASH : 0xd3dfc8, kind: 'plain', ghost: true } : { color: PANE[0], kind: 'glass', wear: 0.04, ghost: true }, undefined, how === 'full' ? sky(b) : undefined); return; }
  b.sheet((u, v) => at(s0 + (s1 - s0) * u, t0 + (t1 - t0) * v), 3, 3, 0.006, { color: 0xbfe0d2, kind: 'glass', wear: 0, ghost: true });
  // A slanting shine, the dust of the corners.
  const from = b.between(0.05, 0.4), wide = b.between(0.05, 0.12);
  for (const [f, w] of [[from, wide], [from + wide + 0.07, 0.025]]) b.sheet((u, v) => at(s0 + (s1 - s0) * Math.min(1 - m, f + w * u + 0.32 * v), t0 + (t1 - t0) * (0.06 + 0.88 * v), 0.008), 1, 3, 0.003, SHINE);
  const flip = b.random() < 0.5, h = b.between(0.015, 0.07);
  b.sheet((u, v) => at(flip ? s1 + (s0 - s1) * u : s0 + (s1 - s0) * u, t0 + (t1 - t0) * v * (0.03 + h * (1 - u) ** 2.2), 0.006), 5, 1, 0.004, DUST);
}
/** The sky in a pane: a slanting light over sea green, dust in the foot. */
function sky(b: Builder): (u: number, v: number) => number {
  const low = tone(PANE[Math.floor(b.random() * 4)]), at = b.between(0.2, 0.9), wide = b.between(0.12, 0.3);
  return (u, v) => { const band = Math.max(0, 1 - Math.abs(u * 0.6 + v * 0.7 - at) / wide), dust = Math.max(0, 0.22 - v) * 1.8, to = (c: number, l: number, d: number) => Math.round((c + (l - c) * band * 0.75) * (1 - dust) + d * dust); return (to(low[0], 0xdc, 0xc8) << 16) | (to(low[1], 0xf0, 0xac) << 8) | to(low[2], 0xea, 0x80); };
}
const tone = (c: number): [number, number, number] => [c >> 16, (c >> 8) & 255, c & 255];
function nave(b: Builder): void {
  const line = (s: number, t0: number, t1: number, n: number, out = 0) => Array.from({ length: n + 1 }, (_, k) => on(s, t0 + ((t1 - t0) * k) / n, out));
  for (let k = 0; k <= BAYS; k++) {
    b.tube(line(k, 0, 1, 26, 0.02), 0.062, 8, RIB);
    // The foot of each iron stands in a shoe.
    for (const t of [0, 1]) { const [x, y, z] = on(k, t); b.at([x, y - 0.06, z], 0, () => b.box(0.2, 0.16, 0.2, { ...RIB, bevel: 0.03, soft: true })); }
    for (const t of [T[1], T[2], T[3]]) b.at(on(k, t, 0.07), 0, () => b.lathe([[0, -0.03], [0.035, -0.02], [0.035, 0.02], [0, 0.04]], 8, { ...RIB, fine: true }));
  }
  for (let k = 0; k < BAYS; k++) for (const f of [1 / 3, 2 / 3]) for (const [t0, t1] of k in OPEN ? [[0, T[1]], [T[3], 1]] : [[0, 1]]) b.tube(line(k + f, t0, t1, t1 - t0 > 0.5 ? 18 : 4), 0.024, 6, RIB);
  for (const [j, t] of T.entries()) if (j < T.length - 1) for (let k = 0; k < BAYS; k++) if (!(k in OPEN && j === 2)) b.tube(Array.from({ length: 9 }, (_, i) => on(k + i / 8 * 0.9999, t)), j === 0 || t === 0.5 ? 0.042 : 0.026, 6, RIB);
  for (let k = 0; k < BAYS; k++) for (let c = 0; c < 3; c++) for (let j = 0; j < T.length - 1; j++) {
    const open = k in OPEN && (j === 1 || j === 2), hole = k === 3 && j > 2 && j < 5, back = j > 3, r = b.random();
    cell(b, on, k + c / 3, k + (c + 1) / 3 - 1e-4, T[j], T[j + 1], open || hole ? 'none' : j === 0 ? (r < 0.8 ? 'wash' : 'none') : back ? (r < 0.9 ? 'full' : 'none') : j === 3 ? (r < 0.5 ? 'full' : 'clean') : r < 0.26 ? 'full' : 'clean');
    if (j === 0 && r < 0.8 && r > 0.18) { const [x, y, z] = on(k + (c + b.between(0.32, 0.68)) / 3, b.between(0.012, 0.03), 0.02); b.at([x, y, z], b.between(-0.1, 0.1), () => handMark(b, b.between(0.075, 0.12), [0xc4623c, 0xd9a03c, 0x4f8f83, 0x7d8a45, 0x56697f][Math.floor(b.random() * 5)]), -0.35, b.between(-0.6, 0.6)); }
  }
  // Three rings lift their glass, each as far as its stay allows.
  for (const [key, lift] of Object.entries(OPEN)) {
    const k = Number(key), [, hy, hz] = on(k + 0.5, T[3]);
    const up: On = (s, t, out = 0) => { const [x, y, z] = on(s, t, out), dy = y - hy, dz = z - hz; return [x, hy + 0.04 + dy * Math.cos(lift) + dz * Math.sin(lift), hz + 0.05 + dz * Math.cos(lift) - dy * Math.sin(lift)]; };
    const a = k + 0.05, e = k + 0.95, side = (s: number, r: number) => b.tube(Array.from({ length: 8 }, (_, i) => up(s, T[1] + ((T[3] - T[1]) * i) / 7)), r, 6, RIB);
    side(a, 0.034); side(e, 0.034); side(k + 1 / 3, 0.02); side(k + 2 / 3, 0.02);
    for (const [t, r] of [[T[1], 0.034], [T[2], 0.02], [T[3], 0.034]]) b.tube(Array.from({ length: 9 }, (_, i) => up(a + (0.9 * i) / 8, t)), r, 6, RIB);
    for (let c = 0; c < 3; c++) for (const j of [1, 2]) cell(b, up, c ? k + c / 3 : a, c < 2 ? k + (c + 1) / 3 : e, T[j], T[j + 1], (c + j + k) % 3 === 0 ? 'full' : 'clean');
    const foot = on(a + 0.08, T[1]), head = up(a + 0.08, T[1]); b.tube([foot, head], 0.018, 5, { ...RIB, color: HUE.wood, kind: 'wood' });
    if (k === 1) { const p = up(k + 0.72, T[1]); b.at([p[0], p[1] - 0.02, p[2]], 0, () => sock(b, 0.24, 0xc4623c, HUE.linen)); b.at([p[0] + 0.22, p[1] - 0.02, p[2]], 0, () => sock(b, 0.22, 0xc4623c, HUE.linen)); }
  }
  // Its last ring is a gate: the rails go out that way.
  const end = (t: number, r: number): P3 => { const [x, y, z] = on(BAYS, t); return [x + 0.02, 0.9 + (y - 0.9) * r, MID + (z - MID) * r]; };
  for (const t of [0.14, 0.26, 0.38, 0.5, 0.62, 0.74, 0.86]) b.tube([end(t, 0.62), end(t, 1)], 0.022, 5, RIB);
  b.tube([[X0 + BAYS * BAY + 0.02, 0, MID + 1.25], ...Array.from({ length: 13 }, (_, i) => end(0.02 + (0.96 * i) / 12, 0.62)), [X0 + BAYS * BAY + 0.02, 0, MID - 1.25]], 0.05, 7, RIB);
  for (const [t0, t1] of [[0.14, 0.26], [0.38, 0.5], [0.62, 0.74], [0.74, 0.86]]) b.sheet((u, v) => end(t0 + (t1 - t0) * u, 0.62 + 0.38 * v), 3, 2, 0.012, { color: PANE[1], kind: 'glass', wear: 0.04, ghost: true }, undefined, sky(b));
}

// --- What is of earth.
function walls(b: Builder): void {
  const bodies = Array.from({ length: BAYS }, (_, k) => ({ w: BAY + 0.06, h: 0.72, d: 0.34, at: [X0 + (k + 0.5) * BAY, 0, -0.06 + [0.02, 0.06, 0.03, 0.07, 0.0][k]] as P3, round: 0.12, batter: 0.06 }));
  adobeWith(b, { look: CHALK, foot: { h: 0.26, look: FOOT, out: 0.05 }, soft: 0.05, chips: 1, cell: 0.07, bodies: [...bodies, { w: BAY * BAYS, h: 0.72, d: 0.3, at: [X0 + (BAYS * BAY) / 2, 0, -4.35], round: 0.1, batter: 0.04 }], scars: [{ at: [-0.6, 0.55, 0.1], size: 0.45, tall: 0.5 }] });
  for (let k = 0; k <= BAYS; k++) b.clay(box(0.3, 0.8, 0.36, 0.1).at(X0 + k * BAY, 0, -0.02).uneven(0.02, 0.3, k), { ...CHALK, wear: 0.2 }, { cell: 0.05, error: 0.006 });
  // The porch of the tall house of glass: three arches in a wall that is wider at the foot.
  adobeWith(b, {
    look: CHALK, foot: { h: 0.4, look: FOOT, out: 0.06 }, reveal: IN, soft: 0.06, chips: 6, cell: 0.075,
    bodies: [{ w: 3.55, h: 2.15, d: 0.5, at: [-5.18, 0, -0.1], round: 0.16, batter: 0.12 }, { w: 0.4, h: 1.5, d: 4.6, at: [-6.72, 0, -2.6], round: 0.14, batter: 0.06 }, { w: 3.4, h: 2.15, d: 0.4, at: [-5.18, 0, -4.7], round: 0.14, batter: 0.06 }],
    holes: [{ flat: archway(0.6, 0.8, 0, 0), at: [-4.6, 0.9, -4.4], deep: 0.8 }, { flat: archway(1.12, 1.74, 0, 0), at: [-5.05, 0, 0.15], deep: 1.2 }, { flat: archway(0.42, 1.0, 0, 0), at: [-6.3, 0.62, 0.15], deep: 1.2 }, { flat: archway(0.34, 0.8, 0, 0), at: [-3.95, 0.72, 0.15], deep: 1.2 }],
    scars: [{ at: [-6.7, 1.9, 0.15], size: 0.6, tall: 0.6 }, { at: [-5.9, 0.2, 0.15], size: 0.4, tall: 0.8 }],
  });
  b.at([-5.05, 0, 0.17], 0, () => archStones(b, 1.12, 1.74, 0.56, { tall: 0.17, deep: 0.16, out: 0.05, each: 0.23, look: { color: 0xc9a675, kind: 'stone' } }));
  // Tools, seeds, and the stove against the cold nights.
  adobeWith(b, {
    look: { color: 0xe6d2ac, wear: 0.18 }, foot: { h: 0.45, look: FOOT, out: 0.06 }, reveal: IN, soft: 0.06, chips: 7, cell: 0.075,
    bodies: [{ w: 2.0, h: 2.55, d: 2.6, at: [5.92, 0, -2.75], round: 0.2, batter: 0.16, yaw: -0.14, worn: 1 }],
    holes: [{ flat: archway(0.72, 1.6, 0, 0, 0.26), at: [5.62, 0.02, -1.45], yaw: -0.14, deep: 0.4 }, { flat: rect(0.4, 0.42, 0, 0.21, 0.05), at: [6.42, 1.2, -1.35], yaw: -0.14, deep: 0.3 }],
    scars: [{ at: [6.7, 2.4, -1.4], size: 0.7, tall: 0.6 }, { at: [5.1, 1.2, -1.5], size: 0.6, tall: 0.8 }],
  });
  b.at([5.92, 2.42, -2.75], -0.14, () => { b.at([0, 0.14, -1.35], 0, () => tiles(b, 2.35, 1.75, 0.5, HUE.tile)); b.at([-0.55, 0.0, -0.8], 0, () => chimney(b, 1.5, 0.46, { color: 0xe6d2ac })); });
}

// --- The tall one, its gable to the street.
function pavilion(b: Builder): void {
  const cx = -5.18, y0 = 2.16, R = 1.6, H = 1.92, arch = (t: number, r: number, z: number): P3 => { const a = t * Math.PI; return [cx - Math.cos(a) * R * r, y0 + Math.sin(a) * H * r, z]; };
  const ring = (r: number, z: number, n = 24) => Array.from({ length: n + 1 }, (_, k) => arch(k / n, r, z));
  for (const [z, w] of [[0.02, 0.085], [-0.95, 0.05], [-1.9, 0.05], [-2.85, 0.05], [-3.8, 0.05], [-4.75, 0.07]]) b.tube(ring(1, z), w, 8, RIB);
  for (const t of [0, 0.17, 0.34, 0.5, 0.66, 0.83, 1]) b.tube([arch(t, 1, 0), arch(t, 1, -4.75)], t === 0.5 ? 0.06 : 0.03, 6, RIB);
  // The fan: seven rays that do not start from the middle, two rings.
  const rays = [0.1, 0.215, 0.33, 0.44, 0.555, 0.67, 0.785, 0.9];
  for (const t of rays) b.tube([arch(t, 0.24, 0.02), arch(t, 1, 0.02)], (k) => 0.034 - 0.008 * k, 6, RIB);
  for (const r of [0.24, 0.62]) b.tube(ring(r, 0.03, 16), r < 0.3 ? 0.042 : 0.026, 6, RIB);
  b.tube([[cx - R - 0.05, y0, 0.02], [cx + R + 0.05, y0, 0.02]], 0.075, 8, RIB);
  const cuts = [0, ...rays, 1];
  for (let k = 0; k < cuts.length - 1; k++) for (const [r0, r1] of [[0.24, 0.62], [0.62, 0.985]]) {
    const at: On = (s, t, out = 0) => arch(cuts[k] + (cuts[k + 1] - cuts[k]) * s, r0 + (r1 - r0) * t, 0.02 + out), q = (k * 5 + (r0 > 0.5 ? 2 : 0)) % 7;
    cell(b, at, 0, 1, 0, 1, q < 3 ? 'full' : 'clean');
  }
  // Roof: glass on the far side, some washed, one mended with a cloth.
  const ts = [0, 0.17, 0.34, 0.5, 0.66, 0.83, 1];
  for (let j = 0; j < 5; j++) for (let k = 0; k < 6; k++) { const at: On = (s, t, out = 0) => arch(t, 1 + out / R, -0.95 * j - 0.95 * s); cell(b, at, 0, 1, ts[k], ts[k + 1], j === 1 && k === 4 ? 'none' : b.random() < (k > 1 && k < 4 ? 0.65 : 0.5) ? 'full' : b.random() < 0.3 ? 'wash' : 'clean'); }
  b.sheet((u, v) => arch(0.62 + 0.24 * v, 1.03, -0.86 - 1.1 * u), 6, 5, 0.014, { color: HUE.mended, kind: 'cloth', wear: 0.35, ghost: true });
  for (let k = 0; k < 6; k++) b.sheet((u, v) => arch((k + u) / 6, v, -4.75), 4, 2, 0.012, { color: PANE[k % 4], kind: 'glass', wear: 0.04, ghost: true }, undefined, sky(b));
  // A bud of copper that opens when it is too warm inside: today it is.
  b.at([cx, y0 + H, -0.05], 0, () => { b.lathe([[0.09, -0.05], [0.12, 0.02], [0.06, 0.08], [0.05, 0.12]], 12, { color: HUE.copper, kind: 'copper', ghost: true }); for (let k = 0; k < 6; k++) b.at([0, 0.1, 0], k * 1.047, () => b.sheet((u, v) => { const w = 0.09 * Math.sin(Math.PI * (0.12 + 0.88 * v)) * (u * 2 - 1); return [w, v * 0.24, 0.03 + 0.12 * Math.sin(v * 2.2) + Math.abs(w) * -0.3]; }, 4, 6, 0.01, { color: HUE.copper, kind: 'copper', ghost: true })); });
  // Inside: what was sown and never sold.
  b.lamp([cx, 2.7, -1.4], 5.5, 1.2);
  for (const [x, z, h, r] of [[-6.05, -1.0, 1.5, 0.34], [-4.35, -1.25, 1.75, 0.3], [-5.9, -2.6, 2.1, 0.42], [-4.6, -3.0, 2.5, 0.44]] as const) { b.at([x, 0, z], 0, () => pot(b, 0.26, 0.4, x < -5 ? HUE.tile : 0x56697f, 'none')); b.tube([[x, 0.3, z], [x + 0.05, h * 0.6, z], [x, h, z]], 0.035, 6, { color: 0x6a5a34, kind: 'wood', ghost: true }); for (let k = 0; k < 11; k++) b.blade([x, h * (0.6 + 0.04 * k), z], k * 2.4 + x, b.between(0.2, 0.9), b.between(0.6, 0.95), 0.2 + r * 0.2, 1.1, 0x335f38, 0x86a84a, 5); }
  foliage(b, [{ at: [-5.8, 2.85, -0.5], r: 0.3 }, { at: [-4.55, 2.6, -0.42], r: 0.3 }, { at: [-5.2, 3.5, -0.9], r: 0.3 }], { low: 0x2f5a38, high: 0x7da04a, leaf: 0.2, flower: 0.12 });
  for (const [x, z, y] of [[-5.55, -0.45, 2.42], [-4.8, -0.55, 2.3]] as const) { b.tube([[x, y0 + 1.3, z], [x, y + 0.3, z]], 0.012, 5, RIB); b.at([x, y, z], x, () => basket(b, 0.17, 0.15, () => foliage(b, [{ at: [0, 0.1, 0], r: 0.2 }], { leaf: 0.13, flower: 0.3 }))); }
  // The door stands open; its panes are at the height of a sprout and at the height of a pear.
  b.at([-5.61, 0.02, 0.1], -1.0, () => leafDoor(b, 1)); b.at([-4.49, 0.02, 0.1], 1.25, () => leafDoor(b, -1));
  // Nine hats, nine pegs, each at the height of its owner.
  for (const [x, y, c] of [[-6.62, 1.78, 0xd9a03c], [-6.02, 1.86, 0x7d8a45], [-5.86, 1.22, 0xc4623c], [-4.14, 1.86, 0x56697f], [-3.72, 1.76, 0xe0c890], [-4.2, 1.02, 0xa8543a], [-5.84, 0.86, 0xe0c890], [-6.68, 0.62, 0x4f8f83], [-3.62, 0.52, 0xd9a03c]] as const) b.at([x, y, 0.17], 0, () => { b.tube([[0, 0.03, -0.06], [0, 0.03, 0.06], [0, 0.06, 0.08]], 0.012, 5, { color: HUE.wood, kind: 'wood', ghost: true }); hat(b, 0.15, c); });
  b.at([-4.12, 0, 0.42], 0, () => pot(b, 0.2, 0.32, HUE.tile, 'agave')); b.at([-6.25, 0.6, 0.12], 0, () => pot(b, 0.12, 0.18, 0x56697f, 'flower'));
  b.at([-5.05, 2.12, 0.2], 0, () => { timber(b, [0, 0, -0.05], [0, 0.02, 0.4], 0.05, 0.06, { ...RIB }); b.at([0, 0, 0.36], 0, () => lantern(b, 0.1, 0.9, 1, 6)); });
}
function leafDoor(b: Builder, side: 1 | -1): void {
  const w = 0.54, h = 1.62, look: Look = { color: GREEN, kind: 'wood', wear: 0.35, bevel: 0.01, soft: true, ghost: true };
  b.at([(side * w) / 2, h / 2, 0], 0, () => { b.slab(rectangle(w, h, 0.02), 0.045, look, [rectangle(w - 0.17, 0.42, 0.01, 0, 0.5), rectangle(w - 0.17, 0.42, 0.01, 0, 0.0)]); b.at([0, -0.55, 0.03], 0, () => b.box(w - 0.18, 0.3, 0.02, { ...look, color: 0x6d8f68 })); });
}
function hat(b: Builder, r: number, color: number): void {
  b.at([0, 0, 0.02], b.between(-0.15, 0.15), () => { b.lathe([[r, 0.0], [r * 1.02, 0.012], [r * 0.55, 0.035], [r * 0.5, r * 0.5], [r * 0.3, r * 0.72], [0, r * 0.74]], 14, { color, kind: 'straw', ghost: true }); b.lathe([[r * 0.565, 0.04], [r * 0.56, r * 0.26]], 14, { color: HUE.red, kind: 'cloth', ghost: true, fine: true }); }, Math.PI / 2 - 0.25, b.between(-0.3, 0.3));
}

// --- The class.
const DESK: Look = { color: 0x9a6b40, kind: 'wood', wear: 0.25 };
/** Three steps on four wheels, faces toward +z. */
function trolley(b: Builder, w: number, rows: number, seats: (row: number) => void, low = 0.34, step = 0.24): void {
  for (let k = 0; k < rows; k++) { const z = (rows / 2 - k - 0.5) * 0.3, y = low + k * step; b.at([0, y, z], 0, () => { b.box(w, 0.05, 0.31, { ...DESK, bevel: 0.015, soft: true }); b.at([0, 0.05, 0.02], 0, () => seats(k)); }); if (k) b.at([0, y - step + 0.05, z + 0.135], 0, () => b.box(w - 0.06, step - 0.05, 0.025, { ...DESK, color: GREEN, wear: 0.4, ghost: true })); }
  const d = rows * 0.15 - 0.06;
  for (const s of [-1, 1]) { timber(b, [s * (w / 2 - 0.08), low - 0.03, d], [s * (w / 2 - 0.08), low - 0.03, -d], 0.07, 0.08, DESK); timber(b, [s * (w / 2 - 0.08), low - 0.03, -d], [s * (w / 2 - 0.08), low + (rows - 1) * step, -d], 0.06, 0.06, DESK); for (const z of [d, -d]) { b.at([s * (w / 2 - 0.2), 0.17, z * 1.05], 0, () => wheel(b, 0.13, 5, 0x3a3f42)); if (low > 0.5) timber(b, [s * (w / 2 - 0.2), 0.2, z * 0.8], [s * (w / 2 - 0.2), low, z * 0.8], 0.07, 0.07, DESK); } }
}
function classroom(b: Builder): void {
  b.at([0, -0.02, MID], 0, () => b.slabFlat(BAY * BAYS, 4.1, { color: 0xb99068, kind: 'paving', front: true, ghost: true }));
  b.lamp([-0.2, 2.6, -2.0], 6, 1.25); b.lamp([2.4, 2.4, -2.4], 4, 0.6);
  // Six at their lesson; the last one listens to the street.
  b.at([0.42, 0, -1.55], -0.42, () => trolley(b, 1.75, 3, (row) => {
    const kids: [number, Parameters<typeof child>[1]][][] = [
      [[-0.55, { mood: 'asking', skin: 0xe2d79a, look: -0.4 }], [0.02, { skin: 0xc8d08a, leaf: 0x5f8f3e, look: -0.5, pot: 0x9c5a3a }], [0.58, { mood: 'asleep', skin: 0xe6c79a, leaf: 0x93a84a, pot: 0x56697f, tilt: -0.22 }]],
      [[-0.3, { r: 0.125, skin: 0xd6dca0, look: -0.45, scarf: 0xc4623c }], [0.36, { r: 0.12, skin: 0xe9dca8, leaf: 0x6f9a3c, look: 0.75, pot: 0x7d8a5a }]],
      [[-0.55, { r: 0.13, skin: 0xcfd48c, mood: 'asking', look: -0.3, pot: 0x9c5a3a }]],
    ];
    for (const [x, c] of kids[row]) b.at([x, 0, 0], 0, () => child(b, c));
    if (row === 2) b.at([0.35, 0, 0], 0, () => { b.lathe([[0.09, 0], [0.12, 0.17], [0.13, 0.17], [0.13, 0.2], [0.11, 0.2], [0.1, 0.14], [0, 0.14]], 14, { color: HUE.tile, kind: 'terracotta', ghost: true }); });
  }, 0.72, 0.28));
  // The board: what one has to know. A sun, a drop, a leaf.
  b.at([-1.35, 0.72, -3.05], 0.32, () => {
    b.at([0, 0.55, 0], 0, () => { b.slab(rectangle(1.75, 1.05, 0.03), 0.05, { ...DESK, bevel: 0.015 }); b.at([0, 0, 0.052], 0, () => b.slab(rectangle(1.6, 0.9), 0.02, { color: 0x2f4238, kind: 'stone', bevel: 0 }));
      const chalk: Look = { color: 0xf4efdc, kind: 'plain', ghost: true }, draw = (pts: P2[], r = 0.013) => b.tube(pts.map(([x, y]) => [x, y, 0.08] as P3), r, 4, chalk), round = (x: number, y: number, r: number) => draw(Array.from({ length: 13 }, (_, k) => [x + Math.cos(k * 0.5236) * r, y + Math.sin(k * 0.5236) * r] as P2));
      round(-0.5, 0.2, 0.11); for (let k = 0; k < 8; k++) draw([[-0.5 + Math.cos(k * 0.785) * 0.15, 0.2 + Math.sin(k * 0.785) * 0.15], [-0.5 + Math.cos(k * 0.785) * 0.21, 0.2 + Math.sin(k * 0.785) * 0.21]]);
      draw([[0.02, 0.36], [-0.08, 0.16], [-0.05, 0.07], [0.02, 0.04], [0.09, 0.07], [0.12, 0.16], [0.02, 0.36]]); draw([[0.36, 0.05], [0.4, 0.27], [0.62, 0.36], [0.58, 0.13], [0.36, 0.05], [0.56, 0.3]]);
      draw([[-0.45, -0.05], [-0.1, -0.22]]); draw([[0.02, -0.02], [0.02, -0.18]]); draw([[0.48, -0.03], [0.14, -0.22]]); draw([[-0.12, -0.36], [-0.09, -0.27], [0.13, -0.27], [0.16, -0.36]], 0.016); });
    for (const s of [-1, 1]) timber(b, [s * 0.7, -0.7, -0.1], [s * 0.62, 0.95, -0.03], 0.06, 0.06, DESK);
  });
  b.at([-1.9, 0, -1.2], 0, () => { b.box(1.05, 0.06, 0.85, { ...DESK, bevel: 0.02, soft: true }); b.at([0, 0.06, 0], 0.05, () => crate(b, 0.8, 0.6, 0.48)); b.at([0, 0.54, 0], 0.05, () => b.box(0.82, 0.04, 0.64, { ...DESK, bevel: 0.015, soft: true })); });
  // Benches at the back, at three heights: those who are not born yet.
  for (const [x, y, w] of [[-0.2, 0.62, 2.1], [1.2, 0.95, 1.2], [-2.4, 1.05, 1.0]] as const) b.at([x, y, -3.75], 0, () => { b.box(w, 0.05, 0.42, { ...DESK, soft: true }); for (const s of [-1, 1]) timber(b, [s * (w / 2 - 0.08), -y, 0.1], [s * (w / 2 - 0.08), 0, 0.1], 0.06, 0.06, DESK); const n = Math.round(w / 0.3); for (let k = 0; k < n; k++) b.at([((k + 0.5) / n - 0.5) * w, 0.05, b.between(-0.05, 0.08)], k, () => { pot(b, 0.09, 0.13, k % 3 ? HUE.tile : 0x9c5a3a, 'none'); for (let q = 0; q < 4; q++) b.blade([0, 0.12, 0], q * 1.6 + k, 0.8, b.between(0.16, 0.42), 0.09, 0.8, 0x4a7a38, 0x9ab850, 3); }); });
  // Rain, on demand: a blue pipe under the ridge, five roses, one ring.
  const blue = [[X0 + BAYS * BAY + 0.55, 0.02, -3.5], [X0 + BAYS * BAY + 0.55, 2.55, -3.5], [X0 + BAYS * BAY + 0.55, 2.72, -3.2], [3.45, 2.72, MID], [2.9, 2.74, MID], [-2.7, 2.62, MID]] as P3[];
  main(b, blue, 0.07, { every: 3.2 });
  for (const x of [-2.2, -0.9, 0.45, 1.75]) b.at([x, 2.6, MID + 0.02], 0, () => { b.lathe([[0.12, -0.2], [0.13, -0.17], [0.03, -0.06], [0.03, 0.06]], 12, { color: HUE.brass, kind: 'metal', ghost: true }); });
  for (let k = 0; k < 16; k++) { const a = k * 2.4, r = 0.07 + 0.06 * Math.sqrt(k), x = 1.75 + Math.cos(a) * r, z = MID + 0.02 + Math.sin(a) * r; for (let y = b.between(1.9, 2.36); y > 0.15; y -= b.between(0.3, 0.5)) b.tube([[x, y, z], [x + 0.01, y - b.between(0.1, 0.2), z]], 0.0045, 4, { color: 0xd4f2f0, kind: 'plain', ghost: true, fine: true }); }
  b.at([1.75, 0.0, MID], 0, () => b.slabFlat(0.9, 0.7, { color: 0x3fb8bd, kind: 'water', front: true, ghost: true }));
  b.tube([[-2.72, 2.6, MID], [-2.72, 2.5, -1.0], [-2.72, 2.35, -0.55], [-2.72, 1.55, -0.52]], 0.012, 5, RIB);
  b.at([-2.72, 1.42, -0.52], 0, () => b.tube(Array.from({ length: 17 }, (_, k) => [Math.cos(k * 0.3927) * 0.11, Math.sin(k * 0.3927) * 0.11, 0] as P3), 0.024, 7, { color: HUE.hand, kind: 'metal', ghost: true }, false));
  // The one who stayed. His first pot is still around his ankle.
  b.at([1.55, 0, -3.05], 0, () => {
    b.tube(curve([[0, 0, 0], [0.05, 0.9, 0.05], [-0.1, 1.9, 0.2], [0.05, 2.9, 0.45], [0.2, 3.7, 0.75]], 20), (t) => 0.17 - 0.09 * t, 12, { color: 0x8a6a44, kind: 'wood', wear: 0.2 });
    for (let k = 0; k < 7; k++) { const a = k * 0.9; if (k !== 2) b.at([Math.sin(a) * 0.24, 0, Math.cos(a) * 0.24], a, () => b.slab([[-0.11, 0], [0.11, 0], [0.13, b.between(0.2, 0.34)], [-0.12, b.between(0.2, 0.34)]], 0.03, { color: HUE.tile, kind: 'terracotta', wear: 0.2 }), 0.2); }
    // His height on each of his birthdays.
    [0.42, 0.6, 0.85, 1.2, 1.65, 2.15].forEach((y, k) => b.at([-0.02, y, 0.05], 0, () => b.lathe([[0.176 - k * 0.012, 0], [0.18 - k * 0.012, 0.02], [0.176 - k * 0.012, 0.04]], 12, { color: [0xc4623c, 0xd9a03c, 0x4f8f83, 0x7d8a45, 0xf0e4cc, 0x56697f][k], kind: 'cloth', ghost: true })));
    foliage(b, [{ at: [0.1, 3.75, 0.75], r: 0.52 }, { at: [0.75, 3.6, 0.95], r: 0.42 }, { at: [-0.5, 3.62, 0.95], r: 0.4 }, { at: [0.25, 3.5, 1.35], r: 0.42 }], { low: 0x44702f, high: 0xa3b84c, leaf: 0.24, thick: 1.1 });
    for (const [x, y, z] of [[-0.45, 3.55, 0.95], [0.7, 3.5, 0.95], [0.25, 3.4, 1.3]]) b.tube([[0.02, 2.85, 0.45], [x * 0.5, 3.2, z * 0.8], [x, y, z]], (t) => 0.06 - 0.035 * t, 7, { color: 0x8a6a44, kind: 'wood', ghost: true });
  });
}

// --- The sun has gone round: the last bench is in the street.
const WAY: P2[] = [[-2.9, -1.55], [1.5, -1.55], [3.4, -1.6], [4.35, -1.15], [4.55, -0.35], [4.1, 0.5], [3.2, 0.82], [1.2, 0.84], [-0.9, 0.84]];
function track(b: Builder): void {
  const mid = curve(WAY.map(([x, z]) => [x, 0, z] as P3), 60);
  for (const s of [-0.26, 0.26]) b.tube(mid.map(([x, , z], k) => { const [ax, , az] = mid[Math.max(0, k - 1)], [ex, , ez] = mid[Math.min(60, k + 1)], l = Math.hypot(ex - ax, ez - az) || 1; return [x - ((ez - az) / l) * s, 0.045, z + ((ex - ax) / l) * s] as P3; }), 0.022, 6, { color: 0x7a6250, kind: 'metal', wear: 0.3, ghost: true });
  for (let k = 26; k < 60; k += 2) { const [x, , z] = mid[k], [ex, , ez] = mid[k + 1]; b.at([x, -0.02, z], Math.atan2(ex - x, ez - z), () => b.box(b.between(0.74, 0.86), 0.05, 0.13, { color: 0x7a5a3e, kind: 'wood', wear: 0.35, soft: true, ghost: true })); }
  b.at([1.35, 0.03, 0.84], 0.06, () => trolley(b, 1.45, 2, (row) => {
    if (row) { b.at([-0.42, 0, 0], 0, () => child(b, { r: 0.13, skin: 0xe2d08a, leaf: 0x7a9a3a, look: -0.35, pot: 0x56697f })); b.at([0.4, 0, 0], 0, () => child(b, { r: 0.12, skin: 0xd3d796, mood: 'asleep', leaf: 0x93a84a, scarf: 0xd9a03c, tilt: 0.18 })); }
    else { b.at([0.02, 0, 0.02], 0, () => child(b, { r: 0.115, skin: 0xe8c890, leaf: 0x5f8f3e, mood: 'asking', look: 0.25, pot: 0x9c5a3a })); b.at([-0.52, 0, 0.02], 0, () => can(b, 0.09, 0x4f8f83)); b.at([0.5, 0, 0.04], 0.4, () => jug(b, 0.2, 0xb9774c)); }
  }));
  b.at([2.17, 0.7, 0.02], 0, () => { timber(b, [0, -0.1, 0.05], [0.03, 1.15, 0.1], 0.06, 0.06); timber(b, [0.03, 1.1, 0.05], [0.05, 1.18, 0.52], 0.05, 0.05); b.at([0.05, 1.15, 0.48], 0, () => lantern(b, 0.1, 0.8, 1, 5)); });
  // Nine cans on nine hooks, less the one that is out.
  const tints = [0xc4623c, 0xd9a03c, 0x4f8f83, 0x7d8a45, 0x56697f, 0xe0c890, 0xa8543a, 0x6d8f68];
  tints.forEach((c, k) => b.at([-3.0 + k * 0.43 + (k > 4 ? 0.36 : 0), 0.34 + 0.05 * Math.sin(k * 2.1), 0.27], k % 3 ? 0.2 : -0.3, () => can(b, 0.078, c)));
}
/** A child's watering can. */
function can(b: Builder, r: number, color: number): void {
  const look: Look = { color, kind: 'metal', wear: 0.35, ghost: true };
  b.lathe([[r, 0], [r, r * 1.5], [r * 0.9, r * 1.5], [r * 0.88, r * 1.2], [0, r * 1.2]], 12, look); b.tube([[r * 0.9, r * 0.3, 0], [r * 1.9, r * 1.4, 0]], (t) => r * (0.2 - 0.06 * t), 6, look); b.at([r * 1.95, r * 1.45, 0], 0, () => b.lathe([[r * 0.12, -0.01], [r * 0.38, r * 0.16], [0, r * 0.2]], 8, look), 0, -0.8);
  b.tube([[-r * 0.95, r * 0.4, 0], [-r * 1.55, r * 0.9, 0], [-r * 0.5, r * 2.1, 0], [r * 0.7, r * 1.5, 0]], r * 0.09, 5, look);
}

// --- Between the glass and the shed.
function yard(b: Builder): void {
  const x = X0 + BAYS * BAY + 0.55;
  b.at([x, 0.9, -3.4], 0, () => b.at([0, 0, 0.05], 0, () => valve(b, 0.17, 0.16, 5)));
  b.at([5.62, 0.02, -1.62], -0.14, () => door(b, 0.68, 1.56, GREEN, { arch: 0.26, ajar: 0.55 }));
  b.at([6.42, 1.2, -1.55], -0.14, () => { sash(b, 0.38, 0.4, { frame: GREEN, lit: 0.8, bars: [2, 1] }); b.at([0, 0, 0.18], 0, () => sill(b, 0.46, 0.28, { color: HUE.pale, kind: 'stone' })); });
  b.lamp([5.7, 1.5, -2.2], 3, 0.7);
  // Pots of every age, asleep on their sides or in towers.
  const stack = (r: number, n: number) => { for (let k = 0; k < n; k++) b.at([0, k * r * 0.62, 0], k, () => b.lathe([[r * 0.7, 0], [r * 0.95, r * 1.1], [r * 1.12, r * 1.12], [r * 1.12, r * 1.45], [r * 0.96, r * 1.45], [r * 0.9, r * 1.0], [0, r * 0.9]], 12, { color: k % 2 ? HUE.tile : 0x9c5a3a, kind: 'terracotta', wear: 0.2, ghost: true }), 0, b.between(-0.05, 0.05)); };
  for (const [px, pz, r, n] of [[6.25, -0.98, 0.15, 6], [6.6, -0.85, 0.2, 3], [6.42, -0.58, 0.11, 4]] as const) b.at([px, 0, pz], 0, () => stack(r, n));
  b.at([5.98, 0.13, -0.62], 1.1, () => b.lathe([[0.12, 0], [0.16, 0.22], [0.19, 0.22], [0.19, 0.28], [0.15, 0.28], [0.13, 0.05], [0, 0.04]], 12, { color: HUE.tile, kind: 'terracotta', wear: 0.25 }), Math.PI / 2);
  timber(b, [5.15, -0.05, -1.12], [5.02, 1.5, -1.42], 0.04, 0.04); b.at([5.15, 0.0, -1.12], 0, () => b.at([0, 0.08, 0], 0, () => b.slab([[-0.1, -0.12], [0, -0.17], [0.1, -0.12], [0.09, 0.12], [-0.09, 0.12]], 0.02, { color: HUE.iron, kind: 'metal', wear: 0.4 }), 0.2));
  // On the shed: what the big ones use, what the small ones made.
  b.at([5.12, 1.5, -1.36], -0.14, () => { b.at([0, 0, 0.1], 0, () => b.box(0.52, 0.04, 0.2, { ...DESK, soft: true })); for (const [px, r] of [[-0.16, 0.06], [0, 0.075], [0.17, 0.055]] as const) b.at([px, 0.04, 0.1], px, () => pot(b, r, r * 1.5, px ? HUE.tile : 0x56697f, 'herb')); });
  b.at([5.3, 2.2, -1.36], -0.14, () => { for (let k = 0; k < 4; k++) b.at([-0.2 + k * 0.13, 0, 0.05], k, () => { b.tube([[0, 0.1, 0], [0, -0.12, 0]], 0.006, 4, { color: 0xb98a52, kind: 'straw', ghost: true }); for (let q = 0; q < 6; q++) b.blade([0, -0.12, 0], q * 1.05, -1.1, b.between(0.16, 0.24), 0.05, 0.2, 0x8a6a34, 0xd0a955, 2); }); });
  climber(b, [[6.95, 0, -1.3], [6.92, 1.1, -1.28], [6.7, 2.1, -1.3], [6.0, 2.42, -1.32]], { r: 0.26, hang: 0.4, flower: 0.35 });
  b.at([-6.85, 0, 0.35], 0, () => foliage(b, [{ at: [0, 0.2, 0], r: 0.26 }, { at: [0.22, 0.12, 0.1], r: 0.18 }], { flower: 0.2 }));
}
