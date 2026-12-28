import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { Builder } from '../../architecture/mesh';
import { barrel, PAINT, tyre } from '../../architecture/parts';
import type { Arena } from '../../labs/contract';
import type { Health } from '../health';
import type { Belt, Mark } from '../tools/belt';
import type { Carry, Load } from '../tools/carry';
import type { Hitch, Winch } from '../tools/winch';
import { geometryOf, openAir, skinOf } from './skin';

/** What lies about: each kind is one drawing for the whole place. */
export type ThingKind = 'crate' | 'chest' | 'jar' | 'barrel' | 'powder' | 'tyre';
interface Make {
  /** After « Prendre » and « Attacher ». */
  the: string;
  to: string;
  mass: number;
  half: [number, number, number];
  round?: 'barrel' | 'tyre';
  bounce?: number;
  friction?: number;
  /** m/s of a shock that breaks it. */
  breaks?: number;
  draw(b: Builder): void;
}
export const THINGS: Record<ThingKind, Make> = {
  crate: { the: 'la caisse', to: 'à la caisse', mass: 17, half: [0.34, 0.27, 0.34], draw: (b) => boxed(b, 0.68, 0.54, PAINT.wood) },
  chest: { the: 'le coffre', to: 'au coffre', mass: 150, half: [0.6, 0.5, 0.6], friction: 0.45, draw: (b) => boxed(b, 1.2, 1, PAINT.plank, PAINT.turquoise) },
  jar: { the: 'la jarre', to: 'à la jarre', mass: 9, half: [0.25, 0.32, 0.25], round: 'barrel', breaks: 6.5, draw: jar },
  barrel: { the: 'le tonneau', to: 'au tonneau', mass: 34, half: [0.32, 0.45, 0.32], round: 'barrel', friction: 0.55, draw: (b) => barrel(b, PAINT.blue) },
  powder: { the: 'la poudre', to: 'à la poudre', mass: 28, half: [0.32, 0.45, 0.32], round: 'barrel', friction: 0.55, breaks: 12, draw: powder },
  tyre: { the: 'le pneu', to: 'au pneu', mass: 13, half: [0.42, 0.13, 0.42], round: 'tyre', bounce: 0.72, friction: 0.95, draw: (b) => tyre(b, 0.42) },
};
const MOST = 32; // of a kind
export const BLAST = { reach: 5.2, push: 11, hurts: 1, delay: 0.16, chain: 0.12 }; // m, m/s, compartments, s from the shot to the fire, s more to the next barrel
const HIT = { speed: 4, foe: 5.5, sound: 1.6, water: 1.6, spill: 6 }; // m/s for a switch, for a creature, for a noise; compartments a jar gives, s they last

export interface Thing extends Load {
  readonly kind: ThingKind;
  readonly name: string;
  readonly hitch: Hitch;
  gone: boolean;
  readonly home: { at: THREE.Vector3; yaw: number };
  /** Told once when it breaks, or goes off. */
  onBreak?(at: THREE.Vector3): void;
  mark: Mark | null;
  readonly before: THREE.Vector3;
  readonly was: THREE.Quaternion;
  readonly last: THREE.Vector3; // its speed before the step
  thrown: number; // s since his arms, or a rope, let it go
  fuse: number;
  quiet: number;
}
/** What a flying crate, a load that falls or a blast does to the creatures. The module of the creatures fills it. */
export interface Struck { (at: THREE.Vector3, radius: number, way: THREE.Vector3, power: number): number }

/** Crates, jars, barrels, tyres: pushed, carried, thrown, tied to the winch, stood upon; they ring switches, knock creatures down, and one kind blows up. */
export class Things {
  readonly all: Thing[] = [];
  /** How many creatures were struck in that ball. */
  strike: Struck = () => 0;
  /** What else a blast reaches: rubble, a door. */
  onBlast: (at: THREE.Vector3, reach: number) => void = () => {};
  blasts = 0;
  private readonly meshes = new Map<ThingKind, THREE.InstancedMesh>();
  private readonly pools: { at: THREE.Vector3; left: number; mesh: THREE.Mesh }[] = [];
  private readonly flash: THREE.PointLight;
  private shine = 0;
  private readonly spare = new THREE.Vector3();
  private readonly way = new THREE.Vector3();
  private readonly shardMesh: THREE.InstancedMesh;
  private readonly shards: { at: THREE.Vector3; way: THREE.Vector3; turn: THREE.Quaternion; spin: THREE.Vector3; left: number; size: number }[] = [];

