import type { Car } from '../../vehicle';
import './driving.css';

/** Mean speeds, m/s: `node tools/check-driving-lab.mjs measure`. `road`: asphalt with wide bends; `bends`: the winding one; `sand`: straight on, over soft hills. `Tank`: with the boost of the sober tank whenever there is some; `Endless`: whenever it helps. */
export type Ground = 'road' | 'bends' | 'sand';
export type Pace = Record<Ground | `${Ground}Tank` | `${Ground}Endless`, number>;
export const PACES: Partial<Record<Car, Pace>> = {
  citroen: { road: 31.8, roadTank: 37.5, roadEndless: 48.1, bends: 30.3, bendsTank: 34.9, bendsEndless: 38.5, sand: 29.5, sandTank: 34.8, sandEndless: 54.9 },
  vw: { road: 35.6, roadTank: 39.5, roadEndless: 50.7, bends: 33.3, bendsTank: 38.8, bendsEndless: 41.3, sand: 33.7, sandTank: 38.4, sandEndless: 54.9 },
  landcruiser: { road: 38.1, roadTank: 43.1, roadEndless: 51.9, bends: 35.9, bendsTank: 40.3, bendsEndless: 41.6, sand: 37.7, sandTank: 42.8, sandEndless: 58.1 },
  gti: { road: 50.6, roadTank: 55.4, roadEndless: 60.4, bends: 42.6, bendsTank: 45, bendsEndless: 45.6, sand: 49.8, sandTank: 55.3, sandEndless: 65.5 },
  ranger: { road: 51.7, roadTank: 57.4, roadEndless: 62.4, bends: 42.3, bendsTank: 47.9, bendsEndless: 47.9, sand: 53.5, sandTank: 60.5, sandEndless: 68.3 },
  sv650: { road: 53.5, roadTank: 61.6, roadEndless: 60.1, bends: 43.7, bendsTank: 44.7, bendsEndless: 44.9, sand: 58.8, sandTank: 65.8, sandEndless: 69.9 },
};

export const SIZES = [24, 36, 48, 60]; // km a side
export const DENSITIES: [id: string, label: string, places: number][] = [['towns', '21 villes et villages', 21], ['relays', '+ 40 relais', 61], ['all', '+ 120 petits lieux', 181]];
export const DETOUR = 1.25; // km of road for one as the crow flies

/** km from a place to the next one, when `places` of them share a square of `side` km. */
export const gapOf = (side: number, places: number): number => Math.sqrt((side * side) / places);
