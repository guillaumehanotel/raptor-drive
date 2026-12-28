import { LOOKOUTS, PLACES, RAMPS, ROADS } from '../canton/plan';
import type { Save, Sign } from './save';

/**
 * What the atlas knows of the first canton: where, under which name, and what Pete writes about it. Places come from
 * src/canton/plan.ts; only the words are here. Proposals, to be validated by Guillaume.
 */

/** The sheet of paper: m of land it covers, margins included, and how it is folded. Columns are counted from the east, rows from the north: the garage is on the first of both. */
export const SHEET = { id: 'canton', name: 'Premier canton', x0: -5000, x1: 7600, z0: -8300, z1: 4700, cols: 3, rows: 4, /** What is open on the first day. */ start: { west: 1, south: 2 } } as const;
export const FOLD = { w: (SHEET.x1 - SHEET.x0) / SHEET.cols, h: (SHEET.z1 - SHEET.z0) / SHEET.rows } as const;
/** How far the sheet must be open to hold a place. */
export function foldOf(x: number, z: number): { west: number; south: number } {
  return { west: Math.min(SHEET.cols, Math.max(1, Math.ceil((SHEET.x1 - x) / FOLD.w))), south: Math.min(SHEET.rows, Math.max(1, Math.ceil((z - SHEET.z0) / FOLD.h))) };
}
/** Squares of the margin, 2 km wide: « E2 ». */
export const SQUARE = { x0: -4700, z0: -7600, size: 2000, count: 6 } as const;
export const squareOf = (x: number, z: number): string => { const at = (v: number) => Math.min(SQUARE.count - 1, Math.max(0, Math.floor(v / SQUARE.size))); return `${'ABCDEF'[at(x - SQUARE.x0)]}${at(z - SQUARE.z0) + 1}`; };

export type RegionId = 'miroir' | 'marches' | 'cuvette' | 'lac-blanc' | 'dunes';
export const REGIONS: readonly { id: RegionId; name: string }[] = [
  { id: 'miroir', name: 'Le Miroir' }, { id: 'marches', name: 'Les Marches' }, { id: 'cuvette', name: 'La Cuvette' }, { id: 'lac-blanc', name: 'Le Lac Blanc' }, { id: 'dunes', name: 'Les Dunes' },
];

