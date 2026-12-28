import * as made from '../architecture/buildings';
import { arch, curve, disc, rectangle, stroke, type Builder, type Look, type P3 } from '../architecture/mesh';
import * as parts from '../architecture/parts';
import { CANAL, DEEP, HALF, PLACE, ROOF } from './site';

const P = parts.PAINT, at = ([x, z]: readonly number[], y = 0): P3 => [x, y, z];

/** What stands whatever happens. */
export function bones(b: Builder): void {
  b.reseed(5);
  b.at(at(PLACE.canopy), 0, () => made.canopy(b, 15, 8.4));
  b.at(at(PLACE.garage), 0, () => made.lowGarage(b));
  for (const x of [-2.4, 3.6]) b.at([x, 0, 2.4], 0, () => parts.pump(b));
  b.at(at(PLACE.bakery), -0.14, () => made.burrow(b, 10.5, 4.6, 8.5, { bare: true }));
  // The houses behind.
  b.at([-31, 0, -9], 0.5, () => made.townhouse(b, { w: 8, d: 7.5, floors: 2, high: 2.9, hue: P.ochre, accent: P.turquoise, open: 0.6, step: 1.8, seed: 11 }, 'home'));
  b.at([-1, 0, -21], -0.12, () => made.townhouse(b, { w: 9, d: 8, floors: 2, high: 2.9, hue: P.rose, accent: P.red, open: 0.7, step: 2, seed: 4 }, 'cafe'));
  b.at([25, 0, -22], -0.45, () => made.townhouse(b, { w: 7.5, d: 7.5, floors: 3, high: 2.8, hue: P.cream, accent: P.blue, open: 0.55, step: 1.5, seed: 21 }, 'home'));
  b.at([-17.5, 0, -22], 0.3, () => made.townhouse(b, { w: 7, d: 7, floors: 1, high: 2.9, hue: P.chalk, accent: P.red, open: 0.6, step: 1, seed: 8 }, 'home'));
  b.at([3, 0, -33], 0.2, () => parts.windmill(b, 9, 0.01));
  // The canal: a trough of stone, whose lips hide where the ground is cut.
  const profile: [number, number][] = [[-2.25, -0.35], [-2.2, 0.1], [-HALF - 0.05, 0.14], [-HALF, -DEEP + 0.15], [-HALF + 0.2, -DEEP], [HALF - 0.2, -DEEP], [HALF, -DEEP + 0.15], [HALF + 0.05, 0.14], [2.2, 0.1], [2.25, -0.35]];
  const lip = profile.map(([x], k) => (k ? Math.hypot(x - profile[k - 1][0], profile[k][1] - profile[k - 1][1]) : 0)), whole = lip.reduce((a, c) => a + c, 0);
  const across = (v: number): [number, number] => { let s = v * whole, k = 1; while (k < profile.length - 1 && s > lip[k]) s -= lip[k++]; const f = Math.min(1, s / lip[k]); return [profile[k - 1][0] + (profile[k][0] - profile[k - 1][0]) * f, profile[k - 1][1] + (profile[k][1] - profile[k - 1][1]) * f]; };
  const spine = (t: number) => { const s = Math.min(CANAL.length - 1.001, t * (CANAL.length - 1)), k = Math.floor(s), f = s - k, [ax, az] = CANAL[k], [bx, bz] = CANAL[k + 1], long = Math.hypot(bx - ax, bz - az); return { x: ax + (bx - ax) * f, z: az + (bz - az) * f, nx: -(bz - az) / long, nz: (bx - ax) / long }; };
  // By lengths, so that the stones do not all wear alike.
  for (let k = 0; k < 14; k++) b.sheet((u, v) => { const { x, z, nx, nz } = spine((k + u) / 14), [side, y] = across(v); return [x + nx * side, y, z + nz * side]; }, 8, 18, 0.05, { color: k % 3 ? P.stone : 0xc4b193, kind: 'stone', wear: 0.1 });
  b.at([-2.1, 0, 9.3], Math.PI / 2, () => b.slab(rectangle(5, 1.75, 0.2, 0, -0.35), 0.4, { color: P.stone, kind: 'stone', bevel: 0.08 }, [disc(0.42, 0, -0.18, 16)]));
  // The foot bridge.
  b.at(at(PLACE.bridge), Math.PI / 2, () => {
    const long = 5.6, rise = (t: number) => 0.12 + 0.62 * Math.sin(t * Math.PI);
    b.sheet((u, v) => [(0.5 - u) * 2.1, rise(v), (v - 0.5) * long], 4, 16, 0.16, { color: P.wood, kind: 'wood' }, { color: P.rust, kind: 'metal' });
    for (const s of [-1, 1]) {
      for (let k = 0; k <= 8; k++) { const t = 0.03 + (k / 8) * 0.94; b.tube([[s * 1, rise(t) - 0.1, (t - 0.5) * long], [s * 1, rise(t) + 0.88, (t - 0.5) * long]], 0.032, 6, { color: P.brick, kind: 'metal' }); }
      for (const h of [0.88, 0.48]) b.tube(Array.from({ length: 13 }, (_, k) => [s * 1, rise(k / 12) + h, (k / 12 - 0.5) * long] as P3), h > 0.5 ? 0.045 : 0.025, 7, { color: P.brick, kind: 'metal' });
    }
  });
  // The water: tower, pipe to the pump, over the garage to the valve, and the great pipe in front.
  b.at(at(PLACE.tower), 0, () => { parts.tank(b, 1.35, 2.3, 2.6); });
  parts.pipe(b, [[-19.5, 2.7, 0], [-19.5, 1.1, 0], [-18.2, 1.1, 0], [-18.2, 1.1, -7.6], [-18.2, ROOF + 0.42, -7.6], [-9, ROOF + 0.42, -8.2], [-9, ROOF - 0.3, -8.2]], 0.15);
  parts.pipe(b, [[-18.2, 1.1, -0.6], [-17.6, 1.1, 3], [-17.6, 1.1, 7.4]], 0.15);
  b.at(at(PLACE.pump), 0, () => { pumpHouse(b); });
  const [bx, bz] = PLACE.break;
  for (const [from, to] of [[-15.6, bx - 0.55], [bx + 0.55, -1.7]]) b.tube([[from, 0.42, bz - 0.7 * smooth((from + 15.6) / 6)], [(from + to) / 2, 0.42, from < -10 ? 9 : 9.3], [to, 0.42, 9.3]], 0.38, 16, { color: 0x5d6a72, kind: 'metal', wear: 0.15 }, false);
  for (const x of [-12.6, -4.2]) b.tube([[x - 0.09, 0.42, 9.2], [x + 0.09, 0.42, 9.2]], 0.48, 16, { color: P.rust, kind: 'metal' });
  for (const x of [-11, -5]) b.at([x, 0, 9.25], 0, () => b.box(0.4, 0.2, 1.1, { color: P.stone, kind: 'stone' }));
  // The hook over the edge of the roof.
  b.at(at(PLACE.hook, ROOF + 0.2), 0, () => { b.tube([[0.3, 0, -1], [0.3, 1.2, -0.9], [0, 1.25, 0.25]], 0.055, 7, { color: P.rust, kind: 'metal' }); b.at([0, 1.02, 0.25], 0, () => b.slab(disc(0.2, 0, 0, 18), 0.05, { color: P.gold, kind: 'metal', ghost: true }, [disc(0.13, 0, 0, 16)])); });
  // What grows as soon as it can.
  for (let k = 0; k < 90; k++) {
    const n = Math.floor(b.between(2, CANAL.length - 3)), [x, z] = CANAL[n], [c, d] = CANAL[n + 1], long = Math.hypot(c - x, d - z), s = b.pick([-1, 1]) * b.between(2.25, 3.1), p: P3 = [x - ((d - z) / long) * s, 0, z + ((c - x) / long) * s];
    if (Math.abs(p[2] - PLACE.bridge[1]) < 1.6) continue;
    if (k % 7 === 0) parts.agave(b, p, b.between(0.6, 1)); else parts.tuft(b, p, b.between(0.4, 0.95), b.pick([P.green, P.lime, P.sage]), k % 4 === 0 ? b.pick([P.flower, P.gold, P.white]) : 0);
  }
  // Meadow on both sides of the water, thinner as it goes away.
  for (let k = 0; k < 330; k++) {
    const n = Math.floor(b.between(1, CANAL.length - 3)), [x, z] = CANAL[n], [c, d] = CANAL[n + 1], long = Math.hypot(c - x, d - z), s = b.pick([-1, 1]) * (2.4 + 5.5 * b.random() ** 2), px = x - ((d - z) / long) * s, pz = z + ((c - x) / long) * s;
    if (Math.abs(pz - PLACE.bridge[1]) < 1.8 && Math.abs(px - 12) < 6) continue;
    if (px < 7 && pz < 6.6 && pz > -12) continue; // the court is walked on
    if (Math.hypot(px - PLACE.bakery[0], pz - PLACE.bakery[1]) < 6.4) continue;
    parts.tuft(b, [px, -0.03, pz], b.between(0.3, 0.7), b.pick([P.green, P.lime, P.sage, P.green]), k % 6 === 0 ? b.pick([P.flower, P.gold, P.white]) : 0);
  }
  for (const x of [-4.4, -2.8, 1.6, 3.4, 4.7]) b.at(at(PLACE.bakery), -0.14, () => parts.vines(b, [x - 0.6, Math.abs(x) > 4 ? 1.9 : Math.abs(x) > 3 ? 3.2 : 4.1, 0.06], 1.2, 2.2, 1.7));
  for (let k = 0; k < 26; k++) { const n = Math.floor(b.between(4, CANAL.length - 6)), [x, z] = CANAL[n], s = b.pick([-1, 1]) * 1.0; reed(b, [x + s * 0.75, -DEEP + 0.1, z + s * 0.5], b.between(0.9, 1.6)); }
  for (const [x, z] of [[-8.8, 1.2], [-13, -3.2], [1.6, -14.5], [16.2, 1.8], [-26.5, -5.6], [6.8, -18], [29, -14]]) for (let k = 0; k < 5; k++) parts.tuft(b, [x + b.between(-0.8, 0.8), 0, z + b.between(-0.6, 0.6)], b.between(0.35, 0.7), b.pick([P.sage, P.green]), k === 2 ? P.flower : 0);
  b.at([-15.95, 1.3, -6.5], -Math.PI / 2, () => parts.vines(b, [-1.6, 1.9, 0.05], 3, 2.4, 1.4));
  for (const [x, size] of [[24.9, 0.75], [25.7, 0.55], [14.9, 0.7]]) parts.pot(b, [x, 0, -2.2 - (x - 20) * 0.13], size, size > 0.6 ? 'agave' : 'tuft');
  tree(b, at(PLACE.tree));
}
const smooth = (t: number) => { const u = Math.min(1, Math.max(0, t)); return 1 - u * u * (3 - 2 * u); };
function reed(b: Builder, p: P3, tall: number): void { for (let k = 0; k < 5; k++) b.blade([p[0] + b.between(-0.15, 0.15), p[1], p[2] + b.between(-0.15, 0.15)], b.random() * 6.28, b.between(1.25, 1.5), tall * b.between(0.7, 1), 0.07, 0.35, P.green, P.lime, 3); }
/** Dead wood that turns green again: a crown of leaves on the bare branches. */
function tree(b: Builder, p: P3): void {
  b.at(p, 0, () => {
    const trunk = curve([[0, -0.2, 0], [0.15, 1.2, 0.1], [-0.15, 2.5, 0], [0.1, 3.4, 0.1]], 14);
    b.tube(trunk, (t) => 0.27 - 0.13 * t, 8, { color: P.bark, kind: 'wood' });
    for (let k = 0; k < 9; k++) {
      const a = k * 2.399, start = trunk[7 + (k % 7)], out = b.between(1.2, 2.1), end: P3 = [start[0] + Math.sin(a) * out, start[1] + b.between(0.5, 1.5), start[2] + Math.cos(a) * out], branch = curve([start, [start[0] + Math.sin(a) * out * 0.5, start[1] + 0.2, start[2] + Math.cos(a) * out * 0.5], end], 8);
      b.tube(branch, (t) => 0.09 - 0.07 * t, 5, { color: P.bark, kind: 'wood', ghost: true });
      for (let n = 0; n < 34; n++) { const [x, y, z] = branch[Math.floor(b.between(3, 8.99))]; b.blade([x + b.between(-0.45, 0.45), y + b.between(-0.3, 0.5), z + b.between(-0.45, 0.45)], b.random() * 6.28, b.between(-0.4, 0.9), 0.42, 0.24, 0.6, P.green, b.pick([P.lime, P.sage]), 2); }
      if (k % 3 === 0) b.bud([end[0], end[1] - 0.2, end[2]], 0.13, 0.26, P.red, end);
    }
  });
}
/** The pump of the relay, under a small roof, with its wheel and its gauge. */
function pumpHouse(b: Builder): void {
  b.box(3, 0.3, 2.5, { color: P.stone, kind: 'stone', bevel: 0.06 }, 0.2);
  b.at([0, 0.3, 0], 0, () => {
    b.lathe([[0.62, 0], [0.62, 0.12], [0.5, 0.2], [0.5, 0.95], [0.6, 1.02], [0.6, 1.14], [0.42, 1.25], [0.2, 1.42], [0, 1.45]], 20, { color: P.red, kind: 'metal', wear: 0.1 });
    b.tube([[0.4, 0.45, 0.3], [0.95, 0.3, 0.9], [1.45, 0.12, 1.2]], 0.3, 14, { color: 0x5d6a72, kind: 'metal' });
    b.at([0, 0.72, 0.5], 0, () => { b.slab(disc(0.24), 0.08, { color: P.gold, kind: 'metal', ghost: true }); b.at([0, 0, 0.08], 0, () => { b.slab(disc(0.19), 0.015, { color: P.white, kind: 'plain', ghost: true, front: true, bevel: 0 }); b.slab(stroke([[0.02, -0.03], [-0.1, 0.11]], () => 0.03), 0.03, { color: P.red, kind: 'plain', ghost: true, front: true, bevel: 0 }); }); });
    for (const x of [-1.25, 1.25]) b.tube([[x, 0, -0.95], [x, 2.5, -0.95]], 0.06, 7, { color: P.rust, kind: 'metal' });
  });
  b.sheet((u, v) => [(0.5 - u) * 3.3, 2.75 + 0.55 * v ** 1.6, -1.25 + v * 2.9], 10, 8, 0.07, { color: P.turquoise, kind: 'metal' }, { color: P.copper, kind: 'metal' });
  parts.pendant(b, [0, 2.9, 0.2], 0.35, 1.1, 7);
}

