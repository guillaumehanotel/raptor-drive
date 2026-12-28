import { tinted } from '../../architecture/clay/masonry';
import { archway, box, cylinder, ellipsoid, fuse, outline, prism, rect, type Shape } from '../../architecture/clay/sdf';
import type { Builder, Look, P2, P3 } from '../../architecture/mesh';
import { awning, basket, crate, foliage, HUE, jug, lantern, pot, roundLoaf, towel, valve } from '../../quarter/fittings';
import { balcony, handcart, hung, rope, shirt, sock, sunflower, trickle } from '../../quarter/parts-C';
import { boots, drift } from '../../quarter/parts-d';
import { cushion, roofing } from '../../quarter/parts-b';
import { earthBed, parasol, planks, railing, rug, stool } from '../../quarter/parts-e';
import { bleached, type Own, type Typology } from '../design';
import { vine } from '../front';
import { bar, block, boiler, cabin, dish, flight, ladder, pipe, reach, sheeting, Shell, slabs, stalk, stubs, vat } from '../shell';

const GROUND = 2.55, STOREY = 2.3;
const level = (k: number): number => (k ? GROUND + (k - 1) * STOREY : 0);
/** What each family has bought to paint its own part of the wall, from the cellar up. */
const PAINTS = [0x8a5344, 0xe4bd70, 0x94a87c, 0x86a2ae, 0xd98a66, 0xe9d9b0];
const coatOf = (own: Own, k: number): Look => { const color = PAINTS[(k * (own.design.seed % 2 ? 5 : 1) + Math.floor(own.design.seed / 3)) % 6]; return { color: own.alive ? color : bleached(color, 0.45), wear: own.wall.wear }; };

/** From the roof to the jar of the street: one leaf of copper to a landing, each pours into the next. */
function leaves(b: Builder, own: Own, x: number, z: number, heights: readonly number[], way: number): void {
  const iron: Look = { color: HUE.iron, kind: 'metal', wear: 0.2 }, top = heights[heights.length - 1], copper = own.alive ? 0x5fa893 : 0x8c8a72;
  b.tube([[x, 0.2, z], [x + 0.03, top * 0.5, z], [x - 0.02, top, z]], (t) => 0.06 - 0.02 * t, 9, { color: HUE.oxide, kind: 'copper', wear: 0.1 });
  b.tube([[x + 0.12, 0.9, z + 0.02], [x + 0.14, top * 0.6, z + 0.02], [x + 0.09, top - 0.3, z]], 0.042, 9, { color: HUE.water, kind: 'metal', wear: 0.2 });
  for (let y = 1.6; y < top - 0.5; y += 1.7) b.at([x + 0.05, y, z], 0, () => b.box(0.32, 0.06, 0.1, { color: HUE.oxide, kind: 'copper', ghost: true, bevel: 0.01 }));
  heights.forEach((y, k) => b.at([x, y, z], way * (k % 2 ? 0.12 : -0.16), () => {
    const r = [1.15, 0.8, 0.95, 0.85, 0.95][heights.length - 1 - k] ?? 0.8;
    b.tube([[0, -0.4, 0], [0, -0.14, 0.05], [0, -0.05, r * 0.3]], 0.05, 7, iron);
    b.at([0, 0, r * 0.3], 0, () => { dish(b, r, { color: copper, tilt: 0.62, cup: 0.34 }); if (own.alive && k) trickle(b, [0, -r * 0.42, r * 1.02], y - heights[k - 1] - r * 0.42 - 0.1, 0.014); });
  }));
}
/** A row of small doors for the letters: each family its paint, and the height it can reach. */
function boxes(b: Builder, own: Own, count: number): void {
  for (let k = 0; k < count; k++) b.at([k * 0.2, 0.12 * ((k * 2) % 3), 0], 0, () => { b.box(0.17, 0.24, 0.11, { color: coatOf(own, k + 1).color, kind: 'metal', wear: 0.06, bevel: 0.015, soft: true, ghost: true }); b.at([0, 0.16, 0.057], 0, () => b.box(0.11, 0.018, 0.006, { color: 0x20160f, kind: 'plain', bevel: 0, ghost: true })); if (own.alive && k === 1) b.at([0.01, 0.15, 0.09], 0, () => b.box(0.09, 0.012, 0.08, { color: 0xf3e6c8, kind: 'plain', bevel: 0, ghost: true })); });
}

/**
 * The stairs of a giant: a storey for each family that came, set back so that it leaves the sun to the one below. One goes
 * up by the outside, on the roof of somebody else. Each has painted its wall as far as its arm goes: between two floors,
 * nobody has touched it for thirty years.
 */
