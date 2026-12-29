// LA COROLLE, as a plan: the flower-town written from a few numbers around its Collector, then kept as a sheet one corrects by hand.
//   node tools/v19/draft-corolle.mjs [--force]      → public/world/cities/corolle.json
// r: metres from the Collector; a: degrees from the north, clockwise. u: metres east, v: metres north.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { bundle } from '../realm-bundle.mjs';

const { World, parseWorld, writeCity } = await import(await bundle('src/world/index.ts'));
const OUT = 'public/world/cities/corolle.json';
if (existsSync(OUT) && JSON.parse(readFileSync(OUT, 'utf8')).edited && !process.argv.includes('--force')) { console.log(`${OUT} a été corrigé à la main : --force pour le réécrire`); process.exit(0); }
const spec = parseWorld(readFileSync('public/world/la-grande-rigole.json', 'utf8')), world = new World(spec);

const C = [1000, 800], CITY = 120, BED = 111, RING = 137, CROWN = 176;
const r1 = (n) => Math.round(n * 10) / 10, rad = (a) => (a * Math.PI) / 180, deg = (t) => (t * 180) / Math.PI;
const Q = (r, a, y) => { const p = [r1(C[0] + r * Math.sin(rad(a))), r1(C[1] - r * Math.cos(rad(a)))]; if (y !== undefined) p.push(r1(y)); return p; };
/** The land before the town, and with the bowl levelled: flat inside 470 m, back to itself by 8 % outside. */
const g = (p) => { const r = Math.hypot(p[0] - C[0], p[1] - C[1]), y = world.height(p[0], p[1]), d = Math.max(0, r - 470) * 0.08; return r1(Math.max(CITY - d, Math.min(CITY + d, y))); };
const polar = ([x, z]) => [Math.hypot(x - C[0], z - C[1]), (deg(Math.atan2(x - C[0], -(z - C[1]))) + 360) % 360];
/** Along a circle, clockwise from a0 to a1: a point every 7.5°, where the streets that leave the middle cross it. */
const arc = (r, a0, a1, y) => { const out = [Q(r, a0, y)]; for (let a = Math.ceil((a0 + 0.01) / 7.5) * 7.5; a < a1 - 0.01; a += 7.5) out.push(Q(r, a, y)); out.push(Q(r, a1, y)); return out; };
const facing = (a) => Math.round(Math.atan2(Math.sin(rad(a)), -Math.cos(rad(a))) * 1000) / 1000;

const pads = [], ways = [], spans = [], lifts = [], rows = [], buildings = [], gates = [], sights = [];
const way = (id, name, kind, who, points, more = {}) => { ways.push({ id, name, kind, who, points, ...more }); return id; };
const row = (along, side, district, more) => rows.push({ along, side, district, ...more });

// ── The ground: the bowl levelled, the Basin dug in its middle, the Overflow that leaves it, the island of the Collector ──
pads.push({ id: 'cuvette', name: 'Le fond de la Cuvette', kind: 'plaza', half: 470, cut: 0.08, fill: 0.08, points: [[C[0] - 0.5, C[1], CITY], [C[0] + 0.5, C[1], CITY]] });
pads.push({ id: 'bassin', name: 'Le Bassin', kind: 'floor', level: 'dessous', half: 70, cut: 8, fill: 8, points: [[C[0] - 0.5, C[1], BED], [C[0] + 0.5, C[1], BED]] });
/** The Overflow: straight to the Ring, then bending to where the old river took it. */
const CANAL = [[62, 280, BED], [470, 280, 110.4], [620, 287, 110], [760, 293.2, 109.6], [860, 296]];
/** Where it crosses the circle of radius r: its stretches are straight, so its bearing does not grow evenly with r. */
const canalAt = (r) => {
  for (let k = 0; k + 1 < CANAL.length; k++) if (r <= CANAL[k + 1][0]) {
    const a = Q(CANAL[k][0], CANAL[k][1]), b = Q(CANAL[k + 1][0], CANAL[k + 1][1]);
    let lo = 0, hi = 1;
    for (let n = 0; n < 30; n++) { const t = (lo + hi) / 2; if (Math.hypot(a[0] + (b[0] - a[0]) * t - C[0], a[1] + (b[1] - a[1]) * t - C[1]) < r) lo = t; else hi = t; }
    return polar([a[0] + (b[0] - a[0]) * lo, a[1] + (b[1] - a[1]) * lo])[1];
  }
  return 296;
};
const mouth = Q(860, 296);
pads.push({ id: 'trop-plein', name: 'Le Trop-Plein', kind: 'floor', level: 'dessous', half: 7, cut: 8, fill: 3, points: CANAL.map(([r, a, y]) => Q(r, a, y ?? g(mouth))) });
pads.push({ id: 'ile', name: 'L’île du Collecteur', kind: 'plaza', half: 24, cut: 8, fill: 8, points: [[C[0] - 0.5, C[1], CITY], [C[0] + 0.5, C[1], CITY]] });

