/**
 * What makes each desert itself: its regions, its colors, its plants. No three.js here, workers read it too.
 * To change the character of a desert, this is the file to edit.
 */

import type { FeatureRule } from './features';
import type { Shares } from './themes';

/** Family of relief, for whatever depends on the place: plants, buildings, names. */
/** The mud of a place where a lagoon is deepest: little, so that a vehicle wades through it as through sand. */
export const LAGOON = 0.3;

export type Landform = 'sand' | 'plain' | 'salt' | 'mountain' | 'rocks' | 'plateau';

/** How the relief of a region is mixed. Everything is a number, so neighbours blend into each other. */
export interface Recipe {
  base: number; // m, level of the region
  swell: number; // strength of the basins and rises, 1 = 20 m down to 34 m up
  sand: number; // bias of the sand: above 0.3 sand everywhere, below -0.4 gravel everywhere
  heat: number; // bias between the two sand colors of the desert
  dunes: number; // strength of the ordinary dunes, up to about 20 m
  waves: number; // m, giant dunes across the wind, with wide corridors
  lines: number; // m, giant dunes along the wind
  pans: number; // 0..1, white hollows between the lines
  mesa: number; // strength of the mesas, 1 = up to 52 m
  cover: number; // how much ground the mesas take, -0.3..0.4
  bold: number; // 0 = small broken mesas, 1 = few huge ones
  table: number; // 0..1, high tableland cut by canyons
  range: number; // m, mountain chains
  salt: number; // 1 = dead flat salt
  lakes: number; // small dry lakes in the basins
  basalt: number; // 0..1, share of black volcanic ground
  rough: number; // strength of the small bumps
  ridges: number; // 0..1, how much of its open ground carries lines of ridges (from generation 5 on)
  hard: number; // times `ridges`. 1: hogbacks, a wall of hard rock over a slab. 0: soft hills
  lofty: number; // times `ridges`. Their height, 1 = 45 to 110 m
  beads: number; // times `ridges`. 1: strings of domes instead of long crests
  ledges: number; // 0..1, how much its open ground steps down in ledges (from generation 5 on)
  pavement: number; // 0..1, how much of its open ground is hard: sheets of packed earth and gravel between the sand, a claypan at the heart of the widest (from generation 5 on)
}
export const FIELDS = [
  'base', 'swell', 'sand', 'heat', 'dunes', 'waves', 'lines', 'pans', 'mesa', 'cover', 'bold', 'table', 'range', 'salt', 'lakes', 'basalt', 'rough',
  'ridges', 'hard', 'lofty', 'beads', 'ledges', 'pavement',
] as const satisfies readonly (keyof Recipe)[];

export interface RegionKind {
  share: number; // of the desert
  form: Landform;
  nouns: string[]; // « Erg », « Plateau »…
  recipe: Recipe;
}

type Tone = [number, number, number]; // linear RGB
export interface Palette {
  /** Dark and light tones. The sand goes from the first pair to the second with the heat, and so does the rock. */
  sand: [Tone, Tone]; warmSand: [Tone, Tone]; gravel: [Tone, Tone]; salt: [Tone, Tone]; rock: [Tone, Tone]; warmRock: [Tone, Tone];
}

export interface Biome {
  /** Ordered: neighbours in the list are neighbours on the ground. */
  regions: RegionKind[];
  /** Great single shapes. */
  features: FeatureRule[];
  /** The same from generation 4 on. */
  formations: FeatureRule[];
  palette: Palette;
  strata: number; // 0..1, how much the layers show in the rock
  ripples: number; // 0..1, share of the sand the wind has rippled: a sea of dunes is all ripples, hard ground hardly any
  minerals: number; // 0..1, how much the beds of its rock are seams of colour: sulphur, rust, verdigris
  cracks: number; // 0..1, how much its dry lakes are clay, split into small plates as it dried, rather than salt
  /** What grows there, seen from afar: its colour, then how thick it is at its thickest (0..1). */
  growth: [number, number, number, number];
  visibility: number; // share of the view distance left by the haze
  plants: number; // density of what grows and lies around
  /** What people did there: weight of each theme. */
  themes: Shares;
  /** What the start should look out on: worth of the rock, salt, height and basalt in sight. */
  view: { rock: number; salt: number; high: number; basalt: number };
}

