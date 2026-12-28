import { archway, stone, tinted } from '../../architecture/clay/masonry';
import { box, carve, cylinder, ellipsoid, fuse, noise, outline, prism, rect, rule, type Shape } from '../../architecture/clay/sdf';
import type { Builder, Look, P2, P3 } from '../../architecture/mesh';
import { HUE, main, sash, timber } from '../../quarter/fittings';
import { BAY, crest, DEEP, EDGE, face, FIN, FLOOR, GATE, LAKE, middle, MOUTHS, niche, PORTAL, ROOM, SLIDE, slide, TOWERS } from './plan';
import { portal } from './parts';

export const LIME: Look = { color: 0xe9d2a6, kind: 'plaster', wear: 0.14 }, OCHRE: Look = { color: 0xd8985f, kind: 'plaster', wear: 0.16 }, CUT: Look = { color: 0xd6b27e, kind: 'stone', wear: 0.08 }, BRICK: Look = { color: 0xb4603c, kind: 'terracotta', wear: 0.1 }, WALL: Look = { color: 0xb06a44, kind: 'brick' };
const DAMP: Look = { color: 0xa98058, kind: 'plaster', wear: 0.4 };
export const TAU = Math.PI * 2;

const mass = (h: number): Shape => prism(outline([[LAKE, FLOOR - 0.1], [FIN.top, FLOOR - 0.1], [FIN.top, -FIN.bend], [face(DEEP), DEEP], [LAKE - 1.6, DEEP]]), -h - 0.12, h + 0.12);
/** What is taken out between two fins: a round arch on top, a hollow bottom, down to the ground. */
function hollow(a: number): Shape {
  const spring = -(a + 2.7);
  return rule((x, y, z) => Math.max((niche(y) + 1.7 * (z / a) ** 2 - x) * 0.96, y < spring ? Math.abs(z) - a : Math.hypot(z, y - spring) - a), [2, DEEP - 2, -a - 0.1, 40, -2.6, a + 0.1], 1.12);
}
const blot = (x: number, y: number, z: number, size: number, tall: number, seed: number): Shape => ellipsoid(2.6, tall, size).at(x, y, z).uneven(0.8, 1.6, seed, 2);

/** One bay of the wall, from the middle of a fin to the middle of the next, about its own middle. */
function body(b: Builder, k: number, ...holes: Shape[]): void {
  const h = k ? BAY / 2 : 17, a = h - FIN.half, spring = -(a + 2.7);
  const scars = Array.from({ length: 9 }, (_, n) => { const inside = n % 3 > 0, z = inside ? b.between(-a * 0.8, a * 0.8) : b.pick([-1, 1]) * b.between(h - 2, h), y = b.between(inside ? -48 : -44, inside ? -16 : -5); return blot(inside ? niche(y) + 0.8 : face(y), y, z, b.between(1.0, 2.6), b.between(0.7, 2.2), n * 7 + k * 31); });
  const back = rule((x, y, z) => Math.max(x - (face(y) - 0.35), Math.abs(z) - a - 0.3, LAKE + 1 - x), [LAKE, DEEP, -a - 1, 40, -2, a + 1], 1.2), wet = rule((x, y, z) => y + 51.5 - 2.4 * noise(z * 0.18, 3, x * 0.2 + k) - 0.8 * noise(z * 0.7, 1, k), [-12, DEEP - 1, -h - 1, 44, -47, h + 1], 1.4);
  const old = rule((x, y, z) => Math.max(y + 9 - 0.6 * noise(z * 0.5, 2, k), x + 3), [-12, DEEP, -h - 1, -3, -7, h + 1], 1.2);
  b.clay(carve(0.16, mass(h), hollow(a), ...holes).uneven(0.14, 2.6, 11 + k, 2), LIME, { cell: 0.42, error: b.far ? undefined : 0.05, bump: 0.12, zones: [{ in: fuse(0, ...scars), look: WALL }, { in: wet, look: DAMP }, { in: old, look: { color: 0xb99a72, kind: 'plaster', wear: 0.35 } }, { in: back, look: OCHRE }], within: [LAKE - 3, DEEP + 0.5, -h, 44, 2, h] });
  // The ring of the arch: great blocks, cream and red, and the stone that locks them.
  const count = k ? 23 : 31, tall = 1.25;
  for (let n = 0; n < count; n++) {
    const at = (s: number, by: number): P2 => { const t = (s / count) * Math.PI; return [-Math.cos(t) * (a + by), spring + Math.sin(t) * (a + by)]; }, lock = n === (count - 1) / 2, far = lock ? tall + 0.55 : tall + b.between(-0.05, 0.07), look = { ...(n % 2 ? BRICK : CUT), color: tinted(b, lock ? 0xe9c98f : n % 2 ? 0xb8623c : 0xd9b784, 0.08) };
    b.at([FIN.top - 0.5, 0, 0], Math.PI / 2, () => { const ring: P2[] = [at(n + 0.02, -0.06), at(n + 0.5, -0.06), at(n + 0.98, -0.06), at(n + 0.98, far), at(n + 0.5, far), at(n + 0.02, far)]; b.clay(prism(outline(ring.reverse()), 0, lock ? 0.92 : 0.7 + b.between(-0.03, 0.04), 0.07).uneven(0.03, 0.5, n), { ...look, ghost: true }, { cell: 0.16, error: 0.02, care: 0.5 }); });
  }
}

