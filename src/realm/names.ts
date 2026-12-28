import type { Kind } from '../atlas';
import type { Category, Desert } from './config';

// The towns are those of docs/univers/villes.md. Villages and relays are proposals, in the same tone.
export const TOWNS: Record<Desert, string> = {
  mojave: 'Midi-Moins-Cinq', arizona: 'Contre-Pente', sahara: 'Bis', atacama: 'Tribord', namib: 'La Souche', outback: 'Poste 9',
};
export const VILLAGES: Record<Desert, [string, string]> = {
  mojave: ['Les Pommes', 'Arrose-Toi'], arizona: ['Trois-Marches', 'L’Écho'], sahara: ['Dune-Dernière', 'Puits-Perdu'],
  atacama: ['Grain-de-Sel', 'Les Mâts'], namib: ['Bois-Debout', 'La Feuille-Morte'], outback: ['Clou-Rouillé', 'Boulon-sur-Rien'],
};
export const RELAYS: Record<Desert, string[]> = {
  mojave: ['Le Radiateur', 'La Soif de Midi', 'Pneu-Crevé', 'Le Bon Terreau', 'L’Ombre Payante', 'Chez Personne', 'Le Bouchon', 'La Pompe à Rien'],
  arizona: ['Le Frein-Moteur', 'La Corniche', 'Virage-Tante-Agave', 'Le Seau-qui-Monte', 'Bout-de-Corde', 'La Troisième', 'Vertige', 'Le Genou'],
  sahara: ['La Pelle', 'Mirage-Comptant', 'Sable-Compris', 'La Dernière Bâche', 'Le Thé Tiède', 'Demi-Tour', 'La Boussole', 'Le Coup de Vent'],
  atacama: ['L’Ancre', 'Marée-Basse', 'La Bouée', 'Croûte-de-Sel', 'Le Hublot', 'Sans-Vague', 'Capitaine-Poussière', 'Le Flotteur'],
  namib: ['L’Écorce', 'Le Grand Silence', 'Racine-Carrée', 'Le Rondin', 'Bonne-Nuit', 'Le Vieux Tronc', 'Sève-Froide', 'Le Creux'],
  outback: ['L’Enclume', 'Le Wagon', 'La Vis sans Fin', 'Tôle-Ondulée', 'Le Marteau', 'Cambouis', 'Fin-de-Rails', 'Le Boulon d’Or'],
};
export const ZONES = ['La Grande Soif', 'Les Violettes', 'La Gueule', 'Le Bain Mort', 'La Toux', 'Le Champ qui Tire', 'La Fièvre', 'L’Appétit'];

/** What the places of the generator become. Fuel and truck stops become relays. */
export const SCENERY: Partial<Record<Kind, [Category, string]>> = {
  pump: ['works', 'Champ de pompage'], depot: ['works', 'Dépôt'], plant: ['works', 'Usine'], pipes: ['works', 'Chantier de buses'], wind: ['works', 'Éoliennes'], silo: ['works', 'Silo'],
  radar: ['works', 'Station radar'], railyard: ['works', 'Gare de fret'], aqueduct: ['works', 'Aqueduc'], base: ['ruin', 'Base fermée'], airfield: ['challenge', 'Piste d’aérodrome'],
  ships: ['wreck', 'Navires échoués'], crash: ['wreck', 'Avion écrasé'], boneyard: ['wreck', 'Cimetière d’avions'], scrapyard: ['wreck', 'Casse'], rail: ['wreck', 'Train abandonné'],
  ruins: ['ruin', 'Ville en ruine'], pyramid: ['ruin', 'Pyramide'], fossil: ['ruin', 'Ossements géants'], camp: ['ruin', 'Camp déserté'],
  viewpoint: ['view', 'Belvédère'], stunts: ['challenge', 'Terrain de cascades'], jump: ['challenge', 'Tremplin'], bivouac: ['secret', 'Bivouac'], scene: ['secret', 'Traces'], oasis: ['anomaly', 'Oasis'],
};

/** « Casse du Radiateur », « Pyramide d’Arrose-Toi ». */
export function of(name: string): string {
  if (name.startsWith('Les ')) return `des ${name.slice(4)}`;
  if (name.startsWith('Le ')) return `du ${name.slice(3)}`;
  if (name.startsWith('La ') || name.startsWith('L’')) return `de ${name[0].toLowerCase()}${name.slice(1)}`;
  return /^[aeiouyéèêàâôîh]/i.test(name) ? `d’${name}` : `de ${name}`;
}
export const slug = (name: string): string => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^(les |le |la |l’)/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
