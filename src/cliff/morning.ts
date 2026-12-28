import { adobe, stone, tinted } from '../architecture/clay/masonry';
import { box, cylinder, fuse } from '../architecture/clay/sdf';
import type { Builder, Look, P3 } from '../architecture/mesh';
import { basket, foliage, lantern, main, parcel, pot, valve } from '../quarter/fittings';
import type { Dweller } from '../quarter/house';
import { catwalk } from './corniche';
import { home, lowWall } from './homes';
import { barrel, copper, DARK, decking, flight, gibbet, IRON, railing, rope, strut, timber, TONE, tresses, WOOD } from './kit';
import { CATWALK_2, CLIMBS, onTerrace, onWay, POST, TERRACES, WHEEL } from './plan';

/** Stairs from a place to a higher one, in the frame of the town. */
const climb = (b: Builder, [ax, ay, az]: P3, [cx, cy, cz]: P3, wide = 1.4, side: -1 | 0 | 1 = 0): void => b.at([ax, ay, az], Math.atan2(-(cx - ax), -(cz - az)), () => flight(b, cy - ay, Math.hypot(cx - ax, cz - az), wide, { side }));
/** A place of a terrace: along its two axes, −1 to 1, and which way it looks. */
const at = (b: Builder, k: number, u: number, v: number, yaw: number, draw: () => void): void => b.at(onTerrace(k, u, v), yaw, draw);
/** The wall along the edge of a terrace, from an angle to another (0: +x, π/2: toward the void). */
const edge = (b: Builder, k: number, from: number, to: number, gaps = 0.12): void => {
  let run: P3[] = [];
  const close = (): void => { if (run.length > 1) lowWall(b, run, { gaps }); run = []; };
  for (let i = 0; i <= 24; i++) { const a = from + ((to - from) * i) / 24, c = Math.cos(a), s = Math.sin(a), r = 0.94 / (Math.abs(c) ** 3.4 + Math.abs(s) ** 3.4) ** (1 / 3.4), at = onTerrace(k, c * r, s * r); if (onWay(at)) close(); else run.push(at); }
  close();
};
/** Green that falls over the edge of a terrace. */
const spill = (b: Builder, k: number, a: number, w: number, long: number): void => { const c = Math.cos(a), s = Math.sin(a), r = 0.99 / (Math.abs(c) ** 3.4 + Math.abs(s) ** 3.4) ** (1 / 3.4), p = onTerrace(k, c * r, s * r); b.at([p[0], p[1] + 0.12, p[2]], Math.PI / 2 - a + (TERRACES[k].turn ?? 0), () => tresses(b, w, long, { thick: 0.8 })); };
const bush = (b: Builder, [x, y, z]: P3, r: number, n = 4, flower = 0.1): void => foliage(b, Array.from({ length: n }, () => ({ at: [x + b.between(-1, 1) * r, y + b.between(0.2, 0.8) * r, z + b.between(-1, 1) * r] as P3, r: r * b.between(0.5, 0.8) })), { low: 0x55782c, high: 0x98b43e, leaf: 0.24, thick: 0.7, flower, tints: [0xd8379a, 0xe58a2e, 0xf0cf5a] });

