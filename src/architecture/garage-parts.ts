import { door } from './buildings';
import { arch, bent, curve, disc, rectangle, stroke, type Builder, type Look, type P2, type P3 } from './mesh';
import * as parts from './parts';

const P = parts.PAINT;
/**
 * The garage of Pete is his portrait: a sombrero for a roof, two round windows, a moustache over the door, and the door
 * is his poncho. Front at z = 0 looking along +z, centred on the door of the vehicles. Metres.
 */
export const HALL = { w: 11, d: 13, h: 5.7, wall: 0.35, ceiling: 5.3, floor: 0.06 };
export const WING = { from: -11.2, to: -5.5, front: -1.6, back: -10.6, h: 3.2 };
export const GATE = { w: 4.4, h: 3.35, z: -0.44, panels: 6 };
export const BAY = { z: -7.4, post: 2.2 };
/** Where a sheet of paper hangs: its middle, its size, the way it faces. */
export interface Spot { at: P3; w: number; h: number; yaw: number; pitch?: number }
export const MAP: Spot = { at: [0, 2.72, -12.53], w: 3.75, h: 2.5, yaw: 0 };

/** Middle of the board over the wing. */
export const SIGN: P3 = [-8.9, 4.28, -1.42];

const GREEN = 0x93a873, LINING = 0xe9d5aa, FLOOR = 0xb9ab96, STRAW = 0xdcb264, DARK = 0x3b2a21;
const ghost = { ghost: true } as const, iron: Look = { color: P.iron, kind: 'metal', ghost: true };
const flat = (b: Builder, at: P3, draw: () => void) => b.at(at, 0, draw, -Math.PI / 2);

/** A wall seen from both sides: its coat outside, a lining and a red foot inside. `foot`: where the foot is broken, in x. */
function shell(b: Builder, at: P3, yaw: number, w: number, h: number, outer: number, openings: parts.Opening[], gaps: [number, number][] = [], inner = w - 0.4): void {
  b.at(at, yaw, () => {
    parts.wall(b, w, h, { color: outer, bevel: 0.05 }, openings, HALL.wall);
    b.at([0, 0, -HALL.wall - 0.012], Math.PI, () => {
      b.slab(rectangle(inner, h - 0.1, 0, 0, h / 2), 0.012, { color: LINING, wear: -0.12, bevel: 0, front: true, ghost: true }, openings.map(({ outline }) => outline.map(([x, y]) => [-x, y] as P2)));
      let from = -inner / 2;
      for (const [a, c] of [...gaps.map(([p, q]) => [-q, -p] as const).sort((p, q) => p[0] - q[0]), [inner / 2, 0] as const]) {
        if (a - from > 0.1) b.at([(from + a) / 2, 0, 0.012], 0, () => { b.slab(rectangle(a - from, 1.05, 0, 0, 0.525), 0.02, { color: P.brick, wear: 0.05, bevel: 0.008, front: true, ghost: true }); b.slab(rectangle(a - from, 0.05, 0, 0, 1.12), 0.02, { color: P.turquoise, bevel: 0.005, front: true, ghost: true }); });
        from = c;
      }
    });
  });
}

export function building(b: Builder): void {
  const { w, d, h, ceiling } = HALL, r = 0.55, middle = -d / 2;
  // --- Floor
  flat(b, [0, 0, middle], () => b.slab(rectangle(w - 0.1, d - 0.1, 0.4), HALL.floor, { color: FLOOR, kind: 'stone', bevel: 0.03 }));
  flat(b, [0, 0, 0.35], () => b.slab(rectangle(GATE.w + 1.2, 1.1, 0.1), HALL.floor - 0.015, { color: P.stone, kind: 'stone', bevel: 0.04 }));
  const wide = WING.to - WING.from, deep = WING.front - WING.back, wx = (WING.from + WING.to) / 2, wz = (WING.front + WING.back) / 2;
  flat(b, [wx + 0.1, 0, wz], () => b.slab(rectangle(wide, deep - 0.1), HALL.floor + 0.012, { color: P.clay, kind: 'stone', bevel: 0.03 }));
  for (let i = 0; i < 9; i++) for (let j = 0; j < 14; j++) if ((i + j) % 2) flat(b, [WING.from + 0.65 + i * 0.6, HALL.floor + 0.012, WING.back + 0.65 + j * 0.6], () => b.slab(rectangle(0.585, 0.585), 0.006, { color: i % 3 === 1 && j % 3 === 1 ? P.turquoise : 0xc77a52, kind: 'stone', bevel: 0, front: true, fine: true, ...ghost }));

  // --- Walls of the hall
  const gate = arch(GATE.w, GATE.h, 0, 0.02, 0.5, 14), passage = arch(3.8, 2.7, 0.4, 0.02, 1.1, 16);
  const high = (x: number): parts.Opening => ({ outline: arch(1.7, 1.5, x, 3.3, 0.7, 12), bars: [3, 2], frame: P.sea, lit: 1, sill: true });
  shell(b, [0, 0, 0], 0, w - 2 * r, h, GREEN, [{ outline: gate, fill: 'open' }, ...[-1, 1].map((s): parts.Opening => ({ outline: disc(0.52, s * 1.55, 4.72, 24), bars: [2, 2], frame: P.gold, lit: 1 }))], [[-2.25, 2.25]], w - 0.8);
  shell(b, [0, 0, -d], Math.PI, w - 2 * r, h, GREEN, [], [], w - 0.8);
  shell(b, [w / 2, 0, middle], Math.PI / 2, d - 2 * r, h, GREEN, [high(-3.3), high(0), high(3.3)], [], d - 0.8);
  shell(b, [-w / 2, 0, middle], -Math.PI / 2, d - 2 * r, h, GREEN, [{ outline: passage, fill: 'open' }, { outline: arch(1.7, 1.5, -4.2, 3.55, 0.7, 12), bars: [3, 2], frame: P.sea, lit: 1 }, { outline: arch(1.7, 1.5, 4.2, 3.55, 0.7, 12), bars: [3, 2], frame: P.sea, lit: 1 }], [[-1.52, 2.32]], d - 0.8);
  for (const sx of [-1, 1]) for (const sz of [0, 1]) {
    b.at([sx * (w / 2 - r), 0, sz ? -d + r : -r], sz ? (sx > 0 ? Math.PI / 2 : Math.PI) : sx > 0 ? 0 : -Math.PI / 2, () => { b.lathe([[r, 0], [r, h]], 8, { color: GREEN }, Math.PI / 2); b.lathe([[r + 0.045, 0], [r + 0.045, 0.8], [r, 0.82]], 8, { color: P.red, wear: 0.15, ghost: true }, Math.PI / 2); });
    b.at([sx * (w / 2 - 0.4), 0, sz ? -d + 0.5 : -0.5], 0, () => b.box(0.42, h - 0.1, 0.42, { color: LINING, wear: -0.1 }));
  }
  // The red foot outside, and the ribs of a cactus between the openings.
  for (const s of [-1, 1]) b.at([s * 3.6, 0, 0], 0, () => b.slab(rectangle(2.7, 0.8, 0, 0, 0.4), 0.045, { color: P.red, bevel: 0.02, wear: 0.15, front: true, ...ghost }));
  for (const [x, z, yaw, long] of [[w / 2, middle, Math.PI / 2, d - 1.1], [0, -d, Math.PI, w - 1.1], [-w / 2, -11.8, -Math.PI / 2, 2.2]] as const) b.at([x, 0, z], yaw, () => b.slab(rectangle(long, 0.8, 0, 0, 0.4), 0.045, { color: P.red, bevel: 0.02, wear: 0.15, front: true, ...ghost }));
  // Beams come through the walls: his thorns.
  for (const z of [-1.4, -3.05, -9.9, -11.6]) b.tube([[-w / 2 - 0.55, ceiling - 0.16, z], [w / 2 + 0.55, ceiling - 0.16, z]], 0.13, 8, { color: P.plank, kind: 'wood', ...ghost });
  for (const x of [-4.4, -2.9, 2.9, 4.4]) b.tube([[x, ceiling - 0.02, 0.5], [x, ceiling - 0.02, -0.4]], 0.11, 8, { color: P.plank, kind: 'wood', ...ghost });
  for (const x of [-4, -2, 0, 2, 4]) b.tube([[x, ceiling - 0.02, -d - 0.5], [x, ceiling - 0.02, -d + 0.3]], 0.11, 8, { color: P.plank, kind: 'wood', ...ghost });
  // Ceiling of planks around the skylight.
  flat(b, [0, ceiling, middle], () => b.slab(rectangle(w - 0.5, d - 0.5), 0.35, { color: 0xb98a55, kind: 'wood', bevel: 0.02 }, [disc(2.8, 0, 0, 36)]));
  b.at([0, 0, middle], 0, () => b.lathe([[2.78, ceiling + 0.4], [2.78, ceiling - 0.1], [2.98, ceiling - 0.1], [3.0, ceiling]], 36, { color: P.red, kind: 'wood', ...ghost }));

  face(b);
  b.at([0, h + 0.14, middle], 0, () => sombrero(b), 0.02, -0.05);

  // --- The wing: the office at the front, the hammock at the back, under a garden
  const pane = (x: number, y: number, size: number): parts.Opening => ({ outline: disc(size, x, y, 30), bars: [3, 3], frame: P.wood, lit: 1 });
  // From the round corner to the wall of the hall.
  const cx = (WING.from + 0.55 + WING.to) / 2, long = WING.to - WING.from - 0.55, off = wx - 0.1 - cx;
  shell(b, [cx, 0, WING.front], 0, long, WING.h, P.cream, [pane(off - 0.95, 1.62, 1.05), { outline: arch(1.2, 2.3, off + 1.45, 0.02, 0.6, 12), fill: 'open' }], [[off + 0.8, off + 2.1]], long);
  shell(b, [cx, 0, WING.back], Math.PI, long, WING.h, P.cream, [{ outline: arch(2.2, 1.5, 0.2 - off, 1, 0.7, 14), bars: [4, 2], frame: P.wood, lit: 1, sill: true }], [], long);
  shell(b, [WING.from, 0, wz], -Math.PI / 2, deep - 1.1, WING.h, P.cream, [{ outline: arch(2.4, 1.6, -2.4, 0.95, 0.8, 14), bars: [4, 2], frame: P.wood, lit: 1, sill: true, box: true }, { outline: disc(0.45, 2.2, 1.9, 20), bars: [2, 2], frame: P.red, lit: 1 }], [], deep - 0.7);
  for (const back of [false, true]) {
    b.at([WING.from + r, 0, back ? WING.back + r : WING.front - r], back ? Math.PI : -Math.PI / 2, () => { b.lathe([[r, 0], [r, WING.h]], 8, { color: P.cream }, Math.PI / 2); b.lathe([[r + 0.045, 0], [r + 0.045, 0.7], [r, 0.72]], 8, { color: P.turquoise, wear: 0.15, ghost: true }, Math.PI / 2); });
    b.at([WING.from + 0.4, 0, back ? WING.back + 0.5 : WING.front - 0.5], 0, () => b.box(0.42, WING.h - 0.1, 0.42, { color: LINING, wear: -0.1 }));
  }
  b.at([wx - 0.55, 0, WING.front], 0, () => b.slab(rectangle(2.9, 0.42, 0, -0.45, 0.21), 0.045, { color: P.turquoise, bevel: 0.02, wear: 0.15, front: true, ...ghost }));
  flat(b, [wx - 0.05, WING.h - 0.25, wz], () => b.slab(rectangle(wide + 0.15, deep + 0.35, 0.6), 0.35, { color: P.cream, bevel: 0.1 }));
  flat(b, [wx + 0.1, WING.h - 0.262, wz], () => b.slab(rectangle(wide - 0.5, deep - 0.5), 0.012, { color: 0xb98a55, kind: 'wood', bevel: 0, ...ghost }));
  for (let z = WING.back + 0.8; z < WING.front - 0.4; z += 1.5) b.tube([[WING.from - 0.45, WING.h - 0.38, z], [WING.to + 0.1, WING.h - 0.38, z]], 0.1, 8, { color: P.plank, kind: 'wood', ...ghost });
  flat(b, [wx - 0.05, WING.h + 0.1, wz], () => b.slab(rectangle(wide + 0.1, deep + 0.3, 0.6), 0.4, { color: P.cream, bevel: 0.08 }, [rectangle(wide - 0.4, deep - 0.2, 0.4)]));
  flat(b, [wx - 0.05, WING.h + 0.1, wz], () => b.slab(rectangle(wide - 0.4, deep - 0.2, 0.4), 0.26, { color: 0x8a6a44, kind: 'stone', bevel: 0 }));
  for (let k = 0; k < 46; k++) { const at: P3 = [b.between(WING.from + 0.5, WING.to - 0.5), WING.h + 0.34, b.between(WING.back + 0.5, WING.front - 0.4)]; if (k % 3 === 0) parts.agave(b, at, b.between(0.6, 1.15)); else parts.tuft(b, at, b.between(0.35, 0.7), b.pick([P.sage, P.lime, P.green]), b.random() < 0.35 ? P.flower : 0); }
  parts.cactus(b, [WING.from + 1.2, WING.h + 0.3, WING.front - 1.3], 1.9);
  for (const x of [-11, -10, -8.2, -6.6]) parts.vines(b, [x, WING.h + 0.46, WING.front + 0.12], 0.8, b.between(0.5, 1.2));
  parts.vines(b, [-9.4, WING.h + 0.46, WING.front + 0.12], 0.9, 0.55);
  // Inside the wing, the wall of the hall is lined too.
  b.at([-w / 2 - 0.012, 0, middle], -Math.PI / 2, () => {
    b.slab(rectangle(8.7, 2.86, 0, 0.4, 1.43), 0.012, { color: LINING, wear: -0.12, bevel: 0, front: true, ...ghost }, [passage]);
    for (const [from, to] of [[-3.95, -1.52], [2.32, 4.75]]) { const long = to - from, x = (from + to) / 2; b.slab(rectangle(long, 1.05, 0, x, 0.525), 0.03, { color: P.brick, wear: 0.05, bevel: 0.008, front: true, ...ghost }); b.slab(rectangle(long, 0.05, 0, x, 1.12), 0.03, { color: P.turquoise, bevel: 0.005, front: true, ...ghost }); }
  });
  // The board on its two feet, among the agaves.
  b.at([SIGN[0], SIGN[1], SIGN[2] - 0.07], 0, () => { b.slab(rectangle(2.72, 0.77, 0.05), 0.06, { color: P.plank, kind: 'wood', ...ghost }); for (const s of [-1, 1]) b.at([s * 0.95, -1.0, -0.05], 0, () => b.box(0.09, 1.3, 0.07, { color: P.plank, kind: 'wood', ...ghost })); });
  outside(b);
}

