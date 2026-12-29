// LES BALCONS, as a plan: the town written from a few numbers, in the frame of its canyon, then kept as a sheet one corrects by hand.
//   node tools/v19/draft-balcons.mjs [--force]      → public/world/cities/balcons.json
// u: metres downstream along the Grande Rigole from the Grand Pont; v: metres across, towards the north bank (the Matin side).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { bundle } from '../realm-bundle.mjs';

const { World, parseWorld, writeCity } = await import(await bundle('src/world/index.ts'));
const OUT = 'public/world/cities/balcons.json';
if (existsSync(OUT) && JSON.parse(readFileSync(OUT, 'utf8')).edited && !process.argv.includes('--force')) { console.log(`${OUT} a été corrigé à la main : --force pour le réécrire`); process.exit(0); }
const world = new World(parseWorld(readFileSync('public/world/la-grande-rigole.json', 'utf8')));

const O = [3200, -9450], A = [-0.9149, 0.4037], N = [-0.4037, -0.9149];
const r1 = (n) => Math.round(n * 10) / 10;
const P = (u, v, y) => { const p = [r1(O[0] + u * A[0] + v * N[0]), r1(O[1] + u * A[1] + v * N[1])]; if (y !== undefined) p.push(r1(y)); return p; };
/** The land before the town. */
const g = (u, v) => world.height(...P(u, v));
const floor = (u) => 216 - (u > 0 ? 0.0091 : 0.0113) * u;
const bridge = world.roads.find((road) => road.spec.id === 'le-grand-pont'), deck = r1(bridge.line.reduce((best, p) => (Math.hypot(p[0] - O[0], p[1] - O[1]) < Math.hypot(best[0] - O[0], best[1] - O[1]) ? p : best))[2]);
const facing = (f) => Math.round(Math.atan2(f[0], f[1]) * 1000) / 1000, TO = { down: facing(A), up: facing([-A[0], -A[1]]), matin: facing(N), soir: facing([-N[0], -N[1]]) };
const range = (from, to, step) => { const out = []; for (let x = from; step > 0 ? x < to - 1 : x > to + 1; x += step) out.push(x); out.push(to); return out; };

const pads = [], ways = [], spans = [], lifts = [], rows = [], buildings = [], gates = [], sights = [];
/** The side of a line of points a place lies on: the void of a terrace is towards the bed. */
const sideOf = (points, target) => { const [ax, az] = points[0], [bx, bz] = points[1]; return (bx - ax) * (target[1] - az) - (bz - az) * (target[0] - ax) < 0 ? -1 : 1; };
const bed = (points) => sideOf(points, P(points === undefined ? 0 : ((points[0][0] - O[0]) * A[0] + (points[0][1] - O[1]) * A[1]), 0));
const way = (id, name, kind, who, points, more = {}) => { ways.push({ id, name, kind, who, points, ...more }); return id; };

// ── The bottom: the dry bed, flat from wall to wall, and the road that follows it ──
pads.push({ id: 'fond', name: 'Le lit de la Grande Rigole', kind: 'floor', half: 68, cut: 8, fill: 3, points: range(-780, 960, 60).map((u) => P(u, 0, floor(u))) });

// ── The Matin bank: eight streets one above the other, cut in the rock like the steps of a theatre ──
const bow = (u) => -10 * ((u - 355) / 300) ** 2;
const M = [
  { id: 'm1', name: 'Le quai des Basses', y: 234, from: 60, to: 660, who: 'car' }, { id: 'm2', name: 'La rue des Tanneurs', y: 252, from: 60, to: 650 }, { id: 'm3', name: 'La rue des Lavoirs', y: 271, from: 70, to: 640 },
  { id: 'm4', name: 'La rue du Milieu', y: 289, from: 56, to: 630 }, { id: 'm5', name: 'La rue des Fontainiers', y: 308, from: 90, to: 610 }, { id: 'm6', name: 'La rue des Orangers', y: 326, from: 110, to: 590 },
  { id: 'm7', name: 'La rue du Grand-Air', y: 345, from: 130, to: 570 }, { id: 'm8', name: 'La rue Haute-Vue', y: 363, from: 150, to: 550 },
].map((t, k) => ({ ...t, v: (u) => 96 + 24 * k + bow(u), half: 8, street: 3.5, side: 1 }));
// ── The Soir bank: four ledges in the shade, fronts of houses dug in the cliff ──
const S = [
  { id: 's1', name: 'Le quai des Creux', y: 234, from: 56, to: 600, who: 'car' }, { id: 's2', name: 'La rue de l’Ombre', y: 256, from: 56, to: 650 }, { id: 's3', name: 'La rue des Lampes', y: 278, from: 56, to: 548 }, { id: 's4', name: 'La rue du Dernier-Soleil', y: 300, from: 56, to: 600 },
].map((t, k) => ({ ...t, v: () => -90 - 22 * k, half: 6, street: 2.5, side: -1 }));
// Under the lowest street of each bank the bed is widened as far as its wall: the old banks of the river were quarried away.
for (const t of [M[0], S[0]]) {
  const inner = (u) => t.v(u) - t.side * (t.half + 2.7), half = (u) => (Math.abs(inner(u)) - 62) / 2, us = range(t.from - 10, t.to + 10, 40), wide = Math.max(...us.map(half));
  pads.push({ id: `berge-${t.id}`, kind: 'floor', half: wide, cut: 8, fill: 3, points: us.map((u) => P(u, inner(u) - t.side * wide, floor(u))) });
}
for (const [bank, slope, kind] of [[M, 2.35, 'terrace'], [S, 2.25, 'ledge']]) for (const t of bank) {
  const points = range(t.from, t.to, 40).map((u) => P(u, t.v(u), t.y));
  pads.push({ id: t.id, name: t.name, kind: t.who ? 'quay' : kind, level: t.id, half: t.half, cut: slope, fill: slope, open: bed(points), points });
  way(t.id, t.name, 'street', t.who ?? 'foot', range(t.from + 4, t.to - 4, 30).map((u) => P(u, t.v(u) - t.side * t.street)), { half: 2.5 });
}

