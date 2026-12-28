import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Model } from '../../architecture/model';
import { CAR, CARS, ENGINE, LEAN, PANES, pane, RAIL_TOP, STEP, TENDER } from './plan';

const NEAR = 24, LEAVE = 29; // m, as in src/quarter/ensemble.ts, for things that never stay where they are
const UP = new THREE.Vector3(0, 1, 0), SIDE = new THREE.Vector3(1, 0, 0), AHEAD = new THREE.Vector3(0, 0, 1), V = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), M = new THREE.Matrix4();

type Block = [x: number, y: number, z: number, hx: number, hy: number, hz: number];
/** One wide step half way up: he climbs both by himself (src/adventure/tools/climb.ts); treads for feet would be too narrow for his body. */
/** Thick enough for the feelers of his climb (0.30 and 0.75 m over his feet) never to pass both over and under it. */
const step = (side: number, x: number, z: number, half: number): Block => [side * (x + 0.38), STEP - 0.2, z, 0.38, 0.2, half];
/** What stops people in a car, wheels against it, ropes over it: boxes, middle then half sizes. */
function* solids(k: number): Generator<Block> {
  const sides = [-1, 1];
  if (k === 0) {
    const { cab: [z0, z1], floor, wide, roof, nose, boiler } = ENGINE, mid = (z0 + z1) / 2, half = (z1 - z0) / 2;
    yield [0, floor - 0.12, z0 - 0.75, 0.75, 0.09, 0.75]; // the plate over the gap
    yield [0, floor - 0.32, (z0 + nose) / 2 - 0.35, 1.25, 0.32, (nose - z0) / 2 + 0.35];
    yield [0, boiler.y, (z1 + nose) / 2, boiler.r * 0.86, boiler.r * 0.86, (nose - z1) / 2]; // the boiler
    yield [0, 0.7, 1, 1.0, 0.5, 5];
    yield [0, 4.2, 4.35, 0.4, 0.9, 0.4];
    for (const s of sides) { yield [s * wide, floor + 0.5, mid + 0.55, 0.07, 0.5, half - 0.55]; yield [s * wide, roof - 0.2, mid, 0.07, 0.15, half]; }
    yield [0, roof + 0.2, mid, 1.55, 0.12, half + 0.35];
    for (const s of sides) yield step(s, 1.25, z0 + 0.5, 0.48);
    return;
  }
  if (k === 1) {
    const { half, top, step } = TENDER;
    yield [0, top / 2 + 0.3, 0.35, 1.35, top / 2 - 0.3, half - 0.35];
    yield [0, step / 2 + 0.3, -half + 0.0, 0.8, step / 2 - 0.3, 0.45];
    yield [0, step / 2 + 0.3, half + 0.47, 0.8, step / 2 - 0.3, 0.45]; // from the kitchen, the same
    yield [0, top + 0.12, TENDER.hatch[2], 0.42, 0.12, 0.42];
    for (const s of sides) yield [s * 1.02, top + 0.28, 2.4, 0.32, 0.28, 1.85]; // the wood
    for (const s of sides) for (const e of sides) yield [s * 1.3, 1.6, e * (half + 1), 0.05, 0.5, 0.95]; // nobody falls off
    yield [0, 1.05, -half - 1, 1.35, 0.1, 1.05]; yield [0, 1.05, half + 1, 1.35, 0.1, 1.05];
    return;
  }
  const { half, end, floor, high, wide, wall, door, doorHigh, stairs: [s0, s1] } = CAR, w = wide + wall, { sill, h } = PANES;
  yield [0, floor - 0.22, 0, w, 0.22, s0];
  yield [0, 0.7, 0, 0.7, 0.35, 5];
  for (const s of sides) {
    yield [0, floor - 0.32, s * (s0 + s1) / 2, 0.98, 0.32, (s1 - s0) / 2 + 0.01];
    yield [0, floor - 0.22, s * (s1 + end) / 2, w, 0.22, (end - s1) / 2];
    yield [s * (wide + wall / 2), floor + sill / 2, 0, wall / 2, sill / 2, half];
    yield [s * (wide + wall / 2), floor + sill + h + (high - sill - h) / 2, 0, wall / 2, (high - sill - h) / 2, half];
for (let n = 0; n <= PANES.count; n++) { const from = n ? pane(n - 1) + PANES.w / 2 : -half, to = n < PANES.count ? pane(n) - PANES.w / 2 : half; yield [s * (wide + wall / 2), floor + sill + h / 2, (from + to) / 2, wall / 2, h / 2, (to - from) / 2]; }
    // The ends, with their door.
    for (const x of sides) yield [x * (door / 2 + (w - door / 2) / 2), floor + high / 2, s * half, (w - door / 2) / 2, high / 2, wall / 2];
    yield [0, floor + doorHigh + (high - doorHigh) / 2, s * half, door / 2, (high - doorHigh) / 2, wall / 2];
    // The rails of the platform, and its steps on both sides.
    for (const x of sides) {
      yield [x * w, floor + 0.5, s * ((s1 + end) / 2), 0.04, 0.5, (end - s1) / 2 - 0.02];
      yield [x * (0.68 + (w - 0.68) / 2), floor + 0.5, s * (end - 0.06), (w - 0.68) / 2, 0.5, 0.04];
      yield step(x, 0.98, s * (s0 + s1) / 2, (s1 - s0) / 2 - 0.02);
    }
  }
  yield [0, floor + high + 0.22, 0, w + 0.05, 0.08, end - 0.1];
  yield [0, floor + high + 0.42, 0, 0.75, 0.14, half];
}
const WHEELS = (k: number): number[] => (k === 0 ? [-2.0, -0.1, 1.8] : [-4.7, -3.1, 3.1, 4.7]);

