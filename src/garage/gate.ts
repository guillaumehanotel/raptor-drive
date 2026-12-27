import type RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { GATE, gatePanel } from '../architecture/garage-parts';
import type { Mood } from '../architecture/material';
import type { Arena } from '../labs/contract';
import { type Frame, mover, moving } from './frame';

const PANEL = (GATE.h + 0.1) / GATE.panels, BEND = 0.5, STRAIGHT = 3.3, ARC = (BEND * Math.PI) / 2; // m
export const TRAVEL = 3.62, RAIL = TRAVEL + PANEL * GATE.panels + 0.12;
const SPEED = 1.5, EASE = 2.6; // m/s, m/s²
/** Along the rail, from the ground: straight up, a bend, then under the ceiling. `lean`: rad. */
export function railAt(s: number): { y: number; z: number; lean: number } {
  if (s <= STRAIGHT) return { y: s, z: GATE.z, lean: 0 };
  const lean = Math.min(1, (s - STRAIGHT) / ARC) * (Math.PI / 2), over = Math.max(0, s - STRAIGHT - ARC);
  return { y: STRAIGHT + Math.sin(lean) * BEND, z: GATE.z - (1 - Math.cos(lean)) * BEND - over, lean };
}

/** The big door: boards which follow one another on the rail. It never closes on anybody. */
export class Gate {
  readonly group = new THREE.Group();
  /** m along the rail: 0 = closed, TRAVEL = open. */
  height: number;
  private speed = 0;
  private wanted: boolean;
  private readonly boards: { mesh: THREE.Mesh; body: RAPIER.RigidBody; before: number }[];
  readonly spot = new THREE.Vector3();
  readonly pose = new THREE.Quaternion();
  private readonly lean = new THREE.Quaternion();
  private readonly near = new THREE.Vector3();
  private static readonly SIDE = new THREE.Vector3(1, 0, 0);

  constructor(private readonly arena: Arena, private readonly frame: Frame, mood: Mood, material: THREE.Material, open: boolean) {
    this.wanted = open;
    this.height = open ? TRAVEL : 0;
    this.boards = Array.from({ length: GATE.panels }, (_, k) => ({ mesh: moving(mood, material, (b) => gatePanel(b, k)), body: mover(arena.world, [GATE.w / 2 + 0.15, PANEL / 2, 0.045]), before: this.height }));
    this.group.add(...this.boards.map(({ mesh }) => mesh));
    this.boards.forEach(({ body }, k) => { const { spot, pose } = this.at(k, this.height); body.setTranslation(spot, true); body.setRotation(pose, true); });
    this.draw(1);
  }
  get open(): boolean { return this.wanted; }
  /** 0..1 */
  get share(): number { return this.height / TRAVEL; }
  set(open: boolean): boolean {
    if (!open && this.blocked()) { this.arena.say('Quelque chose gêne la porte'); return false; }
    if (open !== this.wanted) this.arena.sound.play('latch', this.frame.out(0, 2, GATE.z, this.near), 0.7, 9, 0.8);
    this.wanted = open;
    return true;
  }

  private at(k: number, height: number): { spot: THREE.Vector3; pose: THREE.Quaternion } {
    const { y, z, lean } = railAt((k + 0.5) * PANEL + height);
    this.frame.out(0, y, z, this.spot);
    this.pose.copy(this.frame.turn).multiply(this.lean.setFromAxisAngle(Gate.SIDE, -lean));
    return this;
  }
  /** Somebody, or the vehicle, stands under it. */
  private blocked(): boolean {
    const { hero, vehicle } = this.arena, { near, frame } = this;
    if (hero.out && frame.into(hero.position, near) && Math.abs(near.x) < GATE.w / 2 + 0.4 && Math.abs(near.z - GATE.z) < 0.75 && near.y < 4) return true;
    const { min, max } = vehicle.extent, t = vehicle.chassis.translation(), r = vehicle.chassis.rotation();
    frame.into(t, near);
    if (Math.abs(near.x) > 6 || near.y > 5 || Math.abs(near.z) > 8) return false;
    // The outline of the vehicle, a point every half metre.
    for (let z = min.z - 0.25; z < max.z + 0.3; z += 0.5) for (const x of [min.x, 0, max.x]) {
      frame.into(this.spot.set(x, 0, z).applyQuaternion(this.pose.set(r.x, r.y, r.z, r.w)).add(this.near.set(t.x, t.y, t.z)), near);
      if (Math.abs(near.x) < GATE.w / 2 && Math.abs(near.z - GATE.z) < 0.4) return true;
    }
    return false;
  }

  step(dt: number): void {
    for (const board of this.boards) board.before = this.height;
    const goal = this.wanted ? TRAVEL : 0, left = goal - this.height;
    if (!left && !this.speed) return;
    if (!this.wanted && this.height > 0.05 && this.blocked()) { this.wanted = true; this.speed = 0; this.arena.say('Quelque chose gêne la porte'); return; }
    // Slows down before the end: it is heavy.
    const most = Math.min(SPEED, Math.sqrt(2 * EASE * Math.abs(left)) + 0.04);
    this.speed = THREE.MathUtils.clamp(this.speed + Math.sign(left) * EASE * dt, -most, most);
    this.height += this.speed * dt;
    if (Math.abs(goal - this.height) < 0.012 || Math.sign(goal - this.height) !== Math.sign(left)) {
      this.height = goal;
      this.speed = 0;
      this.arena.sound.play(this.wanted ? 'latch' : 'thud', this.frame.out(0, this.wanted ? 3.8 : 0.1, GATE.z, this.near), this.wanted ? 0.6 : 1, 11, 0.7);
    }
    this.boards.forEach(({ body }, k) => { const { spot, pose } = this.at(k, this.height); body.setNextKinematicTranslation(spot); body.setNextKinematicRotation(pose); });
  }
  draw(alpha: number): void {
    this.boards.forEach(({ mesh, before }, k) => { const { spot, pose } = this.at(k, before + (this.height - before) * alpha); mesh.position.copy(spot); mesh.quaternion.copy(pose); });
    if (this.speed) this.arena.sound.loop('garage gate', 'rattle', this.frame.out(0, 3, GATE.z, this.near), 0.5 * Math.min(1, Math.abs(this.speed)), 9, 0.75);
  }
  dispose(): void { for (const { mesh, body } of this.boards) { mesh.geometry.dispose(); this.arena.world.removeRigidBody(body); } this.group.removeFromParent(); }
}