/** Eyelids, moustache: seen from the road before anything else. */
function face(b: Builder): void {
  for (const s of [-1, 1]) b.at([s * 1.55, 4.72, 0], 0, () => {
    b.slab(disc(0.68, 0, 0, 28), 0.1, { color: P.chalk, bevel: 0.03, ...ghost }, [disc(0.5, 0, 0, 24)]);
    // Half asleep: he has been driving all night.
    const lid: P2[] = Array.from({ length: 15 }, (_, k) => { const a = 0.12 + (k / 14) * (Math.PI - 0.24); return [Math.cos(a) * 0.6, Math.sin(a) * 0.6]; });
    b.slab(lid, 0.17, { color: GREEN, bevel: 0.05, ...ghost });
    b.at([0, 0, 0.12], 0, () => b.slab(stroke([[-0.72 * s, 0.86], [0, 1.0], [0.74 * s, 0.66]], (t) => 0.2 * Math.sin(Math.PI * (0.15 + 0.7 * t))), 0.1, { color: DARK, kind: 'wood', ...ghost }));
  });
  const half: P2[] = [[0, 0.02], [0.45, 0.12], [0.95, 0.12], [1.5, -0.06], [2.05, -0.2], [2.55, -0.08], [2.85, 0.28], [2.78, 0.6]];
  const line = curve(half.map(([x, y]) => [x, y, 0]), 26).map(([x, y]) => [x, y] as P2);
  for (const s of [-1, 1]) b.at([0, 3.72, 0], 0, () => {
    const lobe = stroke(line, (t) => 0.1 + 0.66 * Math.sin(Math.PI * Math.min(1, 0.2 + 0.8 * t)) ** 1.1).map(([x, y]) => [x * s, y] as P2);
    b.slab(lobe, 0.42, { color: DARK, kind: 'wood', bevel: 0.13, wear: -0.45 });
    for (const [n, dy] of [[0, 0.1], [1, -0.08]]) b.at([0, 0, 0.415], 0, () => b.slab(stroke(line.slice(3 + n, 23).map(([x, y]) => [x * s, y + dy]), (t) => 0.035 * Math.sin(Math.PI * t) + 0.01), 0.02, { color: 0x6b4c38, kind: 'wood', bevel: 0.005, front: true, fine: true, ...ghost }));
  });
  // Two lamps under it.
  for (const x of [-1.35, 1.35]) b.at([x, 3.42, 0.24], 0, () => { b.lathe([[0.05, 0.14], [0.17, 0], [0.17, -0.03]], 12, { color: P.gold, kind: 'metal', ...ghost }); b.lathe([[0, -0.09], [0.11, -0.05], [0.14, 0]], 10, { color: 0xffd9a0, kind: 'lamp', glow: 1, ...ghost }); b.lamp([0, -0.35, 0.35], 7, 1.1); });
}

