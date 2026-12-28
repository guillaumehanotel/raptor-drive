import { speak, type Word } from './types';

/** Véra, on the air and beside it. */
export const RADIO: readonly Word[] = speak('radio', 'vera', {
  morning: { hours: [7, 8], say: 'Il est sept heures. Il fera chaud. Gérard a cherché autre chose, il n’a pas trouvé.' },
  salt: { hours: [9, 20], say: ['On recherche monsieur Lormeau, parti chercher du sel, vers l’ouest.', 'Il avait l’air content.'] },
  gerard: { say: 'Gérard, non. … Gérard. … Bon. Alors oui, mais doucement.' },
  neighbour: { hours: [9, 22], say: 'Pour le garage du Pneu : votre voisin est passé devant, et on me dit qu’il a ralenti.' },
  blamed: { hours: [9, 22], say: ['J’ai dit « deux heures » parce que c’était écrit « deux heures ».', 'Vous pouvez recommencer à m’écrire.'] },
  night: { hours: [22, 5], say: 'Vous êtes nombreux à ne rien demander. Restez.' },
  lights: { hours: [21, 5], say: 'On signale une lumière dans la plaine du nord. Si c’est la vôtre, ne l’éteignez pas.' },
  song: { hours: [19, 24], say: ['Une chanson. En entier.', { act: 'stand', note: 'La chanson passe. Elle ne parle pas dessus, elle ne parle pas après.', prop: 'un vrai morceau à la radio', for: 4 }] },
  mill: { done: 'upside-down-mill', once: true, say: 'Le moulin tourne, et Philibert demande qu’on ne vienne pas voir. Il ouvre à neuf heures.' },
  train: { done: 'last-train', once: true, say: 'Le train de midi est annoncé à midi. On ne nous dit pas lequel.' },
  post: { done: 'sunken-post', once: true, say: 'Un sac de courrier a été retrouvé à l’est, et je vous conseille de vous asseoir pour lire.' },
  dam: { done: 'dam-root', once: true, say: 'De l’eau passe au barrage, le gardien va bien, la receveuse aussi, et ils s’écrivent.' },
  bistro: { done: 'roots-bistro', hours: [17, 24], say: 'On mange au bistrot des Racines. Apportez une chaise.' },
  clock: { done: 'clock', once: true, say: 'Nous avons l’heure. La vraie. … Gérard, c’est la vraie, arrête de vérifier.' },
});

/** Dédé, who calls for nothing. He has seen more than he says: he lives 1.4 km from the garage. When the road is calm, never two in a row on the same subject. */
export const CALLS: readonly Word[] = [
  ...speak('phone', 'dede', {
    caravan: { say: 'Je t’appelle pas pour la caravane. … Cela dit, elle est toujours là.' },
    light: { hours: [20, 24], say: 'T’as laissé allumé chez toi. … Enfin, je suppose.' },
    wheel: { hours: [8, 20], say: 'Ta roue arrière se voile. … Au bruit. Je l’entends au téléphone.' },
    where: { say: 'T’es où ? Non, je demande pas pour venir.' },
    starter: { done: 'first-delivery', hours: [20, 6], say: 'C’est calme, ici. Il faisait des bulles, la nuit.' },
    client: { done: 'first-delivery', say: 'Une baguette par semaine, ton client ? C’est quelqu’un qui mange seul, ça. … Je connais.' },
    barber: { done: 'first-delivery', hours: [8, 21], say: 'T’es passé devant le coiffeur, à La Corolle ? … Pour rien. Il est ouvert ?' },
    market: { done: 'first-delivery', hours: [8, 21], say: 'Au marché, la place du milieu, y a quelqu’un, maintenant, ou c’est toujours comme ça ?' },
    ring: { hours: [19, 24], say: 'Elle tapait trois coups avec sa bague, sur la vitre, et des fois je baisse la radio.' },
    open: { done: 'first-delivery', say: 'J’ai appelé Fernand. J’ai raccroché, y avait du monde.' },
    shave: { cue: 'stood-there', once: true, moment: 'La veille, Pete s’est arrêté au Pneu et la porte est restée fermée', say: 'T’es venu, hier. J’ai pas ouvert. J’étais pas rasé.' },
    reads: { done: 'letter-to-dede', once: true, say: ['Je l’ai lue.', { silence: 10 }, 'Elle disait de pas l’attendre pour manger.', { silence: 3 }, 'Bon. J’ai mangé.'] },
    busy: { done: ['roots-bistro', 'letter-to-dede'], say: 'Je te rappelle, je suis au téléphone.' },
    receiver: { hours: [22, 5], say: 'Je raccroche pas. Je pose juste le combiné.' },
  }),
  ...speak('phone', 'mireille', {
    slip: { done: 'first-delivery', once: true, say: ['Il est sorti un bon, Pete. Client zéro zéro zéro zéro zéro un. Une baguette tradition. Adresse à compléter.', 'C’est moi qui donne les numéros. J’ai commencé à douze.'] },
    crates: { hours: [7, 18], say: 'Il manque cent quarante-sept cagettes. Je ne t’accuse pas, Pete. J’ai fait du café.' },
    box: { hours: [7, 18], done: 'first-delivery', say: 'Tu as une caisse à nous, derrière ta cabine. Je ne demande rien. Je dis que je sais compter.' },
    closed: { say: 'Le dépôt ferme à dix-huit heures. Ce lundi-là aussi, j’ai fermé à dix-huit heures. Je refermerais.' },
    please: { done: ['first-delivery', 'last-train'], once: true, say: 'Ton numéro un a recommandé. Même baguette, toujours pas d’adresse. Il a ajouté « svp ».' },
    vests: { hours: [18, 7], say: 'Dix-huit crochets, seize vestes. Je recompte le soir. Rentre quand tu veux, j’ai la clé.' },
  }),
];
