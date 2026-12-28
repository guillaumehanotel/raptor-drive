/**
 * The lettering of the map, drawn stroke by stroke: capitals on a skeleton, 10 units high, 0 at their top. The same bones make the
 * printed names, with the slabs of a wood type, and the hand of Pete, who holds a pencil as a cactus can. No page here: the tool
 * that prints the sheet reads it too.
 */
const BONES: Record<string, [width: number, path: string]> = {
  A: [8, 'M0 10L4 0L8 10M1.5 6.7L6.5 6.7'], B: [7, 'M0 0L0 10M0 0L3.4 0C6.9 0 6.9 4.7 3.4 4.7L0 4.7M3.4 4.7C8.2 4.7 8.2 10 3.4 10L0 10'],
  C: [7.4, 'M7.2 2.2C6.5 .8 5.4 0 4.1 0C1.4 0 0 2.2 0 5C0 7.8 1.4 10 4.1 10C5.4 10 6.5 9.2 7.2 7.8'], D: [7.6, 'M0 0L0 10L3 10C6.2 10 7.6 8 7.6 5C7.6 2 6.2 0 3 0L0 0'],
  E: [6, 'M6 0L0 0L0 10L6 10M0 4.8L4.8 4.8'], F: [5.8, 'M5.8 0L0 0L0 10M0 4.9L4.6 4.9'],
  G: [7.8, 'M7.3 2.2C6.6 .8 5.5 0 4.1 0C1.4 0 0 2.2 0 5C0 7.8 1.4 10 4.1 10C5.7 10 7 9.4 7.7 8.4L7.7 5.6L4.8 5.6'], H: [7.4, 'M0 0L0 10M7.4 0L7.4 10M0 4.9L7.4 4.9'],
  I: [0, 'M0 0L0 10'], J: [5, 'M5 0L5 7C5 9 4 10 2.5 10C1 10 0 9.1 0 7.4'], K: [7, 'M0 0L0 10M6.6 0L0 6M2.3 4L7 10'], L: [5.6, 'M0 0L0 10L5.6 10'],
  M: [9.2, 'M0 10L.7 0L4.6 7.2L8.5 0L9.2 10'], N: [7.6, 'M0 10L0 0L7.6 10L7.6 0'], O: [8.4, 'M4.2 0C1.5 0 0 2.2 0 5C0 7.8 1.5 10 4.2 10C6.9 10 8.4 7.8 8.4 5C8.4 2.2 6.9 0 4.2 0Z'],
  P: [6.8, 'M0 10L0 0L3.6 0C7.9 0 7.9 5.5 3.6 5.5L0 5.5'], Q: [8.4, 'M4.2 0C1.5 0 0 2.2 0 5C0 7.8 1.5 10 4.2 10C6.9 10 8.4 7.8 8.4 5C8.4 2.2 6.9 0 4.2 0ZM5.2 7.2L8.8 11'],
  R: [7.2, 'M0 10L0 0L3.6 0C7.9 0 7.9 5.3 3.6 5.3L0 5.3M3.6 5.3L7.2 10'], S: [6.6, 'M6.2 2C5.6 .7 4.6 0 3.3 0C1.6 0 .3 1 .3 2.5C.3 5.6 6.6 4.2 6.6 7.4C6.6 9 5.2 10 3.4 10C1.8 10 .5 9.3 0 7.9'],
  T: [7, 'M0 0L7 0M3.5 0L3.5 10'], U: [7.4, 'M0 0L0 6.4C0 8.8 1.4 10 3.7 10C6 10 7.4 8.8 7.4 6.4L7.4 0'], V: [7.6, 'M0 0L3.8 10L7.6 0'], W: [11, 'M0 0L2.7 10L5.5 1.8L8.3 10L11 0'],
  X: [7.2, 'M0 0L7.2 10M7.2 0L0 10'], Y: [7.2, 'M0 0L3.6 5.2L7.2 0M3.6 5.2L3.6 10'], Z: [6.6, 'M0 0L6.6 0L0 10L6.6 10'], Œ: [11, 'M5.4 0C1.7 0 0 2.2 0 5C0 7.8 1.7 10 5.4 10M11 0L5.4 0L5.4 10L11 10M5.4 4.8L9.8 4.8'],
  0: [6.8, 'M3.4 0C1.1 0 0 2.2 0 5C0 7.8 1.1 10 3.4 10C5.7 10 6.8 7.8 6.8 5C6.8 2.2 5.7 0 3.4 0Z'], 1: [3, 'M0 2L3 0L3 10'], 2: [6.2, 'M.2 2.6C.4 1 1.5 0 3.1 0C4.8 0 6 1 6 2.7C6 5 2.6 6.8 0 10L6.2 10'],
  3: [6.2, 'M.2 1.8C.8 .6 1.8 0 3 0C6.6 0 6.8 4.6 2.6 4.7C7.4 4.8 7.2 10 3 10C1.6 10 .6 9.3 0 8.1'], 4: [7, 'M5 10L5 0L0 7L7 7'], 5: [6.2, 'M5.7 0L.9 0L.5 4.6C1.2 4 2 3.7 3 3.7C5 3.7 6.2 5 6.2 6.8C6.2 8.7 4.9 10 3 10C1.6 10 .6 9.4 0 8.2'],
  6: [6.4, 'M5.6 1C5 .3 4.4 0 3.6 0C1.2 0 0 2.6 0 6C0 8.6 1.2 10 3.2 10C5.2 10 6.4 8.7 6.4 6.9C6.4 5 5.2 3.9 3.4 3.9C1.7 3.9 .5 4.9 0 6.4'], 7: [6.2, 'M0 0L6.2 0L2.2 10'],
  8: [6.6, 'M3.3 4.6C1.4 4.6 .5 3.7 .5 2.3C.5 .9 1.6 0 3.3 0C5 0 6.1 .9 6.1 2.3C6.1 3.7 5.2 4.6 3.3 4.6C1.2 4.6 0 5.7 0 7.3C0 9 1.3 10 3.3 10C5.3 10 6.6 9 6.6 7.3C6.6 5.7 5.4 4.6 3.3 4.6'],
  9: [6.4, 'M.8 9C1.4 9.7 2 10 2.8 10C5.2 10 6.4 7.4 6.4 4C6.4 1.4 5.2 0 3.2 0C1.2 0 0 1.3 0 3.1C0 5 1.2 6.1 3 6.1C4.7 6.1 5.9 5.1 6.4 3.6'],
  '’': [1, 'M1 0L.2 2.6'], '-': [3.6, 'M0 5.6L3.6 5.6'], '–': [6, 'M0 5.6L6 5.6'], '.': [.3, 'M0 9.7L.3 9.9'], ',': [1, 'M.9 9.2L.1 11.4'], '!': [.3, 'M0 0L0 6.8M0 9.7L.3 9.9'], ':': [.3, 'M0 4.4L.3 4.6M0 9.4L.3 9.6'],
  '?': [5.4, 'M0 2.4C.2 .9 1.2 0 2.7 0C4.3 0 5.4 1 5.4 2.6C5.4 4.8 2.7 4.8 2.7 7.2M2.6 9.7L2.9 9.9'], '/': [4, 'M4 -.6L0 10.6'], '+': [5, 'M0 5.4L5 5.4M2.5 2.9L2.5 7.9'], '×': [4.4, 'M0 3.4L4.4 7.8M4.4 3.4L0 7.8'], '…': [5, 'M0 9.7L.3 9.9M2.3 9.7L2.6 9.9M4.6 9.7L4.9 9.9'], '%': [8, 'M7.4 0L.6 10M1.8 0C.6 0 0 .9 0 2C0 3.1 .6 4 1.8 4C3 4 3.6 3.1 3.6 2C3.6 .9 3 0 1.8 0ZM6.2 6C5 6 4.4 6.9 4.4 8C4.4 9.1 5 10 6.2 10C7.4 10 8 9.1 8 8C8 6.9 7.4 6 6.2 6Z'], '°': [2.6, 'M1.3 0C.4 0 0 .6 0 1.3C0 2 .4 2.6 1.3 2.6C2.2 2.6 2.6 2 2.6 1.3C2.6 .6 2.2 0 1.3 0Z'], '(': [2, 'M2 -.8C-.4 3 -.4 7 2 10.8'], ')': [2, 'M0 -.8C2.4 3 2.4 7 0 10.8'],
};
/** Over the letter, from its middle. */
const ACCENTS: Record<string, string> = { '\u0301': 'M-.9 -1.4L1 -3.2', '\u0300': 'M.9 -1.4L-1 -3.2', '\u0302': 'M-1.7 -1.4L0 -3.1L1.7 -1.4', '\u0308': 'M-1.5 -2.2L-1.3 -2M1.3 -2.2L1.5 -2', '\u0327': 'M.2 10L-.2 11.2C1.6 11.2 1.4 13 -.8 12.7' };
const SPACE = 4.6, GAP = 2.7;

