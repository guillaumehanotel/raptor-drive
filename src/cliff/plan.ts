import { Way } from '../architecture/street';
import type { P3 } from '../architecture/mesh';
import { fbm } from '../noise';

/**
 * Les Balcons, in its own frame: x to the east, z to the south, y = 0 on the corniche in front of the Porch.
 * The gorge runs from the east to the west; the river is 62 m under the road, the plateau 38 m over it.
 * South: the Rive du Soir, which has the sun in the afternoon, and the road. North: the Rive du Matin and its terraces.
 */
export const RIM = 38, BED = -62;
/** m, what the town needs of the land around its origin: its road joins the plateau on the circle. */
export const RADIUS = 330;

const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const ease = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** A soft line through points, given by x: no overshoot. */
export function curve(points: readonly (readonly [number, number])[]): (x: number) => number {
  const n = points.length, d = points.map((_, i) => (i && i < n - 1 ? (points[i + 1][1] - points[i - 1][1]) / (points[i + 1][0] - points[i - 1][0]) : 0));
  d[0] = (points[1][1] - points[0][1]) / (points[1][0] - points[0][0]); d[n - 1] = (points[n - 1][1] - points[n - 2][1]) / (points[n - 1][0] - points[n - 2][0]);
  return (x) => {
    if (x <= points[0][0]) return points[0][1] + d[0] * (x - points[0][0]);
    if (x >= points[n - 1][0]) return points[n - 1][1] + d[n - 1] * (x - points[n - 1][0]);
    let i = 0; while (x > points[i + 1][0]) i++;
    const [a, p] = points[i], [b, q] = points[i + 1], h = b - a, t = (x - a) / h, u = t * t, v = u * t;
    return (2 * v - 3 * u + 1) * p + (v - 2 * u + t) * h * d[i] + (3 * u - 2 * v) * q + (v - u) * h * d[i + 1];
  };
}

// ---- The corniche ------------------------------------------------------------------------------------------------

/** z of the middle of the road. */
export const roadZ = curve([[-700, 250], [-420, 88], [-330, 58], [-250, 47], [-190, 40], [-150, 34], [-118, 25.5], [-90, 18.5], [-66, 14.8], [-44, 12.4], [-24, 7.6], [-12, 3.4], [0, 0.6], [12, -1.6], [26, -5.6], [44, -12], [74, -23], [116, -37], [170, -50], [240, -60], [330, -64], [420, -66]]);
/** Its height. */
export const roadY = curve([[-420, RIM], [-330, RIM], [-300, 36.5], [-118, 1.6], [-92, 0.1], [-60, 0], [-10, 0], [20, 0.4], [60, 5.2], [220, 34.5], [250, RIM - 0.4], [330, RIM], [420, RIM]]);
const xs: number[] = []; for (let x = 330; x >= -330; x -= 6) xs.push(x);
/** From the plateau in the east to the plateau in the west. `off` > 0: on the left, toward the cliff; the void is on the right. */
export const WAY = new Way(xs.map((x) => [x, roadZ(x)]));
/** m along the road of a point given by its x. */
export const along = (x: number): number => WAY.locate(x, roadZ(x), 3)!.s;
/** m from the middle to the void, and to the foot of the houses. */
export const EDGE = 3.95, FOOT = 4.7;
export const slope = (f: (x: number) => number, x: number): number => (f(x + 0.5) - f(x - 0.5));
/** m from the middle of the road, > 0 toward the cliff. */
export const roadOff = (x: number, z: number): number => (z - roadZ(x)) / Math.hypot(1, slope(roadZ, x));
/** Where one stands on the corniche. The road is a little hollow, worn by the wheels. */
export const roadLevel = (x: number, off: number): number => roadY(x) + 0.05 * clamp(Math.abs(off) / 3.4) ** 2 - 0.035 * Math.exp(-(((Math.abs(off - 0.1) - 0.85) / 0.33) ** 2));

