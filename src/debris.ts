import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import type { Material } from './audio/impacts';

/** Loose things only move near the truck: further away the ground has no collisions. */
const AWAKE_DISTANCE = 75;
// Collision groups: high half = what it is, low half = what it touches.
const DEFAULT = 0x0001;
const FELLED = 0x0002;
export const LOOSE = (0xffff << 16) | 0xffff;
/** Already hit by the truck: falls on the ground, never blocks the truck again. */
export const FALLEN = ((FELLED << 16) | (0xffff & ~DEFAULT)) >>> 0;

export interface Loose {
  mesh: THREE.Object3D;
  body: RAPIER.RigidBody;
  from: { p: THREE.Vector3; q: THREE.Quaternion };
  to: { p: THREE.Vector3; q: THREE.Quaternion };
}

/** Everything that moves besides the truck. Drawn between two physics steps, like the truck. */
export class Debris {
  private readonly all = new Set<Loose>();

  constructor(private readonly scene: THREE.Scene, private readonly world: RAPIER.World) {}

  /** `material`: how it sounds when struck. */
  add(mesh: THREE.Object3D, shape: RAPIER.ColliderDesc, at: THREE.Vector3, turn: THREE.Quaternion, material: Material): Loose {
    const body = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic().setTranslation(at.x, at.y, at.z).setRotation(turn).setAngularDamping(0.5),
    );
    body.userData = material;
    this.world.createCollider(
      shape.setFriction(0.8).setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(2500), body,
    );
    mesh.position.copy(at);
    mesh.quaternion.copy(turn);
    this.scene.add(mesh);
    const loose = { mesh, body, from: { p: at.clone(), q: turn.clone() }, to: { p: at.clone(), q: turn.clone() } };
    this.all.add(loose);
    return loose;
  }

  remove(loose: Loose): void {
    this.scene.remove(loose.mesh);
    this.world.removeRigidBody(loose.body);
    this.all.delete(loose);
  }

  /** Record the poses after a physics step, with the truck at (x, z). */
  capture(x: number, z: number): void {
    for (const { body, from, to } of this.all) {
      const near = Math.hypot(to.p.x - x, to.p.z - z) < AWAKE_DISTANCE;
      if (near !== body.isEnabled()) body.setEnabled(near);
      from.p.copy(to.p);
      from.q.copy(to.q);
      if (!near || body.isSleeping()) continue;
      to.p.copy(body.translation());
      const r = body.rotation();
      to.q.set(r.x, r.y, r.z, r.w);
    }
  }

  sync(alpha: number): void {
    for (const { mesh, from, to } of this.all) {
      mesh.position.lerpVectors(from.p, to.p, alpha);
      mesh.quaternion.slerpQuaternions(from.q, to.q, alpha);
    }
  }
}
