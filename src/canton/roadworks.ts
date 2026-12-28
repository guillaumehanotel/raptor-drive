import { smoothstep } from '../noise';
import { GRADE, ROADS } from './plan';
import { bend, nearest } from './relief';
import type { RoadLine } from './roads';

const STEP = 8; // m
/** Lines and slopes of the roads, from the plan and the bare relief. Only read by tools/build-canton.mjs. */
export function buildRoads(height: (x: number, z: number) => number): RoadLine[] {
  const done = new Map<string, number[][]>(), out: RoadLine[] = [];
  for (const plan of ROADS) {
    const { id, kind, points, level = [], spans = [] } = plan;
    let line = even(bend(points, STEP));
    // Bends are eased; the ends hold.
    const ease = kind === 'main' ? 26 : kind === 'rail' ? 40 : 12;
    for (let n = 0; n < ease; n++) line = line.map((p, k) => (k && k < line.length - 1 ? [0.5 * p[0] + 0.25 * (line[k - 1][0] + line[k + 1][0]), 0.5 * p[1] + 0.25 * (line[k - 1][1] + line[k + 1][1])] : p));
    line = even(line);
    // Where it meets another one, it takes its place and its height.
    const held = new Map<number, number>(), on = (road: string | undefined, end: number) => {
      const other = road && done.get(road);
      if (!other) return;
      const [, k] = nearest(other, line[end][0], line[end][1]), i = Math.floor(k), j = Math.min(other.length - 1, i + 1), t = k - i, p = other[i].map((v, c) => v + (other[j][c] - v) * t), dx = p[0] - line[end][0], dz = p[1] - line[end][1];
      for (let n = 0; n < 24; n++) { const at = end ? line.length - 1 - n : n, w = smoothstep(24, 0, n); if (line[at]) { line[at][0] += dx * w; line[at][1] += dz * w; } }
      held.set(end, p[2]);
    };
    on(plan.from, 0); on(plan.to, line.length - 1);
    for (const [x, z, y] of level) held.set(Math.round(Math.abs(nearest(line, x, z)[1])), y);
    // Along a void the ground says nothing: between two heights that are given, a straight slope.
    if (plan.sheer) { const given = level.map(([x, z]) => Math.round(Math.abs(nearest(line, x, z)[1]))).sort((a, b) => a - b); for (let n = 1; n < given.length; n++) for (let k = given[n - 1] + 1; k < given[n]; k++) held.set(k, held.get(given[n - 1])! + ((held.get(given[n])! - held.get(given[n - 1])!) * (k - given[n - 1])) / (given[n] - given[n - 1])); }
    const marks = spans.map(({ from, to }) => [Math.round(nearest(line, from[0], from[1])[1]), Math.round(nearest(line, to[0], to[1])[1])].sort((a, b) => a - b) as [number, number]), inSpan = (k: number) => marks.some(([a, b]) => k > a - 3 && k < b + 3);
    // The ground along it, seen from a little higher; then the profile that follows it without breaking the back of a truck.
    const bare = line.map(([x, z], k) => { const a = line[Math.max(0, k - 1)], b = line[Math.min(line.length - 1, k + 1)], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / long, nz = (b[0] - a[0]) / long; return (2 * height(x, z) + height(x + nx * 7, z + nz * 7) + height(x - nx * 7, z - nz * 7)) / 4; });
    // (A fast road does not follow every bump: it sees the ground from further.)
    const wide = { main: 17, road: 8, track: 2, rail: 24 }[kind], seen = bare.map((_, k) => { let sum = 0, all = 0; for (let n = -wide; n <= wide; n++) if (bare[k + n] !== undefined && !inSpan(k + n)) { const w = 1 - Math.abs(n) / (wide + 1); sum += w * bare[k + n]; all += w; } return all ? sum / all : bare[k]; });
    const y = [...seen], grade = GRADE[kind], pull = kind === 'main' ? 0.012 : kind === 'rail' ? 0.004 : kind === 'road' ? 0.03 : 0.09;
    for (const [k, h] of held) y[k] = h;
    for (let n = 0; n < 2400; n++) {
      for (let k = 1; k < y.length - 1; k++) if (!held.has(k)) { const mean = (y[k - 1] + y[k + 1]) / 2; y[k] += (mean - y[k]) * 0.6 + (inSpan(k) ? 0 : (seen[k] - y[k]) * pull); }
      if (!held.has(0)) y[0] += (bare[0] - y[0]) * 0.1; if (!held.has(y.length - 1)) y[y.length - 1] += (bare[y.length - 1] - y[y.length - 1]) * 0.1;
      if (n % 4) continue;
      const most = (k: number) => grade * Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]);
      for (let k = 1; k < y.length; k++) if (!held.has(k)) y[k] = Math.max(y[k - 1] - most(k), Math.min(y[k - 1] + most(k), y[k]));
      for (let k = y.length - 1; k > 0; k--) if (!held.has(k - 1)) y[k - 1] = Math.max(y[k] - most(k), Math.min(y[k] + most(k), y[k - 1]));
    }
    line.forEach((p, k) => { p[2] = y[k]; });
    done.set(id, line);
    out.push({ id, kind, points: line.flatMap(([x, z, h]) => [Math.round(x * 100) / 100, Math.round(z * 100) / 100, Math.round(h * 100) / 100]), spans: marks });
  }
  return out;
}
/** The same line, a point every STEP metres. */
function even(line: number[][]): number[][] {
  let long = 0;
  for (let k = 1; k < line.length; k++) long += Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]);
  const count = Math.max(2, Math.round(long / STEP)), step = long / count, out = [[line[0][0], line[0][1]]];
  let left = step;
  for (let k = 1; k < line.length; k++) {
    const [ax, az] = line[k - 1], dx = line[k][0] - ax, dz = line[k][1] - az, d = Math.hypot(dx, dz);
    for (; left <= d && out.length < count; left += step) out.push([ax + (dx * left) / d, az + (dz * left) / d]);
    left -= d;
  }
  out.push([line[line.length - 1][0], line[line.length - 1][1]]);
  return out;
}
