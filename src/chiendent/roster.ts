import bank from './bank.json';
import { SPECIES, unfit } from './blueprint';
import type { Genome, Plan, Section } from './genome';
import { hash } from './rng';

/**
 * Who lives where. The bank (`bank.json`, written by `tools/chiendent/bank.mjs`) holds the genomes that passed every check;
 * each desert of a world keeps the few that suit it, and the number of the world decides between those that suit it as well.
 * Nothing here is drawn at random while the game runs: the same world always has the same creatures in the same places.
 */

/** A gene a desert favours: high (`towards` 1) or low (-1), and how much that counts. */
type Taste = [section: Section, gene: string, towards: number, weight?: number];

interface Habitat {
  /** Genomes of each family that walk it: the family that does best there has the most faces. */
  share: Record<Plan, number>;
  /** Of the bands of fierce ones that show up, how many are beets and how many are spiders. */
  bands: [beet: number, spider: number];
  /** The colours at home there, by family: the first is the one most of them wear, and no other desert has it first. */
  palettes: Record<Plan, number[]>;
  /** What the place does to those that grow there. */
  tastes: Partial<Record<Plan, Taste[]>>;
}

/** In the order of the game (`CLIMATES`): Sahara, Mojave, Outback, Atacama, Namib, Arizona. */
const HABITATS: Habitat[] = [
  { // Sahara: pale sand, soft dunes. Golden skins, wide feet that do not sink.
    share: { wilted: 4, beet: 2, spider: 2 }, bands: [5, 5],
    palettes: { wilted: [1, 0], beet: [1, 3], spider: [2, 5] },
    tastes: { wilted: [['morphology', 'girth', 1], ['appearance', 'dry', 1, 0.5]], beet: [['morphology', 'splay', 1], ['morphology', 'thick', 1, 0.6]], spider: [['morphology', 'reach', 1], ['morphology', 'spread', 1, 0.6]] },
  },
  { // Mojave: grey scrub and washes. The beets do well; earth and ash colours.
    share: { wilted: 3, beet: 3, spider: 2 }, bands: [7, 3],
    palettes: { wilted: [2, 3], beet: [2, 0], spider: [1, 0] },
    tastes: { wilted: [['morphology', 'hunch', 1, 0.6]], beet: [['morphology', 'length', 1, 0.6], ['anatomy', 'tusks', 1, 0.5]], spider: [['morphology', 'knee', 1, 0.6]] },
  },
  { // Outback: red earth. The spiders do well, rust and dark reds.
    share: { wilted: 2, beet: 2, spider: 4 }, bands: [3, 7],
    palettes: { wilted: [4, 2], beet: [0, 4], spider: [3, 4] },
    tastes: { wilted: [['morphology', 'arms', 1, 0.6]], beet: [['morphology', 'mane', 1, 0.6]], spider: [['morphology', 'arch', 1], ['morphology', 'fangs', 1, 0.5]] },
  },
  { // Atacama: salt and bare stone. Bleached, dried out, thin.
    share: { wilted: 4, beet: 2, spider: 2 }, bands: [4, 6],
    palettes: { wilted: [0, 5], beet: [3, 5], spider: [5, 1] },
    tastes: { wilted: [['appearance', 'dry', 1], ['morphology', 'girth', -1, 0.6]], beet: [['appearance', 'dry', 1], ['morphology', 'girth', -1, 0.5]], spider: [['appearance', 'dry', 1], ['morphology', 'thick', -1, 0.6]] },
  },
  { // Namib: orange dunes under the sea fog. Long legs, pale greens and pinks fed by the mist.
    share: { wilted: 3, beet: 2, spider: 3 }, bands: [3, 7],
    palettes: { wilted: [5, 1], beet: [5, 1], spider: [0, 2] },
    tastes: { wilted: [['morphology', 'legs', 1], ['morphology', 'height', 1, 0.5]], beet: [['morphology', 'legs', 1]], spider: [['morphology', 'height', 1], ['morphology', 'reach', 1, 0.6]] },
  },
  { // Arizona: red rock, mesas. Stocky, thick-skinned, dark.
    share: { wilted: 3, beet: 3, spider: 2 }, bands: [7, 3],
    palettes: { wilted: [3, 4], beet: [4, 2], spider: [4, 3] },
    tastes: { wilted: [['morphology', 'thick', 1], ['morphology', 'height', -1, 0.6]], beet: [['morphology', 'thick', 1], ['morphology', 'legs', -1, 0.6]], spider: [['morphology', 'thick', 1], ['morphology', 'height', -1, 0.6]] },
  },
];

