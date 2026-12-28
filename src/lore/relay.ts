import { speak, type Word } from './types';

const on = 'three-drops' as const, phone = 'phone' as const;
/** P1, the first delivery. The cues are asked for by src/stories/first/story.ts and src/relay/index.ts; `moment` says what the player must be looking at. */
export const FIRST_DELIVERY: readonly Word[] = [
  ...speak(phone, 'dede', {
    garage_call: { cue: 'garage_call', once: true, moment: 'Pete décroche', say: 'Allô, c’est Dédé. J’appelle pour rien. Enfin si, cette fois j’ai un truc.' },
    garage_parcel: { cue: 'garage_parcel', once: true, moment: 'Le téléphone, encore', say: 'Y a un bocal sur ton siège. Me demande pas comment il est arrivé.' },
    garage_care: { cue: 'garage_care', once: true, moment: 'Pete s’assoit à côté du bocal', say: ['C’est le levain de Fernand, aux Trois-Gouttes.', 'Il s’appelle Jean-Pierre. Roule comme s’il dormait.'] },
    road_directions: { cue: 'road_directions', once: true, moment: 'La cour est derrière', say: 'Suis les poteaux. Si t’en vois plus, c’est que t’es allé trop vite.' },
    road_batteries: { cue: 'road_batteries', once: true, moment: 'Ligne droite, rien à voir', say: 'T’aurais pas deux piles ? Des petites. C’est pour la radio. Donc un peu pour toi.' },
    city_seen: { cue: 'city_seen', once: true, moment: 'Le collecteur passe l’horizon', say: 'Tu la vois, la grande fleur ? Ma mère disait qu’on l’entendait couler d’ici.' },
    city_later: { cue: 'city_later', once: true, moment: 'La ville, au loin, ne bouge pas', say: 'On t’attend pas là-bas. Remarque, on t’attend nulle part. Fais comme tu veux.' },
    dede_after: { cue: 'dede_after', once: true, moment: 'Pete reprend le volant, le siège est vide', say: 'Alors, Jean-Pierre, il a fait bon voyage ? … Non, je demande. C’est tout.' },
    dede_next: { cue: 'dede_next', once: true, moment: 'Le premier colis de Fernand est à bord', say: 'J’ai une autre adresse, si t’as le temps. Moi, j’ai le temps.' },
    dede_bread: { cue: 'dede_bread', once: true, moment: 'La tournée du pain est finie', say: 'C’est du pain ? Ça sent jusque dans le téléphone.' },
  }),
  ...speak(on, 'dede', {
    relay_arrival: { cue: 'relay_arrival', once: true, moment: 'Le relais est en vue', say: 'C’est là. Avant, tu klaxonnais trois fois et y avait un café qui sortait.' },
    relay_notice: { cue: 'relay_notice', once: true, moment: 'Pete s’arrête devant l’affiche', say: ['L’affiche y est encore ? « Deux heures. »', 'C’est bien écrit, remarque.'] },
    relay_baker: { cue: 'relay_baker', once: true, moment: 'Pete voit Fernand, la main tendue', say: 'Touche à rien. Il dort. … Je crois qu’il dort.' },
    relay_bucket: { cue: 'relay_bucket', once: true, moment: 'Le Flétri passe avec son seau', say: 'Le machin avec le seau, laisse-le faire. Il est vide, son seau.' },
    tank_found: { cue: 'tank_found', once: true, moment: 'Pete regarde la citerne couchée', say: 'La citerne est tombée sur l’arrivée. Ton treuil, il tient encore ?' },
    tank_anchor: { cue: 'tank_anchor', once: true, moment: 'Le crochet est posé', say: 'Cale-toi bien. Sinon c’est elle qui te tire, et après on a deux problèmes.' },
    tank_done: { cue: 'tank_done', once: true, moment: 'La citerne est dégagée', say: 'Voilà. Elle penchait déjà le jour de l’inauguration.' },
    valve_seen: { cue: 'valve_seen', once: true, moment: 'Pete lève les yeux vers le toit', say: 'La vanne est sur le toit. Me demande pas pourquoi. C’est la mairie.' },
    roots_seen: { cue: 'roots_seen', once: true, moment: 'Les racines serrent la pompe', say: 'Des racines dans la pompe. Bah oui. Elles ont soif aussi, les racines.' },
    roots_done: { cue: 'roots_done', once: true, moment: 'La pompe est libre', say: 'C’est plus calme, là. Non ? Moi d’ici, je trouve.' },
    part_missing: { cue: 'part_missing', once: true, moment: 'Il manque un raccord', say: 'Il manque un raccord. Regarde dans les caisses de Gilbert. Y a de tout.' },
    part_found: { cue: 'part_found', once: true, moment: 'Pete ramasse le raccord', say: 'Y a une flèche dessus. C’est vers le bas. Ou c’est vers la ville.' },
    water_wait: { cue: 'water_wait', once: true, moment: 'Tout est posé, rien ne vient', say: 'Rien ? … Bouge pas. J’écoute.' },
    water_hint: { cue: 'water_hint', once: true, moment: 'Une demi-minute a passé, le canal est toujours sec', say: 'Le lundi, y avait toujours quelqu’un les pieds dedans. … Je dis ça, c’est un souvenir.' },
    water_back: { cue: 'water_back', once: true, moment: 'L’eau touche les bottes de Pete', say: 'Ça coule. … Dis donc. Ça coule.' },
  }),
  ...speak(on, 'fernand', {
    baker_wakes: { cue: 'baker_wakes', once: true, moment: 'L’eau atteint le comptoir', say: '… et avec ceci ?' },
    baker_date: { cue: 'baker_date', once: true, moment: 'Fernand regarde ses mains', say: 'Vous avez du sable partout. … Ah non, c’est moi. On est toujours lundi ?' },
    baker_starter: { cue: 'baker_starter', once: true, moment: 'Pete pose le bocal sous sa main', say: 'C’est mon bocal, ça ! Il est en pleine forme ! … Qui s’en est occupé ?' },
    baker_batch: { cue: 'baker_batch', once: true, moment: 'Le four fume', say: 'Première fournée ! Elle est ratée. Prenez-en deux.' },
    letter: { cue: 'gives-letter', once: true, moment: 'Pete tend la lettre à Fernand', say: ['« Deux ficelles lundi, comme d’habitude. Augustine. »', 'Deux ficelles. Elles sont prêtes. … Elles étaient prêtes.'] },
  }),
  ...speak('dry-harbour', 'weigher', { bread: { cue: 'bread', once: true, moment: 'Pete donne le pain de Fernand au Peseur', say: 'Quatre cents grammes. … Et la croûte en plus. C’est du pain honnête, ça.' } }),
  ...speak(on, 'josette', { mender_awning: { cue: 'mender_awning', once: true, moment: 'Le store est déroulé', say: 'Les rayures, c’est dehors. Onze ans qu’il est à l’envers, ça m’énerve.' } }),
  ...speak(on, 'gilbert', { gilbert_form: { cue: 'gilbert_form', once: true, moment: 'Gilbert voit le raccord rouge sur la conduite', say: 'Vous avez pris ça dans mes caisses. Faudra signer. … Après le café.' } }),
  ...speak(on, 'vera', { radio_news: { cue: 'radio_news', once: true, moment: 'Les lampes du relais s’allument, la radio aussi', say: ['Les Trois-Gouttes ont de l’eau. Je le répète, parce que ça me fait plaisir.', 'La coupure aura duré deux heures et onze ans.', 'La mairie s’excuse pour les deux heures.'] } }),
];

