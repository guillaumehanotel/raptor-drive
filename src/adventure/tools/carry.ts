import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Action } from '../../labs/actions';
import type { Arena } from '../../labs/contract';
import { BODY, SEEN } from '../../player/character';
import type { Belt } from './belt';

export const CARRY = {
  most: 40, // kg he lifts
  push: 2600, shove: 2.2, // N against what is too heavy, m/s at most
  slow: 0.72, // of his speed, the arms full
  throw: 9.5, lift: 3.2, // m/s, and m/s upwards
  high: 0.44, // m from his feet to the bottom of what he holds
};

/** Something he can take in his arms. `half`: m, from its middle. */
export interface Load { body: RAPIER.RigidBody; half: THREE.Vector3; name?: string; held?: boolean; onTake?(): void; onDrop?(): void }

const TURN = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), NEVER = { x: 0, y: 0, z: 0 };
const { EXCLUDE_SENSORS } = RAPIER.QueryFilterFlags;

/** Take, carry, put down, throw. What is too heavy is pushed: he only has to walk into it. */
export class Carry {
  load: Load | null = null;
  private enabled = true;
  private readonly actions = new Map<Load, Action>();
  private readonly spots = new Map<Load, THREE.Vector3>();
  private readonly shape = new RAPIER.Cuboid(1, 1, 1);
  private readonly at = new THREE.Vector3();
  private readonly arms = new THREE.Vector3();
  private pushing = 0;
  private readonly slow = (velocity: THREE.Vector3) => { velocity.x *= this.pace; velocity.z *= this.pace; };
  private pace = 1;
  /** Behind what he pushes: he stays there, he does not slip off its corner because his way is a few degrees off. */
  private readonly behind = new THREE.Vector3(); // the way of the push, and in y how far beside its middle he is
  private readonly align = (velocity: THREE.Vector3) => {
    const { x, y, z } = this.behind, along = velocity.x * x + velocity.z * z, aside = THREE.MathUtils.clamp(-3 * y, -1.2, 1.2);
    velocity.x = along * x + aside * z;
    velocity.z = along * z - aside * x;
  };
  /** Told what was thrown. */
  onThrow: (load: Load) => void = () => {};

  constructor(belt: Belt, private readonly arena: Arena = belt.arena) {
    belt.first = (_held, tapped) => { if (!this.load) return false; if (tapped) this.release(true); return true; };
    arena.actions.add({ at: arena.focus, reach: 1, weight: 0.6, label: 'Poser', ready: () => !!this.load, run: () => this.release(false) });
    arena.add({ step: () => this.step(), after: () => this.follow(), update: (dt) => this.pose(dt) });
  }

  get on(): boolean { return this.enabled; }
  set on(yes: boolean) { this.enabled = yes; if (!yes) this.release(false); }

  add(load: Load): Load {
    const spot = new THREE.Vector3();
    this.spots.set(load, spot);
    this.actions.set(load, this.arena.actions.add({
      at: spot, reach: 1.5, label: load.name ? `Prendre ${load.name}` : 'Prendre', run: () => this.take(load),
      ready: () => this.enabled && !this.load && load.body.isEnabled() && load.body.mass() <= CARRY.most && !this.arena.hero.tug,
    }));
    return load;
  }
  /** Before its body is taken out of the world. */
  remove(load: Load): void {
    if (this.load === load) this.release(false);
    const action = this.actions.get(load);
    if (action) this.arena.actions.remove(action);
    this.actions.delete(load); this.spots.delete(load);
  }

  take(load: Load): void {
    const { hero, sound } = this.arena;
    if (this.load || hero.state !== 'walking') return;
    this.load = load;
    load.held = true;
    load.onTake?.();
    load.body.setEnabled(false); // through nothing, on nobody: it is where his arms are
    this.pace = 1 - (1 - CARRY.slow) * Math.min(1, load.body.mass() / CARRY.most);
    hero.tug = this.slow;
    this.follow();
    sound.play('thud', this.at, 0.22, 16, 1.4);
  }

