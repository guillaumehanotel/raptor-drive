import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { CHARACTERS, type Character } from '../../bestiary/characters';
import { creature } from '../../bestiary/creature';
import type { Blood } from '../../blood';
import type { Blueprint } from '../../chiendent/blueprint';
import type { Mode } from '../../chiendent/anatomy';
import { Body } from '../../chiendent/body';
import { Carcass, limbs } from '../../chiendent/carcass';
import type { Arena } from '../../labs/contract';
import { loadModel } from '../../loading';
import { SEEN } from '../../player/character';
import type { Health } from '../health';
import type { Game, Quarry } from './quarry';

export const FOES = {
  sight: 15, behind: 5, leash: 26, // m: seen ahead, felt behind, followed from home
  windup: { common: 0.75, nervous: 0.55, heavy: 0.95 }, // s between the sign and the blow: the time to roll
  charge: { from: 6.5, least: 4.6, more: 1.5 }, // m, m/s, times its own speed: it crosses the open ground at a run, then comes on as it is
  recover: 0.9, // s open after a blow, twice that when he missed
  reach: 1.25, lunge: 5.2, // m beyond its own length, m/s at the blow
  spines: 1.7, bullet: 0.32, pinned: 1.4, // s: hurt by rolling into him, by a bullet, by a spine
  steady: 1.5, // s after a bullet stopped it, during which another one no longer does: six rounds do not hold three of them
  alarm: 18, // m: those who come when one of them is hurt
  together: 1, // how many strike at the same time
  hop: { up: 6.4, over: 1.35 }, // m/s, m
  gone: 7, // s a body stays
};
const KINDS = new Map(CHARACTERS.map((one) => [one.id, one]));
const { EXCLUDE_SENSORS, EXCLUDE_DYNAMIC } = RAPIER.QueryFilterFlags;
type Mood = 'idle' | 'wander' | 'notice' | 'chase' | 'windup' | 'recover' | 'stagger' | 'stunned' | 'home' | 'down';

export class Creature implements Game {
  mood: Mood = 'idle';
  hits: number;
  /** Bullets it takes when it is fresh. */
  stands: number;
  readonly at: THREE.Vector3;
  heading: number;
  tall: number;
  wide: number;
  readonly body: Body;
  readonly velocity = new THREE.Vector3();
  time = 0; // s in this mood
  wait = 1 + 2 * Math.random();
  pinned = 0;
  steady = 0; // s
  phase = Math.random();
  mode: Mode = 'idle';
  struckHim = false;
  falls = 0; // m/s
  still = 0; // s before a wall, or a drop
  aside = 0; // 1, -1: the way it goes round
  readonly before = new THREE.Vector3();
  readonly goal = new THREE.Vector3();
  carcass: Carcass | null = null;
  constructor(readonly plan: Character, readonly blueprint: Blueprint, readonly home: THREE.Vector3, readonly size: number, readonly turned: number, private readonly foes: Foes) {
    this.at = home.clone();
    this.before.copy(home);
    this.heading = turned;
    this.hits = this.stands = plan.hits;
    this.tall = blueprint.design.tall * size;
    this.wide = Math.max(blueprint.design.wide, 0.7 * blueprint.design.long) * size;
    this.body = new Body(blueprint);
    this.body.root.scale.setScalar(size);
  }
  get menace(): number { return this.mood === 'windup' ? 1 : this.mood === 'chase' || this.mood === 'recover' ? 0.5 : this.mood === 'stunned' || this.mood === 'stagger' || this.mood === 'notice' ? 0.4 : 0.2; }
  ready(): boolean { return this.mood !== 'down'; }
  struck(way: THREE.Vector3, point: THREE.Vector3, last: boolean): 'down' | 'hurt' | null { return this.foes.hurt(this, 1, way, last ? 9 : 6, 'bullet', point); }
}

