import { adobe, rubble, stone } from '../../architecture/clay/masonry';
import { archway, box, carve, cylinder, fuse, outline, prism, rect, type Shape } from '../../architecture/clay/sdf';
import { bent, curve, rectangle, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { climber, door, foliage, HUE, lantern, main, pot, sash, sill, timber, valve } from '../fittings';
import type { House } from '../house';
import { bucket, chair, cup, deck, kettle, lerp, log, railing, rope, shade, stool, table, tool, washingLine } from '../parts-a';

const RED = 0x963b2d, CREAM = 0xe8d6bd, BEAM: Look = { color: 0x6b4632, kind: 'wood', wear: 0.2 }, IRON: Look = { color: 0x4d3f38, kind: 'metal', wear: 0.35 };
/** The tank: its middle, its radius, its floor and its rim. */
const CX = 0.75, CZ = -1.75, R = 2.12, FLOOR = 1.98, RIM = 4.72, BAND = [3.72, 4.08] as const;
/** Where the water stood, year after year. Each window is cut along one of these lines. */
const LEVELS = [2.32, 2.72, 3.08, 3.36, 3.62, 4.22, 4.44];
/** On the skin of the tank: `a` rad from the way out, toward +x. */
const ring = (a: number, y: number, r = R): P3 => [Math.sin(a) * r, y, Math.cos(a) * r];
interface Cut { a: number; w: number; from: number; to: number; /** Rad, how far its plate is folded out from the wall; none if it was carried away. */ fold?: number; low?: boolean }
const CUTS: Cut[] = [
  { a: 0.34, w: 1.5, from: LEVELS[1], to: 3.8, fold: 1.75 }, { a: 1.22, w: 0.72, from: LEVELS[3], to: 3.98, fold: 2.1 }, { a: -1.32, w: 0.62, from: LEVELS[2], to: 3.62, fold: 1.5 },
  { a: 0.02, w: 0.46, from: LEVELS[5], to: 4.5 }, { a: 1.72, w: 0.5, from: LEVELS[0], to: 2.8, fold: 1.4, low: true }, { a: -2.3, w: 0.8, from: LEVELS[2], to: 3.7 },
];
const DOOR = -0.62, SWING: P3 = [0.62, 0.5, -0.62];

/**
 * Odette, an onion, read the level of this tank every morning for forty years. When it was empty for good she moved in and
 * had a window cut along each line of her book; she sleeps at the line of the year she was born. In the evening a trap in her floor opens and a
 * swing takes her down until her roots touch the canal. Each year the water is lower: she ties one more ribbon to the rope.
 */
export const house: House = {
  name: 'La maison-citerne', w: 9, deep: 4.6,
  draw(b) { quay(b); legs(b); b.at([CX, 0, CZ], 0, () => { tank(b); home(b); cap(b); gallery(b); gauge(b); }, 0, 0.012); swing(b); hut(b); life(b); },
  folk: [
    { who: 'onion', at: SWING, face: 0.35, act: 'bathe' },
    { who: 'pear.4', at: [-2.62, 0.14, -0.2], face: 1.25, act: 'watch' },
  ],
};

function quay(b: Builder): void {
  b.clay(box(8.8, 1.5, 3.2, 0.06).at(0, -1.46, -2.75).uneven(0.02, 0.9, 3, 2), { color: 0xb99a78, kind: 'stone', wear: 0.2 }, { cell: 0.13, error: 0.01, floor: -1.45 });
  // Her bridge: what was left of the hatch of the tank and three boards.
  b.at([-2.6, 0.14, 0.72], 0, () => { b.at([0, 0, 0], Math.PI / 2, () => deck(b, 3.5, 0.86, { color: 0x92704f, kind: 'wood', wear: 0.25 }, { each: 0.22, thick: 0.06 })); for (const s of [-1, 1]) log(b, [s * 0.32, -0.14, -1.7], [s * 0.32, -0.14, 1.72], 0.085, 0.075, BEAM); });
  railing(b, [[-3.04, 0.12, 2.3], [-3.04, 0.16, 0.7], [-3.04, 0.12, -0.9]], 0.72, { each: 0.55, look: BEAM });
}

function legs(b: Builder): void {
  const n = 6, top = FLOOR - 0.36, at = (k: number, y: number, r: number): P3 => { const p = ring((k + 0.5) / n * Math.PI * 2, y, r); return [CX + p[0], y, CZ + p[2]]; };
  for (let k = 0; k < n; k++) {
    const foot = at(k, -1.5, 1.98), head = at(k, top, 1.72), wet = foot[2] > -1.2;
    log(b, foot, head, 0.17, 0.145, BEAM);
    b.at([foot[0], wet ? -0.62 : -0.1, foot[2]], k, () => stone(b, 0.62, 0.34, 0.58, { color: 0xb99a78, kind: 'stone' }));
    // Its shoe, and the irons that keep it from walking away. One of them was replaced by a rope.
    for (const y of [0.35, top - 0.12]) { const p = lerp(0, 1, (y + 1.5) / (top + 1.5)); b.at([lerp(foot[0], head[0], p), y, lerp(foot[2], head[2], p)], 0, () => b.lathe([[0.18, -0.04], [0.185, 0.04]], 14, { ...IRON, ghost: true })); }
    if (k === 0 || k === 5) continue; // the bay of the swing stays free
    const next = (k + 1) % n; if (k === 3) rope(b, at(k, 0.4, 1.9), at(next, top - 0.15, 1.75), 0.1, 0.02); else b.tube([at(k, 0.4, 1.9), at(next, top - 0.15, 1.75)], 0.02, 6, { ...IRON, ghost: true });
    b.tube([at(k, top - 0.15, 1.75), at(next, 0.4, 1.9)], 0.02, 6, { ...IRON, ghost: true });
  }
  for (let k = 0; k < n; k++) timber(b, at(k, top + 0.1, 1.76), at((k + 1) % n, top + 0.1, 1.76), 0.18, 0.2, BEAM);
  for (const x of [-1.25, -0.42, 0.62, 1.4]) { const half = Math.sqrt(R * R - x * x) - 0.05; timber(b, [CX + x, top + 0.27, CZ - half], [CX + x, top + 0.27, CZ + half], 0.13, 0.15, BEAM); }
}

function tank(b: Builder): void {
  const tools: Shape[] = CUTS.map((c, k) => prism(outline([[-c.w / 2, c.from], [-c.w * 0.18, c.from + 0.012], [c.w * 0.2, c.from - 0.01], [c.w / 2, c.from + 0.008], [c.w / 2 - 0.05 * (k % 2), c.to - 0.05], [c.w * 0.3, c.to], [-c.w * 0.34, c.to - 0.03 * (k % 3)], [-c.w / 2 + 0.03, c.to - 0.07]]), 1.2, 3).at(0, 0, 0, c.a));
  tools.push(prism(archway(0.72, 1.72, 0, FLOOR, 0.3), 1.2, 3).at(0, 0, 0, DOOR), box(0.86, 1, 0.8, 0.02).at(SWING[0] - CX, FLOOR - 0.6, SWING[2] - CZ));
  const shell = fuse(0.01, carve(0.02, cylinder(R, RIM - FLOOR + 0.12, 0.03).at(0, FLOOR - 0.12, 0), cylinder(R - 0.11, 4, 0.04).at(0, FLOOR, 0)));
  const hoop = (y: number, tall: number, inner = R - 0.05, outer = R + 0.2) => carve(0, cylinder(outer, tall).at(0, y, 0), cylinder(inner, tall + 0.2).at(0, y - 0.1, 0)), low = hoop(FLOOR - 0.2, LEVELS[0] - FLOOR + 0.2);
  const zones = [{ in: hoop(BAND[0], BAND[1] - BAND[0]), look: { color: CREAM, kind: 'metal', wear: 0.2 } as Look }, ...LEVELS.map((y, k) => ({ in: hoop(y - 0.045, 0.028 + 0.012 * (k % 3)), look: { color: k > 4 ? 0x7a3329 : 0xc98f6c, kind: 'metal', wear: 0.25 } as Look })), { in: low, look: { color: 0x7d3a30, kind: 'metal', wear: 0.45 } as Look },
    ...LEVELS.slice(0, 5).map((y) => ({ in: hoop(y - 0.05, 0.04, R - 0.3, R - 0.07), look: { color: 0x5d8d84, kind: 'plain', wear: 0.1 } as Look })), { in: hoop(FLOOR + 0.01, LEVELS[4] - FLOOR, R - 0.3, R - 0.07), look: { color: 0xa9bda2, kind: 'plain', wear: 0.2 } as Look }, { in: hoop(LEVELS[4], 2, R - 0.3, R - 0.07), look: { color: 0xe0cfa6, kind: 'plain', wear: 0.2 } as Look }];
  b.clay(carve(0.008, shell, ...tools).uneven(0.012, 0.8, 9, 2), { color: RED, kind: 'metal', wear: 0.24 }, { cell: 0.058, error: 0.006, bump: 0.1, zones });
  // Rivets, along each seam.
  const free = (a: number, y: number) => !CUTS.some((c) => Math.abs(((a - c.a + 9.4248) % 6.2832) - 3.1416) * R < c.w / 2 + 0.04 && y > c.from - 0.03 && y < c.to + 0.03) && !(Math.abs(a - DOOR) * R < 0.42 && y < 3.75);
  const rivet = (a: number, y: number) => { if (free(a, y) && Math.cos(a - 0.2) > -0.45) b.at(ring(a, y, R - 0.005), a, () => b.stamp('rivet', (s) => s.at([0, 0, 0], 0, () => s.lathe([[0.024, 0], [0.018, 0.014], [0, 0.02]], 6, { color: 0x86372c, kind: 'metal', wear: 0.3, ghost: true, fine: true }), Math.PI / 2))); };
  for (const y of [FLOOR + 0.06, 2.88, BAND[0] - 0.04, BAND[1] + 0.05, RIM - 0.07]) for (let k = 0; k < 74; k++) rivet((k / 74) * 6.2832 - Math.PI, y);
  for (const [a, y0, y1] of [[-0.1, 2.1, 2.7], [-1.0, 2.1, 2.88], [0.95, 2.1, 2.9], [0.75, 2.95, 3.65], [1.62, 2.95, 3.65], [-0.95, 2.95, 3.65], [0.5, 4.15, 4.65], [-0.5, 4.15, 4.65], [1.4, 4.15, 4.65], [-1.5, 4.15, 4.65]] as const) for (let y = y0; y < y1; y += 0.085) rivet(a, y);
  b.tube(Array.from({ length: 41 }, (_, k) => ring((k / 40) * 6.2832, RIM, R + 0.01)), 0.05, 8, { color: 0x86372c, kind: 'metal', wear: 0.3 }, false);
  // The plates that were cut out: folded up they give shade, folded down they are a table. The band goes on across them.
  for (const c of CUTS) {
    if (!c.fold) continue;
    const tall = c.to - c.from - 0.05, hinge = c.low ? c.from : c.to, half = c.w / 2 / R, back = R * Math.cos(half), cos = Math.cos(c.fold), sin = Math.sin(c.fold);
    b.at([0, 0, 0], c.a, () => {
      const form = (u: number, v: number): P3 => { const da = (u - 0.5) * 2 * half * 0.97, out = R * Math.cos(da) - back, h = v * tall, sag = 0.02 * Math.sin(u * 9 + v * 4); return [R * Math.sin(da), hinge + (c.low ? h * cos : -h * cos) + out * sin * 0.6 + sag, back + 0.03 + h * sin + out * Math.abs(cos) + sag]; };
      const paint = (_u: number, v: number) => { const y = c.low ? c.from + v * tall : c.to - v * tall; return y > BAND[0] && y < BAND[1] ? CREAM : LEVELS.some((l) => Math.abs(l - y + 0.03) < 0.03) ? 0xc98f6c : RED; };
      b.sheet(form, 10, 20, 0.028, { color: RED, kind: 'metal', wear: 0.25, ghost: true }, { color: 0xb5a57e, kind: 'metal', wear: 0.3 }, paint);
      for (const s of [0.12, 0.88]) { const p = form(s, 0.86), q: P3 = [(s - 0.5) * c.w * 1.02, c.low ? c.to : lerp(c.from, c.to, 0.3), back + 0.04]; if (c.low) rope(b, p, q, 0.02, 0.01); else b.tube([[p[0], p[1] - 0.01, p[2]], q], 0.013, 6, { ...IRON, ghost: true }); }
    });
  }
  b.at(ring(DOOR, FLOOR, R - 0.09), DOOR, () => door(b, 0.7, 1.7, HUE.door, { arch: 0.3, pane: true, ajar: 0.35 }));
  b.at(ring(-2.3, LEVELS[2], R - 0.06), -2.3, () => sash(b, 0.78, 0.6));
}

/** What one sees of her by the large window. */
function home(b: Builder): void {
  b.at([0, FLOOR, 0], 0, () => {
    b.at([0.95, 0, 0.75], 0.6, () => { table(b, 0.95, 0.5, 0.66, 0x8a5f3f); b.at([-0.2, 0.66, 0], 0, () => kettle(b, 0.1, 0x3f7f78)); b.at([0.15, 0.66, 0.1], 0, () => cup(b)); });
    b.at([0.2, 0, 0.7], -0.6, () => chair(b, 0x8a5f3f));
    // A jar for each year, filled to the line of that year.
    for (const [y, n] of [[1.4, 6], [1.86, 5]] as const) b.at([0, 0, 0], 0.42 + Math.PI, () => { b.at([0, y, 1.82], 0, () => b.box(1.9, 0.035, 0.26, { color: 0x8a5f3f, kind: 'wood', ghost: true })); for (let k = 0; k < n; k++) b.at([(k - (n - 1) / 2) * 0.3 + b.between(-0.03, 0.03), y + 0.035, 1.78], 0, () => { const h = b.between(0.2, 0.3), full = h * (0.85 - (k + (y > 1.6 ? 5 : 0)) * 0.07); b.lathe([[0.074, 0], [0.076, full], [0, full]], 10, { color: b.pick([0x4e9a94, 0x3f7f9a, 0x6fae9a]), kind: 'plain', ghost: true }); b.lathe([[0.07, 0], [0.074, h], [0.05, h + 0.03], [0.05, h + 0.06], [0, h + 0.065]], 10, { color: 0xc9d8c8, kind: 'glass', ghost: true }); }); });
    b.at([-0.2, 2.62, 0.3], 0, () => shade(b, 0.62, 0.26, 0xd9a441, 1.1));
    b.at([-1.1, 0, -1.0], 0.8, () => { b.lathe([[0.2, 0.18], [0.27, 0.25], [0.28, 0.6], [0.2, 0.72], [0.1, 0.76]], 14, IRON); b.tube([[0, 0.7, 0], [0, 2.7, 0]], 0.07, 9, IRON); });
    // The bed hangs at the line of the year she was born.
    b.at([0, LEVELS[2] - FLOOR - 0.12, 0], -1.5, () => { b.at([0, 0, 1.45], 0, () => { b.box(1.5, 0.12, 0.7, { color: 0x7a5236, kind: 'wood', ghost: true }); b.at([0.1, 0.12, 0], 0, () => b.box(1.2, 0.12, 0.66, { color: 0xc98a45, kind: 'cloth', bevel: 0.05, soft: true, ghost: true })); b.at([-0.55, 0.12, 0], 0, () => b.box(0.3, 0.14, 0.5, { color: HUE.linen, kind: 'cloth', bevel: 0.06, soft: true, ghost: true })); }); });
  });
}

function cap(b: Builder): void {
  // Copper, in leaves, each one over the next like the scales of a bulb.
  const n = 14, top = 1.12, at = (a: number, t: number, up = 0): P3 => ring(a, RIM + 0.03 - Math.max(0, t - 0.9) * 0.8 + top * Math.max(0, 1 - t) ** 1.02 + 0.06 * Math.sin(t * 3) + up, 0.16 + (R + 0.24) * t);
  for (let k = 0; k < n; k++) { const mid = ((k + 0.5) / n) * 6.2832, half = (3.1416 / n) * 1.12; b.sheet((u, v) => { const t = 0.02 + v * (0.98 + 0.05 * Math.sin(k * 2.7) - 0.1 * Math.abs(u - 0.5) * 2 * v), p = at(mid - (u - 0.5) * 2 * half, t, 0.05 * Math.cos((u - 0.5) * Math.PI) + (k % 2) * 0.014); return p; }, 5, 6, 0.018, { color: k === 1 ? 0xb87a4a : b.pick([HUE.copper, 0x68ab98, 0x84c2ac, 0x5c9a88]), kind: 'copper', wear: 0.25 }, { color: 0x8a5a3c, kind: 'copper' }); }
  b.at([0, RIM + top + 0.0, 0], 0, () => { b.lathe([[0.2, -0.06], [0.24, 0], [0.14, 0.06], [0.13, 0.2], [0.24, 0.24], [0.1, 0.36], [0.03, 0.42], [0, 0.5]], 14, { color: HUE.copper, kind: 'copper', wear: 0.3 }); });
  b.at([-1.1, RIM + 0.2, -1.0], 0, () => { b.tube([[0, 0, 0], [0.02, 0.85, 0], [-0.04, 1.02, 0]], 0.09, 10, { color: 0x58504a, kind: 'metal', wear: 0.35 }); b.at([-0.04, 1.06, 0], 0, () => b.lathe([[0.19, 0], [0.18, 0.03], [0.03, 0.15], [0, 0.16]], 11, { color: 0x7a5a48, kind: 'metal', wear: 0.4, ghost: true }), 0, 0.14); });
}

function gallery(b: Builder): void {
  const from = -0.95, to = 1.12, y = FLOOR - 0.02, wide = 0.68, mid = R + wide / 2 + 0.03, n = 25;
  for (let k = 0; k < n; k++) { const a = lerp(from, to, (k + 0.5) / n); b.at(ring(a, y - 0.05 + b.between(-0.008, 0.008), mid + b.between(-0.03, 0.04)), a + b.between(-0.01, 0.01), () => b.box(((to - from) / n) * (mid + 0.3) - 0.016, 0.05, wide, { color: b.pick([0x92704f, 0x86664a, 0xa07d58]), kind: 'wood', wear: 0.25, bevel: 0.012, soft: true })); }
  for (const a of [-0.9, -0.5, 0.06, 0.62, 1.05]) { timber(b, ring(a, y - 0.12, R - 0.4), ring(a, y - 0.11, R + wide + 0.06), 0.09, 0.11, BEAM); if (Math.abs(a - 0.06) > 0.2) timber(b, ring(a, y - 0.62, R - 0.42), ring(a, y - 0.15, R + wide - 0.12), 0.07, 0.08, BEAM); }
  railing(b, Array.from({ length: 6 }, (_, k) => ring(lerp(-0.42, to, k / 5), y, R + wide - 0.02)), 0.74, { each: 0.24, look: BEAM }); railing(b, [ring(to, y, R + wide - 0.02), ring(to, y, R + 0.06)], 0.74, { each: 0.3, look: BEAM });
  // The stair goes round as the water used to.
  const steps = 11, a0 = -1.98;
  for (let k = 0; k < steps; k++) { const a = lerp(a0, from - 0.03, (k + 0.5) / steps), h = ((k + 1) / (steps + 1)) * y; b.at(ring(a, h - 0.05, mid), a + b.between(-0.02, 0.02), () => b.box(0.27 + b.between(0, 0.03), 0.055, wide + b.between(-0.03, 0.05), { color: b.pick([0xa8442f, 0x92704f, 0x9c5038]), kind: 'wood', wear: 0.35, bevel: 0.014, soft: true })); }
  const rail = (r: number, up: number) => Array.from({ length: 5 }, (_, k) => ring(lerp(a0, from, k / 4), lerp(0.02, y, k / 4) + up, r));
  for (const r of [R + 0.08, R + wide]) { const line = rail(r, -0.1); for (let k = 0; k < 4; k++) timber(b, line[k], line[k + 1], 0.06, 0.17, BEAM); }
  railing(b, rail(R + wide - 0.02, 0.05), 0.72, { each: 0.3, look: BEAM });
  for (const a of [-1.55, -1.2]) log(b, ring(a, -1.4, R + wide - 0.1), ring(a, lerp(0, y, (a - a0) / (from - a0)) - 0.1, R + wide - 0.12), 0.07, 0.06, BEAM);
}

/** A float inside, a hand outside: the hand has been at the bottom for a long time. */
function gauge(b: Builder): void {
  const a = 0.86;
  b.at(ring(a, 0, R + 0.05), a, () => {
    b.at([0, 3.42, 0], 0, () => b.slab(rectangle(0.24, 2.5, 0.03), 0.04, { color: CREAM, kind: 'metal', wear: 0.3, bevel: 0.01, ghost: true }));
    for (let k = 0; k < 24; k++) b.at([k % 4 ? 0.06 : 0.02, 2.24 + k * 0.1, 0.045], 0, () => b.box(k % 4 ? 0.09 : 0.18, 0.024, 0.008, { color: k % 4 ? 0x5a4a40 : RED, kind: 'plain', ghost: true, bevel: 0 }));
    b.at([0, 4.72, 0.06], 0, () => b.at([0, 0, 0], 0, () => b.lathe([[0.03, -0.03], [0.1, -0.025], [0.08, 0], [0.1, 0.025], [0.03, 0.03]], 14, IRON), 0, Math.PI / 2));
    rope(b, [0.0, 4.7, 0.16], [0, 2.42, 0.1], 0, 0.008, 0x3a302b);
    b.at([0, 2.36, 0.08], 0, () => { b.slab([[-0.22, 0], [-0.06, 0.07], [0.12, 0.07], [0.2, 0], [0.12, -0.07], [-0.06, -0.07]], 0.03, { color: HUE.hand, kind: 'metal', wear: 0.15, bevel: 0.008, ghost: true }); });
  });
}

function swing(b: Builder): void {
  const [x, y, z] = SWING;
  // The seat was the lid of the float. Four ropes, one knot over her head, one rope up into the room.
  b.at([x, y - 0.05, z - 0.02], 0, () => b.box(0.52, 0.05, 0.34, { color: 0x9c5038, kind: 'wood', wear: 0.35, bevel: 0.016, soft: true, ghost: true }));
  const knot: P3 = [x, FLOOR - 0.18, z - 0.02];
  for (const s of [-1, 1]) for (const d of [-1, 1]) rope(b, [x + s * 0.24, y - 0.02, z - 0.02 + d * 0.13], [x + s * 0.2, FLOOR - 0.28, z - 0.02 + d * 0.05], 0, 0.013);
  timber(b, [x - 0.27, FLOOR - 0.27, z - 0.02], [x + 0.27, FLOOR - 0.27, z - 0.02], 0.05, 0.05, BEAM);
  rope(b, [x, FLOOR - 0.26, z - 0.02], [x, FLOOR + 1.6, z - 0.02], 0, 0.02); b.lamp([knot[0], FLOOR + 0.1, knot[2] + 0.1], 3.6, 0.9);
  // The two halves of the trap hang open.
  for (const s of [-1, 1]) b.at([x + s * 0.44, FLOOR - 0.13, z], 0, () => { for (let k = 0; k < 3; k++) b.at([0, -0.2, (k - 1) * 0.25], 0, () => b.box(0.03, 0.4, 0.235, { color: b.pick([0x92704f, 0x86664a]), kind: 'wood', wear: 0.3, bevel: 0.008, ghost: true })); b.at([s * 0.02, -0.1, 0], 0, () => b.box(0.02, 0.06, 0.72, { ...BEAM, ghost: true })); }, 0, s * 0.16);
  // The other end of the rope comes out by a jib, with the ribbons and a stone as heavy as she is.
  const a = 1.42, o = ring(a, 0, 1), p = (r: number, h: number): P3 => [CX + o[0] * r, h, CZ + o[2] * r];
  timber(b, p(R - 0.1, 4.5), p(R + 0.98, 4.62), 0.11, 0.13, BEAM); timber(b, p(R + 0.02, 4.0), p(R + 0.62, 4.52), 0.07, 0.08, BEAM);
  b.at(p(R + 0.88, 4.46), a, () => b.at([0, 0, 0], 0, () => b.lathe([[0.02, -0.035], [0.13, -0.03], [0.095, 0], [0.13, 0.03], [0.02, 0.035]], 14, { ...IRON, color: 0x8a5a3c }), 0, Math.PI / 2));
  const end = p(R + 1.0, 1.35); rope(b, p(R + 1.0, 4.46), end, 0, 0.018); rope(b, p(R + 0.76, 4.46), p(R - 0.02, 4.3), 0, 0.018);
  const hues = [0xd9a441, 0xa8432f, 0xe8d6bd, 0x3f7f78, 0xc98a45, 0x2f55a4];
  for (let k = 0; k < 13; k++) { const h = 4.2 - (k / 13) ** 0.75 * 2.5 - b.between(0, 0.12); b.at([end[0], h, end[2]], b.between(-0.9, 0.9), () => { b.bud([0, -0.025, 0], 0.034, 0.05, hues[k % 6]); for (const s of [-1, 1]) { const long = b.between(0.12, 0.36), drop = b.between(0.5, 1.1); b.sheet((u, v) => [s * (0.02 + v ** 0.6 * long * 0.5), -v * long * drop + (u - 0.5) * 0.05 - 0.03 * Math.sin(v * 5), 0.03 * Math.sin(v * 6 + k)], 1, 4, 0.004, { color: hues[k % 6], kind: 'cloth', wear: 0.2, ghost: true }); } }); }
  b.at([end[0], 1.02, end[2]], 0.4, () => { stone(b, 0.36, 0.34, 0.32, { color: 0xa58a6c, kind: 'stone' }); for (const t of [0, Math.PI / 2]) b.at([0, 0.17, 0], t, () => b.tube(Array.from({ length: 13 }, (_, k) => { const q = (k / 12) * 6.2832; return [Math.cos(q) * 0.2, Math.sin(q) * 0.19, 0] as P3; }), 0.012, 5, { color: 0xb99a66, kind: 'straw', ghost: true }, false)); });
}

/** Her office, when she had one: low, on the bank. The boat of the tank went on it when there was nothing left to row on. */
function hut(b: Builder): void {
  const x = -3.45, z = -2.15;
  adobe(b, {
    look: { color: 0xe3cfa4, wear: 0.14 }, foot: { h: 0.4, look: { color: 0x3f7f78, wear: 0.25 }, out: 0.035 }, reveal: { color: 0xb98a5c, wear: 0.2 }, soft: 0.05, chips: 3, cell: 0.08,
    bodies: [{ w: 1.75, h: 1.95, d: 2.0, at: [x, -0.05, z - 1.0], batter: 0.07, round: 0.18, worn: 1 }],
    holes: [{ flat: rect(0.95, 0.72, 0, 0.36, 0.05), at: [x - 0.05, 0.86, z], deep: 0.7 }],
    scars: [{ at: [x + 0.7, 0.6, z + 0.03], size: 0.5, tall: 0.7 }],
  });
  b.at([x - 0.05, 0.84, z], 0, () => { sill(b, 0.98, 0.42, { color: 0x3f7f78, kind: 'terracotta' }); b.at([-0.28, 0, 0.1], 0, () => kettle(b, 0.09, 0xb87a4a)); b.at([0.05, 0, 0.12], 0, () => cup(b, 0.05)); b.at([0.3, 0, 0.08], 0, () => pot(b, 0.08, 0.13, HUE.tile, 'herb')); });
  const L = 3.0, B = 0.92, D = 0.62, half = (u: number) => B * (1 - Math.abs(2 * u - 1) ** 2.6) ** 0.8 + 0.02;
  b.at([x + 0.12, 1.88, z - 0.85], 0.12, () => {
    const form = (u: number, v: number): P3 => { const w = half(u), t = (v - 0.5) * Math.PI, lap = 0.022 * ((Math.abs(v - 0.5) * 12) % 1), end = Math.abs(2 * u - 1); return [(u - 0.5) * L + 0.1 * end ** 3 * Math.sign(u - 0.5) * Math.cos(t), Math.abs(Math.cos(t)) ** 0.75 * D * (0.62 + 0.38 * (w / B)) - 0.14 * end ** 3 + lap, -Math.sin(t) * (w + lap)]; };
    b.sheet(form, 22, 24, 0.035, { color: 0x6fa39a, kind: 'wood', wear: 0.42 }, { color: 0x7a5a42, kind: 'wood' }, (u, v) => (Math.abs(v - 0.5) > 0.42 ? CREAM : Math.abs(v - 0.5) < 0.1 && u > 0.55 && u < 0.72 ? 0xb8845a : (Math.abs(v - 0.5) * 12) % 1 > 0.82 ? 0x4c7a74 : 0x74a89e));
    b.tube(curve([[-1.56, 0.1, 0], [-1.5, 0.42, 0], [-0.9, 0.62, 0], [0, 0.68, 0], [0.9, 0.62, 0], [1.5, 0.42, 0], [1.56, 0.1, 0]], 20), 0.045, 7, { color: 0x7a4c2e, kind: 'wood', wear: 0.3 });
    foliage(b, [{ at: [-0.85, 0.62, 0.2], r: 0.26 }, { at: [-1.2, 0.4, 0.3], r: 0.2 }], { leaf: 0.13, thick: 1.1 });
  }, 0, -0.05);
  // Oars, against the wall; and the measuring rod, that she still oils.
  for (const [dx, lean, c] of [[0.62, 0.05, 0xa5733f], [0.74, -0.02, 0xb8845a]] as const) b.at([x + dx, 0, z + 0.32], 0, () => { b.tube([[0, 0.02, 0], [0, 1.4, 0]], 0.022, 7, { color: c, kind: 'wood', ghost: true }); b.at([0, 1.62, 0], 0, () => b.slab([[-0.02, -0.26], [0.02, -0.26], [0.085, -0.08], [0.09, 0.2], [0.05, 0.27], [-0.05, 0.27], [-0.09, 0.2], [-0.085, -0.08]], 0.025, { color: c, kind: 'wood', wear: 0.3, bevel: 0.008, ghost: true })); }, -0.16, lean);
  b.at([x - 0.76, 0.0, z + 0.2], 0, () => { for (let k = 0; k < 12; k++) b.at([0, k * 0.17, 0], 0, () => b.box(0.09, 0.17, 0.035, { color: k % 2 ? RED : CREAM, kind: 'wood', wear: 0.3, bevel: 0.004, ghost: true })); }, -0.08);
  b.at([x - 0.05, 1.56, z - 0.3], 0, () => shade(b, 0.12, 0.14, 0x3f7f78, 0.7)); b.at([x - 0.1, 0, z + 0.32], 0.1, () => { stool(b, 0.34, 0.16); });
}

function life(b: Builder): void {
  const on = (a: number, r: number, y = FLOOR): P3 => [CX + Math.sin(a) * r, y, CZ + Math.cos(a) * r];
  // Laundry, from her rail to the bow of the boat. An onion has many socks.
  washingLine(b, on(-0.72, R + 0.1, 3.95), [-4.35, 2.62, -1.5], 0.28, [['sock', 0xd9a441, RED], ['sock', 0xd9a441, RED], ['towel', CREAM, 0x3f7f78], ['sock', 0x3f7f78, CREAM], ['sock', 0xe8d6bd, 0xa8432f], ['shirt', 0xc98a6a, CREAM], ['sock', 0xa8432f, 0xd9a441]]);
  // Her quilt, one square for each colour the water has had.
  { const a0 = 0.62, a1 = 0.98, top = FLOOR + 0.8, hues = [0xc98a45, 0x3f7f78, CREAM, 0xb5533c, 0x7fa79b, 0xd9a441]; const form = (u: number, v: number): P3 => { const d = (v - 0.4) * 1.05, r = R + 0.66 + 0.055 * Math.tanh(d * 14) + 0.015 * Math.sin(u * 14 + v * 5); return on(lerp(a1, a0, u), r, top - Math.abs(d) - 0.02 * Math.sin(u * 8)); }; for (let i = 0; i < 5; i++) for (let k = 0; k < 8; k++) b.sheet((u, v) => form((i + u) / 5, (k + v) / 8), 2, 2, 0.018, { color: hues[(i * 2 + k * 3 + ((i * k) % 4)) % 6], kind: 'cloth', wear: 0.2, ghost: true }); }
  // Curtains, tied back; and a lamp by the door.
  for (const s of [-1, 1]) b.at([CX, 0, CZ], 0.34, () => b.sheet((u, v) => { const tie = 1 - 0.62 * Math.exp(-((v - 0.62) ** 2) / 0.05), x = s * (0.74 - u * 0.36 * tie); return [x, 3.82 - v * 1.12, Math.sqrt(R * R - x * x) - 0.2 + 0.03 * Math.sin(u * 16)]; }, 12, 10, 0.012, { color: 0xe6c98a, kind: 'cloth', wear: 0.15, ghost: true }));
  b.at(on(-0.3, R + 0.16, 3.75), 0, () => lantern(b, 0.12, 0.85, 1, 6));
  // The old way out of the water: still a drop, sometimes.
  main(b, [[2.05, FLOOR - 0.1, -0.6], [2.05, 1.1, -0.6], [2.05, 1.1, 0.35], [2.05, -0.42, 0.35]], 0.13, { every: 1.4, color: RED });
  b.at([2.05, 1.1, -0.1], 0, () => b.at([0, 0.02, 0], Math.PI / 2, () => valve(b, 0.2, 0.26)));
  // Dew from the cap, to a barrel.
  b.tube(bent([[CX - 1.75, RIM - 0.02, CZ + 1.55], [CX - 1.86, RIM - 0.3, CZ + 1.35], [CX - 1.9, RIM - 1.6, CZ + 1.25], [CX - 1.9, FLOOR + 0.1, CZ + 1.25]], 0.12), 0.035, 8, { color: HUE.copper, kind: 'copper', wear: 0.3, ghost: true });
  for (const [a, r, h] of [[0.98, 0.13, 0.2], [0.78, 0.1, 0.17], [-0.3, 0.12, 0.2]] as const) b.at(on(a, R + 0.48), a, () => pot(b, r, h, HUE.tile, a > 0.9 ? 'agave' : 'herb'));
  b.at(on(0.12, R + 0.36), 2.6, () => stool(b, 0.34, 0.15)); b.at(on(0.12, R + 0.36, FLOOR + 0.34), 0, () => cup(b));
  b.at(on(-0.36, R + 0.32), 0.3, () => bucket(b, 0.12, 0.2, 0x3f7f78, HUE.water));
  b.at([-0.95, 0.03, -2.1], 0.3, () => { b.at([0, 0, 0], 0, () => bucket(b, 0.16, 0.28, 0x9b938a)); b.at([0.5, 0.02, 0.2], 1, () => tool(b, 'wrench', 0.36), -Math.PI / 2); });
  climber(b, [[2.75, -0.1, -2.5], [2.85, 0.9, -2.0], [2.95, 1.9, -1.4], [2.8, 2.6, -0.75], [2.4, 2.68, -0.1], [1.8, 2.7, 0.5]], { r: 0.24, hang: 0.55, flower: 0.12, thick: 0.9 });
  foliage(b, [{ at: [3.5, 0.25, -1.7], r: 0.4 }, { at: [3.9, 0.35, -2.1], r: 0.5 }, { at: [3.3, 0.2, -2.6], r: 0.35 }, { at: [-1.7, 0.15, -3.3], r: 0.35 }], { leaf: 0.2, thick: 1.1 });
  for (const [x, z, k0] of [[3.75, -1.15, 16], [2.9, -1.1, 9], [-1.4, -1.15, 10], [-4.3, -1.1, 12], [0.2, -2.6, 8]] as const) for (let k = 0; k < k0; k++) b.blade([x + b.between(-0.25, 0.25), 0.0, z + b.between(-0.08, 0.12)], b.random() * 6.3, b.between(1.1, 1.5), b.between(0.4, 0.95), 0.045, 0.45, 0x6d8238, 0xc2b85a, 4);
  for (const [x, z] of [[4.0, -1.25], [-1.0, -1.3], [-4.0, -1.35]] as const) b.at([x, 0, z], x, () => rubble(b, 0.3, 3, 0.18, { color: 0xb98d62, kind: 'stone' }));
}
