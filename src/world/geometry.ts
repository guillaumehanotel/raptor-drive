import { lerp } from '../noise';

/** What the hand-drawn world is measured with: bent lines, distances to them, fields kept on a grid. No three.js: workers and tools read it too. */

export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);

/** A line bent through its points, `every` metres or so. The first two numbers of a point are its place; the others are carried along. */
export function bend(points: readonly (readonly number[])[], every = 12): number[][] {
  const out: number[][] = [], n = points.length, dim = points[0].length, at = (k: number) => points[Math.max(0, Math.min(n - 1, k))];
  for (let k = 0; k + 1 < n; k++) {
    const [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)], long = Math.hypot(c[0] - b[0], c[1] - b[1]), parts = Math.max(1, Math.round(long / every));
    // Centripetal: no loop where two points are close.
    const knot = (p: readonly number[], q: readonly number[]) => Math.max(1e-3, Math.hypot(q[0] - p[0], q[1] - p[1]) ** 0.5), t1 = k ? knot(a, b) : knot(b, c), t2 = t1 + knot(b, c), t3 = t2 + (k + 2 < n ? knot(c, d) : knot(b, c));
    for (let s = 0; s < parts; s++) {
      const t = t1 + ((t2 - t1) * s) / parts, p: number[] = [];
      for (let i = 0; i < dim; i++) {
        const pa = k ? a[i] : 2 * b[i] - c[i], pd = k + 2 < n ? d[i] : 2 * c[i] - b[i], pb = b[i], pc = c[i];
        const a1 = (pa * (t1 - t) + pb * t) / t1, a2 = (pb * (t2 - t) + pc * (t - t1)) / (t2 - t1), a3 = (pc * (t3 - t) + pd * (t - t2)) / (t3 - t2);
        const b1 = (a1 * (t2 - t) + a2 * t) / t2, b2 = (a2 * (t3 - t) + a3 * (t - t1)) / (t3 - t1);
        p.push(i < 2 ? (b1 * (t2 - t) + b2 * (t - t1)) / (t2 - t1) : lerp(pb ?? 0, pc ?? 0, s / parts));
      }
      out.push(p);
    }
  }
  out.push([...points[n - 1]]);
  return out;
}

/** m along a line, at each of its points. */
export function lengths(line: readonly (readonly number[])[]): Float64Array {
  const out = new Float64Array(line.length);
  for (let k = 1; k < line.length; k++) out[k] = out[k - 1] + Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]);
  return out;
}

export function inside(points: readonly (readonly number[])[], x: number, z: number): boolean {
  let odd = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, az] = points[i], [bx, bz] = points[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) odd = !odd;
  }
  return odd;
}

/** m to the closest edge of a closed outline. */
export function toOutline(points: readonly (readonly number[])[], x: number, z: number): number {
  let best = Infinity;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, az] = points[j], bx = points[i][0] - ax, bz = points[i][1] - az, u = x - ax, v = z - az, t = clamp((u * bx + v * bz) / (bx * bx + bz * bz || 1)), d = (u - t * bx) ** 2 + (v - t * bz) ** 2;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

export function areaOf(points: readonly (readonly number[])[]): number {
  let sum = 0;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) sum += points[j][0] * points[i][1] - points[i][0] * points[j][1];
  return Math.abs(sum) / 2;
}

export interface Box { x0: number; z0: number; x1: number; z1: number }
export function boxOf(points: readonly (readonly number[])[], margin = 0, within?: Box): Box {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const [x, z] of points) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
  const box = { x0: x0 - margin, z0: z0 - margin, x1: x1 + margin, z1: z1 + margin };
  return within ? { x0: Math.max(box.x0, within.x0), z0: Math.max(box.z0, within.z0), x1: Math.min(box.x1, within.x1), z1: Math.min(box.z1, within.z1) } : box;
}

/** A slow field, known every `cell` metres over a box and read anywhere in it. Outside, `far`. */
export class Grid {
  readonly nx: number; readonly nz: number; readonly data: Float32Array;
  constructor(readonly box: Box, readonly cell: number, of: (x: number, z: number) => number, readonly far = 0) {
    this.nx = Math.max(2, Math.ceil((box.x1 - box.x0) / cell) + 1); this.nz = Math.max(2, Math.ceil((box.z1 - box.z0) / cell) + 1);
    this.data = new Float32Array(this.nx * this.nz);
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) this.data[j * this.nx + i] = of(box.x0 + i * cell, box.z0 + j * cell);
  }
  at(x: number, z: number): number {
    const u = (x - this.box.x0) / this.cell, v = (z - this.box.z0) / this.cell;
    if (u < 0 || v < 0 || u > this.nx - 1 || v > this.nz - 1) return this.far;
    const i = Math.min(this.nx - 2, Math.floor(u)), j = Math.min(this.nz - 2, Math.floor(v)), a = u - i, b = v - j, k = j * this.nx + i, d = this.data;
    return (d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + this.nx] * (1 - a) + d[k + this.nx + 1] * a) * b;
  }
}

