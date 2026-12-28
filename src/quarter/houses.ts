import type { House } from './house';

/** Every house of the quarter: a file of houses/ each, which exports `house`. */
const FILES = import.meta.glob<{ house: House }>('./houses/*.ts');
export const HOUSES: Record<string, () => Promise<House>> = Object.fromEntries(Object.entries(FILES).map(([path, load]) => [path.slice(9, -3), () => load().then((m) => m.house)]));
