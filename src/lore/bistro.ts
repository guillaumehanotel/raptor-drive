import { speak, type Word } from './types';

const on = 'bistro' as const;
/** P6: whoever was helped ends up here, and one hears of places the atlas does not know. */
export const BISTRO: readonly Word[] = [
  ...speak(on, 'zelie', {
    closed: { state: [0, 1], say: 'C’est fermé. Entrez, on sera mieux.' },
    chairs: { state: [0, 1], say: 'J’ai cinq tables et une chaise. On fait des tours.' },
    order: { state: 2, hours: [10, 24], say: 'Il y a la soupe. Et il y a la soupe d’hier.' },
    driver: { once: true, state: 2, hours: [20, 6], say: ['Une livreuse, cette nuit. Elle a demandé si elle pouvait rentrer.', 'J’ai dit : entrez. Elle est repartie.'] },
    thermos: { state: 3, say: 'Il y a un thermos pour vous. Elle a dit : pour l’autre.' },
    canyon: { state: 2, hint: 'fond-du-canyon', say: 'On peut passer sous le pont, par l’ancienne rivière. Il faut aimer les cailloux.' },
    wipe: { state: 2, hours: [0, 10], say: { act: 'sweep', note: 'Elle retourne les chaises sur les tables. Elle en laisse une.' } },
  }),
  ...speak(on, 'gaspard', {
    can: { state: 2, say: 'Je ne vends pas l’eau, monsieur. Je vends le bidon.' },
    lost: { state: 2, done: 'first-delivery', once: true, say: ['Quarante bidons par mois, aux Trois-Gouttes.', { act: 'sit', note: 'Il pousse un verre vers Pete.' }, 'Plus maintenant. À la vôtre.'] },
    salt: { state: 2, hint: 'raccourci-du-sel', say: 'Le raccourci du Sel fait gagner six minutes. Il coûte un pneu. Je vends aussi le pneu.' },
    glasses: { state: 3, hours: [20, 2], say: ['J’ai apporté vingt-quatre verres. J’en remporte vingt-trois.', 'Je compte mal, le soir.'] },
    printers: { state: 3, say: 'J’ai livré des imprimantes, une fois. Un dimanche. C’était payé double.' },
    truth: { state: 2, say: 'Je ne vous ai jamais menti. Il y a une chose que vous n’avez pas demandée.' },
  }),
  ...speak(on, 'philibert', {
    glass: { done: 'upside-down-mill', state: 2, say: 'Votre verre est à l’envers. … Non. J’ai perdu l’habitude.' },
    dunes: { done: 'upside-down-mill', state: 2, hint: 'poste-engloutie', say: 'De ma cave, je vois une horloge posée sur le sable. Personne ne me croit.' },
  }),
  ...speak(on, 'hector', {
    table: { done: 'last-train', state: 2, say: 'Table sept, on est complets. Table six, il y a correspondance.' },
    tunnel: { done: 'last-train', state: 2, hint: 'tunnel-de-la-crete', say: 'Dans le tunnel, éteignez vos phares une seconde. Une seule. Vous verrez.' },
  }),
  ...speak(on, 'celestin', {
    meal: { done: 'last-train', state: 2, say: { act: 'sit', note: 'Il mange très lentement. Hector tient la montre à l’envers.' } },
    awake: { done: 'last-train', state: 2, say: 'Réveillez-moi au dessert. … Vous le ferez ?' },
  }),
  ...speak(on, 'ambroise', {
    salt: { done: 'dam-root', state: 2, say: 'Je prends le café comme elle. Je déteste ça.' },
    seat: { done: 'dam-root', state: 2, say: { act: 'sit', note: 'Il a posé un caillou timbré sur la chaise d’en face.' } },
  }),
  ...speak(on, 'leonie', {
    late: { done: 'dam-root', state: 2, say: 'Je passais. … C’est à quatre heures de route, mais je passais.' },
    shade: { done: 'dam-root', state: 2, hint: 'ombre-payante', say: 'Il y a du courrier pour L’Ombre Payante. Un guichet, un tourniquet, personne.' },
  }),
];
