import { speak, type Word } from './types';

/** Véra, on the air and beside it. Calls: when the road is calm, never two in a row on the same subject. */
export const RADIO: readonly Word[] = speak('radio', 'vera', {
  morning: { hours: [7, 8], say: 'Il est sept heures. Il fera chaud. Prenez le temps de l’apprendre.' },
  salt: { hours: [9, 20], say: ['On recherche monsieur Lormeau, parti chercher du sel, vers l’ouest.', 'Il avait l’air content.'] },
  gerard: { say: ['Gérard, non.', '… Gérard. … Bon. Alors oui, mais doucement.'] },
  neighbour: { hours: [9, 22], say: 'Pour le garage du Pneu : votre voisin est passé devant. Il a ralenti.' },
  night: { hours: [22, 5], say: 'Vous êtes nombreux à ne rien demander. Restez.' },
  lights: { hours: [21, 5], say: 'On signale une lumière dans la plaine du nord. On ne la signale pas à quelqu’un.' },
  water: { done: 'first-delivery', once: true, say: 'Les Trois-Gouttes ont de l’eau. Je le répète, parce que ça me fait plaisir.' },
  outage: { done: 'first-delivery', once: true, say: ['La coupure aura duré deux heures et onze ans.', 'La mairie s’excuse pour les deux heures.'] },
  mill: { done: 'upside-down-mill', once: true, say: 'Le moulin tourne. Philibert demande qu’on ne vienne pas voir. Il ouvre à neuf heures.' },
  train: { done: 'last-train', once: true, say: 'Le train de midi est annoncé à midi. On ne nous dit pas lequel.' },
  post: { done: 'sunken-post', once: true, say: 'Du courrier a été retrouvé. Asseyez-vous avant d’ouvrir.' },
  dam: { done: 'dam-root', once: true, say: 'De l’eau passe au barrage. Le gardien va bien. La receveuse aussi. Ils s’écrivent.' },
  bistro: { done: 'roots-bistro', hours: [17, 24], say: 'On mange au bistrot des Racines. Apportez une chaise.' },
  clock: { done: 'clock', once: true, say: 'Nous avons l’heure. La vraie. … Gérard, c’est la vraie, arrête de vérifier.' },
});

/** Dédé, who calls for nothing. He has seen more than he says: he lives 1.4 km from the garage. */
export const CALLS: readonly Word[] = speak('phone', 'dede', {
  caravan: { say: ['Je t’appelle pas pour la caravane.', '… Cela dit, elle est toujours là.'] },
  light: { hours: [20, 24], say: 'T’as laissé allumé chez toi. … Enfin, je suppose.' },
  wheel: { hours: [8, 20], say: 'Ta roue arrière se voile. … Au bruit. Je l’entends au téléphone.' },
  where: { say: 'T’es où ? Non, je demande pas pour venir.' },
  starter: { done: 'first-delivery', hours: [20, 6], say: 'C’est calme, ici. Il faisait des bulles, la nuit.' },
  barber: { done: 'first-delivery', hours: [8, 21], say: ['T’es passé devant le coiffeur, à La Corolle ?', '… Pour rien. Il est ouvert ?'] },
  market: { done: 'first-delivery', hours: [8, 21], say: 'Au marché, la place du milieu. Y a quelqu’un, maintenant ?' },
  ring: { hours: [19, 24], say: 'Elle tapait trois coups avec sa bague, sur la vitre. Des fois je baisse la radio.' },
  open: { done: 'first-delivery', say: 'J’ai appelé Fernand. J’ai raccroché, y avait du monde.' },
  shave: { cue: 'stood-there', once: true, moment: 'La veille, Pete s’est arrêté au Pneu et la porte est restée fermée', say: 'T’es venu, hier. J’ai pas ouvert. J’étais pas rasé.' },
  reads: { done: 'letter-to-dede', once: true, say: ['Je l’ai lue.', { act: 'stand', note: 'Dix secondes de ligne ouverte. On entend sa radio.' }, 'Elle disait de pas l’attendre pour manger.', 'Bon. J’ai mangé.'] },
  busy: { done: ['roots-bistro', 'letter-to-dede'], say: 'Je te rappelle, je suis au téléphone.' },
  receiver: { hours: [22, 5], say: 'Je raccroche pas. Je pose juste le combiné.' },
});
