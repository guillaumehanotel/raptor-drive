import * as THREE from 'three';
import type { Site } from '../../canton/sites';
import type { Stage } from '../../labs/stage';
import { DEEP, PLACE } from '../../relay/site';
import { Shot, type View } from '../post/shot';

export type Moment = 'water' | 'baker' | 'starter' | 'alive';
/** m from the mouth of the pipe: closer than that, he is in the picture of the water. */
const BESIDE = 4.2;

/** What the relay does happens on its side, not on that of the player: the eye goes there, and comes back. Any key ends it. */
export class Staging {
  readonly shot: Shot;
  constructor(private readonly stage: Stage, private readonly site: Pick<Site, 'at' | 'heading'>) { this.shot = new Shot(stage); }

  /** x to its left, z out of its front, y over the ground: in the frame of the relay. */
  private spot(x: number, y: number, z: number): THREE.Vector3 { const { at, heading } = this.site, s = Math.sin(heading), c = Math.cos(heading); return new THREE.Vector3(at.x + x * c + z * s, at.y + y, at.z - x * s + z * c); }
  /** From the front of the bakery, which is turned a little. */
  private counter(x: number, y: number, z: number): THREE.Vector3 { const a = -0.14, [bx, bz] = PLACE.bakery; return this.spot(bx + x * Math.cos(a) + z * Math.sin(a), y, bz - x * Math.sin(a) + z * Math.cos(a)); }

  private views(what: Moment): View {
    const { focus } = this.stage, spot = this.spot.bind(this), counter = this.counter.bind(this);
    if (what === 'water') {
      const mouth = spot(-1.8, 0, 9.3), near = Math.hypot(focus.x - mouth.x, focus.z - mouth.z) < BESIDE;
      // Down the canal with the water, as far as the window where somebody sleeps.
      const run: View = { from: spot(5.2, 2.6, 13), to: spot(9.4, 2.9, 10.4), at: spot(12.4, 0.1, 1.2), long: 9, fov: 54 };
      return near ? { from: spot(6.6, 0.5, 8.3), to: spot(5.6, -0.15, 8.8), at: spot(-0.4, -0.45, 9.3), long: 4.4, fov: 46, then: run } : { from: spot(2.4, 1.3, 12.6), to: spot(3, 0.9, 11.8), at: spot(-1.4, -DEEP + 0.5, 9.3), long: 4, fov: 48, then: run };
    }
    if (what === 'baker') return { from: counter(0.55, 1.95, 2.7), to: counter(0.1, 1.8, 2.0), at: counter(-0.72, 1.5, -0.62), long: 12.8, fov: 36 };
    if (what === 'starter') return { from: counter(1.2, 1.75, 2.1), to: counter(0.75, 1.65, 1.75), at: counter(-0.8, 1.35, -0.3), long: 5.2, fov: 44, then: this.whole() };
    return this.whole();
  }
  /** The whole place, while it dresses and the evening comes. */
  private whole(): View { return { from: this.spot(3, 3.4, 19.5), to: this.spot(-2, 5.2, 24), at: this.spot(6.5, 2.7, -1), long: 12, fov: 56 }; }

  play(what: Moment): void {
    // His jar was there before the water: he wakes, and everything else with him.
    if (what !== 'alive') this.shot.play(this.views(what)); else if (!this.shown) this.shot.queue(this.whole());
    this.shown = what === 'starter';
  }
  /** The whole place already comes after the jar. */
  private shown = false;
}
