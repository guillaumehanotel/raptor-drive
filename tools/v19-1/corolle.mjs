// LA COROLLE, V19.1 — the plan that was kept. The land first (site.mjs), then the ways drawn by hand, in the order
// the town laid them; then what each quarter is. The blocks between them are cut and built by town.mjs.
//   node tools/v19-1/corolle.mjs            writes public/world/cities/corolle-191.json
import { writeFileSync } from 'node:fs';
import { Net } from './net.mjs';
import { assemble, WIDTHS } from './town.mjs';
import { P, O, onTable, r1 } from './site.mjs';

const { BLVD, RUE, RUELLE, VENELLE } = WIDTHS;
export const AGES = [
  { id: 1, name: 'La Source', ago: 'il y a environ trois cents ans', about: 'Des éleveurs s’arrêtent sous la Souche pétrifiée, là où l’eau sort seule de la roche.' },
  { id: 2, name: 'Les Terrasses', ago: 'de deux cents à soixante ans', about: 'Le ruisseau est mené de planche en planche ; le village descend l’Éperon, passe le ravin, tient marché au gué.' },
  { id: 3, name: 'La Compagnie', ago: 'il y a soixante ans', about: 'La Compagnie des Eaux amène l’aqueduc, taille la Table, plante le Porte-Greffe au pied du Collecteur et trace sa ville à la règle.' },
  { id: 4, name: 'L’Industrie', ago: 'de cinquante à trente ans', about: 'La carrière devient les Cuves, le rail arrive par le sud-ouest, les Halles doublent.' },
  { id: 5, name: 'Les Boutures', ago: 'de trente à douze ans', about: 'Les belles années : on loge tout le monde, en rangées au nord, sous les arches au sud.' },
  { id: 6, name: 'La Coupure', ago: 'il y a onze ans, puis la Tempête', about: 'Le vieux circuit est débranché un lundi. Sept ans plus tard le sable prend le sud-est. Le haut dort, le bas tient.' },
  { id: 7, name: 'Aujourd’hui', ago: '', about: 'On vit en bas, près du filet d’eau. On bricole des pistes par-dessus le sable et des ateliers sous les arches.' },
];

const T = (d, deg) => { const p = onTable(d, deg); return [p[0] - O[0], p[1] - O[1]]; };
const B = [-162, 4], L = [340, 80];
/** Where the Belt stands on its arches, from the shoulder of the Table round to its last arch; then the piers the Storm left. */
export const BELT = [[-108, -98], [-150, -105], [-275, -50], [-330, 65], [-305, 215], [-210, 345], [-50, 430], [125, 440], [280, 375], [385, 270]], BELT_LOST = [[430, 190], [455, 140], [468, 60], [470, 5]];
export const AQUEDUCT = [[50, -950], [48, -700], [40, -450], [28, -255], [30, -180]];
export const CHANNEL = 136;
/** The height of the dry channel along the Aqueduct and along the Belt: level, but for where each one touches the Table, of a step with its ground. */
const aqueductY = (k) => (k === AQUEDUCT.length - 1 ? 135.6 : CHANNEL), beltY = (k) => (k === 0 ? 136.9 : CHANNEL);
/** The ring road as the town asks the map to draw it: over the pass of the Heights, across the brook, in front of the station. */
const RING = [[-1150, -100], [-1140, 200], [-1085, 490], [-1000, 660], [-900, 790], [-800, 860], [-700, 905], [-560, 960], [-420, 1070], [-250, 1140], [-100, 1150], [500, 1040], [950, 650], [1150, -150], [960, -670], [560, -1010], [100, -1150], [-480, -1050], [-800, -820], [-955, -608], [-1085, -380], [-1150, -100]];

