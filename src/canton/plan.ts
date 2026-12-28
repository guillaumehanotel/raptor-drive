/**
 * THE FIRST CANTON, AS IT IS DRAWN BY HAND. Edit this file, then run `node tools/build-canton.mjs`: it carves the land,
 * works out the slopes of the roads, and draws docs/aventure/v17/canton.webp.
 *
 * Metres. x to the east, z to the south, (0, 0) at the foot of the collector of La Corolle, y = 0 at its feet: the frame
 * of src/cities/corolla.ts. A heading is `Math.atan2(x, z)`: 0 looks south.
 */
import { APPROACHES } from '../quarter/plan';

export type P2 = readonly [x: number, z: number];

/** Where La Corolle stands on the finite map (public/realms/carrefour.json): the two frames only differ by this. */
export const REALM = { map: 'carrefour', x: -4593, z: 3931, y: -13.9 } as const;
/** What is played, and what is drawn around it so that the horizon is never empty. `cell`: m between two points kept. */
export const BOUNDS = { x0: -4700, x1: 7300, z0: -7600, z1: 4400 } as const;
export const GRID = { x0: -6900, z0: -9800, size: 2048, cell: 8 } as const;

// ---- The broad relief: three levels, each a few heights set by hand, melted into one another

/** x, z, height, and how far it is felt. */
type Height = readonly [x: number, z: number, y: number, reach?: number];
/** The basin of La Corolle, inside the crest. */
export const BASIN: readonly Height[] = [
  [0, 0, 0, 900], [0, -1400, 3], [1400, 0, 4], [-1500, 0, 5], [0, 1500, 4], [900, -1500, 10], [-1200, -1500, 8], [1500, 1500, 12], [-1600, 1500, 14], [-3000, 0, 34], [-4500, 500, 62], [0, 3000, 18], [0, 4600, 30], [-3000, 3000, 48], [2600, 3200, 30],
  [-5500, 2500, 85], [-2200, -1300, 22], [3000, 5500, 40],
  // The balcony: a long ramp of rubble under the crest, on which the road comes down with the town at its feet.
  [930, -2290, 140, 260], [760, -2150, 122, 260], [560, -2040, 106, 260], [455, -1900, 91, 240], [370, -1750, 77, 220], [200, -1680, 62, 220], [-60, -1655, 41, 210], [-290, -1590, 24, 180],
];
/** The high ground, between the crest and the steps. */
export const HIGH: readonly Height[] = [
  [900, -2700, 172, 500], [1400, -2640, 164, 420], [1700, -3200, 118], [200, -2700, 118, 420], [2600, -2200, 82, 700], [3300, -1700, 78], [1900, -900, 88], [2100, 300, 66], [2600, 900, 42], [3400, -3200, 94], [2900, -5200, 98], [3700, -6400, 104], [1300, -4100, 78, 700], [400, -3600, 70], [-500, -2900, 74],
  // The plateau Les Balcons is cut in.
  [1750, -3900, 114, 520],
  [-1700, -4300, 52, 900], [-1700, -3100, 58], [-3600, -4300, 66], [-3300, -2600, 78], [-4900, -5000, 88], [-4800, -2600, 104], [200, -5600, 92], [1500, -6600, 122], [-2200, -6700, 104], [-4600, -7200, 126], [3000, -8300, 132], [0, -8600, 150], [-6000, -9000, 150],
];
/** The plains of the east: the garage on its bench, the salt, the relay, the dunes. */
export const LOW: readonly Height[] = [
  [5850, -5450, 66, 600], [6600, -6900, 88], [5300, -4250, 44, 500], [5750, -2600, 14, 1000], [5000, -170, 25, 600], [4200, -500, 32], [6900, -1200, 30], [7400, -3800, 52], [8600, -2600, 72], [5600, 600, 16], [4300, 700, 14], [3200, 500, 10, 500], [6300, 1500, 26], [7600, 1600, 34],
  [4000, 1900, 40], [5300, 3000, 44], [7200, 3600, 56], [4700, -6400, 80], [4700, -8000, 105], [8600, -7000, 112], [9000, 700, 48], [2700, 1800, 34], [3200, 3400, 40], [6000, 5500, 70],
];

/**
 * A step of the land, walked with the high ground on the side `above`. `tall`: how much of the drop is a wall
 * of rock; `talus`: m of slope at its foot; `hog`: m of a sharper crest standing on the edge, point by point.
 */
export interface Step { id: 'crest' | 'steps'; above: 'left' | 'right'; points: readonly P2[]; hog: readonly number[]; tall: number; talus: number }
export const STEPS: readonly Step[] = [
  // Around the basin, from the south-east by the north to the west. It hides the town from the whole east.
  { id: 'crest', above: 'right', tall: 0.42, talus: 330, points: [[3300, 4300], [2900, 2900], [2550, 1700], [2130, 800], [1980, -100], [1960, -900], [1800, -1600], [1500, -2120], [1010, -2380], [420, -2360], [-160, -2290], [-900, -2330], [-1700, -2160], [-2500, -1900], [-3300, -1500], [-4100, -1300], [-5200, -900], [-7200, -600]],
    hog: [0, 4, 6, 12, 10, 14, 34, 52, 46, 14, 0, 16, 22, 10, 14, 24, 30, 30] },
  // The steps: from the plain of the east up to the high ground.
  { id: 'steps', above: 'left', tall: 0.55, talus: 210, points: [[2750, 900], [3050, 100], [3500, -700], [3870, -1500], [3980, -2300], [3820, -3100], [4080, -3900], [4350, -4700], [4180, -5600], [4350, -6500], [4100, -7600], [4500, -10500]],
    hog: [0, 4, 10, 16, 14, 20, 12, 18, 8, 14, 20, 20] },
];

