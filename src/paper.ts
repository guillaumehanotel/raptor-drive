import type { Weights } from './biome-map';
import { BIOMES } from './biomes';

// Paper map tints, shared by the corner map and the large one. No three.js here, the map worker reads it too.
export const SAND = [213, 189, 150];
const ROCK = [141, 112, 88];
const GRAVEL = [186, 164, 134];
const SALT = [240, 233, 218];
const TRAIL = [238, 219, 182];
const WET = [78, 144, 136];
export const INK = [92, 68, 50];

export interface Ground { rock: boolean; salt: number; gravel: number; trail: number; mud: number }
export interface Tint { sand: number[]; rock: number[] }
const PLAIN: Tint = { sand: SAND, rock: ROCK };

/** Color of a point of the map, without its light, written in `out`. */
export function paper(out: number[], { rock, salt, gravel, trail, mud }: Ground, { sand, rock: stone }: Tint = PLAIN): void {
  for (let n = 0; n < 3; n++) {
    let v = sand[n];
    v += (GRAVEL[n] - v) * Math.min(1, gravel * 1.2);
    v += (SALT[n] - v) * salt;
    v += (TRAIL[n] - v) * Math.min(1, trail * 1.6);
    if (rock) v = stone[n]; // flat tints, as printed
    if (mud > 0) v += (WET[n] - v) * mud;
    else v *= 1 + mud * 0.45;
    out[n] = v;
  }
}

/** Light from the top left of the sheet, whatever the real sun does: the map-making habit. */
export const relief = (nx: number, nz: number): number => 1 + 0.32 * (-nx - nz);

const LOCAL = 0.6; // share of the real color of the desert in its paper
const local = (print: number[], tones: number[][]): number[] => {
  const color = print.map((_, n) => 255 * ((tones[0][n] + tones[1][n]) / 2) ** (1 / 2.2));
  const light = (print[0] + print[1] + print[2]) / (color[0] + color[1] + color[2]); // as pale as the rest of the sheet
  return print.map((v, n) => v + (Math.min(255, color[n] * light) - v) * LOCAL);
};
const TINTS: Tint[] = BIOMES.map(({ palette }) => ({ sand: local(SAND, palette.sand), rock: local(ROCK, palette.rock) }));

/** Paper of a place, where several deserts may meet. */
export function tintOf(shares: Weights): Tint {
  const mix = (of: (tint: Tint) => number[]) => [0, 1, 2].map((n) => TINTS.reduce((sum, tint, k) => sum + shares[k] * of(tint)[n], 0));
  return { sand: mix((t) => t.sand), rock: mix((t) => t.rock) };
}
