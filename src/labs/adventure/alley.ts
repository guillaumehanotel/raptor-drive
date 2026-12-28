import * as THREE from 'three';
import { awning, FoldingBridge, inspect, switchAt, type Kit, type Switch, type Thing } from '../../adventure';
import { Objective } from '../../adventure/objective';
import { arch, disc, type Builder, type P2 } from '../../architecture/mesh';
import * as parts from '../../architecture/parts';
import type { Stage } from '../stage';
import { ALLEY } from './canyon-land';
import { Clock } from './clock';

const P = parts.PAINT;
/** In the frame of the alley: x across, z along. The west house is at −x, the tall one, with the cistern on its roof, at +x. */
const WEST = { x: -5.6, w: 5.2, h: 3.55, z: 2, d: 10 }, EAST = { x: 7.2, w: 7.6, h: 7.4, z: 3, d: 13 }, SHED = { x: -5.4, z: -9.5, w: 5, h: 1.45, d: 5 };
const local = (x: number, y: number, z: number) => new THREE.Vector3(ALLEY.x + x, y, ALLEY.z + z);
const BENCH = { x: EAST.x - 1, z: EAST.z + 1.5 };

/** Rounded at the corners, plaster over mud, with a cornice and the drip of its gutters. */
function house(b: Builder, w: number, h: number, d: number, hue: number, trim: number): void {
  b.box(w, h, d, { color: hue, kind: 'plaster', bevel: 0.09, wear: 0.05 }, 0.5);
  b.box(w + 0.16, 0.5, d + 0.16, { color: P.adobe, kind: 'stone', bevel: 0.07, wear: 0.2 }, 0.52);
  b.at([0, h - 0.3, 0], 0, () => b.box(w + 0.3, 0.16, d + 0.3, { color: trim, kind: 'wood', bevel: 0.05 }, 0.58));
  b.at([0, h - 0.14, 0], 0, () => b.box(w + 0.12, 0.14, d + 0.12, { color: P.chalk, kind: 'plaster', bevel: 0.05 }, 0.52));
}
/** A window set in the face of a house, z = 0, looking along +z. */
function window(b: Builder, outline: P2[], accent: number, shut = 0): void {
  const grown = outline.map(([x, y]) => [x * 1.16, y * 1.14] as P2);
  b.slab(grown, 0.1, { color: P.chalk, kind: 'plaster', bevel: 0.035, ghost: true }, [outline]);
  b.at([0, 0, 0.02], 0, () => parts.glazing(b, outline, { bars: [2, 3], frame: accent, lit: 0.6, depth: 0.05 }));
  if (shut) for (const s of [-1, 1]) b.at([s * 0.95, 0, 0.06], s * -0.25, () => parts.shutter(b, 0.55, 1.35, accent));
}

