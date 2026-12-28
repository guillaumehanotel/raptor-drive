import type { P2, P3 } from '../mesh';

/**
 * Shapes given by how far one is from them: negative inside. Metres, y up. They fuse, cut and bend as clay does, which
 * no pile of plates can. Nothing here is drawn: `skin` (mesher.ts) finds the surface.
 *
 * `focus` is what makes it fast: near a place, most of a building does not matter, and the shape it gives back has
 * forgotten it. The mesher goes down from the whole to small cubes, and each cube asks two or three parts only.
 */
export type Bounds = [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number];

export abstract class Shape {
  /** How fast the distance may change per metre: 1 for a true one, a little more once bent. */
  steep = 1;
  bounds: Bounds = [0, 0, 0, 0, 0, 0];
  abstract d(x: number, y: number, z: number): number;
  /** The same shape for whoever stays within `r` of a point. */
  focus(_x: number, _y: number, _z: number, _r: number): Shape { return this; }

  at(x: number, y: number, z: number, yaw = 0, pitch = 0, roll = 0): Shape { return yaw || pitch || roll ? new Turned(this, [x, y, z], yaw, pitch, roll) : new Moved(this, x, y, z); }
  /** Corners rounded off outward, everything thicker by `by`. */
  grow(by: number): Shape { return new Grown(this, by); }
  /** Only its skin, `thick` in all. */
  shell(thick: number): Shape { return new Shell(this, thick / 2); }
  /** Thicker by `by(y)`: a wall that swells at its foot. `slope`: the most `by` changes per metre. */
  swell(by: (y: number) => number, most: number, slope = 0.4): Shape { return new Swelled(this, by, most, slope); }
  /** Made by hand: its surface comes and goes by `amount`, over bumps of `size` metres. `beds`: how many times flatter they are, as in sandstone. */
  uneven(amount: number, size: number, seed = 0, octaves = 1, beds = 1): Shape { return new Uneven(this, amount, size, seed, octaves, beds); }
  /** Made by hand: its lines wander by `amount`, over `size` metres. */
  wobble(amount: number, size: number, seed = 0): Shape { return new Wobbled(this, amount, size, seed); }
  /** Drawn straight along x, laid along a path. */
  bend(path: Path): Shape { return new Bent(this, path); }
  /** Narrower as it goes up: `by` per metre, about the y axis. */
  taper(by: number): Shape { return new Tapered(this, by); }
}

const lap = (a: Bounds, by: number): Bounds => [a[0] - by, a[1] - by, a[2] - by, a[3] + by, a[4] + by, a[5] + by];
/** Bounds of what a point of a box becomes. */
function around(b: Bounds, move: (x: number, y: number, z: number) => P3): Bounds {
  const out: Bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let k = 0; k < 8; k++) {
    const p = move(b[k & 1 ? 3 : 0], b[k & 2 ? 4 : 1], b[k & 4 ? 5 : 2]);
    for (let c = 0; c < 3; c++) { if (p[c] < out[c]) out[c] = p[c]; if (p[c] > out[c + 3]) out[c + 3] = p[c]; }
  }
  return out;
}

// --- Noise --------------------------------------------------------------------------------------------------------

const SIDE = 32, LATTICE = new Float32Array(SIDE ** 3);
{ let s = 0x1f123bb5; for (let k = 0; k < LATTICE.length; k++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; LATTICE[k] = (s >>> 0) / 2147483648 - 1; } }
/** -1..1, soft, one bump per unit or so. Repeats after 32. */
export function noise(x: number, y: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = x - i, b = y - j, c = z - k;
  const u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), w = c * c * (3 - 2 * c);
  const x0 = i & 31, x1 = (i + 1) & 31, y0 = (j & 31) << 5, y1 = ((j + 1) & 31) << 5, z0 = (k & 31) << 10, z1 = ((k + 1) & 31) << 10;
  const l = LATTICE, p = l[x0 + y0 + z0], q = l[x0 + y1 + z0], r = l[x0 + y0 + z1], s = l[x0 + y1 + z1];
  const m = p + (l[x1 + y0 + z0] - p) * u, n = q + (l[x1 + y1 + z0] - q) * u, o = r + (l[x1 + y0 + z1] - r) * u, t = s + (l[x1 + y1 + z1] - s) * u;
  const e = m + (n - m) * v;
  return e + (o + (t - o) * v - e) * w;
}