function giant(b: Builder, own: Own): void {
  const { width: w, floors: n } = own.design, t = b.random() < 0.5 ? -1 : 1, shell = new Shell(b, own), xv = -t * (w / 2 - 0.62), back = -6.4, wide = w - 0.62, seed = own.design.seed * 7 + 3;
  // Widths: not one step like the next.
  const steps = [0, 1.05, 0.85, 1.2, 0.9].slice(0, n), sum = steps.reduce((a, c) => a + c, 0), widths = steps.map((_, k) => wide - ((wide - 2.8) * steps.slice(0, k + 1).reduce((a, c) => a + c, 0)) / sum), fronts = [-0.95, -0.95, -1.5, -2.05, -2.5].slice(0, n);
  const left = (k: number) => xv - t * 0.05 * Math.min(k, 2), middle = (k: number) => left(k) + (t * widths[k]) / 2, edge = (k: number) => left(k) + t * widths[k], more: Shape[] = [], cut: Shape[] = [];
  const bodies = widths.map((one, k) => ({ w: one, h: level(k + 1), d: fronts[k] - back, at: [middle(k), 0, (fronts[k] + back) / 2] as P3, round: 0.34, batter: k ? 0.03 : 0.16, ...(k === n - 1 ? { parapet: [0.36, 0.3] as [number, number], worn: 1 } : {}) }));
  // Low walls round what is left of each roof.
  for (let k = 0; k < n - 1; k++) {
    const long = widths[k] - widths[k + 1], y = level(k + 1), deep = fronts[k] - back;
    more.push(box(long + 0.1, 0.44, 0.26, 0.1).at(edge(k) - t * (long / 2 - 0.02), y - 0.1, fronts[k] - 0.14), box(0.26, 0.5, deep - 0.1, 0.1).at(edge(k) - t * 0.15, y - 0.1, (fronts[k] + back) / 2), box(0.36, 0.62, 0.36, 0.1).at(edge(k) - t * 0.17, y - 0.1, fronts[k] - 0.18));
    cut.push(ellipsoid(long * 0.26, 0.14, 0.5).at(edge(k) - t * long * 0.52, y + 0.38, fronts[k] - 0.1));
  }
  // The porch, the landing over it, the flight that comes down along the wall.
  const porch = 2.15, px = xv + t * (porch / 2 - 0.12), foot = Math.max(2.9, Math.min(3.9, wide - porch - 0.75)), x0 = xv + t * (porch - 0.2), count = 13, rise = GROUND / count, go = foot / count, at = (x: number, y: number): P2 => [x0 + t * x, y];
  const flight: P2[] = [at(-0.3, -0.5), at(-0.3, GROUND - 0.03)], crest: P2[] = [at(-0.3, -0.5), at(-0.3, GROUND + 0.42), at(0.12, GROUND + 0.42)];
  for (let k = 0; k < count; k++) flight.push(at(k * go, GROUND - (k + 1) * rise - 0.03), at((k + 1) * go, GROUND - (k + 1) * rise - 0.03));
  for (let k = 0; k < 5; k++) { const x = 0.12 + ((foot - 0.05) * k) / 5, y = GROUND + 0.42 - ((GROUND - 0.12) * (k + 1)) / 5; crest.push(at(x, y), at(x + (foot - 0.05) / 5, y)); }
  flight.push(at(foot, -0.5)); crest.push(at(foot + 0.07, -0.5));
  more.push(box(porch, GROUND + 0.6, 1.1, 0.16).at(px, -0.6, -0.55), prism(outline(t > 0 ? flight : [...flight].reverse()), -1.1, -0.1, 0.02), prism(outline(t > 0 ? crest : [...crest].reverse()), -0.27, 0, 0.06));
  more.push(box(porch, 0.46, 0.24, 0.08).at(px, GROUND - 0.06, -0.12), box(0.24, 0.46, 1.0, 0.08).at(xv + t * 0.02, GROUND - 0.06, -0.5));
  shell.hole({ flat: archway(1.15, 2.02), at: [px, 0, 0], deep: 1.02, flare: 0.05, frame: [0.13, 0.05] });
  shell.door({ at: [px, 0.12, -1.0], w: 0.9, h: 1.8, deep: 0.3, color: own.dress.door });

  shell.coat(fuse(0.02, prism(outline(t > 0 ? crest : [...crest].reverse()), -0.35, 0.3).grow(0.06), box(porch + 0.4, GROUND + 0.42, 1.3).at(px - t * 0.1, 0, -0.1)), { color: own.dress.foot, wear: 0.08 + own.design.wear * 0.2 });

  // --- Who lives in the dark: under the stairs, behind a cloth.
  const cellar = coatOf(own, 0);
  for (const [x, s] of [[0.62, 1], [1.5, 0.82]] as const) { shell.hole({ flat: archway(0.62 * s, 0.62 * s), at: [x0 + t * x, 0.2, 0], deep: 0.6, flare: 0.1 }); shell.coat(reach(x0 + t * x, 0.45, 0, 0.62 * s, 0.5 * s, seed + x * 9, 0.4), cellar); }
  // --- Windows, and what the arm of each has reached.
  const far = (k: number) => edge(k) - t * 0.95;
  shell.window({ at: [far(0), 1.12, fronts[0]], w: 0.7, h: 0.86, leaves: true, pot: 0.2, color: 0x6f8a5a });
  shell.coat(reach(far(0), 1.6, fronts[0], 1.0, 0.95, seed + 1), coatOf(own, 1));
  for (let k = 1; k < n; k++) {
    const y = level(k), z = fronts[k], door = left(k) + t * 1.02, coat = coatOf(own, k + 1), last = k === n - 1;
    shell.door({ at: [door, y, z], w: 0.8, h: 1.8, top: k % 2 ? 'arch' : 'lintel', color: k % 2 ? own.dress.door : 0x7a5a3a, ajar: own.alive && k === 1 ? 0.6 : undefined });
    if (widths[k] > 3.6) shell.window({ at: [far(k), y + 0.8, z], w: k === 1 ? 0.95 : 0.62, h: k === 1 ? 0.95 : 0.8, top: k === 1 ? 'arch' : 'lintel', open: k === 1 ? 0xefe2c2 : undefined, leaves: k === 1, box: k === 1 ? 0.3 : undefined, stones: k === 1, color: k === 1 ? own.dress.door : 0x7a5a3a });
    else shell.window({ at: [left(k) + t * 2.2, y + 0.92, z], w: 0.62, top: 'round', frame: true });
    if (widths[k] > 5) shell.window({ at: [middle(k) + t * 0.1, y + 1.0, z], w: 0.36, h: 0.5, top: 'arch', sill: false });
    shell.coat(reach(door, y + 1.0, z, last ? 1.15 : 0.95, 1.12, seed + k * 5), coat).coat(reach(widths[k] > 3.6 ? far(k) : left(k) + t * 2.2, y + 1.15, z, 0.98, 0.82, seed + k * 5 + 2), coat);
    // The way out to the roof of the neighbour.
    if (k < 3) shell.door({ at: [edge(k), y, z - 1.7], yaw: (t * Math.PI) / 2, w: 0.72, h: 1.72, color: coat.color, ajar: own.alive ? 0.5 : 0.1 });
    shell.coat(reach(edge(k), y + 0.95, z - 1.6, 1.1, 1.0, seed + k * 5 + 4, 1.1), coat);
  }
  // Behind: the yard door, a small window for each.
  shell.door({ at: [middle(0) - t * 0.8, 0.02, back], yaw: Math.PI, w: 0.8, h: 1.8, top: 'lintel', color: 0x7a5a3a });
  for (let k = 0; k < n; k++) shell.window({ at: [middle(n - 1) + t * (k % 2 ? 0.7 : -0.5), level(k) + 1.15, back], yaw: Math.PI, w: 0.5, h: 0.62, top: k % 2 ? 'arch' : 'lintel', pot: 0.6 });
  shell.raise(bodies, { more, cut, chips: 2 + Math.round(own.design.wear * 4) });

  // --- Steps, landing: tiles over the clay, hollowed where one walks.
  for (let k = 0; k < count; k++) b.at([x0 + t * (k + 0.5) * go, GROUND - (k + 1) * rise - 0.05, -0.62], 0, () => block(b, go + 0.05, 0.08, 0.76, { color: own.dress.foot, kind: 'terracotta', wear: 0.1 }));
  for (let k = 0; k < 5; k++) b.at([x0 + t * (0.12 + ((foot - 0.05) * (k + 0.5)) / 5), GROUND + 0.42 - ((GROUND - 0.12) * (k + 1)) / 5 + 0.0, -0.135], 0, () => slabs(b, (foot - 0.05) / 5 + 0.05, 0.11, 0.38, { color: HUE.pale, kind: 'stone', wear: 0.1 }, 0.42));
  b.at([px, GROUND + 0.37, -0.12], 0, () => slabs(b, porch + 0.12, 0.11, 0.38, { color: HUE.pale, kind: 'stone', wear: 0.1 }, 0.5));
  b.at([px - t * 0.02, 0, 0.26], 0, () => slabs(b, 1.35, 0.13, 0.46, { color: HUE.pale, kind: 'stone', wear: 0.1 }, 0.7));
  b.at([px, 1.95, -0.45], 0, () => lantern(b, 0.05, 0.85, own.alive ? 1 : 0, 5));
  own.extra(b, 0.2, () => b.at([px + t * 0.72, 1.12, 0.03], 0, () => { const c = Math.min(5, n + 1); b.at([-0.1 * (t > 0 ? 0.5 : c * 1.4), 0, 0.03], 0, () => boxes(b, own, Math.min(3, c))); }));
  for (const [x, s] of [[0.62, 1], [1.5, 0.82]] as const) b.at([x0 + t * x, 0.2, 0], 0, () => {
    own.lived(b, () => {
      b.at([0.1, 0.02, -0.3], 0, () => jug(b, 0.22 * s, 0x8a6a52)); b.at([-0.12, 0.02, -0.36], 0, () => jug(b, 0.3 * s, 0x6d5a4c));
      b.lamp([0, 0.4, -0.15], 2.4, 0.8); b.at([0, 0.44 * s, -0.44], 0, () => b.lathe([[0, -0.05], [0.04, -0.03], [0.045, 0.02], [0, 0.05]], 8, { color: HUE.light, kind: 'lamp', glow: 0.8, ghost: true }));
      b.sheet((u, v) => [t * (0.31 * s - u * 0.34 * s), 0.56 * s - v * 0.5 * s, -0.12 + 0.05 * v + 0.015 * Math.sin(u * 14)], 8, 4, 0.012, { color: 0xc98a6a, kind: 'cloth', wear: 0.15, ghost: true });
    }, () => b.at([0, 0, -0.1], 0, () => drift(b, 0.6, 0.18, 0.4)));
  });

  // --- Balconies: one of the building, one of its tenants.
  for (let k = 2; k < n; k++) {
    const y = level(k), long = Math.min(2.5, widths[k] - 0.5) - (k > 2 ? 0.4 : 0), bx = left(k) + t * (long / 2 + 0.02);
    b.at([bx, y - 0.02, fronts[k] + 0.02], 0, () => balcony(b, long, 0.55 + 0.42, 0.62, (l, h) => (k % 2 ? b.at([-l / 2, 0, 0], 0, () => railing(b, l, h + 0.02, 0x8a5c38, 0.17, 0.04)) : slats(b, l, h, own.alive ? 0x5d7f5c : 0x8d8a76)), { color: 0x7d5334, struts: 3 }));
    own.lived(b, () => {
      own.extra(b, 0.35, () => b.at([bx - t * long * 0.28, y + 0.64, fronts[k] + 0.99], 0, () => (k % 2 ? towel(b, 0.42, 0.55, HUE.linen, own.dress.cloth[0]) : rug(b, 0.8, 0.62, [own.dress.cloth[0], own.dress.cloth[0]], HUE.chevron, { teeth: 3, folds: 0.03 }))));
      own.extra(b, 0.25, () => b.at([bx + t * long * 0.36, y, fronts[k] + 0.72], 0, () => pot(b, 0.16, 0.26, HUE.tile, k % 2 ? 'agave' : 'flower')));
      own.extra(b, 0.6, () => b.at([bx - t * long * 0.4, y, fronts[k] + 0.35], 0.6, () => stool(b, 0.38, 0.16)));
    }, () => b.at([bx, y, fronts[k] + 0.5], 0, () => drift(b, long * 0.7, 0.08, 0.6)));
    if (k === 2) b.at([left(k) + t * 1.02, y + 2.0, fronts[k] + 0.04], 0, () => awning(b, 1.35, { out: 0.85, drop: 0.4, a: own.dress.cloth[0], c: own.dress.cloth[0], hem: 0.18, tired: own.alive ? 0 : 1 }));
  }
  // --- The roofs of the others: one crosses a garden, a bed that airs, somebody's washing.
  for (let k = 0; k < n - 1; k++) {
    const y = level(k + 1), long = widths[k] - widths[k + 1], mid = edge(k) - t * long * 0.5, z = fronts[k];
    b.at([middle(k), y - 0.32, z], 0, () => (k ? stubs(b, widths[k] * 0.84, Math.max(3, Math.round(widths[k] / 0.95)), 0.36, 0.085) : undefined));
    // A ladder leans on the wall of the next one.
    if (k < n - 2 || n > 3) { const lz = z - 0.95 - 0.12 * k; ladder(b, [edge(k + 1) + t * Math.min(0.85, long - 0.4), y, lz], [edge(k + 1) + t * 0.08, level(k + 2) + 0.12, lz - 0.05], { past: 0.95, w: 0.4 }); }
    own.lived(b, () => {
      own.extra(b, 0.15, () => { for (const [x, zz, r, plant] of [[0.24, -0.45, 0.2, 'herb'], [-0.12, -0.52, 0.15, 'agave']] as const) b.at([mid + t * x * long, y, z + zz], 0, () => pot(b, r, r * 1.5, tinted(b, k % 2 ? 0x9c5a3a : HUE.tile, 0.1), plant)); });
      own.extra(b, 0.45, () => trellis(b, [edge(k) - t * 0.2, y, z - 0.2], k));
    }, () => { b.at([mid, y, z - 0.9], 0, () => drift(b, long * 0.8, 0.16, 0.9)); b.at([mid + t * 0.2 * long, y, z - 0.5], 0, () => { pot(b, 0.2, 0.3, HUE.tile, 'none'); b.at([0, 0.25, 0], 0, () => stalk(b, 0.6, 0.2, 0)); }); });
  }
  if (n > 2) {
    const y = level(2), x1 = edge(1) - t * 0.18, pole = y + 1.72;
    bar(b, [x1, y, fronts[1] - 0.2], [x1 + t * 0.05, pole + 0.08, fronts[1] - 0.2], 0.075, 0.075, own.wood);
    own.lived(b, () => own.extra(b, 0.3, () => hung(b, [edge(2) - t * 0.1, y + 1.85, fronts[1] - 0.6], [x1 + t * 0.04, pole, fronts[1] - 0.2], 0.12, [[0.22, () => shirt(b, 0.36, own.dress.cloth[0], HUE.linen)], [0.5, () => sock(b, 0.32, HUE.chevron, own.dress.door)], [0.62, () => sock(b, 0.32, HUE.chevron, own.dress.door)], [0.86, () => shirt(b, 0.3, HUE.linen)]])), () => rope(b, [edge(2) - t * 0.1, y + 1.85, fronts[1] - 0.6], [x1 + t * 0.04, pole, fronts[1] - 0.2], 0.5));
  }
  // --- The highest: whoever turns with the sun.
  const top = level(n) - 0.34, zt = fronts[n - 1];
  for (let k = 0; k < 5; k++) b.apart(() => { const x = left(n - 1) + t * (0.5 + k * ((widths[n - 1] - 1.0) / 4)), z = zt - 0.62 - 0.5 * ((k * 2) % 3) * 0.6, r = b.between(0.2, 0.27); b.at([x, top, z], 0, () => { pot(b, r, r * 1.35, k % 2 ? 0x9c5a3a : HUE.tile, 'none'); b.at([0, r * 1.15, 0], 0, () => { if (!own.alive) stalk(b, b.between(0.9, 1.6), 0.25, 0.16); else if (k < own.some(5, 2)) sunflower(b, [1.75, 2.35, 1.5, 2.1, 1.25][k], [0.36, 0.42, 0.3, 0.4, 0.28][k], b.between(-0.6, -0.1), 0.14); }); }); });
  // An arm over the void, a basket: what goes up is bread, what comes down is news.
  own.extra(b, 0.4, () => { const x = left(n - 1) + t * (widths[n - 1] - 0.25), y = level(n) + 0.55, low = level(1) + 0.42; bar(b, [x, y - 0.95, zt - 0.3], [x, y + 0.02, zt - 0.28], 0.1, 0.1, own.wood); bar(b, [x, y, zt - 0.6], [x + t * 0.05, y + 0.1, fronts[1] + 0.6], 0.1, 0.12, own.wood); if (own.alive) { rope(b, [x + t * 0.04, y + 0.03, fronts[1] + 0.5], [x + t * 0.04, low + 0.45, fronts[1] + 0.5], 0, 0.012); b.at([x + t * 0.04, low, fronts[1] + 0.5], 0.4, () => { basket(b, 0.2, 0.2, () => b.at([0, 0.02, 0], 0.4, () => roundLoaf(b))); for (const s of [-1, 1]) rope(b, [s * 0.19, 0.2, 0], [0, 0.46, 0], 0, 0.009); }); } });
  // --- Water.
  const mast = xv - t * 0.4;
  b.at([mast, 0, -0.55], 0, () => { b.at([0, 0, 0], 0, () => block(b, 0.86, 0.22, 0.86, { color: HUE.pale, kind: 'stone' })); b.at([0, 0.22, 0], 0, () => boiler(b, 0.36, 1.05, own.alive ? 0x5fa893 : 0x8c8a72)); });
  leaves(b, own, mast, -0.55, Array.from({ length: n - 1 }, (_, k) => level(k + 1) + (k === n - 2 ? 3.1 : 1.25)), t);
  own.lived(b, () => own.extra(b, 0.1, () => { b.at([edge(0) - t * 0.45, 0, -0.42], 0, () => vat(b, 0.38, 0.86)); b.at([edge(0) - t * 1.1, 0, 0.05], 0.3, () => crate(b, 0.5, 0.4, 0.3, () => foliage(b, [{ at: [0, 0.06, 0], r: 0.19 }], { low: 0x8a6a2e, high: 0xc98a3a, leaf: 0.11, thick: 1.6 }))); }), () => b.at([edge(0) - t * 0.9, 0, -0.45], 0, () => drift(b, 2.0, 0.5, 0.9)));
  vine(b, own, [[edge(0) + t * 0.04, 0, fronts[0] + 0.12], [edge(0), 1.2, fronts[0] + 0.14], [edge(0) - t * 0.1, 2.3, fronts[0] + 0.12], [edge(0) - t * 0.5, 2.95, fronts[0] + 0.05], [edge(0) - t * 1.3, 3.0, fronts[0] + 0.05]], 0.4, 0.45);
}
/**
 * Two towers that look at each other over a void. One sleeps at the hour the other lives; at noon they change, and as there
 * is one bed for both, it goes from a window to the other on its cable. Up there, the room they have built together.
 */