/** Where the houses of the corniche stand: their middle by x, m from the middle of the road, m over it. They look at the road, or along it (`across`). */
export interface Place { x: number; off: number; up?: number; across?: boolean; /** What is dug in the rock behind it, in its frame: middle of the foot, sizes. */ dug?: [x: number, y: number, z: number, w: number, h: number, d: number][] }
export const PLACES: Record<string, Place> = {
  grocer: { x: -12.6, off: 4.5, dug: [[-3.1, 0.3, -2.6, 3.6, 3.4, 5.2], [2.1, 0.3, -2.2, 2.8, 3, 4.4], [-14.1, 0.3, -2, 2.8, 2.8, 4], [-15.6, 0, 1.3, 7.6, 4.9, 2.7]] },
  porch: { x: -23.4, off: 0, across: true, dug: [[-6.6, 0, 0, 7, 9.4, 5.4], [0, 0, 0, 10, 10.6, 5.4]] },
  mender: { x: 31, off: 4.7, dug: [[0, 0, -2.4, 7, 4.4, 5], [1.5, 0, 1.6, 19, 6.4, 4.4]] },
  keeper: { x: -84, off: 4.7, dug: [[0, 0, -2.2, 4, 9.4, 4.6], [0.6, 0, 1.6, 9.5, 9.8, 4.6]] },
  landing: { x: -40, off: 4.7, dug: [[0, 0, -2.4, 8, 6.4, 5]] },
  // Along the road (wayside.ts): what is too thick to lean on the rock is set in it.
  'store-west': { x: -64.5, off: 4.75, dug: [[0, 0, -1.3, 4.8, 3.3, 2.5], [0, 0, 1.2, 7.4, 4.9, 2.7]] }, 'store-east': { x: 47.5, off: 4.75, dug: [[0, 0, -1.3, 4.8, 3.3, 2.5], [0, 0, 1.2, 7.4, 4.9, 2.7]] },
  'shrine-west': { x: -71.5, off: 4.9, dug: [[0, 0, 0.8, 3.2, 3.1, 1.9]] }, 'shrine-east': { x: 21.5, off: 4.9, dug: [[0, 0, 0.8, 3.2, 3.1, 1.9]] }, trough: { x: -52.5, off: 4.7, dug: [[-0.2, 0, 0.9, 10.5, 3.9, 2.4]] },
};
/** Its frame: origin and turn. */
export function placeOf({ x, off, up = 0, across }: Place): { at: P3; yaw: number } {
  const s = along(x), { dx, dz } = WAY.at(s), [px, pz] = WAY.beside(s, off);
  return { at: [px, roadY(x) + up, pz], yaw: across ? Math.atan2(-dx, -dz) : Math.atan2(-dz, dx) };
}

/** The cage of the ferryman, over the void; the beam over it. */
export const LIFT = { x: -10, z: -4.4, y: 0.05, beam: 14.5 };
/** The needle of rock with the café, off the corniche: its axis. */
export const NEEDLE = { x: -6.2, z: -13.2, r: 3.9, y: 0.9 };
/** The landing of the river, under the hoist of the post. */
export const QUAY: P3 = [-86, -58.6, -27.2];
/** From the café to the third ledge: the only way on foot to the Rive du Matin. */
export const CATWALK_2: [P3, P3] = [[-9.9, 0.97, -10.5], [-27.4, 4.05, -32.4]];
/** The way the café of the needle looks. */
export const LEAN = [0.25, 0.968] as const;
/** The café of the needle: the middle of its opening, and the way it looks. */
export const CAFE = { x: NEEDLE.x + LEAN[0], z: NEEDLE.z + LEAN[1], y: 0.95, yaw: Math.atan2(LEAN[0], LEAN[1]) };
/** The planks that lead to it, from the parapet. */
export const CATWALK: [P3, P3] = [[5.6, 0.12, -4.95], [-2.9, 0.95, -12.1]];

// ---- The other wall ----------------------------------------------------------------------------------------------

