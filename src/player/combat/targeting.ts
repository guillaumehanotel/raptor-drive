import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Props } from '../../props';
import { type Foe, nobody, type Zombies } from '../../zombies';
import { SEEN } from '../character';

/** Whom he shoots, without being told. */
export const SIGHT = {
  range: 40, // m
  cone: 1.05, // rad on each side of where the player looks
  close: { range: 13, cone: 1.95 }, // m, rad: nearer, he sees more of the sides
  around: 5, // m: from there on, behind him too if it means harm
  weight: { centre: 0.35, near: 0.3, menace: 0.2, kept: 0.15 },
  keep: 0.13, // how much better another one must be
  turn: 0.5, // share of `kept` for those who are close to where the gun points already
  every: 0.1, // s between two choices
  rays: 3, // lines of sight tried for each
  heart: 0.6, head: 0.86, // of its height
  flight: 70, // m of a bullet
  things: 25, // m: straight before him, what can be knocked down
} as const;

/** Why one of them was chosen or not, for the test bench. */
export interface Candidate { foe: Foe; score: number; angle: number; distance: number; seen: boolean | null }

export type Struck = 'foe' | 'thing' | 'ground' | 'wall' | 'trunk' | 'nothing';
/** Where a bullet ends. */
export interface Impact {
  kind: Struck;
  readonly point: THREE.Vector3;
  readonly normal: THREE.Vector3;
  distance: number;
  /** The one it hit. */
  foe: number;
  body: RAPIER.RigidBody | null;
  collider: RAPIER.Collider | null;
}

const SOLID = RAPIER.QueryFilterFlags.EXCLUDE_SENSORS;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Chooses the enemy, and follows the bullet. It never sees the lists of the zombies: only what they tell. */
export class Targeting {
  /** The one he aims at, `id` 0 when there is none. */
  readonly foe = nobody();
  /** Where the bullet should go, when there is one. */
  readonly point = new THREE.Vector3();
  /** s since this one was chosen. */
  since = 0;
  candidates: Candidate[] = [];
  count = 0;
  /** Questions asked to the physics since the start, for the measures. */
  rays = 0;

  private wait = 0;
  private aimed: number = SIGHT.heart;
  private readonly found: Foe[] = [];
  private readonly ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
  private readonly line = new THREE.Vector3();
  private readonly at = new THREE.Vector3();
  private readonly spare = nobody();
  readonly impact: Impact = { kind: 'nothing', point: new THREE.Vector3(), normal: new THREE.Vector3(0, 1, 0), distance: 0, foe: 0, body: null, collider: null };

  constructor(private readonly world: RAPIER.World, private readonly zombies: Zombies, private readonly props: Props) {}

  get has(): boolean { return this.foe.id !== 0; }

  drop(): void { this.foe.id = 0; this.count = 0; this.wait = 0; }

  /** Once per step while the gun is out. `eye`: his chest; `view`: where the player looks; `gun`: where it points, rad. */
  step(eye: THREE.Vector3, view: number, gun: number, dt: number): void {
    this.since += dt;
    if (this.has && !this.zombies.find(this.foe.id, eye, this.foe)) { this.foe.id = 0; this.wait = 0; }
    if ((this.wait -= dt) <= 0) this.choose(eye, view, gun);
    if (this.has) this.mark(this.foe, this.aimed);
  }

  /** Now, without waiting: a shot is about to leave. False when nobody can be hit. */
  confirm(eye: THREE.Vector3, view: number, gun: number): boolean {
    if (this.has && this.zombies.find(this.foe.id, eye, this.foe) && this.foe.at.distanceTo(eye) < SIGHT.range + 2 && this.visible(eye, this.foe)) { this.mark(this.foe, this.aimed); return true; }
    this.foe.id = 0;
    this.choose(eye, view, gun);
    if (this.has) this.mark(this.foe, this.aimed);
    return this.has;
  }

  /** The best of those he can hit. The cheap questions first, the lines of sight only for the first few. */
  choose(eye: THREE.Vector3, view: number, gun: number): void {
    this.wait = SIGHT.every;
    const { weight } = SIGHT, seen = this.zombies.around(eye, SIGHT.range, this.found);
    this.count = 0;
    for (let i = 0; i < seen; i++) {
      const foe = this.found[i], dx = foe.at.x - eye.x, dz = foe.at.z - eye.z, distance = Math.hypot(dx, dz), toward = Math.atan2(dx, dz), angle = Math.abs(wrap(toward - view));
      const near = THREE.MathUtils.clamp((SIGHT.range - distance) / (SIGHT.range - SIGHT.close.range), 0, 1), cone = THREE.MathUtils.lerp(SIGHT.cone, SIGHT.close.cone, near ** 3);
      const threat = distance < SIGHT.around && foe.menace > 0.25;
      if (angle > cone && !threat) continue;
      const kept = foe.id === this.foe.id;
      // A shorter way for the gun is a nicer one. And no two of them are quite alike.
      const swing = SIGHT.turn * (1 - Math.abs(wrap(toward - gun)) / Math.PI) + 0.12 * ((foe.id * 0.618) % 1);
      const one = this.candidates[this.count] ??= { foe, score: 0, angle: 0, distance: 0, seen: null };
      one.foe = foe;
      one.angle = angle;
      one.distance = distance;
      one.seen = null;
      one.score = weight.centre * Math.max(0, 1 - angle / SIGHT.cone) + weight.near * (1 - distance / SIGHT.range) + weight.menace * foe.menace + weight.kept * (kept ? 1 : swing) + (kept ? SIGHT.keep : 0);
      this.count++;
    }
    let tried = 0, best: Foe | null = null;
    while (tried < Math.min(SIGHT.rays, this.count)) {
      // Selection of the next best: there are few of them, and most of the time the first one will do.
      let k = tried;
      for (let i = tried + 1; i < this.count; i++) if (this.candidates[i].score > this.candidates[k].score) k = i;
      const one = this.candidates[k];
      this.candidates[k] = this.candidates[tried];
      this.candidates[tried++] = one;
      one.seen = this.visible(eye, one.foe);
      if (one.seen) { best = one.foe; break; }
    }
    if (!best) { this.foe.id = 0; return; }
    if (best.id !== this.foe.id) this.since = 0;
    const { foe } = this;
    foe.id = best.id; foe.at.copy(best.at); foe.tall = best.tall; foe.wide = best.wide; foe.menace = best.menace; foe.hits = best.hits; foe.uruk = best.uruk;
  }

