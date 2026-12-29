// PORT-À-SEC, as a plan: the harbour the sea walked away from, written from a few numbers, then kept as a sheet one corrects by hand.
//   node tools/v19/draft-port.mjs [--force]      → public/world/cities/port.json
// Its two frames, P(u, v) inside the ria and W(w, s) outside, and the lines it shares with the roads of the world are in port-frame.mjs.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { bundle } from '../realm-bundle.mjs';
import { B, U, V, WD, SD, P, W, R, QUAY, BED, SECOND, THIRD, LAST, AV, CB, RING, RAMPE, RAMPE_TOP, MIDI, DESCENTE, DESCENTE_TOP, CORNICHE, TRAVERSE, GATE, ROAD_IDS } from './port-frame.mjs';

const { World, parseWorld, writeCity } = await import(await bundle('src/world/index.ts'));
const OUT = 'public/world/cities/port.json';
if (existsSync(OUT) && JSON.parse(readFileSync(OUT, 'utf8')).edited && !process.argv.includes('--force')) { console.log(`${OUT} a été corrigé à la main : --force pour le réécrire`); process.exit(0); }
// The bare land: the world without the roads this town holds, which would show their own banks.
const spec = parseWorld(readFileSync('public/world/la-grande-rigole.json', 'utf8'));
spec.roads = spec.roads.filter((road) => !ROAD_IDS.includes(road.id));
const world = new World(spec);

const rad = Math.PI / 180, r1 = (n) => Math.round(n * 10) / 10;
const arc = (a0, a1, r = RING, step = 10) => { const d = a1 > a0 ? 1 : -1, out = [R(a0, r)]; for (let a = (d > 0 ? Math.floor(a0 / step + 0.05) + 1 : Math.ceil(a0 / step - 0.05) - 1) * step; d > 0 ? a < a1 - 1 : a > a1 + 1; a += d * step) out.push(R(a, r)); out.push(R(a1, r)); return out; };
/** The land before the town. */
const g = (p) => r1(world.height(p[0], p[1]));
const neg = (a) => [-a[0], -a[1]], turn = (f) => Math.round(Math.atan2(f[0], f[1]) * 1000) / 1000;
const up = (p, y) => [p[0], p[1], r1(y)];
const sideTo = (pts, target) => ((pts[1][0] - pts[0][0]) * (target[1] - pts[0][1]) - (pts[1][1] - pts[0][1]) * (target[0] - pts[0][0]) > 0 ? 1 : -1);

const pads = [], ways = [], spans = [], lifts = [], rows = [], buildings = [], gates = [], sights = [];
const way = (id, name, kind, who, points, more = {}) => { ways.push({ id, name, kind, who, points, ...more }); return id; };
const row = (along, side, district, more) => rows.push({ along, side, district, ...more });
const pad = (id, kind, half, points, more = {}) => pads.push({ id, kind, half, points, ...more });
const sheer = { cut: 8, fill: 8 };
/** A flight of steps cut in a slope or built against a wall. */
const flight = (id, a, b, half = 2.2) => pad(`marches-${id}`, 'stair', half, [a, b], sheer);
/** A line that climbs evenly, in (u, v): its heights, and where it is at a given u or a given height. */
const climb = (uv, y0, y1) => {
  const at = [0];
  for (let k = 1; k < uv.length; k++) at.push(at[k - 1] + Math.hypot(uv[k][0] - uv[k - 1][0], uv[k][1] - uv[k - 1][1]));
  const ys = at.map((s) => y0 + ((y1 - y0) * s) / at[at.length - 1]);
  const mix = (k, t) => ({ u: uv[k][0] + (uv[k + 1][0] - uv[k][0]) * t, v: uv[k][1] + (uv[k + 1][1] - uv[k][1]) * t, y: ys[k] + (ys[k + 1] - ys[k]) * t, along: [uv[k + 1][0] - uv[k][0], uv[k + 1][1] - uv[k][1]] });
  return {
    points: uv.map(([u, v], k) => P(u, v, ys[k])),
    atU: (u) => { for (let k = 0; k + 1 < uv.length; k++) if ((uv[k][0] - u) * (uv[k + 1][0] - u) <= 0) return mix(k, (u - uv[k][0]) / (uv[k + 1][0] - uv[k][0])); throw new Error(`no such u ${u}`); },
    atY: (y) => { for (let k = 0; k + 1 < uv.length; k++) if ((ys[k] - y) * (ys[k + 1] - y) <= 0) return mix(k, (y - ys[k]) / (ys[k + 1] - ys[k])); throw new Error(`no such height ${y}`); },
  };
};

// ══ THE GROUND ══
// ── The floor of the ria at the height of the quays, from the foot of one wall to the foot of the other ──
const FLOOR = { level: 'quais', cut: 1.2, fill: 0.12 }, LEDGE = { cut: 2.2, fill: 6 };
pad('fond-de-vallee', 'quay', 185, [P(-30, 25, QUAY), P(100, 15, QUAY), P(300, -10, QUAY), P(400, -10, QUAY)], { name: 'Le niveau des quais', ...FLOOR });
pad('fond-de-l-arsenal', 'quay', 160, [P(400, -10, QUAY), P(600, -25, QUAY), P(800, -45, QUAY)], FLOOR);
pad('pied-du-midi', 'quay', 80, [P(0, -120, QUAY), P(650, -135, QUAY)], FLOOR);
pad('coin-du-goulet', 'quay', 100, [P(-100, -90, QUAY), P(0, -60, QUAY)], FLOOR);
// ── Outside: the old beach under the cliff, then three quays built behind the sea, each on the bed of the one before ──
pad('rivage', 'bench', 26, [W(28, -430, 48), W(28, 430, 48)], { name: 'Le Rivage', level: 'quais', cut: 8, fill: 2.2 });
pad('quai-second', 'quay', 75, [W(225, -265, SECOND), W(225, 295, SECOND)], { name: 'Le quai Second', level: 'quai-second', cut: 2.2, fill: 8 });
pad('ilot', 'plaza', 22, [W(249.5, -352, 56), W(250.5, -352, 56)], { name: 'L’Îlot', ...sheer });
pad('fond-de-la-deuxieme-mer', 'floor', 90, [W(390, -250, THIRD), W(390, 280, THIRD)], { name: 'Le fond de la deuxième mer', level: 'quai-troisieme', ...sheer });
pad('quai-troisieme', 'quay', 90, [W(560, -150, THIRD), W(560, 180, THIRD)], { name: 'Le quai Troisième', level: 'quai-troisieme', ...sheer });
pad('fond-de-la-troisieme-mer', 'floor', 100, [W(750, -185, LAST), W(750, 215, LAST)], { name: 'Le fond de la troisième mer', level: 'quai-dernier', ...sheer });
pad('quai-dernier', 'quay', 30, [W(972, -115, LAST), W(972, 65, LAST)], { name: 'Le quai Dernier', level: 'quai-dernier', cut: 2.2, fill: 0.5 });
pad('souille-derniere', 'floor', 20, [W(1022, -95, 13.5), W(1022, -5, 13.5)], { name: 'La dernière souille', ...sheer });
pad('descente-seconde', 'ramp', 7, [W(292, AV, SECOND), W(410, AV, THIRD)], sheer);
pad('descente-troisieme', 'ramp', 7, [W(642, AV, THIRD), W(760, AV, LAST)], sheer);
pad('digue', 'quay', 5, [W(54, 400, 48), W(80, 400, QUAY), W(330, 400, QUAY), W(420, 330, QUAY)], { name: 'La Digue', ...sheer });
// ── The Goulet: the quay beside it, the channel cut through the ridge and out to the second quay, the avenue down the old beach ──
pad('quai-du-goulet', 'quay', 9, [W(-195, AV, QUAY), W(-30, AV, QUAY), W(40, AV, 48)], { name: 'Le quai du Goulet', level: 'quais', ...sheer });
pad('goulet', 'floor', 22, [W(-250, 0, BED), W(0, 0, BED), W(150, 0, SECOND)], { name: 'Le Goulet', level: 'fonds', ...sheer });
pad('descente-du-rivage', 'ramp', 7, [W(40, AV, 48), W(150, AV, SECOND)], LEDGE);
// ── The beds: the Old Basin, the two docks and their passes, the two graving docks, the two slips ──
pad('vieux-bassin', 'floor', 125, [P(CB[0] - 0.5, CB[1], BED), P(CB[0] + 0.5, CB[1], BED)], { name: 'Le Vieux Bassin', level: 'fonds', ...sheer });
pad('passe-du-nord', 'floor', 15, [P(60, 75, BED), P(190, 75, BED)], sheer);
pad('darse-du-nord', 'floor', 35, [P(190, 75, BED), P(560, 75, BED)], { name: 'La darse du Nord', level: 'fonds', ...sheer });
pad('passe-du-midi', 'floor', 15, [P(60, -40, BED), P(190, -75, BED)], sheer);
pad('darse-du-midi', 'floor', 35, [P(190, -75, BED), P(500, -75, BED)], { name: 'La darse du Midi', level: 'fonds', ...sheer });
pad('forme-1', 'floor', 13, [P(510, -58, BED), P(640, -58, BED)], { name: 'La forme n° 1', ...sheer });
pad('forme-2', 'floor', 13, [P(510, -92, BED), P(640, -92, BED)], { name: 'La forme n° 2', ...sheer });
pad('cale-1', 'ramp', 13, [P(560, 92, BED), P(640, 92, QUAY)], { name: 'La cale de la Promise', ...sheer });
pad('cale-2', 'ramp', 11, [P(560, 58, BED), P(640, 58, QUAY)], { name: 'La cale des Rouliers', ...sheer });
pad('cale-du-bassin', 'ramp', 6, [R(-75, 133, QUAY), R(-75, 73, BED)], { name: 'La cale du Bassin', ...sheer });
// ── The two walls of the ria: one road down the face of each, drawn where the land already has the height of the road ──
const rampe = climb(RAMPE, RAMPE_TOP, QUAY), descente = climb(DESCENTE, QUAY, DESCENTE_TOP), VALLEY = P(250, 0);
pad('grande-rampe', 'ramp', 8, rampe.points, { name: 'La Grande Rampe', ...LEDGE });
pad('descente-des-armateurs', 'ramp', 8, descente.points, { name: 'La descente des Armateurs', ...LEDGE });
/** A street on the plateau: its ground is the land, evened out between the points it is drawn by (a point may bring its own height). */
const flat = (p) => [p[0], p[1]];
const street = (id, name, kind, who, pts, more = {}) => { pad(`sol-${id}`, 'terrace', (more.half ?? 1.6) + 1.5, pts.map((p) => (p.length > 2 ? p : up(p, g(p)))), { cut: 2.2, fill: 2.2 }); return way(id, name, kind, who, pts.map(flat), more); };
const towards = (a, b, back) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [b[0] - (back * (b[0] - a[0])) / l, b[1] - (back * (b[1] - a[1])) / l]; };
/** A flight that meets a road at an angle, at the point `d` of it (see `climb`): where it stops, at the edge of the road's own ground. */
const reach = (a, d, gap = 8.2) => { const l = Math.hypot(d.u - a[0], d.v - a[1]), dir = [(d.u - a[0]) / l, (d.v - a[1]) / l], sin = Math.abs(dir[0] * d.along[1] - dir[1] * d.along[0]) / Math.hypot(d.along[0], d.along[1]); return towards(a, [d.u, d.v], gap / sin); };