// ── Les Dessous: the dry floor of the Basin, the vaults under its quay, the bed of the Overflow one drives in by ──
way('tour-du-bassin', 'Le tour du Bassin', 'lane', 'foot', arc(58, 280, 640), { half: 2 });
way('lit-du-trop-plein', 'Le lit du Trop-Plein', 'road', 'car', [Q(58, 280), ...[95, 170, 260, 350, 440, 470].map((r) => Q(r, 280)), Q(620, 287), Q(760, 293.2), mouth, [-51, 464]], { half: 5, about: 'On entre dans la ville par où l’eau en sortait.' });
row('tour-du-bassin', -1, 'les-dessous', { setback: 10, depth: 7, front: [6, 9], floors: [1, 2], kind: 'vault', dug: true, lived: 0.7, gaps: 0.1 });
for (const side of [1, -1]) row('lit-du-trop-plein', side, 'les-dessous', { from: 45, to: 400, setback: 6.2, depth: 6, front: [6, 9], floors: [1, 2], kind: 'cellar', dug: true, lived: 0.55, gaps: 0.45 });
// Four flights of steps from the quay to the floor, each in front of a great house; two walks to the island.
const GHATS = [67.5, 157.5, 247.5, 337.5];
for (const a of GHATS) {
  pads.push({ id: `degres-${a}`, kind: 'stair', half: 3, cut: 8, fill: 8, points: [Q(73, a, CITY), Q(59.4, a, BED)] });
  way(`degres-${a}`, 'Les degrés du Bassin', 'stair', 'foot', [Q(90, a), Q(73, a, CITY), Q(59.4, a, BED), Q(58, a)], { half: 2.6 });
}
way('tour-de-l-ile', 'Le parvis du Collecteur', 'lane', 'foot', arc(14, 0, 360), { half: 1.6 });
for (const [a, id, name] of [[0, 'passerelle-du-nord', 'La passerelle de l’Aqueduc'], [180, 'passerelle-du-sud', 'La passerelle du Fer']]) {
  spans.push({ id, name, kind: 'footbridge', half: 3, thick: 0.9, rails: true, piers: 12, points: [Q(72.5, a, CITY), Q(21.5, a, CITY)] });
  way(id, name, 'footbridge', 'foot', [Q(90, a), Q(72.5, a, CITY), Q(21.5, a, CITY), Q(14, a)], { half: 2.4 });
}
// The mouths of the five Roots and of the gardens' canal, in the wall of the Basin: shut, and the plan says why.
const ROOTS = [[357.5, 'du Nord'], [97.8, 'de l’Est'], [189.5, 'du Sud'], [261, 'de l’Ouest'], [227, 'Noire']];
for (const [a, name] of ROOTS) buildings.push({ id: `bouche-${Math.round(a)}`, name: `La bouche de la Racine ${name}`, kind: 'mouth', x: Q(72, a)[0], z: Q(72, a)[1], w: 10, d: 6, h: 7, y: BED, turn: facing(a + 180), state: 'sealed', why: 'Grille posée par la Compagnie après la Coupure : la galerie est effondrée à deux cents mètres, et personne ne paie plus pour l’étayer.', district: 'les-dessous' });
buildings.push({ id: 'vanne-des-jardins', name: 'La vanne des Jardins', kind: 'mouth', x: Q(72, 206.6)[0], z: Q(72, 206.6)[1], w: 8, d: 6, h: 6, y: BED, turn: facing(26.6), state: 'sealed', why: 'Murée par les maraîchers eux-mêmes, l’an 3, pour garder sous terre le peu qui suinte encore.', district: 'les-dessous' });

// ── Le Pistil: the quay round the Basin, the great houses of the water, the Collector and its tower ──
/** A street round the middle, opened where the Overflow crosses it and carried over by a bridge. */
const ring = (id, name, kind, who, r, half, over, cuts = []) => {
  const b = canalAt(r), d = deg(Math.asin((r > 470 ? 12 : 9.5) / r)), stops = [b + d, ...cuts.map((a) => (a < b ? a + 360 : a)).sort((x, y) => x - y), b - d + 360], ids = [];
  for (let k = 0; k + 1 < stops.length; k++) ids.push(way(k ? `${id}-${k + 1}` : id, name, kind, who, arc(r, stops[k], stops[k + 1]), { half }));
  const A = Q(r, b - d), B = Q(r, b + d), y = r < 470 ? CITY : undefined;
  A.push(y ?? g(A)); B.push(y ?? g(B));
  spans.push({ id: `pont-${id}`, name: `Le pont ${over}`, kind: who === 'car' ? 'bridge' : 'footbridge', half: half + 0.6, thick: 1, rails: true, drive: who === 'car', points: [A, B] });
  way(`pont-${id}`, `Le pont ${over}`, who === 'car' ? 'bridge' : 'footbridge', who, [A, B], { half });
  return ids;
};
ring('quai-du-pistil', 'Le quai du Pistil', 'street', 'foot', 90, 4, 'du Quai');
ring('calice', 'Le Calice', 'road', 'car', 170, 5.5, 'du Calice');
ring('etamines', 'La rue des Étamines', 'street', 'foot', 260, 3, 'des Étamines');
ring('sepales', 'La rue des Sépales', 'street', 'foot', 350, 3, 'des Sépales');
ring('boulevard-de-l-anneau', 'Le boulevard de l’Anneau', 'road', 'car', 440, 5, 'de l’Anneau');
const [rondeNord, rondeEst, serres, rondeOuest] = ring('chemin-de-ronde', 'Le chemin de Ronde', 'road', 'car', 700, 4, 'de Ronde', [0, 100, 260]);
ways.find((w) => w.id === serres).name = 'Le chemin des Serres';

