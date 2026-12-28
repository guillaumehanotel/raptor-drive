import * as THREE from 'three';
import type { Arena } from '../../labs/contract';

export interface Road {
  /** The way it may come, from one end to the other. */
  points: THREE.Vector3[];
  /** False: a bridge is still folded, nothing can come by there. */
  open?(): boolean;
  /** Where it does not stop, for him who waits on the bank: a bridge. */
  through?(x: number, z: number): boolean;
  /** Where it is put back, out of sight, if it lies at the bottom of something. */
  garage?: { at: THREE.Vector3; heading: number };
}
const DRIVE = { most: 20, ahead: 9, stop: 6.5, stuck: 2.5 }; // m/s, m looked ahead, m from him, s

/** Whistled for, the vehicle comes by itself along a road, under his eyes. Without a road to him, the usual recall answers. */
export class Recall {
  /** It is on its way. */
  coming = false;
  onArrive: () => void = () => {};
  private readonly roads: Road[] = [];
  private way: THREE.Vector3[] = [];
  private through: Road['through'];
  private leg = 0;
  private still = 0;
  private readonly spare = new THREE.Vector3();

  constructor(private readonly arena: Arena) {
    arena.hero.caller = () => this.call();
    arena.add({ step: () => { if (this.coming && arena.hero.driving) this.stop(); }, dispose: () => { arena.hero.caller = null; arena.hero.parked.comes = null; } });
  }

  road(road: Road): Road { this.roads.push(road); return road; }

  private closest(points: THREE.Vector3[], to: THREE.Vector3): { index: number; far: number; at: THREE.Vector3 } {
    let best = { index: 0, far: Infinity, at: points[0] };
    const line = new THREE.Line3();
    for (let i = 0; i + 1 < points.length; i++) { const at = line.set(points[i], points[i + 1]).closestPointToPoint(to, true, new THREE.Vector3()), far = Math.hypot(at.x - to.x, at.z - to.z); if (far < best.far) best = { index: i, far, at }; }
    return best;
  }

  call(): boolean {
    const { hero, vehicle } = this.arena, at = hero.position, body = this.spare.copy(vehicle.chassis.translation() as THREE.Vector3);
    if (body.distanceTo(at) < 9) return false;
    let shut = false;
    for (const { points, open, garage, through } of this.roads) {
      const to = this.closest(points, at);
      if (to.far > 26) continue;
      if (open && !open()) { shut = true; continue; }
      let from = this.closest(points, body);
      const tipped = new THREE.Vector3(0, 1, 0).applyQuaternion(vehicle.chassis.rotation() as THREE.Quaternion).y < 0.5;
      if (from.far > 40 || body.y < from.at.y - 3 || tipped) {
        if (!garage) continue;
        hero.parked.end(vehicle);
        vehicle.deliver(garage.at.x, garage.at.z, garage.heading, garage.at.y);
        hero.parked.begin(true);
        from = this.closest(points, garage.at);
      }
      const forth = to.index > from.index || (to.index === from.index && points[to.index].distanceTo(to.at) > points[to.index].distanceTo(from.at));
      this.way = [from.at, ...(forth ? points.slice(from.index + 1, to.index + 1) : points.slice(to.index + 1, from.index + 1).reverse()), to.at];
      this.through = through;
      this.leg = 0;
      this.still = 0;
      this.coming = true;
      hero.parked.asleep = false;
      hero.parked.comes = (input, dt) => this.drive(input, dt);
      this.arena.sound.play('horn', body, 0.5, 90, 1);
      return true;
    }
    // Heard, but the bridge is still folded: it answers, and waits.
    if (shut) this.arena.sound.play('horn', body, 0.35, 90, 0.8);
    return shut;
  }

  private stop(): void { this.coming = false; this.arena.hero.parked.comes = null; }

  private drive(input: { throttle: number; reverse: number; steer: number; handbrake: boolean; boost: boolean }, dt: number): boolean {
    const { arena: { vehicle, hero }, way, spare } = this, at = vehicle.chassis.translation(), v = vehicle.chassis.linvel(), speed = Math.hypot(v.x, v.z), end = way[way.length - 1];
    const left = Math.hypot(end.x - at.x, end.z - at.z), him = this.through?.(at.x, at.z) ? 99 : Math.hypot(hero.position.x - at.x, hero.position.z - at.z);
    this.still = speed < 0.6 ? this.still + dt : 0;
    Object.assign(input, { throttle: 0, reverse: 0, steer: 0, handbrake: false, boost: false });
    if (left < 3 || him < DRIVE.stop || this.still > DRIVE.stuck) {
      if (speed > 1 && this.still <= DRIVE.stuck) { input.reverse = 1; return true; }
      input.handbrake = true;
      this.stop();
      hero.parked.begin(true);
      this.onArrive();
      return true;
    }
    // The point of the way that stands some metres ahead of it.
    while (this.leg < way.length - 2 && Math.hypot(way[this.leg + 1].x - at.x, way[this.leg + 1].z - at.z) < 5) this.leg++;
    const a = way[this.leg], b = way[this.leg + 1], long = Math.hypot(b.x - a.x, b.z - a.z) || 1, along = ((at.x - a.x) * (b.x - a.x) + (at.z - a.z) * (b.z - a.z)) / long, t = Math.min(1, (along + DRIVE.ahead) / long);
    spare.lerpVectors(a, b, t);
    const front = new THREE.Vector3(0, 0, 1).applyQuaternion(vehicle.chassis.rotation() as THREE.Quaternion), turn = Math.atan2(front.z * (spare.x - at.x) - front.x * (spare.z - at.z), front.x * (spare.x - at.x) + front.z * (spare.z - at.z));
    const most = Math.min(DRIVE.most, 2 + 0.9 * Math.sqrt(2 * 6 * Math.max(0, Math.min(left, him) - DRIVE.stop)), Math.abs(turn) > 0.4 ? 6 : 99);
    input.steer = THREE.MathUtils.clamp(1.8 * turn, -1, 1); // positive to the left, as the heading grows
    if (speed < most) input.throttle = Math.min(1, 0.35 + 0.2 * (most - speed)); else if (speed > most + 1.5) input.reverse = Math.min(1, 0.25 * (speed - most));
    return true;
  }
}