export function draw() {
  const net = new Net(), W = (id, name, cls, pts, more = {}) => net.way(id, name, cls.kind, cls.who, more.half ?? cls.half, pts.map((p) => (p.length > 2 ? P(p[0], p[1], p[2]) : P(p[0], p[1]))), (({ half, ...rest }) => rest)(more));
  const ROAD = { kind: 'road', who: 'car', half: 5 }, TRACK = { kind: 'lane', who: 'car', half: 2.4 }, STEPS = { kind: 'stair', who: 'foot', half: 1.6 }, PATH = { kind: 'lane', who: 'foot', half: 1.3 };

  // ── Age 1: the spring, the bed, the ford, the ridge ──
  W('le-lit', 'Le Lit', TRACK, [[-482, -105], [-492, 15], [-545, 140], [-635, 260], [-760, 365], [-850, 445], [-960, 440], [-1085, 490]], { age: 1, about: 'Le fond du ravin, à sec dix mois sur douze : la plus vieille route de la ville, et la seule qui passe sous tous ses ponts.' });
  W('sente-de-la-source', 'Les marches de la Source', STEPS, [[-482, -105], [-508, -217], [-542, -305]], { age: 1, end: true, about: 'Du Pont-Vieux à la grotte, dans le lit du torrent.' });
  W('chemin-du-gue', 'Le chemin du Gué', TRACK, [[-860, -20], [-850, 120], [-812, 262], [-760, 365], [-700, 445], [-640, 560], [-600, 680], [-592, 740], [-585, 790]], { age: 1 });
  W('route-du-couchant', 'La route du Couchant', ROAD, [[-1150, -100], [-1000, -70], [-860, -20], [-745, 55], [-672, 122], [-614, 161]], { age: 1 });
  W('les-degres', 'Les Degrés', STEPS, [[-513, -72], [-545, -140], [-572, -212], [-598, -288], [-618, -348]], { age: 1, about: 'L’échine de la vieille ville : du pont à la Souche, cinquante mètres de marches.' });
  W('montee-du-soir', 'La montée du Soir', TRACK, [[-513, -72], [-580, -82], [-655, -108], [-725, -150], [-778, -228], [-795, -318], [-772, -402]], { age: 1 });
  W('chemin-des-hauts', 'Le chemin des Hauts', TRACK, [[-772, -402], [-730, -462], [-672, -478], [-628, -452]], { age: 1 });
  W('tour-de-la-souche', 'Le tour de la Souche', PATH, [[-583, -402], [-602, -446], [-628, -452], [-668, -446], [-694, -412], [-690, -372], [-658, -348], [-618, -348], [-590, -366], [-583, -402]], { age: 1, half: 1.8 });
  W('descente-des-hauts', 'La descente des Hauts', TRACK, [[-772, -402], [-852, -418], [-935, -378], [-992, -282], [-1012, -170], [-1000, -70]], { age: 2 });

  // ── Age 2: the terraces, the old bridge, the market town at the foot of the Table ──
  W('quai-de-la-mere', 'Le quai de la Mère', PATH, [[-513, -72], [-530, -150], [-548, -225], [-572, -212]], { age: 2 });
  W('pont-vieux', 'Le Pont-Vieux', { kind: 'bridge', who: 'car', half: 2.3 }, [[-455, -77, 119], [-513, -72, 119]], { age: 2 });
  W('rue-vieille', 'La rue Vieille', RUE, [[-140, -110], [-232, -120], [-322, -102], [-400, -86], [-455, -77]], { age: 2 });
  W('rive-droite', 'La Rive', RUELLE, [[-455, -77], [-458, -168], [-470, -250], [-452, -322], [-432, -352]], { age: 2 });
  W('quai-des-arcades', 'Le quai des Arcades', RUELLE, [[-455, -77], [-462, 0], [-468, 92], [-500, 150], [-546, 213]], { age: 2 });
  W('chemin-du-col', 'Le chemin du Col', RUE, [[-432, -352], [-385, -372], [-290, -336], [-180, -300], [-75, -285]], { age: 2, half: 2.8 });
  W('rue-du-bourg', 'La rue du Bourg', RUE, [[-290, -336], [-282, -222], [-322, -102]], { age: 2, half: 2.8 });
  W('chemin-des-jardins', 'Le chemin des Jardins', TRACK, [[-400, 205], [-455, 300], [-540, 385], [-640, 458], [-700, 445]], { age: 2 });
  W('route-du-fer', 'La route du Fer', ROAD, [[-100, 1150], [-72, 1098], [-52, 1030], [-60, 930], [-90, 800], [-110, 660], [-105, 540], [-80, 455], [-70, 380], [-75, 300], [-86, 258], [-100, 205], [-114, 165], [-128, 122], [-150, 62], B], { age: 2 });

  // ── Age 3: the Company. The aqueduct, the Table, the Belt, the street of the Clock ──
  W('route-de-l-aqueduc', 'L’avenue de la Prise', ROAD, [[100, -1150], [93, -1000], [88, -850], [86, -720], [84, -650], [68, -616], [44, -608], [20, -598], [0, -560], [-40, -400], [-75, -285], [-110, -190], [-140, -110], [-158, -50], B], { age: 3, about: 'Elle longe les arches pendant cinq cents mètres, puis passe dessous : la ville n’apparaît qu’après.' });
  W('route-du-levant', 'La route du Levant', ROAD, [[1150, -150], [980, -130], [820, -90], [660, -40], [520, 5], [400, 45], L], { age: 3 });
  W('pont-neuf', 'Le Pont-Neuf', { kind: 'bridge', who: 'car', half: 5 }, [[-614, 161, 120], [-546, 213, 120]], { age: 3 });
  W('cours-du-couchant', 'Le cours du Couchant', ROAD, [[-546, 213], [-480, 232], [-400, 205], [-318, 170], [-250, 125], [-200, 68], B], { age: 3, half: 6.5 });
  W('rue-de-l-horloge', 'La rue de l’Horloge', RUE, [B, [-280, 70], [-410, 100], [-468, 92]], { age: 3, about: 'Dans le lit du ru des Bains : la seule rue de la ville où l’eau n’a jamais cessé de couler, d’un filet.' });
  W('rue-des-halles', 'La rue des Halles', RUE, [[-322, -102], [-306, -20], [-286, 72]], { age: 3 });
  W('rue-sous-les-arches', 'La rue Sous-les-Arches', RUELLE, [[-140, -110], [-205, -76], [-270, -45], [-296, 6], [-322, 68], [-316, 140], [-318, 170]], { age: 3, half: 2.6, about: 'Le marché couvert de la ville : la Ceinture lui sert de toit, une boutique dans chaque arche.' });
  W('le-cours', 'Le Cours', ROAD, [[-250, 125], [-264, 170], [-262, 215], [-232, 268], [-185, 315], [-45, 395], [40, 400], [120, 405], [192, 378], [262, 345], [352, 255], [385, 160], L], { age: 3 });
  W('chemin-de-la-rigole', 'Le chemin de la Rigole', RUE, [L, [372, -20], [400, -130], [410, -250], [360, -320], [260, -330], [150, -290], [60, -262], [-75, -285]], { age: 3 });
  W('grand-degre', 'Le Grand Degré', { kind: 'stair', who: 'foot', half: 5 }, [B, [-128, 3], [-88, 1], [-52, 0]], { age: 3, straight: true, about: 'Le trop-plein du Collecteur descendait là, de bassin en bassin, entre deux volées de marches.' });
  W('rampe-du-pistil', 'La rampe du Pistil', RUE, [L, [285, 96], [200, 118], [150, 116], [110, 114], [52, 94], [22, 62], [14, 34]], { age: 3 });
  W('allee-de-la-compagnie', 'L’allée de la Compagnie', RUE, [[-52, 0], [-30, 22], [14, 34], [70, 30], [130, 10], [168, -22], [150, -62], [95, -80], [30, -72], [-25, -50], [-52, 0]], { age: 3 });
  W('rue-des-petales', 'La rue des Pétales', RUELLE, [[-110, -190], [-88, -173], ...[210, 232, 262, 292, 322, 352, 22].map((a) => T(0.76, a)), [150, 116]], { age: 3, half: 2.4 });
  W('pied-nord', 'La rue du Pied-de-Table', RUELLE, [[-110, -190], T(1.07, 222), T(1.07, 242), T(1.07, 262), T(1.06, 278), [150, -290]], { age: 3, half: 2.4 });
  W('rue-des-bains', 'La rue des Bains', RUE, [[-114, 165], ...[90, 75, 60, 45, 30, 15].map((a) => T(1.08, a)), L], { age: 3 });
  W('rue-des-thermes', 'La rue des Thermes', RUELLE, [T(1.08, 75), [50, 290], [40, 400]], { age: 3 });
  W('rue-du-lavoir', 'La rue du Lavoir', RUELLE, [T(1.08, 45), [200, 280], [192, 378]], { age: 3 });
  W('rue-du-foirail', 'La rue du Foirail', RUELLE, [[-264, 170], [-190, 172], [-114, 165]], { age: 3 });
  W('rue-des-rouliers', 'La rue des Rouliers', RUELLE, [[-232, 268], [-160, 262], [-86, 258]], { age: 3 });
  // The round walk of the Intake: the dry channel on the shoulder of the Table, from the aqueduct to the first arch of the Belt.
  W('ronde-de-la-prise', 'La ronde de la Prise', PATH, [[30, -180], T(0.9, 232), T(0.88, 212), T(0.86, 196), [-108, -98]], { age: 3, about: 'Le canal à sec, taillé dans le gradin : un balcon sur le Bourg et les Halles.' });
  W('degre-de-la-prise', 'Le degré de la Prise', STEPS, [[-108, -98], [-140, -110]], { age: 3, straight: true });
  // Flights of steps up the benches of the Table.
  for (const [k, a] of [232, 262].entries()) { const top = T(0.44, a), near = net.near('allee-de-la-compagnie', ...P(top[0], top[1])).point; W(`degre-des-petales-${k + 1}`, 'Les degrés des Pétales', STEPS, [T(1.07, a), T(0.76, a), [near[0] - O[0], near[1] - O[1]]], { age: 3, straight: true }); }
  for (const [k, a] of [300].entries()) { const top = T(0.44, a), near = net.near('allee-de-la-compagnie', ...P(top[0], top[1])).point; W(`degre-du-levant-${k + 1}`, 'Les degrés du Levant', STEPS, [T(0.76, a), [near[0] - O[0], near[1] - O[1]]], { age: 3, straight: true }); }

  // ── Age 4: the works, the rail ──
  W('grand-tour-gare', 'Le Grand Tour', ROAD, [[-900, 790], [-800, 860], [-700, 905], [-560, 960], [-420, 1070]], { age: 4, about: 'La rocade passe devant la gare : c’est sa place.' });
  W('avenue-de-la-gare', 'L’avenue de la Gare', ROAD, [[-700, 905], [-640, 845], [-585, 790], [-510, 650], [-440, 520], [-385, 400], [-340, 300], [-318, 170]], { age: 4 });
  W('rue-des-entrepots', 'La rue des Entrepôts', RUE, [[-510, 650], [-430, 725], [-400, 840], [-450, 930], [-560, 960]], { age: 4 });
  W('rue-du-depot', 'La rue du Dépôt', RUELLE, [[-585, 790], [-500, 820], [-400, 840]], { age: 4 });
  W('rue-des-voyageurs', 'La rue des Voyageurs', RUELLE, [[-800, 860], [-705, 810], [-592, 740]], { age: 4 });
  W('rampe-des-cuves', 'La rampe des Cuves', RUE, [[360, -320], [405, -300], [452, -330], [505, -382]], { age: 4 });
  W('fond-des-cuves', 'Le fond des Cuves', RUE, [[505, -382], [545, -445], [612, -452], [640, -392], [590, -335], [505, -382]], { age: 4 });
  W('chemin-du-banc', 'Le chemin du Banc', TRACK, [[410, -250], [520, -232], [640, -258], [722, -330], [738, -440], [684, -528], [560, -566], [432, -528], [318, -432], [260, -330]], { age: 4 });
  W('chemin-de-la-carriere', 'Le chemin de la Carrière', TRACK, [[722, -330], [768, -222], [820, -90]], { age: 4 });
  W('rue-de-la-ferraille', 'La rue de la Ferraille', RUELLE, [[660, -40], [682, 58], [640, 150], [560, 172], [455, 150], [385, 160]], { age: 4 });

  // ── Age 5: the Cuttings, the Unders ──
  W('rue-de-la-pepiniere', 'La rue de la Pépinière', RUE, [[-180, -300], [-222, -400], [-238, -480], [-215, -545]], { age: 5, half: 3 });
  W('rue-du-bassin', 'La rue du Bassin', RUE, [[-215, -545], [-80, -558], [0, -560], [120, -552], [248, -530]], { age: 5, half: 3 });
  W('rue-des-boutures', 'La rue des Boutures', RUE, [[248, -530], [268, -430], [260, -330]], { age: 5, half: 3 });
  W('chemin-des-dessous', 'Le chemin des Dessous', RUELLE, [[-340, 300], [-255, 395], [-80, 455], [130, 490], [300, 470], [262, 345]], { age: 5 });

  // ── Age 6 and 7: what the sand left, what people beat over it ──
  W('rue-des-ensables', 'La rue des Ensablés', { kind: 'lane', who: 'foot', half: 2.2 }, [[352, 255], [470, 300], [590, 380], [640, 500], [560, 600], [420, 640], [300, 600], [300, 470]], { age: 6 });
  W('rue-du-vent', 'La rue du Vent', { kind: 'lane', who: 'foot', half: 1.8 }, [[470, 300], [455, 440], [420, 640]], { age: 6 });

  // ── What only Pete takes: the dry channel on the arches. One steps into it from the Table; one leaves it by the air, or by the Dune ──
  const CANAL = { kind: 'catwalk', who: 'pete', half: 1.1 };
  W('canal-de-l-aqueduc', 'Le canal de l’Aqueduc', CANAL, AQUEDUCT.map(([e, s], k) => [e, s, aqueductY(k)]), { age: 3, about: 'À sec depuis la Coupure : un chemin de 800 m au-dessus des Boutures, large comme deux épaules.' });
  W('canal-de-la-ceinture', 'Le canal de la Ceinture', CANAL, BELT.map(([e, s], k) => [e, s, beltY(k)]), { age: 3, about: 'Le tour de la ville basse à seize mètres du sol, des Halles à la Grande Dune.' });

  // ── The Confines: the streets the Company laid for a town that never came, the farms of the valley, the field of stones ──
  W('avenue-des-traces', 'L’avenue des Tracés', RUE, [[248, -530], [308, -622], [368, -715], [428, -807], [560, -1010]], { age: 5, straight: true, end: true, about: 'Le lotissement que la Compagnie a tracé l’année de la Coupure : la chaussée, les bordures, pas une maison.' });
  W('rue-tracee-1', 'La première Tracée', RUELLE, [[165, -715], [308, -622], [367, -584]], { age: 5, straight: true, end: true });
  W('rue-tracee-2', 'La deuxième Tracée', RUELLE, [[225, -808], [368, -715], [427, -677]], { age: 5, straight: true, end: true });
  W('rue-tracee-3', 'La troisième Tracée', RUELLE, [[285, -900], [428, -807], [487, -769]], { age: 5, straight: true, end: true });
  W('rue-des-geometres', 'La rue des Géomètres', RUELLE, [[165, -715], [225, -808], [285, -900]], { age: 5, straight: true });
  W('chemin-des-bornes', 'Le chemin des Bornes', TRACK, [[-215, -545], [-268, -610], [-330, -640], [-420, -655]], { age: 2 });
  return net;
}

