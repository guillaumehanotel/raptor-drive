import { fbm, lerp, perlin, smoothstep } from '../noise';
import { type Box, Grid, Lines, bend, boxOf, carried, clamp, lengths, outlineField, round } from './geometry';
import { DESERTS, type Basin, type Canyon, type Mesa, type Place, type Region, type Road, type RoadKind, type WorldSpec } from './spec';

/**
 * THE LAND OF THE DRAWN WORLD: its height and what it is made of, anywhere, straight from the sheet. Nothing is baked: move a
 * point of the sheet, build again (a second or so), and the map and the visit follow.
 *
 * In order: the broad heights, the tables of rock, the old sea and the lakes, the crests, the canyons, the lone rocks, the
 * dunes, the roughness of open ground, the flats of the places, what the towns lay (patches), then the roads, cut and filled.
 */

/** What one point of the land is. */
export interface Sample { y: number; rock: number; salt: number; gravel: number; heat: number; asphalt: number; dirt: number }
const sampleOf = (): Sample => ({ y: 0, rock: 0, salt: 0, gravel: 0.25, heat: 0.4, asphalt: 0, dirt: 0 });

/** A town lays its own ground over the land, inside a circle. */
export interface Patch { x: number; z: number; r: number; lay(x: number, z: number, s: Sample): void; /** The height of the ground the town built there; NaN where it built none. */ held?(x: number, z: number): number }

/** m from the middle of a road to its edge, and the steepest it climbs. */
export const ROADS: Record<RoadKind, { half: number; grade: number; smooth: number; rank: number; paved: boolean }> = {
  main: { half: 6.2, grade: 0.07, smooth: 150, rank: 0, paved: true },
  road: { half: 4.6, grade: 0.095, smooth: 100, rank: 1, paved: true },
  rail: { half: 2.2, grade: 0.03, smooth: 220, rank: 2, paved: false },
  track: { half: 3.2, grade: 0.15, smooth: 50, rank: 3, paved: false },
  trail: { half: 1.1, grade: 0.34, smooth: 14, rank: 4, paved: false },
};

/** A road as it lies: every 10 m or so, where it is, how high, and whether it is in the air (1), underground (2) or on the ground (0). */
export interface BuiltRoad { spec: Road; line: number[][]; at: Float64Array; length: number; half: number; /** m it could not be kept under its steepest grade. */ strain: number }

const WALL = 8; // m over which a wall of rock stands
const smin = (a: number, b: number, k: number): number => { const h = clamp(0.5 + (0.5 * (b - a)) / k); return lerp(b, a, h) - k * h * (1 - h); };

/** Share of a table's rise, `d` metres inside its edge: rubble, then the wall, then the flat top. */
function rim(d: number, wall: number, talus: number): number {
  if (d >= 0) return 1;
  if (d > -WALL) return 1 - wall + wall * smoothstep(-WALL, 0, d);
  if (d > -WALL - talus) return (1 - wall) * ((d + WALL + talus) / talus) ** 1.6;
  return 0;
}

export class World {
  readonly box: Box;
  readonly roads: BuiltRoad[] = [];
  private readonly base: Grid;
  private readonly plateaus: { field: Grid; rise: number; wall: number; talus: number; jag: number; k: number; reach: number }[] = [];
  private readonly basins: { field: Grid; spec: Basin; shore: number }[] = [];
  private readonly ridges = new Lines(192);
  private readonly ridgeHalf: number[] = [];
  private readonly canyons = new Lines(256);
  private readonly canyonSpecs: Canyon[] = [];
  private readonly mesas: (Mesa & { reach: number; cos: number; sin: number; k: number })[] = [];
  private flats: Place[] = [];
  private flatY: number[] = [];
  private readonly roadLines = new Lines(64);
  private readonly biomes: Float32Array; private readonly bn: number; private readonly bcell = 150;
  private readonly regionFields: { region: Region; field: Grid }[] = [];
  private readonly one = sampleOf();
  private lastX = NaN; private lastZ = NaN;

