import { noise, rule, type Bounds, type Shape } from '../architecture/clay/sdf';
import type { Builder, Look, P3, Tone } from '../architecture/mesh';
import { BED, BRIDGE, CLIMBS, cutting, EDGE, FOOT, HOUSES, LANDINGS, LEAN, NEEDLE, NOOKS, northZ, onTerrace, placeOf, PLACES, plateau, RIM, roadY, roadZ, slope, TERRACES, type Nook } from './plan';

/**
 * The rock of the gorge, one shape from one end to the other: every piece of it is cut in the same block, so that a joint
 * goes on from one to the next. Great facets set at slightly different angles, cracks between them, beds that come out and
 * go in, a road and terraces cut in it.
 */
const smax = (a: number, b: number, k: number): number => { const g = k - Math.abs(a - b); return (a > b ? a : b) + (g > 0 ? (g * g) / (4 * k) : 0); };
const smin = (a: number, b: number, k: number): number => -smax(-a, -b, k);
const step = (a: number, b: number, v: number): number => { const s = (v - a) / (b - a), t = s < 0 ? 0 : s > 1 ? 1 : s; return t * t * (3 - 2 * t); };
const hash = (i: number, j: number, k: number, s: number): number => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1440662683) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

/** Blocks of rock, each with its own face: how far it stands out (m, for an amplitude of 1), hollow along the cracks. */
function blocks(x: number, y: number, z: number, wide: number, tall: number, seed: number, amount: number, tilt: number, crack: number, groove: number): number {
  const u = x / wide, v = y / tall, w = z / wide, i = Math.floor(u - 0.5), j = Math.floor(v - 0.5), k = Math.floor(w - 0.5);
  let f1 = 1e9, f2 = 1e9, d1 = 0, d2 = 0;
  for (let n = 0; n < 8; n++) {
    const a = i + (n & 1), b = j + ((n >> 1) & 1), c = k + (n >> 2), du = u - a - 0.5 - (hash(a, b, c, seed) - 0.5) * 0.7, dv = v - b - 0.5 - (hash(a, b, c, seed + 1) - 0.5) * 0.7, dw = w - c - 0.5 - (hash(a, b, c, seed + 2) - 0.5) * 0.7, f = du * du + dv * dv + dw * dw;
    if (f >= f2) continue;
    const e = (hash(a, b, c, seed + 3) - 0.5) * 2 * amount + (du * (hash(a, b, c, seed + 4) - 0.5) + dw * (hash(a, b, c, seed + 5) - 0.5)) * wide * tilt + dv * (hash(a, b, c, seed + 6) - 0.5) * tall * tilt * 0.6;
    if (f < f1) { f2 = f1; d2 = d1; f1 = f; d1 = e; } else { f2 = f; d2 = e; }
  }
  const gap = (Math.sqrt(f2) - Math.sqrt(f1)) * wide * 0.6, mix = 0.5 + 0.5 * step(0, crack, gap);
  return d1 * mix + d2 * (1 - mix) - groove * (1 - step(0, crack * 1.5, gap));
}
/** Beds that come out and go in: each one its own height (3 to 8 m) and its own ledge, m. `q`: height across the beds. */
function shelves(p: number, q: number, r: number): number {
  const v = q / 5.4, j = Math.floor(v), line = (k: number) => k + 0.62 * (hash(k, 7, 3, 5) - 0.5), k = v < line(j) ? j - 1 : v < line(j + 1) ? j : j + 1;
  const out = (n: number) => 2.9 * (hash(n, 2, 9, 5) - 0.5) + 2.1 * noise(p * 0.035 + n * 7.3, n * 1.9, r * 0.035), up = (line(k + 1) - v) * 5.4, down = (v - line(k)) * 5.4;
  // The top of a bed is a shelf, its foot is eaten.
  return out(k) + (out(k + 1) - out(k)) * step(0.7, 0, up) * 0.5 + (out(k - 1) - out(k)) * step(0.7, 0, down) * 0.5 - 0.5 * step(1.1, 0, down);
}
/** How far the face of the rock stands out at a place, m. */
function relief(x: number, y: number, z: number): number {
  // The lines of the rock are never ruled.
  const p = x + 1.1 * noise(y * 0.08, z * 0.07, 3.1), q = y + 0.8 * noise(x * 0.08, 7.7, z * 0.08) + 0.035 * x, r = z + 1.1 * noise(x * 0.07, y * 0.08, 11.3);
  const bed = noise(3.7, q * 0.17, 1.1) * 0.7;
  const wild = step(62, 104, Math.abs(x + 25)), far = wild <= 0 ? 0 : 1.15 * shelves(p, q, r) + blocks(p, q * 0.42, r, 12, 15, 17, 1.7, 0.3, 0.8, 1.5) + bed;
  // Far from the houses the walls are those of a mountain, with its shelves; near them, those of a wall one touches.
  if (wild >= 1) return far;
  const near = blocks(p, q, r, 11, 24, 11, 1.7, 0.42, 0.4, 0.6) + step(66, 40, Math.abs(x + 25)) * blocks(p, q, r, 4.6, 8.5, 31, 0.4, 0.24, 0.16, 0.32) + bed + 0.05 * noise(x * 0.9, y * 0.55, z * 0.9);
  return near + (far - near) * wild;
}

