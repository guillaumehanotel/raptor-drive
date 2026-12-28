import type { Car } from './vehicle';

/** Out of 10, in this order. Written by `RATINGS=1 node tools/test-vehicles.mjs`, never by hand. */
export const RATED = ['Vitesse', 'Accélération', 'Maniabilité', 'Tout-terrain', 'Cascades'] as const;
export const RATINGS: Partial<Record<Car, readonly number[]>> = {
  oldtimer: [4, 6, 5, 8, 4],
  landcruiser: [4, 7, 5, 8, 3],
  ranger: [5, 8, 7, 6, 4],
  peugeot: [5, 7, 8, 3, 5],
  tuktuk: [3, 5, 8, 4, 6],
  verona: [1, 1, 8, 1, 10],
  vw: [3, 5, 3, 3, 5],
  teemto: [10, 10, 6, 10, 2],
  multipla: [5, 9, 9, 6, 4],
  barbie: [6, 9, 8, 5, 7],
  impala: [6, 8, 4, 5, 5],
  sandshark: [6, 8, 7, 8, 3],
  delorean: [6, 6, 6, 4, 5],
  citroen: [3, 4, 5, 2, 5],
  sv650: [6, 9, 9, 6, 7],
  gti: [5, 8, 10, 6, 4],
  nissan: [5, 8, 8, 5, 5],
  forklift: [2, 4, 5, 4, 4],
  boomlift: [1, 3, 1, 6, 1],
};
