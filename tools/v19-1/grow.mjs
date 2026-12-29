// HOW A TOWN FILLS IN. The hand draws the ways that matter and says what each quarter is; this cuts what they leave
// between them into blocks, the way a town does it over the years (a lane through the longest plot, never quite
// straight, never quite facing the last one), then builds each block as its quarter builds: round a yard, behind a
// garden wall, in rows, under one roof.
import { lib } from './map.mjs';
import { r1 } from './site.mjs';
const { areaOf, inside, bend } = lib;

export const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const signed = (pts) => { let s = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) s += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]; return s / 2; };
const perimeterOf = (pts) => { let s = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) s += Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]); return s; };
const middle = (pts) => { let x = 0, z = 0, w = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const l = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]); x += (pts[i][0] + pts[j][0]) / 2 * l; z += (pts[i][1] + pts[j][1]) / 2 * l; w += l; } return [x / w, z / w]; };
/** Interior on the left of each side: the outline turned the right way, each point keeping the width of the street that leaves it. */
const leftward = (pts) => { if (signed(pts) > 0) return pts; const r = [...pts].reverse(); return r.map((p, k) => [p[0], p[1], r[(k + 1) % r.length][2], r[(k + 1) % r.length][3]]); };

/** The blocks of a town as outlines: x, z, half the width of the street along the side that starts there, and the way it is. */
export function outlinesOf(city) {
  return city.blocks.map((block) => {
    const pts = [];
    for (const side of block.sides) { const edge = city.edges[side.edge], n = edge.line.length, half = edge.way?.half ?? 1.6; for (let k = 0; k < n - 1; k++) { const p = edge.line[side.way > 0 ? k : n - 1 - k]; pts.push([p[0], p[1], half, edge.way?.id]); } }
    return { pts: leftward(pts), district: block.district, id: block.id };
  });
}

/** The quarter a block is in: the one most of its outline says, read a few metres inside it (a long bent block has its middle outside itself). */
export function districtOf(pts, districts) {
  const votes = new Map(), n = pts.length, step = Math.max(1, Math.floor(n / 28));
  for (let i = 0; i < n; i += step) {
    const a = pts[i], b = pts[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (a[0] + b[0]) / 2 - ((b[1] - a[1]) / l) * 7, z = (a[1] + b[1]) / 2 + ((b[0] - a[0]) / l) * 7;
    const d = districts.find((d) => inside(d.points, x, z))?.id;
    if (d) votes.set(d, (votes.get(d) ?? 0) + 1);
  }
  let best, most = 0;
  for (const [d, v] of votes) if (v > most) { most = v; best = d; }
  return best;
}

/** Long axis of an outline: unit vector, and its extents along and across. */
function axisOf(pts) {
  const [cx, cz] = middle(pts);
  let xx = 0, xz = 0, zz = 0;
  for (const p of pts) { const dx = p[0] - cx, dz = p[1] - cz; xx += dx * dx; xz += dx * dz; zz += dz * dz; }
  const a = 0.5 * Math.atan2(2 * xz, xx - zz), ux = Math.cos(a), uz = Math.sin(a);
  let lo = Infinity, hi = -Infinity, lo2 = Infinity, hi2 = -Infinity;
  for (const p of pts) { const t = (p[0] - cx) * ux + (p[1] - cz) * uz, v = -(p[0] - cx) * uz + (p[1] - cz) * ux; lo = Math.min(lo, t); hi = Math.max(hi, t); lo2 = Math.min(lo2, v); hi2 = Math.max(hi2, v); }
  return { cx, cz, ux, uz, lo, hi, long: hi - lo, wide: hi2 - lo2 };
}

/** Cuts an outline by the line through a point: the two sides, and where the cut lands. Null when the point is not inside. */
function cutBy(pts, px, pz, dx, dz) {
  const hits = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], ex = b[0] - a[0], ez = b[1] - a[1], den = dx * ez - dz * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((a[0] - px) * ez - (a[1] - pz) * ex) / den, u = ((a[0] - px) * dz - (a[1] - pz) * dx) / den;
    if (u >= 0 && u < 1) hits.push({ t, i, x: a[0] + u * ex, z: a[1] + u * ez });
  }
  hits.sort((m, n) => m.t - n.t);
  const k = hits.findIndex((h) => h.t > 0);
  if (k <= 0 || k % 2 === 0) return null;
  return [hits[k - 1], hits[k]];
}

