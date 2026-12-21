import * as THREE from 'three';
import type { Blood } from './blood';
import RAPIER from '@dimforge/rapier3d-compat';

const V = THREE.Vector3;
const Q = THREE.Quaternion;
const up = new V(0, 1, 0);
const joint = (node: THREE.Object3D) => new V().setFromMatrixPosition(node.matrixWorld);
const skeletons = new WeakMap<THREE.Object3D, Map<string, THREE.Object3D>>();

// Parent first. The spine carries the shoulders and the hip carries both legs.
const parts: [string, string, number, number][] = [
  ['Hips', 'Neck', 0.19, -1],
  ['Neck', 'Head', 0.13, 0],
  ...['Left', 'Right'].flatMap((side): [string, string, number, number][] => [
    [side + 'Arm', side + 'ForeArm', 0.082, 0],
    [side + 'ForeArm', side + 'Hand', 0.067, side === 'Left' ? 2 : 6],
    [side + 'UpLeg', side + 'Leg', 0.106, 0],
    [side + 'Leg', side + 'Foot', 0.084, side === 'Left' ? 4 : 8],
  ]),
];

interface Segment {
  bone: THREE.Object3D;
  body: RAPIER.RigidBody;
  rest: THREE.Quaternion;
  offset: THREE.Vector3;
  previous: THREE.Vector3;
  trail?: THREE.Vector3;
  cone: number;
}

export function anatomy(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const bones = skeletons.get(root) ?? new Map<string, THREE.Object3D>();
  if (!bones.size) {
    skeletons.set(root, bones);
    root.traverse((n) => {
      if (n instanceof THREE.Bone) bones.set(n.name.replace(/^mixamorig:?/, '').replace(/_\d+$/, ''), n);
    });
  }
  return parts.map(([name, tip, radius, parent], i) => {
    const bone = bones.get(name)!;
    const start = joint(bone),
      end = joint(bones.get(tip)!);
    if (i === 1) end.lerpVectors(start, end, 1.65);
    const center = start.clone().lerp(end, 0.5);
    const axis = end.sub(start);
    const shape = new RAPIER.Capsule(Math.max(0.02, axis.length() / 2 - radius * 0.55), radius);
    const rot = new Q().setFromUnitVectors(up, axis.normalize());
    return { bone, name, start, center, axis, shape, rot, parent };
  });
}

export interface Strike {
  limbs: ReturnType<typeof anatomy>;
  index: number;
  local: THREE.Vector3;
  point: THREE.Vector3;
  normal: THREE.Vector3;
  carry: THREE.Vector3;
  wheel: boolean;
}

export class Ragdoll {
  private readonly segments: Segment[] = [];
  age = 0;
  landed = false;
  private splashIn = 0;
  private quiet = 0;
  private far = false;
  private frozen = false;
  private poseIn = 0;
  private readonly speed = new V();
  private readonly spin = new V();
  private readonly relative = new Q();
  private readonly inverse = new Q();
  private readonly axis = new V();
  readonly struck: string;

