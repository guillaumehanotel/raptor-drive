// The ways of a town as one draws them: a few points each, bent by the town into a street. This keeps them tied:
// a way that ends on another ends ON its curve, and two ways that cross get a point where they do.
import { lib } from './map.mjs';
import { r1 } from './site.mjs';
const { bend } = lib;
const GROUNDED = new Set(['road', 'street', 'lane', 'ramp', 'stair']);

export class Net {
  ways = [];
  #curves = new Map();
  /** half: m from its middle to its edge. `more`: age, about, end, straight… */
  way(id, name, kind, who, half, points, more = {}) {
    if (this.ways.some((w) => w.id === id)) throw new Error(`Deux chemins s’appellent ${id}`);
    const way = { id, name, kind, who, half, points: points.map((p) => p.map(r1)), ...more };
    this.ways.push(way);
    return way;
  }
  get(id) { const way = this.ways.find((w) => w.id === id); if (!way) throw new Error(`Chemin inconnu : ${id}`); return way; }
  flat(way) { return GROUNDED.has(way.kind) && way.points.every((p) => p.length < 3); }
  /** The way as the town bends it: x, z, and which of its drawn points comes before. */
  curve(way) {
    const key = way.id + '|' + way.points.length + '|' + way.points.flat().join(',');
    let line = this.#curves.get(key);
    if (!line) { line = this.flat(way) && !way.straight ? bend(way.points.map((p, k) => [p[0], p[1], k]), 5) : way.points.map((p, k) => [p[0], p[1], k]); this.#curves.set(key, line); }
    return line;
  }
  lengthOf(id) { const line = this.curve(this.get(id)); let s = 0; for (let k = 1; k < line.length; k++) s += Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]); return s; }
  /** A place on a way: at a share of its length (0..1), or at so many metres when over 1. */
  at(id, where) {
    const line = this.curve(this.get(id)), total = this.lengthOf(id), goal = where <= 1 ? where * total : Math.min(total, where);
    let s = 0;
    for (let k = 1; k < line.length; k++) { const step = Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]); if (s + step >= goal) { const t = (goal - s) / (step || 1); return [r1(line[k - 1][0] + (line[k][0] - line[k - 1][0]) * t), r1(line[k - 1][1] + (line[k][1] - line[k - 1][1]) * t)]; } s += step; }
    return line[line.length - 1].slice(0, 2).map(r1);
  }
  /** The place of a way the closest to a point, the heading of the way there, and how far it is. */
  near(id, x, z) {
    const line = this.curve(this.get(id));
    let best = { gap: Infinity };
    for (let k = 0; k + 1 < line.length; k++) { const a = line[k], b = line[k + 1], bx = b[0] - a[0], bz = b[1] - a[1], l = Math.hypot(bx, bz) || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * bx + (z - a[1]) * bz) / (l * l))), gap = Math.hypot(x - a[0] - t * bx, z - a[1] - t * bz); if (gap < best.gap) best = { gap, point: [r1(a[0] + t * bx), r1(a[1] + t * bz)], dir: [bx / l, bz / l], k: Math.floor(a[2] + 1e-6) }; }
    return best;
  }
  /** The way that passes the closest to a point, among those on the ground. */
  closest(x, z, skip) {
    let best = null;
    for (const way of this.ways) { if (way === skip || !this.flat(way)) continue; const near = this.near(way.id, x, z); if (!best || near.gap < best.gap) best = { ...near, way }; }
    return best;
  }
  /**
   * Ties the drawing: the ends that stop a few metres short of a way are brought onto it, and where two ways cross
   * without a point, one is given to both. Returns how many of each.
   */
  knot(snap = 7) {
    let snapped = 0, crossed = 0;
    for (const way of this.ways) {
      if (!this.flat(way)) continue;
      for (const end of [0, way.points.length - 1]) {
        const [x, z] = way.points[end], near = this.closest(x, z, way);
        if (near && near.gap > 0.05 && near.gap < snap) { way.points[end] = near.point; snapped++; }
      }
    }
    const flats = this.ways.filter((w) => this.flat(w));
    for (let i = 0; i < flats.length; i++) for (let j = i + 1; j < flats.length; j++) {
      const A = flats[i], B = flats[j], la = this.curve(A), lb = this.curve(B), found = [];
      const box = (l) => [Math.min(...l.map((p) => p[0])), Math.min(...l.map((p) => p[1])), Math.max(...l.map((p) => p[0])), Math.max(...l.map((p) => p[1]))], ba = A.box ??= box(la), bb = B.box ??= box(lb);
      if (ba[0] > bb[2] || bb[0] > ba[2] || ba[1] > bb[3] || bb[1] > ba[3]) continue;
      for (let a = 0; a + 1 < la.length; a++) for (let b = 0; b + 1 < lb.length; b++) {
        const p = la[a], r = [la[a + 1][0] - p[0], la[a + 1][1] - p[1]], q = lb[b], s = [lb[b + 1][0] - q[0], lb[b + 1][1] - q[1]], den = r[0] * s[1] - r[1] * s[0];
        if (Math.abs(den) < 1e-9) continue;
        const t = ((q[0] - p[0]) * s[1] - (q[1] - p[1]) * s[0]) / den, u = ((q[0] - p[0]) * r[1] - (q[1] - p[1]) * r[0]) / den;
        if (t < 0 || t >= 1 || u < 0 || u >= 1) continue;
        found.push({ x: r1(p[0] + t * r[0]), z: r1(p[1] + t * r[1]), ka: Math.floor(p[2] + 1e-6), kb: Math.floor(q[2] + 1e-6) });
      }
      // From the last drawn point backwards, so that the places found before stay good.
      for (const [way, key] of [[A, 'ka'], [B, 'kb']]) for (const hit of [...found].sort((m, n) => n[key] - m[key])) {
        if (way.points.some((p) => Math.hypot(p[0] - hit.x, p[1] - hit.z) < 2.5)) continue;
        way.points.splice(hit[key] + 1, 0, [hit.x, hit.z]); crossed++;
      }
      delete A.box; delete B.box;
    }
    for (const way of this.ways) delete way.box;
    return { snapped, crossed };
  }
}
