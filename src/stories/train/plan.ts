import type { P3 } from '../../architecture/mesh';

/**
 * The last noon train, in the cutting of the canyon. `s`: m along the rail `voie-du-midi`, the engine ahead.
 *
 *   s 2368 ─ 7 ─ 6 ─ [5 leans] ─ 4 ─ 3 ─ tender ─ engine ─ 2461 ── the cutting ── 2530 [the rocks, the beam] ── 3040 the bridge
 *
 * What holds it back, in any order:
 *   the rocks  a beam and three rocks on the rail, where the cutting opens. The winch of the truck, from the open ground ahead.
 *   car five   it leans toward the road, on the side of its suitcases. The ring of its roof pulled from the cliff side with the winch;
 *              or its suitcases carried to the other side, by hand: it stands up by itself.
 *   the water  the arm of the water tower is rusted aside. The lasso from the roof of the tender, then the chain.
 * On the way, aboard: the lady who knits car seven, the carpet of car six, the crate of the Company in car five, the lunch of car four,
 * the greenhouse of car three. Then the cord of the whistle: the train really leaves, and one is on it, or beside it.
 *
 * Frame of a car: the rail under its middle at the origin, z ahead, x to its left, which is the side of the road; -x is the cliff.
 */
export const CARS = { count: 7, pitch: 13.4, five: 4 } as const; // `five` counts from the engine, 0
/** m, of a carriage: half of its box, of its platforms; its floor over the rail, its ceiling over the floor; half its width inside. */
export const CAR = { half: 4.9, end: 6.7, floor: 1.15, high: 2.6, wide: 1.45, wall: 0.12, door: 1.34, doorHigh: 2.12, stairs: [5.12, 6.46] } as const;
/** The windows, along the wall. */
export const PANES = { count: 5, each: 1.84, w: 1.32, sill: 0.86, h: 1.12 } as const;
export const pane = (k: number): number => (k - (PANES.count - 1) / 2) * PANES.each;
/** Rad it leans, and where it turns: on the rail of the cliff side. */
/** `light`: the part of it that is left when its load is almost even; `ease`: rad/s, it rises without a leap that would throw it over. */
export const LEAN = { most: 0.19, light: 0.6, ease: 0.03, pivot: -0.76, over: 0.25 } as const;
/** The wide step by which one goes up. */
export const STEP = 0.42;
export const RAIL_TOP = 0.34;
export const GAUGE = 0.72;

export const ENGINE = { cab: [-5.6, -2.7], floor: 1.4, wide: 1.4, roof: 3.75, nose: 6.4, boiler: { y: 2.5, r: 1.02 }, stack: [0, 5.35, 4.35] } as const;
export const TENDER = { half: 4.7, top: 2.72, hatch: [0, 2.72, -2.1], step: 1.95 } as const;
/** The cord of the whistle, in the cab, and where Célestin eats. */
export const CORD: P3 = [-0.85, 3.05, -3.2];
export const TABLE: P3 = [0.62, ENGINE.floor, -4.7];

/** Where Pete can put a hook on car five, and what it is worth. `side`: 1 = the road. */
export const RINGS: { at: P3; name: string }[] = [
  { at: [-1.62, 3.72, 0], name: 'à l’anneau du toit' }, { at: [1.62, 3.72, 0], name: 'à l’anneau du toit' },
  { at: [-1.6, 0.88, 3.3], name: 'au châssis' }, { at: [1.6, 0.88, 3.3], name: 'au châssis' },
];
/** N·m: what keeps it down. `bag`: for each suitcase, per metre off the middle; the crate counts for two. `turn`: kg·m². */
/** `full`: about what it is with every suitcase on the side of the road. `own` low enough for four suitcases out of five, roughly put down, to be enough. */
export const HEEL = { own: 1200, bag: 3300, full: 26200, turn: 9000, damp: 9000 } as const;
/** The suitcases, on the side of the road, in the frame of the car: middle, and half their size. */
export const BAGS: { at: P3; half: P3; color: number; name: string }[] = [
  { at: [1.12, 0.32, -3.6], half: [0.2, 0.3, 0.42], color: 0x8b4a32, name: 'la valise' },
  { at: [1.1, 0.27, -2.5], half: [0.2, 0.25, 0.36], color: 0x3f6f74, name: 'la valise' },
  { at: [1.14, 0.36, 0.55], half: [0.21, 0.34, 0.46], color: 0xb98a3e, name: 'la malle' },
  { at: [1.1, 0.29, 1.75], half: [0.2, 0.27, 0.38], color: 0x6b7a4a, name: 'la valise' },
  { at: [1.12, 0.3, 2.9], half: [0.21, 0.28, 0.4], color: 0x7a4f6a, name: 'la valise' },
];
/** The crate of the Company, by the windows of the road. */
export const CRATE = { at: [1.0, 0.36, -1.15] as P3, half: [0.36, 0.34, 0.46] as P3 };

/** The rocks and the beam: along the rail, to its right (the cliff), over the rail, how big, how heavy. */
export const FALL = { from: 2536, to: 2546, clear: 2.75 } as const;
export const ROCKS: { s: number; off: number; r: number; mass: number; seed: number }[] = [
  { s: 2538.2, off: 0.75, r: 1.3, mass: 640, seed: 1 }, { s: 2541.6, off: -1.0, r: 1.0, mass: 420, seed: 2 }, { s: 2541.2, off: 1.5, r: 0.88, mass: 330, seed: 3 },
];
export const BEAM = { s: 2543.7, off: 0.2, half: [3.3, 0.2, 0.22] as P3, mass: 220, turn: 0.16 } as const;

/** The water tower: beside the hatch of the tender, on the side of the road. In its own frame: z along the rail, x toward the rail is -x… the arm turns about `pivot`. */
export const TOWER = { s: 2408 + 2.5 * CARS.pitch - 2.1, off: -6.2, high: 5.9, r: 1.95, tall: 2.7 } as const;
export const ARM = { long: 4.6, y: 5.55, out: 1.6, stuck: 1.42, rust: 1500, turn: 2600 } as const; // N·m to move it, kg·m²
/** s of water to wake the boiler. */
export const FILL = 7;

/** m the train runs, and how. */
export const RUN = { long: 640, speed: 9, start: 0.55, stop: 0.75 } as const;
export const PARK = 'gone';
/** Where the poses of the canton go on after the cars: the tower. */
export const TOWER_POSE = 7;

/** The smoke of the kitchen, out of the pipe on the roof of the cab: it leans with the wind, and swells, and is gone. Pace in puffs per second. */
export const PLUME = { count: 30, from: [-0.55, 4.6, -4.6] as P3, high: 74, pace: 0.42 } as const;
/** At `t` of its way, 0 to 1: x, y, z in the frame of the engine, its size in m, its turn. `k` tells one puff from another. */
export function puffAt(t: number, k: number): readonly [number, number, number, number, number] {
  const [x, y, z] = PLUME.from, own = Math.sin(k * 12.9898) * 43758.5453, dice = own - Math.floor(own), wave = Math.sin(t * 7 + 0.6) * 2.6 * t, end = Math.min(1, (1 - t) / 0.22);
  return [x + wave + (dice - 0.5) * 2.4 * t, y + PLUME.high * t ** 1.35, z - 15 * t * t + Math.cos(t * 5) * 1.4 * t, (0.22 + 4.7 * t ** 0.78) * (0.85 + 0.3 * dice) * end * (2 - end), k * 2.4];
}