buildings.push({ id: 'porte-greffe', name: 'Le Grand Porte-Greffe', kind: 'tower', x: C[0], z: C[1], w: 18, d: 18, h: 64, y: CITY, turn: facing(180), state: 'works', door: [C[0], C[1] + 13], district: 'le-pistil', about: 'Soixante ans. La Compagnie l’a planté dans le Bassin pour boire la nappe et l’aqueduc d’un seul trait, et pousser l’eau dans les cinq Racines.' });
spans.push({ id: 'couronne', name: 'La Couronne', kind: 'platform', half: 15, thick: 0.8, rails: true, points: [[C[0] - 15, C[1], CROWN], [C[0] + 15, C[1], CROWN]] });
way('couronne', 'La Couronne', 'footbridge', 'foot', [[-12, -12], [12, -12], [12, 12], [-12, 12], [-12, -12]].map(([u, v]) => [C[0] + u, C[1] + v, CROWN]), { half: 1.6, about: 'Le tour du Porte-Greffe, à cinquante-six mètres : toute la fleur d’un coup d’œil.' });
lifts.push({ id: 'ascenseur-du-porte-greffe', name: 'L’ascenseur du Porte-Greffe', kind: 'lift', who: 'foot', about: 'Celui des fontainiers. Il marche encore : c’est la seule machine de la Compagnie qu’on entretient.', stops: [[C[0] + 12, C[1] + 6.5, CITY, 'Le Parvis'], [C[0] + 12, C[1] + 6.5, CROWN, 'La Couronne']] });
const HOUSES = [
  [22.5, 'hotel-des-eaux', 'L’Hôtel des Eaux', 40, 30, 'lived', 'Le siège de la Compagnie hydraulique. On y tient encore le registre des tours d’eau, par habitude.'],
  [67.5, 'halle-aux-greffes', 'La Halle aux Greffes', 40, 14, 'lived', 'Le marché couvert : plants, boutures, semences. La moitié des étals vend désormais des bidons.'],
  [112.5, 'theatre-des-fontaines', 'Le Théâtre des Fontaines', 40, 22, 'empty', 'La scène était un bassin. On y jouait les pieds dans l’eau.'],
  [157.5, 'maison-de-l-horloge', 'La Maison de l’Horloge', 36, 18, 'lived', 'La guilde qui réglait les tours d’eau à la minute. Elle tient la rue de l’Horloge.'],
  [202.5, 'grande-poste', 'La Grande Poste', 40, 20, 'lived', 'Le Colombier : le courrier du pays part d’ici.'],
  [247.5, 'bains', 'Les Bains', 40, 12, 'empty', 'Fermés l’an 1. Les mosaïques sont intactes.'],
  [303, 'capitainerie', 'La Capitainerie du Trop-Plein', 28, 16, 'empty', 'Réglait ce que la ville rendait à la rivière.'],
  [337.5, 'tribunal-des-eaux', 'Le Tribunal des Eaux', 40, 24, 'lived', 'On y juge encore les vols d’eau. Les audiences sont pleines.'],
];
for (const [a, id, name, w, h, state, about] of HOUSES) buildings.push({ id, name, kind: 'civic', x: Q(126, a)[0], z: Q(126, a)[1], w, d: 48, h, turn: facing(a + 180), state, district: 'le-pistil', about });
buildings.push({ id: 'horloge', name: 'L’Horloge', kind: 'tower', x: Q(114, 141.2)[0], z: Q(114, 141.2)[1], w: 9, d: 9, h: 42, turn: facing(51), door: Q(113, 138), state: 'works', district: 'le-pistil', about: 'Elle sonnait l’ouverture des vannes, pétale par pétale. Elle sonne toujours ; plus rien ne s’ouvre.' });
row('quai-du-pistil', -1, 'le-pistil', { setback: 6.5, depth: 11, front: [9, 14], floors: [3, 5], kind: 'mansion', lived: 0.5, gaps: 0.04 });
row('calice', 1, 'le-pistil', { setback: 8, depth: 10, front: [9, 13], floors: [3, 4], kind: 'house', lived: 0.5, gaps: 0.06 });

