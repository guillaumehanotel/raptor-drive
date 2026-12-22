import { clamp, Filter, lerp, type Noise } from './math';
import type { Samples } from './samples';

export type Material = 'crate' | 'tree' | 'bush' | 'barrel' | 'jerrycan' | 'tire' | 'rock' | 'metal';

const LEVEL: Record<Material | 'glass', number> = { crate: 1.5, tree: 1.7, bush: 0.55, barrel: 1.6, jerrycan: 1.2, tire: 1.6, rock: 1.9, metal: 1.9, glass: 0.7 };
/** From this strength on, the bodywork also loses some glass. */
export const GLASS_FROM = 0.6;

/** One recorded blow. A light one is duller, quieter and stops sooner; none is played twice at the same pitch. */
export class Impact {
  private at: number;
  private readonly step: number;
  private readonly gain: number;
  private readonly keep: number;
  private envelope = 1;
  private readonly tone: Filter;

  constructor(rate: number, noise: Noise, private readonly take: Float32Array, kind: Material | 'glass', strength: number, readonly pan: number, delay = 0) {
    const s = clamp(strength, 0, 1);
    this.step = lerp(1.08, 0.95, s) * (1 + 0.07 * noise.next());
    this.at = -delay * rate * this.step;
    this.gain = s ** 0.95 * LEVEL[kind];
    this.keep = Math.exp(-lerp(9, 0, Math.min(1, s * 1.4)) / rate);
    this.tone = new Filter(rate, lerp(1600, 15000, s), 0.6);
  }

  get over(): boolean {
    return this.at >= this.take.length - 1;
  }

  next(): number {
    const { take } = this;
    this.at += this.step;
    if (this.at < 0 || this.over) return 0;
    const i = Math.floor(this.at);
    this.envelope *= this.keep;
    this.tone.run(lerp(take[i], take[i + 1], this.at - i) * this.envelope);
    return this.tone.low * this.gain;
  }
}

/** Hands out the takes of each sound, never the same one twice in a row. */
export class Takes {
  private readonly last = new Map<string, number>();
  samples: Samples = {};

  constructor(private readonly random: () => number) {}

  pick(kind: keyof Samples): Float32Array | undefined {
    const takes = this.samples[kind];
    if (!takes?.length) return undefined;
    const last = this.last.get(kind);
    let n = Math.floor(this.random() * (last === undefined ? takes.length : takes.length - 1));
    if (last !== undefined && n >= last) n++;
    if (n >= takes.length) n = 0;
    this.last.set(kind, n);
    return takes[n];
  }
}
