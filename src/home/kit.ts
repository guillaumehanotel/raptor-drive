import { box, carve, cylinder, fuse } from '../architecture/clay/sdf';
import { bent, curve, disc, rectangle, type Builder, type P3 } from '../architecture/mesh';
import { HUE, timber } from '../quarter/fittings';
import { chain, rim, TAU, tool, tyre, washing } from '../quarter/parts-a';
import { bench } from '../quarter/parts-b';
import { rope } from '../quarter/parts-C';
import { suitcase } from '../quarter/parts-d';
import { cloth, metal, paint, TONE, wood, zigzag } from './iron';
import { DOOR, HALL } from './plan';

export type PaintId = 'blue' | 'brick' | 'cream' | 'cactus';
export type PieceId = 'rack' | 'lamps' | 'boards' | 'winch' | 'engine' | 'tyres';
export type CharmId = 'lantern' | 'sock' | 'cactus';
export type Pose = [at: P3, yaw?: number, pitch?: number, roll?: number];

const { w: W, wall: T, floor: F } = HALL, LEFT = -W / 2 + T;
/** Four pots on a bench by the door. The first is the colour he found it in. */
export const PAINTS: Record<PaintId, { name: string; color: number; at: P3 }> = {
  blue: { name: 'en bleu d’origine', color: 0x4b7380, at: [-3.1, F + 0.42, -0.72] }, brick: { name: 'en rouge brique', color: 0xa23a26, at: [-2.77, F + 0.42, -0.7] },
  cream: { name: 'en crème', color: 0xd9bf8c, at: [-2.44, F + 0.42, -0.73] }, cactus: { name: 'en vert cactus', color: 0x5c7a3c, at: [-2.11, F + 0.42, -0.7] },
};
/** `on`: on the truck, in its frame (its nose along +z, its left at +x). `rest`: in the house. `stand`: where Pete stands to take it. */
export const PIECES: Record<PieceId, { put: string; take: string; on: Pose | null; rest: Pose; stand: P3; idle?: string }> = {
  rack: { put: 'Monter la galerie', take: 'Démonter la galerie', on: [[0, 2.04, -0.42]], rest: [[LEFT + 0.08, F + 1.72, -1.42], 0, 0, -Math.PI / 2], stand: [LEFT + 0.95, F, -1.3] },
  lamps: { put: 'Monter la rampe de phares', take: 'Démonter la rampe de phares', on: [[0, 2.05, 0.2]], rest: [[LEFT + 0.2, F + 1.36, -2.62], Math.PI / 2], stand: [LEFT + 0.95, F, -2.75] },
  boards: { put: 'Poser les ridelles', take: 'Retirer les ridelles', on: [[0, 1.33, -1.38]], rest: [[-2.35, 2.72, -4.75], 0.05], stand: [-2.35, F, -4.2] },
  winch: { put: 'Monter le treuil', take: 'Démonter le treuil', on: [[0, 0.62, 2.3]], rest: [[LEFT + 0.26, F + 0.52, -2.1], Math.PI / 2], stand: [LEFT + 0.95, F, -2.02] },
  engine: { put: 'Poser le moteur révisé', take: 'Remettre l’ancien moteur', on: [[0, 0, 0]], rest: [[2.65, 2.32, -6.25], 0.3], stand: [2.0, F, -5.7], idle: 'engine-rest' },
  tyres: { put: 'Monter les pneus à sable', take: 'Remettre les pneus de route', on: null, rest: [[3.05, F, -7.75], 0], stand: [2.5, F, -7.4] },
};
export const CHARMS: Record<CharmId, { name: string; at: P3 }> = {
  lantern: { name: 'la petite lanterne', at: [2.05, F + 1.62, -T - 0.1] }, sock: { name: 'la chaussette porte-bonheur', at: [2.37, F + 1.62, -T - 0.1] }, cactus: { name: 'le cactus tricoté', at: [2.69, F + 1.62, -T - 0.1] },
};
/** Where a charm hangs in the cab. */
export const MIRROR: P3 = [0, 1.87, 0.27];