  constructor(private readonly arena: Arena, private readonly tools: { belt: Belt; carry: Carry; winch: Winch; health: Health }) {
    this.flash = new THREE.PointLight('#ffb45a', 0, 26, 1.6);
    this.shardMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.035, 0.07), new THREE.MeshLambertMaterial({ name: 'Éclats' }), 72);
    this.shardMesh.frustumCulled = false;
    this.shardMesh.count = 0;
    arena.scene.add(this.flash, this.shardMesh);
    const before = tools.carry.onThrow;
    tools.carry.onThrow = (load) => { before(load); const one = this.all.find((thing) => thing === load); if (one) one.thrown = 0; };
    arena.add({ step: (dt) => this.step(dt), after: (dt) => this.after(dt), update: (dt, alpha) => this.update(dt, alpha) });
  }

  /** One more thing, standing on `at`. */
  add(kind: ThingKind, at: THREE.Vector3, yaw = 0, set: { name?: string; to?: string; onBreak?(at: THREE.Vector3): void } = {}): Thing {
    const { arena: { world }, tools: { belt, carry, winch } } = this, make = THINGS[kind], [x, y, z] = make.half;
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(at.x, at.y + y + 0.01, at.z).setRotation(TURN.setFromAxisAngle(UP, yaw)).setAngularDamping(make.round ? 0.7 : 0.4).setCcdEnabled(true));
    body.userData = make.round === 'tyre' ? 'tire' : make.round ? 'metal' : 'wood';
    const shape = !make.round ? RAPIER.ColliderDesc.roundCuboid(x - 0.02, y - 0.02, z - 0.02, 0.02) : RAPIER.ColliderDesc.cylinder(y, x);
    const collider = world.createCollider(shape.setMass(make.mass).setFriction(make.friction ?? 0.75).setRestitution(make.bounce ?? 0.08).setRestitutionCombineRule(make.bounce ? RAPIER.CoefficientCombineRule.Max : RAPIER.CoefficientCombineRule.Average), body);
    const hitch: Hitch = { kind: 'loose', at: new THREE.Vector3(), body, local: new THREE.Vector3(0, make.mass > 60 ? 0 : 0.1, 0), collider, name: set.to ?? make.to, ready: () => !thing.gone && !thing.held };
    const thing: Thing = {
      kind, body, half: new THREE.Vector3(...make.half), name: set.name ?? make.the, hitch, gone: false, home: { at: at.clone(), yaw }, onBreak: set.onBreak, mark: null,
      before: at.clone(), was: new THREE.Quaternion(), last: new THREE.Vector3(), thrown: 9, fuse: -1, quiet: 0.6,
    };
    this.all.push(thing);
    if (make.mass <= 40) carry.add(thing);
    winch.hitch(hitch);
    if (kind === 'powder') thing.mark = belt.aim({ kind: 'mark', at: new THREE.Vector3().copy(at).setY(at.y + y), body, local: new THREE.Vector3(), radius: 0.42, collider, ready: () => !thing.gone && !thing.held, struck: () => this.light(thing) } as Mark) as Mark;
    this.meshOf(kind);
    return thing;
  }

  private meshOf(kind: ThingKind): THREE.InstancedMesh {
    let mesh = this.meshes.get(kind);
    if (!mesh) {
      const b = new Builder(false, 0.3).reseed(kind.length * 7);
      b.at([0, -THINGS[kind].half[1], 0], 0, () => THINGS[kind].draw(b));
      mesh = new THREE.InstancedMesh(geometryOf(b), skinOf(openAir()), MOST);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.count = 0;
      mesh.frustumCulled = false; // few, small, and all over the place
      this.meshes.set(kind, mesh);
      this.arena.scene.add(mesh);
    }
    return mesh;
  }

  /** Back where it was, whole. */
  reset(thing: Thing): void {
    if (this.tools.carry.load === thing) this.tools.carry.release(false);
    thing.gone = false;
    thing.fuse = -1;
    thing.quiet = 0.6;
    thing.body.setEnabled(true);
    thing.body.setTranslation({ x: thing.home.at.x, y: thing.home.at.y + thing.half.y + 0.01, z: thing.home.at.z }, true);
    thing.body.setRotation(TURN.setFromAxisAngle(UP, thing.home.yaw), true);
    thing.body.setLinvel(NIL, true);
    thing.body.setAngvel(NIL, true);
    thing.before.copy(thing.body.translation() as THREE.Vector3);
  }
  resetAll(): void { for (const one of this.all) this.reset(one); }

  /** The powder catches fire. */
  light(thing: Thing, delay = BLAST.delay): void { if (thing.fuse < 0 && !thing.gone) { thing.fuse = delay; this.arena.sound.play('sparks', thing.body.translation(), 0.5, 26, 1.3); } }

  private remove(thing: Thing): void {
    if (this.tools.carry.load === thing) this.tools.carry.release(false);
    thing.gone = true;
    thing.body.setEnabled(false);
  }

  /** Fire, dust, and everything around thrown away from it. */
  blast(at: THREE.Vector3, reach = BLAST.reach, own: Thing | null = null): void {
    const { arena: { hero, world, sound, spray, daylight, vehicle }, tools: { health, belt }, spare, way } = this;
    this.blasts++;
    sound.play('blast', at, 0.95, 90, 1.25);
    sound.play('bang', at, 0.8, 60, 0.6);
    this.flash.position.copy(at).y += 1;
    this.shine = 1;
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 2 + 4 * Math.random(); spray.emit(spare.set(at.x, at.y + 0.3, at.z), way.set(Math.sin(a) * r, 2 + 5 * Math.random(), Math.cos(a) * r), 2, 1.6, (i % 3 ? SMOKE : FIRE).clone().multiply(i % 3 ? daylight.tint : ONE)); }
    this.shatter(at, 16, i => (i % 2 ? WOOD : RED), 9);
    const push = (body: RAPIER.RigidBody, most: number) => {
      const t = body.translation();
      way.set(t.x - at.x, t.y - at.y + 0.7, t.z - at.z);
      const far = way.length();
      if (far < reach && body.isDynamic()) body.applyImpulse(way.multiplyScalar((Math.min(body.mass(), most) * BLAST.push * (1 - 0.7 * far / reach)) / far), true);
    };
    world.forEachRigidBody((body) => { if (body.isEnabled() && body !== vehicle.chassis) push(body, 260); });
    push(vehicle.chassis, 500);
    for (const one of this.all) if (one !== own && !one.gone && one.mark && spare.copy(one.body.translation() as THREE.Vector3).distanceTo(at) < reach) this.light(one, BLAST.delay + BLAST.chain * Math.random());
    for (const target of [...belt.targets]) if (target.kind === 'mark' && target !== own?.mark && !this.all.some((one) => one.mark === target) && (!target.ready || target.ready()) && target.at.distanceTo(at) < 0.6 * reach) (target as Mark).struck(way.copy(target.at).sub(at).normalize(), 0);
    this.strike(at, reach, way.set(0, 1, 0), 3);
    if (hero.out) {
      const away = hero.position.distanceTo(at);
      if (away < reach * 0.62) health.hurt(BLAST.hurts, at, 'blast');
      else if (away < reach) { way.copy(hero.position).sub(at).setY(0).normalize().multiplyScalar(5 * (1.3 - away / reach)); hero.shove(way.x, 3, way.z); }
      hero.jolt = Math.max(hero.jolt, Math.min(1, 5 / Math.max(1, away)));
    }
    this.onBlast(at, reach);
  }

  /** Pieces that fly, `count` of them. */
  shatter(at: THREE.Vector3, count: number, color: (i: number) => THREE.Color, speed = 5): void {
    for (let i = 0; i < count; i++) {
      if (this.shards.length >= 72) this.shards.shift();
      this.shards.push({ at: at.clone(), way: new THREE.Vector3((Math.random() - 0.5) * speed, (0.35 + 0.65 * Math.random()) * speed * 0.8, (Math.random() - 0.5) * speed), turn: new THREE.Quaternion().random(), spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(18), left: 2.2 + Math.random(), size: 0.7 + 1.3 * Math.random() });
      this.shardMesh.setColorAt(this.shards.length - 1, color(i));
    }
    if (this.shardMesh.instanceColor) this.shardMesh.instanceColor.needsUpdate = true;
  }

  private break(thing: Thing): void {
    const at = new THREE.Vector3().copy(thing.body.translation() as THREE.Vector3), { sound, scene, terrain, world } = this.arena;
    this.remove(thing);
    if (thing.kind === 'powder') this.blast(at, BLAST.reach, thing);
    else {
      sound.play('crack', at, 0.6, 30, 1.7);
      sound.play('puddle-2', at, 0.6, 26, 1);
      this.shatter(at, 11, () => CLAY, 4.5);
      // What was in it: it lies there for a moment, and Pete drinks it standing in it.
      const hit = world.castRay(new RAPIER.Ray(at, { x: 0, y: -1, z: 0 }), 6, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS | RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC, 0x00010003), y = hit ? at.y - hit.timeOfImpact : terrain.height(at.x, at.z);
      const mesh = new THREE.Mesh(PUDDLE, WET);
      mesh.position.set(at.x, y + 0.025, at.z);
      scene.add(mesh);
      this.pools.push({ at: mesh.position, left: HIT.spill, mesh });
    }
    thing.onBreak?.(at);
  }

  private step(dt: number): void {
    const { tools: { health, winch }, arena: { hero } } = this;
    for (const one of this.all) {
      if (one.gone) continue;
      const { body } = one;
      if (one.fuse >= 0 && (one.fuse -= dt) < 0) { this.break(one); continue; }
      one.last.copy(body.linvel() as THREE.Vector3);
      if (winch.holding && (winch.holding.a.hitch === one.hitch || winch.holding.b.hitch === one.hitch)) one.thrown = 0; // what he pulls to him strikes on its way
      one.thrown += dt;
      one.quiet -= dt;
    }
    for (let i = this.pools.length - 1; i >= 0; i--) {
      const pool = this.pools[i];
      if ((pool.left -= dt) <= 0) { this.arena.scene.remove(pool.mesh); this.pools.splice(i, 1); continue; }
      if (hero.afoot && hero.position.distanceTo(pool.at) < 1.15) health.drink((HIT.water / 2) * dt);
    }
  }

  private after(dt: number): void {
    const { spare, way, tools: { belt }, arena: { sound, terrain } } = this;
    for (const one of this.all) {
      if (one.gone) continue;
      const { body, last } = one, t = body.translation(), v = body.linvel(), r = body.rotation();
      one.before.copy(this.nowOf(one)); one.was.copy(NOW_TURN);
      this.keep(one, t, r);
      if (one.held || body.isSleeping()) continue;
      const shock = Math.hypot(v.x - last.x, v.y - last.y + 14 * dt, v.z - last.z), speed = last.length();
      const { breaks } = THINGS[one.kind];
      if (breaks && shock > breaks && one.quiet <= 0) { if (one.kind === 'powder') this.light(one, 0.02); else { this.break(one); continue; } }
      else if (shock > HIT.sound && one.quiet <= 0) { one.quiet = 0.12; sound.play(THINGS[one.kind].round === 'barrel' ? 'gun-metal-1' : THINGS[one.kind].bounce ? 'boing' : 'thud', t, Math.min(0.5, 0.06 * shock), 26, THINGS[one.kind].round === 'barrel' ? 0.55 : 1); }
      // Thrown or falling, it works whatever it meets.
      if (one.thrown < 3 || speed > 7) {
        const reach = Math.max(one.half.x, one.half.y);
        spare.copy(t as THREE.Vector3);
        if (speed > HIT.speed) for (const target of belt.targets) if (target.kind === 'mark' && target !== one.mark && (target as Mark).by !== 'spine' && (!target.ready || target.ready()) && target.at.distanceTo(spare) < (target as Mark).radius + reach + 0.12) { (target as Mark).struck(way.copy(last).normalize(), 0); one.thrown = 9; break; }
        if (speed > HIT.foe && this.strike(spare, reach + 0.25, way.copy(last).normalize(), Math.max(1, Math.round(THINGS[one.kind].mass / 40))) && breaks) { if (one.kind === 'powder') this.light(one, 0.02); else this.break(one); }
      }
      if (t.y < terrain.height(t.x, t.z) - 6) this.reset(one);
    }
  }
  private readonly kept = new Map<Thing, { at: THREE.Vector3; turn: THREE.Quaternion }>();
  private nowOf(one: Thing): THREE.Vector3 { const now = this.kept.get(one); if (now) { NOW_TURN.copy(now.turn); return now.at; } const r = one.body.rotation(); NOW_TURN.set(r.x, r.y, r.z, r.w); return one.body.translation() as THREE.Vector3; }
  private keep(one: Thing, t: { x: number; y: number; z: number }, r: { x: number; y: number; z: number; w: number }): void {
    let now = this.kept.get(one);
    if (!now) this.kept.set(one, (now = { at: new THREE.Vector3(), turn: new THREE.Quaternion() }));
    now.at.set(t.x, t.y, t.z); now.turn.set(r.x, r.y, r.z, r.w);
  }

  private update(dt: number, alpha: number): void {
    for (const mesh of this.meshes.values()) mesh.count = 0;
    for (const one of this.all) {
      const mesh = this.meshes.get(one.kind)!, now = this.kept.get(one);
      if (one.gone || !now || mesh.count >= MOST) continue;
      const lit = one.fuse >= 0 ? 1 + 0.12 * Math.sin(one.fuse * 90) : 1;
      mesh.setMatrixAt(mesh.count++, MATRIX.compose(AT.lerpVectors(one.before, now.at, alpha), TURN.slerpQuaternions(one.was, now.turn, alpha), SIZE.setScalar(lit)));
    }
    for (const mesh of this.meshes.values()) mesh.instanceMatrix.needsUpdate = mesh.count > 0;
    this.shine = Math.max(0, this.shine - 4.5 * dt);
    this.flash.intensity = 420 * this.shine ** 2;
    for (const pool of this.pools) pool.mesh.scale.setScalar(Math.min(1, pool.left, 4 * (HIT.spill - pool.left)));
    const { shards, shardMesh, arena: { terrain } } = this;
    let n = 0;
    for (let i = shards.length - 1; i >= 0; i--) if ((shards[i].left -= dt) <= 0) shards.splice(i, 1);
    for (const one of shards) {
      const ground = terrain.height(one.at.x, one.at.z) + 0.03;
      if (one.at.y > ground || one.way.y > 0) { one.way.y -= 14 * dt; one.at.addScaledVector(one.way, dt); one.turn.multiply(TURN.setFromEuler(EULER.set(one.spin.x * dt, one.spin.y * dt, one.spin.z * dt))); if (one.at.y < ground) { one.at.y = ground; one.way.multiplyScalar(0.4).y *= -0.6; one.spin.multiplyScalar(0.5); } }
      shardMesh.setMatrixAt(n++, MATRIX.compose(one.at, one.turn, SIZE.setScalar(one.size * Math.min(1, one.left * 2))));
    }
    shardMesh.count = n;
    if (n) shardMesh.instanceMatrix.needsUpdate = true;
  }
}

