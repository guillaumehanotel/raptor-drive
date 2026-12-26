import { perlin, smoothstep } from './noise';

/**
 * Breakaways, from generation 5 on: across a plain the ground steps up 6 to 16 m at once along a winding line, stays
 * level behind it, and here and there steps up a second time. A low cliff with its foot in rubble, a rim of bare rock
 * on top, stacks left standing in front of it. It is what a plain lacked between a boulder and a mesa; and a road that
 * meets one goes through a cutting.
 */
export interface Step { rise: number; rock: number; scree: number }

const FIRST = 0.1, SECOND = 0.34; // of the field: where the ground steps up
/** Of the field: about 4 m of ground where the line runs straight, a ramp where the field is nearly level. */
const FACE = 0.016;

/** What the breakaways do to a place, in the coordinates of the relief. Null where there is none. */
export function stepAt(seed: number, x: number, z: number, into: Step): Step | null {
  const s = seed * 1000 + 760;
  // Wide lands have them, wide lands have none.
  const land = smoothstep(-0.16, 0.1, perlin(x / 1500, z / 1500, s));
  if (land === 0) return null;
  const field = perlin(x / 430, z / 430, s + 1) + 0.3 * perlin(x / 150, z / 150, s + 2) + 0.08 * perlin(x / 42, z / 42, s + 3);
  if (field < FIRST - 0.05) return null;
  const tall = 0.5 + 0.5 * perlin(x / 1100, z / 1100, s + 4);
  const one = smoothstep(FIRST, FIRST + FACE, field), two = smoothstep(SECOND, SECOND + FACE, field);
  into.rise = land * ((6 + 10 * tall) * one + (6 + 10 * (1 - tall)) * two);
  // The face, and a rim of bare rock behind it.
  const rim = Math.max(one * (1 - smoothstep(FIRST + FACE, FIRST + FACE + 0.05, field)), two * (1 - smoothstep(SECOND + FACE, SECOND + FACE + 0.05, field)));
  into.rock = land * Math.max(4 * one * (1 - one), 4 * two * (1 - two), 0.55 * rim);
  // What fell from it lies at its foot.
  into.scree = land * Math.max(smoothstep(FIRST - 0.04, FIRST, field) * (1 - one), smoothstep(SECOND - 0.04, SECOND, field) * (1 - two));
  return into;
}
