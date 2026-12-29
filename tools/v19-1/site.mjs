// THE LAND OF LA COROLLE BEFORE THE TOWN, drawn by hand. Shared by the three plans that were compared and by the one kept.
// Metres from the middle of the town: e to the east, s to the south. The world has its middle at (1000, 800).
export const O = [1000, 800];
export const r1 = (n) => Math.round(n * 10) / 10;
/** A place of the town, in the metres of the world. */
export const P = (e, s, ...more) => [r1(O[0] + e), r1(O[1] + s), ...more];

export const SITE = {
  y: 119, east: 0.003, south: 0, bowl: 3, blend: 360,
  forms: [
    // The Spur: the last rock of the high ground of the north-west. The petrified Stump stands on it; the spring comes out under it.
    { kind: 'ridge', id: 'echine-des-hauts', name: 'L’échine des Hauts', half: 290, power: 1.25, points: [P(-1560, -900, 22), P(-1260, -860, 30), P(-980, -700, 27), P(-760, -610, 30), P(-590, -470, 14)] },
    { kind: 'mound', id: 'eperon', name: 'L’Éperon', x: O[0] - 550, z: O[1] - 425, rx: 345, rz: 215, turn: 0.66, h: 40, top: 0.16, tiers: 4, jag: 0.24 },
    { kind: 'mound', id: 'epaule', name: 'L’Épaule', x: O[0] - 610, z: O[1] - 235, rx: 190, rz: 130, turn: -0.5, h: 12, tiers: 2, jag: 0.3 },
    // The saddle that ties the Spur to the Table: it closes the Hollow to the north.
    { kind: 'ridge', id: 'col', name: 'Le Col', half: 175, power: 1.5, points: [P(-340, -400, 11), P(-190, -350, 7), P(-60, -300, 7), P(40, -235, 9)] },
    // The Table: a butte of harder sandstone in the middle of the plain. The Company cut it into terraces.
    { kind: 'mound', id: 'table', name: 'La Table', x: O[0] + 150, z: O[1] - 70, rx: 255, rz: 190, turn: 0.42, h: 23, top: 0.4, tiers: 3, jag: 0.14 },
    { kind: 'mound', id: 'bec', name: 'Le Bec', x: O[0] + 330, z: O[1] - 205, rx: 150, rz: 95, turn: -0.75, h: 15, top: 0.25, jag: 0.25 },
    // The Bench: the pale sandstone of the north-east, where the stone of the aqueduct was quarried.
    { kind: 'mound', id: 'banc', name: 'Le Banc', x: O[0] + 640, z: O[1] - 500, rx: 430, rz: 270, turn: -0.3, h: 13, top: 0.5, jag: 0.26 },
    { kind: 'pit', id: 'carriere', name: 'La Carrière', age: 3, deep: 15, bank: 44, steps: 3, points: [P(400, -400), P(455, -510), P(580, -575), P(730, -540), P(775, -430), P(700, -335), P(560, -300), P(445, -320)] },
    // The Teeth: the rock the road of the south climbs over; the whole town shows from its pass.
    { kind: 'mound', id: 'dents', name: 'Les Dents', x: O[0] - 110, z: O[1] + 980, rx: 300, rz: 135, turn: 0.25, h: 20, tiers: 2, jag: 0.34 },
    { kind: 'mound', id: 'dent-du-levant', name: 'La Dent du Levant', x: O[0] + 330, z: O[1] + 1000, rx: 170, rz: 105, turn: -0.45, h: 15, jag: 0.34 },
    // The low ground of the south, where the floods of the brook used to spread.
    { kind: 'mound', id: 'noue', name: 'La Noue', x: O[0] - 110, z: O[1] + 370, rx: 330, rz: 210, turn: 0.2, h: -4, jag: 0.2, power: 0.8 },
    // The Mother: the brook of the spring. A red gully under the old town, then a widening valley to the gardens and the Rigole.
    { kind: 'gully', id: 'mere', name: 'Le ravin de la Mère', bed: 0.28, points: [P(-452, -350, 2, 12), P(-418, -262, 8, 19), P(-392, -150, 12, 24), P(-402, -30, 13, 27), P(-455, 95, 12, 31), P(-545, 215, 10, 40), P(-670, 320, 7.5, 58), P(-840, 405, 5.5, 85), P(-1080, 470, 4, 115), P(-1520, 540, 2, 150)] },
    // The dry brook of the Baths: from the foot of the Table to the gully. A street lies in its bed today.
    { kind: 'gully', id: 'ru-des-bains', name: 'Le ru des Bains', bed: 0.35, points: [P(-70, -40, 1.5, 55), P(-190, 25, 3.5, 55), P(-320, 55, 6, 46), P(-415, 30, 10, 30)] },
    // The sand that came with the Storm of year 4, from the south-east.
    { kind: 'mound', id: 'sable', name: 'La Langue de sable', age: 6, x: O[0] + 700, z: O[1] + 560, rx: 520, rz: 330, turn: -0.5, h: 5, power: 0.8, jag: 0.2 },
    { kind: 'dunes', id: 'ensables', name: 'Les Ensablés', age: 6, x: O[0] + 690, z: O[1] + 560, r: 430, rise: 8, lane: 58, wind: 2.6 },
  ],
};
