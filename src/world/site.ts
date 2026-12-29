import { fbm, perlin, smoothstep } from '../noise';
import { Lines, bend, carried, clamp, inside, toOutline } from './geometry';

/**
 * THE LAND BEFORE THE TOWN. A town does not stand on a sheet of paper: a spur, a gully, a table of rock, a hollow were
 * there first, and its streets are where they are because of them. Drawn by hand from a few shapes, smooth everywhere
 * (two streets that cross stand at the same height because the land under them is one), and owned by the plan of the
 * town: inside its circle it replaces the land of the sheet, and melts into it at the edge.
 *
 * Metres of the world: x east, z south, y up.
 */
export type Form =
  /** A hill, round or long. `top`: share of its radius that is flat (a table). `tiers`: benches of rock on its flanks. `jag`: how much its foot wanders. */
  | { kind: 'mound'; id: string; name?: string; x: number; z: number; rx: number; rz: number; turn?: number; h: number; top?: number; tiers?: number; jag?: number; power?: number }
  /** A crest along a line; each point carries its own height. */
  | { kind: 'ridge'; id: string; name?: string; points: [x: number, z: number, h: number][]; half: number; power?: number }
  /** What water dug, from upstream: at each point how deep and how wide (half). `bed`: share of the width that is its flat floor. */
  | { kind: 'gully'; id: string; name?: string; points: [x: number, z: number, deep: number, half: number][]; bed?: number }
  /** A hollow with a flat floor: a quarry, a basin. `bank`: m from its rim to its floor; `steps`: benches cut in that bank. */
  | { kind: 'pit'; id: string; name?: string; points: [number, number][]; deep: number; bank: number; steps?: number; /** m: its floor is level at that height, however the land stood. */ floor?: number }
  /** A step of the land along a line: `h` higher on its left (walking from its first point), over `run` metres, felt `back` metres behind. */
  | { kind: 'scarp'; id: string; name?: string; points: [number, number][]; h: number; run: number; back: number }
  /** Sand that came in: dunes inside a circle. */
  | { kind: 'dunes'; id: string; name?: string; x: number; z: number; r: number; rise: number; lane?: number; wind?: number };

/** A form made by people (a quarry) or that came late (the sand) says at which age of the town it appeared. */
export type Dated = Form & { age?: number };
export interface Site {
  /** m, the plain at the middle of the town; how it leans, m per m to the east and to the south; and how it rises all round, m at one kilometre (a bowl). */
  y: number; east?: number; south?: number; bowl?: number;
  /** m: how much the plain rolls, in swells a few hundred metres long. */
  roll?: number;
  /** m from the edge of the town over which its land melts into the sheet's. 300 by default. */
  blend?: number;
  forms: Dated[];
}

const SEED = 191;

export class Land {
  private readonly ridges = new Lines(48);
  private readonly ridgeOf: (Form & { kind: 'ridge' })[] = [];
  private readonly gullies = new Lines(48);
  private readonly gullyOf: (Form & { kind: 'gully' })[] = [];
  private readonly scarps = new Lines(48);
  private readonly scarpOf: (Form & { kind: 'scarp' })[] = [];
  private readonly others: Form[] = [];

  /** `until`: only the forms that were there at that age of the town (all of them without it). */
  constructor(readonly site: Site, readonly x: number, readonly z: number, until = Infinity) {
    for (const form of site.forms) {
      if ((form.age ?? 0) > until) continue;
      if (form.kind === 'ridge') { this.ridges.add(bend(form.points, 14), form.half); this.ridgeOf.push(form); }
      else if (form.kind === 'gully') { this.gullies.add(bend(form.points, 12), 1.3 * Math.max(...form.points.map((p) => p[3]))); this.gullyOf.push(form); }
      else if (form.kind === 'scarp') { this.scarps.add(bend(form.points, 14), form.back + form.run); this.scarpOf.push(form); }
      else this.others.push(form);
    }
  }

