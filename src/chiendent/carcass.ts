import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import type { Blood } from '../blood';
import type { Strike } from '../ragdoll';
import type { Design, PartSpec } from './anatomy';

const V = THREE.Vector3;
// Rapier fills the object it is given: a body is looked at hundreds of times an image, without making one each time.
const facing = (body: RAPIER.RigidBody, out: THREE.Quaternion): THREE.Quaternion => body.rotation(out) as THREE.Quaternion;
const resting = (body: RAPIER.RigidBody, out: THREE.Vector3): THREE.Vector3 => body.translation(out) as THREE.Vector3;
const going = (body: RAPIER.RigidBody, out: THREE.Vector3): THREE.Vector3 => body.linvel(out) as THREE.Vector3;
const Q = THREE.Quaternion;
const SCOOP = 7; // m/s upwards at most for what is scooped up by a bonnet
const up = new V(0, 1, 0);

// Muscles: each joint turns towards the wanted pose at `rate` (1/s), closing `grip` of the gap in speed per step.
const MUSCLE = { rate: 9, grip: 0.3, most: 7 };
const WHIP = 24;      // rad/s, no limb turns faster
/** What rolls: rad/s it may turn at, and how its turning is held back in the air, on the ground, and once it is slow enough for its thorns to catch. */
const ROLL = { whip: 90, air: 0.15, ground: 1.6, caught: 14, slow: 1.6 };
const SHOCK = 0.2;    // s, the body whips freely before any reflex
const LIMP = 0.45;    // s, how fast the muscles let go on the ground
const WRITHE = 2.4;   // s on the ground with a little movement left
const BALANCE = { speed: 8, time: 0.8 }; // m/s, s: below this speed what stands upright fights to stay up

type Limb = Strike['limbs'][number] & { spec: PartSpec };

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
  spec: PartSpec;
  hinge?: THREE.Vector3;
  bend: number;          // rad, the angle of a hinge at the moment of the hit
  socket?: { rest: THREE.Vector3; back: THREE.Quaternion; cone: number; twist: number };
  tone: number;          // share of the strength left in this limb
  phase: number;
}

/** Something it wore, knocked off: a body of its own, that carries one bone. */
export interface Shed {
  bone: THREE.Object3D;
  body: RAPIER.RigidBody;
  rest: THREE.Quaternion;
  offset: THREE.Vector3;
}

/**
 * The pieces of a creature as they are now, for what hits it: one capsule per piece of its design, wherever its bones are.
 * Same shape as what `anatomy` gives for the models that come from a file.
 */
export function limbs(root: THREE.Object3D, design: Design, bones: THREE.Object3D[]): Limb[] {
  root.updateMatrixWorld(true);
  const scale = root.scale.x;
  return design.parts.map((spec) => {
    const bone = bones[spec.bone], start = new V().setFromMatrixPosition(bone.matrixWorld);
    const end = new V().subVectors(spec.tip, design.bones[spec.bone].at).applyMatrix4(bone.matrixWorld);
    const center = start.clone().lerp(end, 0.5), axis = end.sub(start), length = axis.length(), radius = spec.radius * scale;
    const shape = new RAPIER.Capsule(Math.max(0.02, length / 2 - radius * 0.55), radius);
    const rot = new Q().setFromUnitVectors(up, axis.normalize());
    return { bone, name: spec.name, start, center, axis, shape, rot, parent: spec.parent, mass: spec.mass * scale ** 3, length, spec };
  });
}

/**
 * A creature of the Chiendent once something has knocked it down: one rigid body per piece of its design, held together by
 * the joints that design describes. What its reflexes do comes from the design too: a spider folds its legs, a beet rolls.
 */
export class Carcass {
  private readonly segments: Segment[] = [];
  /** What it wore and lost at the blow: each thing with its own body, and the bone that follows it. */
  readonly loose: Shed[] = [];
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
  private readonly place = new V();
  private readonly where = new V();
  private readonly forward = new V(0, 0, 1);
  private readonly left = new V(1, 0, 0);
  private readonly strength: number;
  private readonly balance: boolean;
  private grounded = 0;
  readonly struck: string;
  private readonly sap: number;

