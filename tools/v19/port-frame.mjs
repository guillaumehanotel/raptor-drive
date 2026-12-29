// PORT-À-SEC: its two frames, its levels, and the lines its streets share with the roads of the world.
// Read by tools/v19/draft-port.mjs (the plan of the town) and tools/v19/draft-worlds.mjs (the roads that enter it): one drawing, two sheets.
// Inside the ria — P(u, v): u metres up the valley of the Grande Rigole from the middle of the Old Basin, v metres towards its north wall.
// Outside — W(w, s): w metres out to sea from the mouth of the Goulet, s metres south along the old shore.
const rad = Math.PI / 180, r1 = (n) => Math.round(n * 10) / 10;
export const B = [-8700, -1750], E = [-9060, -1700];
export const U = [Math.cos(24.2 * rad), Math.sin(24.2 * rad)], V = [U[1], -U[0]];
const wa = Math.atan2(0.294, -0.956);
export const WD = [Math.cos(wa), Math.sin(wa)], SD = [WD[1], -WD[0]];
const frame = (O, A, N) => (a, n, y) => { const p = [r1(O[0] + a * A[0] + n * N[0]), r1(O[1] + a * A[1] + n * N[1])]; if (y !== undefined) p.push(r1(y)); return p; };
export const P = frame(B, U, V), W = frame(E, WD, SD);

/** The sea when the port was built stood at 47 m: quays at 50, beds dug to 42. Then three quays, each ten metres under the last. */
export const QUAY = 50, BED = 42, SECOND = 38, THIRD = 28, LAST = 18;
/** The avenue of the quays runs beside the channel, 31 m south of its middle. */
export const AV = 31;
/** The Old Basin: its middle in (u, v), and the road round it. */
export const CB = [-30, 20], RING = 145;
export const R = (deg, r = RING, y) => P(CB[0] + r * Math.cos(deg * rad), CB[1] + r * Math.sin(deg * rad), y);

/** The Grande Rampe, in (u, v): from the bend of the Belvédère (101 m) down the face of the south slope to the quays, where the land already has its height. */
export const RAMPE = [[530, -275], [420, -258], [300, -249], [100, -238], [-10, -213], [-75, -170]], RAMPE_TOP = 101;
/** The rue du Rivage on the plateau, from the gate of the Midi to the bend. */
export const MIDI = [[470, -420], [495, -345], [520, -310]];
/** The descent of the Armateurs: from the Traverse up the face of the north wall to the plateau (108 m). */
export const DESCENTE = [[672, 132], [600, 143], [540, 155], [480, 185], [420, 205], [360, 218], [300, 226], [240, 233], [180, 245], [120, 265], [60, 280], [15, 295], [-10, 306]], DESCENTE_TOP = 108;
/** The Corniche on the plateau, from the top of the descent to its gate. */
export const CORNICHE = [[-30, 350], [-60, 400]];
/** The street across the head of the valley, and the gate of the Rigole. */
export const TRAVERSE = 672, GATE = [832, 100];

const uv = (list) => list.map(([u, v]) => P(u, v));
/** A road of the world is a curve through its points: drawn every 20 m, it stays on the street it is. */
const dense = (list, every = 20) => list.flatMap((a, k) => { if (!k) return [a]; const b = list[k - 1], n = Math.max(1, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / every)); return Array.from({ length: n }, (_, i) => [r1(b[0] + ((a[0] - b[0]) * (i + 1)) / n), r1(b[1] + ((a[1] - b[1]) * (i + 1)) / n)]); });
/** The roads of the world inside the town: they are `held`, the town's ground gives them their heights. */
export const ROADS = {
  porte: dense([P(...GATE), P(TRAVERSE, 0)]),
  quais: dense([P(TRAVERSE, -150), P(360, -150), P(0, -150), P(-75, -170), R(250), R(237), W(-150, AV), W(-30, AV), W(40, AV), W(150, AV), W(292, AV), W(410, AV), W(642, AV), W(760, AV), W(1045, AV)]),
  rampe: dense([...uv(MIDI), ...uv(RAMPE)]),
  descente: dense([...uv([...CORNICHE].reverse()), ...uv([...DESCENTE].reverse()), P(TRAVERSE, 0), P(TRAVERSE, -150)]),
};
/** Where the roads of the open land stop and the streets begin. */
export const GATES = { rigole: P(...GATE), midi: P(...MIDI[0]), corniche: P(...CORNICHE[1]), sel: W(1045, AV), fer: P(700, -110), poursuite: W(1015, 0) };
/** The roads of the world this drawing owns: left out when the plan reads the bare land. */
export const ROAD_IDS = ['rue-de-la-porte', 'grand-rue-des-quais', 'grande-rampe', 'descente-des-armateurs', 'rue-du-rivage', 'la-corniche', 'grande-route-ouest', 'voie-du-fer', 'piste-du-lit', 'traversee-du-sel', 'chenal-de-poursuite', 'racine-de-l-ouest'];
