import * as THREE from 'three';
import type { Stage } from '../../labs/stage';
import { smoothstep } from '../../noise';
import type { Prop, Props } from './set';

/** Beside the driver of the old pickup, in its own frame: where one sits, and the window next to it. */
const SEAT = new THREE.Vector3(-0.4, 1.12, -0.12), WINDOW = new THREE.Vector3(-0.86, 1.36, -0.02);
/** Rad: on the seat, his face to whoever drives. */
const TURNED = 0.95;
/** m/s² that wake him: a bend taken fast, a hole, a wall. What he keeps of it, and how fast he forgets, 1/s. The trembling of a road is nothing to him: only what lasts, SOFT in 1/s, moves him. */
const QUIET = 8, STIR = 0.0034, CALM = 0.017, SOFT = 9;
/** From which he makes bubbles, then comes out of his jar, then of the window. */
export const BUBBLES = 0.22, OVERFLOW = 0.62, WINDOWED = 1.25, MOST = 1.8;
const SAYS: readonly string[] = ['Blup.', 'Blup ?', '… Blup.', 'Blup, blup.'];

/** Jean-Pierre, the starter of Fernand. Shaken, he rises: nothing is ever lost, there is only more of him. */
export class Jar {
  /** 0 asleep; see BUBBLES and OVERFLOW. */
  unrest = 0;
  /** Of the dough that is out: it does not go back in. */
  risen = 0;
  /** The speed as he feels it, a little late. */
  private readonly before = new THREE.Vector3();
  private readonly after3 = new THREE.Vector3();
  private readonly mid = new THREE.Vector3();
  private readonly hand = new THREE.Vector3();
  private clock = 0;
  private next = 0;
  private spoke = -60;
  private words = 0;
  private hiccup = 0;
  private known = false;

  private constructor(private readonly stage: Stage, private readonly pot: THREE.Group, private readonly cap: Prop, private readonly foam: Prop, private readonly dough: Prop, private readonly say: (text: string) => boolean) {}
  static async load(stage: Stage, props: Props, say: (text: string) => boolean): Promise<Jar> {
    const pot = new THREE.Group(), { shell } = stage.vehicle, [berth, , cap, foam, dough] = await Promise.all([props.load('berth', { parent: shell }), props.load('jar', { parent: pot }), props.load('cap', { parent: pot }), props.load('foam', { parent: pot }), props.load('dough', { parent: shell })]);
    berth.group.position.copy(SEAT).setY(SEAT.y - 0.1);
    foam.group.visible = dough.group.visible = false;
    shell.add(pot);
    return new Jar(stage, pot, cap, foam, dough, say);
  }

  /** At each step of the physics, on the seat only. */
  shake(dt: number): void {
    const { chassis } = this.stage.vehicle, v = chassis.linvel(), now = this.after3.set(v.x, v.y, v.z);
    if (this.known) { const force = now.distanceTo(this.before) * SOFT; if (force > QUIET) this.unrest = Math.min(MOST, this.unrest + Math.min(force - QUIET, 60) * STIR * dt * 10); }
    if (this.known) this.before.lerp(now, 1 - Math.exp(-SOFT * dt)); else this.before.copy(now);
    this.known = true;
  }
  /** After it was moved at once: that is no bend. */
  hush(): void { this.known = false; }

  /** `where`: 0 on the seat, 1 in the arms of Pete, 2 somewhere else. */
  update(dt: number, where: 0 | 1 | 2): void {
    const { stage, pot, cap, foam, dough } = this, { hero, vehicle, scene, sound } = stage;
    this.clock += dt;
    this.unrest = Math.max(0, this.unrest - CALM * dt);
    this.risen = Math.max(this.risen, Math.min(1, (this.unrest - OVERFLOW) / (WINDOWED - OVERFLOW)));
    pot.visible = where === 0 || (where === 1 && hero.figure.root.visible);
    dough.group.visible = where === 0 && this.unrest > WINDOWED;
    if (where === 2) return;
    if (where === 0) {
      if (pot.parent !== vehicle.shell) { vehicle.shell.add(pot); pot.rotation.set(0, 0, 0); }
      pot.position.copy(SEAT).setY(SEAT.y + 0.02);
      pot.rotation.y = TURNED;
    } else {
      if (pot.parent !== scene) scene.add(pot);
      const { hand_L: left, hand_R: right } = hero.figure.bones;
      hero.animator.guard.carry = hero.animator.guard.small = 1;
      left.getWorldPosition(this.mid); right.getWorldPosition(this.hand); this.mid.add(this.hand).multiplyScalar(0.5);
      pot.position.copy(this.mid).setY(this.mid.y - 0.22);
      pot.rotation.set(0, hero.heading, 0);
    }
    // He breathes; he boils; the lid does what it can.
    const awake = smoothstep(BUBBLES, OVERFLOW, this.unrest), out = this.risen;
    this.hiccup = Math.max(0, this.hiccup - dt * 3.2);
    const jump = this.hiccup * Math.sin(this.hiccup * 9) * 0.05;
    cap.group.position.set(0.05 * out, 0.36 + 0.13 * out + jump + 0.004 * awake * Math.sin(this.clock * 31), 0.02 * out);
    cap.group.rotation.set(0.12 * out + 0.05 * awake * Math.sin(this.clock * 23), this.clock * 0.02, -0.34 * out + 0.06 * awake * Math.sin(this.clock * 19 + 1) + jump * 4);
    foam.group.visible = out > 0.02;
    if (foam.group.visible) { const breath = 1 + 0.05 * Math.sin(this.clock * (1.6 + awake * 5)); foam.group.position.set(0, 0.36, 0); foam.group.scale.set((0.55 + 0.5 * out) * breath, (0.35 + 0.8 * out) / breath, (0.55 + 0.5 * out) * breath); }
    if (dough.group.visible) {
      const big = smoothstep(WINDOWED, MOST, this.unrest), breath = 1 + 0.06 * Math.sin(this.clock * 4.2), wind = Math.min(1, Math.abs(vehicle.speed) / 30);
      dough.group.position.copy(WINDOW).x -= 0.1 + 0.22 * big;
      dough.group.scale.set((0.6 + 0.95 * big) * breath, (0.6 + 0.85 * big) / breath, (0.6 + 0.85 * big) * (1 + 0.4 * wind));
      dough.group.position.z = WINDOW.z - 0.25 * wind * big;
    }
    if (this.unrest < BUBBLES || (this.next -= dt) > 0) return;
    this.next = 0.35 + (1.9 - 1.2 * Math.min(1, this.unrest)) * (0.6 + 0.8 * Math.abs(Math.sin(this.clock * 7.3)));
    this.hiccup = 1;
    pot.getWorldPosition(this.mid);
    sound.play('blup', this.mid, 0.4 + 0.25 * Math.min(1, this.unrest), 12, 0.75 + 0.5 * Math.abs(Math.sin(this.clock * 3.7)));
    if (this.unrest > (this.words ? OVERFLOW : BUBBLES) && this.clock - this.spoke > 34 && this.say(SAYS[this.words % SAYS.length])) { this.spoke = this.clock; this.words++; }
  }
}
