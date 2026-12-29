// FROM A DRAWING TO A TOWN. The hand gives the ways that matter, the quarters and what each is; this ties the ways,
// reads the blocks they leave, cuts them the way each quarter cuts, builds them the way each quarter builds, and
// hands back a plan the game reads.
import { lib, open } from './map.mjs';
import { subdivide, outlinesOf, rng, helpers } from './grow.mjs';
import { PATTERNS } from './patterns.mjs';
import { SITE, O, r1 } from './site.mjs';
const { inside } = lib, { middle, signed, perimeterOf } = helpers;

const BLVD = { kind: 'road', who: 'car', half: 5 }, RUE = { kind: 'street', who: 'car', half: 3.3 }, RUELLE = { kind: 'lane', who: 'car', half: 1.9 }, VENELLE = { kind: 'lane', who: 'foot', half: 1.15 }, SENTE = { kind: 'lane', who: 'foot', half: 0.9 };
export const WIDTHS = { BLVD, RUE, RUELLE, VENELLE, SENTE };
/** How a quarter cuts its land: `size` m² a block, the ways it opens by the size of what it cuts, how crooked. */
export const TISSUES = {
  none: { size: 0 },
  // The old town: lanes along the hill, steps up it, nothing straight, nothing wide.
  medina: { size: 1050, contour: true, terrace: 0.8, skew: 0.3, sag: 0.11, thin: 10, least: 11, share: 0.2, ways: [{ above: 7000, ...RUELLE }, { above: 0, ...VENELLE }] },
  // A market town: streets one drives, lanes behind, yards.
  bourg: { size: 2300, skew: 0.2, sag: 0.08, thin: 15, ways: [{ above: 11000, ...RUE }, { above: 4200, ...RUELLE }, { above: 0, ...VENELLE }] },
  // The Company drew it with a ruler: blocks alike, straight streets, service lanes.
  company: { size: 3400, skew: 0.05, sag: 0.015, thin: 22, ways: [{ above: 9000, ...RUE }, { above: 0, ...RUELLE }] },
  // Villas: a few lanes that follow the hill, large gardens.
  villas: { size: 2900, contour: true, terrace: 1.3, skew: 0.12, sag: 0.1, thin: 26, ways: [{ above: 0, ...RUELLE, half: 2.2 }] },
  // The Cuttings: the same strip again and again.
  rows: { size: 2500, skew: 0.02, sag: 0, thin: 20, ways: [{ above: 8000, ...RUE, half: 3 }, { above: 0, ...RUELLE }] },
  works: { size: 7500, skew: 0.12, sag: 0.04, thin: 30, ways: [{ above: 0, ...RUE }] },
  gardens: { size: 5200, contour: true, terrace: 1.6, skew: 0.15, sag: 0.1, thin: 26, ways: [{ above: 16000, ...RUELLE }, { above: 0, ...VENELLE, half: 1.4 }] },
  slum: { size: 620, skew: 0.4, sag: 0.14, thin: 8, least: 9, share: 0.2, ways: [{ above: 3000, ...VENELLE, half: 1.5 }, { above: 0, ...SENTE }] },
  buried: { size: 3600, skew: 0.25, sag: 0.1, thin: 18, ways: [{ above: 0, ...VENELLE, half: 1.6 }] },
  faubourg: { size: 4200, skew: 0.2, sag: 0.08, thin: 20, ways: [{ above: 9000, ...RUELLE, half: 2.4 }, { above: 0, ...VENELLE }] },
  yards: { size: 2600, skew: 0.3, sag: 0.1, thin: 18, ways: [{ above: 0, ...RUELLE }] },
};

/** A wall inside the streets of a block, open at one gate. */
function fenceLine(f) {
  const pts = f.points, n = pts.length, ring = [];
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
    let nx = -(b[1] - a[1]) / l1 - (c[1] - b[1]) / l2, nz = (b[0] - a[0]) / l1 + (c[0] - b[0]) / l2;
    const l = Math.hypot(nx, nz) || 1, off = (Math.max(a[2], b[2]) + f.inset) * Math.min(2.2, 2 / l);
    nx /= l; nz /= l;
    const p = [r1(b[0] + nx * off), r1(b[1] + nz * off)];
    if (!ring.length || Math.hypot(p[0] - ring[ring.length - 1][0], p[1] - ring[ring.length - 1][1]) > 3.5) ring.push(p);
  }
  if (ring.length < 4) return [];
  // The gate: in the middle of the longest side.
  let best = 0, long = 0;
  for (let i = 0; i < ring.length; i++) { const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - ring[i][0], b[1] - ring[i][1]); if (l > long) { long = l; best = i; } }
  const a = ring[best], b = ring[(best + 1) % ring.length], gate = Math.min(f.gate ?? 4, long * 0.6), t0 = 0.5 - gate / (2 * long), t1 = 0.5 + gate / (2 * long);
  const at = (t) => [r1(a[0] + (b[0] - a[0]) * t), r1(a[1] + (b[1] - a[1]) * t)], line = [at(t1)];
  for (let k = 1; k <= ring.length; k++) line.push(ring[(best + k) % ring.length]);
  line.push(at(t0));
  return [{ kind: f.kind, h: f.h, points: line }];
}