// ══ THE QUAYS OF THE RIA ══
const HOUSE = { setback: 7.5, depth: 10, front: [6, 10], floors: [2, 4], kind: 'house' };
const soleil = way('quai-du-soleil', 'Le quai du Soleil', 'road', 'car', arc(31.5, 200.5), { half: 3.5 });
const tete = way('tete-du-mole', 'Le quai de la Tête-du-Môle', 'road', 'car', arc(-19, 13, RING, 8), { half: 3.5 });
const pecheurs = way('quai-des-pecheurs', 'Le quai des Pêcheurs', 'road', 'car', arc(-39, -135.8), { half: 3.5 });
for (const [id, name, a0, a1] of [['pont-tournant-du-nord', 'Le pont tournant du Nord', 13, 31.5], ['pont-tournant-du-midi', 'Le pont tournant du Midi', -19, -39]]) {
  spans.push({ id, name, kind: 'bridge', half: 4, thick: 1.2, rails: true, drive: true, points: [R(a0, RING, QUAY), R(a1, RING, QUAY)] });
  way(id, name, 'bridge', 'car', [R(a0, RING, QUAY + 0.05), R(a1, RING, QUAY + 0.05)], { half: 3.5, about: 'Il tournait pour laisser entrer les navires dans la darse. Calé en travers depuis quatre-vingts ans.' });
}
spans.push({ id: 'passerelle-du-goulet', name: 'La passerelle du Goulet', kind: 'footbridge', half: 1.8, thick: 0.5, rails: true, points: [R(200.5, RING, QUAY), R(224.2, RING, QUAY)] });
way('passerelle-du-goulet', 'La passerelle du Goulet', 'footbridge', 'foot', [R(200.5, RING, QUAY + 0.05), R(224.2, RING, QUAY + 0.05)], { half: 1.6, about: 'Posée en travers de la passe quand il n’y a plus eu de mâts à laisser passer.' });
row(soleil, -sideTo(arc(31.5, 200.5), P(...CB)), 'le-vieux-bassin', { ...HOUSE, lived: 0.5 });
row(pecheurs, -sideTo(arc(-39, -135.8), P(...CB)), 'le-vieux-bassin', { ...HOUSE, floors: [2, 3], lived: 0.55 });
row(tete, -sideTo(arc(-19, 13, RING, 8), P(...CB)), 'le-vieux-bassin', { setback: 8, depth: 14, front: [14, 20], floors: [2, 3], kind: 'hall', lived: 0.5 });

const F = P(-75, -170);
way('rue-du-goulet', 'La rue du Goulet', 'road', 'car', [F, R(250)], { half: 4 });
const midi = way('quai-du-midi', 'Le quai du Midi', 'road', 'car', [F, P(0, -150), P(40, -150), P(100, -150), P(150, -150), P(360, -150), P(420, -150), P(520, -150), P(TRAVERSE, -150)], { half: 4 });
const nord = way('quai-du-nord', 'Le quai du Nord', 'road', 'car', [R(52.5), P(170, 135), P(250, 135), P(300, 135), P(540, 135), P(600, 118), P(TRAVERSE, 110)], { half: 4 });
const mole = way('rue-du-mole', 'La rue du Môle', 'road', 'car', [R(-7.9), P(190, 0), P(280, 0), P(430, 0), P(560, 0), P(672, 0)], { half: 4 });
way('la-traverse', 'La Traverse', 'road', 'car', [P(TRAVERSE, DESCENTE[0][1]), P(TRAVERSE, 110), P(TRAVERSE, 58), P(TRAVERSE, 0), P(TRAVERSE, -150)], { half: 4.5 });
const porte = way('rue-de-la-porte', 'La rue de la Porte', 'road', 'car', [P(...GATE), P(752, 50), P(TRAVERSE, 0)], { half: 4.5 });
gates.push({ id: 'porte-de-la-rigole', name: 'La porte de la Rigole', x: P(...GATE)[0], z: P(...GATE)[1], who: 'car', about: 'La Grande Route arrive par le fond de la vallée, entre le Triage et l’Arsenal.' });
row(midi, sideTo([P(0, -150), P(672, -150)], P(300, -400)), 'les-darses', { ...HOUSE, from: 80, floors: [2, 3], lived: 0.55 });
row(midi, sideTo([P(0, -150), P(672, -150)], P(300, 0)), 'les-darses', { from: 110, to: 600, setback: 7.5, depth: 12, front: [16, 24], floors: [1, 1], kind: 'shed', lived: 0.1, gaps: 0.5 });
row(nord, sideTo([P(60, 135), P(540, 135)], P(300, 400)), 'les-darses', { to: 440, setback: 7.5, depth: 12, front: [10, 16], floors: [2, 3], kind: 'chandlery', lived: 0.35 });
for (const s of [1, -1]) row(mole, s, 'les-darses', { from: 70, to: 450, setback: 7.5, depth: 20, front: [26, 40], floors: [2, 3], kind: 'warehouse', lived: 0.25, gaps: 0.15 });
for (const s of [1, -1]) row(porte, s, 'l-arsenal', { from: 25, to: 160, setback: 8, depth: 10, front: [10, 16], floors: [1, 2], kind: 'inn', lived: 0.5, gaps: 0.3 });

// ── The beds, walked and driven: the market on the bottom of the Basin, the two docks between the hulls, out by the channel like a ship ──
const fondBassin = way('fond-du-bassin', 'Le marché des Échoués', 'lane', 'car', arc(0, 360, 60, 20), { half: 3, about: 'Le tour du fond du Vieux Bassin : les étals sous les barques.' });
row(fondBassin, sideTo(arc(0, 360, 60, 20), P(...CB)), 'le-vieux-bassin', { setback: 5, depth: 5, front: [12, 16], floors: [1, 1], kind: 'boat', lived: 0.8, gaps: 0.3 });
row(fondBassin, -sideTo(arc(0, 360, 60, 20), P(...CB)), 'le-vieux-bassin', { setback: 5, depth: 3.5, front: [3.5, 5], floors: [1, 1], kind: 'stall', lived: 0.8, gaps: 0.35 });
way('cale-du-bassin', 'La cale du Bassin', 'ramp', 'car', [R(-75), R(-75, 133), R(-75, 73), R(-75, 60)], { half: 3 });
for (const [a, name] of [[90, 'L’escalier de la Fontaine'], [170, 'L’escalier des Lamaneurs'], [-5, 'L’escalier de la Capitainerie']]) {
  flight(`quai-${a}`, R(a, 137, QUAY), R(a, 125, BED));
  way(`escalier-${a}`, name, 'stair', 'foot', [R(a), R(a, 137), R(a, 124)], { half: 1.8 });
  way(`fond-${a}`, 'Une allée du fond', 'lane', 'foot', [R(a, 124), R(a, 60)], { half: 2 });
}
way('chenal', 'Le Chenal', 'road', 'car', [R(212, 60), W(-250, 0), W(-150, 0), W(0, 0), W(110, 0), W(152, 0), W(180, AV)], { half: 4, about: 'Le lit du Goulet : on sort du port par où sortaient les navires, sous la passerelle et sous le Transbordeur.' });
const fondNord = way('fond-de-la-darse-du-nord', 'Le fond de la darse du Nord', 'road', 'car', [R(20, 60), P(60, 75), P(190, 75), P(230, 62), P(370, 62), P(400, 84), P(520, 84), P(560, 58), P(640, 58), P(TRAVERSE, 58)], { half: 3.5 });
const fondMidi = way('fond-de-la-darse-du-midi', 'Le fond de la darse du Midi', 'road', 'car', [R(-25, 60), P(60, -40), P(190, -75), P(500, -75), P(520, -92), P(640, -92)], { half: 3.5, end: true });
row(fondNord, sideTo([R(20, 60), P(60, 75)], P(300, 0)), 'les-darses', { from: 190, to: 470, setback: 5, depth: 3.5, front: [3.5, 5], floors: [1, 1], kind: 'stall', lived: 0.75, gaps: 0.3 });
row(fondMidi, sideTo([R(-25, 60), P(60, -40)], P(300, 0)), 'les-darses', { from: 190, to: 440, setback: 5, depth: 3.5, front: [3.5, 5], floors: [1, 1], kind: 'stall', lived: 0.75, gaps: 0.3 });
row(fondMidi, 1, 'l-arsenal', { from: 505, setback: 5, depth: 3.5, front: [3.5, 5], floors: [1, 1], kind: 'stall', lived: 0.5, gaps: 0.4 });

