import { adobe, vigas } from '../../architecture/clay/masonry';
import { archway, round } from '../../architecture/clay/sdf';
import type { Builder, Look, P3 } from '../../architecture/mesh';
import * as parts from '../../architecture/parts';
import { banner, door, HUE, sash, tiles, timber } from './kit';
import { home, IRON, RED, tanks } from './stops';

const WOOD: Look = { color: 0x8a6748, kind: 'wood', wear: 0.25 }, DARK: Look = { color: 0x3c3430, kind: 'metal', wear: 0.35 }, BRASS: Look = { color: 0xc9973f, kind: 'metal', wear: 0.2 };

/** Along the rail, one place for each car, from the engine to the last: x, y over the foot of the site, z, heading. */
export const TRAIN = { cars: 7, long: 13.4 } as const;
/** The last noon train. It stopped for lunch. */
export function noonTrain(b: Builder, poses: readonly number[][]): void {
  // The fifth leans toward the road until somebody pulls it up: then it has left, and so have the others.
  const still = poses.length > TRAIN.cars && Math.hypot(poses[3][0] - poses[TRAIN.cars][0], poses[3][2] - poses[TRAIN.cars][2]) < 60;
  poses.forEach(([x, y, z, heading], k) => b.at([x, y + (k < TRAIN.cars ? 0.34 : 0), z], heading, () => { if (!k) engine(b); else if (k === 1) tender(b); else if (k < TRAIN.cars) car(b, k); else tower(b); }, 0, k === 4 && still ? -0.19 : 0));
}
function tower(b: Builder): void {
  for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) timber(b, [x, -1.5, z], [x * 0.85, 5.9, z * 0.85], 0.28, 0.28, WOOD);
  b.at([0, 5.9, 0], 0, () => { b.lathe([[0, 0], [1.95, 0], [1.84, 2.7], [0, 2.7]], 20, WOOD); b.at([0, 2.65, 0], 0, () => b.lathe([[2.25, 0], [1.3, 0.9], [0.2, 1.75], [0, 1.8]], 20, RED)); });
}
function bogie(b: Builder, z: number, r = 0.46): void {
  b.at([0, r, z], 0, () => { b.at([0, -0.05, 0], 0, () => b.box(1.7, 0.3, 2.5, DARK)); for (const dz of [-0.8, 0.8]) for (const s of [-1, 1]) b.at([s * 0.76, 0, dz], 0, () => b.lathe([[0.08, 0.16], [r * 0.8, 0.1], [r * 0.86, 0], [r, 0], [r, -0.12], [r * 0.4, -0.1], [0, -0.1]], 18, IRON), 0, -s * Math.PI / 2); });
}
function engine(b: Builder): void {
  b.at([0, 0.9, 0.2], 0, () => b.box(2.3, 0.34, 11.4, RED));
  b.at([0, 2.25, -1.9], 0, () => b.lathe([[0, 0], [1.02, 0], [1.02, 4.9]], 28, { color: 0x2d6276, kind: 'metal', wear: 0.35 }), Math.PI / 2);
  b.at([0, 2.4, 2.95], 0, () => b.lathe([[1.0, 0], [1.07, 0.02], [1.07, 2.6], [0.9, 2.7], [0, 2.75]], 28, DARK), Math.PI / 2);
  for (const z of [-0.6, 1.2, 3]) b.at([0, 2.25, z], 0, () => b.lathe([[1.06, 0], [1.1, 0], [1.1, 0.1], [1.06, 0.1]], 28, { ...BRASS, ghost: true }), Math.PI / 2);
  b.at([0, 3.38, 4.35], 0, () => b.lathe([[0.42, 0], [0.28, 0.2], [0.28, 0.66], [0.7, 1.24], [0.7, 1.34], [0.46, 1.74], [0, 1.74]], 18, DARK));
  b.at([0, 3.2, 0.9], 0, () => b.lathe([[0.46, 0], [0.46, 0.4], [0.3, 0.72], [0, 0.82]], 18, BRASS));
  b.at([0, 3.25, -0.5], 0, () => b.lathe([[0.2, 0], [0.12, 0.3], [0.26, 0.42], [0.3, 0.74], [0, 0.8]], 14, BRASS));
  // The cab, its curtains drawn.
  b.at([0, 1.2, -3.8], 0, () => { for (const s of [-1, 1]) b.at([s * 1.2, 0, 0], Math.PI / 2, () => b.at([0, 0, -0.06], 0, () => b.slab([[-1.7, 0], [1.7, 0], [1.7, 3], [-1.7, 3]], 0.12, RED, [[[-0.9, 1.3], [0.9, 1.3], [0.9, 2.5], [-0.9, 2.5]]]))); b.at([0, 0, 1.7], 0, () => b.slab([[-1.2, 0], [1.2, 0], [1.2, 3], [-1.2, 3]], 0.1, RED)); b.at([0, 3, 0], 0, () => b.sheet((u, v) => [(0.5 - u) * 3, 0.42 * Math.sin(u * Math.PI), (v - 0.5) * 4.4], 10, 1, 0.1, { color: 0x4b3a33, kind: 'metal', wear: 0.4 })); });
  for (const s of [-1, 1]) { for (const z of [-2.4, -0.8, 0.8]) b.at([s * 1.02, 0.78, z], 0, () => { b.lathe([[0.1, 0.12], [0.62, 0.1], [0.66, 0.16], [0.78, 0.16], [0.78, 0], [0.1, 0]], 24, RED); }, 0, -s * Math.PI / 2); timber(b, [s * 1.26, 0.72, -2.5], [s * 1.26, 0.72, 2.8], 0.1, 0.18, IRON); }
  bogie(b, 3.7, 0.42);
  b.at([0, 0.75, 6], 0, () => { for (let k = -4; k <= 4; k++) b.tube([[k * 0.1, 0.3, 0], [k * 0.27, -0.55, 0.85]], 0.06, 5, RED); });
  b.at([0, 3.5, 5.15], 0, () => { b.box(0.5, 0.6, 0.4, RED); b.at([0, 0.3, 0.2], 0, () => b.lathe([[0.24, 0], [0.26, 0.1], [0, 0.12]], 14, { color: 0xffe2a8, kind: 'lamp', glow: 1 }), Math.PI / 2); });
}
function tender(b: Builder): void { b.at([0, 0.9, 0], 0, () => { b.box(2.4, 0.3, 10, DARK); b.at([0, 0.3, 0], 0, () => b.box(2.3, 1.7, 9.6, RED)); for (let k = 0; k < 24; k++) b.at([b.between(-0.8, 0.8), 1.85 + b.between(0, 0.3), b.between(-4, 4)], b.between(0, 6), () => b.box(0.5, 0.42, 0.5, WOOD)); }); bogie(b, -3.2); bogie(b, 3.2); }
function car(b: Builder, k: number): void {
  const hue = [0, 0, 0xc98a45, 0x3f8279, 0xa2412f, 0x57734a, 0xd19c3c][k] ?? 0xc98a45, half = 5.9; // as in src/stories/train/cars.ts
  b.at([0, 0.9, 0], 0, () => b.box(2.4, 0.28, half * 2, DARK));
  bogie(b, -3.9); bogie(b, 3.9);
  for (const s of [-1, 1]) b.at([s * 1.22, 1.15, 0], (s * Math.PI) / 2, () => {
    const holes = Array.from({ length: 6 }, (_, i) => { const x = (i - 2.5) * 1.72; return [[x - 0.5, 1.1], [x + 0.5, 1.1], [x + 0.5, 1.95], [x - 0.5, 1.95]] as [number, number][]; });
    b.at([0, 0, -0.1], 0, () => b.slab([[-half + 0.8, 0], [half - 0.8, 0], [half - 0.8, 2.5], [-half + 0.8, 2.5]], 0.12, { color: hue, kind: 'wood', wear: 0.35 }, holes));
    b.at([0, 0.84, 0.03], 0, () => b.at([0, 0, 0], 0, () => b.box((half - 0.8) * 2, 0.1, 0.06, BRASS)));
    for (const [i, h] of holes.entries()) { b.at([0, 0, -0.09], 0, () => b.slab(h, 0.02, { color: 0x274047, kind: 'glass', glow: i % 3 ? 0.35 : 0, front: true, bevel: 0, ghost: true })); if (k === 3) b.at([h[0][0] + 0.5, 1.98, 0.02], 0, () => b.sheet((u, v) => [(0.5 - u) * 1.05, -v * 0.55, 0.06 + 0.5 * v], 3, 2, 0.02, { color: i % 2 ? 0xefd9ae : 0xb9402f, kind: 'cloth', wear: 0.3, ghost: true })); }
  });
  for (const z of [-half + 0.8, half - 0.8]) b.at([0, 1.15, z], 0, () => b.box(2.3, 2.5, 0.12, { color: hue, kind: 'wood', wear: 0.35 }));
  b.at([0, 3.62, 0], 0, () => {
    const tones = [0xb23a34, 0xe0a63a, 0x2f6f78, 0xefe0c0, 0xd9774a, 0x7a3f62, 0x8aa05a];
    if (k === 6) for (let n = 0; n < 12; n++) b.sheet((u, v) => [(0.5 - u) * 3.3, 0.55 * Math.sin(u * Math.PI) - (u % 1 ? 0 : 0.5), (n - 6 + v) * half * 0.166], 12, 1, 0.1, { color: tones[n % 7], kind: 'cloth', wear: 0.2 });
    else b.sheet((u, v) => [(0.5 - u) * 3, (k === 2 ? 1.0 : 0.5) * Math.sin(u * Math.PI), (v - 0.5) * half * 2.06], 12, 1, 0.1, k === 2 ? { color: 0x74a49a, kind: 'metal', wear: 0.2 } : { color: 0x7f7667, kind: 'metal', wear: 0.4 });
    if (k !== 2 && k !== 6) b.at([0, 0.4, 0], 0, () => b.box(1.5, 0.35, half * 1.6, { color: 0x6b5a4c, kind: 'metal', wear: 0.4 }));
    if (k === 2) { b.tube([[-0.7, -2, 1.35], [-0.7, 2.6, 1.35]], 0.28, 9, { color: 0x6f8d52, kind: 'plain' }); b.tube([[-0.7, 1.1, 1.35], [-0.05, 1.3, 1.35], [-0.05, 2.2, 1.35]], 0.17, 7, { color: 0x7b9a5a, kind: 'plain' }); }
    if (k === 4) for (const [z, color] of [[-3.1, 0x8b5a3a], [-2.1, 0x3f6f74], [1.9, 0x7a4f6a], [2.85, 0x9c4a38]]) b.at([0.7, 0.7, z], 0, () => b.box(0.6, 0.4, 0.85, { color, kind: 'cloth', wear: 0.3 }));
  });
  for (const z of [-half, half]) b.at([0, 1.15, z], 0, () => { for (const x of [-1.1, 1.1]) b.tube([[x, 0, 0], [x, 2.4, 0]], 0.04, 5, IRON); b.tube([[-1.1, 0.95, 0], [1.1, 0.95, 0]], 0.04, 5, BRASS); });
}

