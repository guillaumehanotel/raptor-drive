import * as THREE from 'three';
import type { Stage } from '../../labs/stage';

export interface Look {
  at: THREE.Vector3 | (() => THREE.Vector3 | null);
  /** m between the player and the thing. */
  within: number;
  /** Rad on each side of the middle of the picture. */
  cone?: number;
  /** s it must last. */
  time?: number;
  on?(): boolean;
}
const way = new THREE.Vector3(), ahead = new THREE.Vector3();

/** What the player has really looked at. Nothing is said about a thing because one walks past it. */
export class Gaze {
  private readonly all = new Map<string, { look: Look; seen: number; run: () => void }>();
  /** `free`: nobody is speaking. */
  constructor(private readonly stage: Stage, private readonly free: () => boolean) {}
  add(name: string, look: Look, run: () => void): void { this.all.set(name, { look, seen: 0, run }); }
  drop(name: string): void { this.all.delete(name); }
  clear(): void { this.all.clear(); }
  update(dt: number): void {
    const { stage: { camera, focus, mode }, all } = this;
    if (!all.size || mode === 'orbit') return;
    camera.getWorldDirection(ahead);
    for (const [name, one] of all) {
      const { look: { at, within, cone = 0.36, time = 0.5, on } } = one, p = typeof at === 'function' ? at() : at;
      const there = !!p && (!on || on()) && p.distanceToSquared(focus) < within * within && way.subVectors(p, camera.position).normalize().dot(ahead) > Math.cos(cone);
      one.seen = there ? one.seen + dt : 0;
      if (one.seen < time || !this.free()) continue;
      all.delete(name);
      one.run();
      return;
    }
  }
}
