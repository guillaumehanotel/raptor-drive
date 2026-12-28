import * as THREE from 'three';
import { FoldingBridge, hook, switchAt, vent, type Kit, type Switch } from '../../adventure';
import { Objective } from '../../adventure/objective';
import type { Builder } from '../../architecture/mesh';
import * as parts from '../../architecture/parts';
import type { Stage } from '../stage';
import { CANYON } from './canyon-land';
import { Clock } from './clock';

const P = parts.PAINT;
const HOIST = 4.7; // m each way from the middle of the tower: out of its deck, one sees it from the foot
export const TOWER = { x: -9, z: 69, top: 7.6, half: 5.1 };
export const RING = { x: -3, y: 13, z: 24 };
const DISC = { x: 5.5, z: 81.5, high: 5.6 }, START = { z: -128 }, FINISH = 170;

/** What holds the ring: a lattice crane on the island, its jib over the void, a load on its tail. */
export function drawLeap(b: Builder): void {
  const mast = { x: 15, z: 55 }, long = Math.hypot(RING.x - mast.x, RING.z - mast.z), heading = Math.atan2(RING.x - mast.x, RING.z - mast.z), top = 20;
  const lattice = (length: number, half: number, step: number) => { // upright, from the origin
    for (const x of [-half, half]) for (const z of [-half, half]) b.at([x, 0, z], 0, () => b.box(0.17, length, 0.17, { color: P.gold, kind: 'metal', bevel: 0.03, wear: 0.15 }));
    for (let y = 0, k = 0; y < length - step * 0.6; y += step, k++) for (let side = 0; side < 4; side++) b.at([0, 0, 0], (side * Math.PI) / 2, () => {
      const s = k % 2 ? -1 : 1;
      b.tube([[-half * s, y, half], [half * s, y + step, half]], 0.045, 5, { color: P.gold, kind: 'metal', ghost: true });
      b.tube([[-half, y, half], [half, y, half]], 0.05, 5, { color: P.gold, kind: 'metal', ghost: true });
    });
  };
  b.at([mast.x, -0.3, mast.z], heading, () => {
    b.box(4.6, 1.1, 4.6, { color: P.stone, kind: 'stone', bevel: 0.16, loose: 0.03 }, 0.3);
    b.at([0, 1, 0], 0, () => lattice(top - 1, 0.75, 1.9));
    b.at([0, top, 0], 0, () => {
      b.at([0, 0, 0], 0, () => lattice(4.6, 0.5, 1.5));
      b.at([0, 0.4, -7], 0, () => lattice(long + 8.2, 0.55, 1.7), Math.PI / 2);
      for (const [z, y] of [[long * 0.62, 0.95], [-6.4, 0.95]]) for (const x of [-0.4, 0.4]) b.tube([[x * 0.3, 4.6, 0], [x, y, z]], 0.035, 5, { color: P.iron, kind: 'metal', ghost: true });
      // The cabin, and what weighs behind.
      b.at([1.5, -0.7, 0.7], 0, () => { b.box(1.7, 1.9, 1.9, { color: P.turquoise, kind: 'metal', bevel: 0.08 }, 0.15); b.at([0, 0.75, 0.96], 0, () => b.slab([[-0.62, 0], [0.62, 0], [0.62, 0.8], [-0.62, 0.8]], 0.03, { color: P.glass, kind: 'glass', bevel: 0.01, ghost: true })); b.at([0, 1.9, 0], 0, () => b.box(2, 0.12, 2.2, { color: P.red, kind: 'metal', bevel: 0.04 })); });
      b.at([0, -1.5, -5.8], 0, () => { b.box(1.9, 2.2, 1.7, { color: P.rust, kind: 'metal', bevel: 0.08 }); for (let k = -1; k <= 1; k++) b.at([0, 1.1 + k * 0.55, 0.86], 0, () => b.slab([[-0.8, -0.12], [0, 0.2], [0.8, -0.12], [0.8, 0.1], [0, 0.42], [-0.8, 0.1]], 0.03, { color: P.gold, kind: 'plain', bevel: 0.01, ghost: true })); });
    });
    for (let k = 0; k < 3; k++) b.at([0.95, 1.2, 0], Math.PI / 2, () => parts.ladder(b, top - 2.4));
  });
  // Its cable.
  b.tube([[RING.x, top + 0.2, RING.z], [RING.x, RING.y + 0.75, RING.z]], 0.045, 6, { color: P.iron, kind: 'metal', ghost: true });
  b.at([RING.x, RING.y + 0.35, RING.z], 0, () => { b.box(0.5, 0.75, 0.42, { color: P.red, kind: 'metal', bevel: 0.07, ghost: true }); b.at([0, -0.38, 0], heading, () => b.lathe([[0.3, -0.07], [0.37, -0.05], [0.4, 0], [0.37, 0.05], [0.3, 0.07], [0.26, 0], [0.3, -0.07]], 26, { color: P.gold, kind: 'metal', ghost: true, glow: 0.12 }), Math.PI / 2); });

  // The water tower one lands on: a round floor over the tank, chevrons all around it.
  const { x, z, top: high, half } = TOWER;
  b.at([x, 0, z], 0.2, () => {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2, c = ((k + 1) / 6) * Math.PI * 2, sx = Math.sin(a), cz = Math.cos(a);
      b.at([sx * 3.1, -0.4, cz * 3.1], a, () => b.box(0.85, 0.75, 0.85, { color: P.stone, kind: 'stone', bevel: 0.1, loose: 0.04 }));
      b.tube([[sx * 3.1, 0.2, cz * 3.1], [sx * 2.75, high - 3.3, cz * 2.75]], 0.17, 9, { color: P.wood, kind: 'wood', wear: 0.25 });
      for (const [y0, y1] of [[0.6, high - 3.6], [high - 3.6, 0.6]]) b.tube([[sx * 3, y0, cz * 3], [Math.sin(c) * 2.95, y1, Math.cos(c) * 2.95]], 0.06, 6, { color: P.plank, kind: 'wood', ghost: true });
    }
    b.lathe([[0, high - 3.5], [3.15, high - 3.5], [3.2, high - 3.4], [3.2, high - 0.45], [3.1, high - 0.35]], 34, { color: P.turquoise, kind: 'metal', wear: 0.1 });
    for (const y of [high - 3.3, high - 2.05, high - 0.7]) b.lathe([[3.2, y - 0.07], [3.29, y - 0.05], [3.29, y + 0.05], [3.2, y + 0.07]], 34, { color: P.rust, kind: 'metal', ghost: true });
    for (let k = 0; k < 14; k++) b.at([0, high - 2.7, 0], (k / 14) * Math.PI * 2, () => b.at([0, 0, 3.23], 0, () => b.slab([[-0.7, -0.38], [0, 0.32], [0.7, -0.38], [0.7, 0], [0, 0.7], [-0.7, 0]], 0.03, { color: k % 2 ? P.gold : P.red, kind: 'plain', bevel: 0.008, ghost: true, front: true })));
    // The floor, painted as what one aims at.
    b.lathe([[0, high - 0.32], [half - 0.1, high - 0.32], [half, high - 0.22], [half, high - 0.06], [half - 0.08, high], [half * 0.72, high]], 40, { color: P.red, kind: 'wood', wear: 0.1 });
    b.lathe([[half * 0.72, high], [half * 0.72, high + 0.004], [half * 0.4, high + 0.004]], 40, { color: P.chalk, kind: 'wood', wear: 0.15 });
    b.lathe([[half * 0.4, high + 0.004], [half * 0.4, high + 0.008], [0, high + 0.008]], 30, { color: P.gold, kind: 'wood', wear: 0.1 });
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; b.tube([[Math.sin(a) * 3.15, high - 1.1, Math.cos(a) * 3.15], [Math.sin(a) * (half - 0.15), high - 0.32, Math.cos(a) * (half - 0.15)]], 0.06, 6, { color: P.wood, kind: 'wood', ghost: true }); }
    b.at([0, 0, 3.55], 0, () => parts.ladder(b, high - 0.3));
    parts.pipe(b, [[1.2, high - 3.4, 0], [1.2, 0.7, 0], [6.4, 0.7, 0], [6.4, -0.5, 0]], 0.2, P.blue);
  });
  // The hoist one takes when the landing was missed.
  b.at([x + 2.9, high, z - 2.9], -Math.PI / 4, () => {
    b.tube([[0, -0.1, 0], [0, 2.95, 0.05]], 0.11, 8, { color: P.wood, kind: 'wood', wear: 0.2 }); b.tube([[0, 2.85, 0.5], [0, 3.05, -2.75]], 0.1, 8, { color: P.wood, kind: 'wood', wear: 0.2 }); b.tube([[0, 1.7, 0.02], [0, 2.95, -1.25]], 0.06, 7, { color: P.plank, kind: 'wood', ghost: true });
    b.tube([[0, 3, -2.55], [0, 2.52, -2.55]], 0.03, 6, { color: P.iron, kind: 'metal', ghost: true });
    b.at([0, 2.3, -2.55], 0, () => b.lathe([[0.19, -0.05], [0.24, 0], [0.19, 0.05], [0.14, 0], [0.19, -0.05]], 20, { color: P.gold, kind: 'metal', ghost: true }), Math.PI / 2);
  });

  // Both gates of the road.
  for (const gate of [START.z + 26, FINISH]) b.at([0, 0, gate], 0, () => {
    for (const s of [-1, 1]) b.at([s * 6, -0.3, 0], 0, () => { b.box(1, 1.2, 1, { color: P.stone, kind: 'stone', bevel: 0.12, loose: 0.03 }); b.tube([[0, 0.8, 0], [0, 6.6, 0]], 0.17, 9, { color: P.wood, kind: 'wood', wear: 0.2 }); parts.tyres(b, 0); });
    b.at([0, 6, 0], 0, () => b.box(13.6, 0.3, 0.3, { color: P.wood, kind: 'wood', bevel: 0.05, loose: 0.03 }));
    parts.cloth(b, [[-5, 6, 0.1], [5, 6, 0.1], [5, 4.5, 0.25], [-5, 4.5, 0.25]], 0.08, gate > 0 ? P.turquoise : P.red);
    for (let k = -4; k <= 4; k++) b.at([k * 1.1, 5.05, 0.3], 0, () => b.slab([[-0.42, -0.2], [0, 0.2], [0.42, -0.2], [0.42, 0.06], [0, 0.46], [-0.42, 0.06]], 0.02, { color: P.gold, kind: 'cloth', bevel: 0.004, ghost: true }));
  });
  // Chevrons that announce the rim, on both sides of the way.
  for (const [px, pz, yaw] of [[-7.4, -7, 0.25], [7.4, -7, -0.25], [-8, -30, 0.1], [8, -30, -0.1]]) b.at([px, 0, pz], yaw + Math.PI, () => {
    for (const s of [-1.1, 1.1]) b.tube([[s, -0.4, 0], [s, 1.7, 0]], 0.08, 7, { color: P.wood, kind: 'wood' });
    b.at([0, 0.75, 0.06], 0, () => b.slab([[-1.5, 0], [1.5, 0], [1.5, 0.8], [-1.5, 0.8]], 0.07, { color: P.gold, kind: 'wood', bevel: 0.02 }));
    for (let k = -1; k <= 1; k++) b.at([k * 0.95, 1.15, 0.14], 0, () => b.slab([[-0.28, -0.32], [0.06, -0.32], [0.34, 0], [0.06, 0.32], [-0.28, 0.32], [0, 0]], 0.02, { color: P.red, kind: 'plain', bevel: 0.004, ghost: true }), 0, Math.PI / 2);
  });
}