const Q = (pts) => pts.map((p) => P(p[0], p[1]));
export const DISTRICTS = [
  { id: 'vieille-souche', name: 'La Vieille Souche', age: 1, tissue: 'medina', pattern: 'medina', lived: 0.55, role: 'La ville d’avant la Compagnie, sur le rocher.', points: Q([[-505, -60], [-560, -70], [-660, -98], [-735, -145], [-790, -225], [-808, -320], [-785, -410], [-735, -475], [-670, -490], [-600, -470], [-560, -400], [-560, -300], [-535, -200], [-512, -130]]) },
  { id: 'la-rive', name: 'La Rive', age: 2, tissue: 'medina', pattern: 'medina', lived: 0.6, role: 'Le faubourg du Pont-Vieux, entre le ravin et la Côte.', points: Q([[-465, -70], [-390, -80], [-380, -200], [-395, -330], [-432, -362], [-478, -330], [-482, -250], [-470, -160]]) },
  { id: 'le-bourg', name: 'Le Bourg', age: 2, tissue: 'bourg', pattern: 'court', lived: 0.6, role: 'Le bourg du marché : des cours, des porches, des ateliers.', points: Q([[-390, -85], [-150, -118], [-80, -280], [-180, -298], [-290, -332], [-388, -368], [-395, -200]]) },
  { id: 'les-halles', name: 'Les Halles', age: 3, tissue: 'none', pattern: 'hall', lived: 0.8, role: 'Le ventre de la ville, sous les arches de la Ceinture.', points: Q([[-318, -100], [-142, -112], [-160, 0], [-284, 68], [-304, -20]]) },
  { id: 'les-arcades', name: 'Les Arcades', age: 3, tissue: 'company', pattern: 'arcade', lived: 0.5, rule: { grid: { heading: -0.37, across: 50, along: 62, stagger: true, street: RUE, lane: RUELLE } }, role: 'La ville marchande de la Compagnie, tirée au cordeau de part et d’autre de la rue de l’Horloge.', points: Q([[-322, -104], [-308, -20], [-288, 70], [-200, 68], [-250, 125], [-318, 170], [-400, 205], [-480, 232], [-546, 213], [-500, 150], [-468, 92], [-462, 0], [-455, -77], [-390, -88]]) },
  { id: 'le-foirail', name: 'Le Foirail', age: 3, tissue: 'bourg', pattern: 'court', lived: 0.55, rule: { size: 2600 }, role: 'Le champ de foire : là où l’on gare ce qui roule, où l’on vend ce qui vient de loin.', points: Q([B, [-200, 68], [-250, 125], [-264, 170], [-262, 215], [-232, 268], [-185, 315], [-72, 381], [-75, 300], [-86, 258], [-100, 205], [-114, 165], [-128, 122], [-150, 62]]) },
  { id: 'les-bains', name: 'Les Bains', age: 3, tissue: 'villas', pattern: 'spa', lived: 0.3, sealed: 0.3, rule: { size: 5200 }, role: 'Au pied sud de la Table : les thermes, leurs hôtels, leurs jardins.', points: [P(-114, 165), ...[90, 75, 60, 45, 30, 15].map((a) => onTable(1.08, a)), P(340, 80), ...Q([[385, 160], [352, 255], [262, 345], [192, 378], [120, 405], [40, 400], [-45, 395], [-70, 380], [-75, 300], [-86, 258], [-100, 205]])] },
  { id: 'le-pistil', name: 'Le Pistil', age: 3, tissue: 'none', pattern: 'none', lived: 0, role: 'La Table : le Collecteur, la Compagnie, l’esplanade.', points: [0, 45, 90, 135, 180, 225, 270, 315].map((a) => onTable(0.5, a)) },
  { id: 'les-petales', name: 'Les Pétales', age: 3, tissue: 'villas', pattern: 'villa', lived: 0.08, sealed: 0.7, role: 'Les villas des ingénieurs, sur les gradins de la Table.', points: [200, 230, 260, 290, 320, 350, 20, 50].map((a) => onTable(1.1, a)).concat([50, 20, 350, 320, 290, 260, 230, 200].map((a) => onTable(0.52, a))) },
  { id: 'les-boutures', name: 'Les Boutures', age: 5, tissue: 'rows', pattern: 'rows', lived: 0.3, rule: { size: 9000, grid: { heading: 'axis', across: 40, along: 92, stagger: true, street: { ...RUE, half: 3 }, lane: RUELLE } }, role: 'Les logements des belles années : la même maison, trois cents fois.', points: Q([[-180, -300], [-224, -400], [-240, -480], [-217, -548], [0, -563], [250, -533], [270, -430], [262, -328], [150, -288], [60, -260], [-75, -283]]) },
  { id: 'les-cuves', name: 'Les Cuves', age: 4, tissue: 'none', pattern: 'none', lived: 0.1, role: 'La carrière de l’aqueduc, devenue cité des cuves.', points: Q([[310, -355], [365, -465], [490, -530], [640, -495], [685, -385], [610, -290], [470, -255], [355, -275]]) },
  { id: 'la-ferraille', name: 'La Ferraille', age: 4, tissue: 'yards', pattern: 'scrap', lived: 0.35, role: 'Ce que le pays ne répare plus, trié par ceux qui réparent encore.', points: Q([[340, 82], [400, 45], [520, 5], [662, -42], [684, 58], [642, 152], [560, 174], [455, 152], [385, 162]]) },
  { id: 'les-dessous', name: 'Les Dessous', age: 5, tissue: 'slum', pattern: 'shacks', lived: 0.8, role: 'Sous les arches, là où l’aqueduc fuyait : la ville qui tient.', points: Q([[-340, 300], [-318, 170], [-250, 125], [-264, 170], [-262, 215], [-232, 268], [-185, 315], [-45, 395], [40, 400], [120, 405], [192, 378], [262, 345], [300, 470], [130, 492], [-80, 457], [-255, 397]]) },
  { id: 'les-ensables', name: 'Les Ensablés', age: 5, tissue: 'buried', pattern: 'faubourg', lived: 0.12, sand: 5, floors: [1, 2], kinds: ['house'], gaps: 0.3, role: 'Le quartier que la Tempête a pris.', points: Q([[262, 345], [352, 255], [470, 298], [592, 378], [642, 500], [562, 602], [420, 642], [300, 602], [300, 470]]) },
  { id: 'les-jardinieres', name: 'Les Jardinières', age: 2, tissue: 'gardens', pattern: 'farm', lived: 0.45, role: 'Les planches du ruisseau : ce qui nourrit encore la ville.', points: Q([[-400, 205], [-480, 232], [-546, 213], [-635, 260], [-760, 365], [-700, 445], [-640, 560], [-600, 680], [-592, 740], [-585, 790], [-510, 650], [-440, 520], [-385, 400], [-340, 300], [-318, 170]]) },
  { id: 'la-gare', name: 'La Gare', age: 4, tissue: 'yards', pattern: 'depot', lived: 0.3, role: 'Le bout du rail : les quais, les entrepôts, les hôtels de voyageurs.', points: Q([[-800, 860], [-700, 905], [-560, 960], [-450, 930], [-400, 840], [-430, 725], [-510, 650], [-585, 790], [-592, 740], [-705, 810]]) },
  { id: 'les-confins', name: 'Les Confins', age: 7, tissue: 'none', pattern: 'none', lived: 0.4, role: 'Ce qui borde les routes d’arrivée : garages, relais, champs, friches.', points: Array.from({ length: 24 }, (_, k) => P(1320 * Math.cos((k / 24) * 2 * Math.PI), 1320 * Math.sin((k / 24) * 2 * Math.PI))) },
];

