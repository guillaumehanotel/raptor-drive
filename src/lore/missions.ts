import { speak, type Word } from './types';

/** P2, the mill that stands on its cap. */
export const MILL: readonly Word[] = [
  ...speak('mill', 'philibert', {
    arrive: { cue: 'arrive', once: true, moment: 'Pete entre dans la cour', say: ['Essuyez vos pieds.', 'Pas là. Au plafond.'] },
    plan: { cue: 'plan', once: true, moment: 'Pete regarde le plan cloué au mur', say: 'Le plan est bon. Tournez-le. … Laissez, vous allez me l’abîmer.' },
    root: { cue: 'root', once: true, moment: 'La racine sort par la porte du haut', say: 'Elle est entrée par la porte. En onze ans, c’est la seule.' },
    axle: { cue: 'axle', once: true, moment: 'L’axe est dégagé', say: 'Doucement avec l’axe. C’est celui de mon grand-père.' },
    turns: { cue: 'turns', once: true, moment: 'Les ailes labourent le sable et repartent', say: ['Elle tourne !', { act: 'cheer', note: 'Il court autour du moulin, dans le mauvais sens.', for: 2 }, 'Elle tourne, elle tourne, elle tourne !'] },
    ride: { cue: 'ride', once: true, moment: 'Une aile passe à portée de grappin', say: 'Prenez l’aile quand elle descend. Lâchez avant qu’elle redescende. Voilà la théorie.' },
    tank: { cue: 'tank', once: true, moment: 'La réserve est en vue, tout en haut', say: 'La cave est en haut, oui. J’y lave mes pieds. L’eau y est restée, je ne lui ai rien dit.' },
    flour: { cue: 'flour', once: true, moment: 'Le premier sac est plein', say: 'La farine descend au grenier. Vous voyez bien.' },
    letter: { cue: 'gives-letter', once: true, moment: 'Pete tend la lettre du maçon', say: ['« Votre plan était bon. Je l’ai suivi comme je l’ai trouvé. »', 'Comme il l’a trouvé. … Et je l’avais posé comment, moi ?'] },
    right: { hours: [7, 20], say: 'C’est la butte qui est à l’envers. Le moulin est conforme.' },
    bed: { hours: [20, 7], say: { act: 'sleep', note: 'Il dort sur la voûte, son lit cloué au-dessus de lui.', prop: 'un lit cloué au plafond' } },
    thanks: { done: 'upside-down-mill', hours: [7, 20], say: 'On me félicite. Je préférais quand on se moquait, c’était plus court.' },
  }),
  ...speak('phone', 'dede', { mill: { cue: 'mill', once: true, moment: 'Le moulin est en vue', say: ['C’est chez Philibert. Dis-lui que c’est bien construit.', 'C’est vrai, en plus.'] } }),
];

/** P3, the noon train. It stopped for lunch. */
export const TRAIN: readonly Word[] = [
  ...speak('train', 'hector', {
    ticket: { cue: 'arrive', once: true, moment: 'Pete pose le pied sur le ballast', say: 'Votre billet. … Livraison. Montez, alors.' },
    curtains: { cue: 'cab', once: true, moment: 'Pete regarde les rideaux de la locomotive', say: 'Il est en pause. Les rideaux sont tirés, on ne frappe pas.' },
    leaning: { cue: 'car-five', once: true, moment: 'Pete accroche la voiture qui penche', say: 'La cinq a toujours penché. C’est le côté des valises.' },
    moulds: { cue: 'moulds', once: true, moment: 'Une caisse s’ouvre : des moules en forme de pieds', say: ['Un cordonnier ? Non, monsieur. La Compagnie.', 'On les rapportait. Ils passaient au papier.'] },
    clear: { cue: 'clear', once: true, moment: 'La voie est libre', say: 'Voie libre. Je note. Motif du retard : déjeuner.' },
    seats: { hours: [7, 20], say: 'La dame du sept tricote. Elle a fini le wagon, elle attaque la cinq.' },
    whistle: { cue: 'horn', say: 'Chut ! Il a encore douze minutes.' },
    lamp: { hours: [20, 7], say: { act: 'walk', note: 'Il remonte le train avec sa lanterne, pieds nus sur le tapis.' } },
    proud: { done: 'last-train', say: 'Parti à l’heure. Pas la bonne, mais pile.' },
  }),
  ...speak('train', 'celestin', {
    asleep: { not: 'last-train', say: { act: 'sleep', note: 'Assis, la serviette au cou, une fourchette à la main.', prop: 'une assiette, une fourchette levée' } },
    wakes: { cue: 'wakes', once: true, moment: 'L’eau remonte dans la chaudière', say: ['Cinq minutes, Hector.', '… On a combien ?', ['hector', 'Onze ans.'], 'Ça se rattrape.'] },
    letter: { cue: 'gives-letter', once: true, moment: 'Pete tend la lettre au mécanicien', say: ['C’est l’écriture d’Hector. « Tu as oublié ton déjeuner jeudi. Je l’ai mangé. »', '… Il était bon, au moins ?', ['hector', 'Il manquait de sel.']] },
    pull: { done: 'last-train', once: true, say: 'La ficelle, là. Tirez. … Plus fort ! C’est fait pour ça ! Encore !' },
    steam: { done: 'last-train', say: { act: 'wrench', note: 'Il essuie la montre, la regarde, remet du charbon.' } },
  }),
];