/** `place`: a label is glued. `sight`: only the pencil. `view`, `jump`: small, seen from close. */
export type SpotKind = 'place' | 'sight' | 'view' | 'jump';
export interface Spot {
  id: string; name: string; kind: SpotKind; region: RegionId; x: number; z: number;
  /** What Pete wrote there, and what he writes once it lives again. */
  note: string; after?: string;
  /** The side of the place its label is glued on, and where the pencil note is, in points at the usual size. */
  tag: Side; aside: readonly [x: number, y: number];
  /** Where all that is written, when the place itself must stay readable. */
  desk?: readonly [x: number, z: number];
}
export type Side = 'n' | 'e' | 's' | 'w';
type Words = [region: RegionId, note: string, after: string | undefined, tag: Side, aside: readonly [number, number], desk?: readonly [number, number]];
const WORDS: Record<string, Words> = {
  garage: ['miroir', 'Chez moi', undefined, 'n', [0, 32]],
  'pneu-creve': ['miroir', 'Encore un', 'Rustiné', 'w', [0, 32]],
  'trois-gouttes': ['miroir', 'Zéro goutte', 'Trois. J’ai compté', 's', [0, -34]],
  corolle: ['cuvette', 'Prendre du pain', undefined, 'e', [0, 32], [2010, -330]],
  balcons: ['marches', 'Sans ballon', undefined, 'n', [0, 32]],
  'port-a-sec': ['miroir', 'Marée : non', 'Marée : un peu', 'w', [0, 32]],
  'arrose-toi': ['lac-blanc', 'Avec quoi ?', 'Avec ça', 'n', [0, 32]],
  'ombre-payante': ['lac-blanc', 'Trop cher', 'Toujours trop cher', 's', [0, -34]],
  train: ['marches', 'En retard', 'Onze ans de retard', 'e', [0, 32]],
  'poste-engloutie': ['dunes', 'Sonner fort', 'Levée de onze heures', 's', [0, -38]],
  moulin: ['dunes', 'Le bon sens ?', 'Celui-là', 's', [0, -38]],
  barrage: ['marches', 'A tout bu', 'Rend un peu', 'n', [0, 34]],
  bistrot: ['lac-blanc', 'La tache vient de là', undefined, 'w', [0, 32]],
};
const VIEWS: Record<string, [RegionId, string]> = { seuil: ['miroir', ''], miroir: ['miroir', 'Fermer un œil'], relais: ['miroir', 'Jolie panne'], pont: ['marches', 'Ne pas baisser les yeux'], balcon: ['cuvette', 'S’asseoir ici'], barrage: ['marches', 'Rien à droite, rien à gauche'], gorge: ['marches', 'Ils étendent leur linge'], greve: ['miroir', 'Plage, sans la mer'], col: ['cuvette', 'Freins ?'] };
const JUMPS: Record<string, [string, RegionId, string]> = { 'saut-du-gue': ['Le saut du Gué', 'dunes', 'À refaire'], 'saut-de-la-crete': ['Le saut de la Crête', 'cuvette', 'Colis fragile : non'], 'saut-du-sel': ['Le saut du Sel', 'miroir', 'Chapeau perdu'], 'saut-des-dunes': ['Le saut des Dunes', 'dunes', 'Sable partout'] };
const SIGHTS: readonly Spot[] = [
  { id: 'lake.miroir', name: 'Le Miroir', kind: 'sight', region: 'miroir', x: 5760, z: -2150, note: 'Le bac est à pied', tag: 's', aside: [-6, 54] },
  { id: 'soeurs', name: 'Les Trois Sœurs', kind: 'sight', region: 'miroir', x: 7130, z: -1870, note: 'Ne se parlent plus', tag: 's', aside: [-62, -40] },
  { id: 'pont-des-midis', name: 'Le pont des Midis', kind: 'sight', region: 'marches', x: 2760, z: -2222, note: 'Haut', tag: 's', aside: [-44, 38] },
  { id: 'tunnel-de-la-crete', name: 'Le tunnel de la Crête', kind: 'sight', region: 'cuvette', x: 1080, z: -2430, note: 'Phares !', tag: 's', aside: [48, 34] },
  { id: 'lake.lac-blanc', name: 'Le Lac Blanc', kind: 'sight', region: 'lac-blanc', x: -1800, z: -4350, note: 'Pour le bleu, voir la carte', tag: 's', aside: [10, 62] },
  { id: 'pont-du-gue', name: 'Le pont du Gué', kind: 'sight', region: 'dunes', x: 5254, z: 530, note: 'Tient', tag: 's', aside: [56, 30] },
];
export const SPOTS: readonly Spot[] = [
  ...PLACES.filter(({ id }) => id in WORDS).map(({ id, name, x, z }): Spot => { const [region, note, after, tag, aside, desk] = WORDS[id]; return { id, name, kind: 'place', region, x, z, note, after, tag, aside, desk }; }),
  // A place of the plan with no word here yet is on the map all the same.
  ...PLACES.filter(({ id }) => !(id in WORDS)).map(({ id, name, x, z }): Spot => ({ id, name, kind: 'place', region: 'marches', x, z, note: '', tag: 's', aside: [0, -34] })),
  ...SIGHTS,
  ...LOOKOUTS.filter(({ id }) => id in VIEWS).map(({ id, name, x, z }): Spot => ({ id: `view.${id}`, name, kind: 'view', region: VIEWS[id][0], x, z, note: VIEWS[id][1], tag: 's', aside: [0, 20] })),
  ...RAMPS.filter(({ id }) => id in JUMPS).map(({ id, x, z }): Spot => ({ id: `jump.${id}`, name: JUMPS[id][0], kind: 'jump', region: JUMPS[id][1], x, z, note: JUMPS[id][2], tag: 's', aside: [0, 22] })),
];
export const spotOf = (id: string | null): Spot | undefined => SPOTS.find((one) => one.id === id);