// ── The ships of the ria: a hull on a dry bed, its deck one walks on, a gangway from the quay ──
const DECK = 0.45;
/** `f`: the frame; `c`: the middle; `lie`: 0 along the first axis of the frame, 1 along the second; `to`: ±1, the side of its quay on the other axis. */
function ship({ id, name, f, c, lie, to, long, beam, hull, bed, quayY, wall, road, off = 0, castle = 0, district, about, state = 'lived', gang = true }) {
  const dirs = f === P ? [U, V] : [WD, SD], L = dirs[lie], face = [dirs[1 - lie][0] * to, dirs[1 - lie][1] * to], deck = bed + hull + DECK, q = (a, n, y) => (lie ? f(n, a, y) : f(a, n, y));
  const ca = c[lie], cn = c[1 - lie], edge = cn + (to * beam) / 2, mid = f(c[0], c[1]);
  buildings.push({ id, name, kind: 'ship', x: mid[0], z: mid[1], w: long, d: beam, h: hull, y: bed, turn: turn(face), door: q(ca + off, edge - to * 0.8, deck), state, district, about });
  spans.push({ id: `pont-${id}`, name: `Le pont — ${name}`, kind: 'platform', half: beam / 2 - 0.3, thick: 0.4, points: [q(ca - long / 2 + 0.5, cn, deck - 0.05), q(ca + long / 2 - 0.5, cn, deck - 0.05)] });
  const fore = ca + long / 2 - 2 - castle;
  way(`pont-${id}`, `Le pont — ${name}`, 'lane', 'foot', [q(ca - long / 2 + 2, cn, deck), q(ca + off, cn, deck), q(fore, cn, deck)], { half: beam / 2 - 1, end: true });
  if (castle) { const at = q(ca + long / 2 - 1 - castle / 2, cn); buildings.push({ id: `chateau-${id}`, name: `Le château — ${name}`, kind: 'ship-castle', x: at[0], z: at[1], w: beam - 3, d: castle, h: Math.max(9, hull), y: deck, turn: turn(neg(L)), door: q(fore + 0.6, cn, deck), state, district }); }
  if (!gang) return deck;
  // The foot stands on the quay, behind the face of its wall: a wall of 8 for 1 is a metre thick at eight metres.
  const lip = wall + to * ((quayY - bed) / 8 + 0.6), top = q(ca + off, edge + to * 0.2, deck), foot = q(ca + off, lip, quayY + 0.05);
  spans.push({ id: `coupee-${id}`, kind: 'footbridge', half: 1.3, thick: 0.3, rails: true, points: [q(ca + off, lip, quayY), q(ca + off, edge + to * 0.2, deck - 0.05)] });
  way(`coupee-${id}`, `La coupée — ${name}`, 'stair', 'foot', [q(ca + off, road, quayY), foot, top], { half: 1.1 });
  return deck;
}
ship({ id: 'grand-pavois', name: 'Le Grand-Pavois', f: P, c: [295, 94], lie: 0, to: 1, long: 130, beam: 18, hull: 11.5, bed: BED, quayY: QUAY, wall: 110, road: 135, off: 5, castle: 28, district: 'les-darses', about: 'Paquebot-poste de la ligne des Îles. Il est entré pour une nuit, il y a quatre-vingt-cinq ans. C’est l’hôtel de la ville : on dort dans les cabines, on mange sur le pont.' });
ship({ id: 'celeste', name: 'La Céleste', f: P, c: [445, 53], lie: 0, to: -1, long: 110, beam: 16, hull: 11, bed: BED, quayY: QUAY, wall: 40, road: 0, off: -15, castle: 20, district: 'les-darses', about: 'Minéralier de la Compagnie. Ses cales sont la halle couverte : on y vend à l’ombre, et on y range le grain.' });
ship({ id: 'patient', name: 'Le Patient', f: P, c: [268, -97], lie: 0, to: -1, long: 95, beam: 14, hull: 11, bed: BED, quayY: QUAY, wall: -110, road: -150, off: 22, castle: 18, district: 'les-darses', about: 'Navire-hôpital. Il attendait la marée pour repartir. C’est resté le dispensaire, et la seule salle d’opération du canton.' });
ship({ id: 'entetee', name: 'L’Entêtée', f: P, c: [430, -50], lie: 0, to: 1, long: 32, beam: 9, hull: 10.5, bed: BED, quayY: QUAY, wall: -40, road: 0, off: 0, district: 'les-darses', about: 'Remorqueur. Elle a tiré tous les autres à leur place quand l’eau a baissé, et n’a plus eu assez de fond pour sortir.' });
// On the slip, never launched; in the graving dock, being cut up.
{ const at = P(607, 92); buildings.push({ id: 'promise', name: 'La Promise', kind: 'ship', x: at[0], z: at[1], w: 72, d: 15, h: 15, y: 44, turn: turn(V), state: 'sealed', why: 'Coque nue sur sa cale : ni pont ni échelle. Le chantier s’est arrêté le jour où l’eau a quitté la darse.', district: 'l-arsenal', about: 'Le navire que la Compagnie avait promis pour rattraper la mer. Jamais lancé.' }); }
{ const at = P(590, -58); buildings.push({ id: 'alcyon', name: 'L’Alcyon', kind: 'ship', x: at[0], z: at[1], w: 62, d: 14, h: 9, y: BED, turn: turn(neg(V)), door: P(560, -66, BED), state: 'works', district: 'l-arsenal', about: 'On le découpe depuis trente ans : toute la tôle du canton vient de lui. Il en reste la moitié.' }); }
way('fond-de-la-forme-1', 'Le fond de la forme n° 1', 'lane', 'foot', [P(500, -75), P(520, -66), P(556, -67.5)], { half: 2, end: true });