// ---- What is taken out of it ----

/** A cave: an arch in a wall that looks along `yaw`, its sill at y. */
export interface Cave { x: number; y: number; z: number; w: number; h: number; deep: number; yaw: number }
/** Holes of the south wall are given from the road; see `houses` in seats.ts. */
const CAVES: Cave[] = [
  // Under the wheel, on the Rive du Matin.
  { x: -40.5, y: -23.9, z: -21.5, w: 7.6, h: 8.2, deep: 12, yaw: 0.25 },
  { x: -57, y: -18, z: -17.5, w: 3, h: 4.2, deep: 7, yaw: 0.35 },
  { x: -53, y: 1.8, z: -37.5, w: 3.4, h: 4, deep: 6, yaw: 0.1 },
  { x: -66, y: 16.6, z: -45, w: 4, h: 5, deep: 6, yaw: 0.3 },
  { x: -30, y: 4.1, z: -42, w: 4.4, h: 5, deep: 7, yaw: 0.1 },
];
/** Where a home of the wall stands: the middle of its sill, the way it looks. */
export function nookAt({ x, y, h, z, yaw }: Nook): { at: P3; yaw: number } {
  const face = (px: number): number => { let at = -4; for (let k = 0; k < 400; k++) { const e = whole(px, y + h * 0.5, at, 'north'); if (e < 0.03) break; at -= Math.max(0.05, e * 0.6); } return at; }, own = z ?? face(x);
  return { at: [x, y, own], yaw: yaw ?? Math.max(-0.8, Math.min(0.8, Math.atan2(-(face(x + 1.6) - face(x - 1.6)) / 3.2, 1))) };
}
let holes: Cave[] | null = null;
/** The caves, those of the homes with them: these are looked for in the rock the first time only. */
const caves = (): Cave[] => (holes ??= [...CAVES, ...NOOKS.filter((n) => n.kind === 'vault').map((n) => { const { at: [x, y, z], yaw } = nookAt(n); return { x, y, z, w: n.w, h: n.h, deep: 3.4, yaw }; })]);
/** Boxes taken out for what is built: middle of the foot, sizes, yaw. */
export interface Seat { x: number; y: number; z: number; w: number; h: number; d: number; yaw: number }
export const SEATS: Seat[] = Object.values(PLACES).flatMap((place) => { const { at: [x, y, z], yaw } = placeOf(place), c = Math.cos(yaw), s = Math.sin(yaw); return (place.dug ?? []).map(([dx, dy, dz, w, h, d]) => ({ x: x + dx * c + dz * s, y: y + dy, z: z - dx * s + dz * c, w, h, d, yaw })); });
// The rooms of the terraces, a hand inside their walls, and a metre clear before their doors.
for (const [k, u, v, yaw, w, h, d] of HOUSES) { const [x, y, z] = onTerrace(k, u, v), c = Math.cos(yaw), s = Math.sin(yaw), put = (dz: number, w: number, h: number, d: number): void => { SEATS.push({ x: x + dz * s, y: y + 0.02, z: z + dz * c, w, h, d, yaw }); }; put(-d / 2, w - 0.24, h - 0.3, d - 0.2); put(0.45, w + 0.5, h + 0.3, 1.3); }

