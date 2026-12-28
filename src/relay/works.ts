import { stone, tinted } from '../architecture/clay/masonry';
import { archway, box, capsule, carve, cylinder, ellipsoid, fuse, prism, round, torus } from '../architecture/clay/sdf';
import { bent, curve, disc, rectangle, stroke, type Builder, type Look, type P2, type P3 } from '../architecture/mesh';
import { crate, HUE, lantern, timber } from '../quarter/fittings';
import { chain, lerp, TAU } from '../quarter/parts-a';
import { pebble, reed, skirt, swept, tuft } from './earth';
import { CANAL, DEEP, HALF, PLACE, ROOF } from './site';
import { iron, oak, paint } from './station';

/** Everything the water goes through: towers, pipes, pump, canal. In the frame of the relay, except what moves, around its own middle. */
const COPPER = 0x9a5c38, GREEN = 0x77a593, LEAD = 0x5f6f74;

// --- The canal ---------------------------------------------------------------------------------------------------

export interface Spot { x: number; z: number; /** To its left, seen going with the water: toward the court. */ nx: number; nz: number; yaw: number }
const STEP_LONG = CANAL.slice(1).map(([x, z], k) => Math.hypot(x - CANAL[k][0], z - CANAL[k][1])), LONG = STEP_LONG.reduce((a, c) => a + c, 0);
/** A point of its middle line, `s` metres from the mouth. */
export function run(s: number): Spot {
  const t = Math.min(CANAL.length - 1.001, Math.max(0, (s / LONG) * (CANAL.length - 1))), k = Math.floor(t), f = t - k, [ax, az] = CANAL[k], [bx, bz] = CANAL[k + 1], long = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / long, dz = (bz - az) / long;
  return { x: ax + (bx - ax) * f, z: az + (bz - az) * f, nx: dz, nz: -dx, yaw: Math.atan2(-dz, dx) };
}
/** Where one goes down into it: metres from the mouth, side. */
export const STEPS: readonly [s: number, side: 1 | -1][] = [[5.2, 1], [25.5, -1]];
const TINTS = [0xd2b78c, 0xc6a67a, 0xdbc49c, 0xbd9a70, 0xcbb08a];
export function canal(b: Builder): void {
  // Its walls in courses, its floor in flags; behind them, the dark.
  for (let from = 0; from < LONG; from += 6) {
    const to = Math.min(LONG, from + 6.05), parts = 12, dark: Look = { color: 0x8a6c4c, kind: 'stone', wear: 0.2 };
    for (const s of [-1, 1]) b.sheet((u, v) => { const p = run(lerp(from, to, s > 0 ? u : 1 - u)), off = s * (HALF + 0.07), y = lerp(-DEEP - 0.3, 0.02, v); return [p.x + p.nx * off, y, p.z + p.nz * off]; }, parts, 2, 0.05, dark);
    b.sheet((u, v) => { const p = run(lerp(from, to, u)), off = lerp(-HALF - 0.05, HALF + 0.05, v); return [p.x + p.nx * off, -DEEP - 0.02 + 0.06 * Math.abs(off / HALF) ** 4 + 0.012 * Math.sin(p.x * 3 + off * 5), p.z + p.nz * off]; }, parts, 6, 0.05, { color: 0xb3936b, kind: 'paving', wear: 0.2 });
  }
  for (const s of [-1, 1]) for (let row = 0; row < 3; row++) for (let at = row * 0.31; at < LONG - 0.3;) {
    const w = b.between(0.5, 0.95), h = 0.385, p = run(at + w / 2), off = s * (HALF + 0.09 + b.between(-0.018, 0.018)); at += w;
    b.at([p.x + p.nx * off, -DEEP - 0.02 + row * h, p.z + p.nz * off], p.yaw, () => b.box(w - 0.022, h - 0.018, 0.22, { color: tinted(b, b.pick(TINTS), 0.08), kind: 'stone', wear: 0.12, bevel: 0.026 }));
  }
  // The coping: long stones, worn round where one sits.
  for (const s of [-1, 1]) for (let at = 0.1; at < LONG - 0.4;) {
    const step = b.between(0.85, 1.35), off = s * (HALF + 0.46), p = run(at + step / 2), p0 = run(at), p1 = run(at + step), w = Math.hypot(p1.x + p1.nx * off * 1.12 - p0.x - p0.nx * off * 1.12, p1.z + p1.nz * off * 1.12 - p0.z - p0.nz * off * 1.12) + 0.02; at += step;
    if (Math.abs(p.z - PLACE.bridge[1]) < 1.15) { b.at([p.x + p.nx * off, -0.12, p.z + p.nz * off], p.yaw, () => b.box(w, 0.2, 1.0, { color: 0xc6a67a, kind: 'stone' })); continue; }
    b.at([p.x + p.nx * off, -0.1 + b.between(-0.012, 0.012), p.z + p.nz * off], p.yaw + b.between(-0.012, 0.012), () => stone(b, w - 0.016, 0.26, 1.02, { color: tinted(b, b.pick(TINTS), 0.07), kind: 'stone', wear: 0.08 }, { round: 0.05, bites: 3, deep: 0.05 }, { cell: 0.1, error: 0.012 }), 0, b.between(-0.012, 0.012));
  }
  // Steps down into it, against the wall.
  for (const [s, side] of STEPS) for (let k = 0; k < 5; k++) { const p = run(s + k * 0.36), off = side * (HALF - 0.36); b.at([p.x + p.nx * off, -DEEP - 0.05, p.z + p.nz * off], p.yaw, () => stone(b, 0.375, DEEP - 0.12 - k * 0.205, 0.74, { color: tinted(b, 0xcdb186, 0.06), kind: 'stone', wear: 0.15 }, { round: 0.035, bites: 2 }, { cell: 0.085, error: 0.01 })); }
  // The mouth: a block the great pipe goes through, a ring of iron round it.
  b.at([-2.55, 0, 9.3], Math.PI / 2, () => {
    b.clay(carve(0.03, fuse(0.02, box(5.0, 2.55, 0.95, 0.12).at(0, -1.45, 0), box(5.3, 0.22, 1.15, 0.08).at(0, 1.02, 0), box(4.2, 1.35, 1.5, 0.12).at(0, -1.45, -0.8), box(0.62, 1.7, 0.36, 0.08).at(-2.0, -1.45, 0.5), box(0.62, 1.7, 0.36, 0.08).at(2.0, -1.45, 0.5)), prism(round(0.5, 0, -0.1), 0.1, 2)).uneven(0.018, 0.5, 4, 2), (x, y) => ({ color: y > 0.98 ? 0xc6a67a : Math.sin(x * 6) * Math.sin(y * 8 + x) > 0.75 ? 0xb8976a : 0xd2b78c, kind: 'stone', wear: 0.2 }), { cell: 0.085, error: 0.009 });
    b.at([0, -0.1, 0.46], 0, () => { b.clay(torus(0.5, 0.075).at(0, 0, 0, 0, Math.PI / 2), iron(LEAD, 0.4), { cell: 0.05 }); b.slab(disc(0.46, 0, 0, 24), 0.02, { color: 0x1d1512, kind: 'plain', ghost: true }); for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; b.at([Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.075], 0, () => b.lathe([[0.03, -0.02], [0.03, 0.02], [0, 0.03]], 6, iron(0x7c4227, 0.4)), Math.PI / 2); } });
    // Three drops cut in the stone.
    for (const [x, y, r] of [[-0.42, 0.7, 0.1], [0, 0.78, 0.12], [0.42, 0.7, 0.1]] as const) b.at([x, y, 0.485], 0, () => b.slab(drop(r), 0.02, { color: 0x3f7f86, kind: 'plain', wear: 0.4, ghost: true, bevel: 0.006 }));
  });
  // Where it leaves: under an arch, toward somebody else.
  const end = run(LONG - 0.8);
  b.at([end.x, 0, end.z], end.yaw + Math.PI / 2, () => b.clay(carve(0.04, box(5.4, 2.7, 0.9, 0.14).at(0, -1.45, 0), prism(archway(2.4, 1.75), -2, 2).at(0, -1.2, 0)).uneven(0.03, 0.6, 9, 2), { color: 0xc9ad80, kind: 'stone', wear: 0.25 }, { cell: 0.11 }));
}
export const drop = (r: number): P2[] => Array.from({ length: 18 }, (_, k) => { const a = (k / 18) * TAU, up = Math.max(0, Math.cos(a)); return [Math.sin(a) * r * (1 - 0.62 * up ** 2), Math.cos(a) * r + up ** 3 * r * 0.75] as P2; });
export const RISE = (t: number): number => 0.14 + 0.62 * Math.sin(t * Math.PI);
/** The little bridge: one arch, planks, a rail that everybody has touched. */
export function footbridge(b: Builder): void {
  b.at([PLACE.bridge[0], 0, PLACE.bridge[1]], Math.PI / 2, () => {
    const long = 5.8, line = (off: number, n = 22): P2[] => Array.from({ length: n + 1 }, (_, k) => [(k / n - 0.5) * long, RISE(k / n) + off]);
    for (const s of [-1, 1]) b.at([s * 0.93 + 0.13, 0, 0], -Math.PI / 2, () => b.slab([...line(-0.02), ...line(-0.34).reverse()], 0.26, { color: 0x9c4a34, kind: 'metal', wear: 0.35 }));
    for (let k = 0; k < 27; k++) { const t = (k + 0.5) / 27, slope = Math.atan2(RISE(t + 0.01) - RISE(t - 0.01), 0.02 * long); b.at([b.between(-0.025, 0.025), RISE(t) - 0.03, (t - 0.5) * long], b.between(-0.015, 0.015), () => b.box(2.12, 0.065, 0.2, { color: tinted(b, b.pick([0x9a6d47, 0x8a5f3f, 0xa77a52]), 0.08), kind: 'wood', wear: 0.3, bevel: 0.012 }), -slope); }
    for (const s of [-1, 1]) {
      for (let k = 0; k <= 9; k++) { const t = 0.03 + (k / 9) * 0.94, z = (t - 0.5) * long; b.tube([[s * 1.0, RISE(t) - 0.2, z], [s * 1.02, RISE(t) + 0.9, z]], 0.026, 7, iron(0xa83a2c, 0.35)); if (k < 9) { const c = t + 0.052; b.tube(curve([[s * 1.01, RISE(t) + 0.08, z], [s * 1.01, RISE(c) + 0.5, (c - 0.5) * long], [s * 1.01, RISE(t + 0.104) + 0.86, (t + 0.104 - 0.5) * long]], 8), 0.013, 5, iron(0xa83a2c, 0.35)); } }
      b.tube(Array.from({ length: 25 }, (_, k) => [s * 1.02, RISE(k / 24) + 0.91 + (k === 0 || k === 24 ? -0.09 : 0), (k / 24 - 0.5) * long * 1.01] as P3), 0.042, 9, iron(0xb2452f, 0.45));
      for (const e of [-1, 1]) b.at([s * 1.0, -0.12, e * long * 0.5], s, () => stone(b, 0.46, 0.62, 0.46, { color: tinted(b, 0xcdb186), kind: 'stone', wear: 0.1 }, {}, { cell: 0.08 }));
    }
  });
}

