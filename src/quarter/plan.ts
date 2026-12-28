import { Way } from '../architecture/street';
import { fbm, smoothstep } from '../noise';

/**
 * THE STREET OF THE CLOCK, AS IT IS DRAWN BY HAND. Metres; x to the east, z to the south, the foot of the collector at
 * the origin. `s` runs along the street, from the gate of the ring (0, in the north) to the tower; `off` is to its left,
 * the east. The canal keeps to the right and comes down toward the gate.
 */
export const WAY = new Way([[-4, -250], [13, -216], [25, -178], [28, -140], [22, -102], [10, -66], [0, -33]]);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** m from the axis: the two banks of the water, the road between the houses. */
export const CANAL = { near: -3.4, far: -6.7, half: 1.65, axis: -5.05, deep: 1.35 } as const;
/** Covered with iron plates, where the street is too narrow for it. */
export const COVERED: readonly [number, number] = [9.2, 25.4];
/** The branch that goes to the yard of the nets, under the hump bridge and beside the bakery. */
export const BRANCH = { s0: 28.75, s1: 30.35, to: 13 } as const;
export const BRIDGE = { s: 29.55, off: 2.85, long: 5.5, wide: 2.0, rise: 0.5 } as const;
/** m along the street where the water falls by a step. */
export const FALLS: readonly number[] = [45, 84, 116, 150];
/** Past the last house: gardens held by walls on both sides, then the forecourt of the tower, where one turns round. `left`, `right`: how far the paving goes, under the walls too. */
export const CLIMB = { s0: 125, s1: 169, left: 13, right: 13, end: 199 } as const;
/** m from the axis: the end of the paving on that side. */
export const climbWall = (off: number) => (off > 0 ? CLIMB.left : CLIMB.right);
/** The walls of the climb, length by length: from where to where, how far from the axis, how high. No two alike, and a garden in each hollow. */
export interface Bank { s0: number; s1: number; off: number; h: number }
export const BANKS: { left: readonly Bank[]; right: readonly Bank[] } = {
  left: [{ s0: 125, s1: 132, off: 6.8, h: 3.5 }, { s0: 132, s1: 141.6, off: 11.8, h: 2.5 }, { s0: 141.6, s1: 149.6, off: 7.2, h: 2.7 }, { s0: 149.6, s1: 159.4, off: 11.2, h: 1.9 }, { s0: 159.4, s1: 168.6, off: 7.6, h: 3.7 }],
  right: [{ s0: 125, s1: 133.6, off: 9.3, h: 2.4 }, { s0: 133.6, s1: 145, off: 12.4, h: 3.1 }, { s0: 145, s1: 156.4, off: 9.3, h: 3.6 }, { s0: 156.4, s1: 168.6, off: 10.2, h: 1.7 }],
};
/** Steps cut in the first high wall, up to the lane of the gardens: from where to where, how deep. */
export const CUT = { s0: 143.6, s1: 146.4, off: 12.2, h: 2.7 } as const;
/** The room of the cobbler, dug under the garden on the other side: from where to where, how deep. */
export const DEN = { s0: 134.8, s1: 138.4, off: 15.9 } as const;
/** The forecourt and the terraces over it, about the foot of the tower. `yaw`: the way they look. `low`, `high`: the front of each, m from the tower, and its floor. `half`: rad, how far they go on each side. */
export const COURT = { yaw: Math.PI - 0.149, off: 13.3, low: { r: 66, back: 62.2, y: 24.18, half: 0.225 }, high: { r: 60, y: 29.05, half: 0.6 } } as const;
export const SQUARE = { s0: 64.5, s1: 82.5, deep: 27 } as const;