type Step = 'ride' | 'fly' | 'swing' | 'glide' | 'shoot' | 'whistle' | 'cross' | 'done';
const GOALS: Record<Step, string> = { ride: 'Prendre le canyon à pleine vitesse', fly: 'S’éjecter, puis s’accrocher à la grue', swing: 'Lâcher en montant', glide: 'Se poser sur la citerne', shoot: 'Retourner le disque', whistle: 'Siffler le véhicule', cross: 'Traverser le second pont', done: '' };

/** « Le saut du convoyeur » : at full speed off the rim, a crane, a poncho, a water tower, a shot, two bridges, and the vehicle that comes when it is called. */
export class Leap {
  step: Step = 'ride';
  readonly bridges: [FoldingBridge, FoldingBridge];
  readonly disc: Switch;
  readonly clock: Clock;
  readonly goal: Objective;
  falls = 0;
  on = false;
  private low = 0;
  private readonly spot = new THREE.Vector3();

  constructor(private readonly stage: Stage, private readonly kit: Kit) {
    const { terrain } = stage, at = (x: number, z: number) => new THREE.Vector3(x, terrain.height(x, z), z);
    hook(kit.belt, new THREE.Vector3(RING.x, RING.y, RING.z), { reach: 34 });
    // From the ground of the island, for who missed the floor.
    hook(kit.belt, new THREE.Vector3(TOWER.x + HOIST, TOWER.top + 2.3, TOWER.z - HOIST), { perch: new THREE.Vector3(TOWER.x + 1.6, TOWER.top + 0.05, TOWER.z - 1.6), reach: 14 });
    vent(stage, { at: new THREE.Vector3(-4, -CANYON.deep + 1, 37), radius: 9, height: CANYON.deep + 12, lift: 10 });
    vent(stage, { at: new THREE.Vector3(-6, -CANYON.deep + 1, 96), radius: 7, height: CANYON.deep + 9, lift: 9 });
    this.bridges = [
      new FoldingBridge(stage, { from: at(0, CANYON.isle + 0.4), to: at(0, CANYON.near - 0.6), wide: 7.6 }),
      new FoldingBridge(stage, { from: at(0, CANYON.back - 0.4), to: at(0, CANYON.far + 0.8), wide: 7.6, time: 3.8 }),
    ];
    for (const one of this.bridges) stage.ground.decks.push(one.deck);
    this.disc = switchAt(kit, { at: at(DISC.x, DISC.z), heading: Math.atan2(TOWER.x - DISC.x, TOWER.z - DISC.z), high: DISC.high, radius: 0.85, onSwitch: () => { for (const one of this.bridges) one.unfold(); this.go('whistle'); } });
    kit.recall.road({ points: [at(0, -150), at(0, -10), at(0, CANYON.near + 0.5), at(0, CANYON.isle), at(0, 60), at(0, CANYON.back), at(0, CANYON.far), at(0, 180)], open: () => this.bridges[0].across, through: (_, z) => (z > CANYON.near - 6 && z < CANYON.isle + 7) || (z > CANYON.back - 3 && z < CANYON.far + 6), garage: { at: at(0, -52), heading: 0 } });
    this.clock = new Clock('jpl-tools.leap');
    this.goal = new Objective(stage);
    stage.add({ after: (dt) => this.after(dt), update: () => this.clock.draw(this.on && this.step !== 'ride') });
  }

