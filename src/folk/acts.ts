import type { Frame } from './species';
import type { V3 } from './sculpt';

/** What somebody is doing. Each act is a pose for a moment: hands and feet have a place, the joints follow. */
export type Act = 'stand' | 'walk' | 'carry' | 'talk' | 'wave' | 'knead' | 'serve' | 'wrench' | 'sweep' | 'sit' | 'bathe' | 'watch' | 'fret' | 'water' | 'startle' | 'cheer' | 'sleep';
export interface Pose {
  /** Belly: height change, leans forward and to the side, twist, stretch. */
  up: number; lean: number; tilt: number; twist: number; stretch: number;
  nod: number; turn: number; roll: number;
  left: V3; right: V3;
  /** Feet: place and pitch. */
  footL: V3; footR: V3; toeL: number; toeR: number;
  /** Turn of what is held, about x. */
  hold: number;
  /** Where the elbows go: 0 = down and back, 1 = outward. */
  elbows: number;
}
export const blank = (): Pose => ({ up: 0, lean: 0, tilt: 0, twist: 0, stretch: 0, nod: 0, turn: 0, roll: 0, left: [0, 0, 0], right: [0, 0, 0], footL: [0, 0, 0], footR: [0, 0, 0], toeL: 0, toeR: 0, hold: 0, elbows: 0.3 });

const set = (to: V3, x: number, y: number, z: number): void => { to[0] = x; to[1] = y; to[2] = z; };
/** Quick there, slow back: how a living thing moves. */
const beat = (t: number): number => { const k = t - Math.floor(t); return k < 0.28 ? Math.sin((k / 0.28) * Math.PI * 0.5) : 0.5 + 0.5 * Math.cos(((k - 0.28) / 0.72) * Math.PI); };
const { sin, cos, max, min, abs, PI } = Math;