function dug(x: number, y: number, z: number): number {
  let e = 1e9;
  for (const { x: cx, y: cy, z: cz, w, h, deep, yaw } of caves()) {
    const dx = x - cx, dz = z - cz; if (dx * dx + dz * dz > 700) continue;
    const c = Math.cos(yaw), s = Math.sin(yaw), u = Math.abs(dx * c - dz * s), v = dx * s + dz * c, up = y - cy, spring = h - w / 2, flat = up > spring ? Math.hypot(u, up - spring) - w / 2 : u - w / 2, one = Math.max(flat + 0.25 * noise(x * 0.6, y * 0.6, z * 0.6), -up, -v - deep, v - 9);
    if (one < e) e = one;
  }
  for (const { x: cx, y: cy, z: cz, w, h, d, yaw } of SEATS) {
    const dx = x - cx, dz = z - cz; if (dx * dx + dz * dz > 900) continue;
    const c = Math.cos(yaw), s = Math.sin(yaw), one = Math.max(Math.abs(dx * c - dz * s) - w / 2, Math.abs(dx * s + dz * c) - d / 2, cy - y, y - cy - h);
    if (one < e) e = one;
  }
  // Over the steps nothing is left standing: a flight goes into the ledge it climbs to.
  if (x > -70 && x < -34 && z > -46 && z < -8) for (const [[ax, ay, az], [cx, cy, cz], wide] of CLIMBS) {
    if (y < ay - 3 || y > cy + 6) continue;
    const dx = cx - ax, dz = cz - az, long = Math.hypot(dx, dz), t = ((x - ax) * dx + (z - az) * dz) / long, floor = ay + ((cy - ay) * Math.min(long, Math.max(0, t))) / long;
    const one = Math.max(Math.abs((x - ax) * dz - (z - az) * dx) / long - wide / 2 - 0.22, floor - 0.45 * step(0, 0.8, t) - y, y - floor - 2.7, -t - 0.2, t - long);
    if (one < e) e = one;
  }
  return e;
}

