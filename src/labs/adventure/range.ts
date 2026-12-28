import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Health } from '../../adventure/health';
import { inspect, type Mark, type Quills } from '../../adventure/tools';
import type { Stage } from '../stage';
import { Build, PAINT } from './build';
import { LAND, type Yard } from './yard';

export const RANGE = { x: -20, z: -26 };
interface Dummy { group: THREE.Group; at: THREE.Vector3; mark: Mark; hits: number; fall: number; down: number; axis: THREE.Vector3; shake: number }

/** Behind the start: a bell, targets that turn over, dummies of straw, a mill that strikes back, and a switch one only reaches by a bounce. */
export class Range {
  readonly dummies: Dummy[] = [];
  bell = 0;
  flipped = 0;
  /** 0..1, of the grille over the spring. */
  open = 0;
  switched = false;
  /** s the mill stands still. */
  readonly hub = new THREE.Vector3();
  jam = 0;
  private readonly plates: { mesh: THREE.Object3D; turn: number; wanted: number }[] = [];

  constructor(private readonly stage: Stage, private readonly yard: Yard, private readonly quills: Quills, private readonly health: Health) {
    const b = new Build(), hard = new Build();
    this.targets(b);
    this.ring(b);
    this.corner(b, hard);
    for (let i = 0; i < 3; i++) this.dummy(RANGE.x - 9 + i * 2.6, RANGE.z + 5 - i * 1.2);
    this.mill();
    b.settle(stage.scene, stage.world);
    hard.settle(stage.scene, stage.world, quills.hard);
  }

  reset(): void { this.switched = false; this.jam = 0; for (const one of this.dummies) { one.down = 0; one.hits = 0; } }

  /** Three boards on a rail. Struck, they show their other side. */
  private targets(b: Build): void {
    const { stage } = this, x = RANGE.x + 1, z = RANGE.z - 6;
    b.box(PAINT.timber, 7, 0.14, 0.14, { x, y: 2.5, z }).box(PAINT.timber, 0.16, 3, 0.16, { x: x - 3.4, y: -0.4, z }).box(PAINT.timber, 0.16, 3, 0.16, { x: x + 3.4, y: -0.4, z });
    for (let i = -1; i <= 1; i++) {
      const board = new Build().shape(PAINT.cream, new THREE.CylinderGeometry(0.55, 0.55, 0.05, 28).rotateX(Math.PI / 2)).shape(PAINT.red, new THREE.CylinderGeometry(0.36, 0.36, 0.06, 24).rotateX(Math.PI / 2)).shape(PAINT.cream, new THREE.CylinderGeometry(0.17, 0.17, 0.07, 18).rotateX(Math.PI / 2)).shape(PAINT.green, new THREE.CylinderGeometry(0.56, 0.56, 0.02, 28).rotateX(Math.PI / 2), { z: -0.04 }).mesh();
      board.position.set(x + i * 2.1, 1.75, z + 0.02);
      stage.scene.add(board);
      const plate = { mesh: board, turn: 0, wanted: 0 };
      this.plates.push(plate);
      this.quills.mark({ at: board.position.clone(), radius: 0.56, struck: () => { plate.wanted += Math.PI; this.flipped++; stage.sound.play('latch', board.position, 0.6, 40, 1.4); } });
    }
    stage.add({ update: (dt) => { for (const one of this.plates) { one.turn += (one.wanted - one.turn) * (1 - Math.exp(-9 * dt)); one.mesh.rotation.y = one.turn; } } });
  }

  private ring(b: Build): void {
    const { stage } = this, x = RANGE.x + 8, z = RANGE.z - 4, high = 4.6;
    b.pole(PAINT.timber, 0.15, high + 0.8, { x: x - 0.95, y: -0.5, z }, 0.12, 8).pole(PAINT.timber, 0.15, high + 0.8, { x: x + 0.95, y: -0.5, z }, 0.12, 8).box(PAINT.timber, 2.6, 0.2, 0.2, { x, y: high + 0.2, z });
    const profile = [[0.02, 0], [0.14, -0.02], [0.2, -0.12], [0.24, -0.42], [0.33, -0.62], [0.42, -0.7], [0.36, -0.7], [0.2, -0.45]].map(([r, y]) => new THREE.Vector2(r, y));
    const bell = new Build().shape(PAINT.brass, new THREE.LatheGeometry(profile, 24)).shape(PAINT.iron, new THREE.SphereGeometry(0.075, 10, 8), { y: -0.7 }).mesh();
    bell.position.set(x, high + 0.2, z);
    stage.scene.add(bell);
    let swing = 0, rate = 0;
    const way = new THREE.Vector3();
    this.quills.mark({ at: new THREE.Vector3(x, high - 0.25, z), radius: 0.42, struck: (from) => { this.bell++; way.copy(from).normalize(); rate += 5; stage.sound.play('latch', bell.position, 1, 120, 0.42); stage.sound.play('gun-metal-3', bell.position, 0.9, 120, 0.5); } });
    stage.add({ update: (dt) => { rate += (-30 * swing - 0.9 * rate) * dt; swing += rate * dt; bell.rotation.set(-swing * way.z * 0.7, 0, swing * way.x * 0.7); } });
  }

