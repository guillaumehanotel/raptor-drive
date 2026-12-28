import { speak, type Word } from './types';

const cliff = 'balconies' as const, port = 'dry-harbour' as const;
/** Two shores which do not have the sun at the same hours. 3: the wheel turns again. */
export const BALCONIES: readonly Word[] = [
  ...speak(cliff, 'clarisse', {
    truck: { once: true, say: 'Camion ! … Vous êtes déjà là.' },
    arch: { hours: [6, 20], say: 'Au milieu de la voûte, bien au milieu ! Sur les bords, il y a des dates !' },
    horn: { cue: 'horn', say: { act: 'cheer', note: 'Elle répond au cornet, un peu plus haut.' } },
    chair: { hours: [17, 21], say: 'Cinq minutes de soleil au bout du rail, et personne dessus ! … J’y vais.' },
    dark: { hours: [21, 6], say: 'La nuit, je reconnais au bruit. Vous, vous avez une porte qui ferme mal.' },
    many: { state: 3, hours: [6, 21], say: 'Quatorze camions ! Quatorze ! J’ai plus de souffle et Nestor a plus de rouge !' },
  }),
  ...speak(cliff, 'nestor', {
    dates: { hours: [6, 21], say: 'Mardi, une aile. Jeudi, un rétroviseur. En rouge : moi.' },
    yours: { hours: [6, 21], say: 'Le vôtre : une ligne, réservée. Encore blanche. Passez au milieu.' },
    fret: { hours: [21, 6], say: { act: 'fret', note: 'Il vérifie le frein de la chaise vide, puis celui de l’autre.', prop: 'deux chaises sur rail' } },
  }),
  ...speak(cliff, 'paulette', {
    helmet: { hours: [7, 19], say: 'Le casque, monsieur. C’est l’heure des abricots.' },
    step: { hours: [7, 19], say: ['Un pas en arrière.', { act: 'watch', note: 'Quelque chose s’écrase où Pete se tenait.', prop: 'un fruit qui tombe' }, 'Voilà. Trois sous.'] },
    above: { hours: [7, 19], say: 'Ça tombe de chez les gens du dessus. Ils ont réclamé, alors je rends les noyaux.' },
    nets: { hours: [19, 7], say: { act: 'sleep', note: 'Elle dort sous l’auvent, le casque sur le ventre.' } },
    bigger: { state: 3, hours: [7, 19], say: 'Ils arrosent, là-haut ! Vous avez vu cette prune ? On l’a rattrapée à deux !' },
  }),
  ...speak(cliff, 'gustave', {
    catch: { hours: [7, 19], say: { act: 'carry', note: 'Il rattrape une prune au vol et la pose sur la pile.', prop: 'un fruit qui tombe' } },
    fold: { hours: [19, 7], say: { act: 'knead', note: 'Il plie les filets. Il en laisse un tendu.' } },
  }),
  ...speak(cliff, 'ulysse', {
    cargo: { hours: [6, 21], say: 'Je monte l’eau, je descends la lumière, et j’en renverse autant à l’aller qu’au retour.' },
    middle: { say: 'À mi-corde, on n’est chez personne. J’y mange.' },
    hang: { hours: [21, 6], say: { act: 'sit', note: 'La nacelle est arrêtée à mi-hauteur.', prop: 'une lampe et une gamelle dans la nacelle' } },
    wheel: { state: 3, say: 'La roue monte l’eau toute seule. Il me reste les gens. Ça parle plus, et ça pèse moins.' },
  }),
  ...speak(cliff, 'soledad', {
    bubble: { hours: [8, 21], say: ['Regardez la bulle.', ['edmond', 'Elle est au milieu.'], 'Au milieu de chez vous.'] },
    halves: { hours: [8, 21], say: ['Quatre centimètres.', ['edmond', 'Trois et demi.'], 'Vous êtes témoin.'] },
    shut: { hours: [21, 8], say: { act: 'watch', note: 'Elle regarde les lampes de l’autre rive s’éteindre, et compte.' } },
    even: { state: 3, hours: [8, 21], say: ['De l’eau des deux côtés. L’affaire est close.', '… Dites, la table, elle penche.'] },
  }),
  ...speak(cliff, 'edmond', {
    hour: { hours: [8, 21], say: 'Chez elle, on ferme. Chez moi, on vient d’ouvrir. C’est la même table.' },
    game: { hours: [15, 21], say: ['On fait une partie ?', ['soledad', 'À quoi ?'], 'À celui qui n’en parle pas.'] },
    dance: { state: 3, hours: [17, 21], say: ['On danse ?', ['soledad', 'De quel côté ?'], 'On verra bien où on tombe.'] },
    bed: { hours: [21, 8], say: { act: 'sleep', note: 'Il s’est endormi à la table, côté Soir.' } },
  }),
  ...speak(cliff, 'octave', {
    root: { hours: [7, 20], say: 'Je ne suis pas coincé. J’ai pris.' },
    biscuit: { hours: [7, 20], say: 'Les réponses remontent avec un biscuit. Sans biscuit aussi, mais je soupire.' },
    view: { hours: [20, 7], say: 'Je vois les phares jusqu’au plateau, et si je peux me permettre, les vôtres louchent.' },
    leaf: { state: 3, hours: [7, 20], say: 'J’ai fait une feuille. Là, derrière. Je ne l’ai pas demandée, mais je la garde.' },
  }),
];