  constructor(readonly spec: WorldSpec, readonly patches: Patch[] = []) {
    const { width, height } = spec.size, { relief } = spec, seed = spec.seed;
    const box = this.box = { x0: -width / 2, z0: -height / 2, x1: width / 2, z1: height / 2 };
    // The broad heights: each point pulls the land to its own, the closer the stronger.
    const levels = relief.levels.length ? relief.levels : [[0, 0, 100] as [number, number, number]];
    this.base = new Grid(box, 150, (x, z) => {
      let sum = 0, total = 0;
      for (const [px, pz, y, reach = 2500] of levels) { const w = 1 / (1 + ((x - px) ** 2 + (z - pz) ** 2) / (reach * reach)) ** 2; sum += w * y; total += w; }
      return sum / total;
    });
    relief.plateaus.forEach((p, k) => {
      const tall = Math.abs(p.rise), wall = p.wall ?? 0.72, talus = p.talus ?? Math.max(20, 1.5 * tall * (1 - wall)), jag = p.jag ?? 0, reach = WALL + talus + 1.4 * jag + 80;
      this.plateaus.push({ field: outlineField(round(p.points, 220), box, 40, reach), rise: p.rise, wall, talus, jag, k: k * 17.3, reach });
    });
    for (const b of relief.basins) this.basins.push({ field: outlineField(round(b.points, 180), box, 40, Math.max(200, (b.shore ?? 600) + 80)), spec: b, shore: b.shore ?? 600 });
    for (const r of relief.ridges) { this.ridges.add(bend(r.points, 60), r.half); this.ridgeHalf.push(r.half); }
    for (const c of relief.canyons) { this.canyons.add(bend(c.points, 36), 640); this.canyonSpecs.push(c); }
    relief.mesas.forEach((m, k) => this.mesas.push({ ...m, reach: m.r * (m.long ?? 1) * 1.3 + (m.talus ?? 0.8 * m.h), cos: Math.cos(m.turn ?? 0), sin: Math.sin(m.turn ?? 0), k: k * 9.7 }));
    // Which desert, everywhere: the regions melt into one another over a few hundred metres.
    for (const region of spec.regions) this.regionFields.push({ region, field: outlineField(region.points, box, 120, 700) });
    const bn = this.bn = Math.ceil(width / this.bcell) + 1, bz = Math.ceil(height / this.bcell) + 1, shares = this.biomes = new Float32Array(bn * bz * 6);
    for (let j = 0; j < bz; j++) for (let i = 0; i < bn; i++) {
      const x = box.x0 + i * this.bcell, z = box.z0 + j * this.bcell, o = (j * bn + i) * 6;
      let total = 0;
      for (const { region, field } of this.regionFields) { const w = smoothstep(-420, 420, field.at(x, z) + 260 * fbm(x / 1900, z / 1900, 2, seed + 31)); shares[o + DESERTS.indexOf(region.desert)] += w; total += w; }
      if (total < 1e-3) { shares[o + 1] = 1; total = 1; }
      for (let n = 0; n < 6; n++) shares[o + n] /= total;
    }
    // Where a place stands, before the ground is flattened for it.
    const flats = spec.places.filter((p) => p.flat), s = sampleOf();
    this.flatY = flats.map((p) => { if (p.y !== undefined) return p.y; this.ground(p.x, p.z, s); return s.y; });
    this.flats = flats;
    this.lay();
  }