/** La poste engloutie: the sand took the ground floor. The roof, the first windows and the clock are left, all of it leaning. */
export function sunkenPost(b: Builder): void {
  b.at([0, -4.4, 0], 0, () => {
    adobe(b, {
      look: { color: 0xead2a4, wear: 0.18 }, reveal: { color: 0xa9764c, wear: 0.2 }, chips: 8, cell: 0.15, soft: 0.09,
      bodies: [{ w: 17, h: 7.2, d: 10, at: [0, 0, 0], parapet: [0.8, 0.5], worn: 2, batter: 0.2, round: 0.35 }, { w: 5, h: 15, d: 5, at: [5, 0, 1.4], batter: 0.25, round: 0.3, parapet: [0.6, 0.5] }],
      holes: [...[-6, -3, 0].map((x) => ({ flat: archway(1.4, 2), at: [x, 4.4, 5] as P3, deep: 0.5, frame: [0.16, 0.07] as [number, number] })), { flat: round(1.25, 0, 1.25), at: [5, 11.2, 3.9], deep: 0.35, frame: [0.24, 0.1] }, { flat: archway(1.2, 2), at: [5, 7.6, 3.9], deep: 0.4 }],
      scars: [{ at: [-7, 5.6, 5], size: 1.7, tall: 0.6 }, { at: [3.6, 9.6, 3.9], size: 1.3, tall: 0.8 }],
    });
    for (const x of [-6, -3, 0]) b.at([x, 4.4, 4.62], 0, () => sash(b, 1.4, 1.7, { lit: 0.25, frame: HUE.slate, bars: [2, 3] }));
    // The clock has stopped at the hour of the last mail.
    b.at([5, 12.45, 3.62], 0, () => { b.at([0, 0, 0], 0, () => b.lathe([[1.22, 0], [1.2, 0.06], [0, 0.08]], 32, { color: 0xf2ead9, wear: 0.2 }), Math.PI / 2); for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; b.at([Math.sin(a) * 0.98, Math.cos(a) * 0.98, 0.09], 0, () => b.at([0, 0, 0], 0, () => b.slab([[-0.04, -0.11], [0.04, -0.11], [0.04, 0.11], [-0.04, 0.11]], 0.03, IRON), 0, -a)); } for (const [a, long] of [[2.1, 0.6], [0.5, 0.9]]) b.at([0, 0, 0.12], 0, () => b.slab([[-0.05, -0.12], [0.05, -0.12], [0.03, long], [-0.03, long]], 0.04, DARK), 0, -a); });
    b.at([5, 15, 1.4], 0, () => { b.lathe([[3.4, 0], [3.3, 0.24], [2, 1.4], [0.5, 2.6], [0.14, 3.6]], 4, { color: HUE.tile, kind: 'terracotta', wear: 0.2 }); b.at([0, 3.5, 0], 0.7, () => { b.tube([[0, 0, 0], [0, 1.4, 0]], 0.05, 5, IRON); b.at([0, 1.2, 0], 0, () => b.slab([[-0.9, -0.3], [0.5, -0.3], [0.9, 0], [0.5, 0.3], [-0.9, 0.3]], 0.06, RED)); }); });
    b.at([-3, 7, 2.6], 0, () => vigas(b, 10, 9));
    b.at([-3, 6.6, 5], 0, () => tiles(b, 11, 1.5, 0.6));
  }, 0.09, 0.11);
  // Letters that came up with the wind, and the box that still takes them.
  for (let k = 0; k < 26; k++) b.at([b.between(-13, 10), 0.03 + b.between(0, 0.05), b.between(6, 17)], b.between(0, 6), () => b.box(0.34, 0.02, 0.22, { color: b.pick([0xefe3c6, 0xe8d3ab, 0xdba184]), kind: 'cloth', ghost: true, fine: true }), b.between(-0.2, 0.2), b.between(-0.2, 0.2));
  b.at([-5.2, 0, 9.6], 0.25, () => { b.box(0.62, 1.25, 0.5, RED, 0.12); b.at([0, 1.25, 0], 0, () => b.lathe([[0.42, 0], [0.36, 0.14], [0, 0.24]], 14, RED)); b.at([0, 0.92, 0.26], 0, () => b.slab([[-0.2, 0], [0.2, 0], [0.2, 0.06], [-0.2, 0.06]], 0.02, DARK)); }, 0, 0.12);
}