// --- What comes and goes --------------------------------------------------------------------------------------------

export function pumpRoots(b: Builder, left: number): void {
  b.reseed(3);
  const all: [P3[], number][] = [
    [[[-2.6, -0.3, 1.6], [-1.1, 0.7, 1], [0.1, 1.15, 0.72], [0.75, 0.6, 0.1], [1.7, -0.2, -0.6]], 0.2],
    [[[2.8, -0.3, 1.4], [1.4, 0.75, 0.9], [0.1, 0.75, 0.85], [-0.8, 1.3, 0.1], [-1.3, 0.3, -1]], 0.17],
    [[[-1.8, -0.3, -1.6], [-0.8, 1.2, -0.6], [0.2, 1.75, 0.2], [0.9, 1.1, 0.75], [1.3, -0.2, 1.9]], 0.15],
  ];
  for (const [path, thick] of all.slice(0, left)) parts.root(b, path, thick, 2);
}
/** Those of the foreground: they broke the pipe, and stay as a memory. */
export function greatRoots(b: Builder): void {
  b.reseed(9);
  parts.root(b, [[-23, -0.5, 13.5], [-19, 0.7, 11.6], [-14.5, 1.05, 10.2], [-11, 0.75, 9.3], [-8.6, 0.25, 10.1], [-6.6, -0.5, 11.6]], 0.42, 3);
  parts.root(b, [[-21, -0.5, 11], [-17, 0.4, 12], [-12.8, 0.3, 11.2], [-9.4, 0.95, 9.4], [-7.6, 0.4, 8.2], [-4.5, -0.4, 7.4]], 0.34, 3);
  parts.root(b, [[-16, -0.5, 14], [-12, 0.6, 12.2], [-9, 0.3, 11.4], [-5, 0.2, 11.2], [-1.5, -0.4, 12.4]], 0.26, 2);
}
/** The hole: torn lips of metal around the gap. */
export function burst(b: Builder): void {
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2, c = a + 0.6, x = s * 0.6, long = b.between(0.15, 0.5); b.sheet((u, v) => { const t = a + (c - a) * u, r = 0.38 + 0.3 * v * v; return [x - s * long * v * (1 - Math.abs(u - 0.5)), 0.42 + Math.cos(t) * r, Math.sin(t) * r]; }, 2, 3, 0.02, { color: P.iron, kind: 'metal', wear: 0.5, ghost: true }); }
}
/** The red one, bolted. */
export function coupling(b: Builder): void {
  b.tube([[-0.72, 0, 0], [0.72, 0, 0]], 0.46, 18, { color: P.red, kind: 'metal', wear: -0.3 });
  for (const x of [-0.72, -0.24, 0.24, 0.72]) { b.tube([[x - 0.07, 0, 0], [x + 0.07, 0, 0]], 0.58, 18, { color: P.red, kind: 'metal', wear: -0.25 }); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; b.tube([[x - 0.11, Math.cos(a) * 0.52, Math.sin(a) * 0.52], [x + 0.11, Math.cos(a) * 0.52, Math.sin(a) * 0.52]], 0.035, 6, { color: P.gold, kind: 'metal', ghost: true, fine: true }); } }
}
/** The twin of the tank that still stands. Lies along x, centred. */
export function fallenTank(b: Builder): void {
  b.at([0, 0, 0], 0, () => b.at([0, -1.25, 0], 0, () => b.lathe([[0, 0], [1.05, 0], [1.12, 0.08], [1.12, 0.8], [1.16, 0.82], [1.16, 0.9], [1.12, 0.92], [1.12, 1.6], [1.16, 1.62], [1.16, 1.7], [1.12, 1.72], [1.12, 2.4], [1, 2.5], [0.3, 2.75], [0, 2.78]], 22, { color: P.turquoise, kind: 'metal', wear: 0.35, ghost: true })), 0, -Math.PI / 2);
  b.tube(curve([[1.5, 0.3, 0.28], [1.75, 0.3, 0.2], [1.75, 0.3, -0.2], [1.5, 0.3, -0.28]], 10), 0.05, 6, { color: P.gold, kind: 'metal', ghost: true });
}
export function valveWheel(b: Builder): void {
  b.lathe([[0.06, -0.5], [0.06, 0.02], [0.1, 0.04], [0, 0.08]], 8, { color: P.iron, kind: 'metal', ghost: true });
  b.tube(Array.from({ length: 21 }, (_, k) => [Math.sin((k / 20) * Math.PI * 2) * 0.42, 0, Math.cos((k / 20) * Math.PI * 2) * 0.42] as P3), 0.05, 7, { color: P.red, kind: 'metal', wear: -0.2, ghost: true }, false);
  for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2; b.tube([[0, 0, 0], [Math.sin(a) * 0.42, 0, Math.cos(a) * 0.42]], 0.032, 6, { color: P.red, kind: 'metal', wear: -0.2, ghost: true }); }
}
export function jar(b: Builder): void {
  b.lathe([[0, 0], [0.14, 0], [0.16, 0.05], [0.16, 0.27], [0.11, 0.33], [0.11, 0.37], [0, 0.37]], 14, { color: 0xe8d3a2, kind: 'plain', ghost: true, glow: 0.1 });
  b.lathe([[0.125, 0.35], [0.14, 0.36], [0.14, 0.42], [0, 0.44]], 14, { color: P.red, kind: 'cloth', ghost: true });
}
export function bakeryAwning(b: Builder, torn: boolean): void { b.at([-0.945, 2.95, 0.02], 0, () => parts.awning(b, 4.95, 1.25, 0.55, P.red, P.white, torn ? 0.75 : 0)); }
/** Boards nailed over the window, a fallen sign, dead shrubs. */
export function ruins(b: Builder): void {
  b.reseed(17);
  for (const [x, z] of [[1.5, 7.2], [-12.5, 3.6], [8.4, 11.6], [16, 6.6], [25.5, 1.4], [-6, 13.6], [4.6, -12.5], [-24, 1], [17.5, 11]]) b.at([x, 0, z], b.random() * 6, () => { for (let k = 0; k < 7; k++) { const a = k * 2.4, h = b.between(0.5, 1.1), end: P3 = [Math.sin(a) * h * 0.7, h, Math.cos(a) * h * 0.7]; b.tube(curve([[0, -0.1, 0], [end[0] * 0.3, h * 0.55, end[2] * 0.3], end], 5), (t) => 0.022 * (1 - 0.7 * t), 4, { color: 0x8a6b4d, kind: 'wood', ghost: true }); b.tube([[end[0] * 0.5, h * 0.62, end[2] * 0.5], [end[0] * 0.5 + b.between(-0.3, 0.3), h * 0.95, end[2] * 0.5 + b.between(-0.3, 0.3)]], 0.01, 4, { color: 0x8a6b4d, kind: 'wood', ghost: true }); } });
  for (const [x, y, roll] of [[-0.6, 1.5, 0.12], [0.5, 2.0, -0.2], [-2.6, 1.7, 0.35]]) b.at([PLACE.bakery[0] + x - 0.6, y, PLACE.bakery[1] + 0.18], -0.14, () => b.slab(rectangle(2.6, 0.22), 0.05, { color: P.plank, kind: 'wood', wear: 0.5, ghost: true }), 0, roll);
  b.at([-14.4, 0, -1.6], 0.5, () => b.at([0, 0.75, 0], 0, () => parts.emblem(b, 'wrench', 2.6, 0.95), -0.35, 0.22));
  b.at([-10, 0, 3.2], 0.8, () => b.at([0, 0.3, 0], 0, () => parts.crate(b, 0.7), 1.2, 0.2));
  b.at([7.2, 0, -4], 0.4, () => b.at([0, 0.42, 0], 0, () => b.lathe([[0.3, -0.45], [0.3, 0.45]], 12, { color: P.rust, kind: 'metal', wear: 0.6 }), 0, 1.5));
}

