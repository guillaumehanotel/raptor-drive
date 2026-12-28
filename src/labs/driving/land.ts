import { fbm, lerp, perlin, smoothstep, worleyBorder } from '../../noise';
import type { Land } from '../ground';

/** The country of the driving lab: a plateau cut by a canyon to the north, dunes to the west, a salt lake to the east. +x is on the left of who looks north (+z). */
export interface Spot { x: number; z: number }
export interface Sample extends Spot { y: number; /** m since the start. */ s: number; /** Over the canyon: the ground is not touched. */ air: boolean }
type Point = [x: number, z: number, y?: number];

const PLATEAU = { x: 0, z: 1500, a: 1750, b: 780, top: 58 };
const DUNES = { x: 1950, z: -330, a: 1250, b: 960, tall: 17, long: 230 };
const LAKE = { x: -2300, z: -200, a: 1400, b: 1080, level: -7 };
export const LAKE_LEVEL = LAKE.level;
const inside = (e: { x: number; z: number; a: number; b: number }, x: number, z: number) => 1 - Math.hypot((x - e.x) / e.a, (z - e.z) / e.b);

export const canyonAt = (x: number): number => 1500 + 150 * Math.sin(x / 300) + 45 * Math.sin(x / 130 + 1);
const canyonHalf = (x: number): number => 26 + 8 * Math.sin(x / 210 + 2) - 6 * Math.exp(-(((x - 620) / 90) ** 2));
/** Buttes left standing in the plain: one knows from afar where one is. */
const BUTTES = [
  { x: -620, z: -820, r: 120, top: 96 }, { x: -880, z: -1010, r: 58, top: 128 }, { x: 260, z: -1500, r: 170, top: 74 }, { x: -1500, z: 1980, r: 110, top: 140 }, { x: 820, z: 760, r: 52, top: 70 }, { x: -760, z: 330, r: 44, top: 82 },
  { x: 2950, z: 1000, r: 140, top: 118 }, { x: 3170, z: 780, r: 50, top: 150 }, { x: 650, z: -1900, r: 80, top: 130 }, { x: 2300, z: -2050, r: 190, top: 88 }, { x: -1700, z: -1720, r: 90, top: 116 }, { x: 150, z: 2650, r: 130, top: 150 }, { x: 2350, z: 1750, r: 90, top: 96 },
];
const WALL = 24; // m, from the floor to the top, seen from above

/** Before roads and ramps. */
function natural(x: number, z: number): number {
  const salt = inside(LAKE, x, z);
  if (salt > 0.12) return LAKE.level;
  let h = 5 * fbm(x / 620, z / 620, 3, 11) + 0.9 * perlin(x / 85, z / 85, 5) + 3;
  // Low hills south of the depot, where the road winds.
  h += 13 * smoothstep(-150, -600, z) * smoothstep(1500, 1100, Math.abs(x - 500)) * (0.5 + 0.5 * perlin(x / 210, z / 210, 23));
  const e = inside(DUNES, x, z);
  if (e > 0) {
    const across = (x * 0.86 + z * 0.51) / DUNES.long + 0.55 * perlin(x / 420, z / 420, 31), u = across - Math.floor(across), crest = u < 0.68 ? smoothstep(0, 0.68, u) * 0.4 + 0.6 * (u / 0.68) : smoothstep(1, 0.68, u);
    h += smoothstep(0, 0.22, e) * (DUNES.tall * crest * (0.62 + 0.5 * perlin(x / 260, z / 310, 37)) + 4);
  }
  const p = inside(PLATEAU, x, z) + 0.035 * perlin(x / 130, z / 130, 41) + 0.012 * perlin(x / 34, z / 34, 43);
  if (p > 0) {
    const slope = (canyonAt(x + 1) - canyonAt(x - 1)) / 2, off = Math.abs(z - canyonAt(x)) / Math.hypot(1, slope) + 3.5 * perlin(x / 26, z / 26, 47), half = canyonHalf(x);
    // Two ledges on the way up, as the harder beds make them.
    const t = Math.min(1, Math.max(0, (off - half) / WALL)), wall = lerp(t, (Math.floor(t * 3) + smoothstep(0.35, 1, t * 3 % 1)) / 3, 0.75);
    h = lerp(h, PLATEAU.top + 2.2 * fbm(x / 240, z / 240, 2, 53), smoothstep(0, 0.085, p) * wall);
  }
  for (const b of BUTTES) {
    const dx = x - b.x, dz = z - b.z, reach = b.r * 2.3;
    if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue;
    // A skirt of scree, then the wall.
    const d = Math.hypot(dx, dz * 1.25) * (1 + 0.22 * perlin(x / 48, z / 48, 67) + 0.06 * perlin(x / 13, z / 13, 68)), scree = smoothstep(b.r * 2, b.r * 0.9, d);
    if (scree > 0) h += b.top * (0.34 * scree * scree + 0.4 * smoothstep(b.r, b.r * 0.86, d) + 0.26 * smoothstep(b.r * 0.72, b.r * 0.6, d));
  }
  // The edge of this country.
  const far = Math.hypot(x, z - 150);
  if (far > 3500) h += smoothstep(3500, 4500, far) * (190 + 130 * fbm(x / 420, z / 420, 4, 61));
  return salt > 0 ? lerp(h, LAKE.level, smoothstep(0, 0.12, salt)) : h;
}

