import { curve, disc, rectangle, type Builder, type Look, type P2, type P3 } from './mesh';
import * as parts from './parts';

const P = parts.PAINT;
/** The people of the towns, standing still. Feet on y = 0, looking along +z, as tall as Pete. */
export type Folk = 'baker' | 'mechanic' | 'potato' | 'leek' | 'onion' | 'carrot';
interface Pose { sits?: boolean; /** What is held out in front. */ gives?: 'parcel' | 'loaf' | 'wrench' }

const oval = (r: number, h: number, from = 0, n = 10): P2[] => Array.from({ length: n + 1 }, (_, k) => { const a = -Math.PI / 2 + (k / n) * Math.PI; return [Math.max(0, Math.cos(a)) * r, from + h / 2 + (Math.sin(a) * h) / 2]; });

function face(b: Builder, y: number, z: number, size = 1, whiskers: number | null = 0x3b2417): void {
  b.at([0, y, z], 0, () => {
    for (const s of [-1, 1]) {
      b.at([s * 0.095 * size, 0, 0], 0, () => b.lathe(oval(0.042 * size, 0.1 * size, -0.05 * size, 6), 8, { color: 0x1d1512, kind: 'glass', ghost: true }));
      b.at([s * 0.1 * size, 0.085 * size, 0.01], 0, () => b.slab(rectangle(0.1 * size, 0.024 * size), 0.03, { color: 0x3b2417, kind: 'plain', ghost: true, bevel: 0.006 }), 0, -s * 0.25);
    }
    if (whiskers !== null) for (const s of [-1, 1]) b.tube(curve([[0, -0.1 * size, 0.05], [s * 0.1 * size, -0.12 * size, 0.06], [s * 0.18 * size, -0.09 * size, 0.03], [s * 0.21 * size, -0.03 * size, 0.0]], 9), (t) => 0.034 * size * (1 - 0.8 * t), 6, { color: whiskers, kind: 'plain', ghost: true });
    else b.tube(curve([[-0.07 * size, -0.1 * size, 0.03], [0, -0.125 * size, 0.04], [0.07 * size, -0.1 * size, 0.03]], 6), 0.012 * size, 5, { color: 0x3b2417, kind: 'plain', ghost: true });
  });
}
function limbs(b: Builder, skin: Look, hip: number, r: number, shoulder: number, pose: Pose, boots: number): void {
  for (const s of [-1, 1]) {
    if (pose.sits) { b.tube(curve([[s * r * 0.45, hip, 0], [s * r * 0.55, hip + 0.02, 0.34], [s * r * 0.55, 0.12, 0.42]], 8), 0.06, 7, skin); b.at([s * r * 0.55, 0, 0.44], 0, () => boot(b, boots)); }
    else { b.tube([[s * r * 0.42, 0.12, 0], [s * r * 0.42, hip + 0.06, 0]], 0.062, 7, skin); b.at([s * r * 0.42, 0, 0], s * 0.2, () => boot(b, boots)); }
    const hand: P3 = pose.gives ? [s * 0.13, shoulder - 0.17, r + 0.3] : pose.sits ? [s * (r + 0.42), shoulder - 0.05, -0.12] : [s * (r + 0.13), hip + 0.05, 0.1];
    b.tube(curve([[s * r * 0.9, shoulder, 0], [s * (r + 0.13), (shoulder + hand[1]) / 2 - 0.04, pose.gives ? 0.12 : 0], hand], 8), 0.047, 7, skin);
    b.at([hand[0], hand[1] - 0.05, hand[2]], 0, () => b.lathe(oval(0.062, 0.11, 0, 6), 8, skin));
  }
  if (pose.gives === 'parcel') b.at([0, shoulder - 0.32, r + 0.44], 0, () => { b.box(0.44, 0.3, 0.34, { color: 0xc89358, kind: 'plain', bevel: 0.015, ghost: true }); b.box(0.07, 0.305, 0.345, { color: 0xa06d38, kind: 'plain', bevel: 0, ghost: true }); });
  if (pose.gives === 'loaf') b.at([-0.24, shoulder - 0.1, r + 0.34], 0, () => b.at([0, 0, 0], 0, () => b.lathe(oval(0.09, 0.5), 9, { color: P.bread, kind: 'plain', ghost: true }), 0, -Math.PI / 2));
  if (pose.gives === 'wrench') b.tube([[0.13, shoulder - 0.17, r + 0.1], [0.13, shoulder - 0.05, r + 0.62]], 0.028, 6, { color: P.iron, kind: 'metal', ghost: true });
}
function boot(b: Builder, tint: number): void { b.at([0, 0, 0.05], 0, () => b.box(0.14, 0.09, 0.27, { color: tint, kind: 'plain', bevel: 0.03, ghost: true }, 0.06)); b.lathe([[0.075, 0.05], [0.082, 0.22], [0.07, 0.23]], 9, { color: tint, kind: 'plain', ghost: true }); }