// --- Vessels -----------------------------------------------------------------------------------------------------

/** One of the two copper tanks, standing: 2.5 m, 1.12 m of radius. `hurt`: the one that fell. */
function vessel(b: Builder, hurt: boolean, ghost: boolean): void {
  const body = fuse(0.06, cylinder(1.1, 2.0, 0.12).at(0, 0.12, 0), ellipsoid(1.08, 0.5, 1.08).at(0, 2.05, 0));
  b.clay(hurt ? carve(0.12, body, ellipsoid(0.5, 0.6, 0.22).at(0.5, 1.5, 1.12, 0.4), ellipsoid(0.7, 0.3, 0.2).at(-0.6, 0.6, 1.02, -0.5)).uneven(0.02, 0.6, 5) : body.uneven(0.012, 0.6, 3), (x, y, z) => {
    const run = Math.sin(Math.atan2(z, x) * 9 + Math.sin(y * 2)) + 0.6 * Math.sin(Math.atan2(z, x) * 23), low = y < 0.3 + 0.08 * run;
    return { color: y > 1.55 && y < 1.86 ? 0xa83a2c : low ? 0x6d4430 : run > 0.55 ? GREEN : run > 0.1 ? 0x86917a : COPPER, kind: y > 1.55 && y < 1.86 ? 'plain' : 'copper', wear: 0.4, ghost };
  }, { cell: 0.09, error: 0.008 });
  for (const y of [0.16, 0.8, 1.45, 1.95]) { b.tube(Array.from({ length: 33 }, (_, k) => [Math.sin((k / 32) * TAU) * 1.11, y, Math.cos((k / 32) * TAU) * 1.11] as P3), 0.035, 6, iron(0x7c4a34, 0.4), false); if (!b.far) for (let k = 0; k < 26; k++) { const a = (k / 26) * TAU; b.at([Math.sin(a) * 1.145, y, Math.cos(a) * 1.145], a, () => b.lathe([[0.022, 0], [0.012, 0.014], [0, 0.017]], 6, iron(0x8a5a3c)), Math.PI / 2); } }
  b.at([0, 2.5, 0], 0, () => b.lathe([[0.3, -0.05], [0.3, 0.05], [0.24, 0.08], [0.24, 0.16], [0, 0.2]], 16, iron(0x7c4a34, 0.4)));
  b.at([0, 1.7, 1.09], 0, () => { for (const [x, y, r] of [[-0.24, 0, 0.07], [0, 0.03, 0.085], [0.24, 0, 0.07]] as const) b.at([x, y, -Math.abs(x) * 0.12], 0, () => b.slab(drop(r), 0.02, paint(0xf0dfbd, 0.3))); });
}
function trestle(b: Builder, h: number, broken = false): void {
  const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const, beam = { ...oak(0x7a5238, 0.4), ghost: false };
  legs.forEach(([x, z], k) => { const cut = broken && k > 1 ? 0.45 + 0.3 * (k - 2) : 1; timber(b, [x * 1.18, -0.2, z * 1.18], [lerp(x * 1.18, x * 0.9, cut), h * cut, lerp(z * 1.18, z * 0.9, cut)], 0.19, 0.19, beam); b.at([x * 1.2, swept(0, 0) - 0.15, z * 1.2], x, () => stone(b, 0.6, 0.34, 0.6, { color: 0xc9ad80, kind: 'stone' }, {}, { cell: 0.08 })); });
  for (const [k, n] of [[0, 1], [1, 2], [2, 3], [3, 0]] as const) if (!broken || k === 0) { const [ax, az] = legs[k], [bx, bz] = legs[n]; timber(b, [ax * 1.12, h * 0.16, az * 1.12], [bx * 0.94, h * 0.82, bz * 0.94], 0.07, 0.11, beam); timber(b, [bx * 1.12, h * 0.16, bz * 1.12], [ax * 0.94, h * 0.82, az * 0.94], 0.07, 0.11, beam); }
  if (broken) { b.at([1.7, 0.12, 2.0], 0.5, () => timber(b, [-1.2, 0, 0], [1.1, 0.1, 0.2], 0.18, 0.18, beam)); b.at([-0.5, 0.1, 1.7], 1.2, () => timber(b, [-0.9, 0, 0], [0.9, 0.05, 0], 0.16, 0.16, beam)); return; }
  b.at([0, h - 0.02, 0], 0, () => { for (let k = 0; k < 13; k++) b.at([0, 0, -1.26 + k * 0.21], 0, () => b.box(2.7 + b.between(-0.08, 0.08), 0.08, 0.19, { ...beam, color: tinted(b, 0x8f6644, 0.1), bevel: 0.012 })); });
}
export function towers(b: Builder): void {
  b.at([PLACE.tower[0], 0, PLACE.tower[1]], 0.1, () => {
    trestle(b, 2.6); b.at([0, 2.66, 0], 0.4, () => vessel(b, false, false), 0, 0, 1.12);
    // The hat over it, against the sun; a ladder.
    b.at([0, 5.35, 0], 0.2, () => { b.sheet((u, v) => { const a = (1 - u) * TAU, r = 0.05 + v * 1.62; return [Math.sin(a) * r, 0.75 - 0.72 * v ** 1.25 + 0.05 * Math.sin(a * 10) * v, Math.cos(a) * r]; }, 40, 6, 0.035, { color: 0x8a6f5c, kind: 'metal', wear: 0.5 }, { color: 0x5c4232, kind: 'metal' }); b.at([0, 0.72, 0], 0, () => b.lathe([[0.1, 0], [0.06, 0.12], [0.02, 0.4], [0, 0.42]], 8, iron(0xa83a2c))); for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.4; b.tube([[Math.sin(a) * 1.1, -0.5, Math.cos(a) * 1.1], [Math.sin(a) * 1.1, 0.35, Math.cos(a) * 1.1]], 0.03, 6, iron(0x5c4232)); } });
    for (const x of [-0.24, 0.24]) timber(b, [x + 1.55, 0, 0.55], [x + 1.4, 4.4, 0.2], 0.06, 0.08, oak(0x8a6545)); for (let k = 0; k < 13; k++) b.tube([[1.28 - k * 0.011, 0.3 + k * 0.32, 0.53 - k * 0.025], [1.82 - k * 0.011, 0.3 + k * 0.32, 0.53 - k * 0.025]], 0.022, 6, oak(0x9a7350));
  });
  b.at([-24.6, 0, 0.6], -0.3, () => trestle(b, 2.5, true));
  for (const [x, z] of [[-24.6, 2.8], [-23.2, 2.2], [-22.6, 4.4]] as const) pebble(b, x, z, 0.17);
}
/** The great tank of enamel by the road, on its four legs: with the sign, what tells the relay from the desert at three hundred metres. Empty for eleven years. */
export function beacon(b: Builder): void {
  const [x, z] = PLACE.beacon, base = 9.0, tall = 4.0, r = 2.35, red = 0xb23a2b, cream = 0xf4e8cf, rust = iron(0x6b4334, 0.45), legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  const leg = (k: number, t: number): P3 => [legs[k][0] * lerp(2.45, 1.5, t), lerp(-0.3, base, t), legs[k][1] * lerp(2.45, 1.5, t)];
  b.at([x, swept(x, z), z], 0.35, () => {
    for (let k = 0; k < 4; k++) {
      b.tube([leg(k, 0), leg(k, 0.5), leg(k, 1)], 0.15, 8, { color: 0x6b4334, kind: 'metal', wear: 0.4 });
      b.at([legs[k][0] * 2.45, -0.3, legs[k][1] * 2.45], 0, () => b.lathe([[0.62, 0], [0.6, 0.5], [0.42, 0.62], [0, 0.64]], 10, { color: 0xcdb48d, kind: 'stone', wear: 0.25 }));
      const n = (k + 1) % 4;
      for (const [low, high] of [[0.06, 0.5], [0.52, 0.96]] as const) { b.tube([leg(k, low), leg(n, high)], 0.045, 5, rust); b.tube([leg(n, low), leg(k, high)], 0.045, 5, rust); }
      b.tube([leg(k, 0.51), leg(n, 0.51)], 0.075, 6, rust);
    }
    // The pipe down its middle; the floor round the tank, its rail.
    b.tube([[0, -0.2, 0], [0, base, 0]], 0.2, 10, { color: LEAD, kind: 'metal', wear: 0.35 });
    b.at([0, base - 0.12, 0], 0, () => b.lathe([[0, 0], [2.95, 0], [2.95, 0.14], [0, 0.14]], 28, oak(0x7a5238, 0.4)));
    const hoop = (h: number, far: number, thick: number, look: Look) => b.tube(Array.from({ length: 33 }, (_, k) => [Math.sin((k / 32) * TAU) * far, h, Math.cos((k / 32) * TAU) * far] as P3), thick, 6, look, false);
    hoop(base + 0.85, 2.88, 0.035, rust); for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU; b.tube([[Math.sin(a) * 2.88, base, Math.cos(a) * 2.88], [Math.sin(a) * 2.88, base + 0.85, Math.cos(a) * 2.88]], 0.028, 5, rust); }
    // Enamel, in three coats: a red foot, the white, a red collar under the hat.
    const coat = (from: number, to: number, color: number, out = 0) => b.at([0, base, 0], 0, () => b.lathe([[r + out - 0.03, from], [r + out, from + 0.03], [r + out, to - 0.03], [r + out - 0.03, to]], 36, { color, kind: 'plain', wear: 0.22 }));
    coat(0, 0.62, red); coat(0.62, tall - 0.42, cream); coat(tall - 0.42, tall, red);
    for (const h of [0.62, tall - 0.42]) hoop(base + h, r + 0.02, 0.05, iron(0x8a5a3c, 0.4));
    b.at([0, base + tall, 0], 0, () => { b.lathe([[r + 0.42, -0.1], [r + 0.42, 0], [1.2, 1.12], [0.28, 1.72], [0.22, 1.95], [0, 2.0]], 24, { color: 0x4f9a8b, kind: 'copper', wear: 0.3 }); b.tube([[0, 1.9, 0], [0, 3.0, 0]], 0.04, 5, rust); });
    // One great drop on each of its sides, bent as the iron is.
    const shape = drop(0.98), tail = Math.max(...shape.map(([, y]) => y));
    for (let side = 0; side < 4; side++) b.sheet((u, v) => {
      const y = -0.98 + v * (tail + 0.98), round = y < 0 ? Math.sqrt(Math.max(0, 1 - (y / 0.98) ** 2)) : Math.max(0, 1 - y / tail) ** 0.8, a = side * Math.PI / 2 + ((0.5 - u) * -2 * 0.98 * round) / r, far = r + 0.035;
      return [Math.sin(a) * far, base + 1.72 + y, Math.cos(a) * far];
    }, 8, 12, 0.02, { color: 0x1f8794, kind: 'plain', wear: 0.12, ghost: true });
    // Its ladder, on the side of the court.
    for (const s of [-0.24, 0.24]) b.tube([[-2.95, 0, s], [-2.95, base + 0.9, s]], 0.035, 5, rust); for (let k = 0; k < 24; k++) b.tube([[-2.95, 0.4 + k * 0.38, -0.24], [-2.95, 0.4 + k * 0.38, 0.24]], 0.022, 4, rust);
  });
}
/** The one that fell, along x, around its middle. */
export function fallen(b: Builder): void {
  b.at([0, 0, 0], 0, () => b.at([0, -1.25, 0], 0.4, () => vessel(b, true, true)), 0, -Math.PI / 2);
  b.tube(curve([[1.42, 0.3, 0.28], [1.75, 0.3, 0.2], [1.75, 0.3, -0.2], [1.42, 0.3, -0.28]], 12), 0.055, 8, iron(HUE.brass, 0.3));
}

