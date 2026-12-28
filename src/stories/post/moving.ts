import { tinted } from '../../architecture/clay/masonry';
import { box, carve, cylinder, ellipsoid, fuse } from '../../architecture/clay/sdf';
import type { Builder, Look, P2, P3 } from '../../architecture/mesh';
import { agave, tuft } from '../../architecture/parts';
import { climber, HUE, valve } from '../../quarter/fittings';
import { flyer } from '../../quarter/parts-C';
import { write } from '../../relay/letters';
import { BOOTH, dune, LANTERN, LIFT, SLUICE, TOWER, TRAP } from './plan';
import { capsule, mailbag } from './rooms';
import { BRASS, ENAMEL, IRON, IVORY, TAU, TEAL } from './shell';

/** What moves, each about its own origin. */
const DARK: Look = { color: 0x3a2418, kind: 'metal', wear: 0.1, ghost: true };

/** The copper hat of the lantern: a column of sand will make it dance. Its rim at y = 0. */
export function cap(b: Builder): void {
  const r = LANTERN.r + 0.28, n = 8;
  for (let k = 0; k < 4; k++) { const f = (t: number) => r * Math.cos(t * Math.PI * 0.5) ** 0.75 + 0.06, y = (t: number) => 0.12 + 1.35 * Math.sin(t * Math.PI * 0.5) ** 1.25, a = k / 4.6, c = (k + 1) / 4.6; b.at([0, 0, 0], Math.PI / n, () => b.lathe([[f(a), y(a)], [f(a) + 0.045, y(a) + 0.045], [f(c) + 0.045, y(c) + 0.02], [f(c), y(c) + 0.02]], n, { color: tinted(b, [0x6fa08c, 0x7aa892, 0x659684, 0x6fa08c][k], 0.06), kind: 'metal', wear: 0.3 })); }
  b.at([0, 0, 0], Math.PI / n, () => { b.lathe([[r - 0.1, 0.02], [r + 0.1, 0], [r + 0.13, 0.14], [r - 0.02, 0.18]], n, { color: 0xb87a45, kind: 'metal', wear: 0.25 }); b.lathe([[0, 1.02], [r * 0.5, 0.75], [r - 0.12, 0.1]].reverse() as P2[], n, { color: 0x8a5a3a, kind: 'metal', wear: 0.2 }); });
  for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * TAU; b.tube(Array.from({ length: 8 }, (_, q) => { const t = (q / 7) * 0.86, f = r * Math.cos(t * Math.PI * 0.5) ** 0.75 + 0.12; return [Math.sin(a) * f, 0.17 + 1.35 * Math.sin(t * Math.PI * 0.5) ** 1.25, Math.cos(a) * f] as P3; }), 0.035, 5, { color: 0xb87a45, kind: 'metal', ghost: true }); }
  b.at([0, 1.38, 0], 0, () => b.lathe([[0.42, 0], [0.34, 0.12], [0.16, 0.2], [0.1, 0.4], [0.19, 0.55], [0.16, 0.7], [0.04, 0.82], [0.03, 1.15], [0, 1.18]], 14, { ...BRASS, ghost: true }));
}
/** The hands of the clock, pointing up. */
export function hour(b: Builder): void { b.slab([[-0.07, -0.18], [0.07, -0.18], [0.05, 0.36], [0.13, 0.46], [0, 0.76], [-0.13, 0.46], [-0.05, 0.36]], 0.03, DARK); b.at([0, 0, 0], 0, () => b.lathe([[0.1, 0], [0.09, 0.05], [0, 0.06]], 12, { ...BRASS, ghost: true }), Math.PI / 2); }
export function minute(b: Builder): void { b.at([0, 0, 0.035], 0, () => b.slab([[-0.05, -0.28], [0.05, -0.28], [0.03, 0.74], [0.08, 0.84], [0, TOWER.r - 0.14], [-0.08, 0.84], [-0.03, 0.74]], 0.025, DARK)); }

