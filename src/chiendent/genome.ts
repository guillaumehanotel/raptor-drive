import { hash, Rng } from './rng';

/** Raised whenever the same genes would no longer build the same creature. An older genome is then refused, not misread. */
export const VERSION = 1;

export type Plan = 'wilted' | 'beet' | 'spider' | 'thistle';
export const PLANS: readonly Plan[] = ['wilted', 'beet', 'spider', 'thistle'];

/** The kinds of genes: what it is made of, its sizes, how it walks, how it takes a hit, what it looks like, what it wants, what it has picked up. */
export const SECTIONS = ['anatomy', 'morphology', 'gait', 'physics', 'appearance', 'behavior', 'gear'] as const;
export type Section = typeof SECTIONS[number];

export interface Gene {
  min: number;
  max: number;
  /** A count or a choice in a list, never a fraction. */
  whole?: boolean;
  /** Came after the first genomes were written: one that lacks it is sound, and has the lowest value. */
  optional?: boolean;
  /** For the laboratory. */
  about: string;
}
export type Schema = Record<Section, Record<string, Gene>>;
export type Genes = Record<string, number>;

export interface Genome extends Record<Section, Genes> {
  version: number;
  plan: Plan;
  seed: number;
}

const round = (value: number, gene: Gene) => (gene.whole ? Math.round(value) : Math.round(value * 10000) / 10000);
const fit = (value: number, gene: Gene) => round(Math.min(gene.max, Math.max(gene.min, value)), gene);

/** Every gene back within its bounds. */
export function repair(genome: Genome, schema: Schema): Genome {
  for (const section of SECTIONS) for (const [name, gene] of Object.entries(schema[section])) {
    const value = (genome[section] ??= {})[name];
    genome[section][name] = fit(Number.isFinite(value) ? value : gene.optional ? gene.min : (gene.min + gene.max) / 2, gene);
  }
  return genome;
}

/** What a species says of its genes. */
export interface Rules {
  schema: Schema;
  /** What tends to go together. Applied once, to genes freshly drawn: applied again, it would pull them further. */
  tend(genome: Genome): void;
  /** What must always hold. Applied after any change, and a second time it changes nothing. */
  correlate(genome: Genome): void;
}

/**
 * A new genome from a seed. Each gene has its own stream: adding a gene to a species leaves the others as they were drawn.
 * `kin`, when given, is the genome of the colony: the newcomer stays within `spread` of it (0 = a twin, 1 = a stranger).
 */
export function conceive(plan: Plan, seed: number, { schema, tend, correlate }: Rules, kin?: Genome, spread = 0.25): Genome {
  const genome = { version: VERSION, plan, seed: seed >>> 0 } as Genome, own: Record<string, boolean> = {};
  for (const section of SECTIONS) {
    genome[section] = {};
    for (const [name, gene] of Object.entries(schema[section])) {
      const rng = new Rng(hash(seed, `${plan}/${section}/${name}`));
      genome[section][name] = fit(gene.whole ? rng.int(gene.min, gene.max) : rng.range(gene.min, gene.max), gene);
      own[`${section}/${name}`] = rng.chance(spread);
    }
  }
  tend(genome);
  correlate(genome);
  repair(genome, schema);
  if (!kin) return genome;
  // The stranger it would have been, drawn towards its elder gene by gene.
  for (const section of SECTIONS) for (const [name, gene] of Object.entries(schema[section])) {
    const elder = kin[section]?.[name], value = genome[section][name];
    if (elder === undefined) continue;
    genome[section][name] = fit(gene.whole ? (own[`${section}/${name}`] ? value : elder) : elder + (value - elder) * spread, gene);
  }
  correlate(genome);
  return repair(genome, schema);
}