const DRIFT = new Float64Array(3);
/** Three of them at once, for the price of one and a half. */
function noise3(x: number, y: number, z: number): void {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = x - i, b = y - j, c = z - k, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), w = c * c * (3 - 2 * c);
  for (let n = 0; n < 3; n++) {
    const o = n * 11, x0 = (i + o) & 31, x1 = (i + o + 1) & 31, y0 = ((j + o) & 31) << 5, y1 = ((j + o + 1) & 31) << 5, z0 = (k & 31) << 10, z1 = ((k + 1) & 31) << 10, l = LATTICE;
    const p = l[x0 + y0 + z0], q = l[x0 + y1 + z0], r = l[x0 + y0 + z1], s = l[x0 + y1 + z1], m = p + (l[x1 + y0 + z0] - p) * u, g = q + (l[x1 + y1 + z0] - q) * u, h = r + (l[x1 + y0 + z1] - r) * u, t = s + (l[x1 + y1 + z1] - s) * u, e = m + (g - m) * v;
    DRIFT[n] = e + (h + (t - h) * v - e) * w;
  }
}

// --- Flat outlines ------------------------------------------------------------------------------------------------

/** An outline in a plane, by its distance too. */
export interface Flat { d(x: number, y: number): number; box: [x0: number, y0: number, x1: number, y1: number] }
export const rect = (w: number, h: number, x = 0, y = 0, round = 0): Flat => { const a = w / 2 - round, b = h / 2 - round; return { box: [x - w / 2, y - h / 2, x + w / 2, y + h / 2], d(px, py) { const u = Math.abs(px - x) - a, v = Math.abs(py - y) - b; return (u > 0 && v > 0 ? Math.sqrt(u * u + v * v) : u > v ? u : v) - round; } }; };
export const round = (r: number, x = 0, y = 0): Flat => ({ box: [x - r, y - r, x + r, y + r], d: (px, py) => Math.hypot(px - x, py - y) - r });
/** Stands on `y`, centred on x: a round arch when `rise` is half the width, a flatter one when it is less. As `arch` of mesh.ts. */
export function archway(w: number, h: number, x = 0, y = 0, rise = w / 2): Flat {
  const half = w / 2, r = (half * half + rise * rise) / (2 * rise), centre = y + h - r, spring = y + h - rise, box: Flat['box'] = [x - half, y, x + half, y + h];
  return { box, d(px, py) {
    const u = Math.abs(px - x), side = u - half, foot = y - py;
    // Over the springing, the circle; under it, the jambs.
    const top = Math.hypot(u, py - centre) - r;
    let e = py > spring ? (top > side ? top : side) : side;
    if (py <= spring && side > 0 && foot > 0) return Math.hypot(side, foot);
    if (foot > e) e = foot;
    return e;
  } };
}
/** Any outline, by its points. Slower than the others: 20 points are fine. */
export function outline(points: P2[]): Flat {
  const n = points.length, ax = new Float64Array(n), ay = new Float64Array(n), ex = new Float64Array(n), ey = new Float64Array(n), inv = new Float64Array(n);
  points.forEach(([x, y], i) => { const [u, v] = points[(i + 1) % n]; ax[i] = x; ay[i] = y; ex[i] = u - x; ey[i] = v - y; inv[i] = 1 / (ex[i] ** 2 + ey[i] ** 2 || 1); });
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  return { box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], d(x, y) {
    let best = Infinity, inside = false;
    for (let i = 0; i < n; i++) {
      const wx = x - ax[i], wy = y - ay[i];
      let t = (wx * ex[i] + wy * ey[i]) * inv[i];
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const u = wx - ex[i] * t, v = wy - ey[i] * t, q = u * u + v * v;
      if (q < best) best = q;
      const below = ay[i] <= y, end = ay[i] + ey[i] <= y;
      if (below !== end && x < ax[i] + (ex[i] * wy) / ey[i]) inside = !inside;
    }
    return inside ? -Math.sqrt(best) : Math.sqrt(best);
  } };
}
/** A drop: from a point of radius `r0` to another of radius `r1`. */
export function drop([x0, y0]: P2, r0: number, [x1, y1]: P2, r1: number): Flat {
  const long = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / long, uy = (y1 - y0) / long, b = (r0 - r1) / long, a = Math.sqrt(1 - b * b), m = Math.max(r0, r1);
  return { box: [Math.min(x0, x1) - m, Math.min(y0, y1) - m, Math.max(x0, x1) + m, Math.max(y0, y1) + m], d(x, y) {
    const wx = x - x0, wy = y - y0, q = wx * ux + wy * uy, p = Math.abs(wx * uy - wy * ux), k = q * a - p * b;
    if (k < 0) return Math.hypot(p, q) - r0;
    if (k > a * long) return Math.hypot(p, q - long) - r1;
    return p * a + q * b - r0;
  } };
}
/** A leaf pointed at both ends. */
export function leaf([x0, y0]: P2, [x1, y1]: P2, wide: number): Flat {
  const half = Math.hypot(x1 - x0, y1 - y0) / 2, w = wide / 2, r = (half * half + w * w) / (2 * w), off = r - w, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, ux = (x1 - x0) / (2 * half), uy = (y1 - y0) / (2 * half);
  return { box: [Math.min(x0, x1) - w, Math.min(y0, y1) - w, Math.max(x0, x1) + w, Math.max(y0, y1) + w], d(x, y) {
    const wx = x - cx, wy = y - cy, q = Math.abs(wx * ux + wy * uy), p = Math.abs(wx * uy - wy * ux);
    return (q - half) * off > p * half ? Math.hypot(p, q - half) : Math.hypot(p + off, q) - r;
  } };
}
export const both = (...list: Flat[]): Flat => ({ box: [Math.min(...list.map((f) => f.box[0])), Math.min(...list.map((f) => f.box[1])), Math.max(...list.map((f) => f.box[2])), Math.max(...list.map((f) => f.box[3]))], d(x, y) { let e = Infinity; for (const f of list) { const v = f.d(x, y); if (v < e) e = v; } return e; } });
export const less = (a: Flat, b: Flat): Flat => ({ box: a.box, d: (x, y) => Math.max(a.d(x, y), -b.d(x, y)) });
export const wider = (a: Flat, by: number): Flat => ({ box: [a.box[0] - by, a.box[1] - by, a.box[2] + by, a.box[3] + by], d: (x, y) => a.d(x, y) - by });
export const shifted = (a: Flat, x: number, y: number): Flat => ({ box: [a.box[0] + x, a.box[1] + y, a.box[2] + x, a.box[3] + y], d: (px, py) => a.d(px - x, py - y) });

