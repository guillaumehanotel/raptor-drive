import type { P3 } from '../../architecture/mesh';

/**
 * Level plan, in the frame of the site: metres, y over the yard, +z towards the road, +x to the right of whoever comes from it.
 * `a`: rad about the tower, 0 = front, towards +x.
 *
 *   0. The yard. The sails furrow the sand along z = 8. Seen from the road they come out of it on the right and go back in on the left.
 *   1. The attic, y 0.6: one walks on the vault. In by the skylight (right), out by the window where the root hangs (left): that is where a truck pulls.
 *      The stairs hang under their own slope: the foot is broken, one gets on it at 3.3 m from the sacks, off the taut cloth, or by the ring.
 *   2. The stones, y 7.3: the brake, a window over the sails.
 *   3. The cellar, y 11.2, whose door gives on the gallery: only the sails go up there. The water is in it; the root leaves a hole in its floor.
 */
export const TALL = 15.7, AXLE = 5.4, STONES = 7.3, CELLAR = 11.2, CEILING = 14.3, THICK = 0.5;
/** The tower leans a little: where its middle is at a height. */
export const lean = (y: number): number => 0.035 * (y - AXLE);
/** Outside of the wall. It widens towards what was to be its foot. */
export const outer = (y: number): number => 4.86 + 0.082 * y;
export const inner = (y: number): number => outer(y) - THICK;
export const around = (a: number, r: number, y: number): P3 => [lean(y) + Math.sin(a) * r, y, Math.cos(a) * r];

/** The vault under his feet: a dish. */
export const vault = (r: number): number => 0.42 + 0.33 * Math.min(1.1, r / 4.4) ** 3;
export const SKYLIGHT = { a: 1.6, y: 0.7, w: 1.7, h: 2.5 } as const;
export const HATCH = { a: -1.75, y: 2.5, w: 1.7, h: 1.6 } as const;
export const VIEW = { a: 0.62, y: 7.75, w: 1.35, h: 1.85 } as const;
export const DOOR = { a: 0, y: CELLAR, w: 1.8, h: 2.75 } as const;

/** The stairs, by their under side, which is now the upper one. */
export const RAMP = { from: 3.22, to: 5.24, foot: 2.0, in: 3.25 } as const;
export const rampAt = (a: number): number => 0.75 + ((a - RAMP.foot) / (RAMP.to - RAMP.foot)) * (STONES - 0.75);
/** Where the floor of the stones lets the stairs through. */
export const WELL = { from: 4.12, to: RAMP.to, in: 3.1 } as const;

/** The sails: `z` of the arms and of the boards that hang from them, in front of the gallery. */
export const SAILS = { z: 8.5, boards: 7.72, r: 7.5, long: 8.1, hang: 1.9, speed: 0.26, stuck: 0.42 } as const;
export const BOARD = { w: 1.7, d: 1.0 } as const;
/** m from the axle where a board meets the ground. */
export const LANDING = Math.sqrt(SAILS.r ** 2 - (AXLE - SAILS.hang) ** 2);
export const GALLERY = { from: -0.72, to: 1.25, out: 1.32, front: 7.12 } as const;

export const WHEEL = { z: 1.6, r: 1.45 } as const;
export const SHAFT = { x: 0, z: 0.72 } as const;
export const LEVER: P3 = [2.15, STONES, 2.75];
export const VAT = { x: 0.4, z: -2.75, r: 1.6, h: 1.9 } as const;
export const VALVE: P3 = [0.4, CELLAR + 0.95, -0.72];
export const SACK: P3 = [-1.55, 0, -1.0];
export const HOLE = { x: -1.35, z: 1.95, r: 0.95 } as const;
export const TROUGH: P3 = [9.4, 0, -0.6];
/** Where the root hangs out of the window, and which way it is pulled. */
export const TIP: P3 = [-6.7, 1.7, -1.35];
export const CLOTH: P3 = [0.75, 1.42, -2.0];

/** The root indoors, from the door to the stones, then round the axle and out of the window. */
export const UPPER: P3[] = [[-1.7, 12.0, 6.75], [-0.65, 12.35, 6.55], [0.15, 12.3, 5.6], [0.0, 12.15, 4.2], [-0.75, 11.95, 2.9], [HOLE.x, 11.3, HOLE.z], [-1.45, 10.2, 1.55], [-1.05, 9.2, 0.95], [-1.0, 8.3, 0.75], [-0.75, 7.35, 1.35]];
export const LOWER: P3[] = [[-0.75, 7.35, 1.35], [-0.55, 6.6, 2.3], [0.35, 6.2, 2.5], [0.88, 5.35, 2.6], [0.2, 4.6, 2.75], [-0.72, 4.95, 2.9], [-0.62, 5.95, 3.0], [0.25, 6.2, 3.1], [0.86, 5.3, 3.2], [0.1, 4.55, 3.2], [-0.95, 4.35, 2.7], [-1.35, 4.5, 1.6], [-2.1, 4.2, 0.2], [-3.4, 3.5, -0.7], [-4.7, 3.2, -0.95], [-5.75, 2.9, -1.15], TIP];
/** Its three knots: where a spine goes in. */
export const KNOTS: P3[] = [[0.98, 5.35, 2.95], [-1.45, 4.55, 1.3], [-1.12, 8.75, 0.72]];