// ── The streets that leave the middle: four avenues to the gates, four streets between them, eight lanes between those ──
const AVENUES = [
  { a: 0, id: 'avenue-de-l-aqueduc', name: 'L’avenue de l’Aqueduc', out: [Q(700, 2)], gate: [1100, -350], door: 'La porte de l’Aqueduc', why: 'La route des Balcons arrive ici, sous les arches.' },
  { a: 90, id: 'avenue-du-levant', name: 'L’avenue du Levant', out: [Q(700, 93.5)], gate: [2150, 650], door: 'La porte du Levant', why: 'La Grande Route de l’est : Midi-Moins-Cinq, les Trois-Gouttes, le garage.' },
  { a: 180, id: 'avenue-du-fer', name: 'L’avenue du Fer', out: [Q(700, 181.5), Q(950, 183.5)], gate: [900, 1950], door: 'La porte du Fer', why: 'La route de Poste 9 et des mines.' },
  { a: 270, id: 'avenue-du-couchant', name: 'L’avenue du Couchant', out: [Q(700, 268)], gate: [-150, 700], door: 'La porte du Couchant', why: 'La Grande Route de l’ouest : le Goulet, Port-à-Sec.' },
];
const INNER = [170, 260, 350, 440];
for (const av of AVENUES) {
  way(`cours-${av.a}`, av.name.replace('L’avenue', 'Le cours'), 'street', 'foot', [Q(90, av.a), Q(170, av.a)], { half: 5 });
  way(av.id, av.name, 'road', 'car', [...INNER.map((r) => Q(r, av.a)), Q(520, av.a), ...av.out, av.gate], { half: 6 });
  // Outside the bowl the avenue is graded: a bank where the land dips, a cut where it rises, and no step where it meets the road round the town.
  { const line = [Q(520, av.a), ...av.out, av.gate], graded = [];
    for (let k = 0; k + 1 < line.length; k++) { const [ax, az] = line[k], [bx, bz] = line[k + 1], l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 30), last = k + 2 === line.length; for (let i = 0; i <= n; i++) { if (i === 0 && k) continue; const s = Math.min(l - (last ? 7 : 0), (l * i) / n), p = [r1(ax + ((bx - ax) * s) / l), r1(az + ((bz - az) * s) / l)]; graded.push([...p, last && i === n ? g(av.gate) : g(p)]); } }
    pads.push({ id: `chaussee-${av.a}`, kind: 'ramp', half: 7.5, cut: 0.5, fill: 0.5, points: graded }); }
  gates.push({ id: av.id.replace('avenue', 'porte'), name: av.door, x: av.gate[0], z: av.gate[1], who: 'car', about: av.why });
  for (const side of [1, -1]) {
    row(`cours-${av.a}`, side, 'le-pistil', { setback: 7.5, depth: 10, front: [8, 12], floors: [3, 5], kind: 'mansion', lived: 0.5 });
    row(av.id, side, 'les-petales', { to: 262, setback: 9, depth: 12, front: [8, 13], floors: [3, 5], kind: 'shop', lived: 0.5, gaps: 0.05 });
    // The arches of the Aqueduct line the west side of its avenue: nothing is built against them.
    if (!(av.a === 0 && side === -1)) row(av.id, side, av.a === 180 ? 'les-jardinieres' : 'les-confins', { from: 335, to: av.a === 180 ? 700 : 620, setback: 10, depth: 11, front: [9, 15], floors: [1, 3], kind: 'faubourg', lived: 0.3, gaps: 0.3 });
  }
}
const STREETS = [
  { a: 45, id: 'rue-des-greffeurs', name: 'La rue des Greffeurs', far: 700 },
  { a: 135, id: 'rue-de-l-horloge', name: 'La rue de l’Horloge', far: 950 },
  { a: 225, id: 'rue-de-la-gare', name: 'La rue de la Gare', far: 950, car: true },
  { a: 315, id: 'rue-des-bateliers', name: 'La rue des Bateliers', far: 700 },
];
for (const st of STREETS) {
  way(`${st.id}-pistil`, st.name, 'street', 'foot', [Q(90, st.a), Q(170, st.a)], { half: 3.5 });
  way(st.id, st.name, st.car ? 'road' : 'street', st.car ? 'car' : 'foot', INNER.map((r) => Q(r, st.a)), { half: st.car ? 4.5 : 3.5 });
  way(`${st.id}-faubourg`, st.name.replace('La rue', 'Le faubourg'), 'road', 'car', [Q(440, st.a), Q(700, st.a), ...(st.far > 700 ? [Q(950, st.a)] : [])], { half: 3.5 });
  for (const side of [1, -1]) {
    row(`${st.id}-pistil`, side, 'le-pistil', { setback: 6, depth: 10, front: [7, 11], floors: [3, 4], kind: 'house', lived: 0.5 });
    row(st.id, side, 'les-petales', { to: 262, setback: st.car ? 7 : 6, depth: 10, front: [7, 11], floors: [2, 4], kind: st.a === 135 ? 'clock-house' : 'house', lived: st.a === 135 ? 0.7 : 0.45, gaps: 0.05 });
    row(`${st.id}-faubourg`, side, st.a > 100 && st.a < 260 ? 'les-jardinieres' : 'les-confins', { from: 60, to: 250, setback: 7, depth: 10, front: [9, 14], floors: [1, 2], kind: 'faubourg', lived: 0.3, gaps: 0.4 });
  }
}
const PETALS = [[22.5, 'des Fontainiers'], [67.5, 'des Potiers'], [112.5, 'des Tisserands'], [157.5, 'de l’Horloge'], [202.5, 'des Forgerons'], [247.5, 'des Maraîchers'], [292.5, 'des Bateliers'], [337.5, 'des Greffiers']];
for (const [a, name] of PETALS) {
  const id = way(`venelle-${Math.round(a)}`, `La venelle ${name}`, 'lane', 'foot', INNER.map((r) => Q(r, a)), { half: 2.2 });
  for (const side of [1, -1]) row(id, side, 'les-petales', { to: 262, setback: 4.2, depth: 9, front: [6, 9], floors: [2, 3], kind: 'house', lived: 0.4, gaps: 0.08 });
  sights.push({ id: `place-${Math.round(a)}`, name: `Le pétale ${name}`, kind: 'landmark', x: Q(305, a)[0], z: Q(305, a)[1], about: 'Un des huit pétales : sa venelle, sa fontaine à sec, son métier.' });
}
for (const [id, depth] of [['etamines', 10], ['sepales', 10]]) for (const side of [1, -1]) row(id, side, 'les-petales', { setback: 5.5, depth, front: [7, 11], floors: [2, 4], kind: 'house', lived: 0.45, gaps: 0.08 });
row('calice', -1, 'les-petales', { setback: 8, depth: 10, front: [8, 12], floors: [3, 4], kind: 'shop', lived: 0.5, gaps: 0.05 });
row('boulevard-de-l-anneau', 1, 'les-petales', { setback: 8, depth: 10, front: [8, 12], floors: [2, 4], kind: 'house', lived: 0.4, gaps: 0.08 });

