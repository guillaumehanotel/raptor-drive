import { noise } from '../architecture/clay/sdf';
import type { Builder, Look, P3 } from '../architecture/mesh';

/**
 * Hulls as a yard builds them: lines first (a stem, a run, sections between them), then plates laid along the strakes,
 * one by one. Frame of a ship: x from the stem to the stern, y up from the keel, z to the side.
 */
export interface Form {
  long: number; beam: number; depth: number;
  /** m, how far the stem leans back at the keel, the stern at its foot. */
  rake: number; counter: number;
  /** m the deck rises at the bow, at the stern. */
  sheer: [bow: number, stern: number];
  /** Shares of the length taken by the entrance and by the run, at the keel and at the deck. */
  bow: [low: number, high: number]; run: [low: number, high: number];
  /** m, the turn of the bilge. */
  bilge: number;
  /** How much the bow opens toward the deck. */
  flare: number;
}
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ROWS = 120, COLS = 56;

export class Hull {
  private readonly table: Float64Array;
  constructor(readonly form: Form) {
    this.table = new Float64Array((ROWS + 1) * (COLS + 1) * 3);
    const fine = 90;
    for (let i = 0; i <= ROWS; i++) {
      const t = i / ROWS, line: P3[] = [[this.along(t, 0), 0, 0]];
      for (let k = 0; k <= fine; k++) { const y = this.deckAt(t) * (k / fine) ** 1.35; line.push([this.along(t, y), y, this.half(t, y)]); }
      const far = [0];
      for (let k = 1; k < line.length; k++) far.push(far[k - 1] + Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1], line[k][2] - line[k - 1][2]));
      for (let j = 0, k = 0; j <= COLS; j++) {
        const s = (j / COLS) * far[far.length - 1];
        while (k + 2 < far.length && far[k + 1] < s) k++;
        const f = (s - far[k]) / (far[k + 1] - far[k] || 1);
        for (let c = 0; c < 3; c++) this.table[(i * (COLS + 1) + j) * 3 + c] = mix(line[k][c], line[k + 1][c], f);
      }
    }
  }
  /** m, the height of the deck at the side, `t` from the stem to the stern. */
  deckAt(t: number): number { const { depth, sheer: [bow, stern] } = this.form; return depth + bow * clamp(1 - t / 0.42) ** 2 + stern * clamp((t - 0.68) / 0.32) ** 2; }
  private along(t: number, y: number): number {
    const { long, rake, counter, depth } = this.form, up = clamp(y / depth, 0, 1.4), stem = rake * clamp(1 - up) ** 1.7 - rake * 0.25 * Math.max(0, up - 1), stern = counter * (1 - smooth(0.3, 0.86, up)) * (1 - 0.12 * up);
    // Amidships a frame stands upright.
    return long * t + stem * (1 - smooth(0, 0.42, t)) - stern * smooth(0.6, 1, t);
  }
  /** m from the middle to the skin. */
  half(t: number, y: number): number {
    const { beam, depth, bow, run, bilge, flare } = this.form, up = clamp(y / depth, 0, 1.25), e = clamp(t / mix(bow[0], bow[1], Math.min(1, up) ** 1.2)), r = clamp((1 - t) / mix(run[0], run[1], smooth(0.2, 0.85, up)));
    const front = 1 - (1 - e) ** mix(1.75, 2.7, Math.min(1, up)), back = (1 - (1 - r) ** mix(1.7, 2.3, up)) ** mix(1, 0.62, smooth(0.45, 0.9, up));
    const round = y < bilge ? 1 - (bilge - Math.sqrt(Math.max(0, bilge * bilge - (bilge - y) ** 2))) / (beam / 2) : 1, ends = 1 - Math.min(front, back), vee = clamp(ends * 1.5) ** 0.8;
    return (beam / 2) * front * back * mix(round, Math.min(1, 0.05 + (up / 0.8) ** 0.8), vee) * (1 + flare * (1 - front) * up * up);
  }
  /** A point of the skin: `t` from stem to stern, `u` from keel to deck along the plates. */
  at(t: number, u: number, side = 1, out = 0): P3 {
    const p = this.raw(t, u), a = out ? this.way(t, u) : null;
    return a ? [p[0] + a[0] * out, p[1] + a[1] * out, (p[2] + a[2] * out) * side] : [p[0], p[1], p[2] * side];
  }
  private raw(t: number, u: number): P3 {
    const a = clamp(t) * ROWS, b = clamp(u) * COLS, i = Math.min(ROWS - 1, Math.floor(a)), j = Math.min(COLS - 1, Math.floor(b)), f = a - i, g = b - j, w = COLS + 1, q = this.table, get = (c: number) => { const k = (i * w + j) * 3 + c, n = w * 3; return mix(mix(q[k], q[k + 3], g), mix(q[k + n], q[k + n + 3], g), f); };
    return [get(0), get(1), get(2)];
  }
  /** Outward, on the side z > 0. */
  way(t: number, u: number): P3 {
    const e = 0.008, a = this.raw(t + e, u), b = this.raw(t - e, u), c = this.raw(t, u + e), d = this.raw(t, u - e), p = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], q = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
    const n: P3 = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l = Math.hypot(...n) || 1, s = n[2] < -1e-6 || (Math.abs(n[2]) < 1e-6 && n[1] > 0) ? -1 : 1;
    return [(n[0] / l) * s, (n[1] / l) * s, (n[2] / l) * s];
  }
  /** Where the skin is at so many metres from the stem and from the keel. */
  find(x: number, y: number): [t: number, u: number] {
    let t = clamp(x / this.form.long), u = 0.7;
    for (let turn = 0; turn < 24; turn++) { const p = this.raw(t, u), up = this.raw(t, Math.min(1, u + 0.02)), dy = (up[1] - this.raw(t, Math.max(0, u - 0.02))[1]) / 0.04 || 1; t = clamp(t + ((x - p[0]) / this.form.long) * 0.9); u = clamp(u + clamp((y - p[1]) / Math.max(6, dy), -0.1, 0.1)); }
    return [t, u];
  }
}
export const smooth = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Something that weeps on the plates: rust under it, wider and fainter as it goes down. */
export interface Weep { x: number; y: number; /** m */ wide: number; long: number; /** 0..1 */ much?: number }
export interface Plating {
  strakes: number;
  /** m, length of a plate. */
  each: number;
  /** Paint of a strake, from the keel (0) to the deck (1). */
  paint(u: number, x: number): number;
  weeps?: Weep[];
  /** Openings, m from the stem and from the keel, on one side. */
  gaps?: { side: 1 | -1; x0: number; x1: number; y0: number; y1: number }[];
  /** Share of the plates that are gone; 0 for a ship that is lived in. */
  gone?: (t: number, u: number, side: number) => number;
  /** Heads of rivets within this distance from the stem, under this share of the girth, on the side z > 0. */
  rivets?: { from: number; to: number; under: number };
  wear?: number;
  inside?: number;
  sides?: readonly (1 | -1)[];
  /** Finer or coarser than usual. */
  fine?: number;
  /** m, how thick the plates look. */
  thick?: number;
  /** 0..1, the old line of the sea, m from the keel: salt on it. */
  tide?: number;
  /** Long strakes like those of a yard: the foot of each comes out over the one below, m; one paint from end to end, worked out at each point. */
  lap?: number;
  /** The side from which its seams are seen. */
  seen?: 1 | -1;
  /** Plates of another colour, where a repair was made: m from the stem, m from the keel. */
  /** Where two paints meet, share of the girth, m from the stem: drawn closer there. */
  cut?: (x: number) => number;
  patches?: readonly (readonly [x: number, y: number, color: number])[];
  /** Only this length of the ship, shares of it. */
  span?: [number, number];
}
const RUST = [0.2, 0.075, 0.035];
/** Plates over the lines, the strakes in and out by turns, joints never in line. */
export function plate(b: Builder, hull: Hull, { strakes, each, paint, weeps = [], gaps = [], gone, rivets, wear = 0.18, inside = 0x4a2a24, sides = [1, -1], fine = 1, thick = 0.035, tide, span = [-1, 2], lap = 0, patches = [], cut, seen = 1 }: Plating): void {
  const { long } = hull.form, count = Math.max(2, Math.round(long / each)), hue = (c: number) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
  for (const side of sides) for (let row = 0; row < strakes; row++) {
    const u0 = row / strakes, u1 = (row + 1) / strakes, shift = [0, 0.5, 0.25, 0.72][row % 4];
    for (let k = -1; k < count; k++) {
      const a = clamp((k + shift) / count), c = clamp((k + 1 + shift) / count);
      if (c - a < 0.004) continue;
      const tone = 1 + b.between(-0.13, 0.13) * (lap ? 0.22 : 1), warm = b.between(-0.05, 0.05) * (lap ? 0.4 : 1), mended = b.random() < 0.035 && !lap, own = lap ? wear : wear + b.between(-0.08, 0.14) + (mended ? -0.1 : 0), lost = b.random(), bow = b.between(-0.5, 0.5);
      if ((a + c) / 2 < span[0] || (a + c) / 2 >= span[1]) continue;
      if (gone && lost < gone((a + c) / 2, (u0 + u1) / 2, side)) continue;
      // What is left of the plate around an opening.
      let parts: [number, number, number, number][] = [[a, c, u0, u1]];
      for (const gap of gaps) if (gap.side === side) {
        const [t0] = hull.find(gap.x0, (gap.y0 + gap.y1) / 2), [t1] = hull.find(gap.x1, (gap.y0 + gap.y1) / 2), [, v0] = hull.find((gap.x0 + gap.x1) / 2, gap.y0), [, v1] = hull.find((gap.x0 + gap.x1) / 2, gap.y1), next: typeof parts = [];
        for (const [p, q, r, s] of parts) {
          if (q <= t0 || p >= t1 || s <= v0 || r >= v1) { next.push([p, q, r, s]); continue; }
          if (p < t0) next.push([p, t0, r, s]); if (q > t1) next.push([t1, q, r, s]);
          const l = Math.max(p, t0), m = Math.min(q, t1);
          if (r < v0) next.push([l, m, r, v0]); if (s > v1) next.push([l, m, v1, s]);
        }
        parts = next;
      }
      for (const [p, q, r, s] of parts) {
        if (q - p < 0.002 || s - r < 0.004) continue;
        const middle = hull.at((p + q) / 2, (r + s) / 2), x0 = hull.at(p, r)[0], x1 = hull.at(q, r)[0], y0 = hull.at(p, r)[1], y1 = hull.at(p, s)[1], wet = weeps.some((w) => w.x + w.wide > x0 && w.x - w.wide < x1 && w.y > y0 && w.y - w.long < y1);
        const ends = Math.min(p, 1 - q) < 0.16, turn = r < 0.55 && s > 0.25, nu = Math.max(1, Math.round((wet ? 11 : ends ? 5 : 2) * fine)), nv = Math.max(1, Math.round((lap && cut !== undefined && Math.min(cut(x0), cut(x1)) < s && Math.max(cut(x0), cut(x1)) > r ? 9 : wet ? 4 : turn ? 3 : 2) * fine));
        const patch = patches.find(([x, y]) => x > Math.min(x0, x1) && x < Math.max(x0, x1) && y > y0 && y < y1), base = hue(patch ? patch[2] : mended ? [0x9a4a34, 0x6b4a3a, 0x8d5a46][Math.floor(b.random() * 3)] : paint((r + s) / 2, middle[0])), out = lap ? 0.012 + (patch ? 0.05 : 0) : (row % 2 ? 0.032 : 0) + 0.012, g = -0.012 / each;
        const place = (t: number, u: number): P3 => { const x = t * long, dent = 0.045 * noise(x * 0.33, u * 9, side * 3 + 7) + 0.02 * noise(x * 1.1, u * 24, side + 1) + bow * 0.02; return hull.at(t, u, side, out + dent * (lap ? 0.6 : 1) + lap * clamp((s - u) / (s - r)) ** 1.5); };
        const colour = (fu: number, fv: number): number => {
          const t = p + (q - p) * (side > 0 ? fu : 1 - fu), u = r + (s - r) * fv, [x, y] = hull.at(t, u), own = lap && !patch ? hue(paint(u, x)) : base;
          let rust = 0, salt = 0;
          for (const w of weeps) { const down = (w.y - y) / w.long; if (down < -0.03 || down > 1) continue; const wide = w.wide * (0.45 + 0.75 * down), off = Math.abs(x - w.x + 0.12 * noise(y * 0.9, w.x, 1)) / wide; if (off < 1) rust = Math.max(rust, (1 - off * off) * (1 - down) ** 0.7 * (w.much ?? 0.8)); }
          if (tide !== undefined) salt = 0.55 * Math.exp(-(((y - tide - 0.12 * noise(x * 0.8, 3, 1)) / 0.22) ** 2)) + 0.12 * smooth(tide, tide - 2, y);
          const stain = Math.max(0, noise(x * 0.16, y * 0.34, side * 9) - 0.12) * 0.9 * Math.min(1, 0.45 + 0.6 * smooth(0.9, 0.2, u)); rust = Math.max(rust, stain * (lap ? 0.4 : 0.62));
          const l = tone * (0.96 + 0.2 * noise(x * 0.21, y * 0.5, side * 5)), pick = (c: number) => { let v = own[c] * l * (1 + (c === 0 ? warm : c === 2 ? -warm : 0)); v += (RUST[c] * 1.9 - v) * rust * 0.85; v += ([0.86, 0.8, 0.79][c] - v) * salt; return Math.round(clamp(v) * 255); };
          return (pick(0) << 16) | (pick(1) << 8) | pick(2);
        };
        const look: Look = { color: ((Math.round(base[0] * 235) << 16) | (Math.round(base[1] * 235) << 8) | Math.round(base[2] * 235)), kind: 'metal', wear: own, ghost: false };
        b.sheet((fu, fv) => place(p + g + (q - p - 2 * g) * (side > 0 ? fu : 1 - fu), r + (s - r) * fv), nu, nv, thick, look, { ...look, color: inside }, colour);
        // Where two plates meet, a line of shade: the strakes are read from the other end of the quay.
        if (lap && side === seen) {
          const dark = mixDark(base, 0.36), seam: Look = { color: dark, kind: 'metal', wear: 0.1, ghost: true }, high = 0.04 / Math.max(0.5, Math.hypot(hull.at(p, s)[1] - hull.at(p, r)[1], hull.at(p, s)[2] - hull.at(p, r)[2])), up = (t: number, u: number, o: number) => { const q = place(t, u), n = hull.way(t, u); return [q[0] + n[0] * o, q[1] + n[1] * o, q[2] + n[2] * o * side] as P3; };
          const tint = (fu: number) => { const t = p + (q - p) * (side > 0 ? fu : 1 - fu), [x] = hull.at(t, s); return mixDark(hue(paint(s - 0.004, x)), 0.5); };
          if (s < 0.995) b.sheet((fu, fv) => up(p + (q - p) * (side > 0 ? fu : 1 - fu), s - (s - r) * high * (1.6 - 1.6 * fv), 0.012), Math.max(2, Math.round(nu / 2)), 1, 0.004, seam, undefined, (fu) => tint(fu));
          if (p > 0.004) b.sheet((fu, fv) => up(p + (0.03 / long) * (side > 0 ? fu - 0.5 : 0.5 - fu), r + (s - r) * fv, 0.013), 1, 2, 0.004, seam, undefined, (_fu, fv) => mixDark(hue(paint(r + (s - r) * fv, hull.at(p, s)[0])), 0.62));
        }
        if (rivets && side > 0 && !b.far && middle[0] > rivets.from && middle[0] < rivets.to && s < rivets.under) { studs(b, hull, p, q, r + (s - r) * 0.09, out + lap * 0.85, lap ? hue(paint(r, middle[0])) : base, tone, lap ? 0.052 : 0.042); }
      }
    }
  }
}
const mixDark = (c: number[], k: number): number => (Math.round(clamp(c[0] * k + 0.01) * 255) << 16) | (Math.round(clamp(c[1] * k + 0.004) * 255) << 8) | Math.round(clamp(c[2] * k + 0.006) * 255);
/** A skin of nothing much just inside the plates: no light comes through the joints. `skip`: where it is open, in shares of the ship. */
export function liner(b: Builder, hull: Hull, a: number, c: number, look: Look, skip?: (t: number, u: number, side: number) => boolean): void {
  const n = Math.max(2, Math.round((c - a) * 44)), m = 12;
  for (const side of [1, -1] as const) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const t0 = a + ((c - a) * i) / n, t1 = a + ((c - a) * (i + 1)) / n, u0 = j / m, u1 = (j + 1) / m;
    if (skip?.((t0 + t1) / 2, (u0 + u1) / 2, side)) continue;
    b.sheet((u, v) => { const t = t0 + (t1 - t0) * (side > 0 ? u : 1 - u), w = u0 + (u1 - u0) * v, p = hull.at(t, w, side), k = p[2] * side < 0.16 ? 0 : -0.09; const q = hull.at(t, w, side, k); return q; }, 1, 1, 0.004, { ...look, ghost: true });
  }
}
/** A line of rivets along a lap: four faces each. */
function studs(b: Builder, hull: Hull, a: number, c: number, u: number, out: number, base: number[], tone: number, size = 0.042): void {
  const { long } = hull.form, count = Math.floor(((c - a) * long) / 0.42), color = (Math.round(clamp(base[0] * tone * 0.7) * 255) << 16) | (Math.round(clamp(base[1] * tone * 0.66) * 255) << 8) | Math.round(clamp(base[2] * tone * 0.66) * 255);
  for (let k = 0; k < count; k++) {
    const t = a + ((k + 0.5) / count) * (c - a), p = hull.at(t, u, 1, out + 0.03), n = hull.way(t, u);
    b.at(p, Math.atan2(n[0], n[2]), () => b.lathe([[size, 0], [size * 0.62, size * 0.5], [0, size * 0.62]], 4, { color, kind: 'metal', wear: 0.35, ghost: true, fine: true }), Math.PI / 2 - Math.asin(clamp(n[1], -1, 1)));
  }
}
/** Draws on the skin: x along the ship toward the stern on the side z > 0, y up along the plates, z outward. */
export function onHull(b: Builder, hull: Hull, x: number, y: number, side: 1 | -1, draw: () => void, upright = false): void {
  const [t, u] = hull.find(x, y), p = hull.at(t, u, side, 0.05), n = hull.way(t, u);
  b.at(p, Math.atan2(n[0], n[2] * side), draw, upright ? 0 : -Math.asin(clamp(n[1], -1, 1)));
}
/** A deck: from side to side, a little higher in the middle. `low`: m under the edge of the hull. */
export function deck(b: Builder, hull: Hull, t0: number, t1: number, low: number, look: Look, parts = 24, holes: { t0: number; t1: number; half: number }[] = []): void {
  const line = (t: number, v: number): P3 => { const [, u] = [0, 1], e = hull.at(t, u), y = e[1] - low, w = hull.half(t, Math.min(y, hull.deckAt(t))) - 0.06; return [e[0], y + 0.22 * (1 - (v * 2 - 1) ** 2), (v * 2 - 1) * w]; };
  const cuts = [t0, ...holes.flatMap(({ t0: a, t1: c }) => [a, c]), t1];
  for (let k = 0; k + 1 < cuts.length; k++) {
    const a = cuts[k], c = cuts[k + 1], hole = k % 2 ? holes[(k - 1) / 2] : null, n = Math.max(1, Math.round((parts * (c - a)) / (t1 - t0)));
    if (!hole) { b.sheet((u, v) => line(a + (c - a) * v, u), 4, n, 0.12, look); continue; }
    const cut = (t: number) => hole.half / (2 * Math.abs(line(t, 1)[2]));
    b.sheet((u, v) => { const t = a + (c - a) * v; return line(t, u * (0.5 - cut(t))); }, 2, n, 0.12, look);
    b.sheet((u, v) => { const t = a + (c - a) * v; return line(t, 0.5 + cut(t) + u * (0.5 - cut(t))); }, 2, n, 0.12, look);
  }
}
/** A line that follows the edge of the deck. */
export const gunwale = (hull: Hull, t0: number, t1: number, side: 1 | -1, up = 0, out = 0, parts = 40): P3[] => Array.from({ length: parts + 1 }, (_, k) => { const t = t0 + ((t1 - t0) * k) / parts, p = hull.at(t, 1, side); return [p[0], p[1] + up, p[2] + out * side]; });
