import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Load } from '../../adventure/tools/carry';
import type { Tale } from '../tale';
import type { Bit } from './bits';
import { CHAIR, CHAIRS, HANGS, PLACES, UNDER } from './plan';

const UP = new THREE.Vector3(0, 1, 0), AHEAD = new THREE.Vector3(0, 0, 1), AWAY = 48; // m from the terrace: it comes back
/** Where the one of the root is found, once it came down. */
const FALLEN = [-7.7, 0.3, 6.9, 0.9, 1.57] as const;
export interface Chair { k: number; bit: Bit; body: RAPIER.RigidBody; load: Load; /** Of PLACES, or −1. */ place: number; /** Who sits there. */ by: string | null; /** It lies about: one can take it. */ loose: boolean; idle: number }

/** Six chairs that move about, and the nine places they belong to. */
export class Chairs {
  readonly list: Chair[] = [];
  readonly seats: THREE.Vector3[];
  private readonly turned = new THREE.Quaternion(); private readonly spare = new THREE.Vector3(); private readonly aside = new THREE.Quaternion();
  private awake = false;
  onSet: (chair: Chair) => void = () => {};
  constructor(private readonly tale: Tale, private readonly frame: THREE.Object3D, bits: Bit[], kept: readonly number[], private readonly floor: number, freed: readonly boolean[]) {
    const { stage: { world }, hands: { carry } } = tale;
    this.seats = PLACES.map(([x, z]) => tale.spot(x, floor, z));
    bits.forEach((bit, k) => {
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setLinearDamping(0.4).setAngularDamping(1.4)), load: Load = { body, half: new THREE.Vector3(...CHAIR.half), name: 'la chaise', onDrop: () => { const one = this.list[k]; one.idle = 0; this.settle(one); } };
      world.createCollider(RAPIER.ColliderDesc.roundCuboid(CHAIR.half[0] - 0.03, CHAIR.half[1] - 0.03, CHAIR.half[2] - 0.03, 0.03).setMass(CHAIR.mass).setFriction(0.8), body);
      body.setEnabled(false);
      const one: Chair = { k, bit, body, load, place: -1, by: null, loose: false, idle: 0 };
      this.list.push(one); frame.add(bit.group);
      this.home(one, false);
      if ((kept[k] ?? -1) >= 0) this.put(one, kept[k], false); else if (freed[k]) { this.free(one); this.home(one, false); }
      this.draw(one, 1);
      tale.keep(() => { carry.remove(load); world.removeRigidBody(body); });
    });
  }
  /** The one that stands at that place. */
  at(place: number): Chair | undefined { return this.list.find((one) => one.place === place); }
  get set(): number { return this.list.reduce((sum, { place }) => sum + Number(place >= 0), 0); }
  get kept(): number[] { return this.list.map(({ place }) => place); }
  /** Where the wind had left it. */
  private home(one: Chair, awake = this.awake): void {
    const [x, y, z, yaw, roll] = one.k === HANGS && one.loose ? FALLEN : CHAIRS[one.k];
    one.body.setTranslation(this.tale.spot(x, y + 0.05, z), true); one.body.setRotation(this.turned.setFromAxisAngle(UP, this.tale.turn(yaw)).multiply(this.aside.setFromAxisAngle(AHEAD, roll)), true);
    one.body.setLinvel({ x: 0, y: 0, z: 0 }, true); one.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    if (awake) one.body.setEnabled(true);
  }
  /** Nothing holds it any more: to be taken, or found on the ground. */
  free(one: Chair, push?: THREE.Vector3): void { if (one.loose || one.place >= 0) return; one.loose = true; this.tale.hands.carry.add(one.load); if (this.awake) one.body.setEnabled(true); if (push) { one.body.setLinvel(push, true); one.body.setAngvel({ x: 1.6, y: 0.8, z: 2.2 }, true); } }
  /** Near enough to a place, it goes there by itself. */
  private settle(one: Chair): boolean {
    const t = one.body.translation();
    let best = -1, gap: number = CHAIR.reach;
    this.seats.forEach((seat, n) => { const far = Math.hypot(seat.x - t.x, seat.z - t.z); if (far < gap && Math.abs(seat.y - t.y) < 1.6 && !this.at(n)) { gap = far; best = n; } });
    if (best < 0) return false;
    this.put(one, best, true);
    return true;
  }
  private put(one: Chair, place: number, now: boolean): void {
    const { tale, seats } = this, [, , face] = PLACES[place];
    if (one.loose) tale.hands.carry.remove(one.load);
    one.loose = false; one.place = place;
    one.body.setBodyType(RAPIER.RigidBodyType.Fixed, true); one.body.setEnabled(true);
    one.body.setTranslation(this.spare.copy(seats[place]).setY(seats[place].y + CHAIR.half[1]), true); one.body.setRotation(this.turned.setFromAxisAngle(UP, tale.turn(face)), true);
    if (now) { tale.stage.sound.play('thud', seats[place], 0.4, 18, 1.5); this.onSet(one); }
  }
  /** In his arms, from its place. */
  take(one: Chair): void {
    if (one.by || one.place < 0) return;
    one.place = -1; one.loose = true;
    one.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
    this.tale.hands.carry.add(one.load); this.tale.hands.carry.take(one.load);
    this.onSet(one);
  }
  step(dt: number): void {
    const { stage: { focus } } = this.tale, middle = this.spare.copy(this.seats[4]), near = middle.distanceTo(focus) < 110;
    if (near !== this.awake) { this.awake = near; for (const one of this.list) if (one.loose && !one.load.held) { if (near) this.home(one, false); one.body.setEnabled(near); } }
    if (!near) return;
    for (const one of this.list) {
      if (!one.loose || one.load.held) continue;
      const t = one.body.translation(), v = one.body.linvel(), still = Math.hypot(v.x, v.y, v.z) < 0.25;
      one.idle = still ? one.idle + dt : 0;
      if (t.y < middle.y - 4 || Math.hypot(t.x - middle.x, t.z - middle.z) > AWAY) { this.home(one); this.tale.stage.sound.play('thud', one.body.translation(), 0.3, 16, 1.3); continue; }
      if (one.idle > 0.25 && one.idle < 0.6) this.settle(one);
    }
  }
  draw(one: Chair, share: number): void {
    const { group } = one.bit, t = one.body.translation(), q = one.body.rotation();
    this.frame.worldToLocal(this.spare.set(t.x, t.y, t.z)); this.turned.setFromAxisAngle(UP, -this.tale.site.heading).multiply(this.aside.set(q.x, q.y, q.z, q.w));
    if (share >= 1 || group.position.distanceTo(this.spare) > 4) { group.position.copy(this.spare); group.quaternion.copy(this.turned); } else { group.position.lerp(this.spare, share); group.quaternion.slerp(this.turned, share); }
  }
  update(dt: number): void { for (const one of this.list) this.draw(one, one.load.held || one.idle > 1 || one.place < 0 ? 1 : 1 - Math.exp(-14 * dt)); }
  static readonly special = [HANGS, UNDER] as readonly number[];
}