// ── Stairs: a flight along the wall from each street to the next, five lines of them on the Matin bank, four on the Soir bank ──
const RISE = 0.66; // m up per m along: a stair of 33°
const flights = (bank, lines, names, top) => lines.forEach((U, j) => {
  const stack = [{ id: 'fond', y: null, v: (u) => bank[0].v(u) - bank[0].side * (bank === M ? 24 : 22), half: bank[0].half, street: 0, side: bank[0].side, from: -1e9, to: 1e9 }, ...bank, ...(top ? [top] : [])];
  for (let k = 0; k + 1 < stack.length; k++) {
    const low = stack[k], high = stack[k + 1], dir = k % 2 ? -1 : 1, side = low.side, wide = j === 2 && bank === M ? 3 : 2.2;
    const yLow = (u) => low.y ?? floor(u), yHigh = high.y ?? g(U, high.v(U) - side * (high.half + 0.5));
    const run = (yHigh - yLow(U)) / RISE, us = U - dir * run / 2, ue = U + dir * run / 2;
    if (Math.min(us, ue) < Math.max(low.from, high.from) + 6 || Math.max(us, ue) > Math.min(low.to, high.to) - 6) continue;
    const bottom = P(us, low.v(us) + side * (low.half + 0.5), yLow(us)), head = P(ue, high.v(ue) - side * (high.half + 0.5), yHigh), id = `${names[j][0]}-${k}`;
    // From the bed, the foot of the stair is flat as far as the wall: the old bank of the river is in the way otherwise.
    pads.push({ id, kind: 'stair', half: wide, cut: 8, fill: 8, points: k ? [bottom, head] : [P(us, side * 66, yLow(us)), bottom, head] });
    if (!k) way(`${id}-allee`, undefined, 'lane', 'foot', [P(us, side * 2), P(us, side * 66)], { half: 1.5 });
    way(id, names[j][1], 'stair', 'foot', [k ? P(us - 2 * dir, low.v(us) - side * low.street) : P(us, side * 66), bottom.slice(0, 2), head.slice(0, 2), P(ue + 2 * dir, high.v(ue) - side * high.street)], { half: wide });
  }
});
const rim = { id: 'rim', y: null, v: (u) => M[7].v(u) + 26.5, half: 8, street: 3.5, side: 1, from: 150, to: 550 };
flights(M, [110, 220, 330, 440, 550], [['esc-pont', 'L’escalier du Pont'], ['esc-lavandieres', 'L’escalier des Lavandières'], ['grand-escalier', 'Le Grand Escalier'], ['esc-orangers', 'L’escalier des Orangers'], ['esc-eboulis', 'L’escalier de l’Éboulis']], rim);
flights(S, [130, 270, 410, 550], [['esc-forge', 'L’escalier de la Forge'], ['esc-lampes', 'L’escalier des Lampes'], ['esc-puits', 'L’escalier du Puits'], ['esc-abri', 'L’escalier de l’Abri']]);
// Above the last ledge the cliff is bare: one stair zigzags up it, four flights to the plateau of the Remises.
{
  // Four flights side by side along the wall, a landing across at each end: two flights never share their rock.
  const top = g(314, -203), ys = [300, 320.5, 341, 361.5, top], vs = [-167, -176.5, -186, -195.5], line = [P(314, -161, 300)];
  for (let k = 0; k < 4; k++) line.push(P(k % 2 ? 346 : 314, vs[k], ys[k]), P(k % 2 ? 314 : 346, vs[k], ys[k + 1]));
  line.push(P(314, -203, top));
  // The landings first, the flights over them: a flight laid under its landing ends on a step taller than a man.
  for (const flat of [true, false]) for (let k = 0; k + 1 < line.length; k++) if ((line[k][2] === line[k + 1][2]) === flat) pads.push({ id: `quatre-cents-${k}`, kind: 'stair', half: 2, cut: 10, fill: 10, points: [line[k], line[k + 1]] });
  way('quatre-cents', 'L’escalier des Quatre-Cents', 'stair', 'foot', [P(316, -153.5), ...line.map((p) => p.slice(0, 2))], { half: 1.8 });
  way('quatre-cents-haut', undefined, 'lane', 'foot', [P(314, -203), P(314, -262)], { half: 1.5 });
}