const UP = new THREE.Vector3(0, 1, 0), TURN = new THREE.Quaternion(), NOW_TURN = new THREE.Quaternion(), MATRIX = new THREE.Matrix4(), AT = new THREE.Vector3(), SIZE = new THREE.Vector3(), EULER = new THREE.Euler(), NIL = { x: 0, y: 0, z: 0 };
const SMOKE = new THREE.Color('#5b4a3e'), FIRE = new THREE.Color('#ff9a3c'), ONE = new THREE.Color(1, 1, 1), WOOD = new THREE.Color('#8a5c36'), RED = new THREE.Color('#a5351f'), CLAY = new THREE.Color('#3c62ae');
const PUDDLE = new THREE.CircleGeometry(1, 26).rotateX(-Math.PI / 2), WET = new THREE.MeshStandardMaterial({ name: 'Flaque', color: '#2f97ad', roughness: 0.06, transparent: true, opacity: 0.8, depthWrite: false });
{ const p = PUDDLE.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), r = 0.82 + 0.13 * Math.sin(3 * a + 1) + 0.07 * Math.sin(7 * a); p.setXYZ(i, Math.cos(a) * r, 0, Math.sin(a) * r); } }

/** Planks in a frame, with irons at the corners. */
function boxed(b: Builder, w: number, h: number, tint: number, iron: number = PAINT.iron): void {
  if (w < 1) crateLike(b, w, h, tint);
  else { crateLike(b, w, h, tint); for (const x of [-1, 1]) for (const z of [-1, 1]) b.at([x * (w / 2 - 0.03), 0, z * (w / 2 - 0.03)], 0, () => b.box(0.12, h + 0.02, 0.12, { color: iron, kind: 'metal', bevel: 0.02, ghost: true })); for (const s of [-1, 1]) b.at([0, h * 0.55, s * (w / 2 + 0.03)], 0, () => b.at([0, 0, 0], 0, () => b.lathe([[0.1, -0.02], [0.13, 0], [0.1, 0.02], [0.07, 0], [0.1, -0.02]], 14, { color: PAINT.gold, kind: 'metal', ghost: true }), Math.PI / 2)); }
}
function crateLike(b: Builder, w: number, h: number, tint: number): void {
  const planks = Math.max(3, Math.round(h / 0.17)), tall = h / planks;
  b.at([0, 0.03, 0], 0, () => b.box(w * 0.9, h - 0.06, w * 0.9, { color: PAINT.plank, kind: 'wood', bevel: 0 }));
  for (let side = 0; side < 4; side++) b.at([0, 0, 0], (side * Math.PI) / 2, () => {
    for (let k = 0; k < planks; k++) b.at([b.between(-0.006, 0.006), tall * k + 0.004, w / 2 - 0.045], b.between(-0.012, 0.012), () => b.box(w * 0.98, tall - 0.012, 0.035, { color: tint, kind: 'wood', bevel: 0.009, wear: b.between(-0.1, 0.25), ghost: true }));
    for (const s of [-1, 1]) b.at([s * (w / 2 - 0.045), 0, w / 2 - 0.012], 0, () => b.box(0.085, h, 0.03, { color: PAINT.wood, kind: 'wood', bevel: 0.01, ghost: true }));
  });
  for (let k = 0; k < 4; k++) b.at([(k - 1.5) * (w / 4.05), h - 0.03, 0], 0, () => b.box(w / 4.3, 0.03, w * 0.96, { color: tint, kind: 'wood', bevel: 0.009, wear: b.between(-0.1, 0.25), ghost: true }));
}
/** The blue jar of the towns, with its pale fan. */
function jar(b: Builder): void {
  b.lathe([[0, 0], [0.13, 0], [0.15, 0.02], [0.2, 0.12], [0.245, 0.27], [0.235, 0.4], [0.16, 0.5], [0.125, 0.53], [0.125, 0.57], [0.155, 0.6], [0.155, 0.63], [0.1, 0.64], [0, 0.62]], 20, { color: 0x3d63b0, kind: 'terracotta', wear: 0 });
  for (let k = 0; k < 3; k++) b.at([0, 0.2, 0], (k * Math.PI * 2) / 3, () => b.at([0, 0, 0.236], 0, () => { for (let leaf = -2; leaf <= 2; leaf++) b.at([0, 0, 0], 0, () => b.slab([[-0.012, 0.03], [0.012, 0.03], [0.022, 0.09], [0, 0.145], [-0.022, 0.09]], 0.012, { color: PAINT.chalk, kind: 'plain', bevel: 0.004, ghost: true, front: true }), 0, -leaf * 0.5); }));
}
/** Red, banded in yellow, with its wick: nobody has to be told. */
function powder(b: Builder): void {
  b.lathe([[0, 0], [0.26, 0], [0.3, 0.12], [0.32, 0.3], [0.325, 0.45], [0.32, 0.6], [0.3, 0.78], [0.26, 0.9], [0.23, 0.9], [0.23, 0.87], [0, 0.87]], 18, { color: PAINT.red, kind: 'wood', wear: 0 });
  for (const y of [0.13, 0.7]) b.lathe([[0.313, y], [0.334, y + 0.01], [0.334, y + 0.07], [0.313, y + 0.08]], 18, { color: PAINT.iron, kind: 'metal', ghost: true });
  for (let k = 0; k < 9; k++) b.at([0, 0.45, 0], (k / 9) * Math.PI * 2, () => b.at([0, 0, 0.312], 0, () => b.slab([[-0.1, -0.09], [0.0, 0.03], [0.1, -0.09], [0.1, -0.02], [0, 0.1], [-0.1, -0.02]], 0.014, { color: PAINT.gold, kind: 'plain', bevel: 0.003, ghost: true, front: true })));
  b.tube([[0, 0.87, 0], [0.02, 0.98, 0.01], [0.07, 1.04, 0.02]], 0.018, 6, { color: PAINT.chalk, kind: 'plain', ghost: true });
}