export function drawAlley(b: Builder): void {
  b.at([ALLEY.x, 0, ALLEY.z], 0, () => {
    b.at([WEST.x, -0.4, WEST.z], 0, () => house(b, WEST.w, WEST.h + 0.4, WEST.d, P.rose, P.turquoise));
    b.at([EAST.x, -0.4, EAST.z], 0, () => house(b, EAST.w, EAST.h + 0.4, EAST.d, P.cream, P.red));
    b.at([SHED.x, -0.4, SHED.z], 0, () => house(b, SHED.w, SHED.h + 0.4, SHED.d, P.ochre, P.blue));
    // The face of the west house on the alley: door, round window, and beams that stick out under the roof.
    b.at([WEST.x + WEST.w / 2, 0, WEST.z], Math.PI / 2, () => {
      b.at([-2.6, 1.45, 0], 0, () => window(b, disc(0.55), P.turquoise));
      b.at([2.9, 0, 0], 0, () => { b.slab(arch(1.6, 2.6, 0, 0, 0.7, 14), 0.12, { color: P.chalk, kind: 'plaster', bevel: 0.04, ghost: true }); b.at([0, 0, 0.1], 0, () => b.slab(arch(1.2, 2.3, 0, 0, 0.55, 14), 0.09, { color: P.turquoise, kind: 'wood', bevel: 0.025, ghost: true })); b.at([0, 1.7, 0.2], 0, () => parts.mark(b, 'fan', 0.4, P.chalk)); });
      for (let k = -4; k <= 4; k++) b.at([k * 1.05, WEST.h - 0.62, 0], 0, () => b.tube([[0, 0, -0.1], [0, 0, 0.5]], 0.085, 7, { color: P.wood, kind: 'wood', ghost: true }));
      parts.vines(b, [-4.4, WEST.h - 0.1, 0.12], 1.5, 1.9);
    });
    // The tall one: two storeys, a balcony too high for anybody, the pipe that waits for its water.
    b.at([EAST.x - EAST.w / 2, 0, EAST.z], -Math.PI / 2, () => {
      for (const x of [-4.6, -1.6, 4.4]) b.at([x, 4.75, 0], 0, () => window(b, arch(1, 1.6, 0, -0.7, 0.5, 12), P.red, 1));
      b.at([4.4, 1.35, 0], 0, () => window(b, arch(1.4, 1.7, 0, -0.75, 0.6, 12), P.blue));
      b.at([-4.6, 0, 0], 0, () => { b.slab(arch(1.7, 2.7, 0, 0, 0.75, 14), 0.12, { color: P.chalk, kind: 'plaster', bevel: 0.04, ghost: true }); b.at([0, 0, 0.1], 0, () => b.slab(arch(1.3, 2.4, 0, 0, 0.6, 14), 0.09, { color: P.red, kind: 'wood', bevel: 0.025, ghost: true })); });
      parts.pipe(b, [[6.1, EAST.h + 0.2, 0.25], [6.1, 0.5, 0.25], [6.1, 0.5, 1.4]], 0.13, P.blue);
      for (let k = -5; k <= 5; k++) b.at([k * 1.1, EAST.h - 0.62, 0], 0, () => b.tube([[0, 0, -0.1], [0, 0, 0.55]], 0.085, 7, { color: P.wood, kind: 'wood', ghost: true }));
      parts.bed(b, 0.01, 0.01, 0);
    });
    // On the roof: the cistern, its low wall, pots.
    b.at([EAST.x + 1.6, EAST.h, EAST.z + 3.4], 0, () => parts.tank(b, 1.25, 1.7, 0.7));
    parts.pipe(b, [[EAST.x + 0.4, EAST.h + 0.9, EAST.z + 3.4], [EAST.x - EAST.w / 2 - 0.25, EAST.h + 0.9, EAST.z + 3.4], [EAST.x - EAST.w / 2 - 0.25, EAST.h + 0.2, EAST.z + 6.1]], 0.12, P.blue);
    for (const [x, z, plant] of [[EAST.x + 3, EAST.z - 5.4, 'agave'], [EAST.x - 3, EAST.z - 5.6, 'cactus'], [EAST.x + 3, EAST.z - 1, 'tuft']] as const) parts.pot(b, [x, EAST.h, z], 0.55, plant);
    // The basin of the alley, dry until the cistern is opened.
    b.at([EAST.x - EAST.w / 2 - 1.5, -0.1, EAST.z + 6.1], 0, () => { b.lathe([[1.05, 0], [1.2, 0.05], [1.22, 0.55], [1.14, 0.62], [1.02, 0.6], [0.98, 0.18], [0, 0.16]], 28, { color: P.stone, kind: 'stone', wear: 0.1 }); });
    // Life of the alley: bulbs, washing, pots, tyres, a bench.
    parts.garland(b, [WEST.x + WEST.w / 2, WEST.h + 0.1, 6.4], [EAST.x - EAST.w / 2, 5.4, 7.6], 0.8);
    parts.garland(b, [WEST.x + WEST.w / 2, WEST.h + 0.1, -2.8], [EAST.x - EAST.w / 2, 5.6, -3], 0.7);
    for (const [x, z, plant] of [[-2.5, 7.4, 'agave'], [2.9, 9.6, 'cactus'], [-2.4, -6.4, 'tuft'], [3, -4.4, 'agave']] as const) parts.pot(b, [x, 0, z], 0.6, plant);
    b.at([-8.8, 0, -4.4], 0, () => parts.tyres(b, 3));
    // The post of the cord.
    b.at([-9.6, -0.3, -2.4], 0, () => { b.tube([[0, 0, 0], [0.05, 5.6, 0]], 0.13, 8, { color: P.wood, kind: 'wood', wear: 0.2 }); b.box(0.7, 0.5, 0.7, { color: P.stone, kind: 'stone', bevel: 0.08 }); });
  });
}