// --- Simple shapes ------------------------------------------------------------------------------------------------

class Box extends Shape {
  private readonly a: number; private readonly b: number; private readonly c: number; private readonly m: number;
  constructor(w: number, h: number, d: number, private readonly r: number) {
    super();
    this.a = w / 2 - r; this.b = h / 2 - r; this.c = d / 2 - r; this.m = h / 2;
    this.bounds = [-w / 2, 0, -d / 2, w / 2, h, d / 2];
  }
  d(x: number, y: number, z: number): number {
    const u = Math.abs(x) - this.a, v = Math.abs(y - this.m) - this.b, w = Math.abs(z) - this.c;
    const p = u > 0 ? u : 0, q = v > 0 ? v : 0, s = w > 0 ? w : 0, in3 = u > v ? (u > w ? u : w) : v > w ? v : w;
    return (in3 > 0 ? Math.sqrt(p * p + q * q + s * s) : in3) - this.r;
  }
}
/** Stands on y = 0, centred on x and z, as `Builder.box`. `round`: m, all of its edges. */
export const box = (w: number, h: number, d: number, round = 0): Shape => new Box(w, h, d, Math.min(round, w / 2, h / 2, d / 2));

class Prism extends Shape {
  private readonly middle: number; private readonly half: number;
  constructor(private readonly flat: Flat, z0: number, z1: number, private readonly r: number, private readonly flare: number, private readonly from: number) {
    super();
    this.middle = (z0 + z1) / 2; this.half = Math.abs(z1 - z0) / 2;
    const wide = Math.max(0, flare * (z1 - from));
    this.bounds = [flat.box[0] - wide, flat.box[1] - wide, Math.min(z0, z1), flat.box[2] + wide, flat.box[3] + wide, Math.max(z0, z1)];
    this.steep = Math.sqrt(1 + flare * flare);
  }
  d(x: number, y: number, z: number): number {
    const u = this.flat.d(x, y) + this.r - (this.flare && z > this.from ? this.flare * (z - this.from) : 0), v = Math.abs(z - this.middle) - this.half + this.r;
    return (u > 0 && v > 0 ? Math.sqrt(u * u + v * v) : u > v ? u : v) - this.r;
  }
}
/** An outline of the xy plane from `z0` to `z1`. `flare`: it opens by so much per metre beyond `from`, as the sides of a deep window. */
export const prism = (flat: Flat, z0: number, z1: number, round = 0, flare = 0, from = z0): Shape => new Prism(flat, z0, z1, round, flare, from);

