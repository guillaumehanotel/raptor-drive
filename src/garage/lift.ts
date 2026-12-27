import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { BAY, carriages, HALL, liftArm, liftPad } from '../architecture/garage-parts';
import type { Mood } from '../architecture/material';
import type { Arena } from '../labs/contract';
import { type Frame, moving } from './frame';

const REST = HALL.floor + 0.2, RISE = 1.62, SPEED = 0.42, REACH = 0.9; // m, m, m/s, s for the arms to come under the sills
const DOWN = new THREE.Vector3(0, 0, 0);

/** Two posts and four arms: takes the vehicle by its sills, wherever it was left in the bay. */
export class Lift {
  readonly group = new THREE.Group();
  /** m, the arms above the floor of the garage. */
  private height = REST;
  private before = REST;
  private arms = 0; // 0 along the posts, 1 under the sills
  private raising = false;
  private held: { height: number; at: THREE.Vector3 } | null = null; // the vehicle, when the pads touched it
  private readonly slides: THREE.Mesh;
  private readonly beams: THREE.InstancedMesh;
  private readonly pads: THREE.InstancedMesh;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();
  private readonly size = new THREE.Vector3(1, 1, 1);
  private readonly spot = new THREE.Vector3();
  private drawn = -1;

  constructor(private readonly arena: Arena, private readonly frame: Frame, mood: Mood, material: THREE.Material) {
    const several = (mesh: THREE.Mesh) => { const all = new THREE.InstancedMesh(mesh.geometry, material, 4); all.castShadow = all.receiveShadow = true; all.frustumCulled = false; return all; };
    this.slides = moving(mood, material, carriages);
    this.beams = several(moving(mood, material, liftArm));
    this.pads = several(moving(mood, material, liftPad));
    this.group.add(this.slides, this.beams, this.pads);
    this.draw(1);
  }
  get up(): boolean { return this.raising; }
  /** m the vehicle is over the floor. */
  get lifted(): number { return this.held ? Math.max(0, this.height - this.held.height) : 0; }
  get still(): boolean { return this.height === (this.raising ? this.top : REST) && this.arms === (this.raising ? 1 : 0); }
  private get top(): number { return (this.held?.height ?? REST) + RISE; }

  /** The vehicle stands between the posts, along the bay, nobody at the wheel. */
  ready(): boolean {
    const { vehicle, hero } = this.arena, r = vehicle.chassis.rotation(), at = this.frame.into(vehicle.chassis.translation(), this.a);
    if (!hero.out || Math.abs(at.x) > 0.6 || Math.abs(at.z - BAY.z) > 0.95 || Math.abs(vehicle.speed) > 0.3) return false;
    const nose = this.b.set(0, 0, 1).applyQuaternion(this.q.set(r.x, r.y, r.z, r.w)).applyQuaternion(this.q.copy(this.frame.turn).invert());
    return Math.abs(nose.z) > 0.96;
  }
  set(up: boolean): boolean {
    if (up && !this.held && !this.ready()) { this.arena.say(this.arena.hero.out ? 'Le véhicule doit être entre les deux colonnes' : 'Descendez d’abord du véhicule'); return false; }
    if (up !== this.raising) this.arena.sound.play('latch', this.frame.out(BAY.post, 1.2, BAY.z, this.spot), 0.7, 8);
    this.raising = up;
    return true;
  }
  private get sill(): number { const { vehicle } = this.arena, box = vehicle.chassis.collider(0), half = (box.shape as RAPIER.Cuboid).halfExtents; return box.translation().y - (half?.y ?? 0.6) - this.frame.at.y; }

  step(dt: number): void {
    this.before = this.height;
    const { vehicle, hero } = this.arena, { chassis } = vehicle;
    if (this.raising && !hero.out) this.raising = false; // he got in: down again
    if (this.raising && this.arms < 1) { this.arms = Math.min(1, this.arms + dt / REACH); return; }
    if (!this.raising && this.height === REST) { this.arms = Math.max(0, this.arms - dt / REACH); return; }
    if (this.raising && !this.held) {
      const sill = this.sill - 0.07;
      if (this.height + SPEED * dt >= sill) { const t = chassis.translation(); this.held = { height: this.height, at: new THREE.Vector3(t.x, t.y, t.z) }; chassis.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true); }
    }
    const goal = this.raising ? (this.held ? this.top : 3) : REST;
    this.height = goal > this.height ? Math.min(goal, this.height + SPEED * dt) : Math.max(goal, this.height - SPEED * dt);
    if (!this.held) return;
    if (this.height > this.held.height) { const { x, y, z } = this.held.at; chassis.setNextKinematicTranslation({ x, y: y + this.height - this.held.height, z }); }
    else this.release();
  }
  private release(): void {
    const { chassis } = this.arena.vehicle;
    this.held = null;
    chassis.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
    chassis.setLinvel(DOWN, true);
    chassis.setAngvel(DOWN, true);
  }

  draw(alpha: number): void {
    const height = this.before + (this.height - this.before) * alpha, moves = this.height !== this.before || (this.arms > 0 && this.arms < 1);
    if (this.height !== this.before) this.arena.sound.loop('garage lift', 'hum', this.frame.out(BAY.post, 1, BAY.z, this.spot), 0.55, 7, this.raising ? 1.25 : 0.9);
    const key = height + this.arms * 10;
    if (key === this.drawn && !moves) return;
    this.drawn = key;
    const { frame, a, b, q, m, size } = this, { vehicle } = this.arena, ease = this.arms * this.arms * (3 - 2 * this.arms), r = vehicle.chassis.rotation(), t = vehicle.chassis.translation(), { min, max } = vehicle.extent;
    frame.out(0, height, BAY.z, this.slides.position);
    this.slides.quaternion.copy(frame.turn);
    for (let k = 0; k < 4; k++) {
      const side = k & 1 ? 1 : -1, end = k & 2 ? 1 : -1;
      // Under the sills, then along the post when nobody needs them.
      frame.into(b.set(side * (Math.min(max.x, 1) - 0.16), 0, end * Math.min(1.15, (max.z - min.z) * 0.23)).applyQuaternion(q.set(r.x, r.y, r.z, r.w)).add(a.set(t.x, t.y, t.z)), b);
      if (Math.sign(b.x) !== side) b.x *= -1; // came in backwards
      if (Math.sign(b.z - BAY.z) !== end) b.z = 2 * BAY.z - b.z;
      b.set(THREE.MathUtils.lerp(side * (BAY.post - 0.24), b.x, ease), height, THREE.MathUtils.lerp(BAY.z + end * 1.25, b.z, ease));
      a.set(side * (BAY.post - 0.24), height, BAY.z + end * 0.2);
      const long = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(b.x - a.x, b.z - a.z);
      q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, yaw + frame.heading);
      this.beams.setMatrixAt(k, m.compose(frame.out(a.x, a.y, a.z, this.spot), q, size.set(1, 1, long)));
      this.pads.setMatrixAt(k, m.compose(frame.out(b.x, b.y, b.z, this.spot), q, size.set(1, 1, 1)));
    }
    this.beams.instanceMatrix.needsUpdate = this.pads.instanceMatrix.needsUpdate = true;
  }
  dispose(): void { if (this.held) this.release(); for (const mesh of [this.slides, this.beams, this.pads]) mesh.geometry.dispose(); this.beams.dispose(); this.pads.dispose(); this.group.removeFromParent(); }
}