/**
 * The creatures of Bestiarium as Pete meets them on foot. Slow enough to be read: they see him, say so, come, gather themselves with a sign on
 * the ground, and strike where he was. Everything of the place works against them: what is thrown, what falls, what blows up, a vehicle, a drop.
 *   const foes = await Foes.load(arena, quarry, health, ['leek', 'corn']);
 *   foes.add('leek', new Vector3(…));
 */
export class Foes {
  readonly all: Creature[] = [];
  onDown: (one: Creature) => void = () => {};
  onClear: () => void = () => {};
  private readonly rings: THREE.InstancedMesh;
  private readonly drops: THREE.InstancedMesh;
  private readonly spilled: { at: THREE.Vector3; way: THREE.Vector3; age: number }[] = [];
  private readonly ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  private readonly way = new THREE.Vector3();
  private readonly spare = new THREE.Vector3();
  private readonly bounds = new THREE.Box3();
  private clock = 0;

  static async load(arena: Arena, quarry: Quarry, health: Health, kinds: string[]): Promise<Foes> {
    const blueprints = new Map(await Promise.all([...new Set(kinds)].map(async (id) => [id, creature(await loadModel(`bestiary/${id}.glb`), KINDS.get(id)!)] as const)));
    return new Foes(arena, quarry, health, blueprints);
  }

