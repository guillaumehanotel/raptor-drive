import * as THREE from 'three';
import { arch, bent, curve, disc, rectangle, type Builder, type Look, type P2, type P3 } from './mesh';
import * as parts from './parts';

const P = parts.PAINT;
export const TOWN = { road: 0x8a7f76, seam: 0x4a423d, curb: 0xc2ae90, walk: 0xcdb994, bed: 0x8d7a62, water: 0x2f7f86 } as const;
type XZ = [x: number, z: number];

/** The middle line of a street. `s`: m along it. `off`: m to its left, which is +x when it runs along +z. */
export class Way {
  readonly length: number;
  private readonly spots: THREE.Vector3[];
  private readonly gap: number;
  private readonly box: [number, number, number, number];
  constructor(points: XZ[], step = 0.5) {
    const line = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
    this.length = line.getLength();
    const count = Math.ceil(this.length / step);
    line.arcLengthDivisions = count * 2;
    this.spots = line.getSpacedPoints(count);
    this.gap = this.length / count;
    const xs = this.spots.map(({ x }) => x), zs = this.spots.map(({ z }) => z);
    this.box = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  }
  at(s: number): { x: number; z: number; dx: number; dz: number } {
    const { spots, gap } = this, k = Math.max(0, Math.min(spots.length - 2, Math.floor(s / gap))), a = spots[k], b = spots[k + 1], before = spots[Math.max(0, k - 1)], after = spots[Math.min(spots.length - 1, k + 2)], t = s / gap - k;
    // The turn is spread along the piece: no angle between two pieces.
    const dx = (b.x - before.x) * (1 - t) + (after.x - a.x) * t, dz = (b.z - before.z) * (1 - t) + (after.z - a.z) * t, long = Math.hypot(dx, dz);
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: dx / long, dz: dz / long };
  }
  beside(s: number, off: number): XZ { const { x, z, dx, dz } = this.at(s); return [x + dz * off, z - dx * off]; }
  heading(s: number): number { const { dx, dz } = this.at(s); return Math.atan2(dx, dz); }
  /** null when farther than `reach`. */
  locate(x: number, z: number, reach: number): { s: number; off: number } | null {
    const { spots, gap, box: [x0, x1, z0, z1] } = this;
    if (x < x0 - reach || x > x1 + reach || z < z0 - reach || z > z1 + reach) return null;
    let best = Infinity, k = 0;
    for (let i = 0; i < spots.length; i += 6) { const d = (spots[i].x - x) ** 2 + (spots[i].z - z) ** 2; if (d < best) [best, k] = [d, i]; }
    for (let i = Math.max(0, k - 6), end = Math.min(spots.length - 1, k + 6), from = i; i <= end; i++) { const d = (spots[i].x - x) ** 2 + (spots[i].z - z) ** 2; if (d < best || i === from) if (d <= best) [best, k] = [d, i]; }
    const { x: ax, z: az, dx, dz } = this.at(k * gap), along = (x - ax) * dx + (z - az) * dz, off = (x - ax) * dz - (z - az) * dx;
    return Math.abs(off) > reach || ((k === 0 || k === spots.length - 1) && Math.abs(along) > gap + 1) ? null : { s: k * gap + along, off };
  }
}
export type Level = (x: number, z: number) => number;

/** A band along a street, from `a` to `b` m beside it, `up` m over the land. */
export function band(b: Builder, way: Way, level: Level, [s0, s1]: [number, number], a: [off: number, up: number], c: [off: number, up: number], look: Look, step = 2.5): void {
  const [lo, hi] = a[0] < c[0] ? [a, c] : [c, a], n = Math.max(1, Math.round((s1 - s0) / step));
  b.sheet((u, v) => { const s = s0 + (s1 - s0) * v, off = hi[0] + (lo[0] - hi[0]) * u, [x, z] = way.beside(s, off), [mx, mz] = way.beside(s, 0); return [x, level(mx, mz) + hi[1] + (lo[1] - hi[1]) * u, z]; }, 1, n, 0.12, look);
}
/** An upright band. `face`: +1 looks to the left of the street. */
export function wallBand(b: Builder, way: Way, level: Level, [s0, s1]: [number, number], off: number, low: number, high: number, face: number, look: Look, step = 2.5): void {
  const n = Math.max(1, Math.round((s1 - s0) / step));
  b.sheet((u, v) => { const s = s0 + (s1 - s0) * (face > 0 ? 1 - v : v), [x, z] = way.beside(s, off), [mx, mz] = way.beside(s, 0); return [x, level(mx, mz) + high + (low - high) * u, z]; }, 1, n, 0.05, look);
}