/** The two outlines a cut leaves: `line` goes from the first landing to the second, and carries the width of the new way. */
function halves(pts, a, b, line, half, id) {
  const n = pts.length, one = [[a.x, a.z, pts[a.i][2], pts[a.i][3]]], two = [[b.x, b.z, pts[b.i][2], pts[b.i][3]]];
  for (let i = (a.i + 1) % n; ; i = (i + 1) % n) { one.push(pts[i]); if (i === b.i) break; }
  for (let k = line.length - 1; k > 0; k--) one.push([line[k][0], line[k][1], half, id]);
  for (let i = (b.i + 1) % n; ; i = (i + 1) % n) { two.push(pts[i]); if (i === a.i) break; }
  for (let k = 0; k < line.length - 1; k++) two.push([line[k][0], line[k][1], half, id]);
  return [one, two];
}

/**
 * Cuts the blocks of a town until each is of the size its quarter builds on. `rules(district)` says how; `ground(x, z)`
 * is the land. Returns the ways it drew and the blocks left, as outlines.
 */
export function subdivide(outlines, rules, ground, knots, seed = 191, districts = null, avoid = []) {
  /** Whether a line passes through what was put down by hand: a street is not cut through a monument. */
  const through = (line, half) => avoid.some((o) => { for (let k = 0; k + 1 < line.length; k++) { const p = line[k], q = line[k + 1], ex = q[0] - p[0], ez = q[1] - p[1], t = Math.max(0, Math.min(1, ((o.x - p[0]) * ex + (o.z - p[1]) * ez) / (ex * ex + ez * ez || 1))); if (Math.hypot(o.x - p[0] - t * ex, o.z - p[1] - t * ez) < o.r + half + 1.5) return true; } return false; });
  const ways = [], leaves = [], cell = 12, hash = new Map(), key = (x, z) => Math.floor(x / cell) * 65536 + Math.floor(z / cell);
  const note = (x, z) => { const k = key(x, z); if (!hash.has(k)) hash.set(k, []); hash.get(k).push([x, z]); };
  const closest = (x, z) => { let best = Infinity; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of hash.get(key(x + i * cell, z + j * cell)) ?? []) best = Math.min(best, Math.hypot(p[0] - x, p[1] - z)); return best; };
  for (const p of knots) note(p[0], p[1]);
  let count = 0;
  const work = outlines.map((o) => ({ ...o, depth: 0 }));
  /** How steep it is decides what it is: a street one drives, a ramp one walks, a flight of steps. */
  const graded = (line, way) => {
    let grade = 0;
    for (let k = 1; k < line.length; k++) { const l = Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]), parts = Math.max(1, Math.ceil(l / 5)); for (let n = 0; n < parts; n++) { const t0 = n / parts, t1 = (n + 1) / parts, at = (t) => ground(line[k - 1][0] + (line[k][0] - line[k - 1][0]) * t, line[k - 1][1] + (line[k][1] - line[k - 1][1]) * t); grade = Math.max(grade, Math.abs(at(t1) - at(t0)) / (l / parts)); } }
    // Too steep even for steps: a ledge is no place for a lane. The block stays whole.
    if (grade > 1.3) return null;
    return grade > 0.2 ? { kind: 'stair', who: 'foot', half: Math.min(way.half, 1.5) } : grade > 0.115 && way.who === 'car' ? { kind: 'ramp', who: 'foot', half: Math.min(way.half, 1.7) } : way;
  };
  const span = (pts, ax, az) => { let lo = Infinity, hi = -Infinity; for (const p of pts) { const t = p[0] * ax + p[1] * az; lo = Math.min(lo, t); hi = Math.max(hi, t); } return [lo, hi]; };
  /** Cuts a list of outlines by the line at `off` along (nx, nz), running along (dx, dz): a street of a quarter drawn with a ruler. */
  const rule1 = (polys, off, dx, dz, nx, nz, way, district, age) => {
    const next = [];
    for (const poly of polys) {
      const [plo, phi] = span(poly, nx, nz);
      if (off < plo + 9 || off > phi - 9) { next.push(poly); continue; }
      const [tlo, thi] = span(poly, dx, dz);
      let pivot = null, run = 0, best = 0;
      for (let t = tlo; t <= thi; t += 2.5) { const x = off * nx + t * dx, z = off * nz + t * dz; if (inside(poly, x, z)) { run += 1; if (run > best) { best = run; pivot = [off * nx + (t - run * 1.25) * dx, off * nz + (t - run * 1.25) * dz]; } } else run = 0; }
      const hit = pivot && inside(poly, pivot[0], pivot[1]) ? cutBy(poly, pivot[0], pivot[1], dx, dz) : null;
      if (!hit || hit[0].i === hit[1].i || Math.hypot(hit[1].x - hit[0].x, hit[1].z - hit[0].z) < 12 || closest(hit[0].x, hit[0].z) < 5 || closest(hit[1].x, hit[1].z) < 5 || through([[hit[0].x, hit[0].z], [hit[1].x, hit[1].z]], way.half)) { next.push(poly); continue; }
      const [a, b] = hit, drawn = [[r1(a.x), r1(a.z)], [r1(b.x), r1(b.z)]], laid = graded(drawn, way);
      if (!laid) { next.push(poly); continue; }
      const id = `g${count++}`;
      ways.push({ id, kind: laid.kind, who: laid.who, half: laid.half, points: drawn, straight: true, age, grown: true, district });
      note(a.x, a.z); note(b.x, b.z);
      next.push(...halves(poly, a, b, drawn, way.half, id).map(leftward));
    }
    return next;
  };
  while (work.length) {
    const block = work.pop();
    if (districts) block.district = districtOf(block.pts, districts);
    const rule = rules(block.district, block), pts = block.pts, area = Math.abs(signed(pts));
    if (rule.grid && !block.ruled) {
      // A quarter drawn with a ruler: streets side by side, then lanes across each strip, set off from one strip to the next.
      const g = rule.grid, a = typeof g.heading === 'number' ? g.heading : Math.atan2(axisOf(pts).uz, axisOf(pts).ux), dx = Math.cos(a), dz = Math.sin(a), nx = -dz, nz = dx;
      let polys = [pts];
      const [lo, hi] = span(pts, nx, nz), strips = Math.max(1, Math.round((hi - lo) / g.across));
      for (let k = 1; k < strips; k++) polys = rule1(polys, lo + (k * (hi - lo)) / strips, dx, dz, nx, nz, g.street, block.district, rule.age);
      const out = [];
      polys.forEach((poly, n) => {
        const [tlo, thi] = span(poly, dx, dz), cells = Math.max(1, Math.round((thi - tlo) / g.along));
        let list = [poly];
        for (let m = 1; m < cells; m++) list = rule1(list, tlo + ((m + (g.stagger && n % 2 ? 0.5 : 0)) * (thi - tlo)) / cells, nx, nz, -dx, -dz, g.lane, block.district, rule.age);
        out.push(...list);
      });
      for (const poly of out) work.push({ pts: poly, district: block.district, depth: block.depth + 1, ruled: true });
      continue;
    }
    const [mx, mz] = middle(pts), rand = rng(seed + Math.round(mx * 7) * 31 + Math.round(mz * 13) + block.depth * 101);
    const size = rule.size * (0.72 + 0.56 * rand());
    if (!rule.size || area < size || block.depth > 9) { leaves.push(block); continue; }
    const axis = axisOf(pts), gx = (ground(mx + 6, mz) - ground(mx - 6, mz)) / 12, gz = (ground(mx, mz + 6) - ground(mx, mz - 6)) / 12, steep = Math.hypot(gx, gz);
    let done = false;
    for (let attempt = 0; attempt < 9 && !done; attempt++) {
      // Across the long side, somewhere near its middle, and a little askew. On a slope: along the hill when the block
      // goes far up it, straight up it otherwise.
      let dx = -axis.uz, dz = axis.ux, along = false;
      if (rule.contour && steep > 0.045) {
        const up = [gx / steep, gz / steep], far = Math.abs(axis.ux * up[0] + axis.uz * up[1]) * axis.long + Math.abs(-axis.uz * up[0] + axis.ux * up[1]) * axis.wide, flat = Math.abs(axis.ux * -up[1] + axis.uz * up[0]) * axis.long + Math.abs(axis.uz * up[1] + axis.ux * up[0]) * axis.wide;
        along = far > 0.75 * flat * (rule.terrace ?? 1);
        [dx, dz] = along ? [-up[1], up[0]] : up;
      }
      const skew = (rand() - 0.5) * 2 * (rule.skew ?? 0.2) * (attempt < 5 ? 1 : 2), c = Math.cos(skew), s = Math.sin(skew);
      [dx, dz] = [dx * c - dz * s, dx * s + dz * c];
      const sloped = rule.contour && steep > 0.045, share = 0.5 + (rand() - 0.5) * (0.22 + 0.06 * attempt), slide = (rand() - 0.5) * (0.3 + 0.05 * attempt) * Math.min(axis.long, axis.wide);
      const px = sloped ? mx - dz * slide : axis.cx + (axis.lo + share * axis.long) * axis.ux, pz = sloped ? mz + dx * slide : axis.cz + (axis.lo + share * axis.long) * axis.uz;
      if (!inside(pts, px, pz)) continue;
      const hit = cutBy(pts, px, pz, dx, dz);
      if (!hit) continue;
      const [a, b] = hit, length = Math.hypot(b.x - a.x, b.z - a.z);
      if (a.i === b.i || length < (rule.least ?? 14)) continue;
      const kindOf = rule.ways.find((w) => area >= w.above) ?? rule.ways[rule.ways.length - 1];
      const clear = Math.max(7, 2.4 * kindOf.half + 3);
      if (closest(a.x, a.z) < clear || closest(b.x, b.z) < clear) continue;
      // A little bend, so that no lane shows its far end; on a slope the bend is the one that keeps the lane level.
      let mid = [(a.x + b.x) / 2, (a.z + b.z) / 2];
      if (along) { const want = (ground(a.x, a.z) + ground(b.x, b.z)) / 2; for (let n = 0; n < 6; n++) { const off = (want - ground(mid[0], mid[1])) / Math.max(0.03, steep); mid = [mid[0] + Math.max(-4, Math.min(4, off)) * gx / steep, mid[1] + Math.max(-4, Math.min(4, off)) * gz / steep]; } }
      else { const sag = (rand() - 0.5) * 2 * (rule.sag ?? 0.07) * length; mid = [mid[0] - dz * sag, mid[1] + dx * sag]; }
      if (!inside(pts, mid[0], mid[1])) continue;
      const drawn = [[r1(a.x), r1(a.z)], [r1(mid[0]), r1(mid[1])], [r1(b.x), r1(b.z)]], line = bend(drawn, 5);
      if (line.some((p, k) => k > 0 && k < line.length - 1 && !inside(pts, p[0], p[1]))) continue;
      const way = graded(line, kindOf);
      if (!way || through(line, way.half)) continue;
      const [one, two] = halves(pts, a, b, line, way.half, `g${count}`), a1 = Math.abs(signed(one)), a2 = Math.abs(signed(two));
      if (Math.min(a1, a2) < (rule.share ?? 0.24) * area || Math.min((4 * a1) / perimeterOf(one), (4 * a2) / perimeterOf(two)) < (rule.thin ?? 13)) continue;
      const id = `g${count++}`;
      ways.push({ id, kind: way.kind, who: way.who, half: way.half, points: drawn, age: rule.age, grown: true, district: block.district });
      note(a.x, a.z); note(b.x, b.z);
      work.push({ pts: leftward(one), district: block.district, depth: block.depth + 1, ruled: block.ruled }, { pts: leftward(two), district: block.district, depth: block.depth + 1, ruled: block.ruled });
      done = true;
    }
    if (!done) leaves.push(block);
  }
  return { ways, leaves };
}

