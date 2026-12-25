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
};
const NEAR = 0.15, FEELER = 0.2, FLOOR = 0.28; // m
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
  private readonly look = new THREE.Vector3();
  private height = 0;
  private readonly arm = new THREE.Vector3();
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

  recenter(): void { this.centering = 0.6; }

  /** How far the picture is from him: too close, he hides everything. */
  get reach(): number { return this.distance; }

  update(who: Followed, dt: number): void {
    const { camera, look, arm } = this, { state } = who, ease = (rate: number) => 1 - Math.exp(-rate * dt);
    this.quiet += dt;
    this.follow(who, ease, dt);
    const lens = state === 'gliding' ? VIEW.glide : state === 'ball' ? THREE.MathUtils.lerp(VIEW.fov, VIEW.ball + 6, Math.min(1, who.speed / 18)) : who.sprinting ? VIEW.sprint : state === 'thrown' ? VIEW.sprint : VIEW.fov;
    this.lens += (lens - this.lens) * ease(3.5);

    // The steps and the bumps are his: the picture only follows the height of the ground.
    const gap = who.at.y - this.height;
    this.height = Math.abs(gap) > 4 ? who.at.y : this.height + gap * ease(state === 'walking' || state === 'rooted' ? 11 : 26);
    const far = state === 'gliding' ? 1.35 : state === 'ball' ? 1.1 + Math.min(0.5, who.speed / 40) : state === 'thrown' ? 1.25 : 1;
    look.set(who.at.x, this.height + (state === 'ball' ? 0.75 : VIEW.target), who.at.z);
    const cos = Math.cos(this.pitch), fx = Math.sin(this.yaw) * cos, fy = Math.sin(this.pitch), fz = Math.cos(this.yaw) * cos;
    const wanted = this.wanted * far, side = VIEW.shoulder * (state === 'gliding' ? 0 : 1);
    // From his head to the camera, by the shoulder.
    arm.set(-fx * wanted - Math.cos(this.yaw) * side, -fy * wanted, -fz * wanted + Math.sin(this.yaw) * side);
    const length = arm.length();
    arm.divideScalar(length);
    this.own = who.own;
    const hit = this.world.castShape(look, NO_TURN, arm, this.feeler, 0.02, length, false, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, SEEN, undefined, undefined, this.stops);
    const free = hit ? Math.max(0.35, hit.time_of_impact) : length;
    this.distance = Math.min(length, this.distance);
    this.distance += (free - this.distance) * ease(free < this.distance ? VIEW.closer : VIEW.back);
    // Eased, it could still be behind the wall.
    if (hit) this.distance = Math.min(this.distance, free + 0.25);

    camera.position.copy(look).addScaledVector(arm, this.distance);
    camera.position.y = Math.max(camera.position.y, this.ground(camera.position.x, camera.position.z) + FLOOR);
    camera.rotation.set(this.pitch, this.yaw + Math.PI, 0, 'YXZ');
    camera.near = NEAR;
    camera.fov = this.lens;
    camera.updateProjectionMatrix();
  }

  /** Slowly behind him when nobody looks elsewhere; at once when asked. */
  private follow({ state, heading, speed }: Followed, ease: (rate: number) => number, dt: number): void {
    const behind = VIEW.behind, off = wrap(heading - this.yaw);
    if (this.centering > 0) {
      this.centering -= dt;
      this.yaw = wrap(this.yaw + off * ease(11));
      this.pitch += (VIEW.pitch - this.pitch) * ease(11);
    } else if (this.quiet > (state === 'gliding' ? 0.5 : behind.after) && speed > 1.2 && Math.abs(off) < 2.3) {
      const rate = state === 'gliding' ? behind.glide : state === 'ball' ? behind.ball * Math.min(1, speed / 8) : behind.rate;
      this.yaw = wrap(this.yaw + off * ease(rate));
      const pitch = state === 'gliding' ? VIEW.pitch - 0.12 : VIEW.pitch;
      if (state !== 'walking') this.pitch += (pitch - this.pitch) * ease(0.8);
    }
  }
}
const NO_TURN = { x: 0, y: 0, z: 0, w: 1 };