// ── The Arsenal: the station, the yard, the gantry over the slip, the ore trestle above the north quay ──
{ const at = P(692, -60); buildings.push({ id: 'gare-maritime', name: 'La Gare maritime', kind: 'station', x: at[0], z: at[1], w: 64, d: 16, h: 11, turn: turn(neg(U)), state: 'lived', district: 'l-arsenal', about: 'Le bout de la voie du Fer : billets pour les Îles au guichet de gauche, minerai au guichet de droite. On y vend des pièces.' }); }
for (const v of [-112, -148]) { const id = way(`voie-${-v}`, 'Une voie du Triage', 'lane', 'foot', [P(TRAVERSE, v), P(700, v - 4), P(840, v - 4)], { half: 1.8, end: true }); row(id, 1, 'l-arsenal', { from: 34, setback: 3, depth: 3, front: [11, 13], floors: [1, 1], kind: 'wagon', lived: 0, gaps: 0.35 }); row(id, -1, 'l-arsenal', { from: 34, setback: 3, depth: 3, front: [11, 13], floors: [1, 1], kind: 'wagon', lived: 0.08, gaps: 0.5 }); }
for (const v of [74, 110]) { const at = P(612, v); buildings.push({ id: `portique-${v}`, name: 'Le Portique', kind: 'crane', x: at[0], z: at[1], w: 5, d: 5, h: 46, turn: turn(U), state: 'sealed', why: 'Une jambe du portique : l’échelle de service est cadenassée à dix mètres.', district: 'l-arsenal' }); }
spans.push({ id: 'portique', name: 'Le Portique', kind: 'platform', half: 3, thick: 2.2, points: [P(612, 70, 97), P(612, 114, 97)] });
const TRESTLE = 62;
spans.push({ id: 'estacade', name: 'L’Estacade du Fer', kind: 'bridge', half: 2.5, thick: 0.8, piers: 22, rails: true, points: [P(210, 119, TRESTLE), P(690, 119, TRESTLE)] });
const LAND = towards([690, 119], [752, 50], 9);
spans.push({ id: 'estacade-rampe', kind: 'bridge', half: 2.5, thick: 0.8, piers: 22, rails: true, points: [P(690, 119, TRESTLE), P(LAND[0], LAND[1], QUAY)] });
spans.push({ id: 'estacade-escalier', kind: 'footbridge', half: 1.5, thick: 0.4, rails: true, points: [P(210, 119, TRESTLE), P(192, 119, QUAY)] });
way('estacade', 'L’Estacade du Fer', 'footbridge', 'foot', [P(210, 119, TRESTLE + 0.05), P(450, 119, TRESTLE + 0.05), P(690, 119, TRESTLE + 0.05)], { half: 2, about: 'Les wagons de minerai roulaient là-haut et se vidaient dans les cales. On s’y promène : tous les ponts des navires sont dessous.' });
way('estacade-rampe', 'Le plan incliné de l’Estacade', 'ramp', 'foot', [P(690, 119, TRESTLE + 0.05), P(LAND[0], LAND[1], QUAY + 0.05), P(752, 50)], { half: 2 });
way('estacade-escalier', 'L’escalier de l’Estacade', 'stair', 'foot', [P(210, 119, TRESTLE + 0.05), P(192, 119, QUAY + 0.05), P(188.5, 119), P(188.5, 135)], { half: 1.3 });
for (const [u, v] of [[240, 33], [340, 33], [520, 33], [250, -33], [360, -33], [480, -33], [300, -119], [420, -119]]) { const at = P(u, v); buildings.push({ id: `grue-${u}-${v}`, name: 'Une grue', kind: 'crane', x: at[0], z: at[1], w: 4.5, d: 4.5, h: 30, turn: turn(U), state: 'sealed', why: 'Grue à l’arrêt : la cabine est à vingt-cinq mètres, l’échelle de service cadenassée.', district: 'les-darses' }); }
{ const at = P(152, 19); buildings.push({ id: 'capitainerie', name: 'La Capitainerie', kind: 'hall', x: at[0], z: at[1], w: 26, d: 13, h: 13, turn: turn(neg(V)), state: 'lived', district: 'le-vieux-bassin', about: 'À la tête du Môle, entre les deux passes. On y tient encore le registre : aucun mouvement depuis quatre-vingt-cinq ans, signé chaque matin.' }); }
{ const at = R(-60, 160), to = [P(...CB)[0] - at[0], P(...CB)[1] - at[1]]; buildings.push({ id: 'criee', name: 'La Criée', kind: 'hall', x: at[0], z: at[1], w: 40, d: 16, h: 8, turn: turn(to), state: 'lived', district: 'le-vieux-bassin', about: 'La halle aux poissons. On y crie le sel, la tôle et les pièces de moteur.' }); }
{ const at = R(90, 160); buildings.push({ id: 'fontaine-de-la-racine', name: 'La Fontaine de la Racine', kind: 'fountain', x: at[0], z: at[1], w: 8, d: 8, h: 4, turn: turn(neg(V)), state: 'sealed', why: 'La bouche de la Racine de l’Ouest : à sec depuis la Coupure, grillée par la Compagnie.', district: 'le-vieux-bassin', about: 'L’eau douce de la ville arrivait ici, de La Corolle.' }); }

// ══ LES ÉCHELLES: the south slope, sixty metres at seventy per cent between the quays and the old town ══
const fork = rampe.atU(236);
way('grande-rampe', 'La Grande Rampe', 'road', 'car', rampe.points.map(flat).flatMap((p, k) => (k === 3 ? [P(fork.u, fork.v), p] : [p])), { half: 4.5, about: 'La rue du Rivage tourne au Belvédère et descend au port à flanc de coteau : huit pour cent sur six cents mètres, les darses dessous, le Goulet devant soi.' });
row('grande-rampe', -sideTo([P(...RAMPE[1]), P(...RAMPE[3])], VALLEY), 'les-echelles', { from: 130, setback: 6.5, depth: 9, front: [6, 9], floors: [2, 3], kind: 'house', lived: 0.45, dug: true });
// The rue des Voiliers leaves the Rampe, climbs to 86 m and keeps that height along the slope, where the land holds it.
const HIGH = 86, voiliers = [P(fork.u, fork.v, fork.y), ...climb([[234, fork.v - 9.5], [212, -262], [190, -270], [162, -278]], fork.y, HIGH).points, P(150, -278.2, HIGH), P(100, -279, HIGH), P(40, -272, HIGH), P(0, -277, HIGH), P(-40, -271, HIGH)];
pad('voiliers', 'terrace', 4.5, voiliers, { name: 'La rue des Voiliers', level: 'voiliers', ...LEDGE });
way('rue-des-voiliers', 'La rue des Voiliers', 'lane', 'foot', voiliers.map(flat), { half: 2, about: 'Une terrasse taillée à mi-pente : les voileries ouvraient sur le vide pour étendre la toile.' });
row('rue-des-voiliers', -sideTo([P(160, -278), P(-40, -271)], VALLEY), 'les-echelles', { from: 95, setback: 3, depth: 8, front: [5, 8], floors: [2, 3], kind: 'house', lived: 0.5, dug: true });
// Behind the houses of the quay, at the foot of the slope: the ropewalk, as long as a cable.
const corderie = way('rue-de-la-corderie', 'La rue de la Corderie', 'lane', 'foot', [P(40, -185), P(100, -185), P(150, -185), P(420, -185), P(520, -185), P(520, -150)], { half: 2.2 });
row(corderie, sideTo([P(40, -185), P(420, -185)], P(250, -400)), 'les-echelles', { from: 12, to: 370, setback: 3, depth: 8, front: [40, 60], floors: [1, 1], kind: 'ropewalk', lived: 0.2, gaps: 0.1 });
row(corderie, sideTo([P(40, -185), P(420, -185)], VALLEY), 'les-echelles', { from: 12, to: 470, setback: 3, depth: 7, front: [6, 9], floors: [1, 2], kind: 'workshop', lived: 0.5 });
/** A stair-street straight up the slope at `u`: quay, Rampe, rue des Voiliers (at `lane`), old town (at `top`). */
function echelle(id, name, u, lane, top) {
  const r = rampe.atU(u), crown = g(P(u, top));
  flight(`${id}-quai`, P(u, -199, QUAY), P(u, r.v + 8, r.y)); flight(`${id}-rampe`, P(u, r.v - 8, r.y), P(u, lane + 4.5, HIGH)); flight(`${id}-haut`, P(u, lane - 4.5, HIGH), P(u, top + 3.6, crown));
  way(id, name, 'stair', 'foot', [P(u, -150), P(u, -185), P(u, -199), P(u, r.v + 8), P(u, r.v), P(u, r.v - 8), P(u, lane + 4.5), P(u, lane), P(u, lane - 4.5), P(u, top + 3.6), P(u, top)], { half: 1.8 });
  return P(u, top);
}
const topGabiers = echelle('echelle-des-gabiers', 'L’échelle des Gabiers', 40, -272, -314), topCalfats = echelle('echelle-des-calfats', 'L’échelle des Calfats', 150, -278.2, -316);
// Where the slope is steepest, one flight cut across it: from the quay of the Arsenal to the bend of the Belvédère.
{ const d = rampe.atU(470), a = [420, -203], e = reach(a, d);
  flight('escalier-des-cordiers', P(a[0], a[1], QUAY), P(e[0], e[1], d.y), 2.4);
  way('escalier-des-cordiers', 'L’escalier des Cordiers', 'stair', 'foot', [P(420, -150), P(420, -185), P(a[0], a[1]), P(e[0], e[1]), P(d.u, d.v)], { half: 2, about: 'Deux cent cinquante marches en biais dans la paroi, d’une seule volée.' }); }
const topCharge = P(100, -320);
lifts.push({ id: 'monte-charge', name: 'Le Monte-Charge', kind: 'incline', who: 'foot', stops: [P(100, -156, QUAY).concat('Le quai du Midi'), P(100, -275.5, HIGH).concat('La rue des Voiliers'), up(topCharge, g(topCharge)).concat('La Haute')], about: 'Le funiculaire des marchandises : du quai à la vieille ville par-dessus la Corderie et la Rampe. Il marche à la manivelle.' });