  /** Down before him, or thrown where he looks. */
  release(thrown: boolean): void {
    const { load, at, shape, arena: { hero, world, sound } } = this;
    if (!load) return;
    const { body, half } = load, sin = Math.sin(hero.walk.heading), cos = Math.cos(hero.walk.heading), { character } = hero;
    this.load = null;
    load.held = false;
    if (hero.tug === this.slow) hero.tug = null;
    // From his chest outwards, no further than what stands there.
    shape.halfExtents.x = half.x; shape.halfExtents.y = half.y; shape.halfExtents.z = half.z;
    const turn = TURN.setFromAxisAngle(UP, hero.walk.heading), out = BODY.radius + half.z + 0.06;
    at.copy(character.at);
    at.y += Math.max(CARRY.high, half.y + 0.4) + (thrown ? 0.35 : 0);
    const hit = world.castShape(at, turn, { x: sin, y: 0, z: cos }, shape, 0.01, out, true, EXCLUDE_SENSORS, SEEN, character.collider);
    const far = hit ? Math.max(0, hit.time_of_impact - 0.01) : out;
    at.x += sin * far; at.z += cos * far;
    if (far < out - 0.05) at.y += 0.9 * (1 - far / out); // no room before him: over his head
    body.setTranslation(at, true);
    body.setRotation(turn, true);
    body.setEnabled(true);
    const push = thrown ? CARRY.throw * Math.min(1, 1.15 - 0.5 * (body.mass() / CARRY.most)) : 0.6, up = Math.max(0, Math.sin(hero.camera.pitch)) * push;
    body.setLinvel({ x: sin * push + character.velocity.x, y: thrown ? CARRY.lift + up : 0, z: cos * push + character.velocity.z }, true);
    body.setAngvel(thrown ? { x: cos * 2.5, y: 0.4, z: -sin * 2.5 } : NEVER, true);
    load.onDrop?.();
    if (thrown) { sound.play('whoosh', at, 0.35, 20, 0.9); this.onThrow(load); }
    else sound.play('thud', at, 0.25, 16, 1.2);
  }

  private step(): void {
    const { load, arena: { hero, world } } = this, { character, walk } = hero;
    if (load && hero.state !== 'walking') this.release(false);
    const body = !load && this.enabled && hero.state === 'walking' && character.grounded && walk.wanted > 1 ? this.before() : null;
    if (hero.tug === this.align) hero.tug = null;
    if (!body || body.mass() <= CARRY.most) return;
    this.pushing = 0.2;
    // Along the side of it he leans on: a chest goes straight, even pushed by a corner.
    const r = body.rotation(), yaw = Math.atan2(2 * (r.w * r.y + r.x * r.z), 1 - 2 * (r.y * r.y + r.x * r.x)), quarter = Math.PI / 2, side = yaw + Math.round((walk.heading - yaw) / quarter) * quarter, straight = Math.abs(walk.heading - side) < 0.6, way = straight ? side : walk.heading;
    const v = body.linvel(), sin = Math.sin(way), cos = Math.cos(way), short = CARRY.shove - v.x * sin - v.z * cos;
    if (straight && !hero.tug) {
      const { x, z } = body.translation(), dx = character.at.x - x, dz = character.at.z - z;
      this.behind.set(sin, dx * cos - dz * sin, cos);
      hero.tug = this.align;
    }
    if (short <= 0) return;
    const push = Math.min(CARRY.push * world.timestep, short * body.mass() + 8 * body.mass() * world.timestep), t = body.translation();
    body.applyImpulseAtPoint({ x: sin * push, y: 0, z: cos * push }, { x: t.x, y: t.y - 0.15, z: t.z }, true);
    const spin = body.angvel();
    body.setAngvel({ x: spin.x, y: spin.y * 0.8, z: spin.z }, true);
  }

  private follow(): void {
    for (const [load, spot] of this.spots) if (load !== this.load) spot.copy(load.body.translation() as THREE.Vector3);
    const { load, at, arena: { hero } } = this;
    if (!load) return;
    const { walk, character } = hero, out = BODY.radius + load.half.z * 0.92;
    at.set(character.at.x + Math.sin(walk.heading) * out, character.at.y + CARRY.high + load.half.y, character.at.z + Math.cos(walk.heading) * out);
    load.body.setTranslation(at, false);
    load.body.setRotation(TURN.setFromAxisAngle(UP, walk.heading), false);
    this.spots.get(load)!.copy(at);
  }

  private pose(dt: number): void {
    const { arena: { hero } } = this, { guard } = hero.animator, ease = 1 - Math.exp(-14 * dt);
    guard.carry = (guard.carry ?? 0) + (Number(!!this.load) - (guard.carry ?? 0)) * ease;
    this.pushing -= dt;
    guard.push = (guard.push ?? 0) + (Number(this.pushing > 0) - (guard.push ?? 0)) * ease;
  }

  /** Something that can move, against his chest. */
  private before(): RAPIER.RigidBody | null {
    const { character: { at, collider }, walk: { heading } } = this.arena.hero;
    RAY.origin.x = at.x; RAY.origin.y = at.y + 0.5; RAY.origin.z = at.z;
    RAY.dir.x = Math.sin(heading); RAY.dir.z = Math.cos(heading);
    const body = this.arena.world.castRay(RAY, BODY.radius + 0.2, true, EXCLUDE_SENSORS, SEEN, collider)?.collider.parent();
    return body?.isDynamic() && body !== this.arena.vehicle.chassis ? body : null;
  }
}
const RAY = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 });
