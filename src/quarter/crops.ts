import type { Built } from '../architecture/clay/pack';
import type { P3 } from '../architecture/mesh';
import { CROPS, FIELDS, townLand } from './plan';
import { quads, type Quad } from './quads';

/** THE FIELDS OF THE PLAIN, furrow by furrow: the ground itself is too coarse to draw a straight edge. */
export interface Plot { /** m along the lane and beside it, to x and z. */ at: (s: number, off: number) => readonly [x: number, z: number, yaw: number]; s: number; off: number; kind: number }
/** Whether a plot would lie over one of these: where a lane bends, the squares of its two arms meet, and the one on the bend is folded. */
export function crowded(plot: Plot, among: readonly Plot[]): boolean {
  const corners = ({ at, s, off }: Plot, k: number) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => at(s + v * k * FIELDS.long, off + u * k * FIELDS.wide));
  const own = corners(plot, 0.45), half = FIELDS.long / 2;
  if (plot.at(plot.s - half, plot.off)[2] !== plot.at(plot.s + half, plot.off)[2]) return true;
  return among.some((other) => {
    const theirs = corners(other, 0.45);
    // Two convex shapes are apart when a side of one has all of the other behind it.
    return ![own, theirs].some((ring, n) => { const rest = n ? own : theirs, turn = Math.sign(ring.reduce((sum, [x, z], k) => { const [a, c] = ring[(k + 1) % 4]; return sum + x * c - a * z; }, 0)); return ring.some(([x, z], k) => { const [a, c] = ring[(k + 1) % 4]; return rest.every(([px, pz]) => ((a - x) * (pz - z) - (c - z) * (px - x)) * turn < 0); }); });
  });
}
/** m: the earth left bare around a plot, one furrow, how high they stand; and the low walls between two plots. */
const PATH = 1.1, FURROW = 1.65, UP = 0.16, WALL = { wide: 0.7, high: 0.8 };
export function crops(plots: readonly Plot[]): Built {
  const list: Quad[] = [], up: P3 = [0, 1, 0];
  for (const { at, s, off, kind } of plots) {
    const a = FIELDS.wide / 2 - PATH, c = FIELDS.long / 2 - PATH, side = Math.sign(off), rows = Math.round((2 * a) / FURROW), [dark, light] = CROPS[kind];
    const spot = (u: number, v: number, lift: number): P3 => { const [x, z] = at(s + v, off + u * side); return [x, townLand(x, z) + lift, z]; };
    const flat = (u0: number, u1: number, v0: number, v1: number, lift: number, color: number, look: 'plain' | 'stone' = 'plain') => { const four: [P3, P3, P3, P3] = [spot(u0, v0, lift), spot(u0, v1, lift), spot(u1, v1, lift), spot(u1, v0, lift)]; list.push({ at: side > 0 ? four : [four[3], four[2], four[1], four[0]], way: up, color, kind: look, wear: 0.1 }); };
    for (let k = 0; k < rows; k++) { const u0 = -a + (2 * a * k) / rows, u1 = -a + (2 * a * (k + 1)) / rows; flat(u0, u1, -c, 0, UP, k % 2 ? dark : light); flat(u0, u1, 0, c, UP, k % 2 ? dark : light); }
    // A wall of dry stone on two sides: the neighbours have the others.
    const wall = (u0: number, v0: number, u1: number, v1: number) => {
      const along = Math.hypot(u1 - u0, v1 - v0), nu = ((v1 - v0) / along) * WALL.wide * 0.5, nv = (-(u1 - u0) / along) * WALL.wide * 0.5;
      const ring = [[u0 + nu, v0 + nv], [u1 + nu, v1 + nv], [u1 - nu, v1 - nv], [u0 - nu, v0 - nv]] as const, low = ring.map(([u, v]) => spot(u, v, -0.2)), high = ring.map(([u, v]) => spot(u, v, WALL.high));
      for (let k = 0; k < 4; k++) { const n = (k + 1) % 4, dx = low[n][0] - low[k][0], dz = low[n][2] - low[k][2], long = Math.hypot(dx, dz), way: P3 = [(side * -dz) / long, 0, (side * dx) / long]; list.push({ at: side > 0 ? [low[n], low[k], high[k], high[n]] : [low[k], low[n], high[n], high[k]], way, color: 0xb98d63, kind: 'stone' }); }
      list.push({ at: side > 0 ? [high[3], high[2], high[1], high[0]] : [high[0], high[1], high[2], high[3]], way: up, color: 0xd8b48a, kind: 'stone' });
    };
    const e = PATH * 0.35;
    wall(-a - PATH + e, -c - PATH, -a - PATH + e, c + PATH * 0.2); wall(-a - PATH, c + PATH - e, a + PATH * 0.2, c + PATH - e);
  }
  return quads(list);
}