// ───────────────────────────── building a block ─────────────────────────────

const corners = (b, grow = 0) => { const fx = Math.sin(b.turn), fz = Math.cos(b.turn), rx = fz, rz = -fx, w = b.w / 2 + grow, d = b.d / 2 + grow; return [[b.x + rx * w + fx * d, b.z + rz * w + fz * d], [b.x - rx * w + fx * d, b.z - rz * w + fz * d], [b.x - rx * w - fx * d, b.z - rz * w - fz * d], [b.x + rx * w - fx * d, b.z + rz * w - fz * d]]; };
/** Two footprints overlap (separating axes), with a little slack so that party walls may touch. */
export function overlap(a, b, slack = -0.25) {
  if (Math.hypot(a.x - b.x, a.z - b.z) > Math.hypot(a.w, a.d) / 2 + Math.hypot(b.w, b.d) / 2) return false;
  const ca = corners(a, slack), cb = corners(b, slack);
  for (const [c, turn] of [[ca, a.turn], [cb, b.turn]]) for (const [ax, az] of [[Math.sin(turn), Math.cos(turn)], [Math.cos(turn), -Math.sin(turn)]]) {
    let lo1 = Infinity, hi1 = -Infinity, lo2 = Infinity, hi2 = -Infinity;
    for (const p of ca) { const t = p[0] * ax + p[1] * az; lo1 = Math.min(lo1, t); hi1 = Math.max(hi1, t); }
    for (const p of cb) { const t = p[0] * ax + p[1] * az; lo2 = Math.min(lo2, t); hi2 = Math.max(hi2, t); }
    if (hi1 < lo2 || hi2 < lo1) return false;
    void c;
  }
  return true;
}
/** m from a point to the edge of the streets round a block: negative when it stands on one of them. */
function margin(pts, x, z) {
  let best = Infinity;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], ex = b[0] - a[0], ez = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1))); best = Math.min(best, Math.hypot(x - a[0] - t * ex, z - a[1] - t * ez) - a[2]); }
  return best;
}
/** A footprint stands wholly in its block, off its streets by `keep`, and clear of the others. */
function fits(pts, b, placed, keep = 0.4, inner = []) {
  for (const c of [...corners(b), [b.x, b.z]]) { if (!inside(pts, c[0], c[1]) || margin(pts, c[0], c[1]) < keep) return false; }
  for (const lane of inner) { const [ax, az, bx, bz, half] = lane, ex = bx - ax, ez = bz - az; for (const c of [...corners(b), [b.x, b.z]]) { const t = Math.max(0, Math.min(1, ((c[0] - ax) * ex + (c[1] - az) * ez) / (ex * ex + ez * ez || 1))); if (Math.hypot(c[0] - ax - t * ex, c[1] - az - t * ez) < half + 0.3) return false; } }
  return !placed.some((o) => overlap(b, o));
}
/** A place along a closed outline, at so many metres from its first point. */
function walker(pts) {
  const at = [0];
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; at.push(at[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const total = at[pts.length];
  return { total, point(s) { s = ((s % total) + total) % total; let i = 0; while (i < pts.length - 1 && at[i + 1] < s) i++; const a = pts[i], b = pts[(i + 1) % pts.length], t = (s - at[i]) / (at[i + 1] - at[i] || 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2], i]; } };
}

/**
 * Houses along the streets of a block, front to the street, wall to wall. `o`: front [min, max], depth [min, max],
 * floors [min, max], kinds (weighted list), pave (m from the edge of the street to the front), gaps (share of plots left
 * open), only (a test on the side: which streets get houses), from/to (m along the outline).
 */
export function perimeter(pts, o, rand, ground, placed, inner = []) {
  const walk = walker(pts), out = [], pave = o.pave ?? 0.8;
  let s = o.from ?? rand() * 6;
  const end = (o.to ?? walk.total) + (o.from === undefined ? s : 0);
  while (s < end - 3) {
    const front = o.front[0] + (o.front[1] - o.front[0]) * rand(), A = walk.point(s), B = walk.point(s + front), M = walk.point(s + front / 2);
    const tx = B[0] - A[0], tz = B[1] - A[1], l = Math.hypot(tx, tz);
    if (l < 0.72 * front || (o.only && !o.only(M))) { s += Math.max(2.5, front * 0.5); continue; }
    if (rand() < (o.gaps ?? 0.05)) { s += front; continue; }
    const nx = -tz / l, nz = tx / l, half = Math.max(A[2], B[2], M[2]), floors = o.floors[0] + Math.floor(rand() * (o.floors[1] - o.floors[0] + 1)), kind = o.kinds[Math.floor(rand() * o.kinds.length)];
    let placedOne = null;
    for (const shrink of [1, 0.78, 0.6]) {
      const depth = (o.depth[0] + (o.depth[1] - o.depth[0]) * rand()) * shrink, off = half + pave + depth / 2, mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2;
      const b = { kind, x: r1(mx + nx * off), z: r1(mz + nz * off), w: r1(l - (o.slit ?? 0.2)), d: r1(depth), h: r1(floors * 3.1 + 0.8), turn: Math.round(Math.atan2(-nx, -nz) * 1000) / 1000 };
      if (depth >= (o.least ?? 4.5) && fits(pts, b, [...placed, ...out], Math.min(0.3, pave * 0.5), inner)) { b.door = [r1(mx + nx * (half + pave)), r1(mz + nz * (half + pave))]; Object.defineProperty(b, 'half', { value: half, enumerable: false }); placedOne = b; break; }
    }
    if (placedOne) { out.push(placedOne); s += front; } else s += 3;
  }
  return out;
}

/** One footprint somewhere in a block: tried at its middle, then round it, at a few headings. Null when the block is too small. */
export function place(pts, b, rand, placed, opts = {}, inner = []) {
  const [mx, mz] = opts.at ?? middle(pts), axis = axisOf(pts), base = opts.turn ?? Math.atan2(axis.ux, axis.uz) + Math.PI / 2;
  for (let n = 0; n < (opts.tries ?? 40); n++) {
    const r = n === 0 ? 0 : (opts.spread ?? 0.35) * Math.sqrt(Math.abs(signed(pts))) * Math.sqrt(rand()), a = rand() * Math.PI * 2;
    const c = { ...b, x: r1(mx + Math.cos(a) * r), z: r1(mz + Math.sin(a) * r), turn: Math.round((base + (opts.quarter ? Math.floor(rand() * 4) * Math.PI / 2 : 0) + (rand() - 0.5) * (opts.loose ?? 0.1)) * 1000) / 1000 };
    if (fits(pts, c, placed, opts.keep ?? 1.5, inner)) {
      // It is reached through its yard: its door is the gate on the nearest street.
      let best = Infinity;
      for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], ex = q[0] - p[0], ez = q[1] - p[1], l = Math.hypot(ex, ez) || 1, t = Math.max(0, Math.min(1, ((c.x - p[0]) * ex + (c.z - p[1]) * ez) / (l * l))), x = p[0] + t * ex, z = p[1] + t * ez, gap = Math.hypot(c.x - x, c.z - z) - p[2]; if (gap < best) { best = gap; c.door = [r1(x - (ez / l) * (p[2] + 0.6)), r1(z + (ex / l) * (p[2] + 0.6))]; } }
      return c;
    }
  }
  return null;
}

export const helpers = { middle, signed, axisOf, perimeterOf, walker, margin, fits, corners, leftward, cutBy };
