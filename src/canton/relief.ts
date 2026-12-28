import { fbm, lerp, perlin, random, smoothstep } from '../noise';
import { gorge as gorgeLand } from './estates';
import { sunDirection } from '../sun';
import { BASIN, CANYON, CANYON_WALL, DUNES, GORGE, GRID, type Mesa, HIGH, LAKES, LOW, MESAS, type P2, PLACES, RIVER, STEPS } from './plan';

/** Carves the land of the canton from its plan. Only read by tools/build-canton.mjs: the game reads what comes out of it. */

const { size: N, cell: CELL, x0: X0, z0: Z0 } = GRID;
export const COARSE = 4, M = N / COARSE + 1; // the slow fields are worked out every 32 m
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

/** A line bent through its points, `every` metres or so. */
export function bend(points: readonly (readonly number[])[], every = 12): number[][] {
  const out: number[][] = [], n = points.length, dim = points[0].length, at = (k: number) => points[Math.max(0, Math.min(n - 1, k))];
  for (let k = 0; k + 1 < n; k++) {
    const [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)], long = Math.hypot(c[0] - b[0], c[1] - b[1]), parts = Math.max(1, Math.round(long / every));
    // Centripetal: no loop where two points are close.
    const knot = (p: readonly number[], q: readonly number[]) => Math.max(1e-3, Math.hypot(q[0] - p[0], q[1] - p[1]) ** 0.5), t1 = k ? knot(a, b) : knot(b, c), t2 = t1 + knot(b, c), t3 = t2 + (k + 2 < n ? knot(c, d) : knot(b, c));
    for (let s = 0; s < parts; s++) {
      const t = t1 + ((t2 - t1) * s) / parts, p: number[] = [];
      for (let i = 0; i < dim; i++) {
        const pa = k ? a[i] : 2 * b[i] - c[i], pd = k + 2 < n ? d[i] : 2 * c[i] - b[i], pb = b[i], pc = c[i];
        const a1 = (pa * (t1 - t) + pb * t) / t1, a2 = (pb * (t2 - t) + pc * (t - t1)) / (t2 - t1), a3 = (pc * (t3 - t) + pd * (t - t2)) / (t3 - t2);
        const b1 = (a1 * (t2 - t) + a2 * t) / t2, b2 = (a2 * (t3 - t) + a3 * (t - t1)) / (t3 - t1);
        p.push(i < 2 ? (b1 * (t2 - t) + b2 * (t - t1)) / (t2 - t1) : lerp(pb, pc, s / parts));
      }
      out.push(p);
    }
  }
  out.push([...points[n - 1]]);
  return out;
}
/** Closest place of a line: signed distance (positive on its right), and how far along, in points of the line. */
export function nearest(line: number[][], x: number, z: number): [gap: number, k: number] {
  let best = Infinity, at = 0, side = 1;
  for (let k = 0; k + 1 < line.length; k++) {
    const [ax, az] = line[k], bx = line[k + 1][0] - ax, bz = line[k + 1][1] - az, u = x - ax, v = z - az, t = clamp((u * bx + v * bz) / (bx * bx + bz * bz || 1)), d = (u - t * bx) ** 2 + (v - t * bz) ** 2;
    if (d < best) { best = d; at = k + t; side = bx * v - bz * u; }
  }
  return [Math.sqrt(best) * (side < 0 ? -1 : 1), at];
}
const along = (list: readonly number[], k: number) => { const i = Math.max(0, Math.min(list.length - 1, Math.floor(k))), j = Math.min(list.length - 1, i + 1); return lerp(list[i], list[j], clamp(k - i)); };

/** Heights set by hand, melted: the closest rule. */
function melt(heights: typeof BASIN, x: number, z: number): number {
  let sum = 0, all = 1e-12;
  for (const [hx, hz, y, reach = 800] of heights) { const d = ((x - hx) ** 2 + (z - hz) ** 2) / (reach * reach), w = 1 / (0.02 + d * d); sum += w * y; all += w; }
  return sum / all;
}

