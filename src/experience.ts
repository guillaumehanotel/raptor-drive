import { smoothstep } from './noise';

/**
 * What the land between three junctions is for, from generation 4 on: a triangle never has the same use as the one
 * beside it, so that what comes after a bend differs from what came before.
 */
export type Role = 'landmark' | 'secret' | 'playground' | 'vista' | 'destruction' | 'shortcut' | 'story' | 'wilderness' | 'empty';

/** What the land offers. */
export interface Land {
  /** m, radius of the largest circle inside. */
  radius: number;
  /** How many of its roads a track may leave there, without fighting the relief. */
  gates: number;
  /** m between its best summit, if one can drive up there, and the ground around. */
  rise: number;
  /** m between its highest and its lowest ground. */
  relief: number;
}

const WEIGHTS: Record<Exclude<Role, 'landmark' | 'empty'>, (land: Land) => number> = {
  secret: ({ radius }) => (radius > 480 ? 1.1 : 0),
  playground: ({ radius, relief, gates }) => (gates && radius > 430 ? smoothstep(62, 22, relief) : 0),
  destruction: ({ radius, relief, gates }) => (gates && radius > 430 ? 0.7 * smoothstep(62, 22, relief) : 0),
  vista: ({ rise }) => 1.7 * smoothstep(9, 24, rise),
  shortcut: ({ gates, relief }) => (gates > 1 ? 1 * smoothstep(110, 50, relief) : 0),
  story: ({ radius, gates }) => (gates && radius > 380 ? 1.1 : 0),
  wilderness: () => 0.55,
};

/** The two uses that suit the land best for this throw of the dice: the second one is for when a neighbour has the first. */
export function wishes(land: Land, roll: (n: number) => number): [Role, Role] {
  if (!land.gates && !land.rise) return ['empty', 'empty'];
  // Each use draws its own number: the higher its weight, the more likely it comes first.
  const drawn = (Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]).map((role, k) => {
    const weight = WEIGHTS[role](land);
    return { role, score: weight > 0 ? roll(k) ** (1 / weight) : -1 };
  }).filter(({ score }) => score >= 0).sort((a, b) => b.score - a.score);
  return [drawn[0].role, drawn[1]?.role ?? 'empty'];
}

/** Three scenes along a track: two on the way, and what they lead to. See 'scene' and 'bivouac' in place-variants.ts. */
export const STORIES = [
  { name: 'breakdown', scenes: ['stalled', 'dropped'], end: 'lonely' },
  { name: 'dig', scenes: ['markers', 'bones'], end: 'dig' },
  { name: 'convoy', scenes: ['skid', 'spill'], end: 'cargo' },
  { name: 'flight', scenes: ['chute', 'wing'], end: 'pilot' },
  { name: 'smugglers', scenes: ['lookout', 'cache'], end: 'runway' },
] as const;
