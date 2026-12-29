/** Every page to try something apart from the game, for the portal and for the settings. Only words here: the settings carry it into the game. */
export interface Lab {
  id: string;
  group: 'Mode Aventure' | 'Ateliers du mode Aventure' | 'Créatures' | 'Réglages du jeu';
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
  { id: 'canton-lab', page: 'labs.html?canton-lab&free', group: 'Mode Aventure', name: 'Le premier canton', about: 'Douze kilomètres de désert : trois villes, le garage, le relais et cinq situations.', state: 'Jouable', links: [['La Corolle', 'place=corolle&mode=drive'], ['Le moulin à l’envers', 'place=moulin&mode=walk'], ['Le dernier train de midi', 'place=pont&mode=walk'], ['La poste engloutie', 'place=poste-engloutie&mode=walk'], ['Le barrage', 'place=barrage&mode=drive'], ['Le bistrot des Racines', 'place=bistrot&mode=walk&hour=20']], keeps: ['jpl-canton', 'jpl-heard'] },
  { id: 'quarter-lab', group: 'Mode Aventure', name: 'La Corolle, rue de l’Horloge', about: 'Vingt maisons, un canal et le grand collecteur au bout.', state: 'À explorer', links: [['Le matin', 'hour=8&mode=walk'], ['La nuit', 'hour=21&mode=walk'], ['Au volant', 'mode=drive']] },
  { id: 'cliff-lab', group: 'Mode Aventure', name: 'Les Balcons', about: 'Une ville accrochée à la paroi d’un canyon, à pied et au volant.', state: 'À explorer', links: [['L’arrivée', 'mode=orbit&place=arrival'], ['Le vide, du pont', 'mode=orbit&place=bridge'], ['La rue du pont', 'mode=orbit&place=street']] },
  { id: 'harbour-lab', group: 'Mode Aventure', name: 'Port-à-Sec', about: 'Un port dont la mer est partie : cargos habités, marché sous la coque.', state: 'À explorer', links: [['Le marché sous la coque', 'mode=orbit&view=market'], ['Le cargo, de jour', 'mode=orbit&view=flats&hour=15.5'], ['Le cimetière des barques', 'mode=orbit&view=boats&hour=17']] },
  { id: 'restoration-lab', group: 'Mode Aventure', name: 'Le relais à réhabiliter', about: 'Une station à sec, de la première racine au premier pain.', state: 'Jouable', links: [['À sec', 'state=0&view=picture'], ['Réhabilité, au soir', 'state=3&view=picture&hour=19.35']], keeps: ['jpl-relay'] },
  { id: 'garage-lab', group: 'Mode Aventure', name: 'Le garage de Pete', about: 'Trois états du garage, treize préparations du camion à prendre sur place.', state: 'Jouable', keeps: ['jpl-home-truck-v1'], links: [['De nuit', 'hour=21.5&state=2'], ['Oublié', 'mode=orbit&state=0&view=road'], ['La caravane', 'mode=walk&view=room&hour=19.5']] },
  { id: 'architecture-lab', group: 'Mode Aventure', name: 'Studio d’architecture', about: 'Dix-huit typologies, trois plans chacune : matière, usure, corruption, silhouettes, favoris.', state: 'À explorer', links: [['Trois saloons', 'type=saloon&compare=plan'], ['Une boulangerie, avant et après', 'type=bakery&compare=state'], ['Cinq métiers', 'type=post&compare=type&count=5']], keeps: ['jpl-studio'] },
  { id: 'gallery-lab', group: 'Mode Aventure', name: 'Galerie V16 / V17', about: 'Les mêmes plans d’une version à l’autre, et les illustrations de référence.', state: 'À explorer' },
  { id: 'adventure-lab', group: 'Mode Aventure', name: 'Les outils de Pete', about: 'Grappin, treuil, objets à porter, épines, réserve d’eau et un parcours chronométré.', state: 'Jouable', links: [['Le saut du convoyeur', 'at=saut'], ['Les auvents', 'at=auvents'], ['Le combat de la pompe', 'at=pompe'], ['Le parcours', 'at=course'], ['Treuil et lasso', 'at=winch'], ['Le stand d’épines', 'at=range'], ['Le bassin', 'at=water']], keeps: ['jpl-tools'] },
  { id: 'driving-lab', group: 'Mode Aventure', name: 'Conduite du mode Histoire', about: 'Un boost qui se vide, des tournées et des chronos.', state: 'Jouable', links: [['Le canyon', 'round=canyon'], ['Les dunes', 'round=dunes'], ['Le lac salé', 'round=salt']], keeps: ['jpl-driving'] },
  { id: 'atlas-lab', group: 'Ateliers du mode Aventure', name: 'L’atlas de Pete', about: 'La carte annotée, ses lettres et sa boussole de capot, à différents moments de la partie.', state: 'Jouable' },
  { id: 'folk-lab', group: 'Ateliers du mode Aventure', name: 'Les habitants', about: 'Onze légumes, six costumes chacun, et leurs gestes.', state: 'À explorer' },
  { id: 'vehicles-lab', group: 'Ateliers du mode Aventure', name: 'Les véhicules des habitants', about: 'Six métiers sur roues, à comparer de près, à 100 m ou en ombre chinoise.', state: 'À explorer' },
  { id: 'materials-lab', group: 'Ateliers du mode Aventure', name: 'Matières', about: 'Enduits, pierres, bois et métaux, avec usure, sable et mousse.', state: 'À explorer' },
  { id: 'clay-lab', group: 'Ateliers du mode Aventure', name: 'Volumes sculptés', about: 'Les pièces du moteur d’architecture, de près et de loin.', state: 'Essai' },
  { id: 'territory-lab', group: 'Ateliers du mode Aventure', name: 'Atelier du monde', about: 'La carte du mode Histoire, dessinée à la main : calques, lieux et routes à déplacer, distances, temps de trajet, visite sur place.', state: 'À explorer', links: [['La Grande Rigole', 'world=la-grande-rigole'], ['Les pentes', 'world=la-grande-rigole&ground=slopes'], ['Sur la Grande Route, au volant', 'world=la-grande-rigole&visit=-3000,-900&mode=drive'], ['La Roue', 'world=la-roue'], ['Le Bassin', 'world=le-bassin']], keeps: ['jpl-world-'] },
  { id: 'town-lab', group: 'Ateliers du mode Aventure', name: 'Plans des villes', about: 'Une ville comme un plan : quartiers, niveaux, rues, escaliers, ascenseurs, et qui atteint chaque porte. La même ville debout, en gris, à parcourir à pied et au volant.', state: 'À explorer', links: [['Les Balcons, le plan', 'city=balcons'], ['Qui atteint chaque porte', 'city=balcons&view=access'], ['Sur le Grand Pont, à pied', 'city=balcons&visit=3200,-9450,383&mode=walk'], ['Les Balcons vus d’en haut', 'city=balcons&visit=2900,-9400&mode=orbit'], ['Par la route de l’Aqueduc, au volant', 'city=balcons&visit=3330,-8800&mode=drive'], ['La Corolle, le plan', 'city=corolle'], ['La Corolle, qui atteint quoi', 'city=corolle&view=access'], ['La Corolle, sur le quai du Bassin', 'city=corolle&visit=1000,888&mode=walk'], ['La Corolle, au volant par le Trop-Plein', 'city=corolle&visit=208,464&mode=drive'], ['La Corolle, d’en haut', 'city=corolle&visit=1000,800&mode=orbit']] },
  { id: 'world-lab', group: 'Ateliers du mode Aventure', name: 'Carte du monde fini', about: 'Un monde avec des bords : routes, villes, distances et durées de trajet, à visiter sur place.', state: 'À explorer', links: [['Douze cartes à comparer', 'gallery=1'], ['Les Balcons, au volant', 'map=carrefour&visit=-9850,-2350&mode=drive'], ['Les hauteurs', 'style=heights']], keeps: ['jpl-realm'] },
  { id: 'city-lab', group: 'Ateliers du mode Aventure', name: 'Trois villes, version 16', about: 'Les anciennes villes, gardées pour comparer.', state: 'Essai', links: [['La rue de l’Horloge', 'city=corolla&view=street'], ['La même, abandonnée', 'city=corolla&view=street&state=ruin'], ['La Corolle vue d’avion', 'city=corolla&view=above'], ['L’arrivée aux Balcons', 'city=balcons&view=arrival'], ['L’arrivée à Port-à-Sec', 'city=port&view=arrival']] },
  { id: 'creature-lab', group: 'Créatures', name: 'Labo des créatures', about: 'Une créature du Chiendent à la fois, gène par gène.', state: 'Jouable', page: 'creature-lab.html' },
  { id: 'bestiary', group: 'Créatures', name: 'Les huit Flétris', about: 'Le jeu, avec les huit devant le véhicule dès le départ.', state: 'Jouable', page: './?bestiary' },
  { id: 'audio-lab', group: 'Réglages du jeu', name: 'Labo audio', about: 'Le moteur de chaque véhicule, au régime et à la charge voulus.', state: 'Jouable', page: 'audio-lab.html' },
  { id: 'environment-lab', group: 'Réglages du jeu', name: 'Ciel et lumière', about: 'Le jeu, avec un panneau pour choisir le lieu, l’heure, la météo et les couleurs.', state: 'Jouable', page: './?environment-lab' },
];