/** The relay on all the other days. */
export const RELAY: readonly Word[] = [
  ...speak(on, 'fernand', {
    taste: { state: 3, once: true, hours: [6, 20], say: 'Goûtez. … Alors ? … ALORS ?' },
    change: { state: 2, hours: [6, 20], say: 'Je vous dois la monnaie, si, si, je l’ai là depuis un moment. Elle est toute chaude.' },
    lady: { state: 2, hours: [6, 20], say: 'Juste avant vous, il y avait une dame. Deux ficelles. Elle montait se faire coiffer.' },
    starter: { state: 3, say: 'Il y a un prénom sous le bocal, au crayon. C’est qui, Jean-Pierre ?' },
    client: { state: 3, done: 'first-delivery', hours: [6, 20], say: 'La baguette du numéro un est prête, emballée, tout. Il ne manque que quelqu’un.' },
    caller: { state: 3, hours: [6, 22], say: 'Il y a un monsieur qui téléphone. Il demande si c’est ouvert. Il ne vient pas.' },
    awake: { state: 2, hours: [20, 6], say: 'Je n’aime plus trop dormir, alors je fais des brioches. … Vous en voulez quarante ?' },
  }),
  ...speak(on, 'josette', {
    straight: { state: 3, hours: [8, 19], say: 'C’est droit. … Reculez. … C’était droit de près.' },
    ladder: { state: 3, hours: [8, 19], say: 'Vous pouvez tenir l’escabeau ? … Il tient tout seul. Mais c’est mieux.' },
    down: { state: 3, hours: [19, 8], say: 'Regardez. Rien ne pend, rien ne goutte, rien ne bat. … Je reste encore un peu.' },
  }),
  ...speak(on, 'gilbert', {
    size: { state: 3, hours: [7, 20], say: 'C’est du soixante-trois. Remettez-le dans la caisse. L’autre caisse.' },
    pause: { state: 3, hours: [11, 15], say: 'Je ne suis pas en pause. Je contrôle la température. Avec les pieds. C’est la procédure.' },
    notice: { state: 3, hours: [7, 20], say: 'L’affiche, je vais l’enlever. … Je n’ai pas la bonne spatule.' },
    thanks: { state: 3, once: true, done: ['first-delivery', 'last-train'], say: ['Au fait. Pour le raccord. Et l’eau, et… enfin. Merci.', { silence: 1.5 }, 'Voilà. C’est noté. Circulez.'] },
    count: { state: 3, hours: [20, 7], say: { act: 'watch', note: 'Il compte ses caisses à la lampe. Il passe devant l’affiche sans tourner la tête.', prop: 'l’affiche « Deux heures »' } },
  }),
];