/** A slow field, known every 32 m and read anywhere. */
class Slow {
  readonly data = new Float32Array(M * M);
  constructor(of: (x: number, z: number) => number) { for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) this.data[j * M + i] = of(X0 + i * CELL * COARSE, Z0 + j * CELL * COARSE); }
  at(x: number, z: number): number {
    const u = clamp((x - X0) / (CELL * COARSE), 0, M - 1.001), v = clamp((z - Z0) / (CELL * COARSE), 0, M - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * M + i, d = this.data;
    return (d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + M] * (1 - a) + d[k + M + 1] * a) * b;
  }
}

/** From the foot of a scarp to its edge: rubble, a wall, a ledge, a second wall. `d`: m past the edge, 0..1 out. */
function scarp(d: number, talus: number, tall: number, wall: number): number {
  const slope = 1 - tall;
  if (d <= -talus) return 0;
  if (d < 0) return slope * (1 + d / talus) ** 1.75;
  const t = d / wall;
  if (t < 0.32) return slope + tall * 0.52 * (t / 0.32);
  if (t < 0.66) return slope + tall * (0.52 + 0.06 * (t - 0.32) / 0.34);
  return t < 1 ? slope + tall * (0.58 + 0.42 * (t - 0.66) / 0.34) : 1;
}

function mesa(m: Mesa, x: number, z: number, base: number): number {
  const { r, h, long = 1.15, turn = 0.4, tiers = 2, talus = 1, cut = 0.5, tilt = 0.05 } = m, reach = r * Math.max(long, 1) + h * 2.4 * talus + 60;
  const dx = x - m.x, dz = z - m.z;
  if (Math.abs(dx) > reach || Math.abs(dz) > reach) return base;
  const seed = Math.round(m.x * 7 + m.z * 13), sin = Math.sin(turn), cos = Math.cos(turn), u = (dx * sin + dz * cos) / long, v = dx * cos - dz * sin, far = Math.hypot(u, v), a = Math.atan2(v, u);
  // Its outline: wide bays, then buttresses, then chimneys. What is notched above is a fan of rubble below.
  const wide = 0.24 * fbm(Math.cos(a) * 1.3 + seed * 0.01, Math.sin(a) * 1.3, 3, seed), px = x / Math.max(26, r * 0.3), pz = z / Math.max(26, r * 0.3);
  const ribs = Math.abs(perlin(px, pz, seed + 3)) * 0.8 + Math.abs(perlin(px * 2.7, pz * 2.7, seed + 4)) * 0.24, edge = r * (1 + wide * 1.5) - cut * r * 0.42 * (0.75 - ribs) - 4, out = far - edge;
  const slope = h * 0.46 * talus + 18;
  let y = 0;
  const wall = 11 + 4 * perlin(x / 40, z / 40, seed + 6);
  if (out < 0) {
    const inside = -out;
    // One wall over the other, a ledge between them.
    let done = 0;
    const share = [0.62, 0.38], list = tiers < 2 ? [1] : tiers < 3 ? share : [0.45, 0.32, 0.23], foot = 0.34;
    let from = 0;
    for (const [k, part] of list.entries()) {
      const ledge = k ? Math.max(14, r * 0.13) * (0.6 + 0.8 * Math.abs(perlin(x / 90, z / 90, seed + 20 + k))) : 0;
      from += ledge;
      done += part * clamp((inside - from) / wall);
      if (k) done += 0;
      from += wall;
    }
    y = h * (foot + (1 - foot) * done) + tilt * (u * 0.4 + v * 0.2) + 2.2 * fbm(x / 60, z / 60, 3, seed + 9) * clamp(inside / 30);
  } else {
    const t = clamp(1 - out / slope), gully = Math.abs(perlin(Math.cos(a) * 7 + seed, Math.sin(a) * 7, seed + 11));
    y = h * 0.34 * t ** (1.5 + 0.6 * gully);
  }
  return base + Math.max(0, y);
}