  /** The roads, the wider first: the smaller ones end on them, at their height. */
  private lay(): void {
    const order = [...this.spec.roads].sort((a, b) => ROADS[a.kind].rank - ROADS[b.kind].rank), s = sampleOf();
    for (const road of order) {
      const how = ROADS[road.kind], line = bend(road.points, 10).map(([x, z]) => [x, z, 0, 0, 0]), at = lengths(line), n = line.length;
      const pin = new Float64Array(n).fill(NaN), closest = (x: number, z: number) => { let best = 0, d = Infinity; for (let i = 0; i < n; i++) { const e = (line[i][0] - x) ** 2 + (line[i][1] - z) ** 2; if (e < d) { d = e; best = i; } } return [best, Math.sqrt(d)]; };
      for (const span of road.spans ?? []) {
        const [a] = closest(...span.from), [b] = closest(...span.to), air = span.kind === 'tunnel' ? 2 : span.kind === 'causeway' ? 0 : 1;
        for (let i = Math.min(a, b); i <= Math.max(a, b); i++) line[i][3] = air || 3; // 3: a causeway, on the ground but as straight as a bridge
      }
      for (let i = 0; i < n; i++) { this.ground(line[i][0], line[i][1], s); line[i][2] = s.y; }
      // Straight over what it spans.
      const straighten = (y: { [k: number]: number }) => {
        for (let i = 0; i < n;) {
          if (!line[i][3]) { i++; continue; }
          let j = i; while (j + 1 < n && line[j + 1][3]) j++;
          const a = Math.max(0, i - 1), b = Math.min(n - 1, j + 1);
          for (let k = i; k <= j; k++) y[k] = lerp(y[a], y[b], (at[k] - at[a]) / (at[b] - at[a] || 1));
          i = j + 1;
        }
      };
      for (const [x, z, y] of road.level ?? []) { const [i, d] = closest(x, z); if (d < 400) pin[i] = y; }
      for (const other of this.roads) {
        for (const end of [0, n - 1]) { const near = nearestOn(other, line[end][0], line[end][1]); if (near.gap < 24) pin[end] = near.y; }
        for (const end of [other.line[0], other.line[other.line.length - 1]]) { const [i, d] = closest(end[0], end[1]); if (d < 24 && Number.isNaN(pin[i])) pin[i] = end[2]; }
      }
      // A street of a town lies on what the town built: its walls hold the ground, the road only follows.
      if (road.held) for (let i = 0; i < n; i++) for (const patch of this.patches) { if (!patch.held || (line[i][0] - patch.x) ** 2 + (line[i][1] - patch.z) ** 2 >= patch.r * patch.r) continue; const built = patch.held(line[i][0], line[i][1]); if (!Number.isNaN(built)) { pin[i] = built; line[i][4] = 1; } }
      // Smooth, then never steeper than it may be: both ways, a few times, the pinned heights staying.
      const y = Float64Array.from(line, (p) => p[2]);
      straighten(y);
      const wide = Math.max(1, Math.round(how.smooth / 10 / 2));
      for (let pass = 0; pass < 2; pass++) { const before = y.slice(); for (let i = 0; i < n; i++) { if (line[i][3]) continue; let sum = 0, count = 0; for (let k = Math.max(0, i - wide); k <= Math.min(n - 1, i + wide); k++) { sum += before[k]; count++; } y[i] = sum / count; } }
      for (let i = 0; i < n; i++) if (!Number.isNaN(pin[i])) y[i] = pin[i];
      // A pinned height is reached over a long ramp, not a step.
      for (let pass = 0; pass < 40; pass++) {
        for (let i = 1; i < n; i++) if (Number.isNaN(pin[i])) { const most = how.grade * (at[i] - at[i - 1]); y[i] = clamp(y[i], y[i - 1] - most, y[i - 1] + most); }
        for (let i = n - 2; i >= 0; i--) if (Number.isNaN(pin[i])) { const most = how.grade * (at[i + 1] - at[i]); y[i] = clamp(y[i], y[i + 1] - most, y[i + 1] + most); }
      }
      straighten(y);
      let strain = 0;
      for (let i = 1; i < n; i++) strain = Math.max(strain, Math.abs(y[i] - y[i - 1]) / (at[i] - at[i - 1] || 1) - how.grade);
      for (let i = 0; i < n; i++) line[i][2] = y[i];
      this.roads.push({ spec: road, line, at, length: at[n - 1], half: how.half, strain: Math.max(0, strain) });
      this.roadLines.add(line, how.half + 70);
    }
    this.lastX = NaN;
  }

