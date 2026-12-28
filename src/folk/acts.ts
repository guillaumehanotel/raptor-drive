import type { Frame, Thing } from './species';
import type { V3 } from './sculpt';

/** What somebody is doing. Each act is a pose for a moment: hands and feet have a place, the joints follow. */
export type Act = 'stand' | 'walk' | 'carry' | 'talk' | 'wave' | 'knead' | 'serve' | 'wrench' | 'sweep' | 'sit' | 'bathe' | 'watch' | 'fret' | 'water' | 'startle' | 'cheer' | 'sleep'
  // On the way: a child runs, hops on one root; two share a load.
  | 'run' | 'hop' | 'haul'
  // Between people: who tells, who listens, who sells, who doubts, who gives, who takes.
  | 'haggle' | 'scoff' | 'laugh' | 'offer' | 'take' | 'counter'
  // Seated: on a wall with boots, on the steps with roots in the water, at a bar, asleep on the ground.
  | 'chat' | 'tell' | 'hark' | 'sip' | 'doze'
  // In a garden.
  | 'till' | 'tend';
export const SEATED: ReadonlySet<Act> = new Set<Act>(['sit', 'bathe', 'chat', 'tell', 'hark', 'sip', 'doze']);
/** Feet out of their boots. */
export const BARE: ReadonlySet<Act> = new Set<Act>(['bathe', 'tell', 'hark']);
export const GOING: ReadonlySet<Act> = new Set<Act>(['walk', 'carry', 'run', 'hop', 'haul']);
/** Those who look at whoever is with them. */
export const SOCIAL: ReadonlySet<Act> = new Set<Act>(['stand', 'talk', 'haggle', 'scoff', 'laugh', 'offer', 'take', 'chat', 'tell', 'hark', 'sit', 'bathe', 'counter', 'sip', 'serve']);
/** Held by one hand, the right. */
export const ONE_HAND: ReadonlySet<Thing> = new Set<Thing>(['basket', 'bucket', 'lantern', 'cane', 'parasol', 'cup', 'stamp']);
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

