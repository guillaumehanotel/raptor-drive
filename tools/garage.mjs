import { existsSync } from 'node:fs';

/** The vehicles of this machine: the last three are not published (build-buggies.mjs, build-cars.mjs). */
export const GARAGE = ['ranger', 'peugeot', 'harley', 'tuktuk', 'verona', 'vw', 'teemto', 'multipla', 'batmobile', 'impala', 'sandshark', 'hopper', 'delorean']
  .filter((car) => existsSync(new URL(`../public/models/${car}.glb`, import.meta.url)));
