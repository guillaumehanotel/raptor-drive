import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Blood } from '../../blood';
import type { Body } from '../body';
import type { Blueprint } from '../blueprint';
import { breedOf } from '../breed';
import { Carcass, limbs } from '../carcass';

const V = THREE.Vector3;
const STEP = 1 / 60;
const BULLET = { speed: 8.5, lift: 0.8 }; // m/s of a body thrown by a shot, as in the game
/** The pick-up of the game, as a box: m, and how high its bumper meets a body. */
const TRUCK = { wide: 2.05, tall: 1.5, long: 5.4, clearance: 0.3, bumper: 0.62 };
/** The saps of the three families, as the game stains the ground with them. */
const SAPS = [0x5a1408, 0x6f7a2a, 0x9c1d55, 0x9a6a1c, 0xb89a4a];
const MARKS = 240;

export type Side = 'front' | 'flank' | 'back';
export interface Outcome {
  /** What was done, and to which piece. */
  trial: string;
  struck: string;
  pieces: number;
  /** How many things it wore came off. */
  shed: number;
  joints: number;
  /** m from where it stood, at the furthest; m above the ground, at the highest. */
  far: number;
  high: number;
  /** s until nothing moves any more, or null while it still does. */
  rest: number | null;
}

/** A creature and what holds it, as the trials need them. */
export interface Subject { body: Body; blueprint: Blueprint }

/**
 * What happens to a creature of the laboratory when something hits it: the same articulated body as in the game, on flat
 * ground, hit by a box the size of the pick-up, by a bullet, or dropped. The time of the trial is the one given to `step`.
 */
export class Trial {
  readonly group = new THREE.Group();
  outcome: Outcome | null = null;
  private doll?: Carcass;
  private subject?: Subject;
  private readonly home = new V();
  private readonly truck: THREE.Group;
  private readonly chassis: RAPIER.RigidBody;
  private coming?: { speed: number; direction: THREE.Vector3; hit: boolean; left: number };
  private readonly marks: THREE.InstancedMesh;
  private marked = 0;
  private late = 0;
  private age = 0;
  private readonly blood: Blood;

  /** Rapier has to be started once before anything physical exists. */
  static async open(): Promise<Trial> {
    await RAPIER.init();
    return new Trial(new RAPIER.World({ x: 0, y: -9.81, z: 0 }));
  }

