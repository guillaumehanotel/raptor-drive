import * as THREE from 'three';
import { RopeLine } from '../../adventure/tools/line';
import type { Home } from '../../home/home';
import type { Action } from '../../labs/actions';
import type { Stage } from '../../labs/stage';
import type { Prop, Props } from './set';

/** Where it hangs: in the frame of the house (src/home/inside.ts, `desk`), against the back wall. */
const SET = new THREE.Vector3(-2.72, 1.48, -8.94);
/** The middle of its grip on the hook; where the cord comes out; where it swings when it was let go. In the frame of the set. */
const HOOK = new THREE.Vector3(0.235, -0.01, 0.15), BASE = new THREE.Vector3(0.05, -0.2, 0.11), HUNG = new THREE.Vector3(0.12, -0.86, 0.26);
/** m of cord; s between two rings. */
const CORD = 3.6, EVERY = 3.4;
const UP = new THREE.Vector3(0, 1, 0);

export type Hold = 'hook' | 'ear' | 'hung';
/** A telephone one hears from outside, lifts off its hook, and may drop. */
export class Phone {
  where: Hold = 'hook';
  ringing = false;
  /** Lifted: by Pete, on his own. */
  onAnswer: () => void = () => {};
  readonly at = new THREE.Vector3();
  private wait = 0;
  private struck = 9;
  private clock = 0;
  private moved = 1;
  private readonly from = new THREE.Vector3();
  private readonly turnFrom = new THREE.Quaternion();
  private readonly goal = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();
  private readonly spare = new THREE.Vector3();
  private readonly base = new THREE.Vector3();
  private readonly cord: RopeLine;
  private readonly bared = new WeakSet<THREE.BufferAttribute>();
  private check = 0;
  private readonly actions: Action[];

  private constructor(private readonly stage: Stage, private readonly home: Home, private readonly handset: Prop, private readonly free: () => boolean) {
    home.out(SET.x, SET.y, SET.z, this.at);
    this.cord = new RopeLine(stage.scene, () => this.at.y - 1.45, 0.34);
    this.cord.color.set(0x3a3230);
    const reach = home.out(SET.x + 0.17, SET.y - 1.1, SET.z + 1, new THREE.Vector3());
    this.actions = [
      { at: reach, reach: 1.7, weight: 0.5, label: 'Décrocher', ready: () => this.where === 'hook' && this.ringing, run: () => this.lift() },
      { at: reach, reach: 1.9, label: () => (this.where === 'ear' ? 'Raccrocher' : 'Remettre le combiné'), ready: () => this.where !== 'hook' && this.free(), run: () => this.hangUp() },
    ];
    for (const one of this.actions) stage.actions.add(one);
    this.bare();
    this.pose(1);
  }
  static async load(stage: Stage, props: Props, home: Home, free: () => boolean): Promise<Phone> { return new Phone(stage, home, await props.load('handset'), free); }

  ring(on: boolean): void { this.ringing = on; if (on) this.wait = 0.4; }
  lift(): void { this.ringing = false; this.move('ear'); this.stage.sound.play('latch', this.at, 0.5, 12, 1.5); this.onAnswer(); }
  hangUp(): void { this.move('hook'); this.stage.sound.play('latch', this.at, 0.55, 12, 1.1); }
  /** Pete's voice end of it, wherever it is. */
  private move(to: Hold): void { this.where = to; this.moved = 0; this.from.copy(this.handset.group.position); this.turnFrom.copy(this.handset.group.quaternion); }

