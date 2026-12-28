import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import icon from '@tabler/icons/outline/cactus.svg?raw';
import type { Arena } from '../../labs/contract';
import { SEEN } from '../../player/character';
import { type Belt, type Mark, place, type Tool } from './belt';
export type { Mark } from './belt';

export const QUILLS = {
  reach: 32, // m, of the help to aim
  speed: 34, fall: 5, // m/s, m/s²
  bounces: 4, keep: 0.86, // off tin and iron, share of the speed kept
  every: 0.24, life: 3, // s between two, s in the air
  help: 0.1, // rad: closer to the target than that, it goes to it
  aim: 0.16, // s held before the path is drawn
  push: 9, // kg·m/s, on what can move
};
const POOL = 48, GRAIN = 0.28, DOTS = 44; // m between two dots
const { EXCLUDE_SENSORS } = RAPIER.QueryFilterFlags;

interface Quill { at: THREE.Vector3; way: THREE.Vector3; left: number; bounces: number; body: RAPIER.RigidBody | null; local: THREE.Vector3; turn: THREE.Quaternion; state: 'free' | 'flies' | 'stuck' }

/** His own spines: they bounce off metal and stay in everything else. */
export class Quills implements Tool {
  readonly takes = 'mark';
  readonly icon = icon;
  on = true;
  /** What sends them back. */
  readonly hard = new Set<number>();
  shot = 0;
  /** Asked for each piece of a flight, from a to b: something else took it. */
  bite: ((a: THREE.Vector3, b: THREE.Vector3, way: THREE.Vector3) => boolean) | null = null;
  private readonly all: Quill[] = Array.from({ length: POOL }, () => ({ at: new THREE.Vector3(), way: new THREE.Vector3(), left: 0, bounces: 0, body: null, local: new THREE.Vector3(), turn: new THREE.Quaternion(), state: 'free' as const }));
  private readonly mesh: THREE.InstancedMesh;
  private readonly dots: THREE.InstancedMesh;
  private readonly ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
  private readonly from = new THREE.Vector3();
  private readonly way = new THREE.Vector3();
  private readonly spare = new THREE.Vector3();
  private readonly end = new THREE.Vector3();
  private aiming = -1; // s
  private rest = 0;
  private turnIn = 0;

