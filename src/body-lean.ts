import { MathUtils } from 'three';

const DEG = Math.PI / 180;
const ROLL = { gain: 0.42 * DEG, max: 6.5 * DEG };  // per m/s² of cornering
const PITCH = { gain: 0.33 * DEG, max: 4 * DEG };   // per m/s² of acceleration or braking
const FREQUENCY = 1.5; // Hz
const DAMPING = 0.42;  // under 1: one visible swing back after a turn or a stop
const MAX_ACCELERATION = 20; // m/s², hits are not cornering

/**
 * Weight transfer, for the eye only. The physics keeps its low center of mass, so the truck stays hard to
 * roll over: the body alone swings on its springs, above wheels that stay on the ground.
 */
export class BodyLean {
  roll = 0;  // rad, leaning right
  pitch = 0; // rad, nose up
  private rollRate = 0;
  private pitchRate = 0;

  /** Accelerations in the axes of the truck, in m/s². */
  update(toLeft: number, forward: number, dt: number): void {
    const load = (a: number, { gain, max }: typeof ROLL) =>
      MathUtils.clamp(MathUtils.clamp(a, -MAX_ACCELERATION, MAX_ACCELERATION) * gain, -max, max);
    const w = 2 * Math.PI * FREQUENCY;
    this.rollRate += (w * w * (load(toLeft, ROLL) - this.roll) - 2 * DAMPING * w * this.rollRate) * dt;
    this.pitchRate += (w * w * (load(forward, PITCH) - this.pitch) - 2 * DAMPING * w * this.pitchRate) * dt;
    this.roll += this.rollRate * dt;
    this.pitch += this.pitchRate * dt;
  }

  reset(): void {
    this.roll = this.pitch = this.rollRate = this.pitchRate = 0;
  }
}