/** What is wrong with the numbers themselves. The anatomy is judged by the species (`flaws`). */
export function problems(genome: Genome, schema: Schema): string[] {
  const found: string[] = [];
  if (genome.version !== VERSION) found.push(`version ${genome.version}, attendue ${VERSION}`);
  for (const section of SECTIONS) {
    for (const [name, gene] of Object.entries(schema[section])) {
      const value = genome[section]?.[name];
      if (value === undefined && gene.optional) continue;
      if (!Number.isFinite(value)) found.push(`${section}.${name} manque`);
      else if (value < gene.min - 1e-9 || value > gene.max + 1e-9) found.push(`${section}.${name} = ${value}, hors de ${gene.min}..${gene.max}`);
      else if (gene.whole && !Number.isInteger(value)) found.push(`${section}.${name} = ${value}, attendu entier`);
    }
    for (const name of Object.keys(genome[section] ?? {})) if (!schema[section][name]) found.push(`${section}.${name} inconnu`);
  }
  return found;
}

/** A child that differs a little: each gene has `rate` chances to move by up to `strength` of its range. */
export function mutate(genome: Genome, schema: Schema, correlate: (genome: Genome) => void, rng: Rng, rate = 0.25, strength = 0.2, only?: readonly Section[]): Genome {
  const child = copy(genome);
  child.seed = (rng.next() * 4294967296) >>> 0;
  for (const section of only ?? SECTIONS) for (const [name, gene] of Object.entries(schema[section])) {
    if (!rng.chance(rate)) continue;
    const span = gene.max - gene.min;
    // A genome written before this gene existed has its lowest value.
    const value = (child[section] ??= {})[name] ?? gene.min;
    // Things worn are swapped, not nudged: another thing of that slot, or nothing.
    if (section === 'gear') { child[section][name] = gene.min + ((value - gene.min + 1 + rng.int(0, Math.max(0, span - 1))) % (span + 1)); continue; }
    child[section][name] = gene.whole
      ? fit(value + (rng.chance(0.5) ? 1 : -1) * Math.max(1, Math.round(span * strength * rng.next())), gene)
      : fit(value + rng.bell() * span * strength, gene);
  }
  correlate(child);
  return repair(child, schema);
}

/** A child of two of the same plan: whole sections tend to come from the same parent, so that what goes together stays together. */
export function cross(a: Genome, b: Genome, schema: Schema, correlate: (genome: Genome) => void, rng: Rng, only?: readonly Section[]): Genome {
  if (a.plan !== b.plan) throw new Error(`Croisement impossible entre ${a.plan} et ${b.plan}`);
  const child = copy(a);
  child.seed = (rng.next() * 4294967296) >>> 0;
  for (const section of only ?? SECTIONS) {
    const from = rng.chance(0.5) ? a : b, other = from === a ? b : a;
    for (const [name, gene] of Object.entries(schema[section])) {
      // A genome written before this gene existed has its lowest value. Things worn are not blended: half a hat is no hat.
      const pick = rng.next(), mine = from[section]?.[name] ?? gene.min, theirs = other[section]?.[name] ?? gene.min;
      (child[section] ??= {})[name] = pick < 0.7 ? mine : pick < 0.85 || section === 'gear' ? theirs : fit((mine + theirs) / 2, gene);
    }
  }
  correlate(child);
  return repair(child, schema);
}

/** A genome written before some genes existed, as it is written today: those genes at their lowest value. Nothing else moves. */
export function complete(genome: Genome, schema: Schema): Genome {
  for (const section of SECTIONS) for (const [name, gene] of Object.entries(schema[section])) if (gene.optional && (genome[section] ??= {})[name] === undefined) genome[section][name] = gene.min;
  return genome;
}

export function copy(genome: Genome): Genome {
  const twin = { version: genome.version, plan: genome.plan, seed: genome.seed } as Genome;
  for (const section of SECTIONS) twin[section] = { ...genome[section] };
  return twin;
}

/** As text, to keep or to send. */
export function encode(genome: Genome): string {
  return JSON.stringify(copy(genome));
}

/** From text. Throws on what is not a genome; the numbers are checked by `problems`. */
export function decode(text: string): Genome {
  const data = JSON.parse(text) as Partial<Genome>;
  if (!data || typeof data !== 'object' || !PLANS.includes(data.plan as Plan) || typeof data.seed !== 'number') throw new Error('Ce texte n’est pas un génome');
  const genome = { version: Number(data.version), plan: data.plan, seed: data.seed >>> 0 } as Genome;
  for (const section of SECTIONS) genome[section] = { ...(data[section] ?? {}) };
  return genome;
}