// ══ LA HAUTE: the old town, on the corner of the south plateau between the ria and the sea cliff ══
const lantern = P(-104, -276), crest = g(lantern), BEND = P(...RAMPE[0]);
const haute = [P(495, -345), P(400, -345), P(360, -342), P(250, -345), P(150, -349), P(100, -347), P(40, -342), P(-60, -318), P(-92, -288), lantern];
street('grand-rue-haute', 'La Grand-Rue Haute', 'street', 'car', haute, { half: 3 });
for (const s of [1, -1]) row('grand-rue-haute', s, 'la-haute', { from: 40, to: 585, setback: 4.5, depth: 10, front: [6, 9], floors: [2, 4], kind: 'house', lived: 0.4 });
pad('sol-rue-du-rivage', 'terrace', 6, [...MIDI.map(([u, v]) => P(u, v)).map((p) => up(p, g(p))), up(towards(P(...MIDI[2]), BEND, 6.5), RAMPE_TOP)], { cut: 2.2, fill: 2.2 });
way('rue-du-rivage', 'La rue du Rivage', 'road', 'car', [...MIDI.map(([u, v]) => P(u, v)), BEND], { half: 4.5 });
pad('belvedere', 'plaza', 11, [P(RAMPE[0][0] + 10.5, RAMPE[0][1] + 11, RAMPE_TOP), P(RAMPE[0][0] + 11.5, RAMPE[0][1] + 11, RAMPE_TOP)], { name: 'Le Belvédère', ...LEDGE });
gates.push({ id: 'porte-du-midi', name: 'La porte du Midi', x: P(...MIDI[0])[0], z: P(...MIDI[0])[1], who: 'car', about: 'La rue du Rivage arrive par le plateau, le long de l’ancienne côte.' });
street('ruelle-des-gabiers', 'La ruelle des Gabiers', 'lane', 'foot', [topGabiers, haute[6]], { half: 2 });
street('ruelle-des-calfats', 'La ruelle des Calfats', 'lane', 'foot', [topCalfats, haute[4]], { half: 2 });
street('ruelle-du-monte-charge', 'La ruelle du Monte-Charge', 'lane', 'foot', [topCharge, haute[5]], { half: 2 });
const rempart = [P(-92, -288), P(-72, -330), P(-22, -380), P(28, -430), P(40, -441), P(88, -486), P(150, -489.4), P(160, -490), P(250, -459.4), P(260, -456), P(340, -402), P(400, -345)];
street('rue-du-rempart', 'La rue du Rempart', 'street', 'foot', rempart, { half: 2.5, about: 'Le tour de la vieille ville : d’abord le bord de la falaise, la mer de Sel cent mètres dessous, puis l’ancien mur du côté des terres.' });
row('rue-du-rempart', sideTo(rempart, P(150, -400)), 'la-haute', { from: 25, setback: 4, depth: 10, front: [7, 11], floors: [2, 3], kind: 'house', lived: 0.35 });
for (const [k, from, to] of [[1, haute[6], rempart[4]], [2, haute[4], rempart[6]], [3, haute[3], rempart[8]]]) { const id = street(`venelle-haute-${k}`, 'Une venelle de la Haute', 'lane', 'foot', [from, to], { half: 2 }); for (const s of [1, -1]) row(id, s, 'la-haute', { from: 16, setback: 3, depth: 9, front: [5, 8], floors: [2, 3], kind: 'house', lived: 0.45 }); }
pad('place-du-phare', 'plaza', 13, [P(-104.5, -276, crest), P(-103.5, -276, crest)], { name: 'La place du Phare', cut: 2.2, fill: 2.2 });
{ const at = P(-116, -278); buildings.push({ id: 'phare', name: 'Le Phare', kind: 'lighthouse', x: at[0], z: at[1], w: 7, d: 7, h: 34, turn: turn(U), state: 'lived', district: 'la-haute', about: 'Allumé chaque soir : on ne sait jamais. Du balcon, les quatre quais l’un sous l’autre, et le sel jusqu’au ciel.' }); }
{ const e = towards([-40, -271], [-104, -276], 13); flight('echelle-du-phare', P(-40, -271, HIGH), P(e[0], e[1], crest)); way('echelle-du-phare', 'L’échelle du Phare', 'stair', 'foot', [P(-40, -271), P(e[0], e[1]), lantern], { half: 1.8 }); }
// The stair of the Goulet, from the quay to the lantern; half-way, the landing where the pylon of the Transbordeur stands.
const LANDING = 62, topGoulet = W(-99, 185);
pad('palier-du-transbordeur', 'plaza', 7, [W(-100.5, 70, LANDING), W(-99.5, 70, LANDING)], { name: 'Le palier du Transbordeur', ...sheer });
flight('echelle-du-goulet-bas', W(-100, 41, QUAY), W(-100, 63, LANDING), 2.5); flight('echelle-du-goulet-haut', W(-100, 77, LANDING), up(topGoulet, crest), 2.5);
way('echelle-du-goulet', 'L’échelle du Goulet', 'stair', 'foot', [W(-100, AV), W(-100, 41), W(-100, 63), W(-100, 70), W(-100, 77), topGoulet, lantern], { half: 2 });

// ══ LES ARMATEURS: the face of the north wall, the edge of its plateau, the crest of the north head ══
const NT = up(P(...DESCENTE[DESCENTE.length - 1]), DESCENTE_TOP), SEM = W(-100, -100), TAB = Math.round(g(SEM));
way('descente-des-armateurs', 'La descente des Armateurs', 'road', 'car', descente.points.map(flat), { half: 4.5, about: 'La Corniche descend au port par la paroi du nord, au-dessus des mâts : sept cents mètres à huit pour cent.' });
street('route-de-la-corniche', 'La Corniche', 'road', 'car', [NT, ...CORNICHE.map(([u, v]) => P(u, v))], { half: 4.5 });
gates.push({ id: 'porte-de-la-corniche', name: 'La porte de la Corniche', x: P(...CORNICHE[1])[0], z: P(...CORNICHE[1])[1], who: 'car', about: 'La route des Balcons, par le plateau du nord.' });
const crete = [NT, P(-60, 326), P(-150, 318), P(-230, 290), P(-290, 225), P(-330, 150), P(-335, 60), P(-325, 0), up(P(-316, -25), TAB + 1.2), up(towards(P(-316, -25), SEM, 15.5), TAB), up(SEM, TAB)];
street('corniche-des-armateurs', 'La corniche des Armateurs', 'street', 'car', crete, { half: 3, end: true });
for (const s of [1, -1]) row('corniche-des-armateurs', s, 'les-armateurs', { from: 30, to: 640, setback: 9, depth: 14, front: [16, 24], floors: [2, 3], kind: 'villa', lived: 0.12, gaps: 0.3 });
const belvedere = [NT, P(60, 318), P(150, 296), P(240, 288), P(330, 282), P(340, 262)];
street('chemin-du-belvedere', 'Le chemin du Belvédère', 'street', 'car', belvedere, { half: 3, end: true });
row('chemin-du-belvedere', sideTo(belvedere, VALLEY), 'les-armateurs', { from: 30, to: 330, setback: 9, depth: 14, front: [16, 24], floors: [2, 3], kind: 'villa', lived: 0.15, gaps: 0.3 });
pad('place-du-semaphore', 'plaza', 15, [W(-100.5, -100, TAB), W(-99.5, -100, TAB)], { name: 'La place du Sémaphore', cut: 2.2, fill: 2.2 });
// The wall is too steep for a straight stair: one flight across it, from the north quay to the road of the descent.
{ const d = descente.atU(180), e = reach([250, 183], d);
  flight('echelle-des-armateurs', P(250, 183, QUAY), P(e[0], e[1], d.y), 2.4);
  way('echelle-des-armateurs', 'L’échelle des Armateurs', 'stair', 'foot', [P(250, 135), P(250, 183), P(e[0], e[1]), P(d.u, d.v)], { half: 2 }); }
{ const at = W(-90, -100); buildings.push({ id: 'semaphore', name: 'Le Sémaphore', kind: 'works', x: at[0], z: at[1], w: 8, d: 7, h: 9, turn: turn(neg(WD)), state: 'lived', district: 'les-armateurs', about: 'Le poste de guet au bout de la crête. Un homme y note les voiles depuis quarante ans ; il n’en a noté aucune.' }); }
// ── The Transbordeur: level from the square of the Sémaphore to the top of its pylon; a catwalk goes on, level still, to the lantern ──
spans.push({ id: 'transbordeur', name: 'Le Transbordeur', kind: 'bridge', half: 3, thick: 2.4, rails: true, points: [W(-100, 71, TAB), W(-100, -86, TAB)] });
way('transbordeur', 'Le tablier du Transbordeur', 'footbridge', 'foot', [W(-100, 71, TAB + 0.05), W(-100, -8, TAB + 0.05), W(-100, -86, TAB + 0.05), SEM], { half: 2.5, about: 'Soixante-dix mètres au-dessus du lit du Goulet. La nacelle portait les charrettes d’une tête à l’autre pendant que les navires passaient dessous.' });
spans.push({ id: 'passerelle-du-phare', name: 'La passerelle du Phare', kind: 'footbridge', half: 1.8, thick: 0.5, piers: 18, rails: true, points: [W(-100, 71, TAB), W(-108, 190, crest)] });
way('passerelle-du-phare', 'La passerelle du Phare', 'footbridge', 'foot', [W(-100, 71, TAB + 0.05), W(-108, 190, crest + 0.05), lantern], { half: 1.6, about: 'Du pylône à la lanterne sur des chevalets, à plat : avec le Tablier, le chemin des crêtes d’une ville haute à l’autre.' });
{ const at = W(-109, 79); buildings.push({ id: 'pylone-du-midi', name: 'Le pylône du Midi', kind: 'crane', x: at[0], z: at[1], w: 7, d: 7, h: TAB - LANDING + 9, y: LANDING, turn: turn(SD), state: 'sealed', why: 'Le pylône lui-même : on monte par l’ascenseur, pas par la charpente.', district: 'le-vieux-bassin' }); }
lifts.push({ id: 'ascenseur-du-transbordeur', name: 'L’ascenseur du Transbordeur', kind: 'lift', who: 'foot', stops: [W(-100, 69, LANDING).concat('L’échelle du Goulet'), W(-100, 69, TAB + 0.05).concat('Le Tablier')], about: 'La cage du pylône du Midi : cinquante mètres, à contrepoids.' });
spans.push({ id: 'nacelle', name: 'La Nacelle', kind: 'platform', half: 4, thick: 0.5, rails: true, points: [W(-100, -14, TAB - 24), W(-100, -2, TAB - 24)] });
way('cable-de-la-nacelle', 'Les câbles de la Nacelle', 'grapple', 'pete', [W(-100, -8, TAB + 0.05), W(-100.5, -8, TAB - 23.95)], { half: 1, end: true, about: 'La nacelle est restée pendue au milieu. On n’y descend qu’au grappin.' });