export const STREET = { gutter: 0.66, rim: 0.98, road: 6.1, curb: 6.36, front: 9.1, deep: 0.85, walk: 0.16 };

/** The street of La Corolle: two lanes, an open channel between them, pavements. */
export function carriageway(b: Builder, way: Way, level: Level, span: [number, number], covered: [number, number][]): void {
  const { gutter, rim, road, curb, front, deep, walk } = STREET, stone: Look = { color: TOWN.curb, kind: 'stone', wear: 0.05 };
  for (const side of [-1, 1]) {
    band(b, way, level, span, [side * rim, 0.0], [side * (road + 0.02), -0.05], { color: TOWN.road, kind: 'stone', wear: 0.1 });
    band(b, way, level, span, [side * gutter, 0.035], [side * (rim + 0.01), 0.035], stone);
    wallBand(b, way, level, span, side * gutter, -deep, 0.035, -side, { color: TOWN.bed, kind: 'stone', wear: 0.35 });
    wallBand(b, way, level, span, side * (rim + 0.01), -0.05, 0.035, side, { ...stone, ghost: true });
    band(b, way, level, span, [side * road, walk], [side * curb, walk], stone);
    wallBand(b, way, level, span, side * road, -0.12, walk, -side, stone);
    band(b, way, level, span, [side * curb, walk - 0.004], [side * (front + 0.7), walk + 0.03], { color: TOWN.walk, kind: 'stone', wear: 0 });
    // Joints: of the pavement, of the slabs of the road.
    if (!b.far) for (let s = span[0] + 1; s < span[1]; s += 1.9) joint(b, way, level, s, side * curb, side * (front - 0.05), walk + 0.004, walk + 0.034);
    if (!b.far) for (let s = span[0] + 3; s < span[1]; s += 6.3) joint(b, way, level, s, side * rim, side * road, -0.004, -0.047);
    if (!b.far) for (let s = span[0] + 0.5; s < span[1]; s += 1.25) joint(b, way, level, s, side * (gutter + 0.02), side * rim, 0.041);
    for (const [k, off] of [2.75, 4.5].entries()) if (!b.far) for (let s = span[0]; s < span[1] - 6; s += 6.3) if (b.random() < (k ? 0.3 : 0.5)) crackLine(b, way, level, s, side * off, b.between(3, 9));
  }
  band(b, way, level, span, [-gutter, -deep + 0.06], [gutter, -deep + 0.06], { color: TOWN.bed, kind: 'stone', wear: 0.5, ghost: true });
  // A wheel or a foot goes down by a step, not into a trap: this floor is not drawn.
  const n = Math.round((span[1] - span[0]) / 2.5);
  for (let k = 0; k < n; k++) {
    const s = span[0] + ((k + 0.5) * (span[1] - span[0])) / n, { x, z } = way.at(s);
    b.at([x, level(x, z) - 0.33, z], way.heading(s), () => b.at([0, 0, 0], 0, () => b.stopPlate(gutter * 2, (span[1] - span[0]) / n + 0.05), -Math.PI / 2));
  }
  for (const [s, long] of covered) plate(b, way, level, s, long);
}
function joint(b: Builder, way: Way, level: Level, s: number, from: number, to: number, y0: number, y1 = y0): void {
  const { x, z } = way.at(s), a = way.beside(s, from), c = way.beside(s, to), y = level(x, z);
  b.tube([[a[0], y + y0 - 0.012, a[1]], [c[0], y + y1 - 0.012, c[1]]], 0.015, 4, { color: TOWN.seam, kind: 'plain', ghost: true, fine: true }, false);
}
function crackLine(b: Builder, way: Way, level: Level, s: number, off: number, long: number): void {
  const line: P3[] = [];
  let o = off;
  for (let t = 0; t <= long; t += 0.55) { const [x, z] = way.beside(s + t, o), [mx, mz] = way.beside(s + t, 0), side = Math.abs(o), y = -0.05 * (side - STREET.rim) / (STREET.road - STREET.rim); line.push([x, level(mx, mz) + y - 0.012, z]); o += b.between(-0.22, 0.22); }
  b.tube(line, (t) => 0.026 * Math.sin(Math.PI * (0.1 + 0.8 * t)), 4, { color: TOWN.seam, kind: 'plain', ghost: true, fine: true }, false);
}
/** Riveted sheet over the channel: toc-toc under the wheels. */
export function plate(b: Builder, way: Way, level: Level, s: number, long = 2.6): void {
  const { x, z } = way.at(s), y = level(x, z), w = 2.5;
  b.at([x, y + 0.045, z], way.heading(s) + b.between(-0.02, 0.02), () => {
    b.box(w, 0.045, long, { color: P.brick, kind: 'metal', wear: 0.3, bevel: 0.015 }, 0.04);
    for (const side of [-1, 1]) b.at([side * w * 0.35, 0.045, 0], 0, () => b.box(0.09, 0.03, long - 0.1, { color: P.rust, kind: 'metal', ghost: true, fine: true, bevel: 0.01 }));
    for (const side of [-1, 1]) for (let k = 0; k <= Math.round(long / 0.32); k++) b.at([side * (w / 2 - 0.09), 0.045, -long / 2 + 0.1 + (k * (long - 0.2)) / Math.round(long / 0.32)], 0, () => b.lathe([[0.035, 0], [0.025, 0.018], [0, 0.022]], 6, { color: P.iron, kind: 'metal', ghost: true, fine: true }));
    // Lozenges, so that nobody slips.
    if (!b.far) for (let i = 0; i < 6; i++) for (let j = 0; j < Math.floor(long / 0.3); j++) b.at([-0.7 + i * 0.28, 0.046, -long / 2 + 0.2 + j * 0.3], (i + j) % 2 ? 0.7 : -0.7, () => b.box(0.14, 0.008, 0.03, { color: P.copper, kind: 'metal', ghost: true, fine: true, bevel: 0 }));
  });
}

