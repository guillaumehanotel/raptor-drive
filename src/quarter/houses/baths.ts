import { adobe, buttress, stone } from '../../architecture/clay/masonry';
import { archway, box, carve, cylinder, ellipsoid, fuse, lathe, outline, prism, rect, round, type Flat } from '../../architecture/clay/sdf';
import { curve, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import * as THREE from 'three';
import { bracket, climber, door, flange, HUE, lantern, main, plaque, pot, shelf, tiles, timber, towel, valve } from '../fittings';
import type { House } from '../house';
import { boots, cascade, fall, footprint, pool, roundArch, stool, strokes, washing, WATER } from '../parts-e';

/** The hall: where its middle is, its outer radius, the thickness of its wall, the top of that wall. */
const MID: P3 = [1.5, 0, -5.1], R = 4.95, THICK = 0.5, TOP = 3.45, TURN = -0.1;
const PALE: Look = { color: HUE.pale, wear: 0.1 }, FOOT: Look = { color: HUE.foot, wear: 0.16 }, WARM: Look = { color: 0xd8955f, wear: 0.12 };
/** The tiles of the seats say how warm each is, from under the fall to the ends of the last row. */
const RANKS = [0xb23a26, 0xc0573a, 0xc97f55, 0xcfa77e, 0xa9aba0, 0x7f98a6];
/** Each tier: radius of the front of its seats, height of their tops. The water runs a hand under each. */
const TIERS: [r: number, y: number][] = [[2.2, 0.62], [2.92, 1.08], [3.64, 1.54]], DROP = 0.2;
const { PI, sin, cos } = Math;
/** Rad round the hall, 0 = the street: its place in the frame of the house. */
const spot = (a: number, r: number, y: number): P3 => [MID[0] + sin(a + TURN) * r, y, MID[2] + cos(a + TURN) * r];
const bather = (tier: number, a: number) => ({ at: spot(a, TIERS[tier][0] + 0.13, TIERS[tier][1] - 0.13), face: a + TURN + PI });
/** On the sign: a bulb, its roots in a wave. */
const SIGN: Flat[] = [round(0.2, 0, 0.16), strokes([[[0, 0.3], [-0.05, 0.46]], [[0, 0.3], [0.07, 0.44]]], 0.028), strokes([-0.5, -0.22, 0.05, 0.3, 0.55].map((a) => [[a * 0.26, 0], [a * 0.42, -0.13], [a * 0.6, -0.24]] as P2[]), 0.022), strokes([Array.from({ length: 17 }, (_, k) => [-0.46 + k * 0.0575, -0.35 + 0.035 * sin(k * 1.1)] as P2)], 0.03)];

/**
 * The great root bath. Before the water stopped, forty people sat here each noon, by rank of warmth. A thread is back:
 * it warms itself in the sun on the roof, comes in by the top of the dome and goes down from tier to tier. The warmest
 * place, under the fall, belongs to an onion who has not come back; three people sit as near to it as they dare.
 */
export const house: House = {
  name: 'Bain de racines', w: 16, deep: 11,
  draw(b: Builder): void { hall(b); inside(b); dome(b); boiler(b); yard(b); },
  folk: [
    { who: 'beet', ...bather(0, PI - 0.26), act: 'bathe' }, { who: 'tomato', ...bather(1, PI + 0.36), act: 'bathe' }, { who: 'garlic', ...bather(0, PI + 0.78), act: 'bathe' },
    { who: 'leek', at: [-1.75, 0.14, 0.42], face: 0.35, act: 'watch' }, { who: 'pear', at: [6.35, 0.3, -0.62], face: 0.1, act: 'sleep' },
  ],
};

function hall(b: Builder): void {
  // Three doors on the square and two windows, none of a size: a round wall that is mostly open.
  const gaps: { a: number; flat: Flat; y: number }[] = [{ a: 0, flat: archway(3.5, 3.0, 0, 0, 1.55), y: 0.12 }, { a: 0.83, flat: archway(2.3, 2.45), y: 0.12 }, { a: -0.86, flat: archway(2.1, 2.3), y: 0.12 }, { a: 1.52, flat: archway(0.9, 1.3), y: 1.2 }, { a: -1.52, flat: archway(0.8, 1.2), y: 1.2 }];
  const ring = lathe(outline([[R - THICK, -1.5], [R + 0.16, -1.5], [R + 0.06, 0.5], [R, 1.6], [R - 0.03, TOP - 0.34], [R + 0.1, TOP - 0.26], [R + 0.12, TOP], [R - THICK, TOP + 0.02]]));
  const eyes = [-0.42, 0.42].map((a) => prism(round(0.17), R - 1, R + 1).at(0, 3.0, 0, a));
  void eyes;
  b.at(MID, TURN, () => {
    const cuts = gaps.map(({ a, flat, y }) => prism(flat, R - 1.4, R + 1, 0, 0.05, R - 0.3).at(0, y, 0, a));
    b.clay(carve(0.06, ring, ...cuts).wobble(0.045, 2.1, 4).uneven(0.016, 0.7, 7, 2), PALE, { cell: 0.095, error: 0.011, floor: -1.5, zones: [
      { in: cylinder(R - THICK + 0.05, 1.5).at(0, 0, 0), look: { color: 0xa34a33, wear: 0.1 } }, { in: cylinder(R - THICK + 0.05, 9).at(0, -2, 0), look: WARM },
      { in: fuse(0, ...cuts.map((c) => c.grow(0.01))), look: WARM }, { in: box(30, 2.5, 30).at(0, -1.95, 0).uneven(0.05, 0.4, 3, 2), look: FOOT }] });
    const pale: Look = { color: 0xe0c491, kind: 'stone', wear: 0.05 }, clay: Look = { color: 0xb8603f, kind: 'terracotta', wear: 0.1 };
    b.at([0, 0.12, 0], 0, () => roundArch(b, R + 0.02, 3.5, 1.45, { rise: 1.55, tall: 0.3, count: 15, jambs: 1.2, look: pale, key: clay }));
    b.at([0, 0.12, 0], 0.83, () => roundArch(b, R + 0.02, 2.3, 1.3, { tall: 0.25, count: 11, look: clay }));
    b.at([0, 0.12, 0], -0.86, () => roundArch(b, R + 0.02, 2.1, 1.25, { tall: 0.25, count: 11, look: clay }));
    // Stones on the top of the wall, under the copper.
    for (let k = 0; k < 34; k++) b.at([0, 0, 0], (k / 34) * PI * 2, () => b.at([0, TOP - 0.02, R - 0.12], b.between(-0.02, 0.02), () => stone(b, 0.89, 0.16, 0.52, { color: k % 7 ? 0xb8603f : 0xc77a52, kind: 'terracotta', wear: 0.1 }, { round: 0.05, bites: 3, cell: 0.08 }, { error: 0.012 })));
    // The beam under the leaves of the dome closes the hall.
    b.at([0, TOP + 0.1, 0], 0, () => b.lathe([[R - 0.42, 0], [R - 0.2, 0], [R - 0.2, 0.32], [R - 0.42, 0.32], [R - 0.42, 0]], 28, { color: HUE.dark, kind: 'wood', wear: 0.2, ghost: true }));
  });
  // The threshold: two wide worn steps, and a gutter through them for what the hall has no more use for.
  b.at([MID[0] - 0.2, 0, 0.2], TURN, () => {
    for (const [z, w, y] of [[0.05, 4.9, 0.22], [0.55, 5.7, 0.1]] as const) for (const s of [-1, 1]) { const own = (w - 0.4) / 2; for (let k = 0; k < 2; k++) b.at([s * (0.2 + own * (k + 0.5) / 2), y - 0.3, z], b.between(-0.02, 0.02), () => stone(b, own / 2 - 0.015, 0.34, 0.62, { color: b.pick([0xcfa06f, 0xc08a63, 0xd8b184]), kind: 'stone' }, { bites: 5, deep: 0.05 })); }
    b.clay(carve(0.03, box(0.56, 0.42, 1.7, 0.05).at(0, -0.2, 0.34), box(0.3, 0.4, 2.4, 0.06).at(0, 0.06, 0.34)), { color: 0xc9a274, kind: 'stone' }, { cell: 0.05, error: 0.006 });
    b.at([0, 0.15, 0.34], 0, () => b.sheet((u, v) => [(u - 0.5) * 0.3, -0.03 * v, (v - 0.5) * 1.7], 1, 4, 0.01, WATER));
  });
}

function inside(b: Builder): void {
  const HALF = 1.72;
  b.at(MID, TURN, () => {
    // One lump of clay: a floor, the pool, the tiers that climb behind it with a channel before each.
    const step: P2[] = [[0, -0.2], [0, 0.0], [2.2, 0.0], [2.2, 0.56]];
    TIERS.forEach(([r, y], k) => { const next = TIERS[k + 1]; step.push([r + 0.02, y - 0.04], [r + 0.42, y - 0.04]); if (next) step.push([r + 0.44, next[1] - 0.1], [r + 0.52, next[1] - 0.1], [r + 0.54, next[1] - 0.36], [next[0], next[1] - 0.36]); });
    step.push([R - THICK + 0.1, 1.5], [R - THICK + 0.1, -0.2]);
    const tiers = carve(0.02, lathe(outline(step)), prism(outline([[0, 0], [9 * sin(HALF), 9 * cos(HALF)], [9, 9], [-9, 9], [-9 * sin(HALF), 9 * cos(HALF)]]), -1, 8).at(0, 0.02, 0, 0, -PI / 2).at(0, 0, 0, PI));
    const floor = carve(0.02, cylinder(R - 0.3, 0.32, 0.02).at(0, -0.2, 0), cylinder(2.2, 1).at(0, 0.02, 0)), rim = carve(0.03, lathe(rect(0.34, 0.62, 2.36, 0.19, 0.07)), box(0.5, 0.3, 2, 0.1).at(0.18, 0.4, 2.3));
    b.clay(fuse(0.03, tiers, floor, rim).uneven(0.01, 0.4, 5, 2), (x, y, z) => { const r = Math.hypot(x, z); return r < 2.16 ? { color: 0x4fb3b0, kind: 'terracotta', wear: 0.05 } : { color: y > 0.02 ? 0xe6cd9e : 0xc49a78, kind: 'stone', wear: 0.05 }; }, { cell: 0.08, error: 0.011, care: 0.6, floor: -0.1 });
    // The water, one level after the other.
    b.at([0, TIERS[0][1] - DROP, 0], 0, () => pool(b, 0, 2.2));
    for (const [r, y] of TIERS.slice(1)) b.at([0, y - DROP, 0], 0, () => pool(b, r - 0.2, r + 0.02, HALF, PI * 2 - HALF));
    for (const [a, k] of [[PI - 1.05, 2], [PI + 0.62, 2], [PI - 0.72, 1], [PI + 1.1, 1]] as const) { const [r, y] = TIERS[k], low = TIERS[k - 1]; b.at([0, 0, 0], a, () => { b.at([0, y - 0.12, r - 0.42], PI, () => { b.clay(carve(0.01, box(0.2, 0.1, 0.62, 0.03).at(0, -0.06, -0.05), box(0.11, 0.1, 1).at(0, 0.0, 0)), { color: 0x9a5a3c, kind: 'terracotta', ghost: true }, { cell: 0.03 }); b.at([0, -0.02, 0.26], 0, () => fall(b, y - 0.12 - (low[1] - DROP), 0.05, 3, 0.08)); }); }); }
    // Seats, pierced where the roots go down. Polished by those who sat there, but for one place.
    TIERS.forEach(([r, y], k) => { const count = [11, 14, 17][k]; for (let n = 0; n < count; n++) { const a = HALF + ((n + 0.5) / count) * (PI * 2 - 2 * HALF), own = k === 0 && n === 6, far = Math.min(5, Math.round(Math.abs(n + 0.5 - count / 2) * 0.62 + k * 0.9)); b.at([0, 0, 0], a, () => b.at([0, y - 0.06, r + 0.2], PI, () => b.stamp(own ? 'seat kept' : `seat ${far}`, (s) => seat(s, own ? 0xe8c86a : RANKS[far])))); } });
    // Kept for somebody: her face on the back of the place, a cloth folded there each morning.
    const place = HALF + (6.5 / 11) * (PI * 2 - 2 * HALF);
    b.at([0, 0, 0], place, () => {
      b.at([0, 0.68, TIERS[0][0] + 0.41], PI, () => { b.clay(prism(archway(0.6, 0.62, 0, 0, 0.3), -0.1, 0.05, 0.02), { color: 0xf0e2c2, kind: 'plaster', ghost: true }, { cell: 0.04 }); b.at([0, 0.27, 0.055], 0, () => onion(b)); });
      b.at([0.02, TIERS[0][1] + 0.01, TIERS[0][0] + 0.2], 0.2, () => { for (let k = 0; k < 3; k++) b.at([0, k * 0.04, 0], b.between(-0.1, 0.1), () => b.box(0.3 - k * 0.02, 0.045, 0.2, { color: [0xeadfc8, 0xa83a2c, 0xeadfc8][k], kind: 'cloth', soft: true, bevel: 0.02, ghost: true })); });
    });
    // Out of the neck, through the dome, into the middle of the pool.
    b.at([0, 5.35, 0], 0, () => cascade(b, 5.35 - TIERS[0][1] + DROP, 0.2));
    // What hangs on the wall above the last row.
    for (const [a, w] of [[PI - 0.95, 0.9], [PI + 1.02, 1.1], [PI + 0.05, 1.3]] as const) b.at([0, 0, 0], a, () => b.at([0, 2.42, R - THICK - 0.04], PI, () => { timber(b, [-w / 2, 0, 0.09], [w / 2, 0, 0.09], 0.05); for (const s of [-1, 1]) timber(b, [s * w * 0.42, 0, -0.05], [s * w * 0.42, 0, 0.1], 0.045); let n = 0; for (let x = -w / 2 + 0.22; x < w / 2 - 0.1; x += 0.36) if (b.random() < 0.8) b.at([x, 0.02, 0.09], 0, () => towel(b, 0.28, b.between(0.4, 0.6), [0xeadfc8, 0xc9826a, 0xe3c58a][n++ % 3])); }));
    for (const a of [PI - 0.5, PI + 0.55, PI - 1.4, PI + 1.5]) b.at([0, 0, 0], a, () => b.at([0, 2.95, R - THICK - 0.03], PI, () => { timber(b, [0, 0, 0], [0, 0.02, 0.32], 0.05); b.at([0, 0, 0.3], 0, () => lantern(b, 0.12, 0.95, 0.75, 4.5)); }));
    b.lamp([0, 2.7, -1.6], 6, 1.1);
    b.lamp([0, 2.2, 1.2], 5, 0.8);
  });
}
/** Drawn on its middle, a hand deep: a board of clay with a bite in its front edge. */
function seat(b: Builder, color: number): void {
  const look: Look = { color, kind: 'terracotta', wear: 0.02 };
  b.clay(carve(0.025, box(0.6, 0.17, 0.5, 0.05).at(0, -0.06, 0.02), cylinder(0.085, 1).at(0, -0.4, 0.19), box(0.085, 1, 0.3).at(0, -0.4, 0.33), ellipsoid(0.23, 0.05, 0.2).at(0, 0.12, -0.03)), { ...look, ghost: true }, { cell: 0.05, error: 0.01, care: 0.2 });
}
/** Painted, as big as two hands. */
function onion(b: Builder): void {
  b.at([0, 0, 0], 0, () => {
    const r = 0.165, ring: P2[] = Array.from({ length: 22 }, (_, k) => { const a = (k / 22) * PI * 2, up = Math.max(0, sin(a)); return [cos(a) * r * (1 - 0.75 * up ** 5), sin(a) * r * 0.92 + 0.09 * up ** 6]; });
    b.slab(ring, 0.012, { color: 0xb8503f, kind: 'plain', bevel: 0.004, front: true, ghost: true });
    for (const x of [-0.07, 0.07]) b.at([x, 0.02, 0.012], 0, () => b.slab(Array.from({ length: 8 }, (_, k) => [cos(k * 0.785) * 0.018, sin(k * 0.785) * 0.026] as P2), 0.006, { color: 0x20160f, kind: 'plain', bevel: 0, front: true, ghost: true }));
    b.tube(Array.from({ length: 7 }, (_, k) => { const t = k / 6 - 0.5; return [t * 0.12, -0.05 + 0.12 * t * t - 0.02, 0.014] as P3; }), 0.008, 4, { color: 0x20160f, kind: 'plain', ghost: true });
    for (const a of [-0.5, 0, 0.5]) b.tube([[a * 0.12, 0.2, 0.008], [a * 0.22, 0.3, 0.008]], 0.013, 4, { color: 0x5d7f3a, kind: 'plain', ghost: true });
    for (const a of [-0.6, -0.2, 0.2, 0.6]) b.tube([[a * 0.12, -0.15, 0.008], [a * 0.24, -0.235, 0.008]], 0.008, 4, { color: 0xb8503f, kind: 'plain', ghost: true });
  });
}

function dome(b: Builder): void {
  const rim = R + 0.34, base = TOP + 0.14, eye = 1.05, rise = 2.0, count = 13, step = (PI * 2) / count;
  // How far from the axis and how high, from the edge (0) to the eye (1).
  const line = (t: number): P2 => { const a = t * 1.33; return [eye + (rim - eye) * ((cos(a) - cos(1.33)) / (1 - cos(1.33))), base + (rise * sin(a)) / sin(1.33)]; };
  b.at(MID, TURN, () => {
    for (let k = 0; k < count; k++) {
      const a = (k + 0.5) * step, open = k === count - 1 || k === 2 ? 1 : 0, tone = [0x74bfa8, 0x62a895, 0x8dbf9f, 0x9a7a52, 0x6fb7a6, 0x84b89a, 0x5d9c8e, 0x79c2ac, 0xa9a29b, 0x68ad9b, 0x8a7350, 0x74bfa8, 0x66ab9a][k], tip = b.between(0, 0.14), high = 0.02 + 0.05 * (k % 2);
      // Leaves of beaten copper, one over the edge of the next. Two of them can be lifted: the hall breathes by there.
      const leaf = (u: number, v: number): P3 => {
        const s = u * 2 - 1, over = Math.max(0, 1 - v * 6), t = Math.max(0, v - 0.02 * 0), [r, y] = line(t), wide = step * 0.56 * (1 - 0.34 * over * over), lap = 0.05 * (1 - s) * 0.5;
        const own = r + over * (0.16 + tip) * (1 - 0.75 * s * s), low = y - over * over * (0.16 + tip * 0.6) * (1 - 0.5 * s * s) + high + lap + 0.05 * (1 - s * s) * (1 - v);
        const lift = open * 0.7 * (1 - v);
        return [sin(s * wide) * own, low + lift, cos(s * wide) * own + lift * 0.42];
      };
      b.at([0, 0, 0], a, () => {
        b.sheet((u, v) => leaf(u, v), 6, 12, 0.03, { color: tone, kind: 'copper', wear: 0.22, ghost: k % 2 > 0 }, { color: 0x86583a, kind: 'wood', wear: 0.1 });
        b.tube(Array.from({ length: 12 }, (_, n) => { const p = leaf(0.5, n / 11); return [p[0], p[1] + 0.012, p[2]] as P3; }), (t) => 0.045 * (1 - 0.45 * t), 6, { color: 0x6f7d5f, kind: 'copper', ghost: true });
        if (open) for (const s of [0.12, 0.88]) { const p = leaf(s, 0.12), [r, y] = line(0.06); timber(b, [p[0] * 0.92, y - 0.06, r - 0.2], [p[0] * 0.92, p[1] - 0.03, p[2]], 0.06); }
        // The ribs under it, seen from the pool.
        if (k % 2 === 0) b.tube(Array.from({ length: 8 }, (_, n) => { const [r, y] = line(n / 7); return [0, y - 0.09, r - 0.05] as P3; }), 0.07, 6, { color: HUE.dark, kind: 'wood', ghost: true });
      });
    }
    // The eye, its iron ring and its hat of steam.
    const top = line(1)[1];
    b.at([0, top - 0.06, 0], 0, () => b.lathe([[eye - 0.12, 0], [eye + 0.1, 0], [eye + 0.14, 0.1], [eye + 0.06, 0.26], [eye - 0.06, 0.28], [eye - 0.12, 0.2], [eye - 0.12, 0]], 26, { color: 0x9a6a44, kind: 'copper', wear: 0.2 }));
  });
}

/** The boots, the heat, the bath master's own door. */
function boiler(b: Builder): void {
  const X = -5.55;
  adobe(b, {
    look: { color: 0xd9a27a, wear: 0.12 }, foot: { h: 0.5, look: FOOT, out: 0.05 }, reveal: { color: 0xa9704a, wear: 0.2 }, soft: 0.06, chips: 7, cell: 0.085,
    bodies: [{ w: 4.7, h: 2.75, d: 4.6, at: [X, 0, -3.1], parapet: [0.4, 0.38], worn: 1, batter: 0.16, round: 0.24 }, { w: 2.2, h: 3.5, d: 2.6, at: [X - 1.05, 0, -4.4], parapet: [0.35, 0.34], batter: 0.1, round: 0.22 }],
    holes: [{ flat: rect(2.15, 1.42, 0, 0.71, 0.08), at: [X + 0.75, 0.42, -0.8], deep: 0.55, flare: 0.05 }, { flat: archway(0.86, 1.85, 0, 0, 0.3), at: [X - 1.4, 0.02, -0.8], deep: 0.36 }],
    more: [buttress(0.7, 2.0, 0.5).at(X + 2.3, 0, -0.85)],
    scars: [{ at: [X - 2.3, 2.2, -0.8], size: 0.9, tall: 0.8 }, { at: [X + 2.1, 0.4, -0.75], size: 0.8, tall: 0.7 }],
  });
  b.at([X - 1.4, 0.02, -1.15], 0, () => door(b, 0.8, 1.82, 0x4c7f78, { arch: 0.3 }));
  // Forty pigeonholes for the boots: one hangs one's boots, one goes in on one's roots. Nobody has come for some of them.
  b.at([X + 0.75, 0.42, -1.34], 0, () => {
    const w = 2.1, h = 1.38, cols = 6, rows = 4;
    b.at([0, h / 2, 0], 0, () => b.box(w, 0.02, 0.02, { color: HUE.dark, kind: 'wood', ghost: true }));
    for (let i = 0; i <= cols; i++) timber(b, [(i / cols - 0.5) * w, 0, 0.27], [(i / cols - 0.5) * w, h, 0.27], 0.035, 0.46, { color: 0x7f5232, kind: 'wood', wear: 0.15, ghost: true });
    for (let j = 0; j <= rows; j++) timber(b, [-w / 2, (j / rows) * h, 0.26], [w / 2, (j / rows) * h, 0.26], 0.46, 0.035, { color: 0x8c5c38, kind: 'wood', wear: 0.15, ghost: true });
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { if (b.random() < 0.26) continue; const n = Math.floor(b.random() * 3), tint = [0x6a4128, 0x8a5a36, 0x5a4a44, 0xa8573a, 0x4f6b5a][Math.floor(b.random() * 5)]; b.at([((i + 0.5) / cols - 0.5) * w, (j / rows) * h + 0.02, 0.3], b.between(-0.3, 0.3), () => boots(b, j === rows - 1 ? 1 : n === 2 ? 0 : n, tint)); }
    b.lamp([0, 1.1, 1.1], 3, 0.5);
  });
  b.at([X + 0.75, 0.42, -0.72], 0, () => { b.at([0, -0.06, 0.02], 0, () => stone(b, 2.4, 0.1, 0.34, { color: 0xb8603f, kind: 'terracotta' }, { bites: 5 })); b.at([-0.9, 0.05, 0.02], 0.4, () => boots(b, 0, 0x6a4128)); });
  b.at([X + 0.75, 2.22, -0.8], 0, () => tiles(b, 2.55, 0.72, 0.26));
  // The coil: water lies in the sun on an easel, as everybody here, until it is warm enough to go in.
  b.at([X + 0.55, 2.7, -3.1], 0.12, () => {
    const r = 1.18, at = (u: number, v: number): P3 => [u, 1.25 + v * 0.86, -v * 0.52], turns = 5.2;
    b.tube(Array.from({ length: 110 }, (_, k) => { const t = k / 109, a = t * turns * PI * 2 - 0.6, own = 0.2 + (r - 0.2) * t; return at(cos(a) * own, sin(a) * own); }), 0.072, 7, { color: 0x26406f, kind: 'metal', wear: 0.2, ghost: true });
    for (const a of [0.5, 1.57, 2.64]) { const p = at(cos(a) * -1.3, sin(a) * -1.3), q = at(cos(a) * 1.3, sin(a) * 1.3); timber(b, [p[0], p[1], p[2] - 0.1], [q[0], q[1], q[2] - 0.1], 0.09); }
    for (const s of [-1, 1]) { const q = at(s * 1.12, 0.62); timber(b, [s * 0.9, -0.1, 0.55], [q[0], q[1], q[2] - 0.12], 0.1); timber(b, [s * 0.95, -0.1, -1.4], [q[0], q[1], q[2] - 0.12], 0.1); }
  });
  main(b, [[-8, 2.95, -0.62], [-3.62, 2.95, -0.62], [-3.62, 2.95, -2.6], [-4.0, 3.7, -3.0]], 0.13, { every: 1.7 });
  b.at([-4.35, 2.95, -0.5], 0, () => valve(b, 0.3, 0.2));
  // The swan's neck.
  const neck = curve([[-4.1, 4.55, -3.55], [-3.6, 5.5, -3.9], [-2.2, 6.5, -4.5], [-0.2, 6.85, -4.95], [1.0, 6.55, -5.1], [1.46, 5.9, -5.12], [1.5, 5.3, -5.1]], 40), r = (t: number) => 0.17 + 0.07 * t;
  b.tube(neck, r, 16, { color: HUE.water, kind: 'metal', wear: 0.18, ghost: true });
  for (const k of [2, 10, 18, 26, 34]) { const at = new THREE.Vector3(...neck[k]), way = new THREE.Vector3(...neck[k + 1]).sub(at).normalize(); flange(b, neck[k], way, r(k / 40), k === 18 ? { color: HUE.mended, kind: 'metal' } : { color: HUE.water, kind: 'metal', wear: 0.34 }); }
  b.at([X - 0.45, 2.3, -0.75], 0, () => { timber(b, [0, 0, -0.05], [0, 0.02, 0.4], 0.06); b.at([0, -0.02, 0.36], 0, () => lantern(b, 0.1, 1, 0.9, 5)); });
  b.at([-3.02, 2.7, -0.55], 0, () => bracket(b, 1.15, () => plaque(b, 0.85, 0.66, 0x2b3a63, SIGN)));
}

/** Outside: the bed of warm sand where one dries, standing. */
function yard(b: Builder): void {
  b.at([6.75, 0, -0.62], 0, () => {
    const holes = [-0.62, 0.02, 0.62].flatMap((x) => [-0.09, 0.09].map((s) => ellipsoid(0.055, 0.08, 0.08).at(x + s, 0.45, 0.04)));
    b.clay(carve(0.04, box(2.3, 0.95, 1.1, 0.12).at(0, -0.5, 0).uneven(0.015, 0.5, 3), box(1.98, 0.5, 0.78, 0.1).at(0, 0.36, 0)), (_, y) => (y > 0.36 ? { color: 0xe0c491, kind: 'stone' } : FOOT), { cell: 0.07, error: 0.007 });
    b.clay(carve(0.02, box(2.05, 0.4, 0.85, 0.02).at(0, 0.02, 0).uneven(0.02, 0.3, 9, 2), ...holes), { color: 0xe3bf86, kind: 'sand', ghost: true }, { cell: 0.05, error: 0.005 });
    b.at([0.62, 0, 0.78], 0.3, () => boots(b, 1, 0x4f6b5a, 0.08)); b.at([-0.42, 0, 0.75], -0.2, () => boots(b, 0, 0xa8573a));
  });
  adobe(b, { look: { color: 0xe2a868, wear: 0.14 }, foot: { h: 0.5, look: FOOT, out: 0.04 }, bodies: [{ w: 2.9, h: 2.0, d: 0.45, at: [6.7, 0, -1.75], batter: 0.12, round: 0.18, worn: 0 }], chips: 5, cell: 0.08, soft: 0.05, holes: [{ flat: round(0.2), at: [6.1, 1.35, -1.5] }, { flat: round(0.14), at: [6.62, 1.42, -1.5] }], scars: [{ at: [7.8, 1.4, -1.5], size: 0.8, tall: 0.8 }] });
  climber(b, [[7.9, 0.1, -1.2], [7.8, 1.2, -1.45], [7.2, 1.95, -1.55], [6.2, 2.1, -1.6], [5.4, 2.0, -1.7]], { r: 0.3, hang: 0.7, flower: 0.35 });
  washing(b, [-3.05, 2.3, -0.3], [-1.55, 2.55, 0.12], ['sock', 'cloth', 'sock'], 0.1);
  b.at([4.0, 0, 0.72], 0, () => { b.tube([[0, 0, 0], [0, 2.3, 0], [0.02, 2.42, 0]], 0.045, 8, { color: HUE.iron, kind: 'metal', wear: 0.2 }); b.at([0, 0, 0], 0, () => stone(b, 0.3, 0.24, 0.3)); b.tube(curve([[0, 2.3, 0], [0.05, 2.62, 0], [0.3, 2.68, 0], [0.42, 2.5, 0]], 12), 0.026, 6, { color: HUE.iron, kind: 'metal', ghost: true }); b.at([0.42, 2.52, 0], 0, () => lantern(b, 0.06, 1.25, 1.4, 7)); });
  b.at([4.4, 0, 0.35], 0, () => pot(b, 0.3, 0.46, HUE.tile, 'agave')); b.at([4.95, 0, 0.15], 0, () => pot(b, 0.19, 0.3, 0x9c5a3a, 'herb'));
  b.at([-2.35, 0, 0.4], 0.4, () => stool(b, 0.4)); b.at([-2.62, 1.3, -0.45], 0, () => shelf(b, 0.6, 0.26));
  // On the floor of the hall, by the door: what one needs to go in.
  b.at([3.35, 0.14, -1.7], 0.5, () => { b.lathe([[0.27, 0], [0.33, 0.3], [0.31, 0.3], [0.26, 0.2], [0, 0.2]], 16, { color: 0x9a6a44, kind: 'wood', wear: 0.15 }); for (const y of [0.07, 0.23]) b.lathe([[0.285 + y * 0.2, y], [0.295 + y * 0.2, y + 0.035]], 16, { color: HUE.iron, kind: 'metal', ghost: true }); b.at([0, 0.24, 0], 0, () => pool(b, 0, 0.3)); });
  b.at([2.95, 0.14, -1.15], 0, () => { stool(b, 0.34, 0.2); for (let k = 0; k < 4; k++) b.at([0, 0.345 + k * 0.05, 0], b.between(-0.2, 0.2), () => b.box(0.3, 0.05, 0.22, { color: [0xeadfc8, 0xc9826a, 0xeadfc8, 0xe3c58a][k], kind: 'cloth', soft: true, bevel: 0.022, ghost: true })); });
  for (const [x, z, k] of [[-0.6, -1.5, 0], [-0.35, -1.62, 2], [-0.05, -1.72, 1]] as const) b.at([x, 0.14, z], 0.3 + x, () => boots(b, k, [0x8a5a36, 0x5a4a44, 0x7f98a6][k]));
  // Wet feet, from the pool to the sand.
  const trail = curve([[2.3, 0, -2.1], [2.7, 0, -1.0], [3.0, 0, 0.1], [3.9, 0, 1.15], [5.0, 0, 1.25], [6.0, 0, 0.55]], 15);
  trail.forEach(([x, , z], k) => { if (k === 0 || k === 15) return; const [u, , v] = trail[k + 1], way = Math.atan2(u - x, v - z), y = z < -0.32 ? 0.145 : z < 0.3 ? 0.245 : z < 0.84 ? 0.125 : 0.032; b.at([x + cos(way) * 0.09 * (k % 2 ? 1 : -1), y, z - sin(way) * 0.09 * (k % 2 ? 1 : -1)], way, () => footprint(b)); });
  // What scrubs, on the pier; the bell that says one's hour is over.
  b.at(MID, TURN, () => {
    b.at([0, 0, 0], 0.455, () => b.at([0, 1.72, R + 0.03], 0, () => { timber(b, [-0.34, 0, 0.03], [0.34, 0, 0.03], 0.06); [[-0.24, 0.62], [0, 0.78], [0.23, 0.5]].forEach(([x, h], k) => b.at([x, -0.02, 0.075], 0, () => { b.tube([[0, 0.03, 0], [0.01, -h, 0.02]], 0.017, 6, { color: 0xb98548, kind: 'wood', ghost: true }); b.at([0.01, -h - 0.02, 0.02], 0, () => (k === 1 ? b.lathe([[0, -0.1], [0.07, -0.08], [0.09, 0], [0.08, 0.02]], 10, { color: HUE.copper, kind: 'copper', ghost: true }) : b.box(0.13, 0.05, 0.08, { color: 0x8a5a36, kind: 'wood', soft: true, bevel: 0.015, ghost: true }))); if (k !== 1) for (let n = 0; n < 12; n++) b.tube([[-0.045 + (n % 6) * 0.02, -h - 0.02, 0.01 + 0.03 * (n > 5 ? 1 : 0)], [-0.055 + (n % 6) * 0.024, -h - 0.11, 0.01 + 0.045 * (n > 5 ? 1 : 0)]], 0.008, 4, { color: 0xe3c58a, kind: 'straw', ghost: true, fine: true }); })); }));
    b.at([0, 0, 0], -0.47, () => b.at([0, 2.35, R + 0.02], 0, () => { timber(b, [0, 0, -0.05], [0, 0.03, 0.34], 0.07); b.at([0, -0.05, 0.28], 0, () => b.lathe([[0.13, -0.24], [0.12, -0.2], [0.085, -0.1], [0.07, -0.02], [0.03, 0.02], [0, 0.03]], 14, { color: HUE.brass, kind: 'metal', wear: 0.1, ghost: true })); b.tube([[0, -0.25, 0.28], [0.01, -0.75, 0.27]], 0.011, 5, { color: 0xc9a86a, kind: 'straw', ghost: true }); b.at([0.01, -0.78, 0.27], 0, () => b.bud([0, 0, 0], 0.03, 0.06, HUE.red)); }));
  });
}