/** Smooth curve through the points, one sample every `STEP` metres or so. */
const STEP = 8;
function curve(points: Point[]): Spot[] {
  const out: Spot[] = [], at = (k: number) => points[Math.min(points.length - 1, Math.max(0, k))];
  for (let k = 0; k + 1 < points.length; k++) {
    const [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / STEP));
    // Centripetal, by finite differences: no loop where a long side meets a short one.
    const gap = (p: Point, q: Point) => Math.max(1, Math.hypot(p[0] - q[0], p[1] - q[1])) ** 0.5, g0 = gap(a, b), g1 = gap(b, c), g2 = gap(c, d);
    const tangent = (i: 0 | 1, first: boolean) => first ? g1 * ((b[i] - a[i]) / g0 - (c[i] - a[i]) / (g0 + g1) + (c[i] - b[i]) / g1) : g1 * ((c[i] - b[i]) / g1 - (d[i] - b[i]) / (g1 + g2) + (d[i] - c[i]) / g2);
    const m = [tangent(0, true), tangent(1, true), tangent(0, false), tangent(1, false)];
    for (let i = k ? 1 : 0; i <= n; i++) {
      const t = i / n, t2 = t * t, t3 = t2 * t, h1 = 2 * t3 - 3 * t2 + 1, h2 = t3 - 2 * t2 + t, h3 = 3 * t2 - 2 * t3, h4 = t3 - t2;
      out.push({ x: h1 * b[0] + h2 * m[0] + h3 * c[0] + h4 * m[2], z: h1 * b[1] + h2 * m[1] + h3 * c[1] + h4 * m[3] });
    }
  }
  return out;
}

const SMOOTH = 9; // samples each side
function road(points: Point[], air?: (at: Spot) => boolean): Sample[] {
  const line = curve(points), ground = line.map(({ x, z }) => natural(x, z));
  const y = ground.map((_, i) => {
    let sum = 0, all = 0;
    for (let k = -SMOOTH; k <= SMOOTH; k++) { const w = 1 - Math.abs(k) / (SMOOTH + 1), j = Math.min(ground.length - 1, Math.max(0, i + k)); sum += ground[j] * w; all += w; }
    return sum / all;
  });
  const own = [...y];
  // Heights that were asked: the difference is spread from one to the next.
  const marks: [at: number, more: number, asked: boolean][] = [];
  for (const [px, pz, py] of points) {
    let best = 0;
    line.forEach((p, i) => { if (Math.hypot(p.x - px, p.z - pz) < Math.hypot(line[best].x - px, line[best].z - pz)) best = i; });
    marks.push([best, py === undefined ? 0 : py - y[best], py !== undefined]);
  }
  for (let k = 0; k + 1 < marks.length; k++) {
    const [from, a, first] = marks[k], [to, b, second] = marks[k + 1];
    for (let i = from; i < to || (k + 2 === marks.length && i === to); i++) y[i] = first && second ? lerp(own[from] + a, own[to] + b, (i - from) / (to - from)) : own[i] + lerp(a, b, smoothstep(from, to, i));
  }
  let s = 0;
  return line.map((p, i) => ({ ...p, y: y[i], s: i ? (s += Math.hypot(p.x - line[i - 1].x, p.z - line[i - 1].z)) : 0, air: air?.(p) ?? false }));
}