/** The canyon of the last train, from the dam to its mouth: [x, z, floor, half width of the floor]. */
export const CANYON: readonly (readonly [x: number, z: number, y: number, half: number])[] = [
  [2560, -6300, 74, 90], [2750, -5700, 62, 120], [2795, -5285, 59, 95], [2802, -5205, 25, 62], [2720, -4700, 19, 46], [2890, -4150, 15, 40], [2660, -3600, 11, 52], [2560, -3050, 7, 44], [2790, -2560, 4, 40], [2760, -2150, 2, 46], [2560, -1600, 0, 58], [2700, -1050, -1, 46], [2980, -560, 0, 70], [3330, -40, 1, 90],
];
/** Where it was dug through: m from the foot of its walls to their top. */
export const CANYON_WALL = 78;
/** The dry river that came out of it. x, z, m of half width. It runs at the level of what is around, `deep` m lower. */
export const RIVER = { deep: 4.6, points: [[3330, -40, 60], [3750, 420, 34], [4350, 640, 30], [4900, 560, 26], [5450, 500, 26], [6050, 760, 32], [6800, 880, 40], [7600, 1250, 50], [9600, 1500, 60]] as const };

/** The gorge of Les Balcons, from the edge of the town to the canyon: same columns. In the town itself the land is that of src/cliff/plan.ts. */
export const GORGE: readonly (readonly [x: number, z: number, y: number, half: number])[] = [[2060, -4012, 14.5, 26], [2230, -4030, 14.5, 30], [2430, -4085, 14.6, 34], [2640, -4120, 14.8, 40], [2890, -4150, 15, 40]];

/** Ground dead flat under an old lake. `turn`: of its long axis, from the south to the east. */
export interface Lake { id: string; name: string; x: number; z: number; long: number; wide: number; turn: number; y: number }
export const LAKES: readonly Lake[] = [
  { id: 'miroir', name: 'Le Miroir', x: 5880, z: -2520, long: 1150, wide: 640, turn: 0.12, y: 12 },
  { id: 'lac-blanc', name: 'Le Lac Blanc', x: -1800, z: -4350, long: 1080, wide: 700, turn: 1.35, y: 50 },
];

/** Rocks that stand alone. `h`: m over what is around. `tiers`: walls one over the other. `cut`: how much their outline is notched. */
export interface Mesa { id: string; x: number; z: number; r: number; h: number; long?: number; turn?: number; tiers?: number; talus?: number; cut?: number; tilt?: number }
export const MESAS: readonly Mesa[] = [
  // Seen from the garage: the tooth behind it, the table to the east, the steps in front.
  { id: 'dent', x: 6420, z: -5900, r: 190, h: 185, long: 1.25, turn: 0.5, talus: 1.5, cut: 0.35 },
  { id: 'enclume', x: 7950, z: -3300, r: 520, h: 270, long: 1.7, turn: 0.15, tiers: 2, talus: 0.75 },
  { id: 'tabouret', x: 6330, z: -4480, r: 130, h: 135, tiers: 2, talus: 1.5, cut: 0.4 },
  { id: 'moine', x: 6140, z: -4270, r: 34, h: 92, talus: 3, cut: 0.2 },
  // Along the edge of the steps: what one drives toward for five minutes.
  { id: 'proue', x: 3930, z: -4620, r: 190, h: 150, long: 1.5, turn: 0.1, tiers: 2, talus: 1.1, cut: 0.4 },
  { id: 'donjon', x: 3800, z: -2900, r: 150, h: 165, long: 1.3, turn: 0.4, tiers: 2, talus: 1.3, cut: 0.4 },
  { id: 'donjon-fils', x: 4110, z: -2790, r: 44, h: 105, talus: 2.6, cut: 0.2 },
  { id: 'porte-nord', x: 5120, z: -5560, r: 70, h: 62, long: 1.6, turn: 0.4, talus: 1.5 },
  { id: 'porte-sud', x: 5900, z: -4840, r: 62, h: 58, long: 1.5, turn: 0.3, talus: 1.5 },
  { id: 'petit-banc', x: 4830, z: -3420, r: 95, h: 74, long: 1.7, turn: 0.9, talus: 1.3 },
  // Over the salt.
  { id: 'soeur-1', x: 7060, z: -1870, r: 46, h: 118, talus: 3.2, cut: 0.2 },
  { id: 'soeur-2', x: 7185, z: -1790, r: 38, h: 96, talus: 3.2, cut: 0.2 },
  { id: 'soeur-3', x: 7160, z: -1950, r: 30, h: 72, talus: 3.4, cut: 0.2 },
  { id: 'ile', x: 5520, z: -1600, r: 60, h: 27, long: 1.8, turn: 1.1, talus: 0.8 },
  // Around the relay.
  { id: 'veilleur', x: 4330, z: -1230, r: 105, h: 142, long: 1.3, turn: 2.2, talus: 1.5 },
  { id: 'gardien', x: 6560, z: -80, r: 210, h: 190, long: 1.4, turn: 0.8, tiers: 2, talus: 1.2, cut: 0.4 },
  { id: 'gardien-fils', x: 6210, z: 40, r: 40, h: 96, talus: 2.8 },
  { id: 'comptoir', x: 5700, z: 190, r: 70, h: 44, long: 1.9, turn: 1.35, talus: 0.9 },
  { id: 'sud-est', x: 7900, z: 2700, r: 420, h: 170, long: 1.5, turn: 1, tiers: 2 },
  // The high ground.
  { id: 'chapeau', x: 3330, z: -4350, r: 130, h: 92, tiers: 2, talus: 1.2 },
  { id: 'gradins', x: 1750, z: -5750, r: 300, h: 128, long: 1.5, turn: 1.2, tiers: 3, talus: 0.9 },
  { id: 'cathedrale', x: 2060, z: -3130, r: 130, h: 150, long: 1.4, turn: 1.1, tiers: 2, talus: 1.4, cut: 0.4 },
  { id: 'cierge', x: 2300, z: -3000, r: 30, h: 88, talus: 3 },
  { id: 'borne', x: 2060, z: -3560, r: 60, h: 96, talus: 2.4 },
  { id: 'enseigne', x: 3480, z: -2480, r: 80, h: 108, long: 1.5, turn: 0.3, talus: 1.7 },
  { id: 'phare', x: -640, z: -3820, r: 52, h: 74, talus: 2.5 },
  { id: 'grand-nord', x: -450, z: -6900, r: 620, h: 210, long: 1.8, turn: 1.4, tiers: 3 },
  { id: 'orgues', x: -3350, z: -6200, r: 380, h: 180, long: 1.5, turn: 2, tiers: 2 },
  { id: 'ombre', x: -3950, z: -3700, r: 150, h: 110, long: 1.4, turn: 0.6, tiers: 2 },
  // Around the basin: behind the town whichever way one looks at it.
  { id: 'autel', x: -950, z: 2350, r: 290, h: 205, long: 1.35, turn: 1.2, tiers: 2, talus: 1.1, cut: 0.3 },
  { id: 'autel-fils', x: -330, z: 2620, r: 80, h: 150, talus: 1.8, cut: 0.35 },
  { id: 'pupitre', x: 1240, z: 2160, r: 230, h: 165, long: 1.5, turn: 2.1, talus: 1.2, cut: 0.35 },
  { id: 'sentinelle', x: -2060, z: -420, r: 210, h: 225, long: 1.3, turn: 0.2, tiers: 2, talus: 1.3, cut: 0.3 },
  { id: 'sentinelle-fille', x: -1900, z: -900, r: 60, h: 130, talus: 2.2, cut: 0.3 },
  { id: 'table-ouest', x: -3050, z: 900, r: 420, h: 250, long: 1.5, turn: 0.2, tiers: 2 },
  { id: 'cheminee-ouest', x: -2360, z: 380, r: 60, h: 120, talus: 2.6 },
  { id: 'table-sud', x: -1300, z: 3300, r: 460, h: 240, long: 1.7, turn: 1.3, tiers: 2 },
  { id: 'jumeaux-1', x: 1250, z: 3150, r: 110, h: 130, talus: 1.7 },
  { id: 'jumeaux-2', x: 1560, z: 3270, r: 90, h: 112, talus: 1.8 },
  { id: 'rebord', x: 1850, z: 2150, r: 190, h: 88, long: 1.5, turn: 2.5 },
  { id: 'pouce', x: 830, z: -1790, r: 34, h: 74, talus: 2.4 },
  { id: 'loin-ouest', x: -5900, z: 900, r: 800, h: 260, long: 1.4, turn: 0.4, tiers: 3 },
  { id: 'loin-sud', x: 4600, z: 5000, r: 640, h: 240, long: 1.7, turn: 1.5, tiers: 3 },
  { id: 'loin-nord-est', x: 8500, z: -8700, r: 520, h: 210, long: 1.4, turn: 0.7, tiers: 2 },
  { id: 'loin-nord', x: 4900, z: -9250, r: 560, h: 230, long: 1.6, turn: 1.2, tiers: 3 },
];

