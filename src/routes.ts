import { smoothstep } from './noise';

/**
 * How a road finds its way: from one end to the other through the easiest ground, then along a grade a truck can hold.
 * « Along » runs straight from one junction to the next, « across » is the sideways distance.
 */

/**
 * Uniform cubic B-spline: smooth down to the curvature, never steeper than its control points. Flat at both ends, or
 * `open`: straight on from the first two points and from the last two.
 */
export class Curve {
  private readonly last: number;
  constructor(readonly points: number[], readonly gap: number, private readonly open = false) {
    this.last = points.length - 1;
  }

  private point(k: number): number {
    const { points, last } = this;
    if (this.open && k < 0) return 2 * points[0] - points[1];
    if (this.open && k > last) return 2 * points[last] - points[last - 1];
    return points[k < 0 ? 0 : k > last ? last : k];
  }

  at(s: number): number {
    const f = Math.max(0, Math.min(this.last, s / this.gap)), k = Math.min(this.last - 1, Math.floor(f)), t = f - k, u = 1 - t;
    return (u * u * u * this.point(k - 1) + (3 * t * t * t - 6 * t * t + 4) * this.point(k)
      + (3 * u * u * u - 6 * u * u + 4) * this.point(k + 1) + t * t * t * this.point(k + 2)) / 6;
  }

  slope(s: number): number {
    if (!this.open) return (this.at(s + 4) - this.at(s - 4)) / 8;
    const from = Math.max(0, s - 4), to = Math.min(this.last * this.gap, s + 4);
    return (this.at(to) - this.at(from)) / (to - from);
  }
}

/** Knots from..to share one value. Left out, the value is chosen by the terrain. */
export interface Hold { from: number; to: number; value?: number }

/** What a road avoids, and how much it hates to turn. */
export interface Taste {
  bend: number; grade: number;
  /** One local sightline in road coordinates. Only a preference among comparably easy roads. */
  vista?: { along: number; across: number };
}

/** Aim at the near shoulder of a great shape, then turn away well before its foot. Symmetric for the return trip. */
function sightline(taste: Taste, s: number, x: number, slope: number): number {
  const target = taste.vista;
  if (!target) return 0;
  const ahead = target.along - s, distance = Math.abs(ahead);
  if (distance < 360 || distance > 1220) return 0;
  const aim = Math.max(-0.45, Math.min(0.45, (target.across - x) / ahead));
  const weight = Math.min(1, (distance - 360) / 280, (1220 - distance) / 280);
  return weight * Math.min(12, 42 * (slope - aim) ** 2);
}

const LANES = 13;
const STEEPEST_TURN = 1.15; // sideways over forward

export interface Ground {
  (along: number, across: number): number;
}

/** Limits of each row, for a road which has its own piece of land. */
export interface Room { low: ArrayLike<number>; high: ArrayLike<number> }

/**
 * Best way through the ground, by dynamic programming over rows of possible places: the state is the place and the
 * one before it, so that turns have a price. Ends and holds are kept exactly.
 */
export function findWay(
  ground: Ground, length: number, rows: number, low: number, high: number, holds: Hold[], taste: Taste, heights: Map<number, number>, room?: Room,
): Curve {
  const gap = length / rows, lane = (high - low) / (LANES - 1);
  const fixed = new Array<number | undefined>(rows + 1), tied = new Uint8Array(rows + 1); // tied: same place as the row before
  for (const h of holds) for (let k = h.from; k <= h.to; k++) {
    if (h.value !== undefined) fixed[k] = h.value;
    else if (k > h.from) tied[k] = 1;
  }
  const place = (k: number, n: number) => fixed[k] ?? (room ? room.low[k] + n * (room.high[k] - room.low[k]) / (LANES - 1) : low + n * lane);
  const height = (k: number, n: number) => {
    const key = fixed[k] === undefined ? k * LANES + n : -1 - k;
    let h = heights.get(key);
    if (h === undefined) heights.set(key, h = ground(k * gap, place(k, n)));
    return h;
  };
  const lanes = (k: number) => fixed[k] === undefined ? LANES : 1;
  const step = (k: number, a: number, b: number) => {
    const side = place(k, b) - place(k - 1, a), run = Math.hypot(gap, side), rise = Math.abs(height(k, b) - height(k - 1, a));
    const excess = Math.max(0, rise - taste.grade * run);
    return excess + 0.012 * excess * excess + 0.25 * rise + (run - gap) * 0.12
      + sightline(taste, k * gap, place(k, b), side / gap);
  };
  // cost[b * LANES + a]: cheapest way to be at lane b of this row, coming from lane a.
  let cost = new Float64Array(LANES * LANES).fill(Infinity);
  const from: Int8Array[] = [];
  for (let k = 1; k <= rows; k++) {
    const next = new Float64Array(LANES * LANES).fill(Infinity), back = new Int8Array(LANES * LANES);
    for (let b = 0; b < lanes(k); b++) for (let a = 0; a < lanes(k - 1); a++) {
      const turn = (place(k, b) - place(k - 1, a)) / gap;
      if (tied[k] ? a !== b && fixed[k] === undefined : Math.abs(turn) > STEEPEST_TURN && fixed[k] === undefined && fixed[k - 1] === undefined) continue;
      let best = k === 1 ? 0 : Infinity, before = 0;
      if (k > 1) for (let z = 0; z < lanes(k - 2); z++) {
        const c = cost[a * LANES + z];
        if (c === Infinity) continue;
        const change = turn - (place(k - 1, a) - place(k - 2, z)) / gap;
        const total = c + taste.bend * change * change;
        if (total < best) { best = total; before = z; }
      }
      if (best === Infinity) continue;
      next[b * LANES + a] = best + step(k, a, b) + (Math.abs(turn) > STEEPEST_TURN ? 400 * (Math.abs(turn) - STEEPEST_TURN) : 0);
      back[b * LANES + a] = before;
    }
    cost = next;
    from.push(back);
  }
  let b = 0, a = 0, best = Infinity;
  for (let n = 0; n < LANES * LANES; n++) if (cost[n] < best) { best = cost[n]; b = Math.floor(n / LANES); a = n % LANES; }
  const points = new Array<number>(rows + 1);
  for (let k = rows; k >= 1; k--) {
    points[k] = place(k, b);
    const before = from[k - 1][b * LANES + a];
    b = a;
    a = before;
  }
  points[0] = place(0, b);
  return new Curve(points, gap, !!room);
}

