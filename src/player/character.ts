import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Terrain } from '../terrain';

/** Pete's body, m. The hat is above it: it bends. */
export const BODY = { radius: 0.27, height: 1.34 };
/** What the ground may ask of him. */
export const GROUND = { climb: 0.87, step: 0.34, snap: 0.32 }; // rad, m, m
const HALF = BODY.height / 2;
const SKIN = 0.02;
// High half: what it is, low half: what it touches. He is no obstacle for the vehicles, which would stop dead against him.
const PETE = 0x00040003;
/** How he looks for what is around: as anything that touches the world, without the fallen zombies nor the splinters. */
export const SEEN = 0x00010003;
const { EXCLUDE_SENSORS } = RAPIER.QueryFilterFlags;
const REACH = 1.6; // m under the feet where the ground is looked for
const SAFE_EVERY = 0.4; // s
const GRIP = 5; // m/s², of what carries him, before his feet slide
const TRAPPED = 1.2; // s inside something before he is taken elsewhere
const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 };
const DOWN = { x: 0, y: -1, z: 0 };

/**
 * A capsule moved by its velocity in the world of the vehicles. Rapier slides it along the walls and up the steps;
 * the ground under the feet is asked once per step.
 */
export class Character {
  /** Under the feet, after the last step and before it. */
  readonly at = new THREE.Vector3();
  readonly before = new THREE.Vector3();
  /** His own, m/s, without that of what carries him. */
  readonly velocity = new THREE.Vector3();
  /** Of what he stands on. */
  readonly carry = new THREE.Vector3();
  /** What was really covered during the last step, m/s, carried part left out. */
  readonly real = new THREE.Vector3();
  readonly normal = new THREE.Vector3(0, 1, 0);
  grounded = false;
  /** Under the feet: null for the ground itself. */
  support: RAPIER.Collider | null = null;
  /** rad/s, of what he stands on. */
  spin = 0;
  /** m from the feet to the ground, at most `REACH` unless asked otherwise. */
  clearance = 0;
  /** Nothing within reach under his feet: a fall, not a hop. */
  get high(): boolean { return this.clearance >= REACH; }
  bumped = false;
  /** Hit by something that moves: its velocity. */
  struck: THREE.Vector3 | null = null;
  /** His own vehicle, just after he jumped out of it. */
  ignored: RAPIER.Collider | null = null;
  enabled = false;
  /** Adventure: a leaning wall of clay does not carry him. Off in free roaming, which has none. */
  steepSlips = false;