/** Where the sand is deep enough for dunes. `rise`: m of the tallest. */
export const DUNES: readonly { x: number; z: number; r: number; rise: number }[] = [
  { x: 6700, z: 1900, r: 1050, rise: 15 }, { x: 5250, z: 2500, r: 700, rise: 9 }, { x: 8700, z: -500, r: 800, rise: 12 }, { x: -4700, z: -3900, r: 600, rise: 8 },
];

// ---- What the ground is made of

/** Colours of the land, by region: sand, pale sand, stones, rock, dark rock (sRGB). `plants`: how much grows there. */
export interface Soil { sand: number; pale: number; stones: number; rock: number; shade: number; plants: number }
export const SOILS: Record<'east' | 'high' | 'basin' | 'west' | 'dunes', Soil> = {
  east: { sand: 0xd9985f, pale: 0xe9bb84, stones: 0xa86c49, rock: 0xb4603c, shade: 0x7d3d2b, plants: 0.75 },
  high: { sand: 0xc9764a, pale: 0xdd9a68, stones: 0x96543a, rock: 0xad5133, shade: 0x743325, plants: 0.6 },
  basin: { sand: 0xd8a06c, pale: 0xe6c08e, stones: 0xa9805a, rock: 0xbf6e47, shade: 0x824632, plants: 1 },
  west: { sand: 0xc8683f, pale: 0xda8d5c, stones: 0x8f4a33, rock: 0xa4462c, shade: 0x6b2c22, plants: 0.5 },
  dunes: { sand: 0xe5ab66, pale: 0xf1c98a, stones: 0xb98552, rock: 0xbb7146, shade: 0x86482f, plants: 0.3 },
};
/** Which one rules where: x, z, reach. */
export const REGIONS: readonly (readonly [soil: keyof typeof SOILS, x: number, z: number, reach: number])[] = [
  ['east', 5600, -4500, 1700], ['east', 5400, -1000, 1500], ['east', 7600, -6500, 1800], ['high', 2700, -3500, 1500], ['high', 1500, -6500, 1900], ['high', 2700, -900, 900], ['basin', 0, 0, 1900], ['basin', 900, 2600, 1500], ['basin', -300, -3300, 900],
  ['west', -3900, -900, 2000], ['west', -3700, -5500, 2000], ['west', -2600, 3200, 1500], ['dunes', 6700, 1900, 1400], ['dunes', 4700, 3000, 1300], ['dunes', -4700, -3900, 700],
];

// ---- The roads

