import * as THREE from 'three';
import type { Blood } from './blood';
import RAPIER from '@dimforge/rapier3d-compat';

const V = THREE.Vector3;
const Q = THREE.Quaternion;
const up = new V(0, 1, 0);
const joint = (node: THREE.Object3D) => new V().setFromMatrixPosition(node.matrixWorld);
const skeletons = new WeakMap<THREE.Object3D, Map<string, THREE.Object3D>>();

// Parent first. The body folds at the waist: the chest carries the shoulders and the neck, the pelvis both legs.
// Bone, end of the segment, radius (m), parent, mass (kg).
const parts: [string, string, number, number, number][] = [
  ['Hips', 'Spine1', 0.17, -1, 12],
  ['Spine1', 'Neck', 0.19, 0, 20],
  ['Neck', 'Head', 0.13, 1, 5],
  ...['Left', 'Right'].flatMap((side): [string, string, number, number, number][] => [
    [side + 'Arm', side + 'ForeArm', 0.082, 1, 2.4],
    [side + 'ForeArm', side + 'Hand', 0.067, side === 'Left' ? 3 : 7, 1.9],
    [side + 'UpLeg', side + 'Leg', 0.106, 0, 8.5],
    [side + 'Leg', side + 'Foot', 0.084, side === 'Left' ? 5 : 9, 4.5],
  ]),
];

/**
 * A ball joint, in the character's frame: x to its own side, y up, z forward. The limb turns freely within
 * `cone` of `rest`, and by `twist` around itself (rad).
 */
interface Socket { rest: THREE.Vector3; cone: number; twist: number }
const SOCKETS: Record<string, Socket> = {
  Spine1: { rest: new V(0, 1, 0.15), cone: 0.62, twist: 0.5 },
  Neck: { rest: new V(0, 1, 0.1), cone: 0.7, twist: 0.9 },
  Arm: { rest: new V(0.75, -0.35, 0.4), cone: 1.5, twist: 1.1 },
  UpLeg: { rest: new V(0.12, -1, 0.55), cone: 0.95, twist: 0.5 },
};
const KNEE = 2.32, ELBOW = 2.55; // rad, fully bent

// Muscles: each joint turns towards the wanted pose at `rate` (1/s), closing `grip` of the gap in speed per step.
const MUSCLE = { rate: 9, grip: 0.3, most: 7 };
const WHIP = 24;      // rad/s, no limb turns faster
const SHOCK = 0.2;    // s, the body whips freely before any reflex
const LIMP = 0.45;    // s, how fast the muscles let go on the ground
const WRITHE = 2.4;   // s on the ground with a little movement left
const BALANCE = { speed: 8, time: 0.8 }; // m/s, s: below this speed the walker fights to stay up

interface Segment {
  bone: THREE.Object3D;
  body: RAPIER.RigidBody;
  rest: THREE.Quaternion;
  offset: THREE.Vector3;
  previous: THREE.Vector3;
  trail?: THREE.Vector3;
  parent: number;
  mass: number;
  length: number;
  radius: number;
  axis: THREE.Vector3;   // along the limb, in the frame shared at the moment of the hit
  side: number;          // -1, 0, 1
  hinge?: THREE.Vector3; // elbows and knees
  knee: boolean;
  bend: number;          // rad, their angle at the moment of the hit
  socket?: { rest: THREE.Vector3; back: THREE.Quaternion; cone: number; twist: number };
  tone: number;          // share of the strength left in this limb
  phase: number;
}

type Limbs = { bone: THREE.Object3D; name: string; start: THREE.Vector3; center: THREE.Vector3; axis: THREE.Vector3; shape: RAPIER.Capsule; rot: THREE.Quaternion; parent: number; mass: number; length: number }[];