// --- Pipes and pump ----------------------------------------------------------------------------------------------

function pipe(b: Builder, points: P3[], r: number, color = COPPER, each = 2.6): void {
  const line = bent(points, r * 2.4); b.tube(line, r, 14, { color, kind: 'copper', wear: 0.35 });
  let far = each / 2; for (let k = 1; k < line.length; k++) { const [a, c] = [line[k - 1], line[k]], long = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]); while (far < long) { const t = far / long, at = (e: number): P3 => [lerp(a[0], c[0], t) + ((c[0] - a[0]) / long) * e, lerp(a[1], c[1], t) + ((c[1] - a[1]) / long) * e, lerp(a[2], c[2], t) + ((c[2] - a[2]) / long) * e]; b.tube([at(-0.07), at(-0.012)], r * 1.4, 14, iron(0x7c4a34, 0.4)); b.tube([at(0.012), at(0.07)], r * 1.4, 14, iron(0x7c4a34, 0.4)); far += each; } far -= long; }
}
export function pipes(b: Builder): void {
  const top = ROOF + 0.64, [vx, vz] = PLACE.valve;
  pipe(b, [[-19.5, 2.75, 0], [-19.5, 1.1, 0], [-18.1, 1.1, 0], [-18.1, 1.1, -7.6], [-18.1, top, -7.6], [-9, top, vz], [-9, ROOF - 0.2, vz]], 0.14);
  // It climbs over whoever comes from the road to the station.
  pipe(b, [[-18.1, 1.1, -0.6], [-17.9, 1.1, 0.7], [-17.85, 2.55, 0.8], [-17.7, 2.55, 5], [-17.7, 1.1, 5.1], [-17.7, 1.1, 6.6], [-17.3, 0.9, 6.9]], 0.14);
  for (const [x, z] of [[-18.1, -2.6], [-18.1, -5.4], [-17.95, 0.35], [-17.7, 5.5]] as const) b.at([x, swept(x, z), z], 0, () => { b.box(0.34, 0.95, 0.4, { color: 0xc9ad80, kind: 'stone', wear: 0.2, bevel: 0.03 }); });
  for (const x of [-15.2, -11.2]) b.at([x, ROOF, lerp(-7.6, vz, (x + 18.1) / 9.1)], 0, () => { for (const s of [-1, 1]) timber(b, [0, 0, s * 0.32], [0, 0.55, s * 0.1], 0.08, 0.08, oak()); });
  // The valve of the roof: its body on the pipe, the stem on which the wheel turns.
  b.at([vx, top, vz], 0, () => { b.clay(fuse(0.05, ellipsoid(0.3, 0.27, 0.27), cylinder(0.13, 0.42).at(0, 0, 0), cylinder(0.24, 0.07).at(0, 0.24, 0)), { color: 0x7c4a34, kind: 'metal', wear: 0.35 }, { cell: 0.045 }); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; b.at([Math.sin(a) * 0.19, 0.31, Math.cos(a) * 0.19], 0, () => b.lathe([[0.028, 0], [0.028, 0.03], [0, 0.04]], 6, iron(HUE.brass, 0.2))); } });
  // The great one, in front, with its gap; the feet it lies on.
  const [bx, bz] = PLACE.break, big: Look = { color: LEAD, kind: 'metal', wear: 0.32 }, at = (x: number): P3 => [x, 0.42, bz - 0.7 * (1 - smooth((x + 15.6) / 6))];
  for (const [from, to] of [[-16.2, bx - 0.55], [bx + 0.55, -2.6]] as const) { b.tube(Array.from({ length: 12 }, (_, k) => at(lerp(from, to, k / 11))), 0.38, 22, big, false); for (let x = from + 0.8; x < to - 0.3; x += 1.75) for (const e of [-0.05, 0.05]) b.tube([at(x + e - 0.042), at(x + e + 0.042)], 0.47, 22, iron(0x7c4a34, 0.45)); }
  for (const x of [-13.2, -10, -5]) b.at([x, -0.1, at(x)[2]], 0, () => b.clay(carve(0.02, box(0.55, 0.62, 1.15, 0.06), cylinder(0.4, 2).at(-1, 0.52, 0, 0, 0, -Math.PI / 2)), { color: 0xc9ad80, kind: 'stone', wear: 0.2 }, { cell: 0.06 }));
}
const smooth = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
/** The hook over the edge of the roof, where a grapple holds. */
export function hook(b: Builder): void {
  b.at([PLACE.hook[0], ROOF, PLACE.hook[1]], 0, () => {
    b.tube(bent([[0.3, 0, -1], [0.3, 1.75, -0.9], [0, 1.77, 0.3]], 0.35), 0.06, 9, iron(0x7c4a34, 0.4)); b.tube([[0.3, 0.1, -0.2], [0.26, 1.7, -0.62]], 0.035, 7, iron(0x7c4a34, 0.4));
    b.at([0, 1.57, 0.25], 0, () => b.clay(torus(0.2, 0.045).at(0, 0, 0, 0, Math.PI / 2), { color: 0xd9a441, kind: 'metal', wear: 0.2, ghost: true }, { cell: 0.03 }));
  });
}
/** The pump of the relay, under a leaf of its own; the gauge that has said zero for eleven years. */
export function pump(b: Builder): void {
  b.at([PLACE.pump[0], 0, PLACE.pump[1]], 0, () => {
    b.clay(box(3.1, 0.5, 2.6, 0.12).at(0, -0.22, 0).uneven(0.02, 0.5, 3, 2), { color: 0xcdb48d, kind: 'stone', wear: 0.25 }, { cell: 0.08 });
    b.at([0, 0.28, 0], 0, () => {
      b.clay(fuse(0.05, cylinder(0.52, 0.95, 0.08), ellipsoid(0.5, 0.42, 0.5).at(0, 0.98, 0), cylinder(0.64, 0.12, 0.03), cylinder(0.6, 0.1, 0.03).at(0, 0.9, 0), capsule([0.3, 0.45, 0.2], [0.98, 0.3, 0.62], 0.29), capsule([-0.35, 0.62, -0.2], [-0.75, 0.62, -0.45], 0.2)).uneven(0.006, 0.3, 4), (x, y, z) => ({ color: y > 1.0 && y < 1.1 ? HUE.brass : Math.sin(x * 9 + y * 4) * Math.sin(z * 8 - y * 5) > 0.8 ? 0x7a4632 : 0xad3a29, kind: 'metal', wear: 0.3 }), { cell: 0.05, error: 0.005 });
      b.tube(curve([[0.95, 0.3, 0.6], [1.3, 0.16, 1.05], [1.6, 0.14, 1.25]], 8), 0.3, 16, iron(LEAD, 0.35), false);
      b.at([0, 0.66, 0.5], 0, () => { b.at([0, 0, 0], 0, () => b.lathe([[0.25, 0], [0.26, 0.09], [0.22, 0.1], [0.2, 0.07], [0, 0.07]], 24, iron(HUE.brass, 0.2)), Math.PI / 2); b.at([0, 0, 0.072], 0, () => { b.slab(disc(0.2, 0, 0, 24), 0.006, { color: 0xf0e4c8, kind: 'plain', ghost: true, front: true, bevel: 0 }); for (let k = 0; k < 9; k++) { const a = -2.2 + k * 0.55; b.at([Math.sin(a) * 0.16, Math.cos(a) * 0.16, 0.008], 0, () => b.slab(rectangle(0.012, 0.04), 0.003, paint(k > 6 ? 0xa83a2c : 0x3a2418)), 0, -a); } b.at([0, 0, 0.012], 0, () => b.slab(stroke([[0.02, 0.015], [-0.12, -0.08]], () => 0.012), 0.004, paint(0xa83a2c))); }); });
      // Its great arm, up, waiting.
      b.at([0, 1.36, 0], -0.5, () => { b.box(0.16, 0.34, 0.2, iron(0x6b4334)); timber(b, [-0.35, 0.22, 0], [1.5, 0.72, 0], 0.08, 0.11, iron(0x6b4334, 0.4)); b.tube([[1.5, 0.72, -0.24], [1.5, 0.72, 0.24]], 0.035, 8, oak(0xa5733f)); b.tube([[-0.33, 0.24, 0], [-0.33, -0.2, 0]], 0.03, 7, iron(HUE.brass)); });
    });
    for (const [x, z] of [[-1.3, -1.0], [1.35, -1.05]] as const) b.tube(bent([[x, 0.2, z], [x, 2.35, z], [x * 0.7, 2.85, z + 0.6]], 0.4), (t) => 0.075 - 0.03 * t, 9, { color: 0x7c4227, kind: 'metal', wear: 0.4 });
    const w = (v: number) => 1.75 * Math.sin(Math.PI * Math.min(1, 0.08 + 0.92 * v) ** 0.8) ** 0.75 + 0.02;
    b.sheet((u, v) => { const p = 1 - u * 2; return [p * w(v) * 1.05, 2.75 + 0.62 * v ** 1.5 + 0.3 * Math.abs(p) ** 1.7 - 0.12 * Math.exp(-((p * 6) ** 2)), -1.75 + v * 3.9]; }, 14, 14, 0.045, { color: 0x79ab97, kind: 'copper', wear: 0.35 }, { color: 0xa65a32, kind: 'copper', wear: 0.3 }, (u, v) => (Math.sin(v * 21 + Math.abs(u - 0.5) * 16) > 0.86 ? 0x5b8f80 : Math.sin(u * 13 + v * 7) > 0.9 ? 0xa5633c : 0x79ab97));
    b.tube(Array.from({ length: 13 }, (_, k) => { const v = k / 12; return [0, 2.62 + 0.62 * v ** 1.5, -1.8 + v * 3.95] as P3; }), (t) => 0.09 * (1 - t) + 0.025, 8, iron(0x80452a, 0.35));
    b.at([0, 2.9, 0.4], 0, () => lantern(b, 0.3, 1.05, 1.2, 7));
  });
}
export function wheel(b: Builder): void {
  b.lathe([[0.05, -0.36], [0.05, 0.03], [0.09, 0.05], [0.05, 0.1], [0, 0.11]], 10, iron(HUE.brass, 0.1));
  b.tube(Array.from({ length: 31 }, (_, k) => { const a = (k / 30) * TAU; return [Math.sin(a) * 0.42, 0.012 * Math.sin(a * 6), Math.cos(a) * 0.42] as P3; }), 0.045, 10, iron(0xb8392a, 0.15), false);
  for (let k = 0; k < 5; k++) { const a = (k * TAU) / 5; b.tube(curve([[Math.sin(a) * 0.05, 0.05, Math.cos(a) * 0.05], [Math.sin(a + 0.15) * 0.22, 0.045, Math.cos(a + 0.15) * 0.22], [Math.sin(a) * 0.41, 0, Math.cos(a) * 0.41]], 6), 0.027, 7, iron(0xb8392a, 0.15)); }
}
/** The red one, bolted. Around its middle, along x. */
export function coupling(b: Builder): void {
  const red: Look = { color: 0xc0392a, kind: 'metal', wear: 0.04, ghost: true };
  b.at([0.74, 0, 0], 0, () => b.lathe([[0.38, 0], [0.45, 0.01], [0.45, 1.47], [0.38, 1.48]], 26, red), 0, Math.PI / 2);
  for (const x of [-0.7, -0.24, 0.24, 0.7]) { b.at([x + 0.055, 0, 0], 0, () => b.lathe([[0.4, 0], [0.565, 0], [0.58, 0.015], [0.58, 0.095], [0.565, 0.11], [0.4, 0.11]], 26, red), 0, Math.PI / 2); for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; b.tube([[x - 0.1, Math.cos(a) * 0.52, Math.sin(a) * 0.52], [x + 0.1, Math.cos(a) * 0.52, Math.sin(a) * 0.52]], 0.03, 6, iron(HUE.brass, 0.05)); } }
}
/** Torn lips round the gap, sand in its mouth. */
export function burst(b: Builder): void {
  b.at([PLACE.break[0], 0.42, PLACE.break[1]], 0, () => { for (const s of [-1, 1]) for (let k = 0; k < 11; k++) {
    const a = (k / 11) * TAU, c = a + 0.55, long = b.between(0.16, 0.55), out = b.between(0.05, 0.34);
    b.sheet((u, v) => { const t = a + (c - a) * (s > 0 ? u : 1 - u), r = 0.38 + out * v * v; return [s * (0.62 - long * v * (1 - Math.abs(u - 0.5) * 1.5)), Math.cos(t) * r, Math.sin(t) * r]; }, 5, 6, 0.022, { color: 0x7d5a48, kind: 'metal', wear: 0.55, ghost: true });
  } });
  skirt(b, PLACE.break[0], PLACE.break[1] + 0.1, 0.5, 0.26, 0.9);
}