  /** The one drawn with the wall goes: ours takes its place. The close drawing of the room comes later than the other, so this is looked at again. */
  private bare(): void {
    const v = new THREE.Vector3(), sphere = new THREE.Sphere(), { home, bared } = this;
    home.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh || !o.geometry.boundingSphere) return;
      const at = o.geometry.getAttribute('position') as THREE.BufferAttribute;
      if (bared.has(at) || sphere.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld).distanceToPoint(this.at) > 0.5) return;
      bared.add(at);
      let first = -1;
      for (let k = 0; k < at.count; k++) {
        home.into(v.fromBufferAttribute(at, k).applyMatrix4(o.matrixWorld), v).sub(SET);
        // Its hook, and the wall behind, stay.
        const grip = v.x > 0.168 && v.x < 0.32 && v.y > -0.26 && v.y < 0.24 && v.z > 0.055 && v.z < 0.3, wire = v.x > -0.02 && v.x < 0.24 && v.y > -0.48 && v.y < -0.19 && v.z > 0.08 && v.z < 0.16;
        if (!grip && !wire) continue;
        if (first < 0) first = k;
        at.setXYZ(k, at.getX(first), at.getY(first), at.getZ(first));
      }
      if (first >= 0) at.needsUpdate = true;
    });
  }

  private pose(k: number): void {
    const { stage: { hero }, handset: { group }, goal, turn, home, spare, where } = this;
    if (where === 'ear') {
      const { bones } = hero.figure, side = hero.heading - Math.PI / 2;
      // The arm comes up after whatever the rest of him is doing, and the grip lies between the hand and the ear.
      bones.arm_R.rotation.set(-0.95, -0.35, -0.55); bones.forearm_R.rotation.set(0, 2.15, 0); bones.hand_R.rotation.set(0, 0.3, 0);
      bones.head.rotation.z -= 0.12;
      bones.arm_R.updateWorldMatrix(true, true);
      bones.hand_R.getWorldPosition(goal);
      goal.x += Math.sin(side) * 0.015; goal.z += Math.cos(side) * 0.015; goal.y += 0.05;
      turn.setFromAxisAngle(UP, hero.heading + Math.PI);
    } else {
      const p = where === 'hook' ? HOOK : HUNG, sway = where === 'hung' ? 0.09 * Math.sin(this.clock * 2.6) : 0, jump = where === 'hook' && this.struck < 1.2 ? 0.006 * Math.sin(this.struck * 145) : 0;
      home.out(SET.x + p.x + sway, SET.y + p.y + jump, SET.z + p.z, goal);
      turn.setFromAxisAngle(UP, home.heading);
      if (where === 'hung') turn.multiply(spareTurn.setFromAxisAngle(spare.set(0, 0, 1), Math.PI + sway * 1.2));
    }
    if (k >= 1) { group.position.copy(goal); group.quaternion.copy(turn); return; }
    const ease = k * k * (3 - 2 * k);
    group.position.lerpVectors(this.from, goal, ease).y += 0.09 * Math.sin(k * Math.PI);
    group.quaternion.slerpQuaternions(this.turnFrom, turn, ease);
  }

  update(dt: number): void {
    const { stage: { focus, sound, hero, camera }, at, handset, home } = this;
    const shown = camera.position.distanceToSquared(at) < 60 * 60;
    handset.group.visible = shown;
    this.clock += dt; this.struck += dt;
    if (this.ringing && (this.wait -= dt) <= 0) { this.wait = EVERY; this.struck = 0; sound.play('phoneBell', at, 1.1, 26); }
    if (!shown) { this.cord.mesh.visible = false; if (this.where !== 'hook') this.where = 'hook'; return; }
    if ((this.check -= dt) < 0) { this.check = 0.7; this.bare(); }
    // As far as the cord goes; then it stays, swinging, and whoever is in it goes on talking.
    if (this.where === 'ear' && (focus.distanceTo(this.at) > CORD || !hero.out || hero.state !== 'walking')) { this.move('hung'); sound.play('thud', at, 0.35, 12, 1.8); }
    this.moved = Math.min(1, this.moved + dt / 0.42);
    this.pose(this.moved);
    home.out(SET.x + BASE.x, SET.y + BASE.y, SET.z + BASE.z, this.base);
    const end = this.spare.set(0, -0.19, 0).applyQuaternion(handset.group.quaternion).add(handset.group.position);
    this.cord.draw(this.base, end, Math.max(0.45, Math.min(CORD, this.base.distanceTo(end) + 0.35)), 0, dt);
  }
}
const spareTurn = new THREE.Quaternion();
