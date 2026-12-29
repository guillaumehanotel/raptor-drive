// LA COROLLE, THE THREE PLANS THAT WERE WEIGHED. The same land (site.mjs), the same four roads coming in, the same
// way of cutting and building the blocks (town.mjs): only what a town decides is different. Each is a serious answer
// to the same question, drawn far enough to be measured and walked, not finished.
//   node tools/v19-1/alternatives.mjs        writes public/world/cities/corolle-{a,b,c}.json
import { writeFileSync } from 'node:fs';
import { Net } from './net.mjs';
import { assemble, WIDTHS } from './town.mjs';
import { P, O, onTable } from './site.mjs';
import { AGES, ASKS, AQUEDUCT, CHANNEL, GATES } from './corolle.mjs';

const { RUE, RUELLE } = WIDTHS;
const ROAD = { kind: 'road', who: 'car', half: 5 }, TRACK = { kind: 'lane', who: 'car', half: 2.4 }, STEPS = { kind: 'stair', who: 'foot', half: 1.6 }, PATH = { kind: 'lane', who: 'foot', half: 1.3 };
const T = (d, deg) => { const p = onTable(d, deg); return [p[0] - O[0], p[1] - O[1]]; };
const Q = (pts) => pts.map((p) => P(p[0], p[1]));
const drawer = () => { const net = new Net(); return { net, W: (id, name, cls, pts, more = {}) => net.way(id, name, cls.kind, cls.who, more.half ?? cls.half, pts.map((p) => (p.length > 2 ? P(p[0], p[1], p[2]) : P(p[0], p[1]))), (({ half, ...rest }) => rest)(more)) }; };
/** A place on an ellipse laid like a hill of the site: the Spur. */
const onSpur = (d, deg) => { const a = (deg * Math.PI) / 180, c = Math.cos(0.66), s = Math.sin(0.66), u = 345 * d * Math.cos(a), v = 215 * d * Math.sin(a); return [-640 + u * c - v * s, -380 + u * s + v * c]; };
/** A piece of a ring round the Collector: from a bearing to another (0 = north, clockwise), between two distances. */
const wedge = (a0, a1, r0, r1, c = [20, -10]) => { const at = (a, r) => [c[0] + r * Math.sin((a * Math.PI) / 180), c[1] - r * Math.cos((a * Math.PI) / 180)], out = []; for (let a = a0; a <= a1; a += 7.5) out.push(at(a, r1)); for (let a = a1; a >= a0; a -= 7.5) out.push(at(a, r0)); return Q(out); };
const house = (kind, name, e, s, w, d, h, turn, more = {}) => ({ kind, name, x: P(e, s)[0], z: P(e, s)[1], w, d, h, turn, ...more });
const shut = (why) => ({ state: 'sealed', why });
const COMMON = [
  house('collector', 'Le Grand Collecteur', 0, 0, 22, 22, 120, 0, { span: 120, ...shut('Scellé par la Compagnie'), district: 'le-pistil', age: 3 }),
  house('graft', 'Le Grand Porte-Greffe', -21, 15, 18, 18, 46, 0, { ...shut('Il garde l’eau'), district: 'le-pistil', age: 3 }),
  house('stump', 'La Souche', -640, -400, 60, 60, 34, 0, { state: 'works', district: 'vieille-souche', age: 1 }),
];
const deck = (id, name, pts, more = {}) => ({ id, name, kind: 'platform', half: 3, thick: 1.6, rails: true, points: pts.map((p) => P(p[0], p[1], p[2] ?? CHANNEL)), ...more });
const BRIDGE = { kind: 'bridge', who: 'car', half: 3 }, bridge = (id, name, a, b, y) => ({ id, name, kind: 'bridge', half: 3.6, thick: 1.2, rails: true, drive: true, piers: 22, points: [P(a[0], a[1], y), P(b[0], b[1], y)] });
const PISTIL = { id: 'le-pistil', name: 'Le Pistil', age: 3, tissue: 'none', pattern: 'none', lived: 0, role: 'La Table : le Collecteur et son esplanade.', points: [0, 45, 90, 135, 180, 225, 270, 315].map((a) => onTable(0.5, a)) };
const CONFINS = { id: 'les-confins', name: 'Les Confins', age: 7, tissue: 'none', pattern: 'none', lived: 0.4, role: 'Ce qui borde les routes d’arrivée.', points: Array.from({ length: 24 }, (_, k) => P(1320 * Math.cos((k / 24) * 2 * Math.PI), 1320 * Math.sin((k / 24) * 2 * Math.PI))) };
const SOUCHE = { id: 'vieille-souche', name: 'La Vieille Souche', age: 1, tissue: 'medina', pattern: 'medina', lived: 0.55, role: 'Le village d’avant, sur son rocher.', points: Q([[-505, -60], [-560, -70], [-660, -98], [-735, -145], [-790, -225], [-808, -320], [-785, -410], [-735, -475], [-670, -490], [-600, -470], [-560, -400], [-560, -300], [-535, -200], [-512, -130]]) };
/** The lanes of the old village on its rock, the same in the three plans: it was there before any of them. */
const village = (W) => {
  W('tour-de-la-souche', 'Le tour de la Souche', PATH, [[-640, -352], [-590, -372], [-580, -420], [-610, -455], [-665, -450], [-690, -410], [-680, -365], [-640, -352]], { age: 1 });
  W('rue-vieille', 'La rue Vieille', RUELLE, [[-513, -72], [-560, -90], [-640, -120], [-720, -165], [-775, -240], [-790, -320], [-775, -392], [-735, -455], [-680, -480], [-610, -455]], { age: 1 });
  W('les-degres', 'Les Degrés', STEPS, [[-640, -120], [-648, -200], [-655, -280], [-640, -352]], { age: 1 });
  W('rue-du-rocher', 'La rue du Rocher', RUELLE, [[-513, -72], [-540, -160], [-560, -260], [-560, -340], [-590, -372]], { age: 1 });
};

