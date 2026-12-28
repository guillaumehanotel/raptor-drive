import { sketch, seedOf } from './letters';
import type { Sign } from './save';

/**
 * What Pete draws on the map, in units of one point at the usual size. A place is about 56 × 42, its middle on (0, 0).
 * `lines`: pencil. `paint`: the crayons that come once the place lives again.
 */
interface Drawing { lines: string; paint: [crayon: Crayon, path: string][] }
export type Crayon = 'red' | 'blue' | 'green' | 'yellow' | 'brown';

const PLACES: Record<string, Drawing> = {
  // A gable, its door, and the tyre in front of it.
  garage: {
    lines: 'M-24 16L-24 -4L-4 -18L16 -4L16 16M-28 -1L-4 -18L20 -1M-15 16L-15 1L7 1L7 16M-15 6L7 6M-15 11L7 11M-28 16L28 16M23 5C19 5 17 8 17 11C17 14 19 16.500 23 16.500C27 16.500 29 14 29 11C29 8 27 5 23 5ZM23 8.500C21.500 8.500 20.500 9.500 20.500 11C20.500 12.500 21.500 13.500 23 13.500C24.500 13.500 25.500 12.500 25.500 11C25.500 9.500 24.500 8.500 23 8.500ZM-4 -18L-4 -23L3 -21L-4 -19',
    paint: [['yellow', 'M-24 16L-24 -4L-4 -18L16 -4L16 16Z'], ['blue', 'M-15 16L-15 1L7 1L7 16Z'], ['red', 'M-4 -23L3 -21L-4 -19Z']],
  },
  // A big leaf over two pumps.
  'trois-gouttes': {
    lines: 'M-27 -8C-14 -20 14 -21 27 -11C16 -6 -10 -4 -27 -8M-27 -8C-10 -13 10 -15 27 -11M-2 -6L-2 16M2 -6L2 16M-17 16L-17 4L-9 4L-9 16M-15 7L-11 7M-9 8C-5 8 -7 14 -4 13M11 16L11 4L19 4L19 16M13 7L17 7M-27 16L27 16',
    paint: [['green', 'M-27 -8C-14 -20 14 -21 27 -11C16 -6 -10 -4 -27 -8Z'], ['red', 'M-17 16L-17 4L-9 4L-9 16Z'], ['red', 'M11 16L11 4L19 4L19 16Z'], ['blue', 'M-20 -3C-22 1 -18 1 -20 -3ZM23 -6C21 -2 25 -2 23 -6ZM7 -4C5 0 9 0 7 -4Z']],
  },
  // The tower of the town, and its cups.
  corolla: {
    lines: 'M-9 18C-4 8 -4 0 -5 -6M9 18C4 8 4 0 5 -6M-5 -6C-10 -8 -14 -10 -16 -13M5 -6C10 -8 14 -10 16 -13M0 -7L0 -15M-28 -14C-20 -17 -12 -17 -6 -13C-12 -7 -22 -8 -28 -14ZM28 -14C20 -17 12 -17 6 -13C12 -7 22 -8 28 -14ZM-12 -19C-4 -23 4 -23 12 -19C5 -13 -5 -13 -12 -19ZM-28 18L28 18M-24 18L-24 12L-17 12L-17 18M-17 14L-11 14L-11 18M13 18L13 11L20 11L20 18M20 14L26 14L26 18M-22 -9L-22 7M22 -9L22 7',
    paint: [['green', 'M-28 -14C-20 -17 -12 -17 -6 -13C-12 -7 -22 -8 -28 -14ZM28 -14C20 -17 12 -17 6 -13C12 -7 22 -8 28 -14ZM-12 -19C-4 -23 4 -23 12 -19C5 -13 -5 -13 -12 -19Z'], ['red', 'M-24 18L-24 12L-17 12L-17 18ZM13 18L13 11L20 11L20 18Z'], ['blue', 'M-23 -8L-21 -8L-21 9L-23 9ZM21 -8L23 -8L23 9L21 9Z']],
  },
  // Two walls of rock, a house hung on each, a bridge between them, and what is left of the water.
  balcons: {
    lines: 'M-28 16L-28 -23L-15 -23L-12 -12L-16 0L-9 16M28 16L28 -23L16 -23L12 -13L17 2L9 16M-13 -18C-5 -13 5 -13 14 -18M-7 -15.500L-7 -10M0 -14.500L0 -9M7 -15.500L7 -10M-14 -5L-4 -5L-4 4L-14 4M-16 -5L-9 -10L-2 -5M-5 4L-12 11M-10 -2L-7 -2L-7 1L-10 1ZM15 -1L5 -1L5 8L13 8M17 -1L10 -6L3 -1M6 8L11 13M8 2L11 2L11 5L8 5ZM-6 16C-3 14 3 18 6 16',
    paint: [['brown', 'M-28 16L-28 -23L-15 -23L-12 -12L-16 0L-9 16Z'], ['brown', 'M28 16L28 -23L16 -23L12 -13L17 2L9 16Z'], ['red', 'M-14 -5L-4 -5L-4 4L-14 4Z'], ['yellow', 'M15 -1L5 -1L5 8L15 8Z'], ['blue', 'M-9 16L-6 13L6 13L9 16Z']],
  },
  // A cargo on its props, and a stall in its shade.
  'port-a-sec': {
    lines: 'M-28 -11L27 -11L21 4L-21 4ZM-25 -4L24 -4M7 -11L7 -20L20 -20L20 -11M11 -20L11 -26L16 -26L16 -20M10 -16L13 -16M15 -16L18 -16M-17 -11L-17 -24M-17 -22L-5 -11M-17 -22L-26 -11M-15 4L-19 16M15 4L19 16M-9 9L9 9L11 12L-11 12ZM-8 12L-8 16M8 12L8 16M-15 -7.500L-14 -7.500M-8 -7.500L-7 -7.500M-1 -7.500L0 -7.500M-28 16L28 16',
    paint: [['red', 'M-25 -4L24 -4L21 4L-21 4Z'], ['blue', 'M-28 -11L27 -11L24 -4L-25 -4Z'], ['yellow', 'M-9 9L9 9L11 12L-11 12Z'], ['green', 'M7 -11L7 -20L20 -20L20 -11Z']],
  },
  // A tank on legs, three houses.
  'arrose-toi': {
    lines: 'M-10 -20L10 -20L10 -5L-10 -5ZM-12 -20L0 -26L12 -20M-10 -15L10 -15M-10 -10L10 -10M-8 -5L-11 16M8 -5L11 16M-9 5L9 5M0 -5L0 16M-28 16L-28 6L-22 1L-16 6L-16 16M16 16L16 8L21 3L27 8L27 16M-30 16L30 16M-24 16L-24 11L-20 11L-20 16',
    paint: [['red', 'M-10 -20L10 -20L10 -15L-10 -15ZM-10 -10L10 -10L10 -5L-10 -5Z'], ['yellow', 'M-28 16L-28 6L-22 1L-16 6L-16 16ZM16 16L16 8L21 3L27 8L27 16Z'], ['blue', 'M-1.500 -5L1.500 -5L1.500 16L-1.500 16Z']],
  },
  // A tyre which gave up.
  'pneu-creve': {
    lines: 'M-14 12C-24 6 -20 -18 -2 -18C16 -18 20 6 11 12M-14 12C-20 12 -20 16 -14 16L12 16C19 16 18 12 11 12M-14 12L11 12M-2 -10C-9 -10 -12 -5 -11 0C-10 5 -6 7 -2 7C3 7 7 4 7 -1C7 -6 4 -10 -2 -10ZM-2 -5L-2 2M-5 -1L2 -2M-28 16L28 16M18 -10C22 -14 20 -18 24 -20M20 -5C25 -7 25 -11 29 -11',
    paint: [['brown', 'M-14 12C-24 6 -20 -18 -2 -18C16 -18 20 6 11 12ZM-14 12C-20 12 -20 16 -14 16L12 16C19 16 18 12 11 12Z'], ['yellow', 'M-2 -10C-9 -10 -12 -5 -11 0C-10 5 -6 7 -2 7C3 7 7 4 7 -1C7 -6 4 -10 -2 -10Z']],
  },
  // A parasol, one chair in its shade, and a till.
  'ombre-payante': {
    lines: 'M-24 -6C-18 -22 14 -24 20 -8C12 -11 6 -8 3 -6C-4 -9 -10 -7 -13 -4C-17 -7 -21 -7 -24 -6M-1 -20L4 16M-1 -20L-13 -4M-1 -20L3 -6M-16 16L-16 6L-7 6L-7 16M-16 6L-18 -1M17 16L17 7L28 7L28 16M20 7L20 3L26 3L26 7M22 11L25 11M-28 16L30 16',
    paint: [['red', 'M-24 -6C-22 -12 -14 -18 -1 -20L-13 -4C-17 -7 -21 -7 -24 -6ZM-1 -20C10 -20 18 -16 20 -8C12 -11 6 -8 3 -6Z'], ['blue', 'M17 16L17 7L28 7L28 16Z']],
  },
  // The engine, stopped, and the noon over it.
  train: {
    lines: 'M-28 9L-28 -4L-10 -4L-10 9ZM-10 9L-10 -12L4 -12L4 9M-13 -12L7 -12M4 9L4 -5L24 -5C28 -5 28 9 24 9L-28 9M18 -5L17 -15L24 -15L23 -5M-6 -8L0 -8L0 -2L-6 -2ZM-21 9C-25 9 -25 16 -21 16C-17 16 -17 9 -21 9ZM-4 9C-8 9 -8 16 -4 16C0 16 0 9 -4 9ZM10 9C6 9 6 16 10 16C14 16 14 9 10 9ZM21 9C17 9 17 16 21 16C25 16 25 9 21 9ZM-30 16.500L30 16.500M-20 -24C-26 -24 -26 -14 -20 -14C-14 -14 -14 -24 -20 -24ZM-20 -19L-20 -23M-20 -19L-20 -21',
    paint: [['red', 'M-10 9L-10 -12L4 -12L4 9ZM4 9L4 -5L24 -5C28 -5 28 9 24 9Z'], ['brown', 'M-28 9L-28 -4L-10 -4L-10 9Z'], ['yellow', 'M-20 -24C-26 -24 -26 -14 -20 -14C-14 -14 -14 -24 -20 -24Z']],
  },
  // A roof and a clock, out of the sand.
  'poste-engloutie': {
    lines: 'M-28 10C-20 4 -14 8 -9 5C0 0 10 7 17 5C22 4 25 8 30 9M-17 6L-19 -3L15 -7L18 5M-22 -2L-5 -14L17 -8M-8 -13L-9 -23L4 -24L5 -12M-11 -23L-3 -28L6 -25M-2.500 -21C-6 -21 -6 -15 -2.500 -15C1 -15 1 -21 -2.500 -21ZM-2.500 -18L-2.500 -20M-2.500 -18L-1 -18M-12 1L-6 0L-5 4M4 -1L10 -2L11 4M-26 15C-18 11 -10 14 -4 12M4 13C12 10 18 13 26 14',
    paint: [['red', 'M-22 -2L-5 -14L17 -8L15 -7L-19 -3Z'], ['yellow', 'M-28 10C-20 4 -14 8 -9 5C0 0 10 7 17 5C22 4 25 8 30 9L28 17L-26 17Z'], ['blue', 'M-8 -13L-9 -23L4 -24L5 -12Z']],
  },
  // A mill whose sails drag on the ground.
  moulin: {
    lines: 'M-9 -20L9 -20L6 10L-6 10ZM-13 -24L13 -24L9 -20L-9 -20ZM0 6L-24 13M0 6L22 16M0 6L-13 -8M0 6L15 -7M-24 13L-22 8L-5 4M22 16L24 11L6 5M-13 -8L-9 -10L-1 2M15 -7L11 -10L2 1M-3 -14L3 -14L3 -8L-3 -8ZM-28 16L28 16',
    paint: [['yellow', 'M-9 -20L9 -20L6 10L-6 10Z'], ['red', 'M-13 -24L13 -24L9 -20L-9 -20Z'], ['blue', 'M0 6L-24 13L-22 8L-5 4ZM0 6L22 16L24 11L6 5Z']],
  },
  // The wall, and the root that went through to drink.
  barrage: {
    lines: 'M-28 -10L28 -10L22 16L-22 16ZM-28 -14L28 -14L28 -10M-28 -14L-28 -10M-18 -10L-15 16M-6 -10L-5 16M7 -10L6 16M19 -10L16 16M-2 -26C4 -20 -4 -14 2 -8C8 -2 -4 4 3 10C6 13 2 17 6 20M2 -8C10 -6 9 1 15 3M0 0C-7 1 -8 8 -13 9M-22 -14L-22 -18M22 -14L22 -18',
    paint: [['brown', 'M-28 -10L28 -10L22 16L-22 16Z'], ['blue', 'M-26 -20L26 -20L27 -15L-27 -15Z'], ['green', 'M-2 -26C4 -20 -4 -14 2 -8C8 -2 -4 4 3 10L6 10C0 4 12 -2 5 -8C0 -14 8 -20 2 -26Z']],
  },
  // A table under an arch of roots.
  bistrot: {
    lines: 'M-28 16C-24 4 -28 -8 -14 -16C0 -24 16 -22 22 -12C28 -2 22 8 28 16M-22 16C-19 6 -21 -4 -11 -11C0 -17 12 -16 16 -9C20 -2 17 8 21 16M-14 -16C-18 -22 -16 -24 -20 -27M4 -21C6 -25 4 -27 8 -29M-8 5L9 5M0 5L0 16M-5 16L5 16M-4 5L-4 0L1 0L1 5M1 1C4 1 4 4 1 4M-2 -3C-4 -5 0 -6 -2 -9M-15 16L-15 8L-10 8L-10 16M-15 8L-15 2M-28 16L28 16',
    paint: [['brown', 'M-28 16C-24 4 -28 -8 -14 -16C0 -24 16 -22 22 -12C28 -2 22 8 28 16L21 16C17 8 20 -2 16 -9C12 -16 0 -17 -11 -11C-21 -4 -19 6 -22 16Z'], ['yellow', 'M-8 5L9 5L9 7L-8 7ZM-4 5L-4 0L1 0L1 5Z'], ['green', 'M-14 -16C-18 -22 -16 -24 -20 -27C-22 -22 -20 -18 -14 -16Z']],
  },
};
const ALIAS: Record<string, string> = { corolle: 'corolla' };
/** Somewhere without a drawing yet: a house. */
const HOUSE: Drawing = { lines: 'M-16 16L-16 -2L0 -14L16 -2L16 16M-20 1L0 -14L20 1M-5 16L-5 5L4 5L4 16M-28 16L28 16', paint: [['yellow', 'M-16 16L-16 -2L0 -14L16 -2L16 16Z']] };

