import type { Atlas } from './atlas';
import type { Landform } from './biomes';
import type { Landmark } from './landmarks';
import { hash, lerp, perlin, random, smoothstep } from './noise';
import type { Place } from './worldgen';

/**
 * One decision for a whole landscape. Place the basin, its rim, its trees and what broke through it
 * together. In particular a crater must not depend on which tile first saw one of its roots.
 * Coordinates u and v run along and across the valley, in metres. Only the fifth generation uses this.
 */
export const SPAN = 1408;
const EDGE = 475; // includes the longest wings of a formation
const LIMIT = 512; // districts retained per world, including the empty ones
export type TableauKind = 'sink' | 'oasis' | 'avenue' | 'wind' | 'balcony' | 'star' | 'backs' | 'delta' | 'spires';
export interface Tableau {
  kind: TableauKind; x: number; z: number; seed: number; desert: number; sin: number; cos: number;
  radius: number; height: number; floor: number;
}
interface Context {
  altitude: number; slope: number; form: Landform; wet: number; exposure: number;
  road: number; neighbour: number; weed: number;
}
interface Recipe {
  kind: TableauKind; shares: number[]; radius: number; height: number;
  fit: (env: Context) => number;
}

// Shares run in BIOMES order: Sahara, Mojave, Outback, Atacama, Namib, Arizona.
// Weights, not probabilities: a wide empty country is also a possible outcome.
const LIBRARY: Recipe[] = [
  { kind: 'sink', shares: [1, 2, 2, 3, 0.6, 2], radius: 300, height: 27,
    fit: e => (0.12 + 3 * e.weed) * smoothstep(0.35, 0.07, e.slope) * smoothstep(50, 165, e.road) },
  { kind: 'oasis', shares: [3, 3, 2, 0, 1, 1], radius: 215, height: 8,
    fit: e => (0.35 + 2 * e.wet) * smoothstep(0.18, 0.03, e.slope) * smoothstep(72, 145, e.road) * smoothstep(65, 20, e.altitude) },
  { kind: 'avenue', shares: [0.2, 4, 2, 0.6, 0.6, 3], radius: 440, height: 32,
    fit: e => (e.road < 300 ? 2 : 0.65) * smoothstep(0.22, 0.04, e.slope) },
  { kind: 'wind', shares: [5, 0.4, 0.5, 0.3, 3, 0.4], radius: 456, height: 52,
    fit: e => (e.form === 'sand' ? 1.6 : 0.55) * (0.5 + e.exposure) * (1 - 0.8 * e.wet) },
  { kind: 'balcony', shares: [0.3, 1, 2, 1, 0, 3], radius: 350, height: 77,
    fit: e => (e.form === 'rocks' || e.form === 'plateau' ? 1.7 : 0.55) * (1 + e.neighbour) },
  { kind: 'star', shares: [3, 0, 0, 0, 5, 0], radius: 462, height: 124,
    fit: e => (e.form === 'sand' ? 1.35 : 0.35) * (0.6 + e.exposure) * (1 - e.wet) },
  { kind: 'backs', shares: [0.8, 0, 4, 1, 0, 0], radius: 330, height: 43,
    fit: e => (1 - e.wet) * (e.road < 340 ? 1.35 : 0.7) },
  { kind: 'delta', shares: [0.4, 1.2, 3, 0.6, 0.35, 0.8], radius: 410, height: 6,
    fit: e => (0.18 + 2.5 * e.wet) * smoothstep(0.15, 0.01, e.slope) },
  { kind: 'spires', shares: [0.7, 0, 0, 2, 0, 4], radius: 370, height: 84,
    fit: e => (0.65 + e.neighbour) * (1 - e.wet) * smoothstep(0.45, 0.1, e.slope) },
];

export function infestation(x: number, z: number, seed: number): number {
  return smoothstep(0.02, 0.3, perlin(x / 2400, z / 2400, seed * 1000 + 240));
}

interface Land {
  seed: number;
  atlas: Atlas;
  climateAt(x: number, z: number): number;
  region(x: number, z: number): { kind: { form: Landform } };
  place(x: number, z: number): Place;
}

export class Tableaux {
  private readonly chosen = new Map<number, Tableau | null>();
  private readonly monuments = new WeakMap<Tableau, Landmark[]>();