/** Missions, and what is done besides (`side`). `at`: a place of the list above. The missions add their own with `addJobs`. */
export interface Job { id: string; name: string; at: string; side?: boolean }
export const JOBS: Job[] = [
  { id: 'first-delivery', name: 'La première livraison', at: 'trois-gouttes' },
  { id: 'upside-down-mill', name: 'Faire tourner le moulin', at: 'moulin' },
  { id: 'last-train', name: 'Le train de midi', at: 'train' },
  { id: 'sunken-post', name: 'La levée du lundi', at: 'poste-engloutie' },
  { id: 'dam-root', name: 'Une racine au barrage', at: 'barrage' },
  { id: 'roots-bistro', name: 'La table de Zélie', at: 'bistrot' },
  { id: 'flat-tyre', name: 'Un pneu pour Pneu-Crevé', at: 'pneu-creve', side: true },
  { id: 'salt-line', name: 'Le Miroir d’un trait', at: 'lake.miroir', side: true },
  { id: 'dune-round', name: 'Le tour des Dunes', at: 'moulin', side: true },
];
export const addJobs = (jobs: readonly Job[]): void => { for (const job of jobs) { const at = JOBS.findIndex(({ id }) => id === job.id); if (at < 0) JOBS.push(job); else JOBS[at] = job; } };

/** Somebody spoke of a place: it is seen from afar on the map, and the sheet opens as far as it. Nothing for what is already known. */
export function hearOf(save: Save, id: string): void {
  const spot = spotOf(id), track = spot ? null : TRACK_ENDS.get(id);
  if (spot) { const { west, south } = foldOf(spot.x, spot.z); save.unfold(SHEET.id, west, south); save.spot(id); } else if (track) { const { west, south } = foldOf(track[0], track[1]); save.unfold(SHEET.id, west, south); save.spot(id); }
}
/** Where a track leaves the road: all that is known of it when somebody only spoke of it. */
const TRACK_ENDS = new Map(ROADS.filter(({ kind }) => kind === 'track').map(({ id, points }) => [id, points[0]]));

/** What is picked up along the way. `save.collect(kind, id)`. */
export interface Collection { kind: string; name: string; items: readonly (readonly [id: string, name: string])[] }
export const COLLECTIONS: Collection[] = [
  { kind: 'postcards', name: 'Cartes postales', items: LOOKOUTS.map(({ id, name }) => [id, name] as const) },
  { kind: 'menus', name: 'Menus', items: [['trois-gouttes', 'Les Trois-Gouttes'], ['pneu-creve', 'Pneu-Crevé'], ['ombre-payante', 'L’Ombre Payante'], ['bistrot', 'Le bistrot des Racines']] },
  { kind: 'plates', name: 'Plaques', items: [['garage', 'Le garage de Pete'], ['miroir', 'Le Miroir'], ['ravin', 'Le fond du canyon'], ['dunes', 'Les Dunes'], ['corolle', 'La Corolle']] },
  { kind: 'songs', name: 'Chansons', items: [['route', 'La Grande Route'], ['sel', 'Le raccourci du Sel'], ['midi', 'La voie du Midi'], ['marches', 'Les Marches'], ['cuvette', 'La Cuvette'], ['poste-9', 'Poste 9']] },
];
export interface RecordInfo { name: string; title: string; unit: 'm' | 's' | 'km/h' | ''; low?: boolean }
export const RECORDS: (Omit<RecordInfo, 'title'> & { id: string })[] = [
  ...RAMPS.filter(({ id }) => id in JUMPS).map(({ id }) => ({ id, name: JUMPS[id][0], unit: 'm' as const })),
  { id: 'salt-speed', name: 'Vitesse sur le sel', unit: 'km/h' }, { id: 'garage-corolle', name: 'Garage – Corolle', unit: 's', low: true },
];
/** « 41,5 m », « 12 min 08 ». */
export function measure(value: number, unit: RecordInfo['unit']): string {
  if (unit === 's') return value >= 60 ? `${Math.floor(value / 60)} min ${String(Math.floor(value % 60)).padStart(2, '0')}` : `${value.toFixed(1).replace('.', ',')} s`;
  return `${(value >= 100 || Number.isInteger(value) ? Math.round(value).toString() : value.toFixed(1)).replace('.', ',')}${unit && ` ${unit}`}`;
}
export const SIGN_NAMES: Record<Sign, string> = { cross: 'Croix', drop: 'Goutte', star: 'Étoile', skull: 'Danger' };