// ── La Ceinture: the Ring of the Aqueduct on its arches, the workshops under them, the walk on top ──
// Four masses of steps go up to it, each beside a gate; the slab stops on either side of their landing.
// The slab ends over the landing, a hair above it: a slot between the two is a trap.
const CLIMBS = AVENUES.map((av) => av.a + 3.5), gap = 0.25;
for (const a of CLIMBS) {
  const foot = Q(486, a);
  pads.push({ id: `montee-${Math.round(a)}`, name: 'Une montée de l’Anneau', kind: 'stair', half: 3.5, cut: 8, fill: 8, points: [[...foot, g(foot)], Q(459.5, a, RING), Q(451.5, a, RING)] });
  way(`montee-${Math.round(a)}`, 'La montée de l’Anneau', 'stair', 'foot', [Q(488, a - 3.5), Q(488, a), foot, Q(459.5, a, RING), Q(455, a, RING)], { half: 2.8 });
}
CLIMBS.forEach((a, k) => spans.push({ id: `anneau-${k + 1}`, name: 'L’Anneau', kind: 'platform', half: 3, thick: 1.5, rails: true, piers: 20, points: arc(455, a + gap, (CLIMBS[k + 1] ?? CLIMBS[0] + 360) - gap, RING + 0.06) }));
way('chemin-de-l-anneau', 'Le chemin de l’Anneau', 'footbridge', 'foot', arc(455, CLIMBS[0], CLIMBS[0] + 360, RING), { half: 2.2, about: 'Le canal à sec de l’aqueduc, tout autour de la ville, à dix-sept mètres : deux kilomètres huit de promenade.' });
// The Aqueduct comes in from the north, along the west side of its avenue.
const inlet = polar([1050, -150]);
spans.push({ id: 'arrivee-de-l-aqueduc', name: 'Le Grand Aqueduc', kind: 'platform', half: 2.5, thick: 1.5, piers: 20, points: [[1081.7, -332, RING], [1050, -150, RING], Q(458.5, 357.3, RING)] });
buildings.push({ id: 'repartiteur', name: 'Le Répartiteur', kind: 'works', x: Q(474, 357.3)[0], z: Q(474, 357.3)[1], w: 22, d: 22, h: 24, turn: facing(87.3), state: 'works', district: 'la-ceinture', about: 'L’aqueduc y entrait d’un bloc et en sortait partagé : tant pour l’Anneau, tant pour le Bassin. Les vannes sont ouvertes en grand, pour rien.' });
row('boulevard-de-l-anneau', -1, 'la-ceinture', { setback: 9, depth: 8, front: [7, 10], floors: [1, 2], kind: 'arch', lived: 0.4, gaps: 0.15 });

