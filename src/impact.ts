import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import type { Vehicle } from './vehicle';
import { anatomy, type Strike } from './ragdoll';

const V = THREE.Vector3,
  Q = THREE.Quaternion;
const axle = new Q().setFromAxisAngle(new V(0, 0, 1), Math.PI / 2);
type Part = {
  shape: RAPIER.Shape;
  reach: number;
  position: THREE.Vector3;
  rotation: THREE.Quaternion;
  wheel?: number;
  engine?: THREE.Object3D;
  body?: RAPIER.RigidBody;
};

/** One-way contacts. Only the ragdolls respond to these moving shapes. */
export class ImpactRig {
  readonly parts: Part[] = [];
  constructor(
    readonly vehicle: Vehicle,
    private world: RAPIER.World,
  ) {
    const { car, pod, rider, controller } = vehicle;
    const { x, z } = vehicle.collider.halfExtents()!;
    const box = (width: number, bottom: number, top: number, back: number, front: number) => {
      const part: Part = {
        reach: Math.hypot(width, (top - bottom) / 2, (front - back) / 2),
        shape: new RAPIER.Cuboid(width, (top - bottom) / 2, (front - back) / 2),
        position: new V(0, (top + bottom) / 2, (front + back) / 2),
        rotation: new Q(),
      };
      this.parts.push(part);
      return part;
    };
    if (pod) {
      for (const engine of pod.engines) box(0.57, -0.46, 0.46, -2.08, 2.08).engine = engine;
      box(0.31, 1.93, 2.8, -3.43, -2.45);
      return;
    }
    if (rider) {
      box(x, 0.29, 0.91, -0.62, 0.6);
      box(0.24, 0.86, 1.65, -0.41, 0.18);
    } else if (car === 'vw') box(x, 0.24, 1.88, -z, z);
    else if (car === 'tuktuk') {
      box(x, 0.27, 1.91, -z, z - 0.58);
      box(0.36, 0.52, 1.17, z - 0.58, z - 0.21);
    } else if (car === 'sandshark') {
      box(x, 0.36, 0.85, -z, z);
      box(0.5, 0.85, 1.25, -z, 0.3);
    } else if (car === 'hopper') {
      box(x, 0.33, 1.02, -z, z);
      box(0.72, 1.02, 1.75, -z, 0.35);
    } else if (car === 'multipla') {
      box(x, 0.2, 1.0, -z, z);
      box(0.78, 1.0, 1.64, -z + 0.1, 1.15);
    } else if (car === 'barbie') {
      box(x, 0.18, 0.88, -z, z);
      box(0.6, 0.88, 1.2, -0.1, 0.6);
    } else if (car === 'impala') {
      box(x, 0.25, 0.92, -z, z);
      box(0.76, 0.92, 1.35, -1.5, 0.75);
    } else if (car === 'citroen') {
      box(x, 0.24, 0.98, -z, z);
      box(0.6, 0.98, 1.52, -z + 0.35, 0.6);
    } else if (car === 'gti') {
      box(x, 0.21, 0.74, -z, z);
      box(0.62, 0.74, 1.34, -z + 0.15, 0.75);
    } else if (car === 'nissan') {
      box(x, 0.2, 0.86, -z, z);
      box(0.6, 0.86, 1.24, -1.6, 0.6);
    } else if (car === 'landcruiser') {
      box(x, 0.48, 1.25, -z, z);
      box(0.76, 1.25, 2.2, -z + 0.05, 0.4);
      box(0.84, 0.65, 1.55, -3.2, -z); // the spare wheels and the bag
    } else if (car === 'oldtimer') {
      box(x, 0.48, 1.35, -z, z);
      box(0.72, 1.35, 2.02, -0.5, 0.45);
    } else if (car === 'forklift') {
      box(x, 0.12, 1.0, -z, z);
      box(0.5, 1.0, 2.0, -0.6, z);
      box(0.36, 0.03, 0.14, z, 2.55); // the forks
    } else if (car === 'boomlift') {
      box(0.8, 0.38, 0.82, -1.47, 1.42);
      box(x, 0.9, 1.72, -1.25, 0.58);
    } else if (car === 'delorean') {
      box(x, 0.22, 0.8, -z, z);
      box(0.7, 0.8, 1.18, -z + 0.2, 0.7);
    } else {
      const ford = car === 'ranger';
      const hood = ford ? 1.24 : 0.83;
      box(x, ford ? 0.55 : 0.21, hood, -z, z);
      box(x * 0.9, hood, ford ? 1.88 : 1.44, ford ? -1 : -z + 0.33, z - 1.26);
    }
    for (let i = 0; i < 4; i++) {
      if (vehicle.single(i) && i % 2) continue;
      this.parts.push({
        wheel: i,
        reach: Math.hypot(rider ? 0.07 : 0.14, controller.wheelRadius(i)!),
        shape: new RAPIER.Cylinder(rider ? 0.07 : 0.14, controller.wheelRadius(i)!),
        position: new V(),
        rotation: new Q(),
      });
    }
  }