export function folk(b: Builder, who: Folk, pose: Pose = {}): void {
  const hip = pose.sits ? 0.5 : 0.3, plain = (color: number): Look => ({ color, kind: 'plain', ghost: true });
  if (who === 'baker') {
    limbs(b, plain(0xe9d9ba), hip, 0.26, hip + 0.5, pose, 0x5b3a26);
    b.at([0, hip - 0.06, 0], 0, () => b.lathe([[0, 0], [0.2, 0.02], [0.29, 0.16], [0.27, 0.36], [0.2, 0.6], [0.21, 0.78]], 16, plain(0xefe2c6)));
    b.at([0, hip - 0.05, 0], -0.75, () => b.lathe([[0.27, 0.05], [0.31, 0.16], [0.29, 0.36], [0.235, 0.52]], 9, { ...plain(P.white), kind: 'cloth' }, 1.5)); // the apron
    b.at([0, hip + 0.62, 0], 0, () => { b.lathe([[0.2, 0.02], [0.47, 0.0], [0.5, 0.05], [0.42, 0.22], [0.25, 0.34], [0, 0.39]], 20, plain(0xb5614d)); for (let k = 0; k < 13; k++) { const a = k * 2.4, t = 0.25 + 0.65 * ((k * 0.37) % 1), r = 0.47 * t; b.at([Math.sin(a) * r, 0.385 - 0.31 * t ** 2.4, Math.cos(a) * r], a, () => b.lathe(oval(b.between(0.03, 0.06), 0.03), 7, plain(P.chalk))); } });
    face(b, hip + 0.5, 0.2, 0.95, 0xb9a88a);
  } else if (who === 'mechanic') {
    limbs(b, plain(0x8fa04c), hip, 0.42, hip + 0.42, pose, 0x4a3426);
    b.at([0, hip - 0.12, 0], 0, () => b.lathe([[0, 0], [0.3, 0.02], [0.44, 0.2], [0.42, 0.42], [0.3, 0.5]], 18, { ...plain(0x4f6f8a), kind: 'cloth' }));
    for (const s of [-1, 1]) b.tube(curve([[s * 0.2, hip + 0.34, 0.36], [s * 0.24, hip + 0.55, 0.28], [s * 0.24, hip + 0.62, 0]], 7), 0.03, 5, plain(0x40607a));
    b.at([0, hip + 0.3, 0], 0, () => { for (let k = 0; k < 10; k++) b.at([0, 0, 0], (k / 10) * Math.PI * 2, () => b.at([0, 0, 0.2], 0, () => b.lathe(oval(0.24, 0.62), 10, plain(k % 2 ? 0xd97b2a : 0xcf6c22)))); b.tube(curve([[0, 0.58, 0], [0.02, 0.72, 0], [0.12, 0.8, 0.02]], 7), (t) => 0.055 * (1 - 0.4 * t), 7, plain(0x6f8a3a)); });
    face(b, hip + 0.66, 0.415, 1.25, 0x5b3417);
  } else if (who === 'potato') {
    limbs(b, plain(0xb98f58), hip, 0.32, hip + 0.52, pose, 0x4a3426);
    b.at([0, hip - 0.1, 0], 0, () => b.lathe([[0, 0], [0.25, 0.03], [0.35, 0.22], [0.33, 0.48], [0.28, 0.74], [0.17, 0.93], [0, 0.98]], 16, plain(0xc79a5f)));
    b.at([0, hip - 0.1, 0], 0.42, () => b.lathe([[0.36, 0.2], [0.355, 0.42], [0.32, 0.62]], 18, { ...plain(0xe2752c), kind: 'cloth' }, Math.PI * 2 - 0.84));
    b.at([0, hip + 0.76, 0], 0, () => { b.lathe([[0.22, 0], [0.23, 0.07], [0.16, 0.16], [0, 0.18]], 14, plain(0x5b7079)); b.at([0, 0.01, 0.2], 0, () => b.box(0.3, 0.025, 0.2, plain(0x4a5e67), 0.08)); });
    face(b, hip + 0.6, 0.285, 1, 0x3b2417);
  } else if (who === 'leek') {
    limbs(b, plain(0xe9e4c8), hip, 0.17, hip + 0.52, pose, 0x5b3a26);
    b.at([0, hip - 0.05, 0], 0, () => b.lathe([[0, 0], [0.17, 0.02], [0.2, 0.12], [0.165, 0.3], [0.17, 0.85], [0.19, 1.0]], 14, plain(0xeeeacf)));
    b.at([0, hip + 0.03, 0], 0, () => b.lathe([[0.205, 0], [0.19, 0.16], [0.195, 0.17]], 14, { ...plain(P.wood), kind: 'wood' }));
    for (let k = 0; k < 9; k++) b.blade([0, hip + 0.88, 0], k * 2.399, 1.25 - 0.05 * k, b.between(0.5, 0.75), 0.17, 0.6, 0x9dba6a, 0x3f7a3c, 4);
    face(b, hip + 0.66, 0.165, 0.85, null);
  } else if (who === 'onion') {
    limbs(b, plain(0xe6c9a0), hip, 0.32, hip + 0.4, pose, 0x4a3426);
    b.at([0, hip - 0.1, 0], 0, () => b.lathe([[0, 0], [0.24, 0.03], [0.37, 0.22], [0.36, 0.42], [0.22, 0.64], [0.07, 0.8], [0.03, 0.98]], 18, plain(0xc98a4a)));
    b.at([0, hip + 0.1, 0], 0, () => b.lathe([[0.385, 0.0], [0.4, -0.1], [0.47, -0.3], [0.46, -0.31]], 18, { ...plain(P.turquoise), kind: 'cloth' }));
    face(b, hip + 0.42, 0.32, 1, null);
  } else {
    limbs(b, plain(0xdf8038), hip, 0.22, hip + 0.55, pose, 0x5b3a26);
    b.at([0, hip - 0.1, 0], 0, () => b.lathe([[0, 0], [0.1, 0.04], [0.19, 0.35], [0.26, 0.75], [0.27, 0.92], [0.16, 1.03], [0, 1.05]], 14, plain(0xe0772e)));
    b.at([0, hip + 0.28, 0], 0, () => b.lathe([[0.235, 0], [0.27, 0.04], [0.28, 0.12], [0.25, 0.15]], 14, { ...plain(P.red), kind: 'cloth' }));
    for (let k = 0; k < 8; k++) b.blade([0, hip + 0.92, 0], k * 2.399, b.between(0.9, 1.4), b.between(0.3, 0.55), 0.07, 0.6, P.green, P.lime, 4);
    face(b, hip + 0.66, 0.245, 1, null);
  }
}
/** Painted on a board: no writing, a drawing. */
export function board(b: Builder, icon: Parameters<typeof parts.emblem>[1]): void {
  for (const s of [-1, 1]) b.at([0, 0, s * 0.2], s > 0 ? 0 : Math.PI, () => { b.at([0, 0, 0], 0, () => { b.slab(rectangle(0.62, 0.95, 0.03, 0, 0.5), 0.03, { color: P.wood, kind: 'wood' }); b.at([0, 0.58, 0.03], 0, () => parts.emblem(b, icon, 0.5, 0.5, 0x3a3f38)); }, -0.2); });
}
/** A round table and its stools, in front of the bar. */
export function table(b: Builder, tint: number = P.red): void {
  b.lathe([[0.22, 0], [0.05, 0.06], [0.04, 0.68]], 10, { color: P.iron, kind: 'metal' });
  b.at([0, 0.68, 0], 0, () => b.box(0.8, 0.04, 0.8, { color: tint, kind: 'metal' }, 0.4));
  for (let k = 0; k < 3; k++) b.at([Math.sin(k * 2.1 + 0.4) * 0.78, 0, Math.cos(k * 2.1 + 0.4) * 0.78], k, () => { b.at([0, 0.42, 0], 0, () => b.slab(disc(0.19), 0.04, { color: P.wood, kind: 'wood' }), -Math.PI / 2); for (let n = 0; n < 3; n++) b.tube([[Math.sin(n * 2.1) * 0.2, 0, Math.cos(n * 2.1) * 0.2], [Math.sin(n * 2.1) * 0.1, 0.43, Math.cos(n * 2.1) * 0.1]], 0.016, 5, { color: P.iron, kind: 'metal', ghost: true }); });
}
