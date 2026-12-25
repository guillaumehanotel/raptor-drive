import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Terrain } from '../terrain';
import type { Intent } from './locomotion';

export const ROLL = {
  radius: 0.42, mass: 60, // m, kg
  bounce: 0.35, friction: 0.9, drag: 0.06, spin: 0.35,
  push: 2.2, // m/s, when he curls up on his feet
  steer: 7, brake: 3.5, limit: 11, // m/s², and the speed above which only the slopes accelerate him
  slow: 2.6, // m/s under which he may stand up by himself
};
// As anything of the world; or, just out of his vehicle, as Pete on foot, whom it does not see.
const SOLID = 0x0001ffff, GHOST = 0x0004ffff;

/** Pete rolled up: a real ball, that the physics rolls by itself. The player only leans on it. */
export class Ball {
  /** Its middle, after the last step and before it. */
  readonly at = new THREE.Vector3();
  readonly before = new THREE.Vector3();
  readonly turn = new THREE.Quaternion();
  readonly turnBefore = new THREE.Quaternion();
  readonly velocity = new THREE.Vector3();
  /** m/s lost in one step: a wall, a landing. */
  shock = 0;
  touching = false;
  enabled = false;
  readonly collider: RAPIER.Collider;
  private readonly body: RAPIER.RigidBody;
  private readonly force = new THREE.Vector3();
  private readonly down = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  /** Its velocity before the last step: what it had when it hit something. */
  readonly last = new THREE.Vector3();

  constructor(private readonly world: RAPIER.World, private readonly terrain: Terrain) {
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setCcdEnabled(true).setLinearDamping(ROLL.drag).setAngularDamping(ROLL.spin));
    this.body.userData = 'tire';
    this.collider = world.createCollider(RAPIER.ColliderDesc.ball(ROLL.radius).setMass(ROLL.mass).setRestitution(ROLL.bounce).setFriction(ROLL.friction).setCollisionGroups(SOLID), this.body);
    this.body.setEnabled(false);
  }

  /** `at`: the middle. */
  enable(at: THREE.Vector3, velocity: THREE.Vector3, heading: number): void {
    this.enabled = true;
    this.body.setEnabled(true);
    this.at.copy(at);
    this.before.copy(at);
    this.turn.setFromAxisAngle(this.force.set(0, 1, 0), heading);
    this.turnBefore.copy(this.turn);
    this.velocity.copy(velocity);
    this.last.copy(velocity);
    this.body.setTranslation(at, true);
    this.body.setRotation(this.turn, true);
    this.body.setLinvel(velocity, true);
    // Already rolling: it does not skid first.
    this.body.setAngvel({ x: velocity.z / ROLL.radius, y: 0, z: -velocity.x / ROLL.radius }, true);
    this.shock = 0;
    this.touching = false;
  }

  disable(): void {
    if (!this.enabled) return;
    this.enabled = false;
    this.body.setEnabled(false);
    // The physics sees it until its next step: it would run into him as he stands up. `through` brings it back.
    this.collider.setCollisionGroups(0);
  }

  /** Whether his own vehicle lets him pass. */
  through(yes: boolean): void {
    this.collider.setCollisionGroups(yes ? GHOST : SOLID);
  }

  throw(velocity: THREE.Vector3): void {
    this.body.setLinvel(velocity, true);
    this.velocity.copy(velocity);
    this.last.copy(velocity);
  }

  /** Before each step. */
  step(intent: Intent, yaw: number, dt: number): void {
    const { force, velocity } = this, sin = Math.sin(yaw), cos = Math.cos(yaw);
    force.set(sin * intent.y - cos * intent.x, 0, cos * intent.y + sin * intent.x);
    if (force.lengthSq() < 0.01) return;
    if (force.lengthSq() > 1) force.normalize();
    const speed = Math.hypot(velocity.x, velocity.z), along = speed > 0.1 ? (force.x * velocity.x + force.z * velocity.z) / speed : 0;
    let strength = this.touching ? ROLL.steer : 0.35 * ROLL.steer;
    if (along > 0 && speed > ROLL.limit) { // only the side counts
      force.x -= (velocity.x / speed) * along;
      force.z -= (velocity.z / speed) * along;
    } else if (along < -0.3) strength = Math.max(ROLL.brake, 0.7 * strength);
    this.body.applyImpulse(force.multiplyScalar(strength * ROLL.mass * dt), true);
  }

  /** Stopped by something the physics does not know: `free` is where it has room. */
  turnAway(free: THREE.Vector3): void {
    const { at, velocity, body } = this, dx = free.x - at.x, dz = free.z - at.z, d = Math.hypot(dx, dz);
    if (d < 1e-4) return;
    const into = -(velocity.x * dx + velocity.z * dz) / d;
    at.x = free.x;
    at.z = free.z;
    body.setTranslation(at, true);
    if (into <= 0) return;
    const back = (1 + ROLL.bounce) * into / d;
    velocity.x += dx * back;
    velocity.z += dz * back;
    body.setLinvel(velocity, true);
    this.shock = Math.max(this.shock, into);
  }

  /** After it. */
  capture(): void {
    const { at, before, turn, turnBefore, velocity, last, body } = this;
    before.copy(at);
    turnBefore.copy(turn);
    at.copy(body.translation());
    const r = body.rotation();
    turn.set(r.x, r.y, r.z, r.w);
    last.copy(velocity);
    velocity.copy(body.linvel());
    this.shock = last.distanceTo(velocity);
    const { down } = this;
    down.origin.x = at.x; down.origin.y = at.y; down.origin.z = at.z;
    this.touching = !!this.world.castRay(down, ROLL.radius + 0.12, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, 0x00010003, this.collider, body);
    // The collisions of the ground are only loaded around the player.
    const ground = this.terrain.height(at.x, at.z);
    if (at.y < ground - 2 && !this.touching) {
      at.y = ground + ROLL.radius;
      body.setTranslation(at, true);
      body.setLinvel({ x: velocity.x, y: Math.max(0, velocity.y), z: velocity.z }, true);
      velocity.y = Math.max(0, velocity.y);
    }
  }
}