  private mark(foe: Foe, share: number): void { this.point.copy(foe.at).y += foe.tall * share; }

  /** From his chest to its own, or to its head over a crate. */
  private visible(eye: THREE.Vector3, foe: Foe): boolean {
    for (const share of [SIGHT.heart, SIGHT.head]) {
      this.line.copy(foe.at).y += foe.tall * share;
      this.line.sub(eye);
      const length = this.line.length() - foe.wide;
      this.line.normalize();
      if (this.props.trunk(eye, this.line) > length && !this.cast(eye, this.line, length)) { this.aimed = share; return true; }
    }
    return false;
  }

  private cast(from: THREE.Vector3, direction: THREE.Vector3, range: number): RAPIER.RayColliderHit | null {
    this.rays++;
    this.ray.origin = from;
    this.ray.dir = direction;
    return this.world.castRay(this.ray, Math.max(0.01, range), true, SOLID, SEEN);
  }

  /** What a bullet meets first. One thing only: an enemy, or whatever the world put before it. `direction`: length 1. */
  follow(from: THREE.Vector3, direction: THREE.Vector3): Impact {
    const { impact } = this;
    this.rays++;
    this.ray.origin = from;
    this.ray.dir = direction;
    const wall = this.world.castRayAndGetNormal(this.ray, SIGHT.flight, true, SOLID, SEEN), trunk = this.props.trunk(from, direction);
    const stop = Math.min(trunk, wall ? wall.timeOfImpact : SIGHT.flight);
    const flesh = this.zombies.trace(from, direction, stop, this.spare);
    impact.foe = 0;
    impact.body = impact.collider = null;
    if (flesh < stop) {
      impact.kind = 'foe';
      impact.foe = this.spare.id;
      impact.distance = flesh;
      impact.normal.copy(direction).negate();
    } else if (trunk <= stop) {
      impact.kind = 'trunk'; // the trees are not bodies
      impact.distance = trunk;
      impact.normal.copy(direction).negate();
    } else if (wall) {
      const body = wall.collider.parent();
      impact.kind = body ? 'thing' : wall.collider.shapeType() === RAPIER.ShapeType.HeightField ? 'ground' : 'wall';
      impact.distance = wall.timeOfImpact;
      impact.body = body;
      impact.collider = wall.collider;
      impact.normal.copy(wall.normal as THREE.Vector3);
    } else {
      impact.kind = 'nothing';
      impact.distance = SIGHT.flight;
    }
    impact.point.copy(from).addScaledVector(direction, impact.distance);
    return impact;
  }

  private readonly wide = new RAPIER.Ball(0.3);
  /**
   * Nobody to shoot: straight on. `eye` is his chest, `ahead` where it points; `from`, beyond him, and `look` are the middle
   * of the picture. Something that would fall attracts the shot, on one way or the other: it goes to its middle.
   */
  scene(eye: THREE.Vector3, ahead: THREE.Vector3, from: THREE.Vector3, look: THREE.Vector3): THREE.Vector3 {
    this.rays += 2;
    if (this.tempting(eye, ahead, SIGHT.things) || this.tempting(from, look, SIGHT.things)) return this.at;
    return this.at.copy(eye).addScaledVector(ahead, SIGHT.flight);
  }
  /** The first thing on that way would fall: its middle goes to `at`. */
  private tempting(from: THREE.Vector3, direction: THREE.Vector3, range: number): boolean {
    const hit = this.world.castShape(from, STRAIGHT, direction, this.wide, 0, range, true, SOLID, SEEN), body = hit?.collider.parent();
    if (!body || body.mass() > LIGHT || typeof body.userData !== 'string') return false;
    this.at.copy(hit!.collider.translation() as THREE.Vector3);
    return true;
  }
}
/** kg: what a bullet can throw. */
export const LIGHT = 400;
const STRAIGHT = { x: 0, y: 0, z: 0, w: 1 };
