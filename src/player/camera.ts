import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { SEEN } from './character';
import type { PlayerState } from './states';

export const VIEW = {
  distance: 4.2, nearest: 2.4, farthest: 8, // m
  target: 1.12, shoulder: 0.34, // m above the feet, m to the right
  pitch: -0.16, lowest: -1.25, highest: 0.75, // rad, up
  fov: 60, sprint: 68, glide: 73, ball: 70, // degrees
  closer: 24, back: 3.6, // 1/s: at once before a wall, slowly away from it
  behind: { after: 1.8, rate: 0.55, glide: 1.7, ball: 1.1 }, // s without looking, then 1/s
  handover: 0.65, // s from one view to the other
  /** The gun in hand: more over his shoulder, or his back would hide it. Standing still, the picture drifts towards the one he shoots at. */
  duel: { shoulder: 1.05, closer: 0.9, ease: 3.2, after: 1.2, off: 0.45, rate: 0.9, most: 0.35 }, // m, share of the distance, 1/s, s without looking, rad, 1/s, rad/s
  kick: { spring: 420, damping: 30, most: 0.02 }, // 1/s², 1/s, rad: a shot shakes the picture, and it comes back where it was
};
const NEAR = 0.15, FEELER = 0.2, FLOOR = 0.28; // m
const ROOM = 1.7; // m: closer than that, he hides everything
const HEAVY = 400; // kg: under that, a thing does not push the camera
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const still = matchMedia('(prefers-reduced-motion: reduce)');

/** Carries the picture from one camera to the next: they both move meanwhile, only the difference fades. */
export class Handover {
  private readonly place = new THREE.Vector3();
  private readonly facing = new THREE.Quaternion();
  private fov = 60;
  private left = 0;
  private time = 1;

  /** From where `camera` is, seen from `anchor`: what the player follows. */
  start(camera: THREE.PerspectiveCamera, anchor: THREE.Vector3, time = VIEW.handover): void {
    this.place.copy(camera.position).sub(anchor);
    this.facing.copy(camera.quaternion);
    this.fov = camera.fov;
    this.left = this.time = still.matches ? 0.01 : time;
  }

  stop(): void { this.left = 0; }

  /** After the camera that takes over has moved. Its own angle of view is left to it. */
  apply(camera: THREE.PerspectiveCamera, anchor: THREE.Vector3, floor: (x: number, z: number) => number, dt: number): void {
    if (this.left <= 0) return;
    this.left -= dt;
    const t = THREE.MathUtils.clamp(1 - this.left / this.time, 0, 1), k = 1 - t * t * t * (t * (6 * t - 15) + 10);
    const { position } = camera;
    position.sub(anchor).lerp(this.place, k).add(anchor);
    position.y = Math.max(position.y, floor(position.x, position.z) + FLOOR);
    camera.quaternion.slerp(this.facing, k);
    const own = camera.fov;
    camera.fov = THREE.MathUtils.lerp(own, this.fov, k);
    camera.updateProjectionMatrix();
    camera.fov = own;
  }
}

export interface Followed {
  state: PlayerState;
  /** The feet, as drawn. */
  at: THREE.Vector3;
  heading: number;
  speed: number;
  sprinting: boolean;
  /** Where he shoots, rad, or null. */
  aimed: number | null;
  /** The gun is out. */
  armed: boolean;
  /** Not to be stopped by it. */
  own: RAPIER.Collider | null;
}

/** Behind Pete's shoulder. The player turns it, the walls bring it closer. */
export class WalkCamera {
  /** Where it looks, rad: as the headings. */
  yaw = 0;
  pitch = VIEW.pitch;
  private wanted = VIEW.distance;
  private distance = VIEW.distance;
  private quiet = 0;
  private centering = 0;
  private lens = VIEW.fov;
  private duel = 0; // 0..1: over his shoulder
  private bump = 0; // rad, up
  private bumping = 0; // rad/s
  private readonly look = new THREE.Vector3();
  private height = 0;
  private readonly arm = new THREE.Vector3();
  private readonly probe = new THREE.Vector3();
  private readonly feeler = new RAPIER.Ball(FEELER);
  private own: RAPIER.Collider | null = null;
  private readonly stops = (other: RAPIER.Collider) => {
    const body = other.parent();
    return other !== this.own && (!body || !body.isDynamic() || body.mass() > HEAVY);
  };

