import { speak, type Word } from './types';

const on = 'bistro' as const;
/** P6: whoever was helped ends up here, and one hears of places the atlas does not know. */
export const BISTRO: readonly Word[] = [
  ...speak(on, 'zelie', {
    closed: { state: [0, 1], say: 'C’est fermé. Entrez, on sera mieux.' },
    chairs: { state: [0, 1], say: ['J’ai prêté une chaise à un monsieur, au port. Il regardait l’ouest, debout.', 'Je me suis dit : cinq minutes.'] },
    order: { state: [2, 2], hours: [10, 24], say: 'Il y a la soupe. Et il y a la soupe d’hier. Prenez celle d’hier.' },
    driver: { once: true, state: 2, hours: [20, 6], say: ['Une livreuse, cette nuit. Elle a demandé si elle pouvait rentrer.', 'J’ai dit : entrez. Elle est repartie.'] },
    folded: { state: 2, done: 'first-delivery', say: 'J’ai laissé du pain dehors, contre la racine, pour rien. Ce matin, la cagette était pliée.' },
    thermos: { state: 3, say: 'Il y a un thermos pour vous. Elle a dit : pour l’autre.' },
    canyon: { state: 2, hint: 'fond-du-canyon', say: 'On passe sous le pont, par l’ancienne rivière. N’y allez pas. C’est très joli.' },
    soup: { state: 3, hours: [10, 24], say: 'Vingt-deux soupes ! J’ai remis de l’eau dedans ! De l’eau ! Dans la soupe !' },
    ladle: { cue: 'show-ladle', once: true, moment: 'Pete pose sur le comptoir la louche bleue du ponton', say: ['Ma louche.', '… Je l’avais lancée à un poisson.'] },
    valve: { cue: 'show-valve', once: true, moment: 'Pete montre la valve de la caisse du Cousin', say: 'Une valve. … Il vend l’air, maintenant ?' },
    fish: { cue: 'show-fish', once: true, moment: 'Pete montre le poisson qui brille du tunnel', say: 'Il brille ! … Je ne le mettrai pas dans la soupe.' },
    wipe: { state: 2, hours: [0, 10], say: { act: 'sweep', note: 'Elle retourne les chaises sur les tables.' } },
  }),
  ...speak(on, 'gaspard', {
    can: { state: 2, say: 'Je ne vends pas l’eau, monsieur, elle est à tout le monde. Je vends le bidon.' },
    lost: { state: 2, done: 'first-delivery', once: true, say: ['Quarante bidons par mois, monsieur, aux Trois-Gouttes.', { act: 'sit', note: 'Il pousse un verre vers Pete.', prop: 'deux verres' }, 'Plus maintenant. À la vôtre.'] },
    salt: { state: 2, hint: 'raccourci-du-sel', say: 'Le raccourci du Sel fait gagner six minutes et coûte un pneu. Je vends aussi le pneu.' },
    glasses: { state: 3, hours: [20, 2], say: ['J’ai apporté vingt-quatre verres.', { act: 'carry', note: 'Il en remballe vingt-trois, compte, ferme la caisse et ne dit rien.', prop: 'une caisse à vingt-quatre cases, une vide' }] },
    printers: { state: 3, say: ['J’ai livré des imprimantes, un dimanche, payées double, parce que c’était dimanche.', 'Elles marchaient très bien, monsieur. Elles marchent encore.'] },
    truth: { state: 2, say: 'Je ne vous ai jamais menti, monsieur, mais il y a une chose que vous n’avez pas demandée.' },
  }),
  // The one who thinks it was him, and the one who knows what he brought. Same table.
  ...speak(on, 'gilbert', {
    table: { once: true, done: 'roots-bistro', hours: [18, 24], say: ['C’est moi qui ai collé l’affiche.', { silence: 2 }, ['gaspard', 'Et moi, j’ai livré les machines. Vous finissez votre pain ?'], { silence: 2 }, '… Non. Tenez.'] },
    seat: { done: 'roots-bistro', say: 'Ces tables ne sont pas homologuées. … Je reprendrais bien de la soupe.' },
  }),
  ...speak(on, 'finger', {
    song: { once: true, done: 'roots-bistro', hours: [18, 24], say: ['… Elle est passée par ici, la rivière, la rivière…', '… Elle repassera par… par… la rivière !', { act: 'cheer', note: 'Il se rassoit. Personne ne savait qu’il chantait. Il ne savait pas non plus.', for: 2 }] },
    sits: { done: 'roots-bistro', say: { act: 'sit', note: 'Il lève un doigt. Zélie apporte de la soupe. Il en lève deux.' } },
  }),
  ...speak(on, 'philibert', {
    glass: { done: 'upside-down-mill', state: 2, say: 'Votre verre est à l’envers. … Non. J’ai perdu l’habitude.' },
    dunes: { done: 'upside-down-mill', state: 2, hint: 'poste-engloutie', say: 'De ma cave, je vois une horloge posée sur le sable. Vérifiez, si vous ne me croyez pas.' },
  }),
  ...speak(on, 'hector', {
    table: { done: 'last-train', state: 2, say: 'Table six, correspondance pour la sept. Table sept, terminus, tout le monde mange.' },
    tunnel: { done: 'last-train', state: 2, hint: 'tunnel-de-la-crete', say: 'Dans le tunnel, éteignez vos phares une seconde. Une seule. Vous verrez.' },
  }),
  ...speak(on, 'celestin', {
    meal: { done: 'last-train', state: 2, say: { act: 'sit', note: 'Il mange très lentement. Hector tient la montre.' } },
    awake: { done: 'last-train', state: 2, say: 'Réveillez-moi au dessert. … Vous le ferez ?' },
  }),
  ...speak(on, 'ambroise', {
    salt: { done: 'dam-root', state: 2, say: 'Je prends le café comme elle. Je déteste ça.' },
    laugh: { done: 'dam-root', state: 3, say: ['On a ri en même temps, hier, à deux heures de marche.', ['leonie', 'Moi, je servais un monsieur. Il l’a mal pris.']] },
  }),
  ...speak(on, 'leonie', {
    late: { done: 'dam-root', state: 2, say: 'Je passais. … C’est à deux heures de marche, mais je passais.' },
    shade: { done: 'dam-root', state: 2, hint: 'ombre-payante', say: 'J’ai du courrier pour L’Ombre Payante, un guichet, un tourniquet, et personne qui signe.' },
  }),
  ...speak(on, 'kilometre', {
    sells: { state: 2, hours: [7, 24], say: 'Je vends la route d’avant, mon petit, au kilomètre, avec les virages. Celle-ci, je la laisse pour rien, elle ne vaut pas plus.' },
    lake: { state: 2, hours: [7, 24], say: 'Là où tu es garé, il y avait douze mètres d’eau et un monsieur qui louait des barques. Il était de mauvaise humeur, il avait raison.' },
    jump: { state: 2, hours: [7, 24], hint: 'saut-des-dunes', say: 'Dans les Dunes, ma mère a couru une fois, une seule. Ça a fait une bosse. Prends-la vite, tu lui feras plaisir.' },
    load: { state: 2, hours: [0, 7], say: { act: 'sleep', note: 'Elle dort debout, sans poser ses sacs.', prop: 'un dromadaire bâté, à modeler' } },
  }),
];