/** The lines of ridges of a region: how much of them, how hard their rock, how high, how beaded. And its ledges. */
const ridged = (ridges: number, hard: number, lofty: number, beads: number, ledges: number): Partial<Recipe> => ({ ridges, hard: ridges * hard, lofty: ridges * lofty, beads: ridges * beads, ledges });
// What the rock of each desert makes of them. Sahara: a few bars of sandstone. Mojave: heaps of granite knobs.
// Outback: strings of striped domes. Atacama: soft painted hills. Namib: none, its dunes are the ridges. Arizona: hogbacks.
const BARS = ridged(0.6, 0.8, 0.6, 0, 0.6), KNOBS = ridged(1, 0.1, 1.15, 1, 0.5), DOMES = ridged(1, 0.45, 1.05, 1, 1);
const PAINTED = ridged(1, 0.05, 1.3, 0, 0.55), BARE = ridged(0, 0, 0, 0, 0.1), HOGBACKS = ridged(1, 1, 1.1, 0, 0.9);
const region = (share: number, form: Landform, nouns: string[], recipe: Partial<Recipe>): RegionKind => ({
  share, form, nouns,
  recipe: {
    base: 0, swell: 0.6, sand: 0, heat: 0, dunes: 0, waves: 0, lines: 0, pans: 0, mesa: 0, cover: 0, bold: 0, table: 0, range: 0, salt: 0, lakes: 0, basalt: 0, rough: 1,
    ridges: 0, hard: 0, lofty: 0, beads: 0, ledges: 0, pavement: 0,
    ...recipe,
  },
});

const SAHARA: Biome = {
  regions: [
    region(0.2, 'plain', ['Reg', 'Bassin', 'Tanezrouft'], { swell: 0.35, sand: -0.02, dunes: 0.35, lakes: 0.6, base: -6, ...BARS }),
    region(0.3, 'sand', ['Dunes', 'Edeyen'], { sand: 0.4, dunes: 1.1, ...BARS }),
    region(0.44, 'sand', ['Grand Erg', 'Erg', 'Mer de dunes'], { sand: 0.75, swell: 0.4, dunes: 0.5, waves: 62, heat: -0.1, ...BARS }),
    region(0.06, 'mountain', ['Djebel', 'Tassili', 'Adrar'], { sand: 0.2, dunes: 0.5, range: 95, heat: 0.4, ...BARS }),
  ],
  features: [],
  formations: [
    { kind: 'meteor', forms: ['plain', 'sand'], chance: 0.62 }, { kind: 'basin', forms: ['plain', 'sand'], chance: 0.5 }, { kind: 'forest', forms: ['plain'], chance: 0.8 },
    { kind: 'ridge', forms: ['plain', 'sand'], chance: 0.6 }, { kind: 'ramp', forms: ['plain'], chance: 0.7 },
  ],
  palette: {
    sand: [[0.58, 0.325, 0.125], [0.77, 0.49, 0.225]], warmSand: [[0.56, 0.28, 0.1], [0.72, 0.41, 0.17]],
    gravel: [[0.27, 0.17, 0.09], [0.44, 0.3, 0.18]], salt: [[0.66, 0.6, 0.5], [0.86, 0.81, 0.71]],
    rock: [[0.2, 0.115, 0.065], [0.4, 0.25, 0.145]], warmRock: [[0.17, 0.085, 0.05], [0.34, 0.18, 0.1]],
  },
  strata: 0.45, ripples: 0.85, minerals: 0, cracks: 0.6, growth: [0.34, 0.27, 0.1, 0.22], visibility: 0.86, plants: 0.43, view: { rock: 0.2, salt: 0, high: 2, basalt: 0 },
  themes: { industry: 2, dry: 2.2, military: 2, ghost: 2.6, open: 2.4 },
};