/** Le moulin à l’envers: it stands on its cap. Its door is at the top, its sails comb the sand. */
export function upsideDownMill(b: Builder): void {
  // The measures of the real one (src/stories/mill/plan.ts), brought back from the scale of its place.
  const tall = 15.7, axle = 5.4, out = (y: number) => 4.86 + 0.082 * y, mid = (y: number) => 0.035 * (y - axle), clay: Look = { color: 0xf0dbb0, kind: 'plaster', wear: 0.15 }, bark: Look = { color: 0xa06a50, kind: 'wood', wear: 0.05 };
  const at = (a: number, r: number, y: number): P3 => [mid(y) + Math.sin(a) * r, y, Math.cos(a) * r];
  b.at([0, 0, 0], 0, () => {
    b.at([-0.19, 0, 0], 0, () => {
      // The cap, crushed in the ground, then the tower which widens toward what was its foot; the stones of the foot, and the garden still on them.
      b.lathe([[3.9, -0.8], [4.9, 0.2], [5.6, 1.4], [5.95, 2.3], [5.5, 2.42], [out(2.5), 2.5]], 26, { color: 0xb8623c, kind: 'terracotta', wear: 0.25 });
      b.lathe([[out(2.4), 2.4], [out(5), 5], [out(8), 8], [out(10.9), 10.9], [out(12.9), 12.9]], 30, clay);
      b.lathe([[out(12.9) + 0.03, 12.9], [out(13.8) + 0.04, 13.8]], 30, { color: HUE.red, kind: 'plaster', wear: 0.3 });
      b.lathe([[out(13.8), 13.8], [out(14) + 0.34, 13.9], [out(15) + 0.5, 15], [out(tall) + 0.42, tall], [out(tall) - 0.7, tall + 0.1], [2, tall + 0.35], [0, tall + 0.4]], 30, { color: 0xc98a5c, kind: 'stone', wear: 0.2 });
    }, 0, -0.035);
    // Its door and the lamp behind, the gallery, a window over the sails.
    b.at(at(0, out(11.2) - 0.04, 11.2), 0, () => b.box(1.8, 2.7, 0.14, { color: 0x6a3a1e, kind: 'wood' }));
    b.at(at(0.62, out(8.4) - 0.04, 7.75), 0.62, () => b.box(1.35, 1.8, 0.14, { color: 0x6a3a1e, kind: 'wood' }));
    for (let k = 0; k < 7; k++) { const a = -0.72 + ((k + 0.5) / 7) * 1.97; b.at(at(a, out(11) + 0.62, 11), a, () => { b.box(1.95, 0.16, 1.3, WOOD); b.at([0, -0.95, 0.6], 0, () => b.box(1.95, 0.08, 0.08, { color: 0x3f7f78, kind: 'wood' })); }); }
    // The root which went in by the door.
    const line: P3[] = [[-3.6, -0.6, -8.6], [-3.4, 0.55, -7.4]];
    for (let k = 0; k <= 9; k++) { const t = k / 9, y = 1.2 + t * 10.4; line.push(at(-2.75 + t * 1.95, out(y) + 0.4, y + 0.35 * Math.sin(t * 9))); }
    line.push([-2.6, 12.3, 6.7], [-1.2, 12.1, 6.2]);
    b.tube(line, (t) => 0.86 - 0.36 * t, 8, bark);
    // The pipe, down to the trough.
    b.tube([[6.1, 12.6, 0], [6.4, 12.2, 0], [6.2, 1.9, 0], [6.5, 1.5, -0.1], [9.3, 1.45, -0.5]], 0.2, 7, { color: 0x3a6fa5, kind: 'metal', wear: 0.3 });
    b.at([9.4, 0, -0.6], 0, () => b.box(1.5, 0.7, 3.4, { color: 0xb09a7c, kind: 'stone', wear: 0.2 }));
    // The tree that stayed on top.
    b.tube([[-1.3, tall, -1.1], [-1.4, tall + 1.8, -1.1], [-1, tall + 3, -1]], (t) => 0.32 - 0.16 * t, 7, bark);
    b.tube([[-1.4, tall + 1.6, -1.1], [-2.3, tall + 2.6, -1], [-2.7, tall + 3.8, -1.1]], (t) => 0.18 - 0.1 * t, 6, bark);
    // The four sails, low: they furrow the ground.
    b.at([0, axle, 0], 0, () => {
      b.at([0, 0, 4.6], 0, () => b.lathe([[0.36, 0], [0.36, 3.7], [0.6, 3.75], [0.55, 4.3], [0, 4.4]], 10, WOOD), Math.PI / 2);
      for (let k = 0; k < 4; k++) b.at([0, 0, 8.5], 0, () => {
        timber(b, [0, 0, 0], [0, 8.1, 0], 0.24, 0.24);
        if (k === 2) { for (let i = 0; i < 8; i++) b.at([0, 1.4 + i * 0.75, 0], 0, () => b.box(2, 0.09, 0.09, { color: 0x3f7f78, kind: 'wood' })); b.at([0, 1.5, 0.08], 0, () => b.box(1.5, 5.3, 0.05, { color: 0xd98a6a, kind: 'cloth' })); }
        else for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b.at([s * 0.55, 1.5 + i * 0.7, 0], 0, () => b.slab([[-0.52, -0.12], [0, -0.26], [0.52, 0.1], [0.05, 0.26]].map(([x, y]) => [x * s, y] as [number, number]), 0.05, { color: 0xb28a56, kind: 'wood', wear: 0.3 }));
      }, 0, 0.24 + (k * Math.PI) / 2);
    });
    // The furrow, the sign, what is planted along the way.
    for (const z of [7.3, 9.8]) b.at([0, 0, z], 0, () => b.lathe([[1, -0.1], [0.6, 0.3], [0, 0.42]], 9, { color: 0xe3bb80, kind: 'sand' }), 0, 0, 1.6);
  }, 0, 0, 1 / 1.55);
}