/** What stays there whatever is on the truck: pots, pegs, shadows. */
export function stores(b: Builder): void {
  b.at([-2.6, F, -T - 0.26], 0, () => bench(b, 1.5, 0.42, 0.42));
  for (const [k, { color, at }] of Object.values(PAINTS).entries()) b.at(at, k, () => {
    b.lathe([[0.115, 0], [0.12, 0.01], [0.12, 0.2], [0.126, 0.21], [0.115, 0.215], [0.11, 0.19], [0, 0.19]], 18, metal(0xb7ac96, 0.2)); b.at([0, 0.196, 0], 0, () => b.slabRound(0.108, { color, kind: 'plain', wear: -0.1, ghost: true, front: true }));
    b.sheet((u, v) => { const a = u * TAU, drip = 0.05 + 0.055 * Math.max(0, Math.sin(a * 3 + k * 2)) + 0.04 * Math.max(0, Math.sin(a * 7 + k)); return [Math.sin(a) * 0.1235, 0.206 - v * drip, Math.cos(a) * 0.1235]; }, 40, 2, 0.003, { color, kind: 'plain', wear: 0, ghost: true });
    if (k % 2) { b.tube([[0.03, 0.19, 0.02], [0.1, 0.34, 0.06]], 0.014, 6, wood(0xc79a62)); } b.tube(curve([[-0.12, 0.17, 0], [-0.09, 0.08, 0.12], [0.09, 0.08, 0.12], [0.12, 0.17, 0]], 10), 0.005, 4, { ...metal(TONE.iron), fine: true });
  });
  // The test of each colour on the wall over the pots.
  Object.values(PAINTS).forEach(({ color, at: [x] }, k) => b.at([x, F + 1.12, -T - 0.005], Math.PI, () => b.slab([[-0.12, -0.08 - 0.02 * (k % 2)], [0.09, -0.1], [0.13, 0.03], [0.1, 0.13], [-0.09, 0.11], [-0.13, 0.02]], 0.006, { ...paint(color, 0), bevel: 0.002 })));
  b.at([2.37, F + 1.68, -T], Math.PI, () => { b.slab(rectangle(1.05, 0.12, 0.02), 0.03, wood(0x8a5a3c)); for (const { at: [x] } of Object.values(CHARMS)) b.tube([[2.37 - x, 0, 0.03], [2.37 - x, 0.02, 0.12]], 0.012, 6, metal(HUE.brass)); });
  // Two ropes from the tie hold the side boards out of the way.
  for (const x of [-2.95, -1.75]) rope(b, [x, 3.7, -4.9], [x, 3.3, -4.9], 0, 0.014);
  for (const x of [-2.95, -1.75]) for (const z of [-5.35, -4.25]) rope(b, [x, 3.3, -4.9], [x, 2.74, z], 0, 0.012);
  void DOOR; void timber;
}