export type Stroke = { points: number[]; open: boolean };
const parsed = new Map<string, Stroke[]>();
/** The curves as short straight pieces. */
export function strokes(path: string): Stroke[] {
  const known = parsed.get(path);
  if (known) return known;
  const out: Stroke[] = [];
  let now: Stroke | null = null;
  for (const [, letter, rest] of path.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
    const n = (rest.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
    if (letter === 'M') out.push(now = { points: n, open: true });
    else if (letter === 'L') now!.points.push(...n);
    else if (letter === 'Z') now!.open = false;
    else for (let q = 0; q < n.length; q += 6) { const p = now!.points, x = p[p.length - 2], y = p[p.length - 1]; for (let k = 1; k <= 7; k++) { const t = k / 7, u = 1 - t; p.push(u * u * u * x + 3 * u * u * t * n[q] + 3 * u * t * t * n[q + 2] + t * t * t * n[q + 4], u * u * u * y + 3 * u * u * t * n[q + 1] + 3 * u * t * t * n[q + 3] + t * t * t * n[q + 5]); } }
  }
  parsed.set(path, out);
  return out;
}

const upper = (text: string): string => text.replace(/'/g, '’').replace(/œ/g, 'Œ').toUpperCase().replace(/Œ/g, 'Œ').normalize('NFD');
/** Letters that have no drawing. */
export const missing = (text: string): string[] => [...new Set([...upper(text)].filter((c) => !/\s/.test(c) && !(c in BONES) && !(c in ACCENTS)))];

/** Same seed, same writing. */
export function dice(seed: number): () => number { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }
export const seedOf = (text: string): number => { let h = 7; for (const c of text) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return h; };

export interface Pen {
  /** Height of a capital. */
  size: number;
  x?: number; y?: number;
  /** What `x` is. `y` is always the baseline. */
  anchor?: 'start' | 'middle' | 'end';
  /** More room between two letters, in tenths of their height. */
  track?: number;
  /** Radians. */
  turn?: number;
  /** Leans to the right: 0.2 for the names of waters. */
  slant?: number;
  /** 1 = narrow as it is drawn; less is narrower. */
  wide?: number;
  /** Bars at the ends of the strokes, in tenths of the height on each side. */
  slab?: number;
  /** 0 = printed, 1 = the hand of Pete. */
  shake?: number;
  seed?: number;
  /** A line the letters stand on, in place of x and y: x, z in turn. The text is set in its middle. */
  along?: readonly (readonly [number, number])[];
}
export function widthOf(text: string, { size, track = 0, wide = 1, slab = 0 }: Pick<Pen, 'size' | 'track' | 'wide' | 'slab'>): number {
  let w = 0, count = 0;
  for (const c of upper(text)) { if (c in ACCENTS) continue; w += c === ' ' ? SPACE : (BONES[c]?.[0] ?? 0); count++; }
  return ((w * wide + Math.max(0, count - 1) * (GAP + track + 1.1 * slab)) * size) / 10;
}

/** The writing as one path to be stroked. */
export function write(text: string, pen: Pen): string {
  const { size, x = 0, y = 0, anchor = 'start', track = 0, turn = 0, slant = 0, wide = 1, slab = 0, shake = 0, along } = pen, next = dice(pen.seed ?? seedOf(text)), s = size / 10, whole = widthOf(text, pen);
  const line = along ? ruler(along) : null, off = line ? (line.long - whole) / 2 : anchor === 'middle' ? -whole / 2 : anchor === 'end' ? -whole : 0, gap = GAP + track + 1.1 * slab;
  const base = { cos: Math.cos(turn), sin: Math.sin(turn) };
  let d = '', at = off, from = off, middle = 0;
  const wobble = () => (next() - 0.5) * 2 * shake, f = (v: number) => (Math.abs(v) < 1000 ? v.toFixed(2) : v.toFixed(1));
  for (const c of upper(text)) {
    const accent = ACCENTS[c];
    if (!accent && c === ' ') { at += (SPACE * wide + gap) * s; continue; }
    const [w, path] = accent ? [0, accent] : BONES[c] ?? [0, ''];
    if (!accent) { from = at; middle = (w * wide * s) / 2; }
    // Each letter stands a little otherwise: the hand is not a machine.
    const lean = wobble() * 0.07, rise = wobble() * 0.45, grow = 1 + wobble() * 0.06, place = line?.at(from + middle);
    const put = (px: number, py: number): string => {
      const lx0 = accent ? middle / s + px * 0.95 : px * wide * grow, ly0 = (py - 10) * grow + rise + (accent && shake ? wobble() * 0.2 : 0), lx = (lx0 - slant * ly0 + lean * ly0) * s, ly = (ly0 - lean * lx0) * s;
      if (place) { const a = lx - middle; return `${f(place.x + a * place.cos - ly * place.sin)} ${f(place.y + a * place.sin + ly * place.cos)}`; }
      const a = from + lx;
      return `${f(x + a * base.cos - ly * base.sin)} ${f(y + a * base.sin + ly * base.cos)}`;
    };
    for (const { points, open } of strokes(path)) {
      const n = points.length / 2;
      let bend = wobble() * 0.3, sway = wobble() * 0.3;
      for (let k = 0; k < n; k++) {
        if (shake && k % 3 === 0) { bend = bend * 0.4 + wobble() * 0.3; sway = sway * 0.4 + wobble() * 0.3; }
        d += `${k ? 'L' : 'M'}${put(points[k * 2] + bend, points[k * 2 + 1] + sway)}`;
      }
      if (!open) d += shake ? `L${put(points[0] + 0.5 * wobble(), points[1] + 0.4 * wobble())}` : 'Z';
      // Slabs: flat on the line for what stands, upright for what lies.
      if (slab && open && !accent && n > 1 && /[A-Z0-9Œ]/.test(c)) for (const [a, b] of [[0, 1], [n - 1, n - 2]]) {
        const ex = points[a * 2], ey = points[a * 2 + 1], dx = Math.abs(points[b * 2] - ex), dy = Math.abs(points[b * 2 + 1] - ey);
        if (ey > 0.4 && ey < 9.6 && dy > dx) continue;
        if (dx > dy && ey > 3 && ey < 8 && !(/[EF]/.test(c) && ex > 1)) continue; // it touches another stroke
        d += dy > dx * 0.55 ? `M${put(ex - slab, ey)}L${put(ex + slab, ey)}` : `M${put(ex, ey - (ey < 1 ? 0 : slab))}L${put(ex, ey + (ey > 9 ? 0 : slab))}`;
      }
    }
    if (!accent) at += (w * wide + gap) * s;
  }
  return d;
}

/** Places along a broken line, by distance. */
export function ruler(points: readonly (readonly [number, number])[]): { long: number; at(s: number): { x: number; y: number; cos: number; sin: number } } {
  const sums = [0];
  for (let k = 1; k < points.length; k++) sums.push(sums[k - 1] + Math.hypot(points[k][0] - points[k - 1][0], points[k][1] - points[k - 1][1]));
  const long = sums[sums.length - 1], on = (s: number): [number, number] => { let k = 1; while (k < points.length - 1 && sums[k] < s) k++; const t = (s - sums[k - 1]) / (sums[k] - sums[k - 1] || 1); return [points[k - 1][0] + (points[k][0] - points[k - 1][0]) * t, points[k - 1][1] + (points[k][1] - points[k - 1][1]) * t]; };
  return { long, at(s) { const [x, y] = on(s), step = long / 60, a = on(Math.max(0, s - step)), b = on(Math.min(long, s + step)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x, y, cos: (b[0] - a[0]) / l, sin: (b[1] - a[1]) / l }; } };
}
/** A soft line through points: the roads of the plan, the strokes of a pencil. */
export function smooth(points: readonly (readonly [number, number])[], per = 6): [number, number][] {
  const out: [number, number][] = [], n = points.length, p = (k: number) => points[Math.min(n - 1, Math.max(0, k))];
  for (let k = 0; k < n - 1; k++) for (let j = 0; j < per; j++) { const t = j / per, [a, b, c, e] = [p(k - 1), p(k), p(k + 1), p(k + 2)], q = (i: 0 | 1) => 0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - e[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + e[i]) * t * t * t); out.push([q(0), q(1)]); }
  if (n) out.push([p(n - 1)[0], p(n - 1)[1]]);
  return out;
}
export const line = (points: readonly (readonly [number, number])[]): string => points.map(([x, y], k) => `${k ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
/** A drawing (M, L, C, Z only) gone over by hand. `loose`: units each point strays; `twice`: a second, looser line over the first. */
export function sketch(path: string, seed: number, loose = 0.5, twice = false): string {
  const next = dice(seed), wobble = () => (next() - 0.5) * 2;
  let d = '';
  for (let pass = 0; pass < (twice ? 2 : 1); pass++) for (const { points, open } of strokes(path)) {
    const p = open ? points : [...points, points[0], points[1]], n = p.length / 2, far = loose * (1 + pass);
    let first = true;
    const put = (x: number, y: number) => { d += `${first ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`; first = false; };
    for (let k = 0; k < n; k++) {
      const x = p[k * 2], y = p[k * 2 + 1];
      put(x + far * wobble(), y + far * wobble());
      // A long line is never straight.
      if (k < n - 1) { const dx = p[k * 2 + 2] - x, dy = p[k * 2 + 3] - y, l = Math.hypot(dx, dy); if (l > 9) { const bow = Math.min(1.1, l * 0.035) * wobble() * (loose ? 1 : 0); put(x + dx * 0.5 - (dy / l) * bow, y + dy * 0.5 + (dx / l) * bow); } }
    }
  }
  return d;
}
