import type { Kind } from './atlas';

/**
 * How a place wants to be met, from generation 4 on: a radar stands on a summit, an oasis hides in a hollow and shows
 * late, the chimneys of a factory are seen first. Only the natural relief is asked, never the ground once the roads
 * are cut in it: that one depends on where the places are.
 */
export interface Composition {
  /** 1 looks for the summits, -1 for the hollows. */
  height: number;
  /** m between the truck and the place when it comes in sight, if one gets there by the road: least and most. */
  reveal: [number, number];
  /** m, height of what one sees of it first. */
  top: number;
  /** The relief it likes around: nothing, something behind it, or a slope that falls away. */
  around: 'open' | 'walled' | 'edge';
}

const FAR = Infinity;
export const COMPOSITIONS: Partial<Record<Kind, Composition>> = {
  radar: { height: 1, reveal: [800, FAR], top: 18, around: 'edge' },
  wind: { height: 0.8, reveal: [900, FAR], top: 45, around: 'open' },
  base: { height: 0.7, reveal: [250, 800], top: 10, around: 'edge' },
  plant: { height: 0, reveal: [700, FAR], top: 30, around: 'open' },
  ruins: { height: -0.2, reveal: [450, FAR], top: 45, around: 'edge' },
  depot: { height: 0, reveal: [350, 900], top: 12, around: 'open' },
  pump: { height: 0, reveal: [300, 900], top: 9, around: 'open' },
  railyard: { height: -0.3, reveal: [250, 800], top: 6, around: 'open' },
  scrapyard: { height: 0, reveal: [150, 600], top: 4, around: 'walled' },
  camp: { height: -0.4, reveal: [0, 320], top: 6, around: 'walled' },
  silo: { height: 0, reveal: [0, 420], top: 5, around: 'open' },
  boneyard: { height: -0.2, reveal: [200, 700], top: 9, around: 'open' },
  pipes: { height: 0, reveal: [150, 600], top: 5, around: 'open' },
  crash: { height: 0.6, reveal: [0, 330], top: 5, around: 'edge' },
  fossil: { height: -0.6, reveal: [0, 380], top: 8, around: 'walled' },
  ships: { height: -1, reveal: [200, 800], top: 9, around: 'open' },
  oasis: { height: -1, reveal: [0, 260], top: 4, around: 'walled' },
  pyramid: { height: -0.5, reveal: [0, 520], top: 50, around: 'walled' },
};

/** The relief around a point of the ground, at two distances. */
export interface Lie {
  /** m above what surrounds it. */
  rise: number;
  /** Mean height of what stands above it, and deepest fall beside it. */
  walls: number;
  drop: number;
}

/** The same, at a glance: the ground around a spot, once and at one distance. To sort many spots before looking closer. */
export function glance(ground: (x: number, z: number) => number, x: number, z: number, here: number): Lie {
  let rise = 0, walls = 0, drop = 0;
  for (let k = 0; k < 6; k++) {
    const h = ground(x + 240 * Math.sin(k * Math.PI / 3), z + 240 * Math.cos(k * Math.PI / 3)) - here;
    rise -= h / 6;
    walls += Math.max(0, h) / 6;
    drop = Math.max(drop, -h);
  }
  return { rise, walls, drop };
}

const RINGS = [170, 340];
export function lieOf(ground: (x: number, z: number) => number, x: number, z: number): Lie {
  const here = ground(x, z);
  let sum = 0, walls = 0, drop = 0;
  for (let k = 0; k < 8; k++) {
    const angle = k * Math.PI / 4;
    let least = 0;
    for (const r of RINGS) {
      const h = ground(x + r * Math.sin(angle), z + r * Math.cos(angle)) - here;
      sum += h / 16;
      walls += Math.max(0, h) / 16;
      least = Math.min(least, h);
    }
    drop = Math.max(drop, -least);
  }
  return { rise: -sum, walls, drop };
}

/** What a place costs a composition for its relief alone, less than 0 when it helps. */
export function lieCost({ height, around }: Composition, { rise, walls, drop }: Lie): number {
  // What wants a real summit, or the bottom of a basin, looks further than a mere bump.
  const reach = Math.abs(height) === 1 ? 30 : 14, wanted = -height * Math.max(-1, Math.min(1, rise / reach)) * (reach === 30 ? 26 : 11);
  return wanted + (around === 'open' ? 0.35 * Math.min(24, walls) : around === 'walled' ? -0.55 * Math.min(18, walls) : -0.3 * Math.min(26, drop));
}

type Spot = { x: number; y: number; z: number };
const EYE = 2.4; // m
const LOOK = 7; // places looked at between the eye and the top

/** Is the top of a place in sight, over the natural ground? */
export function inSight(ground: (x: number, z: number) => number, eye: Spot, top: Spot): boolean {
  for (let k = 1; k <= LOOK; k++) {
    const t = k / (LOOK + 1);
    if (ground(eye.x + (top.x - eye.x) * t, eye.z + (top.z - eye.z) * t) > eye.y + EYE + (top.y - eye.y - EYE) * t) return false;
  }
  return true;
}

/** m from a place when it comes in sight for good, on the way made of `spots`, the farthest first. 0: only once there. */
export function revealed(ground: (x: number, z: number) => number, spots: Spot[], top: Spot): number {
  let from = 0;
  for (let k = spots.length - 1; k >= 0; k--) {
    if (!inSight(ground, spots[k], top)) break;
    from = Math.hypot(spots[k].x - top.x, spots[k].z - top.z);
  }
  return from;
}

export function revealCost({ reveal: [least, most] }: Composition, seen: number): number {
  return Math.min(14, seen < least ? (least - seen) / 60 : seen > most ? (seen - most) / 60 : 0);
}