  constructor(private readonly land: Land, private readonly base: (x: number, z: number) => Place,
    private readonly clearance: (x: number, z: number) => number) {}

  inCell(a: number, b: number): Tableau | null {
    const key = a * 0x400000 + b;
    let known = this.chosen.get(key);
    if (known === undefined) {
      known = this.choose(a, b);
      if (this.chosen.size >= LIMIT) this.chosen.delete(this.chosen.keys().next().value!);
      this.chosen.set(key, known);
    }
    return known;
  }

  at(x: number, z: number): Tableau | null {
    const t = this.inCell(Math.floor(x / SPAN), Math.floor(z / SPAN));
    return t && (x - t.x) ** 2 + (z - t.z) ** 2 < t.radius ** 2 ? t : null;
  }

  private choose(a: number, b: number): Tableau | null {
    const land = this.land, seed = hash(a, b, land.seed * 1000 + 950), dice = (n: number) => random(a, n, seed);
    const x0 = a * SPAN, z0 = b * SPAN;
    if (dice(1) < 0.23 + 0.22 * perlin(a / 3, b / 3, land.seed + 955)) return null;
    const x = x0 + EDGE + (SPAN - 2 * EDGE) * dice(2), z = z0 + EDGE + (SPAN - 2 * EDGE) * dice(3);
    const gap = this.clearance(x, z);
    if (gap < 105 || Math.hypot(x, z) < 780) return null;
    const p = this.base(x, z);
    if ((p.massif ?? 0) > 0.65 || p.rock > 0.58 || p.salt > 0.7) return null;
    const desert = land.climateAt(x, z), form = land.region(x, z).kind.form;
    const slope = Math.hypot(this.base(x + 48, z).height - p.height, this.base(x, z + 48).height - p.height) / 48;
    const roads = land.atlas.paved(x - 490, z - 490, x + 490, z + 490);
    let distance = Infinity, direction = dice(4) * Math.PI;
    for (const s of roads) {
      const d = Math.hypot(s.x - x, s.z - z);
      if (d >= distance) continue;
      distance = d;
      direction = Math.atan2(s.dx, s.dz);
    }
    const environment: Context = {
      altitude: p.height, form, slope, road: distance, weed: infestation(x, z, land.seed),
      wet: Math.max(p.trail, p.salt, 0.8 * smoothstep(12, -28, p.height)),
      exposure: smoothstep(-0.3, 0.25, perlin(x / 1750, z / 1750, land.seed + 956)),
      neighbour: smoothstep(950, 210, gap),
    };
    const weights = LIBRARY.map(r => r.shares[desert] * r.fit(environment));
    let ticket = dice(5) * weights.reduce((sum, w) => sum + w, 1.6);
    for (const [i, rule] of LIBRARY.entries()) {
      if ((ticket -= weights[i]) >= 0) continue;
      const wind = rule.kind === 'wind' || rule.kind === 'star';
      const yaw = (wind ? Math.atan2(0.414, 0.91) : direction) + (dice(6) - 0.5) * (wind ? 0.28 : 0.48);
      return { x, z, desert, seed, kind: rule.kind, sin: Math.sin(yaw), cos: Math.cos(yaw),
        radius: rule.radius * (0.86 + 0.14 * dice(7)), height: rule.height * (0.82 + 0.36 * dice(8)), floor: p.height };
    }
    return null;
  }