// ══ LES QUAIS PERDUS: outside the Goulet, the three quays the town built behind the sea ══
const avenue = [R(224.2), W(-150, AV), W(-100, AV), W(-30, AV), W(28, AV), W(40, AV), W(150, AV), W(180, AV), W(282, AV), W(292, AV), W(410, AV), W(430, AV), W(632, AV), W(642, AV), W(760, AV), W(780, AV), W(978, AV), W(1045, AV)];
way('grand-rue-des-quais', 'La Grand-Rue des Quais', 'road', 'car', avenue, { half: 4.5, about: 'Du Goulet à la dernière cale, tout droit : trois descentes de dix mètres, et le sel au bout.' });
gates.push({ id: 'porte-du-sel', name: 'La porte du Sel', x: W(1045, AV)[0], z: W(1045, AV)[1], who: 'car', about: 'La dernière cale : le sol devient blanc, la Traversée du Sel commence.' });
const rivageNord = [W(28, -420), W(28, -330), W(28, -180), W(28, -30)], rivageSud = [W(28, 24), W(28, AV), W(28, 120), W(28, 330), W(28, 400), W(28, 420)];
way('rivage-nord', 'La promenade des Cabines', 'road', 'car', rivageNord, { half: 3.5, end: true });
way('rivage-sud', 'Le Front de Mer', 'road', 'car', rivageSud, { half: 3.5, end: true });
spans.push({ id: 'pont-de-la-barre', name: 'Le pont de la Barre', kind: 'bridge', half: 4, thick: 1, rails: true, drive: true, points: [W(28, -30, 48), W(28, 24, 48)] });
way('pont-de-la-barre', 'Le pont de la Barre', 'bridge', 'car', [W(28, -30, 48.05), W(28, 24, 48.05)], { half: 3.5 });
row('rivage-nord', sideTo(rivageNord, W(-200, -200)), 'les-quais-perdus', { to: 370, setback: 5.5, depth: 3.2, front: [2.6, 3.2], floors: [1, 1], kind: 'cabin', lived: 0.05, gaps: 0.2 });
row('rivage-sud', sideTo(rivageSud, W(-200, 200)), 'les-quais-perdus', { from: 40, to: 330, setback: 6, depth: 10, front: [8, 14], floors: [2, 4], kind: 'house', lived: 0.2 });
// The quay Second: a back street, the street of the quay, warehouses between; the Îlot at its north end, the Digue at its south end.
const second = [W(282, -250), W(282, -180), W(282, -105), W(282, AV), W(282, 155), W(282, 200), W(282, 295)], entrepots = [W(180, -250), W(180, AV), W(180, 295)];
way('quai-second', 'Le quai Second', 'road', 'car', second, { half: 3.5 });
way('rue-des-entrepots', 'La rue des Entrepôts', 'street', 'car', entrepots, { half: 3.5 });
way('rue-du-feu-rouge', 'La rue du Feu-Rouge', 'street', 'car', [W(180, -250), W(250, -250), W(282, -250)], { half: 3 });
way('rue-de-la-digue', 'La rue de la Digue', 'street', 'car', [W(180, 295), W(225, 295), W(282, 295)], { half: 3 });
row('quai-second', sideTo(second, W(0, 0)), 'les-quais-perdus', { setback: 9, depth: 30, front: [30, 48], floors: [2, 3], kind: 'warehouse', lived: 0.06, gaps: 0.2 });
row('rue-des-entrepots', sideTo(entrepots, W(600, 0)), 'les-quais-perdus', { setback: 6, depth: 22, front: [20, 30], floors: [1, 2], kind: 'warehouse', lived: 0.1, gaps: 0.2 });
row('rue-des-entrepots', sideTo(entrepots, W(0, 0)), 'les-quais-perdus', { setback: 6, depth: 9, front: [7, 10], floors: [2, 3], kind: 'house', lived: 0.15 });
flight('ilot', W(250, -300, SECOND), W(250, -330, 56));
way('escalier-de-l-ilot', 'L’escalier de l’Îlot', 'stair', 'foot', [W(250, -250), W(250, -300), W(250, -330), W(250, -352)], { half: 1.8, end: true });
{ const at = W(250, -361); buildings.push({ id: 'feu-rouge', name: 'Le Feu Rouge', kind: 'lighthouse', x: at[0], z: at[1], w: 5, d: 5, h: 11, turn: turn(SD), state: 'empty', district: 'les-quais-perdus', about: 'Le feu de bâbord de la rade, sur ce qui était une île. La chapelle des Péris-en-Mer est dessous : on y a ajouté les noms des péris en sel.' }); }
way('la-digue', 'La Digue', 'lane', 'foot', [W(28, 400), W(54, 400), W(80, 400), W(225, 400), W(330, 400), W(408, 339)], { half: 2.5, end: true, about: 'Le brise-lames de la rade, douze mètres au-dessus du quai Second. On va au bout voir le soir tomber sur rien.' });
{ const at = W(417, 332); buildings.push({ id: 'feu-vert', name: 'Le Feu Vert', kind: 'lighthouse', x: at[0], z: at[1], w: 4.5, d: 4.5, h: 9, turn: turn(neg(WD)), state: 'empty', district: 'les-quais-perdus', about: 'Le feu de tribord, au musoir de la Digue.' }); }
flight('digue', W(225, 396, QUAY), W(225, 381, SECOND + 0.5));
way('escalier-de-la-digue', 'L’escalier de la Digue', 'stair', 'foot', [W(225, 295), W(225, 381), W(225, 396), W(225, 400)], { half: 1.8 });
// Under the wall of the quay Second: the bed of the second sea, its ships, the boats nobody came back for.
for (const s of [-180, 200]) { flight(`seconde-${s}`, W(294, s, SECOND), W(309, s, THIRD)); way(`echelle-seconde-${s}`, 'Une échelle du quai Second', 'stair', 'foot', [W(282, s), W(294, s), W(309, s), W(338, s)], { half: 1.8 }); }
const pied2n = [W(338, -240), W(338, -180), W(338, -20), W(430, -20), W(430, AV)], pied2s = [W(430, AV), W(430, 82), W(338, 82), W(338, 200), W(338, 262)];
way('pied-du-quai-second-nord', 'Le pied du quai Second', 'lane', 'car', pied2n, { half: 3, end: true });
way('pied-du-quai-second-sud', 'Le cimetière des Canots', 'lane', 'car', pied2s, { half: 3, end: true });
row('pied-du-quai-second-sud', sideTo([W(338, 82), W(338, 262)], W(600, 170)), 'les-quais-perdus', { from: 190, setback: 5, depth: 5, front: [10, 15], floors: [1, 1], kind: 'boat', lived: 0.05, gaps: 0.25 });
ship({ id: 'retardataire', name: 'Le Retardataire', f: W, c: [313, -112], lie: 1, to: -1, long: 120, beam: 17, hull: 13, bed: THIRD, quayY: SECOND, wall: 300, road: 282, off: 7, castle: 24, district: 'les-quais-perdus', state: 'empty', about: 'Arrivé avec deux jours de retard sur la dernière grande marée du quai Second. Sa cargaison de tuiles est toujours à bord.' });
ship({ id: 'fidele', name: 'La Fidèle', f: W, c: [311, 155], lie: 1, to: -1, long: 80, beam: 14, hull: 12.5, bed: THIRD, quayY: SECOND, wall: 300, road: 282, off: 0, castle: 16, district: 'les-quais-perdus', about: 'Le bac des Îles. L’horaire est encore affiché à la coupée ; une famille de sauniers y habite.' });
// The quay Troisième, shorter; the Colosse under it, too deep to follow the sea any further.
const third = [W(632, -170), W(632, -70), W(632, AV), W(632, 150), W(632, 200)];
way('quai-troisieme', 'Le quai Troisième', 'road', 'car', third, { half: 3.5, end: true });
row('quai-troisieme', sideTo(third, W(0, 0)), 'les-quais-perdus', { setback: 9, depth: 22, front: [24, 36], floors: [1, 2], kind: 'warehouse', lived: 0.03, gaps: 0.4 });
for (const s of [150]) { flight(`troisieme-${s}`, W(644, s, THIRD), W(659, s, LAST)); way(`echelle-troisieme-${s}`, 'Une échelle du quai Troisième', 'stair', 'foot', [W(632, s), W(644, s), W(659, s), W(704, s)], { half: 1.8 }); }
const pied3n = [W(704, -190), W(704, -42), W(704, -20), W(780, -20), W(780, AV)], pied3s = [W(780, AV), W(780, 82), W(704, 82), W(704, 150), W(704, 195)];
way('pied-du-quai-troisieme-nord', 'Le pied du quai Troisième', 'lane', 'car', pied3n, { half: 3, end: true });
way('pied-du-quai-troisieme-sud', 'La plaine des Ancres', 'lane', 'car', pied3s, { half: 3, end: true });
const colosse = ship({ id: 'colosse', name: 'Le Colosse', f: W, c: [676, -100], lie: 1, to: -1, long: 170, beam: 24, hull: 18, bed: LAST, quayY: THIRD, wall: 650, road: 632, off: 30, castle: 26, district: 'les-quais-perdus', about: 'Le plus grand navire qu’on ait vu ici : il tirait trop d’eau pour suivre la mer plus bas. Six ponts habités, un village debout dans une coque ; on y entre par le quai ou par l’échelle de poupe.' });
spans.push({ id: 'echelle-de-poupe', kind: 'footbridge', half: 1.3, thick: 0.3, rails: true, points: [W(690.4, -15, LAST), W(690.4, -42, colosse - 0.05)] });
spans.push({ id: 'palier-de-poupe', kind: 'platform', half: 1.6, thick: 0.3, rails: false, points: [W(686.5, -43.5, colosse - 0.05), W(691.8, -43.5, colosse - 0.05)] });
way('echelle-de-poupe', 'L’échelle de poupe du Colosse', 'stair', 'foot', [W(704, -10), W(690.4, -10), W(690.4, -15, LAST + 0.05), W(690.4, -42, colosse), W(686, -43, colosse)], { half: 1.1 });
// The quay Dernier: one row of sheds never roofed, the last ship in the last berth.
const last = [W(978, -90), W(978, -50), W(978, AV), W(978, 140)];
way('quai-dernier', 'Le quai Dernier', 'road', 'car', last, { half: 3.5, end: true });
row('quai-dernier', sideTo(last, W(0, 0)), 'les-quais-perdus', { setback: 9, depth: 18, front: [30, 40], floors: [1, 1], kind: 'warehouse', gaps: 0.4, state: 'ruin', why: 'Jamais couverts : la mer est partie avant le toit.' });
ship({ id: 'derniere', name: 'La Dernière', f: W, c: [1012, -50], lie: 1, to: -1, long: 50, beam: 9, hull: 7, bed: 13.5, quayY: LAST, wall: 1002, road: 978, off: 0, district: 'les-quais-perdus', about: 'Le dernier bateau à avoir flotté à Port-à-Sec. Anselme, son patron, a attendu la marée onze ans à bord. Sa fille tient la buvette du pont.' });
for (const [w, s, id] of [[294, -60, 'a'], [294, 110, 'b'], [644, -150, 'c'], [644, 100, 'd'], [992, 80, 'e']]) { const at = W(w, s); buildings.push({ id: `grue-${id}`, name: 'Une grue', kind: 'crane', x: at[0], z: at[1], w: 4.5, d: 4.5, h: 28, turn: turn(WD), state: 'sealed', why: 'Grue à l’arrêt : l’échelle de service est cadenassée.', district: 'les-quais-perdus' }); }
{ const at = W(10, 150); buildings.push({ id: 'hotel-des-bains', name: 'L’Hôtel des Bains', kind: 'inn', x: at[0], z: at[1], w: 34, d: 15, h: 15, turn: turn(WD), state: 'lived', district: 'les-quais-perdus', about: 'Le grand hôtel du Front de Mer. Les chambres donnent sur le sel ; on y loge les caravaniers de la Traversée.' }); }