  constructor(private readonly camera: THREE.PerspectiveCamera, private readonly world: RAPIER.World, private readonly ground: (x: number, z: number) => number) {}

  /** `close`: it starts right behind him, from the driver's seat. */
  begin(at: THREE.Vector3, yaw: number, close: boolean): void {
    this.yaw = wrap(yaw);
    this.pitch = VIEW.pitch;
    this.wanted = THREE.MathUtils.clamp(this.wanted, VIEW.nearest, VIEW.farthest);
    this.distance = close ? 1.6 : this.wanted;
    this.quiet = this.centering = 0;
    this.lens = VIEW.fov;
    this.height = at.y;
    this.bump = this.bumping = 0;
  }

  /** A shot, rad: the picture jumps and settles. The aim of the player does not move. */
  kick(force: number): void {
    if (still.matches) return;
    this.bump = Math.min(VIEW.kick.most, this.bump + force);
  }

  /** rad, to the right and down. */
  turn(right: number, down: number): void {
    if (!right && !down) return;
    this.yaw = wrap(this.yaw - right);
    this.pitch = THREE.MathUtils.clamp(this.pitch - down, VIEW.lowest, VIEW.highest);
    this.quiet = 0;
    if (Math.abs(right) > 0.002) this.centering = 0;
  }

  zoom(factor: number): void {
    this.wanted = THREE.MathUtils.clamp(this.wanted * factor, VIEW.nearest, VIEW.farthest);
  }

  /** In a town, his back against a wall, the picture would be all wall: it goes round him to where there is room. */
  nimble = false;

  recenter(): void { this.centering = 0.6; }

  /** How far the picture is from him: too close, he hides everything. */
  get reach(): number { return this.distance; }

  update(who: Followed, dt: number): void {
    const { camera, look, arm } = this, { state } = who, ease = (rate: number) => 1 - Math.exp(-rate * dt);
    this.quiet += dt;
    this.follow(who, ease, dt);
    const lens = state === 'gliding' ? VIEW.glide : state === 'ball' ? THREE.MathUtils.lerp(VIEW.fov, VIEW.ball + 6, Math.min(1, who.speed / 18)) : who.sprinting ? VIEW.sprint : state === 'thrown' || state === 'held' ? VIEW.sprint : VIEW.fov;
    this.lens += (lens - this.lens) * ease(3.5);

    // The steps and the bumps are his: the picture only follows the height of the ground.
    const gap = who.at.y - this.height;
    this.height = Math.abs(gap) > 4 ? who.at.y : this.height + gap * ease(state === 'walking' || state === 'rooted' ? 11 : 26);
    const far = state === 'gliding' ? 1.35 : state === 'ball' ? 1.1 + Math.min(0.5, who.speed / 40) : state === 'thrown' || state === 'held' ? 1.25 : 1;
    look.set(who.at.x, this.height + (state === 'ball' ? 0.75 : VIEW.target), who.at.z);
    const cos = Math.cos(this.pitch), fx = Math.sin(this.yaw) * cos, fy = Math.sin(this.pitch), fz = Math.cos(this.yaw) * cos;
    this.duel += ((who.armed && state === 'walking' ? 1 : 0) - this.duel) * ease(VIEW.duel.ease);
    // On a narrow screen he would leave the picture.
    const beside = Math.max(VIEW.shoulder, VIEW.duel.shoulder * Math.min(1, camera.aspect / 1.4));
    const wanted = this.wanted * far * THREE.MathUtils.lerp(1, VIEW.duel.closer, this.duel), side = state === 'gliding' ? 0 : THREE.MathUtils.lerp(VIEW.shoulder, beside, this.duel);
    // From his head to the camera, by the shoulder.
    arm.set(-fx * wanted - Math.cos(this.yaw) * side, -fy * wanted, -fz * wanted + Math.sin(this.yaw) * side);
    const length = arm.length();
    arm.divideScalar(length);
    this.own = who.own;
    const hit = this.world.castShape(look, NO_TURN, arm, this.feeler, 0.02, length, false, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, SEEN, undefined, undefined, this.stops);
    const free = hit ? Math.max(0.35, hit.time_of_impact) : length;
    if (this.nimble && free < ROOM && this.quiet > 0.35 && who.aimed === null) this.evade(free, wanted, dt);
    this.distance = Math.min(length, this.distance);
    this.distance += (free - this.distance) * ease(free < this.distance ? VIEW.closer : VIEW.back);
    // Eased, it could still be behind the wall.
    if (hit) this.distance = Math.min(this.distance, free + 0.25);

    camera.position.copy(look).addScaledVector(arm, this.distance);
    camera.position.y = Math.max(camera.position.y, this.ground(camera.position.x, camera.position.z) + FLOOR);
    // In small steps: a stiff spring would go wild on a slow screen.
    for (let left = Math.min(dt, 0.1); left > 0 && (this.bump || this.bumping); left -= 1 / 120) {
      const step = Math.min(left, 1 / 120);
      this.bumping += (-VIEW.kick.spring * this.bump - VIEW.kick.damping * this.bumping) * step;
      this.bump += this.bumping * step;
      if (Math.abs(this.bump) < 1e-5 && Math.abs(this.bumping) < 1e-4) this.bump = this.bumping = 0;
    }
    camera.rotation.set(this.pitch + this.bump, this.yaw + Math.PI, 0, 'YXZ');
    camera.near = NEAR;
    camera.fov = this.lens;
    camera.updateProjectionMatrix();
  }

