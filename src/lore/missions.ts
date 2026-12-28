import { speak, type Word } from './types';

/** P2, the mill that stands on its cap. */
export const MILL: readonly Word[] = [
  ...speak('mill', 'philibert', {
    arrive: { cue: 'arrive', once: true, moment: 'Pete entre dans la cour', say: ['Essuyez vos pieds.', 'Pas là. Au plafond.'] },
    plan: { cue: 'plan', once: true, moment: 'Pete regarde le plan cloué au mur', say: 'Le plan est bon. Tournez-le. … Laissez, vous allez me l’abîmer.' },
    root: { cue: 'root', once: true, moment: 'La racine sort par la porte du haut', say: 'Elle est entrée par la porte. En onze ans, c’est la seule.' },
    axle: { cue: 'axle', once: true, moment: 'L’axe est dégagé', say: 'Doucement avec l’axe. C’est celui de mon grand-père.' },
    turns: { cue: 'turns', once: true, moment: 'Les ailes labourent le sable et repartent', say: ['Elle tourne !', { act: 'cheer', note: 'Il lève les bras, puis les baisse : ça a l’air plus correct.' }, 'Elle tourne à l’envers. Donc c’est bon.'] },
    ride: { cue: 'ride', once: true, moment: 'Une aile passe à portée de grappin', say: 'Prenez l’aile quand elle descend. Et lâchez avant qu’elle redescende.' },
    tank: { cue: 'tank', once: true, moment: 'La réserve est en vue, tout en haut', say: 'La cave est en haut, oui. L’eau y reste. Je ne lui ai rien dit.' },
    flour: { cue: 'flour', once: true, moment: 'Le premier sac est plein', say: 'La farine descend au grenier. Vous voyez bien.' },
    right: { hours: [7, 20], say: 'C’est la butte qui est à l’envers. Le moulin est conforme.' },
    bed: { hours: [20, 7], say: { act: 'sleep', note: 'Il dort sur la voûte, son lit cloué au-dessus de lui.' } },
    thanks: { done: 'upside-down-mill', hours: [7, 20], say: 'On me félicite. Je préférais quand on se moquait, c’était plus court.' },
  }),
  ...speak('phone', 'dede', { mill: { cue: 'mill', once: true, moment: 'Le moulin est en vue', say: ['C’est chez Philibert. Dis-lui que c’est bien construit.', 'C’est vrai, en plus.'] } }),
];

/** P3, the noon train. It stopped for lunch. */
export const TRAIN: readonly Word[] = [
  ...speak('train', 'hector', {
    ticket: { cue: 'arrive', once: true, moment: 'Pete pose le pied sur le ballast', say: ['Votre billet.', '… Livraison. Montez, alors.'] },
    curtains: { cue: 'cab', once: true, moment: 'Pete regarde les rideaux de la locomotive', say: 'Il est en pause. Les rideaux sont tirés, on ne frappe pas.' },
    leaning: { cue: 'car-five', once: true, moment: 'Pete accroche la voiture qui penche', say: 'La cinq a toujours penché. C’est le côté des valises.' },
    moulds: { cue: 'moulds', once: true, moment: 'Une caisse s’ouvre : des moules en forme de pieds', say: ['Non, pas un cordonnier. La Compagnie.', 'On les rapportait. Ils passaient au papier.'] },
    clear: { cue: 'clear', once: true, moment: 'La voie est libre', say: 'Voie libre. Je note. Motif du retard : déjeuner.' },
    seats: { hours: [7, 20], say: 'Les places sont gardées. La dame du sept a laissé son tricot.' },
    whistle: { cue: 'horn', say: 'Chut ! Il a encore douze minutes.' },
    lamp: { hours: [20, 7], say: { act: 'walk', note: 'Il remonte le train avec sa lanterne et salue chaque fauteuil.' } },
    proud: { done: 'last-train', say: 'Parti à l’heure. Pas la bonne, mais pile.' },
  }),
  ...speak('train', 'celestin', {
    asleep: { not: 'last-train', say: { act: 'sleep', note: 'Assis, la serviette au cou, une fourchette à la main.' } },
    wakes: { cue: 'wakes', once: true, moment: 'L’eau remonte dans la chaudière', say: ['Cinq minutes, Hector.', '… On a combien ?', ['hector', 'Onze ans.'], 'Ça se rattrape.'] },
    steam: { done: 'last-train', say: { act: 'wrench', note: 'Il essuie la montre, la regarde, remet du charbon.' } },
  }),
];