/** m inside an outline (negative outside), kept on a grid over its box. Far outside: `-reach`. */
export function outlineField(points: readonly (readonly number[])[], within: Box, cell = 48, reach = 600): Grid {
  const box = boxOf(points, reach, within), grid = new Grid(box, cell, () => reach, -reach), { nx, nz, data } = grid, n = points.length;
  // Each edge only tells the cells within reach of it how far it is: an outline of hundreds of points over a whole sheet.
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const [ax, az] = points[j], [cx, cz] = points[i], bx = cx - ax, bz = cz - az, long = bx * bx + bz * bz || 1;
    const i0 = Math.max(0, Math.floor((Math.min(ax, cx) - reach - box.x0) / cell)), i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, cx) + reach - box.x0) / cell)), j0 = Math.max(0, Math.floor((Math.min(az, cz) - reach - box.z0) / cell)), j1 = Math.min(nz - 1, Math.ceil((Math.max(az, cz) + reach - box.z0) / cell));
    for (let q = j0; q <= j1; q++) for (let p = i0; p <= i1; p++) {
      const u = box.x0 + p * cell - ax, v = box.z0 + q * cell - az, t = clamp((u * bx + v * bz) / long), d = Math.hypot(u - t * bx, v - t * bz);
      if (d < data[q * nx + p]) data[q * nx + p] = d;
    }
  }
  // Inside or outside, a line of the grid at a time: where it crosses the outline, in order.
  const cuts: number[] = [];
  for (let q = 0; q < nz; q++) {
    const z = box.z0 + q * cell;
    cuts.length = 0;
    for (let i = 0, j = n - 1; i < n; j = i++) { const [ax, az] = points[j], [cx, cz] = points[i]; if (az > z !== cz > z) cuts.push(((cx - ax) * (z - az)) / (cz - az) + ax); }
    cuts.sort((a, b) => a - b);
    for (let p = 0, k = 0; p < nx; p++) { const x = box.x0 + p * cell; while (k < cuts.length && cuts[k] <= x) k++; if (!(k & 1)) data[q * nx + p] = -data[q * nx + p]; }
  }
  return grid;
}

export interface Near { /** Which line. */ line: number; /** m to it, positive on its right. */ gap: number; /** Where along it, in points. */ k: number }

/** Lines one asks « which is close to here ? »: their pieces are kept in the squares they pass by. */
export class Lines {
  readonly lines: number[][][] = [];
  private readonly reach: number[] = [];
  private readonly cells = new Map<number, Int32Array>();
  private pending: Map<number, number[]> | null = new Map();
  private readonly best: Near[] = [];
  constructor(private readonly cell = 128) {}

  /** `reach`: m around the line where it is to be found. */
  add(line: number[][], reach: number): number {
    const id = this.lines.push(line) - 1, { cell } = this;
    this.reach.push(reach);
    for (let k = 0; k + 1 < line.length; k++) {
      const [ax, az] = line[k], [bx, bz] = line[k + 1];
      for (let j = Math.floor((Math.min(az, bz) - reach) / cell); j <= Math.floor((Math.max(az, bz) + reach) / cell); j++) for (let i = Math.floor((Math.min(ax, bx) - reach) / cell); i <= Math.floor((Math.max(ax, bx) + reach) / cell); i++) {
        const key = (j + 4096) * 8192 + i + 4096;
        let list = this.pending!.get(key);
        if (!list) this.pending!.set(key, list = []);
        list.push(id, k);
      }
    }
    return id;
  }

  private close(): void { if (this.pending) { for (const [key, list] of this.pending) this.cells.set(key, Int32Array.from(list)); this.pending = null; } }

  /** The closest place of each line that passes by, at most `reach` of that line away. The list is reused: read it at once. */
  near(x: number, z: number): Near[] {
    this.close();
    const list = this.cells.get((Math.floor(z / this.cell) + 4096) * 8192 + Math.floor(x / this.cell) + 4096), { best } = this;
    best.length = 0;
    if (!list) return best;
    for (let n = 0; n < list.length; n += 2) {
      const id = list[n], k = list[n + 1], line = this.lines[id], ax = line[k][0], az = line[k][1], bx = line[k + 1][0] - ax, bz = line[k + 1][1] - az, u = x - ax, v = z - az, t = clamp((u * bx + v * bz) / (bx * bx + bz * bz || 1)), d = Math.hypot(u - t * bx, v - t * bz);
      if (d > this.reach[id]) continue;
      let one = best.find((b) => b.line === id);
      if (!one) best.push(one = { line: id, gap: Infinity, k: 0 });
      if (d < Math.abs(one.gap)) { one.gap = bx * v - bz * u < 0 ? -d : d; one.k = k + t; }
    }
    return best;
  }
}

/** A number carried by the points of a line, at `k` points along it. */
export const carried = (line: number[][], k: number, column: number): number => { const i = Math.max(0, Math.min(line.length - 1, Math.floor(k))), j = Math.min(line.length - 1, i + 1); return lerp(line[i][column], line[j][column], clamp(k - i)); };

/** A closed outline with its corners rounded: the same points, and others between them every `every` metres or so. */
export function round(points: readonly (readonly number[])[], every = 160): number[][] {
  const out: number[][] = [], n = points.length;
  for (let k = 0; k < n; k++) {
    const a = points[(k + n - 1) % n], b = points[k], c = points[(k + 1) % n], d = points[(k + 2) % n], parts = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / every));
    // The corners of the sheet stay corners: only what is drawn by hand is rounded.
    const straight = parts > 40;
    for (let s = 0; s < parts; s++) {
      const t = s / parts, t2 = t * t, t3 = t2 * t;
      out.push(straight ? [lerp(b[0], c[0], t), lerp(b[1], c[1], t)] : [0, 1].map((i) => 0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t2 + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t3)));
    }
  }
  return out;
}

/** A point well inside an outline, to write its name: the middle of what it holds of a box. */
export function heart(points: readonly (readonly number[])[], box: Box): [number, number] {
  let x = 0, z = 0, count = 0;
  for (let j = 0.5; j < 28; j++) for (let i = 0.5; i < 28; i++) { const px = lerp(box.x0, box.x1, i / 28), pz = lerp(box.z0, box.z1, j / 28); if (inside(points, px, pz)) { x += px; z += pz; count++; } }
  return count ? [x / count, z / count] : [points[0][0], points[0][1]];
}