  /** Turns towards the closest side with room behind him, or rises between two walls. The player's own hand always wins. */
  private evade(free: number, wanted: number, dt: number): void {
    const { look, probe } = this, step = 2.2 * dt;
    let best = free + 0.4, turn = 0, tilt = 0;
    for (const [by, down] of ASIDE) {
      const pitch = Math.max(VIEW.lowest, this.pitch - down), cos = Math.cos(pitch), yaw = this.yaw + by;
      probe.set(-Math.sin(yaw) * cos, -Math.sin(pitch), -Math.cos(yaw) * cos);
      const hit = this.world.castShape(look, NO_TURN, probe, this.feeler, 0.02, wanted, false, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, SEEN, undefined, undefined, this.stops), room = hit ? hit.time_of_impact : wanted;
      if (room > best) { best = room; turn = by; tilt = this.pitch - pitch; }
      if (best > ROOM) break;
    }
    this.yaw = wrap(this.yaw + THREE.MathUtils.clamp(turn, -step, step));
    this.pitch -= Math.min(tilt, step);
  }

  /** Slowly behind him when nobody looks elsewhere; at once when asked. */
  private follow({ state, heading, speed, aimed }: Followed, ease: (rate: number) => number, dt: number): void {
    const behind = VIEW.behind, off = wrap(heading - this.yaw);
    if (this.centering > 0) {
      this.centering -= dt;
      this.yaw = wrap(this.yaw + off * ease(11));
      this.pitch += (VIEW.pitch - this.pitch) * ease(11);
    } else if (aimed !== null) {
      const away = wrap(aimed - this.yaw), { duel } = VIEW;
      if (speed < 1 && this.quiet > duel.after && Math.abs(away) > duel.off) this.yaw = wrap(this.yaw + THREE.MathUtils.clamp((away - Math.sign(away) * duel.off) * ease(duel.rate), -duel.most * dt, duel.most * dt));
    } else if (state !== 'held' && this.quiet > (state === 'gliding' ? 0.5 : behind.after) && speed > 1.2 && Math.abs(off) < 2.3) {
      const rate = state === 'gliding' ? behind.glide : state === 'ball' ? behind.ball * Math.min(1, speed / 8) : behind.rate;
      this.yaw = wrap(this.yaw + off * ease(rate));
      const pitch = state === 'gliding' ? VIEW.pitch - 0.12 : VIEW.pitch;
      if (state !== 'walking') this.pitch += (pitch - this.pitch) * ease(0.8);
    }
  }
}
/** rad, to the side and up: what is tried, the smallest change first. */
const ASIDE = [[0.5, 0], [-0.5, 0], [1, 0], [-1, 0], [0, 0.6], [1.6, 0], [-1.6, 0], [0.8, 0.8], [-0.8, 0.8], [2.3, 0.3], [-2.3, 0.3], [Math.PI, 0]] as const;
const NO_TURN = { x: 0, y: 0, z: 0, w: 1 };