const gate = (id, name, e, s) => ({ id, name, x: P(e, s)[0], z: P(e, s)[1], who: 'car' });
export const GATES = [gate('porte-du-couchant', 'La porte du Couchant', -1150, -100), gate('porte-de-l-aqueduc', 'La porte de l’Aqueduc', 100, -1150), gate('porte-du-levant', 'La porte du Levant', 1150, -150), gate('porte-du-fer', 'La porte du Fer', -100, 1150), gate('porte-des-quais', 'Le Grand Tour, côté quais', -900, 790), gate('porte-des-entrepots', 'Le Grand Tour, côté entrepôts', -420, 1070), gate('porte-du-lit', 'Le Lit', -1085, 490)];

/** What stands by itself: put down by hand, named. `turn` 0 looks south. */
const house = (kind, name, e, s, w, d, h, turn, more = {}) => ({ kind, name, x: P(e, s)[0], z: P(e, s)[1], w, d, h, turn, ...(more.door ? { ...more, door: P(more.door[0], more.door[1]) } : more) });
const shut = (why) => ({ state: 'sealed', why });
const tank = (e, s, r, h, door) => house('tank', undefined, e, s, 2 * r, 2 * r, h, 0, { district: 'les-cuves', age: 4, ...(door ? { state: 'empty' } : shut('Cuve vide')) });
export const MONUMENTS = [
  house('collector', 'Le Grand Collecteur', 0, 0, 22, 22, 120, 0, { span: 120, ...shut('Scellé par la Compagnie'), district: 'le-pistil', age: 3 }),
  house('basin', 'Le Calice', 78, -22, 56, 34, 1.2, 0.42, { ...shut('À sec'), district: 'le-pistil', age: 3 }),
  house('civic', 'L’Hôtel de la Compagnie', 198, -26, 56, 22, 16, 4.712, { ...shut('Fermé à la Coupure'), district: 'le-pistil', age: 3, door: [178, -25] }),
  house('stump', 'La Souche', -640, -400, 60, 60, 34, 0, { state: 'works', district: 'vieille-souche', age: 1, door: [-640, -354] }),
  house('tower', 'L’Horloge', -272, 90, 8, 8, 32, 0.4, { state: 'works', district: 'les-arcades', age: 3, door: [-277, 79] }),
  house('hall', 'La Grande Halle', -227.6, -29.3, 60, 30, 12, 3.559, { state: 'lived', district: 'les-halles', age: 3, door: [-237, -50] }),
  house('bath', 'Les Thermes', 82, 290, 46, 28, 10, 4.712, { state: 'empty', district: 'les-bains', age: 3, door: [56, 290] }),
  house('station', 'La Gare', -758.6, 901, 62, 18, 15, 2.719, { state: 'lived', district: 'la-gare', age: 4, door: [-753.3, 889] }),
  house('mill', 'Le moulin de la Mère', -722, 300, 9, 9, 17, 0.9, { state: 'empty', district: 'les-jardinieres', age: 2 }),
  house('watertower', 'Le château d’eau des Boutures', -108, -420, 10, 10, 27, 0, { ...shut('À sec'), district: 'les-boutures', age: 5 }),
  // The Vats: the works in the middle of the pit, the tanks round the loop, two chimneys the whole town sees.
  house('factory', 'L’usine des Cuves', 574, -398, 58, 28, 13, 0.35, { state: 'empty', district: 'les-cuves', age: 4 }),
  house('chimney', 'La Grande Cheminée', 548, -412, 6, 6, 52, 0, { ...shut('Éteinte depuis la Coupure'), district: 'les-cuves', age: 4 }),
  house('chimney', 'La Petite Cheminée', 606, -420, 5, 5, 40, 0, { ...shut('Éteinte depuis la Coupure'), district: 'les-cuves', age: 4 }),
  // The Great Graft, grown against the Collector that was built for it: the plant, not the monument.
  house('graft', 'Le Grand Porte-Greffe', -21, 15, 18, 18, 46, 0, { ...shut('Il garde l’eau'), district: 'le-pistil', age: 3 }),
  house('house', 'La maison témoin', 326, -627, 9, 10, 7, 4.136, { ...shut('Jamais vendue'), district: 'les-confins', age: 5 }),
  house('chapel', 'La chapelle des Bornes', -350, -672, 8, 13, 10, 0, { state: 'empty', district: 'les-confins', age: 2 }),
  ...[[-690, 520], [-560, 470], [-815, 530], [-960, 372], [-1010, 560]].map(([e, s], k) => house('windpump', k ? undefined : 'L’éolienne du Gué', e, s, 4, 4, 15, 0, { ...shut('À l’arrêt'), district: 'les-confins', age: 4 })),
  tank(450, -400, 13, 14, true), tank(474, -446, 12, 12), tank(428, -362, 11, 16), tank(416, -412, 11, 10), tank(492, -482, 9, 9), tank(540, -328, 11, 13, true), tank(498, -330, 10, 10),
];

