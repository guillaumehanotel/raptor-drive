import * as THREE from 'three';
import { awning, hungLoad, switchAt, type HungLoad, type Kit, type Switch } from '../../adventure';
import { Objective } from '../../adventure/objective';
import { boulder, rubble } from '../../architecture/clay/masonry';
import type { Builder } from '../../architecture/mesh';
import * as parts from '../../architecture/parts';
import type { Stage } from '../stage';
import { PUMP } from './canyon-land';

const P = parts.PAINT;
const local = (x: number, y: number, z: number) => new THREE.Vector3(PUMP.x + x, y, PUMP.z + z);
const HOIST = { x: 5.2, z: -1.5, top: 7.4 };

/** A wind pump over its trough: the only water of this side, and three creatures that found it first. */
export function drawPump(b: Builder): void {
  b.at([PUMP.x, 0, PUMP.z], 0, () => {
    b.at([-3.6, -0.1, 4], 0.5, () => parts.windmill(b, 8.2, 1.9));
    b.lathe([[0, -0.2], [2.7, -0.2], [2.8, 0.02], [2.75, 0.14], [0, 0.16]], 30, { color: P.stone, kind: 'stone', wear: 0.2 });
    b.at([0, 0.14, 0], 0, () => b.lathe([[1.55, 0], [1.72, 0.06], [1.74, 0.6], [1.64, 0.7], [1.5, 0.68], [1.46, 0.12], [0, 0.1]], 30, { color: P.adobe, kind: 'stone', wear: 0.1 }));
    parts.pipe(b, [[-3.6, 0.4, 4], [-1.4, 0.4, 2.1], [-1.05, 1.5, 1.35], [-0.5, 1.5, 0.8]], 0.12, P.blue);
    // The hoist that holds the net.
    b.at([HOIST.x + 2.6, -0.4, HOIST.z], 0, () => {
      b.tube([[0, 0, 0], [0, HOIST.top + 0.4, 0]], 0.2, 9, { color: P.wood, kind: 'wood', wear: 0.2 });
      b.at([-1.6, HOIST.top + 0.3, 0], 0, () => b.box(4.4, 0.28, 0.3, { color: P.wood, kind: 'wood', bevel: 0.05, loose: 0.02 }));
      b.tube([[0, HOIST.top - 1.9, 0], [-1.7, HOIST.top + 0.3, 0]], 0.11, 7, { color: P.wood, kind: 'wood', ghost: true });
      b.box(1.2, 0.9, 1.2, { color: P.stone, kind: 'stone', bevel: 0.12, loose: 0.04 });
    });
    // A low wall to climb over, in a crescent, and rocks.
    for (const k of [0, 1, 4, 5]) { const a = 2.5 + k * 0.27; b.at([Math.sin(a) * 9.5, -0.3, Math.cos(a) * 9.5], a, () => b.box(2.45, 0.95 - 0.1 * (k % 2), 0.55, { color: k % 2 ? P.adobe : P.rose, kind: 'plaster', bevel: 0.09, wear: 0.3 })); }
    for (const [x, z, r] of [[-10.4, -3, 2.3], [-11.6, 0.2, 1.2], [11, 6.8, 2.1], [12.8, 4.6, 1], [-8.8, -7.4, 0.8]]) b.at([x, -0.2, z], b.between(0, 6), () => boulder(b, r));
    for (const [x, z] of [[-8, -9.6], [9.4, 4.4], [8.6, -7]]) b.at([x, 0, z], 0, () => rubble(b, 1.2, 9, 0.2));
    for (let k = 0; k < 46; k++) { const a = b.between(0, 6.28), far = b.between(5.4, 15); parts.tuft(b, [Math.sin(a) * far, -0.03, Math.cos(a) * far], b.between(0.2, 0.6), b.pick([P.sage, P.bread, P.lime])); }
    parts.cactus(b, [-7.4, 0, 6.8], 2.4); parts.agave(b, [6.8, 0, 6.4], 1.2); parts.agave(b, [-6.6, 0, -6.2], 0.9);
    // The poles of the cloth.
    for (const [x, z] of [[-8.1, 1.4], [-5.1, 1.4]]) b.tube([[x, -0.3, z], [x, 2.75, z]], 0.075, 7, { color: P.wood, kind: 'wood' });
    for (const [x, z] of [[-8.1, 4.2], [-5.1, 4.2]]) b.tube([[x, -0.3, z], [x, 2.05, z]], 0.075, 7, { color: P.wood, kind: 'wood' });
  });
}

