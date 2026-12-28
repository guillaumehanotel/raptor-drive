import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Person, Stop } from '../../folk/crowd';
import type { PersonId } from '../../lore';
import type { Tale } from '../tale';
import type { Bit } from './bits';
import type { Chair, Chairs } from './chairs';
import { BENCH, CHAIR, lane, PARK, PLACES } from './plan';

export type CartId = keyof typeof PARK;
interface Plan { who: PersonId; /** Of the bistro as such: what must have been done, how many times one came back. */ deed?: string; visits?: number; /** Once the first soup is served: the first one comes alone. */ after?: boolean; hours: [number, number]; cart?: CartId; /** m beside the middle of it, while it rolls. */ side?: number; act: Stop['act'] }
/** Whoever ends up here, and what brings them. The first is there from the first evening. */
const PLANS: readonly Plan[] = [
  { who: 'gaspard', hours: [9, 3], cart: 'gaspard', act: 'sit' },
  { who: 'philibert', deed: 'upside-down-mill', hours: [11, 1], cart: 'philibert', act: 'tell' },
  { who: 'hector', deed: 'last-train', hours: [11, 1], cart: 'train', side: 0.4, act: 'chat' },
  { who: 'celestin', deed: 'last-train', hours: [11, 1], cart: 'train', side: -0.4, act: 'doze' },
  { who: 'ambroise', deed: 'dam-root', hours: [15, 1], cart: 'dam', side: -0.35, act: 'chat' },
  { who: 'leonie', deed: 'dam-root', hours: [15, 1], cart: 'dam', side: 0.35, act: 'chat' },
  { who: 'gilbert', visits: 1, hours: [17.5, 24], cart: 'gilbert', act: 'sit' },
  { who: 'finger', after: true, hours: [17.5, 24], act: 'sit' },
];
type Mode = 'away' | 'coming' | 'walking' | 'there';
export interface Guest { plan: Plan; person: Person; mode: Mode; chair: Chair | null; /** Of BENCH or of those who stand, −1 for a chair. */ spare: number; fed: boolean; ride: number; route: Stop[]; /** s it could not go on: Pete stands there, or his truck. */ stuck: number }
/** Where one waits for a chair: the bench of the front, then on one's feet, with the others. */
const STAND: readonly (readonly [x: number, z: number, face: number])[] = [...BENCH, [-4.2, 5.0, 1.9], [0.4, 5.0, 0.4], [3.4, 5.1, -0.9], [-0.6, 0.4, 3.1], [0.6, 8.2, 3.0], [6.4, 5.4, -1.8]];
const UP = new THREE.Vector3(0, 1, 0);
const RIDE = 9; // s from the road to the yard