/** Of sheet metal painted as straw. Its brim gathers the dew, its crown lights the workshop. */
function sombrero(b: Builder): void {
  const inner = 3.1, edge = (a: number) => 8.3 * (Math.abs(Math.sin(a)) ** 2.7 + Math.abs(Math.cos(a)) ** 2.7) ** (-1 / 2.7);
  const brim = (u: number, v: number): P3 => {
    const a = -u * Math.PI * 2, reach = inner + (edge(a) - inner) * v, curl = Math.max(0, (v - 0.55) / 0.45) ** 2 * (1.0 + 0.75 * Math.sin(a) ** 2);
    return [Math.sin(a) * reach, 0.35 - 0.3 * Math.min(1, v / 0.55) + curl, Math.cos(a) * reach];
  };
  const zig = (u: number) => Math.abs(((u * 44) % 1) * 2 - 1);
  b.sheet(brim, 176, 20, 0.1, { color: STRAW, kind: 'metal', wear: -0.12 }, { color: P.copper, kind: 'metal' }, (u, v) => (v > 0.94 ? P.red : v > 0.83 ? (v - 0.83 < 0.1 * zig(u) ? P.red : STRAW) : v > 0.78 ? P.turquoise : v > 0.3 && v < 0.36 ? P.red : v < 0.06 ? 0xb98a44 : STRAW));
  b.tube(Array.from({ length: 97 }, (_, k) => brim((k % 96) / 96, 1)), 0.075, 6, { color: P.red, kind: 'metal', wear: -0.1, ...ghost });
  const bulbs = 34;
  for (let k = 0; k < bulbs; k++) { const [x, y, z] = brim((k + 0.5) / bulbs, 0.985); b.at([x, y - 0.27, z], 0, () => { b.lathe([[0, 0], [0.085, 0.06], [0.07, 0.15], [0.025, 0.21]], 8, { color: 0xffdf9c, kind: 'lamp', glow: 1, ...ghost }); if (k % 3 === 1) b.lamp([0, -0.15, 0], 5.5, 0.4); }); }
  // Crown: a ribbon, then ribs with nothing but glass between them (drawn apart, src/garage).
  b.lathe([[3.22, 0.2], [3.2, 0.42], [3.15, 0.95]], 40, { color: P.red, kind: 'metal', wear: -0.1 });
  b.lathe([[3.06, 0.95], [3.06, -0.3]], 40, { color: P.wood, kind: 'wood', ...ghost });
  for (const [y, tint] of [[0.44, P.gold], [0.9, P.turquoise]] as const) b.tube(Array.from({ length: 41 }, (_, k) => { const a = (k / 40) * Math.PI * 2; return [Math.sin(a) * 3.19, y, Math.cos(a) * 3.19]; }), 0.07, 6, { color: tint, kind: 'metal', ...ghost });
  const ribs = 16;
  for (let k = 0; k < ribs; k++) { const a = (k / ribs) * Math.PI * 2; b.tube(curve(CROWN.map(([p, y]) => [Math.sin(a) * p, y, Math.cos(a) * p] as P3), 12), 0.055, 6, { color: STRAW, kind: 'metal', ...ghost }); }
  for (const [p, y] of [CROWN[2], CROWN[4]]) b.tube(Array.from({ length: 33 }, (_, k) => { const a = (k / 32) * Math.PI * 2; return [Math.sin(a) * p, y, Math.cos(a) * p]; }), 0.045, 6, { color: STRAW, kind: 'metal', ...ghost });
  b.lathe([[1.24, 3.36], [1.2, 3.5], [0.9, 3.56], [0.4, 3.4], [0, 3.36]], 24, { color: STRAW, kind: 'metal', ...ghost });
  b.lathe([[0, 3.3], [1.2, 3.34]], 24, { color: STRAW, kind: 'metal', ...ghost });
}
export const CROWN: P2[] = [[3.12, 0.95], [3.0, 1.6], [2.72, 2.35], [2.2, 3.0], [1.2, 3.4]];
/** Frame of the hat in that of the garage. */
export const HAT = { at: [0, HALL.h + 0.14, -HALL.d / 2] as P3, pitch: 0.02, roll: -0.05 };

function outside(b: Builder): void {
  // The dew runs to the lower side of the hat, then to the tank.
  parts.pipe(b, [[6.7, 5.75, -9.2], [6.7, 4.6, -9.2], [6.7, 4.6, -11], [6.7, 3.4, -11], [8.4, 3.4, -11], [8.4, 3.05, -11]], 0.13);
  b.at([8.4, 0, -11], -Math.PI / 2, () => parts.tank(b, 1.15, 2.1, 0.7));
  parts.pipe(b, [[6.0, 0.3, -11], [6.0, 2.2, -11], [5.4, 2.2, -11]], 0.09, P.turquoise);
  parts.pipe(b, [[7.3, 0.95, -11], [6.0, 0.95, -11], [6.0, 0.12, -11]], 0.09, P.turquoise);
  b.at([5.1, 0, 3.6], -0.5, () => parts.pump(b));
  b.at([6.5, 0, -2.2], 0.3, () => parts.tyres(b, 4)); b.at([6.6, 0, -3.3], 0.8, () => parts.tyres(b, 2));
  b.at([6.35, 0, -4.7], 0, () => parts.barrel(b, P.red)); b.at([6.45, 0, -5.5], 0, () => parts.barrel(b));
  b.at([6.55, 0, -7.0], 0.2, () => parts.crate(b, 0.9)); b.at([6.5, 0.72, -7.0], 0.7, () => parts.crate(b, 0.6, P.gold));
  parts.pot(b, [-3.0, 0, 0.75], 0.75, 'cactus'); parts.pot(b, [3.05, 0, 0.7], 0.65); parts.pot(b, [3.85, 0, 0.55], 0.45, 'tuft');
  parts.pot(b, [-6.2, 0, -0.95], 0.55, 'tuft'); parts.pot(b, [-11.2, 0, -0.7], 0.7);
  // A bench by the round window, for the end of the day.
  b.at([-9.45, 0, -1.0], 0, () => { b.at([0, 0.42, 0], 0, () => b.box(2, 0.07, 0.42, { color: P.wood, kind: 'wood' })); for (const s of [-0.75, 0.75]) b.at([s, 0, 0], 0, () => b.box(0.12, 0.42, 0.36, { color: P.turquoise, kind: 'metal' })); });
  b.at([-6.55, 2.55, WING.front + 0.02], 0, () => { b.box(0.2, 0.28, 0.18, { color: 0xffd9a0, kind: 'lamp', glow: 1, ...ghost }); b.at([0, 0.28, 0], 0, () => b.box(0.28, 0.05, 0.26, iron)); b.lamp([0, 0.1, 0.45], 7, 0.9); });
  // Letter box, on the way out.
  b.at([-4.6, 0, 4.6], 0.4, () => {
    b.box(0.12, 1.05, 0.12, { color: P.plank, kind: 'wood' });
    b.at([0, 1.05, 0], 0, () => { b.at([0, 0, -0.32], 0, () => b.slab(arch(0.36, 0.4, 0, 0, 0.18, 10), 0.64, { color: P.blue, kind: 'metal', bevel: 0.02 })); b.at([0.2, 0.18, 0.1], 0, () => b.box(0.03, 0.4, 0.05, { color: P.red, kind: 'metal', ...ghost })); b.at([0.2, 0.46, 0.02], 0, () => b.box(0.03, 0.13, 0.2, { color: P.red, kind: 'metal', ...ghost })); });
  });
  for (const [x, z, size] of [[-5.4, 0.7, 0.9], [-12.2, -3, 1.2], [-12, -7.4, 0.9], [-11.9, -11.4, 1.3], [-4, -14.2, 1.1], [2.5, -14.3, 1.3], [7.4, -13.3, 1], [7.2, 0.2, 1.1], [6.1, 4.6, 0.7]]) parts.agave(b, [x, 0, z], size);
  for (let k = 0; k < 46; k++) { const s = b.pick([0, 1, 2]), at: P3 = s === 0 ? [b.between(-13, 9), 0, b.between(-15, -13.7)] : s === 1 ? [b.between(-13, -11.7), 0, b.between(-12, 0)] : [b.pick([b.between(-7, -3.4), b.between(3.6, 8)]), 0, b.between(0.5, 5)]; parts.tuft(b, at, b.between(0.25, 0.6), b.pick([P.sage, P.green, P.lime]), b.random() < 0.25 ? P.flower : 0); }
  parts.cactus(b, [-12.6, -0.55, 1.4], 3.5); parts.cactus(b, [8.7, -0.45, -1.4], 2.9);
}

// --- What is inside ---------------------------------------------------------------------------------------------