const TOP = PLATEAU.top;
export const BRIDGE = { x: -480, from: 1258, to: 1404, y: TOP + 1, half: 5.4 };
/** The ramp over the canyon, and the way there. */
export const LEAP = { x: 620, lip: canyonAt(620) - canyonHalf(620) - WALL + 1, long: 34, rise: 5.5, half: 7 };

export const STOPS = {
  depot: { x: 0, z: 0, name: 'Dépôt' },
  lookout: { x: 420, z: 1220, name: 'La Vigie' },
  farm: { x: 620, z: 1830, name: 'La Ferme du haut' },
  well: { x: -200, z: canyonAt(-200), name: 'Le Puits' },
  halt: { x: -2000, z: 1330, name: 'La Halte' },
  hut: { x: 1050, z: 430, name: 'La Cabane' },
  mill: { x: 2150, z: -350, name: 'Le Moulin' },
  camp: { x: 1500, z: -1330, name: 'Le Campement' },
  saltworks: { x: -1000, z: 110, name: 'La Saline' },
  mast: { x: -2350, z: -720, name: 'Le Mât' },
  pier: { x: -3300, z: 330, name: 'Le Ponton' },
} as const satisfies Record<string, Spot & { name: string }>;
export type StopId = keyof typeof STOPS;
const S = STOPS;

export const ROADS: Record<string, Sample[]> = {
  north: road([[0, 0], [45, 260], [-75, 500, 4], [-40, 730, 20], [105, 900, 42], [60, 1100, TOP], [170, 1230, TOP], [420, 1220]]),
  bridge: road([[60, 1100, TOP], [-160, 1050, TOP], [-380, 1080, TOP], [-478, 1180, TOP + 1], [-480, BRIDGE.from, TOP + 1], [-480, BRIDGE.to, TOP + 1], [-470, 1490, TOP + 1], [-330, 1660, TOP], [-20, 1760, TOP], [300, 1790, TOP], [620, 1830]], ({ x, z }) => z > BRIDGE.from + 2 && z < BRIDGE.to - 2 && Math.abs(x + 480) < 30),
  east: road([[620, 1830], [980, 1860], [1280, 1790, 52], [1530, 1720, 32], [1780, 1580, 12], [1880, 1340], [1700, 960], [1480, 690], [1050, 430], [760, 190], [400, 130], [0, 0]]),
  west: road([[-2000, 1330], [-1800, 1080], [-1330, 960], [-900, 640], [-420, 330], [0, 0]]),
  dunes: road([[1480, 690], [1880, 660], [2330, 560], [2620, 260], [2600, -60], [2400, -270], [2150, -350], [2280, -560], [2560, -720], [2500, -1060], [2100, -1290], [1800, -1230], [1500, -1330]]),
  hills: road([[1500, -1330], [1230, -1180], [1090, -900], [820, -1010], [560, -880], [690, -600], [500, -390], [210, -470], [90, -240], [0, 0]]),
  salt: road([[0, 0], [-330, -90], [-640, 60], [-1000, 110], [-1150, -160, -3], [-1330, -560, -5.6], [-1800, -860, -5.6], [-2350, -720, -5.6], [-2860, -900, -5.6], [-3230, -560, -5.6], [-3180, -90, -5.6], [-3300, 330, -5.6]]),
};

/** Tracks, only painted: the bottom of the canyon, the run-up of the ramp, the ways across dunes and salt. */
const canyonLine: Point[] = [];
for (let x = 1720; x >= -1720; x -= 60) canyonLine.push([x, canyonAt(x)]);
const track = (points: Point[]): Sample[] => { let s = 0; return curve(points).map((p, i, all) => ({ ...p, y: 0, air: false, s: i ? (s += Math.hypot(p.x - all[i - 1].x, p.z - all[i - 1].z)) : 0 })); };
export const TRACKS: Record<string, Sample[]> = {
  canyon: track([[1880, 1340], ...canyonLine, [-2000, 1330]]),
  leap: track([[420, 1220], [540, 1235], [612, 1320], [LEAP.x, 1440], [LEAP.x, LEAP.lip], [LEAP.x, 1700], [620, 1830]]),
  crests: track([[1050, 430], [1500, 130], [1840, -150], [2150, -350]]),
  slip: track([[2150, -350], [1950, -640], [1730, -980], [1500, -1330]]),
  scrub: track([[1500, -1330], [1000, -760], [420, -240], [0, 0]]),
  brine: track([[-1000, 110], [-1450, -130], [-1900, -330], [-2350, -720]]),
  flats: track([[-2350, -720], [-2650, -350], [-3000, 0], [-3300, 330]]),
  rush: track([[-3300, 330], [-3130, 250], [-2950, 215], [-1250, 100], [-1000, 110]]),
};
export const GREAT_ARCH = { x: -2950, z: 215, heading: Math.atan2(1700, -115), half: 13 };