/** Down the river, beyond the bridge: middle, half sizes, height of its top, the wall it comes from. */
export const SPURS: readonly { x: number; z: number; a: number; b: number; top: number; from: 'south' | 'north' }[] = [
  { x: -192, z: -104, a: 22, b: 40, top: 6, from: 'north' }, { x: -258, z: 26, a: 26, b: 46, top: -6, from: 'south' }, { x: -335, z: -92, a: 32, b: 48, top: 16, from: 'north' }, { x: -420, z: 58, a: 36, b: 60, top: 6, from: 'south' },
];
export type Side = 'south' | 'north' | 'needle' | 'all';
/** The whole gorge, or one side of it: negative in the rock. */
export function gorge(x: number, y: number, z: number, side: Side = 'all'): number {
  const e = whole(x, y, z, side), hole = dug(x, y, z);
  return hole < 6 ? smax(e, -hole, 0.3) : e;
}
/** Before anybody dug in it. */
function whole(x: number, y: number, z: number, side: Side): number {
  const out = relief(x, y, z), road = roadZ(x), cs = 1 / Math.hypot(1, slope(roadZ, x)), level = roadY(x), up = y - level, deep = -Math.min(0, up);
  // South, under the road: the edge, then a slow swelling down to the rubble.
  const swell = 0.6 * step(0, 14, deep) + 2.4 * step(14, 40, deep) + (7 - 4.5 * step(45, 30, Math.abs(x + 45))) * step(38, 62, deep), top = plateau(x, z);
  const all = side === 'all', south = all || side === 'south';
  // Far from the houses the walls come and go: one spur behind the other.
  const wild = step(75, 170, Math.abs(x + 25)), spur = wild * (9 * noise(x * 0.021, 8.8, 0.3) + 5 * noise(x * 0.05, 2.2, y * 0.012)), ledge = wild * 7 * step(0.1, 0.9, noise(3.3, y * 0.05 + 0.01 * x, 1.7));
  let e = !south ? 1e3 : Math.max((road - EDGE - 0.25 - z) * cs - swell - Math.max(0, spur) * step(3, 16, deep) - (out - 0.9) * step(0.2, 2.4, deep) + 0.3 * noise(x * 0.5, 1.5, 2) * (1 - step(0.2, 2.4, deep)), up + 0.16 * step(5, 4, z - road));
  // Over it: the wall behind the houses, that comes back over the road as it goes up.
  if (south && up > -6) {
    const over = 3.4 * step(6, 15, up) * (0.62 + 0.55 * noise(x * 0.055, 4.4, 1.2)) - 5 * step(17, 34, up), foot = 1.6 * (1 - step(0, 2.6, up));
    e = smin(e, smax((road + FOOT + 1.3 - z) * cs - over - foot - out * step(-0.5, 2.5, up) + ledge * step(8, 16, up), y - top - 1.3 * step(17, 12, z - road) + 0.7 * step(12, 19, z - road), 1.6), 0.3);
  }
  // North.
  const morning = all || side === 'north', nz = northZ(x), cn = 1 / Math.hypot(1, slope(northZ, x)), low = RIM - y;
  if (morning) e = Math.min(e, smax((z - nz) * cn - spur - out * (1.15 + 0.25 * wild) + ledge * step(-40, -20, y) - 3.2 * step(30, 78, low) - 8 * step(76, 100, low) + 4 * step(6, -6, low - 6), y - top - 4 - 1.3 * step(17, 12, nz - z) + 0.7 * step(12, 17, nz - z), 1.8));
  // The terraces that go down from it, each a rock of its own.
  if (morning && x > -125 && x < -12 && z > -75 && z < 0) for (const { x: tx, z: tz, a, b, y: top, turn = 0 } of TERRACES) {
    const c = Math.cos(turn), s = Math.sin(turn), dx = x - tx, dz = z - tz, u = (dx * c - dz * s) / a, v = (dx * s + dz * c) / b, p = u * u, q = v * v, far = Math.pow(Math.pow(p, 1.7) + Math.pow(q, 1.7), 1 / 3.4), under = top - y;
    e = Math.min(e, smax((far - 1) * Math.min(a, b) - 1.1 * step(1, 26, under) - 2.6 * step(24, 62, under) - (out * 1.15 - 0.5) * step(0, 1.4, under), y - top, 0.22));
  }
  if (morning && x > -70 && x < -32 && z > -44 && z < -6) for (const [[lx, ly, lz], r] of LANDINGS) {
    const under = ly - y; if (under > 9 || under < -1) continue;
    e = smin(e, smax(Math.hypot(x - lx, z - lz) - r - out * 0.3 * step(0, 1, under) + 0.55 * Math.max(0, under - 0.8), y - ly, 0.12), 0.25 * step(0, 0.6, under) + 0.01);
  }
  // Down the river the walls come forward in turn, and the water goes round each: one behind the other, paler and paler.
  if (x < -140 && x > -470) for (const { x: sx, z: sz, a, b, top, from } of SPURS) {
    if (!(all || side === from)) continue;
    const u = (x - sx) / a, v = (z - sz) / b, far = Math.sqrt(u * u + v * v), under = top - y; if (far > 4.5) continue;
    e = smin(e, smax((far - 1) * Math.min(a, b) * 0.9 - 0.34 * Math.max(0, under) - out * 1.2 - 4 * noise(x * 0.04, 6.1, z * 0.04) - 5 * step(0.1, 0.9, noise(sx, y * 0.06, 1.7)), y - top - 5 * noise(x * 0.05, 9, z * 0.05) + 7 * step(0.35, 1.1, far), 2.6), 3);
  }
  // The needle: narrow at its waist, heavy at its head, a floor cut in its side.
  if (all || side === 'needle') {
    const { x: nx, z: nzz, r } = NEEDLE, dx = x - nx, dz = z - nzz, far = Math.hypot(dx, dz), h = y - NEEDLE.y;
    if (far < 22) {
      const wide = r + (h > 0 ? 0.6 - 0.02 * h * h : -2.3 * step(-3, -22, h) + 4.6 * step(-26, -62, h));
      let n = smax(far - wide - out * 0.85, h - 4.5 - 0.35 * noise(x * 0.3, 1, z * 0.3), 1.4);
      // The café: a slice taken out on the side of the road, the rock hanging over it.
      const cut = Math.max(-h, h - 2.9 - 0.12 * noise(x, 3, z) * 3, -1.5 - (dx * LEAN[0] + dz * LEAN[1]) - 0.3 * noise(x * 0.4, y * 0.4, z * 0.4));
      n = smax(n, -cut, 0.35);
      // Over it the rock leans back, so that the cloth sees the sun.
      n = smax(n, -Math.max(2.4 - h, 2.1 - (dx * LEAN[0] + dz * LEAN[1]) + 0.5 * noise(x * 0.4, y * 0.4, z * 0.4)), 0.5);
      e = Math.min(e, n);
    } else e = Math.min(e, far - 12);
  }
  if (y > BRIDGE.y - 1) { const cut = cutting(x, z); if (cut !== null) e = Math.max(e, y - cut + 0.12 * noise(x * 0.6, 3, z * 0.6)); }
  return e;
}