const known = new Map<string, { lines: string; paint: [Crayon, string][] }>();
export function drawingOf(id: string): { lines: string; paint: [Crayon, string][] } {
  let own = known.get(id);
  if (!own) {
    const { lines, paint } = PLACES[ALIAS[id] ?? id] ?? HOUSE;
    known.set(id, own = { lines: sketch(lines, seedOf(id), 0.45, true), paint: paint.map(([crayon, path], n) => [crayon, scribble(path, seedOf(id) + n)]) });
  }
  return own;
}
/** The shape filled as a child does: it goes over the edge, never exactly on it. */
const scribble = (path: string, seed: number): string => `${sketch(path, seed, 1.1).replace(/(?!^)M/g, 'ZM')}Z`;

/** Seen from afar, not visited. */
export const QUESTION = sketch('M-6 -7C-6 -13 -3 -16 1 -16C5 -16 8 -13 8 -9C8 -3 1 -3 1 4M1 9L1.500 10', 5, 0.35, true);
/** Twice around the place, not very round. */
export const CIRCLE = sketch('M2 -15C-10 -17 -18 -8 -16 2C-14 13 -4 17 5 14C15 11 18 2 14 -7C11 -14 3 -17 -5 -14C-13 -11 -17 -2 -14 6', 9, 0.4);
export const RING = sketch('M4 -28C-16 -32 -32 -15 -29 4C-26 23 -6 31 11 26C28 20 33 2 25 -14C17 -28 0 -32 -14 -25C-28 -17 -32 2 -24 15C-16 28 6 32 18 21C30 10 30 -8 20 -18C14 -24 6 -26 -2 -25', 3, 0.6);
export const VIEW = sketch('M-9 3C-6 -7 6 -7 9 3M0 -9L0 -14M-8 -6L-12 -10M8 -6L12 -10M-13 3L13 3', 4, 0.3);
export const JUMP = sketch('M-15 8L-5 8L2 1L2 8L15 8M-8 -5L-5 -9L1 -10L3 -7L8 -8L9 -4ZM-5 -4C-7 -4 -7 0 -5 0C-3 0 -3 -4 -5 -4ZM6 -5C4 -5 4 -1 6 -1C8 -1 8 -5 6 -5Z', 6, 0.3);
export const POST = { letter: 'M-11 -7.500L11 -7.500L11 7.500L-11 7.500ZM-11 -7.500L0 2L11 -7.500', card: 'M-11 -7.500L11 -7.500L11 7.500L-11 7.500ZM1 -5L1 5', lines: 'M-8 -2L-2 -2M-8 2L-3 2M4 3L8 3', stamp: 'M4.500 -5L8.500 -5L8.500 -.500L4.500 -.500Z' };
export const SIGNS: Record<Sign, string> = {
  cross: sketch('M-9 -9L9 9M9 -9L-9 9', 2, 0.8, true), drop: sketch('M0 -13C6 -4 9 0 8 5C7 12 -7 12 -8 5C-9 0 -5 -5 0 -13Z', 3, 0.5, true),
  star: sketch('M0 -12L3 -3L12 -3L5 2L8 11L0 5L-8 11L-5 2L-12 -3L-3 -3Z', 4, 0.5), skull: sketch('M0 -11L11 9L-11 9ZM0 -4L0 3M0 6L.500 6.500', 5, 0.5, true),
};
/** The postmark of a delivery made: a ring, and the waves of the stamp. */
export const STAMP = { rings: 'M0 -17C-9.400 -17 -17 -9.400 -17 0C-17 9.400 -9.400 17 0 17C9.400 17 17 9.400 17 0C17 -9.400 9.400 -17 0 -17ZM0 -11.500C-6.400 -11.500 -11.500 -6.400 -11.500 0C-11.500 6.400 -6.400 11.500 0 11.500C6.400 11.500 11.500 6.400 11.500 0C11.500 -6.400 6.400 -11.500 0 -11.500Z', waves: 'M19 -9C23 -12 26 -6 30 -9C34 -12 37 -6 41 -9M20 -3C24 -6 27 0 31 -3C35 -6 38 0 42 -3M20 3C24 0 27 6 31 3C35 0 38 6 42 3M19 9C23 6 26 12 30 9C34 6 37 12 41 9' };
/** From an aside to what it speaks of. */
export function arrow(fromX: number, fromY: number, toX: number, toY: number, seed: number): string {
  const dx = toX - fromX, dy = toY - fromY, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, f = (v: number) => v.toFixed(1), bow = l * 0.18 * (seed % 2 ? 1 : -1), mx = fromX + dx / 2 - uy * bow, my = fromY + dy / 2 + ux * bow, hx = toX - mx, hy = toY - my, h = Math.hypot(hx, hy) || 1, ax = hx / h, ay = hy / h;
  return sketch(`M${f(fromX)} ${f(fromY)}C${f(mx)} ${f(my)} ${f(mx)} ${f(my)} ${f(toX)} ${f(toY)}M${f(toX - ax * 5 - ay * 3.4)} ${f(toY - ay * 5 + ax * 3.4)}L${f(toX)} ${f(toY)}L${f(toX - ax * 5 + ay * 3.4)} ${f(toY - ay * 5 - ax * 3.4)}`, seed, 0.3);
}