/** P4, the sunken post office: nobody speaks. One reads what is on the envelopes and nothing else; what is inside is heard from the one it was sent to, with the cue `gives-letter`. */
export const LETTERS: readonly Word[] = speak('post', 'letter', {
  mill: { cue: 'letter-mill', once: true, hint: 'moulin', moment: 'Une enveloppe tachée de plâtre', say: 'Au meunier. Haut et bas sans importance.' },
  train: { cue: 'letter-train', once: true, hint: 'train', moment: 'Une enveloppe pliée en quatre', say: 'Au mécanicien du train de midi. À remettre avant midi.' },
  baker: { cue: 'letter-baker', once: true, hint: 'trois-gouttes', moment: 'Une enveloppe parfumée', say: 'Boulangerie des Trois-Gouttes. Pour lundi.' },
  rosa: { cue: 'letter-rosa', once: true, hint: 'corolle', moment: 'Une enveloppe de la Compagnie, raturée', say: 'Rosa, rue de l’Horloge. Personnel. Personnel.' },
  soil: { cue: 'letter-soil', once: true, hint: 'corolle', moment: 'Une enveloppe pleine de terre', say: 'Monsieur Basile, épicier. Parler bas en ouvrant.' },
  sea: { cue: 'letter-sea', once: true, hint: 'corolle', moment: 'Un pli grand comme une porte', say: 'Compagnie des eaux. Service des grosses commandes. Troisième rappel.' },
  dam: { cue: 'letter-dam', once: true, hint: 'barrage', moment: 'Une enveloppe lourde', say: 'Au gardien du barrage. Réponse à votre caillou.' },
  dede: { cue: 'letter-dede', once: true, hint: 'pneu-creve', moment: 'Une petite enveloppe. Au dos, trois coups de crayon', say: 'À André, garage du Pneu.' },
});
export const POST: readonly Word[] = [
  ...LETTERS,
  ...speak('phone', 'dede', {
    sand: { cue: 'post', once: true, moment: 'Pete est sur le toit de la poste', say: 'T’es dessus ou t’es dedans ? … Reste dessus un peu. Dedans, je t’entends plus.' },
    letter: { cue: 'letter-found', once: true, moment: 'La lettre pour André est dans la cabine', say: ['Une lettre ? Pour moi ?', { silence: 2 }, 'Y a quoi, au dos ? … Laisse. Pose-la devant la porte.'] },
  }),
  ...speak('post', 'leonie', {
    asleep: { not: 'dam-root', say: { act: 'sleep', note: 'Assise derrière le guichet, tampon levé, du sable jusqu’à la taille.', prop: 'un tampon levé' } },
    wakes: { cue: 'wakes', once: true, moment: 'Ambroise a rendu la moitié de son eau', say: ['J’ai rêvé que je gardais un mur.', 'Toute la nuit. C’est épuisant, ce métier.'] },
    sort: { done: 'dam-root', say: 'Onze sacs en retard. Je commence par les anniversaires.' },
    him: { done: 'dam-root', say: 'Il ne me connaît pas. Il finit mes phrases, mais il ne me connaît pas.' },
  }),
];

/** P5, the dam. Ambroise was given back the water of somebody else. */
export const DAM: readonly Word[] = [
  ...speak('phone', 'dede', { dam: { cue: 'dam', once: true, moment: 'Le mur du barrage est en vue', say: 'Y a un gardien, il est gentil, il va te prendre pour quelqu’un, dis pas non.' } }),
  ...speak('dam', 'ambroise', {
    next: { cue: 'arrive', once: true, moment: 'Pete s’avance sur la crête du barrage', say: ['Suivant.', { act: 'fret', note: 'Il tamponne un caillou, le pose sur une pile, lève les yeux.', prop: 'des piles de cailloux timbrés' }, 'Vous n’êtes pas suivi ?'] },
    stones: { not: 'dam-root', say: { act: 'stand', note: 'Il trie des cailloux par taille, puis par destinataire.', prop: 'des piles de cailloux timbrés' } },
    mail: { cue: 'root', once: true, moment: 'Pete accroche la racine au treuil', say: ['Lâchez ça ! C’est ma boîte aux lettres !', { act: 'startle', note: 'Il se met devant la racine.', for: 2 }, '… Je n’ai pas de boîte aux lettres.'] },
    gate: { cue: 'gate', once: true, moment: 'Pete pose la main sur la vanne', say: ['Ça, je connais. Un quart de tour, et on attend.', '… Comment je connais ça ?'] },
    letter: { cue: 'gives-letter', once: true, moment: 'Pete tend la lettre de Léonie', say: ['C’est mon écriture.', '… Non. Moi, j’appuie plus.'] },
    share: { cue: 'share', once: true, moment: 'Ambroise trempe la main dans le seau de Léonie', say: ['Gardez les adresses.', { silence: 2 }, 'Laissez-moi juste la vôtre.'] },
    after: { done: 'dam-root', say: 'Je ne sais plus faire les paquets. Avant-hier, je savais.' },
    wall: { done: 'dam-root', hours: [7, 20], say: 'Un quart de tour le matin, et après je lui écris, sur du galet, c’est plus soigné.' },
    night: { hours: [20, 7], say: { act: 'watch', note: 'Il relit des cailloux à la lampe, dans l’ordre.', prop: 'une lampe, un caillou sur les genoux' } },
  }),
];