  /** Samples the finished ground only when a tile needs the objects. No recursion through terrain synthesis. */
  landmarks(t: Tableau): Landmark[] {
    const known = this.monuments.get(t);
    if (known) return known;
    const out: Landmark[] = [], dice = (n: number) => random(n, 771, t.seed);
    const attempt = (u: number, v: number, kind: Landmark['kind'], size: number, yaw: number, n: number) => {
      const x = t.x + u * t.sin + v * t.cos, z = t.z + u * t.cos - v * t.sin;
      if (out.some(l => Math.hypot(l.x - x, l.z - z) < 24 * (size + l.size)
        || Math.floor(l.x / 128) === Math.floor(x / 128) && Math.floor(l.z / 128) === Math.floor(z / 128))) return;
      const p = this.land.place(x, z);
      if (p.reserve > 0 || (p.away ?? Infinity) < 22 * size + 8 || p.mud > 0.05) return;
      let y = p.height;
      if (kind === 'shelf') {
        const front = this.land.place(x + Math.sin(yaw) * size * 10, z + Math.cos(yaw) * size * 10);
        if (p.rock < 0.36 || y - front.height < 10) return;
      } else {
        for (const angle of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) {
          const foot = this.land.place(x + Math.sin(angle) * size * 4, z + Math.cos(angle) * size * 4);
          if (Math.abs(foot.height - p.height) > 2.6 * size) return;
          y = Math.min(y, foot.height);
        }
        y = lerp(y, p.height, 0.65);
      }
      out.push({ x, z, y, kind, size, yaw, seed: hash(n, 237, t.seed) % 10000 });
    };
    if (t.kind === 'sink') for (let k = 0; k < 8; k++) {
      const turn = 2.4 * k + dice(10), d = t.radius * (0.31 + 0.04 * dice(20 + k));
      const u = Math.cos(turn) * d, v = Math.sin(turn) * d;
      attempt(u, v, 'tendril', 1.65 + 1.3 * dice(k), Math.atan2(-u * t.sin - v * t.cos, -u * t.cos + v * t.sin), k);
    }
    if (t.kind === 'avenue') for (let k = -2; k <= 2; k++) {
      const u = k * 133 + 27 * dice(40 + k);
      for (const side of [-1, 1]) {
        const n = k * 2 + (side > 0 ? 6 : 5);
        attempt(u + side * 33, side * (70 + 24 * dice(n)), t.desert === 5 ? 'mushroom' : 'tree', 2.65 + 1.35 * dice(20 + n), dice(30 + n) * 6.28, n);
      }
    }
    if (t.kind === 'balcony') for (let k = -2; k <= 2; k++) {
      const u = k * 84 + 15 * dice(40 + k), v = lip(u, t.seed);
      attempt(u, v, 'shelf', 2.05 + 0.65 * dice(60 + k), Math.atan2(-t.cos, t.sin), k + 5);
    }
    this.monuments.set(t, out);
    return out;
  }
}

const lip = (u: number, seed: number) => 38 + 22 * perlin(u / 135, 0.5, seed);