class Lathe extends Shape {
  constructor(private readonly flat: Flat) { super(); const r = flat.box[2]; this.bounds = [-r, flat.box[1], -r, r, flat.box[3], r]; }
  d(x: number, y: number, z: number): number { return this.flat.d(Math.sqrt(x * x + z * z), y); }
}
/** An outline (distance from the axis, height) turned about y. */
export const lathe = (flat: Flat): Shape => new Lathe(flat);
export const cylinder = (r: number, h: number, round = 0): Shape => new Lathe(rect(r * 2, h, 0, h / 2, round));
export const torus = (r: number, thick: number): Shape => new Lathe({ box: [r - thick, -thick, r + thick, thick], d: (x, y) => Math.hypot(x - r, y) - thick });

class Capsule extends Shape {
  private readonly e: P3; private readonly inv: number;
  constructor(private readonly a: P3, b: P3, private readonly r0: number, private readonly r1: number) {
    super();
    this.e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    this.inv = 1 / (this.e[0] ** 2 + this.e[1] ** 2 + this.e[2] ** 2 || 1);
    const r = Math.max(r0, r1);
    this.bounds = lap([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])], r);
    this.steep = Math.sqrt(1 + (r1 - r0) ** 2 * this.inv);
  }
  d(x: number, y: number, z: number): number {
    const { a, e } = this, u = x - a[0], v = y - a[1], w = z - a[2];
    let t = (u * e[0] + v * e[1] + w * e[2]) * this.inv;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const p = u - e[0] * t, q = v - e[1] * t, s = w - e[2] * t;
    return Math.sqrt(p * p + q * q + s * s) - this.r0 - (this.r1 - this.r0) * t;
  }
}
export const capsule = (a: P3, b: P3, r: number, r1 = r): Shape => new Capsule(a, b, r, r1);

class Ellipsoid extends Shape {
  constructor(private readonly a: number, private readonly b: number, private readonly c: number) { super(); this.bounds = [-a, -b, -c, a, b, c]; this.steep = 1.25; }
  d(x: number, y: number, z: number): number {
    const u = x / this.a, v = y / this.b, w = z / this.c, k = Math.sqrt(u * u + v * v + w * w), p = u / this.a, q = v / this.b, s = w / this.c, l = Math.sqrt(p * p + q * q + s * s);
    return l < 1e-9 ? -Math.min(this.a, this.b, this.c) : (k * (k - 1)) / l;
  }
}
/** Half sizes, about the origin. */
export const ellipsoid = (a: number, b: number, c: number): Shape => new Ellipsoid(a, b, c);

class Planes extends Shape {
  constructor(private readonly n: Float64Array, bounds: Bounds, private readonly k: number) { super(); this.bounds = bounds; }
  d(x: number, y: number, z: number): number { const { n } = this; let e = -Infinity; for (let i = 0; i < n.length; i += 4) { const v = n[i] * x + n[i + 1] * y + n[i + 2] * z - n[i + 3]; e = this.k ? smax(e === -Infinity ? v - this.k : e, v, this.k) : v > e ? v : e; } return e; }
}
/** What is under all of these planes, each given by its outward direction and its distance from the origin. Its facets are flat: chiselled stone. */
export function facets(planes: [nx: number, ny: number, nz: number, far: number][], bounds: Bounds, soft = 0): Shape {
  const flat = new Float64Array(planes.length * 4);
  planes.forEach(([x, y, z, far], i) => { const l = Math.hypot(x, y, z) || 1; flat.set([x / l, y / l, z / l, far], i * 4); });
  return new Planes(flat, bounds, soft * BLEND);
}
class Rule extends Shape {
  constructor(private readonly f: (x: number, y: number, z: number) => number, bounds: Bounds, steep: number) { super(); this.bounds = bounds; this.steep = steep; }
  d(x: number, y: number, z: number): number { return this.f(x, y, z); }
}
/** Anything else. `steep`: how fast `f` may change per metre, at the most. */
export const rule = (f: (x: number, y: number, z: number) => number, bounds: Bounds, steep = 1): Shape => new Rule(f, bounds, steep);

// --- Putting them together ----------------------------------------------------------------------------------------

