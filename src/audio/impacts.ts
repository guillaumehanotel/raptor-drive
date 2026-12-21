import { clamp, Filter, lerp, Noise } from './math';

export type Material = 'crate' | 'tree' | 'bush' | 'barrel' | 'jerrycan' | 'tire' | 'rock' | 'metal';

interface Recipe {
  /** What rings: [Hz, share, seconds to fade]. Never a neat series, real objects are not instruments. */
  modes: [number, number, number][];
  thump: [number, number, number]; // Hz it falls to, level, s
  click: number; // the very first contact
  /** Splinters, creases and pebbles: per second at first, s to calm down, Hz from, Hz to, level. */
  grains: [number, number, number, number, number];
  detune: number; // from one object to the next
  level: number;
}

const RECIPES: Record<Material, Recipe> = {
  crate: {
    modes: [[148, 1, 0.07], [231, 0.8, 0.06], [367, 0.85, 0.05], [522, 0.7, 0.045], [788, 0.6, 0.035], [1130, 0.5, 0.028], [1720, 0.4, 0.02], [2540, 0.3, 0.014]],
    thump: [78, 0.6, 0.05], click: 1.1, grains: [260, 0.1, 800, 3800, 1.5], detune: 0.16, level: 1,
  },
  tree: {
    modes: [[83, 1, 0.13], [157, 0.8, 0.1], [274, 0.7, 0.08], [431, 0.55, 0.06], [702, 0.4, 0.045], [1190, 0.25, 0.03]],
    thump: [52, 1.2, 0.11], click: 0.8, grains: [130, 0.17, 450, 2600, 1.7], detune: 0.12, level: 1,
  },
  bush: {
    modes: [], thump: [90, 0.12, 0.04], click: 0.05, grains: [650, 0.16, 2200, 7000, 0.6], detune: 0.1, level: 0.5,
  },
  barrel: {
    modes: [[91, 1, 0.34], [164, 0.9, 0.4], [227, 0.75, 0.36], [312, 0.8, 0.33], [405, 0.6, 0.3], [518, 0.6, 0.26], [643, 0.45, 0.22], [826, 0.42, 0.19], [1131, 0.35, 0.15], [1488, 0.28, 0.12], [2083, 0.2, 0.09], [2910, 0.14, 0.06]],
    thump: [64, 0.9, 0.09], click: 0.7, grains: [70, 0.07, 900, 3600, 0.7], detune: 0.09, level: 1,
  },
  jerrycan: {
    modes: [[287, 0.7, 0.12], [413, 1, 0.14], [661, 0.85, 0.13], [934, 0.7, 0.11], [1347, 0.6, 0.09], [1822, 0.45, 0.07], [2466, 0.35, 0.055], [3390, 0.2, 0.04]],
    thump: [130, 0.5, 0.04], click: 0.8, grains: [90, 0.05, 1500, 5000, 0.5], detune: 0.12, level: 0.8,
  },
  tire: {
    modes: [[71, 1.2, 0.1], [118, 0.9, 0.08], [193, 0.5, 0.05], [342, 0.2, 0.025]],
    thump: [58, 1.1, 0.1], click: 0.25, grains: [40, 0.05, 250, 900, 0.5], detune: 0.1, level: 0.9,
  },
  rock: {
    modes: [[176, 0.5, 0.04], [343, 0.55, 0.03], [617, 0.45, 0.022], [1080, 0.3, 0.015]],
    thump: [43, 1.6, 0.16], click: 1, grains: [230, 0.22, 350, 2200, 1.4], detune: 0.14, level: 1,
  },
  metal: { // the bodywork, folding
    modes: [[118, 1, 0.16], [187, 0.85, 0.17], [263, 0.8, 0.15], [352, 0.7, 0.14], [471, 0.65, 0.12], [613, 0.55, 0.1], [794, 0.5, 0.09], [1027, 0.42, 0.075], [1338, 0.35, 0.06], [1749, 0.28, 0.05], [2310, 0.2, 0.04], [3120, 0.14, 0.03]],
    thump: [50, 1.3, 0.13], click: 1, grains: [420, 0.18, 650, 4300, 1.25], detune: 0.1, level: 1,
  },
};
const GLASS = { from: 0.6, rate: 170, fade: 0.28, low: 4200, high: 9000, level: 0.5 }; // bits falling after a hard crash
const LOUD = 0.62;
const LONGEST = 2.2; // s