/** Everything that comes back with the water. Each appears in its turn, from the pump toward the bakery. */
export const GIFTS: { at: P3; turn?: number; draw(b: Builder): void; solid?: boolean }[] = [
  { at: [-9.8, 0, -5.9], draw: (b) => { b.at([1.4, 3.02, 0.04], 0, () => parts.emblem(b, 'wrench', 3.1, 1.1)); } },
  { at: [-6.6, 0, -5.8], draw: (b) => { b.at([-1.7, 2.9, 0.12], 0, () => parts.awning(b, 4.7, 1.5, 0.7)); } },
  { at: [-1.5, 0, 1], draw: (b) => { parts.garland(b, [-7.2, 4.6, 2.2], [3.2, 5.0, 3.3], 0.7, 0.5); parts.garland(b, [3.2, 5.0, 3.3], [8.6, 5.7, 0.6], 0.5, 0.5); parts.garland(b, [-7.2, 4.6, -1.4], [6.4, 5.2, -2.6], 0.9, 0.5); } },
  { at: [-5.6, 0, -3.9], turn: 0.3, solid: true, draw: (b) => { stepladder(b); } },
  { at: [6.6, 0, -4.6], turn: 0.5, solid: true, draw: (b) => { pickup(b); } },
  { at: [2.1, 0, -5.2], turn: 0.15, solid: true, draw: (b) => { b.box(2.6, 0.72, 0.9, { color: P.sea, kind: 'wood', bevel: 0.03 }); for (let k = 0; k < 4; k++) b.at([-0.95 + k * 0.63, 0.72, 0], 0.1 * (k % 2), () => parts.crate(b, 0.52, [P.red, P.gold, P.lime, P.clay][k])); b.at([-1.5, 0, 0], 0, () => b.tube([[0, 0, -0.3], [0, 2.5, -0.3]], 0.04, 6, { color: P.wood, kind: 'wood' })); b.at([1.5, 0, 0], 0, () => b.tube([[0, 0, -0.3], [0, 2.5, -0.3]], 0.04, 6, { color: P.wood, kind: 'wood' })); b.at([0, 2.5, -0.35], 0, () => parts.awning(b, 3.2, 1.6, 0.45, P.turquoise, P.white)); } },
  { at: [17.9, 0, 3.4], turn: -0.1, solid: true, draw: (b) => { garden(b, 4.6, 1.9); } },
  { at: [26, 0, 0.2], turn: -0.2, solid: true, draw: (b) => { garden(b, 2.6, 1.5); } },
  { at: [8.2, 0, 1.6], turn: -1.9, solid: true, draw: (b) => { bench(b); } },
  { at: [-22.5, 0, 9.8], turn: 0.5, solid: true, draw: (b) => { parts.lantern(b, 3.5, 1.6); } },
  { at: [14.9, 0, 3.6], turn: -2.2, solid: true, draw: (b) => { parts.lantern(b, 3.5, 1.6); } },
  { at: [4.4, 0, 6.2], turn: 3.3, solid: true, draw: (b) => { parts.lantern(b, 3.5, 1.6); } },
  { at: [17, 0, -11], draw: (b) => { parts.garland(b, [-0.5, 3.9, 6.8], [-10, 4.4, 1], 0.9, 0.5); } },
  { at: [14.6, 0, -3.2], draw: (b) => { b.at([0, 2.7, 0], -0.6, () => parts.hangingSign(b, 'bread', 1.6)); b.tube([[0, 0, 0], [0, 3.6, 0]], 0.07, 8, { color: P.sea, kind: 'metal' }); } },
];
function stepladder(b: Builder): void {
  for (const s of [-1, 1]) { b.tube([[s * 0.42, 0, 0.75], [s * 0.26, 2.1, 0.05]], 0.045, 6, { color: P.wood, kind: 'wood' }); b.tube([[s * 0.42, 0, -0.65], [s * 0.26, 2.1, -0.02]], 0.04, 6, { color: P.wood, kind: 'wood' }); }
  for (let k = 1; k < 7; k++) { const t = k / 7; b.at([0, 2.1 * t, 0.75 - 0.7 * t], 0, () => b.box(0.84 - 0.32 * t, 0.04, 0.16, { color: P.wood, kind: 'wood' })); }
  b.at([0, 2.08, 0], 0, () => b.box(0.62, 0.06, 0.36, { color: P.gold, kind: 'wood' }));
}
function bench(b: Builder): void { b.at([0, 0.44, 0], 0, () => b.box(2, 0.08, 0.5, { color: P.red, kind: 'wood' })); b.at([0, 0.85, -0.27], 0, () => b.slab(rectangle(2, 0.35, 0.06), 0.05, { color: P.red, kind: 'wood' }), -0.15); for (const x of [-0.8, 0.8]) b.at([x, 0, 0], 0, () => b.box(0.1, 0.44, 0.46, { color: P.iron, kind: 'metal' })); }
function garden(b: Builder, w: number, d: number): void {
  for (const [x, z, long, turn] of [[0, d / 2, w, 0], [0, -d / 2, w, 0], [w / 2, 0, d, 1], [-w / 2, 0, d, 1]]) b.at([x, 0, z], (turn * Math.PI) / 2, () => b.box(long, 0.42, 0.13, { color: P.plank, kind: 'wood' }));
  b.at([0, 0.34, 0], 0, () => b.slabFlat(w - 0.1, d - 0.1, { color: 0x4a3224, kind: 'plain', ghost: true }));
  for (let x = -w / 2 + 0.35; x < w / 2 - 0.2; x += 0.48) for (const z of [-0.28, 0.28]) {
    const tomato = x > 0, p: P3 = [x, 0.34, z * d];
    for (let k = 0; k < (tomato ? 7 : 9); k++) b.blade([p[0], p[1] + (tomato ? k * 0.12 : 0), p[2]], k * 2.4, tomato ? 0.3 : 0.7, tomato ? 0.36 : 0.42, tomato ? 0.2 : 0.26, 0.9, P.green, P.lime, 3);
    if (tomato) { b.tube([[p[0], 0.3, p[2]], [p[0], 1.35, p[2]]], 0.016, 4, { color: P.wood, kind: 'wood', ghost: true }); for (let k = 0; k < 4; k++) b.bud([p[0] + b.between(-0.16, 0.16), 0.55 + k * 0.17, p[2] + b.between(0.03, 0.17)], 0.065, 0.12, k % 3 ? P.red : P.gold); }
  }
}
/** The old blue one, back from its last round with full crates. Looks along +z, 4.3 m long. */
export function pickup(b: Builder): void {
  const blue: Look = { color: 0x5f8fa3, kind: 'metal', wear: 0.12, bevel: 0.06 }, side = (outline: [number, number][], w: number, look = blue, holes: [number, number][][] = []) => b.at([w / 2, 0, 0], -Math.PI / 2, () => b.slab(outline, w, look, holes));
  // Drawn from the side: x is toward the front, here −x.
  side([[2.05, 0.55], [2.12, 0.95], [1.95, 1.18], [0.95, 1.28], [0.45, 1.95], [-0.45, 1.98], [-0.55, 1.2], [-0.55, 0.5]], 1.5);
  side([[-0.55, 0.52], [-0.55, 1.12], [-2.15, 1.12], [-2.15, 0.52]], 1.7);
  for (const s of [-1, 1]) {
    b.at([s * 0.765, 0, 0], (s * Math.PI) / 2, () => { b.slab((s > 0 ? [[-0.7, 1.28], [-0.32, 1.82], [0.36, 1.84], [0.4, 1.28]] : [[0.7, 1.28], [0.32, 1.82], [-0.36, 1.84], [-0.4, 1.28]]) as [number, number][], 0.02, { color: P.glass, kind: 'glass', ghost: true, front: true, bevel: 0 }); });
    for (const z of [1.35, -1.4]) {
      b.at([s * 0.82, 0.42, z], 0, () => b.at([0, 0, 0], 0, () => { b.at([0, -0.13, 0], 0, () => parts.tyre(b, 0.42)); b.at([0, s > 0 ? -0.15 : 0.12, 0], 0, () => b.lathe([[0, 0], [0.24, 0], [0.24, 0.03], [0, 0.05]], 12, { color: P.chalk, kind: 'metal', ghost: true })); }, 0, Math.PI / 2));
      b.at([s * 0.78, 0.42, z], 0, () => b.sheet((u, v) => { const a = (u - 0.5) * Math.PI * 1.08, r = 0.53 + 0.04 * Math.sin(v * Math.PI); return [(v - 0.5) * 0.5 * (s > 0 ? 1 : 1), Math.cos(a) * r, -Math.sin(a) * r]; }, 12, 4, 0.04, blue));
    }
    b.at([s * 0.5, 0.98, 2.05], 0, () => { b.lathe([[0, 0]], 3, blue); b.slab(disc(0.17, 0, 0, 16), 0.12, { color: P.chalk, kind: 'metal', ghost: true }); b.at([0, 0, 0.12], 0, () => b.slab(disc(0.13, 0, 0, 14), 0.02, { color: 0xffe9bf, kind: 'lamp', glow: 0.5, ghost: true, front: true, bevel: 0 })); });
  }
  b.at([0, 1.32, 0.98], 0, () => b.slab([[-0.62, 0], [0.62, 0], [0.56, 0.78], [-0.56, 0.78]], 0.02, { color: P.glass, kind: 'glass', ghost: true, front: true, bevel: 0 }), -0.64);
  b.at([0, 0.8, 2.09], 0, () => { for (let k = 0; k < 5; k++) b.at([0, -0.14 + k * 0.08, 0], 0, () => b.slab(rectangle(0.72 - 0.03 * k, 0.035), 0.05, { color: P.chalk, kind: 'metal', bevel: 0.01, ghost: true })); });
  b.at([0, 0.42, 2.2], 0, () => b.slab(rectangle(1.75, 0.16, 0.06), 0.08, { color: P.chalk, kind: 'metal' }));
  for (const [x, z, n] of [[-0.42, -0.95, 0], [0.42, -0.95, 1], [-0.42, -1.7, 2], [0.42, -1.7, 3]]) b.at([x, 1.08, z], 0.05 * n, () => parts.crate(b, 0.66, [P.gold, P.red, P.lime, P.clay][n]));
}
/** Far away behind the relay: the town one is not expected in. A drawing for the eye only. */
export function skyline(b: Builder): void {
  b.reseed(12);
  for (let k = 0; k < 170; k++) {
    const a = b.random() * Math.PI * 2, r = 30 + 230 * b.random() ** 0.7, hill = 90 * (1 - r / 290), w = b.between(18, 46), h = b.between(16, 46);
    b.at([Math.sin(a) * r * 1.5, hill - 8, Math.cos(a) * r * 0.7], b.between(-0.4, 0.4), () => {
      b.box(w, h, w * 0.7, { color: b.pick([P.cream, P.chalk, P.ochre, P.rose]), ghost: true }, 3);
      if (k % 3 === 0) b.at([0, h, 0], 0, () => b.box(w * 0.55, h * 0.4, w * 0.4, { color: P.cream, ghost: true }, 2));
      if (k % 6 === 0) b.at([0, h + 1, w * 0.3], 0, () => parts.wing(b, w * 0.8, 12, 5, k % 4 ? P.red : P.turquoise));
      if (k % 4 === 1) for (const x of [-0.25, 0.25]) b.at([x * w, 0, w * 0.35], 0, () => b.slab(arch(w * 0.3, h * 0.6, 0, 2), 0.3, { color: P.rust, ghost: true, front: true, bevel: 0 }));
    });
  }
  b.at([20, 45, 0], 0, () => made.collector(b, 150, 58, 6));
}