// ── The plateau of the Matin: the upper town, along the edge of the theatre ──
const edge = (u) => M[7].v(u) + 23;
way('belvedere', 'Le Belvédère', 'street', 'foot', range(150, 552, 40).map((u) => P(u, edge(u))), { half: 2 });
way('rue-du-pont', 'La rue du Pont', 'road', 'car', [P(0, 186), P(-2.5, 228.5)], { half: 5 });
way('route-de-la-corniche', 'La Corniche', 'road', 'car', [P(-2.5, 228.5), P(27, 300), P(65.5, 392), P(102, 480)], { half: 4.5 });
way('piste-des-sources', 'La piste des Sources', 'road', 'car', [P(-2.5, 228.5), P(-125.5, 314), P(-248.5, 400)], { half: 3.5 });
way('allee-de-la-tour', 'L’allée de la Tour', 'lane', 'car', [P(-40.5, 254.9), P(-58, 227)], { half: 2 });
way('cours', 'Le cours des Fontainiers', 'street', 'car', [P(27, 300), P(120, 318), P(150, 318), P(270, 318), P(390, 318), P(510, 318), P(560, 318)], { half: 4 });
way('rue-haute', 'La rue Haute', 'street', 'car', [P(65.5, 392), P(150, 392), P(270, 392), P(390, 392), P(510, 392), P(560, 392)], { half: 3.5 });
for (const u of [150, 270, 390, 510]) way(`traverse-${u}`, 'Une traverse', 'lane', 'car', [P(u, edge(u)), P(u, 318), P(u, 392)], { half: 2.5 });
way('rue-du-bout', 'La rue du Bout', 'lane', 'car', [P(552, edge(552)), P(560, 318), P(560, 392)], { half: 2.5 });
rows.push(
  { along: 'cours', from: 24, to: 130, side: 1, setback: 6.5, depth: 10, front: [8, 13], floors: [2, 3], kind: 'house', district: 'ville-haute', lived: 0.45 },
  { along: 'cours', from: 238, side: 1, setback: 6.5, depth: 10, front: [8, 13], floors: [2, 3], kind: 'house', district: 'ville-haute', lived: 0.45 },
  { along: 'cours', from: 24, side: -1, setback: 6.5, depth: 9, front: [9, 14], floors: [2, 3], kind: 'villa', district: 'ville-haute', lived: 0.35, gaps: 0.15 },
  { along: 'rue-haute', from: 10, side: 1, setback: 6, depth: 11, front: [9, 15], floors: [1, 2], kind: 'house', district: 'ville-haute', lived: 0.4, gaps: 0.12 },
  { along: 'rue-haute', from: 10, to: 96, side: -1, setback: 6, depth: 10, front: [8, 13], floors: [2, 3], kind: 'house', district: 'ville-haute', lived: 0.45 },
  { along: 'rue-haute', from: 196, side: -1, setback: 6, depth: 10, front: [8, 13], floors: [2, 3], kind: 'house', district: 'ville-haute', lived: 0.45 },
);
buildings.push(
  { id: 'halle', name: 'La Halle', kind: 'hall', ...xz(P(210, 337)), w: 46, d: 18, h: 9, turn: TO.soir, state: 'works', district: 'ville-haute', about: 'Le marché couvert de la ville haute : on y vendait l’eau au seau les années sèches.' },
  { id: 'tour-d-eau', name: 'La Tour d’eau', kind: 'tower', ...xz(P(-66, 226)), w: 13, d: 13, h: 46, turn: TO.down, state: 'works', district: 'ville-haute', about: 'Le château d’eau des Fontainiers : c’est lui qu’on voit du plateau, à des kilomètres, quand la ville se cache dans son canyon.' },
  { id: 'relais-des-fontainiers', name: 'Le Relais des Fontainiers', kind: 'inn', ...xz(P(22, 252)), w: 22, d: 14, h: 9, turn: TO.up, state: 'lived', district: 'ville-haute' },
  { id: 'gare-haute', name: 'La gare haute du Funiculaire', kind: 'station', ...xz(P(405, edge(405) + 8)), w: 14, d: 8, h: 6, turn: TO.up, state: 'works', district: 'ville-haute' },
);

// ── The plateau of the Soir: the Remises, where the road from La Corolle comes in ──
way('avenue-du-pont', 'L’avenue du Pont', 'road', 'car', [P(0.5, -186), P(2.5, -228), P(14.5, -262), P(38, -330)], { half: 5 });
way('rue-des-remises', 'La rue des Remises', 'street', 'car', [P(-330, -262), P(-80, -262), P(14.5, -262), P(160, -262), P(314, -262), P(344, -262)], { half: 4 });
rows.push(
  { along: 'rue-des-remises', from: 6, side: 1, setback: 7, depth: 13, front: [12, 20], floors: [1, 2], kind: 'shed', district: 'les-remises', lived: 0.5, gaps: 0.2 },
  { along: 'rue-des-remises', from: 6, side: -1, setback: 7, depth: 13, front: [12, 20], floors: [1, 2], kind: 'shed', district: 'les-remises', lived: 0.5, gaps: 0.25 },
  { along: 'avenue-du-pont', from: 84, side: 1, setback: 8, depth: 12, front: [10, 16], floors: [2, 2], kind: 'inn', district: 'les-remises', lived: 0.6 },
  { along: 'avenue-du-pont', from: 84, side: -1, setback: 8, depth: 12, front: [10, 16], floors: [2, 2], kind: 'inn', district: 'les-remises', lived: 0.6 },
);
buildings.push({ id: 'relais-du-pont', name: 'Le Relais du Pont', kind: 'inn', ...xz(P(-18, -234)), w: 30, d: 16, h: 9, turn: TO.down, state: 'lived', district: 'les-remises', about: 'Le caravansérail : on y laissait sa voiture, on descendait à pied.' });