/** Corrugated, hung on a wall at y = 0, falling outwards. */
export function redRoof(b: Builder, w: number, out: number, drop: number, tint: number = P.brick): void {
  const waves = Math.round(w / 0.42);
  b.sheet((u, v) => [(0.5 - u) * w, -drop * v ** 1.35 + 0.035 * Math.sin(u * waves * Math.PI * 2), v * out], b.far ? 4 : waves * 4, 5, 0.03, { color: tint, kind: 'metal', wear: 0.12 }, { color: P.wood, kind: 'wood' });
  if (!b.far) for (let k = 0; k <= Math.round(w / 1.6); k++) b.at([-w / 2 + 0.1 + (k * (w - 0.2)) / Math.round(w / 1.6), 0, 0], 0, () => b.tube([[0, -0.12, 0], [0, -0.12 - drop * 0.4, out * 0.5], [0, -0.12 - drop, out - 0.05]], 0.045, 4, { color: P.plank, kind: 'wood', ghost: true, fine: true }));
}

/** An arcade over the pavement: one walks under it. The wall behind is at z = 0, the arches at z = `out`. */
export function gallery(b: Builder, w: number, look: { hue: number; accent: number; out?: number; h?: number; roof?: boolean; terrace?: boolean }): void {
  const { hue, accent, out = 2.75, h = 4.3, roof = true, terrace = false } = look, count = Math.max(1, Math.round(w / 4.4)), bay = w / count, skin: Look = { color: hue, bevel: 0.05 };
  const holes = Array.from({ length: count }, (_, k) => arch(bay - 0.75, h - 0.6, ((k + 0.5) / count - 0.5) * w, 0.02, Math.min(1.75, bay / 2 - 0.4), 16)), eyes = Array.from({ length: Math.max(0, count - 1) }, (_, k) => disc(0.2, ((k + 1) / count - 0.5) * w, h - 0.75, 14));
  b.at([0, 0, out - 0.42], 0, () => b.slab(rectangle(w, h, 0, 0, h / 2), 0.42, skin, [...holes, ...eyes]));
  for (let k = 0; k <= count; k++) b.at([Math.max(-w / 2 + 0.2, Math.min(w / 2 - 0.2, (k / count - 0.5) * w)), 0, out - 0.21], 0, () => b.box(k && k < count ? 0.84 : 0.44, 0.75, 0.52, { color: accent, wear: 0.15, bevel: 0.03, ghost: true }));
  b.at([0, h - 0.18, out / 2 - 0.1], 0, () => b.box(w, 0.18, out + 0.1, { ...skin, bevel: 0.03 }));
  for (let k = 0; k < count; k++) { const x = ((k + 0.5) / count - 0.5) * w; parts.pendant(b, [x, h - 0.2, out / 2 - 0.1], 0.6, 1.05, 6.5); }
  for (let k = 1; k < count; k++) b.at([(k / count - 0.5) * w, h - 1.5, 0], 0, () => b.at([-0.12, 0, 0], Math.PI / 2, () => b.slab([[0, 0], [0, 1.3], [-out + 0.42, 1.3], [-out + 0.42, 0.35], [-out * 0.7, 0.95], [-out * 0.35, 1.0]], 0.24, { ...skin, ghost: true })));
  if (roof) {
    b.at([0, h + 1.15, 0], 0, () => redRoof(b, w + 0.1, out + 1.25, 1.35, accent === P.red ? P.brick : accent));
    for (let k = 0; k <= count; k++) b.at([Math.max(-w / 2 + 0.15, Math.min(w / 2 - 0.15, (k / count - 0.5) * w)) - 0.09, h, 0], -Math.PI / 2, () => b.slab([[0.1, 0], [out + 0.3, 0], [out + 0.9, 0.0], [0.1, 0.95]], 0.18, { color: hue, ghost: true }), 0);
  }
  if (terrace) { b.at([0, h, out - 0.2], 0, () => b.box(w, 0.5, 0.34, { ...skin, bevel: 0.07 })); b.at([0, h, out - 0.62], 0, () => parts.bed(b, w * 0.9, 0.45, 0)); for (let k = 0; k < w / 1.9; k++) parts.vines(b, [b.between(-w / 2, w / 2 - 1), h + 0.48, out - 0.02], b.between(0.5, 1.2), b.between(0.6, 2)); }
}

