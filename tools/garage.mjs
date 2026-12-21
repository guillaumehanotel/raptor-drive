import { existsSync } from 'node:fs';

/** The vehicles of this machine: the last two are not published (build-buggies.mjs). */
export const GARAGE = ['ranger', 'peugeot', 'harley', 'tuktuk', 'verona', 'vw', 'teemto', 'sandshark', 'hopper']
  .filter((car) => existsSync(new URL(`../public/models/${car}.glb`, import.meta.url)));