// ---- Its colours ----

const mixed = (a: number, b: number, t: number): number => { let to = 0; for (const s of [16, 8, 0]) { const p = (a >> s) & 255, q = (b >> s) & 255; to |= Math.round(p + (q - p) * t) << s; } return to; };
/** Beds, from the river up: thickness, colour. */
const BEDS: [number, number][] = [[7, 0x7d3d30], [4, 0x8e4633], [9, 0xa34e38], [2, 0xc27452], [8, 0xad5238], [5, 0x9c4735], [1.4, 0xd59a72], [7, 0xb8573c], [3.2, 0xc8694a], [8, 0xb04f38], [1.8, 0xd08a63], [6, 0xbc5d42], [4, 0xa54a36], [9, 0xc06044], [2.4, 0xd99d76], [7, 0xb6563d], [5, 0xc66c4c], [10, 0xb8593f], [1.6, 0xdca681], [12, 0xc46a4b], [20, 0xba5e44]];
export const strataAt = (x: number, y: number, z: number): number => {
  const q = y - BED + 0.035 * x + 1.7 * noise(x * 0.045, y * 0.05, z * 0.045) + 0.35 * noise(x * 0.4, y * 0.2, z * 0.4);
  let at = 0, k = 0;
  while (k < BEDS.length - 1 && at + BEDS[k][0] < q) at += BEDS[k++][0];
  const next = BEDS[Math.min(BEDS.length - 1, k + 1)][1], left = at + BEDS[k][0] - q;
  return mixed(BEDS[k][1], next, left < 0.5 ? 0.5 - left : 0);
};
const LOOKS = new Map<number, Look>();
const look = (color: number): Look => { let own = LOOKS.get(color); if (!own) LOOKS.set(color, (own = { color, kind: 'rock', wear: -0.05 })); return own; };
export const rockTone: Tone = (x, y, z) => {
  let c = strataAt(x, y, z);
  // Three families of rock, by the hundred metres: brick, pale ochre, rosy brown.
  const vein = noise(x * 0.018 + 3.3, y * 0.03, z * 0.02), other = noise(x * 0.027, y * 0.045 + 5.1, z * 0.024);
  if (vein > 0.05) c = mixed(c, 0xcf9a66, 0.75 * step(0.05, 0.5, vein)); if (other > 0.05) c = mixed(c, 0xa06a5e, 0.7 * step(0.05, 0.5, other));
  // Paler and pinker on the side of the morning.
  const north = step(0, -10, z - (roadZ(x) + northZ(x)) / 2);
  c = mixed(c, 0xcf8465, 0.34 * north);
  // What the water has left down a wall, dark; what the wind has left on a ledge, light.
  const run = noise(x * 0.33 + z * 0.29, y * 0.02, 6.6);
  if (run > 0.42) c = mixed(c, 0x64383a, (run - 0.42) * 0.9);
  return look(mixed(c, 0xc0a08a, 0.2));
};