/** What lives under the arches of a house on arcades: doors, lit panes, benches, somebody's things. The front is at z = 0. */
export function underArches(b: Builder, w: number, d: number, accent: number): void {
  const count = Math.max(1, Math.round((w - 1.2) / 4)), back = -0.34 - Math.min(d - 0.9, 4.2) + 0.13;
  for (let k = 0; k < count; k++) b.at([((k + 0.5) / count - 0.5) * (w - 1.3), 0, back], 0, () => {
    const kind = (k + Math.floor(b.random() * 2)) % 3;
    if (kind === 0) { b.at([-0.5, 0.02, 0], 0, () => { b.slab(arch(1.45, 2.5, 0, 0, 0.6, 12), 0.05, { color: P.chalk, bevel: 0.02, ghost: true }); b.at([0, 0, 0.05], 0, () => b.slab(arch(1.1, 2.3, 0, 0, 0.5, 12), 0.05, { color: accent, kind: 'wood', ghost: true }, [disc(0.2, 0, 1.6, 14)])); b.at([0, 0, 0.055], 0, () => b.slab(disc(0.2, 0, 1.6, 14), 0.02, { color: P.glass, kind: 'glass', glow: 0.8, ghost: true, front: true, bevel: 0 })); }); parts.pot(b, [0.75, 0.02, 0.45], 0.6); b.at([1.25, 0.02, 0.5], 0, () => parts.barrel(b, P.turquoise)); }
    else if (kind === 1) { b.at([0, 0.9, 0.03], 0, () => parts.glazing(b, arch(2.1, 1.7, 0, 0, 0.7, 12), { bars: [4, 3], lit: 1, frame: P.wood })); b.at([0, 0.02, 0.5], 0, () => { b.at([0, 0.4, 0], 0, () => b.box(2, 0.07, 0.42, { color: P.wood, kind: 'wood' })); for (const s of [-0.8, 0.8]) b.at([s, 0, 0], 0, () => b.box(0.09, 0.4, 0.36, { color: P.iron, kind: 'metal' })); }); }
    else { b.at([0.2, 1.75, 0.02], 0, () => parts.emblem(b, b.pick(['leaf', 'sun', 'flower', 'wheel'] as const), 1.5, 1.2, b.pick([P.rust, P.sea, P.brick]))); for (const [x, y, t] of [[-0.9, 0.02, 0.1], [-0.25, 0.02, 0.4], [-0.6, 0.62, 0.2]]) b.at([x, y, 0.6], t, () => parts.crate(b, 0.6, y ? P.gold : 0)); b.at([0.8, 0.02, 0.5], 0, () => parts.barrel(b, P.red)); }
  });
}
/** A blind wall that somebody has painted, facing +z, on y = 0. */
export function mural(b: Builder, w: number, h: number, accent: number): void {
  b.at([0, 0, 0], 0, () => b.slab(rectangle(w, 1.1, 0, 0, 0.55), 0.03, { color: accent, wear: 0.15, ghost: true, front: true }));
  b.at([0, h * 0.36, 0.02], 0, () => parts.mark(b, 'fan', Math.min(w * 0.42, h * 0.5), accent));
}