  /** `heavy`: 0 for what a bumper throws like a rag, 1 for what it only tips over. `bounce`: against the ground. */
  constructor(private world: RAPIER.World, readonly root: THREE.Object3D, design: Design, hit: Strike, velocity: THREE.Vector3, { heavy = 0, bounce = 0.05, sap = 1 } = {}) {
    const list = hit.limbs as Limb[], { index, normal, point, wheel, local } = hit;
    this.struck = list[index].name;
    this.sap = sap;
    const leg = list[index].spec.role === 'leg';
    const speed = Math.min(42, velocity.length());
    const direction = velocity.clone().normalize().lerp(normal, 0.34).normalize();
    // A band never leaves as one heap: each is thrown a little towards the side of the vehicle it stood on, and a little
    // further, shorter or higher than the next.
    const aside = THREE.MathUtils.clamp(local.x / 0.9, -1, 1) * 0.2 + (Math.random() - 0.5) * 0.3;
    direction.addScaledVector(this.axis.crossVectors(up, velocity).setY(0).normalize(), aside * (wheel ? 0.4 : 1)).normalize();
    // The faster the hit, the less they differ in height: a body already flies far, and must come down again.
    const far = 0.82 + 0.33 * Math.random(), high = 0.85 + (speed > 30 ? 0.3 : 0.6) * Math.random();
    // Now and then what is light and caught low is scooped up: it leaves slower than the vehicle and higher, and goes over it.
    const scooped = !wheel && heavy < 0.3 && local.y < 1.1 && velocity.length() > 11 && Math.random() < 0.45;
    // The harder the hit, the less the body answers. Now and then it is knocked out at once.
    const severity = THREE.MathUtils.clamp((speed - 6) / 26, 0, 1);
    this.strength = Math.random() < severity * 0.4 ? 0.06 : 1 - severity * 0.6;
    this.balance = speed < BALANCE.speed && Math.abs(list[0].axis.y) > 0.7;
    this.forward.applyQuaternion(root.quaternion);
    this.left.applyQuaternion(root.quaternion);
    // What is heavy leaves slower and lower, and turns over instead.
    const launch = direction.clone().multiplyScalar(speed * (wheel ? 0.76 : scooped ? 0.64 : 1.08) * (1 - 0.42 * heavy) * far);
    // Scooped up, it clears the roof and no more, however fast the vehicle goes.
    launch.y += (scooped ? Math.min(speed * 0.5, SCOOP) : speed * (wheel ? 0.18 : leg ? 0.41 : local.y > 1.4 ? 0.14 : 0.3)) * (1 - 0.55 * heavy) * high;
    const spin = point.clone().sub(list[0].center).cross(direction).multiplyScalar(speed * 0.45);
    if (heavy > 0.3) spin.addScaledVector(this.axis.crossVectors(up, direction), speed * 0.3 * heavy);
    spin.clampLength(0, 9);
    for (const limb of list) {
      limb.center.add(hit.carry);
      limb.start.add(hit.carry);
    }
    // What is hit leaves with the vehicle, the rest is dragged along: that lag is what folds and whips the body.
    const drag = THREE.MathUtils.lerp(0.35, 0.88, Math.min(1, speed / 32));
    for (const { bone, start, center, rot, shape, parent, axis, mass, length, spec } of list) {
      const share = drag + (1 - drag) * Math.exp(-((center.distanceTo(point) / 0.55) ** 2));
      const v = launch.clone().multiplyScalar(share).add(spin.clone().cross(center.clone().sub(list[0].center)));
      const body = world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(center.x, center.y, center.z)
          .setAdditionalSolverIterations(4)
          .setLinvel(v.x, v.y, v.z)
          .setAngvel(spin)
          .setAngularDamping(spec.rolls ? ROLL.air : 0.7)
          .setLinearDamping(0.12)
          .setCcdEnabled(true),
      );
      const collider = new RAPIER.ColliderDesc(shape).setRotation(rot).setCollisionGroups(0x0004fffb).setFriction(spec.rolls ? 0.9 : 0.68).setRestitution(bounce).setMass(mass);
      // A ball gets back from the ground what it is made to give, whatever the ground is made of.
      if (spec.rolls) collider.setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max);
      world.createCollider(collider, body);
      const offset = start.clone().sub(center);
      const segment: Segment = { body, bone, offset, previous: v, rest: bone.getWorldQuaternion(new Q()), parent, mass, length, radius: shape.radius, axis, spec, bend: 0, tone: 1, phase: Math.random() * Math.PI * 2 };
      this.segments.push(segment);
      if (parent < 0) continue;
      const p = this.segments[parent].body, anchor = start.clone().sub(list[parent].center), joint = spec.joint ?? { kind: 'ball' as const, cone: 0.4, twist: 0.3 };
      if (joint.kind === 'ball') {
        world.createImpulseJoint(RAPIER.JointData.spherical(anchor, offset), p, body, true);
        // Its resting direction is the one of the design, wherever the walk had taken it.
        const rest = this.local(this.axis.subVectors(spec.tip, design.bones[spec.bone].at)).normalize();
        segment.socket = { cone: joint.cone, twist: joint.twist, rest, back: new Q().setFromUnitVectors(rest, axis) };
      } else {
        const upper = list[parent].axis, bend = upper.angleTo(axis), hinge = upper.clone().cross(axis);
        if (hinge.lengthSq() < 0.001) {
          // Straight at the moment of the hit: it folds the way the design does.
          const from = design.parts[parent];
          hinge.copy(this.local(this.axis.subVectors(from.tip, design.bones[from.bone].at).cross(this.want.subVectors(spec.tip, design.bones[spec.bone].at))));
          if (hinge.lengthSq() < 1e-6) hinge.copy(this.left);
        }
        const made = world.createImpulseJoint(RAPIER.JointData.revolute(anchor, offset, hinge.normalize()), p, body, true);
        (made as RAPIER.RevoluteImpulseJoint).setLimits(-bend, Math.max(0.1, joint.most - bend));
        segment.hinge = hinge;
        segment.bend = bend;
      }
    }
    // What hangs in a ball is not held to it by any muscle: the ball turns around it.
    for (const limb of this.segments) if (limb.parent >= 0 && this.segments[limb.parent].spec.rolls) limb.tone = 0;
    // A limb hit hard hangs loose, down to its end.
    if (speed > 9 && list[index].spec.role !== 'core' && list[index].spec.role !== 'trunk') {
      this.segments[index].tone = 0.05;
      for (const limb of this.segments) if (limb.parent === index) limb.tone = 0.05;
    }
    // What it wore comes off if the hit is hard enough, and goes its own way: the rest of it stays on its bones.
    for (const item of design.loose ?? []) {
      if (speed < item.hold) continue;
      const bone = root.getObjectByName(design.bones[item.bone].name);
      if (!bone) continue;
      const scale = root.scale.x, rest = bone.getWorldQuaternion(new Q());
      const center = new V().subVectors(item.at, design.bones[item.bone].at).applyMatrix4(bone.matrixWorld).add(hit.carry);
      const offset = new V().setFromMatrixPosition(bone.matrixWorld).add(hit.carry).sub(center);
      // Lighter than what wore it: it leaves faster and higher, tumbling.
      const v = launch.clone().multiplyScalar(0.85 + 0.35 * Math.random());
      v.y += speed * (0.1 + 0.14 * Math.random());
      v.addScaledVector(this.left, speed * 0.16 * (Math.random() - 0.5));
      const body = world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(center.x, center.y, center.z)
          .setLinvel(v.x, v.y, v.z)
          .setAngvel({ x: 9 * (Math.random() - 0.5), y: 6 * (Math.random() - 0.5), z: 9 * (Math.random() - 0.5) })
          .setAngularDamping(0.5)
          .setLinearDamping(0.1)
          .setCcdEnabled(true),
      );
      world.createCollider(
        RAPIER.ColliderDesc.cylinder(Math.max(0.02, item.half * scale), item.radius * scale)
          .setRotation(new Q().setFromUnitVectors(up, this.axis.copy(item.axis).applyQuaternion(rest).normalize()))
          .setCollisionGroups(0x0004fffb).setFriction(0.6).setRestitution(0.3).setMass(item.mass * scale ** 3),
        body,
      );
      this.loose.push({ bone, body, rest, offset });
    }
    const target = this.segments[index].body;
    target.applyImpulseAtPoint(direction.multiplyScalar(target.mass() * speed * 0.42 * (1 - 0.5 * heavy)), point.clone().add(hit.carry), true);
  }

  /** From the creature's frame (x to its left, z ahead) to the one shared by all bodies at the moment of the hit. */
  private local(v: THREE.Vector3, out = new V()): THREE.Vector3 {
    const { x, y, z } = v; // `out` may be `v` itself
    return out.set(0, y, 0).addScaledVector(this.left, x).addScaledVector(this.forward, z);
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
    const along = this.want.copy(limb.axis).applyQuaternion(facing(limb.body, this.turn));
    const twist = speed.dot(along);
    const swing = limb.mass * (limb.length ** 2 / 3 + limb.radius ** 2 / 4), spin = limb.mass * limb.radius ** 2 / 2;
    speed.multiplyScalar(swing).addScaledVector(along, twist * (spin - swing));
    limb.body.applyTorqueImpulse(speed, true);
    parent.body.applyTorqueImpulse(speed.negate(), true);
  }

  private muscles(): void {
    const tone = this.tone;
    if (tone < 0.02) return;
    const core = this.segments[0];
    // Slow and weak once down.
    const pace = this.landed ? 4 : 11, reach = this.landed ? 0.5 : 0.42;
    for (const limb of this.segments) {
      if (limb.parent < 0) continue;
      const { spec } = limb, reflex = spec.reflex ?? {}, strength = tone * limb.tone;
      if (strength < 0.01) continue;
      const frame = facing(this.segments[limb.parent].body, this.inverse);
      const back = this.relative.copy(frame).invert();
      const beat = (reflex.wave ?? 0.4) * Math.sin(this.age * pace + limb.phase);
      const error = this.turn;
      if (limb.hinge) error.setFromAxisAngle(limb.hinge, Math.max(0.05, (reflex.bend ?? 0.6) + reach * beat) - limb.bend);
      else {
        const want = this.want;
        if (reflex.want) this.local(this.axis.copy(reflex.want).setX(reflex.want.x * (spec.side || 1)), want);
        else want.copy(limb.socket!.rest);
        want.normalize().addScaledVector(this.forward, reach * beat);
        if (spec.role === 'arm') {
          // Arms go out towards the ground and the way the body flies, wherever the chest is facing.
          this.down.set(0, -1, 0).applyQuaternion(back);
          going(core.body, this.heading).clampLength(0, 1).applyQuaternion(back);
          want.addScaledVector(this.down, 0.7).addScaledVector(this.heading, 0.45);
          want.y += reach * Math.cos(this.age * pace * 0.8 + limb.phase);
        }
        error.setFromUnitVectors(limb.axis, want.normalize());
      }
      error.multiply(back.multiply(facing(limb.body, this.rotation)).invert());
      this.pull(limb, error, frame, strength);
    }
    if (this.balance && !this.landed && this.age < BALANCE.time) for (const limb of this.segments.slice(0, 2)) {
      // The feet are not simulated: what they would do to keep it up.
      const lean = this.axis.copy(up).applyQuaternion(facing(limb.body, this.turn)).cross(up);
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
    const frame = facing(parent, this.inverse);
    // Resting direction → current one, in the parent's frame.
    const delta = this.relative.copy(frame).invert().multiply(facing(body, this.rotation)).multiply(socket.back);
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

  /** How many pieces hold together. */
  get size(): number { return this.segments.length; }
  /** How many things it wore have come off. */
  get shed(): number { return this.loose.length; }
  /** How many rigid bodies it costs. */
  get bodies(): number { return this.segments.length + this.loose.length; }

  before(vehicle: THREE.Vector3): boolean {
    const distance = vehicle.distanceToSquared(this.position());
    if (this.frozen) {
      if (distance > 12 ** 2) return false;
      this.frozen = false;
      this.quiet = 0;
      for (const { body } of this.segments) body.wakeUp();
      for (const { body } of this.loose) body.wakeUp();
    }
    const far = distance > (this.far ? 14 : 18) ** 2;
    if (far !== this.far) {
      this.far = far;
      for (const { body } of this.segments) {
        body.setAdditionalSolverIterations(far ? 0 : 4);
        body.enableCcd(!far || !this.landed);
      }
      for (const { body } of this.loose) body.enableCcd(!far);
    }
    if (this.landed) this.grounded += this.world.timestep;
    this.muscles();
    for (const limb of this.segments) {
      this.limit(limb);
      limb.body.angvel(this.spin);
      const most = limb.spec.rolls ? ROLL.whip : WHIP;
      if (this.spin.lengthSq() > most ** 2) limb.body.setAngvel(this.spin.setLength(most), true);
      // Down and slow, its thorns catch in the sand: it does not roll on for ever, nor down every slope.
      if (limb.spec.rolls && this.landed) {
        limb.body.linvel(this.speed);
        limb.body.setAngularDamping(ROLL.ground + (ROLL.caught - ROLL.ground) * Math.max(0, 1 - this.speed.length() / ROLL.slow));
      }
    }
    return distance < 12 ** 2;
  }

  contacts(dt: number, blood: Blood): void {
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
          if (!this.landed) for (const { body, spec } of this.segments) body.setAngularDamping(spec.rolls ? ROLL.ground : 2);
          this.landed = true;
          this.splashIn = 0.14;
          blood.land(ground, previous, Math.min(1, Math.max(0.2, force / 11)), this.sap);
        }
        const trail = segment.trail;
        if (!trail) segment.trail = ground;
        else if (trail.distanceTo(ground) > 0.19) {
          if (Math.hypot(now.x, now.z) > 1 && trail.distanceTo(ground) < 1.8) blood.slide(trail, ground, this.sap);
          segment.trail = ground;
        }
      } else segment.trail = undefined;
      previous.copy(now);
    }
    if (this.far && !wasLanded && this.landed) for (const { body } of this.segments) body.enableCcd(false);
    this.quiet = still ? this.quiet + dt : 0;
    if (this.far && this.quiet > 0.45) {
      this.pose(true);
      this.frozen = true;
      for (const { body } of this.segments) body.sleep();
      for (const { body } of this.loose) body.sleep();
    }
  }

  /** Where its core is. The same vector at each call: to be read at once. */
  position() {
    return resting(this.segments[0].body, this.where);
  }

  /** The bodies, onto the bones they carry. The bones in between keep the pose they had. */
  pose(force = false): void {
    if (!force && (this.frozen || (this.far && this.poseIn > 0))) return;
    this.poseIn = this.far ? 1 / 30 : 0;
    for (const { body, bone, offset, rest } of this.segments) {
      const rot = facing(body, this.relative);
      const parent = bone.parent!;
      if (bone === this.segments[0].bone) bone.position.copy(parent.worldToLocal(this.axis.copy(offset).applyQuaternion(rot).add(resting(body, this.place))));
      bone.quaternion.copy(parent.getWorldQuaternion(this.inverse).invert().multiply(rot).multiply(rest));
    }
    // What came off, once what it was on has its place.
    for (const { body, bone, offset, rest } of this.loose) {
      const rot = facing(body, this.relative), parent = bone.parent!;
      parent.updateWorldMatrix(true, false);
      bone.position.copy(parent.worldToLocal(this.axis.copy(offset).applyQuaternion(rot).add(resting(body, this.place))));
      bone.quaternion.copy(parent.getWorldQuaternion(this.inverse).invert().multiply(rot).multiply(rest));
    }
  }

  dispose(): void {
    for (const part of this.segments) this.world.removeRigidBody(part.body);
    for (const part of this.loose) this.world.removeRigidBody(part.body);
  }
}