/** The same layer on the near sheet and the horizon. The road surface, ditches, sites and start stay clear. */
export function sculpt(t: Tableau, p: Place, x: number, z: number, away: number): void {
  if (away <= 12) return;
  const dx = x - t.x, dz = z - t.z, u = dx * t.sin + dz * t.cos, v = dx * t.cos - dz * t.sin;
  const r = Math.hypot(u, v) / t.radius, edge = smoothstep(1, 0.7, r) * smoothstep(12, 72, away);
  if (!edge) return;
  const grain = perlin(x / 65, z / 65, t.seed + 1);
  let rise = 0, rock = 0, gravel = 0;
  switch (t.kind) {
    case 'sink': {
      // The lip is split into curled ribs, all pointing to the same dry well.
      const q = r + 0.045 * grain, turn = Math.atan2(v, u);
      const rib = Math.max(0, Math.cos(11 * turn + q * 4 + 0.7 * grain)) ** 4;
      const rim = smoothstep(0.35, 0.58, q) * smoothstep(0.86, 0.58, q);
      p.blight = edge * smoothstep(0.95, 0.27, q) * (0.85 + 0.15 * rib);
      rise = (t.floor - p.height) * smoothstep(0.92, 0.36, q)
        + t.height * (rim * (0.63 + 0.64 * rib) - 0.57 * smoothstep(0.53, 0.28, q))
        + 4 * rib * smoothstep(0.06, 0.35, q);
      rock = rim * 0.9;
      gravel = 0.62;
      break;
    }
    case 'oasis': {
      const q = Math.hypot(u, 1.42 * v) / t.radius + 0.08 * grain;
      const bowl = smoothstep(0.9, 0.54, q);
      rise = (t.floor - p.height - t.height + 0.2 * grain) * bowl + 2.1 * smoothstep(0.08, 0, Math.abs(q - 0.69));
      p.salt = lerp(p.salt, smoothstep(0.61, 0.47, q), edge * bowl);
      p.rock *= 1 - edge * bowl;
      p.trail = Math.max(p.trail, edge * smoothstep(0.17, 0, Math.abs(q - 0.62)));
      gravel = 0.72 * (1 - bowl);
      break;
    }
    case 'avenue': {
      const bank = smoothstep(100, 195, Math.abs(v + 14 * grain));
      rise = (t.floor - p.height - 6) * (1 - bank) + t.height * bank * smoothstep(305, 190, Math.abs(v)) * (0.85 + grain * 0.4);
      gravel = 0.84 * (1 - bank);
      rock = bank * 0.56;
      break;
    }
    case 'wind': {
      const d = Math.abs(v + 28 * perlin(u / 250, 1, t.seed)) - 165 - 19 * grain;
      const wing = Math.max(0, 1 - Math.abs(d) / (d > 0 ? 177 : 105));
      rise = t.height * wing * (0.95 + 0.16 * grain) + 0.65 * (t.floor - p.height) * smoothstep(190, 0, Math.abs(v));
      p.gravel *= 1 - edge;
      p.rock *= 1 - edge;
      break;
    }
    case 'balcony': {
      const d = v - lip(u, t.seed), wall = smoothstep(-12, 7, d);
      rise = t.height * smoothstep(255, 90, v) * (0.12 * smoothstep(-78, -8, d) + 0.88 * wall) * (0.96 + 0.12 * grain);
      rock = smoothstep(-14, -4, d) * smoothstep(250, 125, v);
      gravel = smoothstep(-92, -15, d);
      break;
    }
    case 'star': {
      const angle = Math.atan2(v, u) * 3 + 1.6 * r;
      const fin = 1 - Math.abs(Math.sin(angle * 0.5));
      rise = t.height * Math.max(0, 1 - r * (1.55 - 0.6 * fin) + grain * 0.022);
      p.rock *= 1 - edge;
      p.gravel *= 1 - edge;
      break;
    }
    case 'backs': {
      // Dark, exfoliating whalebacks with a common grain.
      for (let k = -1; k <= 1; k++) {
        const h = Math.max(0, 1 - ((u - k * 62) / 226) ** 2 - ((v - k * 84 + 6 * grain) / 60) ** 2);
        rise = Math.max(rise, t.height * (1 - 0.32 * Math.abs(k)) * h ** 0.72);
      }
      rock = smoothstep(0.1, 3, rise);
      p.mud = Math.min(p.mud, -0.78 * edge * rock);
      break;
    }
    case 'delta': {
      const split = smoothstep(-210, 165, u), bend = v + 32 * perlin(u / 195, 1, t.seed);
      const channel = Math.min(Math.abs(bend), Math.abs(Math.abs(bend) - split * (130 + 24 * grain)));
      const bed = smoothstep(34, 12, channel + 7 * grain);
      rise = -t.height * bed;
      p.trail = Math.max(p.trail, edge * bed);
      gravel = bed;
      break;
    }
    case 'spires': {
      // Joints in the sandstone leave a broken procession of towers on either side of the pass.
      const side = v < 0 ? -1 : 1, nearest = Math.round(u / 72);
      // (The rubble of a tower goes past the middle of the gap: its neighbours are asked too, or it would end in a step.)
      for (let row = nearest - 1; row <= nearest + 1; row++) {
        const d = Math.hypot(u - row * 72, v - side * (74 + 96 * random(row, side, t.seed))) + grain * 4;
        if (d > 36) continue;
        const radius = 11 + 12 * random(row, side, t.seed + 1), tower = smoothstep(radius + 3, radius - 5, d);
        rise = Math.max(rise, t.height * (0.55 + 0.55 * random(row, side, t.seed + 2)) * (0.84 * tower + 0.16 * smoothstep(35, 7, d)));
        rock = Math.max(rock, tower);
        gravel = Math.max(gravel, smoothstep(36, 20, d));
      }
    }
  }
  p.height += rise * edge;
  if (t.kind !== 'oasis') p.salt *= 1 - edge * smoothstep(0.25, 1.4, Math.abs(rise));
  p.rock = Math.max(p.rock, edge * rock);
  p.gravel = Math.max(p.gravel, edge * gravel) * (1 - edge * rock);
}