/**
 * def: id, name, about, radius, net (the ways drawn by hand), districts (id, name, points, tissue, pattern, lived,
 * sealed, floors, age… and the texts), marks ([{ at, pattern, whole }]: this block is that), buildings, spans, lifts,
 * pads, rows, gates, sights, fences, ages, levels, site.
 */
/** A building as the plan writes it: where it is, what it is, the height of its floor. */
const written = (b) => { const out = { kind: b.kind, x: r1(b.x), z: r1(b.z), w: r1(b.w), d: r1(b.d), h: r1(b.h), turn: Math.round(b.turn * 1000) / 1000, y: r1(b.y) }; for (const key of ['name', 'door', 'state', 'why', 'district', 'age', 'span']) if (b[key] !== undefined) out[key] = key === 'door' ? b.door.map(r1) : b[key]; return out; };

export function assemble(def) {
  const tied = def.net.knot();
  const strip = ({ grown, yard, district, box, ...rest }) => rest;
  const plan = {
    version: 1, id: def.id, name: def.name, about: def.about, x: O[0], z: O[1], radius: def.radius ?? 1650, seed: 191, site: def.site ?? SITE, ages: def.ages, levels: def.levels ?? [],
    districts: def.districts.map(({ lived, sealed, floors, why, rule, ...d }) => ({ ...d, pattern: typeof d.pattern === 'function' ? 'mixed' : d.pattern })),
    pads: def.pads ?? [], ways: def.net.ways.map(strip), spans: def.spans ?? [], lifts: def.lifts ?? [], rows: def.rows ?? [], buildings: [...(def.buildings ?? [])], gates: def.gates, sights: def.sights ?? [], fences: [...(def.fences ?? [])], plots: [...(def.plots ?? [])],
    ...(def.asks ? { asks: def.asks } : {}),
  };
  // The land before the sand: what the Storm buried is measured against it.
  const now = new lib.Land(plan.site, plan.x, plan.z), lands = new Map(), landAt = (age) => { if (!lands.has(age)) lands.set(age, new lib.Land(plan.site, plan.x, plan.z, age)); return lands.get(age); };
  const { world, city } = open(plan), ground = (x, z) => world.height(x, z), byId = new Map(def.districts.map((d) => [d.id, d])), marks = def.marks ?? [];
  const markOf = (pts) => marks.find((m) => inside(pts, m.at[0], m.at[1]));
  const rules = (id, block) => { const mark = markOf(block.pts); if (mark?.whole) return TISSUES.none; const d = byId.get(id); return d ? { ...TISSUES[d.tissue ?? 'none'], ...(d.rule ?? {}), age: d.age } : TISSUES.none; };
  const { ways, leaves } = subdivide(outlinesOf(city), rules, ground, city.nodes.map((n) => [n.x, n.z]), 191, def.districts, plan.buildings.filter((b) => Math.max(b.w, b.d) > 12).map((b) => ({ x: b.x, z: b.z, r: Math.hypot(b.w, b.d) / 2 })));
  plan.ways.push(...ways.map(strip));
  // The piers of what is built in the air: every so many metres, moved along where a way passes.
  for (const arch of def.arches ?? []) {
    const line = arch.points ?? plan.spans.find((s) => s.id === arch.span).points, at = [0];
    for (let k = 1; k < line.length; k++) at.push(at[k - 1] + Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]));
    const spot = (s) => { let k = 0; while (k < at.length - 2 && at[k + 1] < s) k++; const t = (s - at[k]) / (at[k + 1] - at[k] || 1), a = line[k], b = line[k + 1]; return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, y: a[2] + (b[2] - a[2]) * t, turn: Math.atan2(b[0] - a[0], b[1] - a[1]) }; };
    const clear = ({ x, z }) => plan.ways.every((way) => { if (way.points.some((p) => p.length > 2 && Math.abs(p[2] - ground(p[0], p[1])) > 4)) return true; const pts = way.straight ? way.points : way.points; for (let k = 0; k + 1 < pts.length; k++) { const a = pts[k], b = pts[k + 1], ex = b[0] - a[0], ez = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1))); if (Math.hypot(x - a[0] - t * ex, z - a[1] - t * ez) < (way.half ?? 1.6) + 3.4) return false; } return true; });
    for (let s = arch.every / 2; s < at[at.length - 1] - 2; s += arch.every) {
      let put = null;
      for (const shift of [0, 3, -3, 6, -6, 9, -9]) { const p = spot(Math.max(1, Math.min(at[at.length - 1] - 1, s + shift))); if (clear(p)) { put = p; break; } }
      if (!put) continue;
      const foot = ground(put.x, put.z), tall = put.y - 1.6 - foot;
      if (tall < 2.5) continue;
      plan.buildings.push({ kind: 'pier', name: arch.name, x: r1(put.x), z: r1(put.z), w: arch.w, d: arch.d, h: r1(arch.ruin ? tall * (0.55 + 0.4 * rng(Math.round(put.x * 7 + put.z))()) : tall), turn: r1(put.turn * 100) / 100, y: r1(foot), state: 'sealed', why: 'Pile', age: 3 });
    }
  }
  // A building put down by hand away from any street is reached through its yard: its door is the gate on the nearest way.
  for (const b of plan.buildings) {
    if (b.door || b.state === 'sealed' || b.state === 'ruin' || b.kind === 'pier') continue;
    const fx = Math.sin(b.turn), fz = Math.cos(b.turn), front = [b.x + fx * (b.d / 2), b.z + fz * (b.d / 2)];
    let best = null;
    for (const way of plan.ways) { if (way.who === 'pete' || way.points.some((p) => p.length > 2)) continue; for (let k = 0; k + 1 < way.points.length; k++) { const p = way.points[k], q = way.points[k + 1], ex = q[0] - p[0], ez = q[1] - p[1], t = Math.max(0, Math.min(1, ((front[0] - p[0]) * ex + (front[1] - p[1]) * ez) / (ex * ex + ez * ez || 1))), x = p[0] + t * ex, z = p[1] + t * ez, gap = Math.hypot(front[0] - x, front[1] - z); if ((!best || gap < best.gap) && Math.abs(ground(x, z) - ground(b.x, b.z)) < 3) best = { gap, x, z, half: way.half ?? 1.6 }; } }
    if (best && best.gap > 9 && best.gap < 70) { const l = best.gap, off = best.half + 0.8; b.door = [r1(best.x + ((front[0] - best.x) / l) * off), r1(best.z + ((front[1] - best.z) / l) * off)]; }
  }
  // The rows are built now, along the ways as they are: what the blocks then put up keeps clear of them.
  if (plan.rows.length) { const rowed = open(plan).city; plan.buildings.push(...rowed.buildings.filter((b) => b.row).map(written)); plan.rows = []; }
  const hand = plan.buildings.slice();
  let extra = 0;
  for (const leaf of leaves) {
    const d = byId.get(leaf.district), mark = markOf(leaf.pts);
    if (!d && !mark) continue;
    const pts = leaf.pts, area = Math.abs(signed(pts)), thin = (4 * area) / perimeterOf(pts), [mx, mz] = middle(pts), rand = rng(191 + Math.round(mx * 3) * 17 + Math.round(mz * 5)), reach = Math.sqrt(area) * 1.5 + 30;
    const c = { pts, area, thin, rand, ground, mx, mz, placed: hand.filter((b) => Math.hypot(b.x - mx, b.z - mz) < reach + Math.max(b.w, b.d)), ways: [], inner: [], fences: [], plots: [] };
    const name = mark?.pattern ?? (typeof d.pattern === 'function' ? d.pattern(c, leaf) : d.pattern) ?? 'none';
    leaf.pattern = name;
    if (!PATTERNS[name]) throw new Error(`Patron inconnu : ${name}`);
    const who = d ?? { id: undefined, lived: 0.3 }, built = PATTERNS[name](c, who);
    for (const b of built) if (who.age && !b.age) b.age = who.age;
    // Under the dunes: a house the sand has reached stands on the old ground, and only what tops the dune shows.
    if (who.sand) for (let k = built.length - 1; k >= 0; k--) {
      const b = built[k], old = landAt(who.sand).at(b.x, b.z), deep = now.at(b.x, b.z) - old;
      if (deep > b.h + 1.5) { built.splice(k, 1); continue; }
      if (deep > 1.1) { b.kind = 'buried'; b.y = r1(old); b.state = deep > b.h - 1.2 ? 'ruin' : 'sealed'; b.why = 'Ensablée par la Tempête'; delete b.door; }
    }
    plan.buildings.push(...built);
    for (const w of c.ways) plan.ways.push({ id: `y${extra++}`, ...strip(w), age: who.age });
    for (const f of c.fences) plan.fences.push(...fenceLine(f));
    plan.plots.push(...c.plots.map((p) => p.filter((_, k) => k % 3 === 0)));
  }
  // Every house is written with the height of its street: the town is then the same wherever it is read, and each lot is level.
  const settled = open(plan).city;
  plan.buildings = settled.buildings.map(written);
  return { plan, leaves, tied };
}
