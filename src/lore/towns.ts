import { speak, type Word } from './types';

const cliff = 'balconies' as const, port = 'dry-harbour' as const;
/** Two shores which do not have the sun at the same hours. 3: the wheel turns again. */
export const BALCONIES: readonly Word[] = [
  ...speak(cliff, 'clarisse', {
    truck: { once: true, say: 'Camion ! … Vous êtes déjà là.' },
    arch: { hours: [6, 20], say: 'Au milieu de la voûte. Les bords, il y a des dates dessus.' },
    horn: { cue: 'horn', say: { act: 'cheer', note: 'Elle répond au cornet, un peu plus haut.' } },
    chair: { hours: [17, 21], say: 'Encore un tour de rail et je rentre. Il y a cinq minutes de soleil, là-bas.' },
    dark: { hours: [21, 6], say: 'La nuit, je reconnais au bruit. Vous, vous avez une porte qui ferme mal.' },
  }),
  ...speak(cliff, 'nestor', {
    dates: { hours: [6, 21], say: 'Elle sonne, je note. Une date par choc. En rouge, c’est moi.' },
    shade: { hours: [9, 18], say: 'Elle suit le soleil, je suis l’ombre. On se croise à midi.' },
    fret: { hours: [21, 6], say: { act: 'fret', note: 'Il vérifie le frein de la chaise vide, puis celui de l’autre.' } },
  }),
  ...speak(cliff, 'paulette', {
    helmet: { hours: [7, 19], say: 'Le casque, monsieur. C’est l’heure des abricots.' },
    step: { hours: [7, 19], say: ['Un pas en arrière.', { act: 'watch', note: 'Quelque chose s’écrase où Pete se tenait.' }, 'Voilà. Trois sous.'] },
    above: { hours: [7, 19], say: 'Ça vient de chez les gens du dessus. Ils réclament. Je rends les noyaux.' },
    nets: { hours: [19, 7], say: { act: 'sleep', note: 'Elle dort sous l’auvent, le casque sur le ventre.' } },
    hats: { state: 3, hours: [7, 19], say: 'Avec l’eau, ils arrosent. Avec l’eau, ça grossit. J’ai commandé des casques.' },
  }),
  ...speak(cliff, 'gustave', {
    catch: { hours: [7, 19], say: { act: 'carry', note: 'Il rattrape une prune au vol, la pose sur la pile, reprend sa phrase muette.' } },
    fold: { hours: [19, 7], say: { act: 'knead', note: 'Il plie les filets. Il en laisse un tendu.' } },
  }),
  ...speak(cliff, 'ulysse', {
    cargo: { hours: [6, 21], say: 'L’eau monte, la lumière descend. Je fais les deux.' },
    middle: { say: 'À mi-corde, on n’est chez personne. J’y mange.' },
    asked: { hours: [6, 21], say: 'En bas, ils veulent savoir s’il fait beau. En haut, s’il fait frais.' },
    hang: { hours: [21, 6], say: { act: 'sit', note: 'La nacelle est arrêtée à mi-hauteur. Une lampe, une gamelle.' } },
    wheel: { state: 3, say: 'La roue monte l’eau toute seule. Il me reste les gens. Je vais plus doucement.' },
  }),
  ...speak(cliff, 'blandine', {
    bubble: { hours: [8, 21], say: ['Regardez la bulle.', ['edmond', 'Elle est au milieu.'], 'Au milieu de chez vous.'] },
    halves: { hours: [8, 21], say: ['Quatre centimètres.', ['edmond', 'Trois et demi.'], 'Vous êtes témoin.'] },
    shut: { hours: [21, 8], say: { act: 'watch', note: 'Elle regarde les lampes de l’autre rive s’éteindre, et compte.' } },
    dry: { state: 3, hours: [8, 21], say: 'Il y a de l’eau des deux côtés. On ne sait plus quoi se dire.' },
  }),
  ...speak(cliff, 'edmond', {
    hour: { hours: [8, 21], say: 'Chez elle, on ferme. Chez moi, on vient d’ouvrir. C’est la même table.' },
    game: { hours: [15, 21], say: ['On fait une partie ?', ['blandine', 'À quoi ?'], 'À celui qui n’en parle pas.'] },
    bed: { hours: [21, 8], say: { act: 'sleep', note: 'Il s’est endormi à la table, côté Soir.' } },
  }),
  ...speak(cliff, 'octave', {
    root: { hours: [7, 20], say: 'Je ne suis pas coincé. J’ai pris.' },
    biscuit: { hours: [7, 20], say: 'Les réponses remontent avec un biscuit. Sinon, je les remonte moins vite.' },
    view: { hours: [20, 7], say: 'D’ici, on voit les phares jusqu’au plateau. Les vôtres louchent.' },
  }),
];