export const KINDS = ['main', 'road', 'track', 'rail'] as const;
export type RoadKind = (typeof KINDS)[number];
/** m from the middle to the edge of what one drives on. */
export const HALF: Record<RoadKind, number> = { main: 5.2, road: 4.2, track: 2.9, rail: 1.7 };
/** Steepest climb. */
export const GRADE: Record<RoadKind, number> = { main: 0.074, road: 0.095, track: 0.15, rail: 0.03 };
/** Part of a road that does not lie on the ground, between two places close to it: over a void, or under the rock. */
export interface Span { kind: 'arch' | 'truss' | 'dam' | 'tunnel'; id: string; name: string; from: P2; to: P2 }
export interface RoadPlan {
  id: string;
  name: string;
  kind: RoadKind;
  points: readonly P2[];
  /** Heights it must have: at the place of the road closest to x, z. */
  level?: readonly Height[];
  spans?: readonly Span[];
  /** Begins or ends on another one, whose height it takes there. */
  from?: string;
  to?: string;
  /** m before its end: where the last of its tar goes under the sand. */
  sand?: number;
  /** m after its beginning: where the first of it comes out of the sand. */
  sandFirst?: number;
  /** Along a void: held by a wall, no bank of rubble under it. */
  sheer?: boolean;
}
export const ROADS: readonly RoadPlan[] = [
  {
    // The long way of the game: past the garage, over the salt, by the relay, up the steps, over the canyon, under the crest.
    id: 'grande-route', name: 'La Grande Route', kind: 'main',
    points: [
      [6900, -9700], [6750, -8600], [6350, -7500], [6060, -6500], [5760, -5700], [5560, -5050], [5400, -4500], [5330, -3950], [5480, -3350], [5760, -2700], [6010, -2000], [6090, -1350], [5930, -760], [5560, -360], [5000, -190], [4450, -300], [4020, -700], [3700, -1230], [3400, -1700], [3050, -2060], [2760, -2230], [2380, -2390], [2020, -2580], [1650, -2690], [1300, -2590], [1010, -2370],
      [760, -2170], [545, -2075], [440, -1930], [395, -1800], [220, -1705], [-60, -1675], [-300, -1590], [-320, -1470], [-150, -1385], ...APPROACHES.north.slice(0, -2),
      // In the axis of the street of the Clock, over whose track the tar dies out (src/quarter/threshold.ts).
      [-54.2, -350], [-33.6, -309], [-20.1, -282.2], [-5.8, -253.6],
    ],
    level: [[5760, -5700, 65], [6010, -2000, 12.4], [5000, -190, 25], [3050, -2060, 84], [2760, -2230, 85.5], [2380, -2390, 91], [1650, -2690, 140], [1300, -2590, 156], [1010, -2370, 149.5], [-30, -1290, 2.2], [20, -1150, 0.2], [-33.6, -309, 8.72], [-20.1, -282.2, 9.37], [-5.8, -253.6, 10.02]],
    sand: 58,
    spans: [
      { kind: 'arch', id: 'pont-des-midis', name: 'Le pont des Midis', from: [2925, -2142], to: [2590, -2303] },
      { kind: 'tunnel', id: 'tunnel-de-la-crete', name: 'Le tunnel de la Crête', from: [1150, -2487], to: [1004, -2366] },
    ],
  },
  {
    id: 'route-du-barrage', name: 'La route du Barrage', kind: 'road', from: 'grande-route', to: 'grande-route',
    points: [[5400, -4500], [5000, -4760], [4600, -5020], [4180, -5260], [3700, -5330], [3200, -5290], [2800, -5240], [2350, -5150], [1950, -4900], [1600, -4500], [1200, -4180], [700, -3950], [250, -3650], [-60, -3250], [-120, -2900], [60, -2620], [330, -2420], [500, -2260], [545, -2075]],
    level: [[2800, -5240, 97]],
    spans: [{ kind: 'dam', id: 'barrage', name: 'Le barrage qui avait soif', from: [3010, -5265], to: [2590, -5215] }],
  },
  { id: 'route-blanche', name: 'La route Blanche', kind: 'road', from: 'route-du-barrage', points: [[-60, -3250], [-500, -3200], [-1100, -3180], [-1800, -3290], [-2500, -3560], [-3100, -3980], [-3629, -4300], [-4200, -4550], [-4900, -5000], [-6800, -5900]] },
  { id: 'route-de-poste-9', name: 'La route de Poste 9', kind: 'road', from: 'grande-route', points: [...APPROACHES.round, [0, 1290], [60, 1700], [250, 2200], [420, 2800], [330, 3500], [60, 4100], [-5, 4500], [100, 6400]], level: [[0, 1290, 1.5]] },
  // Between two needles, then along the edge of the gorge: the void is only seen at the last bend.
  { id: 'route-des-balcons', name: 'La route des Balcons', kind: 'road', from: 'grande-route', points: [[2020, -2580], [1890, -2740], [1790, -2960], [1765, -3200], [1810, -3420], [1890, -3590], [2010, -3700], [2150, -3745], [2260, -3805], [2288, -3885], [2235, -3946], [2160, -3964], [2080, -3964]], level: [[2080, -3964, 113.95], [2120, -3964, 113.95], [2160, -3964, 114], [2235, -3946, 114.3]], sheer: true, sand: 14 },
  { id: 'route-du-couchant', name: 'La route du Couchant', kind: 'road', to: 'route-du-barrage', points: [[1420, -3842], [1385, -3828], [1335, -3796], [1255, -3735], [1160, -3684], [1030, -3655], [880, -3685], [720, -3775], [560, -3857]], level: [[1420, -3842, 113.95], [1385, -3828, 113.95], [1335, -3796, 113.95]], sheer: true, sandFirst: 14 },
  { id: 'route-du-port', name: 'La route du Port', kind: 'road', from: 'grande-route', points: [[6066, -1700], [5880, -1772], [5640, -1838], [5470, -1908], [5404, -2000], [5387, -2062], [5393.6, -2122]], level: [[5393.6, -2122, 12.2], [5404, -2000, 12.3]], sand: 14 },
  { id: 'chemin-des-barques', name: 'Le chemin des Barques', kind: 'track', from: 'route-du-port', to: 'raccourci-du-sel', points: [[5470, -1908], [5300, -1880], [5100, -1915], [4930, -1890], [4800, -1900]] },
  {
    id: 'piste-des-postiers', name: 'La piste des Postiers', kind: 'track', from: 'grande-route', to: 'route-de-poste-9',
    points: [[5190, -230], [5230, 60], [5240, 300], [5250, 560], [5480, 900], [5900, 1180], [6180, 1520], [6000, 1950], [5500, 2150], [4900, 2080], [4300, 2000], [3760, 1960], [3250, 1720], [2800, 1420], [2320, 1160], [1830, 900], [1560, 520], [1420, 60], [1400, 420], [1330, 900], [1000, 1350], [500, 1500], [40, 1560]],
    level: [[5250, 560, 21]],
    spans: [{ kind: 'truss', id: 'pont-du-gue', name: 'Le pont du Gué', from: [5246, 462], to: [5262, 598] }],
  },
  { id: 'chemin-de-ronde', name: 'Le chemin de Ronde', kind: 'track', from: 'piste-des-postiers', to: 'grande-route', points: [[1420, 60], [1400, -330], [1240, -760], [930, -1090], [520, -1300], [200, -1390], [-150, -1385]] },
  {
    // The bed of the river, then the floor of the canyon, up to the foot of the dam, and out by a breach.
    id: 'fond-du-canyon', name: 'Le fond du canyon', kind: 'track', from: 'piste-des-postiers', to: 'route-du-barrage',
    points: [[5480, 900], [5380, 640], [5100, 530], [4700, 600], [4300, 640], [3800, 440], [3370, 10], [3010, -520], [2720, -1040], [2590, -1580], [2780, -2140], [2800, -2540], [2590, -3040], [2690, -3580], [2905, -4120], [2740, -4660], [2540, -4800], [2330, -4700], [2100, -4640], [1800, -4720]],
  },
  { id: 'saut-de-la-crete', name: 'Le saut de la Crête', kind: 'track', from: 'grande-route', to: 'chemin-de-ronde', points: [[1650, -2690], [1760, -2380], [1980, -2000], [2130, -1500], [2150, -1050], [2130, -640], [1985, -432], [1740, -405], [1560, -420], [1385, -400]] },
  { id: 'chemin-du-moulin', name: 'Le chemin du Moulin', kind: 'track', from: 'piste-des-postiers', to: 'fond-du-canyon', points: [[3760, 1960], [3700, 1500], [3900, 1000], [3800, 440]] },
  { id: 'raccourci-du-sel', name: 'Le raccourci du Sel', kind: 'track', from: 'route-du-barrage', to: 'grande-route', points: [[4600, -5020], [4560, -4500], [4620, -3900], [4560, -3300], [4640, -2600], [4800, -1900], [4950, -1300], [5250, -700], [5560, -360]] },
  // It passes before the door, as the yard wants it (src/home/plan.ts, ROAD).
  { id: 'chemin-du-garage', name: 'Chez Pete', kind: 'track', from: 'grande-route', to: 'grande-route', points: [[5752, -5675], [5782, -5590], [5808, -5519], [5813.7, -5479.1], [5820.7, -5429.6], [5827.6, -5380.1], [5822, -5325], [5765, -5255], [5690, -5225], [5608, -5190]], level: [[5813.7, -5479.1, 66], [5820.7, -5429.6, 66], [5827.6, -5380.1, 66]] },
  { id: 'voie-du-midi', name: 'La voie du Midi', kind: 'rail', points: [[2840, -5120], [2690, -4680], [2860, -4140], [2628, -3600], [2532, -3050], [2752, -2560], [2726, -2150], [2528, -1600], [2668, -1060], [2950, -600], [3290, -90], [3700, 380], [4300, 560], [4900, 470], [5500, 410], [6100, 660], [6900, 800], [7700, 1180], [9300, 1420]] },
];

