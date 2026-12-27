import { BIOMES } from '../biomes';
import { random } from '../noise';

/** Lengths in metres. x to the east, z to the south, as in the game. (0, 0) is the middle of the realm. */
export const DESERTS = ['sahara', 'mojave', 'outback', 'atacama', 'namib', 'arizona'] as const; // in the order of BIOMES
export type Desert = (typeof DESERTS)[number];
/** What Pete's world calls them. Working names of docs/idees-monde-aventure.md. */
export const REGION_NAMES: Record<Desert, string> = {
  sahara: 'La Mer Jaune', mojave: 'Les Terres de Midi', outback: 'Les Terres de Fer', atacama: 'Le Grand Sel', namib: 'Les Dunes Rouges', arizona: 'Les Hautes-Rigoles',
};

/** What stops one at the edge of the world. */
export const LIMITS = ['range', 'rift', 'sandsea', 'storm', 'blight', 'roots'] as const;
export type Limit = (typeof LIMITS)[number];
export const LIMIT_NAMES: Record<Limit, string> = { range: 'Massif', rift: 'Faille', sandsea: 'Mer de sable', storm: 'Tempête permanente', blight: 'Zone contaminée', roots: 'Mur de racines' };
/** Clockwise from the top of the map. */
export const SIDES = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'] as const;
export type Side = (typeof SIDES)[number];
export const SIDE_NAMES: Record<Side, string> = { n: 'Nord', ne: 'Nord-Est', e: 'Est', se: 'Sud-Est', s: 'Sud', sw: 'Sud-Ouest', w: 'Ouest', nw: 'Nord-Ouest' };

export const CATEGORIES = ['capital', 'city', 'town', 'village', 'relay', 'works', 'wreck', 'ruin', 'challenge', 'climb', 'view', 'secret', 'anomaly', 'story'] as const;
export type Category = (typeof CATEGORIES)[number];
export const CATEGORY_NAMES: Record<Category, string> = {
  capital: 'Capitale', city: 'Grande ville', town: 'Petite ville', village: 'Village', relay: 'Relais', works: 'Installation à restaurer', wreck: 'Épave', ruin: 'Ruine',
  challenge: 'Défi de conduite', climb: 'Parcours de plateforme', view: 'Point de vue', secret: 'Secret', anomaly: 'Anomalie', story: 'Site narratif',
};
export const SETTLED: readonly Category[] = ['capital', 'city', 'town', 'village', 'relay'];

/**
 * What a place already is. `planned`: described in the documents of the project. `scenery`: the generator builds
 * something there, nobody has written what one does with it. `free`: a good spot, and nothing else yet.
 */
export type Content = 'planned' | 'scenery' | 'free';

export interface PlaceSpec {
  /** Never changes: saves and quests refer to it. `capital`, `city.balcons`, `relay.trois-gouttes`… */
  id: string;
  category: Category;
  name: string;
  x: number;
  z: number;
  /** m, what it takes on the ground. */
  radius: number;
  content: Content;
  /** What the generator built there (a kind of src/atlas.ts), or a great shape of the relief. */
  scenery?: string;
  /** Ground levelled at this height, for what has to be built on. Absent: the relief as it is. */
  level?: number;
  region: Desert;
}
/** A road the generator does not have: from a place to its network. x, z and height of the carriageway, in turn. */
export interface RoadSpec { id: string; name?: string; from: string; to: string; width: number; dirt: boolean; points: [x: number, z: number, y: number][] }
/** A part of the world with a rule or a story of its own. */
export interface ZoneSpec { id: string; kind: 'corrupted' | 'story'; name: string; x: number; z: number; radius: number }

export interface RealmConfig {
  format: 'jpl-realm';
  version: 1;
  name: string;
  seed: number;
  width: number;
  height: number;
  /** 0: a rounded rectangle. 1: bays and capes of 4 km. */
  ragged: number;
  /** `crown`: one desert in the middle, five around. `rows`: two rows of three. */
  layout: 'crown' | 'rows';
  /** Parts of the surface, of any sum. */
  shares: Record<Desert, number>;
  limits: Record<Side, Limit>;
  /** Written by hand: they take the place of what is found, by id. */
  places?: PlaceSpec[];
  roads?: RoadSpec[];
  zones?: ZoneSpec[];
  /** Ids of what is not wanted. */
  without?: string[];
  /** The three lists are complete: nothing more is looked for. What `freeze` gives, and what the workers need. */
  closed?: boolean;
}