  clear() {
    for (const part of this.parts)
      if (part.body) {
        this.world.removeRigidBody(part.body);
        part.body = undefined;
      }
  }

  before(physical: boolean) {
    const { chassis, controller, connections, shell } = this.vehicle;
    if (!physical) this.clear();
    const rot = new Q().copy(chassis.rotation());
    const advance = new V().copy(chassis.linvel()).multiplyScalar(this.world.timestep);
    for (const part of this.parts) {
      const { position, rotation, wheel, engine } = part;
      if (wheel !== undefined) {
        const c = connections[wheel];
        position.set(
          this.vehicle.single(wheel) ? 0 : c.x,
          c.y - (controller.wheelSuspensionLength(wheel) ?? 0.42),
          c.z,
        );
        rotation
          .setFromEuler(
            new THREE.Euler(controller.wheelRotation(wheel) ?? 0, controller.wheelSteering(wheel) ?? 0, 0, 'YXZ'),
          )
          .multiply(axle);
      } else if (engine) {
        shell.worldToLocal(engine.getWorldPosition(position));
        rotation.copy(shell.getWorldQuaternion(new Q()).invert()).multiply(engine.getWorldQuaternion(new Q()));
      }
      if (!physical) continue;
      const p = position.clone().applyQuaternion(rot).add(chassis.translation());
      const q = rot.clone().multiply(rotation);
      if (!part.body) {
        part.body = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, p.y, p.z).setRotation(q),
        );
        this.world.createCollider(
          new RAPIER.ColliderDesc(part.shape)
            .setCollisionGroups(0x00080004)
            .setFriction(wheel === undefined ? 0.035 : 0.8),
          part.body,
        );
      }
      const body = part.body;
      // Resets must never sweep the rig through the world.
      if (p.distanceTo(body.translation()) > 1) {
        body.setTranslation(p, true);
        body.setRotation(q, true);
      }
      body.setNextKinematicTranslation(p.add(advance));
      body.setNextKinematicRotation(q);
    }
  }

  strike(root: THREE.Object3D, old: THREE.Vector3, start: THREE.Vector3, inverseStart: THREE.Quaternion) {
    const { chassis } = this.vehicle;
    const inverse = new Q().copy(chassis.rotation()).invert();
    const rotation = inverse.clone().invert();
    const delta = old.clone().sub(root.position).sub(start);
    const limbs = anatomy(root);
    let first = Infinity;
    let hit: Strike | undefined;
    const stationary = new V();
    const a = new V(),
      motion = new V(),
      q = new Q();
    const end = chassis.translation();
    for (const [index, limb] of limbs.entries()) {
      // Transform both endpoints to chassis space to include steering and yaw.
      a.copy(limb.center).add(delta).applyQuaternion(inverseStart);
      motion.copy(limb.center).sub(end).applyQuaternion(inverse).sub(a);
      q.copy(inverse).multiply(limb.rot);
      const reach = limb.shape.halfHeight + limb.shape.radius + motion.length();
      for (const part of this.parts) {
        // Conservative bound rejects distant wheels and bodywork before a WASM cast.
        if (a.distanceToSquared(part.position) > (reach + part.reach) ** 2) continue;
        const contact = part.shape.castShape(
          part.position,
          part.rotation,
          stationary,
          limb.shape,
          a,
          q,
          motion,
          0,
          Math.min(first, 1),
          true,
        );
        if (!contact || contact.time_of_impact >= first) continue;
        first = contact.time_of_impact;
        const local = new V().copy(contact.witness1).applyQuaternion(part.rotation).add(part.position);
        const point = new V().copy(contact.witness2).applyQuaternion(limb.rot).add(limb.center);
        const normal = new V().copy(contact.normal1).applyQuaternion(part.rotation).applyQuaternion(rotation);
        // Finish the fraction of this physics step after contact. Otherwise the new
        // capsules start buried in a fast-moving bumper and the solver pins them.
        const carry = motion
          .clone()
          .applyQuaternion(rotation)
          .multiplyScalar(first - 1);
        hit = { limbs, index, local, point, normal, carry, wheel: part.wheel !== undefined };
      }
    }
    return hit;
  }
}