/** A bump that sends a vehicle in the air. `run`: m of the climb, `up`: m. */
export interface Ramp { id: string; x: number; z: number; heading: number; run: number; up: number; half: number }
const deg = (d: number) => (d * Math.PI) / 180;
export const RAMPS: readonly Ramp[] = [
  { id: 'saut-du-gue', x: 4700, z: 604, heading: deg(-84), run: 16, up: 2.3, half: 4.2 },
  { id: 'saut-de-la-crete', x: 1905, z: -425, heading: deg(-85), run: 20, up: 3, half: 4.4 },
  { id: 'saut-du-sel', x: 4640, z: -2600, heading: deg(12), run: 15, up: 1.9, half: 4 },
  { id: 'saut-des-dunes', x: 5500, z: 2150, heading: deg(-97), run: 18, up: 2.6, half: 4.2 },
];

// ---- The places

export type PlaceKind = 'home' | 'relay' | 'town' | 'village' | 'works' | 'story' | 'view' | 'secret';
/** `flat`: m around which the ground is levelled, at `y` if it is given. */
export interface PlacePlan { id: string; name: string; kind: PlaceKind; x: number; z: number; heading: number; radius: number; flat?: number; y?: number; about: string }
export const PLACES: readonly PlacePlan[] = [
  { id: 'garage', name: 'Le garage de Pete', kind: 'home', x: 5838, z: -5432, heading: deg(-82), radius: 60, flat: 52, y: 66, about: 'Sur sa banquette, au pied de la Dent : de la porte on voit les Marches, et la plaine jusqu’au sel.' },
  { id: 'trois-gouttes', name: 'Les Trois-Gouttes', kind: 'relay', x: 4992, z: -217, heading: deg(8), radius: 64, about: 'Le premier relais à sec, au débouché du Miroir.' },
  { id: 'corolle', name: 'La Corolle', kind: 'town', x: 0, z: 0, heading: Math.PI, radius: 900, y: 0, about: 'La capitale, au fond de sa cuvette, cachée de tout l’est par la Crête.' },
  { id: 'balcons', name: 'Les Balcons', kind: 'town', x: 1750, z: -3900, heading: Math.PI / 2, radius: 330, y: 76, about: 'Une gorge du plateau, ses maisons pendues aux deux parois et la route entre elles.' },
  { id: 'port-a-sec', name: 'Port-à-Sec', kind: 'town', x: 5400, z: -2250, heading: 0, radius: 250, y: 12, about: 'Sur la rive ouest du Miroir : un cargo sur ses bers, un marché sous sa coque.' },
  { id: 'arrose-toi', name: 'Arrose-Toi', kind: 'village', x: 960, z: -4190, heading: deg(20), radius: 110, flat: 80, about: 'Le deuxième village, sur la rive de ce qui fut le Lac Blanc.' },
  { id: 'pneu-creve', name: 'Pneu-Crevé', kind: 'relay', x: 5290, z: -4120, heading: deg(100), radius: 45, flat: 34, about: 'Le premier arrêt en descendant du garage, au carrefour du barrage.' },
  { id: 'ombre-payante', name: 'L’Ombre Payante', kind: 'relay', x: -3600, z: -4350, heading: deg(-25), radius: 45, flat: 34, about: 'À l’ouest du Lac Blanc, contre son rocher.' },
  { id: 'train', name: 'Le dernier train de midi', kind: 'story', x: 2650, z: -2870, heading: -0.55, radius: 120, about: 'Un convoi arrêté au fond du canyon, visible depuis le pont.' },
  { id: 'poste-engloutie', name: 'La poste engloutie', kind: 'story', x: 6260, z: 1590, heading: deg(215), radius: 70, about: 'Il n’en dépasse que le toit et l’horloge.' },
  { id: 'moulin', name: 'Le moulin à l’envers', kind: 'story', x: 3690, z: 1890, heading: deg(60), radius: 60, flat: 26, about: 'Sur sa butte, au bord des dunes : ses pales traînent par terre.' },
  { id: 'barrage', name: 'Le barrage qui avait soif', kind: 'story', x: 2800, z: -5240, heading: 0, radius: 230, about: 'En travers du canyon, une racine à travers le mur.' },
  { id: 'bistrot', name: 'Le bistrot des Racines', kind: 'story', x: -205, z: -3085, heading: deg(80), radius: 50, flat: 30, about: 'À la croisée de la route Blanche, sous une arche de racines.' },
];