  private readonly body: RAPIER.RigidBody;
  readonly collider: RAPIER.Collider;
  private readonly controller: RAPIER.KinematicCharacterController;
  private readonly slim = new RAPIER.Capsule(HALF - BODY.radius - 0.02, BODY.radius - 0.06);
  private readonly whole = new RAPIER.Capsule(HALF - BODY.radius, BODY.radius);
  private readonly down = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, DOWN);
  private readonly want = new THREE.Vector3();
  private readonly moved = new THREE.Vector3();
  private readonly middle = new THREE.Vector3();
  private readonly goal = new THREE.Vector3();
  private readonly blow = new THREE.Vector3();
  private readonly safe = new THREE.Vector3();
  private readonly meets = (other: RAPIER.Collider) => other !== this.ignored;
  private safeIn = 0;
  private trapped = 0;
  private carrier: RAPIER.RigidBody | null = null; // what carried him at the last step
  private under: RAPIER.Collider | null = null; // the closest thing below, touched or not
  private leapt = 0; // s left without looking for the ground, after a jump

  constructor(private readonly world: RAPIER.World, private readonly terrain: Terrain) {
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
    this.body.userData = 'bush'; // how he sounds against a bumper: soft
    this.collider = world.createCollider(RAPIER.ColliderDesc.capsule(HALF - BODY.radius, BODY.radius).setTranslation(0, HALF, 0).setCollisionGroups(PETE).setFriction(0.4), this.body);
    this.body.setEnabled(false);
    this.controller = world.createCharacterController(SKIN);
    this.controller.setUp({ x: 0, y: 1, z: 0 });
    this.controller.setSlideEnabled(true);
    this.controller.setMaxSlopeClimbAngle(GROUND.climb);
    this.controller.setMinSlopeSlideAngle(GROUND.climb);
    this.controller.enableAutostep(GROUND.step, 0.16, false);
    this.controller.setApplyImpulsesToDynamicBodies(true);
    this.controller.setCharacterMass(55);
  }

  /** Into the world, feet at `at`. `sure`: a place where he may be brought back to. */
  enable(at: THREE.Vector3, velocity?: THREE.Vector3, sure = false): void {
    this.enabled = true;
    this.body.setEnabled(true);
    this.place(at, sure);
    this.velocity.set(0, 0, 0);
    if (velocity) this.velocity.copy(velocity);
    this.leapt = velocity && velocity.y > 1 ? 0.15 : 0;
  }

  disable(): void {
    if (!this.enabled) return;
    this.enabled = false;
    this.body.setEnabled(false);
    this.ignored = this.struck = this.support = null;
  }

  /** Somewhere else at once: nothing to draw in between. */
  place(at: THREE.Vector3, sure = true): void {
    this.at.copy(at);
    this.before.copy(at);
    if (sure || this.safe.distanceToSquared(at) > 80 ** 2) this.safe.copy(at);
    this.body.setTranslation(at, true);
    this.body.setNextKinematicTranslation(at);
    this.world.propagateModifiedBodyPositionsToColliders();
    this.velocity.set(0, 0, 0);
    this.carry.set(0, 0, 0);
    this.real.set(0, 0, 0);
    this.support = this.struck = null;
    this.safeIn = SAFE_EVERY;
    this.trapped = this.spin = 0;
    this.grounded = false;
    this.probe(REACH);
  }

  /** Off the ground, on purpose. */
  leap(speed: number): void {
    this.velocity.x += this.carry.x;
    this.velocity.z += this.carry.z;
    this.velocity.y = speed + Math.max(0, this.carry.y);
    this.carry.set(0, 0, 0);
    this.support = null;
    this.spin = 0;
    this.grounded = false;
    this.leapt = 0.12;
  }

  /** Before each step of the physics. `sticky`: held to the ground over the bumps. */
  step(dt: number, sticky = true): void {
    const { at, velocity, carry, want, controller, moved, real } = this;
    this.before.copy(at);
    this.leapt -= dt;
    this.separate(dt);
    const wasGrounded = this.grounded;
    want.copy(velocity).add(carry).multiplyScalar(dt);
    if (wasGrounded && sticky && this.leapt <= 0) controller.enableSnapToGround(GROUND.snap);
    else controller.disableSnapToGround();
    controller.computeColliderMovement(this.collider, want, EXCLUDE_SENSORS, SEEN, this.meets);
    controller.computedMovement(moved);
    // On a flat plank Rapier sometimes stumbles over the floor itself and gives nothing back: once more, a hair higher.
    // On one that goes down it stumbles all the way, and he slips off it: there he goes along first, and down after, held to it.
    const sinks = carry.y < 0;
    if (wasGrounded && Math.hypot(moved.x, moved.z) < (sinks ? 0.97 : 0.2) * Math.hypot(want.x, want.z) && !this.walled()) {
      want.y = sinks ? 0.004 : want.y + 0.004;
      controller.computeColliderMovement(this.collider, want, EXCLUDE_SENSORS, SEEN, this.meets);
      controller.computedMovement(moved);
    }
    // Between the edge of a beam and the face of a post, it goes from one to the other until nothing is left: once more, held a little further from both.
    if (wasGrounded && this.leapt <= 0 && Math.hypot(want.x, want.z) > 0.3 * dt && Math.hypot(moved.x, moved.z) < 0.1 * Math.hypot(want.x, want.z) && this.walled()) {
      controller.setNormalNudgeFactor(0.01);
      controller.computeColliderMovement(this.collider, want, EXCLUDE_SENSORS, SEEN, this.meets);
      controller.computedMovement(moved);
      controller.setNormalNudgeFactor(1e-4);
    }
    // A hair closer than the skin to the flank of a plank, it meets that plank twenty times over and gives nothing back, even to go away from it or along it.
    if (wasGrounded && this.leapt <= 0 && Math.hypot(want.x, want.z) > 0.3 * dt && Math.hypot(moved.x, moved.z) < 0.1 * Math.hypot(want.x, want.z) && (this.leaves() || this.mounts())) moved.copy(this.goal).sub(this.middle);
    at.add(moved);
    real.copy(moved).divideScalar(dt).sub(carry);

    // A wall takes the speed that runs into it, not what slides along it.
    const asked = Math.hypot(velocity.x, velocity.z), got = Math.hypot(real.x, real.z);
    if (asked > 0.5 && got < 0.72 * asked) { velocity.x = real.x; velocity.z = real.z; }
    this.bumped = velocity.y > 1 && moved.y < 0.35 * want.y;
    if (this.bumped) velocity.y = 0;

    this.grounded = controller.computedGrounded() && this.leapt <= 0 && !(this.steepSlips && this.leans());
    this.probe(wasGrounded ? 0.6 : REACH);
    if (wasGrounded && sticky && this.leapt <= 0 && !this.grounded) this.settle();
    this.floor();
    this.hold(wasGrounded, dt);
    this.body.setNextKinematicTranslation(at);
    this.remember(dt);
  }

  /** Something upright was met during the last computed move. */
  private walled(): boolean {
    const { controller } = this;
    for (let i = controller.numComputedCollisions() - 1; i >= 0; i--) if (Math.abs(controller.computedCollision(i)!.normal1.y) < 0.7) return true;
    return false;
  }

  /** `goal`, from `middle`: where he asks to go, along what he leans on. True if it is free, and no closer to anything he met. */
  private leaves(): boolean {
    const { controller, whole, middle, goal, at, want } = this;
    if (want.x ** 2 + want.z ** 2 > BODY.radius ** 2) return false;
    middle.set(at.x, at.y + HALF, at.z);
    goal.copy(middle);
    goal.x += want.x; goal.z += want.z;
    for (let i = Math.min(8, controller.numComputedCollisions()) - 1; i >= 0; i--) {
      const { x, y, z } = controller.computedCollision(i)!.normal1, into = (goal.x - middle.x) * x + (goal.z - middle.z) * z, flat = x * x + z * z;
      if (Math.abs(y) < 0.7 && into < 0) { goal.x -= (x * into) / flat; goal.z -= (z * into) / flat; }
    }
    for (let i = Math.min(8, controller.numComputedCollisions()) - 1; i >= 0; i--) {
      const other = controller.computedCollision(i)!.collider;
      if (!other) return false;
      const { shape } = other, t = other.translation(), r = other.rotation(), then = whole.contactShape(goal, UPRIGHT, shape, t, r, 0.1);
      if (then && then.distance < 1.5 * SKIN && then.distance < (whole.contactShape(middle, UPRIGHT, shape, t, r, 0.2)?.distance ?? 0.2) - 1e-4) return false;
    }
    return !this.world.intersectionWithShape(goal, UPRIGHT, this.whole, EXCLUDE_SENSORS, SEEN, this.collider, this.body, this.meets);
  }

  /** `goal`, from `middle`: up the edge of a low step he leans on, on something that could move, where Rapier meets that edge twenty times over too (tools/check-riser.mjs). True if there is room. */
  private mounts(): boolean {
    const { controller, middle, goal, at, want } = this;
    let rise = 0;
    for (let i = Math.min(8, controller.numComputedCollisions()) - 1; i >= 0; i--) {
      const { x, y, z } = controller.computedCollision(i)!.normal1;
      if (y < 0.62) return false;
      rise = Math.max(rise, -(want.x * x + want.z * z) / y);
    }
    if (rise <= 0 || rise > GROUND.step) return false;
    middle.set(at.x, at.y + HALF, at.z);
    goal.copy(middle);
    goal.x += want.x; goal.y += rise + 0.002; goal.z += want.z;
    return !this.world.intersectionWithShape(goal, UPRIGHT, this.whole, EXCLUDE_SENSORS, SEEN, this.collider, this.body, this.meets);
  }

  /** Rapier takes a wall that leans by a few degrees for a ground: he only touches that, and nothing is under his feet. */
  private leans(): boolean {
    const { controller, at, down } = this;
    let steep = this.moved.y > 0.02; // he goes up: a wall he brushes past
    for (let i = controller.numComputedCollisions() - 1; i >= 0; i--) { const y = controller.computedCollision(i)!.normal1.y; if (y > 0.5) return false; steep ||= y > -0.2; }
    if (!steep) return false;
    down.origin.x = at.x; down.origin.y = at.y + 0.5; down.origin.z = at.z;
    return !this.world.castRay(down, 0.8, true, EXCLUDE_SENSORS, SEEN, this.collider, this.body, this.meets);
  }

  /** `at` was moved by hand after a step: round a trunk. */
  nudge(): void { this.body.setNextKinematicTranslation(this.at); }

  /** The ground under the feet: how it leans, how far it is, and what it is made of. */
  private probe(reach: number): void {
    const { at, down, normal } = this;
    down.origin.x = at.x; down.origin.y = at.y + 0.5; down.origin.z = at.z;
    const hit = this.world.castRayAndGetNormal(down, 0.5 + reach, true, EXCLUDE_SENSORS, SEEN, this.collider, this.body, this.meets);
    this.under = hit?.collider ?? null;
    if (!hit) {
      this.clearance = reach;
      if (!this.grounded) { this.support = null; normal.set(0, 1, 0); }
      return; // on an edge: the last ground still holds
    }
    this.clearance = Math.max(0, hit.timeOfImpact - 0.5);
    if (hit.normal.y > 0.05) normal.set(hit.normal.x, hit.normal.y, hit.normal.z);
    this.support = this.grounded || this.clearance < 0.1 ? hit.collider : null;
  }

  /** Over the top of a dune, or down a step: the ground went away under his feet, he follows it. */
  private settle(): void {
    const gap = this.clearance - BODY.radius * (1 / Math.max(0.6, this.normal.y) - 1) - SKIN;
    if (!this.under || gap > GROUND.snap) { this.velocity.y = Math.min(this.velocity.y, 1); return; }
    this.at.y -= Math.max(0, gap);
    this.grounded = true;
    this.support = this.under;
  }

  /** The heights are known everywhere, their collisions only near the player: never through the desert. */
  private floor(): void {
    const { at, velocity, terrain } = this, ground = terrain.height(at.x, at.z);
    if (at.y > ground - (this.support ? 2 : 0.25)) return;
    at.y = ground;
    velocity.y = Math.max(0, velocity.y);
    terrain.normal(at.x, at.z, this.normal);
    this.grounded = true;
    this.support = null;
    this.clearance = 0;
  }

  /** What moves under the feet takes him along, and leaves him its speed when he goes. */
  private hold(before: boolean, dt: number): void {
    const { carry, velocity, support, at } = this, body = (this.grounded ? support?.parent() : null) ?? null, same = before && !!body && body === this.carrier;
    this.carrier = body;
    const [x, y, z] = [carry.x, carry.y, carry.z];
    this.spin = 0;
    if (body && !body.isFixed()) {
      const v = body.linvel(), w = body.angvel(), c = body.translation(), dx = at.x - c.x, dy = at.y - c.y, dz = at.z - c.z;
      carry.set(v.x + w.y * dz - w.z * dy, v.y + w.z * dx - w.x * dz, v.z + w.x * dy - w.y * dx);
      if (carry.lengthSq() < 0.0036) carry.set(0, 0, 0); // a crate that settles
      else this.spin = w.y;
    } else carry.set(0, 0, 0);
    // What turns or starts gently keeps his feet where they are: a swing that goes round does not slip from under him.
    if (same && Math.hypot(x - carry.x, z - carry.z) < GRIP * dt) return;
    // His own speed is counted from what carries him.
    velocity.x += x - carry.x;
    velocity.z += z - carry.z;
    if (before && !this.grounded && y > 0) velocity.y += y;
  }

  /** Something came to where he stands, or he was put inside something. */
  private separate(dt: number): void {
    const { at, middle, world } = this;
    middle.set(at.x, at.y + HALF + 0.03, at.z);
    const other = world.intersectionWithShape(middle, UPRIGHT, this.slim, EXCLUDE_SENSORS, SEEN, this.collider, this.body, this.meets);
    this.struck = null;
    if (!other) { this.trapped = 0; return; }
    this.trapped += dt;
    if (this.trapped > TRAPPED) { this.rescue(); return; }
    const parent = other.parent();
    if (parent && !parent.isFixed()) {
      const v = parent.linvel(), speed = Math.hypot(v.x, v.y, v.z);
      if (speed > 3) this.struck = this.blow.set(v.x, v.y, v.z);
    }
    const found = other.projectPoint(middle, false);
    if (!found) return;
    const { want } = this, sign = found.isInside ? 1 : -1;
    want.set(found.point.x - middle.x, found.point.y - middle.y, found.point.z - middle.z).multiplyScalar(sign);
    const depth = want.length(), out = found.isInside ? depth + BODY.radius : BODY.radius - depth;
    if (depth < 1e-3) want.set(0, 1, 0); else want.divideScalar(depth);
    if (want.y < 0) want.y = 0; // never into the ground
    at.addScaledVector(want, Math.min(Math.max(out, 0.02), 0.2));
    this.body.setTranslation(at, true);
    world.propagateModifiedBodyPositionsToColliders();
  }

  private remember(dt: number): void {
    if (!this.grounded || this.trapped > 0 || this.normal.y < 0.8 || this.carry.lengthSq() > 0) return;
    if ((this.safeIn -= dt) > 0) return;
    this.safeIn = SAFE_EVERY;
    this.safe.copy(this.at);
  }

  /** Room for him to stand with his feet at `at`. `but`, `nor`: what does not count. */
  fits(at: { x: number; y: number; z: number }, but: RAPIER.Collider | null = null, nor: RAPIER.Collider | null = null): boolean {
    const { middle } = this;
    middle.set(at.x, at.y + HALF + 0.06, at.z);
    return !this.world.intersectionWithShape(middle, UPRIGHT, this.whole, EXCLUDE_SENSORS, SEEN, this.collider, this.body, (other) => other !== but && other !== nor);
  }

  /** The last place where all was well, or the closest free one around it. */
  rescue(): void {
    const { safe, terrain } = this, spot = new THREE.Vector3();
    for (let r = 0; r < 12; r += 1) for (let k = 0; k < (r ? 8 : 1); k++) {
      const x = safe.x + Math.cos(k * 0.785) * r, z = safe.z + Math.sin(k * 0.785) * r;
      const levels = r ? [terrain.deck(x, z, safe.y) ?? terrain.height(x, z)] : [safe.y, terrain.height(x, z)];
      for (const y of levels) if (this.fits(spot.set(x, y + 0.02, z))) return this.place(spot);
    }
    this.place(spot.set(safe.x, terrain.height(safe.x, safe.z) + 0.05, safe.z));
  }
}