/** One blow. A short burst shakes resonators, so the ring starts like a struck object rather than an organ. */
export class Impact {
  age: number;
  private readonly a: Float64Array;
  private readonly b: Float64Array;
  private readonly gain: Float64Array;
  private readonly y1: Float64Array;
  private readonly y2: Float64Array;
  private readonly burstKeep: number;
  private readonly crack: Filter;
  private readonly bits: Filter;
  private burst = 1;
  private thump = 0;
  private grain = 0;
  private grainKeep = 0.99;
  private chip = 0;
  private readonly recipe: Recipe;
  private readonly force: number;
  private readonly glass: number;

  constructor(private readonly rate: number, private readonly noise: Noise, material: Material, strength: number, readonly pan: number, delay = 0) {
    const recipe = this.recipe = RECIPES[material];
    const n = recipe.modes.length;
    [this.a, this.b, this.gain, this.y1, this.y2] = [0, 1, 2, 3, 4].map(() => new Float64Array(n)) as [Float64Array, Float64Array, Float64Array, Float64Array, Float64Array];
    this.force = clamp(strength, 0, 1) ** 0.65;
    this.age = -Math.round(delay * rate);
    this.glass = material === 'metal' ? clamp((strength - GLASS.from) / (1 - GLASS.from), 0, 1) * GLASS.level : 0;
    // A hard blow is short, therefore bright; a push is dull.
    const contact = lerp(0.005, 0.0012, this.force);
    this.burstKeep = 1 - 1 / (contact * rate);
    const size = 1 + recipe.detune * noise.next();
    recipe.modes.forEach(([f, share, fade], k) => {
      const w = (2 * Math.PI * f * size * (1 + 0.02 * noise.next())) / rate, keep = Math.exp(-1 / (fade * (0.8 + 0.5 * this.force) * rate));
      this.a[k] = 2 * keep * Math.cos(w);
      this.b[k] = keep * keep;
      // Never struck twice at the same place: some notes come out, others hide.
      this.gain[k] = share * (0.35 + 0.65 * noise.unit()) * Math.sin(w) * 0.62 / Math.sqrt(contact * rate);
    });
    this.crack = new Filter(rate, 1500, 1.4);
    this.bits = new Filter(rate, 6000, 3);
  }

  get over(): boolean {
    return this.age > LONGEST * this.rate;
  }

  next(): number {
    if (++this.age <= 0) return 0;
    const { rate, noise, recipe, force, a, b, y1, y2, gain } = this;
    const t = this.age / rate;
    const [low, deep, fall] = recipe.thump;
    const [often, calm, from, to, sharp] = recipe.grains;

    // The harder, the longer things keep breaking.
    const lasting = calm * (0.6 + 0.9 * force);
    if (t < 8 * lasting && noise.unit() < (often * (0.3 + 0.7 * force) * Math.exp(-t / lasting)) / rate) {
      this.grain = (0.3 + 0.9 * noise.unit() ** 2) * (0.35 + 0.65 * Math.exp(-t / lasting));
      this.grainKeep = 1 - 1 / ((0.0015 + 0.006 * noise.unit()) * rate);
      this.crack.set(from * (to / from) ** noise.unit(), 1.4);
    }
    this.grain *= this.grainKeep;
    const crackle = this.grain * noise.next();
    this.crack.run(crackle);

    this.burst *= this.burstKeep;
    const hit = this.burst * noise.next();
    const shake = hit + crackle * 0.3;
    let ring = 0;
    for (let k = 0; k < gain.length; k++) {
      const y = a[k] * y1[k] - b[k] * y2[k] + shake * gain[k];
      y2[k] = y1[k];
      y1[k] = y;
      ring += y;
    }

    // The weight behind it: a low note that drops as it dies.
    this.thump = (this.thump + (low * (1 + 1.6 * Math.exp(-t / 0.018))) / rate) % 1;
    const weight = Math.sin(this.thump * 2 * Math.PI) * deep * Math.exp(-t / (fall * (0.7 + 0.6 * force))) * Math.min(1, t / 0.0015);

    let shards = 0;
    if (this.glass && t > 0.03) {
      if (noise.unit() < (GLASS.rate * Math.exp(-(t - 0.03) / GLASS.fade)) / rate) {
        this.chip = 0.3 + 0.7 * noise.unit();
        this.bits.set(lerp(GLASS.low, GLASS.high, noise.unit()), 9);
      }
      this.chip *= 1 - 260 / rate;
      this.bits.run(this.chip * noise.next());
      shards = this.bits.band * this.glass * 1.6;
    }
    const all = ring * 1.5 + weight * force + hit * recipe.click * 0.9 + this.crack.band * sharp * 2.5 * (0.4 + 0.6 * force) + shards;
    return Math.tanh(all * (0.8 + 0.8 * force)) * recipe.level * force * LOUD;
  }
}
