import { box, carve, fuse, prism, rect, archway } from '../architecture/clay/sdf';
import { type Builder, type P2, type P3 } from '../architecture/mesh';
import { HUE, timber } from '../quarter/fittings';
import { cup, tap } from '../quarter/parts-d';
import { chain, rope, slack } from '../quarter/parts-a';
import { axles, bar, beam, BRASS, canopy, chassis, dented, enamel, fan, fender, headlamp, helm, IRON, lerp, metal, petal, seat, TAU, wood } from './parts';
import { wagon } from './plan';

const { axles: AXLES } = wagon('jug');
const BLUE = 0x4468b8, IVORY = 0xefdcb2;
/** The jug, from its foot up: [radius, height]. Its middle in the frame of the wagon, and how far it leans back. */
const BODY: P2[] = [[0.5, 0], [0.6, 0.02], [0.66, 0.1], [0.83, 0.34], [1.0, 0.68], [1.075, 1.0], [1.06, 1.28], [0.95, 1.58], [0.76, 1.84], [0.56, 2.0], [0.47, 2.1], [0.46, 2.2], [0.53, 2.28], [0.64, 2.33], [0.66, 2.38], [0.62, 2.42], [0.5, 2.4], [0.4, 2.26]];
const FOOT: P3 = [0, 0.98, -0.78], LEAN = -0.075;
const radius = (y: number): number => { for (let k = 0; k + 1 < BODY.length; k++) if (y <= BODY[k + 1][1]) return lerp(BODY[k][0], BODY[k + 1][0], (y - BODY[k][1]) / (BODY[k + 1][1] - BODY[k][1] || 1)); return BODY[BODY.length - 1][0]; };

/** One jar on wheels. It was thrown in one piece, the wagon was built around it, and nobody has ever dared to take it off. */
export function jug(b: Builder, rolling = false): void {
  chassis(b, -2.05, 1.95, 0.8);
  beam(b, AXLES[0], 0.72); beam(b, AXLES[1], 0.74, 1.1);
  b.at(FOOT, 0, () => body(b), LEAN);
  cradle(b); cab(b); rear(b);
  for (const s of [-1, 1]) {
    b.at([s * AXLES[1].x, AXLES[1].r, AXLES[1].z], 0, () => fender(b, 0.68, 0.42, enamel(0xa83a2c, 0.1), 0.06, 0.94));
    b.at([s * 0.82, 0.42, 0.55], 0, () => { b.box(0.34, 0.05, 0.7, wood(0x8a6545, 0.35)); for (const z of [-0.22, 0.22]) b.tube([[0, 0.02, z], [-s * 0.36, 0.34, z]], 0.02, 5, IRON); });
  }
  bar(b, [0, 0.3, -0.75], 2.0, 3.1, 2.35); bar(b, [0, 0.3, 1.25], 1.7, 1.95, 1.7);
  if (!rolling) axles(b, AXLES);
}

function body(b: Builder): void {
  // Glaze that ran: darker under the shoulder, bare clay at the foot.
  b.lathe(BODY.slice(0, 3), b.far ? 18 : 30, { color: 0xb9653f, kind: 'terracotta', wear: 0.1, ghost: true });
  b.lathe(BODY.slice(2), b.far ? 18 : 30, { color: BLUE, kind: 'terracotta', wear: 0.05, ghost: true }, TAU, (_, t) => 0.86 + 0.2 * Math.sin(Math.min(1, t * 1.6) * 2.4));
  const on = (turn: number, y0: number) => (x: number, y: number): P3 => { const h = y0 + y * 0.96, r = radius(h) + 0.013, a = turn + x / Math.max(0.5, r); return [Math.sin(a) * r, h, Math.cos(a) * r]; };
  for (const turn of [Math.PI / 2, -Math.PI / 2, Math.PI]) fan(b, turn === Math.PI ? 0.6 : 0.84, IVORY, on(turn, turn === Math.PI ? 1.0 : 0.72));
  // The old scale of the company, all around: one arch for each quarter it served.
  const arches = 16;
  for (let k = 0; k < arches; k++) { const a0 = (k / arches) * TAU, put = on(a0, 0.2); b.sheet((u, v) => { const q = Math.PI * (1 - u), r = lerp(0.125, 0.165, v); return put(Math.cos(q) * r, Math.sin(q) * r * 1.05); }, b.far ? 4 : 7, 1, 0.003, { color: IVORY, kind: 'plain', wear: 0.3, ghost: true, fine: k % 2 > 0 && b.far }); }
  // Two ropes hold it, and four more in case.
  for (const y of [0.52, 1.5]) { const r = radius(y) + 0.018; b.tube(Array.from({ length: 29 }, (_, k) => { const a = (k / 28) * TAU; return [Math.sin(a) * r, y + 0.012 * Math.sin(a * 5), Math.cos(a) * r] as P3; }), 0.026, 5, { color: 0xc09c64, kind: 'straw', ghost: true }, false); }
  // Crossed between the drawings, never over them.
  for (let k = 0; k < 8; k++) { const a = ((Math.floor(k / 2) + 0.5) / 4) * TAU, twist = k % 2 ? 0.13 : -0.13; b.tube(Array.from({ length: 9 }, (_, n) => { const t = n / 8, y = lerp(0.52, 1.5, t), r = radius(y) + 0.018, q = a + twist * (t * 2 - 1); return [Math.sin(q) * r, y, Math.cos(q) * r] as P3; }), 0.018, 4, { color: 0xc09c64, kind: 'straw', ghost: true }, false); }
  // Leaves of copper in its mouth: it drinks at dawn, while its driver sleeps.
  const petals = 6;
  for (let k = 0; k < petals; k++) {
    const a = (k / petals) * TAU + 0.26, old = k === 4;
    b.at([Math.sin(a) * 0.34, 2.33, Math.cos(a) * 0.34], a, () => petal(b, old ? 0.94 : b.between(1.08, 1.2), 1.0, 0.62, 0.42, old ? 0xc9b49a : 0x86d6be, old ? 0xa88f74 : 0x5fa893), b.between(-0.06, 0.06));
  }
  b.at([0, 2.36, 0], 0, () => b.lathe([[0.44, -0.12], [0.02, -0.06]], 16, { color: 0x3fb8bd, kind: 'water', ghost: true }));
}

