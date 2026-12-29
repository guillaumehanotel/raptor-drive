// HOW EACH QUARTER BUILDS A BLOCK. A block is not a ring of boxes: it has a yard, a porch, a wall, a hall, a works.
import { perimeter, place, helpers } from './grow.mjs';
import { r1 } from './site.mjs';
const { middle, signed, axisOf, perimeterOf, walker } = helpers;

/** Who still lives there: a share lived in, a share shut since the Cut, the rest empty. */
const peopled = (list, d, rand) => { for (const b of list) { if (b.state) continue; const r = rand(); b.state = r < (d.sealed ?? 0) ? 'sealed' : r < (d.sealed ?? 0) + (d.lived ?? 0.3) ? 'lived' : 'empty'; if (b.state === 'sealed') b.why = d.why ?? 'Fermée à la Coupure'; b.district = d.id; } return list; };
const tall = (floors) => r1(floors * 3.1 + 0.8);
const between = (rand, a, b) => a + (b - a) * rand();
/** A way in under a house: the house becomes a porch, a lane goes from the street to the yard. */
function porch(c, list, into, rand) {
  const { pts } = c, candidates = list.filter((b) => b.w >= 4.5 && b.door);
  if (!candidates.length) return;
  const b = candidates[Math.floor(rand() * candidates.length)], fx = Math.sin(b.turn), fz = Math.cos(b.turn), [mx, mz] = into ?? middle(pts);
  const reach = Math.hypot(b.door[0] - b.x, b.door[1] - b.z) + (b.half ?? 2), street = [r1(b.x + fx * reach), r1(b.z + fz * reach)], back = [r1(b.x - fx * (b.d / 2 + 2.5)), r1(b.z - fz * (b.d / 2 + 2.5))];
  // Not on a slope: a porch opens on a court at the level of its street.
  if (Math.abs(c.ground(street[0], street[1]) - c.ground(back[0], back[1])) > 1.4) return;
  b.kind = 'porch'; b.state = 'works';
  c.ways.push({ kind: 'lane', who: 'foot', half: 1.2, points: [street, back], end: true, straight: true, yard: true });
  void mx; void mz;
  c.inner.push([street[0], street[1], back[0], back[1], 1.3]);
}