/** Arrose-Toi, on the shore of a lake that left: houses around a watering can as large as a church, which waters nothing. */
export function waterYourself(b: Builder): void {
  b.at([0, 0, -7], 0.35, () => {
    // On its trestle, tipped for ever.
    for (const [x, z] of [[-3.4, -2.6], [3.4, -2.6], [3.4, 2.6], [-3.4, 2.6]]) timber(b, [x * 1.25, -0.6, z * 1.2], [x * 0.7, 8.2, z * 0.7], 0.42, 0.42, WOOD);
    for (const z of [-2.2, 2.2]) timber(b, [-3.4, 4, z], [3.4, 4, z], 0.28, 0.28, WOOD);
    b.at([0, 8.1, 0], 0, () => b.at([0, 0, 0], Math.PI / 2, () => {
      const can: Look = { color: 0x4d9a88, kind: 'copper', wear: 0.35 };
      b.lathe([[0, 0], [3.7, 0], [3.9, 0.25], [3.6, 6.4], [3.75, 6.7], [3.5, 6.75], [3.3, 6.3], [3.2, 5.9], [0, 5.8]], 34, can);
      for (const y of [1.2, 5]) b.at([0, y, 0], 0, () => b.lathe([[3.84, 0], [3.98, 0.06], [3.98, 0.3], [3.8, 0.36]], 34, { color: 0xb8864a, kind: 'metal', wear: 0.4, ghost: true }));
      b.tube([[0, 1.2, 3.4], [0, 2.4, 5.6], [0, 4.9, 7.4], [0, 7.4, 8.8]], (t) => 0.95 - 0.35 * t, 14, can);
      b.at([0, 7.4, 8.8], 0, () => b.lathe([[0.55, 0], [1.6, 0.95], [1.7, 1.15], [0, 1.4]], 22, { color: 0xb8864a, kind: 'metal', wear: 0.4 }), 0.6);
      b.tube([[0, 6.2, -3.4], [0, 8.4, -4.6], [0, 7.6, -7], [0, 4, -7.2], [0, 1.6, -5.4], [0, 1, -3.7]], 0.42, 10, can);
      b.tube([[0, 6.5, 3.4], [0, 9.2, 1.6], [0, 9.6, 0], [0, 9.2, -1.6], [0, 6.5, -3.4]], 0.34, 10, can);
    }, 0, 0), 0.24);
  }, 0, 0, 1.55);
  const hues = [0xe2a868, 0xead2a4, 0xdba184, 0xc4b37a, 0xf2ead9, 0xd9a66b];
  // Two rings of houses that look at the can, open toward the road and toward the shore.
  const lots: [turn: number, r: number, w: number, cloth: number, upper: boolean][] = [[0.75, 27, 9, 3, true], [1.25, 29, 7.4, 0, false], [1.75, 27, 8.4, 2.8, false], [2.4, 30, 9.6, 0, true], [3.0, 28, 7.6, 3, false], [3.65, 30, 8.6, 0, false], [4.25, 27, 9.4, 3.2, true], [4.85, 30, 7.4, 0, false], [5.4, 27, 8.6, 2.6, false], [1.5, 48, 8, 0, false], [2.7, 49, 8.6, 0, false], [4.5, 48, 9, 0, true], [5.2, 50, 7.6, 0, false]];
  lots.forEach(([turn, r, w, cloth, upper], k) => b.at([Math.sin(turn) * r, 0, -4 + Math.cos(turn) * r], turn + Math.PI + b.between(-0.16, 0.16), () => {
    home(b, { w, h: b.between(3.5, 4.4), d: b.between(6, 7.4), hue: hues[k % hues.length], door: w * 0.14, windows: k % 3 ? [-w * 0.24] : [-w * 0.3, w * 0.38 - 0.4], cloth, upper, shut: k % 4 === 1, roof: k % 3 === 2 ? 'tiles' : 'flat', cell: 0.16 });
    if (k % 3 === 0) b.at([-w * 0.42, 0, 1.2], 0.3, () => parts.barrel(b)); if (k % 4 === 2) b.at([w * 0.4, 0, 1], 0, () => parts.pot(b, [0, 0, 0], 0.5, 'agave'));
  }));
  b.at([-19, 0, 30], 0, () => tanks(b, 2.4, 4.6, 4.2));
  b.at([31, 0, 25], 0.6, () => parts.windmill(b, 12, 2.8));
  // The pier: it goes on over the salt, with its boats asleep on the bottom.
  b.at([-6, 0, -42], Math.PI, () => { for (let k = 0; k < 15; k++) { const z = k * 2.6; for (const x of [-1.2, 1.2]) timber(b, [x, -2.4, z], [x, 1.25 + (k % 3 === 0 ? 0.9 : 0), z], 0.2); for (let n = 0; n < 6; n++) if (b.random() < 0.9) b.at([b.between(-0.06, 0.06), 1.06, z + n * 0.43], b.between(-0.03, 0.03), () => b.box(2.9, 0.09, 0.38, WOOD)); } });
  for (const [x, z, turn, roll] of [[3, -58, 0.5, 0.3], [-17, -66, -0.7, -0.35], [9, -74, 2, 0.24]]) b.at([x, 0.25, z], turn, () => boat(b, b.pick([0xa83a2c, 0x4f8c80, 0xd9a441])), 0, roll);
  for (const s of [-1, 1]) b.at([s * 6.6, 0, 31], 0, () => { timber(b, [0, -0.5, 0], [0, 6.4, 0], 0.34); b.at([0, 6, 0], s > 0 ? Math.PI / 2 : -Math.PI / 2, () => banner(b, 1.1, 3)); });
}
function boat(b: Builder, hue: number): void {
  b.sheet((u, v) => { const a = (u - 0.5) * Math.PI, t = v * 2 - 1, wide = 1.15 * (1 - Math.abs(t) ** 2.6) + 0.04; return [-Math.sin(a) * wide, 0.95 - Math.cos(a) * 0.95 * (1 - 0.35 * t * t) + 0.35 * t * t, t * 3]; }, 12, 14, 0.08, { color: hue, kind: 'wood', wear: 0.35 });
  for (const z of [-1.1, 0.7]) b.at([0, 0.72, z], 0, () => b.box(2, 0.07, 0.36, WOOD));
  timber(b, [0, 0.2, 1], [0.3, 4.4, 1.1], 0.12);
}