// ── Les Confins and Les Jardinières: what grew outside the Ring ──
row(rondeNord, 1, 'les-confins', { setback: 7, depth: 10, front: [9, 15], floors: [1, 2], kind: 'workshop', lived: 0.25, gaps: 0.45 });
row(rondeNord, -1, 'les-confins', { setback: 7, depth: 10, front: [9, 15], floors: [1, 2], kind: 'workshop', lived: 0.2, gaps: 0.55 });
for (const id of [rondeEst, rondeOuest]) for (const side of [1, -1]) row(id, side, 'les-confins', { setback: 7, depth: 10, front: [9, 15], floors: [1, 2], kind: 'workshop', lived: 0.25, gaps: 0.5 });
for (const side of [1, -1]) row(serres, side, 'les-jardinieres', { setback: 8, depth: 11, front: [11, 17], floors: [1, 2], kind: 'farm', lived: 0.6, gaps: 0.6 });
way('chemin-des-norias', 'Le chemin des Norias', 'road', 'car', arc(950, 135, 225), { half: 3 });
for (const side of [1, -1]) row('chemin-des-norias', side, 'les-jardinieres', { setback: 7, depth: 8, front: [14, 22], floors: [1, 1], kind: 'greenhouse', lived: 0.5, gaps: 0.5 });
// The station, on the iron line: the street of the Gare ends on its forecourt, and the Grand Tour passes there.
const depot = [300, 1750], rail = spec.roads.find((road) => road.id === 'voie-du-fer').points;
let along = [1, 0], least = Infinity;
for (let k = 0; k + 1 < rail.length; k++) { const [ax, az] = rail[k], [bx, bz] = rail[k + 1], l = Math.hypot(bx - ax, bz - az), t = Math.max(0, Math.min(1, ((depot[0] - ax) * (bx - ax) + (depot[1] - az) * (bz - az)) / (l * l))), d = Math.hypot(ax + (bx - ax) * t - depot[0], az + (bz - az) * t - depot[1]); if (d < least) { least = d; along = [(bx - ax) / l, (bz - az) / l]; } }
let side = [-along[1], along[0]];
if (side[0] * (C[0] - depot[0]) + side[1] * (C[1] - depot[1]) < 0) side = [-side[0], -side[1]];
// Before the bend of the line, on the town's side of it; the Grand Tour passes between the street and the forecourt.
const back = along[0] * (depot[0] - C[0]) + along[1] * (depot[1] - C[1]) > 0 ? 45 : -45;
const station = [r1(depot[0] + along[0] * back + side[0] * 20), r1(depot[1] + along[1] * back + side[1] * 20)], forecourt = [r1(station[0] + side[0] * 16), r1(station[1] + side[1] * 16)], tour = [334, 1729];
buildings.push({ id: 'gare', name: 'La Gare', kind: 'station', x: station[0], z: station[1], w: 70, d: 14, h: 10, turn: Math.round(Math.atan2(side[0], side[1]) * 1000) / 1000, state: 'lived', district: 'les-jardinieres', about: 'Le Dépôt : le courrier, le minerai, l’imprimante de Mireille. Deux trains par semaine quand la voie tient.' });
way('rue-de-la-gare-2', 'La rue de la Gare', 'road', 'car', [Q(950, 225), tour, forecourt], { half: 4.5, end: true });
gates.push({ id: 'porte-de-la-gare', name: 'La Gare', x: tour[0], z: tour[1], who: 'car', about: 'Le Grand Tour passe devant le Dépôt.' });
for (const s of [1, -1]) row('rue-de-la-gare-2', s, 'les-jardinieres', { to: 190, setback: 8, depth: 12, front: [14, 24], floors: [1, 2], kind: 'depot', lived: 0.3, gaps: 0.4 });
gates.push({ id: 'gue-du-trop-plein', name: 'Le gué du Trop-Plein', x: -51, z: 464, who: 'car', about: 'Là où le Grand Tour passe le fossé : on peut descendre dans le lit et remonter jusqu’au Bassin.' });
// The Camp: those who came after the Cut-off, between the Ring and the road round the town.
for (const [r, to] of [[560, 0.45], [625, 1.2]]) { const id = way(`camp-${r}`, 'Une allée du Camp', 'lane', 'foot', arc(r, 315, 360 + to), { half: 2 }); for (const s of [1, -1]) row(id, s, 'les-confins', { setback: 3.5, depth: 5, front: [4, 6], floors: [1, 1], kind: 'shack', lived: 0.85, gaps: 0.25 }); }
// The Cisterns, the Caravanserai.
way('chemin-des-citernes', 'Le chemin des Citernes', 'road', 'car', arc(555, 0.42, 45), { half: 3 });
for (const a of [17, 31]) buildings.push({ id: `citerne-${a}`, name: 'Une Citerne', kind: 'tank', x: Q(592, a)[0], z: Q(592, a)[1], w: 52, d: 50, h: 9, turn: facing(a + 180), state: 'empty', district: 'les-confins', about: 'La réserve des jours sans aqueduc. Vide : on y joue à la balle.' });
{ const [ax, az] = Q(520, 90), [bx, bz] = Q(700, 93.5), l = Math.hypot(bx - ax, bz - az), t = 0.5, n = [-(bz - az) / l, (bx - ax) / l]; buildings.push({ id: 'caravanserail', name: 'Le Caravansérail du Levant', kind: 'inn', x: r1(ax + (bx - ax) * t + n[0] * 31), z: r1(az + (bz - az) * t + n[1] * 31), w: 46, d: 36, h: 9, turn: Math.round(Math.atan2(-n[0], -n[1]) * 1000) / 1000, state: 'lived', district: 'les-confins', about: 'Les camions de la Grande Route y passent la nuit, cour fermée.' }); }

