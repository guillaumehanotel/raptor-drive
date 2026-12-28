import { MeshoptSimplifier, type SimplifierFlags } from 'meshoptimizer/simplifier';
import type { Bounds, Shape } from './sdf';

/** Whoever draws clay may do it at once: the simplifier is there when this module is. */
await MeshoptSimplifier.ready;

/** What `skin` gives: the surface of a shape. One number per point except where told. */
export interface Skin {
  /** x, y, z. */
  position: Float32Array;
  normal: Float32Array;
  /** 1 = in the open, 0 = shut in: the shape itself hides the sky from it, within half a metre. */
  cavity: Float32Array;
  /** 1 on a sharp ridge, 0 where it is flat or hollow. */
  edge: Float32Array;
  /** Rank of the zone it belongs to, 0 = none. Two zones never share a point. */
  zone: Uint8Array;
  index: Uint32Array;
}
export interface Cast {
  /** m, side of the cubes it is felt with. What is thinner than two of them vanishes. */
  cell?: number;
  /** m, how far the light surface may lie from the true one. */
  error?: number;
  /** How much the light counts next to the shape: 1 for a wall one stands at, less for a stone among a hundred. */
  care?: number;
  /** Never more triangles than this, whatever the error. */
  most?: number;
  /** Zones to tell apart, by a clean line: a point is in the first one that holds it. */
  zones?: Shape[];
  /** What stands around: it hides the sky, and is not drawn. The ground, for one. */
  among?: Shape;
  /** Lighter and lighter models of the same shape, each for so much error: after the first one. */
  coarser?: number[];
  /** Nothing is kept under this height: the bottom of what stands on the ground. */
  floor?: number;
  /** Only this box is looked at, and the surface is open where it leaves it: the back of a cliff costs nothing. */
  within?: Bounds;
  /** What happened, for the tests. */
  told?: { cells: number; dense: number; felt: number; ms: Record<string, number> };
}

const N = 8, S = N + 1, REACH = 0.62;
/** Outward, how far one looks for what hides the sky, and how much each look counts. */
const TAPS = [0.045, 0.12, 0.28, 0.6], SHARES = [0.2, 0.26, 0.28, 0.26];
/** m that a normal turned by one counts for, among the errors. */
const CARE = 1;
/** m, how far from an edge its wear shows. */
const WORN = 0.055;

/** A list of numbers that grows. */
class Floats { data = new Float32Array(1 << 16); size = 0; push3(a: number, b: number, c: number): void { if (this.size + 3 > this.data.length) { const next = new Float32Array(this.data.length * 2); next.set(this.data); this.data = next; } const { data, size } = this; data[size] = a; data[size + 1] = b; data[size + 2] = c; this.size = size + 3; } get list(): Float32Array { return this.data.subarray(0, this.size); } }
class Ints { data = new Uint32Array(1 << 16); size = 0; push(a: number): void { if (this.size === this.data.length) { const next = new Uint32Array(this.data.length * 2); next.set(this.data); this.data = next; } this.data[this.size++] = a; } get list(): Uint32Array { return this.data.subarray(0, this.size); } }

const VALUES = new Float32Array(S * S * S), HALVES = new Float64Array(8);

interface Dense { position: Float32Array; normal: Float32Array; cavity: Float32Array; edge: Float32Array; index: Uint32Array }