/** Those of the Quays wait for the sea; those of the Mud have cut a door at the foot of the wall. 3: three centimetres of water. */
export const HARBOUR: readonly Word[] = [
  ...speak(port, 'ferdinand', {
    hail: { hours: [6, 21], say: [{ act: 'wave', note: 'Il salue le large.' }, 'C’était une dune. Ça ne coûte rien.'] },
    jar: { hours: [6, 21], say: 'Un pied dans l’eau, c’est le règlement. Le reste du port, je ne m’en occupe pas.' },
    horn: { cue: 'horn', say: 'À bâbord ! … À gauche, je veux dire.' },
    night: { hours: [21, 6], say: 'Rien en vue. Mais vraiment rien. On voit bien, ce soir.' },
    cap: { state: 3, hours: [6, 21], say: 'Trois centimètres. J’ai remis la casquette.' },
  }),
  ...speak(port, 'prosper', {
    forty: { hours: [8, 22], say: 'Quarante ans d’âge. Goûtez. Hein ? On sent le quai.' },
    oldest: { hours: [18, 22], say: 'Le plus vieux n’est pas à vendre. Je le sors quand quelqu’un s’en va.' },
    shut: { hours: [22, 8], say: { act: 'sweep', note: 'Il ramasse le sel tombé grain à grain et le remet dans le bon bocal.' } },
    melt: { state: 3, hours: [8, 22], say: 'Elle va me fondre le stock. Je suis pour, hein. Je suis pour.' },
  }),
  ...speak(port, 'hortense', {
    mend: { hours: [6, 20], say: 'Quand elle reviendra, il faudra des filets. Voilà ce que je fais.' },
    mesh: { hours: [6, 20], say: 'Une maille par jour. Si je finis, je fais quoi ?' },
    sister: { hours: [6, 20], say: 'Ma sœur a percé une porte, en bas. Je lui parle depuis l’échelle.' },
    lamp: { hours: [20, 6], say: { act: 'knead', note: 'Elle répare au toucher. La lampe est tournée vers le large.' } },
    small: { state: 3, hours: [6, 20], say: 'C’est peu, trois centimètres. Il faudra des petits poissons.' },
  }),
  ...speak(port, 'marin', {
    west: { hours: [6, 20], say: { act: 'watch', note: 'Il regarde l’ouest. Il se pousse un peu, pour laisser une place.' } },
    night: { hours: [20, 6], say: { act: 'sleep', note: 'Il dort sur la chaise, tourné du bon côté.' } },
    wet: { state: 3, say: { act: 'stand', note: 'Il est descendu. Il a de l’eau jusqu’aux chevilles et ne bouge pas.' } },
  }),
  ...speak(port, 'apolline', {
    tide: { hours: [7, 21], say: 'Pleine mer à dix-huit heures douze. Elle ne vient pas, mais elle est à l’heure.' },
    minute: { hours: [7, 21], say: 'Hier, j’ai avancé la marée d’une minute. Les gens étaient contents.' },
    wind: { hours: [21, 7], say: { act: 'wrench', note: 'Elle remonte douze pendules. Aucune ne donne la même mer.' } },
    early: { state: 3, hours: [7, 21], say: 'Elle est venue six minutes trop tôt. J’ai tout à refaire.' },
  }),
  ...speak(port, 'justin', {
    door: { hours: [6, 21], say: 'Passez par en bas. Nous, on a une porte.' },
    father: { hours: [6, 21], say: 'Mon père est des Quais. Quand il vient dîner, il entre par la fenêtre.' },
    sill: { hours: [6, 21], say: 'Dix centimètres de seuil. On n’est pas fous non plus.' },
    asleep: { hours: [21, 6], say: { act: 'sleep', note: 'Il dort contre sa porte neuve.' } },
    socks: { state: 3, hours: [6, 21], say: 'J’ai les chaussettes trempées. Mon père n’a rien dit. Il est venu exprès.' },
  }),
  ...speak(port, 'estelle', {
    warn: { hours: [18, 7], say: 'Il n’y a personne à prévenir. Je préviens quand même.' },
    dawn: { hours: [5, 7], say: 'Quand le vrai se lève, je ne sais plus lequel regarder.' },
    day: { hours: [7, 18], say: { act: 'sleep', note: 'Elle dort debout dans la lanterne, la tête vers le soleil.' } },
  }),
  ...speak(port, 'sylvain', {
    proof: { hours: [8, 19], say: 'Ils savent tous nager. On n’a jamais eu de preuve du contraire.' },
    pool: { hours: [19, 8], say: { act: 'sweep', note: 'Il balaie le fond du bassin, longueur après longueur.' } },
    practice: { state: 3, hours: [8, 19], say: 'On passe à la pratique. Sur le ventre, ça racle.' },
  }),
];