  private constructor(private readonly world: RAPIER.World) {
    world.timestep = STEP;
    // Wide enough for what a pick-up at 300 km/h sends sliding: several hundred meters, with nothing in the way.
    // Deep, as the ground is: under a plate one metre thick, what the truck squeezes at 300 km/h came out below.
    world.createCollider(RAPIER.ColliderDesc.cuboid(5000, 25, 5000).setTranslation(0, -25, 0).setFriction(0.9));
    this.chassis = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -50, 0));
    world.createCollider(RAPIER.ColliderDesc.cuboid(TRUCK.wide / 2, (TRUCK.tall - TRUCK.clearance) / 2, TRUCK.long / 2).setFriction(0.3), this.chassis);
    this.truck = truck();
    this.truck.visible = false;
    const stain = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    this.marks = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), stain, MARKS);
    this.marks.count = 0;
    this.marks.frustumCulled = false;
    this.group.add(this.truck, this.marks);
    // What the body leaves where it lands and slides: the laboratory only keeps a stain of the right sap.
    const land = (at: THREE.Vector3, _velocity: THREE.Vector3, strength = 0.5, sap = 0) => this.stain(at, 0.14 + 0.3 * strength, sap);
    const slide = (from: THREE.Vector3, to: THREE.Vector3, sap = 0) => this.stain(from.clone().lerp(to, 0.5), 0.1, sap);
    this.blood = { land, slide } as unknown as Blood;
  }

  /** Something is on its way or the creature is down: it is no longer posed by its own walk. */
  get busy(): boolean { return !!this.doll || !!this.coming; }
  get down(): boolean { return !!this.doll; }
  /** Where the body is now, once it is down. */
  get at(): { x: number; y: number; z: number } | null { return this.doll?.position() ?? null; }

  private stain(at: THREE.Vector3, radius: number, sap: number): void {
    const k = this.marked++ % MARKS, matrix = new THREE.Matrix4().makeScale(radius, 1, radius * (0.7 + 0.6 * Math.random())).setPosition(at.x, 0.003 + 0.0002 * k, at.z);
    this.marks.setMatrixAt(k, matrix);
    this.marks.setColorAt(k, new THREE.Color(SAPS[sap] ?? SAPS[0]));
    this.marks.count = Math.min(MARKS, this.marked);
    this.marks.instanceMatrix.needsUpdate = true;
    if (this.marks.instanceColor) this.marks.instanceColor.needsUpdate = true;
  }

  private take(subject: Subject): void {
    this.reset();
    this.subject = subject;
    this.home.copy(subject.body.root.position);
  }

  /** The pick-up arrives at `kmh` on the creature: head-on, on its flank or from behind. */
  crash(subject: Subject, kmh: number, side: Side = 'front'): void {
    this.take(subject);
    const speed = kmh / 3.6, yaw = subject.body.root.rotation.y + (side === 'front' ? Math.PI : side === 'flank' ? -Math.PI / 2 : 0);
    const direction = new V(Math.sin(yaw), 0, Math.cos(yaw)), from = Math.max(7, Math.min(40, speed * 0.9)) + TRUCK.long / 2;
    this.coming = { speed, direction, hit: false, left: 0.5 };
    this.place(this.home.clone().addScaledVector(direction, -from), yaw);
    this.truck.visible = true;
    this.outcome = null;
    this.begin(`Choc à ${Math.round(kmh)} km/h`);
  }

  /** Let go from `height` m, leaning. */
  fall(subject: Subject, height = 2.2): void {
    this.take(subject);
    const { root } = subject.body;
    root.position.y = height;
    root.rotation.x = 0.55;
    root.updateMatrixWorld(true);
    this.begin(`Chute de ${height.toFixed(1)} m`);
    this.knock(subject.blueprint.design.heart.clone().applyMatrix4(root.matrixWorld), new V(0, -1, 0), new V(0.25, -0.6, 0.4), false);
  }

  /** A bullet at `point`, along `direction` (length 1): the one that brings it down. */
  shot(subject: Subject, point: THREE.Vector3, direction: THREE.Vector3): void {
    this.take(subject);
    const thrown = direction.clone().multiplyScalar(BULLET.speed);
    thrown.y = Math.max(thrown.y, 0) + BULLET.lift;
    this.begin('Tir');
    this.stain(point.clone().addScaledVector(direction, 0.4), 0.12, breedOf(subject.blueprint).sap);
    this.knock(point, direction, thrown, false);
  }

  private begin(trial: string): void {
    this.age = 0;
    this.outcome = { trial, struck: '', pieces: 0, shed: 0, joints: 0, far: 0, high: 0, rest: null };
  }

  /** Down: the bones are handed over to the physics. The piece nearest to `point` takes the hit. */
  private knock(point: THREE.Vector3, normal: THREE.Vector3, velocity: THREE.Vector3, vehicle: boolean): void {
    const { body, blueprint } = this.subject!, { design } = blueprint, breed = breedOf(blueprint);
    const list = limbs(body.root, design, body.skeleton.bones);
    let index = 0, near = Infinity;
    list.forEach(({ center }, k) => { const d = center.distanceToSquared(point); if (d < near) { near = d; index = k; } });
    const joints = this.world.impulseJoints.len();
    const local = vehicle ? point.clone().sub(new V().copy(this.chassis.translation())).setY(point.y) : point.clone().sub(body.root.position);
    // Once thrown, it is no longer where three.js would look for it to decide whether it is in the picture.
    body.near.frustumCulled = body.mid.frustumCulled = false;
    this.doll = new Carcass(this.world, body.root, design, { limbs: list, index, local, point: point.clone(), normal: normal.clone(), carry: new V(), wheel: false }, velocity, { heavy: breed.heavy, sap: breed.sap, bounce: breed.bounce });
    Object.assign(this.outcome!, { struck: this.doll.struck, pieces: this.doll.size, shed: this.doll.shed, joints: this.world.impulseJoints.len() - joints });
  }

  private place(at: THREE.Vector3, yaw: number): void {
    const y = TRUCK.clearance + (TRUCK.tall - TRUCK.clearance) / 2, turn = { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) };
    this.chassis.setTranslation({ x: at.x, y, z: at.z }, true);
    this.chassis.setRotation(turn, true);
    this.truck.position.set(at.x, 0, at.z);
    this.truck.rotation.y = yaw;
  }

  /** `dt` s of the trial: slowed down or paused by whoever calls. */
  step(dt: number): void {
    if (!this.busy) return;
    for (this.late += dt; this.late >= STEP; this.late -= STEP) {
      const coming = this.coming;
      if (coming) {
        const { direction, speed } = coming, at = new V().copy(this.chassis.translation()).addScaledVector(direction, speed * STEP);
        this.chassis.setNextKinematicTranslation({ x: at.x, y: at.y, z: at.z });
        this.truck.position.set(at.x, 0, at.z);
        const { blueprint, body } = this.subject!, breed = breedOf(blueprint);
        // The bumper reaches the body: the same test as in the game, a box grown by the girth of the creature.
        const gap = new V().copy(body.root.position).sub(at).dot(direction) - TRUCK.long / 2;
        if (!coming.hit && gap < Math.max(blueprint.design.long, blueprint.design.wide) * 0.8) {
          coming.hit = true;
          if (speed >= breed.sturdy) {
            const point = new V().copy(body.root.position).addScaledVector(direction, -Math.max(0.1, gap)).setY(Math.min(TRUCK.bumper, blueprint.design.tall * 0.8));
            this.knock(point, direction, direction.clone().multiplyScalar(speed), true);
          } else {
            // Too slow to knock it down: in the game it steps aside.
            this.outcome!.struck = `rien : sous ${Math.round(breed.sturdy * 3.6)} km/h, le véhicule l’écarte sans la faucher`;
            coming.left = 0.4;
          }
        }
        // It drives on for a moment, then brakes: where it stops tells how far the body went beyond it.
        if (coming.hit && (coming.left -= STEP) <= 0) {
          coming.speed *= 0.93;
          if (coming.speed < 0.3) {
            this.coming = undefined;
            // Stopped, its box leaves the ground: this one weighs nothing and yields to nothing, and what it stops on is
            // pressed into the ground for ever, where a real pick-up would rest on it. The drawing stays where it stopped.
            this.chassis.setTranslation({ x: at.x, y: -50, z: at.z }, true);
            if (!this.doll) this.reset();
          }
        }
      }
      const doll = this.doll;
      doll?.before(new V().copy(doll.position()));
      this.world.step();
      if (!doll) continue;
      doll.age += STEP;
      this.age += STEP;
      doll.contacts(STEP, this.blood);
      const at = doll.position(), outcome = this.outcome!;
      outcome.far = Math.max(outcome.far, Math.hypot(at.x - this.home.x, at.z - this.home.z));
      outcome.high = Math.max(outcome.high, at.y);
      if (outcome.rest === null && this.age > 0.4 && this.still(doll)) outcome.rest = this.age;
    }
    this.doll?.pose(true);
  }

  private still(doll: Carcass): boolean {
    const at = doll.position();
    const moved = this.last ? Math.hypot(at.x - this.last.x, at.y - this.last.y, at.z - this.last.z) / STEP : 9;
    this.last = { x: at.x, y: at.y, z: at.z };
    this.calm = moved < 0.05 ? this.calm + STEP : 0;
    return this.calm > 0.5;
  }
  private last?: { x: number; y: number; z: number };
  private calm = 0;

  /** The creature back on its feet where it stood, the pick-up gone. The stains stay until `clean`. */
  reset(): void {
    if (this.subject) this.subject.body.near.frustumCulled = this.subject.body.mid.frustumCulled = true;
    this.doll?.dispose();
    this.doll = undefined;
    this.coming = undefined;
    this.last = undefined;
    this.calm = this.late = 0;
    this.truck.visible = false;
    this.chassis.setTranslation({ x: 0, y: -50, z: 0 }, true);
    const root = this.subject?.body.root;
    if (root) { root.position.copy(this.home); root.rotation.x = 0; }
    this.subject = undefined;
  }

  clean(): void {
    this.marked = this.marks.count = 0;
  }
}

/** A pick-up as a few boxes: enough to read which way it goes and how big it is next to the creature. */
function truck(): THREE.Group {
  const group = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color: 0xe8e4da, roughness: 0.6 }), dark = new THREE.MeshStandardMaterial({ color: 0x22262a, roughness: 0.8 });
  const box = (w: number, h: number, l: number, x: number, y: number, z: number, material = paint) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    group.add(mesh);
  };
  const { wide, tall, long, clearance } = TRUCK, body = 0.62;
  box(wide, body, long, 0, clearance + body / 2, 0);
  box(wide * 0.92, tall - clearance - body, long * 0.36, 0, clearance + body + (tall - clearance - body) / 2, -long * 0.02, dark);
  box(wide * 1.02, 0.2, 0.18, 0, TRUCK.bumper - 0.1, long / 2 + 0.05, dark);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 18).rotateZ(Math.PI / 2), dark);
    wheel.position.set(x * (wide / 2 - 0.1), 0.42, z * long * 0.31);
    wheel.castShadow = true;
    group.add(wheel);
  }
  return group;
}