/** A blend `k` wide eats as much of an edge as a round of about k / 1.7. */
const BLEND = 1.7;
const smin = (a: number, b: number, k: number): number => { const g = k - Math.abs(a - b); return (a < b ? a : b) - (g > 0 ? (g * g) / (4 * k) : 0); };
const smax = (a: number, b: number, k: number): number => { const g = k - Math.abs(a - b); return (a > b ? a : b) + (g > 0 ? (g * g) / (4 * k) : 0); };

class Union extends Shape {
  constructor(private readonly list: Shape[], private readonly k: number) {
    super();
    const b: Bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (const s of list) { for (let c = 0; c < 3; c++) { b[c] = Math.min(b[c], s.bounds[c]); b[c + 3] = Math.max(b[c + 3], s.bounds[c + 3]); } if (s.steep > this.steep) this.steep = s.steep; }
    this.bounds = lap(b, k / 4);
  }
  d(x: number, y: number, z: number): number {
    const { list, k } = this;
    let e = list[0].d(x, y, z);
    if (k) for (let i = 1; i < list.length; i++) { const v = list[i].d(x, y, z), g = k - Math.abs(e - v); e = (e < v ? e : v) - (g > 0 ? (g * g) / (4 * k) : 0); }
    else for (let i = 1; i < list.length; i++) { const v = list[i].d(x, y, z); if (v < e) e = v; }
    return e;
  }
  focus(x: number, y: number, z: number, r: number): Shape {
    const { list, k } = this, n = list.length, far = FAR.length < n ? (FAR = new Float64Array(n * 2)) : FAR;
    let most = Infinity;
    for (let i = 0; i < n; i++) { const s = list[i], v = s.d(x, y, z), top = v + r * s.steep; far[i] = v - r * s.steep; if (top < most) most = top; }
    const kept: Shape[] = [];
    for (let i = 0; i < n; i++) if (far[i] <= most + k) kept.push(list[i]);
    for (let i = 0; i < kept.length; i++) kept[i] = kept[i].focus(x, y, z, r);
    return kept.length === 1 ? kept[0] : new Union(kept, k);
  }
}
let FAR = new Float64Array(256);
/** All of them in one. `soft`: m, the round between two of them, as clay pressed in the corner. */
export function fuse(soft: number, ...list: Shape[]): Shape { return list.length === 1 ? list[0] : new Union(list, soft * BLEND); }

class Cut extends Shape {
  constructor(private readonly base: Shape, private readonly tool: Shape, private readonly k: number) { super(); this.bounds = base.bounds; this.steep = Math.max(base.steep, tool.steep); }
  d(x: number, y: number, z: number): number { const a = this.base.d(x, y, z), b = -this.tool.d(x, y, z); return this.k ? smax(a, b, this.k) : a > b ? a : b; }
  focus(x: number, y: number, z: number, r: number): Shape {
    const { base, tool, k } = this, a = base.d(x, y, z) - r * base.steep, b = -tool.d(x, y, z) + r * tool.steep, own = base.focus(x, y, z, r);
    return b < a - k ? own : new Cut(own, tool.focus(x, y, z, r), k);
  }
}
/** `base` without the others. `soft`: m, how round the edges of the holes are. */
export function carve(soft: number, base: Shape, ...tools: Shape[]): Shape { return tools.length ? new Cut(base, fuse(0, ...tools), soft * BLEND) : base; }

class Common extends Shape {
  constructor(private readonly a: Shape, private readonly b: Shape, private readonly k: number) {
    super();
    const p = a.bounds, q = b.bounds;
    this.bounds = [Math.max(p[0], q[0]), Math.max(p[1], q[1]), Math.max(p[2], q[2]), Math.min(p[3], q[3]), Math.min(p[4], q[4]), Math.min(p[5], q[5])];
    this.steep = Math.max(a.steep, b.steep);
  }
  d(x: number, y: number, z: number): number { const a = this.a.d(x, y, z), b = this.b.d(x, y, z); return this.k ? smax(a, b, this.k) : a > b ? a : b; }
  focus(x: number, y: number, z: number, r: number): Shape {
    const { a, b, k } = this, u = a.d(x, y, z), v = b.d(x, y, z);
    if (v + r * b.steep < u - r * a.steep - k) return a.focus(x, y, z, r);
    if (u + r * a.steep < v - r * b.steep - k) return b.focus(x, y, z, r);
    return new Common(a.focus(x, y, z, r), b.focus(x, y, z, r), k);
  }
}
class Peeled extends Shape {
  constructor(private readonly base: Shape, private readonly patch: Shape, private readonly deep: number) { super(); this.bounds = base.bounds; this.steep = Math.max(base.steep, patch.steep); }
  d(x: number, y: number, z: number): number { const a = this.base.d(x, y, z), b = -this.patch.d(x, y, z), c = a + this.deep; return Math.max(a, b < c ? b : c); }
  focus(x: number, y: number, z: number, r: number): Shape { const own = this.base.focus(x, y, z, r); return this.patch.d(x, y, z) > r * this.patch.steep ? own : new Peeled(own, this.patch.focus(x, y, z, r), this.deep); }
}
/** The coat of `base` has fallen where `patch` is, `deep` metres of it. */
export const peel = (base: Shape, patch: Shape, deep: number): Shape => new Peeled(base, patch, deep);
/** What two shapes have in common. */
export const meet = (soft: number, a: Shape, b: Shape): Shape => new Common(a, b, soft * BLEND);