  constructor(private readonly belt: Belt, private readonly arena: Arena = belt.arena) {
    belt.add(this);
    this.mesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.017, 0.34, 5).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ name: 'Épines', color: '#f4ecc8' }), POOL);
    this.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 6, 5), new THREE.MeshBasicMaterial({ name: 'Trajectoire', color: '#fff3c4', fog: false, toneMapped: false, transparent: true, opacity: 0.85 }), DOTS);
    this.mesh.frustumCulled = this.dots.frustumCulled = false;
    this.mesh.count = this.dots.count = 0;
    arena.scene.add(this.mesh, this.dots);
    arena.add({ step: (dt) => this.step(dt), update: (dt) => this.update(dt), dispose: () => arena.scene.remove(this.mesh, this.dots) });
  }

  get reach(): number { return QUILLS.reach; }
  get busy(): boolean { return this.aiming >= 0; }
  mark(mark: Omit<Mark, 'kind'>): Mark { return this.belt.aim({ kind: 'mark', ...mark } as Mark) as Mark; }

  /** Climbing takes both hands; hanging from a rope leaves him one. */
  private get able(): boolean { const { state, hold } = this.arena.hero; return state !== 'ball' && !(state === 'held' && hold?.pose === 'climb'); }
  fire(): void { if (this.rest <= 0 && this.able) this.aiming = 0; }
  squeeze(held: boolean): void {
    if (this.aiming < 0) return;
    if (!this.able) { this.aiming = -1; return; }
    if (!held) { this.aiming = -1; this.shoot(); }
  }

  /** From his chest, to what the middle of the picture shows, or to the mark next to it. */
  private aim(): void {
    const { arena: { hero, camera, world }, from, way, spare, ray, end } = this, { x, y, z } = hero.character.at;
    camera.getWorldDirection(way);
    const near = this.belt.aimed;
    const close = near?.kind === 'mark' && spare.copy(near.at).sub(camera.position).angleTo(way) < (this.aiming > QUILLS.aim ? QUILLS.help : 9);
    if (close) end.copy(near.at);
    else {
      copy(ray.origin, camera.position); copy(ray.dir, way);
      const ahead = Math.max(0, spare.set(x, y + 1, z).sub(camera.position).dot(way)) + 0.5;
      ray.origin.x += way.x * ahead; ray.origin.y += way.y * ahead; ray.origin.z += way.z * ahead;
      const hit = world.castRay(ray, 60, true, EXCLUDE_SENSORS, SEEN, hero.character.collider);
      end.copy(ray.origin as THREE.Vector3).addScaledVector(way, hit?.timeOfImpact ?? 40);
    }
    from.set(x, y + 0.95, z);
    way.copy(end).sub(from);
    const time = way.length() / QUILLS.speed;
    from.addScaledVector(way, 0.34 / Math.max(0.5, way.length()));
    way.normalize().multiplyScalar(QUILLS.speed);
    if (close) way.y += 0.5 * QUILLS.fall * time;
  }

  private shoot(): void {
    const { arena: { hero, sound }, all } = this;
    this.aim();
    const quill = all.find((one) => one.state === 'free') ?? all.reduce((old, one) => (one.left < old.left ? one : old));
    quill.at.copy(this.from);
    quill.way.copy(this.way);
    Object.assign(quill, { left: QUILLS.life, bounces: 0, body: null, state: 'flies' });
    this.rest = QUILLS.every;
    this.turnIn = 0.3;
    this.shot++;
    if (hero.state === 'walking') hero.walk.heading = Math.atan2(this.way.x, this.way.z);
    sound.play('whoosh', null, 0.3, 24, 2.3);
    sound.play('boing', null, 0.12, 24, 2.2);
  }

  /** One segment. Moves `at` and `way`; what it met, or null. */
  private advance(at: THREE.Vector3, way: THREE.Vector3, dt: number): { collider: RAPIER.Collider; hard: boolean } | null {
    const { ray, arena: { world, hero } } = this;
    way.y -= QUILLS.fall * dt;
    const speed = way.length(), far = speed * dt;
    copy(ray.origin, at);
    ray.dir.x = way.x / speed; ray.dir.y = way.y / speed; ray.dir.z = way.z / speed;
    const hit = world.castRayAndGetNormal(ray, far, true, EXCLUDE_SENSORS, SEEN, hero.character.collider);
    if (!hit) { at.addScaledVector(way, dt); return null; }
    at.addScaledVector(way, Math.max(0, hit.timeOfImpact - 0.01) / speed);
    const hard = this.hard.has(hit.collider.handle), { normal } = hit;
    if (hard) {
      const into = 2 * (way.x * normal.x + way.y * normal.y + way.z * normal.z);
      way.set(way.x - into * normal.x, way.y - into * normal.y, way.z - into * normal.z).multiplyScalar(QUILLS.keep);
      at.x += normal.x * 0.02; at.y += normal.y * 0.02; at.z += normal.z * 0.02;
    }
    return { collider: hit.collider, hard };
  }

  private step(dt: number): void {
    this.rest -= dt;
    if (this.aiming >= 0) this.aiming += dt;
    for (const quill of this.all) {
      if (quill.state === 'free') continue;
      quill.left -= dt;
      if (quill.state === 'stuck') { if (quill.left <= 0) quill.state = 'free'; else if (quill.body) place(quill.body, quill.local, quill.at); continue; }
      const { at, way } = quill;
      this.spare.copy(at);
      const met = this.advance(at, way, dt), mark = this.through(this.spare, at);
      if (!mark && this.bite?.(this.spare, at, way)) { quill.state = 'free'; continue; }
      if (mark) {
        mark.struck(way, quill.bounces);
        if (!mark.keeps) { quill.state = 'free'; continue; }
        this.stick(quill, mark.body ?? null);
      } else if (met?.hard && quill.bounces < QUILLS.bounces) {
        quill.bounces++;
        this.arena.sound.play('gun-metal-1', at, 0.35, 30, 1.6 + 0.2 * quill.bounces);
      } else if (met) {
        const body = met.collider.parent();
        if (body?.isDynamic()) body.applyImpulseAtPoint(this.spare.copy(way).normalize().multiplyScalar(QUILLS.push), at, true);
        this.stick(quill, body);
        this.arena.sound.play('thud', at, 0.2, 22, 2);
      } else if (quill.left <= 0) quill.state = 'free';
    }
  }

  /** The first mark this segment goes through. */
  private through(a: THREE.Vector3, b: THREE.Vector3): Mark | null {
    const { way, end } = this;
    way.copy(b).sub(a);
    const long = way.lengthSq();
    for (const one of this.belt.targets) {
      if (one.kind !== 'mark' || (one.ready && !one.ready())) continue;
      const t = long ? THREE.MathUtils.clamp(end.copy(one.at).sub(a).dot(way) / long, 0, 1) : 0;
      if (end.copy(a).addScaledVector(way, t).distanceTo(one.at) < (one as Mark).radius) return one as Mark;
    }
    return null;
  }

  private stick(quill: Quill, body: RAPIER.RigidBody | null): void {
    quill.state = 'stuck';
    quill.left = 14;
    quill.turn.setFromUnitVectors(FORTH, this.spare.copy(quill.way).normalize());
    quill.body = body && !body.isFixed() ? body : null;
    if (!quill.body) return;
    const t = quill.body.translation(), r = quill.body.rotation(), back = TURN.set(r.x, r.y, r.z, r.w).invert();
    quill.local.copy(quill.at).sub(t as THREE.Vector3).applyQuaternion(back);
    quill.turn.premultiply(back);
  }

  private update(dt: number): void {
    const { mesh, dots, all, arena: { hero } } = this;
    let count = 0;
    for (const { state, at, way, body, turn, left } of all) {
      if (state === 'free') continue;
      if (state === 'flies') TURN.setFromUnitVectors(FORTH, this.spare.copy(way).normalize());
      else if (body) { const r = body.rotation(); TURN.set(r.x, r.y, r.z, r.w).multiply(turn); } else TURN.copy(turn);
      mesh.setMatrixAt(count++, MATRIX.compose(at, TURN, SIZE.setScalar(state === 'stuck' ? Math.min(1, left * 2) : 1)));
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = count > 0;
    // Where it would go, bounces included.
    dots.count = 0;
    const shows = this.aiming > QUILLS.aim, { guard } = hero.animator;
    if (shows || (this.turnIn -= dt) > 0) guard.push = Math.max(guard.push ?? 0, 0.55);
    if (!shows) return;
    this.aim();
    if (hero.state === 'walking') hero.walk.heading = Math.atan2(this.way.x, this.way.z);
    const { from, way } = this, tick = GRAIN / QUILLS.speed;
    let bounces = 0, n = 0, sure = false;
    for (let i = 0; i < 4 * DOTS && n < DOTS; i++) {
      const before = BEFORE.copy(from), met = this.advance(from, way, tick);
      KEPT.copy(way);
      if (this.through(before, from)) { sure = true; break; }
      way.copy(KEPT); // `through` borrows it
      if (met && (!met.hard || ++bounces > QUILLS.bounces)) break;
      if (i % 3 === 2) dots.setMatrixAt(n++, MATRIX.compose(from, TURN.identity(), SIZE.setScalar(1.3 - 0.8 * (n / DOTS))));
    }
    dots.count = n;
    (dots.material as THREE.MeshBasicMaterial).color.set(sure ? '#7dff6a' : '#fff3c4'); // it will strike something
    dots.instanceMatrix.needsUpdate = true;
  }
}
const BEFORE = new THREE.Vector3(), KEPT = new THREE.Vector3();
const FORTH = new THREE.Vector3(0, 0, 1), TURN = new THREE.Quaternion(), MATRIX = new THREE.Matrix4(), SIZE = new THREE.Vector3();
const copy = (to: { x: number; y: number; z: number }, from: { x: number; y: number; z: number }) => { to.x = from.x; to.y = from.y; to.z = from.z; };
