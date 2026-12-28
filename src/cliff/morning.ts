import { adobe, stone, tinted } from '../architecture/clay/masonry';
import { box, cylinder, fuse } from '../architecture/clay/sdf';
import type { Builder, Look, P3 } from '../architecture/mesh';
import { basket, foliage, lantern, main, parcel, pot, valve } from '../quarter/fittings';
import type { Dweller } from '../quarter/house';
import { catwalk } from './corniche';
import { home, lowWall } from './homes';
import { barrel, copper, DARK, decking, flight, gibbet, IRON, railing, rope, STRAP, strut, timber, TONE, tresses, WOOD } from './kit';
import { CATWALK_2, CLIMBS, onTerrace, onWay, POST, SPOUT, TERRACES, WHEEL } from './plan';

/** Stairs from a place to a higher one, in the frame of the town. */
const climb = (b: Builder, [ax, ay, az]: P3, [cx, cy, cz]: P3, wide = 1.4, side: -1 | 0 | 1 = 0, down = 1.2, under = down): void => b.at([ax, ay, az], Math.atan2(-(cx - ax), -(cz - az)), () => flight(b, cy - ay, Math.hypot(cx - ax, cz - az), wide, { side, down, under }));
/** A place of a terrace: along its two axes, −1 to 1, and which way it looks. */
const at = (b: Builder, k: number, u: number, v: number, yaw: number, draw: () => void): void => b.at(onTerrace(k, u, v), yaw, draw);
/** The wall along the edge of a terrace, from an angle to another (0: +x, π/2: toward the void). */
const edge = (b: Builder, k: number, from: number, to: number, gaps = 0.12): void => {
  let run: P3[] = [];
  const close = (): void => { if (run.length > 1) lowWall(b, run, { gaps, deep: 0.95 }); run = []; };
  for (let i = 0; i <= 24; i++) { const a = from + ((to - from) * i) / 24, c = Math.cos(a), s = Math.sin(a), r = 0.94 / (Math.abs(c) ** 3.4 + Math.abs(s) ** 3.4) ** (1 / 3.4), at = onTerrace(k, c * r, s * r); if (onWay(at, 2)) close(); else run.push(at); }
  close();
  // The ends of the beams that hold the edge.
  for (let a = from + 0.1; a < to; a += 0.24) { const c = Math.cos(a), s = Math.sin(a), r = 0.94 / (Math.abs(c) ** 3.4 + Math.abs(s) ** 3.4) ** (1 / 3.4), p = onTerrace(k, c * r * 0.93, s * r * 0.93, -0.42), q = onTerrace(k, c * r * 1.05, s * r * 1.05, -0.45); if (!onWay([p[0], p[1] + 0.42, p[2]], 2.4)) timber(b, p, q, 0.17, 0.19, { ...DARK, ghost: true }); }
};
/** Green that falls over the edge of a terrace. */
const spill = (b: Builder, k: number, a: number, w: number, long: number): void => { const c = Math.cos(a), s = Math.sin(a), r = 0.99 / (Math.abs(c) ** 3.4 + Math.abs(s) ** 3.4) ** (1 / 3.4), p = onTerrace(k, c * r, s * r); b.at([p[0], p[1] + 0.12, p[2]], Math.PI / 2 - a + (TERRACES[k].turn ?? 0), () => tresses(b, w, long, { thick: 0.8 })); };
const bush = (b: Builder, [x, y, z]: P3, r: number, n = 4, flower = 0.1): void => {
  const clumps = Array.from({ length: n }, () => ({ at: [x + b.between(-1, 1) * r, y + b.between(0.35, 0.85) * r, z + b.between(-1, 1) * r] as P3, r: r * b.between(0.55, 0.8) }));
  // Wood below, shade inside, small leaves around.
  for (const { at: [cx, cy, cz], r: own } of clumps) { b.tube([[x, y - 0.1, z], [(x + cx) / 2, y + 0.25 * r, (z + cz) / 2], [cx, cy, cz]], (t) => 0.05 * (1 - 0.6 * t), 5, { color: 0x6d5138, kind: 'wood', ghost: true }); b.at([cx, cy - own * 0.5, cz], cx, () => b.lathe([[0, 0], [own * 0.5, own * 0.12], [own * 0.68, own * 0.5], [own * 0.45, own * 0.95], [0, own * 1.1]], 8, { color: 0x35502a, kind: 'plain', ghost: true })); }
  foliage(b, clumps, { low: 0x4a6e2c, high: 0x98b43e, leaf: 0.135, thick: 1.5, flower, tints: [0xd8379a, 0xe25aa8, 0xc42a68] });
};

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
  const R = 4.5, look: Look = { color: 0x9c6a42, kind: 'wood', wear: 0.2 }, n = 10;
  for (const z of [-0.72, 0.72]) {
    for (const [r, tall, thick] of [[R, 0.62, 0.24], [R * 0.44, 0.34, 0.2]]) for (let k = 0; k < n * 2; k++) { const a = (k / (n * 2)) * Math.PI * 2, c = ((k + 1) / (n * 2)) * Math.PI * 2; timber(b, [Math.cos(a) * r, Math.sin(a) * r, z], [Math.cos(c) * r, Math.sin(c) * r, z], thick, tall, { ...look, color: tinted(b, look.color, 0.1), ghost: r !== R }); }
    for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * Math.PI * 2; timber(b, [Math.cos(a) * 0.4, Math.sin(a) * 0.4, z], [Math.cos(a) * (R + 0.1), Math.sin(a) * (R + 0.1), z], 0.24, 0.3, { ...look, color: tinted(b, 0x8a5836, 0.1), ghost: true }); }
  }
  b.at([0, 0, -1.7], 0, () => b.clay(cylinder(0.42, 3.4, 0.05), look, { cell: 0.09 }), Math.PI / 2);
  for (const z of [-0.95, 0.8]) b.at([0, 0, z], 0, () => b.lathe([[0.4, 0], [0.62, 0], [0.62, 0.16], [0.4, 0.16]], 16, IRON), Math.PI / 2);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2, x = Math.cos(a) * (R + 0.15), y = Math.sin(a) * (R + 0.15);
    // A bucket always hangs right side up: it turns on its pin.
    b.at([x, y - 0.35, 0], 0, () => { b.box(0.95, 0.66, 1.3, { ...look, color: tinted(b, 0xb07c4a, 0.1) }); if (k % 3 !== 1) foliage(b, [{ at: [0, 0.65, -0.3], r: 0.34 }, { at: [0.05, 0.62, 0.3], r: 0.36 }], { low: 0x55782c, high: 0xa3bf45, leaf: 0.14, thick: 1.4, flower: k % 2 ? 0.25 : 0, tints: [0xd8379a, 0xe25aa8, 0xf0cf5a] }); });
  }
}
/** What holds the wheel, what brings the water, the spout that has poured beside it since. */
export function wheelhouse(b: Builder): void {
  const [x, y, z] = WHEEL.at, wet: Look = { color: 0xc98f72, kind: 'stone', wear: 0.2 };
  b.at([x, y, z], WHEEL.yaw, () => {
    // Nothing stands in front of it: its axle comes out of a pier built against the rock, held by two brackets.
    b.clay(fuse(0.15, box(2.3, 7.4, 2.6, 0.16).at(0, -5.4, -3), box(2.9, 0.6, 3, 0.12).at(0, 1.6, -3.1), box(3.1, 3.4, 3.1, 0.2).at(0, -8.6, -3.3)).uneven(0.07, 0.5, 3), { color: tinted(b, 0xd9a888, 0.05), wear: 0.25 }, { cell: 0.13 });
    for (const s of [-1, 1]) { timber(b, [s * 3.4, 0.2, -5.2], [s * 0.7, -0.1, -1.55], 0.32, 0.36, DARK); timber(b, [s * 1.5, -6.2, -3], [s * 1.25, -0.5, -1.7], 0.28, 0.32, DARK); }
    timber(b, [-1.6, -0.3, -1.6], [1.6, -0.3, -1.6], 0.36, 0.42, DARK); b.at([0, 0, -1.6], 0, () => b.box(1, 0.9, 0.2, IRON));
  });
  // The channel of wood that comes along the rock: its mouth stops a hand's breadth beside the buckets.
  const from: P3 = [-24.9, -3, -28.6], [mx, my, mz] = SPOUT, turn = Math.atan2(mx - from[0], mz - from[2]), long = Math.hypot(mx - from[0], mz - from[2]) + 0.3, tilt = Math.atan2(from[1] - 0.3 - my, long);
  b.at(from, turn, () => {
    for (const s of [-0.4, 0, 0.4]) timber(b, [s, -0.32, -0.6], [s, -0.32, long], 0.42, 0.1, { ...WOOD, color: 0x6d4a34 });
    for (const s of [-0.62, 0.62]) timber(b, [s, -0.1, -0.6], [s, -0.1, long], 0.1, 0.52, { ...WOOD, color: 0x7a5233 });
    b.at([0, -0.14, long / 2 - 0.2], Math.PI / 2, () => b.box(long + 0.8, 0.05, 1.14, { color: 0x8fd0d4, kind: 'water', ghost: true }));
    for (const s of [1.2, 4.2, 7.2]) { timber(b, [-1.5, -0.46, s], [0.95, -0.46, s], 0.18, 0.2, DARK); timber(b, [-2.2, -2.6, s], [0.6, -0.55, s], 0.18, 0.2, DARK); for (const e of [-0.78, 0.78]) timber(b, [e, -0.55, s], [e, 0.42, s], 0.12, 0.14, { ...DARK, ghost: true }); }
  }, tilt);
  const pool = onTerrace(5, -0.62, 0.48);
  b.at(pool, 0.4, () => { adobe(b, { look: { color: 0xe0b392, wear: 0.2 }, cell: 0.1, bodies: [{ w: 3.4, h: 0.85, d: 2.6, at: [0, 0, 0], round: 0.3, parapet: [0.6, 0.3] }] }); b.at([0, 0.6, 0], 0, () => b.box(2.9, 0.04, 2.1, { color: 0x6fb8bc, kind: 'water', ghost: true })); });
  at(b, 5, 0.6, 0.1, 0.45, () => home(b, { w: 4, h: 3, d: 3.4, color: 0xe6b496, eyes: [{ x: -0.9, y: 0, kind: 'door' }, { x: 0.9, y: 1, kind: 'shut', color: TONE.green }, { x: 0, y: 1.1, kind: 'slit', side: true }], top: 'lean', scars: 2 }));
  at(b, 5, 0.0, 0.5, 0.25, () => home(b, { w: 3.2, h: 4.2, d: 3, color: 0xefd0ae, eyes: [{ x: 0.5, y: 0, kind: 'door', color: TONE.indigo }, { x: -0.6, y: 2.7, kind: 'shut' }, { x: 0, y: 2.8, kind: 'slit', side: true }], top: 'garden', beams: 4 }));
  edge(b, 5, 0.9, 2.6); edge(b, 5, -0.6, 0.1); spill(b, 5, 1.9, 1.6, 2.2);
  for (const [u, v] of [[-0.42, 0.42], [-0.62, 0.3]]) at(b, 5, u, v, u, () => stone(b, 0.6, 0.4, 0.5, wet));
}
/** The round terrace and its parasol tree; the ledge over it. */
export function round(b: Builder): void {
  at(b, 4, 0.5, 0.5, 0.4, () => home(b, { w: 4.6, h: 2.9, d: 3.4, color: 0xf0d2ae, eyes: [{ x: -1.2, y: 0, kind: 'door', color: TONE.green }, { x: 0.9, y: 1.0, kind: 'shut' }, { x: 0.2, y: 1.1, kind: 'slit', side: true }], top: 'line', shade: [-1.2, 1.5, 2.55] }));
  at(b, 4, -0.02, 0.58, 0.2, () => home(b, { w: 3, h: 3.6, d: 3, color: TONE.lime, eyes: [{ x: 0.4, y: 0, kind: 'door' }, { x: -0.5, y: 2.2, kind: 'shut' }, { x: 0, y: 2.2, kind: 'slit', side: true }], top: 'garden', beams: 3 }));
  edge(b, 4, -0.2, 2.3); spill(b, 4, 0.9, 2.2, 3); bush(b, onTerrace(4, 0.62, 0.35), 0.7, 4, 0.2);
  const [tx, ty, tz] = onTerrace(6, -0.15, 0.5);
  b.tube([[tx - 0.3, ty - 0.2, tz], [tx - 0.15, ty + 1.3, tz + 0.1], [tx + 0.3, ty + 2.5, tz], [tx + 0.2, ty + 3.6, tz]], (t) => 0.24 * (1 - 0.55 * t), 9, { color: 0x7a5238, kind: 'wood', wear: 0.2 });
  for (let k = 0; k < 6; k++) { const a = k * 1.05; b.tube([[tx + 0.2, ty + 3.2, tz], [tx + 0.2 + Math.cos(a) * 1.1, ty + 3.9, tz + Math.sin(a) * 1.1], [tx + 0.2 + Math.cos(a) * 1.9, ty + 4.2, tz + Math.sin(a) * 1.9]], (t) => 0.09 * (1 - 0.6 * t), 6, { color: 0x7a5238, kind: 'wood', ghost: true }); }
  foliage(b, Array.from({ length: 17 }, (_, k) => { const a = k * 2.4, r = 2.5 * Math.sqrt((k + 0.5) / 17); return { at: [tx + 0.2 + Math.cos(a) * r, ty + 4.45 - 0.09 * r * r + b.between(-0.1, 0.1), tz + Math.sin(a) * r] as P3, r: b.between(0.6, 0.8) }; }), { low: 0x55782c, high: 0xa3bf45, leaf: 0.17, thick: 1.4 });
  // Around it a bench; a balustrade along the void.
  for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; b.at([tx + Math.cos(a) * 1.15, ty, tz + Math.sin(a) * 1.15], -a + Math.PI / 2, () => stone(b, 0.76, 0.42, 0.42, { color: tinted(b, 0xe2c4a0, 0.06), kind: 'stone', wear: 0.15 })); }
  edge(b, 6, -0.6, 3.0, 0); spill(b, 6, 1.2, 1.8, 2.6);
  // Whoever comes down running is stopped before the void.
  lowWall(b, [[-50.3, -18.4, -9.75], [-48.2, -18.4, -9.2], [-46.4, -18.4, -9.05], [-45.1, -18.4, -9.45]], { h: 0.66, gaps: 0, deep: 0.8 });
  for (const [u, v] of [[0.8, 0.25], [0.0, 0.8]]) at(b, 6, u, v, u, () => pot(b, 0.3, 0.52, 0x9a6a48, 'agave'));
  at(b, 6, -0.5, 0.42, 0.25, () => home(b, { w: 3, h: 2.6, d: 2.6, color: 0xe8b898, eyes: [{ x: 0, y: 0, kind: 'door', color: TONE.indigo, }, { x: 0, y: 1, kind: 'slit', side: true, lit: 1 }], top: 'garden' }));
}
/** The stairs of the Rive du Matin, from the lowest ledge to the highest; the pipe that climbs with them. */
export function stairways(b: Builder): void {
  for (const [from, to, wide, side, down, under] of CLIMBS) climb(b, from, to, wide, side, down, under);
  // Between them a landing, and the door of the glasshouse.
  b.at([-52.9, 24.86, -38.3], 0.2, () => { decking(b, 3.9, 4.8, { joists: 3 }); railing(b, [[-1.8, 0, 0.6], [-1.8, 0, 2.3], [-0.9, 0, 2.3]], 0.9, 0.34, { solid: true }); for (const x of [-1.5, 0.2, 1.6]) b.at([0, -0.2, -2.4], 0, () => strut(b, x, 3.2, 4.4, 0.24)); timber(b, [1.75, 0, 0.2], [1.75, 2.4, 0.2], 0.13, 0.13, DARK); b.at([1.75, 2.3, 0.45], 0, () => lantern(b, 0.2, 1.1, 1.6, 9)); });
  catwalk(b, CATWALK_2[0], CATWALK_2[1], 1.2, 1.1);
  // Water that comes from the bridge: along the wall, over the houses, down to the spout.
  main(b, [[-23.6, 13, -47], [-23.6, 8.4, -42.6], [-23.2, 1.6, -42], [-23.2, -1.5, -40.6], [-24.4, -1.7, -33], [-24.6, -2.7, -27.6]], 0.36, { every: 2.4 }); b.at([-22.9, 1.2, -41.6], 0, () => valve(b, 0.5, 0.2));
  for (const [x, y, z, turn] of [[-23.6, 10.4, -44.6, 0], [-23.3, 4.6, -42.2, 0], [-23.2, -0.2, -41.3, 0]] as const) b.at([x, y, z], turn, () => b.box(1.2, 0.16, 0.5, STRAP));
  // Where the footbridge lands: two posts that hold its ropes, a lantern, somebody's plant.
  { const [ax, , az] = CATWALK_2[0], [ex, ey, ez] = CATWALK_2[1], turn = Math.atan2(ax - ex, az - ez); b.at([ex, ey, ez], turn, () => { for (const x of [-0.86, 0.86]) { timber(b, [x, -1.4, 0.1], [x, 1.7, 0.1], 0.26, 0.26, DARK); b.at([x, 1.7, 0.1], 0, () => b.box(0.34, 0.08, 0.34, IRON)); for (const y of [0.55, 1.05]) b.at([x, y, 0.1], 0, () => b.box(0.31, 0.12, 0.31, { color: 0x9a7448, kind: 'straw', ghost: true })); } timber(b, [0.86, 1.52, 0.1], [0.86, 1.56, -0.62], 0.09, 0.1, IRON); b.at([0.86, 1.5, -0.55], 0, () => lantern(b, 0.18, 1.1, 1.3, 9)); b.at([-1.5, 0, -0.7], 0, () => pot(b, 0.34, 0.5, 0x9a6a48, 'agave')); }); }
  for (const [x, y, z] of [[-42.4, 1.6, -21.6], [-41.6, -13.6, -16.8], [-46.4, -18.4, -11.4], [-52, 10.5, -21.8], [-50.5, -7.4, -15]] as P3[]) b.at([x, y, z], 0.6, () => { timber(b, [0, 0, 0], [0, 2.3, 0], 0.13, 0.13, DARK); timber(b, [0, 2.2, 0], [0, 2.25, 0.5], 0.08, 0.09, IRON); b.at([0, 2.18, 0.45], 0, () => lantern(b, 0.15, 1.1, 1.4, 9)); });
}
export const NEIGHBOURS: { at: P3; yaw: number; folk: Dweller }[] = [
  [2, 0.05, 0.35, 0.6, { who: 'leek', act: 'watch', size: 1.05 }], [1, 0.1, 0.65, 0.8, { who: 'beet', act: 'carry', holds: 'loaf' }], [3, 0.35, 0.65, 0.4, { who: 'pumpkin', act: 'wave', size: 0.95 }], [5, 0.4, 0.45, 0.6, { who: 'mushroom', act: 'water', holds: 'watering' }],
  [6, -0.01, 0.5, 0.8, { who: 'garlic', act: 'sit' }], [6, 0.55, 0.55, 0.5, { who: 'onion', act: 'talk' }], [7, 0.1, 0.6, 0.5, { who: 'beet', act: 'stand' }], [4, 0.25, 0.78, 0.7, { who: 'leek', act: 'sweep', holds: 'broom', size: 0.95 }], [0, 0.4, 0.3, 0.5, { who: 'tomato', act: 'watch', size: 0.95 }],
].map(([k, u, v, yaw, folk]) => ({ at: onTerrace(k as number, u as number, v as number), yaw: yaw as number, folk: { ...(folk as Dweller), at: [0, 0, 0] as P3 } }));
