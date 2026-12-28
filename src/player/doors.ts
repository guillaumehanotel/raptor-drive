import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { seatOf } from '../rider';
import type { Terrain } from '../terrain';
import type { Car, Vehicle } from '../vehicle';
import { SEEN, type Character } from './character';

export const DOOR = {
  stopped: 2.2, // m/s, 8 km/h: above, he does not get out, he jumps
  braking: 9, // m/s under which a press first stops the vehicle
  reach: 1.7, // m from the body of the vehicle to get in
  height: 1.6, // m between his feet and those of the vehicle
  moving: 3, // m/s: nobody climbs into something that rolls faster
  time: { out: 0.55, in: 0.5 }, // s
  hop: { out: 0.3, in: 0.42 }, // m, over the sill
};
/** m around the player where the vehicle comes back, out of sight. */
export const RECALL = { near: 9, far: 15, close: 26, pause: 3 }; // m, m, m under which it only answers, s
const CLEAR = 0.52; // m between the body of the vehicle and the middle of Pete
const LEVEL = 0.7; // normal.y of the ground he may be put on
const POD_SEAT = new THREE.Vector3(0, 1.9, -2.7);
const { EXCLUDE_SENSORS } = RAPIER.QueryFilterFlags;

/** « Monter … » */
const INTO: Record<Car, string> = {
  oldtimer: 'dans le vieux camion', landcruiser: 'dans le Land Cruiser', ranger: 'dans le Raptor', peugeot: 'dans la 308', tuktuk: 'dans le tuk-tuk', verona: 'sur le vélo', vw: 'dans le van',
  teemto: 'dans le podracer', multipla: 'dans la Multipla', barbie: 'dans la Barbie', impala: 'dans l’Impala', sandshark: 'dans le Sandshark', hopper: 'dans le Dune Hopper',
  delorean: 'dans la DeLorean', citroen: 'dans la 2CV', sv650: 'sur la moto', gti: 'dans la 205', nissan: 'dans la 200SX', forklift: 'sur le chariot', boomlift: 'dans la nacelle',
};

export const ENTER = Object.fromEntries(Object.entries(INTO).map(([car, into]) => [car, `Monter ${into}`])) as Record<Car, string>;

/** Where Pete gets out, where he may get in, and where his vehicle finds room to come back. */
export class Doors {
  private readonly ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  private readonly place = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();
  private readonly from = new THREE.Vector3();
  private readonly to = new THREE.Vector3();
  private readonly axis = new THREE.Vector3();

  constructor(private readonly world: RAPIER.World, private readonly terrain: Terrain, private readonly character: Character) {}

  /** Where he sits, in the frame of the vehicle. */
  seat(vehicle: Vehicle): THREE.Vector3 {
    return (seatOf(vehicle.car) ?? POD_SEAT).clone();
  }

  /** Reads where it is, before `support`. */
  pose(vehicle: Vehicle): void {
    this.place.copy(vehicle.chassis.translation());
    const r = vehicle.chassis.rotation();
    this.turn.set(r.x, r.y, r.z, r.w);
  }

  /** From the middle of its body to its side in a direction of the world. */
  support(vehicle: Vehicle, direction: THREE.Vector3): number {
    const half = vehicle.collider.halfExtents()!, { axis, turn } = this;
    let far = 0;
    for (const [x, y, z, size] of [[1, 0, 0, half.x], [0, 1, 0, half.y], [0, 0, 1, half.z]]) far += Math.abs(axis.set(x, y, z).applyQuaternion(turn).dot(direction)) * size;
    return far;
  }