/** A ring of oak and four stays: what a cooper would do. */
function cradle(b: Builder): void {
  const [x0, y0, z0] = FOOT;
  b.at([x0, y0 - 0.1, z0], 0, () => b.lathe([[0.5, 0], [0.86, 0], [0.9, 0.05], [0.9, 0.2], [0.84, 0.26], [0.7, 0.26], [0.62, 0.14], [0.5, 0.12]], b.far ? 14 : 24, wood(0x7a4c2e, 0.25)), LEAN);
  b.at([x0, y0 + 0.0, z0], 0, () => b.lathe([[0.905, 0], [0.92, 0.01], [0.92, 0.07], [0.905, 0.08]], b.far ? 14 : 24, IRON), LEAN);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    timber(b, [sx * 0.42, 0.86, z0 + sz * 1.16], [sx * 0.74, 1.62, z0 + sz * 0.66], 0.1, 0.12, wood(0x7a4c2e, 0.25));
    b.tube([[sx * 0.72, 1.56, z0 + sz * 0.7], [sx * 0.7, 2.4, z0 + sz * 0.62 - 0.1]], 0.014, 5, IRON);
  }
}

function cab(b: Builder): void {
  const paint = enamel(0xecd3a0), red = enamel(0xa83a2c, 0.05);
  const door = prism(archway(0.6, 0.98, 0, 0, 0.2), -2, 2, 0.05).at(0, 1.06, 0.98, Math.PI / 2);
  const shell = carve(0.025, fuse(0.07, box(1.42, 1.3, 1.02, 0.14).at(0, 0.88, 0.93), box(0.98, 0.62, 0.95, 0.2).at(0, 0.86, 1.72)), box(1.26, 1.16, 0.88, 0.14).at(0, 0.98, 0.93), door, prism(rect(1.02, 0.46, 0, 0, 0.12), 0, 1).at(0, 1.78, 1.1));
  b.clay(dented(shell, 0.007, 0.6, 7), paint, { cell: 0.06, error: 0.009, care: 0.6, zones: [{ in: box(3, 0.32, 3).at(0, 0.8, 1.2), look: red }, { in: box(3, 0.36, 3).at(0, 0.8, 1.2), look: enamel(HUE.chevron) }, { in: box(1.29, 1.2, 0.92, 0.14).at(0, 0.96, 0.93), look: enamel(0xb98f5e) }] });
  // The roof is a lid: it was one.
  b.clay(dented(fuse(0.02, box(1.62, 0.13, 1.3, 0.06).at(0, 2.14, 0.98), box(1.3, 0.1, 1.0, 0.05).at(0, 2.22, 0.96)), 0.008, 0.4, 2), enamel(0xdfc18c), { cell: 0.08, error: 0.012, care: 0.4 });
  b.at([0, 2.12, 1.6], 0, () => canopy(b, 1.36, 0.4, 0.15, HUE.red, HUE.ivory));
  b.at([0, 1.4, 0.66], 0, () => seat(b, 1.1, 0x8a4a34, 0.5));
  helm(b, [0.3, 1.66, 1.12], 0.17, 0.5);
  // Its face: a grille cut as the old drawing, two lamps wide apart, a beam that has met many walls.
  b.at([0, 0.98, 2.19], 0, () => {
    b.slab(Array.from({ length: 22 }, (_, k): P2 => { const a = (k / 21) * Math.PI; return [Math.cos(a) * 0.3, Math.sin(a) * 0.4]; }), 0.02, metal(0x3b2f2a, 0.2));
    b.tube(Array.from({ length: 17 }, (_, k) => { const a = (k / 16) * Math.PI; return [Math.cos(a) * 0.31, Math.sin(a) * 0.41, 0.02] as P3; }), 0.028, 6, BRASS);
    for (let k = 0; k < 5; k++) { const a = Math.PI * (0.14 + 0.18 * k); b.tube([[Math.cos(a) * 0.06, 0.04 + Math.sin(a) * 0.05, 0.02], [Math.cos(a) * 0.17, Math.sin(a) * 0.23, 0.035], [Math.cos(a) * 0.29, Math.sin(a) * 0.38, 0.02]], (t) => 0.014 + 0.026 * Math.sin(t * Math.PI), 6, BRASS); }
  });
  for (const s of [-1, 1]) {
    b.at([s * 0.58, 1.3, 1.98], s * 0.05, () => headlamp(b, 0.14));
    b.tube([[s * 0.42, 1.12, 1.86], [s * 0.58, 1.18, 1.94], [s * 0.58, 1.3, 1.92]], 0.022, 6, IRON);
    b.at([s * AXLES[0].x, AXLES[0].r, AXLES[0].z], 0, () => fender(b, 0.56, 0.36, red, 0.1, 0.96));
  }
  timber(b, [-0.86, 0.66, 2.24], [0.86, 0.66, 2.24], 0.12, 0.2, wood(0x8a6545, 0.4));
  // The bell of the round: three strokes, and the street comes down with its cans.
  b.at([-0.6, 2.36, 1.42], 0, () => { b.tube([[0, -0.08, 0], [0, 0.16, 0], [0, 0.2, 0.05], [0, 0.17, 0.12]], 0.014, 5, IRON); b.at([0, 0.04, 0.12], 0, () => b.lathe([[0.075, 0], [0.06, 0.03], [0.045, 0.09], [0.02, 0.125], [0, 0.13]], 12, BRASS)); });
}