export function wheel(b: Builder): void { b.at([0, 0, 0.16], 0, () => valve(b, 0.46, 0.16, 6), Math.PI / 2); }
/** A cast wheel with a handle: its axle along z. */
export function crank(b: Builder): void {
  b.at([0, 0, 0.1], 0, () => { b.lathe([[0.25, 0], [0.3, 0.02], [0.3, 0.07], [0.25, 0.09]], 20, { color: 0xa8392c, kind: 'metal', wear: 0.25, ghost: true }); b.lathe([[0.06, -0.12], [0.06, 0.1], [0, 0.11]], 10, { ...IRON, ghost: true }); }, Math.PI / 2);
  for (let k = 0; k < 4; k++) b.at([0, 0, 0.13], 0, () => b.box(0.045, 0.27, 0.03, { color: 0xa8392c, kind: 'metal', ghost: true }), 0, (k / 4) * TAU);
  b.at([0.24, 0, 0.18], 0, () => b.lathe([[0.03, 0], [0.04, 0.04], [0.035, 0.16], [0, 0.17]], 8, { color: 0x8a5a34, kind: 'wood', ghost: true }), Math.PI / 2);
}
export function lever(b: Builder): void { b.tube([[0, 0, 0], [0, 1.15, 0]], 0.032, 8, { ...IRON, ghost: true }); b.lathe([[0.035, 1.0], [0.05, 1.04], [0.045, 1.32], [0.03, 1.36], [0, 1.37]], 10, { color: 0xa8392c, kind: 'plain', wear: 0.2, ghost: true }); b.tube([[0.05, 0.75, 0], [0.09, 1.0, 0.02], [0.06, 1.18, 0]], 0.012, 5, { ...BRASS, ghost: true }); }
/** The door of the sorting room goes up in its grooves. Its foot at the origin. */
export function gate(b: Builder): void {
  const w = SLUICE.w + 0.16, h = SLUICE.h + 0.1;
  for (let k = 0; k < 6; k++) b.at([-w / 2 + (k + 0.5) * (w / 6), 0, 0], 0, () => b.box(w / 6 - 0.012, h, 0.07, { color: tinted(b, 0x7a4c2e, 0.1), kind: 'wood', wear: 0.25, bevel: 0.01, ghost: true }));
  for (const y of [0.2, h * 0.5, h - 0.35]) b.at([0, y, 0.045], 0, () => b.box(w, 0.13, 0.05, { ...IRON, bevel: 0.015, ghost: true }));
  b.at([0, h * 0.68, 0.075], 0, () => { b.slab([[-0.46, 0], [0.46, 0], [0.46, 0.34], [-0.46, 0.34]], 0.015, { color: ENAMEL, kind: 'metal', wear: 0.2, ghost: true }); b.at([0, 0.08, 0.018], 0, () => write(b, 'TRI', 0.2, 0xf6ead0, 0.16)); });
}
/** The bag of the letter A, which has stopped everything. */
export function jam(b: Builder): void { b.at([0, -0.75, 0], 0.4, () => mailbag(b, 1.75, 1), 0.35); }
export function door(b: Builder): void {
  const g = BOOTH.half, blue: Look = { color: ENAMEL, kind: 'wood', wear: 0.2, ghost: true };
  // Hinged on its edge, at the origin; it runs along +z.
  b.at([0, 0.1, g], Math.PI / 2, () => { b.slab([[-g + 0.05, 0], [g - 0.05, 0], [g - 0.05, 1.98], [-g + 0.05, 1.98]], 0.05, blue, [[[-g + 0.17, 0.78], [-g + 0.17, 1.86], [g - 0.17, 1.86], [g - 0.17, 0.78]]]); b.at([0, 0.78, 0.02], 0, () => b.slab([[-g + 0.17, 0], [g - 0.17, 0], [g - 0.17, 1.08], [-g + 0.17, 1.08]], 0.012, { color: 0xb9c9bd, kind: 'glass', glow: 0.35, bevel: 0, ghost: true })); b.at([-g + 0.12, 0.95, 0.07], 0, () => b.box(0.04, 0.3, 0.05, { ...BRASS, ghost: true })); });
}
/** What held the sand of the hall: an iron plate, hinged on the edge at the origin, which runs along +z. */
export function lid(b: Builder): void { const w = TRAP.half * 2 + 0.1; b.at([0, -0.07, w / 2], 0, () => { b.box(w, 0.07, w, { ...IRON, bevel: 0.015, ghost: true }); for (const x of [-0.6, 0.6]) b.at([x, -0.05, 0], 0, () => b.box(0.14, 0.05, w, { color: 0xa8392c, kind: 'metal', wear: 0.3, ghost: true })); }); }
/** The receiver, on its hook. */
export function receiver(b: Builder): void { b.tube([[0, 0, 0], [0, 0.17, 0]], 0.022, 8, DARK); for (const [y, s] of [[-0.02, -1], [0.19, 1]] as const) b.at([0, y, 0], 0, () => b.lathe(s > 0 ? [[0.02, 0], [0.05, 0.025], [0.048, 0.05], [0, 0.05]] : [[0, -0.05], [0.05, -0.05], [0.04, -0.01], [0.02, 0]], 12, { ...BRASS, ghost: true })); }
/** The parcel lift: a floor, four posts, a roof, a bell. Its floor at y = 0. */
export function cage(b: Builder): void {
  const g = LIFT.half - 0.06;
  b.at([0, -0.1, 0], 0, () => b.box(g * 2, 0.1, g * 2, { color: 0x7a4c2e, kind: 'wood', wear: 0.25, bevel: 0.02, ghost: true }));
  for (let k = 0; k < 5; k++) b.at([0, 0, (k - 2) * (g * 0.4)], 0, () => b.box(g * 2 - 0.04, 0.015, g * 0.4 - 0.014, { color: tinted(b, 0x9a6a40, 0.1), kind: 'wood', bevel: 0.004, ghost: true, front: true }));
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.at([x * (g - 0.05), 0, z * (g - 0.05)], 0, () => b.box(0.08, 2.25, 0.08, { color: TEAL, kind: 'metal', wear: 0.25, bevel: 0.012, ghost: true }));
  b.at([0, 2.22, 0], 0, () => b.box(g * 2, 0.09, g * 2, { color: TEAL, kind: 'metal', wear: 0.25, bevel: 0.02, ghost: true }));
  for (const [x, z, a] of [[g - 0.05, 0, Math.PI / 2], [0, g - 0.05, 0], [0, -g + 0.05, 0]] as const) for (const y of [0.45, 0.95]) b.at([x, y, z], a, () => b.box(g * 2 - 0.12, 0.05, 0.03, { ...BRASS, ghost: true }));
  b.at([0, 2.31, 0], 0, () => { b.lathe([[0.16, 0], [0.12, 0.12], [0.05, 0.2], [0.05, 0.3]], 12, { ...IRON, ghost: true }); b.tube([[0, 0.25, 0], [0, 11, 0]], 0.018, 5, { ...IRON, ghost: true, fine: true }, false); });
}