  /** m: the land as it was, anywhere. */
  at(x: number, z: number): number {
    const { site } = this;
    let y = site.y + (site.east ?? 0) * (x - this.x) + (site.south ?? 0) * (z - this.z) + (site.bowl ?? 0) * ((x - this.x) ** 2 + (z - this.z) ** 2) / 1e6 + (site.roll ? site.roll * fbm(x / 240, z / 240, 2, SEED + 21) : 0), dug = 0, sand = 0;
    for (const f of this.others) {
      if (f.kind === 'mound') {
        const dx = x - f.x, dz = z - f.z, c = Math.cos(f.turn ?? 0), s = Math.sin(f.turn ?? 0), u = (dx * c + dz * s) / f.rx, v = (-dx * s + dz * c) / f.rz;
        let d = Math.hypot(u, v);
        if (d > 1.5) continue;
        if (f.jag) d *= 1 + f.jag * fbm(x / (0.5 * f.rx) + f.h, z / (0.5 * f.rx), 3, SEED);
        if (d >= 1) continue;
        const top = f.top ?? 0, t = clamp((1 - d) / (1 - top));
        let share: number;
        if (f.tiers && f.tiers > 1 && t < 1) {
          // Benches of rock: none runs all round at the same width, they pinch and swell.
          const n = f.tiers, w = clamp(t * n + 0.55 * fbm(x / 170 + f.h, z / 170 - f.h, 2, SEED + 13) * smoothstep(0, 0.25, t) * smoothstep(1, 0.8, t), 0, n - 1e-3), k = Math.floor(w), part = w - k;
          share = (k + smoothstep(0, 0.4, part)) / n;
        } else share = smoothstep(0, 1, t) ** (f.power ?? 1);
        y += f.h * share;
      } else if (f.kind === 'pit') {
        const gap = toOutline(f.points, x, z);
        if (!inside(f.points, x, z)) continue;
        const t = clamp(gap / f.bank);
        let share = smoothstep(0, 1, t);
        if (f.steps && f.steps > 1) { const n = f.steps, k = Math.min(n - 1, Math.floor(t * n)), part = t * n - k; share = t >= 1 ? 1 : (k + smoothstep(0, 0.3, part)) / n; }
        dug = Math.max(dug, (f.floor === undefined ? f.deep : Math.max(0, y - f.floor)) * share);
      } else if (f.kind === 'dunes') {
        const d = Math.hypot(x - f.x, z - f.z);
        if (d > f.r) continue;
        const mask = smoothstep(f.r, 0.5 * f.r, d + 0.2 * f.r * fbm(x / 300, z / 300, 2, SEED + 3)), lane = f.lane ?? 70, wind = f.wind ?? 0.6, c = Math.cos(wind), w = Math.sin(wind);
        const u = (x * c + z * w) / lane, v = (-x * w + z * c) / (3.2 * lane), crest = 1 - Math.abs(perlin(u + 0.7 * perlin(0.3 * u, 0.3 * v, SEED + 5), v, SEED + 7));
        sand += f.rise * mask * (0.7 * crest * crest + 0.3 * (0.5 + 0.5 * fbm(x / (4 * lane), z / (4 * lane), 2, SEED + 9)));
      }
    }
    for (const near of this.ridges.near(x, z)) {
      const f = this.ridgeOf[near.line], t = 1 - Math.abs(near.gap) / f.half;
      if (t > 0) y += carried(this.ridges.lines[near.line], near.k, 2) * smoothstep(0, 1, t) ** (f.power ?? 1.3);
    }
    for (const near of this.scarps.near(x, z)) {
      const f = this.scarpOf[near.line], gap = -near.gap; // positive on the left of the line: the high side
      if (gap < -f.run / 2 || gap > f.back + f.run) continue;
      // It dies out towards its two ends: a step of land does not stop dead.
      const last = this.scarps.lines[near.line].length - 1, taper = smoothstep(0, 4, near.k) * smoothstep(last, last - 4, near.k);
      y += f.h * taper * smoothstep(-f.run / 2, f.run / 2, gap) * (1 - smoothstep(0.55 * f.back, f.back + f.run, gap));
    }
    for (const near of this.gullies.near(x, z)) {
      const f = this.gullyOf[near.line], half = carried(this.gullies.lines[near.line], near.k, 3) * (1 + 0.18 * fbm(x / 140, z / 140, 2, SEED + 11)), t = Math.abs(near.gap) / half;
      if (t < 1) dug = Math.max(dug, carried(this.gullies.lines[near.line], near.k, 2) * (1 - smoothstep(f.bed ?? 0.3, 1, t)));
    }
    return y - dug + sand;
  }

  /** m per m: how steep the land is there. */
  steep(x: number, z: number): number {
    const y = this.at(x, z);
    return Math.hypot(this.at(x + 2, z) - y, this.at(x, z + 2) - y) / 2;
  }

  /** How much of the town's own land there is at a place: 1 inside, 0 at its edge. */
  share(x: number, z: number, radius: number): number {
    return smoothstep(radius, radius - (this.site.blend ?? 300), Math.hypot(x - this.x, z - this.z));
  }
}