export function workshop(b: Builder): void {
  const F = HALL.floor, right = HALL.w / 2 - 0.38;
  // Paint on the floor: where the wheels go.
  for (const s of [-1, 1]) flat(b, [s * 1.45, F, -5.6], () => b.slab(rectangle(0.1, 9.6), 0.004, { color: P.gold, kind: 'plain', bevel: 0, front: true, ...ghost }));
  for (let k = 0; k < 7; k++) flat(b, [-1.35 + k * 0.45, F, -10.8], () => b.slab([[-0.2, -0.11], [0, -0.11], [0.2, 0.11], [0, 0.11]], 0.004, { color: P.gold, kind: 'plain', bevel: 0, front: true, ...ghost }));
  flat(b, [0, F, BAY.z], () => b.slab(rectangle(1.1, 3.4, 0.1), 0.006, { color: 0x4a403a, kind: 'metal', bevel: 0, front: true, ...ghost }));
  for (let k = 0; k < 11; k++) flat(b, [0, F + 0.006, BAY.z - 1.5 + k * 0.3], () => b.slab(rectangle(0.95, 0.05), 0.006, { color: 0x1c1816, kind: 'plain', bevel: 0, front: true, fine: true, ...ghost }));

  // Two bumpers: the nose against them, the vehicle is between the posts.
  for (const s of [-1, 1]) b.at([s * 0.62, F, -10.35], 0, () => { b.box(0.16, 0.75, 0.2, { color: P.gold, kind: 'metal' }); b.at([0, 0.14, 0.13], 0, () => b.box(0.26, 0.5, 0.1, { color: 0x2a2422, kind: 'plain', bevel: 0.03 })); });

  // The two posts of the lift, joined over the vehicle.
  for (const s of [-1, 1]) b.at([s * BAY.post, F, BAY.z], 0, () => {
    b.box(0.5, 0.05, 0.75, { color: P.iron, kind: 'metal' });
    b.box(0.26, 4.35, 0.34, { color: P.red, kind: 'metal', wear: -0.05 });
    b.at([-s * 0.135, 0.1, 0], 0, () => b.box(0.02, 4.1, 0.13, { color: 0x2a2422, kind: 'metal', ...ghost }));
    for (let k = 0; k < 4; k++) b.at([0, 0.22 + k * 0.24, 0], 0, () => b.box(0.272, 0.11, 0.352, { color: P.gold, kind: 'metal', bevel: 0.01, ...ghost }));
  });
  b.at([0, F + 4.35, BAY.z], 0, () => b.box(BAY.post * 2 + 0.3, 0.16, 0.3, { color: P.red, kind: 'metal' }));
  // Two tubes under the beam: what is being repaired is well lit.
  for (const s of [-1, 1]) b.at([s * 1.0, F + 4.29, BAY.z], 0, () => { b.box(1.1, 0.06, 0.09, { color: 0xffe2b0, kind: 'lamp', glow: 1, ...ghost }); b.lamp([0, -0.25, 0], 7, 0.6); });
  b.at([BAY.post + 0.17, F + 1.15, BAY.z + 0.02], Math.PI / 2, () => { b.slab(rectangle(0.24, 0.36, 0.03), 0.1, { color: P.gold, kind: 'metal', ...ghost }); for (const [y, tint] of [[0.08, P.green], [-0.08, P.red]] as const) b.at([0, y, 0.1], 0, () => b.slab(disc(0.05), 0.035, { color: tint, kind: 'plain', bevel: 0.01, ...ghost })); });
  b.tube(bent([[BAY.post + 0.2, F + 1, BAY.z], [BAY.post + 0.2, F + 0.05, BAY.z], [right, F + 0.05, BAY.z - 0.3]], 0.2), 0.022, 5, { color: 0x2a2422, kind: 'plain', ...ghost });

  // The bench along the right wall.
  b.at([right, F, -6.2], -Math.PI / 2, () => {
    b.at([0, 0, 0.42], 0, () => {
      for (const x of [-2.2, 0, 2.2]) b.at([x, 0, 0], 0, () => b.box(0.12, 0.86, 0.6, { color: P.plank, kind: 'wood' }));
      b.at([1.1, 0.12, 0], 0, () => { b.box(1.95, 0.66, 0.58, { color: P.sea, kind: 'metal' }); for (const x of [-0.5, 0.5]) for (const y of [0.05, 0.36]) b.at([x, y, 0.29], 0, () => { b.slab(rectangle(0.88, 0.26, 0, 0, 0.13), 0.03, { color: P.turquoise, kind: 'metal', ...ghost }); b.at([0, 0.18, 0.03], 0, () => b.box(0.3, 0.03, 0.03, { color: P.gold, kind: 'metal', ...ghost })); }); });
      b.at([-1.1, 0.25, 0], 0, () => b.box(2, 0.05, 0.55, { color: P.plank, kind: 'wood', ...ghost }));
      b.at([-1.6, 0.3, 0], 0.2, () => toolbox(b)); b.at([-0.7, 0.3, 0], 0, () => b.box(0.5, 0.3, 0.4, { color: 0xc89358, kind: 'plain', ...ghost }));
      b.at([0, 0.86, 0], 0, () => b.box(5, 0.09, 0.78, { color: P.wood, kind: 'wood', bevel: 0.02 }));
    });
    b.at([0, 0.95, 0.42], 0, () => {
      b.at([-1.9, 0, 0.12], 0, () => vise(b));
      b.at([-0.7, 0, 0.05], 0.4, () => engine(b));
      for (const [x, tint, tall] of [[0.35, P.red, 0.22], [0.52, P.gold, 0.17], [0.68, P.blue, 0.2]] as const) b.at([x, 0, -0.18], 0, () => b.lathe([[0.065, 0], [0.065, tall], [0.02, tall + 0.05], [0.012, tall + 0.14]], 10, { color: tint, kind: 'metal', ...ghost }));
      b.at([1.0, 0, 0.12], 0.3, () => b.box(0.5, 0.012, 0.34, { color: P.rose, kind: 'cloth', ...ghost }));
      b.at([1.0, 0.012, 0.12], 0.9, () => flatWrench(b, 0.4)); b.at([1.12, 0.012, 0.2], 1.3, () => flatWrench(b, 0.3));
      b.at([1.9, 0, 0], -0.25, () => toolbox(b));
      parts.pot(b, [2.3, 0, -0.2], 0.26, 'cactus');
    });
    // The board where every tool has its outline.
    b.at([0, 2.05, 0], 0, () => {
      b.slab(rectangle(4.6, 1.25, 0.04), 0.04, { color: 0xc99d63, kind: 'wood', ...ghost });
      for (let k = 0; k < 7; k++) b.at([-2.0 + k * 0.24, 0.1, 0.045], Math.PI / 2 * 0, () => b.at([0, 0, 0], 0, () => flatWrench(b, 0.75 - k * 0.07, true), 0, Math.PI / 2));
      for (const [k, tint] of [P.red, P.gold, P.blue, P.red, P.turquoise].entries()) b.at([-0.2 + k * 0.17, 0.3 - k * 0.01, 0.06], 0, () => { b.lathe([[0.012, -0.32], [0.012, 0], [0.032, 0.02], [0.036, 0.13], [0, 0.16]], 8, { color: tint, kind: 'plain', ...ghost }); });
      b.at([0.95, 0.2, 0.05], 0, () => { b.slab(rectangle(0.045, 0.55, 0, 0, -0.1), 0.035, { color: P.wood, kind: 'wood', ...ghost }); b.slab(rectangle(0.26, 0.1, 0.02, 0, 0.2), 0.08, { color: P.iron, kind: 'metal', ...ghost }); });
      b.at([1.3, 0.2, 0.05], 0, () => { b.slab(rectangle(0.05, 0.6, 0, 0, -0.1), 0.035, { color: P.wood, kind: 'wood', ...ghost }); b.slab(rectangle(0.34, 0.15, 0.03, 0, 0.22), 0.11, { color: P.iron, kind: 'metal', ...ghost }); });
      b.at([1.85, 0.05, 0.05], 0, () => { b.slab([[-0.3, 0.02], [0.32, 0.1], [0.32, 0.18], [-0.3, 0.3]], 0.012, { color: P.chalk, kind: 'metal', bevel: 0.003, ...ghost }); b.at([-0.36, 0.16, 0], 0, () => b.slab(rectangle(0.16, 0.24, 0.05), 0.035, { color: P.wood, kind: 'wood', ...ghost })); });
      for (let k = 0; k < 9; k++) b.at([-0.2 + k * 0.13, -0.38, 0.05], 0, () => b.lathe([[0.016 + k * 0.004, 0], [0.016 + k * 0.004, 0.09]], 8, { color: P.chalk, kind: 'metal', ...ghost }));
      b.at([1.55, -0.35, 0.05], 0, () => b.tube(Array.from({ length: 50 }, (_, k) => { const a = k * 0.5; return [Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.02 + k * 0.0016]; }), 0.016, 5, { color: P.gold, kind: 'plain', ...ghost }));
    });
  });
  // Red chest on castors, near the vehicle.
  b.at([3.55, F, -9.7], -1.2, () => {
    for (const x of [-0.32, 0.32]) for (const z of [-0.18, 0.18]) b.at([x, 0.06, z], 0, () => b.box(0.05, 0.05, 0.1, { color: 0x222222, kind: 'plain', ...ghost }));
    b.at([0, 0.11, 0], 0, () => { b.box(0.8, 0.85, 0.48, { color: P.red, kind: 'metal' }); for (let k = 0; k < 5; k++) b.at([0, 0.06 + k * 0.155, 0.24], 0, () => { b.slab(rectangle(0.72, 0.13, 0, 0, 0.065), 0.02, { color: 0xbd4a33, kind: 'metal', bevel: 0.006, ...ghost }); b.at([0, 0.085, 0.02], 0, () => b.box(0.5, 0.02, 0.025, { color: P.chalk, kind: 'metal', ...ghost })); }); });
    b.at([0.1, 0.96, 0], 0.5, () => flatWrench(b, 0.42)); b.at([-0.22, 0.96, 0.05], 0, () => mug(b, P.turquoise));
  });
  // Tyres: a rack on the wall, and those waiting on the floor.
  b.at([right, F, -10.9], -Math.PI / 2, () => {
    for (const y of [0.45, 1.5, 2.55]) for (const [dz, dy] of [[0.16, 0], [0.52, 0]]) b.tube([[-1.15, y + dy, dz], [1.15, y + dy, dz]], 0.03, 6, { color: P.blue, kind: 'metal', ...ghost });
    for (const x of [-1.15, 1.15]) for (const z of [0.06, 0.6]) b.tube([[x, 0, z], [x, 3.1, z]], 0.035, 6, { color: P.blue, kind: 'metal' });
    for (const [row, y] of [0.45, 1.5, 2.55].entries()) for (let k = 0; k < 6; k++) if (row < 2 || k < 4) b.at([-0.92 + k * 0.33, y + 0.38, 0.34], 0, () => b.at([-0.13, 0, 0], 0, () => parts.tyre(b, 0.42), 0, -Math.PI / 2));
    b.at([0, 1.5, 0.33], 0, () => { b.at([0, 0, -0.25], 0, () => b.stopPlate(2.3, 3)); b.at([0, 0, 0.3], 0, () => b.stopPlate(2.3, 3)); });
  });
  b.at([4.45, F, -1.25], 0, () => parts.tyres(b, 3));
  b.at([4.55, F, -2.45], 0, () => parts.barrel(b, P.turquoise)); b.at([3.8, F, -1.0], 0.4, () => parts.barrel(b, P.red));
  b.at([4.6, F, -3.2], 0.2, () => jerrycan(b)); b.at([4.62, F, -3.45], 0.1, () => jerrycan(b, P.green));
  for (const z of [-4.7, -7.7]) parts.pendant(b, [4.3, HALL.ceiling, z], 1.7, 0.75, 6.5);
  parts.pendant(b, [-3.7, HALL.ceiling, -3.4], 1.7, 0.55, 6); parts.pendant(b, [3.9, HALL.ceiling, -1.7], 1.7, 0.5, 5.5); parts.pendant(b, [-3.9, HALL.ceiling, -9.9], 1.6, 0.55, 6);
  for (const x of [-1.2, 1.2]) reading(b, [x, 4.25, -12.6]);
  b.at([MAP.at[0], MAP.at[1], MAP.at[2] - 0.05], 0, () => b.slab(rectangle(MAP.w + 0.2, MAP.h + 0.2, 0.03), 0.09, { color: P.plank, kind: 'wood', wear: -0.2, bevel: 0.02, ...ghost }, [rectangle(MAP.w - 0.04, MAP.h - 0.04)]));
}
/** A small lamp on an arm, over a picture. */
function reading(b: Builder, [x, y, z]: P3): void {
  b.at([x, y, z], 0, () => { b.tube(curve([[0, 0, 0], [0, 0.22, 0.2], [0, 0.16, 0.5]], 8), 0.018, 5, { color: P.gold, kind: 'metal', ...ghost }); b.at([0, 0.12, 0.52], 0, () => { b.lathe([[0.14, -0.1], [0.05, 0.02], [0, 0.03]], 10, { color: P.sea, kind: 'metal', ...ghost }); b.lathe([[0, -0.11], [0.11, -0.08]], 10, { color: 0xffd9a0, kind: 'lamp', glow: 1, ...ghost }); b.lamp([0, -0.4, 0.1], 4, 0.5); }, 0.5); });
}
function flatWrench(b: Builder, long: number, hung = false): void {
  const w = long * 0.09, draw = () => b.slab([[-long / 2, -w], [-long / 2 + w, -w * 0.3], [-long / 2 + w, w * 0.3], [-long / 2, w], [-long / 2 + w * 2, w * 1.1], [-long / 2 + w * 3, w * 0.45], [long / 2 - w * 3, w * 0.45], [long / 2 - w * 2, w * 1.1], [long / 2, w], [long / 2 - w, w * 0.3], [long / 2 - w, -w * 0.3], [long / 2, -w], [long / 2 - w * 2, -w * 1.1], [long / 2 - w * 3, -w * 0.45], [-long / 2 + w * 3, -w * 0.45], [-long / 2 + w * 2, -w * 1.1]], 0.02, { color: 0xd9d2c4, kind: 'metal', wear: -0.2, bevel: 0.005, ...ghost });
  if (hung) draw(); else flat(b, [0, 0, 0], draw);
}
function toolbox(b: Builder): void {
  b.box(0.52, 0.2, 0.26, { color: P.red, kind: 'metal', ...ghost });
  b.at([0, 0.2, 0], 0, () => b.box(0.5, 0.05, 0.22, { color: 0xbd4a33, kind: 'metal', ...ghost }));
  b.tube(curve([[-0.15, 0.24, 0], [-0.13, 0.34, 0], [0.13, 0.34, 0], [0.15, 0.24, 0]], 10), 0.014, 5, { ...iron, color: 0x2a2422 });
}
function vise(b: Builder): void {
  b.lathe([[0.13, 0], [0.13, 0.04], [0.07, 0.07], [0.07, 0.14]], 10, { color: P.blue, kind: 'metal', ...ghost });
  b.at([0, 0.14, -0.04], 0, () => b.box(0.2, 0.15, 0.2, { color: P.blue, kind: 'metal', ...ghost })); b.at([0, 0.14, 0.17], 0, () => b.box(0.2, 0.15, 0.08, { color: P.blue, kind: 'metal', ...ghost }));
  b.tube([[0, 0.19, 0], [0, 0.19, 0.36]], 0.022, 6, { color: P.chalk, kind: 'metal', ...ghost }); b.tube([[-0.13, 0.19, 0.35], [0.13, 0.19, 0.35]], 0.012, 5, { color: P.chalk, kind: 'metal', ...ghost });
}
/** A small V-twin in pieces: there is always one. */
function engine(b: Builder): void {
  b.box(0.34, 0.2, 0.3, { color: 0x8a857c, kind: 'metal', ...ghost });
  for (const s of [-1, 1]) b.at([s * 0.08, 0.17, 0], 0, () => { for (let k = 0; k < 5; k++) b.at([0, k * 0.045, 0], 0, () => b.lathe([[0.1, 0], [0.1, 0.022]], 12, { color: 0xb9b2a4, kind: 'metal', ...ghost })); b.lathe([[0.075, 0], [0.075, 0.24], [0.05, 0.27], [0, 0.28]], 10, { color: 0x8a857c, kind: 'metal', ...ghost }); }, 0, -s * 0.5);
  b.tube(curve([[0.17, 0.12, 0.05], [0.3, 0.1, 0.1], [0.42, 0.03, 0.1]], 8), 0.026, 7, { color: P.copper, kind: 'metal', ...ghost });
}
function mug(b: Builder, tint: number): void {
  b.lathe([[0, 0], [0.042, 0], [0.045, 0.1], [0.038, 0.1], [0.036, 0.075], [0, 0.075]], 12, { color: tint, kind: 'plain', ...ghost });
  b.tube(curve([[0.043, 0.085, 0], [0.085, 0.08, 0], [0.08, 0.03, 0], [0.043, 0.02, 0]], 8), 0.008, 5, { color: tint, kind: 'plain', ...ghost });
}
function jerrycan(b: Builder, tint: number = P.red): void { b.box(0.36, 0.46, 0.17, { color: tint, kind: 'metal' }); b.at([0.02, 0.46, 0], 0, () => b.box(0.24, 0.05, 0.04, iron)); b.at([-0.13, 0.46, 0], 0, () => b.lathe([[0.035, 0], [0.035, 0.05], [0, 0.06]], 8, iron)); }

