/** What is printed on the sheet but must be read at any distance: drawn over the picture at the size of the screen, where there is room. No page here. */

/** A butte and its name; `far`: one of the few which are named even on the whole sheet. m of the canton. */
export interface Printed { name: string; x: number; z: number; anchor: 'start' | 'middle' | 'end'; far?: boolean; ink?: 'water' | 'red' }
const line = (name: string, x: number, z: number, anchor: Printed['anchor'] = 'middle', more: Partial<Printed> = {}): Printed => ({ name, x, z, anchor, ...more });
const far = { far: true };
export const NAMES: readonly Printed[] = [
  line('Le Grand Nord', -500, -6060, 'middle', far), line('Les Orgues', -3350, -5600, 'middle', far), line('La Table', -2560, 1180, 'start', far), line('L’Autel', -1290, 2060, 'end', far), line('La Dent', 6700, -5630, 'middle', far),
  line('Les Trois Sœurs', 7260, -1500, 'end'), line('Le Pupitre', 1240, 2560), line('Les Jumeaux', 1400, 3500), line('Le Gardien', 6640, 340),
  line('Le Tabouret', 6560, -4430, 'start'), line('Le Moine', 6230, -4060, 'start'), line('La Proue', 3960, -4230), line('Le Donjon', 3560, -2860, 'end'), line('L’Île', 5170, -1960, 'end'),
  line('Le Veilleur', 4330, -970), line('Le Chapeau', 3240, -4100), line('Les Gradins', 1750, -5220), line('La Cathédrale', 1990, -3320), line('L’Enseigne', 3300, -2280), line('Le Phare', -560, -3780, 'start'),
  line('L’Ombre', -3880, -3360), line('La Sentinelle', -2060, 30), line('Le Petit Banc', 4840, -3210), line('Le Comptoir', 5560, 80, 'end'), line('L’Enclume', 7240, -2540, 'end'),
  line('Bac', 6010, -1700, 'end', { ink: 'water' }),
  // Distances, km.
  line('2', 5660, -3720, 'middle', { ink: 'red' }), line('4', 5560, -160, 'middle', { ink: 'red' }), line('5', 3250, -1640, 'middle', { ink: 'red' }), line('3', 1950, -4690, 'middle', { ink: 'red' }), line('2', -1500, -3070, 'middle', { ink: 'red' }),
];
/** Along a road, `at`: share of its length where the middle of the name is. `side`: 1 on the right when one goes from its first point; `back`: read the other way. */
export const ROAD_NAMES: readonly { id: string; name: string; at: number; side: 1 | -1; back?: boolean; far?: boolean }[] = [
  { id: 'grande-route', name: 'La Grande Route', at: 0.17, side: 1 }, { id: 'grande-route', name: 'La Grande Route', at: 0.7, side: -1, back: true, far: true },
  { id: 'route-du-barrage', name: 'Route du Barrage', at: 0.47, side: -1, back: true }, { id: 'route-blanche', name: 'Route Blanche', at: 0.32, side: -1, back: true },
  { id: 'route-de-poste-9', name: 'Poste 9', at: 0.42, side: 1 }, { id: 'voie-du-midi', name: 'Voie du Midi', at: 0.66, side: 1 },
];
/** The large names, which stay in the picture: what is written over them is lost. Lines of points, m. */
export const LARGE: readonly (readonly (readonly [number, number])[])[] = [
  [[6210, -3420], [6330, -2520], [6210, -1560]], [[-2800, -4180], [-1900, -4400], [-900, -4240]],
  [[4330, -3950], [4040, -3150], [4180, -2350], [4290, -1500]], [[-3900, -1120], [-2700, -1600], [-1500, -1950], [-500, -2130]],
];
/** The name of the town, on the side of it which is unfolded first. */
export const BANNER = { x: 480, z: 660, half: 1235, tall: 270 } as const;
/** The land inside the frame, and the band around it where the squares are lettered, m. */
export const FRAME = { x0: -4700, x1: 7300, z0: -7600, z1: 4400, band: 200 } as const;