/** z of the north wall at the height of the road. */
export const northZ = curve([[-700, 90], [-560, 12], [-470, -66], [-390, -118], [-300, -136], [-210, -128], [-150, -112], [-108, -82], [-80, -56], [-62, -45], [-40, -41], [-18, -42], [10, -50], [44, -68], [90, -92], [150, -118], [230, -140], [330, -160], [500, -190]]);
/** Terraces of the Rive du Matin: middle, half sizes, height of their floor. From the highest to the lowest. */
export interface Terrace { x: number; z: number; a: number; b: number; y: number; turn?: number }
export const TERRACES: readonly Terrace[] = [
  { x: -64, z: -37, a: 10, b: 9, y: 16.5 },
  { x: -57, z: -28.5, a: 9, b: 8.5, y: 10.5, turn: 0.2 },
  { x: -35.5, z: -35, a: 9, b: 8, y: 4, turn: -0.1 },
  { x: -45.5, z: -28, a: 9.5, b: 9, y: 1.6 },
  { x: -55, z: -22, a: 10, b: 8, y: -7.4, turn: -0.15 },
  { x: -38, z: -24.5, a: 10, b: 9.5, y: -13.6 },
  { x: -50.5, z: -16.8, a: 8.5, b: 7.2, y: -18.4 },
  { x: -38, z: -17.5, a: 10, b: 7.5, y: -24.2, turn: 0.1 },
  // Beyond the bridge: a hamlet, on its own spur.
  { x: -98, z: -55, a: 13, b: 10, y: -14, turn: 0.4 },
];
export const HAMLET = 8;

