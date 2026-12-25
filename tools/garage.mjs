import { existsSync } from 'node:fs';

/** The vehicles of this machine: a clone may miss some model files. */
export const GARAGE = ['landcruiser', 'ranger', 'peugeot', 'tuktuk', 'verona', 'vw', 'teemto', 'multipla', 'batmobile', 'impala', 'sandshark', 'hopper', 'delorean', 'citroen', 'sv650', 'gti', 'nissan', 'forklift', 'boomlift']
  .filter((car) => existsSync(new URL(`../public/models/${car}.glb`, import.meta.url)));
