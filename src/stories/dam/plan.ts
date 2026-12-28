import * as THREE from 'three';
import type { P3 } from '../../architecture/mesh';

/**
 * LE BARRAGE QUI AVAIT SOIF. Everything here is in the frame of the dam: its zero is on the road, in the middle of the crest;
 * x goes toward the canyon, z along the crest toward the west, y up. The bed of the canyon is 60 m lower.
 *
 *   z     -205 ............ -17  0  17 ... 43 .. 58 .. 70 ... 97 ...... 130
 *   crest  road from the east |breach|  lift  | desk | arm, gate of the spillway |
 *   -22                       | root | gallery|      |  the spillway: 100 m of   |
 *   -60                    great gate, taproot, basin|  slide down to the bed    |
 *
 * One rule, taught on the crest and varied twice: a thirsty root clenches; give it its share, then pull.
 *   1. Crest: the arm over the road holds the gate of the spillway. Water by hand or by the barrel, then the winch or the lasso.
 *   2. Gallery: a root has shut its fist on the wheel. The water of a tank, turned from the drain to the root. A quarter turn.
 *   3. Bed: that wheel has filled the basin. The truck comes down by the spillway, three heaves, the great gate falls.
 * End: the river is back; Ambroise keeps half of the bucket.
 */
export const BAY = 26.5;
/** Of the crest, which the road bends a little: z, x, y. */
const CREST: readonly P3[] = [[2.68, -1.24, -180], [1.95, -1.08, -156], [1.34, -0.91, -132], [0.84, -0.75, -108], [0.44, -0.58, -84], [0.18, -0.42, -60], [0.03, -0.25, -36], [0, -0.09, -12], [0, -0.03, 12], [-0.09, -0.18, 36], [-0.36, -0.33, 60], [-0.73, -0.47, 84], [-1.18, -0.62, 108], [-1.65, -0.77, 132], [-2.07, -0.92, 156]];
export function crest(z: number): { x: number; y: number; yaw: number } {
  let k = 0;
  while (k + 2 < CREST.length && CREST[k + 1][2] < z) k++;
  const [x0, y0, z0] = CREST[k], [x1, y1, z1] = CREST[k + 1], t = (z - z0) / (z1 - z0);
  return { x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, yaw: Math.atan2(x1 - x0, z1 - z0) };
}
/** The bays, from fin to fin, by their middle: 0 is the one of the breach. */
export const BAYS = [-7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4] as const;
/** m: half of the breach bay, which is wider. */
export const middle = (k: number): number => (k ? Math.sign(k) * (17 + BAY * (Math.abs(k) - 0.5)) : 0);
export const FIN = { half: 2.5, top: 10.6, bend: 14, slope: 0.42 } as const;
/** x of the front of a fin, and of the bottom of a niche, `y` under the crest. */
export const face = (y: number): number => FIN.top + FIN.slope * Math.max(0, -y - FIN.bend);
export const niche = (y: number): number => 3.6 - 0.27 * y;
export const LAKE = -5.8, DEEP = -66, FLOOR = 0.14, EDGE = 10.25; // m: the face of the dry side, the foot, the promenade over the road, its parapet

/** The arm of the root over the road, its fist on the gate. */
/** y of the promenade: the crest goes down toward its two ends, by half a metre at the spillway. */
export const pave = (z: number): number => crest(z).y + FLOOR;
export const ARM = { line: [[-9.5, -9, 57], [-9, -2, 59.5], [-7.4, 4.2, 63], [-3, 7.6, 67.5], [2, 8, 71.5], [6, 6.6, 75], [8.6, 4.0, 78.2], [9.2, 2.1, 81], [9.3, 1.5, 84], [9.1, 1.0, 87.6]] as P3[], thick: [1.15, 0.42], grip: 0.83, reach: 3.4, trough: [7.2, pave(76.2), 76.2] as P3 } as const;
export const GATE = { z: 83.25, wide: 9.4, tall: 2.5 } as const;
export const SLIDE = { z: 83.25, half: 4.7, from: EDGE + 0.2, to: 112, wall: 1.5 } as const;
const PROFILE: number[] = [];
{ let y = -0.2; const ease = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }; for (let x = SLIDE.from; x <= SLIDE.to + 0.5; x += 0.5) { PROFILE.push(y); y -= 0.5 * (0.845 * ease((x - 11.5) / 15) - 0.89 * ease((x - 84) / 25)); } }
/** y of the bottom of the spillway. */
export function slide(x: number): number { const t = Math.min(PROFILE.length - 1.001, Math.max(0, (x - SLIDE.from) / 0.5)), k = Math.floor(t); return PROFILE[k] + (PROFILE[k + 1] - PROFILE[k]) * (t - k); }