// ── The Carrière: the road of the quarrymen, three legs down the wall, the only way down for wheels on this side ──
{
  const sloped = (from, to, y0, y1) => { const n = Math.max(2, Math.round(Math.abs(to[0] - from[0]) / 60)); return Array.from({ length: n + 1 }, (_, k) => P(from[0] + (to[0] - from[0]) * k / n, from[1] + (to[1] - from[1]) * k / n, y0 + (y1 - y0) * k / n)); };
  const y0 = g(-80, -215), l1 = [[-80, -215], [-590, -186]], l2 = [[-590, -146], [-156, -132]], l3 = [[-156, -104], [-515, -80]], long = (l) => Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]);
  const y1 = y0 - 0.12 * long(l1), y2 = y1 - 0.12 * long(l2), y3 = floor(-515);
  pads.push(
    ...[['carriers-1', sloped(...l1, y0, y1)], ['carriers-2', sloped(...l2, y1, y2)], ['carriers-3', [...sloped(...l3, y2, y3), P(-524, -64, floor(-524))]]].map(([id, points]) => ({ id, name: 'Le chemin des Carriers', kind: 'ramp', half: 5, cut: 8, fill: 8, open: bed(points), points })),
    { id: 'carreau-haut', name: 'Le carreau d’en haut', kind: 'bench', half: 22, cut: 8, fill: 8, points: [P(-612, -180, y1), P(-612, -150, y1)] }, { id: 'carreau-bas', name: 'Le carreau d’en bas', kind: 'bench', half: 18, cut: 8, fill: 8, points: [P(-138, -128, y2), P(-138, -108, y2)] },
  );
  way('chemin-des-carriers', 'Le chemin des Carriers', 'ramp', 'car', [P(-80, -262), P(-80, -215), P(-590, -186), P(-614, -178), P(-624, -164), P(-614, -150), P(-590, -146), P(-156, -132), P(-132, -128), P(-124, -117), P(-134, -106), P(-156, -104), P(-515, -80), P(-524, -64), P(-540, -2)], { half: 3.5 });
  // The hoist of the quarry: a platform on rails, straight up the wall. It took the stone up, and a cart with it.
  const at = (l, u) => { const t = (u - l[0][0]) / (l[1][0] - l[0][0]); return [l[0][1] + (l[1][1] - l[0][1]) * t, t]; }, U = -330, [v1, t1] = at(l1, U), [v2, t2] = at(l2, U), [v3, t3] = at(l3, U);
  lifts.push({ id: 'monte-charge', name: 'Le monte-charge de la Carrière', kind: 'incline', who: 'staff', cars: true, about: 'À l’arrêt depuis la Coupure : sans eau, plus de contrepoids.', stops: [[...P(U, -64, floor(U)), 'Le Fond'], [...P(U, v3, y2 + (y3 - y2) * t3), 'Troisième lacet'], [...P(U, v2, y1 + (y2 - y1) * t2), 'Deuxième lacet'], [...P(U, v1, y0 + (y1 - y0) * t1), 'Premier lacet'], [...P(U, -240, g(U, -240)), 'Les Remises']] });
  way('voie-du-monte-charge', undefined, 'lane', 'car', [P(U, -2), P(U, -64)], { half: 2.5 });
  way('quai-du-monte-charge', undefined, 'lane', 'car', [P(U, -240), P(U, -262)], { half: 2.5 });
  buildings.push(
    { id: 'forge-des-carriers', name: 'La forge des Carriers', kind: 'works', ...xz(P(-612, -196)), w: 18, d: 10, h: 7, turn: TO.matin, state: 'empty', district: 'la-carriere' }, { id: 'scierie', name: 'La scierie de pierre', kind: 'works', ...xz(P(-628, -140)), w: 12, d: 20, h: 8, turn: TO.down, state: 'empty', district: 'la-carriere' },
    { id: 'galerie-3', name: 'La galerie n° 3', kind: 'adit', ...xz(P(-300, at(l2, -300)[0] - 7.5)), y: r1(y1 + (y2 - y1) * at(l2, -300)[1]), w: 6, d: 5, h: 5, turn: TO.matin, state: 'sealed', why: 'Murée par la Compagnie après l’effondrement de l’an 9 : le front de taille bouge encore.', district: 'la-carriere' },
    { id: 'galerie-5', name: 'La galerie n° 5', kind: 'adit', ...xz(P(-420, at(l2, -420)[0] - 7.5)), y: r1(y1 + (y2 - y1) * at(l2, -420)[1]), w: 6, d: 5, h: 5, turn: TO.matin, state: 'sealed', why: 'Noyée de sève : la porte est soudée.', district: 'la-carriere' },
  );
}

// ── The ramp of the quay: how a cart reaches the lowest street of the Matin bank ──
{ const points = [P(850, 66, floor(850)), P(840, 76, floor(840)), P(668, M[0].v(668) - 2, 234)]; pads.push({ id: 'rampe-du-quai', name: 'La rampe du Quai', kind: 'ramp', half: 4, cut: 6, fill: 6, open: sideOf(points.slice(1), P(750, 0)), points }); }
way('rampe-du-quai', 'La rampe du Quai', 'ramp', 'car', [P(850, 2), P(850, 66), P(840, 76), P(668, M[0].v(668) - 2), P(656, M[0].v(656) - 3.5)], { half: 3 });

// ── The bottom: the road, the mills, the wheel ──
way('route-du-fond', 'La route du Fond', 'road', 'car', range(-760, 940, 100).map((u) => P(u, 0)), { half: 4.5 });
way('allee-de-la-roue', undefined, 'lane', 'foot', [P(170, 2), P(170, 50)], { half: 2 });
way('allee-des-bains', undefined, 'lane', 'foot', [P(280, 2), P(280, 32)], { half: 2 });
way('allee-du-funiculaire', undefined, 'lane', 'foot', [P(390, 2), P(390, 66)], { half: 2 });
rows.push(
  { along: 'route-du-fond', from: 910, to: 1380, side: 1, setback: 11, depth: 9, front: [9, 14], floors: [1, 2], kind: 'mill', district: 'le-fond', gaps: 0.5, lived: 0.08 },
  { along: 'route-du-fond', from: 910, to: 1300, side: -1, setback: 11, depth: 9, front: [9, 14], floors: [1, 2], kind: 'mill', district: 'le-fond', gaps: 0.7, lived: 0.05 },
);
buildings.push(
  { id: 'roue-a-seaux', name: 'La Roue à seaux', kind: 'wheel', ...xz(P(170, 61)), w: 5, d: 22, h: 26, turn: TO.soir, state: 'works', district: 'le-fond', about: 'Elle montait l’eau de la Rigole au quai des Basses, seau après seau. Elle tourne encore quand le vent s’y prend.' },
  { id: 'bains', name: 'Les Bains', kind: 'baths', ...xz(P(280, 42)), w: 30, d: 18, h: 7, turn: TO.soir, state: 'empty', district: 'le-fond' },
);