/** Those of the Quays wait for the sea; those of the Mud have cut a door at the foot of the wall. 3: three centimetres of water. */
export const HARBOUR: readonly Word[] = [
  ...speak(port, 'weigher', {
    hail: { hours: [6, 21], say: [{ act: 'wave', note: 'Il salue le large.' }, 'C’était une dune. Ça ne coûte rien.'] },
    jar: { hours: [6, 21], say: 'Un pied dans l’eau, c’est le règlement du port. Le reste du port, je ne m’en occupe pas.' },
    horn: { cue: 'horn', say: 'À bâbord ! … À gauche, je veux dire.' },
    night: { hours: [21, 6], say: 'Rien en vue. Mais alors, rien. On voit bien, ce soir.' },
    cap: { state: 3, hours: [6, 21], say: 'Trois centimètres. J’ai remis la casquette.' },
    boat: { state: 3, hours: [6, 21], say: 'Bateau ! Bateau ! … C’est une baignoire. Mais il y a quelqu’un dedans !' },
  }),
  ...speak(port, 'prosper', {
    forty: { hours: [8, 22], say: 'Quarante ans d’âge. Au nez, la corde mouillée. En bouche… attendez… le quai.' },
    oldest: { hours: [18, 22], say: 'Le plus vieux n’est pas à vendre. Je le sors quand quelqu’un s’en va.' },
    shut: { hours: [22, 8], say: { act: 'sweep', note: 'Il ramasse le sel tombé grain à grain et le remet dans le bon bocal.' } },
    melt: { state: 3, hours: [8, 22], say: 'Elle va me fondre le stock. Je suis pour, hein. Je suis pour.' },
  }),
  ...speak(port, 'hortense', {
    mend: { hours: [6, 20], say: 'Quand elle reviendra, il faudra des filets, et on viendra me chercher, et je serai prête.' },
    mesh: { hours: [6, 20], say: 'Une maille par jour. Si je finis, je fais quoi ?' },
    sister: { hours: [6, 20], say: 'Ma sœur a percé une porte, en bas. On se verra quand elle montera, ou quand je descendrai.' },
    lamp: { hours: [20, 6], say: { act: 'knead', note: 'Elle répare au toucher. La lampe est tournée vers le large.', prop: 'une lampe à sa fenêtre, tournée vers l’ouest' } },
    small: { state: 3, hours: [6, 20], say: 'Trois centimètres. … Il faudra des tout petits poissons.' },
  }),
  ...speak(port, 'marin', {
    west: { hours: [6, 20], say: { act: 'watch', note: 'Il regarde l’ouest.', prop: 'une chaise de bistrot, pas du même bois que les autres' } },
    night: { hours: [20, 6], say: { act: 'sleep', note: 'Il dort sur la chaise, tourné du bon côté.' } },
    wet: { state: 3, say: { act: 'stand', note: 'Il est descendu. Il a de l’eau jusqu’aux chevilles et ne bouge pas.', prop: 'la chaise, vide, en haut' } },
  }),
  ...speak(port, 'apolline', {
    tide: { hours: [7, 21], say: 'Pleine mer à dix-huit heures douze. Elle ne vient pas, mais elle est à l’heure.' },
    minute: { hours: [7, 21], say: 'Hier, j’ai avancé la marée d’une minute. Les gens étaient contents.' },
    wind: { hours: [21, 7], say: { act: 'wrench', note: 'Elle remonte douze pendules, une par une.' } },
    early: { state: 3, hours: [7, 21], say: 'Elle est venue six minutes trop tôt ! Six ! Elle est venue ! … J’ai tout à refaire.' },
  }),
  ...speak(port, 'justin', {
    father: { hours: [6, 21], say: 'Mon père est des Quais, alors quand il vient dîner, il entre par la fenêtre.' },
    sill: { hours: [6, 21], say: 'Dix centimètres de seuil, parce que mon père disait vingt et que ma femme disait zéro.' },
    asleep: { hours: [21, 6], say: { act: 'sleep', note: 'Il dort contre sa porte neuve.' } },
    socks: { state: 3, hours: [6, 21], say: 'J’ai les chaussettes trempées, et mon père est venu exprès pour ne rien dire.' },
  }),
  ...speak(port, 'estelle', {
    backwards: { hours: [18, 7], say: 'Hier, j’ai fait tourner la lampe à l’envers. Personne n’a réclamé.' },
    dawn: { hours: [5, 7], say: 'Quand le vrai se lève, je ne sais plus lequel regarder.' },
    day: { hours: [7, 18], say: { act: 'sleep', note: 'Elle dort debout dans la lanterne, la tête vers le soleil.' } },
    answer: { state: 3, hours: [18, 7], say: 'On m’a répondu, cette nuit ! Des phares, deux coups. J’ai refait un tour. Deux coups !' },
  }),
  ...speak(port, 'sylvain', {
    breathe: { hours: [8, 19], say: 'Les bras, les jambes, on respire. Le menton hors du sable. Hors du sable, le menton !' },
    proof: { hours: [8, 19], say: 'Ils savent tous nager. On n’a jamais eu de preuve du contraire.' },
    pool: { hours: [19, 8], say: { act: 'sweep', note: 'Il balaie le fond du bassin, longueur après longueur.' } },
    floats: { state: 3, hours: [8, 19], say: 'Il flotte ! Regardez-le ! Il touche un peu, mais il flotte ! Allez, un autre !' },
  }),
];
