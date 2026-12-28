import type { P3 } from '../../architecture/mesh';
import { perlin, smoothstep } from '../../noise';

/**
 * Level plan, in the frame of the site: metres, y over the floor of the hall, +z out of the front. The dune comes up to y 7.
 *
 *   0. The roof. In by the broken skylight behind (loft), or by the missing pane of the lantern (straight down on the sand of the hall).
 *   1. The loft, y 4, over the sorting room. A door gives on the gallery, which looks down on the hall. The wheel of the trap is at its end.
 *   2. The hall, y 0, first full of sand up to the gallery. The wheel opens the trap: the sand runs out as from an hourglass, until a mail
 *      bag blocks it. Pulled out, the rest goes: counter, Léonie, the telephone booth, the door of the sorting room.
 *   3. The sorting room, y 0, behind a guillotine door: its own sand runs out by it. An envelope as big as a door hides the parcel lift.
 *   4. The cellar, y -4.9: by the lift, or straight down the trap. « La Soufflante » swallows the sand and blows it back up through the trap,
 *      the hall and the lantern. That is the way out.
 */
export const DUNE = 7;
/** Inner faces. */
export const HALL = { x0: -6, x1: 6, z0: -4, z1: 5, top: 7.4 } as const;
export const BACK = { x0: -6, x1: 6, z0: -9.6, z1: -4.6 } as const;
export const OUT = { x: 7, z0: -10.6, z1: 6 } as const;
export const LOFT = 4, CELLAR = -4.9, CEIL = -0.55;
export const RIDGE = { z: 0.5, y: 10.4, slope: 0.545 } as const;
/** Top of the tiles over a place. */
export const roofAt = (z: number): number => RIDGE.y - Math.abs(z - RIDGE.z) * RIDGE.slope;

export const TRAP = { x: 0, z: 0.6, half: 1.05 } as const;
export const LANTERN = { x: 0, z: 0.6, r: 1.95, sill: 10.15, top: 12.7 } as const;
export const SKYLIGHT = { x: -2.9, z: -5.9, w: 1.7, d: 1.5 } as const;
export const TOWER = { x: -8.9, z: 3.1, w: 3.6, top: 17.2, dial: 14.6, r: 1.28, lean: 0.055 } as const;
/** The telegraph, from the house to the road. */
export const POLES = [[13, 9.5], [25, 24], [38, 40], [50.5, 55.5]] as const;
/** m, up to the arm that holds the wires. */
export const POLE = 6.4;
/** Colour of the sand that came in. */
export const SAND = 0xc99a63;
export const GALLERY = { z: -2.6, thick: 0.28 } as const;
export const STAIRS = { x0: -6, x1: -4.85, z0: 3.9, z1: -2.6 } as const;
export const stairAt = (z: number): number => ((STAIRS.z0 - z) / (STAIRS.z0 - STAIRS.z1)) * LOFT;
/** Doors through the wall behind the hall: to the loft, and to the sorting room. */
export const LANDING = { x: -1.2, w: 1.35, h: 2.2 } as const;
export const SLUICE = { x: -3.4, w: 1.6, h: 2.35 } as const;
export const SORTING = { x0: -6, x1: 1.4, z0: -9.6, z1: -4.6, top: 3.6 } as const;
export const LIFT = { x: 2.6, z: -6.6, half: 0.92 } as const;
export const WELL = { x: 4.95, z: -8.35, half: 0.7 } as const;
export const COUNTER = { x0: -2.2, x1: 6, z: -1.6, deep: 0.62, h: 1.08 } as const;
export const BOOTH = { x: 5.25, z: 2.3, half: 0.62, h: 2.45 } as const;
/** On her high stool: her face is in the arch of the window. */
export const LEONIE: P3 = [1.5, 0.98, -2.45];

/** On the counter, before her window. */
export const BELL: P3 = [1.94, COUNTER.h, COUNTER.z - 0.02];

export const WHEEL: P3 = [5.0, LOFT + 1.05, -3.86];
export const CRANK: P3 = [-2.15, 1.15, -3.9];
export const BLOWER: P3 = [-3.1, CELLAR, -6.6];
export const LEVER: P3 = [-1.0, CELLAR, -5.5];

/** The eight of src/lore/missions.ts: where each lies, and where one stands to take it. */
export const LETTERS: Readonly<Record<string, { at: P3; from: P3; reach?: number; /** yaw, pitch, roll. */ turn: P3 }>> = {
  'letter-mill': { at: [-4.7, 6.08, -5.68], from: [-4.7, LOFT, -6.2], reach: 2.1, turn: [Math.PI, 0, 0.12] },
  'letter-rosa': { at: [3.0, 4.75, 4.86], from: [3.0, 3.7, 4.2], reach: 2.3, turn: [Math.PI, 0, -0.08] },
  'letter-baker': { at: [-1.05, 1.13, -1.68], from: [-1.05, 0, -1.0], turn: [0.3, -Math.PI / 2, 0] },
  'letter-dede': { at: [5.62, 1.14, 2.52], from: [4.95, 0, 2.3], reach: 1.5, turn: [-Math.PI / 2, -0.25, 0] },
  'letter-train': { at: [-4.91, 0, -6.8], from: [-4.6, 0, -6.3], turn: [0.3, 0, 0] },
  'letter-sea': { at: [1.12, 0.92, -6.6], from: [0.5, 0, -6.6], reach: 2.1, turn: [-Math.PI / 2, -0.09, 0] },
  'letter-dam': { at: [LIFT.x + 0.2, CELLAR + 0.16, LIFT.z - 0.1], from: [LIFT.x - 0.4, CELLAR + 0.1, LIFT.z], reach: 1.9, turn: [-1.3, -Math.PI / 2, 0] },
  'letter-soil': { at: [WELL.x - 0.3, CELLAR + 0.3, WELL.z + 0.42], from: [WELL.x - 0.35, CELLAR, WELL.z + 0.95], reach: 1.35, turn: [-0.3, -0.9, 0] },
};

const hump = (x: number, z: number, cx: number, cz: number, wx: number, wz: number): number => Math.exp(-(((x - cx) / wx) ** 2) - ((z - cz) / wz) ** 2);
/** The sand outside. The wind dug in front of the sign, and leans on the side of the tower. */
export function dune(x: number, z: number): number {
  const front = hump(x, z, 0.4, 8.8, 7.2, z < 8.8 ? 3.3 : 6.4) /* long towards the road: a truck that fell in comes out by itself */, behind = smoothstep(-5, -11, z) * smoothstep(13, 7, Math.abs(x));
  return DUNE - 3.05 * front - 0.95 * behind + 0.75 * hump(x, z, 9.6, 0.5, 3.4, 6) + 0.9 * hump(x, z, -12.6, 2.2, 3, 4.5) - 0.5 * hump(x, z, -8.6, 7.4, 2.6, 2) + 0.5 * hump(x, z, 2, 17, 12, 4)
    + 0.5 * perlin(x / 13 + 3.1, z / 11, 61) + 0.07 * Math.sin(x * 1.15 + z * 2.4 + 2.2 * perlin(x / 5, z / 5, 62));
}
/** Inside the walls there is no dune: the ground is under the cellar. A little wider than the rooms, so that its edge is lost in the walls. `filled`: for who draws it from afar. */
const WALL = 0.72;
export const inPit = (x: number, z: number): boolean => Math.abs(x) < HALL.x1 + WALL && z > BACK.z0 - WALL && z < HALL.z1 + WALL;
export const postLand = (x: number, z: number, filled = false): number => (!filled && inPit(x, z) ? CELLAR - 0.3 : dune(x, z));