/** A house: its file in houses/, where it starts, how far its front is from the axis; its width is in the file. */
export interface Lot { id: string; side: 1 | -1; s: number; off: number; w: number; /** rad, turned from the line of the street. */ turn?: number; wear?: number }
export const LOTS: readonly Lot[] = [
  { id: 'gatehouse', side: 1, s: 0.4, off: 4.2, w: 9 }, { id: 'garage', side: 1, s: 9.4, off: 6.2, w: 13 }, { id: 'seamstress', side: 1, s: 22.4, off: 4.6, w: 6 },
  { id: 'bakery', side: 1, s: 31, off: 4.7, w: 9.2 }, { id: 'weighhouse', side: 1, s: 40.6, off: 5.9, w: 8 }, { id: 'post', side: 1, s: 52.8, off: 4.7, w: 10 },
  { id: 'four-floors', side: 1, s: 63, off: 4.3, w: 7 }, { id: 'tavern', side: 1, s: 70.2, off: 5.4, w: 12 }, { id: 'company', side: 1, s: 82.6, off: 8.6, w: 18 },
  { id: 'workshop', side: 1, s: 101, off: 5.2, w: 9 }, { id: 'notary', side: 1, s: 110.4, off: 6.4, w: 12 },
  { id: 'cistern-house', side: -1, s: 0.2, off: 5.6, w: 9 }, { id: 'barber', side: -1, s: 9.4, off: 4.1, w: 9 }, { id: 'soils', side: -1, s: 18.5, off: 4.5, w: 8 },
  { id: 'repose', side: -1, s: 27, off: 8.6, w: 16 }, { id: 'nursery', side: -1, s: 43.4, off: 7.6, w: 14 }, { id: 'pot-house', side: -1, s: 57, off: 7.9, w: 7.4 },
  { id: 'baths', side: -1, s: 65.6, off: 27, w: 16 }, { id: 'market', side: -1, s: 83.4, off: 8.2, w: 20 }, { id: 'hotel', side: -1, s: 103.8, off: 7.7, w: 12 },
];

/** The dome the whole town is built on: water has to flow outwards. The rest of the canton knows it too. */
export const dome = (r: number): number => 13 * (1 - smoothstep(30, 760, r));
/** m the street climbs between the gate and the steps of the tower. */
const climb = (s: number): number => 7.5 * smoothstep(-10, 215, s);
export const streetLevel = (s: number): number => { const { x, z } = WAY.at(s); return dome(Math.hypot(x, z)) + climb(Math.max(0, s)); };
/** The hill inside the ring, in broad terraces: the street is dug in it. */
const hill = (r: number, tall: number = HILL.low): number => { const t = 1 - smoothstep(66, 236, r), k = t * 4, step = Math.floor(k) + smoothstep(0.47, 0.53, k - Math.floor(k)); return tall * lerp(t, step / 4, 0.82); };
/** m: how tall it is along the street and about the tower, and how much taller on its flanks, where its roofs have to show over the ring for whoever comes by the road. */
export const HILL = { low: 16, more: 19 } as const;
const AXIS: readonly (readonly [x: number, z: number])[] = [[-4, -250], [17, -205], [28, -156], [23, -107], [8, -59], [0, 0]];
/** m of the hill there. */
export function tall(x: number, z: number): number {
  const r = Math.hypot(x, z);
  if (r < 68 || r > 236) return HILL.low;
  let away = Infinity;
  for (let k = 1; k < AXIS.length; k++) { const [ax, az] = AXIS[k - 1], dx = AXIS[k][0] - ax, dz = AXIS[k][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); away = Math.min(away, Math.hypot(x - ax - t * dx, z - az - t * dz)); }
  return HILL.low + HILL.more * smoothstep(48, 100, away) * smoothstep(68, 98, r);
}
/** m from the tower: where one terrace of the hill gives way to the next, held by a wall. */
export const HOLDS: readonly number[] = [0.125, 0.375, 0.625, 0.875].map((t) => { let r = 66; while (1 - smoothstep(66, 236, r) > t) r += 0.25; return r; });

/** Water of the canal at `s`: it runs with the street, a little less steep, and catches up at each fall. */
export function waterLevel(s: number): number {
  let from = -30, to: number = FALLS[0];
  for (let k = 0; k < FALLS.length; k++) if (s >= FALLS[k]) { from = FALLS[k]; to = FALLS[k + 1] ?? FALLS[k] + 40; }
  return streetLevel(s) - 0.17 - 0.3 * Math.min(1, Math.max(0, (s - from) / (to - from)));
}