/** Every cube the surface goes through gives one point, put back on it; four cubes around an edge that it crosses give two triangles. */
function dense(shape: Shape, cell: number, among: Shape | undefined, [x0, y0, z0, x1, y1, z1]: Bounds, told?: Cast['told']): Dense {
  const ox = x0 - cell * 1.37, oy = y0 - cell * 1.41, oz = z0 - cell * 1.33, side = N * cell;
  const nx = Math.ceil((x1 + cell - ox) / side), ny = Math.ceil((y1 + cell - oy) / side), nz = Math.ceil((z1 + cell - oz) / side);
  const slot = new Int32Array(nx * ny * nz).fill(-1), names: Int32Array[] = [], crossings = new Ints();
  const position = new Floats(), normal = new Floats(), light = new Floats(), eps = cell * 0.32;
  let felt = 0;

  const leaf = (i: number, j: number, k: number, near: Shape, wide: Shape) => {
    const bx = ox + i * side, by = oy + j * side, bz = oz + k * side, v = VALUES;
    let low = Infinity, high = -Infinity;
    // Eight halves of it first: where the surface cannot be, only the side matters.
    const q = side / 2, reach = q * 0.8661 * near.steep;
    for (let h = 0; h < 8; h++) { const e = near.d(bx + (h & 1 ? 1.5 : 0.5) * q, by + (h & 2 ? 1.5 : 0.5) * q, bz + (h & 4 ? 1.5 : 0.5) * q); HALVES[h] = Math.abs(e) > reach ? e : 0; }
    for (let turn = 0; turn < 2; turn++) for (let h = 0; h < 8; h++) {
      const e = HALVES[h], a0 = h & 1 ? 4 : 0, b0 = h & 2 ? 4 : 0, c0 = h & 4 ? 4 : 0;
      if (turn ? e !== 0 : e === 0) continue;
      if (e) { if (e < low) low = e; if (e > high) high = e; }
      for (let c = c0; c <= c0 + 4; c++) for (let b = b0; b <= b0 + 4; b++) {
        const n = (c * S + b) * S;
        if (e) { for (let a = a0; a <= a0 + 4; a++) v[n + a] = e; continue; }
        for (let a = a0; a <= a0 + 4; a++) {
          // The faces that two halves share are worked out once.
          if ((a === 4 && a0 && !HALVES[h ^ 1]) || (b === 4 && b0 && !HALVES[h ^ 2]) || (c === 4 && c0 && !HALVES[h ^ 4])) continue;
          const f = near.d(bx + a * cell, by + b * cell, bz + c * cell);
          v[n + a] = f; if (f < low) low = f; if (f > high) high = f; felt++;
        }
      }
    }
    if (low >= 0 || high < 0) return;
    const own = new Int32Array(N * N * N).fill(-1), rank = names.length;
    names.push(own);
    slot[(k * ny + j) * nx + i] = rank;
    for (let c = 0; c < N; c++) for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) {
      const n = (c * S + b) * S + a, v0 = v[n], v1 = v[n + 1], v2 = v[n + S], v3 = v[n + S + 1], v4 = v[n + S * S], v5 = v[n + S * S + 1], v6 = v[n + S * S + S], v7 = v[n + S * S + S + 1];
      const mask = (v0 < 0 ? 1 : 0) | (v1 < 0 ? 2 : 0) | (v2 < 0 ? 4 : 0) | (v3 < 0 ? 8 : 0) | (v4 < 0 ? 16 : 0) | (v5 < 0 ? 32 : 0) | (v6 < 0 ? 64 : 0) | (v7 < 0 ? 128 : 0);
      // Edges that start here: they are crossed or not, and which way.
      if ((v0 < 0) !== (v1 < 0)) crossings.push(((rank * N * N * N + (c * N + b) * N + a) * 3 + 0) * 2 + (v0 < 0 ? 1 : 0));
      if ((v0 < 0) !== (v2 < 0)) crossings.push(((rank * N * N * N + (c * N + b) * N + a) * 3 + 1) * 2 + (v0 < 0 ? 1 : 0));
      if ((v0 < 0) !== (v4 < 0)) crossings.push(((rank * N * N * N + (c * N + b) * N + a) * 3 + 2) * 2 + (v0 < 0 ? 1 : 0));
      if (mask === 0 || mask === 255) continue;
      let sx = 0, sy = 0, sz = 0, count = 0, t = 0;
      if ((v0 < 0) !== (v1 < 0)) { t = v0 / (v0 - v1); sx += t; count++; }
      if ((v2 < 0) !== (v3 < 0)) { t = v2 / (v2 - v3); sx += t; sy++; count++; }
      if ((v4 < 0) !== (v5 < 0)) { t = v4 / (v4 - v5); sx += t; sz++; count++; }
      if ((v6 < 0) !== (v7 < 0)) { t = v6 / (v6 - v7); sx += t; sy++; sz++; count++; }
      if ((v0 < 0) !== (v2 < 0)) { t = v0 / (v0 - v2); sy += t; count++; }
      if ((v1 < 0) !== (v3 < 0)) { t = v1 / (v1 - v3); sy += t; sx++; count++; }
      if ((v4 < 0) !== (v6 < 0)) { t = v4 / (v4 - v6); sy += t; sz++; count++; }
      if ((v5 < 0) !== (v7 < 0)) { t = v5 / (v5 - v7); sy += t; sx++; sz++; count++; }
      if ((v0 < 0) !== (v4 < 0)) { t = v0 / (v0 - v4); sz += t; count++; }
      if ((v1 < 0) !== (v5 < 0)) { t = v1 / (v1 - v5); sz += t; sx++; count++; }
      if ((v2 < 0) !== (v6 < 0)) { t = v2 / (v2 - v6); sz += t; sy++; count++; }
      if ((v3 < 0) !== (v7 < 0)) { t = v3 / (v3 - v7); sz += t; sx++; sy++; count++; }
      let x = bx + (a + sx / count) * cell, y = by + (b + sy / count) * cell, z = bz + (c + sz / count) * cell, gx = 0, gy = 0, gz = 0;
      // Back on the true surface, along the slope of the distance; the last slope is the normal.
      for (let turn = 0; turn < 2; turn++) {
        const p = near.d(x + eps, y - eps, z - eps), q = near.d(x - eps, y - eps, z + eps), r = near.d(x - eps, y + eps, z - eps), s = near.d(x + eps, y + eps, z + eps);
        gx = p - q - r + s; gy = r + s - p - q; gz = q + s - p - r;
        const long = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1, slope = Math.max(0.5, long / (4 * eps));
        gx /= long; gy /= long; gz /= long;
        if (turn) break;
        const e = (p + q + r + s) / 4 / slope, step = e > cell * 0.7 ? cell * 0.7 : e < -cell * 0.7 ? -cell * 0.7 : e;
        x -= gx * step; y -= gy * step; z -= gz * step;
      }
      own[(c * N + b) * N + a] = position.size / 3;
      position.push3(x, y, z);
      normal.push3(gx, gy, gz);
      let open = 1;
      for (let t = 0; t < TAPS.length; t++) { const h = TAPS[t], e = wide.d(x + gx * h, y + gy * h, z + gz * h); if (e < h) open -= SHARES[t] * (1 - Math.max(0, e) / h); }
      const inner = near.d(x - gx * WORN, y - gy * WORN, z - gz * WORN);
      light.push3(open, Math.min(1, Math.max(0, (1 + inner / WORN) * 1.6 - 0.12)), 0);
    }
  };
  // From the whole to the small: an empty cube is left at once, a full one too.
  const go = (i: number, j: number, k: number, size: number, near: Shape, wide: Shape) => {
    if (i >= nx || j >= ny || k >= nz) return;
    const half = (size * side) / 2, x = ox + i * side + half, y = oy + j * side + half, z = oz + k * side + half, r = half * 1.7321;
    const e = near.d(x, y, z);
    if (Math.abs(e) > r * near.steep) return;
    const own = near.focus(x, y, z, r + cell * 1.5), far = wide.focus(x, y, z, r + REACH);
    if (size === 1) { leaf(i, j, k, own, far); return; }
    const h = size / 2;
    for (let n = 0; n < 8; n++) go(i + (n & 1 ? h : 0), j + (n & 2 ? h : 0), k + (n & 4 ? h : 0), h, own, far);
  };
  go(0, 0, 0, 2 ** Math.ceil(Math.log2(Math.max(nx, ny, nz, 1))), shape, among ? new Least(shape, among) : shape);

  const p = position.list, index = new Ints(), places = new Int32Array(names.length * 3);
  for (let n = 0; n < slot.length; n++) if (slot[n] >= 0) { places[slot[n] * 3] = n % nx; places[slot[n] * 3 + 1] = Math.floor(n / nx) % ny; places[slot[n] * 3 + 2] = Math.floor(n / nx / ny); }
  const at = (i: number, j: number, k: number, a: number, b: number, c: number): number => {
    if (a < 0) { a += N; i--; } if (b < 0) { b += N; j--; } if (c < 0) { c += N; k--; }
    if (i < 0 || j < 0 || k < 0) return -1;
    const s = slot[(k * ny + j) * nx + i];
    return s < 0 ? -1 : names[s][(c * N + b) * N + a];
  };
  for (const code of crossings.list) {
    const inside = code & 1, way = (code >>> 1) % 3, n = Math.floor((code >>> 1) / 3), rank = Math.floor(n / (N * N * N)), a = n & 7, b = (n >> 3) & 7, c = (n >> 6) & 7, i = places[rank * 3], j = places[rank * 3 + 1], k = places[rank * 3 + 2];
    const v0 = at(i, j, k, a, b, c), v1 = way === 0 ? at(i, j, k, a, b - 1, c) : way === 1 ? at(i, j, k, a, b, c - 1) : at(i, j, k, a - 1, b, c);
    const v2 = way === 0 ? at(i, j, k, a, b - 1, c - 1) : way === 1 ? at(i, j, k, a - 1, b, c - 1) : at(i, j, k, a - 1, b - 1, c), v3 = way === 0 ? at(i, j, k, a, b, c - 1) : way === 1 ? at(i, j, k, a - 1, b, c) : at(i, j, k, a, b - 1, c);
    if (v0 < 0 || v1 < 0 || v2 < 0 || v3 < 0) continue;
    const gap = (u: number, v: number) => (p[u * 3] - p[v * 3]) ** 2 + (p[u * 3 + 1] - p[v * 3 + 1]) ** 2 + (p[u * 3 + 2] - p[v * 3 + 2]) ** 2, [q0, q1, q2, q3] = inside ? [v0, v1, v2, v3] : [v0, v3, v2, v1];
    if (gap(v0, v2) <= gap(v1, v3)) { index.push(q0); index.push(q1); index.push(q2); index.push(q0); index.push(q2); index.push(q3); } else { index.push(q0); index.push(q1); index.push(q3); index.push(q1); index.push(q2); index.push(q3); }
  }
  const l = light.list, count = position.size / 3, cavity = new Float32Array(count), edge = new Float32Array(count);
  for (let k = 0; k < count; k++) { cavity[k] = l[k * 3]; edge[k] = l[k * 3 + 1]; }
  if (told) { told.cells = names.length; told.dense = index.size / 3; told.felt = felt + count * 13; }
  return { position: p.slice(), normal: normal.list.slice(), cavity, edge, index: index.list.slice() };
}
/** The nearest of two: what hides the sky. */
class Least {
  steep: number; bounds;
  constructor(private readonly a: Shape, private readonly b: Shape) { this.steep = Math.max(a.steep, b.steep); this.bounds = a.bounds; }
  d(x: number, y: number, z: number): number { return Math.min(this.a.d(x, y, z), this.b.d(x, y, z)); }
  focus(x: number, y: number, z: number, r: number): Shape { const e = this.b.d(x, y, z), a = this.a.focus(x, y, z, r); return e - r * this.b.steep > r ? a : (new Least(a, this.b.focus(x, y, z, r)) as unknown as Shape); }
}
interface Least extends Shape {}