/** A car of the train: its drawing, its wheels, and what one stands on. It goes where `stand` says. */
export class Car {
  readonly group = new THREE.Group();
  readonly body: RAPIER.RigidBody;
  yaw = 0;
  private close = false;
  private readonly at = new THREE.Vector3(); private readonly turn = new THREE.Quaternion();
  private readonly was = new THREE.Vector3(); private readonly turned = new THREE.Quaternion();
  private readonly axles: THREE.InstancedMesh[] = [];
  private readonly radius: number;
  private rolled = NaN;

  constructor(readonly k: number, private readonly world: RAPIER.World, readonly near: Model, readonly far: Model, wheel: Model) {
    this.group.add(near.group, far.group);
    near.group.visible = false;
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
    for (const [x, y, z, hx, hy, hz] of solids(k)) world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(0.8), this.body);
    this.radius = k ? 0.44 : 0.78;
    for (const mesh of wheel.group.children as THREE.Mesh[]) {
      const own = new THREE.InstancedMesh(mesh.geometry, mesh.material, WHEELS(k).length);
      own.customDepthMaterial = mesh.customDepthMaterial; own.castShadow = own.receiveShadow = true; own.frustumCulled = false;
      this.axles.push(own); this.group.add(own);
    }
  }
  /** `lean`: rad toward the road, on the rail of the other side. */
  stand(x: number, y: number, z: number, yaw: number, pitch: number, lean: number): void {
    this.yaw = yaw;
    this.turn.setFromAxisAngle(UP, yaw).multiply(Q.setFromAxisAngle(SIDE, pitch));
    this.at.set(x, y + RAIL_TOP, z);
    if (!lean) return;
    this.at.add(V.set(LEAN.pivot * (1 - Math.cos(lean)), LEAN.pivot * Math.sin(lean), 0).applyQuaternion(this.turn));
    this.turn.multiply(Q2.setFromAxisAngle(AHEAD, -lean));
  }
  before(): void { this.was.copy(this.at); this.turned.copy(this.turn); }
  /** At once, where `stand` said. */
  settle(): void { this.before(); this.body.setTranslation(this.at, false); this.body.setRotation(this.turn, false); this.group.position.copy(this.at); this.group.quaternion.copy(this.turn); this.group.updateMatrixWorld(true); }
  go(): void { if (this.was.distanceToSquared(this.at) < 1e-12 && this.turned.angleTo(this.turn) < 1e-7 && !this.stirred) return; this.stirred = !(this.was.distanceToSquared(this.at) < 1e-12 && this.turned.angleTo(this.turn) < 1e-7); this.body.setNextKinematicTranslation(this.at); this.body.setNextKinematicRotation(this.turn); }
  private stirred = false;
  draw(alpha: number, run = 0, eye?: THREE.Vector3): void {
    this.group.position.lerpVectors(this.was, this.at, alpha); this.group.quaternion.slerpQuaternions(this.turned, this.turn, alpha);
    if (eye) { V.copy(eye); this.local(V, V); const gap = Math.hypot(Math.max(0, Math.abs(V.x) - 1.5), Math.max(0, V.y - 4), Math.max(0, Math.abs(V.z) - CARS.pitch / 2)), next = gap < (this.close ? LEAVE : NEAR); if (next !== this.close) { this.close = next; this.near.group.visible = next; this.far.group.visible = !next; } }
    if (run === this.rolled) return;
    this.rolled = run;
    for (const own of this.axles) { for (const [n, z] of WHEELS(this.k).entries()) own.setMatrixAt(n, M.compose(V.set(0, this.radius, z), Q.setFromAxisAngle(SIDE, run / this.radius + (this.k ? n * 0.7 : 0)), ONE)); own.instanceMatrix.needsUpdate = true; }
  }
  /** From the frame of the car to the world, as it is drawn now. */
  spot(x: number, y: number, z: number, to: THREE.Vector3): THREE.Vector3 { return to.set(x, y, z).applyQuaternion(this.group.quaternion).add(this.group.position); }
  local({ x, y, z }: { x: number; y: number; z: number }, to: THREE.Vector3): THREE.Vector3 { return to.set(x, y, z).sub(this.group.position).applyQuaternion(Q2.copy(this.group.quaternion).conjugate()); }
  get triangles(): number { return (this.close ? this.near : this.far).triangles; }
  dispose(): void { this.world.removeRigidBody(this.body); for (const own of this.axles) own.dispose(); }
}