// --- Roots -------------------------------------------------------------------------------------------------------

/** A root is several that hold one another: strands turning round the same line, thin ones that leave it. */
export function root(b: Builder, points: P3[], r: number, { strands = 4, whips = 4, ghost = false }: { strands?: number; whips?: number; ghost?: boolean } = {}): void {
  const line = curve(points, 30);
  for (let n = 0; n < strands; n++) {
    const turn = (n / strands) * TAU, spin = b.between(2.4, 4) * (n % 2 ? 1 : 0.7), own = r * b.between(0.5, 0.72), tone = tinted(b, b.pick([0x6d4a34, 0x7d573c, 0x5c3f2e, 0x8a6546]), 0.08);
    b.tube(line.map(([x, y, z], k) => { const t = k / 30, a = turn + spin * t, off = r * 0.55 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.9)); return [x + Math.cos(a) * off * 0.7, y + Math.sin(a) * off, z + Math.cos(a) * off * 0.7] as P3; }), (t) => own * Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.72)) ** 0.6 * (1 + 0.13 * Math.sin(t * 31 + n * 2) + 0.08 * Math.sin(t * 73 + n)), 9, { color: tone, kind: 'wood', wear: 0.25, ghost: ghost || n > 0 });
  }
  for (let n = 0; n < whips; n++) { const [x, y, z] = line[Math.floor(b.between(5, 26))], a = b.random() * TAU, out = r * b.between(2.4, 5); b.tube(curve([[x, y, z], [x + Math.sin(a) * out * 0.5, y + r * b.between(0.4, 1.6), z + Math.cos(a) * out * 0.5], [x + Math.sin(a + 0.5) * out, Math.max(-0.1, y - r * 1.5), z + Math.cos(a + 0.5) * out]], 9), (t) => r * 0.22 * (1 - 0.85 * t), 5, { color: 0x7d573c, kind: 'wood', ghost: true }); }
}
const GRIP: [P3[], number][] = [
  [[[-2.6, -0.3, 1.6], [-1.1, 0.7, 1.05], [0.1, 1.15, 0.8], [0.75, 0.75, 0.3], [1.7, -0.2, -0.6]], 0.2], [[[2.8, -0.3, 1.5], [1.4, 0.85, 1.0], [0.1, 0.75, 0.92], [-0.8, 1.3, 0.3], [-1.3, 0.2, -1]], 0.17], [[[-1.8, -0.3, -1.6], [-0.8, 1.2, -0.7], [0.0, 1.78, 0.2], [0.8, 1.2, 0.8], [1.3, -0.2, 1.9]], 0.15],
];
/** Those that hold the pump: one goes at each pull. */
export function grip(b: Builder, k: number): void { b.at([PLACE.pump[0], 0, PLACE.pump[1]], 0, () => root(b, GRIP[k][0], GRIP[k][1], { ghost: true, whips: 5 })); }
/** Those of the foreground: they broke the pipe, and stay as a memory. */
export function greatRoots(b: Builder): void {
  root(b, [[-23.5, -0.6, 13.6], [-19, 0.75, 11.7], [-14.5, 1.1, 10.3], [-11, 0.8, 9.4], [-8.6, 0.25, 10.2], [-6.4, -0.6, 11.8]], 0.44, { strands: 6, whips: 9 });
  root(b, [[-21, -0.6, 11], [-17, 0.4, 12.1], [-12.8, 0.35, 11.3], [-9.4, 0.98, 9.5], [-7.7, 0.45, 8.1], [-4.4, -0.5, 7.3]], 0.34, { strands: 5, whips: 8 });
  root(b, [[-16, -0.6, 14.2], [-12, 0.6, 12.4], [-9, 0.3, 11.6], [-5, 0.22, 11.4], [-1.2, -0.5, 12.6]], 0.27, { strands: 4, whips: 8 });
  for (const [x, z] of [[-14, 11.8], [-9.8, 11.0], [-18.4, 12.6], [-6.4, 12.0]] as const) skirt(b, x, z, 0.7, 0.22, 0.8);
}