const deck = (id, name, pts, y, more = {}) => ({ id, name, kind: 'platform', half: 3, thick: 1.6, points: pts.map((p, k) => P(p[0], p[1], y(k))), ...more });
export const SPANS = [
  deck('grand-aqueduc', 'Le Grand Aqueduc', AQUEDUCT, aqueductY, { rails: true }),
  deck('la-ceinture', 'La Ceinture', BELT, beltY, { rails: true }),
  { id: 'pont-vieux', name: 'Le Pont-Vieux', kind: 'bridge', half: 2.9, thick: 1.2, rails: true, drive: true, piers: 20, points: [P(-455, -77, 119), P(-513, -72, 119)] },
  { id: 'pont-neuf', name: 'Le Pont-Neuf', kind: 'bridge', half: 5.6, thick: 1.4, rails: true, drive: true, piers: 28, points: [P(-614, 161, 120), P(-546, 213, 120)] },
];
/** The piers of what the Company built in the air: stood every so many metres, moved aside where a street passes. */
export const ARCHES = [{ span: 'grand-aqueduc', every: 22, w: 6.4, d: 3.2, name: 'Pile du Grand Aqueduc' }, { span: 'la-ceinture', every: 22, w: 6.4, d: 3.2, name: 'Pile de la Ceinture' }, { points: BELT_LOST.map((p) => P(p[0], p[1], CHANNEL)), every: 40, w: 6.4, d: 3.2, name: 'Pile de la Ceinture, sans son arche', ruin: true }];