// ───────────────────────────── A · LA FLEUR ─────────────────────────────
// What the Company would have drawn alone: rings round the Collector, avenues like petals, a full circle of arches.
// The land bends it: the first ring is the foot of the Table, the second stops at the quarry, the third at the rock.
export function flower() {
  const { net, W } = drawer(), ring1 = Array.from({ length: 12 }, (_, k) => T(1.12, k * 30)), R2 = [[0, -470], [150, -445], [265, -300], [410, -190], [480, -30], [460, 150], [380, 300], [240, 410], [60, 470], [-120, 455], [-280, 380], [-400, 250], [-440, 90], [-440, -80], [-400, -240], [-300, -360], [-160, -440]];
  const R3 = [[-300, -700], [-150, -745], [50, -760], [250, -720], [420, -640], [600, -590], [735, -430], [765, -110], [760, 60], [720, 220], [620, 440], [460, 610], [250, 720], [0, 770], [-250, 730], [-470, 610], [-600, 480]];
  W('le-premier-rang', 'Le premier rang', ROAD, [...ring1, ring1[0]], { age: 3, about: 'Le boulevard du pied de la Table.' });
  W('le-deuxieme-rang', 'Le deuxième rang', ROAD, [...R2, R2[0]], { age: 3, half: 4.2, about: 'Sous la Ceinture : un tour complet de la ville sous les arches.' });
  W('le-troisieme-rang', 'Le troisième rang', RUE, R3, { age: 5, about: 'Le dernier anneau, que le rocher et le ravin ont arrêté.' });
  const petal = (id, name, pts, cls = ROAD, more = {}) => W(id, name, cls, pts, { age: 3, ...more });
  petal('petale-du-nord', 'Le pétale du Nord', [[100, -1150], [50, -760], [0, -470], ring1[8]]);
  petal('petale-du-nord-est', 'Le pétale du Nord-Est', [[420, -640], [265, -300], ring1[10]], RUE);
  petal('petale-du-levant', 'Le pétale du Levant', [[1150, -150], [765, -110], [480, -30], ring1[11]]);
  petal('petale-du-sud-est', 'Le pétale du Sud-Est', [[620, 440], [380, 300], ring1[1]], RUE);
  petal('petale-du-fer', 'Le pétale du Fer', [[-100, 1150], [0, 770], [60, 470], ring1[2]]);
  petal('petale-du-sud-ouest', 'Le pétale du Sud-Ouest', [[-470, 610], [-280, 380], ring1[4]], RUE);
  petal('petale-du-couchant', 'Le pétale du Couchant', [[-1150, -100], [-860, -80], [-640, -40], [-513, -72]]);
  W('pont-du-couchant', 'Le pont du Couchant', BRIDGE, [[-513, -72, 119], [-455, -77, 119]], { age: 3 });
  petal('petale-du-pont', 'Le pétale du Pont', [[-455, -77], [-440, -80], ring1[6]], ROAD);
  petal('petale-du-nord-ouest', 'Le pétale du Nord-Ouest', [[-300, -700], [-300, -360], ring1[7]], RUE);
  W('rampe-du-pistil', 'La rampe du Pistil', RUE, [ring1[6], T(0.8, 172), T(0.6, 150), T(0.44, 120)], { age: 3 });
  W('allee-de-la-compagnie', 'L’allée de la Compagnie', RUELLE, [...Array.from({ length: 12 }, (_, k) => T(0.44, k * 30)), T(0.44, 0)], { age: 3 });
  village(W);
  const sector = (id, name, a0, a1, tissue, pattern, more = {}) => ({ id, name, age: 5, tissue, pattern, lived: 0.4, points: wedge(a0, a1, 490, 800), ...more });
  const districts = [SOUCHE, PISTIL,
    { id: 'les-petales', name: 'Les Pétales', age: 3, tissue: 'villas', pattern: 'villa', lived: 0.1, sealed: 0.6, role: 'Les gradins de la Table.', points: [0, 45, 90, 135, 180, 225, 270, 315].map((a) => onTable(1.08, a)).concat([315, 270, 225, 180, 135, 90, 45, 0].map((a) => onTable(0.52, a))) },
    { id: 'rang-nord', name: 'Le rang du Nord', age: 3, tissue: 'company', pattern: 'arcade', lived: 0.5, role: 'La ville de la Compagnie : le même îlot, tout le tour.', points: wedge(-70, 20, 235, 480) },
    { id: 'rang-levant', name: 'Le rang du Levant', age: 3, tissue: 'company', pattern: 'arcade', lived: 0.3, points: wedge(20, 110, 300, 480) },
    { id: 'rang-sud', name: 'Le rang du Sud', age: 3, tissue: 'villas', pattern: 'spa', lived: 0.3, rule: { size: 5200 }, role: 'Les Bains.', points: wedge(110, 200, 220, 480) },
    { id: 'rang-couchant', name: 'Le rang du Couchant', age: 3, tissue: 'company', pattern: 'arcade', lived: 0.6, role: 'Les Halles et les Arcades.', points: wedge(200, 290, 215, 470) },
    sector('les-boutures', 'Les Boutures', -45, 20, 'rows', 'rows', { rule: { size: 9000 }, lived: 0.3 }), sector('les-cuves', 'Les Cuves', 20, 65, 'none', 'none', { age: 4, lived: 0.1 }), sector('la-ferraille', 'La Ferraille', 65, 110, 'yards', 'scrap', { age: 4 }),
    sector('les-ensables', 'Les Ensablés', 110, 155, 'buried', 'faubourg', { sand: 5, kinds: ['house'], gaps: 0.3, lived: 0.12 }), sector('les-dessous', 'Les Dessous', 155, 200, 'slum', 'shacks', { lived: 0.8 }), sector('les-jardinieres', 'Les Jardinières', 200, 245, 'gardens', 'farm', { age: 2 }),
    CONFINS];
  const belt = [...R2, R2[0]];
  return assemble({ id: 'corolle-a', name: 'La Corolle · A, La Fleur', about: 'Le plan de la Compagnie seule : des anneaux autour du Collecteur, des avenues comme des pétales, un cercle complet d’arches. Le relief le déforme, il ne le décide pas.', radius: 1650, net, districts, gates: GATES, ages: AGES, buildings: COMMON,
    spans: [deck('grand-aqueduc', 'Le Grand Aqueduc', [[50, -950], [40, -700], [20, -520], [0, -470]]), deck('la-ceinture', 'La Ceinture', belt), bridge('pont-du-couchant', 'Le pont du Couchant', [-513, -72], [-455, -77], 119)],
    arches: [{ span: 'grand-aqueduc', every: 22, w: 6.4, d: 3.2, name: 'Pile du Grand Aqueduc' }, { span: 'la-ceinture', every: 22, w: 6.4, d: 3.2, name: 'Pile de la Ceinture' }], asks: ASKS });
}