// --- What one carries --------------------------------------------------------------------------------------------

/** Dédé's starter: a jar of glass, its cloth, its string, a face drawn on it. */
export function jar(b: Builder): void {
  b.lathe([[0, 0], [0.135, 0], [0.158, 0.03], [0.16, 0.25], [0.115, 0.32], [0.115, 0.37], [0, 0.37]], 22, { color: 0xeadbb2, kind: 'plain', ghost: true, glow: 0.08 });
  b.sheet((u, v) => { const a = (1 - u) * TAU, r = 0.02 + v * 0.17; return [Math.sin(a) * r, v < 0.7 ? 0.405 - v * v * 0.03 : 0.39 - (v - 0.7) * 0.28 + 0.012 * Math.sin(a * 9), Math.cos(a) * r]; }, 28, 7, 0.006, { color: 0xb8392a, kind: 'cloth', ghost: true });
  b.tube(Array.from({ length: 17 }, (_, k) => [Math.sin((k / 16) * TAU) * 0.125, 0.345, Math.cos((k / 16) * TAU) * 0.125] as P3), 0.008, 5, { color: 0xc9a66a, kind: 'straw', ghost: true }, false);
  b.at([0, 0.15, 0.158], 0, () => { b.slab(rectangle(0.13, 0.09, 0.01), 0.004, paint(0xf3ead2)); for (const x of [-0.025, 0.025]) b.at([x, 0.012, 0.005], 0, () => b.slab(disc(0.007, 0, 0, 8), 0.002, paint(0x3a2418))); b.at([0, -0.012, 0.005], 0, () => b.slab(stroke([[-0.025, 0], [0, -0.012], [0.025, 0]], () => 0.004), 0.002, paint(0x3a2418))); });
}
/** What grows on both sides of the water as soon as it has gone by. */
export function banks(b: Builder): void {
  const clear = (x: number, z: number) => Math.abs(z - PLACE.bridge[1]) < 1.5 && Math.abs(x - 12) < 4.5;
  for (let k = 0; k < 150; k++) {
    const s = LONG * b.random() ** 1.05, side = b.pick([-1, 1]), off = side * b.between(2.25, 3.3), p = run(s), x = p.x + p.nx * off, z = p.z + p.nz * off;
    if (clear(x, z) || STEPS.some(([at, w]) => w === side && Math.abs(at - s) < 1.6) || (side > 0 && s > 1 && s < 11 && b.random() < 0.55)) continue;
    tuft(b, x, z, b.between(0.3, 0.75), { count: 9, flower: k % 4 === 0 ? b.pick([0xc83a5e, 0xe2b13c, 0xf1e6cf, 0xd9628a]) : 0 });
  }
  for (let k = 0; k < 24; k++) { const s = 7 + (LONG - 10) * b.random(), p = run(s), off = b.pick([-1, 1]) * 0.98; if (STEPS.some(([at]) => Math.abs(at - s) < 2.6) || clear(p.x, p.z)) continue; reed(b, p.x + p.nx * off, -DEEP + 0.1, p.z + p.nz * off, b.between(0.9, 1.6)); }
  // Leaves flat on the water, a flower on some.
  for (let k = 0; k < 26; k++) { const s = 9 + (LONG - 12) * b.random(), p = run(s), off = b.between(-0.8, 0.8), a = b.random() * 6, r = b.between(0.1, 0.2), y = -0.44; if (b.far && k % 2) continue; b.blade([p.x + p.nx * off, y, p.z + p.nz * off], a, 0.02, r * 2, r * 1.7, 0.06, 0x4f7a3a, 0x86a84c, 3); if (k % 5 === 0) b.bud([p.x + p.nx * off, y + 0.08, p.z + p.nz * off], 0.07, 0.1, 0xe79ab0, [p.x + p.nx * off, y, p.z + p.nz * off]); }
}
export { chain, crate, LONG };
