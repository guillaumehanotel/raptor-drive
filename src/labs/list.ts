/** Every page to try something apart from the game, for the portal and for the settings. Only words here: the settings carry it into the game. */
export interface Lab {
  id: string;
  group: 'Mode Aventure' | 'Créatures' | 'Réglages du jeu';
  name: string;
  /** What can be done there. */
  about: string;
  state: 'Jouable' | 'À explorer' | 'Essai';
  /** Its address when it is not one of those of labs.html (`src/labs/catalogue.ts`). */
  page?: string;
  /** Starting points, as addresses. */
  links?: [label: string, query: string][];
  /** Prefixes of what it keeps in localStorage: erased by « Réinitialiser ». */
  keeps?: string[];
}

export const addressOf = ({ id, page }: Lab): string => page ?? `labs.html?${id}`;
/** Taken by tools/build-lab-cards.mjs for those which are not in labs.html. */
export const pictureOf = ({ id }: Lab): string => `labs/${id}.webp`;

export const LABS: Lab[] = [
  { id: 'first-delivery', group: 'Mode Aventure', name: 'La première livraison', about: 'Du téléphone de Pete aux Trois-Gouttes, puis la tournée du pain, dans le premier canton.', state: 'Jouable', links: [['Au garage', 'step=call'], ['Au relais', 'step=relay'], ['Après l’eau', 'step=after']], keeps: ['jpl-canton', 'jpl-heard'] },
  { id: 'restoration-lab', group: 'Mode Aventure', name: 'Le relais à réhabiliter', about: 'Une station à sec, de la première racine au premier pain.', state: 'Jouable', links: [['À sec', 'state=0&view=picture'], ['Réhabilité, au soir', 'state=3&view=picture&hour=19.35']], keeps: ['jpl-relay'] },
  { id: 'city-lab', group: 'Mode Aventure', name: 'Trois villes', about: 'La Corolle, Les Balcons et Port-à-Sec.', state: 'À explorer', links: [['La rue de l’Horloge', 'city=corolla&view=street'], ['La même, abandonnée', 'city=corolla&view=street&state=ruin'], ['La Corolle vue d’avion', 'city=corolla&view=above'], ['L’arrivée aux Balcons', 'city=balcons&view=arrival'], ['L’arrivée à Port-à-Sec', 'city=port&view=arrival']] },
  { id: 'architecture-lab', group: 'Mode Aventure', name: 'Studio d’architecture', about: 'Une typologie, plusieurs plans côte à côte : matière, usure, corruption, silhouettes, favoris.', state: 'À explorer', links: [['Trois maisons', 'type=house&compare=plan'], ['Avant / après', 'type=house&compare=state']] },
  { id: 'world-lab', group: 'Mode Aventure', name: 'Carte du monde fini', about: 'Un monde avec des bords : routes, villes, distances et durées de trajet, à visiter sur place.', state: 'À explorer', links: [['Douze cartes à comparer', 'gallery=1'], ['Les Balcons, au volant', 'map=carrefour&visit=-9850,-2350&mode=drive'], ['Les hauteurs', 'style=heights']], keeps: ['jpl-realm'] },
  { id: 'adventure-lab', group: 'Mode Aventure', name: 'Les outils de Pete', about: 'Grappin, treuil, objets à porter, épines, réserve d’eau et un parcours chronométré.', state: 'Jouable', links: [['Le parcours', 'at=course'], ['Treuil et lasso', 'at=winch'], ['Le stand d’épines', 'at=range'], ['Le bassin', 'at=water']], keeps: ['jpl-tools'] },
  { id: 'driving-lab', group: 'Mode Aventure', name: 'Conduite du mode Histoire', about: 'Un boost qui se vide, des tournées et des chronos.', state: 'Jouable', links: [['Le canyon', 'round=canyon'], ['Les dunes', 'round=dunes'], ['Le lac salé', 'round=salt']], keeps: ['jpl-driving'] },
  { id: 'garage-lab', group: 'Mode Aventure', name: 'Le garage de Pete', about: 'Trois états du garage, treize préparations du camion à prendre sur place.', state: 'Jouable', keeps: ['jpl-home-truck-v1'], links: [['De nuit', 'hour=21.5&state=2'], ['Oublié', 'mode=orbit&state=0&view=road'], ['La caravane', 'mode=walk&view=room&hour=19.5']] },
  { id: 'creature-lab', group: 'Créatures', name: 'Labo des créatures', about: 'Une créature du Chiendent à la fois, gène par gène.', state: 'Jouable', page: 'creature-lab.html' },
  { id: 'bestiary', group: 'Créatures', name: 'Les huit Flétris', about: 'Le jeu, avec les huit devant le véhicule dès le départ.', state: 'Jouable', page: './?bestiary' },
  { id: 'audio-lab', group: 'Réglages du jeu', name: 'Labo audio', about: 'Le moteur de chaque véhicule, au régime et à la charge voulus.', state: 'Jouable', page: 'audio-lab.html' },
  { id: 'environment-lab', group: 'Réglages du jeu', name: 'Ciel et lumière', about: 'Le jeu, avec un panneau pour choisir le lieu, l’heure, la météo et les couleurs.', state: 'Jouable', page: './?environment-lab' },
];