export const DRAWN: Record<string, (b: Builder) => void> = {
  /** Pipes over the cab, a case and a roll which stay on it. */
  rack(b) {
    const bar = metal(TONE.iron, 0.2), w = 0.62, z0 = -0.5, z1 = 0.46;
    for (const y of [0.1, 0.27]) b.tube([[-w, y, z0], [w, y, z0], [w, y, z1], [-w, y, z1], [-w, y, z0]].map((p) => p as P3), 0.022, 7, bar);
    for (const x of [-w, 0, w]) for (const z of [z0, z1]) if (x || z > 0) b.tube([[x, 0.0, z], [x, 0.27, z]], 0.02, 7, bar);
    for (let k = 0; k < 6; k++) b.at([0, 0.11, z0 + 0.09 + k * 0.155], 0, () => b.box(w * 2, 0.022, 0.09, wood(0xb98a5c)));
    b.at([-0.22, 0.135, -0.2], 0.1, () => b.at([0, 0, 0], 0, () => suitcase(b, 0.56, 0.4, 0.17, 0x9a5a38), -Math.PI / 2)); b.at([-0.2, 0.3, 0.06], 1.5, () => {});
    b.at([0.36, 0.23, -0.02], 0, () => { b.tube([[0, 0, -0.4], [0, 0, 0.36]], 0.1, 12, cloth(0x8f7a4e)); for (const z of [-0.24, 0.2]) b.tube(Array.from({ length: 15 }, (_, k) => [Math.sin((k / 14) * TAU) * 0.106, Math.cos((k / 14) * TAU) * 0.106, z] as P3), 0.012, 5, cloth(TONE.red), false); });
  },
  /** Four old headlights on a bar, none from the same truck. */
  lamps(b) {
    b.tube([[-0.62, 0.05, 0], [0.62, 0.05, 0]], 0.022, 8, metal(TONE.iron)); for (const x of [-0.5, 0.5]) b.tube([[x, -0.02, -0.02], [x, 0.05, 0]], 0.02, 6, metal(TONE.iron));
    ([[-0.47, 0.105], [-0.16, 0.12], [0.17, 0.115], [0.48, 0.1]] as const).forEach(([x, r], k) => b.at([x, 0.06 + r, 0], 0, () => { b.lathe([[0, -0.13], [r * 0.6, -0.1], [r * 0.98, -0.01], [r * 1.05, 0.02], [r * 0.95, 0.03]], 18, metal([0xc9bda2, 0xb0432e, 0xc9bda2, 0x7fa39a][k], 0.15)); b.lathe([[r * 0.95, 0.018], [r * 0.6, 0.045], [0, 0.055]], 16, { color: 0xffe2a8, kind: 'lamp', glow: 0.9, ghost: true }); }, Math.PI / 2));
  },
  /** Slats round the bed: it holds twice as much. */
  boards(b) {
    const w = 0.735, L = 0.78;
    for (const s of [-1, 1]) { for (const z of [-L + 0.05, -0.1, L - 0.08]) b.at([s * (w + 0.03), -0.1, z], 0, () => b.box(0.05, 0.75, 0.07, wood(0x7a4c2e))); for (let k = 0; k < 3; k++) b.at([s * w, 0.05 + k * 0.205, 0], 0, () => b.box(0.028, 0.165, L * 2, wood([0xc79a62, 0xb0432e, 0xc79a62][k], 0.12))); b.at([s * (w + 0.016), 0.262, -s * L * 0.96], s * Math.PI / 2, () => b.at([0, 0, 0], 0, () => b.slab(zigzag(L * 1.92, 0.14, 9, 0.4), 0.006, { ...paint(TONE.chevron), kind: 'wood' }))); }
    for (let k = 0; k < 3; k++) b.at([0, 0.05 + k * 0.205, -L], 0, () => b.box(w * 2, 0.165, 0.028, wood([0xc79a62, 0xb0432e, 0xc79a62][k], 0.12))); for (const x of [-0.45, 0.45]) b.at([x, -0.08, -L - 0.03], 0, () => b.box(0.07, 0.72, 0.045, wood(0x7a4c2e)));
    for (const s of [-1, 1]) chain(b, [s * w, 0.3, -L - 0.03], [s * 0.48, 0.12, -L - 0.05], 0.03);
  },
  /** A drum of cable between two cheeks, a hook which has pulled worse. */
  winch(b) {
    b.box(0.86, 0.05, 0.24, metal(0x5a4a40)); for (const s of [-1, 1]) b.at([s * 0.3 - 0.02, 0.05, 0], Math.PI / 2, () => b.slab([[-0.12, 0], [0.12, 0], [0.1, 0.22], [-0.1, 0.22]], 0.04, { ...metal(0xb0432e), bevel: 0.01 }));
    b.at([-0.28, 0.16, 0], 0, () => { b.lathe([[0.05, 0], [0.05, 0.56], [0, 0.56]], 12, metal(TONE.steel)); for (let k = 0; k < 11; k++) b.at([0, 0.04 + k * 0.046, 0], 0, () => b.lathe([[0.07, 0], [0.093, 0.023], [0.07, 0.046]], 14, metal(k % 2 ? 0xa39a8c : 0x8f867a, 0.15))); }, 0, -Math.PI / 2);
    b.at([0.34, 0.05, 0], 0, () => b.box(0.16, 0.2, 0.2, { ...metal(0x7fa39a), bevel: 0.03, soft: true })); b.tube([[-0.36, 0.16, 0], [-0.44, 0.16, 0], [-0.44, 0.32, 0.03], [-0.5, 0.32, 0.03]], 0.014, 6, metal(HUE.hand));
    b.tube(curve([[0.02, 0.1, 0.1], [0.03, 0.06, 0.16], [0.03, 0.0, 0.17]], 7), 0.012, 6, metal(0x8f867a)); b.tube(curve([[0.03, 0.01, 0.17], [0.03, -0.05, 0.17], [0.075, -0.1, 0.17], [0.03, -0.145, 0.17], [-0.015, -0.1, 0.17]], 12), (t) => 0.018 - 0.006 * t, 7, metal(HUE.hand));
  },
  /** On the truck, the new engine shows by its two pipes and by its filter through the bonnet. */
  engine(b) {
    for (const s of [-1, 1]) { b.tube(bent([[s * 0.62, 0.62, -0.62], [s * 0.86, 0.72, -0.6], [s * 0.86, 2.3, -0.6], [s * 0.96, 2.46, -0.62]], 0.08), 0.052, 10, metal(0xb0703c, 0.12)); b.tube([[s * 0.86, 1.05, -0.6], [s * 0.86, 1.85, -0.6]], 0.075, 10, metal(0xc9bda2, 0.2)); for (let k = 0; k < 5; k++) b.at([s * 0.93, 1.13 + k * 0.155, -0.6], 0, () => b.box(0.02, 0.06, 0.05, { ...metal(0x4a3a30), fine: true })); }
    b.at([0, 1.36, 1.28], 0, () => { b.lathe([[0.17, 0], [0.18, 0.03], [0.17, 0.05], [0.17, 0.13], [0.19, 0.14], [0.17, 0.17], [0.04, 0.19], [0.03, 0.215], [0, 0.22]], 20, metal(0xb0703c, 0.1)); });
  },
  'engine-rest'(b) {
    b.clay(fuse(0.03, box(0.44, 0.38, 0.66, 0.04).at(0, -0.62, 0), box(0.34, 0.16, 0.6, 0.03).at(0, -0.26, 0), cylinder(0.14, 0.12, 0.02).at(0, -0.5, 0.32, 0, Math.PI / 2), ...[-0.22, 0, 0.22].flatMap((z) => [-1, 1].map((s) => cylinder(0.05, 0.14, 0.01).at(s * 0.2, -0.36, z, 0, 0, -s * 1.1))), box(0.3, 0.16, 0.44, 0.05).at(0, -0.76, 0)), (_, y) => ({ color: y > -0.27 ? 0xb0432e : 0x8a857b, kind: 'metal', wear: 0.2, ghost: true }), { cell: 0.03, error: 0.004, care: 0.5 });
    b.at([0, -0.11, 0], 0, () => b.lathe([[0.15, 0], [0.16, 0.03], [0.15, 0.12], [0.17, 0.13], [0.04, 0.17], [0, 0.18]], 18, metal(0xb0703c, 0.1))); for (const s of [-1, 1]) chain(b, [0, 0.12, 0], [s * 0.18, -0.2, s * 0.22], 0.035);
  },
  tyres(b) {
    b.at([0, 0, 0], 0, () => { tyre(b, 0.46, 0.34); }); b.at([0.03, 0.35, -0.02], 0.7, () => tyre(b, 0.46, 0.34)); b.at([-0.62, 0.44, 0.12], 0.3, () => b.at([0, 0, -0.16], 0, () => { tyre(b, 0.46, 0.34); rim(b, 0.25, 0.34, 0xd9b878); }, Math.PI / 2 - 0.16));
  },
  'charm-lantern'(b) { b.tube([[0, 0, 0], [0, -0.09, 0]], 0.004, 4, cloth(TONE.red)); b.at([0, -0.21, 0], 0, () => { b.lathe([[0.03, 0], [0.038, 0.008], [0.03, 0.018]], 10, metal(HUE.brass)); b.lathe([[0.026, 0.016], [0.036, 0.045], [0.026, 0.08], [0, 0.085]], 10, { color: HUE.light, kind: 'lamp', glow: 1, ghost: true }); b.lathe([[0.034, 0.08], [0.012, 0.11], [0, 0.12]], 10, metal(HUE.brass)); }); },
  'charm-sock'(b) { b.at([0, 0, 0], 0, () => washing(b, 'sock', 0xe6d2ab, TONE.red), 0, 0, 0.52); },
  'charm-cactus'(b) { b.tube([[0, 0, 0], [0, -0.08, 0]], 0.004, 4, cloth(TONE.linen)); b.at([0, -0.24, 0], 0, () => { b.lathe([[0, 0], [0.032, 0.008], [0.042, 0.05], [0.04, 0.11], [0.024, 0.145], [0, 0.15]], 12, cloth(TONE.skin)); for (const s of [-1, 1]) b.tube(curve([[s * 0.036, 0.05, 0], [s * 0.066, 0.055, 0], [s * 0.066, 0.09, 0]], 6), 0.014, 7, cloth(TONE.skin)); b.at([0, 0.14, 0], 0, () => b.lathe([[0.062, 0], [0.066, 0.005], [0.026, 0.012], [0.022, 0.035], [0, 0.036]], 14, cloth(0x9a6a38))); for (const s of [-1, 1]) b.tube(curve([[0, 0.085, 0.04], [s * 0.018, 0.088, 0.041], [s * 0.032, 0.076, 0.034]], 5), 0.005, 5, cloth(0x2f1d14)); }); },
};
void tool; void disc; void carve;
