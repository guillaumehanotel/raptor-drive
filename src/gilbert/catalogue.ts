/** What Gilbert builds beside the start, what he writes in front of it, and what he remembers. Nothing here needs a screen. */

export type Usual = 'crates' | 'cards' | 'bowling' | 'castle' | 'bottles' | 'kapla' | 'dominoes' | 'wall' | 'cartons' | 'toilets' | 'inflatable' | 'eiffel' | 'tires' | 'wedding' | 'vases'
  | 'roadworks' | 'record' | 'speeding' | 'museum' | 'inspection' | 'pleading';
export type Rare = 'five-hundred' | 'gold' | 'tiny' | 'runaway' | 'inverted' | 'early' | 'giant' | 'sick';
export type SetId = Usual | Rare;

/** The board in front, one line after the other. */
export const BOARDS: Record<SetId, string[]> = {
  crates: ['146 JOURS', 'SANS ACCIDENT'],
  cards: ['MERCI DE', 'NE PAS SOUFFLER'],
  bowling: ['BOWLING', 'MUNICIPAL'],
  castle: ['PATRIMOINE', 'DE L’UNESCO'],
  bottles: ['CONSIGNE', '0,10 €'],
  kapla: ['3 ANS', 'DE TRAVAIL'],
  dominoes: ['NE PAS TOUCHER', 'LE PREMIER'],
  wall: ['MUR', 'INFRANCHISSABLE'],
  cartons: ['FRAGILE'],
  toilets: ['OCCUPÉ'],
  inflatable: ['INTERDIT AUX PLUS', 'DE 12 ANS'],
  eiffel: ['PARIS', '8 642 KM'],
  tires: ['CENTRE DE', 'RECYCLAGE'],
  wedding: ['VIVE', 'LES MARIÉS'],
  vases: ['VOUS CASSEZ,', 'VOUS PAYEZ'],
  roadworks: ['TRAVAUX EN COURS', 'Début : mars 1998', 'Fin prévue : juin 1998'],
  record: ['RECORD DU MONDE', 'Plus grande pyramide de caisses', 'Homologation dans 00:00:15'],
  speeding: ['LA VITESSE TUE', 'Votre vitesse : 0 km/h'],
  museum: ['MUSÉE', 'DU DÉSERT'],
  inspection: ['CONTRÔLE', 'TECHNIQUE'],
  pleading: ['Merci de contourner', 'les caisses.'],
  'five-hundred': ['506 CAISSES', 'RANGÉES'],
  gold: ['OR MASSIF', 'NE PAS TOUCHER'],
  tiny: ['ZONE DANGEREUSE', 'Périmètre de sécurité'],
  runaway: ['CAISSES', 'CRAINTIVES'],
  inverted: ['STABLE', 'NE PAS VÉRIFIER'],
  early: ['CAISSES', 'NERVEUSES'],
  giant: ['1 CAISSE'],
  sick: ['GILBERT EST EN', 'ARRÊT MALADIE'],
};
export const PLEAS = [['Merci de contourner', 'les caisses.'], ['Elles viennent', 'd’être rangées.'], ['Gilbert y a passé', 'la matinée.'], ['S’il vous plaît.'], ['Bon…']];

