/** The plans of La Corolle one can open: the one that was kept, the three that were weighed against it, the one it replaces. */
export const PLANS: [id: string, name: string][] = [['corolle-191', 'V19.1 · le plan retenu'], ['corolle-a', 'A · La Fleur'], ['corolle-b', 'B · Les Paliers'], ['corolle-c', 'C · Les Bourgs'], ['corolle', 'V19 · l’ancien plan']];

/** m/s. Pete as the game moves him; the truck as a town lets it go, by what it rolls on. */
export const PACE = { walk: 1.8, run: 4.2, sprint: 7 };
export const DRIVE: Record<string, number> = { road: 16, street: 9, lane: 5, bridge: 9, ramp: 5, tunnel: 9 };

/** Viewpoints kept from a visit, so that one comes back to them: in the browser, a town a list. */
export interface Kept { name: string; x: number; z: number; y: number; heading: number; mode: string }
const key = (plan: string): string => `jpl-corolle-views-${plan}`;
export const keptViews = (plan: string): Kept[] => { try { return JSON.parse(localStorage.getItem(key(plan)) ?? '[]') as Kept[]; } catch { return []; } };
export const keepView = (plan: string, view: Kept): void => localStorage.setItem(key(plan), JSON.stringify([...keptViews(plan), view].slice(-24)));
export const dropView = (plan: string, index: number): void => localStorage.setItem(key(plan), JSON.stringify(keptViews(plan).filter((_, k) => k !== index)));
export const visitLink = (plan: string, x: number, z: number, mode: string, y?: number, heading?: number): string => `?corolle-lab&plan=${plan}&visit=${Math.round(x)},${Math.round(z)}${y === undefined ? '' : `,${Math.round(y * 10) / 10}`}&mode=${mode}${heading === undefined ? '' : `&heading=${Math.round(heading * 100) / 100}`}`;