sights.push(
  { id: 'bassin', name: 'Le Bassin', kind: 'water', x: Q(40, 120)[0], z: Q(40, 120)[1], y: BED, about: 'L’œil de la nappe : la source qui a fait la ville. Il en reste une flaque au pied de l’île ; le marché des Dessous se tient sur le fond.' },
  { id: 'couronne', name: 'La Couronne', kind: 'view', x: C[0] + 13, z: C[1], y: CROWN, about: 'La ville entière, ses huit pétales, l’Anneau, et les quatre routes jusqu’à l’horizon.' },
  { id: 'anneau', name: 'Le chemin de l’Anneau', kind: 'view', x: Q(455, 48)[0], z: Q(455, 48)[1], y: RING, about: 'On en fait le tour à pied, par-dessus les toits.' },
  { id: 'bouches', name: 'Les Bouches', kind: 'sealed', x: Q(66, 261)[0], z: Q(66, 261)[1], y: BED, about: 'Les cinq Racines partent d’ici. Grillées par la Compagnie : les galeries sont effondrées ou gardées.' },
  { id: 'trop-plein', name: 'Le Trop-Plein', kind: 'secret', x: Q(300, 280)[0], z: Q(300, 280)[1], y: BED, about: 'Le canal par où la ville rendait son eau. À sec : une route en creux, sous cinq ponts, jusqu’au Bassin.' },
  { id: 'camp', name: 'Le Camp', kind: 'landmark', x: Q(592, 338)[0], z: Q(592, 338)[1], about: 'Ceux des villages à sec, arrivés depuis onze ans. Ils attendent que l’eau revienne ou qu’on leur dise de partir.' },
  { id: 'foirail', name: 'Le Foirail', kind: 'landmark', x: Q(600, 68)[0], z: Q(600, 68)[1], about: 'Le champ de foire : bêtes, camions, pièces détachées.' },
  { id: 'jardins', name: 'Les Jardins', kind: 'water', x: Q(820, 200)[0], z: Q(820, 200)[1], about: 'Ce qui reste vert : les parcelles arrosées à la main, le long du canal des Jardins.' },
);