/** Something on its own: a rock, a beam, a suitcase; without a world, only its drawing. Its middle at the origin. */
export class Thing {
  readonly group: THREE.Group;
  readonly body!: RAPIER.RigidBody;
  readonly collider!: RAPIER.Collider;
  held = false;
  private readonly was = new THREE.Vector3(); private readonly turned = new THREE.Quaternion();
  constructor(private readonly world: RAPIER.World | null, readonly model: Model, readonly half: readonly [number, number, number] | null = null, mass = 1, friction = 0.8) {
    this.group = model.group;
    if (!world) return;
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setLinearDamping(0.05).setAngularDamping(0.5).setCcdEnabled(true));
    this.body.userData = half ? 'wood' : 'rock';
    const points = model.builder.solid.position, shape = half ? RAPIER.ColliderDesc.roundCuboid(half[0] - 0.03, half[1] - 0.03, half[2] - 0.03, 0.03) : RAPIER.ColliderDesc.convexHull(Float32Array.from({ length: Math.floor(points.length / 21) * 3 }, (_, n) => points[Math.floor(n / 3) * 21 + (n % 3)]))!;
    this.collider = world.createCollider(shape.setMass(mass).setFriction(friction), this.body);
  }
  put([x, y, z, a, b, c, d]: readonly number[]): void { this.body.setTranslation({ x, y, z }, true); this.body.setRotation({ x: a, y: b, z: c, w: d }, true); this.body.setLinvel({ x: 0, y: 0, z: 0 }, true); this.body.setAngvel({ x: 0, y: 0, z: 0 }, true); this.before(); this.draw(1); }
  before(): void { const t = this.body.translation(), q = this.body.rotation(); this.was.set(t.x, t.y, t.z); this.turned.set(q.x, q.y, q.z, q.w); }
  draw(alpha: number): void { const t = this.body.translation(), q = this.body.rotation(); this.group.position.lerpVectors(this.was, V.set(t.x, t.y, t.z), alpha); this.group.quaternion.slerpQuaternions(this.turned, Q.set(q.x, q.y, q.z, q.w), alpha); }
  spot(x: number, y: number, z: number, to: THREE.Vector3): THREE.Vector3 { const t = this.body.translation(), q = this.body.rotation(); return to.set(x, y, z).applyQuaternion(Q.set(q.x, q.y, q.z, q.w)).add(V.set(t.x, t.y, t.z)); }
  get triangles(): number { return this.model.triangles; }
  dispose(): void { if (this.world && this.body) this.world.removeRigidBody(this.body); }
}
