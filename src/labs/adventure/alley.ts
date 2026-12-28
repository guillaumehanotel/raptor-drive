import * as THREE from 'three';
import { awning, FoldingBridge, inspect, switchAt, type Kit, type Switch, type Thing } from '../../adventure';
import { Objective } from '../../adventure/objective';
import { adobe, archway, boulder, buttress, chimney, coping, round, rubble, STONE } from '../../architecture/clay/masonry';
import { arch, disc, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import * as parts from '../../architecture/parts';
import type { Stage } from '../stage';
import { ALLEY } from './canyon-land';
import { Clock } from './clock';

const P = parts.PAINT;
/** In the frame of the alley: x across, z along. The west house is at −x, the tall one, with the cistern on its roof, at +x. */
const WEST = { x: -5.6, w: 5.2, h: 3.45, z: 2, d: 10 }, EAST = { x: 7.2, w: 7.6, h: 7.4, z: 3, d: 13 }, SHED = { x: -5.4, z: -9.5, w: 5, h: 1.45, d: 5 };
const local = (x: number, y: number, z: number) => new THREE.Vector3(ALLEY.x + x, y, ALLEY.z + z);
const BENCH = { x: EAST.x - 1, z: EAST.z + 1.5 };

const CREAM: Look = { color: 0xe6c78f, wear: 0.06 }, ROSE: Look = { color: 0xd18a68, wear: 0.08 }, OCHRE: Look = { color: 0xcf9550, wear: 0.08 }, CHALK: Look = { color: 0xeedbb4, wear: 0.08 }, FOOT: Look = { color: 0xa8543c, wear: 0.14 }, BLUE: Look = { color: 0x3f6f94, wear: 0.16 };
const PANE = archway(0.95, 1.55), LOW = archway(1.35, 1.6), DOOR = archway(1.25, 2.35), EYE = round(0.52);
const outlineOf = (w: number, h: number): P2[] => arch(w + 0.1, h + 0.05, 0, 0, (w + 0.1) / 2, 14);
/** What stands in a hole cut in the clay, z = 0 being the face of the wall. */
const pane = (b: Builder, w: number, h: number, frame: number, lit = 0.7) => b.at([0, 0, -0.27], 0, () => parts.glazing(b, outlineOf(w, h), { bars: [2, 3], frame, lit, depth: 0.06 }));
const leaves = (b: Builder, w: number, h: number, tint: number, mark: number) => b.at([0, 0, -0.32], 0, () => { b.slab(outlineOf(w, h), 0.08, { color: tint, kind: 'wood', bevel: 0.02, soft: true }); b.slab([[-0.025, 0], [0.025, 0], [0.025, h - 0.05], [-0.025, h - 0.05]], 0.1, { color: P.wood, kind: 'wood', bevel: 0.005, ghost: true }); b.at([0, h * 0.62, 0.1], 0, () => parts.mark(b, 'fan', 0.36, mark)); });
const sill = (b: Builder, w: number) => b.at([0, -0.05, 0.06], 0, () => coping(b, w, 0.32, 0.13, STONE, w));

export function drawAlley(b: Builder): void {
  b.reseed(41);
  b.at([ALLEY.x, 0, ALLEY.z], 0, () => {
    // The low one, rose, a turquoise door on the alley, the round eye.
    b.at([WEST.x + WEST.w / 2, 0, WEST.z], Math.PI / 2, () => {
      adobe(b, {
        look: ROSE, foot: { h: 0.62, look: FOOT, out: 0.03 }, reveal: CHALK, trim: CHALK, chips: 5, cell: 0.1,
        bodies: [{ w: WEST.d, h: WEST.h, d: WEST.w, at: [0, 0, -WEST.w / 2], round: 0.34, batter: 0.12 }],
        holes: [{ flat: DOOR, at: [2.9, 0.02, 0], deep: 0.42, frame: [0.24, 0.08] }, { flat: EYE, at: [-2.6, 1.75, 0], deep: 0.34, frame: [0.17, 0.08] }, { flat: PANE, at: [4.95, 1.2, -2.6], yaw: Math.PI / 2, deep: 0.34, frame: [0.15, 0.07] }],
        more: [buttress(0.7, 2.6, 0.55).at(-4.5, 0, -0.1)],
        scars: [{ at: [1.2, 0.95, 0], size: 0.9, tall: 0.7 }, { at: [-4, 2.4, 0], size: 0.7 }, { at: [5, 2.4, -4], size: 1 }],
      });
      b.at([2.9, 0.02, 0], 0, () => leaves(b, 1.25, 2.35, P.turquoise, P.chalk));
      b.at([-2.6, 1.75, -0.27], 0, () => parts.glazing(b, disc(0.56), { bars: [2, 2], frame: P.turquoise, lit: 1, depth: 0.06 }));
      b.at([4.95, 1.2, -2.6], Math.PI / 2, () => { pane(b, 0.95, 1.55, P.turquoise); sill(b, 1.4); });
      for (const x of [-3.9, -2.8, -1.5, -0.4, 0.8, 1.7, 4.2]) b.at([x, WEST.h - 0.5, 0], 0, () => b.tube([[0, 0, -0.1], [0, 0, b.between(0.34, 0.5)]], 0.085, 8, { color: P.wood, kind: 'wood', ghost: true }));
      parts.vines(b, [-4.3, WEST.h - 0.05, 0.14], 1.7, 2.2); parts.vines(b, [3.9, WEST.h - 0.05, 0.12], 0.8, 0.9);
      b.at([0.2, 0, 0.42], 0, () => { b.box(1.5, 0.09, 0.42, { color: P.plank, kind: 'wood', bevel: 0.02, ghost: true }); });
    });
    // The tall one, its two storeys, the lean-to where the chest was kept.
    b.at([EAST.x - EAST.w / 2, 0, EAST.z], -Math.PI / 2, () => {
      const high: [number, number][] = [[-5.1, 4.15], [0.35, 4.15], [4.5, 4.15]]; // none over the awnings: one climbs there;
      adobe(b, {
        look: CREAM, foot: { h: 0.8, look: FOOT, out: 0.035 }, reveal: CHALK, trim: CHALK, chips: 8, cell: 0.11,
        bodies: [{ w: EAST.d, h: EAST.h, d: EAST.w, at: [0, 0, -EAST.w / 2], round: 0.36, batter: 0.16 }, { w: 2.9, h: 3.25, d: 4.6, at: [-7.4, 0, -4.4], round: 0.3, batter: 0.12 }],
        holes: [
          ...high.map(([x, y]) => ({ flat: PANE, at: [x, y, 0] as P3, deep: 0.34, frame: [0.17, 0.08] as [number, number] })),
          { flat: LOW, at: [4.5, 0.85, 0], deep: 0.34, frame: [0.17, 0.08] }, { flat: DOOR, at: [-4.4, 0.02, 0], deep: 0.42, frame: [0.26, 0.09] },
          { flat: PANE, at: [-6.45, 4.3, -2.2], yaw: -Math.PI / 2, deep: 0.34, frame: [0.17, 0.08] }, { flat: PANE, at: [-6.45, 4.3, -5.2], yaw: -Math.PI / 2, deep: 0.34, frame: [0.17, 0.08] },
          { flat: DOOR, at: [-8.8, 0.02, -4.4], yaw: -Math.PI / 2, deep: 0.42, frame: [0.22, 0.08] }, { flat: EYE, at: [6.45, 5, -3.8], yaw: Math.PI / 2, deep: 0.34, frame: [0.18, 0.08] },
        ],
        more: [buttress(0.85, 3.4, 0.75).at(2.2, 0, -0.1), buttress(0.8, 4, 0.6).at(6.4, 0, -6, Math.PI / 2)],
        scars: [{ at: [-3, 3.3, 0], size: 1.1, tall: 0.6 }, { at: [2.9, 5.9, 0], size: 1.2, tall: 0.7 }, { at: [-6.5, 6.1, -3.6], size: 1.2 }, { at: [5.9, 2.7, 0], size: 0.8 }],
      });
      for (const [x, y] of high) b.at([x, y, 0], 0, () => { pane(b, 0.95, 1.55, P.red); sill(b, 1.4); for (const s of [-1, 1]) b.at([s * 0.98, 0, 0.1], s * -0.3, () => parts.shutter(b, 0.52, 1.5, P.red)); });
      b.at([4.5, 0.85, 0], 0, () => { pane(b, 1.35, 1.6, P.blue, 1); sill(b, 1.8); });
      b.at([-4.4, 0.02, 0], 0, () => leaves(b, 1.25, 2.35, P.red, P.gold));
      for (const z of [-2.2, -5.2]) b.at([-6.45, 4.3, z], -Math.PI / 2, () => { pane(b, 0.95, 1.55, P.turquoise); sill(b, 1.4); });
      b.at([-8.8, 0.02, -4.4], -Math.PI / 2, () => { leaves(b, 1.25, 2.35, P.blue, P.chalk); b.at([0, 2.7, 0.1], 0, () => parts.pendant(b, [0, 0, 0.4], 0.35, 0.8, 5)); });
      b.at([6.45, 5, -3.8], Math.PI / 2, () => b.at([0, 0, -0.27], 0, () => parts.glazing(b, disc(0.56), { bars: [2, 2], frame: P.turquoise, lit: 1, depth: 0.06 })));
      for (let k = -5; k <= 5; k++) b.at([k * 1.12, EAST.h - 0.62, 0], 0, () => b.tube([[0, 0, -0.1], [0, 0, b.between(0.38, 0.56)]], 0.095, 8, { color: P.wood, kind: 'wood', ghost: true }));
      parts.pipe(b, [[6.1, EAST.h + 0.2, 0.25], [6.1, 0.5, 0.25], [6.1, 0.5, 1.4]], 0.13, P.blue);
      parts.vines(b, [-6, EAST.h - 0.05, 0.14], 1.1, 2.4);
    });
    // The shed, low enough to be climbed, blue at the foot.
    b.at([SHED.x, 0, SHED.z - SHED.d / 2], Math.PI, () => adobe(b, { look: OCHRE, foot: { h: 0.5, look: BLUE, out: 0.03 }, reveal: CHALK, chips: 4, cell: 0.1, bodies: [{ w: SHED.w, h: SHED.h, d: SHED.d, at: [0, 0, -SHED.d / 2], round: 0.3, batter: 0.1 }], holes: [{ flat: archway(1.3, 0.95), at: [-1.1, 0.02, 0], deep: 1.4 }], scars: [{ at: [1.5, 0.8, 0], size: 0.7 }] }));
    // On the roof: the cistern, its pipe, pots.
    b.at([EAST.x + 1.6, EAST.h, EAST.z + 3.4], 0, () => parts.tank(b, 1.25, 1.7, 0.7));
    parts.pipe(b, [[EAST.x + 0.4, EAST.h + 0.9, EAST.z + 3.4], [EAST.x - EAST.w / 2 - 0.25, EAST.h + 0.9, EAST.z + 3.4], [EAST.x - EAST.w / 2 - 0.25, EAST.h + 0.2, EAST.z + 6.1]], 0.12, P.blue);
    for (const [x, z, plant] of [[EAST.x + 3, EAST.z - 5.4, 'agave'], [EAST.x - 3, EAST.z - 5.6, 'cactus'], [EAST.x + 3, EAST.z - 1, 'tuft']] as const) parts.pot(b, [x, EAST.h, z], 0.55, plant);
    b.at([EAST.x + 2.6, EAST.h - 0.1, EAST.z - 3], 0.3, () => chimney(b, 1.5, 0.75));
    // The basin of the alley, dry until the cistern is opened.
    b.at([EAST.x - EAST.w / 2 - 1.5, -0.1, EAST.z + 6.1], 0, () => { b.lathe([[1.05, 0], [1.2, 0.05], [1.22, 0.55], [1.14, 0.62], [1.02, 0.6], [0.98, 0.18], [0, 0.16]], 28, { color: P.stone, kind: 'stone', wear: 0.1 }); });
    // Life of the alley: bulbs, washing, pots, tyres, stones and weeds at the foot of the walls.
    parts.garland(b, [WEST.x + WEST.w / 2, WEST.h + 0.1, 6.4], [EAST.x - EAST.w / 2, 5.4, 7.6], 0.8);
    parts.garland(b, [WEST.x + WEST.w / 2, WEST.h + 0.1, -2.8], [EAST.x - EAST.w / 2, 5.6, -3], 0.7);
    b.tube([[WEST.x + WEST.w / 2, 3.1, 8.6], [0.2, 2.75, 9.2], [EAST.x - EAST.w / 2, 3.3, 9.4]], 0.02, 5, { color: P.iron, kind: 'cloth', ghost: true });
    for (const [x, w, tint] of [[-1.9, 0.8, P.red], [-0.9, 0.55, P.chalk], [0, 0.9, P.turquoise], [1.2, 0.7, P.chalk], [2.2, 0.75, P.gold]] as const) parts.cloth(b, [[x - w / 2, 2.8, 9.15], [x + w / 2, 2.8, 9.2], [x + w / 2, 1.75, 9.3], [x - w / 2, 1.7, 9.2]], 0.06, tint);
    for (const [x, z, plant] of [[-2.5, 7.4, 'agave'], [2.7, 9.6, 'cactus'], [-2.4, -6.6, 'tuft'], [2.9, -3.6, 'agave'], [2.6, 5.6, 'agave'], [-8.6, -6.4, 'cactus']] as const) parts.pot(b, [x, 0, z], b.between(0.5, 0.75), plant);
    b.at([-8.8, 0, -4.4], 0, () => parts.tyres(b, 3));
    b.at([-9.2, 0, -8.6], 0.4, () => parts.barrel(b)); b.at([-9.9, 0, -9.2], 0, () => parts.barrel(b, P.rust));
    for (const [x, z, r] of [[-10.6, -11.8, 1], [-11.6, -10.2, 0.6], [6.2, -9.4, 0.85], [11.8, -6.2, 1.2], [-9.4, 9.2, 1.1], [3.8, -17.4, 0.75], [5.2, -16.8, 0.45], [-5.4, -18.6, 0.9]]) b.at([x, 0, z], b.between(0, 6), () => boulder(b, r));
    for (const [x, z] of [[-3.4, -7.6], [3.2, -8.2], [-8.6, 7.8], [10.6, -8.4], [5, -15.2]]) b.at([x, 0, z], 0, () => rubble(b, 0.9, 8, 0.17));
    for (let k = 0; k < 70; k++) { const x = b.between(-13, 15), z = b.between(-21, 14); if (x > -4 && x < 4.2 && z > -17 && z < 12 && b.random() < 0.85) continue; if ((x > -8.4 && x < -2.8 && z > -3 && z < 7) || (x > 3.4 && x < 11 && z > -6 && z < 9.6) || (x > -8 && x < -2.9 && z > -12 && z < -7)) continue; parts.tuft(b, [x, -0.03, z], b.between(0.22, 0.6), b.pick([P.sage, P.bread, P.lime])); }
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
    this.chest = kit.things.add('chest', local(-1.85, 0.02, -4.9));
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
