import type { Thing } from './anatomy';
import type { Plan, Section } from './genome';

/**
 * The six deserts as the Chiendent knows them: who does well there, in what colours, built how, and what is left lying
 * about for it to pick up. Only facts: `roster.ts` peoples a world with them, and the bank is dressed by them
 * (`tools/chiendent/bank.mjs`).
 */

/** A gene a desert favours: high (`towards` 1) or low (-1), and how much that counts. */
export type Taste = [section: Section, gene: string, towards: number, weight?: number];

export interface Habitat {
  /** Genomes of each family that walk it: the family that does best there has the most faces. */
  share: Record<Plan, number>;
  /** Of the bands of fierce ones that show up, how many are beets, how many are spiders and how many are thistles. */
  bands: [beet: number, spider: number, thistle: number];
  /** The colours at home there, by family: the first is the one most of them wear, and no other desert has it first. */
  palettes: Record<Plan, number[]>;
  /** What the place does to those that grow there. */
  tastes: Partial<Record<Plan, Taste[]>>;
  /** What is left lying about there, and ends up on them. */
  finds: Thing[];
}

/** In the order of the game (`CLIMATES`): Sahara, Mojave, Outback, Atacama, Namib, Arizona. */
export const HABITATS: Habitat[] = [
  { // Sahara: pale sand, soft dunes. Golden skins, wide feet that do not sink.
    share: { wilted: 4, beet: 2, spider: 2, thistle: 2 }, bands: [5, 5, 5],
    palettes: { wilted: [1, 0], beet: [1, 3], spider: [2, 5], thistle: [2, 5] },
    tastes: { wilted: [['morphology', 'girth', 1], ['appearance', 'dry', 1, 0.5]], beet: [['morphology', 'splay', 1], ['morphology', 'thick', 1, 0.6]], spider: [['morphology', 'reach', 1], ['morphology', 'spread', 1, 0.6]], thistle: [['morphology', 'girth', 1], ['morphology', 'weave', -1, 0.5]] },
    finds: ['sack', 'can', 'bucket', 'pot', 'carton'], // caravans, wells, markets
  },
  { // Mojave: grey scrub and washes. The beets do well; earth and ash colours.
    share: { wilted: 3, beet: 3, spider: 2, thistle: 2 }, bands: [7, 3, 4],
    palettes: { wilted: [2, 3], beet: [2, 0], spider: [1, 0], thistle: [3, 1] },
    tastes: { wilted: [['morphology', 'hunch', 1, 0.6]], beet: [['morphology', 'length', 1, 0.6], ['anatomy', 'tusks', 1, 0.5]], spider: [['morphology', 'knee', 1, 0.6]], thistle: [['morphology', 'tangle', 1], ['anatomy', 'leaves', 1, 0.5]] },
    finds: ['cone', 'sign', 'tire', 'vest'], // the highway and its road works
  },
  { // Outback: red earth. The spiders do well, rust and dark reds.
    share: { wilted: 2, beet: 2, spider: 4, thistle: 2 }, bands: [3, 7, 3],
    palettes: { wilted: [4, 2], beet: [0, 4], spider: [3, 4], thistle: [4, 0] },
    tastes: { wilted: [['morphology', 'arms', 1, 0.6]], beet: [['morphology', 'mane', 1, 0.6]], spider: [['morphology', 'arch', 1], ['morphology', 'fangs', 1, 0.5]], thistle: [['morphology', 'thorns', 1], ['morphology', 'bristle', 1, 0.5]] },
    finds: ['hardhat', 'goggles', 'boot', 'drum', 'vest'], // mines and cattle stations
  },
  { // Atacama: salt and bare stone. Bleached, dried out, thin.
    share: { wilted: 4, beet: 2, spider: 2, thistle: 2 }, bands: [4, 6, 5],
    palettes: { wilted: [0, 5], beet: [3, 5], spider: [5, 1], thistle: [5, 2] },
    tastes: { wilted: [['appearance', 'dry', 1], ['morphology', 'girth', -1, 0.6]], beet: [['appearance', 'dry', 1], ['morphology', 'girth', -1, 0.5]], spider: [['appearance', 'dry', 1], ['morphology', 'thick', -1, 0.6]], thistle: [['appearance', 'dry', 1], ['anatomy', 'ribs', -1, 0.6]] },
    finds: ['hardhat', 'sheet', 'goggles', 'glasses', 'can'], // salt works, observatories
  },
  { // Namib: orange dunes under the sea fog. Long legs, pale greens and pinks fed by the mist.
    share: { wilted: 3, beet: 2, spider: 3, thistle: 2 }, bands: [3, 7, 4],
    palettes: { wilted: [5, 1], beet: [5, 1], spider: [0, 2], thistle: [1, 3] },
    tastes: { wilted: [['morphology', 'legs', 1], ['morphology', 'height', 1, 0.5]], beet: [['morphology', 'legs', 1]], spider: [['morphology', 'height', 1], ['morphology', 'reach', 1, 0.6]], thistle: [['anatomy', 'flowers', 1], ['morphology', 'bloom', 1, 0.6]] },
    finds: ['pot', 'carton', 'boot', 'bucket', 'glasses', 'sack'], // a town the sand took back, wrecks on the shore
  },
  { // Arizona: red rock, mesas. Stocky, thick-skinned, dark.
    share: { wilted: 3, beet: 3, spider: 2, thistle: 2 }, bands: [7, 3, 5],
    palettes: { wilted: [3, 4], beet: [4, 2], spider: [4, 3], thistle: [0, 4] },
    tastes: { wilted: [['morphology', 'thick', 1], ['morphology', 'height', -1, 0.6]], beet: [['morphology', 'thick', 1], ['morphology', 'legs', -1, 0.6]], spider: [['morphology', 'thick', 1], ['morphology', 'height', -1, 0.6]], thistle: [['morphology', 'stem', 1], ['morphology', 'girth', -1, 0.5]] },
    finds: ['tire', 'sheet', 'drum', 'sign', 'boot', 'cone'], // scrapyards, garages, ranches
  },
];

/**
 * Where a colour of a family is at home, as what is found there: first the desert where most wear it, then those where
 * some do. What a creature of that colour wears should come from the first, or else from the others.
 */
export function homes(plan: Plan, palette: number): Thing[][] {
  const ranked: Thing[][] = [[], []];
  for (const habitat of HABITATS) {
    const rank = habitat.palettes[plan].indexOf(palette);
    if (rank >= 0) ranked[rank ? 1 : 0].push(...habitat.finds);
  }
  return ranked;
}