  constructor(
    private world: RAPIER.World,
    readonly root: THREE.Object3D,
    hit: Strike,
    velocity: THREE.Vector3,
  ) {
    const { limbs, index, normal, point, wheel, local } = hit;
    this.struck = limbs[index].name;
    const leg = this.struck.endsWith('Leg');
    const speed = Math.min(42, velocity.length());
    const direction = velocity.clone().normalize().lerp(normal, 0.34).normalize();
    const launch = direction.clone().multiplyScalar(speed * (wheel ? 0.76 : 1.08));
    launch.y += speed * (wheel ? 0.18 : leg ? 0.41 : local.y > 1.4 ? 0.14 : 0.3);
    const spin = point
      .clone()
      .sub(limbs[0].center)
      .cross(direction)
      .multiplyScalar(speed * 0.48)
      .clampLength(0, 11);
    for (const limb of limbs) {
      limb.center.add(hit.carry);
      limb.start.add(hit.carry);
    }
    for (const [i, { bone, start, center, rot, shape, parent, name, axis }] of limbs.entries()) {
      // Common initial frame lets both sides of a hinge share its true bend axis.
      const v = launch.clone().add(spin.clone().cross(center.clone().sub(limbs[0].center)));
      const body = world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(center.x, center.y, center.z)
          .setAdditionalSolverIterations(4)
          .setLinvel(v.x, v.y, v.z)
          .setAngvel(spin)
          .setAngularDamping(1.55)
          .setLinearDamping(0.3)
          .setCcdEnabled(true),
      );
      world.createCollider(
        new RAPIER.ColliderDesc(shape)
          .setRotation(rot)
          .setCollisionGroups(0x0004fffb)
          .setFriction(0.48)
          .setRestitution(0.16)
          .setMass(i === 0 ? 20 : 5),
        body,
      );
      const offset = start.clone().sub(center);
      let cone = 0;
      if (parent >= 0) {
        const p = this.segments[parent].body;
        const anchor = start.clone().sub(limbs[parent].center);
        if (parent !== 0) {
          const upper = limbs[parent].axis;
          const bend = upper.angleTo(axis);
          const hinge = upper.clone().cross(axis);
          const knee = name.endsWith('Leg');
          if (hinge.lengthSq() < 0.001) hinge.set(knee ? 1 : -1, 0, 0).applyQuaternion(root.quaternion);
          const joint = world.createImpulseJoint(
            RAPIER.JointData.revolute(anchor, offset, hinge.normalize()),
            p,
            body,
            true,
          );
          (joint as RAPIER.RevoluteImpulseJoint).setLimits(-bend, (knee ? 2.32 : 2.55) - bend);
        } else {
          world.createImpulseJoint(RAPIER.JointData.spherical(anchor, offset), p, body, true);
          cone = i === 1 ? 0.66 : name.endsWith('Leg') ? 1.36 : 1.95;
        }
      }
      this.segments.push({ body, bone, offset, cone, previous: v, rest: bone.getWorldQuaternion(new Q()) });
    }
    const target = this.segments[index].body;
    target.applyImpulseAtPoint(
      direction.multiplyScalar(target.mass() * speed * 0.42),
      point.clone().add(hit.carry),
      true,
    );
  }

  before(vehicle: THREE.Vector3) {
    const distance = vehicle.distanceToSquared(this.position());
    if (this.frozen) {
      if (distance > 12 ** 2) return false;
      this.frozen = false;
      this.quiet = 0;
      for (const { body } of this.segments) body.wakeUp();
    }
    const far = distance > (this.far ? 14 : 18) ** 2;
    if (far !== this.far) {
      this.far = far;
      for (const { body } of this.segments) {
        body.setAdditionalSolverIterations(far ? 0 : 4);
        body.enableCcd(!far || !this.landed);
      }
    }
    // Damped angular stops for the neck, shoulders and hips relative to the spine.
    const spine = this.segments[0].body;
    this.inverse.copy(spine.rotation()).invert();
    spine.angvel(this.spin);
    for (const { body, cone } of this.segments) {
      if (!cone || body.isSleeping()) continue;
      const delta = this.relative.copy(body.rotation()).multiply(this.inverse);
      const excess = 2 * Math.acos(Math.min(1, Math.abs(delta.w))) - cone;
      if (excess <= 0) continue;
      const axis = this.axis.set(delta.x, delta.y, delta.z).normalize().multiplyScalar(Math.sign(delta.w));
      const omega = this.speed;
      body.angvel(omega);
      const outward = omega.dot(axis) - this.spin.dot(axis);
      if (outward > -12 * excess) body.setAngvel(omega.addScaledVector(axis, -outward - 12 * excess), true);
    }
    return distance < 12 ** 2;
  }

  contacts(dt: number, blood: Blood) {
    if (this.frozen) return;
    this.poseIn -= dt;
    this.splashIn -= dt;
    let still = this.landed;
    const wasLanded = this.landed;
    for (const segment of this.segments) {
      const { body, previous } = segment;
      if (body.isSleeping()) continue;
      const collider = body.collider(0);
      let ground: THREE.Vector3 | undefined;
      this.world.contactPairsWith(collider, (other) => {
        if (other.parent() && !other.parent()!.isFixed()) return;
        this.world.contactPair(collider, other, (m, flipped) => {
          // Solver contacts are transient. Use the persistent point on the fixed surface.
          if (!m.numContacts() || Math.abs(m.normal().y) < 0.55 || m.contactDist(0) > 0.025) return;
          const p = flipped ? m.localContactPoint1(0) : m.localContactPoint2(0);
          if (p) ground = new V().copy(p).applyQuaternion(other.rotation()).add(other.translation());
        });
      });
      body.linvel(this.speed);
      const now = this.speed;
      if (still) {
        body.angvel(this.spin);
        still = now.lengthSq() < 0.035 && this.spin.lengthSq() < 0.36;
      }
      if (ground && this.age > 0.09) {
        const force = Math.min(-previous.y, now.y - previous.y);
        if (!this.landed || (force > 2.4 && this.splashIn <= 0)) {
          this.landed = true;
          this.splashIn = 0.14;
          blood.land(ground, previous, Math.min(1, Math.max(0.2, force / 11)));
        }
        const trail = segment.trail;
        if (!trail) segment.trail = ground;
        else if (trail.distanceTo(ground) > 0.19) {
          if (Math.hypot(now.x, now.z) > 1 && trail.distanceTo(ground) < 1.8) blood.slide(trail, ground);
          segment.trail = ground;
        }
      } else segment.trail = undefined;
      previous.copy(now);
    }
    if (this.far && !wasLanded && this.landed) {
      for (const { body } of this.segments) body.enableCcd(false);
    }
    this.quiet = still ? this.quiet + dt : 0;
    if (this.far && this.quiet > 0.45) {
      this.pose(true);
      this.frozen = true;
      for (const { body } of this.segments) body.sleep();
    }
  }

  position() {
    return this.segments[0].body.translation();
  }

  pose(force = false) {
    if (!force && (this.frozen || (this.far && this.poseIn > 0))) return;
    this.poseIn = this.far ? 1 / 30 : 0;
    for (const { body, bone, offset, rest } of this.segments) {
      const rot = this.relative.copy(body.rotation());
      const parent = bone.parent!;
      if (bone === this.segments[0].bone) {
        bone.position.copy(parent.worldToLocal(this.axis.copy(offset).applyQuaternion(rot).add(body.translation())));
      }
      bone.quaternion.copy(parent.getWorldQuaternion(this.inverse).invert().multiply(rot).multiply(rest));
    }
  }

  dispose() {
    for (const part of this.segments) this.world.removeRigidBody(part.body);
  }
}
