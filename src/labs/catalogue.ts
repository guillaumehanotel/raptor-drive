/** Every lab, in the order of the portal. `load` gives a module with `open()`: nothing of a lab is fetched before it is chosen. */
export interface Lab {
  id: string;
  name: string;
  /** What can be done there. */
  about: string;
  state: 'Jouable' | 'À explorer' | 'Essai';
  /** Starting points, as addresses. */
  links?: [label: string, query: string][];
  /** Prefixes of what it keeps in localStorage: erased by « Réinitialiser ». */
  keeps?: string[];
  /** Listed in the portal only once it stands. */
  ready?: boolean;
  load(): Promise<{ open(): Promise<void> | void }>;
}

export const LABS: Lab[] = [
  { id: 'first-delivery', name: 'La première livraison', about: 'Du garage de Pete aux Trois-Gouttes : une route, un relais à sec, un bocal.', state: 'Jouable', ready: true, links: [['Au garage', 'step=call'], ['Au relais', 'step=relay'], ['Après l’eau', 'step=after']], keeps: ['jpl-pilot'], load: () => import('./pilot') },
  { id: 'restoration-lab', name: 'Le relais à réhabiliter', about: 'Une station à sec, de la première racine au premier pain.', state: 'Jouable', ready: true, links: [['À sec', 'state=0&view=picture'], ['Réhabilité, au soir', 'state=3&view=picture&hour=19.35']], keeps: ['jpl-relay'], load: () => import('./restoration') },
  { id: 'city-lab', name: 'Trois villes', about: 'La Corolle, Les Balcons et Port-à-Sec.', state: 'À explorer', ready: true, links: [['La rue de l’Horloge', 'city=corolla&view=street'], ['La même, abandonnée', 'city=corolla&view=street&state=ruin'], ['La Corolle vue d’avion', 'city=corolla&view=above'], ['L’arrivée aux Balcons', 'city=balcons&view=arrival'], ['L’arrivée à Port-à-Sec', 'city=port&view=arrival']], load: () => import('./city') },
  { id: 'architecture-lab', name: 'Bâtiments', about: 'Les pièces dont les villes sont faites, réglables une à une.', state: 'Jouable', ready: true, links: [['La gamme', 'piece=all&hour=17'], ['La boulangerie, au soir', 'piece=bakery&hour=19.2']], load: () => import('./architecture') },
  { id: 'world-lab', name: 'Carte du monde fini', about: 'Un monde avec des bords : routes, villes, distances et durées de trajet, à visiter sur place.', state: 'À explorer', ready: true, links: [['Douze cartes à comparer', 'gallery=1'], ['Les Balcons, au volant', 'map=carrefour&visit=-9850,-2350&mode=drive'], ['Les hauteurs', 'style=heights']], keeps: ['jpl-realm'], load: () => import('./world') },
  { id: 'adventure-lab', name: 'Les outils de Pete', about: 'Grappin, treuil, objets à porter, épines, réserve d’eau et un parcours chronométré.', state: 'Jouable', ready: true, links: [['Le parcours', 'at=course'], ['Treuil et lasso', 'at=winch'], ['Le stand d’épines', 'at=range'], ['Le bassin', 'at=water']], keeps: ['jpl-tools'], load: () => import('./adventure') },
  { id: 'driving-lab', name: 'Conduite du mode Histoire', about: 'Un boost qui se vide, des tournées et des chronos.', state: 'Jouable', ready: true, links: [['Le canyon', 'round=canyon'], ['Les dunes', 'round=dunes'], ['Le lac salé', 'round=salt']], keeps: ['jpl-driving'], load: () => import('./driving') },
  { id: 'garage-lab', name: 'Le garage de Pete', about: 'Entrer en voiture, lever le véhicule, lire la carte, dormir dans le hamac.', state: 'Jouable', ready: true, keeps: ['jpl-garage'], links: [['De nuit', 'hour=21.5'], ['Sur le pont', 'mode=orbit&lift=1&hour=12'], ['Le coin de Pete', 'mode=walk&at=bed&hour=19.5']], load: () => import('./garage') },
];
