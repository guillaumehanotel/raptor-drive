import type { Source } from '../quarter/models';

/**
 * What tools/build-quarter.mjs sculpts for the situations of the canton: `node tools/build-quarter.mjs 'stories.mill.*'`.
 * Each has its own file: src/stories/<id>/models.ts, which exports MODELS, its names starting with `stories.<id>.`.
 */
const FOUND = import.meta.glob<{ MODELS: Record<string, () => Promise<Source>> }>('./*/models.ts', { eager: true });
export const MODELS: Record<string, () => Promise<Source>> = Object.assign({}, ...Object.values(FOUND).map((one) => one.MODELS));
