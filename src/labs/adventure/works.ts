import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { type Carry, type Hitch, inspect, Lever, Valve, type Winch } from '../../adventure/tools';
import { fetchModel, parseModel } from '../../loading';
import type { Stage } from '../stage';
import { Build, PAINT, type Paint } from './build';
import { BASIN, LAND, type Yard } from './yard';

interface Home { body: RAPIER.RigidBody; at: THREE.Vector3; turn: THREE.Quaternion; fixed?: boolean }
const SHED = { x: 31, z: 20 };
export const SCRAP = { x: 38, z: -10, half: 3.2 };
export const TANK = { x: -30.5, z: -2 };

/** What is pulled, carried, opened: to the left of the way, with the vehicle; the tank and its basin to the right. */
export class Works {
  readonly crates: RAPIER.RigidBody[] = [];
  heavy!: RAPIER.RigidBody;
  door!: RAPIER.RigidBody;
  wreck!: RAPIER.RigidBody;
  valve!: Valve;
  /** m/s of the lift. */
  readonly lift = { y: 0, wanted: 0 };
  private readonly homes: Home[] = [];

  private constructor(private readonly stage: Stage, private readonly yard: Yard, private readonly winch: Winch, private readonly carry: Carry) {}

  static async build(stage: Stage, yard: Yard, winch: Winch, carry: Carry): Promise<Works> {
    const works = new Works(stage, yard, winch, carry);
    works.pulling();
    works.shed();
    works.tank();
    works.hoist();
    await works.car();
    return works;
  }

  /** Everything where it was. */
  reset(): void {
    if (this.carry.load) this.carry.release(false);
    this.winch.clear();
    for (const { body, at, turn, fixed } of this.homes) {
      body.setBodyType(fixed ? RAPIER.RigidBodyType.Fixed : RAPIER.RigidBodyType.Dynamic, true);
      body.setTranslation(at, true);
      body.setRotation(turn, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    }
    this.stage.place(14, -4, 0);
  }
  private home(body: RAPIER.RigidBody, fixed = false): RAPIER.RigidBody {
    const t = body.translation(), r = body.rotation();
    this.homes.push({ body, at: new THREE.Vector3(t.x, t.y, t.z), turn: new THREE.Quaternion(r.x, r.y, r.z, r.w), fixed });
    return body;
  }

  private crate(x: number, y: number, z: number, size: number, mass: number, paint: Paint, yaw = 0): RAPIER.RigidBody {
    const b = new Build(), edge = size * 0.11, half = size / 2;
    b.box(paint, size - 0.03, size - 0.03, size - 0.03, { y: 0.015 - half });
    for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(PAINT.timber, edge, size, edge, { x: sx * (half - edge / 2), y: -half, z: sz * (half - edge / 2), ghost: true });
    for (const y of [-half, half - edge]) for (const s of [1, -1]) b.box(PAINT.timber, size, edge, edge, { y, z: s * (half - edge / 2), ghost: true }).box(PAINT.timber, edge, edge, size, { x: s * (half - edge / 2), y, ghost: true });
    const { body } = this.yard.mobile(b, RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y + half + 0.02, z).setRotation(new THREE.Quaternion().setFromAxisAngle(UP, yaw)).setAngularDamping(0.6).setCanSleep(true), mass);
    body.userData = 'wood';
    this.home(body);
    this.winch.hitch({ kind: 'loose', at: new THREE.Vector3(), body, local: new THREE.Vector3(0, half * 0.55, 0), name: 'à la caisse' });
    return body;
  }

  private pulling(): void {
    const { stage, winch } = this, b = new Build();
    for (const [x, z, s, yaw] of [[17.5, 6, 0.62, 0.2], [18.6, 7.2, 0.62, 0.9], [18, 9, 0.62, -0.3], [20.2, 6.4, 0.55, 0.5]] as const) {
      const body = this.crate(x, LAND.height(x, z), z, s, 17, s < 0.6 ? PAINT.cobalt : PAINT.yellow, yaw);
      this.crates.push(body);
      this.carry.add({ body, half: new THREE.Vector3(s / 2, s / 2, s / 2) });
    }
    this.heavy = this.crate(25, LAND.height(25, 5), 5, 1.15, 160, PAINT.red, 0.15);
    // Bollards: what does not move.
    for (const [x, z] of [[23, -8], [36, 6]] as const) {
      b.pole(PAINT.iron, 0.2, 1.3, { x, y: -0.3, z }, 0.17, 12).pole(PAINT.warning, 0.21, 0.3, { x, y: 0.35, z, ghost: true }, 0.21, 12).pole(PAINT.iron, 0.27, 0.12, { x, y: 1, z, ghost: true }, 0.27, 12);
      winch.hitch({ kind: 'loose', at: new THREE.Vector3(x, 0.85, z), name: 'au poteau', shy: true });
    }
    // Where the wreck should go.
    const { x, z, half } = SCRAP;
    for (const s of [1, -1]) b.box(PAINT.warning, half * 2, 0.05, 0.3, { x, y: 0.02, z: z + s * half, ghost: true }).box(PAINT.warning, 0.3, 0.05, half * 2, { x: x + s * half, y: 0.02, z, ghost: true });
    b.settle(stage.scene, stage.world);
    // The drum, under the bumper.
    const { vehicle } = stage, { max, min } = vehicle.extent;
    winch.hitch({ kind: 'loose', at: new THREE.Vector3(), body: vehicle.chassis, local: new THREE.Vector3(0, min.y + 0.62, max.z + 0.02), collider: vehicle.chassis.collider(0), name: 'au pare-chocs', drum: true, shy: true });
  }