export class Guests {
  readonly list: Guest[]; private readonly paths = new Map<CartId, THREE.CatmullRomCurve3>();
  private readonly solid = {} as Record<CartId, RAPIER.RigidBody>;
  private readonly shown = new Set<CartId>(); private pause = 0;
  private readonly at = new THREE.Vector3(); private readonly way = new THREE.Vector3();
  constructor(private readonly tale: Tale, private readonly carts: Record<CartId, THREE.Object3D>, private readonly chairs: Chairs, private readonly floor: number, level: (x: number, z: number) => number) {
    for (const [id, [x, z]] of Object.entries(PARK) as [CartId, readonly [number, number, number]][]) {
      const turn = PARK[id][2], points = [80, 66, 52, 42].filter((far) => far > z + 9).map((far) => tale.spot(lane(far), 0, far));
      points.push(tale.spot(x - Math.sin(turn) * 5, 0, z - Math.cos(turn) * 5 + 3), tale.spot(x, 0, z));
      for (const p of points) p.y = level(p.x, p.z);
      this.paths.set(id, new THREE.CatmullRomCurve3(points, false, 'centripetal'));
    }
    this.list = PLANS.map((plan) => { const guest = { plan, mode: 'away', chair: null, spare: -1, fed: false, ride: 0, route: [], stuck: 0 } as unknown as Guest; guest.person = tale.person(plan.who, { at: [lane(60), 60], act: 'sit', present: () => guest.mode !== 'away' }, false); return guest; });
    const { stage: { world } } = tale, box = new THREE.Box3(), size = new THREE.Vector3(), middle = new THREE.Vector3();
    for (const id of Object.keys(PARK) as CartId[]) {
      const cart = carts[id], body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
      box.setFromObject(cart); box.getSize(size); cart.worldToLocal(box.getCenter(middle));
      world.createCollider(RAPIER.ColliderDesc.cuboid(size.x * 0.42, size.y * 0.4, size.z * 0.46).setTranslation(middle.x, middle.y, middle.z), body);
      body.setEnabled(false); this.solid[id] = body; tale.keep(() => world.removeRigidBody(body)); cart.visible = false;
    }
  }
  private wanted({ plan: { deed, visits = 0, after, hours: [from, to] } }: Guest, open: { deeds: ReadonlySet<string>; visits: number; first: boolean }): boolean {
    if (deed && !open.deeds.has(deed)) return false;
    if (open.visits < visits || (after && open.first)) return false;
    const { hour } = this.tale.stage.daylight;
    return open.first && !deed && !visits ? true : from < to ? hour >= from && hour < to : hour >= from || hour < to;
  }
  /** Everybody who should be there, there at once: nobody was looking. */
  place(open: { deeds: ReadonlySet<string>; visits: number; first: boolean }): void {
    for (const one of this.list) {
      const should = this.wanted(one, open);
      if (!should) { if (one.mode !== 'away') this.leave(one); continue; }
      if (one.mode !== 'away') continue;
      one.mode = 'there'; one.fed = false; this.sit(one);
      const [{ at: [x, z, y = 0], face, act, seat = 0 }] = one.route.splice(0).slice(-1), { person } = one;
      person.life.stops[0] = { at: [x, z, y], face, act, seat }; person.at.set(x, y, z); person.act = act ?? 'sit'; person.seat = seat; if (typeof face === 'number') person.heading = face;
      if (one.plan.cart) this.park(one.plan.cart, 1);
    }
    for (const id of Object.keys(PARK) as CartId[]) if (!this.list.some((one) => one.plan.cart === id && one.mode !== 'away')) { this.carts[id].visible = false; this.shown.delete(id); }
  }
  private leave(one: Guest): void { one.mode = 'away'; if (one.chair) one.chair.by = null; one.chair = null; one.spare = -1; one.fed = false; one.route.length = 0; }
  /** Their place: a chair if there is one, else what is left. The way there is put in `route`. */
  private sit(one: Guest): void {
    const { chairs, tale, floor } = this, chair = chairs.list.filter(({ place, by }) => place >= 0 && !by).sort((a, b) => this.liking(one, b) - this.liking(one, a))[0], y = tale.spot(0, floor, 0).y;
    const door: Stop = (() => { const p = tale.spot(0.2, 0, 10.6); return { at: [p.x, p.z, p.y], act: 'walk' }; })();
    if (chair) {
      const [x, z, face] = PLACES[chair.place], p = tale.spot(x, floor, z);
      chair.by = one.plan.who; one.chair = chair; one.spare = -1;
      one.route = [door, { at: [p.x, p.z, y], face: tale.turn(face), act: one.plan.act, seat: CHAIR.seat + 0.02 }];
      return;
    }
    const taken = new Set(this.list.map(({ spare }) => spare)), n = Math.max(0, STAND.findIndex((_, k) => !taken.has(k))), [x, z, face] = STAND[n], p = tale.spot(x, floor, z);
    one.spare = n; one.chair = null;
    one.route = [door, { at: [p.x, p.z, y], face: tale.turn(face), act: n < BENCH.length ? 'sit' : 'chat', seat: n < BENCH.length ? 0.47 : 0 }];
  }
  /** The two of a train want the same table; Gilbert, the one of Gaspard. */
  private liking({ plan: { who } }: Guest, chair: Chair): number { const friend = ({ hector: 'celestin', celestin: 'hector', ambroise: 'leonie', leonie: 'ambroise', gilbert: 'gaspard' } as Record<string, string>)[who], table = PLACES[chair.place][3]; return this.list.some((one) => one.plan.who === friend && one.chair && PLACES[one.chair.place]?.[3] === table) ? 2 : table === 1 || table === 2 ? 1 : 0; }
  /** Solid once it stands, and not on somebody. */
  private harden(): void {
    const { stage: { vehicle, focus } } = this.tale, truck = vehicle.chassis.translation();
    for (const id of Object.keys(PARK) as CartId[]) {
      const cart = this.carts[id], body = this.solid[id], still = cart.visible && !this.list.some((one) => one.plan.cart === id && one.mode === 'coming');
      if (!still) { if (body.isEnabled()) body.setEnabled(false); continue; }
      if (body.isEnabled()) continue;
      cart.getWorldPosition(this.way);
      if (Math.hypot(truck.x - this.way.x, truck.z - this.way.z) < 4.2 || Math.hypot(focus.x - this.way.x, focus.z - this.way.z) < 2.4) continue;
      body.setTranslation(this.way, true); body.setRotation(new THREE.Quaternion().setFromAxisAngle(UP, this.tale.group.rotation.y + cart.rotation.y), true); body.setEnabled(true);
    }
  }
  /** Round the truck, if it stands on the way. */
  private round({ person: { at }, route }: Guest): void {
    const [{ at: [x, z] }] = route, { x: tx, z: tz } = this.tale.stage.vehicle.chassis.translation(), dx = x - at.x, dz = z - at.z, long = Math.hypot(dx, dz) || 1, along = ((tx - at.x) * dx + (tz - at.z) * dz) / long, aside = ((tx - at.x) * dz - (tz - at.z) * dx) / long;
    if (along < -1 || along > long + 1 || Math.abs(aside) > 2.6) return;
    const out = (aside > 0 ? -1 : 1) * 3.4; route.unshift({ at: [tx + (dz / long) * out, tz - (dx / long) * out], act: 'walk' });
  }
  private park(id: CartId, t: number): number {
    const path = this.paths.get(id)!, cart = this.carts[id], u = 1 - (1 - t) ** 1.7;
    path.getPointAt(u, this.at); path.getTangentAt(Math.min(0.995, u), this.way);
    const p = this.tale.group.worldToLocal(this.at.clone()), heading = Math.atan2(this.way.x, this.way.z);
    cart.visible = true; this.shown.add(id); cart.position.copy(p); cart.rotation.set(0, heading, 0);
    if (t < 1) cart.position.y += 0.03 * Math.abs(Math.sin(t * 90));
    return heading;
  }
  update(dt: number, open: { deeds: ReadonlySet<string>; visits: number; first: boolean } | null): void {
    if (!open) return;
    this.harden();
    this.pause -= dt;
    // The next one comes: with a friend if they share a cart.
    if (this.pause <= 0) { const next = this.list.find((one) => one.mode === 'away' && this.wanted(one, open)); if (next) { this.pause = 13; for (const one of this.list) if (one.mode === 'away' && (one === next || (next.plan.cart && one.plan.cart === next.plan.cart && this.wanted(one, open)))) { one.mode = 'coming'; one.ride = 0; one.fed = false; } } }
    const { sound } = this.tale.stage;
    for (const one of this.list) {
      const { person, plan, route } = one;
      if (one.mode === 'coming') {
        if (!plan.cart) { const p = this.tale.spot(lane(44), 0, 44); person.at.set(p.x, p.y, p.z); person.life.pace = 1.5; one.mode = 'walking'; this.sit(one); this.round(one); person.life.stops[0] = one.route.shift()!; continue; }
        // The truck is in the way: he rings, waits a little, and does the rest on foot.
        const { x: tx, z: tz } = this.tale.stage.vehicle.chassis.translation(), ahead = this.paths.get(plan.cart)!.getPointAt(1 - (1 - Math.min(1, one.ride + 0.07)) ** 1.7, this.way), barred = one.ride > 0.02 && Math.hypot(ahead.x - tx, ahead.z - tz) < 3.4;
        if (barred) { if (!one.stuck) for (let k = 0; k < 3; k++) sound.play('crossing-bell', this.at, 0.4, 40, 2.2, k * 0.16); one.stuck += dt; } else { one.stuck = 0; one.ride = Math.min(1, one.ride + dt / RIDE); }
        const heading = this.park(plan.cart, one.ride), { at } = this, side = plan.side ?? 0, x = at.x + Math.cos(heading) * side, z = at.z - Math.sin(heading) * side, y = at.y + 0.42;
        person.at.set(x, y, z); person.heading = heading; person.life.stops[0] = { at: [x, z, y], face: heading, act: 'sit', seat: 0.42 }; person.act = 'sit'; person.seat = 0.42;
        sound.loop(`cart ${plan.cart}`, 'rumble', at, 0.35 * (1 - one.ride * 0.6), 22, 1.9);
        if (one.ride >= 1 || one.stuck > 2.4) { one.mode = 'walking'; one.stuck = 0; person.life.pace = one.ride < 0.6 ? 2 : 1.35; this.sit(one); this.round(one); person.life.stops[0] = one.route.shift()!; sound.play('creak', at, 0.4, 20, 1.2); }
      } else if (one.mode === 'walking') {
        const [x, z] = person.life.stops[0].at;
        one.stuck = person.pace < 0.15 ? one.stuck + dt : 0;
        if (one.stuck > 1.1) { const { focus } = this.tale.stage, dx = person.at.x - focus.x, dz = person.at.z - focus.z, far = Math.hypot(dx, dz) || 1, side = Math.sign(dx * (z - person.at.z) - dz * (x - person.at.x)) || 1; one.stuck = 0; if (far < 1.6) { route.unshift(person.life.stops[0]); person.life.stops[0] = { at: [person.at.x + (dx / far) * 0.5 + (dz / far) * side * -1.3, person.at.z + (dz / far) * 0.5 + (dx / far) * side * 1.3], act: 'walk' }; } }
        else if (Math.hypot(person.at.x - x, person.at.z - z) < 0.2) { const next = route.shift(); if (next) person.life.stops[0] = next; else { one.mode = 'there'; person.life.pace = 0.85; } }
      } else if (one.mode === 'there' && !one.chair && this.chairs.list.some(({ place, by }) => place >= 0 && !by) && one.spare >= 0) { this.sit(one); one.route.shift(); person.life.stops[0] = one.route.shift()!; one.mode = 'walking'; }
    }
  }
  get there(): Guest[] { return this.list.filter(({ mode }) => mode === 'there'); }
}