/** A piece of the gorge, cut between two boxes of the world. `cell`: m. */
export function rock(b: Builder, side: Side, within: Bounds, { cell = 0.3, error = 0.03, away = 2.4, awayError = 0.07, tone = rockTone, solid = 0.18 }: { cell?: number; error?: number; away?: number; awayError?: number; tone?: Tone; solid?: number } = {}): void {
  // The far model of a mountain is far lighter than that of a house: its own cell, its own error.
  const raw = b as unknown as { far: boolean }, far = raw.far, shape: Shape = rule((x, y, z) => gorge(x, y, z, side), within, 2.6);
  raw.far = false;
  b.clay(shape, tone, { cell: far ? cell * away : cell, error: far ? awayError : error, care: far ? 0.3 : 0.4, within, bump: solid });
  raw.far = far;
}
/** Pieces of the gorge, by name: their side, from where to where, the size of what is sculpted. The first ones are those one walks along. */
export interface Piece { side: Side; x0: number; x1: number; cell: number; error: number; sharp: boolean }
export const PIECES: Record<string, Piece> = {
  s0: { side: 'south', x0: -22, x1: 2, cell: 0.24, error: 0.022, sharp: true }, s1: { side: 'south', x0: -48, x1: -22, cell: 0.26, error: 0.025, sharp: true }, s2: { side: 'south', x0: 2, x1: 28, cell: 0.26, error: 0.025, sharp: true },
  s3: { side: 'south', x0: -84, x1: -48, cell: 0.34, error: 0.035, sharp: true }, s4: { side: 'south', x0: -126, x1: -84, cell: 0.36, error: 0.04, sharp: true }, s5: { side: 'south', x0: 28, x1: 70, cell: 0.36, error: 0.04, sharp: true },
  s6: { side: 'south', x0: -190, x1: -126, cell: 0.6, error: 0.09, sharp: false }, s7: { side: 'south', x0: 70, x1: 140, cell: 0.6, error: 0.09, sharp: false }, s8: { side: 'south', x0: 140, x1: 246, cell: 0.9, error: 0.14, sharp: false }, s9: { side: 'south', x0: -330, x1: -190, cell: 1, error: 0.16, sharp: false },
  n0: { side: 'north', x0: -52, x1: -20, cell: 0.32, error: 0.035, sharp: true }, n1: { side: 'north', x0: -92, x1: -52, cell: 0.34, error: 0.04, sharp: true },
  n2: { side: 'north', x0: -20, x1: 40, cell: 0.42, error: 0.05, sharp: true }, n3: { side: 'north', x0: 40, x1: 130, cell: 0.62, error: 0.09, sharp: false }, n4: { side: 'north', x0: 130, x1: 260, cell: 1, error: 0.16, sharp: false },
  n5: { side: 'north', x0: -170, x1: -92, cell: 0.62, error: 0.09, sharp: false }, n6: { side: 'north', x0: -330, x1: -170, cell: 1.1, error: 0.18, sharp: false }, n7: { side: 'north', x0: -620, x1: -330, cell: 1.5, error: 0.25, sharp: false }, s10: { side: 'south', x0: -620, x1: -330, cell: 1.5, error: 0.25, sharp: false },
  needle: { side: 'needle', x0: -25, x1: 6, cell: 0.2, error: 0.018, sharp: true },
};
export function piece(b: Builder, name: string): void {
  const { side, x0, x1, cell, error } = PIECES[name], list = Array.from({ length: 13 }, (_, k) => x0 + ((x1 - x0) * k) / 12), lap = cell * 1.2;
  if (side === 'needle') { rock(b, side, [x0, BED - 1, -28, x1, 14, 2], { cell, error }); return; }
  const zs = list.map(side === 'south' ? roadZ : northZ), low = Math.min(...zs), high = Math.max(...zs), terraced = side === 'north' && x1 > -90 && x0 < -12;
  rock(b, side, side === 'south' ? [x0 - lap, BED - 1, low - (x1 <= -190 ? 72 : 19), x1 + lap, RIM + 7, high + 21] : [x0 - lap, BED - 1, low - 18, x1 + lap, RIM + 9, terraced ? -5 : name === 'n5' ? -34 : high + (x1 <= -170 ? 92 : 26)], { cell, error });
}
/** The far ends of the gorge are drawn in one go each: light pieces, seen together. */
export const ENDS: Record<string, string[]> = { 'end-east': ['n3', 'n4', 's7', 's8'], 'end-west': ['n6', 'n7', 's6', 's9', 's10'] };
/** What is a file of its own: the pieces that are in no end, then the two ends. Whether it has a fine model. */
export const ROCKS: Record<string, { sharp: boolean; draw: (b: Builder) => void }> = {
  ...Object.fromEntries(Object.entries(PIECES).filter(([name]) => !Object.values(ENDS).some((list) => list.includes(name))).map(([name, { sharp }]) => [name, { sharp, draw: (b: Builder) => piece(b, name) }])),
  ...Object.fromEntries(Object.entries(ENDS).map(([name, list]) => [name, { sharp: false, draw: (b: Builder) => { for (const own of list) piece(b, own); } }])),
};