  private constructor(private readonly arena: Arena, private readonly quarry: Quarry, private readonly health: Health, private readonly blueprints: Map<string, Blueprint>) {
    this.rings = new THREE.InstancedMesh(new THREE.RingGeometry(0.93, 1, 44).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ name: 'Coup à venir', color: '#ff7a3c', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }), 16);
    this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 12, 9), new THREE.MeshStandardMaterial({ name: 'Eau rendue', color: '#58c4dc', roughness: 0.05, emissive: '#0d5a70', emissiveIntensity: 0.6 }), 24);
    for (const one of [this.rings, this.drops]) { one.frustumCulled = false; one.count = 0; arena.scene.add(one); }
    arena.add({ step: (dt) => this.step(dt), after: (dt) => this.after(dt), update: (dt) => this.update(dt), dispose: () => this.dispose() });
  }

  add(kind: string, at: THREE.Vector3, { heading = 0, size = 1, hits }: { heading?: number; size?: number; hits?: number } = {}): Creature {
    const one = new Creature(KINDS.get(kind)!, this.blueprints.get(kind)!, at.clone(), size, heading, this);
    if (hits) one.hits = one.stands = hits;
    this.all.push(this.quarry.add(one));
    this.arena.scene.add(one.body.root);
    one.body.pose({ mode: 'idle', phase: one.phase, pace: 0, drift: 0 });
    return one;
  }
  get left(): number { let n = 0; for (const one of this.all) if (one.mood !== 'down') n++; return n; }

  /** All of them where they were, on their feet. */
  reset(): void { for (const one of this.all) { this.raise(one); } }
  /** Those still standing go home and forget him. */
  calm(): void { for (const one of this.all) if (one.mood !== 'down' && one.mood !== 'idle' && one.mood !== 'wander') this.turnTo(one, 'home'); }

  private raise(one: Creature): void {
    one.carcass?.dispose();
    one.carcass = null;
    one.at.copy(one.home); one.before.copy(one.home); one.heading = one.turned; one.hits = one.stands; one.pinned = one.steady = one.falls = 0;
    one.body.root.visible = true;
    one.body.root.position.copy(one.at);
    this.turnTo(one, 'idle');
  }

  private turnTo(one: Creature, mood: Mood): void {
    one.mood = mood;
    one.time = 0;
    one.struckHim = false;
    one.body.hold();
    if (mood === 'idle') one.wait = 1.5 + 3 * Math.random();
  }

  /** `power`: m/s it is thrown away with. What did it: 'down', 'hurt'. */
  hurt(one: Creature, hits: number, way: THREE.Vector3, power: number, by: 'bullet' | 'spine' | 'thing' | 'roll' | 'vehicle', point?: THREE.Vector3): 'down' | 'hurt' | null {
    if (one.mood === 'down') return null;
    const { sound, spray, daylight } = this.arena, middle = this.spare.copy(one.at).setY(one.at.y + 0.6 * one.tall);
    one.hits -= hits;
    for (const other of this.all) if (other !== one && (other.mood === 'idle' || other.mood === 'wander') && other.at.distanceTo(one.at) < FOES.alarm) this.turnTo(other, 'notice');
    for (let i = 0; i < 5; i++) spray.emit(point ?? middle, DROP.set(way.x * 3 + (Math.random() - 0.5) * 4, 1.5 + 2 * Math.random(), way.z * 3 + (Math.random() - 0.5) * 4), 1, 0.4, SAP.clone().multiply(daylight.tint));
    sound.play(by === 'bullet' || by === 'spine' ? 'gun-wood' : 'thud', one.at, 0.5, 30, 0.8 + 0.3 * Math.random());
    if (one.hits > 0) {
      const flat = Math.hypot(way.x, way.z) || 1, heavy = one.plan.band === 'heavy' ? 0.45 : 1, push = (by === 'bullet' ? 2.2 : by === 'spine' ? 1.2 : 0.7 * power) * heavy;
      if (by !== 'bullet' || one.steady <= 0) one.velocity.set((way.x / flat) * push, 0, (way.z / flat) * push);
      if (by === 'spine') one.pinned = FOES.pinned;
      // A heavy one finishes what it began, unless something heavier than a bullet stops it.
      const light = by === 'bullet' || by === 'spine', goesOn = by === 'bullet' && one.steady > 0 && one.mood !== 'idle' && one.mood !== 'wander' && one.mood !== 'home';
      if (light) one.steady = Math.max(one.steady, goesOn ? 0 : FOES.steady);
      if (!goesOn && !(one.mood === 'windup' && one.plan.band === 'heavy' && light)) this.turnTo(one, by === 'roll' || by === 'thing' ? 'stunned' : 'stagger');
      return 'hurt';
    }
    this.fell(one, way, power, middle);
    return 'down';
  }

  private fell(one: Creature, way: THREE.Vector3, power: number, point: THREE.Vector3): void {
    const { world, sound } = this.arena, { root } = one.body, { design } = one.blueprint;
    root.updateMatrixWorld(true);
    const list = limbs(root, design, one.body.skeleton.bones), flat = Math.hypot(way.x, way.z) || 1, thrown = new THREE.Vector3((way.x / flat) * power, 3.2 + 0.18 * power, (way.z / flat) * power);
    let index = 0, near = Infinity;
    for (const [k, { center }] of list.entries()) { const d = center.distanceToSquared(point); if (d < near) [near, index] = [d, k]; }
    one.carcass = new Carcass(world, root, design, { limbs: list, index, local: point.clone().sub(one.at), point: point.clone(), normal: way.clone().normalize(), carry: new THREE.Vector3(), wheel: false }, thrown, { heavy: one.plan.band === 'heavy' ? 0.7 : 0, sap: one.plan.sap });
    one.mood = 'down';
    one.time = 0;
    sound.play('crack', one.at, 0.5, 30, 1.2);
    sound.play('screech', one.at, 0.22, 24, 1.6);
    // The water it had drunk goes back to who needs it.
    for (let i = 0; i < 2; i++) this.spilled.push({ at: point.clone(), way: new THREE.Vector3((Math.random() - 0.5) * 3, 4 + Math.random(), (Math.random() - 0.5) * 3), age: 0 });
    this.onDown(one);
    if (!this.left) this.onClear();
  }

  /** What is thrown, what falls, what blows up: `Things.strike`. How many it met. */
  strike = (at: THREE.Vector3, radius: number, way: THREE.Vector3, power: number): number => {
    let n = 0;
    for (const one of this.all) {
      if (one.mood === 'down' || one.mood === 'stunned' && one.time < 0.25) continue;
      const y = THREE.MathUtils.clamp(at.y, one.at.y, one.at.y + one.tall), far = Math.hypot(at.x - one.at.x, at.z - one.at.z) - one.wide;
      if (far > radius || Math.abs(at.y - y) > radius) continue;
      const away = way.y > 0.9 ? this.way.copy(one.at).sub(at).setY(0).normalize() : way;
      this.hurt(one, power, away, way.y > 0.9 ? 11 : 6 + 1.5 * power, 'thing');
      n++;
    }
    return n;
  };
  /** A spine between two points of its flight. */
  bite = (a: THREE.Vector3, b: THREE.Vector3, way: THREE.Vector3): boolean => {
    for (const one of this.all) {
      if (one.mood === 'down') continue;
      const x = b.x - a.x, z = b.z - a.z, long = x * x + z * z || 1, t = THREE.MathUtils.clamp(((one.at.x - a.x) * x + (one.at.z - a.z) * z) / long, 0, 1), y = a.y + (b.y - a.y) * t - one.at.y;
      if (y < -0.1 || y > one.tall + 0.1 || Math.hypot(a.x + x * t - one.at.x, a.z + z * t - one.at.z) > one.wide + 0.1) continue;
      this.hurt(one, 1, way, 5, 'spine', b);
      return true;
    }
    return false;
  };

  private groundAt(x: number, y: number, z: number): number {
    const { ray, arena: { world, terrain } } = this;
    ray.origin.x = x; ray.origin.y = y + 1; ray.origin.z = z;
    ray.dir.x = 0; ray.dir.y = -1; ray.dir.z = 0;
    const hit = world.castRay(ray, 3, true, EXCLUDE_SENSORS | EXCLUDE_DYNAMIC, SEEN);
    return Math.max(hit ? y + 1 - hit.timeOfImpact : -Infinity, terrain.height(x, z));
  }
  private wallAt(one: Creature, x: number, z: number, high = 0.55): boolean {
    const { ray, arena: { world } } = this;
    ray.origin.x = one.at.x; ray.origin.y = one.at.y + high; ray.origin.z = one.at.z;
    ray.dir.x = x; ray.dir.y = 0; ray.dir.z = z;
    return !!world.castRay(ray, one.wide + 0.35, true, EXCLUDE_SENSORS, SEEN);
  }

  private step(dt: number): void {
    const { arena: { hero, vehicle, sound }, health, way } = this, him = hero.position, prey = hero.afoot && !hero.hidden && health.down <= 0;
    let striking = 0;
    for (const one of this.all) if (one.mood === 'windup') striking++;
    const v = vehicle.chassis.linvel(), rolls = Math.hypot(v.x, v.y, v.z);
    if (rolls > 3.5) this.bounds.setFromCenterAndSize(this.spare.copy(vehicle.chassis.translation() as THREE.Vector3), BUMPER);
    for (const one of this.all) {
      one.time += dt;
      if (one.mood === 'down') { this.lie(one); continue; }
      one.pinned -= dt;
      one.steady -= dt;
      const dx = him.x - one.at.x, dz = him.z - one.at.z, away = Math.hypot(dx, dz), high = him.y - one.at.y, { design, pace } = one.blueprint, reach = design.long * one.size + FOES.reach;
      if (rolls > 3.5 && this.bounds.containsPoint(this.spare.copy(one.at).setY(one.at.y + 0.5))) { this.hurt(one, 9, way.set(v.x, 0, v.z).normalize(), 5 + 0.7 * rolls, 'vehicle'); continue; }
      const facing = Math.abs(turnOf(Math.atan2(dx, dz) - one.heading)), sees = prey && Math.abs(high) < 5 && (away < FOES.behind || (away < FOES.sight && facing < 1.4)), far = Math.hypot(him.x - one.home.x, him.z - one.home.z) > FOES.leash;
      let go = 0, toward = one.heading, turning = 5;
      switch (one.mood) {
        case 'idle': case 'wander': case 'home':
          if (one.mood !== 'home' && sees && !far) { this.turnTo(one, 'notice'); sound.play('screech', one.at, 0.35, 26, 1.2 + 0.3 * Math.random()); for (const other of this.all) if (other !== one && (other.mood === 'idle' || other.mood === 'wander') && other.at.distanceTo(one.at) < 11) this.turnTo(other, 'notice'); break; }
          if (one.mood === 'idle') { if (one.time > one.wait) { const a = Math.random() * 6.28, r = 1 + 2.5 * Math.random(); one.goal.set(one.home.x + Math.sin(a) * r, 0, one.home.z + Math.cos(a) * r); this.turnTo(one, 'wander'); } break; }
          if (one.mood === 'home') one.goal.copy(one.home);
          toward = Math.atan2(one.goal.x - one.at.x, one.goal.z - one.at.z);
          go = pace.walk * (one.mood === 'home' ? 1.6 : 1);
          if (Math.hypot(one.goal.x - one.at.x, one.goal.z - one.at.z) < 0.4 || one.still > 0.5 || one.time > 14) this.turnTo(one, 'idle');
          break;
        case 'notice':
          toward = Math.atan2(dx, dz); turning = 8;
          if (one.time > 0.65) this.turnTo(one, 'chase');
          break;
        case 'chase':
          if (!prey || far || Math.abs(high) > 6) { this.turnTo(one, 'home'); break; }
          toward = Math.atan2(dx, dz); turning = 7;
          if (away < reach + 0.5 && Math.abs(high) < 1.5 && striking < FOES.together) { this.turnTo(one, 'windup'); striking++; sound.play('rattle', one.at, 0.5, 26, 1.25); break; }
          // The others wait their turn, a little further.
          go = away < reach + (striking ? 2 : 0.3) ? 0 : away > FOES.charge.from ? Math.max(FOES.charge.least, FOES.charge.more * one.plan.rush) : one.plan.rush;
          break;
        case 'windup': {
          const ready = FOES.windup[one.plan.band];
          if (one.time < ready * 0.72) { toward = Math.atan2(dx, dz); turning = 5; }
          if (one.time < ready) break;
          if (one.time < ready + 0.16) { go = FOES.lunge; if (!one.struckHim && prey && away < reach && facing < 0.9 && Math.abs(high) < 1.4) { one.struckHim = true; if (hero.state === 'ball') { this.hurt(one, 0, way.set(-dx, 0, -dz), 5, 'roll'); health.hurt(1, one.at); break; } health.hurt(1, one.at); } } else { if (!one.struckHim) one.wait = 1; else one.wait = 0; this.turnTo(one, 'recover'); }
          break;
        }
        case 'recover': if (one.time > FOES.recover * (1 + one.wait)) this.turnTo(one, 'chase'); break;
        case 'stagger': if (one.time > FOES.bullet) this.turnTo(one, 'chase'); break;
        case 'stunned': if (one.time > FOES.spines) this.turnTo(one, 'chase'); break;
      }
      // He rolls into it: his spines are the best of his weapons.
      if (hero.state === 'ball' && one.mood !== 'stunned' && away < one.wide + 0.6 && Math.abs(high) < 1.5 && hero.ball.velocity.length() > 3.5) {
        this.hurt(one, 1, way.set(-dx, 0, -dz).normalize(), 6, 'roll');
        hero.ball.velocity.multiplyScalar(0.6);
        if (one.hits <= 0) continue;
      }
      if (one.pinned > 0) go *= 0.12;
      this.move(one, go, toward, turning, dt);
    }
  }

  private move(one: Creature, go: number, toward: number, turning: number, dt: number): void {
    const { velocity, at } = one, thrown = one.mood === 'stagger' || one.mood === 'stunned';
    one.heading += THREE.MathUtils.clamp(turnOf(toward - one.heading), -turning * dt, turning * dt);
    const sin = Math.sin(one.heading), cos = Math.cos(one.heading), ease = 1 - Math.exp(-(thrown ? 5 : 11) * dt);
    velocity.x += ((thrown ? 0 : sin * go) - velocity.x) * ease;
    velocity.z += ((thrown ? 0 : cos * go) - velocity.z) * ease;
    for (const other of this.all) {
      if (other === one || other.mood === 'down') continue;
      const x = at.x - other.at.x, z = at.z - other.at.z, far = Math.hypot(x, z), room = one.wide + other.wide + 0.25;
      if (far < room && far > 0.01) { velocity.x += (x / far) * (room - far) * 12 * dt; velocity.z += (z / far) * (room - far) * 12 * dt; }
    }
    const speed = Math.hypot(velocity.x, velocity.z);
    let x = at.x, z = at.z;
    if (speed > 0.05) {
      const nx = velocity.x / speed, nz = velocity.z / speed, probe = 0.35 + one.wide;
      const drop = at.y - this.groundAt(at.x + nx * probe, at.y, at.z + nz * probe);
      // It looks where it walks; thrown, it falls where it is thrown.
      const wall = this.wallAt(one, nx, nz), after = one.mood === 'chase' || one.mood === 'home';
      if (wall && after && one.falls === 0 && !this.wallAt(one, nx, nz, FOES.hop.over)) { one.falls = -FOES.hop.up; at.y += 0.12; } // over a low wall
      if (wall && after && one.falls === 0) { // around a high one, on the side it was already going
        one.aside ||= Math.random() < 0.5 ? 1 : -1;
        const x1 = nz * one.aside, z1 = -nx * one.aside;
        if (this.wallAt(one, x1, z1)) one.aside *= -1; else { x += x1 * go * 0.8 * dt; z += z1 * go * 0.8 * dt; }
      }
      if (wall || (!thrown && one.falls === 0 && drop > 1.3)) { velocity.multiplyScalar(0.2); one.still += dt; } else { if (one.falls === 0) one.aside = 0; x += velocity.x * dt; z += velocity.z * dt; one.still = 0; }
    }
    const floor = this.groundAt(x, at.y, z);
    if (floor > at.y - 0.02 || (at.y - floor < 0.45 && one.falls === 0)) { at.y += (floor - at.y) * (1 - Math.exp(-22 * dt)); if (one.falls > 13) { one.falls = 0; at.set(x, floor, z); this.hurt(one, 9, UP, 1, 'thing'); return; } one.falls = 0; } else { one.falls += 14 * dt; at.y = Math.max(floor, at.y - one.falls * dt); }
    at.x = x; at.z = z;
  }

  private lie(one: Creature): void {
    if (!one.carcass) return;
    one.carcass.before(this.way.copy(this.arena.vehicle.chassis.translation() as THREE.Vector3));
    if (one.time > FOES.gone + 0.6) { const at = this.spare.copy(one.carcass.position()); one.carcass.dispose(); one.carcass = null; one.body.root.visible = false; for (let i = 0; i < 5; i++) this.arena.spray.emit(at, DROP.set((Math.random() - 0.5) * 2, 0.8, (Math.random() - 0.5) * 2), 1, 0.6, DUST.clone().multiply(this.arena.daylight.tint)); }
  }

  private after(dt: number): void {
    for (const one of this.all) if (one.carcass) { one.carcass.age += dt; one.carcass.contacts(dt, NO_BLOOD); }
    const { spilled, arena: { hero, terrain, sound }, health } = this;
    for (let i = spilled.length - 1; i >= 0; i--) {
      const one = spilled[i], { at, way } = one, chest = this.spare.copy(hero.position).setY(hero.position.y + 0.7), far = chest.distanceTo(at);
      one.age += dt;
      if (one.age > 0.5 && far < 7 && hero.afoot && health.down <= 0) way.lerp(chest.sub(at).normalize().multiplyScalar(9), 1 - Math.exp(-6 * dt)); else way.y -= 12 * dt;
      at.addScaledVector(way, dt);
      const ground = terrain.height(at.x, at.z) + 0.15;
      if (at.y < ground) { at.y = ground; way.multiplyScalar(0.5).y *= -0.9; }
      if (one.age > 0.5 && far < 0.75) { health.drink(0.5); sound.play('puddle-3', null, 0.3, 20, 1.5); spilled.splice(i, 1); } else if (one.age > 14) spilled.splice(i, 1);
    }
  }

  private update(dt: number): void {
    const { rings, drops, arena: { camera, terrain } } = this;
    this.clock += dt;
    let n = 0;
    for (const one of this.all) {
      const { root } = one.body;
      if (one.mood === 'down') { one.carcass?.pose(); continue; }
      const { design, pace } = one.blueprint, { acts } = design, speed = Math.hypot(one.velocity.x, one.velocity.z);
      root.position.lerpVectors(one.before, one.at, 1 - Math.exp(-25 * dt));
      one.before.copy(root.position);
      root.rotation.set(0, one.heading, 0);
      const away = root.position.distanceTo(camera.position), near = away < 26;
      one.body.near.visible = near; one.body.mid.visible = !near;
      let mode: Mode = 'idle', keep = Math.max(0, 1 - one.time / 0.16);
      if (one.mood === 'notice') { mode = 'roar'; one.phase = Math.min(0.99, one.time / Math.max(0.65, acts.roar * 0.8)); }
      else if (one.mood === 'windup') {
        // The movement of its file, stretched up to the blow, then as fast as it was drawn.
        const ready = FOES.windup[one.plan.band], blow = acts.blow / acts.attack;
        mode = 'attack';
        one.phase = one.time < ready ? blow * 0.92 * Math.sin((one.time / ready) * Math.PI * 0.5) : Math.min(0.99, blow * 0.92 + (one.time - ready) / acts.attack);
        const t = Math.min(1, one.time / ready), reach = design.long * one.size + FOES.reach;
        root.position.y += 0.04 * Math.abs(Math.sin(one.time * 34)) * t;
        if (t < 1 && n < 16) rings.setMatrixAt(n++, MATRIX.makeScale(reach * (1.55 - 0.55 * t), 1, reach * (1.55 - 0.55 * t)).setPosition(one.at.x, Math.max(one.at.y, terrain.height(one.at.x, one.at.z)) + 0.06, one.at.z));
      } else if (one.mood === 'recover') { mode = 'attack'; one.phase = Math.min(0.99, acts.blow / acts.attack + one.time / acts.attack); if (one.phase >= 0.99) { mode = 'idle'; one.phase = (this.clock / acts.idle) % 1; keep = Math.max(keep, 0.4); } }
      else if (one.mood === 'stagger' || one.mood === 'stunned') {
        mode = 'idle'; one.phase = (this.clock * 2.4) % 1;
        root.rotation.x = -0.5 * Math.exp(-2.2 * one.time) * Math.cos(one.time * 9);
        root.rotation.z = one.mood === 'stunned' ? 0.16 * Math.sin(one.time * 7) : 0;
      } else if (speed > 0.25) { mode = speed > pace.walk * 1.7 ? 'chase' : 'walk'; one.phase = (one.phase + (speed / (design.stride[mode === 'chase' ? 'chase' : 'walk'] * one.size)) * dt) % 1; }
      else one.phase = (one.phase + dt / acts.idle) % 1;
      if (away < 90) one.body.pose({ mode, phase: Math.max(0, one.phase), pace: speed, drift: 0 }, keep);
    }
    rings.count = n;
    if (n) rings.instanceMatrix.needsUpdate = true;
    n = 0;
    for (const { at, age } of this.spilled) if (n < 24) drops.setMatrixAt(n++, MATRIX.makeScale(1, 1 + 0.2 * Math.sin(age * 12), 1).setPosition(at));
    drops.count = n;
    if (n) drops.instanceMatrix.needsUpdate = true;
  }

  private dispose(): void { for (const one of this.all) { this.quarry.remove(one); one.carcass?.dispose(); one.body.root.removeFromParent(); one.body.dispose(); } this.arena.scene.remove(this.rings, this.drops); }
}
const turnOf = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const DROP = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), MATRIX = new THREE.Matrix4(), BUMPER = new THREE.Vector3(4.4, 3.4, 4.4), SAP = new THREE.Color('#b9a24a'), DUST = new THREE.Color('#b08a5a');
/** The falls leave no stain here: only the bodies are wanted. */
const NO_BLOOD = new Proxy({}, { get: () => () => {} }) as Blood;