// --- The eight -----------------------------------------------------------------------------------------------------
interface Cover { w: number; h: number; paper: number; seal: number; thick?: number; extra?: (b: Builder) => void }
/** Flat, seen from +z, about its middle. Big enough to be read from the other end of a room. */
function cover(b: Builder, { w, h, paper, seal, thick = 0.02, extra }: Cover): void {
  const look: Look = { color: paper, kind: 'cloth', wear: 0.06, bevel: Math.min(0.006, thick * 0.25), ghost: true };
  b.at([0, 0, 0], 0, () => b.slab([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], thick, look));
  b.at([0, 0, thick], 0, () => { b.slab([[-w / 2 + w * 0.02, h / 2 - h * 0.02], [0, -h * 0.08], [w / 2 - w * 0.02, h / 2 - h * 0.02]].reverse() as P2[], thick * 0.4, { ...look, color: tinted(b, paper, 0.05) }); for (const s of [-1, 1]) b.tube([[s * w * 0.48, h * 0.47, thick * 0.4], [0, -h * 0.08, thick * 0.45]], w * 0.006, 4, { color: 0x9a7a50, kind: 'plain', ghost: true, fine: true }, false); });
  b.at([0, -h * 0.06, thick * 1.35], 0, () => b.lathe([[w * 0.085, 0], [w * 0.095, thick * 0.3], [w * 0.07, thick * 0.75], [w * 0.05, thick * 0.5], [0, thick * 0.55]], 14, { color: seal, kind: 'terracotta', wear: 0, ghost: true }), Math.PI / 2);
  extra?.(b);
}
const blots = (color: number, spots: readonly (readonly [number, number, number])[]) => (b: Builder) => { for (const [x, y, r] of spots) b.at([x, y, 0.03], 0, () => b.clay(ellipsoid(r, r * 0.7, 0.012), { color, kind: 'plaster', ghost: true }, { cell: 0.02, bump: 0 })); };
export const mill = (b: Builder) => cover(b, { w: 0.4, h: 0.28, paper: 0xe6cf9f, seal: 0x6f8f5a, extra: blots(0xf6f1e4, [[-0.12, 0.05, 0.05], [0.1, -0.08, 0.06], [0.15, 0.09, 0.03], [-0.04, -0.1, 0.035]]) });
export const rosa = (b: Builder) => cover(b, { w: 0.38, h: 0.26, paper: 0xc9dbe4, seal: 0xb8342a, extra: (s) => { for (const [y, long] of [[0.075, 0.28], [0.045, 0.2]]) s.at([0, y, 0.032], 0, () => s.box(long, 0.012, 0.004, { color: 0x243a63, kind: 'plain', ghost: true }), 0, 0.03); } });
export const baker = (b: Builder) => cover(b, { w: 0.36, h: 0.25, paper: 0xefb9b4, seal: 0xd9a441, extra: (s) => { for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; s.at([0.13 + Math.sin(a) * 0.03, -0.07 + Math.cos(a) * 0.03, 0.035], 0, () => s.clay(ellipsoid(0.02, 0.02, 0.008), { color: 0xc75a78, kind: 'cloth', ghost: true }, { cell: 0.012, bump: 0 })); } } });
export const dede = (b: Builder) => cover(b, { w: 0.24, h: 0.17, paper: 0xf4ead0, seal: 0x3a3a3a, extra: (s) => { for (let k = 0; k < 3; k++) s.at([-0.075 + k * 0.03, -0.05, 0.03], 0, () => s.box(0.008, 0.045, 0.004, { color: 0x2b2b2b, kind: 'plain', ghost: true }), 0, 0.2); } });
/** Folded in four and folded again: it wedges a table. */
export function train(b: Builder): void { for (let k = 0; k < 4; k++) b.at([0, k * 0.016, 0], k * 0.05, () => b.box(0.24, 0.014, 0.19, { color: tinted(b, 0xd9a066, 0.06), kind: 'cloth', ghost: true, bevel: 0.003 })); b.at([0.02, 0.066, 0], 0, () => b.lathe([[0.03, 0], [0.026, 0.01], [0, 0.008]], 12, { color: 0x274f7a, kind: 'terracotta', ghost: true })); }
/** As big as a door. */
export const sea = (b: Builder) => cover(b, { w: 2.15, h: 1.75, paper: 0xf0e3c4, seal: 0x1f5f8a, thick: 0.05, extra: (s) => { s.at([-0.72, 0.62, 0.06], 0.0, () => { s.slab([[-0.19, -0.13], [0.19, -0.13], [0.19, 0.13], [-0.19, 0.13]], 0.012, { color: 0x2f7f9a, kind: 'cloth', ghost: true }); for (let k = 0; k < 3; k++) s.tube(Array.from({ length: 9 }, (_, q) => [-0.15 + q * 0.0375, -0.06 + k * 0.06 + 0.014 * Math.sin(q * 1.6), 0.016] as P3), 0.008, 4, { color: 0xf6ead0, kind: 'plain', ghost: true }); }); for (const [y, long] of [[-0.42, 0.95], [-0.55, 0.7]] as const) s.at([0.32, y, 0.06], 0, () => s.box(long, 0.028, 0.006, { color: 0x274f7a, kind: 'plain', ghost: true })); } });
/** Slate in an envelope: the answer to a stone. */
export const dam = (b: Builder) => cover(b, { w: 0.62, h: 0.44, paper: 0xb9a68a, seal: 0x7a4c2e, thick: 0.13, extra: (s) => { for (const x of [-0.19, 0.19]) s.at([x, -0.225, -0.008], 0, () => s.box(0.03, 0.45, 0.146, { color: 0x6b432b, kind: 'straw', ghost: true })); s.at([0, -0.015, -0.008], 0, () => s.box(0.63, 0.03, 0.146, { color: 0x6b432b, kind: 'straw', ghost: true })); } });
/** Full of earth: something has come out of it. */
export const soil = (b: Builder) => cover(b, { w: 0.4, h: 0.3, paper: 0xcfa777, seal: 0x4f7a3a, thick: 0.05, extra: blots(0x5a3a28, [[-0.14, -0.11, 0.05], [0.12, -0.12, 0.06], [0.0, 0.12, 0.04]]) });