const CARTONS = [0xc89358, 0xb87e46, 0xd8ab74, 0xc99b67];
function parcel(b: Builder, w: number, h: number, d: number): void {
  const carton = b.pick(CARTONS), tied = b.random();
  b.box(w, h, d, { color: carton, kind: 'plain', bevel: 0.012, ...ghost });
  if (tied < 0.55) { const tint = b.pick([P.red, P.turquoise, P.chalk]); b.at([0, -0.002, 0], 0, () => { b.box(0.022, h + 0.006, d + 0.008, { color: tint, kind: 'cloth', bevel: 0, ...ghost }); b.at([0, 0, 0], 0, () => b.box(w + 0.008, h + 0.006, 0.022, { color: tint, kind: 'cloth', bevel: 0, ...ghost })); }); }
  else b.at([0, h, 0], 0, () => b.box(w * 0.98, 0.003, 0.05, { color: 0xe5cf9f, kind: 'plain', bevel: 0, ...ghost }));
  if (b.random() < 0.7) b.at([w * 0.2, h * 0.55, d / 2], 0, () => b.slab(rectangle(Math.min(0.13, w * 0.4), Math.min(0.09, h * 0.4)), 0.004, { color: P.white, kind: 'plain', bevel: 0, front: true, ...ghost }));
}
function shelves(b: Builder, w: number, levels: number[], deep: number, top: number): void {
  for (const x of [-w / 2, w / 2]) for (const z of [0.05, deep - 0.05]) b.at([x, 0, z], 0, () => b.box(0.07, top, 0.07, { color: P.turquoise, kind: 'metal', ...ghost }));
  for (const y of levels) b.at([0, y, deep / 2], 0, () => b.box(w, 0.045, deep, { color: P.wood, kind: 'wood', bevel: 0.01, ...ghost }));
  for (const s of [-1, 1]) b.tube([[(s * w) / 2, 0.2, 0.05], [(s * w) / 2, top - 0.2, deep - 0.05]], 0.014, 4, { color: P.turquoise, kind: 'metal', ...ghost });
  b.at([0, top / 2, deep], 0, () => b.stopPlate(w, top)); for (const s of [-1, 1]) b.at([(s * w) / 2, top / 2, deep / 2], Math.PI / 2, () => b.stopPlate(deep, top));
}
export function storage(b: Builder): void {
  const fill = (w: number, levels: number[], deep: number, gap: number) => { for (const y of levels) for (let x = -w / 2 + 0.12; x < w / 2 - 0.2;) { const pw = b.between(0.2, 0.52), ph = b.between(0.14, gap), pd = b.between(0.24, deep - 0.08); if (x + pw > w / 2 - 0.04) break; if (b.random() < 0.9) { b.at([x + pw / 2, y + 0.045, deep / 2 + b.between(0, 0.05)], b.between(-0.12, 0.12), () => parcel(b, pw, ph, pd)); if (ph < 0.24 && b.random() < 0.7) b.at([x + pw / 2, y + 0.045 + ph, deep / 2], b.between(-0.3, 0.3), () => parcel(b, pw * 0.75, b.between(0.08, 0.16), pd * 0.7)); } x += pw + b.between(0.02, 0.09); } };
  b.at([-3.75, HALL.floor, -12.6], 0, () => { shelves(b, 2.6, [0.12, 0.85, 1.58, 2.31, 3.04], 0.62, 3.2); fill(2.6, [0.12, 0.85, 1.58, 2.31, 3.04], 0.62, 0.55); });
  b.at([-HALL.w / 2 + 0.38, HALL.floor, -2.35], Math.PI / 2, () => { shelves(b, 2.7, [0.12, 0.95, 1.75, 2.5], 0.6, 2.65); fill(2.7, [0.12, 0.95, 1.75, 2.5], 0.6, 0.58); });
  // Today's round, on a hand cart.
  b.at([-4.2, HALL.floor, -10.5], 0.9, () => {
    flat(b, [0, 0.16, 0.1], () => b.slab(rectangle(0.62, 0.5), 0.03, { color: P.blue, kind: 'metal' }));
    for (const x of [-0.26, 0.26]) b.tube(bent([[x, 0.16, -0.14], [x, 1.25, -0.2], [x, 1.35, -0.42]], 0.12), 0.022, 6, { color: P.blue, kind: 'metal', ...ghost });
    for (const y of [0.55, 0.9]) b.tube([[-0.26, y, -0.17], [0.26, y, -0.17]], 0.016, 5, { color: P.blue, kind: 'metal', ...ghost });
    for (const x of [-0.36, 0.36]) b.at([x + 0.035, 0.13, -0.14], 0, () => b.lathe([[0, -0.035], [0.13, -0.035], [0.13, 0.035], [0, 0.035]], 12, { color: 0x2a2624, kind: 'plain', ...ghost }), 0, Math.PI / 2);
    b.at([0, 0.19, 0.1], 0, () => parcel(b, 0.55, 0.36, 0.42)); b.at([0.03, 0.55, 0.08], 0.12, () => parcel(b, 0.42, 0.26, 0.34)); b.at([0, 0.81, 0.08], -0.2, () => parcel(b, 0.28, 0.16, 0.22));
  });
}