sights.push(
  { id: 'vieux-bassin', name: 'Le Vieux Bassin', kind: 'water', x: P(-30, 20)[0], z: P(-30, 20)[1], y: BED, about: 'Le premier port, dans la ria : huit mètres sous les quais, les barques couchées, le marché dessous.' },
  { id: 'goulet', name: 'Le Goulet', kind: 'landmark', x: W(-100, 0)[0], z: W(-100, 0)[1], y: BED, about: 'La passe taillée dans la crête, quarante-quatre mètres de large entre deux têtes de cent dix mètres. Tout le port tenait derrière cette porte.' },
  { id: 'tablier', name: 'Le Tablier', kind: 'view', x: W(-100, -8)[0], z: W(-100, -8)[1], y: TAB, about: 'D’un côté la ria et ses navires posés, de l’autre les quatre quais en escalier et le sel jusqu’à l’horizon.' },
  { id: 'nacelle', name: 'La Nacelle', kind: 'secret', x: W(-100, -8)[0], z: W(-100, -8)[1], y: TAB - 24, about: 'Pendue au milieu du Goulet depuis le dernier passage. Personne n’y est allé depuis.' },
  { id: 'belvedere', name: 'Le virage du Belvédère', kind: 'view', x: BEND[0], z: BEND[1], y: RAMPE_TOP, about: 'La route du plateau tourne au bord du vide : le port entier d’un coup, les ponts des navires, le Goulet et la lumière du sel derrière.' },
  { id: 'promise', name: 'La Promise', kind: 'sealed', x: P(607, 92)[0], z: P(607, 92)[1], about: 'Sur sa cale, sous le Portique : la coque que la Compagnie avait promise pour rattraper la mer.' },
  { id: 'formes', name: 'Les Formes', kind: 'works', x: P(575, -75)[0], z: P(575, -75)[1], y: BED, about: 'Les deux formes de radoub. Dans la première on découpe l’Alcyon ; la seconde sert d’arène les soirs de marché.' },
  { id: 'flaque', name: 'La Flaque', kind: 'water', x: P(480, -90)[0], z: P(480, -90)[1], y: BED, about: 'Ce que la Grande Rigole apporte encore, au fond de la darse du Midi. On y mène boire les bêtes.' },
  { id: 'triage', name: 'Le Triage', kind: 'landmark', x: P(760, -130)[0], z: P(760, -130)[1], about: 'Le bout de la voie du Fer : des rames de minerai qui n’ont jamais été vidées.' },
  { id: 'colosse', name: 'Le Colosse', kind: 'landmark', x: W(676, -100)[0], z: W(676, -100)[1], y: colosse, about: 'Un village debout dans une coque, au pied du quai Troisième.' },
  { id: 'derniere', name: 'La Dernière', kind: 'landmark', x: W(1012, -50)[0], z: W(1012, -50)[1], about: 'Le dernier bateau, dans la dernière souille, au bout du dernier quai.' },
  { id: 'ilot', name: 'L’Îlot', kind: 'view', x: W(250, -350)[0], z: W(250, -350)[1], y: 56, about: 'C’était une île à l’entrée de la rade ; le quai Second l’a rattrapée. On y monte par quatre-vingts marches.' },
  { id: 'musoir', name: 'Le musoir de la Digue', kind: 'view', x: W(408, 339)[0], z: W(408, 339)[1], y: QUAY, about: 'Le bout du brise-lames : vingt-deux mètres au-dessus du fond.' },
  { id: 'cabines', name: 'Les Cabines', kind: 'landmark', x: W(28, -250)[0], z: W(28, -250)[1], about: 'Trois cents cabines de bain en rang sous la falaise, face à une plage qui descend maintenant jusqu’au quai Second.' },
  { id: 'chenal-de-poursuite', name: 'Le départ du chenal de Poursuite', kind: 'works', x: W(1015, 0)[0], z: W(1015, 0)[1], about: 'Au pied du quai Dernier, dans l’axe du Goulet : le fossé dragué douze kilomètres plus loin pour rattraper la mer.' },
);