function facing(b: Builder, own: Own): void {
  const { width: w, floors: n, seed } = own.design, t = b.random() < 0.5 ? -1 : 1, shell = new Shell(b, own), lw = w * 0.31 + 0.3, rw = w * 0.27 + 0.2, gap = w - lw - rw, x1 = -t * (w / 2 - lw / 2), x2 = t * (w / 2 - rw / 2), in1 = x1 + (t * lw) / 2, in2 = x2 - (t * rw) / 2, mid = (in1 + in2) / 2, z1 = -0.2, z2 = -0.55, y1 = level(n) + 0.25, bridge = level(n - 1), back = -5.8;
  const other: Look = { color: own.alive ? (seed % 4 < 2 ? 0x9fb0a6 : 0xd99a78) : bleached(0x9fb0a6, 0.4), kind: own.wall.kind, wear: own.wall.wear };
  const slant = outline([[-1.3, 0], [0.5, 0], [0.5, 1.75], [0.25, 1.85], [-1.1, 0.55], [-1.3, 0.4]]);
  shell.hole({ flat: archway(1.62, 2.32), at: [mid, -0.2, -0.95], deep: 4.9, flare: 0.05, frame: [0.16, 0.06] });
  shell.coat(box(rw + 0.62, y1 + 2, 8, 0.02).at(x2 + t * 0.2, -1, -3).uneven(0.05, 0.4, seed + 3), other);
  shell.coat(reach(mid - t * 0.1, 1.5, -0.95, 1.15, 1.35, seed + 11, 0.7), { color: own.dress.foot, wear: 0.15 });
  // Who sleeps: every leaf drawn to. Who lives: all is open and hangs out.
  for (let k = 0; k < n; k++) {
    const y = level(k), a = lw > 3.1;
    if (k) { shell.window({ at: [x1 - t * (a ? 0.72 : 0), y + 0.82, z1], w: 0.68, h: 0.92, top: k % 2 ? 'arch' : 'lintel', leaves: true, shut: true, stones: k === 1, pot: 2 }); if (a) shell.window({ at: [x1 + t * 0.85, y + 1.05, z1], w: 0.42, h: 0.6, leaves: true, shut: true, pot: 2 }); }
    if (k && k < n - 1) { shell.window({ at: [x2, y + (k % 2 ? 0.8 : 0.9), z2], w: k % 2 ? 1.05 : 0.8, h: 0.98, top: k % 2 ? 'lintel' : 'arch', open: k % 2 ? own.dress.cloth[1] : 0xe0a85a, leaves: true, box: k % 2 ? 0.2 : 0.65, color: HUE.wood }); }
    // The doors that look at each other over the void.
    if (k && k < n - 1) for (const [x, yaw, color] of [[in1, (t * Math.PI) / 2, own.dress.door], [in2, (-t * Math.PI) / 2, HUE.wood]] as const) shell.door({ at: [x, y, -2.6], yaw, w: 0.76, h: 1.78, color, top: 'lintel', ajar: x === in2 && own.alive ? 0.7 : 0 });
    if (k > 1) shell.window({ at: [in1, y + 0.6, -1.05], yaw: (t * Math.PI) / 2, w: 0.8, h: 0.95, top: 'arch', color: own.dress.door, stones: k === n - 2 });
  }
  shell.door({ at: [x1 - t * 0.1, 0.02, z1], w: 0.88, h: 1.92, stones: true }).door({ at: [x2 + t * 0.12, 0.02, z2], w: 0.86, h: 1.86, top: 'lintel', color: HUE.wood });
  shell.window({ at: [x1 + t * (lw / 2 - 0.5), 1.15, z1], w: 0.34, h: 0.46, top: 'arch' });
  const wide = gap + 0.8;
  for (let k = 0; k < n; k++) { shell.window({ at: [x1 + t * (k % 2 ? 0.4 : -0.3), level(k) + 1.15, back], yaw: Math.PI, w: 0.48, h: 0.62, top: k % 2 ? 'arch' : 'lintel', pot: 2 }); if (k < n - 1) shell.window({ at: [x2, level(k) + 1.1, back], yaw: Math.PI, w: 0.62, h: 0.8, top: 'lintel', color: HUE.wood }); }
  shell.raise([
    { w: lw, h: y1, d: z1 - back, at: [x1, 0, (z1 + back) / 2], round: 0.36, batter: 0.16, parapet: [0.4, 0.28], worn: 1 },
    { w: rw, h: bridge, d: z2 - back, at: [x2, 0, (z2 + back) / 2], round: 0.3, batter: 0.12 },
    { w: wide, h: level(1), d: 4.4, at: [mid, 0, -0.95 - 2.2], round: 0.12, batter: 0.02 },
  ], { more: [box(wide, 0.52, 0.26, 0.1).at(mid, level(1) - 0.05, -1.08), prism(slant, -0.62, 0.62, 0.14).at(x1 - t * 0.35, y1 - 0.35, -2.6, -Math.PI / 2)], cut: [box(0.86, 0.85, 1.2, 0.06).at(x1 - t * 0.35, y1 + 0.42, -1.9), ellipsoid(0.5, 0.2, 0.5).at(mid + t * gap * 0.2, level(1) + 0.52, -1.1)] });
  // The scoop that takes the wind down to who sleeps.
  b.at([x1 - t * 0.35, y1 + 0.42, -2.12], 0, () => { for (let k = 0; k < 4; k++) b.at([0, 0.08 + k * 0.2, 0], 0, () => b.box(0.84, 0.03, 0.17, { ...own.wood, ghost: true }), 0.5); });
  // --- The room over the void: planks from both sides, one roof.
  const cw = gap + rw * 0.72, cx = in1 + t * (cw / 2 - 0.05), cz = -0.5, ch = 2.02;
  b.at([cx, bridge + 0.1, cz], 0, () => {
    cabin(b, own, { w: cw, h: ch, d: 2.75, colors: own.alive ? [0x9a6b43, 0x8b5c39, own.dress.door, 0xb98a58, 0xd9c49a] : [HUE.grey, 0x9b8a72, 0x8b7a62], window: { x: -t * cw * 0.2, y: 0.72, w: 1.25, h: 0.86, open: true } });
    b.at([t * cw * 0.27, 0.95, 0.03], 0, () => { b.tube(Array.from({ length: 17 }, (_, k) => [0.27 * Math.cos((k / 16) * 6.284), 0.27 * Math.sin((k / 16) * 6.284) + 0.2, 0.02] as P3), 0.05, 6, { color: own.dress.door, kind: 'wood' }); b.at([0, 0.2, 0.012], 0, () => b.lathe([[0.27, 0], [0, 0.004]], 16, { color: HUE.glass, kind: 'glass', glow: own.alive ? 0.5 : 0 }), Math.PI / 2); });
    b.at([0, ch + 0.62, -1.45], 0, () => roofing(b, cw + 0.42, { run: 1.95, drop: 0.62, sag: 0.09, color: own.dress.roof === HUE.copper || own.dress.roof === 0x5a9c86 ? HUE.tile : own.dress.roof, tile: 0.34, step: 0.52 }));
    b.at([0, ch + 0.62, -1.45], Math.PI, () => sheeting(b, cw + 0.4, 1.7, 0.6, 0x8d7468));
    for (const s of [-1, 1]) b.at([s * (cw / 2), ch, -1.4], Math.PI / 2, () => b.slab([[-1.4, 0], [1.4, 0], [0, 0.6]], 0.05, { color: tinted(b, 0x8b5c39, 0.1), kind: 'wood', wear: 0.3 }));
  });
  // Two trunks carry it from wall to wall, four braces.
  for (const z of [cz - 0.25, cz - 2.4]) { b.tube([[in1 - t * 0.2, bridge - 0.08, z], [mid, bridge - 0.13, z], [in2 + t * 0.4, bridge - 0.08, z]], 0.13, 10, { color: HUE.dark, kind: 'wood', wear: 0.15 }); for (const [x, s] of [[in1, t], [in2, -t]] as const) bar(b, [x - s * 0.04, bridge - 1.0, z], [x + s * 0.8, bridge - 0.16, z], 0.12, 0.12, own.wood); }
  // --- The stair they share.
  for (let k = 1; k < n - 1; k++) { const up = k % 2 ? 1 : -1, a = up > 0 ? in2 - t * 0.55 : in1 + t * 0.55, c = up > 0 ? in1 + t * 0.7 : in2 - t * 0.7; flight(b, [a, level(k) + 0.03, -2.65 - 0.55 * ((k + 1) % 2)], [c, level(k + 1), -2.65 - 0.55 * ((k + 1) % 2)], 0.66, own.wood, 1); if (k < n - 2) b.at([(c + (up > 0 ? in1 : in2)) / 2, level(k + 1) - 0.02, -2.8], 0, () => { planks(b, 0.86, 1.3, own.dress.wood, 0.2, 0.05); for (const z of [-0.5, 0.5]) { const s = up > 0 ? t : -t; bar(b, [-s * 0.4, -0.65, z], [s * 0.35, -0.08, z], 0.09, 0.09, own.wood); } }); }
  // --- The bed of the two of them.
  const line = bridge - 0.5, low = Math.max(level(1) + 0.75, line - 1.55), bz = -0.62, u = own.alive ? 0.06 : -0.3, bx = mid + t * gap * u;
  b.tube([[in1 - t * 0.05, line + 0.12, bz], [bx, line - 0.06, bz], [in2 + t * 0.05, line + 0.14, bz]], 0.016, 6, { color: HUE.iron, kind: 'metal' });
  for (const x of [in1 + t * 0.03, in2 - t * 0.03]) b.at([x, line + 0.13, bz], 0, () => b.at([0, 0, 0], Math.PI / 2, () => b.lathe([[0, -0.03], [0.1, -0.03], [0.07, 0], [0.1, 0.03], [0, 0.03]], 12, { color: HUE.oxide, kind: 'copper' }), Math.PI / 2));
  b.at([bx, 0, bz], (t * Math.PI) / 2, () => {
    b.at([0, line - 0.06, 0], 0, () => b.lathe([[0, -0.028], [0.1, -0.028], [0.065, 0], [0.1, 0.028], [0, 0.028]], 14, { color: HUE.chevron, kind: 'metal', wear: 0.15 }), 0, Math.PI / 2);
    for (const x of [-0.36, 0.36]) for (const z of [-0.62, 0.62]) rope(b, [x, low + 0.32, z], [0, line - 0.2, 0], 0, 0.012);
    b.at([0, low, 0], 0, () => earthBed(b, 0.74, 1.3, 0.3, own.alive ? [own.dress.cloth[0], HUE.ivory, own.dress.cloth[0], 0x5f7fa0] : null, 0.34));
  });
  // --- Twice each thing: at the foot of the two doors, on the line between them.
  own.lived(b, () => {
    b.at([x1 - t * 0.85, 0, 0.12], 0.3, () => boots(b, 0x6a4128, 1)); b.at([x2 - t * 0.62, 0, -0.26], -0.2, () => boots(b, 0x46548c, 0.8));
    own.extra(b, 0.2, () => hung(b, [in1 + t * 0.02, level(1) + 1.72, -1.5], [in2 - t * 0.02, level(1) + 1.6, -1.5], 0.16, [[0.2, () => shirt(b, 0.4, own.dress.cloth[0], HUE.linen)], [0.42, () => sock(b, 0.32, HUE.chevron, own.dress.door)], [0.52, () => sock(b, 0.32, HUE.chevron, own.dress.door)], [0.78, () => shirt(b, 0.4, 0x5f7fa0, HUE.linen)]]));
    own.extra(b, 0.3, () => b.at([mid - t * gap * 0.3, level(1) + 0.02, -1.6], 0, () => { pot(b, 0.2, 0.3, HUE.tile, 'flower'); }));
    // On the roof of who lives by day, a shade; on the other's, nothing moves.
    own.extra(b, 0.35, () => b.at([x2 + t * rw * 0.2, bridge, -4.0], 0.4, () => parasol(b, 0.95, own.dress.cloth[0], own.dress.cloth[1], 2.9)));
    own.extra(b, 0.25, () => { for (const [x, z, r, plant] of [[0.32, -0.75, 0.2, 'agave'], [0.36, -1.3, 0.15, 'flower']] as const) b.at([x2 + t * rw * x, bridge - 0.02, z], 0, () => pot(b, r, r * 1.5, tinted(b, HUE.tile, 0.1), plant)); });
    own.extra(b, 0.5, () => { const y = level(1) + 0.78; bar(b, [x1 - t * 0.72 - 0.0, y - 0.18, z1 + 0.05], [x1 - t * 0.72, y - 0.1, z1 + 0.55], 0.05, 0.05, own.wood); b.at([x1 - t * 0.72, y - 0.12, z1 + 0.42], 0, () => cushion(b, 0.5, 0.34, 0.1, own.dress.cloth[0])); });
  }, () => { b.at([mid, 0, -0.9], 0, () => drift(b, 1.7, 0.4, 1.1)); b.at([x1 + t * 0.4, 0, z1], 0, () => drift(b, 2.0, 0.32, 0.7)); });
  // Who sleeps has put a quilt to air, and pigeon-holes near the top for the noise of others.
  own.lived(b, () => own.extra(b, 0.4, () => b.at([x1 - t * (lw > 3.1 ? 0.72 : 0), level(n - 1) + 0.8, z1 + 0.13], 0, () => rug(b, 0.62, 0.95, [own.dress.cloth[0], HUE.ivory, 0x5f7fa0, HUE.ivory], HUE.chevron, { folds: 0.03 }))));
  // --- Water: a leaf on the highest, its pipe, the trough both drink from.
  const px = x1 - t * (lw / 2 - 0.35), foot = z1 + 0.18;
  b.at([px, y1 - 0.35, -0.95], 0, () => { b.tube([[0, 0, 0], [0.02, 0.8, 0], [0, 1.45, 0.05]], 0.055, 8, { color: HUE.oxide, kind: 'copper' }); b.at([0, 1.5, 0.12], 0, () => dish(b, 1.05, { color: own.alive ? 0x5fa893 : 0x8c8a72, tilt: 0.5 })); });
  pipe(b, [[px, y1 + 0.75, -0.88], [px, y1 + 0.25, -0.4], [px, y1 - 0.2, foot], [px + t * 0.02, 1.0, foot], [px + t * 0.02, 0.62, foot + 0.12]], 0.06);
  b.at([px + t * 0.02, 1.25, foot + 0.05], 0, () => valve(b, 0.15, 0.1, 5));
  b.at([px + t * 0.12, 0, foot + 0.35], 0, () => { b.lathe([[0.02, 0.03], [0.24, 0.03], [0.3, 0.38], [0.33, 0.4], [0.33, 0.45], [0.28, 0.45], [0.26, 0.38], [0, 0.38]], 18, { color: 0x8a5a3a, kind: 'wood', wear: 0.2 }); if (own.alive) b.at([0, 0.385, 0], 0, () => b.lathe([[0.265, 0], [0, 0.004]], 14, { color: 0x4f9fa0, kind: 'water' })); });
  b.at([x2, bridge - 0.3, z2], 0, () => stubs(b, rw * 0.8, 3, 0.34));
  b.at([x1, y1 - 0.62, z1], 0, () => stubs(b, lw * 0.82, 4, 0.34));
  b.at([mid, 2.02, -1.35], 0, () => lantern(b, 0.05, 0.95, own.alive ? 1 : 0, 6));
  vine(b, own, [[in2 + t * 0.12, 0, z2 + 0.14], [in2 + t * 0.1, 1.4, z2 + 0.12], [in2 - t * 0.1, 2.5, -0.9], [mid + t * 0.4, 2.98, -0.98], [mid - t * 0.5, 3.0, -0.98]], 0.45, 0.4);
}

