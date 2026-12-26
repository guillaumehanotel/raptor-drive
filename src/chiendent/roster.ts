import bank from './bank.json';
import type { Thing } from './anatomy';
import { SPECIES, unfit } from './blueprint';
import type { Genome, Plan } from './genome';
import { HABITATS, type Habitat } from './habitats';
import { hash } from './rng';

/**
 * Who lives where. The bank (`bank.json`, written by `tools/chiendent/bank.mjs`) holds the genomes that passed every check;
 * each desert of a world keeps the few that suit it, and the number of the world decides between those that suit it as well.
 * Nothing here is drawn at random while the game runs: the same world always has the same creatures in the same places.
 */

/**
 * What a thing carried all the way from another desert costs the one that wears it. A thing of the place counts for
 * nothing: the bank is dressed by where each colour is at home, and a tribe should not be dressed more than the bank is.
 */
const CARRIED = -0.6;

const PLANS: Plan[] = ['wilted', 'beet', 'spider', 'thistle'];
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

/** How well a genome suits a desert, before the world has its say: its colour first, then its build, then what it wears. */
function suits(genome: Genome, habitat: Habitat): number {
  const rank = habitat.palettes[genome.plan].indexOf(genome.appearance.palette);
  let note = rank < 0 ? 0 : rank ? 1.4 : 3;
  for (const [section, gene, towards, weight = 1] of habitat.tastes[genome.plan] ?? []) {
    const { min, max } = SPECIES[genome.plan].schema[section][gene], share = (genome[section][gene] - min) / (max - min || 1);
    note += weight * (towards > 0 ? share : 1 - share);
  }
  // What it wears was picked up here, or it is less at home.
  for (const [slot, things] of Object.entries(SPECIES[genome.plan].things ?? {})) {
    const thing = things[(genome.gear?.[slot] ?? 0) - 1];
    if (thing && !habitat.finds.includes(thing)) note += CARRIED;
  }
  return note;
}

export interface Tribe {
  /** Its creatures, the dust of the place on them. */
  genomes: Genome[];
  /** Odds of a band being of each fierce family: beets, spiders, thistles. */
  bands: [number, number, number];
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
/** What is found in each desert, in the order of the game. */
export const FINDS: readonly (readonly Thing[])[] = HABITATS.map((habitat) => habitat.finds);
