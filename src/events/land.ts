import { CLIMATES, type Lane, minor, type Site, SPACING } from '../atlas';
import type { Landform } from '../biomes';
import { random } from '../noise';
import type { World } from '../worldgen';
import { type Climate, nightAt } from './climate';
import type { Context } from './types';

/** What the choice of an event needs to know of the desert. Computed from the seed alone: no picture, no physics. */
export class Land {
  constructor(readonly generator: World) {}

  get atlas() { return this.generator.atlas; }
  get seed(): number { return this.generator.seed; }
  climate(x: number, z: number): Climate { return CLIMATES[this.generator.climateAt(x, z)]; }
  roll(a: number, b: number, n: number): number { return random(a * 31 + n, b, this.seed * 1000 + 40000 + n); }
  height(x: number, z: number): number { return this.generator.place(x, z).height; }
  form(x: number, z: number): Landform { return this.generator.region(x, z).kind.form; }
  /** Slope over a few metres, 1 = 45°. */
  steep(x: number, z: number, d = 8): number {
    return Math.hypot(this.height(x + d, z) - this.height(x - d, z), this.height(x, z + d) - this.height(x, z - d)) / (2 * d);
  }

  /** The districts around, those the ground has already asked for. */
  private *districts(x: number, z: number, reach: number): Iterable<{ segments: unknown; sites: Site[] }> {
    const [i0, i1] = [x - reach, x + reach].map((v) => Math.floor(v / SPACING)), [j0, j1] = [z - reach, z + reach].map((v) => Math.floor((v + 512) / SPACING));
    for (let j = j0 - 1; j <= j1; j++) for (let i = i0; i <= i1 + 1; i++) yield this.atlas.district(i, j);
  }

  sites(x: number, z: number, reach: number, only?: (s: Site) => boolean): Site[] {
    const found: Site[] = [];
    for (const { sites } of this.districts(x, z, reach)) for (const s of sites) {
      if (Math.abs(s.x - x) < reach && Math.abs(s.z - z) < reach && (only ? only(s) : !minor(s)) && !found.includes(s)) found.push(s);
    }
    return found.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
  }

  /** The nearest road that goes on for long, within `reach` m. */
  lane(x: number, z: number, reach: number): { lane: Lane; kind: 'main' | 'side'; index: number; at: number } | null {
    let best: { lane: Lane; kind: 'main' | 'side'; index: number; at: number } | null = null, least = reach;
    for (let i = Math.floor(x / SPACING); i <= Math.floor(x / SPACING) + 1; i++) {
      const lane = this.atlas.main(i, z), away = Math.abs(lane.x - x);
      if (away < least) { least = away; best = { lane, kind: 'main', index: i, at: z }; }
    }
    const row = Math.floor((z + 512) / SPACING);
    for (let j = row; j <= row + 1; j++) {
      const lane = this.atlas.side(j, x);
      if (lane && Math.abs(lane.z - z) < least) { least = Math.abs(lane.z - z); best = { lane, kind: 'side', index: j, at: x }; }
    }
    return best;
  }

  follow(kind: 'main' | 'side', index: number, at: number): Lane | null {
    return kind === 'main' ? this.atlas.main(index, at) : this.atlas.side(index, at);
  }

  /** Rows with a railway within `reach` m of here. */
  railways(x: number, z: number, reach: number): { row: number; lane: Lane }[] {
    const found: { row: number; lane: Lane }[] = [], row = Math.floor((z + 512) / SPACING);
    for (let j = row - 1; j <= row + 1; j++) {
      const lane = this.atlas.rails(j, x);
      if (lane && Math.abs(lane.z - z) < reach) found.push({ row: j, lane });
    }
    return found;
  }

  /** Where main roads cross a railway. */
  crossings(x: number, z: number, reach: number): Lane[] {
    const found: Lane[] = [];
    for (const { row, lane } of this.railways(x, z, reach)) {
      const at = lane.crossing.x!, i = Math.round(at / SPACING);
      if (Math.abs(at - x) > reach) continue;
      const line = this.atlas.rails(row, at);
      for (const k of [i - 1, i, i + 1]) {
        const road = line && this.atlas.main(k, line.z);
        if (road && Math.abs(road.x - at) < 30) found.push({ ...road, y: line.y });
      }
    }
    return found;
  }

  context(x: number, z: number, now: { hour: number; clock: number; wind: number; sand: number; rain: number; speed: number; zombies: boolean; truck: Context['truck'] }, onRoad = true): Context {
    const road = onRoad ? this.lane(x, z, 40) : null, [near] = this.sites(x, z, 420);
    return {
      climate: this.climate(x, z), form: this.form(x, z), steep: road ? 0 : this.steep(x, z), night: nightAt(now.hour),
      road: road && { kind: road.kind, index: road.index, at: road.at, dirt: road.lane.dirt, width: road.lane.width },
      near: near ? { ...near, away: Math.hypot(near.x - x, near.z - z) } : null, ...now,
    };
  }
}