// --- Moving and wearing them --------------------------------------------------------------------------------------

class Moved extends Shape {
  constructor(private readonly s: Shape, private readonly x: number, private readonly y: number, private readonly z: number) { super(); const b = s.bounds; this.bounds = [b[0] + x, b[1] + y, b[2] + z, b[3] + x, b[4] + y, b[5] + z]; this.steep = s.steep; }
  d(x: number, y: number, z: number): number { return this.s.d(x - this.x, y - this.y, z - this.z); }
  focus(x: number, y: number, z: number, r: number): Shape { const own = this.s.focus(x - this.x, y - this.y, z - this.z, r); return own === this.s ? this : new Moved(own, this.x, this.y, this.z); }
}
class Turned extends Shape {
  /** From the outside to the inside, row after row. */
  private readonly m: number[];
  constructor(private readonly s: Shape, private readonly o: P3, yaw: number, pitch: number, roll: number, m?: number[]) {
    super();
    this.steep = s.steep;
    if (m) { this.m = m; return; }
    // As `Builder.at`: Euler YXZ.
    const a = Math.cos(pitch), b = Math.sin(pitch), c = Math.cos(yaw), d = Math.sin(yaw), e = Math.cos(roll), f = Math.sin(roll);
    this.m = [c * e + d * f * b, a * f, c * f * b - d * e, d * e * b - c * f, a * e, d * f + c * e * b, a * d, -b, a * c];
    const n = this.m;
    this.bounds = around(s.bounds, (x, y, z) => [n[0] * x + n[3] * y + n[6] * z + o[0], n[1] * x + n[4] * y + n[7] * z + o[1], n[2] * x + n[5] * y + n[8] * z + o[2]]);
  }
  d(x: number, y: number, z: number): number { const { m, o } = this, u = x - o[0], v = y - o[1], w = z - o[2]; return this.s.d(m[0] * u + m[1] * v + m[2] * w, m[3] * u + m[4] * v + m[5] * w, m[6] * u + m[7] * v + m[8] * w); }
  focus(x: number, y: number, z: number, r: number): Shape {
    const { m, o } = this, u = x - o[0], v = y - o[1], w = z - o[2], own = this.s.focus(m[0] * u + m[1] * v + m[2] * w, m[3] * u + m[4] * v + m[5] * w, m[6] * u + m[7] * v + m[8] * w, r);
    return own === this.s ? this : new Turned(own, o, 0, 0, 0, m);
  }
}
class Grown extends Shape {
  constructor(private readonly s: Shape, private readonly by: number) { super(); this.bounds = lap(s.bounds, by); this.steep = s.steep; }
  d(x: number, y: number, z: number): number { return this.s.d(x, y, z) - this.by; }
  focus(x: number, y: number, z: number, r: number): Shape { return new Grown(this.s.focus(x, y, z, r), this.by); }
}
class Shell extends Shape {
  constructor(private readonly s: Shape, private readonly half: number) { super(); this.bounds = lap(s.bounds, half); this.steep = s.steep; }
  d(x: number, y: number, z: number): number { return Math.abs(this.s.d(x, y, z)) - this.half; }
  focus(x: number, y: number, z: number, r: number): Shape { return new Shell(this.s.focus(x, y, z, r), this.half); }
}
class Swelled extends Shape {
  constructor(private readonly s: Shape, private readonly by: (y: number) => number, private readonly most: number, private readonly slope: number) { super(); this.bounds = lap(s.bounds, most); this.steep = s.steep + slope * 0.5; }
  d(x: number, y: number, z: number): number { return this.s.d(x, y, z) - this.by(y); }
  focus(x: number, y: number, z: number, r: number): Shape { return new Swelled(this.s.focus(x, y, z, r), this.by, this.most, this.slope); }
}
class Uneven extends Shape {
  private readonly f: number; private readonly o: number;
  constructor(private readonly s: Shape, private readonly amount: number, private readonly size: number, private readonly seed: number, private readonly octaves: number, private readonly beds: number) {
    super();
    this.f = 1 / size; this.o = seed * 7.31;
    this.bounds = lap(s.bounds, amount * 1.5);
    this.steep = s.steep + Math.min(0.5, (amount / size) * 1.5 * octaves * beds);
  }
  d(x: number, y: number, z: number): number {
    const { f, o } = this, s = y;
    y *= this.beds;
    let n = noise(x * f + o, y * f - o, z * f + o * 0.37);
    // The next ones turned about, so that their squares do not show.
    if (this.octaves > 1) n += 0.5 * noise((x * 0.8 + z * 0.6) * f * 2.1 + o, y * f * 2.1 + 5.2, (z * 0.8 - x * 0.6) * f * 2.1);
    if (this.octaves > 2) n += 0.27 * noise(x * f * 4.4, (y * 0.8 + z * 0.6) * f * 4.4 + o, (z * 0.8 - y * 0.6) * f * 4.4);
    return this.s.d(x, s, z) - this.amount * n;
  }
  focus(x: number, y: number, z: number, r: number): Shape { return new Uneven(this.s.focus(x, y, z, r), this.amount, this.size, this.seed, this.octaves, this.beds); }
}
class Wobbled extends Shape {
  private readonly f: number; private readonly o: number;
  constructor(private readonly s: Shape, private readonly amount: number, private readonly size: number, private readonly seed: number) {
    super();
    this.f = 1 / size; this.o = seed * 5.17;
    this.bounds = lap(s.bounds, amount);
    this.steep = s.steep * (1 + Math.min(0.6, (amount / size) * 2));
  }
  d(x: number, y: number, z: number): number {
    const { f, o, amount } = this;
    noise3(x * f + o, y * f + o * 0.7, z * f - o);
    return this.s.d(x + amount * DRIFT[0], y + amount * DRIFT[1], z + amount * DRIFT[2]);
  }
  focus(x: number, y: number, z: number, r: number): Shape { return new Wobbled(this.s.focus(x, y, z, r + this.amount * 1.8), this.amount, this.size, this.seed); }
}
class Tapered extends Shape {
  constructor(private readonly s: Shape, private readonly by: number) {
    super();
    const b = s.bounds, k = Math.max(this.scale(b[1]), this.scale(b[4]));
    this.bounds = [b[0] * k, b[1], b[2] * k, b[3] * k, b[4], b[5] * k];
    this.steep = s.steep * (1 + Math.abs(by) * Math.max(b[3] - b[0], b[5] - b[2]) * 0.5);
  }
  private scale(y: number): number { return Math.max(0.05, 1 - this.by * y); }
  d(x: number, y: number, z: number): number { const k = this.scale(y); return this.s.d(x / k, y, z / k) * (k < 1 ? k : 1); }
}