const circle = (r, a0 = 0, a1 = 360) => { const out = []; for (let a = a0; a <= a1 + 0.01; a += 7.5) out.push(Q(r, a)); return out; };
const band = (r0, r1_, a0 = 0, a1 = 360) => [...circle(r1_, a0, a1), ...circle(r0, a0, a1).reverse()];
const districts = [
  { id: 'les-dessous', name: 'Les Dessous', points: circle(70), role: 'Le fond du Bassin à sec, les voûtes sous son quai, le lit du Trop-Plein.', story: 'Tant que le Bassin était plein, il n’y avait là que de l’eau et des réservoirs voûtés. Il a baissé avec le Porte-Greffe, puis s’est vidé à la Coupure : on est descendu y vivre, parce qu’il y fait frais.', shape: 'Un rond de cent quarante mètres, neuf mètres sous la ville, et un canal de quatorze mètres de large qui en sort vers l’ouest.', density: 'Serrée contre les murs, vide au milieu : le marché.', people: 'Les plus pauvres et les plus malins : revendeurs d’eau, récupérateurs, ceux qui connaissent les galeries.', built: 'Voûtes de pierre des anciens réservoirs, fermées de planches et de tôle.', works: 'Les bouches des cinq Racines, la vanne des Jardins, le pied du Porte-Greffe.', access: 'À pied par les quatre degrés du quai ; en voiture par le lit du Trop-Plein, depuis le gué du Grand Tour.', finds: 'Les grilles des Racines, la flaque, les marques de niveau sur le mur du Bassin.', soul: 'La ville vue d’en dessous, à l’ombre, là où était son eau.' },
  { id: 'le-pistil', name: 'Le Pistil', points: band(70, 170), role: 'Le cœur : le quai du Bassin, les grandes maisons de l’eau, le Collecteur.', story: 'Le plus ancien : un village autour d’une source, il y a plus de trois siècles. L’aqueduc en a fait une capitale, la Compagnie y a mis ses palais.', shape: 'Un anneau de cent mètres d’épaisseur autour du Bassin ; huit rues en étoile, huit grandes maisons qui regardent l’eau.', density: 'Très dense, trois à cinq étages.', people: 'Fonctionnaires de la Compagnie, juges des eaux, horlogers, commerçants.', built: 'Pierre claire, arcades, toits-terrasses.', works: 'Le Porte-Greffe et son ascenseur, l’Horloge, les deux passerelles.', access: 'À pied seulement : les voitures s’arrêtent au Calice.', finds: 'La Couronne, à cinquante-six mètres ; le registre des tours d’eau ; les Bains fermés.', soul: 'Une place royale autour d’un trou.' },
  { id: 'les-petales', name: 'Les Pétales', points: band(170, 430), role: 'La ville habitée : huit quartiers de métier entre le Calice et l’Anneau.', story: 'Deux siècles de maisons entre la source et l’aqueduc. Chaque pétale avait son tour d’eau, sa fontaine et son métier.', shape: 'Huit parts de fleur séparées par huit rues ; dans chacune une venelle, et deux rues qui font le tour de la ville.', density: 'Dense, deux à quatre étages, cours au milieu des îlots.', people: 'Artisans, familles ; un logement sur deux est vide.', built: 'Brique et enduit, une couleur par pétale.', works: 'Les fontaines de pétale, à sec.', access: 'En voiture par les quatre avenues et la rue de la Gare ; tout le reste à pied.', finds: 'La rue de l’Horloge, les huit fontaines, les cours.', soul: 'Là où l’on vit encore, fenêtre sur rue.' },
  { id: 'la-ceinture', name: 'La Ceinture', points: band(430, 480), role: 'L’Anneau de l’aqueduc sur ses arches, le boulevard, les ateliers sous les voûtes.', story: 'Construit avec l’aqueduc, il y a deux cents ans : l’eau faisait le tour de la ville en hauteur pour descendre partout avec la même force.', shape: 'Un cercle de neuf cent dix mètres, dix-sept mètres de haut, percé de quatre portes.', density: 'Une seule épaisseur d’ateliers sous les arches.', people: 'Fontainiers, mécaniciens, loueurs de charrettes.', built: 'Pierre de taille, arches de vingt mètres.', works: 'Le Répartiteur, les quatre montées, le canal de l’Anneau.', access: 'En voiture par le boulevard ; à pied sur l’Anneau par les quatre montées.', finds: 'Le tour complet par-dessus les toits ; le Répartiteur ouvert en grand.', soul: 'Le mur d’une ville qui n’en avait pas besoin.' },
  { id: 'les-jardinieres', name: 'Les Jardinières', points: band(480, 1160, 100, 260), role: 'Les jardins du sud : parcelles, serres, norias, la Gare.', story: 'Le canal des Jardins arrosait toute la plaine jusqu’à Arrose-Toi. Il reste les parcelles qu’on arrose au seau.', shape: 'Des chemins en arc, des parcelles en lanières, la voie ferrée au bout.', density: 'Clairsemée : fermes et serres.', people: 'Maraîchers, cheminots.', built: 'Pisé, verre des serres, tôle.', works: 'Le canal des Jardins, les norias arrêtées, le Dépôt.', access: 'En voiture par l’avenue du Fer, la rue de la Gare et le chemin des Serres.', finds: 'Les dernières parcelles vertes ; les serres vides.', soul: 'La seule terre du pays où quelque chose pousse encore.' },
  { id: 'les-confins', name: 'Les Confins', points: [...circle(1160, 260, 460), ...circle(480, 260, 460).reverse()], role: 'Les faubourgs du nord, de l’est et de l’ouest : ateliers, citernes, caravansérail, le Camp.', story: 'Poussés en soixante ans, avec la Compagnie. À moitié vidés depuis, sauf le Camp qui grossit.', shape: 'Le long des trois avenues et du chemin de Ronde ; rien entre.', density: 'Lâche, un ou deux étages.', people: 'Routiers, ferrailleurs, réfugiés des villages à sec.', built: 'Parpaing, tôle, toile.', works: 'Les Citernes, l’arrivée de l’aqueduc.', access: 'En voiture partout.', finds: 'Le Camp, le Foirail, les Citernes vides.', soul: 'La ville qui a cru qu’elle grandirait toujours.' },
];
const levels = [{ id: 'dessous', name: 'Les Dessous', y: BED }, { id: 'ville', name: 'La ville', y: CITY }, { id: 'anneau', name: 'L’Anneau', y: RING }, { id: 'couronne', name: 'La Couronne', y: CROWN }];

void inlet;
const plan = { version: 1, id: 'corolle', name: 'La Corolle', about: 'La ville-fleur : un bassin au milieu, huit pétales autour, l’anneau de l’aqueduc pour ceinture.', x: C[0], z: C[1], radius: 1250, seed: 1612, frame: { origin: C, along: [1, 0], across: [0, -1] }, levels, districts, pads, ways, spans, lifts, rows, buildings, gates, sights };
writeFileSync(OUT, writeCity(plan));
console.log(`${OUT} : ${pads.length} sols, ${ways.length} chemins, ${spans.length} ouvrages, ${lifts.length} machines, ${rows.length} rangées, ${buildings.length} bâtiments placés`);