/** Sand that the wind has pushed against something: against the wall when `lean`, else all round. */
export function drift(b: Builder, w: number, d: number, h: number, lean = false): void {
  const bump = b.between(0, 6);
  b.sheet((u, v) => {
    const x = (u - 0.5) * w, side = Math.sin(Math.PI * u) ** 0.8;
    if (lean) return [-x, h * side * (1 - v) ** 1.6 * (0.8 + 0.3 * Math.sin(u * 9 + bump)) - 0.05, v * d * (0.55 + 0.5 * side)];
    const t = v * 2 - 1;
    return [-x, h * side * Math.max(0, 1 - Math.abs(t) ** (t > 0 ? 1.4 : 2.4)) * (0.85 + 0.2 * Math.sin(u * 7 + bump)) - 0.05, t * d * 0.5 * (0.5 + 0.5 * side) + 0.3 * Math.sin(u * 5 + bump)];
  }, 18, lean ? 7 : 12, 0.06, { color: 0xcf9f68, kind: 'plain', ghost: h < 0.3 });
}

/** Bark that twists: a root one drives under. `path` in m, thick at its start. */
export function greatRoot(b: Builder, path: P3[], thick: number, end = 0.25, strands = 5): void {
  const line = curve(path, path.length * 9), core: Look = { color: 0x7a5238, kind: 'wood', wear: 0.05 }, size = (t: number) => thick * (1 + (end - 1) * t);
  b.tube(line, (t) => size(t) * 0.8 * (1 + 0.08 * Math.sin(t * 40)), 12, core);
  // Thinner ones wind about it, and leave it at times.
  for (let k = 0; k < strands; k++) {
    const own = b.between(0.28, 0.46), from = b.between(0, 0.12), to = b.between(0.75, 1), turns = b.between(0.6, 1.5) * b.pick([-1, 1]), start = (k / strands) * 6.28;
    const twist: P3[] = [];
    for (let i = 0; i <= 44; i++) {
      const t = from + ((to - from) * i) / 44, n = Math.min(line.length - 2, Math.floor(t * (line.length - 1))), p = line[n], q = line[n + 1], a = start + t * turns * 6.28, r = size(t) * (0.72 + 0.2 * Math.sin(t * 13 + k));
      const way = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(), side = new THREE.Vector3(-way.z, 0, way.x).normalize(), up = new THREE.Vector3().crossVectors(side, way);
      twist.push([p[0] + (side.x * Math.cos(a) + up.x * Math.sin(a)) * r, p[1] + (side.y * Math.cos(a) + up.y * Math.sin(a)) * r, p[2] + (side.z * Math.cos(a) + up.z * Math.sin(a)) * r]);
    }
    b.tube(twist, (t) => size(from + (to - from) * t) * own * (0.9 + 0.25 * Math.sin(t * 17 + k)), 7, { color: b.pick([0x86603f, 0x6d482f, 0x946b48]), kind: 'wood', wear: 0.05, ghost: true });
  }
}
/** Lies about where the ground has been broken. */
export function rubble(b: Builder, r: number, count: number, tint: number = TOWN.walk): void {
  for (let k = 0; k < count; k++) { const a = b.random() * 6.28, d = r * Math.sqrt(b.random()), s = b.between(0.12, 0.62) * (1 - 0.5 * (d / r)); b.at([Math.sin(a) * d, -0.06, Math.cos(a) * d], b.random() * 6, () => b.slab(Array.from({ length: 6 }, (_, i) => { const t = (i / 6) * 6.28, l = s * b.between(0.65, 1); return [Math.cos(t) * l, Math.sin(t) * l] as P2; }), s * 0.6, { color: k % 3 ? tint : TOWN.road, kind: 'stone', wear: 0.2, ghost: s < 0.3 }), b.between(-2.2, -0.9), b.between(-0.4, 0.4)); }
}
/** The great blue conduit, with its flanges. */
export function conduit(b: Builder, path: P3[], r = 0.55, tint: number = P.blue): void {
  b.tube(bent(path, r * 4), r, 18, { color: tint, kind: 'metal', wear: 0.18 });
  for (let k = 0; k + 1 < path.length; k++) {
    const a = new THREE.Vector3(...path[k]), way = new THREE.Vector3(...path[k + 1]).sub(a), long = way.length(), count = Math.max(1, Math.round(long / 5));
    way.normalize();
    for (let n = 0; n <= count; n++) { const p = a.clone().addScaledVector(way, Math.min(long - r * 0.3, Math.max(r * 0.3, (n / count) * long))); for (const t of [-0.09, 0.09]) b.tube([[p.x + way.x * (t - 0.05), p.y + way.y * (t - 0.05), p.z + way.z * (t - 0.05)], [p.x + way.x * (t + 0.05), p.y + way.y * (t + 0.05), p.z + way.z * (t + 0.05)]], r * 1.22, 18, { color: P.rust, kind: 'metal', wear: 0.2, ghost: true }); }
  }
}
