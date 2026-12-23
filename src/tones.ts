import type { Weights } from './biome-map';
import { BIOMES, type Palette } from './biomes';
import { lerp } from './noise';

// Colors of the grounds. No three.js here, the thread that computes the ground reads it too.
export const TONES = ['sand', 'warmSand', 'gravel', 'salt', 'rock', 'warmRock'] as const satisfies readonly (keyof Palette)[];
export type Tone = (typeof TONES)[number];
const MEANS = BIOMES.map(({ palette }) => Object.fromEntries(TONES.map((name) => [name, palette[name][0].map((dark, i) => (dark + palette[name][1][i]) / 2)])) as Record<Tone, number[]>);

/** Average color of a ground, linear RGB, from the weights of the world generator and the shares of the deserts. */
export function groundColor(rock: number, salt: number, gravel: number, heat: number, biomes: Weights): number[] {
  const color = [0, 0, 0];
  for (let n = 0; n < MEANS.length; n++) {
    if (!biomes[n]) continue;
    const mean = MEANS[n];
    for (let i = 0; i < 3; i++) {
      const loose = lerp(lerp(lerp(mean.sand[i], mean.warmSand[i], heat), mean.gravel[i], gravel), mean.salt[i], salt);
      color[i] += biomes[n] * lerp(loose, lerp(mean.rock[i], mean.warmRock[i], heat), rock);
    }
  }
  return color;
}
