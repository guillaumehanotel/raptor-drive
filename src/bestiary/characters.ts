import type { Cry, Voice } from '../breeds';

/** Who walks with whom: the common ones, then the two fierce bands. */
export type Band = 'common' | 'nervous' | 'heavy';

/** What a creature is like to meet. How it looks and moves is in its file; this is only for the rules of the game. */
export interface Character {
  /** Its file in public/models/bestiary. */
  id: string;
  band: Band;
  /** m/s after its prey. */
  rush: number;
  /** Bullets it takes. */
  hits: number;
  /** What it leaves when hit, among the saps of the game. */
  sap: number;
}

export const CHARACTERS: readonly Character[] = [
  { id: 'leek', band: 'common', rush: 2.6, hits: 1, sap: 1 },
  { id: 'corn', band: 'common', rush: 2.1, hits: 1, sap: 3 },
  { id: 'aubergine', band: 'nervous', rush: 4.2, hits: 2, sap: 2 },
  { id: 'onion', band: 'nervous', rush: 4.6, hits: 1, sap: 1 },
  { id: 'pepper', band: 'nervous', rush: 5.4, hits: 1, sap: 2 },
  { id: 'pumpkin', band: 'heavy', rush: 1.9, hits: 4, sap: 3 },
  { id: 'watermelon', band: 'heavy', rush: 3.6, hits: 3, sap: 2 },
  { id: 'artichoke', band: 'heavy', rush: 2.9, hits: 3, sap: 1 },
];

interface Manner {
  sight: number;
  grip: number;
  pack: [number, number];
  sturdy: number; // m/s
  heavy: number;
  agile: number;
  flank?: number;
  flock?: number;
  roars?: number;
  voices: { growl: Voice; roar?: Voice; attack?: Voice; cry: Cry };
}

export const MANNERS: Record<Band, Manner> = {
  common: { sight: 36, grip: 4, pack: [3, 7], sturdy: 10 / 3.6, heavy: 0, agile: 4, flock: 0.5, voices: { growl: 'creak', attack: 'creak', cry: 'crack' } },
  nervous: { sight: 46, grip: 12, pack: [4, 8], sturdy: 9 / 3.6, heavy: 0.1, agile: 7, flank: 0.7, roars: 0.3, voices: { growl: 'chitter', roar: 'hiss', attack: 'chitter', cry: 'snap' } },
  heavy: { sight: 42, grip: 14, pack: [2, 4], sturdy: 20 / 3.6, heavy: 0.7, agile: 2.2, roars: 0.75, voices: { growl: 'snort', roar: 'bellow', attack: 'snort', cry: 'squelch' } },
};