/** The top: three houses against the cliff, the post at the end of the ledge. */
export function heights(b: Builder): void {
  at(b, 0, 0.15, -0.35, 0.5, () => home(b, { w: 4.6, h: 3.2, d: 3.6, eyes: [{ x: -1.1, y: 0, kind: 'door', color: TONE.indigo }, { x: 0.9, y: 1.1, kind: 'shut' }, { x: 0.2, y: 1.1, kind: 'slit', side: true }], top: 'pergola', beams: 5 }));
  at(b, 0, -0.55, -0.1, 0.75, () => home(b, { w: 3.6, h: 4.6, d: 3.4, color: 0xf0d8b8, eyes: [{ x: 0.5, y: 0, kind: 'door' }, { x: -0.8, y: 2.8, kind: 'shut', color: TONE.green }, { x: 0.7, y: 3, kind: 'slit' }, { x: 0, y: 2.9, kind: 'slit', side: true }], top: 'line', beams: 4, balcony: [-0.6, 2.6, 1.7] }));
  at(b, 0, 0.7, -0.45, 0.35, () => home(b, { w: 3, h: 2.5, d: 3, color: 0xe8b898, eyes: [{ x: 0, y: 0, kind: 'door', color: TONE.green }, { x: 0, y: 1, kind: 'shut', side: true }], top: 'garden' }));
  edge(b, 0, -0.35, 2.4); spill(b, 0, 0.6, 1.6, 2.4); spill(b, 0, 1.4, 2.2, 3.2);
  bush(b, onTerrace(0, 0.35, 0.55), 0.8, 5); bush(b, onTerrace(0, -0.6, 0.65), 0.7, 4);
}
/** Third ledge: the baker of the morning and her neighbours, one roof under the other's feet. */
export function middle(b: Builder): void {
  at(b, 1, 0.4, 0.22, 0.5, () => home(b, { w: 5, h: 3, d: 3.8, color: 0xf0d5b0, eyes: [{ x: -1.5, y: 0, kind: 'door', color: 0x9a5a34 }, { x: 0.8, y: 0.9, kind: 'big' }, { x: 0.4, y: 1.1, kind: 'shut', side: true }], top: 'garden', shade: [0.8, 1.9, 2.75], beams: 0 }));
  at(b, 1, -0.4, 0.3, 0.3, () => home(b, { w: 3.4, h: 2.6, d: 3, eyes: [{ x: 0.7, y: 0, kind: 'door', color: TONE.indigo }, { x: -0.7, y: 1.1, kind: 'slit' }], top: 'line' }));
  edge(b, 1, -0.2, 2.2); spill(b, 1, 0.8, 1.8, 2.8);
  at(b, 1, 0.75, 0.35, 0.3, () => { pot(b, 0.3, 0.5, 0x9a6a48, 'agave'); }); bush(b, onTerrace(1, 0.1, 0.72), 0.6, 4, 0.2);
  // On the right the ledge at y = 1.6.
  at(b, 3, 0.74, 0.36, 0.35, () => home(b, { w: 4.2, h: 3.4, d: 3.4, color: 0xe9bfa2, eyes: [{ x: 1.0, y: 0, kind: 'door' }, { x: -0.8, y: 1.0, kind: 'shut' }, { x: 0.1, y: 1.2, kind: 'slit', side: true }], top: 'pergola', beams: 5 }));
  at(b, 3, 0.02, 0.5, 0.25, () => home(b, { w: 3, h: 2.4, d: 2.6, color: 0xf2dcbc, eyes: [{ x: 0, y: 0, kind: 'door', color: TONE.green }, { x: 0, y: 1, kind: 'slit', side: true }], top: 'garden' }));
  edge(b, 3, -0.3, 1.9); spill(b, 3, 0.5, 2.2, 3.4); spill(b, 3, 1.3, 1.4, 2.2);
}
/** La maison à deux adresses: its room up here, its cellar 88 steps lower, half of the same carpet in each. */
export function twoDoors(b: Builder): void {
  at(b, 2, -0.1, -0.2, 0.42, () => {
    home(b, { w: 5.4, h: 4.9, d: 4.4, color: TONE.lime, eyes: [{ x: 0.2, y: 0, w: 1.0, h: 2.0, kind: 'door', color: TONE.indigo }, { x: -1.7, y: 0.95, kind: 'shut' }, { x: -1.5, y: 3.0, kind: 'shut' }, { x: 1.5, y: 3.0, kind: 'shut' }, { x: 0.1, y: 3.15, kind: 'slit' }, { x: 0.6, y: 1.1, kind: 'shut', side: true }, { x: -0.6, y: 3.1, kind: 'slit', side: true }], top: 'pergola', beams: 6, scars: 2, balcony: [1.5, 2.75, 2.0], cell: 0.085 });
    // Half a carpet, cut across its pattern; the first of the two letterboxes.
    const stripes = [0xa83a2c, 0xe3c08c, 0x46548c, 0xe3c08c, 0xa83a2c];
    b.at([0.2, 0.03, 1.1], 0, () => { for (let k = 0; k < 5; k++) b.at([-0.5 + k * 0.25, 0, 0], 0, () => b.box(0.24, 0.03, 1.5 - 0.06 * (k % 2), { color: stripes[k], kind: 'cloth', ghost: true })); });
    b.at([1.15, 1.15, 0.06], 0, () => letterbox(b));
  });
  edge(b, 2, -0.7, 0.0); edge(b, 2, 0.6, 1.9); spill(b, 2, 0.4, 1.8, 3); spill(b, 2, 1.25, 2.0, 2.4); bush(b, onTerrace(2, 0.6, 0.4), 0.7, 4, 0.25);
  // The cellar, on the lowest ledge: the same doors, the other half.
  at(b, 7, -0.1, 0.2, 0.3, () => {
    home(b, { w: 4.4, h: 2.7, d: 3.4, color: 0xdba88c, eyes: [{ x: 0.2, y: 0, w: 1.0, h: 2.0, kind: 'door', color: TONE.indigo }, { x: -1.4, y: 0.95, kind: 'shut', lit: 1 }, { x: 0.3, y: 1.0, kind: 'slit', side: true, lit: 1 }], top: 'garden', cell: 0.1 });
    const stripes = [0xa83a2c, 0xe3c08c, 0x46548c, 0xe3c08c, 0xa83a2c]; b.at([0.2, 0.03, 1.1], 0, () => { for (let k = 0; k < 5; k++) b.at([-0.5 + k * 0.25, 0, 0], 0, () => b.box(0.24, 0.03, 1.5 - 0.06 * (k % 2), { color: stripes[k], kind: 'cloth', ghost: true })); });
    b.at([1.15, 1.15, 0.06], 0, () => letterbox(b)); b.at([-0.6, 2.4, 0.05], 0, () => { timber(b, [0, 0, 0], [0, 0.04, 0.5], 0.07, 0.07, IRON); b.at([0, 0, 0.5], 0, () => lantern(b, 0.2, 1.1, 1.4, 8)); });
    b.at([-1.5, 0, 0.7], 0, () => barrel(b)); b.at([-2.3, 0, 0.6], 1, () => barrel(b, 0.3, 0.7));
  });
}
function letterbox(b: Builder): void { b.box(0.34, 0.28, 0.16, { color: 0xc8402e, kind: 'metal', wear: 0.2, ghost: true }); b.at([0, 0.17, 0.085], 0, () => b.box(0.22, 0.03, 0.01, { color: 0x2c1c18, kind: 'plain', ghost: true })); }
/** La poste à palan: a red cabin at the end of two beams, forty metres of rope, a postman who has taken root. Its front at z = 0 toward the void. */
export function post(b: Builder): void {
  const red: Look = { color: TONE.red, kind: 'metal', wear: 0.28 }, w = 2.7, d = 2.5, h = 2.5;
  for (const x of [-0.95, 0.95]) { timber(b, [x, -0.2, -4.6], [x, -0.2, 1.3], 0.26, 0.3, DARK); b.at([0, -0.35, -2.9], 0, () => strut(b, x, 2.6, 2.7, 0.22)); }
  b.at([0, 0, -0.95], 0, () => decking(b, w + 0.9, d + 1.4));
  railing(b, [[-w / 2 - 0.35, 0, -2.6], [-w / 2 - 0.35, 0, 0.9], [w / 2 + 0.35, 0, 0.9], [w / 2 + 0.35, 0, -2.6]], 0.85, 0.3);
  // Sheets of iron on a frame, each one a little out of true.
  for (const [x, z, turn, wide] of [[0, -d, Math.PI, w], [-w / 2, -d / 2, -Math.PI / 2, d], [w / 2, -d / 2, Math.PI / 2, d], [0, 0, 0, w]] as const) b.at([x, 0, z], turn, () => { const n = 4, front = turn === 0; for (let k = 0; k < n; k++) { const sx = (-0.5 + (k + 0.5) / n) * wide, window = front && (k === 1 || k === 2); b.at([sx, 0, 0], b.between(-0.03, 0.03), () => { b.box(wide / n - 0.015, window ? 0.95 : h, 0.05, { ...red, color: tinted(b, TONE.red, 0.08) }); if (window) b.at([0, 1.95, 0], 0, () => b.box(wide / n - 0.015, h - 1.95, 0.05, { ...red, color: tinted(b, TONE.red, 0.08) })); }); } for (const y of [0.05, 1.25, h - 0.08]) if (!(front && y === 1.25)) b.at([0, y, 0.03], 0, () => b.box(wide + 0.06, 0.09, 0.05, { ...red, color: 0x7d2a22 })); });
  b.at([0, 0.93, 0.12], 0, () => { b.box(1.6, 0.07, 0.5, WOOD); b.at([-0.45, 0.07, 0], 0.2, () => parcel(b, 0.3, 0.2, 0.24)); b.at([0.4, 0.07, 0.02], -0.2, () => parcel(b, 0.24, 0.15, 0.2)); });
  b.at([0, h + 0.55, -d / 2], 0, () => copper(b, w + 0.8, d / 2 + 0.6, 0.62, { corbels: false, rafters: 4 })); b.at([0, h + 0.55, -d / 2], Math.PI, () => copper(b, w + 0.8, d / 2 + 0.5, 0.62, { corbels: false, rafters: 4 }));
  b.at([0, 2.3, -0.9], 0, () => lantern(b, 0.25, 1, 1.5, 7));
  // Roots of the postman, through the floor.
  for (let k = 0; k < 6; k++) { const a = k * 1.1, x = Math.cos(a) * 0.3; b.tube([[x * 0.3, 0.1, -0.9], [x, -0.3, -0.9 + Math.sin(a) * 0.3], [x * 1.6, -1.1, -0.9 + Math.sin(a) * 0.5], [x * 1.3, -1.9 - (k % 3) * 0.5, -0.9 + Math.sin(a) * 0.4]], (t) => 0.055 * (1 - 0.85 * t), 6, { color: 0xb58a5c, kind: 'wood', ghost: true }); }
  // The hoist, and the bag that goes down.
  b.at([w / 2 + 0.2, h + 0.2, -0.2], 0, () => gibbet(b, 2.6, { chain: 0.4, r: 0.32, tall: 1.4 }));
  rope(b, [0.3, h + 0.35, 1.3], [0.3, -POST.rope, 1.3], 0, 0.03); timber(b, [0.3, h + 0.35, -0.6], [0.3, h + 0.42, 1.55], 0.13, 0.15, DARK);
  b.at([0.3, -9, 1.3], 0, () => { basket(b, 0.42, 0.5, () => { for (let k = 0; k < 4; k++) b.at([-0.12 + k * 0.08, 0.1, 0.03 * k], k, () => parcel(b, 0.24, 0.18, 0.2)); }); });
}
/** La roue à seaux: nine metres, stopped; its buckets are planted. Seen along +z, its axle at the origin. */
export function wheel(b: Builder): void {
  const R = 4.5, look: Look = { color: 0x5f3d2a, kind: 'wood', wear: 0.2 }, n = 14;
  for (const z of [-0.75, 0.75]) {
    for (const r of [R, R * 0.62]) for (let k = 0; k < n * 2; k++) { const a = (k / (n * 2)) * Math.PI * 2, c = ((k + 1) / (n * 2)) * Math.PI * 2; timber(b, [Math.cos(a) * r, Math.sin(a) * r, z], [Math.cos(c) * r, Math.sin(c) * r, z], 0.16, r === R ? 0.36 : 0.2, { ...look, color: tinted(b, look.color, 0.1), ghost: r !== R }); }
    for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * Math.PI * 2; timber(b, [Math.cos(a) * 0.4, Math.sin(a) * 0.4, z], [Math.cos(a) * (R + 0.1), Math.sin(a) * (R + 0.1), z], 0.13, 0.17, { ...look, color: tinted(b, look.color, 0.1), ghost: true }); }
  }
  b.at([0, 0, -1.7], 0, () => b.clay(cylinder(0.42, 3.4, 0.05), look, { cell: 0.09 }), Math.PI / 2);
  for (const z of [-0.95, 0.8]) b.at([0, 0, z], 0, () => b.lathe([[0.4, 0], [0.62, 0], [0.62, 0.16], [0.4, 0.16]], 16, IRON), Math.PI / 2);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2, x = Math.cos(a) * (R + 0.15), y = Math.sin(a) * (R + 0.15);
    // A bucket always hangs right side up: it turns on its pin.
    b.at([x, y - 0.35, 0], 0, () => { b.box(0.7, 0.55, 1.25, { ...look, color: tinted(b, 0x7a5233, 0.1) }); if (k % 3 !== 1) foliage(b, [{ at: [0, 0.65, -0.3], r: 0.34 }, { at: [0.05, 0.62, 0.3], r: 0.36 }], { low: 0x55782c, high: 0xa3bf45, leaf: 0.2, thick: 0.9, flower: k % 2 ? 0.35 : 0, tints: [0xd8379a, 0xf0cf5a, 0xe58a2e] }); });
  }
}
/** What holds the wheel, what brings the water, the spout that has poured beside it since. */
export function wheelhouse(b: Builder): void {
  const [x, y, z] = WHEEL.at, wet: Look = { color: 0xc98f72, kind: 'stone', wear: 0.2 };
  b.at([x, y, z], WHEEL.yaw, () => {
    for (const side of [-1.55]) b.clay(fuse(0.15, box(1.5, 14.2, 0.75, 0.1).at(0, -14.2, side), box(2.2, 6, 0.95, 0.12).at(0, -14.2, side), box(1.85, 0.5, 0.95, 0.08).at(0, -5.2, side)).uneven(0.06, 0.5, 3), { color: tinted(b, 0xd9a888, 0.05), wear: 0.25 }, { cell: 0.13 });
    // In front, a trestle: one still sees the wheel.
    for (const s of [-1, 1]) timber(b, [s * 3.6, -13.8, 2.6], [s * 0.15, 0.3, 1.35], 0.34, 0.36, DARK); timber(b, [-2.4, -8.6, 2.2], [2.4, -8.6, 2.2], 0.2, 0.24, DARK); timber(b, [-0.8, -0.1, 1.4], [0.8, -0.1, 1.4], 0.36, 0.4, DARK);
    // The spout: a box of wood on trestles, its mouth over the wheel, a hand's breadth too short.
    for (let k = 0; k < 3; k++) timber(b, [6.6, 5.5, -0.45 + k * 0.45], [1.7, 5.1, -0.45 + k * 0.45], 0.44, 0.1, { ...WOOD, color: 0x6d4a34 }); for (const s of [-0.7, 0.7]) timber(b, [6.6, 5.75, s], [1.7, 5.35, s], 0.1, 0.5, { ...WOOD, color: 0x7a5233 });
    b.at([4.15, 5.42, 0], 0, () => b.box(4.9, 0.05, 1.2, { color: 0x86c4cc, kind: 'water', ghost: true }), 0, 0.082);
    for (const px of [6.2, 4.4]) for (const s of [-0.6, 0.6]) { timber(b, [px, -13.8, s * 2.2], [px, 5.4, s], 0.2, 0.2, DARK); for (const y of [-9.5, -5, -0.5]) timber(b, [px, y, -1.6 + 0.07 * (y + 9.5)], [px, y + 3.4, 1.4 - 0.07 * (y + 9.5)], 0.1, 0.12, { ...DARK, ghost: true }); }
  });
  const pool = onTerrace(5, -0.4, 0.8);
  b.at(pool, 0.4, () => { adobe(b, { look: { color: 0xe0b392, wear: 0.2 }, cell: 0.1, bodies: [{ w: 3.4, h: 0.85, d: 2.6, at: [0, 0, 0], round: 0.3, parapet: [0.6, 0.3] }] }); b.at([0, 0.6, 0], 0, () => b.box(2.9, 0.04, 2.1, { color: 0x6fb8bc, kind: 'water', ghost: true })); });
  at(b, 5, 0.6, 0.1, 0.45, () => home(b, { w: 4, h: 3, d: 3.4, color: 0xe6b496, eyes: [{ x: -0.9, y: 0, kind: 'door' }, { x: 0.9, y: 1, kind: 'shut', color: TONE.green }, { x: 0, y: 1.1, kind: 'slit', side: true }], top: 'lean', scars: 2 }));
  at(b, 5, 0.0, 0.5, 0.25, () => home(b, { w: 3.2, h: 4.2, d: 3, color: 0xefd0ae, eyes: [{ x: 0.5, y: 0, kind: 'door', color: TONE.indigo }, { x: -0.6, y: 2.7, kind: 'shut' }, { x: 0, y: 2.8, kind: 'slit', side: true }], top: 'garden', beams: 4 }));
  edge(b, 5, 0.9, 2.6); edge(b, 5, -0.6, 0.1); spill(b, 5, 1.9, 1.6, 2.2);
  for (const [u, v] of [[-0.1, 0.85], [-0.62, 0.72]]) at(b, 5, u, v, u, () => stone(b, 0.6, 0.4, 0.5, wet));
}
/** The round terrace and its parasol tree; the ledge over it. */
export function round(b: Builder): void {
  at(b, 4, 0.5, 0.5, 0.4, () => home(b, { w: 4.6, h: 2.9, d: 3.4, color: 0xf0d2ae, eyes: [{ x: -1.2, y: 0, kind: 'door', color: TONE.green }, { x: 0.9, y: 1.0, kind: 'shut' }, { x: 0.2, y: 1.1, kind: 'slit', side: true }], top: 'line', shade: [-1.2, 1.5, 2.55] }));
  at(b, 4, -0.02, 0.58, 0.2, () => home(b, { w: 3, h: 3.6, d: 3, color: TONE.lime, eyes: [{ x: 0.4, y: 0, kind: 'door' }, { x: -0.5, y: 2.2, kind: 'shut' }, { x: 0, y: 2.2, kind: 'slit', side: true }], top: 'garden', beams: 3 }));
  edge(b, 4, -0.2, 2.3); spill(b, 4, 0.9, 2.2, 3); bush(b, onTerrace(4, 0.62, 0.35), 0.7, 4, 0.2);
  const [tx, ty, tz] = onTerrace(6, -0.15, 0.5);
  b.tube([[tx - 0.3, ty - 0.2, tz], [tx - 0.15, ty + 1.3, tz + 0.1], [tx + 0.3, ty + 2.5, tz], [tx + 0.2, ty + 3.6, tz]], (t) => 0.24 * (1 - 0.55 * t), 9, { color: 0x7a5238, kind: 'wood', wear: 0.2 });
  for (let k = 0; k < 6; k++) { const a = k * 1.05; b.tube([[tx + 0.2, ty + 3.2, tz], [tx + 0.2 + Math.cos(a) * 1.1, ty + 3.9, tz + Math.sin(a) * 1.1], [tx + 0.2 + Math.cos(a) * 1.9, ty + 4.2, tz + Math.sin(a) * 1.9]], (t) => 0.09 * (1 - 0.6 * t), 6, { color: 0x7a5238, kind: 'wood', ghost: true }); }
  foliage(b, Array.from({ length: 17 }, (_, k) => { const a = k * 2.4, r = 2.5 * Math.sqrt((k + 0.5) / 17); return { at: [tx + 0.2 + Math.cos(a) * r, ty + 4.45 - 0.09 * r * r + b.between(-0.1, 0.1), tz + Math.sin(a) * r] as P3, r: b.between(0.6, 0.8) }; }), { low: 0x55782c, high: 0xa3bf45, leaf: 0.26, thick: 0.75 });
  // Around it a bench; a balustrade along the void.
  for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; b.at([tx + Math.cos(a) * 1.15, ty, tz + Math.sin(a) * 1.15], -a + Math.PI / 2, () => stone(b, 0.76, 0.42, 0.42, { color: tinted(b, 0xe2c4a0, 0.06), kind: 'stone', wear: 0.15 })); }
  edge(b, 6, -0.6, 3.0, 0); spill(b, 6, 1.2, 1.8, 2.6);
  for (const [u, v] of [[0.8, 0.25], [0.0, 0.8]]) at(b, 6, u, v, u, () => pot(b, 0.3, 0.52, 0x9a6a48, 'agave'));
  at(b, 6, -0.5, 0.42, 0.25, () => home(b, { w: 3, h: 2.6, d: 2.6, color: 0xe8b898, eyes: [{ x: 0, y: 0, kind: 'door', color: TONE.indigo, }, { x: 0, y: 1, kind: 'slit', side: true, lit: 1 }], top: 'garden' }));
}
/** The stairs of the Rive du Matin, from the lowest ledge to the highest; the pipe that climbs with them. */
export function stairways(b: Builder): void {
  for (const [from, to, wide, side] of CLIMBS) climb(b, from, to, wide, side);
  // Between them a landing, and the door of the glasshouse.
  b.at([-52.9, 24.86, -38.3], 0.2, () => { decking(b, 3.9, 4.8, { joists: 3 }); railing(b, [[-1.8, 0, 0.6], [-1.8, 0, 2.3], [-0.9, 0, 2.3]], 0.9, 0.34, { solid: true }); for (const x of [-1.5, 0.2, 1.6]) b.at([0, -0.2, -2.4], 0, () => strut(b, x, 3.2, 4.4, 0.24)); timber(b, [1.75, 0, 0.2], [1.75, 2.4, 0.2], 0.13, 0.13, DARK); b.at([1.75, 2.3, 0.45], 0, () => lantern(b, 0.2, 1.1, 1.6, 9)); });
  catwalk(b, CATWALK_2[0], CATWALK_2[1], 1.2, 1.1);
  // Water that comes from the bridge: along the wall, over the houses, down to the spout.
  main(b, [[-30, 13, -46], [-30, 8.4, -42.4], [-29.4, 8.4, -40], [-28.4, 4.8, -39.4], [-28.4, 4.7, -31], [-25.2, 4.6, -30.4], [-25.2, -4.2, -29.4], [-26.4, -4.7, -15.6]], 0.36, { every: 2.4 }); b.at([-25.2, 0.4, -29.1], 0.4, () => valve(b, 0.6, 0.35));
  for (const [x, y, z] of [[-42.4, 1.6, -21.6], [-41.6, -13.6, -16.8], [-46.4, -18.4, -11.4], [-52, 10.5, -21.8], [-50.5, -7.4, -15]] as P3[]) b.at([x, y, z], 0.6, () => { timber(b, [0, 0, 0], [0, 2.3, 0], 0.13, 0.13, DARK); timber(b, [0, 2.2, 0], [0, 2.25, 0.5], 0.08, 0.09, IRON); b.at([0, 2.18, 0.45], 0, () => lantern(b, 0.15, 1.1, 1.4, 9)); });
}
export const NEIGHBOURS: { at: P3; yaw: number; folk: Dweller }[] = [
  [2, 0.05, 0.35, 0.6, { who: 'leek', act: 'watch', size: 1.05 }], [1, 0.1, 0.65, 0.8, { who: 'beet', act: 'carry', holds: 'loaf' }], [3, 0.35, 0.65, 0.4, { who: 'pumpkin', act: 'wave', size: 0.95 }], [5, 0.4, 0.45, 0.6, { who: 'mushroom', act: 'water', holds: 'watering' }],
  [6, -0.01, 0.5, 0.8, { who: 'garlic', act: 'sit' }], [6, 0.55, 0.55, 0.5, { who: 'onion', act: 'talk' }], [7, 0.1, 0.6, 0.5, { who: 'beet', act: 'stand' }], [4, 0.25, 0.78, 0.7, { who: 'leek', act: 'sweep', holds: 'broom', size: 0.95 }], [0, 0.4, 0.3, 0.5, { who: 'tomato', act: 'watch', size: 0.95 }],
].map(([k, u, v, yaw, folk]) => ({ at: onTerrace(k as number, u as number, v as number), yaw: yaw as number, folk: { ...(folk as Dweller), at: [0, 0, 0] as P3 } }));