/** What came up out of it, once it had light. Grows with the mood. */
export function sprout(b: Builder): void {
  b.at([0, 0.2, 0], 0, () => climber(b, [[0.05, 0, 0.02], [0.12, 0.7, -0.05], [-0.05, 1.5, 0.05], [0.1, 2.4, -0.05], [-0.08, 3.4, 0.05], [0.05, 4.6, 0]], { r: 0.2, hang: 0.3, flower: 0.5, thick: 0.8 }));
  for (let k = 0; k < 5; k++) tuft(b, [Math.sin(k * 1.3) * 0.25, 0.22, Math.cos(k * 1.3) * 0.22], 0.42, 0x7fa650);
}
/** What the sand hid, all round the house, once there is air again: only seen after. */
export function garden(b: Builder): void {
  for (const [x, z, s] of [[-3.6, 8.2, 1], [-1.6, 8.9, 0.7], [2.2, 8.5, 1.1], [4.6, 7.9, 0.8], [6.4, 8.8, 0.9], [-5.6, 9.2, 0.9], [8.6, 4.4, 1], [8.7, 1.2, 0.8]] as const) b.at([x, dune(x, z) - 0.03, z], x * 3, () => { for (let k = 0; k < 4; k++) tuft(b, [Math.sin(k * 2.4) * 0.3 * s * Math.sqrt(k), 0, Math.cos(k * 2.4) * 0.3 * s * Math.sqrt(k)], 0.55 * s, k % 2 ? 0x8aa656 : 0x9fb45e, [0xe8577f, 0xf2c14e, 0xf6ead0, 0xe07a3a][k]); });
  for (const [x, z, s] of [[3.4, 9.4, 0.55], [-2.7, 9.6, 0.5], [9.3, 3.0, 0.6]] as const) b.at([x, dune(x, z) - 0.05, z], z, () => agave(b, [0, 0, 0], s));
}
/** One of those that fly, and a capsule. */
export function flying(b: Builder): void { flyer(b, 0.34, 0.26); }
export { capsule };
/** Raised on the tower when the mail leaves again. Its foot at the origin; the cloth along +x. */
export function flag(b: Builder): void { b.tube([[0, 0, 0], [0, 2.7, 0]], 0.035, 7, { color: 0x7a4c2e, kind: 'wood', ghost: true }); b.sheet((u, t) => [0.03 + u * 1.7, 1.55 + t * 1.05 - 0.12 * u * u, 0.13 * Math.sin(u * 6.5 + t) * u], 14, 5, 0.018, { color: 0xe3ae45, kind: 'cloth', ghost: true }, { color: 0xe3ae45, kind: 'cloth', ghost: true }, (u, t) => (t > 0.33 && t < 0.67 ? 0xa8392c : 0xe3ae45)); b.lathe([[0.05, 2.7], [0.075, 2.76], [0, 2.84]], 8, { ...BRASS, ghost: true }); }
