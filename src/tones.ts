import type { Weights } from './biome-map';
import { BIOMES, type Palette } from './biomes';
import { lerp } from './noise';

// Colors of the grounds. No three.js here, the thread that computes the ground reads it too.
export const TONES = ['sand', 'warmSand', 'gravel', 'salt', 'rock', 'warmRock'] as const satisfies readonly (keyof Palette)[];
export type Tone = (typeof TONES)[number];
const MEANS = BIOMES.map(({ palette }) => Object.fromEntries(TONES.map((name) => [name, palette[name][0].map((dark, i) => (dark + palette[name][1][i]) / 2)])) as Record<Tone, number[]>);

// Colours carried by the feet of props in shared worlds. Keep their arithmetic, including rounding.
const legacy = MEANS.map(mean => ({ ...mean }));
function old(index: number, tone: Tone, dark: number[], light: number[]): void {
  legacy[index][tone] = dark.map((v, i) => (v + light[i]) / 2);
}
old(1, 'salt', [0.62, 0.59, 0.53], [0.82, 0.8, 0.74]);
old(1, 'rock', [0.15, 0.105, 0.08], [0.33, 0.245, 0.185]);
old(1, 'warmRock', [0.17, 0.095, 0.065], [0.36, 0.22, 0.15]);
old(2, 'gravel', [0.23, 0.085, 0.04], [0.37, 0.16, 0.08]);
old(2, 'salt', [0.64, 0.52, 0.44], [0.84, 0.73, 0.64]);
old(3, 'salt', [0.74, 0.72, 0.7], [0.93, 0.92, 0.9]);

/** Average color of a ground, linear RGB, from the weights of the world generator and the shares of the deserts. */
export function groundColor(rock: number, salt: number, gravel: number, heat: number, biomes: Weights, previous = false): number[] {
  const color = [0, 0, 0];
  for (let n = 0; n < MEANS.length; n++) {
    if (!biomes[n]) continue;
    const mean = (previous ? legacy : MEANS)[n];
    for (let i = 0; i < 3; i++) {
      const loose = lerp(lerp(lerp(mean.sand[i], mean.warmSand[i], heat), mean.gravel[i], gravel), mean.salt[i], salt);
      color[i] += biomes[n] * lerp(loose, lerp(mean.rock[i], mean.warmRock[i], heat), rock);
    }
  }
  return color;
}