/** Half of a fin on each side: its bands, its round belvedere, the lit eye of whoever keeps it. */
function dress(b: Builder, k: number, { edge = true } = {}): void {
  const h = k ? BAY / 2 : 17;
  for (const y of [-21.4, -41.6]) for (const s of [-1, 1]) b.at([face(y) - 1.35, y, s * (h - FIN.half / 2)], 0, () => b.clay(box(3.3, 0.62, FIN.half + 0.5, 0.12).uneven(0.03, 0.6, k), { ...CUT, color: tinted(b, 0xd2a873) }, { cell: 0.2, error: 0.02 }));
  // Seen on one side only, so that two bays do not draw it twice.
  b.at([0, 0, h], 0, () => {
    const shape = fuse(0.1, cylinder(2.35, 1.5, 0.06).at(EDGE - 0.1, FLOOR - 1.5, 0), rule((x, y, z) => Math.max((Math.hypot(x - EDGE + 0.1, z) - 2.35 * Math.min(1, Math.max(0.02, (y + 5.4) / 4.2)) ** 0.7) * 0.75, y + 1.1) /* shut at the top: else it goes up for ever, and the belvedere has no floor */, [EDGE - 3, -5.4, -2.7, EDGE + 2.7, -1.1, 2.7], 1.6));
    b.clay(carve(0, shape, box(8, 12, 8).at(EDGE - 4.8 - 0.1, -8, 0)).uneven(0.03, 0.8, k), LIME, { cell: 0.2, error: 0.025, zones: [{ in: box(9, 0.34, 9).at(EDGE, -1.35, 0), look: BRICK }] });
    // Its parapet goes round.
    const parts = 11;
    for (let n = 0; n < parts; n++) { const t = Math.PI * ((n + 0.5) / parts) - Math.PI / 2; b.at([EDGE - 0.1 + Math.cos(t) * 2.12, FLOOR, Math.sin(t) * 2.12], Math.PI / 2 - t, () => { stone(b, 0.62, 0.86, 0.4, { ...LIME, color: tinted(b, 0xe3c798) }, { bites: 3, cell: 0.1 }, { error: 0.02 }); b.at([0, 0.86, 0], 0, () => stone(b, 0.68, 0.2, 0.62, { ...BRICK, color: tinted(b, 0xb4603c) }, { bites: 3, cell: 0.08 }, { error: 0.015 })); }); }
    // A lamp on a post of blue pipe.
    b.at([EDGE - 0.4, FLOOR, 0], 0, () => { b.lathe([[0.34, 0], [0.3, 0.2], [0.15, 0.34], [0.12, 0.6], [0.1, 3.5], [0.17, 3.6], [0.17, 3.75]], 10, { color: HUE.water, kind: 'metal', wear: 0.18 }); b.at([0, 3.75, 0], 0, () => { b.lathe([[0.16, 0], [0.34, 0.24], [0.36, 0.5], [0.3, 0.62]], 10, { color: 0xffd9a0, kind: 'lamp', glow: 1 }); b.lathe([[0.5, 0.56], [0.44, 0.68], [0.2, 0.92], [0.05, 1.12], [0.04, 1.3]], 12, { color: 0x5aa892, kind: 'copper', wear: 0.3 }); }); b.lamp([0, 4.1, 0], 9, 1); });
    // Two eyes under it.
    for (const y of [-8.4, -31]) b.at([face(y) - 0.05, y, 0], Math.PI / 2, () => { b.clay(carve(0.03, prism(archway(1.7, 2.5), -0.2, 0.22, 0.05), prism(archway(1.05, 1.85, 0, 0.3), -1, 1)), { ...BRICK, color: tinted(b, 0xb8623c) }, { cell: 0.1, error: 0.015 }); b.at([0, 0.3, 0.06], 0, () => sash(b, 1.05, 1.85, { lit: 0.7, round: 0.52 })); }, y < -FIN.bend ? -Math.atan(FIN.slope) : 0);
  });
  // The floor of the promenade and its kerb; the coping of both sides.
  const rows = b.far ? 1 : 4, cols = b.far ? 3 : Math.round(h * 2 / 1.25), deep = EDGE - 0.3 - 5.75;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const w = deep / rows, long = (h * 2) / cols; b.at([5.95 + (r + 0.5) * w, FLOOR - 0.12, -h + (c + 0.5 + (r % 2 ? 0.3 : 0)) * long - (r % 2 ? 0.15 * long : 0)], 0, () => b.box(w - 0.03, 0.12, long - 0.03, { color: tinted(b, b.pick([0xc79a70, 0xd2ab7d, 0xb98a63]), 0.07), kind: 'stone', wear: 0.12, bevel: 0.03, ghost: true })); }
  for (let z = -h + 0.6; z < h; z += 1.2) { b.at([5.85, FLOOR - 0.2, z], 0, () => b.box(0.3, 0.22, 1.17, { ...CUT, color: tinted(b, 0xd9bb8c), bevel: 0.04, ghost: true, fine: true })); b.at([-5.45, FLOOR - 0.1, z], 0, () => b.box(0.52, 0.98, 1.2, { ...LIME, color: tinted(b, 0xe3c798, 0.04), bevel: 0.05, ghost: true })); b.at([-5.45, FLOOR + 0.88, z], 0, () => b.box(0.82, 0.2, 1.17, { ...BRICK, color: tinted(b, 0xb4603c), bevel: 0.05, ghost: true })); }
  if (edge) for (let z = -h + 2.9; z < h - 2.4; z += 1.2) { b.at([EDGE, FLOOR - 0.1, z], 0, () => b.box(0.46, 0.98, 1.2, { ...LIME, color: tinted(b, 0xe3c798, 0.04), bevel: 0.05, ghost: true })); b.at([EDGE, FLOOR + 0.88, z], 0, () => b.box(0.74, 0.2, 1.17, { ...BRICK, color: tinted(b, 0xb4603c), bevel: 0.05, ghost: true })); }
  // What holds the edge up: a row of corbels.
  for (let z = -h + 3.2; z < h - 2.6; z += 1.5) b.at([FIN.top - 0.1, -1.1, z], 0, () => b.box(0.75, 0.6, 0.5, { ...CUT, color: tinted(b, 0xc99560), bevel: 0.08, ghost: true }));
  b.at([FIN.top + 0.12, -0.5, 0], 0, () => b.box(0.62, 0.42, h * 2 - 4.6, { ...BRICK, bevel: 0.08, ghost: true }));
}
const set = (b: Builder, k: number, draw: () => void): void => { const z = middle(k), c = crest(z); b.at([c.x, c.y, z], c.yaw, draw); };