const ring = (r, a0 = 0, a1 = 360, step = 20) => { const out = []; for (let a = a0; a <= a1 + 0.01; a += step) out.push(R(a, r)); return out; };
const districts = [
  { id: 'le-vieux-bassin', name: 'Le Vieux Bassin', points: [...ring(215, -100, 190), W(-110, 60), W(-60, 60), W(-60, 24), W(-200, 24)], role: 'Le premier port, dans la ria : le bassin à sec, ses quais, le Goulet.', story: 'Un abri de pêcheurs derrière une passe, il y a plus de trois siècles. Les quais de pierre ont deux cents ans, comme l’aqueduc. C’est le premier bassin à s’être vidé, il y a quatre-vingt-dix ans : le Goulet était son seuil.', shape: 'Un rond de deux cent cinquante mètres, huit mètres sous ses quais ; une route en fait le tour, deux ponts tournants et une passerelle la ferment.', density: 'Dense sur le quai, deux à quatre étages ; le fond est un marché.', people: 'Pêcheurs devenus sauniers, marchands du fond, lamaneurs sans navires.', built: 'Pierre du pays, quais de granit, barques retournées.', works: 'La fontaine de la Racine de l’Ouest, à sec ; la Capitainerie ; la Criée.', access: 'En voiture par les quais et la cale du Bassin, à pied par trois escaliers de quai ; on sort par le Chenal.', finds: 'Le fond du Bassin, le lit du Goulet, la Nacelle pendue au-dessus.', soul: 'Tout le monde vit au bord d’un trou et regarde dedans.' },
  { id: 'les-darses', name: 'Les Darses', points: [P(150, -205), P(150, 160), P(560, 160), P(560, -205)], role: 'Les deux bassins du commerce, le Môle entre eux, les navires habités.', story: 'Creusées par la Compagnie avec les aqueducs : le fer des mines et les greffes de La Corolle partaient d’ici. Les navires présents le jour où le seuil a séché y sont restés ; on s’y est installé.', shape: 'Deux rectangles de trois cent soixante-dix mètres sur soixante-dix, un môle de quatre-vingts mètres entre eux, trois rues parallèles.', density: 'Entrepôts de vingt mètres de fond ; les coques font office d’immeubles.', people: 'Dockers, hôteliers du Grand-Pavois, soignants du Patient, marchands des cales.', built: 'Brique et fonte, tôle rivetée.', works: 'Les grues du Môle, l’Estacade du Fer, les deux ponts tournants.', access: 'Trois rues de quai en voiture ; le fond en voiture par la cale des Rouliers et par les passes ; chaque navire par sa coupée.', finds: 'Les ponts des navires vus de l’Estacade, le marché sous les coques.', soul: 'Des navires à quai dans un port sans eau : rien n’a bougé, tout a changé d’usage.' },
  { id: 'l-arsenal', name: 'L’Arsenal', points: [P(560, -205), P(560, 160), P(860, 150), P(860, -230)], role: 'Le bout de la vallée : les formes, la cale, le Triage, la Gare maritime, la porte de la Rigole.', story: 'Là où la voie du Fer rejoint l’eau. On y construisait et on y réparait ; la Promise est restée sur sa cale.', shape: 'Une cale et son portique au nord, deux formes au milieu, l’éventail des voies au sud, la Traverse devant.', density: 'Clairsemée : halles, wagons, ferraille.', people: 'Découpeurs de tôle, cheminots, routiers de passage.', built: 'Fer, brique, bois de cale.', works: 'Le Portique, le plan incliné de l’Estacade, la Gare maritime.', access: 'La Grande Route par la porte de la Rigole ; la Corniche et la rue du Môle par la Traverse.', finds: 'La Promise, l’Alcyon à moitié découpé, les rames de minerai jamais vidées.', soul: 'Un chantier arrêté en plein geste.' },
  { id: 'les-echelles', name: 'Les Échelles', points: [P(-110, -172), P(545, -172), P(545, -262), P(300, -272), P(200, -298), P(-60, -298), P(-125, -262)], role: 'La pente entre les quais et la vieille ville : la Corderie à son pied, la Grande Rampe à flanc, la rue des Voiliers à mi-hauteur, les escaliers.', story: 'Le versant des gens de mer : cordiers, voiliers, calfats, chacun à l’étage de son atelier. La Corderie a trois cent soixante mètres parce qu’un câble en demande autant.', shape: 'Soixante mètres de haut à soixante-dix pour cent. Une rampe en biais de six cents mètres, une terrasse à 86 m, deux échelles droites, un escalier en biais d’une seule volée, un funiculaire.', density: 'Une épaisseur de maisons adossées à la roche.', people: 'Artisans du gréement devenus bourreliers, bâchiers, selliers de camions.', built: 'Façades de pierre, fond creusé.', works: 'Le Monte-Charge, les murs de soutènement.', access: 'En voiture par la Rampe ; à pied par les Gabiers, les Calfats, l’escalier des Cordiers et l’échelle du Phare ; le Monte-Charge pour les charges.', finds: 'Le port vu de chaque palier ; la Corderie, la plus longue pièce de la ville.', soul: 'On monte chez soi ; on voit tout le monde monter.' },
  { id: 'la-haute', name: 'La Haute', points: [P(-125, -262), P(-60, -298), P(200, -298), P(300, -272), P(545, -262), P(545, -330), P(430, -335), P(350, -425), P(170, -510), P(80, -505), P(-115, -315)], role: 'La vieille ville, sur le coin du plateau du Midi entre la ria et la falaise de mer.', story: 'Plus vieille que le port : on habitait en haut, à l’abri, et l’on descendait travailler. Le Phare est du temps des aqueducs.', shape: 'Un triangle de cinq cents mètres : une grand-rue le long du bord, la rue du Rempart sur la falaise puis sur l’ancien mur, trois venelles entre les deux.', density: 'Très dense, deux à quatre étages.', people: 'Les vieilles familles, les gardiens du Phare, ceux qui ne sont jamais descendus.', built: 'Pierre claire, toits plats, citernes.', works: 'Le Phare, le haut du Monte-Charge.', access: 'En voiture par la rue du Rivage ; à pied par trois échelles, l’escalier des Cordiers, le Monte-Charge, et à plat depuis le Tablier par la passerelle du Phare.', finds: 'Le tour du Rempart : cent mètres de vide, les quatre quais en escalier, le sel.', soul: 'La ville qui a vu partir la mer et qui regarde encore.' },
  { id: 'les-armateurs', name: 'Les Armateurs', points: [P(-360, -70), P(-440, 110), P(-300, 250), P(-180, 350), P(60, 345), P(350, 300), P(350, 250), P(150, 250), P(60, 280), P(-60, 290), P(-150, 272), P(-240, 215), P(-280, 120), P(-285, -60)], role: 'Le bord du plateau du nord : les villas, le Sémaphore, la descente en corniche.', story: 'Bâti par ceux que le port a enrichis, au soleil, au-dessus de leurs navires. Presque tous partis avec la mer.', shape: 'Une rue derrière les jardins du bord, du Belvédère à la crête du Sémaphore ; la route de la Corniche descend dans la paroi, dessous.', density: 'Lâche : villas sur de grands terrains.', people: 'Quelques héritiers, le guetteur du Sémaphore, des squatteurs soigneux.', built: 'Pierre de taille, vérandas, jardins secs.', works: 'Le Sémaphore, le Transbordeur.', access: 'En voiture par la Corniche et sa descente ; à pied par l’échelle des Armateurs, et à plat depuis la Haute par la passerelle du Phare et le Tablier.', finds: 'Le Tablier, la Nacelle, les villas fermées.', soul: 'Les plus belles vues de la ville sur ce qui les a ruinés.' },
  { id: 'les-quais-perdus', name: 'Les Quais Perdus', points: [W(0, -440), W(1060, -230), W(1060, 180), W(440, 425), W(0, 440)], role: 'Dehors : le Rivage, puis les trois quais bâtis derrière la mer, chacun dix mètres sous le précédent.', story: 'La mer a reculé il y a quatre-vingt-dix ans. On a bâti le quai Second sur son fond, puis le Troisième, puis le Dernier, chaque fois plus court ; puis on a dragué le chenal de Poursuite. Elle a été plus vite.', shape: 'Trois marches de dix mètres sur un kilomètre, une avenue droite qui les descend, une digue, un îlot.', density: 'De moins en moins : entrepôts pleins, puis vides, puis jamais couverts.', people: 'Sauniers, caravaniers de la Traversée, les gens du Colosse.', built: 'Béton de plus en plus pauvre à mesure qu’on descend.', works: 'La Digue, les deux feux, les grues du quai Second.', access: 'En voiture par la Grand-Rue et ses trois descentes, ou par le Chenal ; à pied par les échelles de quai et par le pont du Colosse.', finds: 'Le Retardataire et ses tuiles, le Colosse, la Dernière, l’Îlot, le musoir.', soul: 'Une ville qui a couru après la mer et qui s’est arrêtée, essoufflée, trois fois.' },
];
const levels = [{ id: 'quai-dernier', name: 'Le quai Dernier', y: LAST }, { id: 'quai-troisieme', name: 'Le quai Troisième', y: THIRD }, { id: 'quai-second', name: 'Le quai Second', y: SECOND }, { id: 'fonds', name: 'Les fonds', y: BED }, { id: 'quais', name: 'Les quais', y: QUAY }, { id: 'voiliers', name: 'Les Voiliers', y: HIGH }, { id: 'hauts', name: 'La Haute, les Armateurs et le Tablier', y: 109 }];

const plan = { version: 1, id: 'port', name: 'Port-à-Sec', about: 'Le port que la mer a quitté : une ria fermée par un goulet, des navires posés dans leurs darses, et trois quais bâtis derrière elle, l’un sous l’autre.', x: -8975, z: -1600, radius: 1150, seed: 4711, frame: { origin: B, along: U.map((n) => Math.round(n * 1e5) / 1e5), across: V.map((n) => Math.round(n * 1e5) / 1e5) }, levels, districts, pads, ways, spans, lifts, rows, buildings, gates, sights };
writeFileSync(OUT, writeCity(plan));
console.log(`${OUT} : ${pads.length} sols, ${ways.length} chemins, ${spans.length} ouvrages, ${lifts.length} machines, ${rows.length} rangées, ${buildings.length} bâtiments placés · tablier à ${TAB} m, crête du Phare à ${crest} m`);