// ── The houses of the terraces and of the ledges ──
const lived = { m1: 0.15, m2: 0.2, m3: 0.35, m4: 0.4, m5: 0.35, m6: 0.25, m7: 0.2, m8: 0.2, s1: 0.2, s2: 0.3, s3: 0.25, s4: 0.2 };
for (const t of M) rows.push({ along: t.id, side: 1, setback: 3, depth: 7, front: [6, 10], floors: t.id < 'm3' ? [1, 3] : [2, 4], kind: t.id < 'm3' ? 'workshop' : 'house', district: t.id < 'm3' ? 'les-basses' : t.id < 'm6' ? 'le-milieu' : 'les-hautes', lived: lived[t.id] });
for (const t of S) rows.push({ along: t.id, side: -1, setback: 2.5, depth: 6, front: [6, 9], floors: [1, 3], kind: 'dug', dug: true, district: 'les-creux', lived: lived[t.id] });

// ── The Abri: a hamlet in a hollow of the cliff, a street going over its roof ──
{ const points = [P(566, -121, 256), P(636, -121, 256)]; pads.push({ id: 'abri', name: 'L’Abri-sous-Roche', kind: 'yard', half: 15, cut: 8, fill: 8, open: bed(points), points }); }
spans.push({ id: 'toit-de-l-abri', name: 'Le toit de l’Abri', kind: 'rock', half: 8, thick: 5, points: [P(542, -134, 278), P(646, -134, 278)] });
way('toit-de-l-abri', 'Le toit de l’Abri', 'lane', 'foot', [P(544, -131.5), P(552, -131.5, 278), P(640, -131.5, 278)], { half: 2, end: true });
way('ruelle-de-l-abri', 'La ruelle de l’Abri', 'lane', 'foot', [P(570, -124), P(600, -124), P(634, -124)], { half: 1.6 });
way('entree-de-l-abri', undefined, 'lane', 'foot', [P(600, -109.5), P(600, -124)], { half: 1.6 });
rows.push({ along: 'ruelle-de-l-abri', side: -1, setback: 2, depth: 6, front: [5, 8], floors: [1, 2], kind: 'dug', dug: true, district: 'les-creux', lived: 0.5 });

// ── The Éboulis: what the slide of year 9 left of a street, on the far side of a gap ──
{ const points = [P(590, M[6].v(590), 345), P(640, M[6].v(640), 345)]; pads.push({ id: 'rue-perdue', name: 'La rue Perdue', kind: 'terrace', half: 8, cut: 2.35, fill: 2.35, open: bed(points), level: 'm7', points }); }
way('rue-perdue', 'La rue Perdue', 'street', 'pete', [P(588, M[6].v(588) - 3.5), P(636, M[6].v(636) - 3.5)], { half: 2.5, end: true });
way('breche-de-l-eboulis', 'La brèche de l’Éboulis', 'grapple', 'pete', [P(566, M[6].v(566) - 3.5, 345), P(588, M[6].v(588) - 3.5, 345)], { about: 'Vingt-deux mètres de vide : la rue est tombée avec ses maisons.' });
rows.push({ along: 'rue-perdue', side: 1, setback: 3, depth: 8, front: [7, 10], floors: [2, 3], kind: 'house', district: 'les-hautes', state: 'ruin', why: 'Le glissement de l’an 9 a emporté la rue : personne n’y est retourné.' });