/** « La pompe » : they keep the water. Powder, a net of crates, a cloth, a wall: everything around serves. */
export class Ambush {
  readonly load: HungLoad;
  readonly tap: Switch;
  readonly goal: Objective;
  on = false;
  private readonly water: THREE.Mesh;
  private flows = 0;

  constructor(private readonly stage: Stage, private readonly kit: Kit) {
    const { things, foes } = kit;
    things.add('powder', local(-2.6, 0.02, -4.2)); things.add('powder', local(3.4, 0.02, 3.6));
    things.add('crate', local(-4, 0.02, -8.4), 0.4); things.add('jar', local(1.8, 0.02, -9.2)); things.add('jar', local(-5.6, 0.02, -8)); things.add('barrel', local(6.8, 0.02, -6.4)); things.add('tyre', local(5.6, 0.02, -8.6));
    this.load = hungLoad(kit, { from: local(HOIST.x - 0.7, HOIST.top - 0.15, HOIST.z), long: 1.9, half: 0.85 });
    awning(stage, { at: local(-6.6, 2.45, 2.8), w: 3.2, d: 3, heading: 0, tilt: 0.24, colors: ['#e0a03a', '#a63c29'] });
    foes!.add('leek', local(1.9, 0, 2.7), { heading: Math.PI, hits: 4 });
    foes!.add('pepper', local(-2.7, 0, 1.6), { heading: 2.4, hits: 3 });
    foes!.add('pumpkin', local(4.6, 0, -1.4), { heading: -2.6, hits: 5 });
    this.tap = switchAt(kit, { at: local(-2.9, 0.12, 0.4), heading: Math.PI + 0.5, high: 1.2, radius: 0.45, by: 'pull', label: 'Rouvrir la pompe', onSwitch: () => { this.flows = 0.001; this.water.visible = true; stage.sound.play('puddle-1', this.water.position, 0.8, 40, 0.7); this.goal.set(''); } });
    this.water = new THREE.Mesh(new THREE.CircleGeometry(1.5, 30).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ name: 'Auge', color: '#2f8fa0', roughness: 0.05 }));
    this.water.position.copy(local(0, 0.3, 0));
    this.water.visible = false;
    stage.scene.add(this.water);
    kit.health.well({ at: this.water.position, radius: 2.7, rate: 0.9, ready: () => this.flows >= 1 });
    this.goal = new Objective(stage);
    foes!.onClear = () => { if (this.on) { this.goal.set('Rouvrir la pompe', local(-2.9, 1.9, 0.4)); stage.sound.play('latch', null, 0.6, 20, 1.3); } };
    stage.add({ update: (dt) => { if (this.flows) { this.flows = Math.min(1, this.flows + dt / 3); this.water.position.y = 0.3 + 0.4 * this.flows; if (this.flows < 1) stage.sound.loop('trough', 'water', this.water.position, 0.5, 26, 1); } } });
  }
  start(): void {
    this.on = true;
    this.flows = 0;
    this.water.visible = false;
    this.kit.things.resetAll();
    this.kit.foes!.reset();
    this.load.reset();
    this.tap.set(false, true);
    this.kit.health.water = this.kit.health.chambers;
    const at = local(0, 0, -21);
    this.stage.putPete(at.x, at.z, 0);
    this.goal.set('Reprendre la pompe', local(0, 2.4, 0));
  }
}