/** Cuts the triangles along the border of each zone, so that its line is as clean as the shape is. */
function part(mesh: Dense, zones: Shape[]): { from: Dense; zone: Uint8Array } {
  let { index } = mesh, count = mesh.position.length / 3;
  const position = Array.from(mesh.position), normal = Array.from(mesh.normal), cavity = Array.from(mesh.cavity), edge = Array.from(mesh.edge);
  let zone = new Uint8Array(index.length / 3);
  zones.forEach((shape, rank) => {
    const value = new Float32Array(count * 2 + 64), next: number[] = [], own: number[] = [], cuts = new Map<number, number>();
    for (let v = 0; v < count; v++) value[v] = shape.d(position[v * 3], position[v * 3 + 1], position[v * 3 + 2]);
    // A point very near the border goes on it: no splinter.
    for (let k = 0; k < index.length; k += 3) if (!zone[k / 3]) for (let e = 0; e < 3; e++) { const a = index[k + e], b = index[k + ((e + 1) % 3)], u = value[a], v = value[b]; if (u * v < 0) { const t = u / (u - v); if (t < 0.18) value[a] = 0; else if (t > 0.82) value[b] = 0; } }
    const cut = (a: number, b: number): number => {
      const key = a < b ? a * 16777216 + b : b * 16777216 + a, had = cuts.get(key);
      if (had !== undefined) return had;
      const t = value[a] / (value[a] - value[b]), mix = (list: number[], k: number) => list[a * k] + (list[b * k] - list[a * k]) * t;
      for (const list of [position, normal]) for (let c = 0; c < 3; c++) list.push(list[a * 3 + c] + (list[b * 3 + c] - list[a * 3 + c]) * t);
      cavity.push(mix(cavity, 1)); edge.push(mix(edge, 1));
      cuts.set(key, count);
      return count++;
    };
    const put = (a: number, b: number, c: number, z: number) => { next.push(a, b, c); own.push(z); };
    for (let k = 0; k < index.length; k += 3) {
      const a = index[k], b = index[k + 1], c = index[k + 2], z = zone[k / 3];
      if (z) { put(a, b, c, z); continue; }
      const u = value[a], v = value[b], w = value[c], low = Math.min(u, v, w), high = Math.max(u, v, w);
      if (low >= 0 || high <= 0) { put(a, b, c, low < 0 ? rank + 1 : 0); continue; }
      const ring: number[] = [], sides: number[] = [];
      for (const [p, q] of [[a, b], [b, c], [c, a]]) { ring.push(p); sides.push(Math.sign(value[p])); if (value[p] * value[q] < 0) { ring.push(cut(p, q)); sides.push(0); } }
      for (const s of [-1, 1]) { const face = ring.filter((_, i) => sides[i] === s || sides[i] === 0); for (let i = 1; i + 1 < face.length; i++) put(face[0], face[i], face[i + 1], s < 0 ? rank + 1 : 0); }
    }
    index = Uint32Array.from(next);
    zone = Uint8Array.from(own);
  });
  // Each zone has its own points along the border: the simplifier then keeps the line.
  const twin = new Map<number, number>(), home = new Int16Array(count).fill(-1), kinds: number[] = new Array<number>(count).fill(0), out = new Uint32Array(index.length);
  for (let k = 0; k < index.length; k++) {
    const v = index[k], z = zone[(k / 3) | 0];
    if (home[v] < 0 || home[v] === z) { home[v] = z; kinds[v] = z; out[k] = v; continue; }
    const key = v * 256 + z;
    let to = twin.get(key);
    if (to === undefined) {
      to = position.length / 3;
      for (const list of [position, normal]) list.push(list[v * 3], list[v * 3 + 1], list[v * 3 + 2]);
      cavity.push(cavity[v]); edge.push(edge[v]); kinds.push(z);
      twin.set(key, to);
    }
    out[k] = to;
  }
  return { from: { position: Float32Array.from(position), normal: Float32Array.from(normal), cavity: Float32Array.from(cavity), edge: Float32Array.from(edge), index: out }, zone: Uint8Array.from(kinds) };
}

