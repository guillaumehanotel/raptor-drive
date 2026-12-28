import type { P3 } from '../../../architecture/mesh';

/**
 * What one only hears of on a chair of the bistro. Each in the frame of a point of its road: x to the left of who drives from
 * its first point, z ahead of them, y over the road.
 *
 * salt    the Cousin's tyre shop, on the shortcut: a cactus of tyres, a till, and sixteen metres before it, across the wheel
 *         tracks, his board of nails. A string goes from the board to the bell of the shop.
 * canyon  under the bridge, where the river ran: a jetty six metres up, a boat on it, a line still in the water that left.
 *         Around it a shoal of tin fish on poles, at the height where they swam.
 * tunnel  lights out, somebody's river runs along the vault: it only shows in the dark.
 */
export const NAILS = { z: -17, half: 1.9 } as const;
export const SHOP = { totem: [9.6, 0, 4.2] as P3, till: [5.9, 0.74, -0.7] as P3, bell: [5.1, 2.3, -0.7] as P3, lean: [6.75, 0.86, -1.5] as P3 } as const;

export const JETTY = { x0: -21.5, x1: -12.4, half: 1.25, y: 5.9 } as const;
export const ROD: P3 = [-9.9, 7.5, 0.2];
/** Where the line goes into the sand, under the end of the rod. */
export const HOOK: P3 = [-9.6, 0.1, 0.4];
/** The shoal: [x, z, y, size, which]. */
export const SHOAL: readonly (readonly [x: number, z: number, y: number, size: number, kind: number])[] = [
  [-7.4, -7.5, 5.0, 1.0, 0], [-6.6, 5.6, 5.7, 0.86, 1], [-8.8, 11.0, 4.7, 1.1, 2], [-12.6, -9.8, 6.1, 1.2, 1], [-13.4, 8.2, 5.4, 0.8, 0], [-16.6, -6.4, 4.6, 0.72, 2], [-17.8, 12.4, 6.2, 1.0, 1], [-10.4, -15.2, 5.6, 0.9, 2],
  [6.6, -10.4, 5.3, 1.05, 2], [8.2, -2.6, 6.0, 0.9, 0], [6.9, 5.8, 4.8, 0.78, 1], [10.8, 9.6, 5.8, 1.25, 0], [12.6, -7.0, 4.7, 0.85, 1], [9.4, 17.0, 5.2, 0.95, 2], [-5.9, 18.6, 5.9, 0.8, 0],
];

/** m along the tunnel, from the point given in index.ts. */
export const VAULT = { from: -78, to: 78, r: 5.45, spring: 2.4, rise: 0.92 } as const;
/** The one that hangs on the wall: [side, m along, y]. */
export const HUNG = { side: 5.2, s: 6, y: 1.75 } as const;