const euros = new Intl.NumberFormat('fr', { style: 'currency', currency: 'EUR' });
const round = new Intl.NumberFormat('fr', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
/** What stands beside the start. After five in a row Gilbert straps his crates, later he pours concrete. */
export interface Drawn { id: SetId; reinforced?: 'straps' | 'concrete' }
export const wordsOf = ({ id, reinforced }: Drawn): string[] => (reinforced === 'straps' ? ['PYRAMIDE', 'RENFORCÉE'] : reinforced ? ['PYRAMIDE', 'EN BÉTON'] : BOARDS[id]);

/** What the game says once it is on the ground. `down`: how many of its pieces are, `early`: within the first 15 seconds. */
export function verdict({ id, reinforced }: Drawn, down: number, early = false): string[] {
  if (reinforced) return [reinforced === 'straps' ? 'Renforts insuffisants.' : 'Le béton n’a pas tenu.'];
  switch (id) {
    case 'crates': return ['0 jour sans accident'];
    case 'cards': return ['Vous avez soufflé.'];
    case 'bowling': return down >= 10 ? ['Strike !'] : [down > 1 ? `${down} quilles` : '1 quille'];
    case 'castle': return ['Patrimoine déclassé.'];
    case 'bottles': return [`Consigne : ${euros.format(down * 0.1)}`];
    case 'kapla': return ['3 ans et 1 seconde de travail'];
    case 'dominoes': return ['C’était le premier.'];
    case 'wall': return ['Mur franchi.'];
    case 'cartons': return ['C’était écrit dessus.'];
    case 'toilets': return ['C’était occupé.'];
    case 'inflatable': return ['Âge estimé : plus de 12 ans'];
    case 'eiffel': return ['Paris : 0 km'];
    case 'tires': return ['Recyclage terminé.'];
    case 'wedding': return ['Oui, je le veux.'];
    case 'vases': return [`Facture : ${round.format(down * 48300)}`];
    case 'roadworks': return ['Livraison du chantier dans les délais.'];
    case 'record': return [early ? 'Tentative invalidée.' : 'Record détruit.'];
    case 'speeding': return ['Message bien reçu.'];
    case 'museum': return ['Sans titre, 2026', 'Installation contemporaine', '1 200 000 €'];
    case 'inspection': return ['Défauts constatés : 37', 'Avis favorable.'];
    case 'pleading': return ['Gilbert a quitté la partie.'];
    case 'five-hundred': return ['506 caisses à ranger'];
    case 'gold': return ['Cours de l’or : en baisse'];
    case 'tiny': return ['Danger écarté.'];
    case 'runaway': return ['Caisse rattrapée.'];
    case 'inverted': return ['Vérification effectuée.'];
    case 'early': return ['Elles ont préféré partir.'];
    case 'giant': return ['100 caisses'];
    case 'sick': return ['Bon rétablissement, Gilbert.'];
  }
}

const NOTES: [number, string][] = [
  [0, 'Merci de respecter mon travail.'], [1, 'Je viens de tout remettre.'], [2, 'Encore vous ?'], [3, 'Vous n’avez pas une autre route ?'],
  [5, 'J’ai posé ma journée pour ça.'], [7, 'J’ai prévenu la direction.'], [10, 'La direction s’en fout.'], [15, 'J’ai demandé ma mutation.'],
  [20, 'Mutation refusée.'], [25, 'J’ai mis du béton cette fois.'], [30, 'Je vous attends.'], [50, 'Aujourd’hui, c’est moi qui conduis.'], [51, 'Merci de respecter mon travail.'],
];
/** What Gilbert writes, from how many of his works were wrecked. */
export const noteFor = (destroyed: number): string => NOTES.filter(([from]) => from <= destroyed).at(-1)![1];
/** The day he takes the wheel. */
export const DRIVES_AT = 50;

const RARE: [Rare, number][] = [['five-hundred', 0.05], ['gold', 0.03], ['tiny', 0.02], ['runaway', 0.02], ['inverted', 0.01], ['early', 0.01], ['giant', 0.005], ['sick', 0.005]];
export const USUAL: Usual[] = ['crates', 'cards', 'bowling', 'castle', 'bottles', 'kapla', 'dominoes', 'wall', 'cartons', 'toilets', 'inflatable', 'eiffel', 'tires', 'wedding', 'vases', 'roadworks', 'record', 'speeding', 'museum', 'inspection', 'pleading'];
export const SETS: SetId[] = [...USUAL, ...RARE.map(([id]) => id)];

export interface Memory {
  destroyed: number;
  /** How many were wrecked one after the other, none spared. */
  row: number;
  /** The usual ones already shown: none comes twice before all have. */
  seen: Usual[];
}
export const FRESH: Memory = { destroyed: 0, row: 0, seen: [] };
/** In a row, before Gilbert straps his crates. */
const PATIENCE = 5;
const CONCRETE_AT = 25;

const whole = (n: unknown): number => (Number.isInteger(n) && (n as number) >= 0 ? n as number : 0);
/** From what the browser kept, whatever it is. */
export function recall(text: string | null): Memory {
  try {
    const { destroyed, row, seen } = JSON.parse(text ?? '') as Memory;
    return { destroyed: whole(destroyed), row: whole(row), seen: Array.isArray(seen) ? USUAL.filter((id) => seen.includes(id)) : [] };
  } catch { return { ...FRESH, seen: [] }; }
}
export const wrecked = (memory: Memory): Memory => ({ ...memory, destroyed: memory.destroyed + 1, row: memory.row + 1 });
/** Somebody drove away and left it standing. */
export const left = (memory: Memory): Memory => ({ ...memory, row: 0 });

/** The next work, and what is remembered of it. The very first one is the pyramid: one has to know Gilbert before he goes mad. */
export function draw(memory: Memory, roll: () => number): { drawn: Drawn; memory: Memory } {
  const { destroyed, row, seen } = memory;
  if (!seen.length && !destroyed) return { drawn: { id: 'crates' }, memory: { ...memory, seen: ['crates'] } };
  if (destroyed === DRIVES_AT) return { drawn: { id: 'crates' }, memory };
  if (destroyed === CONCRETE_AT) return { drawn: { id: 'crates', reinforced: 'concrete' }, memory };
  if (row && row % PATIENCE === 0) return { drawn: { id: 'crates', reinforced: 'straps' }, memory };
  let chance = roll();
  for (const [id, share] of RARE) if ((chance -= share) < 0) return { drawn: { id }, memory };
  const last = seen.at(-1), fresh = USUAL.filter((id) => !seen.includes(id)), bag = fresh.length ? fresh : USUAL.filter((id) => id !== last);
  const id = bag[Math.min(bag.length - 1, Math.floor(roll() * bag.length))];
  return { drawn: { id }, memory: { ...memory, seen: fresh.length ? [...seen, id] : [id] } };
}
