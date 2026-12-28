import type { BiomeMap, Weights } from '../biome-map';
import { fbm, random, smoothstep } from '../noise';
import type { Border } from './border';
import { DESERTS, type RealmConfig } from './config';

const MARGIN = 900; // m, the passage from a desert to the next, as in the endless world
const BEND = { size: 6000, most: 1300 };
const COUNT = DESERTS.length;
interface Middle { x: number; z: number; pull: number }

/**
 * Exactly one patch of each desert, of the size asked for. The endless world scatters its deserts every 18 km: a realm
 * of 36 km would hold three or four of them, in any proportion.
 */
export class RealmBiomes implements BiomeMap {
  readonly middles: Middle[];
  private readonly found = new Float64Array(COUNT);

  constructor(private readonly config: RealmConfig, border: Border) {
    this.middles = this.lay();
    this.level(border);
  }

  weights(x: number, z: number): Weights {
    const { found, middles } = this, s = this.config.seed * 1000 + 9200;
    const bx = x + BEND.most * 1.8 * fbm(x / BEND.size, z / BEND.size, 3, s), bz = z + BEND.most * 1.8 * fbm(x / BEND.size, z / BEND.size, 3, s + 10);
    let nearest = Infinity, total = 0;
    for (let n = 0; n < COUNT; n++) nearest = Math.min(nearest, found[n] = Math.hypot(middles[n].x - bx, middles[n].z - bz) - middles[n].pull);
    for (let n = 0; n < COUNT; n++) total += found[n] = smoothstep(MARGIN, 0, found[n] - nearest);
    for (let n = 0; n < COUNT; n++) found[n] /= total;
    return found;
  }

  dominant(x: number, z: number): number {
    const weights = this.weights(x, z);
    let best = 0;
    for (let n = 1; n < COUNT; n++) if (weights[n] > weights[best]) best = n;
    return best;
  }

  /** Where each desert stands, whatever its size. */
  private lay(): Middle[] {
    const { config } = this, dice = (n: number) => random(n, 1, config.seed + 9300), deck = DESERTS.map((_, n) => n), [w, h] = [config.width, config.height];
    for (let n = COUNT - 1; n > 0; n--) { const k = Math.floor(dice(n) * (n + 1)); [deck[n], deck[k]] = [deck[k], deck[n]]; }
    // In a crown, the land of La Corolle is the middle one.
    if (config.layout === 'crown') { const home = DESERTS.indexOf('mojave'), at = deck.indexOf(home); [deck[0], deck[at]] = [home, deck[0]]; }
    const middles: Middle[] = [];
    deck.forEach((desert, n) => {
      const jolt = (k: number) => (dice(20 + n * 2 + k) - 0.5) * 0.12;
      let u: number, v: number;
      if (config.layout === 'crown') {
        const angle = dice(9) * Math.PI * 2 + (n - 1) / 5 * Math.PI * 2;
        [u, v] = n ? [0.35 * Math.sin(angle), 0.35 * Math.cos(angle)] : [0, 0];
      } else {
        // The longest side holds three of them, and one row out of two is shifted.
        const a = (n % 3 - 1) / 3 + (n < 3 ? 0.05 : -0.05), b = n < 3 ? -0.25 : 0.25;
        [u, v] = w >= h ? [a, b] : [b, a];
      }
      middles[desert] = { x: (u + jolt(0)) * w, z: (v + jolt(1)) * h, pull: 0 };
    });
    return middles;
  }

  /** Pushes the borders between deserts until each has its share of the ground inside the limits. */
  private level(border: Border): void {
    const { config, middles } = this, sum = DESERTS.reduce((all, d) => all + config.shares[d], 0), side = 34, spots: [number, number][] = [];
    for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) {
      const x = ((i + 0.5) / side - 0.5) * config.width, z = ((j + 0.5) / side - 0.5) * config.height;
      if (border.distance(x, z) > 0) spots.push([x, z]);
    }
    const size = Math.sqrt(config.width * config.height);
    for (let step = 0; step < 60; step++) {
      const got = new Float64Array(COUNT);
      for (const [x, z] of spots) got[this.dominant(x, z)] += 1 / spots.length;
      let worst = 0;
      DESERTS.forEach((d, n) => {
        const off = config.shares[d] / sum - got[n];
        worst = Math.max(worst, Math.abs(off));
        middles[n].pull += off * size * (step < 30 ? 0.7 : 0.35);
      });
      if (worst < 0.006) break;
    }
  }
}