/** Where the front of a house is, in the frame of the town. */
export interface Seat { x: number; y: number; z: number; yaw: number; s0: number; s1: number }
export function seat({ side, s, off, w, turn = 0 }: Lot): Seat {
  const [x0, z0] = WAY.beside(s, side * off);
  let to = s + w * 0.6;
  while (to < WAY.length && Math.hypot(WAY.beside(to, side * off)[0] - x0, WAY.beside(to, side * off)[1] - z0) < w) to += 0.05;
  const [x1, z1] = WAY.beside(to, side * off), long = Math.hypot(x1 - x0, z1 - z0) || 1, fx = (x1 - x0) / long, fz = (z1 - z0) / long;
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, y: streetLevel((s + to) / 2) + 0.04, yaw: (side > 0 ? Math.atan2(-fz, fx) : Math.atan2(fz, -fx)) + turn, s0: s, s1: to };
}
export const SEATS: ReadonlyMap<string, Seat & Lot> = new Map(LOTS.map((lot) => [lot.id, { ...lot, ...seat(lot) }]));

/** The paving: the street, then flat before each house at the height of its threshold, a stone at the edge (`STREET.sills`). */
export function floorLevel(s: number, off: number): number {
  let y = streetLevel(s);
  // The square is level, between its two low walls.
  if (off < -8) y = lerp(y, SEATS.get('baths')!.y - 0.04, smoothstep(8, 13.5, -off) * smoothstep(SQUARE.s0 - 1.5, SQUARE.s0 - 1, s) * (1 - smoothstep(SQUARE.s1 + 1, SQUARE.s1 + 1.5, s)));
  for (const one of SEATS.values()) {
    if (one.id === 'baths' || Math.sign(off) !== one.side || s < one.s0 - 0.8 || s > one.s1 + 0.8) continue;
    const near = smoothstep(one.off - 1.3, one.off - 0.8, Math.abs(off)) * smoothstep(one.s0 - 0.25, one.s0 + 0.25, s) * (1 - smoothstep(one.s1 - 0.25, one.s1 + 0.25, s));
    y = lerp(y, one.y - 0.04, near);
  }
  return y;
}

/** Where a point is along the street, a little before its first stone too: the threshold of the town is dug and paved as the rest. */
function along(x: number, z: number, reach: number): { s: number; off: number } | null {
  const [x0, z0] = WAY.beside(0, 0), [x1, z1] = WAY.beside(0, 1), lx = x1 - x0, lz = z1 - z0, off = (x - x0) * lx + (z - z0) * lz, dx = lz, dz = -lx, way = WAY.at(0), s = ((x - x0) * dx + (z - z0) * dz) * Math.sign(dx * way.dx + dz * way.dz);
  return s < 0 ? (s > -40 && Math.abs(off) < reach ? { s, off } : null) : WAY.locate(x, z, reach);
}
/** m into the earth held by the walls of the climb and of the forecourt, less than 0 in the open; and how high that earth is. */
function held(s: number, off: number): { deep: number; top: number } {
  const side = Math.abs(off), level = streetLevel(s);
  let deep = Infinity, near = Infinity, top = COURT.low.y - 0.12;
  const room = (a: number, c: number, out: number) => { const u = Math.max(a - s, s - c), v = side - out; return u > 0 && v > 0 ? Math.hypot(u, v) : Math.max(u, v); };
  deep = Math.min(room(-1e3, CLIMB.s0, off > 0 ? 6.8 : 9.3), room(CLIMB.s1 - 0.4, 1e3, COURT.off), off > 0 ? room(CUT.s0, CUT.s1, CUT.off) : room(DEN.s0, DEN.s1, DEN.off));
  for (const { s0, s1, off: out, h } of off > 0 ? BANKS.left : BANKS.right) {
    deep = Math.min(deep, room(s0, s1, out));
    const gap = Math.max(s0 - s, s - s1);
    if (gap < near && s < CLIMB.s1) { near = gap; top = level + h; }
  }
  return { deep, top };
}
/** The land under the town, within the ring road. The paving and the houses cover the trench of the street. */
export function townLand(x: number, z: number): number {
  const r = Math.hypot(x, z), base = dome(r);
  if (r > TOWN) return base;
  const free = base + hill(r, tall(x, z)), near = z < -26 && Math.abs(x) < 90 ? along(x, z, 60) : null;
  if (!near) return free;
  const { s, off } = near, level = streetLevel(s), square = s > SQUARE.s0 - 6 && s < SQUARE.s1 + 6 && off < 0, side = Math.abs(off), late = smoothstep(CLIMB.s0 - 1, CLIMB.s0 + 3, s);
  let y = lerp(level, free, smoothstep(square ? 40 : 19, square ? 58 : 44, side)), under = 1 - smoothstep(square ? 28 : 11.5, square ? 31 : 13.5, side);
  if (late > 0) {
    // Along the climb the gardens stand on the first wall, the hill behind them.
    const { deep, top } = held(s, off), garden = lerp(lerp(level, Math.min(free, top), smoothstep(0.9, 1.9, deep)), free, smoothstep(17, 34, side));
    y = lerp(y, garden, late); under = lerp(under, 1 - smoothstep(-0.2, 0.7, deep), late);
  }
  y -= 2.4 * under * smoothstep(-7.5, -5, s) * (1 - smoothstep(CLIMB.end - 1, CLIMB.end + 3, s));
  // The earth behind the arcades of the forecourt, a terrace higher each time.
  if (s < CLIMB.s1) return y;
  const { low, high } = COURT;
  return lerp(lerp(y, Math.max(y, low.y - 0.5), 1 - smoothstep(low.back - 2.1, low.back - 1.1, r)), Math.min(free, high.y - 0.4), 1 - smoothstep(high.r - 2.6, high.r - 1.4, r));
}