/** Houses along the roads that come in: few at the gate, more and more toward the town. */
const rib = (along, from, to, kind, gaps, more = {}) => [1, -1].filter((side) => !more.side || more.side === side).map((side) => ({ along, from, to, side, setback: (more.half ?? 5) + (more.back ?? 3), depth: more.depth ?? 9, front: more.front ?? [8, 13], floors: more.floors ?? [1, 2], kind, district: more.district ?? 'les-confins', gaps, lived: more.lived ?? 0.4, age: more.age ?? 5 }));
export const ROWS = [
  // The West: the road of the country. Garages, a relay, then houses up to the bridge.
  ...rib('route-du-couchant', 170, 300, 'garage', 0.7, { front: [10, 15] }), ...rib('route-du-couchant', 310, 440, 'motel', 0.5, { front: [12, 18], side: -1 }), ...rib('route-du-couchant', 320, 440, 'workshop', 0.55, { side: 1 }), ...rib('route-du-couchant', 450, 590, 'house', 0.25, { age: 2 }),
  // The North: along the arches. The keepers' houses, then nothing till the Cuttings.
  ...rib('route-de-l-aqueduc', 40, 160, 'house', 0.6, { side: 1, age: 3 }), ...rib('route-de-l-aqueduc', 380, 520, 'house', 0.45, { side: 1, age: 5 }),
  // The East: the quarrymen, then the yards.
  ...rib('route-du-levant', 250, 400, 'house', 0.55, { age: 4 }), ...rib('route-du-levant', 410, 500, 'workshop', 0.4, { age: 4 }),
  // The South: past the Teeth, forges and farms, then the Unders.
  ...rib('route-du-fer', 250, 420, 'farm', 0.7, { front: [14, 20], depth: 10 }), ...rib('route-du-fer', 430, 600, 'workshop', 0.4, { age: 4 }), ...rib('route-du-fer', 610, 700, 'house', 0.25, { age: 5 }),
  // The valley: farms along the track of the ford and the path of the gardens.
  ...rib('chemin-du-gue', 20, 330, 'farm', 0.72, { half: 2.4, back: 6, front: [14, 20], depth: 10, age: 2 }), ...rib('chemin-des-bornes', 60, 200, 'farm', 0.7, { half: 2.4, back: 6, front: [14, 20], depth: 10, age: 2, side: 1 }),
  // The street of the Clock: arcades wall to wall on both banks of the dry brook, four floors of them.
  ...rib('rue-de-l-horloge', 26, 318, 'arcade', 0.03, { half: 3.3, back: 0.8, depth: 11, front: [6.5, 9.5], floors: [3, 4], lived: 0.6, age: 3, district: 'les-arcades' }),
  // The avenue of the Station: travellers' hotels at its foot, houses at its head.
  ...rib('avenue-de-la-gare', 30, 150, 'motel', 0.3, { front: [12, 18], floors: [2, 3], age: 4 }), ...rib('avenue-de-la-gare', 560, 800, 'house', 0.3, { side: 1, age: 4 }),
];