/** The part of a road or track between the places nearest to two spots, in that direction. */
export function along(id: string, from: Spot, to: Spot): Sample[] {
  const line = ROADS[id] ?? TRACKS[id], nearest = ({ x, z }: Spot) => line.reduce((best, p, i) => (Math.hypot(p.x - x, p.z - z) < Math.hypot(line[best].x - x, line[best].z - z) ? i : best), 0), a = nearest(from), b = nearest(to);
  return a <= b ? line.slice(a, b + 1) : line.slice(b, a + 1).reverse();
}

const HALF = 6.2, BANK = 0.62, CELL = 64; // m, slope of the cuttings and embankments, m
interface Piece { ax: number; az: number; ay: number; dx: number; dz: number; dy: number; long: number }
/** The pieces of road near a place, in squares: nothing is searched in the whole network. */
class Net {
  private readonly cells = new Map<number, Piece[]>();
  constructor(lines: Sample[][], private readonly reach: number) {
    for (const line of lines) for (let i = 0; i + 1 < line.length; i++) {
      const a = line[i], b = line[i + 1];
      if (a.air || b.air) continue;
      const piece = { ax: a.x, az: a.z, ay: a.y, dx: b.x - a.x, dz: b.z - a.z, dy: b.y - a.y, long: (b.x - a.x) ** 2 + (b.z - a.z) ** 2 || 1 };
      for (let j = Math.floor((Math.min(a.z, b.z) - reach) / CELL); j <= Math.floor((Math.max(a.z, b.z) + reach) / CELL); j++) for (let k = Math.floor((Math.min(a.x, b.x) - reach) / CELL); k <= Math.floor((Math.max(a.x, b.x) + reach) / CELL); k++) {
        const key = (k + 500) * 1000 + j + 500, list = this.cells.get(key);
        if (list) list.push(piece); else this.cells.set(key, [piece]);
      }
    }
  }
  near(x: number, z: number): Piece[] | undefined { return this.cells.get((Math.floor(x / CELL) + 500) * 1000 + Math.floor(z / CELL) + 500); }
  /** m to the closest one, `reach` at most. */
  away(x: number, z: number): number {
    let best = this.reach;
    for (const p of this.near(x, z) ?? []) {
      const t = Math.min(1, Math.max(0, ((x - p.ax) * p.dx + (z - p.az) * p.dz) / p.long)), d = Math.hypot(x - p.ax - t * p.dx, z - p.az - t * p.dz);
      if (d < best) best = d;
    }
    return best;
  }
  /** The ground cut or filled so that it meets the road. */
  grade(x: number, z: number, h: number): number {
    const list = this.near(x, z);
    if (!list) return h;
    let low = -Infinity, high = Infinity;
    for (const p of list) {
      const t = Math.min(1, Math.max(0, ((x - p.ax) * p.dx + (z - p.az) * p.dz) / p.long)), slack = Math.max(0, Math.hypot(x - p.ax - t * p.dx, z - p.az - t * p.dz) - HALF) * BANK, y = p.ay + t * p.dy;
      if (y - slack > low) low = y - slack;
      if (y + slack < high) high = y + slack;
    }
    return low > high ? (low + high) / 2 : Math.min(high, Math.max(low, h));
  }
}
const roads = new Net(Object.values(ROADS), 70), tracks = new Net(Object.values(TRACKS), 12);
export const offRoad = (x: number, z: number): number => roads.away(x, z);
export const offTrack = (x: number, z: number): number => tracks.away(x, z);