const WIND = { x: 0.414, z: 0.91 };
/** Long crests across the wind, gentle on one side, steep on the other. */
function dunes(x: number, z: number): number {
  let sum = 0;
  for (const { x: cx, z: cz, r, rise } of DUNES) {
    const far = Math.hypot(x - cx, z - cz) / r;
    if (far > 1.15) continue;
    const much = smoothstep(1.1, 0.45, far + 0.25 * fbm(x / 420, z / 420, 2, 71)), bent = 95 * fbm(x / 330, z / 330, 3, 72), lane = (x * WIND.x + z * WIND.z + bent) / 150, t = lane - Math.floor(lane), big = 0.5 + 0.5 * perlin(x / 260, z / 260, 73) + 0.35;
    const shape = t < 0.74 ? smoothstep(0, 0.74, t) ** 1.2 : 1 - smoothstep(0.74, 1, t);
    sum += rise * much * clamp(big, 0.1, 1.2) * shape;
  }
  return sum;
}

export interface Carved { height: Float32Array; /** 0..1 each, one point out of two: salt, dune sand, where water ran. */ kinds: Uint8Array; /** Where a lake, a town or a yard keeps the ground flat, 0..1. */ still: Float32Array }

/** `relief`: the finite map under it, in the frame of the canton. */
export function carve(relief: (x: number, z: number) => number, say: (line: string) => void = () => {}): Carved {
  const height = new Float32Array(N * N), still = new Float32Array(N * N), hard = new Float32Array(N * N), sand = new Float32Array(N * N), salt = new Float32Array(N * N);
  // What the finite map says of this land, without its great levels: ours are set by hand.
  const raw = new Slow((x, z) => relief(x, z)), mean = new Slow((x, z) => { let s = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) s += raw.at(x + a * 180, z + b * 180); return s / 25; });
  say('carte finie relue');
  const basin = new Slow((x, z) => melt(BASIN, x, z)), high = new Slow((x, z) => melt(HIGH, x, z)), low = new Slow((x, z) => melt(LOW, x, z));
  const lines = STEPS.map((step) => { const line = bend(step.points.map((p, k) => [...p, k]), 40); return { ...step, gap: new Slow((x, z) => nearest(line, x, z)[0] * (step.above === 'right' ? 1 : -1)), k: new Slow((x, z) => { const [, at] = nearest(line, x, z), i = Math.floor(at); return lerp(line[i][2], line[Math.min(line.length - 1, i + 1)][2], at - i); }) }; });
  const gorge = bend(CANYON, 30), dug = { gap: new Slow((x, z) => Math.abs(nearest(gorge, x, z)[0])), k: new Slow((x, z) => nearest(gorge, x, z)[1]) };
  // The land of a town that is cut in the relief, and the smooth ground around another: see estates.ts.
  const cut = PLACES.find(({ id }) => id === 'balcons')!, shore = PLACES.find(({ id }) => id === 'port-a-sec')!, side = bend(GORGE, 30);
  const stream = bend(RIVER.points, 30), bed = { gap: new Slow((x, z) => Math.abs(nearest(stream, x, z)[0])), k: new Slow((x, z) => nearest(stream, x, z)[1]) };
  say('grandes lignes');
  const [crest, steps] = lines;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = X0 + i * CELL, z = Z0 + j * CELL, at = j * N + i;
    // No edge is straight: bays, spurs, then chimneys.
    const bay = 0.62 * fbm(x / 420, z / 420, 2, 31), spur = perlin(x / 130, z / 130, 33), rib = Math.abs(perlin(x / 44, z / 44, 35)), wx = 70 * fbm(x / 300, z / 300, 2, 41), wz = 70 * fbm(x / 300, z / 300, 2, 42);
    const jag = 88 * bay + 30 * spur - 17 * rib;
    const face = (step: (typeof lines)[number]) => {
      const d = step.gap.at(x, z) + jag;
      if (d < -step.talus - 90) return { t: 0, up: 0, rock: 0 };
      const k = step.k.at(x, z), open = smoothstep(0.42, 0.75, fbm(x / 640 + 9, z / 640, 2, 51) + 0.35), tall = step.tall * (1 - 0.45 * open), hog = along(step.hog, k) * (0.72 + 0.6 * perlin(x / 210, z / 210, 53)), wall = 26 + 10 * spur, top = clamp(d / wall);
      return { t: scarp(d, step.talus * (0.8 + 0.5 * rib + 0.4 * open), tall, wall), up: hog * top * (d < wall ? 1 : Math.max(0, 1 - (d - wall) / 230) ** 1.5), rock: d > -20 && d < wall + 30 ? 1 : d <= -20 ? 0.3 * smoothstep(-step.talus, -20, d) : 0 };
    };
    const c = face(crest), s = face(steps), yHigh = high.at(x, z), yLow = low.at(x, z), outer = lerp(yLow, yHigh, s.t) + s.up;
    let y = lerp(basin.at(x, z), outer + c.up, c.t), rock = Math.max(c.rock, s.rock * c.t);
    const map = clamp(raw.at(x, z) - mean.at(x, z), -16, 16);
    let quiet = 0, white = 0;
    for (const lake of LAKES) {
      const dx = x + wx - lake.x, dz = z + wz - lake.z, u = (dx * Math.sin(lake.turn) + dz * Math.cos(lake.turn)) / lake.long, v = (dx * Math.cos(lake.turn) - dz * Math.sin(lake.turn)) / lake.wide, far = Math.hypot(u, v), flat = smoothstep(1.32, 0.98, far);
      if (!flat) continue;
      y = lerp(y, lake.y, flat); quiet = Math.max(quiet, smoothstep(1.2, 0.98, far)); white = Math.max(white, smoothstep(1.06, 0.93, far + 0.03 * perlin(x / 40, z / 40, 61)));
    }
    const town = Math.hypot(x, z), city = smoothstep(1520, 1215, town);
    quiet = Math.max(quiet, city);
    y += (1 - quiet) * (0.55 * map + 5 * fbm(x / 380, z / 380, 3, 81) + 1.1 * fbm(x / 70, z / 70, 3, 82));
    const heap = dunes(x, z) * (1 - quiet);
    y += heap;
    for (const one of MESAS) { const before = y; y = mesa(one, x, z, y); if (y - before > 5) rock = Math.max(rock, Math.abs(y - before) > 0.3 * one.h ? 1 : 0.3); }
    // The canyon: rubble, a wall, a ledge, a wall.
    const k = dug.k.at(x, z), half = along(gorge.map((p) => p[3]), k), floor = along(gorge.map((p) => p[2]), k), d = dug.gap.at(x, z) + 26 * spur + 40 * bay - 9 * rib - half;
    if (d < 260) {
      const H = CANYON_WALL, up = d < 0 ? 0 : d < 44 ? H * 0.3 * (d / 44) ** 1.4 : d < 54 ? H * (0.3 + 0.032 * (d - 44)) : d < 74 ? H * (0.62 + 0.0015 * (d - 54)) : d < 86 ? H * (0.65 + 0.034 * (d - 74)) : H * (1.058 + 0.02 * (d - 86)), own = floor + up + (d < 0 ? 0.8 * fbm(x / 50, z / 50, 2, 91) : 0);
      if (own < y) { y = own; rock = d > 20 ? 1 : 0.3; }
    }
    // The gorge: that of the town as it is, then its own way down to the canyon.
    const cx = x - cut.x, cz = z - cut.z, near = Math.hypot(cx, cz);
    if (near < 620) { const share = smoothstep(cx < 0 ? 560 : 470, 372, near); y = lerp(y, cut.y! + gorgeLand(cx, cz), share); rock = Math.max(rock * (1 - share), share); quiet = Math.max(quiet, share); }
    if (cx > 280 && cx < 1240 && Math.abs(cz + 180) < 420) {
      const [gap, at] = nearest(side, x, z), d = Math.abs(gap) + (12 * spur + 14 * bay - 5 * rib) * smoothstep(300, 420, cx) - along(side.map((p) => p[3]), at), own = along(side.map((p) => p[2]), at) + (d < 0 ? 0 : d < 16 ? 0.5 * d : d < 26 ? 8 + 4.6 * (d - 16) : d < 36 ? 54 + 0.2 * (d - 26) : d < 48 ? 56 + 5 * (d - 36) : 116 + 2 * (d - 48));
      if (own < y) { y = own; rock = d > 6 ? 1 : 0.3; }
    }
    const beach = smoothstep(430, 330, Math.hypot(x - shore.x, z - shore.z));
    if (beach > 0) { y = lerp(y, shore.y!, beach); quiet = Math.max(quiet, beach); }
    const kb = bed.k.at(x, z), wide = along(stream.map((p) => p[2]), kb), gap = bed.gap.at(x, z) + 10 * spur;
    if (gap < wide + 40) y -= RIVER.deep * smoothstep(wide + 26, wide - 6, gap) * (1 - c.t) * (1 - quiet);
    if (town < 1540) y = lerp(y, 13 * (1 - smoothstep(30, 760, town)), smoothstep(1500, 1230, town));
    height[at] = y; hard[at] = rock; still[at] = quiet; sand[at] = clamp(heap / 5); salt[at] = white;
  }
  say('relief posé');
  const wet = erode(height, hard, still);
  say('eau passée');
  for (const p of PLACES) if (p.flat) level(height, still, p.x, p.z, p.flat, p.y);
  const half = N / 2, kinds = new Uint8Array(half * half * 3);
  for (let j = 0; j < half; j++) for (let i = 0; i < half; i++) { const k = j * 2 * N + i * 2, to = (j * half + i) * 3; kinds[to] = 255 * salt[k]; kinds[to + 1] = 255 * sand[k]; kinds[to + 2] = 255 * clamp(Math.log1p(wet[k] * 0.22) / 4); }
  return { height, kinds, still };
}

