import { clamp, lerp } from './math';

/** What the road asks of the engine, read from the physics. */
export interface Strain {
  /** 0..1, the right foot, forward or backward. */
  pedal: number;
  /** Share of the top speed. */
  pace: number;
  /** m/s², positive when the vehicle gains speed. */
  gain: number;
  /** Sine of the slope, positive uphill. */
  slope: number;
  /** 0..1, sand or mud under the wheels. */
  soft: number;
  /** 0..1, sideways or digging. */
  slip: number;
  /** 0..1, share of the wheels on the ground. */
  contact: number;
}

// How hard the road is, piece by piece: about 0.4 on a flat road, 1 in a climb.
const LEVEL = 0.38;
const GAIN = [7, 0.3]; // m/s² for all of it, share
const SLOPE = 0.95; // 20° of slope is worth a third
const SOFT = 0.22;
const SLIP = 0.25;
const WIND = 0.2;
const EASY = 0.5; // share of the pedal felt by an engine that only has to follow
const FREE = 0.34; // the same with the wheels in the air: nothing to push against

/** How hard the engine works: 0 = foot off, 1 = all it can give. The foot asks, the road decides. */
export function effort({ pedal, pace, gain, slope, soft, slip, contact }: Strain): number {
  const work = LEVEL + GAIN[1] * clamp(gain / GAIN[0], -1, 1) + SLOPE * slope + SOFT * soft + SLIP * slip + WIND * Math.min(pace, 1.2) ** 2;
  return pedal * lerp(FREE, lerp(EASY, 1, clamp(work, 0, 1)), contact);
}