const PAD = 15; // m around a stop
const pads = Object.values(STOPS).map(({ x, z }) => ({ x, z, y: roads.grade(x, z, natural(x, z)) }));
/** Small ramps of sand along the shortcuts: where, heading, length, height. */
export const KICKERS = [
  { x: 1400, z: 205, heading: Math.atan2(340, -280), long: 16, rise: 2.4, half: 5 },
  { x: 1850, z: -800, heading: Math.atan2(-220, -340), long: 16, rise: 2.4, half: 5 },
  { x: 700, z: -485, heading: Math.atan2(-580, 520), long: 16, rise: 2.2, half: 5 },
  { x: LEAP.x, z: LEAP.lip, heading: 0, long: LEAP.long, rise: LEAP.rise, half: LEAP.half },
];
const kicks = KICKERS.map((k) => ({ ...k, sin: Math.sin(k.heading), cos: Math.cos(k.heading) }));

export function height(x: number, z: number): number {
  let h = roads.grade(x, z, natural(x, z));
  for (const p of pads) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < PAD + 24 && roads.away(x, z) > HALF) h = lerp(p.y, h, smoothstep(PAD, PAD + 24, d));
  }
  for (const k of kicks) {
    const dx = x - k.x, dz = z - k.z, on = dx * k.sin + dz * k.cos;
    if (on > 1 || on < -k.long) continue;
    const off = Math.abs(dx * k.cos - dz * k.sin), t = 1 + on / k.long;
    h += k.rise * Math.min(1, t * t) * smoothstep(k.half + 3, k.half, off) * smoothstep(1, 0, on);
  }
  return h;
}

/** Wet brine, 0..1: soft, darker, in patches between the shore and the island. */
export function brineAt(x: number, z: number): number {
  const salt = inside(LAKE, x, z);
  if (salt < 0.1) return 0;
  return smoothstep(0.14, 0.24, perlin(x / 150, z / 150, 71) + 0.25 * perlin(x / 40, z / 40, 73)) * smoothstep(0.1, 0.2, salt) * smoothstep(120, 220, Math.hypot(x - S.mast.x, z - S.mast.z)) * smoothstep(-60, -190, z + 110 * perlin(x / 170, z / 90, 79));
}

type Tint = [r: number, g: number, b: number, share: number];
const tinted: Tint = [0, 0, 0, 0];
const paint = (r: number, g: number, b: number, share: number): Tint => { tinted[0] = r; tinted[1] = g; tinted[2] = b; tinted[3] = share; return tinted; };

export const LAND: Land = {
  biome: 5, cell: 2, sight: 2300, height,
  surface(x, z) {
    const road = roads.away(x, z), paved = 1 - smoothstep(4.4, 5.4, road), verge = 1 - smoothstep(5, 10, road), salt = smoothstep(0.06, 0.16, inside(LAKE, x, z)), wet = salt * brineAt(x, z) * (1 - verge);
    const dune = smoothstep(0.02, 0.2, inside(DUNES, x, z)), worn = 1 - smoothstep(2.6, 5, tracks.away(x, z)), top = smoothstep(0, 0.1, inside(PLATEAU, x, z));
    return {
      asphalt: paved, salt: salt * (1 - wet), mud: wet * 0.9, gravel: Math.max(verge, 0.75 * worn, 0.5 * top, (1 - dune) * (0.3 + 0.35 * perlin(x / 110, z / 110, 81))), dirt: worn * (1 - paved),
      rock: 0, heat: 0.45 + 0.35 * dune + 0.3 * top + 0.25 * perlin(x / 300, z / 300, 83),
    };
  },
  tint(x, z) {
    const salt = inside(LAKE, x, z);
    if (salt > 0.08 && roads.away(x, z) > HALF) {
      const wet = brineAt(x, z);
      if (wet > 0.03) return paint(0.2, 0.36, 0.34, 0.8 * wet);
      // The plates of the crust, and the grey ways across it.
      const worn = 1 - smoothstep(2, 4.5, tracks.away(x, z));
      if (worn > 0.05) return paint(0.42, 0.36, 0.29, 0.75 * worn);
      return paint(0.56, 0.47, 0.38, 0.45 * (1 - smoothstep(0.02, 0.09, worleyBorder(x / 26, z / 26, 91))));
    }
    const worn = 1 - smoothstep(2.4, 4.6, tracks.away(x, z));
    return worn > 0.05 ? paint(0.3, 0.19, 0.12, 0.6 * worn) : null;
  },
};