/** One thing brought back from each desert, in the order of DESERTS (src/realm/config.ts). */
export const SOUVENIRS = {
  sahara: (b: Builder) => { b.lathe([[0.13, 0], [0.14, 0.03], [0.14, 0.24], [0.05, 0.31], [0.05, 0.37]], 14, { color: 0xe6bd55, kind: 'glass', ...ghost }); b.lathe([[0.055, 0.37], [0.055, 0.43], [0, 0.44]], 10, { color: P.wood, kind: 'wood', ...ghost }); b.at([0.26, 0, 0.02], 0.5, () => b.lathe([[0.15, 0], [0, 0.17]], 4, { color: P.gold, kind: 'stone', ...ghost })); },
  mojave: (b: Builder) => { b.at([0, 0, 0], 0.5, () => { b.box(0.2, 0.3, 0.14, { color: P.red, kind: 'metal', ...ghost }); b.at([0, 0.3, 0], 0, () => parts.bud(b, 0.07)); b.at([0, 0.19, 0.072], 0, () => b.slab(rectangle(0.12, 0.09), 0.006, { color: P.chalk, kind: 'metal', bevel: 0, ...ghost })); }); },
  outback: (b: Builder) => b.at([0, 0.2, 0], 0.35, () => { b.slab(Array.from({ length: 48 }, (_, k) => { const a = (k / 48) * Math.PI * 2, r = k % 4 < 2 ? 0.2 : 0.16; return [Math.cos(a) * r, Math.sin(a) * r] as P2; }), 0.06, { color: P.rust, kind: 'metal', wear: 0.3, bevel: 0.01, ...ghost }, [disc(0.05), ...[0, 1, 2, 3, 4].map((k) => disc(0.028, Math.cos(k * 1.257) * 0.1, Math.sin(k * 1.257) * 0.1, 8))]); }),
  atacama: (b: Builder) => { for (const [x, z, h, r, lean] of [[0, 0, 0.36, 0.07, 0.05], [0.11, 0.03, 0.24, 0.055, -0.3], [-0.11, 0.02, 0.27, 0.06, 0.32], [0.03, 0.1, 0.15, 0.05, -0.1]]) b.at([x, 0, z], x * 9, () => b.lathe([[r, 0], [r, h * 0.75], [0, h]], 6, { color: 0xf3e9e6, kind: 'glass', wear: -0.3, glow: 0.12, ...ghost }), 0, lean); },
  namib: (b: Builder) => { b.tube(curve([[-0.18, 0.04, 0], [0, 0.1, 0.02], [0.2, 0.06, 0]], 8), (t) => 0.075 - 0.02 * t, 8, { color: 0xb06a4a, kind: 'stone', ...ghost }); b.tube(curve([[0.02, 0.12, 0], [0.05, 0.28, 0.02], [0.14, 0.38, 0]], 8), (t) => 0.04 * (1 - 0.7 * t), 6, { color: 0x9a5a42, kind: 'stone', ...ghost }); },
  arizona: (b: Builder) => { b.tube(curve([[-0.18, 0, 0], [-0.15, 0.2, 0], [0, 0.31, 0], [0.14, 0.2, 0], [0.19, 0, 0]], 14), (t) => 0.075 - 0.03 * Math.sin(t * Math.PI), 8, { color: 0xc2643c, kind: 'stone', ...ghost }); parts.ball(b, 0.045, 0xd98650); },
} satisfies Record<string, (b: Builder) => void>;
export type Souvenir = keyof typeof SOUVENIRS;
export function souvenirs(b: Builder, owned: readonly Souvenir[]): void {
  b.at([3.8, HALL.floor, -12.6], 0, () => {
    b.box(2.5, 0.9, 0.5, { color: P.red, kind: 'wood', bevel: 0.03 });
    b.at([0, 0.9, 0], 0, () => b.box(2.6, 0.06, 0.6, { color: P.wood, kind: 'wood' }));
    for (const s of [-1, 0, 1]) b.at([s * 0.82, 0.1, 0.25], 0, () => b.slab(rectangle(0.72, 0.7, 0.03, 0, 0.35), 0.02, { color: 0xbd4a33, kind: 'wood', bevel: 0.008, ...ghost }));
    b.at([0, 0.96, 0.02], 0, () => b.slab(arch(2.5, 2.0, 0, 0, 0.9, 18), 0.03, { color: P.turquoise, kind: 'wood', bevel: 0.01, ...ghost }));
    b.at([0, 0.96, 0.05], 0, () => b.slab(arch(2.6, 2.06, 0, 0, 0.94, 18), 0.4, { color: P.wood, kind: 'wood', bevel: 0.02, ...ghost }, [arch(2.44, 1.94, 0, 0.02, 0.86, 18)]));
    b.at([0, 1.72, 0.25], 0, () => b.box(2.42, 0.045, 0.36, { color: P.wood, kind: 'wood', bevel: 0.01, ...ghost }));
    b.at([0, 2.32, 0.42], 0, () => b.lamp([0, 0, 0.1], 3, 0.5)); b.at([0, 1.5, 0.45], 0, () => b.lamp([0, 0, 0.1], 2.2, 0.3));
    b.at([0, 2.86, 0.28], 0, () => b.box(0.5, 0.04, 0.08, { color: 0xffd9a0, kind: 'lamp', glow: 1, ...ghost }));
    const names = Object.keys(SOUVENIRS) as Souvenir[];
    for (const [k, name] of names.entries()) b.at([((k % 3) - 1) * 0.78, k < 3 ? 0.96 : 1.765, 0.26], 0, () => {
      b.lathe([[0.2, 0], [0.2, 0.03], [0.17, 0.05], [0, 0.05]], 16, { color: P.plank, kind: 'wood', ...ghost });
      if (owned.includes(name)) b.at([0, 0.05, 0], 0, () => SOUVENIRS[name](b));
    });
  });
}