/** One that has nothing but its height, and the seasons: `k` changes where it is worn. */
export const plain = (k: number) => (b: Builder): void => { b.reseed(k + 40); set(b, k, () => { body(b, k); dress(b, k); feet(b, k); }); };
/** Agaves on the ledges. */
function feet(b: Builder, k: number): void {
  const h = k ? BAY / 2 : 17;
  for (let n = 0; n < 5; n++) { const y = -21.4 - 20.2 * (n % 2), side = b.pick([-1, 1]); b.at([face(y) - 0.6, y + 0.6, side * (h - 1.2 + b.between(-0.4, 0.4))], b.random() * 6, () => tuft(b, b.between(0.5, 0.95))); }
}
export function tuft(b: Builder, r: number): void { for (let n = 0; n < 13; n++) b.blade([0, 0, 0], n * 2.4, b.between(0.5, 1.15), r * b.between(0.8, 1.2), r * 0.2, 0.5, 0x5f7a3c, 0xa9b558, 3); }

/** The bay of the breach: a wider arch, a hole where the root came through, the mouth of the great gate. */
export function breach(b: Builder): void {
  b.reseed(7);
  const cracks: Shape[] = [[0.5, 9], [1.35, 6], [2.5, 8], [3.6, 7], [4.4, 9.5], [5.5, 6]].map(([a, long], n) => { const from: P3 = [10, -22 + Math.sin(a) * 4.6, Math.cos(a) * 4.6], mid: P3 = [10, from[1] + Math.sin(a + 0.25) * long * 0.5, from[2] + Math.cos(a + 0.25) * long * 0.5], to: P3 = [10, from[1] + Math.sin(a - 0.1) * long, from[2] + Math.cos(a - 0.1) * long]; return rule((x, y, z) => { const seg = (p: P3, q: P3, w0: number, w1: number) => { const dy = q[1] - p[1], dz = q[2] - p[2], t = Math.min(1, Math.max(0, ((y - p[1]) * dy + (z - p[2]) * dz) / (dy * dy + dz * dz))); return Math.hypot(y - p[1] - dy * t, z - p[2] - dz * t) - (w0 + (w1 - w0) * t); }; return Math.max(Math.min(seg(from, mid, 0.55, 0.3), seg(mid, to, 0.3, 0.06)), x - 30, niche(y) - 1.1 - x); }, [4, Math.min(from[1], mid[1], to[1]) - 1, Math.min(from[2], mid[2], to[2]) - 1, 26, Math.max(from[1], mid[1], to[1]) + 1, Math.max(from[2], mid[2], to[2]) + 1], 1.1).uneven(0.12, 0.7, n); });
  const hole = ellipsoid(12, 5.2, 5.6).at(9, -22, 0.2).uneven(0.7, 1.7, 5, 2), mouth = prism(archway(6.4, 8.4, 0, -62.5), -30, 30).at(0, 0, 0, Math.PI / 2);
  set(b, 0, () => { body(b, 0, hole, mouth, ...cracks); dress(b, 0); });
  // What broke off when it came: still where it rolled.
  for (const [x, z, s] of [[24, -9, 1.9], [27.5, -11.5, 1.1], [23.5, 10.5, 1.5], [33, -7.5, 1.2], [38, -10.5, 0.8], [30, 11.5, 0.9], [26, -6.2, 0.8]]) b.at([x, -61.4, z], b.random() * 6, () => { b.clay(box(s * 1.7, s * 1.3, s * 1.4, 0.16).at(0, s * 0.35, 0, 0, b.between(-0.4, 0.4), b.between(-0.3, 0.3)).uneven(0.16, 0.7, s * 9, 2), LIME, { cell: 0.16, error: 0.025, zones: [{ in: box(9, 9, 9).at(0, s * 0.2, s * 4.9 + 0.1), look: WALL }] }); });
}
/** The one with the room: `inside` is taken out of it. */
export function lodge(b: Builder): void {
  b.reseed(21);
  const z0 = middle(1), [x0, x1] = ROOM.x, zm = (ROOM.z[0] + ROOM.z[1]) / 2 - z0, wide = ROOM.z[1] - ROOM.z[0];
  const room = rule((x, y, z) => { const u = Math.abs(z - zm) - wide / 2, top = ROOM.y + ROOM.high - 2.6 * ((z - zm) / (wide / 2)) ** 2; return Math.max(u, x0 - x, x - x1, ROOM.y - 0.2 - y, (y - top) * 0.8); }, [x0 - 0.1, ROOM.y - 0.3, zm - wide / 2 - 0.1, x1 + 0.1, ROOM.y + ROOM.high + 0.1, zm + wide / 2 + 0.1], 1.3);
  const across = (w: number, h: number, z: number, y: number) => prism(archway(w, h, 0, 0), -4, 6).at(ROOM.x[1] + 1, y, z - z0, Math.PI / 2);
  set(b, 1, () => { body(b, 1, room, across(3.4, 3.7, ROOM.door, ROOM.y + 0.05), across(1.5, 1.9, 34.6, ROOM.y + 1.1), across(1.5, 1.9, 25.8, ROOM.y + 1.1)); dress(b, 1, { edge: false }); feet(b, 1); });
}
/** The parapet of the bay of the room, open where the cage leaves. */
export function brim(b: Builder): void {
  for (let z = 19.9; z < 41; z += 1.2) if (Math.abs(z - 39) > 1.7) { b.at([EDGE - 0.07, FLOOR - 0.25, z], 0, () => b.box(0.46, 0.98, 1.2, { ...LIME, color: tinted(b, 0xe3c798, 0.04), bevel: 0.05, ghost: true })); b.at([EDGE - 0.07, FLOOR + 0.73, z], 0, () => b.box(0.74, 0.2, 1.17, { ...BRICK, color: tinted(b, 0xb4603c), bevel: 0.05, ghost: true })); }
}
/** The bay of the spillway: no hollow, a tall gap in the edge between two pillars. */
export function weir(b: Builder): void {
  b.reseed(33);
  set(b, 3, () => {
    const h = BAY / 2, run = rule((x, y, z) => Math.max(slide(x) - 0.4 - y, Math.abs(z) - SLIDE.half, EDGE - 0.4 - x), [EDGE - 0.5, DEEP, -SLIDE.half - 0.1, 45, 3, SLIDE.half + 0.1], 1.2);
    b.clay(carve(0.12, mass(h), run).uneven(0.14, 2.6, 5, 2), LIME, { cell: 0.42, error: b.far ? undefined : 0.05, bump: 0.12, within: [LAKE - 3, DEEP + 0.5, -h, 44, 2, h], zones: [{ in: rule((x, y, z) => y + 51 - 2.4 * noise(z * 0.18, 3, x * 0.2), [-12, DEEP - 1, -h - 1, 44, -46, h + 1], 1.4), look: DAMP }, { in: fuse(0, blot(12, -9, -11, 1.8, 1.6, 3), blot(14, -24, 11.5, 2, 2.4, 9), blot(20, -36, -11, 2.4, 1.4, 5)), look: WALL }] });
    dress(b, 3, { edge: false });
    for (const s of [-1, 1]) {
      // Pillars of the gate, capped with copper, and what is left of the edge.
      b.at([EDGE, FLOOR - 0.2, s * (GATE.wide / 2 + 0.75)], 0, () => { b.clay(fuse(0.05, box(1.5, 3.7, 1.4, 0.12), box(1.8, 0.7, 1.7, 0.1)).uneven(0.03, 0.6, s + 3), LIME, { cell: 0.14, error: 0.02, zones: [{ in: box(3, 0.4, 3).at(0, 2.7, 0), look: { color: HUE.red, kind: 'plaster', wear: 0.3 } }] }); b.at([0, 3.62, 0], 0, () => b.lathe([[0.3, 0], [1.12, 0], [1.1, 0.14], [0.8, 0.5], [0.5, 1.0], [0.14, 1.5], [0.1, 1.9], [0.22, 2.05], [0.02, 2.3]], 14, { color: 0x5aa892, kind: 'copper', wear: 0.35 })); });
      for (let z = GATE.wide / 2 + 1.6; z < h - 2.2; z += 1.2) b.at([EDGE, FLOOR - 0.1, s * z], 0, () => { b.box(0.46, 0.98, 1.2, { ...LIME, color: tinted(b, 0xe3c798, 0.04), bevel: 0.05, ghost: true }); b.at([0, 0.98, 0], 0, () => b.box(0.74, 0.2, 1.17, { ...BRICK, color: tinted(b, 0xb4603c), bevel: 0.05, ghost: true })); });
    }
  });
}
/** The spillway, on four falling arches. */
export function flume(b: Builder): void {
  b.reseed(3);
  const z0 = SLIDE.z, w = SLIDE.half + 0.85, x0 = 9.9, holes = ([[24.5, 6.4], [38.5, 9.6], [54.5, 10.4], [70.5, 9.4], [85, 7]] as const).map(([x, wide]) => prism(archway(wide, slide(x) - wide * 0.42 - 3.4 + 68, x, -68), -20, 20).at(0, 0, z0));
  const whole = rule((x, y, z) => { const u = Math.abs(z - z0), floor = slide(x); return Math.max(u - w, (y - floor - SLIDE.wall) * 0.72, x0 - x, x - SLIDE.to, Math.min(SLIDE.half - u, (y - floor + 0.06) * 0.72)); /* a block and what is dug in it: no jump at the foot of its walls, which came out as spikes */ }, [x0, -68, z0 - w - 0.1, SLIDE.to, 2, z0 + w + 0.1], 1.45), inner = rule((x, y, z) => Math.max(Math.abs(z - z0) - SLIDE.half - 0.05, Math.abs(y - slide(x)) - 0.8), [x0, -68, z0 - w, SLIDE.to + 1, 3, z0 + w], 1.5);
  const stain = rule((x, y, z) => Math.max(Math.abs(z - z0 + 0.8 * noise(x * 0.12, 2, 1)) - 2.0 - 0.7 * noise(x * 0.2, 5, z * 0.4), Math.abs(y - slide(x)) - 0.7), [x0, -68, z0 - w, SLIDE.to + 1, 3, z0 + w], 1.6);
  b.clay(carve(0.14, whole, ...holes).uneven(0.1, 2.2, 8, 2), LIME, { cell: 0.36, error: b.far ? undefined : 0.045, floor: DEEP - 0.5, zones: [{ in: stain, look: { color: 0x8f9a7c, kind: 'plaster', wear: 0.3 } }, { in: inner, look: { color: 0xcfa574, kind: 'plaster', wear: 0.22 } }, { in: rule((x, y) => slide(x) - 1.6 - y < 0 && slide(x) - 0.9 - y > 0 ? -0.3 : 0.3, [x0, -68, z0 - w - 1, SLIDE.to, 2, z0 + w + 1], 1.5), look: BRICK }] });
  // The coping of its two walls, and the rungs of brick across the bottom, worn by what went down.
  for (const s of [-1, 1]) for (let x = 14.5; x < SLIDE.to - 0.3;) { const m = (slide(x + 0.3) - slide(x - 0.3)) / 0.6, step = 1.25 / Math.hypot(1, m); b.at([x, slide(x) + SLIDE.wall - 0.05, z0 + s * (SLIDE.half + 0.42)], 0, () => b.box(1.2, 0.2, 1.06, { ...BRICK, color: tinted(b, 0xb4603c), bevel: 0.05, ghost: true }), 0, Math.atan(m)); x += step; }
  for (let x = 20; x < 96; x += 7.5) { const m = (slide(x + 0.3) - slide(x - 0.3)) / 0.6; b.at([x, slide(x) - 0.1, z0], 0, () => b.box(0.5, 0.1, SLIDE.half * 2, { ...CUT, color: 0xb98a63, bevel: 0.03, ghost: true, fine: true }), 0, Math.atan(m)); }
}
/** Houses of the wheels nobody turned any more: a round tower in the lake, a dome of copper, a bridge to the crest. About its own foot. */
export function tower(b: Builder): void {
  b.reseed(12);
  const R = 3.6, door = prism(archway(1.5, 2.7), 0, 6).at(0, FLOOR, 0, Math.PI / 2), win = [2.2, 3.4, 4.5].map((a) => prism(archway(1.1, 2.1), 0, 6).at(0, 1.3, 0, a));
  const hollowed = carve(0.05, fuse(0.12, rule((x, y, z) => Math.max((Math.hypot(x, z) - R - Math.max(0, -y - 1) * 0.035) * 0.98, y - 5.9), [-7, -58, -7, 7, 6.1, 7], 1.05), cylinder(R + 0.32, 0.7, 0.1).at(0, 5.2, 0), cylinder(R + 0.3, 0.6, 0.1).at(0, -0.8, 0)), cylinder(R - 0.45, 5.4).at(0, FLOOR, 0), door, ...win).uneven(0.06, 1.5, 4, 2);
  b.clay(hollowed, LIME, { cell: 0.26, error: b.far ? undefined : 0.03, floor: -56, zones: [{ in: cylinder(R + 1, 0.55).at(0, 5.25, 0), look: BRICK }, { in: cylinder(R + 1, 0.4).at(0, -0.7, 0), look: { color: HUE.red, kind: 'plaster', wear: 0.3 } }, { in: rule((x, y, z) => y + 12 - noise(x * 0.4, 1, z * 0.4), [-8, -58, -8, 8, -10, 8], 1.2), look: { color: 0xb99a72, kind: 'plaster', wear: 0.35 } }] });
  for (const a of [2.2, 3.4, 4.5]) b.at([Math.sin(a) * (R - 0.25), 1.3, Math.cos(a) * (R - 0.25)], a, () => sash(b, 1.1, 2.1, { lit: 0.75, round: 0.55 }));
  // The dome, leaf by leaf.
  b.at([0, 5.9, 0], 0, () => {
    b.lathe([[R + 0.62, 0], [R + 0.6, 0.12], [R - 0.05, 0.4], [R - 0.3, 1.2], [R - 0.95, 2.4], [1.5, 3.5], [0.5, 4.1], [0.24, 4.5], [0.2, 5.1], [0.34, 5.3], [0.3, 5.5], [0.03, 6.3]], 24, { color: 0x4f9d89, kind: 'copper', wear: 0.35 });
    for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU; b.tube([[R + 0.02, 0.36], [R - 0.26, 1.2], [R - 0.9, 2.42], [1.54, 3.52], [0.54, 4.1]].map(([r, y]) => [Math.sin(a) * r, y + 0.03, Math.cos(a) * r] as P3), 0.075, 5, { color: 0x3f8474, kind: 'copper', wear: 0.4, ghost: true }); }
  });
  // To the crest: two beams, planks, a pipe that plunges into the lake.
  b.at([3.2, FLOOR - 0.12, 0], 0, () => { for (let k = 0; k < 4; k++) b.at([0.35 + k * 0.42, 0, 0], 0, () => b.box(0.38, 0.1, 1.7, { color: tinted(b, 0x8a6748), kind: 'wood', wear: 0.25, bevel: 0.02 })); });
  timber(b, [3, -0.2, -0.7], [5.2, -0.2, -0.7], 0.2); timber(b, [3, -0.2, 0.7], [5.2, -0.2, 0.7], 0.2);
  main(b, [[-1.6, -0.5, 3.9], [-1.6, -40, 5.0]], 0.42, { every: 6 }); main(b, [[1.6, -0.5, 3.8], [1.6, -46, 4.8]], 0.3, { every: 6, mended: 2 });
}
/** What the canton sees of it from anywhere: ./afar.ts. */
export function whole(b: Builder): void { for (const k of [-7, -6, -5, -4, -3, -2, -1, 2, 4]) plain(k)(b); breach(b); lodge(b); weir(b); flume(b); for (const z of TOWERS) { const c = crest(z); b.at([c.x - 9, c.y, z], c.yaw, () => tower(b)); } b.at([PORTAL.x, PORTAL.y, 0], 0, () => portal(b)); }
/** Three mouths of stone low in the wall, dry for three years. */
export function mouths(b: Builder): void { b.reseed(2); for (const [x, y, z] of MOUTHS) b.at([x, y, z], Math.PI / 2, () => { b.clay(carve(0.05, fuse(0.1, box(3.4, 2.9, 2.6, 0.2).at(0, -1.45, 0), box(2.6, 0.7, 4.4, 0.2).at(0, -1.35, 0.9)), prism(archway(2.0, 1.9, 0, -0.75), -3, 9), box(1.9, 0.5, 6, 0.1).at(0, -0.8, 1)).uneven(0.05, 0.8, z), CUT, { cell: 0.16, error: 0.025, zones: [{ in: box(9, 0.4, 9).at(0, 1.1, 0), look: BRICK }] }); }); }