  private readonly marks: Partial<Record<Step, THREE.Vector3>> = { ride: new THREE.Vector3(0, 2, -2), fly: new THREE.Vector3(RING.x, RING.y, RING.z), glide: new THREE.Vector3(TOWER.x, TOWER.top + 1, TOWER.z), shoot: new THREE.Vector3(DISC.x, DISC.high + 1.6, DISC.z), cross: new THREE.Vector3(0, 3, FINISH) };
  go(step: Step): void { this.step = step; this.goal.set(this.on ? GOALS[step] : '', this.on ? this.marks[step] ?? null : null); if (step === 'whistle') this.marks.whistle = undefined; }

  /** Back to the road, at the wheel. */
  start(): void {
    const { stage, stage: { hero } } = this;
    this.on = true;
    for (const one of this.bridges) one.set(0);
    this.disc.set(false, true);
    this.ride();
    this.clock.reset();
    void hero;
    stage.setMode('drive');
  }
  private ride(): void {
    const { stage, stage: { hero, vehicle } } = this;
    this.kit.recall.coming = false;
    hero.parked.comes = null;
    stage.place(0, START.z, 0);
    if (hero.out) { hero.stand(this.spot.set(3, stage.terrain.height(3, START.z), START.z), 0); stage.setMode('drive'); }
    stage.follow.resume();
    void vehicle;
    this.go('ride');
  }