export const PRESETS: [label: string, width: number, height: number][] = [
  ['24 × 24', 24000, 24000], ['36 × 36', 36000, 36000], ['42 × 32', 42000, 32000], ['48 × 48', 48000, 48000], ['60 × 60', 60000, 60000],
];

const EVEN = Object.fromEntries(DESERTS.map((d) => [d, 1])) as Record<Desert, number>;

/** The six limits all round, in an order the seed draws. */
export function limitsOf(seed: number): Record<Side, Limit> {
  const deck: Limit[] = [...LIMITS, 'range', 'rift'];
  for (let n = deck.length - 1; n > 0; n--) { const k = Math.floor(random(n, 3, seed + 9100) * (n + 1)); [deck[n], deck[k]] = [deck[k], deck[n]]; }
  return Object.fromEntries(SIDES.map((side, n) => [side, deck[n]])) as Record<Side, Limit>;
}

export function defaultConfig(seed = 7, more: Partial<RealmConfig> = {}): RealmConfig {
  return {
    format: 'jpl-realm', version: 1, name: `Carte ${seed}`, seed, width: 42000, height: 32000, ragged: 0.7,
    layout: random(1, 1, seed + 9000) < 0.5 ? 'crown' : 'rows', shares: { ...EVEN }, limits: limitsOf(seed), ...more,
  };
}

// ---- In an address: what differs from the default of the seed

export function toQuery(config: RealmConfig): Record<string, string> {
  const base = defaultConfig(config.seed), out: Record<string, string> = { seed: String(config.seed) };
  if (config.width !== base.width || config.height !== base.height) out.size = `${config.width / 1000}x${config.height / 1000}`;
  if (config.ragged !== base.ragged) out.ragged = String(config.ragged);
  if (config.layout !== base.layout) out.layout = config.layout;
  if (DESERTS.some((d) => config.shares[d] !== 1)) out.shares = DESERTS.map((d) => config.shares[d]).join('-');
  if (SIDES.some((s) => config.limits[s] !== base.limits[s])) out.limits = SIDES.map((s) => LIMITS.indexOf(config.limits[s])).join('');
  return out;
}

export function fromQuery(query: URLSearchParams): RealmConfig {
  const config = defaultConfig(Math.max(0, Math.min(999999, Math.floor(Number(query.get('seed') ?? 7)) || 0)));
  const size = query.get('size')?.split('x').map(Number);
  if (size?.length === 2 && size.every((n) => n >= 12 && n <= 80)) [config.width, config.height] = size.map((n) => n * 1000);
  const ragged = Number(query.get('ragged') ?? NaN);
  if (ragged >= 0 && ragged <= 1) config.ragged = ragged;
  const layout = query.get('layout');
  if (layout === 'crown' || layout === 'rows') config.layout = layout;
  const shares = query.get('shares')?.split('-').map(Number);
  if (shares?.length === 6 && shares.every((n) => n >= 0) && shares.some((n) => n > 0)) DESERTS.forEach((d, n) => { config.shares[d] = shares[n]; });
  const limits = query.get('limits');
  if (limits && /^[0-5]{8}$/.test(limits)) SIDES.forEach((s, n) => { config.limits[s] = LIMITS[+limits[n]]; });
  return config;
}

/** A file somebody chose: what it says is checked, what it does not say comes from the default. */
export function parseConfig(text: string): RealmConfig {
  const read = JSON.parse(text) as Partial<RealmConfig> & { config?: RealmConfig };
  const given = read.config ?? read;
  if (given.format !== 'jpl-realm' || typeof given.seed !== 'number') throw new Error('Ce fichier n’est pas une carte de JPL.');
  const config = { ...defaultConfig(given.seed), ...given };
  const lengths = [config.width, config.height];
  if (!lengths.every((n) => n >= 12000 && n <= 80000)) throw new Error('Les dimensions de cette carte sortent des limites (12 à 80 km).');
  const known = new Set<string>();
  for (const { id, x, z, category } of config.places ?? []) {
    if (!id || known.has(id)) throw new Error(`Identifiant de lieu manquant ou en double : ${id}`);
    if (!Number.isFinite(x) || !Number.isFinite(z) || !CATEGORIES.includes(category)) throw new Error(`Lieu illisible : ${id}`);
    known.add(id);
  }
  return config;
}

if (DESERTS.length !== BIOMES.length) throw new Error('A desert has no name');
