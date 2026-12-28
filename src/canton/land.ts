import { fbm, lerp, perlin, smoothstep } from '../noise';
import { DRIFTED, estateAt, lay, petrify, stain } from './estates';
import { GRID, PLACES, REGIONS, SOILS, type Soil } from './plan';
import { brink, local, moss, RADIUS as COURT, shape, type Site as Court } from '../relay/site';
import { RoadMap, type RoadLine } from './roads';

/**
 * The land of the canton: heights carved ahead by tools/build-canton.mjs, the roads cut in them, and the small relief
 * nobody has to store. Pure functions of the place, no three.js: the same in the page, in the threads and in the tools.
 */
const { size: N, cell: CELL, x0: X0, z0: Z0 } = GRID, HALF = N / 2;
export const QUANTUM = 0.05; // m of one step of the kept heights
/** What public/canton/land.bin holds, once unfolded. `kinds` and `light` for one point out of two, three bytes each. */
export interface Baked { height: Int16Array; kinds: Uint8Array; light: Uint8Array; roads: RoadLine[] }

export interface Ground { rock: number; salt: number; dune: number; wash: number }
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
/** sRGB to linear. */
const linear = (hex: number): [number, number, number] => [16, 8, 0].map((s) => (((hex >> s) & 255) / 255) ** 2.2) as [number, number, number];
type Tones = Record<Exclude<keyof Soil, 'plants'>, [number, number, number]>;
const TONES = Object.fromEntries(Object.entries(SOILS).map(([name, soil]) => [name, Object.fromEntries((['sand', 'pale', 'stones', 'rock', 'shade'] as const).map((key) => [key, linear(soil[key])]))])) as Record<keyof typeof SOILS, Tones>;
const SALT = linear(0xeadfcd), LIST = Object.keys(SOILS) as (keyof typeof SOILS)[];

export class CantonLand {
  readonly roads: RoadMap;
  private readonly heights: Int16Array;
  /** Where the relay stands, whose court, canal and drifts are its own; and how much sand is left there. */
  readonly court: Court;
  sand = 1;
  constructor(readonly baked: Baked) {
    this.roads = new RoadMap(baked.roads);
    this.heights = baked.height;
    const relay = PLACES.find(({ id }) => id === 'trois-gouttes')!, y = this.roads.around(relay.x, relay.z)[0]?.y ?? this.relief(relay.x, relay.z);
    this.court = { at: { x: relay.x, y, z: relay.z } as Court['at'], heading: relay.heading };
  }