/** `t`: seconds, own to each. `stride`: rad, of the steps. `pace`: 0 standing, 1 walking. `whim`: 0..1, own to each. */
export function pose(to: Pose, act: Act, t: number, { hip, shoulder: [sx, sy, sz], arm: [upper, fore], belly }: Frame, stride: number, pace: number, whim: number, holds: boolean): void {
  const breath = sin(t * (1.5 + whim * 0.5)), long = upper + fore, down = sy - long * 0.97, front = belly + 0.1, hold = sy - long * 0.42;
  to.up = 0.004 * breath; to.stretch = 0.012 * breath; to.lean = 0; to.tilt = 0.02 * sin(t * 0.7 + whim * 9); to.twist = 0; to.nod = 0; to.turn = 0; to.roll = 0; to.hold = 0; to.elbows = 0.3; to.toeL = to.toeR = 0;
  set(to.left, sx + 0.05, down, sz + 0.03); set(to.right, -sx - 0.05, down, sz + 0.03);
  set(to.footL, hip[0], 0, 0.0); set(to.footR, -hip[0], 0, 0);
  const step = (): void => {
    const reach = min(0.24, hip[1] * 0.75) * pace;
    for (const [foot, phase, key] of [[to.footL, stride, 'toeL'], [to.footR, stride + PI, 'toeR']] as const) {
      const c = cos(phase), s = sin(phase);
      foot[2] = c * reach; foot[1] = max(0, -s) * 0.085 * pace; foot[0] *= 0.75;
      to[key] = pace * (s < 0 ? 0.55 * -s * (c < 0 ? 1 : -0.5) : 0);
    }
    to.up += (0.022 * abs(sin(stride)) - 0.012) * pace; to.stretch += 0.02 * pace * cos(stride * 2); to.tilt += 0.07 * pace * sin(stride); to.twist = -0.13 * pace * cos(stride); to.lean = 0.07 * pace; to.roll = -0.05 * pace * sin(stride);
    const swing = 0.62 * long * pace * cos(stride);
    to.left[2] -= swing; to.right[2] += swing; to.left[1] += abs(swing) * 0.32; to.right[1] += abs(swing) * 0.32;
  };
  const both = (y: number, z: number, wide: number): void => { set(to.left, wide, y, z); set(to.right, -wide, y, z); to.elbows = 0.55; };
  switch (act) {
    case 'walk': step(); break;
    case 'carry': step(); both(hold + 0.012 * sin(stride * 2) * pace, front, holds ? 0.17 : 0.12); to.lean = -0.05; break;
    case 'talk': {
      const own = sin(t * 0.55 + whim * 6), says = own > -0.15 ? 1 : 0.12, k = beat(t * 0.9 + whim), l = beat(t * 0.72 + whim * 3 + 0.4);
      set(to.right, -sx - 0.02, down + long * (0.35 + 0.5 * k) * says, sz + 0.1 + long * 0.45 * says); set(to.left, sx + 0.03, down + long * (0.2 + 0.4 * l) * says * 0.8, sz + 0.05 + long * 0.35 * says);
      to.nod = 0.06 * sin(t * 3.1) * says; to.roll = 0.06 * sin(t * 1.1 + whim * 5); to.lean = 0.03 + 0.03 * k * says; to.twist = 0.07 * sin(t * 0.8); to.stretch += 0.02 * k * says; break;
    }
    case 'wave': { set(to.right, -sx - 0.16 - 0.08 * sin(t * 9), sy + long * 0.86, sz + 0.06); to.roll = -0.1; to.stretch += 0.035; to.up += 0.012 * abs(sin(t * 4.5)); to.tilt = 0.08; to.elbows = 0.9; break; }
    case 'knead': { const k = sin(t * 5.2); set(to.left, 0.1, hold - 0.05 - 0.045 * k, front + 0.09 + 0.05 * k); set(to.right, -0.1, hold - 0.05 + 0.045 * k, front + 0.09 - 0.05 * k); to.lean = 0.13 + 0.03 * sin(t * 10.4); to.nod = 0.16; to.twist = 0.07 * k; to.elbows = 0.7; break; }
    case 'serve': { const k = 0.5 + 0.5 * sin(t * 0.9 + whim * 4); both(hold + 0.03 * k, front + 0.07 + 0.09 * k, 0.15); to.lean = 0.05 + 0.08 * k; to.nod = -0.05; to.roll = 0.08 * sin(t * 1.3); break; }
    case 'wrench': { const k = beat(t * 1.15); set(to.right, -0.1 - 0.05 * k, hold - 0.14 - 0.13 * k, front + 0.1); set(to.left, 0.19, hold - 0.1, front + 0.05); to.lean = 0.24 + 0.04 * k; to.up = -0.03 - 0.012 * k; to.twist = 0.16 * k; to.nod = 0.12; to.hold = 0.9 * k - 0.3; to.elbows = 0.8; break; }
    case 'sweep': { const k = sin(t * 2.4); set(to.right, -0.05 + 0.1 * k, hold + 0.12, front - 0.02); set(to.left, 0.07 + 0.17 * k, hold - 0.12, front + 0.05); to.twist = 0.24 * k; to.lean = 0.12; to.tilt = 0.05 * k; to.nod = 0.13; to.hold = 0.1; to.elbows = 0.7; break; }
    case 'water': { set(to.right, -0.08, hold - 0.02, front + 0.07); set(to.left, 0.06, hold + 0.05, front + 0.02); to.hold = 0.42 + 0.06 * sin(t * 1.4); to.lean = 0.15; to.nod = 0.15; to.roll = 0.09 * sin(t * 0.6); to.elbows = 0.6; break; }
    case 'sit': case 'bathe': {
      const kick = act === 'bathe' ? 0.05 : 0.03;
      to.up = 0.004 * breath; to.lean = -0.05 + 0.03 * sin(t * 0.5 + whim * 7); to.tilt = 0.035 * sin(t * 0.43 + whim * 3); to.roll = 0.05 * sin(t * 0.61); to.turn = 0.3 * sin(t * 0.21 + whim * 12) ** 3;
      set(to.footL, hip[0] * 1.15, -hip[1] * 0.32 + 0.02 * sin(t * 1.9), hip[1] * 1.02 + kick * sin(t * 1.9)); set(to.footR, -hip[0] * 1.15, -hip[1] * 0.32 + 0.02 * sin(t * 1.9 + 2.4), hip[1] * 1.02 + kick * sin(t * 1.9 + 2.4)); to.toeL = 0.25 * sin(t * 1.9); to.toeR = 0.25 * sin(t * 1.9 + 2.4);
      if (whim < 0.5) { set(to.left, sx + 0.07, hip[1] + 0.02, -0.08); set(to.right, -sx - 0.07, hip[1] + 0.02, -0.08); } else { set(to.left, 0.09, hip[1] + 0.14, belly + 0.05); set(to.right, -0.09, hip[1] + 0.14, belly + 0.05); to.elbows = 0.8; } break;
    }
    case 'watch': { set(to.left, sx * 0.72, hip[1] + 0.22, -0.06); set(to.right, -sx * 0.72, hip[1] + 0.22, -0.06); to.elbows = 1; to.lean = -0.07; to.turn = 0.35 * sin(t * 0.3 + whim * 9) ** 3; to.roll = 0.04 * sin(t * 0.8); break; }
    case 'fret': { const k = sin(t * 6.3); both(sy + long * 0.32 + 0.02 * k, sz + belly * 0.6, sx * 0.9); to.elbows = 1; to.twist = 0.25 * sin(t * 1.7); to.turn = 0.35 * sin(t * 2.3); to.stretch += 0.02 * k; to.up += 0.012 * abs(k); break; }
    case 'startle': { set(to.left, sx + long * 0.7, sy + long * 0.45, sz + 0.05); set(to.right, -sx - long * 0.7, sy + long * 0.45, sz + 0.05); to.stretch = 0.09; to.lean = -0.16; to.nod = -0.12; to.elbows = 1; break; }
    case 'cheer': { const k = abs(sin(t * 5)); set(to.left, sx + 0.12, sy + long * 0.86, sz + 0.05); set(to.right, -sx - 0.12, sy + long * 0.86, sz + 0.05); to.up = 0.09 * k; to.footL[1] = to.footR[1] = 0.09 * k; to.stretch = 0.07 * k - 0.02; to.elbows = 0.9; break; }
    case 'sleep': { to.nod = 0.28; to.lean = 0.07; to.stretch = 0.025 * sin(t * 0.9); to.roll = 0.12; break; }
    default: { const k = sin(t * 0.37 + whim * 20); to.turn = 0.28 * k ** 3; to.twist = 0.05 * k; if (whim > 0.6) { set(to.left, 0.09, hip[1] + 0.2, belly + 0.045); set(to.right, -0.09, hip[1] + 0.2, belly + 0.045); to.elbows = 0.8; } }
  }
  if (holds && act !== 'carry' && act !== 'wrench' && act !== 'sweep' && act !== 'water' && act !== 'serve') both(hold, front, 0.17);
}
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** `to` moves toward `next`. */
export function ease(to: Pose, next: Pose, t: number): void {
  for (const key of ['up', 'lean', 'tilt', 'twist', 'stretch', 'nod', 'turn', 'roll', 'toeL', 'toeR', 'hold', 'elbows'] as const) to[key] = lerp(to[key], next[key], t);
  for (const key of ['left', 'right', 'footL', 'footR'] as const) for (let k = 0; k < 3; k++) to[key][k] = lerp(to[key][k], next[key][k], t);
}