  /** The land without its roads: what a road is laid on. */
  ground(x: number, z: number, s: Sample): void {
    const { seed, relief } = this.spec;
    let y = this.base.at(x, z), rock = 0, salt = 0, gravel = 0.25, heat = 0.4, flat = 0;
    for (const p of this.plateaus) {
      let d = p.field.at(x, z);
      if (d <= -p.reach + 1) continue;
      if (p.jag && d < p.reach - 1) d += p.jag * (fbm(x / 1100 + p.k, z / 1100, 3, seed) + 0.28 * fbm(x / 190, z / 190 + p.k, 2, seed + 7));
      const share = rim(d, p.wall, p.talus);
      y += p.rise * share;
      if (d < 0 && d > -WALL - p.talus) { const steep = d > -WALL ? 1 : 0.35 * (1 + (d + WALL) / p.talus); rock = Math.max(rock, steep); gravel = Math.max(gravel, 0.7 * (1 - steep)); }
    }
    let sea: Basin | null = null;
    for (const b of this.basins) {
      const d = b.field.at(x, z) + 30 * fbm(x / 520, z / 520, 2, seed + 13);
      if (d < -60) continue;
      const { level, floor } = b.spec, u = clamp(d / b.shore), target = level - (level - floor) * u ** 0.85, m = smoothstep(-55, 12, d);
      y = lerp(y, target, m);
      if (m > 0.5) sea = b.spec;
      const dry = smoothstep(0.1, 0.55, u) * (b.spec.salt ?? 1);
      salt = Math.max(salt, dry); flat = Math.max(flat, m * smoothstep(0.05, 0.4, u)); gravel = lerp(gravel, 0.5, m * (1 - dry)); rock *= 1 - m;
    }
    for (const near of this.ridges.near(x, z)) {
      const line = this.ridges.lines[near.line], t = Math.abs(near.gap) / this.ridgeHalf[near.line], tall = carried(line, near.k, 2) * (0.78 + 0.44 * fbm(x / 340, z / 340, 3, seed + 17));
      y += tall * (1 - t) ** 1.7;
      rock = Math.max(rock, smoothstep(0.75, 0.2, t) * 0.8);
    }
    for (const near of this.canyons.near(x, z)) {
      const c = this.canyonSpecs[near.line], line = this.canyons.lines[near.line], floor = carried(line, near.k, 2), half = carried(line, near.k, 3) * (1 + 0.2 * fbm(x / 300, z / 300, 2, seed + 23)), gap = Math.abs(near.gap);
      const sheer = c.sheer ?? 1, t = (gap - half) * (1 + 0.16 * fbm(x / 90, z / 90, 2, seed + 29));
      let cut: number, wall = 0;
      if (t <= 0) cut = floor - 2.5 * smoothstep(0.55, 0.15, gap / half);
      else {
        const s1 = lerp(0.85, 2.7, sheer), s2 = lerp(0.6, 0.13, sheer), s3 = lerp(0.85, 2.4, sheer), a = 15, ledge = 38;
        cut = floor + (t < a ? s1 * t : t < a + ledge ? s1 * a + s2 * (t - a) : s1 * a + s2 * ledge + s3 * (t - a - ledge));
        wall = t < a || t > a + ledge ? 1 : 0.2;
      }
      if (cut < y + 6) { const before = y; y = smin(y, cut, 6); if (y < before - 0.5) { rock = Math.max(rock * 0.5, wall * sheer); gravel = Math.max(gravel, t <= 0 ? 0.8 : 0.5 * (1 - wall)); flat = Math.max(flat, t <= 0 ? 0.6 : 0); } }
    }
    for (const m of this.mesas) {
      const dx = x - m.x, dz = z - m.z;
      if (Math.abs(dx) > m.reach || Math.abs(dz) > m.reach) continue;
      const u = (dx * m.cos + dz * m.sin) / (m.long ?? 1), v = -dx * m.sin + dz * m.cos, edge = m.r * (1 + 0.2 * fbm(x / (0.55 * m.r) + m.k, z / (0.55 * m.r), 3, seed + 37) - (m.cut ?? 0) * smoothstep(0.2, 0.9, fbm(x / (0.3 * m.r), z / (0.3 * m.r) + m.k, 2, seed + 41)));
      const d = edge - Math.hypot(u, v), talus = m.talus ?? 0.8 * m.h, tiers = m.tiers ?? 1;
      if (d < -WALL - talus) continue;
      const lower = tiers > 1 ? 0.55 : 1, bench = 0.16 * m.r;
      y += m.h * (lower * rim(d, 0.74, talus) + (tiers > 1 ? (1 - lower) * rim(d - bench, 1, 1) : 0));
      if ((d > -WALL && d < 0) || (tiers > 1 && d > bench - WALL && d < bench)) rock = 1; else if (d <= -WALL) { rock = Math.max(rock, 0.3); gravel = Math.max(gravel, 0.6); } else rock = Math.max(rock, 0.35);
    }
    for (const f of relief.dunes) {
      const d = Math.hypot(x - f.x, z - f.z);
      if (d > f.r) continue;
      const mask = smoothstep(f.r, 0.55 * f.r, d + 0.18 * f.r * fbm(x / 800, z / 800, 2, seed + 43)) * (1 - flat), lane = f.lane ?? 150, wind = f.wind ?? 0.6, c = Math.cos(wind), w = Math.sin(wind);
      const u = (x * c + z * w) / lane, v = (-x * w + z * c) / (3.4 * lane), crest = 1 - Math.abs(perlin(u + 0.7 * perlin(0.3 * u, 0.3 * v, seed + 47), v, seed + 53));
      y += f.rise * mask * (0.72 * crest * crest + 0.3 * (0.5 + 0.5 * fbm(x / (5 * lane), z / (5 * lane), 2, seed + 59)));
      gravel *= 1 - mask; heat = lerp(heat, 0.75, mask); rock *= 1 - mask;
    }
    const region = this.regionAt(x, z), rough = (region?.rough ?? relief.rough) * (1 - flat) * (1 - 0.6 * rock);
    if (rough > 0.05) y += rough * (fbm(x / 520, z / 520, 4, seed + 3) + 0.28 * fbm(x / 64, z / 64, 2, seed + 5));
    // The water left its lines: benches at the same heights all round the old sea, on its islands too.
    if (sea?.terraces) for (const line of sea.terraces) { const over = y - line; if (Math.abs(over) < 5) { y = line + (over * over * over) / 25; flat = Math.max(flat, 0.5); break; } }
    for (let k = 0; k < this.flats.length; k++) {
      const p = this.flats[k], d = Math.hypot(x - p.x, z - p.z), r = p.flat!;
      if (d < r) y = lerp(y, this.flatY[k], smoothstep(r, 0.6 * r, d));
    }
    s.y = y; s.rock = rock; s.salt = salt; s.gravel = gravel; s.heat = heat; s.asphalt = 0; s.dirt = 0;
    for (const patch of this.patches) if ((x - patch.x) ** 2 + (z - patch.z) ** 2 < patch.r * patch.r) patch.lay(x, z, s);
  }