/** The roots of the Graft: buried under the town, out of the ground past its last houses. From where each comes out, to the ring. */
const root = (name, to, from, until) => { const l = Math.hypot(to[0], to[1]), u = [to[0] / l, to[1] / l]; return { kind: 'pipe', name, h: 1.5, points: Array.from({ length: Math.round((until - from) / 40) + 1 }, (_, k) => P(u[0] * (from + 40 * k), u[1] * (from + 40 * k))) }; };
export const FENCES = [
  root('La racine du Nord', [-100, -2300], 640, 1300), root('La racine de l’Ouest', [-1900, -300], 900, 1300), root('La racine de l’Est', [2200, -300], 740, 1300), root('La racine du Sud', [-400, 2400], 700, 880), root('La racine Noire', [-2800, 2600], 1000, 1180),
  { kind: 'wall', h: 1.8, name: 'Le champ des Bornes', points: [[-312, -690], [-312, -765], [-420, -765], [-420, -690], [-312, -690]].map((p) => P(p[0], p[1])) },
];

const see = (id, name, kind, e, s, about) => ({ id, name, kind, x: P(e, s)[0], z: P(e, s)[1], about });
export const SIGHTS = [
  see('pas-des-hauts', 'Le Pas des Hauts', 'view', -955, -608, 'Le col de la rocade : toute la ville d’un coup, la Souche devant, le Collecteur derrière.'),
  see('terrasse-de-la-souche', 'La terrasse de la Souche', 'view', -640, -352, 'Le plus vieux sol de la ville. On y voit d’où l’eau venait, et où on l’a emmenée.'),
  see('la-source', 'La Source', 'water', -542, -305, 'Elle sort seule de la roche, comme avant. Un filet.'),
  see('sous-le-pont-vieux', 'Sous le Pont-Vieux', 'secret', -484, -75, 'Le Lit passe dessous : on traverse la ville sans la voir, et sans être vu.'),
  see('balcon-de-la-prise', 'Le balcon de la Prise', 'view', -50, -150, 'Le canal à sec taillé dans le gradin : le Bourg et les Halles à ses pieds.'),
  see('la-prise', 'La Prise', 'works', 30, -180, 'Là où l’aqueduc touche la Table. On entre dans le canal de plain-pied.'),
  see('le-calice', 'Le Calice', 'water', 78, -22, 'Le grand bassin de la Compagnie, à sec : on descend dedans.'),
  see('le-collecteur', 'Le pied du Collecteur', 'sealed', 0, 14, 'Le monument est bâti ; ce qui s’y accroche a poussé.'),
  see('cour-de-l-horloge', 'Derrière l’Horloge', 'secret', -262, 102, 'La seule rue qui n’a jamais cessé de couler : on l’entend avant de la voir.'),
  see('carreau-des-halles', 'Le carreau des Halles', 'landmark', -200, -60, 'Le marché, sous les arches.'),
  see('arche-ensablee', 'L’arche ensablée', 'secret', 385, 270, 'La Grande Dune monte jusqu’au tablier : c’est par elle qu’on grimpe sur la Ceinture.'),
  see('piles-perdues', 'Les piles perdues', 'landmark', 455, 140, 'Quatre piles sans arche : ce que la Tempête a laissé de la Ceinture.'),
  see('bord-de-la-carriere', 'Le bord de la Carrière', 'view', 355, -275, 'Les Cuves dans leur trou, les deux cheminées, et plus rien derrière.'),
  see('les-traces', 'Les Tracés', 'landmark', 368, -715, 'Des rues, des bordures, pas une maison.'),
  see('la-breche', 'La Brèche', 'view', -60, 1010, 'La route du Fer entre les deux Dents : la ville apparaît d’un seul coup.'),
  see('foirail', 'Le Foirail', 'landmark', -178, 218, 'Le champ de foire. On y laisse ce qui roule.'),
];

