import type { P3 } from '../../architecture/mesh';

/**
 * LE BISTROT DES RACINES, in the frame of its site: x to its left (the right hand of whoever comes from the road), z out of its
 * front, y up. The road passes at z = 90, the lane comes from there.
 *
 *            z 90  ═══════ route du Barrage ═══════          the sign and its ladle at the mouth of the lane
 *                      │ lane, seven lanterns │              one chair waits by the fourth
 *            z 26   carts of the guests on both sides
 *            z 12        the great pot, fallen               a chair is under it
 *            z 2…9  terrace: four tables, nine places
 *   windlass x −9.6  │   the counter, the door   │  x 12 the blue main, held by the root, and its basin
 *            z −2    front of the house, two storeys on the left
 *
 * 1. Water: the root squeezes the pipe. Give it its share (its own tap, into its basin) and it lets go; or pull it off with a rope.
 * 2. The pot: it is the lantern and the sign of the place. Turn the windlass, or pull the end of its rope with the truck.
 * 3. Three chairs at the tables, any of the six: thrown about by the wind, one hangs in the root (a spine, the lasso), one is under the pot.
 * In any order. Then the big switch: the light runs along the strings, down the lane, to the road. Somebody comes.
 * 4. The soup, from the counter to the first guest. Afterwards one serves, sits, listens, moves chairs: guests sit where there is one.
 */
export const ROAD = 90;

export const HOUSE = { w: 12.6, h: 4.0, d: 6.4, front: -2.2 } as const;
/** The wide opening of the kitchen, and what one leans on. */
export const HATCH = { x: -1.7, w: 5.0, sill: 0.98, h: 1.6 } as const;
export const DOOR = { x: 3.4, w: 1.15, h: 2.1 } as const;
export const COUNTER = { z: HOUSE.front + 0.32, y: 1.04 } as const;
export const SWITCH: P3 = [2.05, 1.45, HOUSE.front + 0.12];

/** Radius, and where its rim is, fallen and hung. */
export const POT = { r: 1.4, tall: 1.75, down: [-1.2, 0.62, 13.2] as P3, up: [0.2, 6.5, 2.4] as P3, pulley: [0.2, 12.7, 1.4] as P3, lean: 1.15 } as const;
export const WINDLASS: P3 = [-9.6, 0, 5.2];
/** The rope goes round this ring of the root, down to the windlass. */
export const RING: P3 = [-9.6, 7.6, 3.4];
/** Its free end, on the ground, for the hook of a truck. */
export const TAIL: P3 = [-11.6, 0.35, 8.4];

export const PIPE = { x: 12.2, y: 0.62, r: 0.2, tee: 9.6 } as const;
export const VALVES = { house: [PIPE.x, PIPE.y, 3.9] as P3, root: [13.5, PIPE.y, PIPE.tee] as P3 } as const;
/** Where the root holds the pipe. */
export const GRIP: P3 = [PIPE.x, PIPE.y, 1.2];
export const BASIN = { at: [16.4, 0, PIPE.tee] as P3, r: 1.25, h: 0.62 } as const;
/** Water of the house, for whoever is thirsty: a spout on the corner of the terrace. */
export const SPOUT = { at: [7.6, 0, 1.5] as P3, r: 0.8 } as const;