const MOJAVE: Biome = {
  regions: [
    region(0.12, 'salt', ['Lac sec', 'Playa'], { salt: 1, base: -14, swell: 0.1, sand: -0.3, rough: 0.3, ...KNOBS }),
    region(0.42, 'plain', ['Plaine', 'Bajada', 'Vallée'], { base: -4, swell: 0.45, sand: -0.5, dunes: 0.3, lakes: 0.4, ...KNOBS }),
    region(0.14, 'rocks', ['Collines', 'Rochers'], { base: 4, sand: -0.38, dunes: 0.3, mesa: 0.7, cover: 0.02, heat: 0.2, ...KNOBS }),
    region(0.32, 'mountain', ['Monts', 'Chaîne', 'Sierra'], { base: 8, swell: 0.5, sand: -0.55, range: 235, heat: 0.1, ...KNOBS }),
  ],
  features: [{ kind: 'cinder', forms: ['plain', 'rocks', 'salt'], chance: 0.35 }],
  formations: [
    { kind: 'cinder', forms: ['plain', 'rocks', 'salt'], chance: 0.55 }, { kind: 'ridge', forms: ['plain', 'rocks'], chance: 0.6 }, { kind: 'dryfall', forms: ['plain', 'rocks'], chance: 0.7 },
    { kind: 'serpentine', forms: ['plain', 'rocks'], chance: 0.7 }, { kind: 'meteor', forms: ['plain'], chance: 0.45 },
  ],
  palette: {
    sand: [[0.42, 0.3, 0.185], [0.58, 0.44, 0.29]], warmSand: [[0.41, 0.255, 0.145], [0.55, 0.37, 0.225]],
    // (Its dry lakes are cracked clay, not salt: white pans are the Atacama's.)
    gravel: [[0.22, 0.165, 0.115], [0.37, 0.29, 0.21]], salt: [[0.5, 0.39, 0.28], [0.69, 0.56, 0.41]],
    // (Granite gone ochre in the sun, against the pale ground and the blue ranges.)
    rock: [[0.19, 0.115, 0.07], [0.44, 0.285, 0.17]], warmRock: [[0.22, 0.11, 0.06], [0.48, 0.27, 0.14]],
  },
  strata: 0.2, ripples: 0.3, minerals: 0, cracks: 1, growth: [0.1, 0.12, 0.05, 0.6], visibility: 1, plants: 1, view: { rock: 1, salt: 0.5, high: 2, basalt: 0 },
  themes: { industry: 2, dry: 1.4, military: 3, ghost: 2.2, open: 2.4 },
};

const OUTBACK: Biome = {
  regions: [
    region(0.07, 'salt', ['Lac salé', 'Lac sec'], { salt: 1, base: -8, swell: 0.1, rough: 0.3, ...DOMES }),
    region(0.6, 'plain', ['Plaine', 'Grande Plaine', 'Pays Rouge'], { swell: 0.16, sand: 0.05, heat: 0.2, dunes: 0.06, rough: 0.55, pavement: 1, ...DOMES }),
    region(0.2, 'sand', ['Dunes', 'Sables'], { swell: 0.25, sand: 0.3, heat: 0.4, dunes: 0.5, pavement: 0.3, ...DOMES }),
    region(0.13, 'rocks', ['Bluffs', 'Falaises', 'Escarpement'], { swell: 0.4, sand: -0.2, heat: 0.3, mesa: 0.62, cover: 0, bold: 0.8, dunes: 0.1, pavement: 0.7, ...DOMES }),
  ],
  features: [{ kind: 'monolith', forms: ['plain', 'rocks', 'sand'], chance: 0.34 }],
  formations: [
    { kind: 'monolith', forms: ['plain', 'rocks', 'sand'], chance: 0.6 }, { kind: 'meteor', forms: ['plain', 'sand'], chance: 0.6 }, { kind: 'split', forms: ['plain', 'rocks'], chance: 0.55 },
    { kind: 'ramp', forms: ['plain', 'rocks'], chance: 0.5 }, { kind: 'amphitheatre', forms: ['plain'], chance: 0.45 },
  ],
  palette: {
    sand: [[0.44, 0.125, 0.038], [0.58, 0.21, 0.07]], warmSand: [[0.4, 0.082, 0.024], [0.53, 0.135, 0.04]],
    gravel: [[0.2, 0.06, 0.028], [0.33, 0.115, 0.05]], salt: [[0.44, 0.2, 0.105], [0.6, 0.31, 0.175]], // (its dry lakes are claypans: terracotta, not white)
    rock: [[0.27, 0.085, 0.04], [0.5, 0.19, 0.09]], warmRock: [[0.25, 0.06, 0.028], [0.47, 0.145, 0.06]],
  },
  strata: 0.75, ripples: 0.12, minerals: 0, cracks: 1, growth: [0.42, 0.33, 0.12, 0.9], visibility: 0.96, plants: 1.3, view: { rock: 2, salt: 0, high: 1, basalt: 0 },
  themes: { industry: 3.4, dry: 1, military: 1, ghost: 1.8, open: 3 },
};