/** A place of a terrace, by its two axes from −1 to 1. */
export const onTerrace = (k: number, u: number, v: number, up = 0): P3 => { const { x, z, a, b, y, turn = 0 } = TERRACES[k], c = Math.cos(turn), s = Math.sin(turn); return [x + u * a * c + v * b * s, y + up, z - u * a * s + v * b * c]; };
/** The houses of the terraces, as morning.ts sets them: terrace, its two axes, yaw, sizes. The rock is taken out where they are. */
export const HOUSES: readonly (readonly [k: number, u: number, v: number, yaw: number, w: number, h: number, d: number])[] = [
  [0, 0.15, -0.35, 0.5, 4.6, 3.2, 3.6], [0, -0.55, -0.1, 0.75, 3.6, 4.6, 3.4], [0, 0.7, -0.45, 0.35, 3, 2.5, 3], [1, 0.4, 0.22, 0.5, 5, 3, 3.8], [1, -0.4, 0.3, 0.3, 3.4, 2.6, 3], [2, -0.1, -0.2, 0.42, 5.4, 4.9, 4.4],
  [3, 0.74, 0.36, 0.35, 4.2, 3.4, 3.4], [3, 0.02, 0.5, 0.25, 3, 2.4, 2.6], [4, 0.5, 0.5, 0.4, 4.6, 2.9, 3.4], [4, -0.02, 0.58, 0.2, 3, 3.6, 3], [5, 0.6, 0.1, 0.45, 4, 3, 3.4], [5, 0, 0.5, 0.25, 3.2, 4.2, 3], [6, -0.5, 0.42, 0.25, 3, 2.6, 2.6], [7, -0.1, 0.2, 0.3, 4.4, 2.7, 3.4],
];
/** The homes of the wall that share a flight of planks: from one ledge to the other. */
export const SHARED: readonly [number, number][] = [[10, 11], [13, 14], [16, 17]];
/** The stairs of the Rive du Matin, from the lowest ledge to the street of the bridge: foot, head, width, side of its wall, m of wall under its foot, m under its foot where its arches start. */
export const CLIMBS: readonly [P3, P3, number, -1 | 0 | 1, number?, number?][] = [
  [[-37, -24.2, -11], [-43, -18.4, -12], 1.5, 1], [[-49, -18.4, -10.9], [-43.4, -13.6, -14.5], 1.5, -1], [[-40.6, -13.6, -17.3], [-46.9, -7.4, -15], 1.5, 1], [[-52.4, -7.4, -14.1], [-43.2, 1.6, -18.7], 1.6, -1, 6.4, 0],
  [[-42.7, 1.6, -24.2], [-42.1, 4, -28.3], 1.3, 0], [[-41.4, 1.6, -20.3], [-49.4, 10.5, -23.8], 1.6, 1], [[-52.4, 10.5, -23.4], [-57.8, 16.5, -28.4], 1.5, -1],
  // The last two go up to the street of the bridge.
  [[-62.5, 16.5, -37], [-54.6, 24.8, -39.4], 1.5, -1], [[-54, 24.8, -40.6], [-66.6, 33, -41.8], 1.5, 1, 8.8],
];
/** Where a flight leaves a ledge or comes to one: the rock goes as far as its first and its last step. Middle, half width. */
export const LANDINGS: readonly [P3, number][] = [...([[[-41.1, -13.6, -15.7], 1.3], [[-46.6, -18.4, -10.4], 1.9], [[-44.8, -18.4, -11.5], 1.4]] as [P3, number][]), ...CLIMBS.flatMap(([a, c, wide]) => { const dx = c[0] - a[0], dz = c[2] - a[2], go = 0.95 / Math.hypot(dx, dz); return [[[a[0] - dx * go, a[1], a[2] - dz * go], wide / 2 + 0.75], [[c[0] + dx * go, c[1], c[2] + dz * go], wide / 2 + 0.75]] as [P3, number][]; }).filter(([[, y]]) => TERRACES.some((t) => Math.abs(t.y - y) < 0.1))];
/** Height of a flight of stairs over a place, or null: `more` m wider on each side. */
export function flightAt(x: number, z: number, more = 0): { y: number; head: number } | null {
  for (const [[ax, ay, az], [cx, cy, cz], wide] of CLIMBS) { const dx = cx - ax, dz = cz - az, long = Math.hypot(dx, dz), t = ((x - ax) * dx + (z - az) * dz) / (long * long); if (t > 0 && t < 1 && Math.abs((x - ax) * dz - (z - az) * dx) / long < wide / 2 + more) return { y: ay + (cy - ay) * t, head: cy }; }
  return null;
}
/** Whether a place is left free, for whoever goes up or down: ends of the stairs and of the footbridge. */
export const onWay = ([x, y, z]: P3, r = 1.35): boolean => [...CLIMBS.flatMap(([a, c]) => [a, c]), CATWALK_2[1], ...LANDINGS.map(([at]) => at)].some(([a, h, c]) => Math.abs(h - y) < 1.6 && Math.hypot(a - x, c - z) < r);
/** The wheel of buckets: its axle. The cabin of the post: the middle of its front, and its rope. */
export const WHEEL = { at: [-26.2, -11.4, -18.6] as P3, yaw: 1.45 }, /** The houses that hang, up the river. */
  HANG = { at: [15, 1.5, -47.6] as P3, yaw: 0.34 }, GLASS = { at: [-49, 24.95, -40.2] as P3, yaw: 0.45 }, SPOUT: P3 = [-24.75, -6.1, -19.6], POST = { at: [-77, 16.5, -30.4] as P3, yaw: -0.75, rope: 40 };

/**
 * Homes in the wall itself, sill and size. Without `z` they are set on the first rock met coming from the south; `yaw`
 * then follows its face. The first ten answer the right of the arrival, the others the walk up the river.
 */