/** Fewer triangles where nothing turns. `error`: m; a normal that turns counts too, or the light would run over the flat of a wall. */
function lighten(from: Dense, index: Uint32Array, error: number, most: number, care = 1): Uint32Array {
  const { position, normal, cavity, edge } = from, count = position.length / 3, traits = new Float32Array(count * 5), scale = MeshoptSimplifier.getScale(position, 3) || 1;
  for (let k = 0; k < count; k++) { traits[k * 5] = normal[k * 3]; traits[k * 5 + 1] = normal[k * 3 + 1]; traits[k * 5 + 2] = normal[k * 3 + 2]; traits[k * 5 + 3] = cavity[k]; traits[k * 5 + 4] = edge[k]; }
  const n = (CARE * care) / scale, flags: SimplifierFlags[] = ['ErrorAbsolute'];
  return MeshoptSimplifier.simplifyWithAttributes(index, position, 3, traits, 5, [n, n, n, n * 0.7, n * 0.35], null, most * 3, error, flags)[0];
}
function pack(from: Dense, zone: Uint8Array | null, index: Uint32Array): Skin {
  const used = new Int32Array(from.position.length / 3).fill(-1), out = new Uint32Array(index.length), list: number[] = [];
  for (let k = 0; k < index.length; k++) { const v = index[k]; if (used[v] < 0) { used[v] = list.length; list.push(v); } out[k] = used[v]; }
  const three = (source: Float32Array) => { const to = new Float32Array(list.length * 3); list.forEach((v, k) => { to[k * 3] = source[v * 3]; to[k * 3 + 1] = source[v * 3 + 1]; to[k * 3 + 2] = source[v * 3 + 2]; }); return to; };
  return { position: three(from.position), normal: three(from.normal), cavity: Float32Array.from(list, (v) => from.cavity[v]), edge: Float32Array.from(list, (v) => from.edge[v]), zone: Uint8Array.from(list, (v) => zone?.[v] ?? 0), index: out };
}

