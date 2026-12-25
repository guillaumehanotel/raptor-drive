// Geometry shared by build-pete.mjs and build-pete-walking.mjs: the source has no skeleton, only pieces to sort.
import { Vector3 } from 'three';

/**
 * Connected parts of a primitive, vertices at the same place counted as joined (UV seams split them).
 * Each part lists its triangles (offsets in the index array) and its distinct vertices in the world frame.
 */
export function parts(prim, world) {
  const pos = prim.getAttribute('POSITION'), idx = prim.getIndices().getArray();
  const n = pos.getCount(), parent = Int32Array.from({ length: n }, (_, i) => i);
  const find = i => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  const seen = new Map(), p = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    pos.getElement(i, p);
    const k = p.map(v => v.toFixed(4)).join();
    if (seen.has(k)) parent[find(i)] = find(seen.get(k)); else seen.set(k, i);
  }
  for (let t = 0; t < idx.length; t += 3) {
    parent[find(idx[t + 1])] = find(idx[t]);
    parent[find(idx[t + 2])] = find(idx[t]);
  }
  const groups = new Map();
  for (let t = 0; t < idx.length; t += 3) {
    const r = find(idx[t]);
    let g = groups.get(r);
    if (!g) groups.set(r, g = { triangles: [], ids: new Set() });
    g.triangles.push(t);
    for (let k = 0; k < 3; k++) g.ids.add(idx[t + k]);
  }
  return [...groups.values()].map(g => ({
    triangles: g.triangles,
    points: [...g.ids].map(i => new Vector3().fromArray(pos.getElement(i, p)).applyMatrix4(world)),
  })).sort((a, b) => b.triangles.length - a.triangles.length);
}

export const mean = points => points.reduce((s, p) => s.add(p), new Vector3()).divideScalar(points.length);

/** Longest axis of a point cloud (power iteration on its covariance) and the spread along and across it. */
export function longAxis(points) {
  const c = mean(points), m = [0, 0, 0, 0, 0, 0], d = new Vector3();
  for (const p of points) {
    d.subVectors(p, c);
    m[0] += d.x * d.x; m[1] += d.x * d.y; m[2] += d.x * d.z; m[3] += d.y * d.y; m[4] += d.y * d.z; m[5] += d.z * d.z;
  }
  const axis = new Vector3(1, 1, 1).normalize();
  for (let i = 0; i < 100; i++) {
    axis.set(m[0] * axis.x + m[1] * axis.y + m[2] * axis.z, m[1] * axis.x + m[3] * axis.y + m[4] * axis.z, m[2] * axis.x + m[4] * axis.y + m[5] * axis.z).normalize();
  }
  let along = 0, across = 0;
  for (const p of points) {
    d.subVectors(p, c);
    const a = d.dot(axis);
    along = Math.max(along, Math.abs(a));
    across = Math.max(across, d.addScaledVector(axis, -a).length());
  }
  return { centre: c, axis, along, across };
}

/** Centre of the circle that best fits the points seen from above (least squares, x and z only). */
export function circleCentre(points) {
  const c = mean(points);
  let uu = 0, uv = 0, vv = 0, bu = 0, bv = 0;
  for (const p of points) {
    const u = p.x - c.x, v = p.z - c.z, r2 = u * u + v * v;
    uu += u * u; uv += u * v; vv += v * v; bu += u * r2 / 2; bv += v * r2 / 2;
  }
  const det = uu * vv - uv * uv;
  return new Vector3(c.x + (bu * vv - bv * uv) / det, c.y, c.z + (bv * uu - bu * uv) / det);
}