  /** A shed whose door of tin only gives way to the winch. */
  private shed(): void {
    const { stage, winch, yard } = this, { x, z } = SHED, b = new Build(), wide = 5, deep = 4.5, high = 3, gap = 2.5;
    for (const s of [1, -1]) {
      b.box(PAINT.rose, 0.3, high + 0.4, deep, { x: x + (s * wide) / 2, y: -0.4, z });
      b.box(PAINT.rose, (wide - gap) / 2, high + 0.4, 0.3, { x: x + s * (gap / 2 + (wide - gap) / 4), y: -0.4, z: z - deep / 2 });
    }
    b.box(PAINT.rose, wide + 0.3, high + 0.4, 0.3, { x, y: -0.4, z: z + deep / 2 }).box(PAINT.rose, gap, 0.5, 0.3, { x, y: high - 0.5, z: z - deep / 2 });
    b.box(PAINT.tin, wide + 0.9, 0.07, deep + 0.9, { x, y: high - 0.02, z, pitch: 0.03 });
    b.settle(stage.scene, stage.world);
    this.carry.add({ body: this.crates[this.crates.push(this.crate(x, 0.02, z + 0.8, 0.55, 14, PAINT.green, 0.3)) - 1], half: new THREE.Vector3(0.275, 0.275, 0.275) });
    const sheet = new Build().box(PAINT.tin, gap + 0.24, 2.5, 0.07, { y: -1.25 }).box(PAINT.iron, gap + 0.24, 0.1, 0.12, { y: -0.7, z: -0.03, ghost: true }).box(PAINT.iron, gap + 0.24, 0.1, 0.12, { y: 0.6, z: -0.03, ghost: true }).ring(PAINT.ring, 0.16, 0.035, { y: 0.05, z: -0.1 });
    const door = this.door = yard.mobile(sheet, RAPIER.RigidBodyDesc.fixed().setTranslation(x, 1.3, z - deep / 2 - 0.2), 70).body;
    door.userData = 'metal';
    this.home(door, true);
    winch.hitch({
      kind: 'loose', at: new THREE.Vector3(), body: door, local: new THREE.Vector3(0, 0.05, -0.12), name: 'à la porte',
      pulled: (force) => {
        if (door.isDynamic() || force < DOOR) return;
        door.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
        stage.sound.play('gun-metal-2', door.translation() as THREE.Vector3, 0.9, 50, 0.6);
        stage.sound.play('rattle', door.translation() as THREE.Vector3, 0.8, 50, 0.8);
      },
    });
  }