export const PATTERNS = {
  none: () => [],
  /** Adobe of the old town: wall to wall round the block, no pavement, cubes in the middle when there is room. */
  medina(c, d) {
    const { pts, rand, ground, placed } = c, out = perimeter(pts, { front: [4.5, 8.5], depth: [6, 10], floors: d.floors ?? [1, 3], kinds: ['adobe'], pave: 0.15, gaps: 0.03, slit: 0.1 }, rand, ground, placed);
    if (c.thin > 26) for (let n = 0; n < Math.floor(c.area / 900); n++) { const b = place(pts, { kind: 'adobe', w: r1(between(rand, 6, 9)), d: r1(between(rand, 6, 8)), h: tall(1 + Math.floor(rand() * 2)) }, rand, [...placed, ...out], { keep: 0.5, loose: 0.5, quarter: true }); if (b) out.push(b); }
    if (c.thin > 22 && rand() < 0.5) porch(c, out, null, rand);
    return peopled(out, d, rand);
  },
  /** Houses round a yard one enters under a porch: the block of a market town. */
  court(c, d) {
    const { pts, rand, ground, placed } = c;
    const out = perimeter(pts, { front: [6, 11], depth: [8, 12], floors: d.floors ?? [2, 3], kinds: ['house', 'house', 'house', 'shop'], pave: 1.1, gaps: 0.05 }, rand, ground, placed);
    for (const b of out) if (b.kind === 'shop' && (b.half ?? 0) < 3 && rand() < 0.7) b.kind = 'house';
    if (c.thin > 24) { porch(c, out, null, rand); for (let n = 0; n < 1 + Math.floor(c.area / 2600); n++) { const b = place(pts, { kind: rand() < 0.5 ? 'annex' : 'workshop', w: r1(between(rand, 6, 10)), d: r1(between(rand, 5, 8)), h: tall(1) }, rand, [...placed, ...out], { keep: 1, spread: 0.22, quarter: true }, c.inner); if (b) out.push(b); } }
    return peopled(out, d, rand);
  },
  /** The Company's blocks: four floors, arcades on the streets that count, a service yard behind. */
  arcade(c, d) {
    const { pts, rand, ground, placed } = c, out = perimeter(pts, { front: [8, 13], depth: [10, 14], floors: d.floors ?? [3, 4], kinds: ['house'], pave: 0.6, gaps: 0.02 }, rand, ground, placed);
    for (const b of out) if ((b.half ?? 0) >= 3) b.kind = 'arcade';
    if (c.thin > 30) porch(c, out, null, rand);
    return peopled(out, d, rand);
  },
  /** A villa in its garden, behind a wall with one gate. */
  villa(c, d) {
    const { pts, rand, placed } = c, out = [], n = c.area > 3600 ? 2 : 1;
    c.fences.push({ kind: 'wall', h: 2.4, inset: 0.5, gate: 4.5, points: pts.map((p) => [p[0], p[1], p[2]]) });
    for (let k = 0; k < n; k++) { const b = place(pts, { kind: 'villa', w: r1(between(rand, 15, 21)), d: r1(between(rand, 11, 15)), h: tall(2) }, rand, [...placed, ...out], { keep: 5, spread: n > 1 ? 0.3 : 0.12, loose: 0.3 }); if (b) out.push(b); }
    if (c.area > 2200 && rand() < 0.6) { const b = place(pts, { kind: 'pavilion', w: 5, d: 5, h: 4.5 }, rand, [...placed, ...out], { keep: 3, spread: 0.4, loose: 1 }); if (b) out.push(b); }
    return peopled(out, d, rand);
  },
  /** The Cuttings: the same house as many times as it takes, a little garden in front. */
  rows(c, d) {
    const { pts, rand, ground, placed } = c;
    return peopled(perimeter(pts, { front: [7, 7], depth: [9, 9], floors: [2, 2], kinds: ['house'], pave: 2.6, gaps: 0.02, slit: 0 }, rand, ground, placed), d, rand);
  },
  /** A hall under its barrel roofs, stalls round it. */
  hall(c, d) {
    // The floor of the market: arcaded houses round it, stalls on it. The hall itself is put down by hand.
    const { pts, rand, ground, placed } = c, out = perimeter(pts, { front: [6, 9], depth: [9, 11], floors: [2, 3], kinds: ['arcade'], pave: 0.6, gaps: 0.06 }, rand, ground, placed);
    for (let n = 0; n < Math.min(40, Math.floor(c.area / 380)); n++) { const b = place(pts, { kind: 'stall', w: 3.4, d: 2.6, h: 2.8, state: 'lived' }, rand, [...placed, ...out], { keep: 6, spread: 0.4, loose: 0.1, tries: 12 }); if (b) { delete b.door; out.push(b); } }
    return peopled(out, d, rand);
  },
  /** A works: a shed with its saw-tooth roof, tanks, a store, a fence. */
  works(c, d) {
    const { pts, rand, placed } = c, out = [];
    c.fences.push({ kind: 'fence', h: 2.2, inset: 1.2, gate: 7, points: pts.map((p) => [p[0], p[1], p[2]]) });
    const add = (b, o) => { const got = place(pts, b, rand, [...placed, ...out], o); if (got) out.push(got); };
    add({ kind: 'factory', w: r1(between(rand, 26, 40)), d: r1(between(rand, 18, 26)), h: 11, state: 'works' }, { keep: 6, spread: 0.15, loose: 0.1 });
    for (let n = 0; n < 1 + Math.floor(c.area / 3000); n++) add({ kind: 'tank', w: r1(between(rand, 9, 15)), d: 12, h: r1(between(rand, 9, 16)), state: 'works' }, { keep: 4, spread: 0.45, loose: 3 });
    if (c.area > 5000) add({ kind: 'warehouse', w: r1(between(rand, 18, 28)), d: r1(between(rand, 10, 14)), h: 8 }, { keep: 4, spread: 0.45, quarter: true });
    return peopled(out, d, rand);
  },
  /** A farm of the gardens: the house, its shed, a greenhouse or two; the rest is beds. */
  farm(c, d) {
    const { pts, rand, placed } = c, out = [];
    const add = (b, o) => { const got = place(pts, b, rand, [...placed, ...out], o); if (got) out.push(got); };
    add({ kind: 'farm', w: r1(between(rand, 14, 20)), d: r1(between(rand, 9, 12)), h: tall(between(rand, 1, 2.2) | 0 || 1) }, { keep: 3, spread: 0.3, loose: 0.3 });
    for (let n = 0; n < Math.floor(c.area / 2500) + (rand() < 0.5 ? 1 : 0); n++) add({ kind: 'greenhouse', w: r1(between(rand, 8, 11)), d: r1(between(rand, 20, 34)), h: 5.5, state: rand() < 0.5 ? 'works' : 'empty' }, { keep: 3, spread: 0.42, loose: 0.15 });
    c.plots.push(pts.map((p) => [p[0], p[1]]));
    return peopled(out, d, rand);
  },
  /** What the sand left out: roofs at the height of the dune, a room found by its skylight. */
  buried(c, d) {
    const { pts, rand, ground, placed } = c, out = perimeter(pts, { front: [7, 11], depth: [8, 11], floors: [1, 1], kinds: ['buried'], pave: 0.8, gaps: 0.5 }, rand, ground, placed);
    for (const b of out) { b.h = r1(between(rand, 1.2, 4.4)); b.state = rand() < (d.lived ?? 0.1) ? 'lived' : rand() < 0.5 ? 'ruin' : 'sealed'; b.why = 'Ensablée par la Tempête'; b.district = d.id; }
    return out;
  },
  /** A scrap yard: heaps one climbs, a shack, a canopy. */
  scrap(c, d) {
    const { pts, rand, placed } = c, out = [];
    c.fences.push({ kind: 'fence', h: 2.6, inset: 1, gate: 6, points: pts.map((p) => [p[0], p[1], p[2]]) });
    const add = (b, o) => { const got = place(pts, b, rand, [...placed, ...out], o); if (got) out.push(got); };
    add({ kind: 'garage', w: r1(between(rand, 10, 14)), d: r1(between(rand, 8, 11)), h: 5.5 }, { keep: 3, spread: 0.3, quarter: true });
    for (let n = 0; n < 2 + Math.floor(c.area / 900); n++) add({ kind: 'scrap', w: r1(between(rand, 8, 16)), d: r1(between(rand, 6, 12)), h: r1(between(rand, 3, 9)), state: 'works' }, { keep: 2.5, spread: 0.5, loose: 3 });
    return peopled(out, d, rand);
  },
  /** Under the arches: sheds packed against one another, a tank on each roof. */
  shacks(c, d) {
    const { pts, rand, ground, placed } = c, out = perimeter(pts, { front: [3.5, 6], depth: [4, 6.5], floors: [1, 2], kinds: ['shack'], pave: 0.15, gaps: 0.07, slit: 0.1 }, rand, ground, placed);
    for (let n = 0; n < Math.floor(c.area / 260); n++) { const b = place(pts, { kind: 'shack', w: r1(between(rand, 3.5, 6)), d: r1(between(rand, 4, 6)), h: tall(1) }, rand, [...placed, ...out], { keep: 0.4, spread: 0.4, loose: 0.6, quarter: true, tries: 14 }); if (b) out.push(b); }
    return peopled(out, d, rand);
  },
  /** A faubourg: houses along the road only, sheds and yards behind. */
  faubourg(c, d) {
    const { pts, rand, ground, placed } = c;
    return peopled(perimeter(pts, { front: [7, 12], depth: [8, 11], floors: d.floors ?? [1, 2], kinds: d.kinds ?? ['house', 'house', 'shop', 'garage', 'workshop'], pave: 1.6, gaps: d.gaps ?? 0.22 }, rand, ground, placed), d, rand);
  },
  /** The Baths: a hotel in its garden, a pavilion over a spring, a wall with one gate. */
  spa(c, d) {
    const { pts, rand, placed } = c, out = [];
    c.fences.push({ kind: 'hedge', h: 1.6, inset: 0.6, gate: 6, points: pts.map((p) => [p[0], p[1], p[2]]) });
    const add = (b, o) => { const got = place(pts, b, rand, [...placed, ...out], o); if (got) out.push(got); };
    add({ kind: 'inn', w: r1(between(rand, 22, 34)), d: r1(between(rand, 11, 14)), h: tall(3) }, { keep: 5, spread: 0.2, loose: 0.2 });
    for (let n = 0; n < 1 + Math.floor(c.area / 3500); n++) add({ kind: 'pavilion', w: 6, d: 6, h: 5.5 }, { keep: 4, spread: 0.45, loose: 2 });
    return peopled(out, d, rand);
  },
  /** A square: open ground, a well, rows of stalls. What stands round it is its walls. */
  square(c, d) {
    const { pts, rand, placed } = c, axis = axisOf(pts), out = [];
    const well = place(pts, { kind: 'well', w: 3.2, d: 3.2, h: 3.4, state: 'works' }, rand, placed, { keep: 8, spread: 0.05, loose: 0 });
    if (well) out.push(well);
    for (let n = 0; n < Math.min(26, Math.floor(c.area / 420)); n++) { const b = place(pts, { kind: 'stall', w: 3.4, d: 2.6, h: 2.8, state: 'lived' }, rand, [...placed, ...out], { keep: 7, spread: 0.36, loose: 0.12, tries: 12 }); if (b) { delete b.door; out.push(b); } }
    for (const b of out) b.district = d.id;
    void axis;
    return out;
  },
  /** Stores and sheds of a station or a depot. */
  depot(c, d) {
    const { pts, rand, placed } = c, out = [];
    const add = (b, o) => { const got = place(pts, b, rand, [...placed, ...out], o); if (got) out.push(got); };
    for (let n = 0; n < 1 + Math.floor(c.area / 2200); n++) add({ kind: 'warehouse', w: r1(between(rand, 20, 34)), d: r1(between(rand, 10, 15)), h: r1(between(rand, 7, 10)) }, { keep: 4, spread: 0.45, quarter: true });
    return peopled(out, d, rand);
  },
};