/** A line on the ground that something is laid along: x along it, z to its left seen from above, y over it. */
export class Path {
  /** Point after point: x, y, z, then the way it goes, x and z, then how far along. */
  readonly points: Float64Array;
  readonly long: number;
  readonly count: number;
  constructor(line: P3[], step = 0.12) {
    let long = 0;
    const far = [0];
    for (let k = 1; k < line.length; k++) far.push((long += Math.hypot(line[k][0] - line[k - 1][0], line[k][2] - line[k - 1][2])));
    const n = Math.max(2, Math.ceil(long / step) + 1), points = new Float64Array(n * 6);
    for (let k = 0, i = 0; k < n; k++) {
      const s = (k / (n - 1)) * long;
      while (i + 2 < far.length && far[i + 1] < s) i++;
      const t = (s - far[i]) / (far[i + 1] - far[i] || 1), a = line[i], b = line[i + 1];
      points.set([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], k * 6);
      points[k * 6 + 5] = s;
    }
    for (let k = 0; k < n; k++) {
      const a = Math.max(0, k - 1) * 6, b = Math.min(n - 1, k + 1) * 6, x = points[b] - points[a], z = points[b + 2] - points[a + 2], l = Math.hypot(x, z) || 1;
      points[k * 6 + 3] = x / l; points[k * 6 + 4] = z / l;
    }
    this.points = points; this.long = long; this.count = n;
  }
  /** Where one is after `s` metres, and which way it goes: a yaw that brings x along the path. */
  spot(s: number): { at: P3; yaw: number } {
    const { points: p } = this, t = Math.min(this.count - 1.001, Math.max(0, (s / this.long) * (this.count - 1))), i = Math.floor(t), f = t - i, a = i * 6, mix = (c: number) => p[a + c] + (p[a + 6 + c] - p[a + c]) * f;
    return { at: [mix(0), mix(1), mix(2)], yaw: Math.atan2(-mix(4), mix(3)) };
  }
}
class Bent extends Shape {
  private out: P3 = [0, 0, 0];
  private readonly from: number; private readonly to: number;
  constructor(private readonly s: Shape, private readonly path: Path, like?: Bent, from = 0, to = 0) {
    super();
    if (like) { this.bounds = like.bounds; this.steep = like.steep; this.from = from; this.to = to; return; }
    // Only the part of the path it lies on, or a stone would be looked for all around a ring.
    const each = path.long / (path.count - 1);
    this.from = Math.max(0, Math.min(path.count - 2, Math.floor(s.bounds[0] / each) - 1)); this.to = Math.min(path.count - 1, Math.max(this.from + 1, Math.ceil(s.bounds[3] / each) + 1));
    const b = s.bounds, wide = Math.max(Math.abs(b[2]), Math.abs(b[5])) + Math.max(0, -b[0], b[3] - path.long), p = path.points;
    let turn = 0, climb = 0;
    const g: Bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let k = this.from; k <= this.to; k++) {
      const a = k * 6;
      for (let c = 0; c < 3; c++) { g[c] = Math.min(g[c], p[a + c]); g[c + 3] = Math.max(g[c + 3], p[a + c]); }
      if (k > this.from) { const l = p[a + 5] - p[a - 1] || 1; turn = Math.max(turn, Math.hypot(p[a + 3] - p[a - 3], p[a + 4] - p[a - 2]) / l); climb = Math.max(climb, Math.abs(p[a + 1] - p[a - 5]) / l); }
    }
    this.bounds = [g[0] - wide, g[1] + b[1], g[2] - wide, g[3] + wide, g[4] + b[4], g[5] + wide];
    this.steep = (s.steep * (1 + climb * 0.6)) / Math.max(0.4, 1 - turn * wide);
  }
  /** The straight place of a point. */
  private lay(x: number, y: number, z: number): void {
    const p = this.path.points, last = this.path.count - 1;
    let best = Infinity, at = this.from;
    for (let k = this.from; k <= this.to; k++) { const u = x - p[k * 6], v = z - p[k * 6 + 2], q = u * u + v * v; if (q < best) { best = q; at = k; } }
    const a = at * 6, u = x - p[a], v = z - p[a + 2];
    let along = u * p[a + 3] + v * p[a + 4];
    // Between two points, their directions are mixed: no step from one to the next.
    const next = along > 0 ? Math.min(last, at + 1) : Math.max(0, at - 1), b = next * 6, gap = Math.abs(p[b + 5] - p[a + 5]);
    let tx = p[a + 3], tz = p[a + 4], h = p[a + 1];
    if (gap) { const t = Math.min(1, Math.abs(along) / gap); tx += (p[b + 3] - tx) * t * 0.5; tz += (p[b + 4] - tz) * t * 0.5; h += (p[b + 1] - h) * t; along = u * tx + v * tz; }
    this.out[0] = p[a + 5] + along; this.out[1] = y - h; this.out[2] = v * tx - u * tz;
  }
  d(x: number, y: number, z: number): number { this.lay(x, y, z); return this.s.d(this.out[0], this.out[1], this.out[2]); }
  focus(x: number, y: number, z: number, r: number): Shape {
    const p = this.path.points;
    this.lay(x, y, z);
    const [s, h, w] = this.out, near = Math.abs(w) + r * 2.2;
    let from = this.to, to = this.from;
    for (let k = this.from; k <= this.to; k++) if (Math.hypot(x - p[k * 6], z - p[k * 6 + 2]) <= near + 0.2) { if (k < from) from = k; if (k > to) to = k; }
    if (from > to) { from = this.from; to = this.to; }
    return new Bent(this.s.focus(s, h, w, r * this.steep), this.path, this, from, to);
  }
}