/** Where one stops to look. `sees`: what must show from there, checked by the tool. */
export interface Lookout { id: string; name: string; x: number; z: number; sees: string[]; /** On something built: its height. */ y?: number; /** Where one looks on arriving: toward the first thing seen without it. */ look?: number; /** Where the truck waits when one is on foot, out of the way of the view: x, z, heading, height. */ truck?: readonly [x: number, z: number, heading: number, y?: number] }
export const LOOKOUTS: readonly Lookout[] = [
  { id: 'seuil', name: 'Le seuil du garage', x: 5790, z: -5450, sees: ['proue', 'pneu-creve'], look: 0, truck: [5797, -5441, -0.7] },
  { id: 'miroir', name: 'La rive du Miroir', x: 5420, z: -3420, sees: ['soeur-1', 'enclume'] },
  { id: 'relais', name: 'Le parking du relais', x: 5030, z: -180, sees: ['veilleur', 'gardien'] },
  { id: 'pont', name: 'Le milieu du pont', x: 2760, z: -2230, sees: ['train', 'enseigne'] },
  { id: 'balcon', name: 'Le balcon de la Crête', x: 972, z: -2222, sees: ['corolle', 'table-ouest'], look: -0.41, truck: [964.3, -2217.4, 0.35] },
  { id: 'barrage', name: 'La crête du barrage', x: 2800, z: -5240, sees: ['chapeau', 'gradins'] },
  { id: 'gorge', name: 'Le bord de la gorge', x: 1870, z: -3930.5, y: 116, sees: ['balcons'], look: -1.34, truck: [1985, -3959.4, -1.5, 112.6] },
  { id: 'greve', name: 'La grève de Port-à-Sec', x: 5760, z: -1804, sees: ['port-a-sec', 'soeur-1'] },
  { id: 'col', name: 'Le col du Saut', x: 1965, z: -432, sees: ['corolle', 'table-ouest'] },
  { id: 'canyon', name: 'Le fond du canyon', x: 2717, z: -1959, sees: ['train'], look: 2.78, truck: [2725.5, -1967.5, 2.1] },
  { id: 'pied-du-barrage', name: 'Le pied du barrage', x: 2781, z: -5022, sees: ['barrage'], look: 3.12, truck: [2775, -5033, 2.5] },
];

/**
 * The faubourg: what lives outside the ring, by the road and where the water still goes. Each is a drawing of
 * places/outskirts.ts. `turn`: where its front looks, 0 = south.
 */
export interface Lot { kind: 'farm' | 'house' | 'crops' | 'glass' | 'tanks' | 'mill' | 'workshop' | 'trees'; x: number; z: number; turn: number }
export const OUTSKIRTS: readonly Lot[] = [
  // Both sides of the last bends of the main road, from the first tank to the gate.
  { kind: 'tanks', x: -96, z: -1748, turn: 0.4 }, { kind: 'workshop', x: -395, z: -1520, turn: 1.45 }, { kind: 'house', x: -372, z: -1452, turn: 1.7 }, { kind: 'workshop', x: -250, z: -1340, turn: 2.5 }, { kind: 'house', x: -190, z: -1322, turn: 2.6 },
  { kind: 'house', x: -98, z: -1262, turn: 1.9 }, { kind: 'workshop', x: 62, z: -1322, turn: -1.5 }, { kind: 'house', x: 58, z: -1262, turn: -1.6 }, { kind: 'house', x: 66, z: -1210, turn: -1.4 }, { kind: 'house', x: -70, z: -1206, turn: 1.5 }, { kind: 'house', x: 112, z: -1296, turn: -1.2 },
  { kind: 'mill', x: -345, z: -1330, turn: 0.4 }, { kind: 'mill', x: 160, z: -1250, turn: 0.7 }, { kind: 'trees', x: -150, z: -1290, turn: 0 }, { kind: 'trees', x: 120, z: -1230, turn: 1 }, { kind: 'trees', x: -420, z: -1390, turn: 2 }, { kind: 'trees', x: 190, z: -1330, turn: 2 },
  // Fields where the leaks of the ring go.
  { kind: 'crops', x: 330, z: -1235, turn: 0.26 }, { kind: 'crops', x: 480, z: -1190, turn: 0.38 }, { kind: 'glass', x: 420, z: -1290, turn: 0.32 }, { kind: 'farm', x: 560, z: -1255, turn: 0.4 }, { kind: 'trees', x: 380, z: -1330, turn: 0 },
  { kind: 'crops', x: -520, z: -1190, turn: -0.4 }, { kind: 'crops', x: -660, z: -1120, turn: -0.52 }, { kind: 'glass', x: -610, z: -1240, turn: -0.45 }, { kind: 'farm', x: -760, z: -1160, turn: -0.6 }, { kind: 'mill', x: -480, z: -1270, turn: 0 }, { kind: 'trees', x: -700, z: -1220, turn: 1 },
  { kind: 'crops', x: 820, z: -1010, turn: 0.68 }, { kind: 'glass', x: 900, z: -1060, turn: 0.7 }, { kind: 'farm', x: 1010, z: -880, turn: 0.86 }, { kind: 'house', x: 1080, z: -800, turn: 0.9 }, { kind: 'trees', x: 960, z: -960, turn: 0 }, { kind: 'mill', x: 1060, z: -940, turn: 0.3 },
  { kind: 'crops', x: -960, z: -900, turn: -0.8 }, { kind: 'farm', x: -1080, z: -820, turn: -0.9 }, { kind: 'trees', x: -1010, z: -960, turn: 0 }, { kind: 'house', x: -1190, z: -640, turn: -1.1 }, { kind: 'crops', x: -1250, z: -480, turn: -1.2 }, { kind: 'mill', x: -1200, z: -740, turn: 0 },
  { kind: 'house', x: 1230, z: -560, turn: 1.1 }, { kind: 'crops', x: 1280, z: -380, turn: 1.3 }, { kind: 'trees', x: 1290, z: -480, turn: 0 }, { kind: 'house', x: 1290, z: -220, turn: 1.4 }, { kind: 'tanks', x: 1310, z: 160, turn: 0 }, { kind: 'farm', x: -1320, z: -160, turn: -1.4 }, { kind: 'crops', x: 90, z: 1290, turn: 3.1 }, { kind: 'house', x: -70, z: 1270, turn: 2.2 }, { kind: 'house', x: 70, z: 1350, turn: -2 },
];