/** The pieces of a body as they are now. The ones that do not come from a file tell theirs (`userData.limbs`). */
export function anatomy(root: THREE.Object3D): Limbs {
  const own = root.userData.limbs as (() => Limbs) | undefined;
  if (own) return own();
  root.updateMatrixWorld(true);
  const bones = skeletons.get(root) ?? new Map<string, THREE.Object3D>();
  if (!bones.size) {
    skeletons.set(root, bones);
    root.traverse((n) => {
      if (n instanceof THREE.Bone) bones.set(n.name.replace(/^mixamorig:?/, '').replace(/_\d+$/, ''), n);
    });
  }
  return parts.map(([name, tip, radius, parent, mass], i) => {
    const bone = bones.get(name)!;
    const start = joint(bone),
      end = joint(bones.get(tip)!);
    if (i === 2) end.lerpVectors(start, end, 1.65);
    const center = start.clone().lerp(end, 0.5);
    const axis = end.sub(start);
    const length = axis.length();
    const shape = new RAPIER.Capsule(Math.max(0.02, axis.length() / 2 - radius * 0.55), radius);
    const rot = new Q().setFromUnitVectors(up, axis.normalize());
    return { bone, name, start, center, axis, shape, rot, parent, mass, length };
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
  /** How many rigid bodies it is made of. */
  get bodies(): number { return this.segments.length; }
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
  private readonly rotation = new Q();
  private readonly axis = new V();
  private readonly want = new V();
  private readonly down = new V();
  private readonly heading = new V();
  private readonly turn = new Q();
  private readonly forward = new V(0, 0, 1);
  private readonly left = new V(1, 0, 0);
  private readonly strength: number;
  private readonly balance: boolean;
  private grounded = 0;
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
    // The harder the hit, the less the body answers. Now and then it is knocked out at once.
    const severity = THREE.MathUtils.clamp((speed - 6) / 26, 0, 1);
    this.strength = Math.random() < severity * 0.4 ? 0.06 : 1 - severity * 0.6;
    this.balance = speed < BALANCE.speed;
    this.forward.applyQuaternion(root.quaternion);
    this.left.applyQuaternion(root.quaternion);
    const launch = direction.clone().multiplyScalar(speed * (wheel ? 0.76 : 1.08));
    launch.y += speed * (wheel ? 0.18 : leg ? 0.41 : local.y > 1.4 ? 0.14 : 0.3);
    const spin = point
      .clone()
      .sub(limbs[0].center)
      .cross(direction)
      .multiplyScalar(speed * 0.45)
      .clampLength(0, 9);
    for (const limb of limbs) {
      limb.center.add(hit.carry);
      limb.start.add(hit.carry);
    }
    // What is hit leaves with the vehicle, the rest is dragged along: that lag is what folds and whips the body.
    const drag = THREE.MathUtils.lerp(0.35, 0.88, Math.min(1, speed / 32));
    for (const { bone, start, center, rot, shape, parent, name, axis, mass, length } of limbs) {
      // Common initial frame lets both sides of a hinge share its true bend axis.
      const share = drag + (1 - drag) * Math.exp(-((center.distanceTo(point) / 0.55) ** 2));
      const v = launch.clone().multiplyScalar(share).add(spin.clone().cross(center.clone().sub(limbs[0].center)));
      const body = world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(center.x, center.y, center.z)
          .setAdditionalSolverIterations(4)
          .setLinvel(v.x, v.y, v.z)
          .setAngvel(spin)
          .setAngularDamping(0.7)
          .setLinearDamping(0.12)
          .setCcdEnabled(true),
      );
      world.createCollider(
        new RAPIER.ColliderDesc(shape)
          .setRotation(rot)
          .setCollisionGroups(0x0004fffb)
          .setFriction(0.68)
          .setRestitution(0.05)
          .setMass(mass),
        body,
      );
      const offset = start.clone().sub(center);
      const side = name.startsWith('Left') ? 1 : name.startsWith('Right') ? -1 : 0;
      const segment: Segment = { body, bone, offset, previous: v, rest: bone.getWorldQuaternion(new Q()), parent, mass, length,
        radius: shape.radius, axis, side, knee: false, bend: 0, tone: 1, phase: Math.random() * Math.PI * 2 };
      this.segments.push(segment);
      if (parent < 0) continue;
      const p = this.segments[parent].body;
      const anchor = start.clone().sub(limbs[parent].center);
      const socket = SOCKETS[name.replace(/^(Left|Right)/, '')];
      if (socket) {
        world.createImpulseJoint(RAPIER.JointData.spherical(anchor, offset), p, body, true);
        const rest = this.local(socket.rest, side).normalize();
        segment.socket = { ...socket, rest, back: new Q().setFromUnitVectors(rest, axis) };
      } else {
        const upper = limbs[parent].axis;
        const bend = upper.angleTo(axis);
        const hinge = upper.clone().cross(axis);
        const knee = name.endsWith('Leg');
        if (hinge.lengthSq() < 0.001) hinge.copy(this.left).multiplyScalar(knee ? 1 : -1);
        const joint = world.createImpulseJoint(
          RAPIER.JointData.revolute(anchor, offset, hinge.normalize()),
          p,
          body,
          true,
        );
        (joint as RAPIER.RevoluteImpulseJoint).setLimits(-bend, (knee ? KNEE : ELBOW) - bend);
        segment.hinge = hinge;
        segment.bend = bend;
        segment.knee = knee;
      }
    }
    // A limb hit hard hangs loose, down to its end.
    if (speed > 9 && index > 2) {
      this.segments[index].tone = 0.05;
      for (const limb of this.segments) if (limb.parent === index) limb.tone = 0.05;
    }
    const target = this.segments[index].body;
    target.applyImpulseAtPoint(
      direction.multiplyScalar(target.mass() * speed * 0.42),
      point.clone().add(hit.carry),
      true,
    );
  }

  /** From the character's frame (x to the limb's side) to the one shared by all bodies at the moment of the hit. */
  private local(v: THREE.Vector3, side: number): THREE.Vector3 {
    return new V(0, v.y, 0).addScaledVector(this.left, v.x * side).addScaledVector(this.forward, v.z);
  }

  /** Strength of the reflexes now, 0 = a rag. */
  private get tone(): number {
    if (this.age < SHOCK) return 0.12 * this.strength;
    if (!this.landed) return this.strength;
    if (this.grounded > WRITHE) return 0;
    return this.strength * Math.max(Math.exp(-this.grounded / LIMP), 0.14 * (1 - this.grounded / WRITHE));
  }

  /** Turn a limb and its parent towards each other's wanted angle, without any outside help. */
  private pull(limb: Segment, error: THREE.Quaternion, frame: THREE.Quaternion, tone: number): void {
    const parent = this.segments[limb.parent];
    const angle = 2 * Math.acos(Math.min(1, Math.abs(error.w)));
    const speed = this.axis.set(error.x, error.y, error.z);
    if (speed.lengthSq() > 1e-9) speed.normalize().multiplyScalar(Math.sign(error.w) * angle * MUSCLE.rate).applyQuaternion(frame);
    limb.body.angvel(this.speed);
    parent.body.angvel(this.spin);
    speed.sub(this.speed).add(this.spin).multiplyScalar(MUSCLE.grip * tone).clampLength(0, MUSCLE.most * tone);
    // Turning a limb around itself takes far less than swinging it.
    const along = this.want.copy(limb.axis).applyQuaternion(this.turn.copy(limb.body.rotation()));
    const twist = speed.dot(along);
    const swing = limb.mass * (limb.length ** 2 / 3 + limb.radius ** 2 / 4), spin = limb.mass * limb.radius ** 2 / 2;
    speed.multiplyScalar(swing).addScaledVector(along, twist * (spin - swing));
    limb.body.applyTorqueImpulse(speed, true);
    parent.body.applyTorqueImpulse(speed.negate(), true);
  }

  private muscles(): void {
    const tone = this.tone;
    if (tone < 0.02) return;
    const [pelvis, chest] = this.segments;
    // Slow and weak once down.
    const pace = this.landed ? 4 : 11, reach = this.landed ? 0.5 : 0.42;
    for (const limb of this.segments) {
      if (limb.parent < 0) continue;
      const strength = tone * limb.tone;
      if (strength < 0.01) continue;
      const frame = this.inverse.copy(this.segments[limb.parent].body.rotation());
      const back = this.relative.copy(frame).invert();
      const wave = Math.sin(this.age * pace + limb.phase);
      const error = this.turn;
      if (limb.hinge) {
        const bend = (limb.knee ? 0.75 : 0.55) + reach * wave;
        error.setFromAxisAngle(limb.hinge, Math.max(0.05, bend) - limb.bend);
      } else {
        const want = this.want;
        if (limb.side && limb.parent === 1) {
          // Arms go out towards the ground and the way the body flies, wherever the chest is facing.
          this.down.set(0, -1, 0).applyQuaternion(back);
          this.heading.copy(chest.body.linvel()).clampLength(0, 1).applyQuaternion(back);
          want.copy(this.left).multiplyScalar(limb.side * 0.6).addScaledVector(this.forward, 0.4 + reach * wave)
            .addScaledVector(this.down, 0.7).addScaledVector(this.heading, 0.45);
          want.y += reach * Math.cos(this.age * pace * 0.8 + limb.phase);
        } else if (limb.side) {
          want.copy(this.left).multiplyScalar(limb.side * 0.16).addScaledVector(this.forward, 0.45 + reach * wave);
          want.y = -1;
        } else {
          want.copy(this.forward).multiplyScalar(limb === chest ? 0.3 : 0.5); // curled up, chin in
          want.y = 1;
        }
        error.setFromUnitVectors(limb.axis, want.normalize());
      }
      error.multiply(back.multiply(this.rotation.copy(limb.body.rotation())).invert());
      this.pull(limb, error, frame, strength);
    }
    if (this.balance && !this.landed && this.age < BALANCE.time) for (const limb of [pelvis, chest]) {
      // The feet are not simulated: what they would do to keep the walker up.
      const lean = this.axis.copy(up).applyQuaternion(this.turn.copy(limb.body.rotation())).cross(up);
      limb.body.angvel(this.speed);
      lean.multiplyScalar(8).sub(this.speed).multiplyScalar(0.12 * limb.mass * 0.06 * (1 - this.age / BALANCE.time));
      limb.body.applyTorqueImpulse(lean, true);
    }
  }

  /** Damped stops of the ball joints: how far the limb swings from its resting direction, how much it twists. */
  private limit(limb: Segment): void {
    const { body, socket } = limb;
    if (!socket || body.isSleeping()) return;
    const parent = this.segments[limb.parent].body;
    const frame = this.inverse.copy(parent.rotation());
    // Resting direction → current one, in the parent's frame.
    const delta = this.relative.copy(frame).invert().multiply(this.rotation.copy(body.rotation())).multiply(socket.back);
    if (delta.w < 0) delta.set(-delta.x, -delta.y, -delta.z, -delta.w);
    const along = delta.x * socket.rest.x + delta.y * socket.rest.y + delta.z * socket.rest.z;
    const twist = 2 * Math.atan2(along, delta.w);
    const size = Math.hypot(along, delta.w) || 1;
    this.turn.set(-socket.rest.x * along / size, -socket.rest.y * along / size, -socket.rest.z * along / size, delta.w / size);
    const swing = delta.multiply(this.turn);
    const angle = 2 * Math.acos(Math.min(1, Math.abs(swing.w)));
    this.stop(body, parent, this.axis.set(swing.x, swing.y, swing.z).multiplyScalar(Math.sign(swing.w) || 1), angle - socket.cone, frame);
    const turned = Math.atan2(Math.sin(twist), Math.cos(twist));
    this.stop(body, parent, this.axis.copy(socket.rest).applyQuaternion(swing).multiplyScalar(Math.sign(turned)), Math.abs(turned) - socket.twist, frame);
  }

  private stop(body: RAPIER.RigidBody, parent: RAPIER.RigidBody, axis: THREE.Vector3, excess: number, frame: THREE.Quaternion): void {
    if (excess <= 0 || axis.lengthSq() < 1e-9) return;
    axis.normalize().applyQuaternion(frame);
    parent.angvel(this.spin);
    body.angvel(this.speed);
    const outward = this.speed.dot(axis) - this.spin.dot(axis);
    const back = -Math.min(12 * excess, 8);
    if (outward > back) body.setAngvel(this.speed.addScaledVector(axis, back - outward), true);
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
    if (this.landed) this.grounded += this.world.timestep;
    this.muscles();
    for (const limb of this.segments) {
      this.limit(limb);
      this.spin.copy(limb.body.angvel());
      if (this.spin.lengthSq() > WHIP ** 2) limb.body.setAngvel(this.spin.setLength(WHIP), true);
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
          if (!this.landed) for (const { body } of this.segments) body.setAngularDamping(2);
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
