import type { Person } from './types';

const people = <T extends Record<string, Person>>(all: T): Readonly<Record<keyof T, Person>> => all;
/** The few who cannot stop talking. */
const LONG = 140;

/** Everybody who has something to say, or a way of saying nothing. Names not given by the bible are proposals; a nickname is how the street calls them. */
export const PEOPLE = people({
  // The street of the Clock, from the gate to the tower.
  achille: { name: 'Achille', kind: 'garlic', role: 'gardien de l’arche', voice: 'Remplit un formulaire à voix haute.', seat: ['gatehouse', 0] },
  potiron: { name: 'Potiron', kind: 'pumpkin', role: 'garagiste, moteurs et rempotage', voice: 'Tutoie, parle au moteur autant qu’à vous.', seat: ['garage', 0] },
  pitman: { name: 'Le client', kind: 'leek', role: 'dans la fosse, pieds nus', voice: 'Conditionnel. Il ne voudrait pas déranger.', seat: ['garage', 1] },
  ninon: { name: 'Ninon', kind: 'tomato', role: 'couturière de stores', voice: 'Compte ses points en parlant.', seat: ['seamstress', 0] },
  armand: { name: 'Armand', kind: 'mushroom', role: 'boulanger', voice: 'S’exclame, met du pain dans les mains.', seat: ['bakery', 0] },
  blanche: { name: 'Blanche', kind: 'pear', role: 'peseuse au dépôt de tombée', voice: 'Un scrupule, puis un scrupule sur le scrupule.', breath: LONG, seat: ['weighhouse', 0] },
  come: { name: 'Côme', kind: 'garlic', role: 'balayeur du dépôt, ne parle pas', seat: ['weighhouse', 1] },
  seraphin: { name: 'Séraphin', kind: 'carrot', role: 'postier', voice: 'Se perd dans ses propres listes.', breath: LONG, seat: ['post', 0] },
  quitterie: { name: 'Quitterie', kind: 'tomato', role: 'la fenêtre du premier, au Quatre-Étages', voice: 'Et, et, et. Aucun point, jamais.', breath: LONG, seat: ['four-floors', 2] },
  kader: { name: 'Kader', kind: 'leek', role: 'le balcon du deuxième, au Quatre-Étages', voice: 'Des questions dont il a déjà la réponse.', seat: ['four-floors', 3] },
  rosa: { name: 'Rosa', kind: 'beet', role: 'patronne de la buvette', voice: 'Tutoie, donne des ordres.', seat: ['tavern', 0] },
  finger: { name: 'Un-Doigt', kind: 'potato', role: 'habitué de la buvette, commande d’un doigt', voice: 'Trois mots par an.', seat: ['tavern', 1] },
  marthe: { name: 'Marthe', kind: 'aubergine', role: 'fontainière', voice: 'Des durées. Peu de mots.', seat: ['workshop', 1] },
  hilaire: { name: 'Maître Hilaire', kind: 'potato', role: 'notaire, content de ses phrases', voice: 'Attendu que, vu que, nonobstant.', breath: LONG, seat: ['notary', 0] },
  eugenie: { name: 'Eugénie', kind: 'carrot', role: 'peint l’eau du notaire', voice: 'Rapporte ce que Monsieur a dit, puis ce qu’elle a répondu.', seat: ['notary', 1] },
  odette: { name: 'Odette', kind: 'onion', role: 'ancienne jaugeuse, maison-citerne', voice: 'Un carnet de relevés.', seat: ['cistern-house', 0] },
  firmin: { name: 'Firmin', kind: 'leek', role: 'coiffeur, endormi les ciseaux ouverts', voice: 'La conversation qu’on fait dans un miroir.', seat: ['barber', 0] },
  next: { name: 'La suivante', kind: 'beet', role: 'attend son tour chez le coiffeur', voice: 'Le règlement de la file, avec optimisme.', seat: ['barber', 1] },
  basile: { name: 'Basile', kind: 'potato', role: 'épicier de terres', voice: 'À mi-voix, comme on fait goûter.', seat: ['soils', 0] },
  noon: { name: 'Pépé Midi', kind: 'onion', role: 'un ancien du Repos', voice: 'Affirme. Georgette corrige.', seat: ['repose', 0] },
  georgette: { name: 'Georgette', kind: 'beet', role: 'une ancienne du Repos', voice: 'Quatre mots, et c’est réglé.', seat: ['repose', 1] },
  wanda: { name: 'Mademoiselle Wanda', kind: 'pear', role: 'maîtresse de la serre-école', voice: 'Deux conversations à la fois, dont une avec Zef.', seat: ['nursery', 0] },
  zef: { name: 'Zef', kind: 'potato', role: 'élève', voice: 'Des questions accrochées l’une à l’autre.', breath: LONG, seat: ['nursery', 2] },
  lison: { name: 'Lison', kind: 'tomato', role: 'mère de six, maison aux pots', voice: 'Crie par-dessus son épaule, puis vous parle bas.', seat: ['pot-house', 1] },
  tepid: { name: 'Monsieur Tiède', kind: 'leek', role: 'maître de bain', voice: 'Chuchote, répète, attend.', seat: ['baths', 3] },
  yamina: { name: 'Yamina', kind: 'pumpkin', role: 'marchande de tombée', voice: 'Marchande seule, contre elle-même.', seat: ['market', 0] },
  parasol: { name: 'Parasol', kind: 'leek', role: 'loue l’ombre au marché', voice: 'Bonimenteur.', breath: LONG, seat: ['market', 3] },
  ignace: { name: 'Ignace', kind: 'garlic', role: 'hôtelier des Trois Tailles', voice: 'À la troisième personne.', seat: ['hotel', 0] },
  magpie: { name: 'La Pie', kind: null, role: 'animal ; prend ici, rend ailleurs, pour voir la tête des gens', voice: 'Très vite. Avale les mots.' },
  // Les Balcons.
  clarisse: { name: 'Clarisse', kind: 'carrot', role: 'annonce les camions au cornet', voice: 'Annonce, même ce qu’elle dit à voix basse.', seat: ['cliff/porch.PORTERS', 0] },
  nestor: { name: 'Nestor', kind: 'garlic', role: 'son mari, note les chocs', voice: 'Un registre, sans verbe.', seat: ['cliff/porch.PORTERS', 1] },
  paulette: { name: 'Paulette', kind: 'tomato', role: 'primeur de la corniche', voice: 'Commerçante calme sous les projectiles.', seat: ['cliff/grocer.GROCERS', 0] },
  gustave: { name: 'Muet-des-Prunes', kind: 'pumpkin', role: 'son associé, ne parle pas', seat: ['cliff/grocer.GROCERS', 1] },
  ulysse: { name: 'Ulysse', kind: 'aubergine', role: 'passeur de la nacelle', voice: 'Toujours les deux côtés, d’un même souffle.', seat: ['cliff/corniche.RIDERS', 0] },
  soledad: { name: 'Soledad', kind: 'pear', role: 'de la rive du Soir', voice: 'Plaide. Vous êtes témoin.', seat: ['cliff/corniche.DRINKERS', 0] },
  edmond: { name: 'Edmond', kind: 'potato', role: 'de la rive du Matin', voice: 'Propose un jeu pour changer de sujet.', seat: ['cliff/corniche.DRINKERS', 1] },
  octave: { name: 'Octave', kind: null, role: 'postier à palan, a pris racine dans sa cabine', voice: 'Un fonctionnaire en paix.' },
  // Port-à-Sec.
  weigher: { name: 'Le Peseur', kind: 'pumpkin', role: 'peseur au treuil', voice: 'La marine, à terre.', seat: ['harbour/folk.WINCH_FOLK', 0] },
  prosper: { name: 'Prosper', kind: 'garlic', role: 'marchand de sel', voice: 'Un caviste.', seat: ['harbour/folk.FRONT_FOLK', 0] },
  hortense: { name: 'Hortense', kind: 'leek', role: 'répare les filets, une Quai', voice: 'Au futur.', seat: ['harbour/folk.FLANK_FOLK', 1] },
  marin: { name: 'Marin', kind: 'aubergine', role: 'son mari, regarde l’ouest, ne parle pas', seat: ['harbour/folk.FLANK_FOLK', 0] },
  apolline: { name: 'Apolline', kind: 'onion', role: 'horlogère des marées', voice: 'À la minute près, sur une chose qui n’existe plus.', seat: ['harbour/folk.FLANK_FOLK', 2] },
  justin: { name: 'Justin', kind: 'pear', role: 'porteur, un Vase', voice: 'Parle de son père.', seat: ['harbour/folk.FLANK_FOLK', 3] },
  estelle: { name: 'Estelle', kind: null, role: 'gardienne du phare, tournesol', voice: 'Quelqu’un qui a trop veillé.' },
  sylvain: { name: 'Sylvain', kind: 'aubergine', role: 'maître nageur', voice: 'Encourage. À l’impératif.', seat: ['harbour/folk.SCHOOL_FOLK', 3] },
  // Les Trois-Gouttes.
  fernand: { name: 'Fernand', kind: 'mushroom', role: 'boulanger du relais, endormi jusqu’à l’eau', voice: 'Reprend là où il en était. Attend votre avis.', since: 2 },
  josette: { name: 'Josette', kind: 'leek', role: 'répare les stores', voice: 'Recule, regarde, corrige.', since: 3 },
  gilbert: { name: 'Gilbert', kind: 'potato', role: 'services techniques municipaux', voice: 'Le règlement, une pause, puis autre chose.', since: 3 },
  // The missions, then the bistro where they all end up.
  philibert: { name: 'Philibert', kind: 'carrot', role: 'meunier du moulin à l’envers', voice: 'A raison. Le démontre.' },
  hector: { name: 'Hector', kind: 'garlic', role: 'contrôleur du train de midi', voice: 'Annonces de quai.' },
  celestin: { name: 'Célestin', kind: 'beet', role: 'mécanicien du train, endormi pendant sa pause', voice: 'Se réveille à peine.' },
  leonie: { name: 'Léonie', kind: 'onion', role: 'receveuse de la poste engloutie, endormie jusqu’au partage', voice: 'Active, et parfois la phrase d’un autre.' },
  ambroise: { name: 'Ambroise', kind: 'aubergine', role: 'gardien du barrage, Égaré', voice: 'Deux métiers mêlés.' },
  zelie: { name: 'Zélie', kind: 'pear', role: 'patronne du bistrot des Racines', voice: 'Dit une chose et fait l’autre.' },
  gaspard: { name: 'Le Cousin', kind: 'aubergine', role: 'Gaspard, vend des bidons', voice: 'Lent, « monsieur », des chiffres justes.' },
  kilometre: { name: 'Kilomètre', kind: null, role: 'animal ; dromadaire, caravanière, vend la mémoire des routes', voice: 'De longues phrases qui marchent.', breath: LONG },
  letter: { name: 'Enveloppe', kind: null, role: 'ce qui est écrit dessus ; un livreur n’ouvre pas' },
  dede: { name: 'Dédé', kind: 'leek', role: 'garagiste, au téléphone', voice: 'Pour rien. Puis la vraie question.' },
  mireille: { name: 'Mireille', kind: 'onion', role: 'le dépôt, au téléphone', voice: 'Tutoie, exacte, sans hausser le ton.', breath: 110 },
  vera: { name: 'Véra', kind: null, role: 'Radio Désert, tournesol', voice: 'Vouvoie le pays, tutoie Gérard.' },
});
export type PersonId = keyof typeof PEOPLE;
