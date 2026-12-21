import * as THREE from 'three';
import type { Terrain } from './terrain';
import type { Vehicle } from './vehicle';

const ROLL = { distance: 5, time: 0.8 }; // m, s
const STEEPEST = 0.5; // m of height per m rolled
const NOSE = new THREE.Vector3(0, 0, 1);

/**
 * A chosen vehicle rolls to its place on the title screen. Only its picture moves: the physics is already
 * parked there.
 */
export class Entrance {
  /** Where the vehicle really stands. */
  readonly home = new THREE.Vector3();
  /** m/s of the picture. */
  speed = 0;
  private distance = 0;
  private age = ROLL.time;

  constructor(private readonly terrain: Terrain) {}

  get running(): boolean {
    return this.age < ROLL.time;
  }

  start(vehicle: Vehicle): void {
    this.age = ROLL.time;
    const { x, y, z } = vehicle.body.position;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || Math.abs(vehicle.speed) > 0.5 || this.terrain.deck(x, z, y) !== undefined) return;
    const nose = NOSE.clone().applyQuaternion(vehicle.body.quaternion).setY(0).normalize();
    const tail = -vehicle.extent.min.z;
    const ground = this.terrain.height(x, z);
    let free = 0;
    for (let d = 0.5; d <= ROLL.distance; d += 0.5) {
      if (this.terrain.blocked(x - nose.x * (d + tail), z - nose.z * (d + tail))) break;
      if (Math.abs(this.terrain.height(x - nose.x * d, z - nose.z * d) - ground) > STEEPEST * d) break;
      free = d;
    }
    if (free < 1) return;
    this.distance = free;
    this.age = 0;
  }

  /** After `vehicle.sync`, which puts the picture back on the physics. */
  update(vehicle: Vehicle, dt: number): void {
    const { position, quaternion } = vehicle.body;
    this.home.copy(position);
    this.speed = 0;
    if (!this.running) return;
    this.age = Math.min(ROLL.time, this.age + dt);
    const left = 1 - this.age / ROLL.time;
    const behind = this.distance * left ** 3;
    this.speed = 3 * this.distance / ROLL.time * left ** 2;
    const nose = NOSE.clone().applyQuaternion(quaternion).setY(0).normalize();
    position.addScaledVector(nose, -behind);
    position.y += this.terrain.height(position.x, position.z) - this.terrain.height(this.home.x, this.home.z);
    vehicle.rollWheels(-behind);
  }
}