// ---- What people put along the roads. Between two places of a road; `side`: 1 = on the right of who drives from its first point.

export interface Furniture { kind: 'pipe' | 'fence' | 'poles' | 'rail' | 'guard' | 'posts'; road: string; from: P2; to: P2; side: 1 | -1; /** m from the middle. */ off: number; /** Share still standing. */ keep?: number }
export const FURNITURE: readonly Furniture[] = [
  // The blue water main: whole near the town, full of holes in the east. One follows it all the way.
  { kind: 'pipe', road: 'grande-route', from: [5520, -4900], to: [5340, -4180], side: -1, off: 13, keep: 0.86 },
  { kind: 'pipe', road: 'grande-route', from: [5400, -3620], to: [5900, -640], side: 1, off: 15, keep: 0.94 },
  // (Over the bridge it hangs on the parapet.)
  { kind: 'pipe', road: 'grande-route', from: [4600, -240], to: [1420, -2640], side: 1, off: 14, keep: 0.95 },
  { kind: 'pipe', road: 'grande-route', from: [880, -2262], to: [-50, -390], side: 1, off: 11.5 },
  { kind: 'pipe', road: 'route-du-barrage', from: [2480, -5180], to: [1300, -4260], side: -1, off: 12 },
  { kind: 'pipe', road: 'route-du-barrage', from: [600, -3900], to: [-70, -2750], side: -1, off: 12 },
  { kind: 'poles', road: 'grande-route', from: [6750, -8600], to: [5560, -5050], side: 1, off: 17 },
  { kind: 'poles', road: 'grande-route', from: [5560, -5050], to: [5000, -190], side: -1, off: 19 },
  { kind: 'poles', road: 'grande-route', from: [4700, -220], to: [3000, -2100], side: -1, off: 18 },
  { kind: 'poles', road: 'route-du-barrage', from: [5300, -4560], to: [3100, -5280], side: 1, off: 12 },
  { kind: 'poles', road: 'route-blanche', from: [-60, -3250], to: [-6000, -5550], side: 1, off: 12 },
  { kind: 'poles', road: 'route-de-poste-9', from: [0, 1290], to: [60, 6000], side: 1, off: 12 },
  { kind: 'fence', road: 'grande-route', from: [5700, -5500], to: [5570, -5080], side: 1, off: 9.5, keep: 0.88 },
  { kind: 'fence', road: 'grande-route', from: [5400, -4500], to: [5345, -4060], side: 1, off: 9.5, keep: 0.82 },
  { kind: 'fence', road: 'grande-route', from: [5820, -600], to: [5230, -230], side: -1, off: 9, keep: 0.85 },
  { kind: 'fence', road: 'grande-route', from: [4760, -205], to: [4300, -400], side: -1, off: 9.5, keep: 0.8 },
  { kind: 'fence', road: 'route-du-barrage', from: [1600, -4500], to: [1150, -4160], side: 1, off: 8, keep: 0.85 },
  { kind: 'fence', road: 'grande-route', from: [-150, -1660], to: [-318, -1530], side: -1, off: 9 },
  { kind: 'guard', road: 'grande-route', from: [930, -2305], to: [-60, -1675], side: -1, off: 6.5, keep: 0.94 },
  { kind: 'guard', road: 'grande-route', from: [3060, -2055], to: [2950, -2130], side: 1, off: 6.5 }, { kind: 'guard', road: 'grande-route', from: [3060, -2055], to: [2950, -2130], side: -1, off: 6.5 },
  { kind: 'posts', road: 'grande-route', from: [5480, -3350], to: [6085, -1250], side: 1, off: 6.6, keep: 0.93 }, { kind: 'posts', road: 'grande-route', from: [5480, -3350], to: [6085, -1250], side: -1, off: 6.6, keep: 0.93 },
  { kind: 'posts', road: 'grande-route', from: [4300, -400], to: [3500, -1560], side: -1, off: 6.8, keep: 0.9 },
  { kind: 'rail', road: 'voie-du-midi', from: [2840, -5120], to: [9300, 1420], side: 1, off: 0 },
];
/** Signs and hoardings. `at`: the closest place of the road. `back`: read by who comes the other way. */
export interface Sign { road: string; at: P2; side: 1 | -1; style: 'name' | 'way' | 'bill'; lines: string[]; off?: number; back?: boolean }
export const SIGNS: readonly Sign[] = [
  { road: 'grande-route', at: [5600, -5200], side: 1, style: 'way', lines: ['Pneu-Crevé  1', 'Les Trois-Gouttes  6', 'La Corolle  13'] },
  { road: 'grande-route', at: [5480, -4800], side: 1, style: 'bill', off: 19, lines: ['SOIF ?', 'Encore 6 km, courage'] },
  { road: 'grande-route', at: [5360, -4300], side: 1, style: 'name', lines: ['Pneu-Crevé'] },
  { road: 'grande-route', at: [5450, -3420], side: 1, style: 'name', lines: ['Le Miroir', 'Baignade interdite'] },
  { road: 'grande-route', at: [5960, -820], side: 1, style: 'bill', off: 20, lines: ['LES TROIS-GOUTTES', 'Eau, pain, essence'] },
  { road: 'grande-route', at: [5230, -228], side: 1, style: 'name', lines: ['Les Trois-Gouttes'] },
  { road: 'grande-route', at: [4350, -370], side: 1, style: 'way', lines: ['Pont des Midis  3', 'La Corolle  7'] },
  { road: 'grande-route', at: [3560, -1450], side: -1, style: 'bill', off: 18, lines: ['GARDEZ L’EAU', 'Elle vous garde'] },
  { road: 'grande-route', at: [3010, -2085], side: 1, style: 'name', lines: ['Pont des Midis', 'Hauteur : beaucoup'] },
  { road: 'grande-route', at: [2110, -2530], side: 1, style: 'way', lines: ['Les Balcons  2', 'La Corolle  5'] },
  { road: 'route-des-balcons', at: [2160, -3964], side: 1, style: 'name', lines: ['Les Balcons', 'Attention à la marche'] },
  { road: 'grande-route', at: [5990, -2060], side: 1, style: 'way', lines: ['Port-à-Sec  1', 'Marée : aucune'] },
  { road: 'route-du-port', at: [5470, -1908], side: 1, style: 'name', lines: ['Port-à-Sec'] },
  { road: 'grande-route', at: [1700, -2690], side: 1, style: 'way', lines: ['Tunnel de la Crête', 'Allumez vos feux'] },
  { road: 'grande-route', at: [-200, -1640], side: 1, style: 'name', lines: ['La Corolle', '312 âmes, 1 arbre'] },
  { road: 'route-du-barrage', at: [3300, -5300], side: 1, style: 'name', lines: ['Le barrage', 'Vide, attention'] },
  { road: 'route-du-barrage', at: [1300, -4230], side: 1, style: 'name', lines: ['Arrose-Toi'] },
];
export interface Wreck { type: 'wreck' | 'drum' | 'tires' | 'crate' | 'trailer' | 'tank' | 'mill'; x: number; z: number; heading: number; size?: number; sink?: number }
export const WRECKS: readonly Wreck[] = [
  { type: 'wreck', x: 5448, z: -4760, heading: 0.9, sink: 0.35 }, { type: 'wreck', x: 5705, z: -2660, heading: 2.2, sink: 0.25 }, { type: 'wreck', x: 5716, z: -2652, heading: -0.7, sink: 0.6 }, { type: 'wreck', x: 4085, z: -590, heading: 2.7, sink: 0.4 }, { type: 'wreck', x: 1660, z: -2660, heading: 1.2, sink: 0.3 }, { type: 'wreck', x: 5180, z: 780, heading: 0.4, sink: 0.7 },
  { type: 'trailer', x: 5262, z: -4070, heading: 1.9 }, { type: 'trailer', x: 3960, z: -690, heading: 2.5 }, { type: 'trailer', x: 1010, z: -4130, heading: 0.4 },
  { type: 'tank', x: 5270, z: -4150, heading: 0, size: 1.1 }, { type: 'tank', x: 5284, z: -4164, heading: 1.4, size: 0.9 }, { type: 'tank', x: 1010, z: -4232, heading: 0.2, size: 1.2 }, { type: 'tank', x: -3632, z: -4372, heading: 0.2 }, { type: 'tank', x: 640, z: -2128, heading: 0.5 }, { type: 'tank', x: 622, z: -2121, heading: 2.1, size: 0.8 },
  { type: 'mill', x: 5300, z: -4104, heading: 2 }, { type: 'mill', x: 5490, z: -5010, heading: 1.2 }, { type: 'mill', x: 905, z: -4236, heading: 2.4, size: 1.15 }, { type: 'mill', x: -3580, z: -4318, heading: 0.7 }, { type: 'mill', x: 4180, z: -430, heading: 2.9 }, { type: 'mill', x: -380, z: -1480, heading: 0.3 },
  { type: 'drum', x: 5296, z: -4142, heading: 0 }, { type: 'drum', x: 5297.2, z: -4142.6, heading: 1 }, { type: 'drum', x: 3035, z: -2052, heading: 0 }, { type: 'drum', x: 940, z: -2327, heading: 2 }, { type: 'drum', x: 5463, z: -4752, heading: 0.5 },
  { type: 'tires', x: 5300, z: -4128, heading: 0 }, { type: 'tires', x: 5303, z: -4126, heading: 1 }, { type: 'tires', x: 5432, z: -4766, heading: 2 }, { type: 'crate', x: 5268, z: -4064, heading: 0.3 }, { type: 'crate', x: 3966, z: -683, heading: 0.6 },
];

/** What the lake of the Miroir left beside the main road: one thing at a time, on one side, never twice in the same picture. `s`: m from the start of the road; `off`: m from its middle, positive on the right; `turn`: from the way of the road. */
export interface Relic { type: 'boat' | 'ribs' | 'buoy' | 'chair' | 'jetty' | 'anchor'; s: number; off: number; turn: number; size?: number }
export const RELICS: readonly Relic[] = [
  { type: 'chair', s: 6612, off: -13, turn: 1.9 }, { type: 'boat', s: 6768, off: -11.5, turn: 0.7 }, { type: 'jetty', s: 6948, off: -23, turn: 1.75 }, { type: 'ribs', s: 7112, off: -29, turn: 0.95 }, { type: 'buoy', s: 7290, off: 25, turn: 0.6 }, { type: 'anchor', s: 7462, off: -11, turn: 2.4 },
  { type: 'boat', s: 7640, off: -14, turn: 3.6 }, { type: 'ribs', s: 7842, off: 34, turn: 2.3, size: 0.85 }, { type: 'buoy', s: 8015, off: -12.5, turn: 3.9 }, { type: 'jetty', s: 8180, off: -24, turn: 1.3 }, { type: 'boat', s: 8478, off: -12, turn: 2 },
];
