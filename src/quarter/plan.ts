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
/** Past the last house: gardens held by walls on both sides, the water that comes down by steps, and where one turns round. */
export const CLIMB = { s0: 125, s1: 184, left: 6.8, right: 9.3, wall: 3.1, end: 190 } as const;
/** m from the axis: the wall of the climb on that side. */
export const climbWall = (off: number) => (off > 0 ? CLIMB.left : CLIMB.right);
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
const hill = (r: number): number => { const t = 1 - smoothstep(66, 236, r), k = t * 4, step = Math.floor(k) + smoothstep(0.47, 0.53, k - Math.floor(k)); return 16 * lerp(t, step / 4, 0.82); };
/** m from the tower: where one terrace of the hill gives way to the next, held by a wall. */
export const HOLDS: readonly number[] = [0.125, 0.375, 0.625, 0.875].map((t) => { let r = 66; while (1 - smoothstep(66, 236, r) > t) r += 0.25; return r; });

/** Water of the canal at `s`: it runs with the street, a little less steep, and catches up at each fall. */
export function waterLevel(s: number): number {
  let from = -30, to: number = FALLS[0];
  for (let k = 0; k < FALLS.length; k++) if (s >= FALLS[k]) { from = FALLS[k]; to = FALLS[k + 1] ?? FALLS[k] + 40; }
  return streetLevel(s) - 0.3 - 0.55 * Math.min(1, Math.max(0, (s - from) / (to - from)));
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
/** The land under the town, within the ring road. The paving and the houses cover the trench of the street. */
export function townLand(x: number, z: number): number {
  const r = Math.hypot(x, z), base = dome(r);
  if (r > TOWN) return base;
  const free = base + hill(r), near = z < -26 && Math.abs(x) < 90 ? along(x, z, 60) : null;
  if (!near) return free;
  const { s, off } = near, level = streetLevel(s), square = s > SQUARE.s0 - 6 && s < SQUARE.s1 + 6 && off < 0, side = Math.abs(off), late = smoothstep(CLIMB.s0 - 1, CLIMB.s0 + 3, s) * (1 - smoothstep(CLIMB.s1 - 3, CLIMB.s1 + 1, s));
  // Along the climb the gardens stand on the first wall, the hill behind them.
  const town = lerp(level, free, smoothstep(square ? 40 : 19, square ? 58 : 44, side)), garden = lerp(level, Math.min(free, level + CLIMB.wall), smoothstep(climbWall(off) + 0.35, climbWall(off) + 1, side)), y = lerp(town, lerp(garden, free, smoothstep(17, 34, side)), late);
  return y - 2.4 * (1 - smoothstep(square ? 28 : lerp(11.5, climbWall(off) - 0.9, late), square ? 31 : lerp(13.5, climbWall(off) - 0.1, late), side)) * smoothstep(-7.5, -5, s) * (1 - smoothstep(CLIMB.end - 1, CLIMB.end + 3, s));
}

/** m from the tower within which the land is this one, and no other. */
export const TOWN = 262;
/** What the water does to the earth: gardens on the hill, fields around the ring, thinner and thinner. Linear colour, then its share. */
export function soil(x: number, z: number): [r: number, g: number, b: number, share: number] | null {
  const r = Math.hypot(x, z);
  if (r > 1000 || r < 30) return null;
  const near = z < -26 && Math.abs(x) < 60 ? WAY.locate(x, z, 40) : null;
  if (near && Math.abs(near.off) < 15) return [0.4, 0.26, 0.16, 0.5];
  const a = Math.atan2(x, z), wet = r < 262 ? 0.75 : 0.72 * (1 - smoothstep(300, 960, r)), patch = fbm(x * 0.021, z * 0.021, 3, 5), fine = fbm(x * 0.16, z * 0.16, 2, 8), lane = Math.abs(Math.sin(a * 11)) < 0.06 || Math.abs(((r + 8) % 44) - 22) < 1.7;
  if (lane && r < 520) return [0.47, 0.31, 0.19, 0.75];
  const grown = smoothstep(-0.28, 0.12, patch + fine * 0.35);
  if (patch > 0.12 && r > 262) { const row = Math.sin((x * Math.cos(Math.floor(a * 6)) + z * Math.sin(Math.floor(a * 6))) * 1.9); return [0.17 + 0.05 * row, 0.2 + 0.05 * row, 0.05, wet]; }
  return [0.2 + 0.07 * fine, 0.2 + 0.05 * fine, 0.065, wet * grown];
}
/** Parts of the street with a light model for whoever is far. */
export const SHARP = ['canal', 'bridge', 'things', 'square', 'climb', 'sills', 'shade', 'wares'];
/** What one stands on in the street: the paving, the bed of the canal; nothing where the ground of the town is bare. */
export function deck(x: number, z: number, y: number): number | undefined {
  const near = WAY.locate(x, z, 40);
  if (!near || near.s < -3 || near.s > CLIMB.end) return undefined;
  const { s, off } = near, climb = s > CLIMB.s0 && s < CLIMB.s1, square = s > SQUARE.s0 - 1.2 && s < SQUARE.s1 + 1.2;
  if (off > 13 || off < (square ? -32 : -13.5) || (climb && Math.abs(off) > climbWall(off) - 0.5)) return undefined;
  const inside = off > CANAL.far + 0.15 && off < CANAL.near - 0.15 && (s < COVERED[0] || s > COVERED[1]) && s < 148, level = floorLevel(s, off);
  // Ankle-deep: one jumps out of it. A foot bridge is a solid, above.
  if (inside && y < level + 0.25) return waterLevel(s) - 0.2;
  return inside || y < level - 2.2 ? undefined : level;
}