// ───────────────────────────── B · LES PALIERS ─────────────────────────────
// A town that lives on its slopes: every street follows a level, stairs cut across, the water comes down from basin
// to basin. The flat ground is left to the gardens.
export function tiers() {
  const { net, W } = drawer(), level = (id, name, d, cls, more = {}) => W(id, name, cls, [...Array.from({ length: 18 }, (_, k) => T(d, k * 20)), T(d, 0)], { age: 3, ...more });
  level('palier-du-haut', 'Le palier du Haut', 0.46, RUELLE, { about: 'Le tour de l’esplanade.' });
  level('palier-des-bassins', 'Le palier des Bassins', 0.69, RUE, { about: 'Le gradin du haut : chaque maison a son bassin.' });
  level('palier-du-milieu', 'Le palier du Milieu', 0.87, RUE, { about: 'Le gradin du milieu : les boutiques.' });
  level('palier-du-pied', 'Le palier du Pied', 1.14, ROAD, { about: 'Le boulevard du pied de la Table, le seul où l’on roule vite.' });
  for (const [k, deg] of [15, 60, 105, 150, 195, 240, 285, 330].entries()) W(`degre-${k + 1}`, `Le degré ${['du Levant', 'des Bains', 'du Sud', 'du Foirail', 'des Halles', 'de la Prise', 'du Nord', 'des Cuves'][k]}`, STEPS, [T(1.14, deg), T(0.87, deg), T(0.69, deg), T(0.46, deg)], { age: 3, straight: true });
  W('lacet-de-la-table', 'Le lacet de la Table', TRACK, [T(1.14, 172), T(0.98, 150), T(0.87, 128), T(0.78, 150), T(0.69, 172), T(0.58, 150), T(0.46, 128)], { age: 3, about: 'La seule montée carrossable.' });
  // The Spur: the same idea, older. Four lanes, each along a bench.
  const bench = (id, name, d, from, to, cls = RUELLE) => W(id, name, cls, Array.from({ length: Math.round((to - from) / 20) + 1 }, (_, k) => onSpur(d, from + 20 * k)), { age: 1 });
  bench('banc-du-haut', 'Le banc du Haut', 0.3, 20, 320, PATH); bench('banc-des-fours', 'Le banc des Fours', 0.52, 0, 300); bench('banc-des-puits', 'Le banc des Puits', 0.74, -20, 280); bench('banc-du-bas', 'Le banc du Bas', 0.97, -30, 250, RUE);
  for (const [k, deg] of [10, 70, 130, 190, 250].entries()) W(`echelle-${k + 1}`, `L’échelle ${['du Soir', 'du Gué', 'des Chèvres', 'des Hauts', 'du Vent'][k]}`, STEPS, [onSpur(0.97, deg), onSpur(0.74, deg), onSpur(0.52, deg), onSpur(0.3, deg)], { age: 1, straight: true });
  // The water comes down: from the Table to the ford, a street of basins; then the bed.
  W('rue-des-bassins', 'La rue des Bassins', RUE, [T(1.14, 195), [-280, 70], [-410, 100], [-505, 75]], { age: 2, about: 'L’ancien ru : une cascade de bassins du pied de la Table au ravin.' });
  W('le-lit', 'Le Lit', TRACK, [[-482, -105], [-492, 15], [-545, 140], [-635, 260], [-760, 365], [-850, 445], [-960, 440], [-1085, 490]], { age: 1 });
  W('pont-des-paliers', 'Le pont des Paliers', BRIDGE, [[-455, -77, 119], [-513, -72, 119]], { age: 2 });
  W('rue-du-pont', 'La rue du Pont', RUE, [T(1.14, 215), [-320, -90], [-455, -77]], { age: 2 });
  W('montee-du-rocher', 'La montée du Rocher', RUELLE, [[-513, -72], onSpur(0.97, 70)], { age: 1 });
  // The four roads come in to the foot of the Table.
  W('route-du-couchant', 'La route du Couchant', ROAD, [[-1150, -100], [-860, -40], [-640, 60], [-546, 213], [-400, 205], T(1.14, 150)], { age: 2 });
  W('route-de-l-aqueduc', 'La route de l’Aqueduc', ROAD, [[100, -1150], [95, -850], [80, -560], [40, -400], T(1.14, 250)], { age: 3 });
  W('route-du-levant', 'La route du Levant', ROAD, [[1150, -150], [800, -80], [520, 5], T(1.14, 345)], { age: 3 });
  W('route-du-fer', 'La route du Fer', ROAD, [[-100, 1150], [-60, 800], [-20, 480], T(1.14, 100)], { age: 4 });
  W('chemin-des-jardins', 'Le chemin des Jardins', TRACK, [[-546, 213], [-480, 400], [-440, 600], [-360, 820], [-250, 1000]], { age: 2 });
  const band = (id, name, d0, d1, tissue, pattern, more = {}) => ({ id, name, age: 3, tissue, pattern, lived: 0.5, points: [...Array.from({ length: 18 }, (_, k) => onTable(d1, k * 20)), ...Array.from({ length: 18 }, (_, k) => onTable(d0, 340 - k * 20))], ...more });
  const spur = (id, name, d0, d1, more = {}) => ({ id, name, age: 1, tissue: 'medina', pattern: 'medina', lived: 0.55, points: Q([...Array.from({ length: 16 }, (_, k) => onSpur(d1, -30 + k * 20)), ...Array.from({ length: 16 }, (_, k) => onSpur(d0, 270 - k * 20))]), ...more });
  const districts = [{ ...PISTIL, points: [0, 45, 90, 135, 180, 225, 270, 315].map((a) => onTable(0.44, a)) },
    band('palier-haut', 'Les Bassins', 0.47, 0.68, 'villas', 'villa', { lived: 0.15, sealed: 0.5, role: 'Le gradin du haut : villas et bassins.' }), band('palier-milieu', 'Le Milieu', 0.7, 0.86, 'bourg', 'court', { role: 'Le gradin des boutiques.', rule: { size: 1800 } }), band('palier-pied', 'Le Pied', 0.88, 1.13, 'company', 'arcade', { role: 'Les arcades du pied de la Table.', rule: { size: 2600 } }),
    spur('souche-haute', 'La Souche haute', 0.31, 0.51), spur('souche-des-fours', 'Les Fours', 0.53, 0.73), spur('souche-basse', 'La Souche basse', 0.75, 0.96),
    { id: 'les-bassins-du-ru', name: 'Le Ru', age: 2, tissue: 'bourg', pattern: 'court', lived: 0.6, role: 'Entre la Table et le ravin : la rue des Bassins et ses cours.', points: Q([[-150, -112], [-455, -77], [-462, 0], [-500, 150], [-400, 205], [-250, 125], [-128, 122]]) },
    { id: 'les-jardinieres', name: 'Les Jardinières', age: 2, tissue: 'gardens', pattern: 'farm', lived: 0.45, role: 'Tout le plat : ce qu’on arrose avec ce qui descend.', points: Q([[-400, 205], [-546, 213], [-480, 400], [-440, 600], [-360, 820], [-60, 800], [-20, 480], [-90, 250], [-250, 125]]) },
    CONFINS];
  return assemble({ id: 'corolle-b', name: 'La Corolle · B, Les Paliers', about: 'Une ville qui habite ses pentes : chaque rue suit un niveau, des degrés les traversent, l’eau descend de bassin en bassin. Le plat est laissé aux jardins.', radius: 1650, net, districts, gates: GATES, ages: AGES, buildings: COMMON,
    spans: [deck('grand-aqueduc', 'Le Grand Aqueduc', AQUEDUCT.map((p, k) => [p[0], p[1], k === AQUEDUCT.length - 1 ? 135.6 : CHANNEL])), bridge('pont-des-paliers', 'Le pont des Paliers', [-455, -77], [-513, -72], 119)], arches: [{ span: 'grand-aqueduc', every: 22, w: 6.4, d: 3.2, name: 'Pile du Grand Aqueduc' }], asks: ASKS });
}