/** « Les auvents » : water waits on a roof. Either a chest to climb on and a cloth to bounce on, or a cord to pull and a footbridge that comes. */
export class Alley {
  readonly chest: Thing;
  readonly bridge: FoldingBridge;
  readonly cord: Switch;
  readonly tap: Switch;
  readonly goal: Objective;
  readonly clock = new Clock('jpl-tools.alley');
  on = false;
  way: 'cloth' | 'bridge' | null = null;
  private readonly water: THREE.Mesh;
  private flows = 0;

  constructor(private readonly stage: Stage, private readonly kit: Kit) {
    this.chest = kit.things.add('chest', local(-1.2, 0.02, -8.2), 0.3);
    kit.things.add('crate', local(1.4, 0.02, -9.8), 0.7); kit.things.add('jar', local(2.6, 0.02, -8.6)); kit.things.add('tyre', local(-2.2, 0.02, 9));
    const face = EAST.x - EAST.w / 2, cloth = awning(stage, { at: local(face - 1.45, 2.55, 0.6), w: 4.4, d: 2.9, heading: -Math.PI / 2, tilt: 0.24 });
    awning(stage, { at: local(face - 1.2, 2.75, 7.1), w: 2.4, d: 2.3, heading: -Math.PI / 2, tilt: 0.28, colors: ['#2f7f83', '#f3e6c8'] });
    cloth.onBounce = () => { this.way ??= 'cloth'; };
    // From the low roof of the shed up to the high one, once its cord is pulled.
    this.bridge = new FoldingBridge(stage, { from: local(SHED.x + SHED.w / 2 - 0.6, SHED.h, SHED.z - 0.4), to: local(EAST.x - 1.4, EAST.h + 0.02, EAST.z - EAST.d / 2 + 0.7), wide: 1.7, time: 2.6 });
    this.cord = switchAt(kit, { at: local(-9.55, 3.4, -2.4), heading: Math.PI + 0.35, high: 1.6, radius: 0.5, bare: true, by: 'pull', onSwitch: () => { this.way ??= 'bridge'; this.bridge.unfold(); } });
    this.tap = switchAt(kit, { at: local(BENCH.x, EAST.h, BENCH.z), heading: -Math.PI / 2, high: 1.15, radius: 0.5, by: 'pull', label: 'Ouvrir la citerne', onSwitch: () => this.open() });
    this.water = new THREE.Mesh(new THREE.CircleGeometry(1.03, 28).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ name: 'Bassin', color: '#2f8fa0', roughness: 0.05 }));
    this.water.position.copy(local(face - 1.5, 0.1, EAST.z + 6.1));
    this.water.visible = false;
    stage.scene.add(this.water);
    kit.health.well({ at: this.water.position, radius: 1.9, rate: 0.9, ready: () => this.flows >= 1 });
    this.goal = new Objective(stage);
    inspect(stage, local(face - 1.5, 0.6, EAST.z + 6.1), () => (this.flows ? 'L’eau de la citerne.' : 'Un bassin à sec. Le tuyau descend du toit.'));
    stage.add({ after: (dt) => { if (this.on) this.clock.tick(dt); }, update: (dt) => this.update(dt) });
  }

  start(): void {
    this.on = true;
    this.way = null;
    this.flows = 0;
    this.water.visible = false;
    for (const thing of this.kit.things.all) this.kit.things.reset(thing);
    this.bridge.set(0); this.cord.set(false, true); this.tap.set(false, true);
    const at = local(0.6, 0, -16);
    this.stage.putPete(at.x, at.z, 0);
    this.goal.set('Ouvrir la citerne, sur le toit', local(BENCH.x, EAST.h + 1.4, BENCH.z));
    this.clock.go();
  }
  private open(): void {
    this.clock.stop();
    this.goal.set('');
    this.flows = 0.001;
    this.water.visible = true;
    this.stage.sound.play('puddle-1', this.water.position, 0.8, 40, 0.7);
  }
  private update(dt: number): void {
    this.clock.draw(this.on);
    if (!this.flows) return;
    this.flows = Math.min(1, this.flows + dt / 4);
    this.water.position.y = 0.1 + 0.36 * this.flows;
    if (this.flows < 1) this.stage.sound.loop('basin', 'water', this.water.position, 0.5, 26, 1);
  }
}