// ── The Grand Pont, what hangs from it, and the three other ways across ──
way('grand-pont', 'Le Grand Pont', 'bridge', 'car', [P(0.5, -186, deck), P(0.2, 0, deck), P(0, 186, deck)], { half: 6 });
for (let v = -162, n = 0; v <= 162; v += 13.5, n++) if (Math.abs(v) > 62) buildings.push({ kind: 'bridge-house', ...xz(P(10.3, v)), w: 11, d: 7.4, h: 10.5, y: r1(deck - 3.6), turn: TO.up, door: P(6.4, v, deck), state: n % 3 ? 'lived' : 'empty', district: 'le-pont' });
spans.push({ id: 'canal-du-pont', name: 'Le canal du Pont', kind: 'platform', half: 1.2, thick: 1.4, piers: 10, stand: 3.2, points: [P(-6.3, -183, deck + 3.2), P(-6.3, 183, deck + 3.2)] });
way('chemin-de-ronde', 'Le chemin de ronde de l’Aqueduc', 'catwalk', 'staff', [P(-6.3, -183, deck + 3.2), P(-6.3, 183, deck + 3.2)], { half: 1 });
way('echelle-du-soir', undefined, 'ladder', 'staff', [P(-6.3, -183, deck + 3.2), P(-4.5, -188)], { half: 0.6 });
way('echelle-du-matin', undefined, 'ladder', 'staff', [P(-6.3, 183, deck + 3.2), P(-4.5, 188)], { half: 0.6 });
// Under the deck, between the piers: a street of planks and houses hung from the arches.
spans.push({ id: 'coursive-des-nids', name: 'La coursive des Nids', kind: 'platform', half: 4.5, thick: 0.8, rails: true, points: [P(13, -56, 330), P(13, 56, 330)] }, { id: 'palier-des-nids', name: 'Le palier de l’ascenseur', kind: 'platform', half: 2.6, thick: 0.8, points: [P(3.4, 0, 330), P(9, 0, 330)] });
way('coursive-des-nids', 'La coursive des Nids', 'footbridge', 'foot', [P(13, -50, 330), P(13, 0, 330), P(13, 50, 330)], { half: 3 });
way('palier-des-nids', undefined, 'footbridge', 'foot', [P(6, 0, 330), P(13, 0, 330)], { half: 2 });
for (let v = -40, n = 0; v <= 40; v += 10, n++) {
  buildings.push({ kind: 'nest', ...xz(P(21.6, v)), w: 8.4, d: 7, h: 8.5, y: 327, turn: TO.up, door: P(17.4, v, 330), state: n % 5 < 3 ? 'lived' : 'empty', district: 'les-nids' });
  if (v) buildings.push({ kind: 'nest', ...xz(P(4.6, v)), w: 8.4, d: 7, h: 8.5, y: 327, turn: TO.down, door: P(8.6, v, 330), state: n % 4 < 2 ? 'lived' : 'empty', district: 'les-nids' });
}
lifts.push(
  { id: 'ascenseur-du-pont', name: 'L’ascenseur du Pont', kind: 'lift', who: 'foot', about: 'Dans la pile du milieu : du lit de la Rigole au tablier, cent soixante-six mètres d’un trait.', stops: [[...P(6, 0, floor(6)), 'Le Fond'], [...P(6, 0, 330), 'Les Nids'], [...P(6, 0, deck), 'Le Pont']] },
  { id: 'pile-du-soir', name: 'L’escalier de la pile du Soir', kind: 'spiral', who: 'foot', stops: [[...P(10.5, -50, 330), 'Les Nids'], [...P(5.6, -50, deck), 'Le Pont']] },
  { id: 'pile-du-matin', name: 'L’escalier de la pile du Matin', kind: 'spiral', who: 'foot', stops: [[...P(10.5, 50, 330), 'Les Nids'], [...P(5.6, 50, deck), 'Le Pont']] },
  { id: 'funiculaire', name: 'Le Funiculaire des Terrasses', kind: 'incline', who: 'foot', about: 'Une cabine à contrepoids d’eau : elle ne coûtait rien tant que la Rigole coulait.', stops: [[...P(390, 66, floor(390)), 'Le Fond'], ...M.map((t) => [...P(390, t.v(390) - 3.5, t.y), t.name]), [...P(390, edge(390), g(390, edge(390))), 'Le Belvédère']] },
);
// The slab from the edge of a street to the edge of the other: its rails must not lie across either of them. The way goes on to the middle of both.
const cross = (id, name, kind, who, u, from, to, more) => {
  const lip = (t) => P(u, t.v(u) - t.side * (t.half - 1.2), t.y), middle = (t) => P(u, t.v(u) - t.side * t.street, t.y);
  spans.push({ id, name, kind, points: [lip(from), lip(to)], ...more });
  way(id, name, kind, who, [middle(from), lip(from), lip(to), middle(to)], { half: more.half - 0.4 });
};
cross('passerelle-des-lavandieres', 'La passerelle des Lavandières', 'footbridge', 'foot', 62, M[3], S[2], { half: 1.7, piers: 73, rails: true });
cross('pont-vieux', 'Le pont Vieux', 'bridge', 'car', 480, M[0], S[0], { half: 3.4, piers: 28, rails: true, drive: true });
cross('passerelle-du-vertige', 'La passerelle du Vertige', 'footbridge', 'foot', 505, M[4], S[3], { half: 1.2, rails: true });

// ── What only Pete does ──
way('saut-du-belvedere', 'Le saut du Belvédère', 'glide', 'pete', [P(330, edge(330), g(330, edge(330))), P(140, 40, floor(140))], { about: 'Du bord du théâtre à la place de la Roue, le poncho ouvert.' });
way('saut-du-pont', 'Le saut du Pont', 'glide', 'pete', [P(7, 120, deck), P(120, M[3].v(120) - 3.5, 289)], { about: 'Du parapet du Grand Pont à la rue du Milieu.' });
way('chaine-de-la-roue', 'La chaîne de la Roue', 'grapple', 'pete', [P(170, 76, floor(170)), P(170, M[0].v(170) - 4.5, 234)], { about: 'Le grappin tient dans les rayons de la Roue : dix-huit mètres gagnés d’un coup.' });

gates.push(
  { id: 'porte-de-la-corolle', name: 'La porte de la Corolle', ...xz(P(38, -330)), who: 'car', about: 'La route de l’Aqueduc arrive du sud par le plateau : on ne voit la ville qu’au bord.' },
  { id: 'porte-de-la-corniche', name: 'La porte de la Corniche', ...xz(P(102, 480)), who: 'car' }, { id: 'porte-des-sources', name: 'La porte des Sources', ...xz(P(-248.5, 400)), who: 'car' },
  { id: 'porte-d-aval', name: 'La porte d’Aval', ...xz(P(940, 0)), who: 'car', about: 'La route du Fond remonte le canyon depuis La Porte : la ville se découvre par en dessous.' }, { id: 'porte-d-amont', name: 'La porte d’Amont', ...xz(P(-760, 0)), who: 'car' },
);
sights.push(
  { id: 'vue-du-pont', name: 'Le milieu du Grand Pont', kind: 'view', ...xz(P(0, 0)), y: deck, about: 'Tout le théâtre des terrasses d’un côté, la Carrière de l’autre, la Rigole cent soixante-six mètres plus bas.' },
  { id: 'vue-du-belvedere', name: 'Le Belvédère', kind: 'view', ...xz(P(330, edge(330))), about: 'Le bord du théâtre : les huit rues en dessous, le pont à gauche, le canyon qui file vers la Cuvette.' },
  { id: 'deversoir', name: 'Le Déversoir', kind: 'water', ...xz(P(-9, 60)), y: deck, about: 'Le trop-plein de l’Aqueduc tombait du pont sur la route du Fond : on passait derrière la cascade. Il n’en reste que la trace blanche sur la pile.' },
  { id: 'eboulis', name: 'L’Éboulis', kind: 'landmark', ...xz(P(578, M[6].v(578))), about: 'Le glissement de l’an 9 : un morceau de rue manque, les maisons d’après sont restées seules.' },
  { id: 'abri', name: 'L’Abri-sous-Roche', kind: 'secret', ...xz(P(600, -124)), about: 'Le premier village, avant les terrasses : des maisons sous un surplomb, à l’ombre toute l’année.' },
  { id: 'galeries', name: 'Les galeries condamnées', kind: 'sealed', ...xz(P(-360, -150)), about: 'Deux galeries de la Carrière, murées. Personne n’entre : c’est écrit sur la porte, et c’est vrai.' },
  { id: 'roue', name: 'La place de la Roue', kind: 'works', ...xz(P(170, 40)), about: 'Le cœur de la ville basse quand l’eau était en bas.' },
);