/** The surface of a shape, light: many points where it turns, few where it is flat. The first model, then the `coarser` ones. */
export function skin(shape: Shape, { cell = 0.07, error = cell * 0.09, care = 1, most = Infinity, zones = [], among, coarser = [], floor, within, told }: Cast = {}): Skin[] {
  const b = shape.bounds, w = within ?? b, box: Bounds = [Math.max(b[0], w[0]), Math.max(b[1], w[1], floor === undefined ? -Infinity : floor - cell * 2), Math.max(b[2], w[2]), Math.min(b[3], w[3]), Math.min(b[4], w[4]), Math.min(b[5], w[5])];
  const start = performance.now(), whole = dense(shape, cell, among, box, told), felt = performance.now();
  if (floor !== undefined) { const { index, position } = whole; let n = 0; for (let k = 0; k < index.length; k += 3) if (Math.max(position[index[k] * 3 + 1], position[index[k + 1] * 3 + 1], position[index[k + 2] * 3 + 1]) > floor) { index[n++] = index[k]; index[n++] = index[k + 1]; index[n++] = index[k + 2]; } whole.index = index.slice(0, n); }
  if (!whole.index.length) return [pack(whole, null, whole.index)];
  const { from, zone } = zones.length ? part(whole, zones) : { from: whole, zone: null }, parted = performance.now();
  const limit = Math.min(most, whole.index.length / 3);
  // A target under what the error allows: the error decides, `most` only when there are too many.
  let index = lighten(from, from.index, error, 0, care);
  for (let k = 0, e = error; index.length > limit * 3 && k < 6; k++) index = lighten(from, index, (e *= 1.6), limit, care);
  const list = [pack(from, zone, index)];
  for (const e of coarser) { index = lighten(from, index, e, 0, care * 0.5); list.push(pack(from, zone, index)); }
  if (told) told.ms = { felt: felt - start, parted: parted - felt, lightened: performance.now() - parted };
  return list;
}
/** Only its shape, for who bumps into it. */
export function hull(from: Skin, error = 0.05): { position: Float32Array; index: Uint32Array } {
  const names = MeshoptSimplifier.generatePositionRemap(from.position, 3), index = Uint32Array.from(from.index, (v) => names[v]);
  const light = MeshoptSimplifier.simplify(index, from.position, 3, 0, error, ['ErrorAbsolute'])[0], used = new Map<number, number>(), position: number[] = [];
  const out = Uint32Array.from(light, (v) => { let to = used.get(v); if (to === undefined) { to = used.size; used.set(v, to); position.push(from.position[v * 3], from.position[v * 3 + 1], from.position[v * 3 + 2]); } return to; });
  return { position: Float32Array.from(position), index: out };
}