  /** A tank on stilts, its pipe, and the basin that the valve fills. */
  private tank(): void {
    const { stage } = this, { x, z } = TANK, b = new Build();
    for (const sx of [1, -1]) for (const sz of [1, -1]) b.pole(PAINT.timber, 0.11, 3.7, { x: x + sx, y: -0.5, z: z + sz }, 0.1, 7);
    b.box(PAINT.timber, 2.7, 0.14, 2.7, { x, y: 3.1, z }).pole(PAINT.tin, 1.15, 1.9, { x, y: 3.24, z }, 1.15, 22).shape(PAINT.rust, new THREE.ConeGeometry(1.35, 0.6, 22), { x, y: 5.4, z });
    b.pole(PAINT.pipe, 0.09, 2.6, { x: x + 1.5, y: 0.9, z, ghost: true }).pole(PAINT.pipe, 0.09, 1.5, { x: x + 1.5, y: 0.95, z, roll: -Math.PI / 2, ghost: true }).pole(PAINT.pipe, 0.09, 0.5, { x: x + 1.5, y: 3.45, z, roll: Math.PI / 2, ghost: true });
    b.pole(PAINT.iron, 0.05, 0.4, { x: x + 1.5, y: 1.25, z, pitch: -Math.PI / 2, ghost: true });
    b.settle(stage.scene, stage.world);
    const wheel = new Build().ring(PAINT.red, 0.24, 0.032).box(PAINT.iron, 0.46, 0.04, 0.03, { y: -0.02 }).box(PAINT.iron, 0.04, 0.46, 0.03, { y: -0.23 }).mesh();
    wheel.position.set(x + 1.5, 1.25, z - 0.42);
    stage.scene.add(wheel);
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.13, 1, 10, 6, true), new THREE.MeshStandardMaterial({ name: 'Jet', color: '#7fc6d6', transparent: true, opacity: 0.75, roughness: 0.15 }));
    jet.geometry.translate(0, -0.5, 0);
    jet.position.set(x + 3, 0.95, z);
    jet.scale.y = 1.35;
    jet.visible = false;
    const pool = new THREE.Mesh(new THREE.CircleGeometry(BASIN.radius * 0.86, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ name: 'Bassin', color: '#2f7f86', transparent: true, opacity: 0.82, roughness: 0.08, metalness: 0.1 }));
    pool.position.set(BASIN.x, -1, BASIN.z);
    pool.receiveShadow = true;
    stage.scene.add(jet, pool);
    let flow = 0, drawn = 0;
    this.valve = new Valve(stage, wheel, new THREE.Vector3(x + 1.5, 0.9, z - 0.5), (open) => { flow = open; });
    stage.add({ update: (dt) => {
      jet.visible = flow > 0.03;
      jet.scale.x = jet.scale.z = Math.sqrt(flow);
      BASIN.wet = THREE.MathUtils.clamp(BASIN.wet + dt * (flow > 0.03 ? flow / 5 : -1 / 40), 0, 1);
      if (jet.visible) stage.sound.loop('jet', 'water', jet.position, 0.35 * flow, 22, 1.1);
      pool.visible = BASIN.wet > 0.02;
      pool.position.y = -BASIN.deep - 0.02 + 0.32 * BASIN.wet;
      if (stage.hero.state === 'rooted') return; // the ground is built again: it would pull his roots out
      if (Math.abs(BASIN.wet - drawn) > 0.12 || (BASIN.wet === 1 && drawn < 1) || (!BASIN.wet && drawn)) { drawn = BASIN.wet; stage.ground.refresh(BASIN.x, BASIN.z, 1.6 * BASIN.radius); }
    } });
    inspect(stage, new THREE.Vector3(x, 0.8, z + 1.4), () => (BASIN.wet > 0.9 ? 'Citerne n° 3. Le bassin est plein.' : 'Citerne n° 3. Il reste de l’eau dedans.'));
  }

  /** A platform and its lever, against the wall of the house. */
  private hoist(): void {
    const { stage, yard, lift } = this, x = 6.32, z = 33, top = 5.4, b = new Build();
    for (const s of [1, -1]) b.box(PAINT.iron, 0.16, top + 2.4, 0.16, { x: x + 1.2, y: -0.3, z: z + s * 1.15 });
    b.box(PAINT.iron, 0.2, 0.2, 2.6, { x: x + 1.2, y: top + 2, z, ghost: true }).box(PAINT.iron, 0.14, 1, 0.14, { x: x + 0.2, y: -0.1, z: z - 1.9 });
    b.settle(stage.scene, stage.world);
    const deck = yard.mobile(new Build().box(PAINT.green, 2.1, 0.14, 2.1, { y: -0.14 }).box(PAINT.warning, 2.1, 0.1, 0.06, { y: -0.12, z: 1.05, ghost: true }).box(PAINT.warning, 2.1, 0.1, 0.06, { y: -0.12, z: -1.05, ghost: true }), RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, 0.16, z)).body;
    const stick = new Build().pole(PAINT.iron, 0.03, 0.6).shape(PAINT.red, new THREE.SphereGeometry(0.075, 12, 8), { y: 0.62 }).mesh();
    stick.position.set(x + 0.2, 0.88, z - 1.9);
    stage.scene.add(stick);
    const lever: Lever = new Lever(stage, stick, stick.position, () => (lever.on ? 'Descendre' : 'Monter'), (on) => { lift.wanted = on ? 1 : 0; });
    const aboard = new THREE.Vector3(x, 0.16, z);
    stage.actions.add({ at: aboard, reach: 0.95, weight: 0.8, label: () => (lift.y > 0.5 ? 'Descendre' : 'Monter'), ready: () => lift.y === lift.wanted, run: () => lever.set(!lever.on) });
    stage.add({ step: (dt) => {
      const before = lift.y;
      lift.y = THREE.MathUtils.clamp(lift.y + Math.sign(lift.wanted - lift.y) * Math.min(Math.abs(lift.wanted - lift.y), dt / 3.4), 0, 1);
      if (lift.y !== before) stage.sound.loop('hoist', 'whirr', deck.translation() as THREE.Vector3, 0.25, 20, 0.6);
      aboard.y = 0.16 + (top - 0.1) * lift.y;
      deck.setNextKinematicTranslation(aboard);
    }, after: () => { // what rises under his feet is one step ahead of him: he would sink into it
      const { character } = stage.hero, { at } = character;
      if (lift.y === lift.wanted || !stage.hero.out || Math.abs(at.x - x) > 1.2 || Math.abs(at.z - z) > 1.2 || at.y > aboard.y + 0.015 || at.y < aboard.y - 0.3) return;
      at.y = aboard.y + 0.03;
      character.nudge();
    } });
  }

  /** The wreck: an old model of the game, without its wheels, in one mesh of rust. */
  private async car(): Promise<void> {
    const { scene } = await fetchModel('gti.glb').then(parseModel), b = new Build(), size = new THREE.Box3(), into = new THREE.Vector3();
    scene.updateMatrixWorld(true);
    const parts: { geometry: THREE.BufferGeometry; paint: Paint }[] = [];
    scene.traverse((one) => {
      if (!(one instanceof THREE.Mesh) || /wheel_|handwheel/.test(`${one.name} ${one.parent?.name}`)) return;
      const name = (one.material as THREE.Material).name, from = one.geometry.index ? one.geometry.toNonIndexed() : one.geometry as THREE.BufferGeometry, p = from.attributes.position, geometry = new THREE.BufferGeometry();
      if (/Vitres|Phare|Pneus|Jantes/.test(name)) return;
      const at = new Float32Array(p.count * 3), uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) {
        into.fromBufferAttribute(p, i).applyMatrix4(one.matrixWorld).toArray(at, i * 3);
        size.expandByPoint(into);
        uv.set([into.x + into.z * 1.3, into.y * 1.4 + into.z * 0.3], i * 2);
      }
      geometry.setAttribute('position', new THREE.BufferAttribute(at, 3));
      geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geometry.computeVertexNormals();
      parts.push({ geometry, paint: /Carrosserie/.test(name) ? FADED : PAINT.iron });
    });
    const middle = size.getCenter(new THREE.Vector3()), half = size.getSize(new THREE.Vector3()).multiplyScalar(0.5), low = -half.y;
    for (const { geometry, paint } of parts) b.shape(paint, geometry.translate(-middle.x, -middle.y, -middle.z));
    b.colliders.push(RAPIER.ColliderDesc.cuboid(half.x * 0.96, half.y * 0.5, half.z * 0.97).setTranslation(0, low + half.y * 0.5, 0).setFriction(0.45), RAPIER.ColliderDesc.cuboid(half.x * 0.72, half.y * 0.5, half.z * 0.5).setTranslation(0, half.y * 0.45, -half.z * 0.12));
    const body = this.wreck = this.yard.mobile(b, RAPIER.RigidBodyDesc.dynamic().setTranslation(30, half.y + LAND.height(30, -3) + 0.04, -3).setRotation(new THREE.Quaternion().setFromAxisAngle(UP, 2.3)).setAngularDamping(1.2), 900).body;
    body.userData = 'metal';
    this.home(body);
    for (const s of [1, -1]) this.winch.hitch({ kind: 'loose', at: new THREE.Vector3(), body, local: new THREE.Vector3(0, low + 0.4, s * (half.z + 0.02)), name: 'à l’épave', grasp: 2.5 } satisfies Hitch);
    inspect(this.stage, this.spot = new THREE.Vector3(), 'Une 205. Le compteur est resté à 187 412 km.', 1.6);
    let home = false;
    this.stage.add({ after: () => {
      this.spot.copy(body.translation() as THREE.Vector3);
      const inside = Math.abs(this.spot.x - SCRAP.x) < 2 && Math.abs(this.spot.z - SCRAP.z) < 2;
      if (inside && !home) { this.stage.say('L’épave est rangée.'); this.stage.sound.play('latch', this.spot, 0.6, 40, 0.6); }
      home = inside;
    } });
  }
  private spot = new THREE.Vector3();
}
const UP = new THREE.Vector3(0, 1, 0), FADED: Paint = { matter: 'metal', color: '#7c9a96' };
const DOOR = 8000; // N the hinges bear
