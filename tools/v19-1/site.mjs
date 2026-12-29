// THE LAND OF LA COROLLE BEFORE THE TOWN, drawn by hand. Shared by the three plans that were compared and by the one kept.
// Metres from the middle of the town: e to the east, s to the south. The world has its middle at (1000, 800).
export const O = [1000, 800];
export const r1 = (n) => Math.round(n * 10) / 10;
/** A place of the town, in the metres of the world. */
export const P = (e, s, ...more) => [r1(O[0] + e), r1(O[1] + s), ...more];

// The Great Collector stands where the map of the world puts it: every root, the canal and the overflow leave from (0, 0).
export const SITE = {
  y: 119, east: 0.003, south: 0, bowl: 3, roll: 2.4, blend: 360,
  forms: [
    // The Spur: the last rock of the high ground of the north-west. The petrified Stump stands on it; the spring comes out under it.
    { kind: 'ridge', id: 'echine-des-hauts', name: 'L’échine des Hauts', half: 290, power: 1.25, points: [P(-1650, -855, 22), P(-1350, -815, 30), P(-1090, -665, 27), P(-1000, -628, 12), P(-955, -608, 7), P(-910, -590, 12), P(-830, -555, 28), P(-680, -425, 14)] },
    { kind: 'mound', id: 'eperon', name: 'L’Éperon', x: O[0] - 640, z: O[1] - 380, rx: 345, rz: 215, turn: 0.66, h: 40, top: 0.16, tiers: 4, jag: 0.24 },
    { kind: 'mound', id: 'epaule', name: 'L’Épaule', x: O[0] - 700, z: O[1] - 190, rx: 190, rz: 130, turn: -0.5, h: 12, tiers: 2, jag: 0.3 },
    // The saddle that ties the Spur to the Table: it closes the Hollow to the north.
    { kind: 'ridge', id: 'col', name: 'Le Col', half: 175, power: 1.5, points: [P(-430, -355, 11), P(-280, -305, 7), P(-150, -255, 7), P(-50, -190, 9)] },
    // The Table: a butte of harder sandstone in the middle of the plain. The Company cut it into terraces and stood the Collector on its prow.
    { kind: 'mound', id: 'table', name: 'La Table', x: O[0] + 60, z: O[1] - 25, rx: 255, rz: 190, turn: 0.42, h: 23, top: 0.46, tiers: 3, jag: 0.14 },
    { kind: 'mound', id: 'bec', name: 'Le Bec', x: O[0] + 240, z: O[1] - 160, rx: 150, rz: 95, turn: -0.75, h: 15, top: 0.25, jag: 0.25 },
    // The Bench: the pale sandstone of the north-east, where the stone of the aqueduct was quarried.
    { kind: 'mound', id: 'banc', name: 'Le Banc', x: O[0] + 550, z: O[1] - 455, rx: 430, rz: 270, turn: -0.3, h: 13, top: 0.5, jag: 0.26 },
    { kind: 'pit', id: 'carriere', name: 'La Carrière', age: 4, deep: 15, floor: 119.5, bank: 40, steps: 3, points: [P(310, -355), P(365, -465), P(490, -530), P(640, -495), P(685, -385), P(610, -290), P(470, -255), P(355, -275)] },
    // The Teeth: two rocks either side of the road of the south. The whole town shows from the gap between them.
    { kind: 'mound', id: 'dents', name: 'Les Dents', x: O[0] - 190, z: O[1] + 1000, rx: 110, rz: 66, turn: 0.15, h: 18, tiers: 2, jag: 0.3 },
    { kind: 'mound', id: 'dent-du-levant', name: 'La Dent du Levant', x: O[0] + 78, z: O[1] + 1012, rx: 96, rz: 62, turn: -0.45, h: 15, jag: 0.3 },
    // The low ground of the south, where the floods of the brook used to spread.
    { kind: 'mound', id: 'noue', name: 'La Noue', x: O[0] - 200, z: O[1] + 415, rx: 330, rz: 210, turn: 0.2, h: -4, jag: 0.2, power: 0.8 },
    // The Rise: the edge of the old river's upper terrace. Everything east of it stands four metres higher.
    { kind: 'scarp', id: 'cote', name: 'La Côte', h: 4.5, run: 38, back: 250, points: [P(-395, -300), P(-378, -170), P(-388, -45), P(-420, 85), P(-445, 185), P(-525, 300), P(-645, 400), P(-810, 480)] },
    // The Mother: the brook of the spring. A red gully under the old town, then a widening valley to the gardens and the Rigole.
    { kind: 'gully', id: 'mere', name: 'Le ravin de la Mère', bed: 0.28, points: [P(-542, -305, 2, 12), P(-508, -217, 8, 19), P(-482, -105, 12, 24), P(-492, 15, 13, 27), P(-545, 140, 12, 31), P(-635, 260, 10, 40), P(-760, 365, 7.5, 58), P(-850, 445, 6.5, 66), P(-960, 440, 5.5, 80), P(-1085, 490, 4.5, 96), P(-1210, 545, 4, 112), P(-1360, 480, 3, 128), P(-1500, 455, 2.5, 140), P(-1640, 350, 2, 150), P(-1750, 300, 1.5, 150)] },
    // The dry brook of the Baths: from the foot of the Table to the gully. The street of the Clock lies in its bed.
    { kind: 'gully', id: 'ru-des-bains', name: 'Le ru des Bains', bed: 0.42, points: [P(-160, 5, 1.2, 30), P(-280, 70, 3.5, 24), P(-410, 100, 6.5, 22), P(-505, 75, 10, 22)] },
    // The sand that came with the Storm of year 4, from the south-east.
    { kind: 'mound', id: 'sable', name: 'La Langue de sable', age: 6, x: O[0] + 650, z: O[1] + 560, rx: 520, rz: 330, turn: -0.5, h: 5, power: 0.8, jag: 0.2 },
    // The Great Dune: what the Storm piled against the last arches of the Belt, up to their deck.
    { kind: 'mound', id: 'grande-dune', name: 'La Grande Dune', age: 6, x: O[0] + 402, z: O[1] + 262, rx: 150, rz: 104, turn: -0.75, h: 16.5, top: 0.08 },
    { kind: 'dunes', id: 'ensables', name: 'Les Ensablés', age: 6, x: O[0] + 640, z: O[1] + 560, r: 430, rise: 8, lane: 58, wind: 2.6 },
  ],
};
/** A place on the Table, by how far out it is (0 its middle, 1 its foot) and where round it (degrees: 0 along its long side to the east-south-east, turning clockwise on the map). */
export const onTable = (d, deg) => { const a = (deg * Math.PI) / 180, c = Math.cos(0.42), s = Math.sin(0.42), u = 255 * d * Math.cos(a), v = 190 * d * Math.sin(a); return P(60 + u * c - v * s, -25 + u * s + v * c); };