/** Pete's corner: the desk under the round window, the hammock behind. Seen by those who come on foot. */
export function quarters(b: Builder): void {
  const F = HALL.floor + 0.012;
  const table: Look = { color: P.wood, kind: 'wood' };
  b.at([DESK[0], F, DESK[2]], 0, () => {
    b.at([0, 0.74, 0], 0, () => b.box(1.9, 0.06, 0.8, { ...table, bevel: 0.02 }));
    b.at([-0.65, 0, 0], 0, () => { b.box(0.48, 0.74, 0.7, { ...table, color: P.plank }); for (const y of [0.08, 0.3, 0.52]) b.at([0, y, -0.35], Math.PI, () => { b.slab(rectangle(0.42, 0.19, 0, 0, 0.095), 0.02, { ...table, ...ghost }); b.at([0, 0.1, 0.02], 0, () => b.lathe([[0, -0.018], [0.022, 0], [0, 0.018]], 7, { color: P.gold, kind: 'metal', ...ghost })); }); });
    for (const z of [-0.32, 0.32]) b.at([0.85, 0, z], 0, () => b.box(0.07, 0.74, 0.07, table));
    b.at([0, 0.8, 0], 0, () => {
      b.at([-0.62, 0, 0.12], Math.PI + 0.25, () => wireless(b));
      b.at([0.72, 0, 0.12], Math.PI - 0.4, () => telephone(b));
      b.at([0.2, 0, -0.16], 2.2, () => mug(b, P.chalk));
      // The lamp he reads by.
      b.at([0.32, 0, 0.24], 0, () => { b.lathe([[0.1, 0], [0.1, 0.02], [0.02, 0.05]], 14, { color: P.gold, kind: 'metal', ...ghost }); b.tube(curve([[0, 0.04, 0], [0.02, 0.3, 0.04], [-0.06, 0.48, -0.02], [-0.18, 0.46, -0.12]], 12), 0.012, 5, { color: P.gold, kind: 'metal', ...ghost }); b.at([-0.2, 0.42, -0.14], 0, () => { b.lathe([[0.13, -0.06], [0.05, 0.06], [0, 0.07]], 14, { color: P.green, kind: 'metal', ...ghost }); b.lathe([[0, -0.08], [0.1, -0.045]], 10, { color: 0xffd9a0, kind: 'lamp', glow: 1, ...ghost }); b.lamp([0, -0.2, -0.05], 3.4, 0.9); }); });
      // Letters: a bundle, and those waiting for an answer.
      for (let k = 0; k < 5; k++) b.at([-0.12 + k * 0.004, k * 0.012, -0.2], 0.2 + k * 0.05, () => b.box(0.21, 0.01, 0.14, { color: k % 2 ? P.white : 0xe8d8b4, kind: 'plain', bevel: 0.002, ...ghost }));
      b.at([-0.12, 0.06, -0.2], 0.4, () => b.box(0.02, 0.004, 0.15, { color: P.red, kind: 'cloth', bevel: 0, ...ghost }));
      b.at([0.52, 0, -0.18], 0, () => { b.lathe([[0.045, 0], [0.045, 0.11]], 10, { color: P.turquoise, kind: 'metal', ...ghost }); for (let k = 0; k < 4; k++) b.tube([[0, 0.02, 0], [0.03 * Math.cos(k * 1.7), 0.2, 0.03 * Math.sin(k * 1.7)]], 0.005, 4, { color: b.pick([P.red, P.gold, P.blue]), kind: 'plain', ...ghost }); });
    });
  });
  b.at([DESK[0] + 0.12, F, DESK[2] - 0.85], 0.35, () => chair(b));
  // Board of letters on the outer wall, and a small shelf of books.
  b.at([WING.from + 0.37, 1.85, -5.2], Math.PI / 2, () => { b.slab(rectangle(1.5, 1.05, 0.03), 0.03, { color: 0xb98652, kind: 'cloth', ...ghost }); b.slab(rectangle(1.62, 1.17, 0.04), 0.05, { ...table, ...ghost }, [rectangle(1.46, 1.01)]); });
  // --- Rug, hammock, stove
  for (let k = 0; k < 11; k++) flat(b, [-8.3, F, -8.9 + k * 0.2], () => b.slab(rectangle(2.5, 0.2), 0.012, { color: [P.red, P.cream, P.red, P.turquoise, P.gold, P.red, P.gold, P.turquoise, P.red, P.cream, P.red][k], kind: 'cloth', bevel: 0, front: true, ...ghost }));
  for (const s of [-1, 1]) for (let k = 0; k < 16; k++) b.at([-8.3 + s * 1.31, F, -8.95 + k * 0.137], 0, () => b.box(0.12, 0.006, 0.03, { color: P.cream, kind: 'cloth', bevel: 0, ...ghost }));
  for (const s of [-1, 1]) b.at([BED[0] + s * 1.75, F, BED[2]], 0, () => b.lathe([[0.1, 0], [0.085, 1.2], [0.075, 2.8]], 9, { color: P.plank, kind: 'wood' }));
  const sling = (u: number, v: number): P3 => { const x = (0.5 - u) * 2.7, end = Math.abs(u * 2 - 1), wide = 0.95 * (1 - 0.8 * end ** 3); return [BED[0] + x, F + 0.62 + 0.75 * end ** 2.2 + 0.24 * (v * 2 - 1) ** 2 * (1 - end ** 4), BED[2] + (v - 0.5) * wide]; };
  b.sheet(sling, 24, 18, 0.015, { color: P.cream, kind: 'cloth', wear: -0.2, ...ghost }, { color: P.cream, kind: 'cloth', ...ghost }, (_, v) => [P.red, P.cream, P.turquoise, P.cream, P.gold, P.cream, P.turquoise, P.cream, P.red][Math.min(8, Math.floor(v * 9))]);
  for (const s of [-1, 1]) { const u = s > 0 ? 0 : 1; for (const v of [0, 0.25, 0.5, 0.75, 1]) b.tube([sling(u, v), [BED[0] + s * 1.68, F + 1.62, BED[2]]], 0.008, 4, { color: P.cream, kind: 'cloth', ...ghost }); }
  b.at([BED[0] - 0.95, F + 0.98, BED[2]], 0, () => b.lathe([[0, 0], [0.16, 0.03], [0.2, 0.09], [0.15, 0.15], [0, 0.17]], 10, { color: P.rose, kind: 'cloth', ...ghost }));
  // Stove with its coffee.
  b.at([WING.from + 0.95, F, -7.1], Math.PI / 2, () => {
    for (const [x, z] of [[-0.22, -0.16], [0.22, -0.16], [-0.22, 0.16], [0.22, 0.16]]) b.at([x, 0, z], 0, () => b.box(0.05, 0.16, 0.05, iron));
    b.at([0, 0.16, 0], 0, () => { b.box(0.62, 0.56, 0.5, { color: 0x4a3f3c, kind: 'metal', bevel: 0.04 }, 0.08); b.at([0, 0.12, 0.25], 0, () => { b.slab(arch(0.34, 0.3, 0, 0, 0.12, 8), 0.02, { color: 0xff8a2c, kind: 'lamp', glow: 0.8, bevel: 0, front: true, ...ghost }); for (const x of [-0.08, 0, 0.08]) b.at([x, 0, 0.02], 0, () => b.box(0.02, 0.28, 0.015, iron)); b.lamp([0, 0.15, 0.4], 3, 0.7); }); });
    b.at([0, 0.72, 0], 0, () => { b.box(0.7, 0.04, 0.56, { ...iron, ghost: false }); b.at([0.13, 0.04, 0.05], 0.6, () => { b.lathe([[0.09, 0], [0.095, 0.02], [0.06, 0.18], [0.07, 0.2], [0, 0.24]], 12, { color: P.blue, kind: 'metal', ...ghost }); b.tube(curve([[0.07, 0.08, 0], [0.14, 0.13, 0], [0.16, 0.19, 0]], 6), 0.014, 5, { color: P.blue, kind: 'metal', ...ghost }); b.tube(curve([[-0.06, 0.17, 0], [-0.15, 0.16, 0], [-0.13, 0.05, 0], [-0.08, 0.04, 0]], 8), 0.01, 5, { color: P.blue, kind: 'metal', ...ghost }); }); });
    b.tube([[-0.16, 0.75, -0.1], [-0.16, WING.h + 1.5, -0.1]], 0.07, 9, { color: 0x4a3f3c, kind: 'metal', ...ghost }); b.at([-0.16, WING.h + 1.5, -0.1], 0, () => b.lathe([[0.16, 0], [0, 0.12]], 10, { color: 0x4a3f3c, kind: 'metal', ...ghost }));
  });
  // Plants everywhere there is light, and what they drink from.
  for (const [x, z, size, kind] of [[-10.55, -9.95, 0.62, 'agave'], [-9.7, -10.0, 0.42, 'tuft'], [-6.35, -10.0, 0.7, 'cactus'], [-10.6, -3.1, 0.55, 'cactus'], [-6.1, -8.7, 0.45, 'agave'], [-10.65, -8.3, 0.4, 'tuft']] as const) parts.pot(b, [x, F, z], size, kind);
  for (const [x, z] of [[-9.2, -8.0], [-6.7, -3.5]]) b.at([x, WING.h - 0.3, z], 0, () => { for (let k = 0; k < 3; k++) b.tube([[0, 0, 0], [Math.sin(k * 2.1) * 0.16, -0.55, Math.cos(k * 2.1) * 0.16]], 0.006, 4, { color: P.cream, kind: 'cloth', ...ghost }); b.lathe([[0, -0.75], [0.12, -0.74], [0.18, -0.55], [0.15, -0.55], [0.1, -0.68], [0, -0.68]], 12, { color: P.clay, kind: 'stone', ...ghost }); for (let k = 0; k < 3; k++) parts.vines(b, [-0.18 + k * 0.1, -0.52, k * 0.07 - 0.1], 0.18, b.between(0.4, 0.9)); parts.tuft(b, [0, -0.6, 0], 0.35, P.lime); });
  b.at([-7.0, F, -10.0], 0.9, () => wateringCan(b));
  parts.pendant(b, [-8.0, WING.h - 0.25, -5.6], 0.35, 0.5, 5); parts.pendant(b, [-7.0, WING.h - 0.25, -9.0], 0.3, 0.35, 4.5);
  // A line of small bulbs over the hammock.
  parts.garland(b, [WING.from + 0.45, 2.7, -7.7], [WING.to - 0.4, 2.7, -7.7], 0.25, 0.25);
  // The switch of the lamps, beside the passage.
  b.at([-HALL.w / 2 + 0.38, 1.35, SWITCH[2]], Math.PI / 2, () => { b.slab(rectangle(0.15, 0.24, 0.02), 0.03, { color: P.gold, kind: 'metal', ...ghost }); b.at([0, 0.03, 0.03], 0, () => b.box(0.03, 0.05, 0.05, { color: P.iron, kind: 'metal', ...ghost })); });
}
export const DESK: P3 = [-9.35, 0, -2.75], BED: P3 = [-8.35, 0, -9.45], SWITCH: P3 = [-5.1, 0, -4.05];
/** Where he stands in the doorway of the wing, and the hinge of its door. */
export const HATCH = { x: -6.95 - 0.05, w: 1.2, h: 2.3, z: WING.front - 0.2 };

