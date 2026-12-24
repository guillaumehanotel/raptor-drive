import { MathUtils } from 'three';
import type { Tuning } from './profiles';

const DEG = Math.PI / 180;
const ROLL = { gain: 0.42 * DEG, max: 6.5 * DEG };  // per m/s² of cornering
const PITCH = { gain: 0.33 * DEG, max: 4 * DEG };   // per m/s² of acceleration or braking
// A landing, per m/s of fall: the body keeps falling onto its springs, then bounces back.
const LANDING = { sink: 0.3, max: 0.24, nod: 0.07, tip: 0.05 }; // m/s, m, then rad/s when one end or one side lands first
const BOUNCE = { frequency: 1.35, damping: 0.3 };
const MAX_ACCELERATION = 20; // m/s², hits are not cornering

/**
 * Weight transfer, for the eye only. The physics keeps its low center of mass, so the truck stays hard to
 * roll over: the body alone swings on its springs, above wheels that stay on the ground.
 */
export class BodyLean {
  roll = 0;  // rad, leaning right
  pitch = 0; // rad, nose up
  heave = 0; // m, up
  private travel = 0; // m, before the springs reach their end
  private heaveRate = 0;
  private rollRate = 0;
  private pitchRate = 0;

  constructor(private readonly style: Pick<Tuning, 'leanRoll' | 'leanPitch' | 'leanBounce' | 'leanFrequency' | 'leanDamping'>) {}

  /** Accelerations in the axes of the truck, in m/s². */
  update(toLeft: number, forward: number, dt: number): void {
    const { leanRoll, leanPitch, leanFrequency, leanDamping } = this.style;
    const load = (a: number, { gain, max }: typeof ROLL) =>
      MathUtils.clamp(MathUtils.clamp(a, -MAX_ACCELERATION, MAX_ACCELERATION) * gain, -max, max);
    const w = 2 * Math.PI * leanFrequency;
    this.rollRate += (w * w * (load(toLeft, ROLL) * leanRoll - this.roll) - 2 * leanDamping * w * this.rollRate) * dt;
    this.pitchRate += (w * w * (load(forward, PITCH) * leanPitch - this.pitch) - 2 * leanDamping * w * this.pitchRate) * dt;
    this.roll += this.rollRate * dt;
    this.pitch += this.pitchRate * dt;
    const b = 2 * Math.PI * BOUNCE.frequency;
    this.heaveRate -= (b * b * this.travel + 2 * BOUNCE.damping * b * this.heaveRate) * dt;
    this.travel += this.heaveRate * dt;
    this.heave = LANDING.max * Math.tanh(this.travel / LANDING.max); // stiffer and stiffer, never through the wheels
  }

  /** `speed` into the ground (m/s), `nose` and `left`: -1..1, which end and which side touched first. */
  land(speed: number, nose: number, left: number): void {
    const { leanRoll, leanPitch, leanBounce } = this.style;
    this.heaveRate -= LANDING.sink * speed * leanBounce;
    this.pitchRate -= LANDING.nod * speed * nose * leanPitch;
    this.rollRate -= LANDING.tip * speed * left * leanRoll;
  }

  /** The engine starts: it rocks the body on its mounts. */
  shudder(): void {
    this.rollRate += 0.16;
  }

  reset(): void {
    this.heave = this.travel = this.heaveRate = this.roll = this.pitch = this.rollRate = this.pitchRate = 0;
  }
}