  private after(dt: number): void {
    if (!this.on) return;
    const { stage: { hero, vehicle, sound }, kit: { grapple }, step } = this, { x, y, z } = hero.position, inside = Math.abs(x) < 10;
    if (step === 'ride') { if (hero.driving && inside && z > START.z + 26 && this.clock.stopped) this.clock.go(); if (hero.out && z > -40) this.go('fly'); }
    else if (step !== 'done') this.clock.tick(dt);
    if (step === 'ride' && !this.clock.stopped) this.clock.tick(dt);
    if (step === 'fly' && grapple.phase === 'hung') this.go('swing');
    if ((step === 'swing' || step === 'fly') && grapple.phase !== 'hung' && hero.out && z > 28 && y > 0) this.go('glide');
    if (step === 'glide' && hero.state === 'walking' && hero.character.grounded && Math.hypot(x - TOWER.x, z - TOWER.z) < TOWER.half + 0.4 && y > TOWER.top - 0.6) { this.go('shoot'); sound.play('latch', null, 0.6, 20, 1.3); }
    if (step === 'whistle' && this.bridges[0].across && hero.driving && z > CANYON.isle - 2) this.go('cross');
    if (step === 'cross' && hero.driving && z > FINISH) { this.clock.stop(); this.go('done'); this.goal.set(''); sound.play('horn', null, 0.5, 40, 1.3); }
    // At the bottom: back to where it makes sense to try again. The bridges stay as they are.
    const deep = y < -10 && (hero.driving ? vehicle.speed < 4 || y < -18 : hero.state === 'walking' || hero.state === 'ball' || y < -19) && hero.state !== 'gliding' && hero.state !== 'held';
    this.low = deep ? this.low + dt : 0;
    if (this.low > 0.7) {
      this.low = 0;
      this.falls++;
      if (this.bridges[0].across) { hero.stand(this.spot.set(-3, this.stage.terrain.height(-3, 60), 60), 0); this.stage.mode = 'walk'; } else this.ride();
    }
  }
}