function wireless(b: Builder): void {
  b.at([0, 0, -0.1], 0, () => b.slab(arch(0.46, 0.36, 0, 0, 0.16, 12), 0.2, { color: P.red, kind: 'wood', bevel: 0.025, ...ghost }));
  b.at([-0.1, 0.17, 0.1], 0, () => { b.slab(disc(0.09, 0, 0, 16), 0.01, { color: 0xd9b878, kind: 'cloth', bevel: 0.003, ...ghost }); for (let k = -2; k < 3; k++) b.at([0, k * 0.032, 0.01], 0, () => b.box(0.15, 0.008, 0.006, { color: P.plank, kind: 'wood', bevel: 0, ...ghost })); });
  b.at([0.11, 0.22, 0.1], 0, () => b.slab(rectangle(0.15, 0.08, 0.02), 0.01, { color: 0xffe2a4, kind: 'lamp', glow: 0.7, bevel: 0.003, ...ghost }));
  for (const x of [0.07, 0.15]) b.at([x, 0.1, 0.1], 0, () => b.slab(disc(0.025, 0, 0, 10), 0.025, { color: P.gold, kind: 'metal', bevel: 0.005, ...ghost }));
  b.tube([[0.18, 0.3, -0.05], [0.3, 0.72, -0.1]], 0.005, 4, { color: P.chalk, kind: 'metal', ...ghost });
}
function telephone(b: Builder): void {
  b.at([0, 0, 0], 0, () => b.slab([[-0.12, 0], [0.12, 0], [0.09, 0.1], [-0.09, 0.1]], 0.16, { color: P.turquoise, kind: 'plain', bevel: 0.02, ...ghost }));
  b.at([0, 0.055, 0.16], 0, () => b.slab(disc(0.05, 0, 0, 14), 0.012, { color: P.chalk, kind: 'plain', bevel: 0.004, ...ghost }, Array.from({ length: 8 }, (_, k) => disc(0.008, Math.cos(k * 0.7) * 0.034, Math.sin(k * 0.7) * 0.034, 6))));
  b.tube(curve([[-0.15, 0.115, 0.08], [-0.12, 0.155, 0.08], [0, 0.17, 0.08], [0.12, 0.155, 0.08], [0.15, 0.115, 0.08]], 12), (t) => 0.02 + 0.018 * Math.abs(t * 2 - 1) ** 3, 8, { color: P.turquoise, kind: 'plain', ...ghost });
}
function chair(b: Builder): void {
  const w: Look = { color: P.wood, kind: 'wood', ...ghost };
  b.at([0, 0.44, 0], 0, () => b.box(0.46, 0.05, 0.44, { ...w, color: P.red, ghost: false }));
  for (const [x, z, h] of [[-0.19, 0.18, 0.44], [0.19, 0.18, 0.44], [-0.19, -0.19, 0.98], [0.19, -0.19, 0.98]]) b.tube([[x, 0, z], [x, h, z]], 0.022, 6, w);
  for (const y of [0.66, 0.8, 0.94]) b.at([0, y, -0.2], 0, () => b.box(0.4, 0.07, 0.025, w));
}
function wateringCan(b: Builder): void {
  b.lathe([[0.13, 0], [0.14, 0.02], [0.13, 0.26], [0.1, 0.28]], 14, { color: P.turquoise, kind: 'metal', ...ghost });
  b.tube([[0.12, 0.06, 0], [0.38, 0.34, 0]], (t) => 0.032 - 0.012 * t, 7, { color: P.turquoise, kind: 'metal', ...ghost }); b.at([0.39, 0.35, 0], 0, () => b.lathe([[0.02, -0.02], [0.065, 0.03], [0, 0.04]], 10, { color: P.gold, kind: 'metal', ...ghost }), 0, -0.85);
  b.tube(curve([[0.08, 0.27, 0], [0, 0.42, 0], [-0.2, 0.34, 0], [-0.13, 0.08, 0]], 14), 0.014, 5, { color: P.turquoise, kind: 'metal', ...ghost });
}

// --- What moves, each around its own origin ----------------------------------------------------------------------

/** One board of the door: a stripe of the poncho. `k` from the ground up. Its middle at the origin, its front along +z. */
export function gatePanel(b: Builder, k: number): void {
  const w = GATE.w + 0.3, h = (GATE.h + 0.1) / GATE.panels, base = [P.red, P.cream, P.red, P.turquoise, P.red, P.cream][k], over = [P.gold, P.red, P.cream, P.cream, P.gold, P.red][k];
  b.at([0, 0, -0.03], 0, () => b.slab(rectangle(w, h - 0.012), 0.06, { color: base, kind: 'wood', wear: -0.05, bevel: 0.015, ...ghost }));
  const n = 12, step = (w - 0.2) / n;
  for (let i = 0; i < n; i++) b.at([-w / 2 + 0.1 + (i + 0.5) * step, 0, 0.03], 0, () => {
    const a = h * 0.36, c = step * 0.48;
    if (k % 3 === 0) b.slab([[-c, -a], [0, a * 0.2], [c, -a], [c, -a * 0.3], [0, a], [-c, -a * 0.3]], 0.014, { color: over, kind: 'wood', bevel: 0.004, front: true, ...ghost });
    else if (k % 3 === 1) b.slab([[-c * 0.8, 0], [0, -a], [c * 0.8, 0], [0, a]], 0.014, { color: over, kind: 'wood', bevel: 0.004, front: true, ...ghost }, [[[-c * 0.35, 0], [0, -a * 0.45], [c * 0.35, 0], [0, a * 0.45]]]);
    else for (const s of [-1, 1]) b.slab([[-c, s * a], [c, s * a], [0, s * a * 0.15]], 0.014, { color: i % 2 ? over : P.gold, kind: 'wood', bevel: 0.004, front: true, ...ghost });
  });
  for (const x of [-w * 0.32, 0, w * 0.32]) b.at([x, -h / 2 + 0.03, -0.07], 0, () => b.box(0.08, h - 0.06, 0.04, iron));
  for (const s of [-1, 1]) b.at([(s * w) / 2, 0, -0.04], 0, () => b.lathe([[0, -0.03], [0.04, -0.03], [0.04, 0.03], [0, 0.03]], 8, iron), 0, Math.PI / 2);
  if (k === 0) b.at([0, -0.02, -0.12], 0, () => b.box(0.3, 0.04, 0.05, { color: P.gold, kind: 'metal', ...ghost }));
}
/** The rails that carry it, fixed. `path` gives a point of the way for a length, m. */
export function gateRails(b: Builder, path: (s: number) => { y: number; z: number }, long: number): void {
  for (const s of [-1, 1]) {
    b.tube(Array.from({ length: 40 }, (_, k) => { const { y, z } = path((k / 39) * long); return [s * (GATE.w / 2 + 0.2), y, z - 0.04] as P3; }), 0.045, 6, { color: 0x6c625a, kind: 'metal', ...ghost });
    const end = path(long); b.tube([[s * (GATE.w / 2 + 0.2), end.y, end.z], [s * (GATE.w / 2 + 0.2), HALL.ceiling, end.z]], 0.02, 5, iron);
  }
  // The button, and its box, on both sides of the wall.
  for (const [z, yaw] of [[0.02, 0], [-HALL.wall - 0.02, Math.PI]] as const) b.at([GATE.w / 2 + 0.42, 1.25, z], yaw, () => { b.slab(rectangle(0.2, 0.3, 0.03), 0.06, { color: P.gold, kind: 'metal', ...ghost }); b.at([0, 0, 0.06], 0, () => b.slab(disc(0.055), 0.04, { color: P.red, kind: 'plain', bevel: 0.01, ...ghost })); });
}
export function hatchDoor(b: Builder): void { b.at([HATCH.w / 2, 0.02, -0.04], 0, () => { door(b, HATCH.w, HATCH.h - 0.03, P.red); b.at([0, 0, 0], Math.PI, () => b.at([0, 0, 0], 0, () => b.slab(arch(HATCH.w - 0.14, HATCH.h - 0.12, 0, 0, 0.5, 10), 0.012, { color: P.turquoise, kind: 'wood', bevel: 0.004, front: true, ...ghost }, [disc(0.2, 0, 1.55, 16)]))); }); }
/** Both slides of the lift, their origin at the height of the arms. */
export function carriages(b: Builder): void {
  for (const s of [-1, 1]) b.at([s * (BAY.post - 0.02), -0.16, 0], 0, () => { b.box(0.42, 0.62, 0.44, { color: P.gold, kind: 'metal', ...ghost }); for (const z of [-0.2, 0.2]) b.at([-s * 0.2, 0.02, z], 0, () => b.lathe([[0.075, 0], [0.075, 0.16]], 10, { color: P.iron, kind: 'metal', ...ghost })); });
}
/** 1 m long, along +z. */
export function liftArm(b: Builder): void { b.at([0, -0.055, 0.5], 0, () => b.box(0.13, 0.1, 1, { color: P.gold, kind: 'metal', bevel: 0.02, ...ghost })); }
export function liftPad(b: Builder): void { b.lathe([[0.05, -0.06], [0.05, 0.02], [0.11, 0.03], [0.11, 0.07], [0, 0.07]], 14, { color: 0x2a2422, kind: 'plain', ...ghost }); }
/** The flower on his hat, which gives the garage its current. Turns about z. */
export function flower(b: Builder): void {
  const n = 7;
  for (let k = 0; k < n; k++) b.at([0, 0, 0], 0, () => b.sheet((u, v) => { const w = Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.84)) ** 0.75; return [(u - 0.5) * 0.92 * w, 0.16 + v * 1.05, 0.05 + 0.32 * v * v + 0.22 * (u - 0.5) * w]; }, 5, 7, 0.03, { color: P.flower, kind: 'metal', wear: -0.25, ...ghost }, { color: 0xb93f66, kind: 'metal', ...ghost }, (_, v) => (v < 0.25 ? 0xf6a7bd : P.flower)), 0, (k / n) * Math.PI * 2);
  b.at([0, 0, 0.02], 0, () => b.lathe([[0.3, 0], [0.29, 0.1], [0.18, 0.2], [0, 0.23]], 16, { color: P.gold, kind: 'metal', wear: -0.2, ...ghost }), Math.PI / 2);
}
export const FLOWER: P3 = [2.35, 6.75, -HALL.d / 2 + 2.55];