/** What the town asks of the map of the world round it. */
export const ASKS = {
  roads: [{ id: 'le-grand-tour', points: RING.map((p) => P(p[0], p[1])), held: true }],
  rivers: [{ id: 'le-trop-plein', points: [[0, 0], [-160, 5], [-280, 70], [-410, 100], [-505, 75], [-545, 140], [-635, 260], [-760, 365], [-850, 445], [-960, 440], [-1085, 490], [-1210, 545], [-1360, 480], [-1500, 455], [-1640, 350], [-1750, 300], [-2200, 60], [-2800, -90]].map((p) => P(p[0], p[1])) }],
};

export function build() {
  return assemble({ id: 'corolle-191', name: 'La Corolle', about: 'La capitale de l’eau, relue : un rocher, un ravin, une table, et des bourgs qui ont fini par se toucher.', radius: 1650, net: draw(), districts: DISTRICTS, gates: GATES, ages: AGES, buildings: MONUMENTS, spans: SPANS, arches: ARCHES, rows: ROWS, asks: ASKS, sights: SIGHTS, fences: FENCES, marks: [{ at: P(-178, 218), pattern: 'square', whole: true }] });
}

if (process.argv[1].endsWith('corolle.mjs')) {
  const t = Date.now(), { plan, leaves, tied } = build();
  writeFileSync('public/world/cities/corolle-191.json', JSON.stringify(plan));
  console.log(`corolle-191 : ${plan.ways.length} chemins, ${plan.buildings.length} bâtiments, ${leaves.length} îlots, ${tied.snapped} bouts recollés, ${tied.crossed} croisements noués, ${Date.now() - t} ms`);
}