function level(height: Float32Array, still: Float32Array, x: number, z: number, flat: number, y?: number): void {
  const ci = Math.round((x - X0) / CELL), cj = Math.round((z - Z0) / CELL), r = Math.ceil((flat + 70) / CELL), own = y ?? height[cj * N + ci];
  for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) { const d = Math.hypot(X0 + i * CELL - x, Z0 + j * CELL - z), t = smoothstep(flat + 66, flat, d), k = j * N + i; height[k] = lerp(height[k], own, t); still[k] = Math.max(still[k], t); }
}

/** Rain: a million and a half drops run down, dig where they hurry and leave what they carry where they slow down. Walls hardly wear. Returns how much went by. */
function erode(height: Float32Array, hard: Float32Array, still: Float32Array): Float32Array {
  const wet = new Float32Array(N * N), DROPS = 1500000, LIFE = 64;
  for (let n = 0; n < DROPS; n++) {
    let x = random(n, 1, 5) * (N - 4) + 1, z = random(n, 2, 5) * (N - 4) + 1, dx = 0, dz = 0, speed = 1, water = 1, load = 0;
    for (let step = 0; step < LIFE; step++) {
      const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, k = j * N + i, h00 = height[k], h10 = height[k + 1], h01 = height[k + N], h11 = height[k + N + 1];
      const gx = (h10 - h00) * (1 - b) + (h11 - h01) * b, gz = (h01 - h00) * (1 - a) + (h11 - h10) * a, here = (h00 * (1 - a) + h10 * a) * (1 - b) + (h01 * (1 - a) + h11 * a) * b;
      dx = dx * 0.12 - gx * 0.88; dz = dz * 0.12 - gz * 0.88;
      const long = Math.hypot(dx, dz);
      if (long < 1e-5) break;
      dx /= long; dz /= long;
      x += dx; z += dz;
      if (x < 1 || z < 1 || x > N - 3 || z > N - 3) break;
      const i2 = Math.floor(x), j2 = Math.floor(z), a2 = x - i2, b2 = z - j2, k2 = j2 * N + i2, next = (height[k2] * (1 - a2) + height[k2 + 1] * a2) * (1 - b2) + (height[k2 + N] * (1 - a2) + height[k2 + N + 1] * a2) * b2, fall = next - here;
      const most = Math.max(-fall, 0.02) * speed * water * 1.6, live = 1 - still[k];
      if (fall < -0.012) wet[k] += Math.min(1, step / 14);
      if (load > most || fall > 0) {
        const drop = (fall > 0 ? Math.min(fall, load) : (load - most) * 0.25) * live;
        load -= drop;
        height[k] += drop * (1 - a) * (1 - b); height[k + 1] += drop * a * (1 - b); height[k + N] += drop * (1 - a) * b; height[k + N + 1] += drop * a * b;
      } else {
        const take = Math.min((most - load) * 0.22, -fall) * (1 - 0.9 * hard[k]) * live;
        load += take;
        height[k] -= take * (1 - a) * (1 - b); height[k + 1] -= take * a * (1 - b); height[k + N] -= take * (1 - a) * b; height[k + N + 1] -= take * a * b;
      }
      speed = Math.sqrt(Math.max(0.1, speed * speed - fall * 0.8)); water *= 0.975;
    }
  }
  return wet;
}