const ATACAMA: Biome = {
  regions: [
    region(0.2, 'salt', ['Salar', 'Lagune sèche'], { salt: 1, base: 2, swell: 0.08, rough: 0.2, ...PAINTED }),
    region(0.24, 'plain', ['Pampa', 'Désert', 'Llano'], { base: 10, swell: 0.7, sand: -0.05, dunes: 0.25, lakes: 0.4, ...PAINTED }),
    region(0.3, 'plateau', ['Puna', 'Coulée noire', 'Champ de lave'], { base: 22, swell: 0.8, sand: -0.5, basalt: 1, rough: 1.7, mesa: 0.35, cover: -0.02, ...PAINTED }),
    region(0.26, 'mountain', ['Cordillère', 'Cerros', 'Volcans'], { base: 26, sand: -0.35, range: 270, basalt: 0.55, ...PAINTED }),
  ],
  features: [{ kind: 'volcano', forms: ['plain', 'plateau', 'salt'], chance: 0.42 }],
  formations: [
    { kind: 'volcano', forms: ['plain', 'plateau', 'salt'], chance: 0.55 }, { kind: 'basin', forms: ['plain', 'plateau'], chance: 0.6 }, { kind: 'serpentine', forms: ['plain', 'plateau'], chance: 0.6 },
    { kind: 'forest', forms: ['plain', 'plateau'], chance: 0.6 }, { kind: 'horseshoe', forms: ['plain'], chance: 0.6 },
  ],
  palette: {
    sand: [[0.4, 0.245, 0.165], [0.55, 0.37, 0.265]], warmSand: [[0.39, 0.19, 0.12], [0.51, 0.28, 0.185]],
    gravel: [[0.21, 0.135, 0.1], [0.34, 0.235, 0.18]], salt: [[0.4, 0.36, 0.34], [0.62, 0.58, 0.55]],
    rock: [[0.14, 0.085, 0.065], [0.32, 0.2, 0.15]], warmRock: [[0.17, 0.075, 0.05], [0.37, 0.17, 0.11]],
  },
  strata: 0.15, ripples: 0.3, minerals: 1, cracks: 0, growth: [0.3, 0.25, 0.12, 0], visibility: 1, plants: 0.23, view: { rock: 0.5, salt: 2.5, high: 2, basalt: 1 },
  themes: { industry: 3, dry: 2, military: 1, ghost: 1.4, open: 2.8 },
};