/** `side`: where whoever is with them stands, -1 on their right to 1 on their left, 0 when in front or alone. `t`: seconds, own to each. `stride`: rad, of the steps. `pace`: 0 standing, 1 walking. `whim`: 0..1, own to each. */
export function pose(to: Pose, act: Act, t: number, { hip, shoulder: [sx, sy, sz], arm: [upper, fore], belly }: Frame, stride: number, pace: number, whim: number, holds: Thing | null, side = 0): void {
  const breath = sin(t * (1.5 + whim * 0.5)), long = upper + fore, down = sy - long * 0.97, front = belly + 0.1, hold = sy - long * 0.42;
  to.up = 0.004 * breath; to.stretch = 0.012 * breath; to.lean = 0; to.tilt = 0.02 * sin(t * 0.7 + whim * 9); to.twist = 0; to.nod = 0; to.turn = 0; to.roll = 0; to.hold = 0; to.elbows = 0.3; to.toeL = to.toeR = 0;
  set(to.left, sx + 0.05, down, sz + 0.03); set(to.right, -sx - 0.05, down, sz + 0.03);
  set(to.footL, hip[0], 0, 0.0); set(to.footR, -hip[0], 0, 0);
  const step = (lift = 0.085, swings = 0.62): void => {
    const reach = min(0.24, hip[1] * 0.75) * pace;
    for (const [foot, phase, key] of [[to.footL, stride, 'toeL'], [to.footR, stride + PI, 'toeR']] as const) {
      const c = cos(phase), s = sin(phase);
      foot[2] = c * reach; foot[1] = max(0, -s) * lift * pace; foot[0] *= 0.75;
      to[key] = pace * (s < 0 ? 0.55 * -s * (c < 0 ? 1 : -0.5) : 0);
    }
    to.up += (0.022 * abs(sin(stride)) - 0.012) * pace; to.stretch += 0.02 * pace * cos(stride * 2); to.tilt += 0.07 * pace * sin(stride); to.twist = -0.13 * pace * cos(stride); to.lean = 0.07 * pace; to.roll = -0.05 * pace * sin(stride);
    const swing = swings * long * pace * cos(stride);
    to.left[2] -= swing; to.right[2] += swing; to.left[1] += abs(swing) * 0.32; to.right[1] += abs(swing) * 0.32;
  };
  const reach = (hand: V3, from: number): void => { const x = hand[0] - from, y = hand[1] - sy, z = hand[2] - sz, k = (long * 0.97) / Math.hypot(x, y, z); if (k < 1) set(hand, from + x * k, sy + y * k, sz + z * k); };
  const both = (y: number, z: number, wide: number): void => { set(to.left, wide, y, z); set(to.right, -wide, y, z); to.elbows = 0.55; };
  switch (act) {
    case 'walk': step(); break;
    // Arms thrown about, both feet off the ground for a moment.
    case 'run': { step(0.13, 1.0); to.lean = 0.2 * pace; to.up += 0.035 * abs(sin(stride)) * pace; to.left[1] += 0.12 * long; to.right[1] += 0.12 * long; to.elbows = 0.9; to.nod = -0.12; break; }
    case 'hop': { const k = abs(sin(stride * 0.5)); to.up = 0.15 * k * pace; to.stretch = (0.1 * k - 0.05) * pace; set(to.footL, hip[0] * 0.4, 0.15 * k * pace, 0.02); set(to.footR, -hip[0], (0.13 + 0.12 * k) * pace, -0.05 * pace); to.toeR = 0.6 * pace; set(to.left, sx + long * 0.6 * pace, down + long * (0.7 + 0.35 * k) * pace, sz); set(to.right, -sx - long * 0.6 * pace, down + long * (0.7 + 0.2 * k) * pace, sz); to.elbows = 1; to.tilt = 0.08 * pace; break; }
    // The pole lies on the right shoulder: that hand keeps it there.
    case 'haul': { step(0.06); to.lean += 0.05; to.tilt = 0.05 + 0.03 * sin(stride) * pace; set(to.right, -sx * 0.86, sy + long * 0.34, sz + long * 0.4); if (pace < 0.2) set(to.left, sx * 0.9, hip[1] + 0.16, belly * 0.7); break; }
    case 'carry': step(); both(hold + 0.012 * sin(stride * 2) * pace, front, holds ? 0.17 : 0.12); to.lean = -0.05; break;
    case 'talk': {
      const own = sin(t * 0.55 + whim * 6), says = own > -0.15 ? 1 : 0.12, k = beat(t * 0.9 + whim), l = beat(t * 0.72 + whim * 3 + 0.4);
      set(to.right, -sx - 0.02, down + long * (0.35 + 0.5 * k) * says, sz + 0.1 + long * 0.45 * says); set(to.left, sx + 0.03, down + long * (0.2 + 0.4 * l) * says * 0.8, sz + 0.05 + long * 0.35 * says);
      to.nod = 0.06 * sin(t * 3.1) * says; to.roll = 0.06 * sin(t * 1.1 + whim * 5); to.lean = 0.03 + 0.03 * k * says; to.twist = 0.07 * sin(t * 0.8); to.stretch += 0.02 * k * says; break;
    }
    case 'haggle': {
      // A finger that counts, a hand on the hip, and he comes closer at every price.
      const own = sin(t * 0.5 + whim * 6.28), k = beat(t * 1.5 + whim), says = own > -0.25 ? 1 : 0.25;
      set(to.right, -sx * 0.75, sy + long * (0.1 + 0.34 * k * says), sz + long * (0.55 + 0.25 * k) * says + 0.06); set(to.left, sx * 0.86, hip[1] + 0.2, -0.02);
      to.lean = 0.08 + 0.07 * k * says; to.nod = 0.07 * sin(t * 4.4) * says; to.roll = 0.09 * sin(t * 0.9); to.twist = -0.1 + 0.1 * k; to.elbows = 0.9; break;
    }
    case 'scoff': { const no = max(0, sin(t * 0.8 + whim * 6)) ** 2; set(to.left, -0.07, hold + 0.03, belly + 0.075); set(to.right, 0.07, hold - 0.025, belly + 0.095); to.lean = -0.09; to.turn = 0.24 * no * sin(t * 5.5); to.twist = 0.08 * no * sin(t * 5.5); to.nod = 0.05; to.roll = 0.1 * sin(t * 0.5 + whim * 4); to.elbows = 1; break; }
    case 'laugh': { const k = max(0, sin(t * 0.7 + whim * 6)), b = abs(sin(t * 8.5)) * k; set(to.left, 0.1, hip[1] + 0.2, belly + 0.05); set(to.right, -0.1, hip[1] + 0.17, belly + 0.05); to.lean = -0.06 - 0.12 * k; to.nod = -0.12 * k; to.up += 0.014 * b; to.stretch += 0.03 * b - 0.02 * k; to.roll = 0.08 * sin(t * 0.9); to.elbows = 0.8; break; }
    // Held out as far as the arms go.
    case 'offer': { const k = 0.5 + 0.5 * sin(t * 0.8 + whim * 4); both(sy - long * (0.16 - 0.06 * k), sz + long * (0.86 + 0.12 * k), 0.13); to.lean = 0.16 + 0.08 * k; to.roll = 0.07 * sin(t * 1.1); to.nod = -0.08; break; }
    case 'take': { const k = 0.5 + 0.5 * sin(t * 1.0 + whim * 4); both(sy - long * (0.3 - 0.12 * k), sz + long * (0.7 + 0.2 * k), 0.14); to.lean = 0.07 + 0.08 * k; to.stretch += 0.03 * k; to.nod = -0.1; break; }
    // Both arms on the bar, one boot behind the other.
    case 'counter': { const k = max(0, sin(t * 0.6 + whim * 5)); set(to.left, 0.13, sy + 0.02, belly + 0.17); set(to.right, -0.13 - 0.04 * k, sy + 0.03 + long * 0.45 * k, belly + 0.17); to.lean = 0.2 + 0.03 * sin(t * 0.5); to.tilt = 0.05; to.roll = 0.1 * sin(t * 0.7 + whim); to.elbows = 1; set(to.footR, hip[0] * 0.35, 0.03, -0.09); to.toeR = 0.75; break; }
    case 'till': { const k = beat(t * 0.75 + whim); set(to.right, -0.05, hold + 0.1 + 0.16 * (1 - k), front + 0.02); set(to.left, 0.06, hold - 0.14 + 0.2 * (1 - k), front + 0.1); to.hold = 0.5 - 0.75 * (1 - k); to.lean = 0.12 + 0.2 * k; to.nod = 0.14; to.up = -0.015 * k; set(to.footL, hip[0], 0, 0.09); set(to.footR, -hip[0], 0, -0.07); to.elbows = 0.7; break; }
    case 'tend': { const k = sin(t * 2.1 + whim * 6); to.lean = 0.5 + 0.04 * k; to.up = -0.05; to.nod = 0.1; set(to.left, 0.1, hip[1] + 0.02 + 0.05 * k, belly + 0.2); set(to.right, -0.1, hip[1] + 0.02 - 0.05 * k, belly + 0.2); to.twist = 0.08 * k; to.elbows = 0.8; set(to.footL, hip[0] * 1.2, 0, 0.05); set(to.footR, -hip[0] * 1.2, 0, -0.03); break; }
    // On the ground, against something warm, legs out.
    case 'doze': { to.up = -hip[1] * 0.68 + 0.004 * breath; to.lean = -0.16; to.nod = 0.34; to.stretch = 0.035 * sin(t * 0.8); to.roll = 0.14; set(to.footL, hip[0] * 1.5, 0.0, hip[1] * 1.35); set(to.footR, -hip[0] * 1.2, 0.0, hip[1] * 1.45); to.toeL = to.toeR = -0.9; set(to.left, 0.07, hip[1] + 0.17, belly + 0.05); set(to.right, -0.07, hip[1] + 0.14, belly + 0.05); to.elbows = 0.9; break; }
    case 'wave': { set(to.right, -sx - 0.16 - 0.08 * sin(t * 9), sy + long * 0.86, sz + 0.06); to.roll = -0.1; to.stretch += 0.035; to.up += 0.012 * abs(sin(t * 4.5)); to.tilt = 0.08; to.elbows = 0.9; break; }
    case 'knead': { const k = sin(t * 5.2); set(to.left, 0.1, hold - 0.05 - 0.045 * k, front + 0.09 + 0.05 * k); set(to.right, -0.1, hold - 0.05 + 0.045 * k, front + 0.09 - 0.05 * k); to.lean = 0.13 + 0.03 * sin(t * 10.4); to.nod = 0.16; to.twist = 0.07 * k; to.elbows = 0.7; break; }
    case 'serve': { const k = 0.5 + 0.5 * sin(t * 0.9 + whim * 4); both(hold + 0.03 * k, front + 0.07 + 0.09 * k, 0.15); to.lean = 0.05 + 0.08 * k; to.nod = -0.05; to.roll = 0.08 * sin(t * 1.3); break; }
    // Round a wide belly the hands work on its sides, and never further than the arms.
    case 'wrench': { const k = beat(t * 1.15), wide = max(0.1, belly * 0.72); set(to.right, -wide - 0.05 * k, hold - 0.14 - 0.13 * k, front + 0.1); set(to.left, max(0.19, wide), hold - 0.1, front + 0.05); reach(to.right, -sx); reach(to.left, sx); to.lean = (belly > 0.3 ? 0.14 : 0.24) + 0.04 * k; to.up = -0.03 - 0.012 * k; to.twist = 0.16 * k; to.nod = 0.12; to.hold = 0.9 * k - 0.3; to.elbows = 0.8; break; }
    // The handle goes up beside the face, in the right hand: the other one only guides it.
    case 'sweep': { const k = sin(t * 2.4), wide = max(0.09, belly * 0.78); set(to.right, -wide + 0.06 * k, hold + 0.13, sz + (front - sz) * 0.72); reach(to.right, -sx); set(to.left, 0.03 + 0.1 * k, hold - 0.06, front + 0.09); reach(to.left, sx); to.twist = 0.24 * k; to.lean = 0.12; to.tilt = 0.05 * k; to.nod = 0.13; to.hold = 0.1; to.elbows = 0.7; break; }
    case 'water': { set(to.right, -0.08, hold - 0.02, front + 0.07); set(to.left, 0.06, hold + 0.05, front + 0.02); to.hold = 0.42 + 0.06 * sin(t * 1.4); to.lean = 0.15; to.nod = 0.15; to.roll = 0.09 * sin(t * 0.6); to.elbows = 0.6; break; }
    case 'sit': case 'bathe': case 'chat': case 'tell': case 'hark': case 'sip': {
      const kick = BARE.has(act) ? 0.05 : 0.03;
      to.up = 0.004 * breath; to.lean = -0.05 + 0.03 * sin(t * 0.5 + whim * 7); to.tilt = 0.035 * sin(t * 0.43 + whim * 3); to.roll = 0.05 * sin(t * 0.61); to.turn = 0.3 * sin(t * 0.21 + whim * 12) ** 3;
      set(to.footL, hip[0] * 1.15, -hip[1] * 0.32 + 0.02 * sin(t * 1.9), hip[1] * 1.02 + kick * sin(t * 1.9)); set(to.footR, -hip[0] * 1.15, -hip[1] * 0.32 + 0.02 * sin(t * 1.9 + 2.4), hip[1] * 1.02 + kick * sin(t * 1.9 + 2.4)); to.toeL = 0.25 * sin(t * 1.9); to.toeR = 0.25 * sin(t * 1.9 + 2.4);
      if (whim < 0.5) { set(to.left, sx + 0.07, hip[1] + 0.02, -0.08); set(to.right, -sx - 0.07, hip[1] + 0.02, -0.08); } else { set(to.left, 0.09, hip[1] + 0.14, belly + 0.05); set(to.right, -0.09, hip[1] + 0.14, belly + 0.05); to.elbows = 0.8; }
      if (act === 'sit' || act === 'bathe') break;
      // Two who have known each other for long lean until their leaves touch.
      const k = beat(t * 0.62 + whim), says = sin(t * 0.4 + whim * 6) > -0.5 ? 1 : 0.4; to.turn = 0;
      to.tilt = -0.14 * side + 0.02 * sin(t * 0.5);
      if (act === 'hark') { set(to.left, 0.1, hip[1] + 0.13, belly + 0.05); set(to.right, -0.1, hip[1] + 0.12, belly + 0.055); to.elbows = 0.8; to.lean = 0.05; to.nod = 0.05 * max(0, sin(t * 1.7)); to.tilt *= 1.25; break; }
      if (act === 'sip') { const up = max(0, sin(t * 0.45 + whim * 6)) ** 1.5; set(to.right, -sx * 0.7, sy - long * 0.1 + long * 0.5 * up, sz + long * (0.8 - 0.15 * up)); set(to.left, sx * 0.8, hip[1] + 0.2, belly + 0.08); to.lean = 0.05 - 0.14 * up; to.elbows = 0.9; break; }
      // The hand away from the other one tells: it does not cross the faces.
      const hand = side > 0 ? to.right : to.left, rest = side > 0 ? to.left : to.right, s = side > 0 ? -1 : 1, open = act === 'tell' ? 1 : 0.7;
      set(hand, s * (sx + long * 0.42 * open), sy + long * (0.12 + 0.32 * k) * says, sz + long * 0.55); set(rest, -s * 0.12, hip[1] + 0.13, belly + 0.05); to.elbows = 0.5; to.nod = 0.05 * sin(t * 2.6) * says; to.lean = 0.02 + 0.04 * k; break;
    }
    case 'watch': { set(to.left, sx * 0.72, hip[1] + 0.22, -0.06); set(to.right, -sx * 0.72, hip[1] + 0.22, -0.06); to.elbows = 1; to.lean = -0.07; to.turn = 0.35 * sin(t * 0.3 + whim * 9) ** 3; to.roll = 0.04 * sin(t * 0.8); break; }
    case 'fret': { const k = sin(t * 6.3); both(sy + long * 0.32 + 0.02 * k, sz + belly * 0.6, sx * 0.9); to.elbows = 1; to.twist = 0.25 * sin(t * 1.7); to.turn = 0.35 * sin(t * 2.3); to.stretch += 0.02 * k; to.up += 0.012 * abs(k); break; }
    case 'startle': { set(to.left, sx + long * 0.7, sy + long * 0.45, sz + 0.05); set(to.right, -sx - long * 0.7, sy + long * 0.45, sz + 0.05); to.stretch = 0.09; to.lean = -0.16; to.nod = -0.12; to.elbows = 1; break; }
    case 'cheer': { const k = abs(sin(t * 5)); set(to.left, sx + 0.12, sy + long * 0.86, sz + 0.05); set(to.right, -sx - 0.12, sy + long * 0.86, sz + 0.05); to.up = 0.09 * k; to.footL[1] = to.footR[1] = 0.09 * k; to.stretch = 0.07 * k - 0.02; to.elbows = 0.9; break; }
    case 'sleep': { to.nod = 0.28; to.lean = 0.07; to.stretch = 0.025 * sin(t * 0.9); to.roll = 0.12; break; }
    default: { const k = sin(t * 0.37 + whim * 20); to.turn = 0.28 * k ** 3; to.twist = 0.05 * k; if (whim > 0.6) { set(to.left, 0.09, hip[1] + 0.2, belly + 0.045); set(to.right, -0.09, hip[1] + 0.2, belly + 0.045); to.elbows = 0.8; } }
  }
  if (!holds) return;
  // Raised over the letter it never came down on.
  // Awake, it comes down: twice a letter, then the next one.
  if (holds === 'stamp' && act === 'serve') { const k = t * 0.55 + whim, down = k % 1 < 0.62 ? beat(k * 3.2) : 0; set(to.right, -sx * 0.6, sy + long * (0.36 - 0.62 * down), sz + long * 0.62); set(to.left, sx * 0.5, hold - 0.05, sz + long * 0.5); to.nod = 0.14; to.lean = 0.05 + 0.04 * down; to.elbows = 0.7; return; }
  if (holds === 'stamp') { set(to.right, -sx * 0.9, sy + long * 0.5 + 0.006 * breath, sz + long * 0.66); to.elbows = 0.8; return; }
  if (!ONE_HAND.has(holds)) { if (!OWN_HANDS.has(act)) both(hold, front, 0.17); return; }
  if (act === 'sip' || act === 'counter' || act === 'serve') return;
  if (holds === 'cup') set(to.right, -sx * 0.7, hold + 0.02, front + 0.02);
  // A parasol rests on the shoulder; a cane goes with the other foot; the rest hangs.
  else if (holds === 'parasol') set(to.right, -sx * 0.8, sy - long * 0.12, sz + belly * 0.5 + 0.08);
  else if (holds === 'cane') set(to.right, -sx - 0.05, sy - long * 0.42, sz + long * (0.5 + 0.22 * pace * cos(stride)));
  else set(to.right, -sx - 0.09, sy - long * 0.8, sz + 0.07 + 0.03 * pace * cos(stride));
}
/** Their hands already know where to be. */
const OWN_HANDS: ReadonlySet<Act> = new Set<Act>(['carry', 'wrench', 'sweep', 'water', 'serve', 'offer', 'take', 'till', 'haul']);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** `to` moves toward `next`. */
export function ease(to: Pose, next: Pose, t: number): void {
  for (const key of ['up', 'lean', 'tilt', 'twist', 'stretch', 'nod', 'turn', 'roll', 'toeL', 'toeR', 'hold', 'elbows'] as const) to[key] = lerp(to[key], next[key], t);
  for (const key of ['left', 'right', 'footL', 'footR'] as const) for (let k = 0; k < 3; k++) to[key][k] = lerp(to[key][k], next[key][k], t);
}