function rear(b: Builder): void {
  // The great tap, and the bench where one sets a can. It has dripped for so long that something grows there.
  b.at([0, 1.24, FOOT[2] - 0.77], Math.PI, () => tap(b, [0, 0, 0], 2.6, HUE.hand));
  b.at([0, 0.72, -2.12], 0, () => { b.box(1.3, 0.07, 0.5, wood(0x8a6545, 0.35), 0.03); b.at([0, 0.07, 0], 0, () => b.slabRound(0.17, metal(0x3b2f2a, 0.2))); });
  for (const s of [-1, 1]) b.at([s * 0.62, 0.72, -2.3], 0, () => b.at([0, 0, 0], Math.PI, () => headlamp(b, 0.06, 0xd8452e)));
  b.at([0.42, 0.79, -2.2], 0, () => { b.lathe([[0.1, 0], [0.14, 0.22], [0.15, 0.24], [0.125, 0.235], [0.09, 0.05], [0, 0.05]], 14, metal(0xa9a49a, 0.3)); b.tube(slack([-0.14, 0.22, 0], [0.14, 0.22, 0], -0.12, 8), 0.007, 4, IRON); });
  b.at([-0.12, 0.79, -2.18], 0, () => { for (let k = 0; k < 9; k++) b.blade([b.between(-0.04, 0.04), 0, b.between(-0.04, 0.04)], k * 2.4, b.between(0.7, 1.3), b.between(0.14, 0.26), 0.05, 0.7, HUE.leaf, HUE.young, 3); });
  chain(b, [-0.62, 0.72, -1.95], [-0.62, 0.36, -1.98], 0.04);
  // The cups of the regulars, each on its nail.
  for (const s of [-1, 1]) {
    b.tube([[s * 0.93, 1.5, -1.5], [s * 1.0, 1.52, -0.8], [s * 0.93, 1.5, -0.1]], 0.016, 5, IRON);
    const tints = [0xe9dcc0, 0xb9563f, 0x6f8f86, 0xd9a441, 0x8a95a0];
    for (let k = 0; k < 5; k++) { if (s > 0 && k === 3) continue; const z = -1.36 + k * 0.28, x = s * (0.93 + 0.065 * Math.sin(((z + 1.5) / 1.4) * Math.PI)); b.at([x, 1.38 + b.between(-0.02, 0.01), z], b.random() * 6, () => cup(b, 0.045, 0.09, tints[(k + (s > 0 ? 2 : 0)) % 5]), 0, b.between(-0.2, 0.2)); }
  }
  rope(b, [0.5, 1.7, -1.7], [0.62, 0.8, -2.1], 0.1, 0.014);
}