  /** Everything about one point. The answer is reused: read it at once. */
  sample(x: number, z: number): Sample {
    const s = this.one;
    if (x === this.lastX && z === this.lastZ) return s;
    this.lastX = x; this.lastZ = z;
    this.ground(x, z, s);
    for (const near of this.roadLines.near(x, z)) {
      const road = this.roads[near.line], air = carried(road.line, near.k, 3);
      if (air > 0.5 && air < 2.5) { if (air > 1.5 && Math.abs(near.gap) < road.half + 2.5) { s.y = carried(road.line, near.k, 2); s.asphalt = ROADS[road.spec.kind].paved ? 1 : 0; } continue; }
      const level = carried(road.line, near.k, 2), gap = Math.abs(near.gap), bank = carried(road.line, near.k, 4) > 0.5 ? 2 : clamp(1.5 * Math.abs(level - s.y), 7, 68), t = smoothstep(road.half + 1.2, road.half + 1.2 + bank, gap);
      s.y = lerp(level, s.y, t);
      if (gap < road.half) { if (ROADS[road.spec.kind].paved) s.asphalt = 1; else s.dirt = road.spec.kind === 'trail' ? 0.5 : 1; s.rock *= 0.2; }
    }
    return s;
  }

  height = (x: number, z: number): number => this.sample(x, z).y;
  surface = (x: number, z: number): Sample => this.sample(x, z);

  /** Shares of the six deserts at a place, in the order of BIOMES. */
  biomesAt = (x: number, z: number): Float32Array => {
    const { box, bcell, bn, biomes } = this, u = clamp((x - box.x0) / bcell, 0, bn - 1.001), v = clamp((z - box.z0) / bcell, 0, (biomes.length / 6 / bn) - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = (j * bn + i) * 6, out = new Float32Array(6);
    for (let n = 0; n < 6; n++) out[n] = (biomes[o + n] * (1 - a) + biomes[o + 6 + n] * a) * (1 - b) + (biomes[o + bn * 6 + n] * (1 - a) + biomes[o + bn * 6 + 6 + n] * a) * b;
    return out;
  };

  regionAt(x: number, z: number): Region | null {
    let best: Region | null = null, most = 0;
    for (const { region, field } of this.regionFields) { const d = field.at(x, z); if (d > most) { most = d; best = region; } }
    return best;
  }

  /** Where a road is the closest to a place: which, how far along, how far away, how high. */
  roadNear(x: number, z: number, reach = 400): { road: BuiltRoad; at: number; gap: number; y: number } | null {
    let best: { road: BuiltRoad; at: number; gap: number; y: number } | null = null;
    for (const road of this.roads) { const near = nearestOn(road, x, z); if (near.gap < reach && (!best || near.gap < best.gap)) best = { road, ...near }; }
    return best;
  }
}

/** The closest place of a road: m along it, m away, its height there. */
export function nearestOn(road: BuiltRoad, x: number, z: number): { at: number; gap: number; y: number } {
  const { line, at } = road;
  let best = Infinity, where = 0, y = 0;
  for (let k = 0; k + 1 < line.length; k++) {
    const ax = line[k][0], az = line[k][1], bx = line[k + 1][0] - ax, bz = line[k + 1][1] - az, t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1)), d = (x - ax - t * bx) ** 2 + (z - az - t * bz) ** 2;
    if (d < best) { best = d; where = lerp(at[k], at[k + 1], t); y = lerp(line[k][2], line[k + 1][2], t); }
  }
  return { at: where, gap: Math.sqrt(best), y };
}

/** Boxes of what the sheet holds, for the tools that frame it. */
export const frameOf = (spec: WorldSpec): Box => boxOf([[-spec.size.width / 2, -spec.size.height / 2], [spec.size.width / 2, spec.size.height / 2]]);