/** m from the tower within which the land is this one, and no other. */
export const TOWN = 262;
/** The roads of the country that come to the gate, kept free of houses and trees: x, z. North: down to the gate. Round: from there around the ring, and away to the south. */
export const APPROACHES: { north: readonly (readonly [number, number])[]; round: readonly (readonly [number, number])[] } = {
  north: [[-30, -1290], [20, -1150], [18, -980], [-30, -800], [-68, -620], [-66, -460], [-37, -330], [-6.7, -255.4]],
  round: [[-46, -356], [50, -345], [180, -292], [290, -185], [336, -20], [306, 150], [205, 280], [85, 352], [12, 450], [-10, 700], [0, 1000]],
};
/** m from the middle of the closest of them, no more than `most`. */
export function approach(x: number, z: number, most = 60): number {
  let best = most;
  for (const list of [APPROACHES.north, APPROACHES.round]) for (let k = 1; k < list.length; k++) {
    const [ax, az] = list[k - 1], dx = list[k][0] - ax, dz = list[k][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return best;
}
/**
 * THE PLAIN. Water leaves the ring by a few arches only: each of its lanes has its canal, its poplars and, here and there, a hamlet.
 * Between them, nothing: x, z of the lane, then from and to, m along it, for each place where people live.
 */
export interface Lane { line: readonly (readonly [number, number])[]; hamlets: readonly (readonly [from: number, to: number])[]; /** m of canal beside it, from its start. */ canal: number }
export const LANES: readonly Lane[] = [
  { line: [[-152, -214], [-205, -300], [-236, -398], [-214, -520], [-262, -640], [-330, -780]], hamlets: [[88, 236], [392, 500]], canal: 330 },
  { line: [[122, -234], [168, -330], [232, -424], [214, -560], [292, -700], [300, -820]], hamlets: [[150, 262], [420, 520]], canal: 300 },
  { line: [[-262, -20], [-372, -58], [-468, -30], [-590, -110], [-760, -120]], hamlets: [[110, 226], [380, 460]], canal: 260 },
  { line: [[258, 40], [372, 66], [470, 30], [610, 84], [770, 60]], hamlets: [[126, 240], [390, 470]], canal: 270 },
  { line: [[-108, 242], [-176, 350], [-170, 470], [-280, 600], [-300, 780]], hamlets: [[130, 250], [400, 490]], canal: 270 },
  { line: [[168, 200], [262, 330], [350, 420], [360, 560], [470, 700]], hamlets: [[160, 290], [440, 530]], canal: 300 },
];
/** Where a point is beside the closest lane, `most` m at the farthest: how far along it, how far from it (left more than 0). */
export function lane(x: number, z: number, most: number): { lane: Lane; s: number; off: number } | null {
  let best = most, found: { lane: Lane; s: number; off: number } | null = null;
  for (const one of LANES) for (let k = 1, from = 0; k < one.line.length; k++) {
    const [ax, az] = one.line[k - 1], dx = one.line[k][0] - ax, dz = one.line[k][1] - az, long = Math.hypot(dx, dz), t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (long * long))), ox = x - ax - t * dx, oz = z - az - t * dz, away = Math.hypot(ox, oz);
    if (away < best) { best = away; found = { lane: one, s: from + t * long, off: away * Math.sign(ox * dz - oz * dx) }; }
    from += long;
  }
  return found;
}
/** m from the lane: gardens and yards up to the first, fields up to the second. */
export const FIELDS = { from: 38, to: 118, wide: 26, long: 33 } as const;
/** Which field a point is in, and how far from its edge, m; null where nobody ploughs. */
export function field(at: { lane: Lane; s: number; off: number }): { kind: number; edge: number; row: number } | null {
  const side = Math.abs(at.off), { from, to, wide, long } = FIELDS, home = at.lane.hamlets.findIndex(([a, c]) => at.s > a - 26 && at.s < c + 26);
  if (side < from || side > to || home < 0) return null;
  const i = Math.floor((side - from) / wide), j = Math.floor(at.s / long), u = side - from - i * wide, v = at.s - j * long, seed = Math.imul(i + 3 + (at.off > 0 ? 40 : 0), 7349) ^ Math.imul(j + 11, 9151) ^ Math.imul(home + 1 + LANES.indexOf(at.lane) * 5, 3571), roll = ((seed ^ (seed >>> 5)) >>> 0) % 13;
  // The farthest are the first to be given up.
  if (roll > 12 - i * 2) return null;
  return { kind: SOWN[roll], edge: Math.min(u, wide - u, v, long - v), row: at.off };
}
/** Green corn, vines, wheat, ploughed earth, clover: the paints of a row, in its shade and in the sun. */
export const CROPS = [[0x4a6a2b, 0x8ba046], [0x7d5a3a, 0x9c7a4c], [0xa07d3c, 0xd6b160], [0x7a4d35, 0x9d6b49], [0x55752f, 0x92a64c]] as const;
/** What each of thirteen rolls sows: mostly green, a little wheat, one field at rest. */
const SOWN = [0, 1, 4, 0, 1, 3, 4, 1, 0, 2, 4, 0, 2] as const;
/** 0..1, how much of the water of the ring a place of the plain still gets: it leaks at the foot of the ring, runs along the canals, is spread around the hamlets. Then the sand. */
export function watered(x: number, z: number, at = lane(x, z, 175)): number {
  const r = Math.hypot(x, z);
  if (r > 1000) return 0;
  const patch = fbm(x * 0.012, z * 0.012, 3, 61);
  let much = 1 - smoothstep(272, 392 + 130 * patch, r);
  if (at) {
    const { lane: { canal, hamlets }, s, off } = at, side = Math.abs(off) + 55 * patch;
    much = Math.max(much, (1 - smoothstep(26, 108, side)) * (1 - smoothstep(canal - 40, canal + 70, s + 40 * patch)));
    for (const [from, to] of hamlets) much = Math.max(much, (1 - smoothstep(88, 158, side)) * smoothstep(from - 75, from - 15, s + 30 * patch) * (1 - smoothstep(to + 15, to + 75, s + 30 * patch)));
  }
  // The suburb waters its gardens too.
  if (z < -240 && x > -260 && x < 150) much = Math.max(much, 0.85 * (1 - smoothstep(60, 150, approach(x, z, 160) + 55 * patch)) * smoothstep(-690, -540, z + 110 * patch));
  return much;
}
/** What the water does to the earth: gardens on the hill; out in the plain, the dust of the hamlets, their fields and the green line of their canals. Linear colour, then its share. */
function tilled(x: number, z: number): [r: number, g: number, b: number, share: number] | null {
  const r = Math.hypot(x, z);
  if (r > 1000 || r < 30) return null;
  const near = z < -26 && Math.abs(x) < 60 ? WAY.locate(x, z, 40) : null;
  if (near && Math.abs(near.off) < 15) return [0.4, 0.26, 0.16, 0.5];
  const patch = fbm(x * 0.021, z * 0.021, 3, 5), fine = fbm(x * 0.16, z * 0.16, 2, 8);
  if (r < 262) {
    const a = Math.atan2(x, z);
    if (Math.abs(Math.sin(a * 11)) < 0.06 || Math.abs(((r + 8) % 44) - 22) < 1.7) return [0.47, 0.31, 0.19, 0.75];
    return [0.2 + 0.07 * fine, 0.2 + 0.05 * fine, 0.065, 0.75 * smoothstep(-0.28, 0.12, patch + fine * 0.35)];
  }
  const at = lane(x, z, 175);
  if (at && Math.abs(at.off) < 124) {
    const side = Math.abs(at.off), wander = 2.2 * fine;
    if (side < 3.2 + wander * 0.4) return [0.52, 0.33, 0.19, 0.85];
    const wet = at.s < at.lane.canal ? 1 - smoothstep(5, 13, Math.abs(at.off - 7) + 5 * fine) : 0;
    if (wet > 0.05) return [0.12 + 0.05 * fine, 0.17, 0.042, 0.88 * wet];
    // Trodden earth before the doors, in patches: grass has the rest.
    if (side < 24 + wander * 3 && fine + patch > 0.04 && at.lane.hamlets.some(([a, c]) => at.s > a - 8 && at.s < c + 8)) return [0.45 + 0.06 * fine, 0.29 + 0.04 * fine, 0.15, 0.7];
  }
  // (What is sown has edges finer than this ground can draw: crops.ts.) Grass, thick then yellow, then tufts of it, then the desert again, a little paler.
  const much = watered(x, z, at), grass = 0.88 * smoothstep(0.1, 0.5, much + 0.5 * patch + 0.3 * fine - 0.08);
  if (grass < 0.03) return [0.62, 0.36, 0.17, 0.22 * smoothstep(0.0, 0.4, patch)];
  const lush = smoothstep(0.3, 1, much + 0.55 * fine + 0.75 * fbm(x * 0.045, z * 0.045, 2, 19));
  return [0.32 - 0.2 * lush + 0.05 * fine, 0.25 - 0.085 * lush + 0.03 * fine, 0.085 - 0.045 * lush, grass];
}
/** The same, and the sand at the gate and along the road that comes to it: it blows further here than there. */
export function soil(x: number, z: number): [r: number, g: number, b: number, share: number] | null {
  const own = tilled(x, z), r = Math.hypot(x, z);
  if (z > -225 || r > 760) return own;
  const n = fbm(x * 0.045, z * 0.045, 3, 17), road = 1 - smoothstep(7 + 6 * n, 21 + 12 * n, approach(x, z, 40)), gate = 1 - smoothstep(20, 58, Math.hypot(x + 9, z + 262) + 26 * n), sand = 0.94 * Math.max(road * (1 - smoothstep(420, 760, r)), gate);
  if (sand < 0.02) return own;
  const [a, b, c, d] = own ?? [0, 0, 0, 0], left = d * (1 - sand), share = sand + left, tone = 0.95 + 0.12 * n;
  return [(0.56 * tone * sand + a * left) / share, (0.3 * tone * sand + b * left) / share, (0.128 * sand + c * left) / share, share];
}
/** Parts of the street with a light model for whoever is far. */
export const SHARP = ['canal', 'bridge', 'alley', 'things', 'square', 'climb', 'sills', 'shade', 'wares', 'threshold', 'roadside'];
/** The first terrace over the forecourt, for whoever is up there. */
function terrace(x: number, z: number, y: number): number | undefined { const r = Math.hypot(x, z), { low, high, yaw } = COURT, { half } = low; return y > low.y - 1.2 && r < low.r - 0.3 && r > high.r && Math.abs(Math.atan2(Math.sin(Math.atan2(x, z) - yaw), Math.cos(Math.atan2(x, z) - yaw))) < half ? low.y : undefined; }
/** What one stands on in the street: the paving, the bed of the canal; nothing where the ground of the town is bare. */
export function deck(x: number, z: number, y: number): number | undefined {
  const near = WAY.locate(x, z, 40);
  if (!near || near.s < -3 || near.s > CLIMB.end) return undefined;
  const { s, off } = near, climb = s > CLIMB.s0, square = s > SQUARE.s0 - 1.2 && s < SQUARE.s1 + 1.2;
  if (off > 13 || off < (square ? -32 : -13.5) || (climb && held(s, off).deep > -0.5)) return terrace(x, z, y);
  if (y > COURT.low.y - 1.2 && terrace(x, z, y) !== undefined) return COURT.low.y;
  const inside = off > CANAL.far + 0.15 && off < CANAL.near - 0.15 && (s < COVERED[0] || s > COVERED[1]) && s < 148, level = floorLevel(s, off);
  // Ankle-deep: one jumps out of it. A foot bridge is a solid, above.
  if (inside && y < level + 0.25) return waterLevel(s) - 0.2;
  return inside || y < level - 2.2 ? undefined : level;
}