const box = (u0, u1, v0, v1) => [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];
const districts = [
  { id: 'le-pont', name: 'Le Pont', points: box(-14, 26, -190, 190), role: 'La traversée, l’aqueduc et la rue la plus chère de la ville.', story: 'Bâti il y a deux siècles avec la pierre de la Carrière pour porter l’eau du Barrage vers La Corolle. Les maisons sont venues après, accrochées au parapet aval.', shape: 'Un tablier de 372 m à 166 m au-dessus du lit, sept piles, des maisons en encorbellement côté aval, le canal sur arcades côté amont.', density: 'Une rangée de vingt-cinq maisons étroites.', people: 'Marchands, changeurs, agents de la Compagnie.', built: 'Pierre blonde de la Carrière, bois des encorbellements.', works: 'Le canal de l’Aqueduc, le Déversoir, l’ascenseur de la pile du milieu.', access: 'En voiture par les deux plateaux ; à pied par l’ascenseur et les deux escaliers de pile.', finds: 'Le chemin de ronde de l’Aqueduc, au-dessus des toits.', soul: 'On y passe, on y regarde en bas.' },
  { id: 'les-nids', name: 'Les Nids', points: box(0, 26, -56, 56), role: 'Le quartier suspendu sous le tablier.', story: 'Des logements d’ouvriers du pont, restés après le chantier puis loués aux plus pauvres.', shape: 'Une coursive de planches à 114 m au-dessus du lit, entre trois piles, des maisons pendues aux arches.', density: 'Dix-sept logis sur cent mètres.', people: 'Lavandières, allumeurs, gens du pont.', built: 'Bois, tôle, câbles.', works: 'L’ascenseur de la pile du milieu et les deux escaliers de pile.', access: 'Seulement par le pont ou par l’ascenseur : aucune rue n’y mène.', finds: 'La vue sous l’arche ; la ville vue d’en dessous.', soul: 'Tout bouge un peu quand un camion passe au-dessus.' },
  { id: 'les-basses', name: 'Les Basses', points: box(52, 668, 74, 132), role: 'Les deux rues du bas, côté soleil : ateliers, tanneries, lavoirs.', story: 'Le premier quartier de la rive, quand l’eau était en bas et qu’il fallait vivre près d’elle.', shape: 'Deux rues longues de six cents mètres, à 18 et 36 m au-dessus du lit.', density: 'Serrée : ateliers mitoyens d’un à trois niveaux.', people: 'Tanneurs, teinturiers, charretiers.', built: 'Pierre brute, enduits noircis.', works: 'La Roue à seaux, le pont Vieux, la rampe du Quai.', access: 'En voiture par la rampe du Quai et le pont Vieux ; cinq escaliers ; le Funiculaire.', finds: 'Les cuves des tanneurs, à sec.', soul: 'Le quartier qui sentait fort.' },
  { id: 'le-milieu', name: 'Le Milieu', points: box(52, 646, 132, 204), role: 'Trois rues d’habitation et de commerce, le cœur de la ville des terrasses.', story: 'Taillé quand l’Aqueduc a amené l’eau en haut : on a pu vivre plus loin de la Rigole.', shape: 'Trois rues à 55, 73 et 92 m au-dessus du lit ; la passerelle des Lavandières part de celle du milieu.', density: 'La plus forte : maisons de deux à quatre niveaux.', people: 'Artisans, boutiquiers, familles de fontainiers.', built: 'Pierre de taille, balcons de bois.', works: 'Fontaines de rue, citernes en cascade d’une rue à l’autre.', access: 'À pied seulement : escaliers tous les cent dix mètres, Funiculaire, deux passerelles.', finds: 'Les citernes vides sous les rues.', soul: 'La rue où tout le monde se croise.' },
  { id: 'les-hautes', name: 'Les Hautes', points: box(104, 646, 204, 276), role: 'Les trois rues du haut : belles maisons, jardins, vue.', story: 'Les dernières taillées, pour ceux qui voulaient l’air et le soleil du soir.', shape: 'Trois rues de plus en plus courtes, à 110, 129 et 147 m ; l’Éboulis en a emporté un bout.', density: 'Plus lâche, maisons larges.', people: 'Ingénieurs de la Compagnie, propriétaires.', built: 'Pierre claire, toits en terrasse.', works: 'Les réservoirs du haut, le Funiculaire.', access: 'À pied ; trois escaliers jusqu’au Belvédère ; le Funiculaire.', finds: 'La rue Perdue, de l’autre côté de la brèche.', soul: 'Le silence, et le pont à hauteur d’yeux.' },
  { id: 'ville-haute', name: 'La Ville-Haute', points: box(-70, 620, 276, 420), role: 'Le plateau du Matin : marché, administration, relais, tout ce qui roule.', story: 'Née de la route : les voitures ne descendent pas, alors tout ce qui arrive s’arrête ici.', shape: 'Deux rues parallèles au bord du théâtre, quatre traverses, la Halle au milieu, le Belvédère au bord.', density: 'Moyenne, maisons de deux ou trois niveaux.', people: 'Fonctionnaires de la Compagnie, rouliers, marchands.', built: 'Pierre et brique, la Tour d’eau en fer.', works: 'La Tour d’eau, la tête du Funiculaire, l’arrivée de l’Aqueduc.', access: 'En voiture par la Corniche, la piste des Sources et le Grand Pont.', finds: 'Le Belvédère.', soul: 'La ville qu’on voit de loin : le reste est dessous.' },
  { id: 'les-remises', name: 'Les Remises', points: box(-340, 350, -420, -206), role: 'Le plateau du Soir : garages, entrepôts, caravansérail, octroi.', story: 'Le bout de la route de La Corolle. On y dételait, on y payait, on y dormait avant de passer le pont.', shape: 'Une rue de remises parallèle au bord, l’avenue du Pont en travers.', density: 'Faible : grands hangars bas.', people: 'Rouliers, mécaniciens, douaniers de la Compagnie.', built: 'Brique, tôle, cours fermées.', works: 'La tête du monte-charge et du chemin des Carriers.', access: 'En voiture par la route de l’Aqueduc.', finds: 'Les véhicules laissés là le jour de la Coupure.', soul: 'Une gare sans trains.' },
  { id: 'les-creux', name: 'Les Creux', points: box(50, 656, -206, -74), role: 'La rive du Soir : quatre corniches de maisons creusées, à l’ombre.', story: 'Le plus vieux côté : avant les terrasses, on creusait. Le soleil n’y vient que le soir.', shape: 'Quatre corniches étroites à 18, 40, 62 et 84 m ; au bout, l’Abri-sous-Roche.', density: 'Façades serrées, la maison est dans la falaise.', people: 'Vieilles familles, mineurs, ceux qui ne voulaient pas monter.', built: 'Roche taillée, façades maçonnées.', works: 'Citernes creusées, puits de lumière.', access: 'À pied : quatre escaliers, l’escalier des Quatre-Cents vers les Remises, deux passerelles, le pont Vieux.', finds: 'L’Abri-sous-Roche.', soul: 'Frais, sombre, plein de lampes.' },
  { id: 'la-carriere', name: 'La Carrière', points: box(-660, -60, -230, -74), role: 'D’où vient toute la pierre de la ville ; la seule descente pour les roues côté Soir.', story: 'Ouverte pour bâtir le pont, agrandie pour chaque terrasse. Fermée depuis l’effondrement de l’an 9.', shape: 'Trois lacets taillés dans la falaise, deux carreaux, le monte-charge en travers.', density: 'Quelques ateliers.', people: 'Carriers, tailleurs, forgerons.', built: 'Fronts de taille, hangars de planches.', works: 'Le monte-charge à contrepoids d’eau.', access: 'En voiture par le chemin des Carriers, des Remises au lit de la Rigole.', finds: 'Les galeries condamnées.', soul: 'Le trou d’où la ville est sortie.' },
  { id: 'le-fond', name: 'Le Fond', points: box(-760, 940, -74, 74), role: 'Le lit de la Rigole : la route, les moulins, la Roue.', story: 'Quand la Rigole coulait, tout tournait ici. Depuis, c’est une route entre deux murs.', shape: 'Un couloir de cent quarante mètres de large, la route au milieu, la place de la Roue sous le pont.', density: 'Clairsemée : des moulins en ruine.', people: 'Meuniers, baigneurs ; plus personne.', built: 'Pierre de rivière.', works: 'La Roue à seaux, le pied de l’ascenseur et du Funiculaire.', access: 'En voiture par la route du Fond, d’aval comme d’amont.', finds: 'La trace du Déversoir sur la pile.', soul: 'On lève la tête.' },
];
const levels = [
  { id: 'fond', name: 'Le Fond', y: 213 }, { id: 'quais', name: 'Les quais', y: 234 }, { id: 'm2', name: 'Rue des Tanneurs', y: 252 }, { id: 's2', name: 'Rue de l’Ombre', y: 256 }, { id: 'm3', name: 'Rue des Lavoirs', y: 271 }, { id: 's3', name: 'Rue des Lampes', y: 278 },
  { id: 'm4', name: 'Rue du Milieu', y: 289 }, { id: 's4', name: 'Rue du Dernier-Soleil', y: 300 }, { id: 'm5', name: 'Rue des Fontainiers', y: 308 }, { id: 'm6', name: 'Rue des Orangers', y: 326 }, { id: 'nids', name: 'Les Nids', y: 331 },
  { id: 'm7', name: 'Rue du Grand-Air', y: 345 }, { id: 'm8', name: 'Rue Haute-Vue', y: 363 }, { id: 'plateau', name: 'Les plateaux et le Pont', y: Math.round(deck) },
];
function xz(p) { return { x: p[0], z: p[1] }; }

const plan = { version: 1, id: 'balcons', name: 'Les Balcons', about: 'Une ville taillée dans les deux murs de la Grande Rigole, autour du pont qui porte l’Aqueduc.', x: O[0], z: O[1], radius: 1000, turn: Math.round(Math.atan2(A[1], A[0]) * 1000) / 1000, seed: 1907, frame: { origin: O, along: A, across: N }, levels, districts, pads, ways, spans, lifts, rows, buildings, gates, sights };
writeFileSync(OUT, writeCity(plan));
console.log(`${OUT} : ${pads.length} sols, ${ways.length} chemins, ${spans.length} ouvrages, ${lifts.length} machines, ${rows.length} rangées, ${buildings.length} bâtiments placés, tablier à ${deck} m`);