const PLANS: Plan[] = ['wilted', 'beet', 'spider'];
const BANK = bank.genomes as unknown as Record<Plan, Genome[]>;
const unit = (seed: number, label: string) => hash(seed, label) / 4294967296;

/** The genomes of the bank that this version of the generator still takes, looked at once. */
let sound: Record<Plan, Genome[]> | undefined;
const fitOf = (plan: Plan): Genome[] => (sound ??= Object.fromEntries(PLANS.map((one) => [one, (BANK[one] ?? []).filter((genome) => !unfit(genome).length)])) as Record<Plan, Genome[]>)[plan];
/** How well each of them suits each desert: it only depends on the bank. */
const notes = new Map<Genome, number[]>();
const noteOf = (genome: Genome, place: number): number => {
  let known = notes.get(genome);
  if (!known) notes.set(genome, known = HABITATS.map((habitat) => suits(genome, habitat)));
  return known[place];
};

/** How well a genome suits a desert, before the world has its say: its colour first, then its build. */
function suits(genome: Genome, habitat: Habitat): number {
  const rank = habitat.palettes[genome.plan].indexOf(genome.appearance.palette);
  let note = rank < 0 ? 0 : rank ? 1.4 : 3;
  for (const [section, gene, towards, weight = 1] of habitat.tastes[genome.plan] ?? []) {
    const { min, max } = SPECIES[genome.plan].schema[section][gene], share = (genome[section][gene] - min) / (max - min || 1);
    note += weight * (towards > 0 ? share : 1 - share);
  }
  return note;
}

export interface Tribe {
  /** Its creatures, the dust of the place on them. */
  genomes: Genome[];
  /** Odds of a band being of each fierce family: beets, spiders. */
  bands: [number, number];
}

/**
 * The creatures of one desert (`climate`, 0 to 5) in the world numbered `seed`. In each family, half of them at least wear
 * the colour of the place, the others are those that suit it best, and now and then one is a stranger of a colour from
 * elsewhere, picked by the world alone.
 */
export function roster(seed: number, climate: number): Tribe {
  const place = Math.abs(Math.floor(climate)) % HABITATS.length, habitat = HABITATS[place], genomes: Genome[] = [];
  for (const plan of PLANS) {
    const fit = fitOf(plan), wanted = Math.min(habitat.share[plan], fit.length);
    // What the world has to say about each of them, drawn once: the sorts below only compare numbers.
    const ranked = fit.map((genome) => { const draw = unit(seed, `${place}:${plan}:${genome.seed}`); return { genome, draw, note: noteOf(genome, place) + 1.6 * draw }; });
    const local = [...ranked].sort((a, b) => b.note - a.note);
    const strangers = wanted >= 3 || unit(seed, `${place}:${plan}:stranger`) < 0.35 ? 1 : 0;
    const chosen = local.filter(({ genome }) => genome.appearance.palette === habitat.palettes[plan][0]).slice(0, Math.ceil(wanted / 2));
    for (const one of local) if (chosen.length < wanted - strangers && !chosen.includes(one)) chosen.push(one);
    // The stranger: of a colour that is not from here, whatever its build.
    const others = local.filter((one) => !chosen.includes(one));
    const foreign = others.filter(({ genome }) => !habitat.palettes[plan].includes(genome.appearance.palette)).sort((a, b) => b.draw - a.draw);
    chosen.push(...[...foreign, ...others].slice(0, wanted - chosen.length));
    for (const { genome } of chosen) genomes.push({ ...structuredClone(genome), appearance: { ...genome.appearance, dust: place } });
  }
  return { genomes, bands: habitat.bands };
}

/** How many deserts there are to people. */
export const HABITAT_COUNT = HABITATS.length;