/**
 * One trunk of clay for the water and the ladder, and on it, as buds, the rooms: each has come with its own, by cart, and has
 * been let into the trunk. One socket is empty; its beams are ready. Below, somebody has just come with a room to put there.
 */
function trunk(b: Builder, own: Own): void {
  const { width: w, floors: n, seed } = own.design, t = b.random() < 0.5 ? -1 : 1, shell = new Shell(b, own), cx = -t * w * 0.05, R = 1.22, cz = -2.35, top = level(n) + 1.5, more: Shape[] = [], face = cz + R;
  // The trunk swells where it takes the ground, and leans as trunks do.
  more.push(cylinder(R, top + 0.6, 0.2).at(cx, -0.6, cz).uneven(0.06, 1.1, seed + 5, 2), box(4.0, 2.7, 3.5, 0.5).at(cx + t * 0.15, -0.2, -2.45), cylinder(R + 0.26, 0.3, 0.12).at(cx, top - 0.2, cz));
  interface Room { k: number; side: number; kind: 'clay' | 'wood' | 'brick' | 'tin' | 'none'; w: number; dy: number }
  const span = (s: number) => (s === t ? w / 2 + Math.abs(cx) : w / 2 - Math.abs(cx)) - 0.12, order: Room[] = [];
  const plan: [Room['kind'], number, number][] = [['clay', 1, 0.25], ['wood', -1, -0.4], ['none', 1, 0.3], ['brick', -1, -0.1], ['tin', 1, -0.1], ['clay', -1, 0.35], ['clay', 1, 0.15], ['wood', -1, 0.3]];
  for (let i = 0; i < 2 * (n - 1); i++) { const [kind, side, dy] = plan[i], long = span(side * t); order.push({ k: 1 + Math.floor(i / 2), side: side * t, kind, dy: dy + (i % 2 ? 0.45 : 0), w: long - [0, 0.75, 0.35, 0.05, 0.6, 0.95, 0.9, 0.4][i] }); }
  const bodies = [], held = R - 0.35;
  for (const [i, { k, side, kind, w: long, dy }] of order.entries()) {
    const y = level(k) + dy, wide = long - held, x = cx + side * (held + wide / 2), z = -0.62 - 0.22 * (i % 3), d = 2.9, coat = coatOf(own, i + 1), win = x + side * 0.28;
    if (kind === 'clay') {
      bodies.push({ w: wide, h: 1.98, d, at: [x, y, z - d / 2] as P3, round: 0.42, batter: 0 });
      more.push(ellipsoid(wide * 0.42, 0.36, d * 0.4).at(x, y + 0.1, z - d / 2), box(wide * 0.9, 0.24, 0.3, 0.1).at(x, y + 1.86, z - 0.2));
      shell.coat(box(wide + 0.3, 2.9, d + 0.6, 0.3).at(x + side * 0.22, y - 0.6, z - d / 2 + 0.1).uneven(0.08, 0.4, seed + i), coat);
      shell.window({ at: [win, y + 0.78, z], w: 0.82, h: 0.9, top: 'arch', leaves: true, open: i % 4 === 0 ? 0xefe2c2 : undefined, box: 0.25, stones: true, color: i ? HUE.wood : own.dress.door });
      if (wide > 2.3) shell.window({ at: [x - side * wide * 0.28, y + 1.1, z], w: 0.4, top: 'round', frame: true });
    } else if (kind === 'brick') {
      bodies.push({ w: wide, h: 1.96, d, at: [x, y, z - d / 2] as P3, round: 0.12, batter: 0 });
      more.push(box(wide + 0.12, 0.2, d + 0.12, 0.05).at(x, y - 0.12, z - d / 2));
      shell.coat(box(wide + 0.4, 2.5, d + 0.4, 0.02).at(x + side * 0.15, y - 0.4, z - d / 2), { color: own.alive ? 0xb4663f : 0xa88a70, kind: 'brick', wear: 0.1 });
      shell.window({ at: [win - side * 0.1, y + 0.7, z], w: 0.74, h: 1.0, top: 'lintel', leaves: true, pot: 0.2, color: 0x5d7f5c });
    }
    const beam = (zz: number) => { b.tube([[cx + side * (R - 0.4), y - 0.1, zz], [cx + side * (long - 0.05), y - 0.12, zz], [cx + side * (long + 0.12), y - 0.1, zz]], 0.105, 9, { color: tinted(b, HUE.dark, 0.12), kind: 'wood', wear: 0.2 }); if (i < 2 || order[i - 2].kind === 'none') bar(b, [cx + side * (R - 0.14), y - 1.45 - 0.2 * (i % 2), zz], [cx + side * (R + wide * 0.62), y - 0.16, zz], 0.15, 0.16, own.wood); };
    shell.then(() => {
      beam(z - 0.25); if (kind !== 'clay') beam(z - 2.35);
      if (kind === 'wood' || kind === 'tin') b.at([x, y, z], 0, () => {
        const colors = kind === 'tin' ? [0x8f9a94, 0xa39a92, 0xa5503f] : own.alive ? [0x9a6b43, 0xb98a58, own.dress.door, 0x8b5c39, 0xd9c49a] : [HUE.grey, 0x9b8a72, 0x8b7a62];
        cabin(b, own, { w: wide, h: 2.0, d: 2.7, colors: own.alive ? colors : colors.map((c) => bleached(c, 0.4)), window: { x: side * 0.2, y: 0.74, w: 0.95, h: 0.8, open: i % 3 === 1 ? 0xe0a85a : undefined, shut: i % 3 === 0 } });
        b.at([0, 2.42, -2.75], 0, () => sheeting(b, wide + 0.4, 3.2, 0.42, own.alive ? (kind === 'tin' ? 0x5fa893 : 0xa5503f) : 0x9a8f86));
        for (const s of [-1, 1]) b.at([s * (wide / 2), 2.0, -1.35], (s * Math.PI) / 2, () => b.slab(s > 0 ? [[-1.35, 0], [1.35, 0], [1.35, 0.4]] : [[-1.35, 0], [1.35, 0], [-1.35, 0.4]], 0.05, { color: tinted(b, colors[0], 0.1), kind: 'wood', wear: 0.3 }));
        own.extra(b, 0.3, () => b.at([side * 0.2, 0.62, 0.2], 0, () => (i % 2 ? pot(b, 0.12, 0.17, HUE.tile, 'flower') : pot(b, 0.12, 0.17, HUE.tile, 'agave'))));
      });
      if (kind === 'none') b.at([x, y, z], 0, () => {
        // The socket: a floor, four posts, a rope to say that it is kept.
        b.at([0, 0.0, -1.3], 0, () => planks(b, wide - 0.1, 2.5, HUE.wood, 0.21, 0.05));
        for (const s of [-1, 1]) bar(b, [s * (wide / 2 - 0.1), 0, -0.1], [s * (wide / 2 - 0.1) + 0.02, s === side ? 1.0 : 2.0, -0.1], 0.1, 0.1, own.wood);
        rope(b, [-(wide / 2 - 0.1), side < 0 ? 0.92 : 0.98, -0.1], [wide / 2 - 0.1, side > 0 ? 0.92 : 0.98, -0.1], 0.16, 0.02);
        own.lived(b, () => { b.at([0, 0.66, -0.06], 0, () => towel(b, 0.3, 0.3, own.dress.cloth[0], HUE.ivory)); own.extra(b, 0.4, () => b.at([-side * wide * 0.2, 0.05, -0.9], 0, () => pot(b, 0.2, 0.3, HUE.tile, 'agave'))); own.extra(b, 0.55, () => b.at([side * wide * 0.2, 0.05, -1.0], 0.3, () => stool(b, 0.4, 0.17))); }, () => b.at([0, 0.02, -0.8], 0, () => drift(b, wide * 0.7, 0.14, 0.9)));
      });
      // A tap of the trunk to each: one key.
      if (kind !== 'none') { const vx = cx + side * 0.62, vz = cz + Math.sqrt(R * R - 0.62 * 0.62) + 0.09; b.tube([[vx, y - 0.5, vz], [vx + side * 0.25, y - 0.5, vz], [cx + side * (R + 0.15), y - 0.42, z - 0.3], [cx + side * (R + 0.3), y - 0.05, z - 0.3]], 0.042, 8, { color: HUE.water, kind: 'metal', wear: 0.2 }); b.at([vx, y - 0.5, vz], 0, () => valve(b, 0.13, 0.1, 5)); }
    });
    // Its door gives on the ladder.
    const door = cx + side * 0.02; 
  }
  // The rising main on the trunk, the ladder beside it, small lights of the trunk itself.
  shell.door({ at: [cx + t * 0.35, 0.02, -0.7], w: 0.92, h: 1.92, stones: true });
  shell.window({ at: [cx - t * 1.05, 1.1, -0.7], w: 0.5, h: 0.62, top: 'arch', leaves: true, pot: 0.3 });
  for (let k = 2; k < n; k++) shell.window({ at: [cx, level(k) + 1.15, face], w: 0.4, h: 0.6, top: 'arch', sill: false });
  shell.window({ at: [cx, level(n) + 0.55, face], w: 0.7, h: 0.8, top: 'arch', open: own.dress.cloth[0] });
  shell.hole({ flat: rect(1.1, 0.7, 0, 0.35, 0.1), at: [cx - t * 0.9, 0, -4.3], deep: 0.2 });
  shell.raise(bodies, { more: [...more, box(w - 0.1, 1.5, 0.34, 0.14).at(0, -0.1, -4.35)] });
  for (let k = 1; k < n; k++) { const x = cx + (k % 2 ? 0.42 : -0.42) * t; ladder(b, [x, k === 1 ? 2.5 : level(k) + 0.0, face + (k === 1 ? 0.45 : 0.42)], [x, level(k + 1) + 0.3, face + 0.12], { past: 0.3, w: 0.4 }); }
  for (let k = 2; k <= n; k++) b.at([cx, level(k) + 0.02, face + 0.18], 0, () => { planks(b, 1.7, 0.62, own.dress.wood, 0.2, 0.05); for (const s of [-1, 1]) bar(b, [s * 0.7, -0.5, -0.3], [s * 0.7, -0.06, 0.24], 0.08, 0.08, own.wood); });
  // The crown: a leaf of copper as wide as the trunk is, and what grows round it.
  b.at([cx, top - 0.05, cz], 0, () => { b.tube([[0, -0.2, 0], [0.04, 0.7, 0], [0, 2.05, 0.05]], 0.1, 9, { color: HUE.oxide, kind: 'copper' }); b.at([0, 2.12, 0.25], t * 0.35, () => dish(b, 1.65, { color: own.alive ? 0x5fa893 : 0x8c8a72, tilt: 0.42, ribs: 11 })); });
  for (let k = 0; k < own.some(5, 2); k++) b.apart(() => { const a = [-0.9, 0.7, 0.1, -0.35, 1.2][k], r = 0.85; b.at([cx + Math.sin(a) * r, top + 0.12, cz + Math.cos(a) * r], 0, () => { pot(b, 0.17, 0.24, HUE.tile, 'none'); b.at([0, 0.2, 0], 0, () => (own.alive ? sunflower(b, [1.1, 0.85, 0.6, 1.3, 0.7][k], 0.25, -0.3, 0.16) : stalk(b, 0.7, 0.25, 0.1))); }); });
  // --- On the ground: the one who has just come.
  own.lived(b, () => own.extra(b, 0.3, () => b.at([cx + t * (w * 0.33), 0, 0.15], -t * 0.5, () => handcart(b, () => { b.at([0, 0.02, 0], 0, () => pot(b, 0.24, 0.32, HUE.tile, 'agave')); b.at([-0.3, 0.02, 0.05], 0.2, () => crate(b, 0.36, 0.3, 0.3)); for (let k = 0; k < 3; k++) bar(b, [0.24 + 0.05 * k, 0.1, -0.5], [0.3 + 0.05 * k, 0.5, 0.75], 0.03, 0.18, { color: tinted(b, 0x5f7fa0, 0.1), kind: 'wood', wear: 0.3 }); }), 0, 0, 1.25)), () => b.at([cx, 0, -0.55], 0, () => drift(b, 3.4, 0.5, 1.1)));
  own.lived(b, () => { b.at([cx - t * (w * 0.32), 0, -1.6], 0, () => vat(b, 0.42, 0.95)); own.extra(b, 0.2, () => { b.at([cx - t * (w * 0.3) + 0.75, 0, -1.3], 0, () => pot(b, 0.24, 0.36, HUE.tile, 'agave')); b.at([cx - t * (w * 0.3), 0, -0.55], 0.4, () => stool(b, 0.4, 0.18)); }); });
  b.at([cx + t * 0.98, 2.2, -0.68], 0, () => { bar(b, [0, 0, -0.1], [0, 0.04, 0.34], 0.06, 0.07, own.wood); b.at([0, 0, 0.28], 0, () => lantern(b, 0.08, 0.8, own.alive ? 1 : 0, 6)); });
  // The washing goes from one bud to the other, under the empty one.
  own.lived(b, () => own.extra(b, 0.45, () => { const s = t, y = level(1) - 0.35, x0 = cx + s * (R + 0.75), xe = cx + s * (span(t) - 0.2); hung(b, [x0, y, -0.9], [xe, y - 0.05, -0.9], 0.12, [[0.3, () => shirt(b, 0.34, own.dress.cloth[0], HUE.linen)], [0.62, () => sock(b, 0.3, HUE.chevron, own.dress.door)], [0.76, () => sock(b, 0.3, HUE.chevron, own.dress.door)]]); }));
}
/** Boards cut by the same hand on different days. */
function slats(b: Builder, long: number, h: number, color: number): void {
  const n = Math.max(2, Math.round(long / 0.21));
  for (let k = 0; k < n; k++) { const x = ((k + 0.5) / n - 0.5) * long, w = 0.075, neck = 0.032; b.at([x, 0, 0], b.between(-0.05, 0.05), () => b.slab([[-w, 0], [w, 0], [w, h * 0.3], [neck, h * 0.42], [w * 0.85, h * 0.6], [neck, h * 0.78], [w, h * 0.88], [w, h], [-w, h], [-w, h * 0.88], [-neck, h * 0.78], [-w * 0.85, h * 0.6], [-neck, h * 0.42], [-w, h * 0.3]], 0.03, { color: tinted(b, color, 0.1), kind: 'wood', wear: 0.35, bevel: 0.008, ghost: true })); }
}
/** A few canes, what climbs them. */
function trellis(b: Builder, [x, y, z]: P3, k: number): void {
  for (let i = 0; i < 3; i++) b.tube([[x - 0.05, y, z - 0.35 - i * 0.4], [x - 0.02, y + 1.1 + 0.15 * ((i + k) % 2), z - 0.4 - i * 0.38]], 0.016, 5, { color: 0xa98a5a, kind: 'wood', ghost: true });
  foliage(b, [{ at: [x - 0.03, y + 0.55, z - 0.45], r: 0.2 }, { at: [x - 0.03, y + 0.85, z - 0.75], r: 0.24 }, { at: [x - 0.03, y + 0.5, z - 1.05], r: 0.2 }], { leaf: 0.13, thick: 1.1, flower: 0.12, tints: [0xd2452c, 0xe0503a] });
}

export const TYPE: Typology = {
  name: 'Immeuble collectif', floors: [3, 5], width: [7.6, 11], deep: 7, matters: ['adobe', 'lime', 'brick'], dresses: ['petals', 'belt', 'under', 'gardens', 'cliff'],
  plans: ['L’escalier de géant', 'Les deux d’en face', 'Le tronc commun'],
  draw(b, own) { [giant, facing, trunk][own.plan](b, own); },
};