export interface Nook { x: number; y: number; w: number; h: number; kind: 'vault' | 'front'; z?: number; yaw?: number }
export const NOOKS: readonly Nook[] = [
  { x: -54, y: 2.6, w: 4.2, h: 4.8, kind: 'vault' }, { x: -49.8, y: 6.4, w: 3.2, h: 2.7, kind: 'front' }, { x: -49.1, y: 5.6, z: -29.3, yaw: 1.3, w: 3.4, h: 2.9, kind: 'front' }, { x: -53.6, y: 11, z: -35.9, yaw: 1.13, w: 3.4, h: 4.2, kind: 'vault' },
  { x: -43.6, y: -6.2, w: 4.8, h: 5.4, kind: 'vault', yaw: 0.7 }, { x: -38.4, y: -4.6, w: 3.6, h: 4.4, kind: 'front', yaw: 0.8 }, { x: -36.4, y: -13.6, z: -25, yaw: 1.2, w: 4.2, h: 4.6, kind: 'vault' }, { x: -30.6, y: -9.6, w: 3.4, h: 2.8, kind: 'front', yaw: 0.6 },
  { x: -31.2, y: -20.4, w: 4.2, h: 4.8, kind: 'vault', yaw: 0.5 }, { x: -66, y: 8.8, w: 4, h: 4.4, kind: 'vault' },
  { x: -21, y: 8, w: 4.4, h: 5, kind: 'vault' }, { x: -15.6, y: 10.6, w: 3.6, h: 2.9, kind: 'front' }, { x: -15, y: -4, w: 3.8, h: 4.4, kind: 'front' }, { x: -4, y: 5, w: 5, h: 5.6, kind: 'vault' }, { x: 1.9, y: 8.4, w: 3.4, h: 2.8, kind: 'front' },
  { x: 2, y: -8, w: 4.2, h: 4.6, kind: 'vault' }, { x: 31, y: 1, w: 4.6, h: 5.2, kind: 'vault' }, { x: 36.9, y: 3.7, w: 3.6, h: 4.5, kind: 'front' }, { x: 24, y: 13, w: 3.8, h: 4.4, kind: 'vault' }, { x: 24.5, y: -9, w: 3.6, h: 2.8, kind: 'front' },
];

// ---- The bridge --------------------------------------------------------------------------------------------------

/** Its south end; its x axis runs to the north, its z axis toward whoever comes along the corniche. */
export const BRIDGE = { x: -125, z: 24, y: 33, yaw: Math.atan2(0.7958, 0.6055), long: 115.6, wide: 11, piers: [0.7, 19.7, 38.7, 57.7, 76.7, 95.7] as readonly number[], span: 19 };
export const onBridge = (x: number, y: number, z: number): P3 => { const c = Math.cos(BRIDGE.yaw), s = Math.sin(BRIDGE.yaw); return [BRIDGE.x + x * c + z * s, BRIDGE.y + y, BRIDGE.z - x * s + z * c]; };
/** The channel of the aqueduct, in the frame of the bridge: its middle, half its width. */
export const CHANNEL = { z: -4.02, half: 0.62 };

/** Where the bridge goes into the plateau: a street cut in the rock, that climbs. Height of its floor, or null. */
export function cutting(x: number, z: number): number | null {
  const c = Math.cos(BRIDGE.yaw), s = Math.sin(BRIDGE.yaw), dx = x - BRIDGE.x, dz = z - BRIDGE.z, long = dx * c - dz * s;
  const side = Math.abs(dx * s + dz * c);
  // Its mouth is open: no blade of rock left standing on either side.
  if (side > 6.1 && side < 20 && long > 76 && long < 104) return BRIDGE.y + 1.6 + 0.14 * (side - 6.1) + 9 * ease(96, 104, long);
  if (side > 6.1 || (long > -2 && long < 80) || long < -48 || long > 150) return null;
  return BRIDGE.y - 0.25 + (long > 0 ? 9.5 * ease(100, 136, long) : 5.6 * ease(6, 36, -long));
}

// ---- The land under it all ---------------------------------------------------------------------------------------

