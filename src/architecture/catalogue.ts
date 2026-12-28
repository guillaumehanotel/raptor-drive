import * as made from './buildings';
import type { Builder } from './mesh';
import * as parts from './parts';

/** Everything that can be asked for by name: the lab, the towns and the tests read the same list. */
export interface Entry { name: string; draw(b: Builder, plan: made.Plan): void; plan?: Partial<made.Plan>; /** Which settings do something. */ knobs?: (keyof made.Plan)[] }
const HOUSE: (keyof made.Plan)[] = ['w', 'd', 'floors', 'high', 'open', 'step'], front = (ground: made.Ground) => (b: Builder, plan: made.Plan) => { made.townhouse(b, plan, ground); };
export const DEFAULT: made.Plan = { w: 9, d: 9, floors: 3, high: 3, hue: parts.PAINT.cream, accent: parts.PAINT.red, open: 0.6, step: 1.6, seed: 3 };

export const ENTRIES = {
  home: { name: 'Maison modeste', draw: front('home'), plan: { w: 7, d: 7, floors: 1 }, knobs: HOUSE },
  house: { name: 'Maison à étages', draw: front('home'), plan: { w: 8, floors: 3 }, knobs: HOUSE },
  bakery: { name: 'Boulangerie', draw: front('bakery'), plan: { w: 8.5, floors: 3 }, knobs: HOUSE },
  burrow: { name: 'Four à l’ombre', draw: (b, p) => made.burrow(b, p.w, 4.3, p.d, { hue: p.hue }), plan: { w: 10, d: 8 }, knobs: ['w', 'd'] },
  garage: { name: 'Garage de rue', draw: front('garage'), plan: { w: 9.5, floors: 2 }, knobs: HOUSE },
  station: { name: 'Station-service', draw: (b, p) => { made.canopy(b); b.at([-1.5, 0, -5.2], 0, () => made.lowGarage(b, 13, 6.5, 3.4, p.hue)); for (const x of [1.2, 4.6]) b.at([x, 0, 0.3], 0, () => parts.pump(b)); } },
  shop: { name: 'Épicerie', draw: front('shop'), plan: { w: 7.5, floors: 2 }, knobs: HOUSE },
  cafe: { name: 'Buvette', draw: front('cafe'), plan: { w: 8, floors: 2 }, knobs: HOUSE },
  post: { name: 'Bureau des colis', draw: front('post'), plan: { w: 8, floors: 3 }, knobs: HOUSE },
  arcade: { name: 'Maison sur arcades', draw: front('arcade'), plan: { w: 13, floors: 4 }, knobs: HOUSE },
  warehouse: { name: 'Entrepôt', draw: (b, p) => made.warehouse(b, p.w, p.d, 5.6, p.hue), plan: { w: 16, d: 11 }, knobs: ['w', 'd'] },
  market: { name: 'Marché couvert', draw: (b, p) => made.market(b, p.w, p.d), plan: { w: 12, d: 9 }, knobs: ['w', 'd'] },
  greenhouse: { name: 'Serre', draw: (b, p) => made.greenhouse(b, p.d, p.w * 0.6), plan: { w: 10, d: 14 }, knobs: ['w', 'd'] },
  fountain: { name: 'Fontaine', draw: (b) => made.fountain(b) },
  collector: { name: 'Coupelle à rosée', draw: (b) => made.collector(b) },
  corolla: { name: 'Collecteur de La Corolle', draw: (b) => made.collector(b, 46, 15, 6) },
  tower: { name: 'Château d’eau', draw: (b) => made.waterTower(b) },
  street: { name: 'Mobilier de rue', draw: (b) => {
    b.at([-5.5, 0, 0], 0, () => parts.rootBath(b)); b.at([-2.4, 0, 0], 0, () => parts.lantern(b)); b.at([-0.6, 0, 0], 0, () => parts.pump(b)); b.at([1.4, 0, 0], 0, () => parts.tank(b, 0.8, 1.4, 0.7)); b.at([3.2, 0, 0], 0, () => parts.crate(b, 0.7, parts.PAINT.gold)); b.at([4.2, 0, 0.2], 0, () => parts.barrel(b)); b.at([5.2, 0, 0], 0, () => parts.tyres(b)); b.at([7.4, 0, 0], 0, () => parts.windmill(b, 5, 1.2));
    parts.pot(b, [-3.6, 0, 0.3], 0.6); parts.pot(b, [0.4, 0, 0.4], 0.5, 'tuft'); parts.garland(b, [-2.4, 4, 0], [7.4, 4, 0]);
    b.at([-8.4, 1.2, 0], -0.7, () => parts.hangingSign(b, 'flower'));
  } },
} satisfies Record<string, Entry>;
export type EntryId = keyof typeof ENTRIES;
