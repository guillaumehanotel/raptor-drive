import type { CLIMATES } from '../atlas';
export type { Landform } from '../biomes';
export type Climate = typeof CLIMATES[number];

const clamp = (t: number) => Math.max(0, Math.min(1, t));
/** 1 inside the hours, 0 outside, and in between for an hour around. Goes past midnight. */
export function during(hour: number, from: number, to: number): number {
  const length = (((to - from) % 24) + 24) % 24, into = (((hour - from) % 24) + 24) % 24;
  return into <= length ? 1 : Math.max(clamp(1 - (into - length)), clamp(1 - (24 - into)));
}
export const nightAt = (hour: number): number => during(hour, 20, 5);
/** Between two values, gently. */
export const smooth = (a: number, b: number, t: number): number => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export { clamp };
