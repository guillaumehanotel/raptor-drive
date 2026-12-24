import { CLIMATES, type Lane, minor, type Rail, type RoadAt, type Site, SPACING } from '../atlas';
import type { Landform } from '../biomes';
import { random } from '../noise';
import type { World } from '../worldgen';
import { type Climate, nightAt } from './climate';
import type { Context } from './types';

/** m around the truck, each way: the places in there are worked out in advance (network-atlas.ts). Looking further would hold an image back. */
export const KNOWN = 4500;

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

  /** The districts around. */
  private *districts(x: number, z: number, reach: number): Iterable<{ segments: unknown; sites: Site[] }> {
    const [i0, i1] = [x - reach, x + reach].map((v) => Math.floor(v / SPACING)), [j0, j1] = [z - reach, z + reach].map((v) => Math.floor((v + 512) / SPACING)), { strays } = this.atlas;
    for (let j = j0 - strays; j <= j1; j++) for (let i = i0; i <= i1 + strays; i++) yield this.atlas.district(i, j);
  }

  sites(x: number, z: number, reach: number, only?: (s: Site) => boolean): Site[] {
    const found: Site[] = [];
    for (const { sites } of this.districts(x, z, reach)) for (const s of sites) {
      if (Math.abs(s.x - x) < reach && Math.abs(s.z - z) < reach && (only ? only(s) : !minor(s)) && !found.includes(s)) found.push(s);
    }
    return found.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
  }

  /** The nearest road that goes on for long, within `reach` m. */
  lane(x: number, z: number, reach: number): RoadAt | null { return this.atlas.nearest(x, z, reach); }
  /** The same road, further on: `at` grows by `lane.stride` per metre. */
  follow(kind: RoadAt['kind'], index: number, at: number): Lane | null { return this.atlas.follow(kind, index, at); }
  railways(x: number, z: number, reach: number): Rail[] { return this.atlas.railways(x, z, reach); }
  /** Where roads cross a railway. */
  crossings(x: number, z: number, reach: number): Lane[] { return this.atlas.crossings(x, z, reach); }

  context(x: number, z: number, now: { hour: number; clock: number; wind: number; sand: number; rain: number; speed: number; zombies: boolean; truck: Context['truck'] }, onRoad = true): Context {
    const road = onRoad ? this.lane(x, z, 40) : null, [near] = this.sites(x, z, 420);
    return {
      climate: this.climate(x, z), form: this.form(x, z), steep: road ? 0 : this.steep(x, z), night: nightAt(now.hour),
      road: road && { kind: road.kind, index: road.index, at: road.at, dirt: road.lane.dirt, width: road.lane.width },
      near: near ? { ...near, away: Math.hypot(near.x - x, near.z - z) } : null, ...now,
    };
  }
}