  /** The driver's side first, then the other one, then the back, then all around. Null when he cannot open. */
  exit(vehicle: Vehicle): THREE.Vector3 | null {
    this.pose(vehicle);
    const { turn, place } = this, seat = this.seat(vehicle), half = vehicle.collider.halfExtents()!, middle = vehicle.collider.translation();
    const upright = new THREE.Vector3(0, 1, 0).applyQuaternion(turn).y > 0.6, spot = new THREE.Vector3();
    const start = this.from.copy(seat).applyQuaternion(turn).add(place);
    start.y = Math.max(start.y, place.y + 0.6);
    if (upright) {
      const nose = new THREE.Vector3(0, 0, 1).applyQuaternion(turn).setY(0).normalize(), left = new THREE.Vector3(nose.z, 0, -nose.x);
      const side = seat.x < -0.1 ? -1 : 1, z = THREE.MathUtils.clamp(seat.z, vehicle.extent.min.z + 0.5, vehicle.extent.max.z - 0.5);
      const wide = Math.abs(z) > half.z ? 0.75 : half.x; // a basket at the end of its arm
      const options: [number, number][] = [];
      for (const s of [side, -side]) for (const dz of [0, -0.8, 0.8, -1.6]) options.push([s * (wide + CLEAR), z + dz]);
      const back = vehicle.extent.min.z - CLEAR, front = vehicle.extent.max.z + CLEAR;
      options.push([0, back], [0.8, back], [-0.8, back], [0, front], [0.8, front], [-0.8, front]);
      for (const [x, along] of options) {
        spot.copy(place).addScaledVector(left, x).addScaledVector(nose, along);
        if (this.stands(spot, place.y + 1.3, start, vehicle)) return spot;
      }
    }
    // On its side, on its roof, or squeezed: wherever there is room around it.
    const out = this.to;
    for (const extra of [CLEAR, CLEAR + 0.7]) for (let k = 0; k < 12; k++) {
      out.set(Math.sin(k * 0.5236), 0, Math.cos(k * 0.5236));
      spot.set(middle.x, place.y, middle.z).addScaledVector(out, this.support(vehicle, out) + extra);
      if (this.stands(spot, middle.y + 0.9, start, vehicle)) return spot;
    }
    return null;
  }

  /** Puts `spot` on the ground under `top`. False if it is too steep, too low, taken, or behind a wall. */
  private stands(spot: THREE.Vector3, top: number, seat: THREE.Vector3, vehicle: Vehicle): boolean {
    const { ray, world } = this, own = vehicle.collider;
    Object.assign(ray.origin, { x: spot.x, y: top, z: spot.z });
    Object.assign(ray.dir, { x: 0, y: -1, z: 0 });
    const hit = world.castRayAndGetNormal(ray, 4.5, true, EXCLUDE_SENSORS, SEEN, own);
    const ground = this.terrain.height(spot.x, spot.z);
    if (hit) {
      if (hit.normal.y < LEVEL || hit.timeOfImpact < 0.05) return false;
      spot.y = top - hit.timeOfImpact;
    } else if (Math.abs(ground - this.place.y) < 2.5) spot.y = ground; // its collisions are not there yet
    else return false;
    if (spot.y < this.place.y - 2.6) return false;
    spot.y += 0.03;
    if (!this.character.fits(spot, own)) return false;
    return this.open(seat, spot.x, spot.y + 0.8, spot.z, own);
  }

  /** Nothing between two points, but the vehicle itself. */
  private open(from: THREE.Vector3, x: number, y: number, z: number, own: RAPIER.Collider): boolean {
    const { ray } = this, dx = x - from.x, dy = y - from.y, dz = z - from.z, length = Math.hypot(dx, dy, dz);
    if (length < 0.05) return true;
    Object.assign(ray.origin, { x: from.x, y: from.y, z: from.z });
    Object.assign(ray.dir, { x: dx / length, y: dy / length, z: dz / length });
    // A crate or a fence that gives way does not keep a door shut.
    const hit = this.world.castRay(ray, length, true, EXCLUDE_SENSORS | RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC, SEEN, own, undefined, (other) => other !== this.character.collider);
    return !hit;
  }

  /** Whether he can get in from where he stands. */
  within(vehicle: Vehicle, feet: THREE.Vector3, slack = 0): boolean {
    const t = vehicle.chassis.translation();
    if (Math.abs(t.x - feet.x) > 9 || Math.abs(t.z - feet.z) > 9) return false;
    const v = vehicle.chassis.linvel();
    if (Math.hypot(v.x, v.y, v.z) > DOOR.moving) return false;
    const chest = this.from.set(feet.x, feet.y + 0.8, feet.z), near = vehicle.collider.projectPoint(chest, true);
    if (!near) return false;
    const { x, y, z } = near.point;
    if (Math.hypot(x - chest.x, z - chest.z) > DOOR.reach + slack || Math.abs(y - chest.y) > DOOR.height) return false;
    return near.isInside || this.open(chest, x, y, z, vehicle.collider);
  }

  /** Behind the camera, a few strides away: he turns round and it is there. */
  recall(vehicle: Vehicle, feet: THREE.Vector3, yaw: number): boolean {
    for (const far of [RECALL.near, (RECALL.near + RECALL.far) / 2, RECALL.far]) for (const side of [0, 0.45, -0.45, 0.85, -0.85]) {
      const angle = yaw + Math.PI + side, x = feet.x + Math.sin(angle) * far, z = feet.z + Math.cos(angle) * far;
      // Across his way, its flank to him: both doors are at hand.
      if (vehicle.deliver(x, z, angle + Math.PI / 2, feet.y)) return true;
    }
    return false;
  }
}
