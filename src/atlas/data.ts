import { LOOKOUTS, PLACES, RAMPS } from '../canton/plan';
import type { Sign } from './save';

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
  /** Where the label goes, and where the pencil goes: tenths of the width of a label, from the place. */
  tag: readonly [x: number, y: number]; aside: readonly [x: number, y: number];
}
type Words = [region: RegionId, note: string, after: string | undefined, tag: readonly [number, number], aside: readonly [number, number]];
const WORDS: Record<string, Words> = {
  garage: ['miroir', 'Chez moi', undefined, [0, -4.4], [0, 4.6]],
  'pneu-creve': ['miroir', 'Encore un', 'Rustiné', [-6.6, 0], [-6.4, 4.4]],
  'trois-gouttes': ['miroir', 'Zéro goutte', 'Trois. J’ai compté', [0, 3.6], [6.6, 1.4]],
  corolle: ['cuvette', 'Prendre du pain', undefined, [0, 7.4], [-9, 6.4]],
  'arrose-toi': ['lac-blanc', 'Avec quoi ?', 'Avec ça', [0, -3.6], [6.8, -2.2]],
  'ombre-payante': ['lac-blanc', 'Trop cher', 'Toujours trop cher', [0, 3.6], [0, 7.6]],
  train: ['marches', 'En retard', 'À l’heure, onze ans après', [6.8, -0.6], [6.4, 3.8]],
  'poste-engloutie': ['dunes', 'Sonner fort', 'Levée de onze heures', [0, 3.6], [-6.8, 0.4]],
  moulin: ['dunes', 'Le bon sens ?', 'Celui-là', [0, 3.6], [-6.4, 0]],
  barrage: ['marches', 'A tout bu', 'Rend un peu', [0, -4.2], [6.6, -1.6]],
  bistrot: ['lac-blanc', 'La tache vient de là', undefined, [-6.8, 0], [-6.4, 4.2]],
};
const VIEWS: Record<string, [RegionId, string]> = { seuil: ['miroir', 'Tous les matins'], miroir: ['miroir', 'Fermer un œil'], relais: ['miroir', 'Jolie panne'], pont: ['marches', 'Ne pas baisser les yeux'], balcon: ['cuvette', 'S’asseoir ici'], barrage: ['marches', 'Rien à droite, rien à gauche'], col: ['cuvette', 'Freins ?'] };
const JUMPS: Record<string, [string, RegionId, string]> = { 'saut-du-gue': ['Le saut du Gué', 'dunes', 'À refaire'], 'saut-de-la-crete': ['Le saut de la Crête', 'cuvette', 'Colis fragile : non'], 'saut-du-sel': ['Le saut du Sel', 'miroir', 'Chapeau perdu'], 'saut-des-dunes': ['Le saut des Dunes', 'dunes', 'Sable partout'] };
const SIGHTS: readonly Spot[] = [
  { id: 'lake.miroir', name: 'Le Miroir', kind: 'sight', region: 'miroir', x: 5760, z: -2150, note: 'Le bac est à pied', tag: [0, 0], aside: [-1, 4] },
  { id: 'soeurs', name: 'Les Trois Sœurs', kind: 'sight', region: 'miroir', x: 7130, z: -1870, note: 'Ne se parlent plus', tag: [0, 0], aside: [-2.4, 3.4] },
  { id: 'pont-des-midis', name: 'Le pont des Midis', kind: 'sight', region: 'marches', x: 2760, z: -2222, note: 'Haut', tag: [0, 0], aside: [4.6, 2.6] },
  { id: 'tunnel-de-la-crete', name: 'Le tunnel de la Crête', kind: 'sight', region: 'cuvette', x: 1080, z: -2430, note: 'Phares !', tag: [0, 0], aside: [3.4, 3] },
  { id: 'lake.lac-blanc', name: 'Le Lac Blanc', kind: 'sight', region: 'lac-blanc', x: -1800, z: -4350, note: 'Pour le bleu, voir la carte', tag: [0, 0], aside: [0, 1.6] },
  { id: 'pont-du-gue', name: 'Le pont du Gué', kind: 'sight', region: 'dunes', x: 5254, z: 530, note: 'Tient', tag: [0, 0], aside: [3.6, -1.6] },
];
export const SPOTS: readonly Spot[] = [
  ...PLACES.filter(({ id }) => id in WORDS).map(({ id, name, x, z }): Spot => { const [region, note, after, tag, aside] = WORDS[id]; return { id, name, kind: 'place', region, x, z, note, after, tag, aside }; }),
  // A place of the plan with no word here yet is on the map all the same.
  ...PLACES.filter(({ id }) => !(id in WORDS)).map(({ id, name, x, z }): Spot => ({ id, name, kind: 'place', region: 'marches', x, z, note: '', tag: [0, 3.6], aside: [0, 7] })),
  ...SIGHTS,
  ...LOOKOUTS.filter(({ id }) => id in VIEWS).map(({ id, name, x, z }): Spot => ({ id: `view.${id}`, name, kind: 'view', region: VIEWS[id][0], x, z, note: VIEWS[id][1], tag: [0, 0], aside: [0, 3.4] })),
  ...RAMPS.filter(({ id }) => id in JUMPS).map(({ id, x, z }): Spot => ({ id: `jump.${id}`, name: JUMPS[id][0], kind: 'jump', region: JUMPS[id][1], x, z, note: JUMPS[id][2], tag: [0, 0], aside: [0, 3.2] })),
];
export const spotOf = (id: string | null): Spot | undefined => SPOTS.find((one) => one.id === id);

/** Missions, and what is done besides (`side`). `at`: a place of the list above. The missions add their own with `addJobs`. */
export interface Job { id: string; name: string; at: string; side?: boolean }
export const JOBS: Job[] = [
  { id: 'first-delivery', name: 'La première livraison', at: 'trois-gouttes' },
  { id: 'flat-tyre', name: 'Un pneu pour Pneu-Crevé', at: 'pneu-creve' },
  { id: 'last-train', name: 'Le train de midi', at: 'train' },
  { id: 'dam-root', name: 'Une racine au barrage', at: 'barrage' },
  { id: 'sunken-post', name: 'La levée du lundi', at: 'poste-engloutie', side: true },
  { id: 'salt-line', name: 'Le Miroir d’un trait', at: 'lake.miroir', side: true },
  { id: 'mill-round', name: 'Le tour du moulin', at: 'moulin', side: true },
];
export const addJobs = (jobs: readonly Job[]): void => { for (const job of jobs) { const at = JOBS.findIndex(({ id }) => id === job.id); if (at < 0) JOBS.push(job); else JOBS[at] = job; } };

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
  { id: 'salt-speed', name: 'Vitesse sur le sel', unit: 'km/h' }, { id: 'garage-corolle', name: 'Du garage à La Corolle', unit: 's', low: true },
];
/** « 41,5 m », « 12 min 08 ». */
export function measure(value: number, unit: RecordInfo['unit']): string {
  if (unit === 's') return value >= 60 ? `${Math.floor(value / 60)} min ${String(Math.floor(value % 60)).padStart(2, '0')}` : `${value.toFixed(1).replace('.', ',')} s`;
  return `${(value >= 100 || Number.isInteger(value) ? Math.round(value).toString() : value.toFixed(1)).replace('.', ',')}${unit && ` ${unit}`}`;
}
export const SIGN_NAMES: Record<Sign, string> = { cross: 'Croix', drop: 'Goutte', star: 'Étoile', skull: 'Danger' };