/** For one point out of two: hour from which the sun is over the relief, hour until which it is, share of the sky it sees. */
export function shade(height: Float32Array): Uint8Array {
  const half = N / 2, out = new Uint8Array(half * half * 3), top = height.reduce((a, b) => Math.max(a, b), -Infinity);
  const at = (x: number, z: number) => { const u = clamp(x, 0, N - 1.01), v = clamp(z, 0, N - 1.01), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i; return (height[k] * (1 - a) + height[k + 1] * a) * (1 - b) + (height[k + N] * (1 - a) + height[k + N + 1] * a) * b; };
  const free = (i: number, j: number, y: number, dx: number, dy: number, dz: number) => {
    const flat = Math.hypot(dx, dz), ux = dx / flat, uz = dz / flat, rise = (dy / flat) * CELL;
    for (let d = 1.6; d < 420; d *= 1.09) { const line = y + rise * d; if (line > top) return true; if (at(i + ux * d, j + uz * d) > line) return false; }
    return true;
  };
  const seen = (i: number, j: number, y: number, hour: number) => { const s = sunDirection(hour); return s.y > 0 && free(i, j, y, s.x, s.y, s.z); };
  for (let b = 0; b < half; b++) for (let a = 0; a < half; a++) {
    const i = a * 2, j = b * 2, y = height[j * N + i] + 0.7, k = (b * half + a) * 3;
    let dark = 5, light = 11.5;
    for (let n = 0; n < 6; n++) { const mid = (dark + light) / 2; if (seen(i, j, y, mid)) light = mid; else dark = mid; }
    out[k] = Math.round(((light - 4) / 16) * 255);
    dark = 19; light = 12.5;
    for (let n = 0; n < 6; n++) { const mid = (dark + light) / 2; if (seen(i, j, y, mid)) light = mid; else dark = mid; }
    out[k + 1] = Math.round(((light - 4) / 16) * 255);
    let sky = 0;
    for (let n = 0; n < 8; n++) { const t = (n / 8) * 6.2832, ux = Math.cos(t), uz = Math.sin(t); let steep = 0; for (const d of [1.4, 2.6, 4.8, 9, 16]) steep = Math.max(steep, (at(i + ux * d, j + uz * d) - y) / (d * CELL)); sky += 1 / (1 + steep * steep * 1.6) - 0.35 * clamp(steep, 0, 1); }
    out[k + 2] = 255 * clamp(sky / 8);
  }
  return out;
}
export type { P2 };