/** Move the free points a little to whatever gully or pass the rows have missed. */
export function settle(way: Curve, ground: Ground, holds: Hold[], taste: Taste, reach: number, room?: Room): void {
  const { points, gap } = way, held = new Uint8Array(points.length);
  for (const h of holds) held.fill(1, h.from, h.to + 1);
  const h = points.map((across, k) => ground(k * gap, across));
  const price = (k: number, across: number, height: number) => {
    let total = 0;
    for (const n of [k - 1, k + 1]) {
      const rise = Math.abs(height - h[n]);
      total += Math.max(0, rise - taste.grade * gap) + 0.25 * rise;
    }
    return total + taste.bend * ((points[k - 1] + points[k + 1] - 2 * across) / gap) ** 2
      + sightline(taste, k * gap, across, (across - points[k - 1]) / gap)
      + sightline(taste, (k + 1) * gap, points[k + 1], (points[k + 1] - across) / gap);
  };
  for (let k = 1; k < points.length - 1; k++) {
    if (held[k]) continue;
    let best = price(k, points[k], h[k]), here = points[k], height = h[k];
    for (const shift of [-reach, reach, -reach / 2, reach / 2]) {
      const wanted = points[k] + shift, across = room ? Math.max(room.low[k], Math.min(room.high[k], wanted)) : wanted, y = ground(k * gap, across), p = price(k, across, y);
      if (p < best - 0.5) { best = p; here = across; height = y; }
    }
    points[k] = here;
    h[k] = height;
  }
}

/** Heights of a road along `ground`, one per knot, never steeper than `grade`, level along the holds. */
export function gradeWay(ground: number[], gap: number, grade: number, holds: Hold[]): Curve {
  const n = ground.length, most = grade * gap;
  // Cuts and fills balance out: aim at the ground averaged over the knots around.
  let aim = ground.slice();
  for (let pass = 0; pass < 2; pass++) aim = aim.map((y, k) => (aim[Math.max(0, k - 1)] + 2 * y + aim[Math.min(n - 1, k + 1)]) / 4);
  const y = aim.slice();
  // First the given levels, then the others in order, within what can be climbed from their neighbours.
  const blocks = holds.map((h) => ({ ...h })).sort((a, b) => a.from - b.from);
  const lost = (a: number, b: number) => blocks.reduce((sum, h) => h.from > a && h.to < b ? sum + h.to - h.from : sum, 0);
  for (const h of blocks) {
    if (h.value === undefined) {
      let low = -Infinity, high = Infinity, middle = 0;
      for (let k = h.from; k <= h.to; k++) middle += aim[k] / (h.to - h.from + 1);
      for (const o of blocks) {
        if (o.value === undefined) continue;
        const steps = o.to < h.from ? h.from - o.to - lost(o.to, h.from) : o.from - h.to - lost(h.to, o.from);
        low = Math.max(low, o.value - most * steps);
        high = Math.min(high, o.value + most * steps);
      }
      h.value = Math.max(low, Math.min(high, middle));
    }
    y.fill(h.value, h.from, h.to + 1);
  }
  for (let b = 1; b < blocks.length; b++) {
    const [left, right] = [blocks[b - 1], blocks[b]];
    for (let k = left.to + 1; k < right.from; k++) {
      const low = Math.max(left.value! - most * (k - left.to), right.value! - most * (right.from - k));
      const high = Math.min(left.value! + most * (k - left.to), right.value! + most * (right.from - k));
      y[k] = Math.max(low, Math.min(high, y[k]));
    }
    for (let k = left.to + 1; k < right.from; k++) y[k] = Math.max(y[k - 1] - most, Math.min(y[k - 1] + most, y[k]));
    for (let k = right.from - 1; k > left.to; k--) y[k] = Math.max(y[k + 1] - most, Math.min(y[k + 1] + most, y[k]));
  }
  return new Curve(y, gap);
}

/** 1 along the stretches where the road has disappeared under the sand, 0 elsewhere. */
export function lostStretches(stretches: [number, number][]): (s: number) => number {
  return (s) => {
    let lost = 0;
    for (const [middle, half] of stretches) lost = Math.max(lost, smoothstep(half + 9, half - 5, Math.abs(s - middle)));
    return lost;
  };
}