/** Slow waves of the plateau. */
const wave = (x: number, z: number): number => 1.6 * Math.sin(x * 0.021 + z * 0.013) + 1.1 * Math.sin(z * 0.037 - x * 0.011 + 1.3) + 0.5 * Math.sin(x * 0.083) * Math.sin(z * 0.071);
/** Height of the plateau. */
export const plateau = (x: number, z: number): number => RIM + wave(x, z) * 0.8;
/** The river: its middle. */
export const riverZ = (x: number): number => { const n = northZ(x), s = roadZ(x) - EDGE, m = (n + s) / 2; return m + (s - n) * 0.16 * Math.sin(x * 0.031 + 0.6) + (x > -72 && x < -26 ? 15 * ease(-72, -56, x) * (1 - ease(-42, -26, x)) : 0); };
/** Half the width of the river. */
export const riverHalf = (x: number): number => 3.6 + 0.9 * Math.sin(x * 0.05) + 5 * ease(60, 260, Math.abs(x + 40));
/**
 * Height of the land in the frame of the town, a pure function. It stays behind the sculpted rock: what shows of it is
 * the bed of the river and the plateau. Beyond the town it is the gorge itself, on both sides.
 */
export function cliffLand(x: number, z: number): number { const own = slab(x, z), cut = own > BRIDGE.y - 1 ? cutting(x, z) : null; return cut === null ? own : Math.min(own, cut - 0.35); }
function slab(x: number, z: number): number {
  const road = roadZ(x), edge = road - EDGE, north = northZ(x), rim = plateau(x, z), off = z - road, near = 1 - ease(150, 250, Math.abs(x + 20));
  // South: the bed, a rise hidden in the rock under the road, the road, the wall behind the houses.
  const deck = roadY(x) - 1.6, bed = BED + 1.4 * Math.min(1, Math.abs(z - riverZ(x)) / 9) ** 2 + 0.5 * Math.sin(x * 0.19 + z * 0.13);
  if (z > edge) {
    const under = bed + (deck - bed) * ease(4, 11 + 14 * (1 - near), z - edge), up = Math.max(0, rim - deck);
    // Where the road comes out on the plateau the land joins it.
    return off < 8 ? under : under + up * ease(9, 17, off);
  }
  if (z < north) return bed + (rim + 4 - bed) * ease(7, 17 + 16 * (1 - near), north - z);
  // Between the two: rubble at the foot of the far walls.
  const foot = Math.min(edge - z, z - north);
  return bed + 15 * (1 - near) * (1 - ease(0, 26, foot));
}
/** What it is made of: linear colour and how much of it covers the desert. */
export function cliffSoil(x: number, z: number): [number, number, number, number] | null {
  // Outside, the pale earth of the road goes on for a while, wider and wider, then it is the plateau.
  const far = Math.abs(x), n = far > 262 ? fbm(x * 0.09, z * 0.13, 2, 3) : 0, side = Math.abs(z - roadZ(x)) + 5 * n;
  const pale = ease(268, 300, far) * ease(405, 335, far + 30 * n) * ease(9 + 0.1 * Math.max(0, far - 300), 4.4, side);
  const y = cliffLand(x, z), wet = 1 - ease(3, 9, Math.abs(z - riverZ(x))), tuft = y < BED + 6 ? ease(0.02, 0.34, fbm(x * 0.17, z * 0.17, 2, 9)) * ease(1, 4.5, Math.abs(z - riverZ(x)) - riverHalf(x)) : 0, own: [number, number, number, number] = y < BED + 6 ? [0.13 - 0.05 * wet - 0.07 * tuft, 0.06 - 0.02 * wet + 0.045 * tuft, 0.046 - 0.012 * wet - 0.018 * tuft, 0.94] : y > RIM - 8 ? [0.55, 0.25, 0.14, 0.75] : [0.42, 0.15, 0.085, 0.95];
  // (Within 258 m of the town a colour counts whole, then less and less: it is given back here.)
  if (pale > 0) { const give = pale * 1.75; own.forEach((v, c) => { own[c] = v + ([0.92, 0.5, 0.26, 1.75][c] - v) * (c === 3 ? pale : Math.min(1, give)); }); }
  return own;
}