/** P4, the sunken post office: nobody speaks, one reads. Each envelope is somebody to go and see; none is an order. */
export const LETTERS: readonly Word[] = speak('post', 'letter', {
  mill: { cue: 'letter-mill', once: true, hint: 'moulin', moment: 'Au meunier', say: '« Votre plan était bon. Je l’ai tenu comme je l’ai trouvé. Le maçon. »' },
  train: { cue: 'letter-train', once: true, hint: 'train', moment: 'Au mécanicien du train de midi', say: '« Tu as oublié ton déjeuner sur la table. Je l’ai mangé. »' },
  baker: { cue: 'letter-baker', once: true, hint: 'trois-gouttes', moment: 'À Fernand, Les Trois-Gouttes', say: '« Deux ficelles, lundi, comme d’habitude. Augustine. »' },
  rosa: { cue: 'letter-rosa', once: true, hint: 'corolle', moment: 'À Rosa, rue de l’Horloge', say: '« Lundi je finis à quatre heures. Garde-moi le bout du bar. Théodore. »' },
  soil: { cue: 'letter-soil', once: true, hint: 'corolle', moment: 'À Basile, rue de l’Horloge', say: '« Envoyez-m’en une cuillère. Je n’ai besoin que du pied gauche. »' },
  sea: { cue: 'letter-sea', once: true, hint: 'corolle', moment: 'À la Compagnie des eaux', say: '« Commande d’une mer : toujours rien reçu. Nous ne sommes pas pressés. Le port. »' },
  dam: { cue: 'letter-dam', once: true, hint: 'barrage', moment: 'À Ambroise, au barrage', say: '« Bien reçu la vôtre. Je n’ai pas compris la fin. Recommencez. Léonie. »' },
  dede: { cue: 'letter-dede', once: true, hint: 'pneu-creve', moment: 'À André, garage du Pneu', say: '« Je monte à La Corolle me faire coiffer. Ne m’attends pas pour manger. Maman. »' },
});
export const POST: readonly Word[] = [
  ...LETTERS,
  ...speak('phone', 'dede', {
    sand: { cue: 'post', once: true, moment: 'Pete est sur le toit de la poste', say: 'T’es dessus ou t’es dedans ? … Reste dessus un peu. Après, je t’entends plus.' },
    letter: { cue: 'letter-found', once: true, moment: 'La lettre pour André est dans la cabine', say: ['Une lettre ? Pour moi ?', 'La lis pas. Pose-la devant la porte.'] },
  }),
  ...speak('post', 'leonie', {
    asleep: { not: 'dam-root', say: { act: 'sleep', note: 'Assise derrière le guichet, tampon levé, du sable jusqu’à la taille.' } },
    wakes: { cue: 'wakes', once: true, moment: 'Ambroise a rendu la moitié de son eau', say: ['J’ai rêvé que je gardais un mur.', 'Toute la nuit. C’est épuisant, ce métier.'] },
    sort: { done: 'dam-root', say: 'Onze sacs en retard. Je commence par les anniversaires.' },
    him: { done: 'dam-root', say: 'Il ne me connaît pas. Il finit mes phrases, mais il ne me connaît pas.' },
  }),
];

/** P5, the dam. Ambroise was given back the water of somebody else. */
export const DAM: readonly Word[] = [
  ...speak('phone', 'dede', { dam: { cue: 'dam', once: true, moment: 'Le mur du barrage est en vue', say: 'Y a un gardien. Il est gentil. Il va te prendre pour quelqu’un, dis pas non.' } }),
  ...speak('dam', 'ambroise', {
    next: { cue: 'arrive', once: true, moment: 'Pete s’avance sur la crête du barrage', say: ['Suivant.', { act: 'fret', note: 'Il tamponne un caillou, le pose sur une pile, lève les yeux.' }, 'Vous n’êtes pas suivi ?'] },
    stones: { not: 'dam-root', say: { act: 'stand', note: 'Il trie des cailloux par taille, puis par destinataire.' } },
    mail: { cue: 'root', once: true, moment: 'Pete accroche la racine au treuil', say: ['Lâchez ça ! C’est ma boîte aux lettres.', { act: 'startle', note: 'Il se met devant la racine. Il ne sait pas pourquoi.' }] },
    gate: { cue: 'gate', once: true, moment: 'Pete pose la main sur la vanne', say: ['Ça, je connais. Un quart de tour, et on attend.', 'Comment je connais ça ?'] },
    letter: { cue: 'gives-letter', once: true, moment: 'Pete tend la lettre de Léonie', say: ['C’est mon écriture.', '… Non. Moi, j’appuie plus.'] },
    share: { cue: 'share', once: true, moment: 'Ambroise trempe la main dans le seau de Léonie', say: ['Prenez-en la moitié.', 'La moitié de quoi, je vous laisse voir.'] },
    after: { done: 'dam-root', say: 'Je ne sais plus faire les paquets. Avant-hier, je savais.' },
    wall: { done: 'dam-root', hours: [7, 20], say: 'Un quart de tour le matin. Le reste du temps, je lui écris.' },
    night: { hours: [20, 7], say: { act: 'watch', note: 'Il lit des cailloux à la lampe, dans l’ordre.' } },
  }),
];