  /** The carved relief alone, smooth between the points kept. */
  relief(x: number, z: number): number {
    const u = clamp((x - X0) / CELL, 1, N - 2.001), v = clamp((z - Z0) / CELL, 1, N - 2.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, h = this.heights;
    // Catmull-Rom: walls keep their edge.
    const a0 = a * (-0.5 + a * (1 - 0.5 * a)), a1 = 1 + a * a * (-2.5 + 1.5 * a), a2 = a * (0.5 + a * (2 - 1.5 * a)), a3 = a * a * (-0.5 + 0.5 * a);
    const b0 = b * (-0.5 + b * (1 - 0.5 * b)), b1 = 1 + b * b * (-2.5 + 1.5 * b), b2 = b * (0.5 + b * (2 - 1.5 * b)), b3 = b * b * (-0.5 + 0.5 * b);
    let k = (j - 1) * N + i;
    const r0 = h[k - 1] * a0 + h[k] * a1 + h[k + 1] * a2 + h[k + 2] * a3; k += N;
    const r1 = h[k - 1] * a0 + h[k] * a1 + h[k + 1] * a2 + h[k + 2] * a3; k += N;
    const r2 = h[k - 1] * a0 + h[k] * a1 + h[k + 1] * a2 + h[k + 2] * a3; k += N;
    const r3 = h[k - 1] * a0 + h[k] * a1 + h[k + 1] * a2 + h[k + 2] * a3;
    return (r0 * b0 + r1 * b1 + r2 * b2 + r3 * b3) * QUANTUM;
  }
  /** Steepness of the carved relief, m per m. */
  steep(x: number, z: number): number {
    const i = Math.round(clamp((x - X0) / CELL, 1, N - 2)), j = Math.round(clamp((z - Z0) / CELL, 1, N - 2)), k = j * N + i, h = this.heights, q = QUANTUM / (2 * CELL);
    return Math.hypot(h[k + 1] - h[k - 1], h[k + N] - h[k - N]) * q;
  }
  /** One of the three bytes of a layer, 0..1, melted between its points. */
  private layer(list: Uint8Array, c: number, x: number, z: number): number {
    const u = clamp((x - X0) / (2 * CELL), 0, HALF - 1.001), v = clamp((z - Z0) / (2 * CELL), 0, HALF - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = (j * HALF + i) * 3 + c, w = HALF * 3;
    return ((list[k] * (1 - a) + list[k + 3] * a) * (1 - b) + (list[k + w] * (1 - a) + list[k + w + 3] * a) * b) / 255;
  }
  salt(x: number, z: number): number { return this.layer(this.baked.kinds, 0, x, z); }
  dune(x: number, z: number): number { return Math.max(this.layer(this.baked.kinds, 1, x, z), smoothstep(DRIFTED.gone, DRIFTED.whole, Math.hypot(x - DRIFTED.x, z - DRIFTED.z))); }
  /** Where water ran, a long time ago: gravel, and what still grows. */
  wash(x: number, z: number): number { return this.layer(this.baked.kinds, 2, x, z); }
  /** Hours between which the sun is over the relief. */
  daytime(x: number, z: number): [number, number] { return [4 + 16 * this.layer(this.baked.light, 0, x, z), 4 + 16 * this.layer(this.baked.light, 1, x, z)]; }
  sky(x: number, z: number): number { return this.layer(this.baked.light, 2, x, z); }

  /** The land before any road. */
  bare(x: number, z: number, step = 2): number {
    let h = this.relief(x, z);
    if (step <= 8) {
      const steep = this.steep(x, z), town = x * x + z * z < 1000 * 1000 ? 0 : 1;
      if (steep > 0.55) {
        // Beds of stone: walls go up by steps, never the same height twice.
        const rock = smoothstep(0.55, 1.3, steep), bed = 6.2 + 1.6 * perlin(x / 210, z / 210, 7), at = h / bed + 0.7 * perlin(x / 64, z / 64, 8), t = at - Math.floor(at);
        h += rock * bed * 0.42 * (smoothstep(0.12, 0.62, t) - t) + rock * 0.9 * fbm(x / 9, z / 9, 2, 9);
      }
      if (step <= 4 && town) h += 0.34 * fbm(x / 17, z / 17, 2, 10) * (1 - this.salt(x, z));
    }
    return h;
  }
  /** Height of the ground, roads cut. `step`: m between two points of who asks. `filled`: see `Estate.land`. */
  height(x: number, z: number, step = 2, filled = false): number {
    let h = this.bare(x, z, step);
    const estate = estateAt(x, z, 'gone');
    if (estate) return estate.over ? lay(estate, x, z, this.roads.carve(h, x, z, step)) : this.roads.carve(lay(estate, x, z, h, filled), x, z, step);
    const { at } = this.court, near = (x - at.x) ** 2 + (z - at.z) ** 2 < COURT * COURT;
    if (near && step <= 8) {
      h = shape(this.court, x, z, h, this.sand);
      // The shoulder of the road melts into the court; only the canal is left alone.
      const far = Math.hypot(x - at.x, z - at.z), share = smoothstep(8, 15, far) * (far < COURT ? smoothstep(1.7, 3.4, brink(...local(this.court, x, z))) : 1);
      return share ? h + (this.roads.carve(h, x, z, step) - h) * share : h;
    }
    return this.roads.carve(h, x, z, step);
  }

  /** What the wheels and the feet feel. */
  surface(x: number, z: number): { rock: number; salt: number; gravel: number; heat: number; asphalt: number; dirt: number } {
    let asphalt = 0, dirt = 0;
    for (const { gap, road, span } of this.roads.around(x, z)) if (span !== 1) { const on = smoothstep(road.half + 0.5, road.half - 0.4, gap); if (road.kind === 'main' || road.kind === 'road') asphalt = Math.max(asphalt, on); else dirt = Math.max(dirt, on); }
    return { rock: smoothstep(0.5, 0.9, this.steep(x, z)), salt: smoothstep(0.25, 0.75, this.salt(x, z)), gravel: 0.25 + 0.5 * this.wash(x, z), heat: 0.4 + 0.3 * this.dune(x, z), asphalt, dirt };
  }

  /** Slopes of the whole relief, two bytes per point: what gives the far walls their edges once they have few triangles. */
  normals(): Uint8Array {
    const out = new Uint8Array(N * N * 2), h = this.heights, q = QUANTUM / (2 * CELL);
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      const k = j * N + i, nx = (h[k - 1] - h[k + 1]) * q, nz = (h[k - N] - h[k + N]) * q, long = 1 / Math.sqrt(nx * nx + 1 + nz * nz);
      out[k * 2] = 127.5 + 127.5 * nx * long; out[k * 2 + 1] = 127.5 + 127.5 * nz * long;
    }
    return out;
  }

  /** Shares of the soils at a place, in the order of SOILS. Read it at once. */
  private readonly shares = new Float64Array(LIST.length);
  soils(x: number, z: number): Float64Array {
    const { shares } = this, wx = x + 260 * perlin(x / 900, z / 900, 21), wz = z + 260 * perlin(x / 900, z / 900, 22);
    shares.fill(0);
    let all = 0;
    for (const [name, cx, cz, reach] of REGIONS) { const d = ((wx - cx) ** 2 + (wz - cz) ** 2) / (reach * reach), w = 1 / (0.03 + d * d * d); shares[LIST.indexOf(name)] += w; all += w; }
    for (let k = 0; k < shares.length; k++) shares[k] /= all;
    return shares;
  }
  plants(x: number, z: number): number { const s = this.soils(x, z); let sum = 0; for (let k = 0; k < s.length; k++) sum += s[k] * SOILS[LIST[k]].plants; return sum; }
  /** Colour of the bare rock, linear: walls and boulders of a place are of the same stone. */
  stone(x: number, z: number, target: number[] = [0, 0, 0], shade = 0): number[] {
    const s = this.soils(x, z);
    target[0] = target[1] = target[2] = 0;
    for (let k = 0; k < s.length; k++) { const { rock, shade: dark } = TONES[LIST[k]]; for (let c = 0; c < 3; c++) target[c] += s[k] * lerp(rock[c], dark[c], shade); }
    petrify(x, z, target);
    return target;
  }
  /** Colour of the ground, linear, by what it is made of. */
  color(x: number, z: number, h: number, rock: number, out: Float32Array, at: number): void {
    const s = this.soils(x, z), salt = this.salt(x, z), dune = this.dune(x, z), wash = this.wash(x, z), broad = 0.5 + 0.5 * fbm(x / 210, z / 210, 3, 23), bed = 0.5 + 0.5 * perlin(h / 9 + 0.8 * perlin(x / 300, z / 300, 25), 3.3, 24);
    const pale = clamp(0.15 + 0.75 * broad + 0.35 * dune - 0.3 * wash, 0, 1), stones = clamp(0.85 * smoothstep(0.3, 0.75, wash) + 0.35 * smoothstep(0.62, 0.3, broad), 0, 0.85) * (1 - dune), white = smoothstep(0.25, 0.75, salt + 0.12 * perlin(x / 23, z / 23, 26));
    for (let c = 0; c < 3; c++) {
      let loose = 0, hard = 0;
      for (let k = 0; k < s.length; k++) { if (s[k] < 0.004) continue; const t = TONES[LIST[k]]; loose += s[k] * lerp(lerp(t.sand[c], t.pale[c], pale), t.stones[c], stones); hard += s[k] * lerp(t.shade[c], t.rock[c], 0.25 + 0.9 * bed); }
      out[at + c] = lerp(lerp(loose, SALT[c], white), hard, rock);
    }
    const estate = estateAt(x, z, 'tinted');
    if (estate) stain(estate, x, z, out, at, rock);
    // The court of the relay drinks as its sand leaves.
    const { at: court } = this.court, green = this.sand < 0.95 && (x - court.x) ** 2 + (z - court.z) ** 2 < COURT * COURT ? moss(this.court, x, z, this.sand) : null;
    if (green) for (let c = 0; c < 3; c++) out[at + c] += (green[c] - out[at + c]) * green[3];
  }
}

/** Heights are kept as what each differs from its neighbours, both bytes apart: that is what gzip likes. */
export function fold(height: Float32Array): Uint8Array {
  const q = new Int16Array(N * N), out = new Uint8Array(N * N * 2);
  for (let k = 0; k < q.length; k++) q[k] = Math.round(height[k] / QUANTUM);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, left = i ? q[k - 1] : 0, up = j ? q[k - N] : 0, both = i && j ? q[k - N - 1] : 0, d = q[k] - (i && j ? left + up - both : left || up), zig = (d << 1) ^ (d >> 31);
    out[k] = zig & 255; out[N * N + k] = (zig >> 8) & 255;
  }
  return out;
}
function unfold(bytes: Uint8Array): Int16Array {
  const q = new Int16Array(N * N);
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
    const zig = bytes[k] | (bytes[N * N + k] << 8), d = (zig >> 1) ^ -(zig & 1);
    q[k] = d + (i && j ? q[k - 1] + q[k - N] - q[k - N - 1] : i ? q[k - 1] : j ? q[k - N] : 0);
  }
  return q;
}
/** A layer of three bytes: each channel apart, each byte less the one before. */
export function foldLayer(list: Uint8Array): Uint8Array { const n = list.length / 3, out = new Uint8Array(list.length); for (let c = 0; c < 3; c++) for (let k = 0; k < n; k++) out[c * n + k] = list[k * 3 + c] - (k ? list[k * 3 + c - 3] : 0); return out; }
function unfoldLayer(bytes: Uint8Array): Uint8Array { const n = bytes.length / 3, out = new Uint8Array(bytes.length); for (let c = 0; c < 3; c++) for (let k = 0; k < n; k++) out[k * 3 + c] = bytes[c * n + k] + (k ? out[k * 3 + c - 3] : 0); return out; }
export function open(bytes: Uint8Array, roads: RoadLine[]): Baked {
  const a = N * N * 2, b = HALF * HALF * 3;
  if (bytes.length !== a + 2 * b) throw new Error('The land of the canton is not whole');
  return { height: unfold(bytes.subarray(0, a)), kinds: unfoldLayer(bytes.subarray(a, a + b)), light: unfoldLayer(bytes.subarray(a + b)), roads };
}
/** From public/canton. `base`: the address of the game. */
export async function fetchLand(base: string): Promise<Baked> {
  const [land, roads] = await Promise.all([fetch(`${base}canton/land.bin`), fetch(`${base}canton/roads.json`)]);
  if (!land.ok || !roads.ok) throw new Error('The land of the canton is missing');
  const bytes = await new Response(land.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return open(new Uint8Array(bytes), await roads.json() as RoadLine[]);
}