const NAMIB: Biome = {
  regions: [
    region(0.16, 'plain', ['Plaine', 'Namib', 'Vlei'], { base: -4, swell: 0.3, sand: -0.05, dunes: 0.2, lakes: 0.5, ...BARE }),
    region(0.7, 'sand', ['Mer de sable', 'Grandes Dunes', 'Dunes rouges'], { swell: 0.2, sand: 0.8, heat: 0.15, dunes: 0.22, lines: 104, pans: 1, ...BARE }),
    region(0.14, 'rocks', ['Inselbergs', 'Kopje'], { sand: 0.15, dunes: 0.6, mesa: 1.3, cover: -0.1, bold: 0.7, ...BARE }),
  ],
  features: [],
  formations: [
    { kind: 'forest', forms: ['plain', 'rocks'], chance: 0.7 }, { kind: 'basin', forms: ['plain', 'sand'], chance: 0.5 }, { kind: 'ridge', forms: ['plain', 'sand', 'rocks'], chance: 0.5 },
    { kind: 'ramp', forms: ['plain', 'rocks'], chance: 0.65 }, { kind: 'meteor', forms: ['plain', 'sand'], chance: 0.45 },
  ],
  palette: {
    sand: [[0.6, 0.23, 0.085], [0.76, 0.35, 0.15]], warmSand: [[0.55, 0.15, 0.045], [0.7, 0.24, 0.08]],
    gravel: [[0.36, 0.25, 0.17], [0.54, 0.41, 0.3]], salt: [[0.72, 0.66, 0.57], [0.92, 0.88, 0.8]],
    rock: [[0.19, 0.11, 0.075], [0.38, 0.24, 0.165]], warmRock: [[0.21, 0.095, 0.055], [0.42, 0.2, 0.115]],
  },
  strata: 0.3, ripples: 1, minerals: 0, cracks: 0.8, growth: [0.5, 0.4, 0.14, 0.3], visibility: 0.9, plants: 0.36, view: { rock: 0, salt: 1, high: 2.5, basalt: 0 },
  themes: { industry: 1.2, dry: 2.6, military: 1.2, ghost: 2.8, open: 2.6 },
};

const ARIZONA: Biome = {
  regions: [
    region(0.24, 'plain', ['Plaine', 'Mesa basse', 'Désert peint'], { base: -4, swell: 0.4, sand: -0.12, heat: 0.1, dunes: 0.25, lakes: 0.5, pavement: 0.5, ...HOGBACKS }),
    region(0.4, 'rocks', ['Buttes', 'Monuments', 'Aiguilles'], { swell: 0.35, sand: -0.05, heat: 0.25, dunes: 0.25, mesa: 1.75, cover: 0.18, bold: 1, pavement: 0.45, ...HOGBACKS }),
    region(0.36, 'plateau', ['Plateau', 'Mesa', 'Tables'], { base: 4, swell: 0.5, sand: -0.2, heat: 0.35, dunes: 0.2, table: 1, ...HOGBACKS }),
  ],
  features: [
    { kind: 'gates', forms: ['plain', 'rocks'], chance: 0.4 }, { kind: 'cirque', forms: ['plain', 'rocks'], chance: 0.4 },
  ],
  formations: [
    { kind: 'gates', forms: ['plain', 'rocks'], chance: 0.55 }, { kind: 'cirque', forms: ['plain', 'rocks'], chance: 0.6 }, { kind: 'split', forms: ['plain', 'rocks'], chance: 0.6 }, { kind: 'ramp', forms: ['plain', 'rocks'], chance: 0.5 },
    { kind: 'horseshoe', forms: ['plain', 'rocks'], chance: 0.65 }, { kind: 'amphitheatre', forms: ['plain', 'rocks'], chance: 0.5 }, { kind: 'dryfall', forms: ['plain', 'rocks'], chance: 0.55 },
  ],
  palette: {
    sand: [[0.53, 0.235, 0.11], [0.68, 0.36, 0.19]], warmSand: [[0.5, 0.165, 0.07], [0.64, 0.25, 0.115]],
    gravel: [[0.33, 0.145, 0.08], [0.48, 0.245, 0.145]], salt: [[0.68, 0.58, 0.49], [0.87, 0.78, 0.68]],
    rock: [[0.36, 0.125, 0.06], [0.66, 0.36, 0.2]], warmRock: [[0.31, 0.08, 0.038], [0.6, 0.23, 0.105]],
  },
  strata: 1, ripples: 0.45, minerals: 0, cracks: 1, growth: [0.16, 0.19, 0.09, 0.5], visibility: 0.95, plants: 0.85, view: { rock: 3, salt: 0, high: 1, basalt: 0 },
  themes: { industry: 1.2, dry: 1.8, military: 1.8, ghost: 2.4, open: 2.6 },
};

/** Same order as CLIMATES in atlas.ts. */
export const BIOMES: readonly Biome[] = [SAHARA, MOJAVE, OUTBACK, ATACAMA, NAMIB, ARIZONA];