/** A cage on two rails: the promenade, the gallery, the bed. */
export const LIFT = { z: 39, half: 1.15, stops: [[11.95, FLOOR - 0.26], [12.6, -22.04], [25.2, -59.34]] as [number, number][], speed: 4.2 } as const;
/** The room in the wall. */
export const ROOM = { x: [-3.6, 7.6], z: [21.6, 37.6], y: -22, high: 5.6, door: 30.2 } as const;
export const BALCONY = { x: 14.6, z: [19.6, 37.75] } as const;
export const WHEEL = { at: [-3.1, -20.35, 26.2] as P3, r: 1.05 } as const;
export const TANK = { at: [-1.9, -22, 35.2] as P3, r: 1.25, h: 3.1 } as const;
/** Of the gutter: from the tank to the fork, then to the drain or to the trough of the root. */
export const GUTTER = { y: -21.35, start: [-0.3, 0, 33.6] as P3, fork: [0.6, 0, 30.2] as P3, drain: [3.9, 0, 32.4] as P3, trough: [-0.9, 0, 26.9] as P3 } as const;
/** The root round the wheel. */
export const FIST = { line: [[-4.4, -17.6, 23.2], [-2.7, -18.2, 24.4], [-2.35, -19.4, 25.3], [-2.4, -21.2, 25.6], [-2.35, -21.45, 26.8], [-2.4, -20.2, 27.3], [-2.4, -19.35, 26.4], [-2.2, -20.0, 25.5], [-2.0, -21.2, 26.0], [-1.5, -21.5, 26.7], [-1.0, -21.25, 26.95]] as P3[], thick: [0.42, 0.16] } as const;

/** The great root, out of the breach, down the wall and across the great gate to the basin. */
export const TAP = { line: [[0, -22.4, 0], [8.5, -21.6, 0.4], [14.5, -24, 1.6], [18.8, -32, -2.4], [21.8, -41, 1.8], [25.6, -50, -2.2], [29.4, -56.4, 2.6], [36, -59.2, 0.6], [44, -60.4, 4.2], [51.5, -60, 6.6], [56.6, -60.5, 8.4], [58.6, -61.6, 9.2]] as P3[], thick: [2.5, 0.42], grip: 0.8, heaves: [2.4, 4.9, 7.6] } as const;
export const PORTAL = { x: 21.5, y: -61, wide: 7.4, tall: 9.4 } as const;
export const BASIN = { at: [59, -62, 9.4] as P3, r: 3.3, h: 1.05 } as const;
/** From the wheel to the basin: what one sees filling from the balcony. */
export const PIPE: readonly P3[] = [[14.9, -23.6, 21.4], [15.4, -25.2, 21.4], [28.4, -56.4, 20.4], [31.5, -57.6, 19.6], [57.5, -57.6, 14.4], [59.2, -57.6, 13.2], [59.2, -57.6, 10.6], [59.2, -58.5, 10.0]];