export const TABLES: readonly (readonly [x: number, z: number, places: readonly number[]])[] = [
  [-6.0, 3.4, [0.2, 3.0]], [-2.7, 6.3, [-1.5, 1.4]], [2.0, 6.5, [-1.4, 1.5]], [4.9, 3.3, [-1.3, 0.2, 1.7]],
];
export const TABLE = { r: 0.46, h: 0.68, place: 0.8 } as const;
export const CHAIR = { half: [0.2, 0.42, 0.2] as P3, seat: 0.42, mass: 7, wanted: 3, reach: 1.25 } as const;
/** Every place at a table: [x, z, heading of whoever sits there, table]. */
export const PLACES: readonly (readonly [x: number, z: number, face: number, table: number])[] = TABLES.flatMap(([x, z, turns], table) => turns.map((a) => [x + Math.sin(a) * TABLE.place, z + Math.cos(a) * TABLE.place, a + Math.PI, table] as const));
/** Where the wind left them: [x, y, z, yaw, roll]. The fourth hangs, the fifth is under the pot, the last waits by the lane. */
export const CHAIRS: readonly (readonly [number, number, number, number, number])[] = [
  [-7.9, 0.25, 8.6, 0.7, 1.57], [8.6, 0.25, 8.8, 2.2, -1.57], [2.4, 0.43, 10.6, 2.7, 0], [-10.35, 4.6, 5.6, 0.4, 0.25], [-1.3, 0.43, 13.0, 0.2, 0], [6.0, 0.43, 43.4, -0.5, 0],
];
export const HANGS = 3, UNDER = 4;
/** Along the front, for whoever finds no chair. */
export const BENCH: readonly (readonly [x: number, z: number, face: number])[] = [[-5.0, HOUSE.front + 0.42, 0], [-5.75, HOUSE.front + 0.42, 0]];

/** The lane, from the terrace to the road: x at each z. */
export const lane = (z: number): number => 0.6 + 2.6 * Math.sin((z - 12) * 0.045) * Math.min(1, Math.max(0, (z - 12) / 20));
export const POSTS: readonly (readonly [z: number, side: 1 | -1])[] = [[17, -1], [25.5, 1], [35, -1], [45, 1], [55, -1], [65, 1], [75, -1]];
export const SIGN: P3 = [lane(82) + 7.4, 0, 81];

/** The strings of lamps: from the handle of the pot to these. */
export const STRINGS: readonly P3[] = [[-11.2, 6.2, 4.2], [-5.9, 4.4, -2.0], [5.6, 6.9, -2.3], [12.6, 6.4, 3.4], [6.9, 3.5, 12.2], [-7.2, 3.5, 11.6]];
/** Posts of the yard that hold two of them. */
export const YARD: readonly P3[] = [[6.9, 0, 12.2], [-7.2, 0, 11.6]];

/** Where the odd carts of the guests stand: [x, z, yaw]. */
export const PARK = { gaspard: [-12.6, 18.5, 0.5], philibert: [12.4, 19, -0.7], train: [-9.4, 28, 2.5], dam: [11.2, 29.5, 0.55], gilbert: [-8.3, 12.6, 1.2] } as const;

/** m: the whole place stands that much over the foot of its site, whose ground is never flat. */
export const LIFT = 0.12;
/** The ground along the lane over the foot of the site, as measured in the lab: at x −6 0 6 14, every 5 m from z = 11. */
const MEASURED = [[0, -0.08, -0.07, 0.05], [0, -0.02, 0.02, 0.13], [0.09, 0.15, 0.17, 0.22], [0.24, 0.24, 0.22, 0.26], [0.24, 0.23, 0.15, 0.13], [0.18, 0.14, 0.05, 0.04], [0, 0.04, 0.07, 0.12], [0.03, 0.04, 0.22, 0.26], [0.03, 0.03, 0.32, 0.32], [0.13, 0.06, 0.25, 0.39], [0.14, 0.13, 0.31, 0.38], [0.12, 0.11, 0.27, 0.51], [0.25, 0.22, 0.35, 0.57], [0.29, 0.43, 0.55, 0.68], [0.56, 0.56, 0.66, 0.81], [0.71, 0.72, 0.73, 0.75]], XS = [-6, 0, 6, 14];
export function ground(x: number, z: number): number {
  const row = Math.min(MEASURED.length - 1.001, Math.max(0, (z - 11) / 5)), j = Math.floor(row), v = row - j, i = x < 0 ? 0 : x < 6 ? 1 : 2, u = Math.min(1, Math.max(0, (x - XS[i]) / (XS[i + 1] - XS[i])));
  const on = (k: number): number => MEASURED[k][i] * (1 - u) + MEASURED[k][i + 1] * u;
  return on(j) * (1 - v) + on(j + 1) * v - LIFT;
}