  /** The switch looks at a wall of brick: only a spine sent back by the tin gets to it. It opens the spring. */
  private corner(b: Build, hard: Build): void {
    const { stage } = this, x = RANGE.x + 14.5, z = RANGE.z - 3.5;
    b.box(PAINT.ochre, 3.4, 2.9, 0.35, { x, y: -0.4, z }).box(PAINT.cream, 3.6, 0.12, 0.5, { x, y: 2.5, z });
    hard.box(PAINT.tin, 3.2, 2.7, 0.08, { x: x + 3.4, y: -0.1, z: z - 2.3, yaw: -0.495 });
    b.box(PAINT.timber, 0.12, 2.9, 0.12, { x: x + 3.45, y: -0.4, z: z - 2.42 });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), new THREE.MeshStandardMaterial({ name: 'Interrupteur', color: '#d8402c', emissive: '#ff3a1e', emissiveIntensity: 0.7, roughness: 0.4 }));
    lamp.position.set(x + 0.4, 1.25, z - 0.33);
    stage.scene.add(lamp);
    b.box(PAINT.iron, 0.6, 0.6, 0.12, { x: x + 0.4, y: 0.95, z: z - 0.2, ghost: true }).pole(PAINT.pipe, 0.045, 3.4, { x: x + 0.1, y: 0.35, z: z - 0.24, roll: Math.PI / 2, ghost: true });
    this.quills.mark({ at: lamp.position, radius: 0.42, by: 'spine', ready: () => !this.switched, struck: () => { this.switched = true; stage.sound.play('latch', lamp.position, 0.8, 50, 0.7); } });
    // The spring under its grille.
    const px = x - 4.6, pz = z + 0.8, spring = new THREE.Vector3(px, LAND.height(px, pz), pz);
    b.pole(PAINT.stone, 0.95, 0.75, { x: px, y: -0.2, z: pz }, 0.95, 20);
    const water = new THREE.Mesh(new THREE.CircleGeometry(0.74, 28).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ name: 'Source', color: '#2fa0b4', roughness: 0.08 })), grille = new Build();
    water.position.set(px, spring.y + 0.57, pz);
    for (let i = -3; i <= 3; i++) grille.box(PAINT.iron, 0.06, 0.05, 2 * Math.sqrt(0.9 - (i * 0.24) ** 2), { x: i * 0.24 + 0.92 });
    const lid = grille.ring(PAINT.iron, 0.93, 0.045, { x: 0.92, y: 0.02, pitch: Math.PI / 2 }).mesh();
    lid.position.set(px - 0.92, spring.y + 0.6, pz);
    stage.scene.add(water, lid);
    this.health.well({ at: spring, radius: 2.3, rate: 1.4, ready: () => this.open > 0.6 });
    const { material } = lamp;
    stage.add({ update: (dt) => {
      this.open += (Number(this.switched) - this.open) * (1 - Math.exp(-3 * dt));
      lid.rotation.z = 1.9 * this.open;
      material.color.set(this.switched ? '#3fae5a' : '#d8402c');
      material.emissive.set(this.switched ? '#2fff6a' : '#ff3a1e');
    } });
    inspect(stage, spring, () => (this.open > 0.5 ? 'De l’eau fraîche.' : 'La grille est fermée. Un tuyau part vers le mur, là-bas.'), 1.8);
  }

  private dummy(x: number, z: number): void {
    const { stage } = this, y = LAND.height(x, z), b = new Build();
    b.pole(PAINT.timber, 0.05, 1.75, {}, 0.045, 6).pole(PAINT.straw, 0.24, 0.66, { y: 0.62, ghost: true }, 0.2, 12).shape(PAINT.straw, new THREE.SphereGeometry(0.19, 14, 10), { y: 1.5 });
    b.pole(PAINT.timber, 0.035, 1.3, { x: 0.65, y: 1.15, roll: Math.PI / 2, ghost: true }, 0.035, 6).pole(PAINT.canvas, 0.26, 0.14, { y: 0.9, ghost: true }, 0.25, 12).shape(PAINT.rust, new THREE.ConeGeometry(0.3, 0.24, 14), { y: 1.74 });
    const group = new THREE.Group();
    group.add(b.mesh());
    group.position.set(x, y, z);
    group.rotation.y = 0.4 * Math.sin(x * 9);
    stage.scene.add(group);
    const one = this.dummies[this.dummies.push({ group, at: new THREE.Vector3(x, y + 1, z), hits: 0, fall: 0, down: 0, axis: new THREE.Vector3(1, 0, 0), shake: 0 } as unknown as Dummy) - 1], turned = group.quaternion.clone(), lean = new THREE.Quaternion();
    const strike = (way: THREE.Vector3, force: number) => {
      one.axis.set(way.z, 0, -way.x).normalize();
      one.shake = 1;
      one.hits += force;
      stage.sound.play('cloth', one.at, 0.5, 30, 0.8);
      if (one.hits >= 3) { one.down = 5; one.hits = 0; stage.sound.play('creak', one.at, 0.6, 30, 1); }
    };
    one.mark = this.quills.mark({ at: one.at, radius: 0.36, ready: () => one.down <= 0, struck: (way) => strike(way, 1) });
    const ball = new RAPIER.Ball(0.45);
    stage.add({
      step: () => { // a crate thrown at it
        if (one.down > 0) return;
        stage.world.intersectionsWithShape(one.at, NO_TURN, ball, (other) => {
          const body = other.parent(), v = body?.isDynamic() ? body.linvel() : null;
          if (v && Math.hypot(v.x, v.y, v.z) > 3) { strike(WAY.set(v.x, 0, v.z), 3); return false; }
          return true;
        });
      },
      update: (dt) => {
        one.down -= dt;
        one.fall += (Number(one.down > 0) - one.fall) * (1 - Math.exp(-(one.down > 0 ? 6 : 3) * dt));
        one.shake *= Math.exp(-4 * dt);
        group.quaternion.copy(lean.setFromAxisAngle(one.axis, 1.48 * one.fall + 0.16 * one.shake * Math.sin(performance.now() / 32))).multiply(turned);
      },
    });
  }

  /** Two padded arms that turn: they spill his water. A spine in the hub jams them. */
  private mill(): void {
    const { stage, yard, health } = this, x = RANGE.x - 6, z = RANGE.z - 6.5, y = LAND.height(x, z), long = 2.5;
    const arms = new Build().pole(PAINT.warning, 0.24, 1.75, {}, 0.2, 12);
    for (const s of [1, -1]) arms.pole(PAINT.timber, 0.06, long, { x: 0, y: 0.85, roll: (s * -Math.PI) / 2, ghost: true }, 0.06, 7).pole(PAINT.canvas, 0.2, 0.9, { x: s * (long - 0.95), y: 0.85, roll: (s * -Math.PI) / 2, ghost: true }, 0.2, 12);
    const { body } = yard.mobile(arms, RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y, z)), hub = this.hub.set(x, y + 1.45, z), tip = new THREE.Vector3(), turn = new THREE.Quaternion();
    let angle = 0, speed = 0;
    this.quills.mark({ at: hub, radius: 0.32, keeps: true, body, local: new THREE.Vector3(0, 1.45, 0), ready: () => this.jam <= 0, struck: () => { this.jam = 6; stage.sound.play('creak', hub, 0.9, 40, 0.8); } });
    stage.add({ step: (dt) => {
      this.jam -= dt;
      speed += ((this.jam > 0 ? 0 : 2.1) - speed) * (1 - Math.exp(-(this.jam > 0 ? 9 : 1.5) * dt));
      angle += speed * dt;
      body.setNextKinematicRotation(turn.setFromAxisAngle(UP, angle));
      const p = stage.hero.position, dx = p.x - x, dz = p.z - z, away = Math.hypot(dx, dz);
      if (speed < 0.8 || away > long + 0.3 || p.y - y > 0.95) return;
      // Across the arm, m: the arm lies along (cos a, -sin a).
      const c = Math.cos(angle), s = Math.sin(angle), across = Math.abs(dx * s + dz * c);
      if (across < 0.42) health.hurt(1, tip.set(p.x - (s * speed) * Math.sign(dx * c - dz * s) * -1, p.y, p.z - (c * speed) * Math.sign(dx * c - dz * s) * -1));
    } });
  }
}
const UP = new THREE.Vector3(0, 1, 0), WAY = new THREE.Vector3(), NO_TURN = { x: 0, y: 0, z: 0, w: 1 };
