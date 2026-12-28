import * as THREE from 'three';
import type { DriveInput } from '../input';
import type { Terrain } from '../terrain';
import type { Vehicle } from '../vehicle';

/** m from the player. The ground only has collisions within 100 m of him: further, a vehicle would fall through. */
const SLEEP = 85, WAKE = 72;
const COAST = { brake: 7, stop: 0.4 }; // m/s², m/s
const HOLD = 3; // m/s under which the brake is put on
const IDLE = 1.3; // s the engine turns before it stops
const UP = new THREE.Vector3(0, 1, 0);

/** The vehicle without its driver: it rolls on, stops, and waits where it is, however far he goes. */
export class Parked {
  readonly input: DriveInput = { throttle: 0, reverse: 0, steer: 0, handbrake: false, boost: false };
  asleep = false;
  /** It answers a whistle: writes into `input` and says true, for as long as it comes by itself. Adventure mode only. */
  comes: ((input: DriveInput, dt: number) => boolean) | null = null;
  /** Too far for the physics, but still rolling. */
  private readonly run = new THREE.Vector3();
  private readonly normal = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();
  private readonly lean = new THREE.Quaternion();
  private readonly at = new THREE.Vector3();
  private rolling = false;
  private brake = false;
  private since = 0;

  constructor(private readonly terrain: Terrain, private readonly cut: () => void) {}

  begin(brake: boolean): void {
    this.brake = brake;
    this.asleep = this.rolling = false;
    this.since = 0;
  }

  /** Back in the hands of its driver, or taken somewhere else. */
  end(vehicle: Vehicle): void {
    if (this.asleep) vehicle.chassis.setEnabled(true);
    this.asleep = this.rolling = false;
  }

  /** Instead of `vehicle.update`, before each step of the physics. */
  step(vehicle: Vehicle, x: number, z: number, dt: number): void {
    const { chassis } = vehicle, t = chassis.translation(), away = Math.hypot(t.x - x, t.z - z);
    if (this.since < IDLE && (this.since += dt) >= IDLE) this.cut();
    if (this.asleep) {
      if (this.rolling) this.coast(vehicle, dt);
      if (away < WAKE) this.wake(vehicle);
      return;
    }
    if (this.comes?.(this.input, dt)) { vehicle.driven = true; vehicle.update(this.input, dt); return; }
    if (away > SLEEP) {
      const v = chassis.linvel();
      this.run.set(v.x, 0, v.z);
      this.rolling = this.run.length() > COAST.stop;
      this.asleep = true;
      if (!this.rolling) this.lay(vehicle);
      chassis.setLinvel(REST, false);
      chassis.setAngvel(REST, false);
      chassis.setEnabled(false);
      return;
    }
    const v = chassis.linvel();
    this.input.handbrake = this.brake || Math.hypot(v.x, v.z) < HOLD;
    vehicle.driven = false;
    vehicle.update(this.input, dt);
  }

  /** Nobody is near enough to see how it rolls: it only has to stop somewhere likely. */
  private coast(vehicle: Vehicle, dt: number): void {
    const { run, terrain } = this, speed = run.length();
    if (speed < COAST.stop) { this.rolling = false; return; }
    run.multiplyScalar(Math.max(0, speed - COAST.brake * dt) / speed);
    const t = vehicle.chassis.translation(), x = t.x + run.x * dt, z = t.z + run.z * dt;
    if (terrain.blocked(x, z) || terrain.normal(x, z, this.normal).y < 0.75) { this.rolling = false; return; }
    vehicle.chassis.setTranslation(this.at.set(x, t.y, z), false);
    this.lay(vehicle);
  }

  /** On its wheels, on the ground. */
  private lay(vehicle: Vehicle): void {
    const { terrain, turn, lean, normal, at } = this, t = vehicle.chassis.translation(), r = vehicle.chassis.rotation();
    const ground = terrain.height(t.x, t.z), deck = terrain.deck(t.x, t.z, t.y + 1);
    if (deck === undefined && t.y > ground + 2.5 && !this.rolling) return; // on a roof: it stays there
    const nose = at.set(0, 0, 1).applyQuaternion(turn.set(r.x, r.y, r.z, r.w)), heading = Math.atan2(nose.x, nose.z);
    if (deck === undefined) terrain.normal(t.x, t.z, normal); else normal.copy(UP);
    lean.setFromUnitVectors(UP, normal).multiply(turn.setFromAxisAngle(UP, heading));
    vehicle.chassis.setTranslation({ x: t.x, y: (deck ?? ground) + 0.05, z: t.z }, false);
    vehicle.chassis.setRotation(lean, false);
  }

  private wake(vehicle: Vehicle): void {
    const t = vehicle.chassis.translation(), ground = this.terrain.height(t.x, t.z);
    if (t.y < ground) vehicle.chassis.setTranslation({ x: t.x, y: ground + 0.1, z: t.z }, false);
    vehicle.chassis.setEnabled(true);
    this.asleep = this.rolling = false;
    this.brake = true;
  }
}
const REST = { x: 0, y: 0, z: 0 };
