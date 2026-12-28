import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Throng } from './throng';

/** m from the edge of a house: where it starts to stop people and wheels, and where it ceases. */
const NEAR = 16, FAR = 30;

/** What a town has by the hundred is solid only around whoever goes by: one more per image at most. */
export class ThrongBumps {
  private readonly made = new Map<string, { body: RAPIER.Collider | null; x: number; z: number; r: number }>();
  private readonly at = new THREE.Matrix4();
  private readonly v = new THREE.Vector3();
  constructor(private readonly world: RAPIER.World, private readonly throng: Throng, private readonly origin: THREE.Vector3) {}
  /** `x`, `z`: who goes by, in the frame of the town. `all`: at once, behind a dark screen. */
  follow(x: number, z: number, all = false): void {
    for (const [key, { body, x: hx, z: hz, r }] of this.made) if (Math.hypot(hx - x, hz - z) - r > FAR) { if (body) this.world.removeCollider(body, false); this.made.delete(key); }
    for (const [n, { places, radius, hull }] of this.throng.solids.entries()) {
      if (!hull.index.length) continue;
      for (let k = 0; k < places.length; k += 16) {
        const hx = places[k + 12], hz = places[k + 14];
        if (Math.abs(hx - x) > radius + NEAR || Math.abs(hz - z) > radius + NEAR || Math.hypot(hx - x, hz - z) - radius > NEAR || this.made.has(`${n}/${k}`)) continue;
        this.raise(`${n}/${k}`, places.subarray(k, k + 16), radius, hull);
        if (!all) return;
      }
    }
  }
  private raise(key: string, place: Float32Array, r: number, { position, index }: { position: ArrayLike<number>; index: ArrayLike<number> }): void {
    const { at, v, origin } = this, points = new Float32Array(position.length);
    at.fromArray(place);
    for (let k = 0; k < position.length; k += 3) v.set(position[k], position[k + 1], position[k + 2]).applyMatrix4(at).add(origin).toArray(points, k);
    this.made.set(key, { body: this.world.createCollider(RAPIER.ColliderDesc.trimesh(points, Uint32Array.from(index), RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(0.9)), x: place[12], z: place[14], r });
  }
  dispose(): void { for (const { body } of this.made.values()) if (body) this.world.removeCollider(body, false); this.made.clear(); }
}