/** Ambroise: his desk on the crest, his bed in the gallery, where he waits at the end. */
export const DESK = { at: [7.6, 50] as [number, number], face: -Math.PI / 2 - 0.25 } as const;
export const SEAT = { bed: [5.4, ROOM.y, 24.0] as P3, end: [62.6, 0, 3.4] as P3, bucket: [61.4, 0, 4.4] as P3 } as const;
/** Barrel of rain at the foot of the tower. */
export const BARREL = [-7.2, pave(52.4), 52.4] as P3;
export const TOWERS = [52, -70] as const;
/** Rings for the hook, on the face of the wall. */
export const RINGS: readonly P3[] = [[11.6, -4.4, 46.4], [11.6, -5, 16.2], [12.4, -15.2, 40.8], [14.6, -20.6, 18.6], [18.2, -30.5, 40.8], [18.4, -31, 19.4], [22.6, -42, 40.8], [22.8, -42.4, 19.4], [27.4, -52, 30]];
/** Low mouths of the wall, that throw again at the end; m reached by what they throw. */
export const MOUTHS: readonly P3[] = [[17.2, -46, -30.25], [17.2, -46, -56.75], [17.2, -46, 56.75]];
export const LAKE_LEVEL = { dry: -56, full: -43 } as const;
/** Of the river: the lowest ground of the canyon, east of the rail then along it. */
export const RIVER: readonly [number, number][] = [[23, 0], [34, 6], [52, 24], [78, 40], [108, 62], [140, 82], [176, 92], [214, 100], [252, 112], [292, 128], [330, 150], [374, 163], [405, 170], [431, 182]];
/** What the low mouths throw finds its own way to it. */
export const BROOKS: readonly (readonly [number, number])[][] = [[[29, -57], [32, -44], [33, -31], [32, -18], [31, -8], [33, 2]], [[29, 57], [38, 51], [48, 46], [60, 42], [74, 38]]];

/** Somebody's boat, left on the bed three years ago where the river will be. x, z, and how it lies. */
export const BOAT = { at: [60, 28.9] as [number, number], yaw: Math.atan2(26, 16) } as const;

const WAY: readonly [number, number][] = [[118, 84], [120, 58], [104, 38], [84, 14], [66, -6]];

/** Where nothing of the desert stands: the foot of the wall, the way down, the bed of the river. World m, for src/canton/planter.ts. */
export function swept(x: number, z: number, margin: number): boolean {
  const dx = x - 2803.3, dz = z + 5240.5;
  if (dx * dx + dz * dz > 620 * 620) return false;
  const s = Math.sin(-1.41515), c = Math.cos(-1.41515), u = dx * c - dz * s, v = dx * s + dz * c;
  if (u < 0) return false;
  if (u < 86 + margin && v > -44 - margin && v < 34 + margin) return true;
  if (u > 60 && u < 158 + margin && Math.abs(v - 80) < 12 + margin) return true;
  // The river, then the way from the foot of the spillway to the great root.
  for (const [line, half] of [[RIVER, 8], [WAY, 9]] as const) for (let k = 1; k < line.length; k++) {
    const [ax, az] = line[k - 1], [bx, bz] = line[k], ex = bx - ax, ez = bz - az, t = Math.min(1, Math.max(0, ((u - ax) * ex + (v - az) * ez) / (ex * ex + ez * ez)));
    if ((u - ax - ex * t) ** 2 + (v - az - ez * t) ** 2 < (half + margin) ** 2) return true;
  }
  return false;
}

/** The frame of the dam in the world. */
export class Frame {
  readonly quaternion: THREE.Quaternion;
  private readonly s: number; private readonly c: number;
  constructor(readonly at: THREE.Vector3, readonly heading: number) { this.s = Math.sin(heading); this.c = Math.cos(heading); this.quaternion = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), heading); }
  out(x: number, y: number, z: number, to = new THREE.Vector3()): THREE.Vector3 { const { at, s, c } = this; return to.set(at.x + x * c + z * s, at.y + y, at.z - x * s + z * c); }
  in(p: { x: number; y: number; z: number }, to = new THREE.Vector3()): THREE.Vector3 { const { at, s, c } = this, dx = p.x - at.x, dz = p.z - at.z; return to.set(dx * c - dz * s, p.y - at.y, dx * s + dz * c); }
}
