import { adobe, STONE, tinted } from '../../architecture/clay/masonry';
import { archway, box, carve, cylinder, ellipsoid, fuse, lathe, outline, prism, torus, type Flat } from '../../architecture/clay/sdf';
import { curve, rectangle, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { basket, boards, bracket, crate, door, foliage, HUE, jug, lantern, main, plaque, sash, shelf, timber } from '../fittings';
import type { House } from '../house';
import { ashlar, band, footing, tin, WRENCH } from '../parts-d';

const WALL: Look = { color: 0xb9b283, wear: 0.2 }, FOOT: Look = { color: 0x7f8263, wear: 0.26 }, IN: Look = { color: 0xb09a6c, wear: 0.2 }, BRASS: Look = { color: 0xcf9f3e, kind: 'metal', wear: 0.08 }, IRON: Look = { color: HUE.iron, kind: 'metal', wear: 0.3 }, WOOD: Look = { color: 0x8a5f3c, kind: 'wood', wear: 0.25 }, PAVE: Look = { ...STONE, color: 0xb99a78 };
const TAU = Math.PI * 2, FRAME = 0x5d7470;
/** The gutters, then the three teeth: where each begins, how wide, how high. They look at the morning. */
const GUTTER = 3.1, TEETH = [{ x: -4.4, w: 2.5, top: 5.15 }, { x: -1.9, w: 2.2, top: 4.7 }, { x: 0.3, w: 2.1, top: 4.3 }];

/**
 * Marthe made the fountains of the quarter. Since the cut she makes stakes for the old ones, whose stems bend, and lifts them
 * one notch a week in the frame by her door. The spouts of the dead fountains have been brought back to her; the last one
 * has hung for eleven years over a basin it never reached. One tool is missing on her board: she knows very well where it is.
 */
export const house: House = {
  name: 'L’atelier de la fontainière', w: 9, deep: 6,
  draw(b) { walls(b); roof(b); side(b); shop(b); board(b); spouts(b); straightener(b); stakes(b); yard(b); },
  folk: [
    { who: 'leek.3', at: [-0.62, 0.12, 0.72], face: 0.22, act: 'watch', size: 0.98 },
    { who: 'aubergine', at: [0.42, 0, 0.86], face: -Math.PI / 2 - 0.1, act: 'wrench', holds: 'wrench' },
    { who: 'onion.4', at: [-3.1, 0.3, 0.98], face: 0.55, act: 'sit' },
  ],
};

function walls(b: Builder): void {
  adobe(b, {
    look: WALL, foot: { h: 0.85, look: FOOT, out: 0.04 }, reveal: IN, soft: 0.05, chips: 6, cell: 0.085,
    bodies: [
      { w: 6.8, h: GUTTER, d: 5.6, at: [-1, 0, -2.8], batter: 0.05, round: 0.16 },
      { w: 2.1, h: 2.5, d: 3, at: [3.4, 0, -3.1], batter: 0.1, round: 0.2, parapet: [0.3, 0.26], worn: 1 },
    ],
    more: TEETH.map(({ x, w, top }) => prism(outline([[x, GUTTER - 0.3], [x + w, GUTTER - 0.3], [x + w, GUTTER], [x + 0.16, top], [x, top]]), -5.55, -0.02, 0.05)),
    holes: [
      { flat: archway(4.3, 2.34, 0, 0, 0.22), at: [-1.2, 0, 0], deep: 0.6 },
      ...TEETH.map(({ x, top }) => ({ flat: archway(0.42, 0.42), at: [x + 0.62, GUTTER + (top - GUTTER) * 0.36, 0] as P3, deep: 0.3 })),
      { flat: archway(0.78, 1.8), at: [3.85, 0.05, -1.6], deep: 0.2 },
    ],
    cut: [box(5.4, 2.55, 3.5, 0.1).at(-1.15, 0, -2.1)],
    scars: [{ at: [-4.1, 1.3, 0], size: 0.8, tall: 0.9 }, { at: [0.9, 3.5, 0], size: 0.7, tall: 0.6 }, { at: [2.4, 2.5, -1.2], size: 0.9 }, { at: [-4.4, 2.6, -2.5], size: 1.1 }, { at: [3.0, 2.0, -1.6], size: 0.6 }],
    bare: { color: 0xa86a4a, kind: 'brick' },
  });
  footing(b, -4.45, 2.45, -5.6, 0.12, PAVE, 0.03); footing(b, 2.4, 4.5, -4.6, 1.3, PAVE, 0.04);
}

/** Tin on the slopes, glass toward the morning. Marthe has never found the time to put the pane back. */
function roof(b: Builder): void {
  TEETH.forEach(({ x, w, top }, k) => {
    const drop = top - GUTTER;
    for (let n = 0; n < 4; n++) {
      const z = -0.46 - n * 1.42;
      if (k === 1 && n === 0) { b.sheet((u, v) => [x + 0.1 + v * (w - 0.05), top + 0.09 - drop * v - 0.07 * Math.sin(v * Math.PI) - 0.03 * Math.sin(u * 9) * v, 0.36 - u * 1.62 + 0.05 * Math.sin(v * 7)], 12, 9, 0.02, { color: 0x9c6b5e, kind: 'cloth', wear: 0.3 }, undefined, (u, v) => (u > 0.55 && v > 0.3 && v < 0.62 ? 0xc9ae7c : 0x9c6b5e)); continue; }
      b.at([x + 0.02, top + b.between(0.05, 0.09), z], Math.PI / 2 + b.between(-0.015, 0.015), () => tin(b, 1.5, w + b.between(-0.06, 0.05), drop + 0.02, b.pick([0x9ba39c, 0x8c7c68, 0xa0674a, 0x86958f, 0xb08a62]), 0.15));
    }
    // The stones of those who have no nails left.
    for (const [t, z] of [[0.45, -0.1], [0.7, -1.7]]) b.at([x + w * t, top - drop * t + 0.1, z], b.random() * 6, () => b.clay(ellipsoid(0.13, 0.09, 0.11).uneven(0.02, 0.1, k + 2), { ...STONE, ghost: true }, { cell: 0.04 }));
    const h = drop - 0.12;
    for (let n = 0; n < 3; n++) b.at([x - 0.03, GUTTER + 0.1, -0.95 - n * 1.75], -Math.PI / 2, () => { if (k === 0 && n === 1) boards(b, 1.55, h, { color: 0x8d7258, kind: 'wood', wear: 0.35 }, { each: 0.2 }); else sash(b, 1.6, h, { frame: FRAME, lit: 1, bars: [3, 3] }); });
    timber(b, [x + 0.05, top + 0.03, 0.42], [x + 0.05, top + 0.03, -5.6], 0.15, 0.17, { ...WOOD, color: 0x6a4a34 });
    // The edge of the slope, and of the glass.
    timber(b, [x - 0.02, top - 0.02, 0.1], [x + w + 0.02, GUTTER + 0.0, 0.1], 0.09, 0.2, { ...WOOD, color: FRAME }); timber(b, [x - 0.0, GUTTER - 0.05, 0.1], [x - 0.0, top + 0.1, 0.1], 0.13, 0.09, { ...WOOD, color: FRAME });
    b.at([x + 0.62, GUTTER + drop * 0.36, -0.2], 0, () => { b.slab(rectangle(0.5, 0.5, 0, 0, 0.22), 0.01, { color: 0x3a3028, kind: 'plain', front: true, bevel: 0, ghost: true }); for (const y of [0.06, 0.17, 0.28, 0.39]) b.at([0, y, 0.12], 0, () => b.box(0.56, 0.025, 0.15, { ...WOOD, color: 0x7f9a90, ghost: true, bevel: 0.008 }), 0.75); });
  });
  // The flue of the little forge.
  b.tube(curve([[1.55, 3.3, -1.3], [1.55, 4.6, -1.3], [1.62, 4.95, -1.3], [1.78, 5.2, -1.3], [1.8, 5.5, -1.3]], 18), 0.13, 12, { color: 0x7d7468, kind: 'metal', wear: 0.4 });
  for (const y of [3.9, 4.5]) b.at([1.55, y, -1.3], 0, () => b.lathe([[0.13, -0.03], [0.15, -0.02], [0.15, 0.02], [0.13, 0.03]], 12, IRON));
  b.at([1.8, 5.5, -1.3], 0, () => { b.lathe([[0.27, 0.12], [0.25, 0.14], [0.02, 0.3], [0, 0.3]], 12, { color: 0x8a5a40, kind: 'metal', wear: 0.4 }); for (let k = 0; k < 3; k++) b.tube([[Math.sin(k * 2.1) * 0.12, -0.02, Math.cos(k * 2.1) * 0.12], [Math.sin(k * 2.1) * 0.18, 0.16, Math.cos(k * 2.1) * 0.18]], 0.012, 5, IRON); }, 0, -0.08);
  // The sign, for those who come up the street.
  b.at([-4.12, 3.3, 0.05], 0, () => bracket(b, 0.85, () => { for (const z of [-0.25, 0.25]) b.tube([[0, 0.2, z], [0, -0.05, z]], 0.012, 5, IRON); plaque(b, 0.92, 0.98, 0x3f7f78, [SIGN]); }));
}

type Line = (x: number, y: number) => number;
const seg = (x0: number, y0: number, x1: number, y1: number, r: number, end = r): Line => { const u = x1 - x0, v = y1 - y0, l = u * u + v * v || 1; return (x, y) => { const t = Math.min(1, Math.max(0, ((x - x0) * u + (y - y0) * v) / l)); return Math.hypot(x - x0 - u * t, y - y0 - v * t) - r - (end - r) * t; }; };
const ring = (cx: number, cy: number, r: number, thick: number): Line => (x, y) => Math.abs(Math.hypot(x - cx, y - cy) - r) - thick;
const flat = (bounds: Flat['box'], ...lines: Line[]): Flat => ({ box: bounds, d: (x, y) => { let near = 9; for (const one of lines) { const d = one(x, y); if (d < near) near = d; } return near; } });
const path = (points: [number, number][], r: number): Line[] => points.slice(1).map(([x, y], k) => seg(points[k][0], points[k][1], x, y, r));
/** The wheel of a valve that has put out two leaves. */
const SIGN = flat([-0.42, -0.45, 0.42, 0.45], ring(0, -0.16, 0.2, 0.035), ...[0, 1, 2, 3, 4].map((k) => seg(0, -0.16, Math.sin(k * 1.2566) * 0.2, -0.16 + Math.cos(k * 1.2566) * 0.2, 0.024)), seg(0, 0.0, 0, 0.2, 0.026), seg(0.02, 0.18, 0.21, 0.31, 0.02, 0.075), seg(-0.02, 0.14, -0.2, 0.22, 0.02, 0.065));
/** What hangs on the board: its drawing, its place, and how far down its handle goes. */
const TOOLS: { at: [number, number]; form: Flat; wood: number; tilt: number }[] = [
  { at: [-0.26, 1.86], tilt: 0.12, wood: -1, form: flat([-0.3, -0.12, 0.38, 0.16], ...path([[0.22, -0.05], [-0.22, -0.05], [-0.22, 0.1], [0.22, 0.1], [0.22, -0.05]], 0.015), seg(0.25, 0.04, 0.32, -0.05, 0.03)) },
  { at: [0.44, 1.72], tilt: -0.16, wood: -1, form: flat([-0.17, -0.26, 0.17, 0.32], ...path([[0, 0.24], [-0.12, 0.08], [-0.1, -0.1], [-0.01, -0.21]], 0.016), ...path([[0, 0.24], [0.12, 0.08], [0.1, -0.1], [0.01, -0.21]], 0.016), seg(0, 0.24, 0, 0.26, 0.04)) },
  { at: [-0.44, 1.3], tilt: 0.3, wood: 0.09, form: flat([-0.17, -0.36, 0.16, 0.22], seg(0, -0.31, 0, 0.12, 0.026, 0.02), seg(-0.1, 0.15, 0.08, 0.15, 0.036, 0.048)) },
  { at: [0.46, 1.08], tilt: 0.24, wood: -0.04, form: flat([-0.14, -0.33, 0.14, 0.31], seg(-0.02, 0.08, -0.09, -0.28, 0.019, 0.024), seg(0.02, 0.08, 0.09, -0.28, 0.019, 0.024), seg(-0.02, 0.08, 0.05, 0.26, 0.026, 0.014), seg(0.02, 0.08, -0.05, 0.26, 0.026, 0.014)) },
  { at: [-0.42, 0.62], tilt: 0.62, wood: -1, form: flat([-0.2, -0.2, 0.2, 0.25], ...path([[-0.13, 0.2], [-0.13, -0.14], [0.14, -0.14]], 0.026)) },
  { at: [0.46, 0.46], tilt: -0.3, wood: -1, form: flat([-0.12, -0.26, 0.12, 0.27], seg(0, -0.18, 0, 0.1, 0.02), ring(0, 0.16, 0.06, 0.022), ring(0, -0.2, 0.035, 0.016)) },
  ...[-0.12, 0.04, 0.19].map((x, k) => ({ at: [x, 0.34 + 0.02 * k] as [number, number], tilt: 0.16 - 0.13 * k, wood: 0.0, form: flat([-0.05, -0.2, 0.05, 0.24], seg(0, -0.14, 0, -0.02, 0.028, 0.02), seg(0, 0, 0, 0.18, 0.011 + 0.004 * k)) })),
];
/** Up the street, the side the morning sees: what her mother had painted there, and the lengths too long for the shop. */
function side(b: Builder): void {
  b.at([-4.43, 1.95, -1.75], -Math.PI / 2, () => {
    b.clay(prism({ box: SIGN.box.map((v) => v * 2) as Flat['box'], d: (x, y) => SIGN.d(x / 2, y / 2) * 2 - 0.012 }, -0.12, 0.016), { color: 0x5f8a82, kind: 'plaster', wear: 0.3, ghost: true }, { cell: 0.035, error: 0.005, care: 0.2 });
    b.clay(carve(0, prism(outline(Array.from({ length: 24 }, (_, k) => [Math.sin((k / 24) * TAU) * 1.12, Math.cos((k / 24) * TAU) * 1.12])), -0.12, 0.01), prism(outline(Array.from({ length: 24 }, (_, k) => [Math.sin((k / 24) * TAU) * 1.03, Math.cos((k / 24) * TAU) * 1.03])), -0.2, 0.2)), { color: 0x9c5a48, kind: 'plaster', wear: 0.3, ghost: true }, { cell: 0.04, error: 0.005, care: 0.2 });
  });
  for (const z of [-0.75, -2.85]) { b.at([-4.42, 0.46, z], -Math.PI / 2, () => { b.box(0.07, 0.5, 0.04, IRON); for (const y of [0.04, 0.3]) b.tube([[0, y, 0], [0, y, 0.2], [0, y + 0.08, 0.23]], 0.018, 6, IRON); }); }
  for (const [y, z0, z1, r, color] of [[0.6, -3.35, -0.3, 0.08, 0xa8694a], [0.86, -3.1, -0.45, 0.075, 0x8f9a92]] as const) { b.at([-4.56, y, z1], 0, () => { b.lathe([[r, z0 - z1], [r, -0.07], [r * 1.2, -0.06], [r * 1.2, 0], [r * 0.8, 0], [r * 0.76, -0.2]], 12, { color, kind: 'metal', wear: 0.3 }); b.at([0, -0, -0.19], 0, () => b.lathe([[r * 0.78, 0], [0, 0]], 10, { color: 0x2c211c, kind: 'plain', ghost: true })); }, Math.PI / 2); }
}
/** The leaf of the great door lies open on the wall. Every tool has its shadow painted there, to know at night what has not come home. */
function board(b: Builder): void {
  b.at([1.66, 0.1, 0.07], 0, () => {
    boards(b, 1.42, 2.24, { color: 0xd9cba4, kind: 'wood', wear: 0.22 }, { each: 0.236, bars: false, thick: 0.06 });
    for (const y of [0.09, 2.15]) b.at([0, y, 0.06], 0, () => b.slab(rectangle(1.42, 0.13), 0.035, { color: 0x8c8f70, kind: 'wood', wear: 0.3, bevel: 0.012, soft: true, front: true, ghost: true }));
    for (const y of [0.4, 1.84]) b.at([-0.7, y, 0.09], 0, () => { b.box(0.34, 0.07, 0.02, { ...IRON, ghost: true }); b.at([-0.06, -0.06, 0], 0, () => b.lathe([[0.03, 0], [0.03, 0.19], [0, 0.2]], 8, { ...IRON, ghost: true })); });
    const shade = (form: Flat, more: number): Flat => ({ box: [form.box[0] - more, form.box[1] - more, form.box[2] + more, form.box[3] + more], d: (x, y) => form.d(x, y) - more });
    for (const { at: [x, y], form, wood, tilt } of TOOLS) {
      b.at([x, y, 0.06], 0, () => b.clay(prism(shade(form, 0.03), -0.035, 0.012), { color: 0x9c3b2b, kind: 'plain', wear: 0.05, ghost: true }, { cell: 0.02, error: 0.003, care: 0.2 }), 0, tilt);
      b.at([x + b.between(0.03, 0.055), y - b.between(0.03, 0.05), 0.088], 0, () => b.clay(prism(form, 0, 0.03, 0.01), (_, own) => (own < wood ? { color: 0xb27a42, kind: 'wood', wear: 0.2, ghost: true } : { color: 0x7e7a74, kind: 'metal', wear: 0.25, ghost: true }), { cell: 0.018, error: 0.003, care: 0.3 }), 0, tilt + b.between(-0.07, 0.07));
      b.at([x - Math.sin(tilt) * form.box[3] * 0.72, y + Math.cos(tilt) * form.box[3] * 0.72, 0.06], 0, () => b.tube([[0, 0, 0], [0, 0.004, 0.08]], 0.009, 5, { ...IRON, ghost: true, fine: true }));
    }
    // The largest has gone. Its nail, and its shadow.
    b.at([-0.06, 0.92, 0.06], 0, () => { b.clay(prism(shade(WRENCH[0], 0.03), -0.035, 0.014), { color: 0x9c3b2b, kind: 'plain', wear: 0.05, ghost: true }, { cell: 0.02, error: 0.003, care: 0.2 }); b.tube([[-0.027, -0.66, 0], [-0.027, -0.665, 0.11]], 0.013, 6, { ...IRON, ghost: true }); }, 0, Math.PI - 0.25);
  });
}

/** The mouth of a fountain, on its rose, toward +z. */
function spout(b: Builder, kind: number, green = 0): void {
  b.stamp(`spout ${kind % 4} ${green}`, (s) => {
    const look = (t: number): Look => ({ color: green ? [0xcf9f3e, 0xb59a55, 0x86a58c][Math.min(2, Math.floor(t * 3 * green + 0.6))] : 0xcf9f3e, kind: 'metal', wear: 0.08, ghost: true });
    s.at([0, 0, 0], 0, () => s.lathe([[0.1, 0], [0.105, 0.012], [0.085, 0.03], [0.05, 0.05], [0, 0.055]], 14, look(0)), Math.PI / 2);
    const line = ([[[0, 0, 0.02], [0, 0.03, 0.12], [0, 0.17, 0.2], [0, 0.16, 0.34], [0, 0.0, 0.38]], [[0, 0, 0.02], [0, 0.0, 0.18], [0, -0.02, 0.27], [0, -0.11, 0.3]], [[0, 0, 0.02], [0, 0.2, 0.06], [0, 0.34, 0.18], [0, 0.24, 0.32], [0, 0.07, 0.31]], [[0, 0, 0.02], [0, -0.08, 0.12], [0, -0.05, 0.24], [0, 0.08, 0.3], [0, 0.1, 0.4], [0, 0.0, 0.45]]] as P3[][])[kind % 4], own = curve(line, 16);
    s.tube(own, (t) => 0.03 + 0.012 * Math.sin(t * 9) ** 2 + 0.028 * Math.max(0, t - 0.8) * 5, 10, look(0.6));
    const [, y, z] = own[7]; s.at([0, y, z], 0, () => { s.lathe([[0.03, -0.02], [0.06, -0.01], [0.06, 0.01], [0.03, 0.02]], 10, look(0.3)); s.lathe([[0.012, 0], [0.012, 0.09], [0.028, 0.1], [0.028, 0.125], [0, 0.14]], 8, look(0.3)); }, kind % 2 ? 0 : 0.4);
  });
}
/** People have unscrewed the mouths of their fountains and brought them back, so that nobody would sell them. */
function spouts(b: Builder): void {
  timber(b, [-3.62, 2.44, 0.06], [1.12, 2.52, 0.05], 0.3, 0.32, { color: 0x6f4c33, kind: 'wood', wear: 0.3 });
  [[-3.2, 0, 1.15, 1], [-2.6, 1, 0.85, 0.4], [-1.98, 2, 1.0, 1], [-1.4, 1, 1.2, 0], [-0.78, 3, 0.95, 1], [-0.2, 0, 0.8, 0.4], [0.42, 2, 1.1, 1]].forEach(([x, kind, size, green]) => b.at([x, 2.46 + (x + 1.2) * 0.017, 0.2], b.between(-0.1, 0.1), () => spout(b, kind, green), 0, 0, size));
}

function shop(b: Builder): void {
  // The back wall: everything that opens and closes.
  [[-2.55, 0.95, 2.3], [-2.55, 1.45, 2.3], [-2.4, 1.95, 1.9], [-0.05, 1.2, 1.6], [-0.05, 1.75, 1.6]].forEach(([x, y, w]) => b.at([x, y, -3.78], 0, () => {
    shelf(b, w, 0.34);
    for (let at = -w / 2 + 0.16; at < w / 2 - 0.1;) { const what = b.random(), size = b.between(0.75, 1.25); b.at([at, 0, 0.17], b.between(-0.3, 0.3), () => { if (what < 0.4) b.at([0, 0.1, -0.05], 0, () => spout(b, Math.floor(what * 10), 0), 0, 0, size * 0.75); else if (what < 0.62) b.at([0, 0.13 * size, 0], 0.2, () => wheel(b, 0.12 * size, 0x9c5a3c)); else if (what < 0.8) jug(b, 0.24 * size, b.pick([0x8f9a92, 0xa8694a, 0x6f7a63])); else b.lathe([[0.09, 0], [0.09, 0.14 * size], [0.075, 0.15 * size], [0, 0.15 * size]], 10, { color: b.pick([0xb5553c, 0xc9a25c, 0x5f7f7a]), kind: 'metal', wear: 0.2 }); }); at += 0.3 * size; }
  }));
  // The bench, its vice, a valve taken to pieces.
  b.at([-0.75, 0, -1.75], 0.05, () => {
    b.at([0, 0.72, 0], 0, () => b.box(2.1, 0.11, 0.72, { ...WOOD, color: 0xa87a4c, bevel: 0.025, soft: true, wear: 0.35 }));
    for (const x of [-0.88, 0.88]) for (const z of [-0.26, 0.26]) timber(b, [x, 0, z], [x * 0.98, 0.72, z], 0.12, 0.12, WOOD);
    timber(b, [-0.9, 0.22, 0.26], [0.9, 0.22, 0.26], 0.09, 0.1, WOOD);
    b.at([0.7, 0.83, 0.3], 0, () => { b.clay(fuse(0.02, box(0.14, 0.2, 0.12, 0.02), box(0.2, 0.09, 0.09, 0.015).at(0, 0.14, 0.12), box(0.2, 0.09, 0.05, 0.015).at(0, 0.14, 0.0)), { ...IRON, color: 0x5a6a68 }, { cell: 0.03 }); b.tube([[0, 0.16, 0.14], [0, 0.16, 0.34]], 0.018, 7, IRON); b.tube([[-0.12, 0.16, 0.33], [0.12, 0.15, 0.33]], 0.011, 6, IRON); });
    b.at([-0.1, 0.83, 0.02], 0.4, () => { b.clay(fuse(0.03, cylinder(0.11, 0.3, 0.02).at(-0.15, 0.13, 0, 0, 0, -Math.PI / 2), cylinder(0.075, 0.24, 0.02).at(0, 0.12, 0), torus(0.115, 0.03).at(-0.15, 0.13, 0, 0, 0, Math.PI / 2), torus(0.115, 0.03).at(0.15, 0.13, 0, 0, 0, Math.PI / 2)), BRASS, { cell: 0.03, error: 0.004 }); b.at([0, 0.42, 0], 0, () => wheel(b, 0.15, HUE.hand), Math.PI / 2 - 0.3); });
    b.at([-0.62, 0.83, 0.1], -0.4, () => spout(b, 1, 0.4), -1.2); b.at([-0.86, 0.83, -0.1], 0, () => jug(b, 0.26, 0xa8694a));
    for (let k = 0; k < 5; k++) b.at([0.28 + 0.09 * k, 0.84, 0.18 - 0.05 * (k % 2)], 0, () => b.lathe([[0.03, 0], [0.036, 0.01], [0.03, 0.03], [0, 0.035]], 7, { ...BRASS, ghost: true, fine: true }));
  });
  b.at([-0.95, 2.36, -1.45], 0, () => lantern(b, 0.18, 1, 1, 7)); b.at([-3.0, 2.36, -0.95], 0, () => lantern(b, 0.1, 0.8, 0.6, 5));
  // The little forge, under its hood.
  b.at([1.02, 0, -2.75], 0, () => { b.clay(carve(0.03, fuse(0.05, box(0.85, 0.78, 0.8, 0.06), prism(outline([[-0.42, 1.5], [0.42, 1.5], [0.2, 2.5], [-0.2, 2.5]]), -0.4, 0.3, 0.04)), ellipsoid(0.26, 0.12, 0.24).at(0, 0.8, 0.05)), { color: 0x9c6a4c, kind: 'plaster', wear: 0.3 }, { cell: 0.07 }); for (let k = 0; k < 14; k++) b.at([b.between(-0.18, 0.18), 0.74 + b.between(0, 0.05), 0.05 + b.between(-0.16, 0.16)], k, () => b.box(0.08, 0.06, 0.07, { color: k % 3 ? HUE.fire : 0x3a2a24, kind: k % 3 ? 'lamp' : 'plain', glow: 0.9, bevel: 0.01, ghost: true, fine: true })); b.lamp([0, 1.05, 0.2], 3.5, 0.8); });
  // Hose in coils under the beams.
  for (const [x, z, color] of [[-3.2, -0.55, 0x7a4a3a], [0.55, -0.7, 0x55604a]]) b.at([x, 1.98, z], 0.5, () => { for (let k = 0; k < 4; k++) b.tube(Array.from({ length: 19 }, (_, n) => { const a = (n / 18) * TAU, r = 0.2 + 0.012 * k; return [Math.sin(a) * r * 0.85, Math.cos(a) * r - 0.02 * k, 0.045 * (k - 1.5)] as P3; }), 0.021, 6, { color, kind: 'plain', wear: 0.2, ghost: true }, false); b.tube([[0, 0.2, 0], [0, 0.4, 0]], 0.014, 5, IRON); });
  // A pipe the Company had ordered. The brush stopped in the middle.
  b.at([-2.35, 0.74, 0], 0.07, () => {
    main(b, [[0, 0, -2.5], [0, 0, -0.62]], 0.13, { color: 0x9a7a62 }); main(b, [[0, 0, -0.75], [0, 0, 0.72]], 0.133, { every: 9 });
    b.tube([[0, 0, 0.7], [0, 0, 0.83]], 0.11, 14, { color: 0x3a2a26, kind: 'plain', ghost: true });
    for (const z of [-1.9, 0.12]) { timber(b, [-0.36, -0.2, z], [0.36, -0.18, z], 0.09, 0.1, WOOD); for (const s of [-1, 1]) for (const d of [-0.18, 0.18]) timber(b, [s * 0.36, -0.74, z + d], [s * 0.2, -0.16, z], 0.055, 0.06, { ...WOOD, ghost: true }); }
    b.at([0.33, -0.13, 0.12], 0, () => { b.lathe([[0.08, 0], [0.085, 0.13], [0.075, 0.13], [0.07, 0.1], [0, 0.1]], 12, { color: 0x8f9a92, kind: 'metal', wear: 0.3 }); b.at([0, 0.102, 0], 0, () => b.lathe([[0.07, 0], [0, 0.002]], 10, { color: 0x3a5fae, kind: 'plain', ghost: true })); b.tube([[0.02, 0.09, 0], [0.09, 0.3, 0.02]], 0.011, 5, WOOD); });
  });
}
/** A wheel of a valve by itself, flat in the xy plane. */
function wheel(b: Builder, r: number, color: number): void {
  const look: Look = { color, kind: 'metal', wear: 0.2, ghost: true };
  b.tube(Array.from({ length: 17 }, (_, k) => [Math.sin((k / 16) * TAU) * r, Math.cos((k / 16) * TAU) * r, 0] as P3), r * 0.13, 6, look, false);
  for (let k = 0; k < 4; k++) b.tube([[0, 0, 0], [Math.sin(k * 1.571 + 0.3) * r, Math.cos(k * 1.571 + 0.3) * r, 0]], r * 0.09, 5, look);
}

/** What one turns by hand is yellow, here too. Its axle comes out along +z. */
function crank(b: Builder, r: number): void {
  b.tube([[0, 0, -0.02], [0, 0, 0.17]], 0.022, 8, IRON); b.at([0, 0, 0.15], 0.0, () => { wheel(b, r, HUE.hand); b.at([r * 0.7, r * 0.7, 0], 0, () => b.lathe([[0.012, 0], [0.012, 0.03], [0.022, 0.04], [0.022, 0.11], [0, 0.12]], 8, { ...WOOD, ghost: true }), Math.PI / 2); });
}

/** One notch a week: padded hoops, a sling under the leaves, and the wheel that lifts it. */
function straightener(b: Builder): void {
  b.at([-0.62, 0, 0.72], 0.22, () => {
    const wood: Look = { ...WOOD, color: 0xa87a4c };
    b.box(1.12, 0.1, 0.72, { ...wood, bevel: 0.025, soft: true });
    for (const s of [-1, 1]) { timber(b, [s * 0.46, 0.05, -0.16], [s * 0.4, 2.12, -0.16], 0.1, 0.11, wood); timber(b, [s * 0.46, 0.08, 0.3], [s * 0.44, 0.62, -0.13], 0.06, 0.07, wood); }
    timber(b, [-0.58, 2.12, -0.16], [0.58, 2.14, -0.16], 0.12, 0.13, wood);
    // Each notch, a week.
    for (let k = 0; k < 13; k++) b.at([-0.455 + 0.0029 * k * 1.1, 0.55 + 0.11 * k, -0.1], 0, () => b.box(0.075, 0.022, 0.02, { color: 0x3f2a1f, kind: 'plain', ghost: true, fine: true }));
    b.at([-0.43, 1.22, -0.1], 0, () => { b.tube([[-0.1, 0, 0.02], [0.09, 0, 0.02]], 0.022, 7, BRASS); });
    for (const [y, r, color] of [[0.5, 0.23, 0x8f4a40], [0.92, 0.205, 0xc9a25c]] as const) {
      b.tube(Array.from({ length: 21 }, (_, k) => { const a = (k / 20) * TAU; return [Math.sin(a) * r, y + 0.012 * Math.sin(a * 2), Math.cos(a) * r] as P3; }), (t) => 0.036 + 0.007 * Math.abs(Math.sin(t * 26)), 8, { color, kind: 'cloth', wear: 0.15 }, false);
      for (const s of [-1, 1]) b.tube([[s * r, y, 0], [s * 0.42, y + 0.03, -0.12]], 0.016, 6, { color: 0x4e3326, kind: 'plain', ghost: true });
    }
    // The stake behind, in its sleeve; the cord over the pulleys, down to the wheel.
    b.at([0, 0.1, -0.24], 0, () => stake(b, 1.62, 0x7d8a9c, 0xe0cfa6));
    b.tube([[0, 1.7, -0.22], [0, 2.06, -0.16], [0.36, 2.07, -0.12], [0.5, 1.98, -0.08], [0.5, 1.28, -0.06]], 0.012, 5, { color: 0xc9b083, kind: 'straw', ghost: true });
    b.at([0, 2.05, -0.08], 0, () => b.lathe([[0, -0.025], [0.055, -0.025], [0.04, 0], [0.055, 0.025], [0, 0.025]], 12, BRASS), Math.PI / 2);
    b.at([0.45, 1.22, -0.08], 0.35, () => crank(b, 0.17));
  });
  // What the hoops are padded with.
  b.at([-1.45, 0, 1.0], 0.3, () => basket(b, 0.23, 0.24, () => { for (const [x, z, color, a] of [[-0.08, 0.02, 0x8f4a40, 0.2], [0.09, -0.04, 0xc9a25c, -0.3], [0.02, 0.1, 0x7d8a9c, 0.1]]) b.at([x, 0.0, z], 0, () => { b.lathe([[0, 0], [0.065, 0], [0.07, 0.02], [0.07, 0.21], [0.06, 0.225], [0, 0.22]], 10, { color, kind: 'cloth', wear: 0.1 }); }, 0.1, a); }));
  // Shavings of brass.
  for (let k = 0; k < 16; k++) b.at([b.between(-1.6, 1.4), 0.012, b.between(0.25, 1.5)], b.random() * 6, () => b.tube(Array.from({ length: 12 }, (_, n) => [Math.sin(n * 1.1) * 0.016, 0.012 + Math.cos(n * 1.1) * 0.014, n * 0.007] as P3), 0.004, 4, { ...BRASS, ghost: true, fine: true }));
}

/** A stake for somebody: bare below, its sleeve the colour its owner has chosen, a soft head for the chin. */
function stake(b: Builder, h: number, color: number, tie: number): void {
  b.lathe([[0, -0.02], [0.02, 0.02], [0.03, 0.1], [0.033, h * 0.45]], 9, { color: 0xb98a55, kind: 'wood', wear: 0.2 });
  b.lathe([[0.034, h * 0.42], [0.05, h * 0.44], [0.046, h * 0.5], [0.052, h * 0.6], [0.046, h * 0.7], [0.053, h * 0.8], [0.045, h * 0.9 - 0.02], [0.078, h - 0.07], [0.085, h - 0.03], [0.06, h + 0.02], [0, h + 0.03]], 11, { color, kind: 'cloth', wear: 0.12 });
  for (const t of [0.5, 0.7, 0.9]) b.at([0, h * t, 0], 0, () => b.lathe([[0.046, -0.012], [0.058, 0], [0.046, 0.012]], 10, { color: tie, kind: 'straw', ghost: true }));
}
/** Those that are ready, from the smallest to the tallest, as the pipes of an organ. */
function stakes(b: Builder): void {
  const colors = [0x8f4a40, 0xc9a25c, 0x5f7f7a, 0x9c6f86, 0xd8c79f, 0x6d7d9a, 0xb5674c, 0x87935a, 0x7a4a5c];
  b.at([-3.9, 0, 0.1], 0, () => {
    for (let k = 0; k < 9; k++) b.at([-0.44 + k * 0.108, 0.1, 0.17 + 0.02 * (k % 2)], 0, () => stake(b, 0.82 + 0.155 * k + b.between(-0.04, 0.04), colors[k], k % 2 ? 0xe0cfa6 : 0x6a4630), -0.05, b.between(-0.02, 0.02));
    b.box(1.08, 0.12, 0.36, { ...WOOD, bevel: 0.02, soft: true }); for (const s of [-1, 1]) timber(b, [s * 0.53, 0.02, 0.06], [s * 0.53, 0.74, 0.03], 0.07, 0.07, WOOD); timber(b, [-0.58, 0.7, 0.26], [0.58, 0.7, 0.26], 0.05, 0.07, WOOD);
  });
  // One waits for hers.
  b.at([-3.1, 0, 0.92], 0.55, () => crate(b, 0.56, 0.42, 0.46, () => {}, 0x9a7048));
  b.at([-3.52, 0.02, 1.02], 0, () => stake(b, 0.72, 0xe0cfa6, 0x8f4a40), -0.0, 0.26);
}

function yard(b: Builder): void {
  // The jib: its post, its arm, and what it has held since the evening of the cut.
  const iron: Look = { color: 0x6b5144, kind: 'metal', wear: 0.35 };
  timber(b, [2.68, 0, 0.2], [2.68, 4.75, 0.2], 0.17, 0.17, { ...WOOD, color: 0x7a5236 }); timber(b, [2.6, 4.18, 0.16], [4.28, 4.42, 0.86], 0.13, 0.16, { ...WOOD, color: 0x7a5236 }); timber(b, [2.7, 3.1, 0.22], [3.72, 4.26, 0.62], 0.09, 0.1, { ...WOOD, color: 0x7a5236 });
  for (const y of [1.0, 2.7, 4.2]) b.at([2.68, y, 0.2], 0, () => b.box(0.2, 0.07, 0.2, { ...iron, ghost: true }));
  b.tube([[2.68, 4.7, 0.2], [4.2, 4.46, 0.82]], 0.014, 5, IRON);
  const hx = 3.62, hz = 0.6, low = 1.92;
  b.at([hx, 4.17, hz], 0.4, () => b.clay(fuse(0.01, cylinder(0.12, 0.07, 0.015).at(0, 0, -0.035, 0, Math.PI / 2)), iron, { cell: 0.03 }));
  for (let y = 4.05, k = 0; y > low; y -= 0.088, k++) b.at([hx, y, hz], k % 2 ? 0.3 : 1.87, () => b.stamp('link', (s) => s.tube(Array.from({ length: 11 }, (_, n) => { const a = (n / 10) * TAU; return [Math.sin(a) * 0.03, Math.cos(a) * 0.055, 0] as P3; }), 0.011, 5, { ...IRON, color: 0x6a5a4e, ghost: true }, false)));
  b.tube([[2.74, 1.22, 0.36], [2.76, 4.3, 0.36], [2.82, 4.36, 0.37], [3.56, 4.28, 0.6]], 0.012, 5, { color: 0x4e3d33, kind: 'straw', ghost: true }); b.at([2.68, 1.2, 0.27], 0, () => crank(b, 0.2)); b.at([2.68, 1.2, 0.36], 0, () => b.lathe([[0.1, -0.05], [0.06, -0.03], [0.06, 0.03], [0.1, 0.05], [0, 0.05]], 12, IRON), Math.PI / 2);
  b.at([hx, low - 0.78, hz], 0.5, () => {
    b.lathe([[0.13, 0], [0.15, 0.03], [0.1, 0.09], [0.07, 0.16], [0.12, 0.27], [0.15, 0.36], [0.11, 0.45], [0.06, 0.5], [0.05, 0.57], [0.09, 0.6], [0.08, 0.66], [0.02, 0.74], [0, 0.78]], 18, BRASS);
    for (let k = 0; k < 3; k++) b.at([Math.sin(k * TAU / 3) * 0.1, 0.36, Math.cos(k * TAU / 3) * 0.1], (k * TAU) / 3, () => spout(b, 0, 0.4), 0, 0, 1.05);
    // It has been let to a family.
    for (let k = 0; k < 20; k++) { const a = k * 2.4, r = 0.07 + 0.05 * (k / 20); b.tube([[Math.sin(a) * r, 0.61 + 0.004 * k, Math.cos(a) * r], [Math.sin(a + 1.1) * r, 0.63 + 0.004 * k, Math.cos(a + 1.1) * r]], 0.008, 4, { color: 0xa8854f, kind: 'straw', ghost: true, fine: true }); }
  }, 0, 0.05);
  // The basin that waited for it, full of what the wind has brought.
  b.at([hx, 0.02, hz], 0.2, () => {
    b.clay(carve(0.03, lathe(outline([[0, 0], [0.62, 0], [0.62, 0.1], [0.55, 0.16], [0.66, 0.36], [0.74, 0.42], [0.74, 0.52], [0, 0.52]])), lathe(outline([[0, 0.3], [0.5, 0.3], [0.6, 0.6], [0, 0.6]]))).uneven(0.012, 0.25, 5), { ...STONE, color: 0xd9c39c }, { cell: 0.055, error: 0.007 });
    b.at([0, 0.38, 0], 0, () => b.lathe([[0.57, 0], [0.3, 0.05], [0, 0.09]], 18, { color: 0xc99a63, kind: 'sand', ghost: true }));
    foliage(b, [{ at: [0.24, 0.58, 0.1], r: 0.2 }, { at: [-0.22, 0.52, -0.16], r: 0.16 }], { leaf: 0.12, thick: 1.5, flower: 0.12, tints: [0xe8c24a, 0xf0dc8a, 0xd9a03a] });
    for (let k = 0; k < 16; k++) b.blade([b.between(-0.4, 0.4), 0.4, b.between(-0.35, 0.4)], b.random() * 6.3, b.between(0.8, 1.4), b.between(0.2, 0.42), 0.03, b.between(0.3, 0.9), 0x8f9a4c, 0xc9bf72, 3);
  });
  // The store: its door the colour of its owner; what is left of the stock, seen by the end.
  b.at([3.85, 0.05, -1.78], 0, () => door(b, 0.76, 1.78, 0x6d5070, { frame: 0x6a4a34 }));
  const pipes = [0xa8694a, 0x8f9a92, 0x9a7a62, 0xb58a4c];
  for (const [x, y, r] of [[2.72, 0.17, 0.13], [3.0, 0.17, 0.13], [3.26, 0.15, 0.11], [2.86, 0.4, 0.13], [3.12, 0.38, 0.11], [2.72, 0.6, 0.09], [2.98, 0.6, 0.1], [2.85, 0.77, 0.08]]) { const z = -0.55 + b.between(-0.14, 0.12), color = b.pick(pipes); b.at([x, y, z], 0, () => { b.lathe([[r, -1], [r, -0.09], [r * 1.16, -0.08], [r * 1.16, 0], [r * 0.8, 0], [r * 0.76, -0.25]], 14, { color: tinted(b, color, 0.08), kind: color === 0xa8694a ? 'terracotta' : 'metal', wear: 0.25, ghost: true }); b.at([0, -0.24, 0], 0, () => b.lathe([[r * 0.78, 0], [0, 0]], 10, { color: 0x2c211c, kind: 'plain', ghost: true, fine: true })); }, Math.PI / 2); }
  for (const x of [2.56, 3.42]) timber(b, [x, 0, -0.75], [x, 0.95, -0.75], 0.07, 0.07, WOOD);
  // On its roof, the basins nobody has come back for.
  for (const [x, z, r, a, color] of [[2.95, -2.15, 0.42, 0.3, 0x8f9a92], [3.05, -2.2, 0.36, 0.12, 0xb58a4c]] as const) b.at([x, 2.5 + (r < 0.4 ? 0.2 : 0), z], 0, () => b.lathe([[r * 0.6, 0], [r, 0.26], [r * 1.05, 0.27], [r * 0.95, 0.25], [0, 0.05]], 18, { color, kind: 'metal', wear: 0.35 }), a, 0.1);
  // Beans try the new stakes. They are never wrong.
  b.at([4.12, 0.04, -0.25], 0, () => {
    b.at([0, 0, 0], 0.1, () => crate(b, 0.6, 0.42, 0.3, () => {}, 0x7f8a6a)); const tips: P3 = [0, 2.35, 0];
    for (const [x, z] of [[-0.22, 0.12], [0.22, 0.1], [0, -0.14]]) { b.tube([[x, 0.2, z], [tips[0] - x * 0.2, tips[1], tips[2] - z * 0.2]], 0.02, 6, { ...WOOD, color: 0xb98a55 }); const turns = Array.from({ length: 26 }, (_, k) => { const t = k / 25; return [x * (1 - 1.2 * t) + Math.sin(k * 0.9 + x * 9) * 0.05, 0.25 + 2.0 * t, z * (1 - 1.2 * t) + Math.cos(k * 0.9 + x * 9) * 0.05] as P3; }); b.tube(turns, 0.009, 5, { color: 0x6f8a3c, kind: 'plain', ghost: true, fine: true }); }
    foliage(b, [[0, 0.5, 0.1, 0.24], [-0.14, 0.9, 0.08, 0.2], [0.12, 1.25, 0.06, 0.2], [-0.04, 1.65, 0.03, 0.18], [0.03, 2.05, 0.02, 0.17], [0.05, 2.4, 0, 0.12]].map(([x, y, z, r]) => ({ at: [x, y, z] as P3, r })), { leaf: 0.15, thick: 1.15, flower: 0.07, tints: [0xd8584a, 0xe88a70, 0xb8402f] });
  });
  b.at([2.42, 0, -1.6], 0, () => band(b, 0.3, 0.2, 0.3, PAVE)); b.at([4.36, 0, 1.12], 0.3, () => ashlar(b, 0.36, 0.34, 0.34, { ...STONE, color: 0xd9c39c }));
}
