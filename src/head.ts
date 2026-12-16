import { MathUtils, Vector3 } from 'three';

const NECK = { frequency: 1.7, damping: 0.55 }; // under 1: the head comes back a little too far
const GIVE = new Vector3(0.004, 0.0025, 0.004); // m per m/s²
const REACH = new Vector3(0.04, 0.03, 0.04); // m
const NOD = 0.55; // rad per m of travel, the chin follows the chest
const SHAKE = { ground: 0.0035, engine: 0.0005 }; // m
const STEP = 1 / 120; // s

/** The head of the driver: it lags behind the seat, sinks on landings, and trembles with the ground. */
export class Head {
  /** In the axes of the truck, m. */
  readonly offset = new Vector3();
  nod = 0; // rad, up
  private readonly place = new Vector3();
  private readonly rate = new Vector3();
  private time = 0;

  /** `felt`: acceleration of the truck in its own axes, m/s². `rough` and `revs`: 0..1. */
  update(felt: Vector3, rough: number, revs: number, dt: number): void {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const w = 2 * Math.PI * NECK.frequency;
    for (let left = Math.min(dt, 0.1); left > 0; left -= STEP) {
      const h = Math.min(left, STEP);
      for (const axis of ['x', 'y', 'z'] as const) {
        const wanted = MathUtils.clamp(-felt[axis] * GIVE[axis], -REACH[axis], REACH[axis]);
        this.rate[axis] += (w * w * (wanted - this.place[axis]) - 2 * NECK.damping * w * this.rate[axis]) * h;
        this.place[axis] += this.rate[axis] * h;
      }
    }
    this.time += dt;
    const t = this.time;
    const bumps = SHAKE.ground * rough;
    this.offset.copy(this.place);
    this.offset.y += bumps * (Math.sin(t * 71) + 0.6 * Math.sin(t * 43 + 1)) + SHAKE.engine * revs * Math.sin(t * 97);
    this.offset.x += 0.5 * bumps * Math.sin(t * 57 + 2);
    this.nod = this.place.z * -NOD + this.place.y * 0.4;
  }
}