// ───────────────────────────── C · LES BOURGS ─────────────────────────────
// No centre: seven villages, each round its own square, that ended up touching. The roads between them are the old
// roads of the country, and none of them is a circle.
export function boroughs() {
  const { net, W } = drawer(), C = { souche: [-513, -72], gue: [-300, -30], table: T(1.12, 180), cuves: [330, -420], levant: [470, 60], bains: [80, 330], gare: [-560, 700], boutures: [20, -520] };
  const road = (id, name, pts, cls = ROAD, more = {}) => W(id, name, cls, pts, { age: 2, ...more });
  road('route-du-couchant', 'La route du Couchant', [[-1150, -100], [-860, -40], [-680, 40], [-546, 213], [-420, 110], C.gue]);
  W('pont-du-gue', 'Le pont du Gué', BRIDGE, [[-513, -72, 119], [-455, -77, 119]], { age: 2 });
  road('rue-du-gue', 'La rue du Gué', [[-455, -77], C.gue, [-215, -40], C.table], RUE);
  road('route-de-l-aqueduc', 'La route de l’Aqueduc', [[100, -1150], [90, -850], [60, -640], C.boutures, [-60, -380], [-140, -200], C.table], ROAD, { age: 3 });
  road('route-des-cuves', 'La route des Cuves', [C.boutures, [170, -500], C.cuves, [420, -200], C.levant], RUE, { age: 4 });
  road('route-du-levant', 'La route du Levant', [[1150, -150], [800, -80], C.levant, [330, 150], [250, 250], C.bains], ROAD, { age: 3 });
  road('route-du-fer', 'La route du Fer', [[-100, 1150], [-60, 800], [0, 520], C.bains, [-40, 220], [-150, 100], C.table], ROAD, { age: 4 });
  road('chemin-de-la-gare', 'Le chemin de la Gare', [C.gare, [-470, 480], [-400, 250], [-340, 110], C.gue], RUE, { age: 4 });
  road('chemin-des-bains', 'Le chemin des Bains', [C.gare, [-330, 620], [-140, 480], C.bains], TRACK, { age: 4 });
  road('chemin-du-rocher', 'Le chemin du Rocher', [C.gue, [-360, -180], [-330, -330], [-200, -470], C.boutures], TRACK, { age: 2 });
  W('rampe-du-pistil', 'La rampe du Pistil', RUE, [C.table, T(0.8, 172), T(0.6, 150), T(0.44, 120)], { age: 3 });
  W('allee-de-la-compagnie', 'L’allée de la Compagnie', RUELLE, [...Array.from({ length: 12 }, (_, k) => T(0.44, k * 30)), T(0.44, 0)], { age: 3 });
  W('tour-de-table', 'Le tour de Table', RUELLE, [...Array.from({ length: 12 }, (_, k) => T(1.12, k * 30)), T(1.12, 0)], { age: 3 });
  village(W);
  // Each village: a loop round its square, so that it is a place and not a crossing.
  const loop = (id, name, c, r, cls = RUELLE, age = 2) => W(id, name, cls, [...Array.from({ length: 8 }, (_, k) => [c[0] + r * Math.cos((k / 8) * 2 * Math.PI + 0.3) * (1 + 0.18 * Math.sin(k * 2.1)), c[1] + r * Math.sin((k / 8) * 2 * Math.PI + 0.3) * (1 + 0.18 * Math.cos(k * 1.7))]), [c[0] + r * Math.cos(0.3) * (1 + 0), c[1] + r * Math.sin(0.3) * (1 + 0.18)]], { age });
  loop('tour-du-gue', 'Le tour du Gué', C.gue, 120); loop('tour-des-cuves', 'Le tour des Cuves', C.cuves, 110, RUELLE, 4); loop('tour-du-levant', 'Le tour du Levant', C.levant, 130, RUELLE, 4); loop('tour-des-bains', 'Le tour des Bains', C.bains, 150, RUELLE, 3); loop('tour-de-la-gare', 'Le tour de la Gare', C.gare, 130, RUELLE, 4); loop('tour-des-boutures', 'Le tour des Boutures', C.boutures, 140, RUELLE, 5);
  const round = (id, name, c, r, tissue, pattern, more = {}) => ({ id, name, age: 2, tissue, pattern, lived: 0.5, points: Q(Array.from({ length: 14 }, (_, k) => [c[0] + r * Math.cos((k / 14) * 2 * Math.PI), c[1] + r * Math.sin((k / 14) * 2 * Math.PI)])), ...more });
  const districts = [SOUCHE, PISTIL,
    round('le-gue', 'Le Gué', C.gue, 160, 'bourg', 'court', { lived: 0.6, role: 'Le bourg du marché, au pont.' }), round('les-cuves', 'Les Cuves', C.cuves, 140, 'rows', 'rows', { age: 4, lived: 0.3, role: 'Le village des carriers, au bord de son trou.' }), round('le-levant', 'Le Levant', C.levant, 165, 'yards', 'scrap', { age: 4, lived: 0.35, role: 'Les ferrailleurs.' }),
    round('les-bains', 'Les Bains', C.bains, 190, 'villas', 'spa', { age: 3, lived: 0.3, rule: { size: 5200 }, role: 'La station thermale.' }), round('la-gare', 'La Gare', C.gare, 165, 'yards', 'depot', { age: 4, lived: 0.3, role: 'Le bout du rail.' }), round('les-boutures', 'Les Boutures', C.boutures, 175, 'rows', 'rows', { age: 5, lived: 0.3, rule: { size: 9000 }, role: 'Le dernier venu.' }),
    { id: 'les-petales', name: 'Les Pétales', age: 3, tissue: 'villas', pattern: 'villa', lived: 0.1, sealed: 0.6, role: 'Les gradins de la Table.', points: [0, 45, 90, 135, 180, 225, 270, 315].map((a) => onTable(1.08, a)).concat([315, 270, 225, 180, 135, 90, 45, 0].map((a) => onTable(0.52, a))) },
    CONFINS];
  return assemble({ id: 'corolle-c', name: 'La Corolle · C, Les Bourgs', about: 'Pas de centre : sept villages autour de leur place, qui ont fini par se toucher. Les routes entre eux sont les vieilles routes du pays ; aucune n’est un cercle.', radius: 1650, net, districts, gates: GATES, ages: AGES, buildings: COMMON,
    spans: [deck('grand-aqueduc', 'Le Grand Aqueduc', AQUEDUCT.map((p, k) => [p[0], p[1], k === AQUEDUCT.length - 1 ? 135.6 : CHANNEL])), bridge('pont-du-gue', 'Le pont du Gué', [-513, -72], [-455, -77], 119)], arches: [{ span: 'grand-aqueduc', every: 22, w: 6.4, d: 3.2, name: 'Pile du Grand Aqueduc' }], asks: ASKS });
}

if (process.argv[1].endsWith('alternatives.mjs')) for (const [make, only] of [[flower, 'a'], [tiers, 'b'], [boroughs, 'c']]) {
  if (process.argv[2] && process.argv[2] !== only) continue;
  const t = Date.now(), { plan, leaves } = make();
  writeFileSync(`public/world/cities/${plan.id}.json`, JSON.stringify(plan));
  console.log(`${plan.id} : ${plan.ways.length} chemins, ${plan.buildings.length} bâtiments, ${leaves.length} îlots, ${Date.now() - t} ms`);
}
