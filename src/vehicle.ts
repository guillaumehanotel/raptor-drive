import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import type { Pod } from './pod';
import type { DriveInput } from './input';
import { Rider, type Seat } from './rider';
import { Lights } from './lights';
import { BodyLean } from './body-lean';
import { FREE, Righting, storedHandling, storeHandling, type Handling } from './handling';
import { bench } from './benchmark';
import { REFERENCE_MASS, tuningOf, type Tuning } from './profiles';
import type { Terrain } from './terrain';
import type { TireMark } from './tracks';

// Model space (three.js, from the Blender export): front = +Z, left = +X, up = +Y,
// origin on the ground under the middle of the truck.
const ALL_CARS = ['landcruiser', 'ranger', 'peugeot', 'tuktuk', 'verona', 'vw', 'teemto', 'multipla', 'batmobile', 'impala', 'sandshark', 'hopper', 'delorean', 'citroen', 'sv650', 'gti', 'nissan', 'forklift', 'boomlift'] as const;
export type Car = typeof ALL_CARS[number];
/** Only those whose files are there: the Dune Hopper's is parked in assets/parked/. The tools that run outside vite.config have no list. */
export const CARS: readonly Car[] = ALL_CARS.filter((car) => typeof MODELS === 'undefined' || `${car}.glb` in MODELS);

/** The box around the body, in metres. `halfZ` when something sticks out of it: the forks, the boom and its basket. */
const BOXES: Partial<Record<Car, { halfX: number; bottom: number; top: number; halfZ?: number }>> = {
  multipla: { halfX: 0.9, bottom: 0.2, top: 1.61 },
  batmobile: { halfX: 1.68, bottom: 0.32, top: 1.4 },
  impala: { halfX: 0.98, bottom: 0.25, top: 1.34 },
  delorean: { halfX: 0.96, bottom: 0.23, top: 1.16 },
  sandshark: { halfX: 0.85, bottom: 0.36, top: 1.24 },
  hopper: { halfX: 0.97, bottom: 0.33, top: 1.7 },
  citroen: { halfX: 0.75, bottom: 0.24, top: 1.5 },
  landcruiser: { halfX: 0.86, bottom: 0.48, top: 2.2, halfZ: 2.57 },
  gti: { halfX: 0.79, bottom: 0.2, top: 1.34 },
  nissan: { halfX: 0.8, bottom: 0.2, top: 1.24 },
  forklift: { halfX: 0.56, bottom: 0.2, top: 1.95, halfZ: 1.18 },
  boomlift: { halfX: 0.95, bottom: 0.38, top: 1.75, halfZ: 1.45 },
};
export const WHEEL_NAMES = ['wheel_FL', 'wheel_FR', 'wheel_RL', 'wheel_RR'] as const;
const FRONT = [true, true, false, false];
const RIDER_TOP = 1.75; // m, the hat on a two-wheeler

export const GRAVITY = 14; // m/s², above 9.81 so jumps feel heavy instead of floaty

const DEG = Math.PI / 180;

const BODY_FRICTION = 0.4;
const NO_KEYS: DriveInput = { throttle: 0, reverse: 0, steer: 0, handbrake: false, boost: false };
const MAX_FELT = 60; // m/s²
const UP = new THREE.Vector3(0, 1, 0);
/** m, to arrive somewhere: nothing overhead up to there, room kept around the body, and height of what the wheels climb. */
const SKY = 60, ROOM = 0.5, STEP = 0.4;
const AXLE = new THREE.Vector3(1, 0, 0);
const ORIGIN = new THREE.Vector3();
const NOSE = new THREE.Vector3(0, 0, 1);
const FLAT = new THREE.Vector3();
const LAUNCH = { full: 4, over: 16 }; // m/s: `launch` counts whole below, no more above
const HURRY = { from: 1.03, slow: 0.5, spin: 2.5 }; // times the boosted top speed, 1/s, rad/s
const DAMPING = 0.05; // 1/s, of the speed
/** Under an arch: that fast at once, whatever the vehicle. `push`: m/s², `settle`: s after which losing half of it is a crash. `align`, `spin`: 1/s and rad/s, how it is kept straight. */
const RUSH = { speed: 666 / 3.6, time: 6.6, push: 600, settle: 0.6, step: 12, align: 9, spin: 7 };
const FOLDING = { after: 0.3, out: 3.5, back: 9 }; // s in the air, then 1/s
const LEAN_CENTER = new THREE.Vector3(0, 0.6, 0); // the body swings around this point, at sill height

/** Center of the steering wheel, and its axis toward the driver: measured on the model. */
const VAN_WHEEL = new THREE.Vector3(0.39, 1.14, 1.83); // where the driver's hands are (rider.ts)

/** The van's model has no steering wheel. */
function plainWheel(): THREE.Group {
  const wheel = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color: 0xe8e0cc, roughness: 0.4 });
  const add = (geometry: THREE.BufferGeometry) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    wheel.add(mesh);
    return mesh;
  };
  add(new THREE.TorusGeometry(0.17, 0.011, 10, 40));
  add(new THREE.CylinderGeometry(0.032, 0.032, 0.03, 20)).rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.007, 0.007, 0.34, 8)).rotation.z = Math.PI / 2;
  // The column goes away from the driver, down to the dashboard.
  const column = add(new THREE.CylinderGeometry(0.014, 0.014, 0.3, 12));
  column.rotation.x = Math.PI / 2;
  column.position.z = -0.15;
  wheel.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), STEERING.axis);
  return wheel;
}

const STEERING = { center: new THREE.Vector3(0.398, 1.188, 0.67), axis: new THREE.Vector3(0, 0.409, -0.9125).normalize(), radius: 0.212, rim: 0.136 };
const ROOF = 1.81; // m, without the aerial
const BODY_WIDTH = 2; // m, without the mirrors
const GLASS = { outside: 0.34, inside: 0.05 }; // opacity of the front windows

interface Snapshot {
  position: THREE.Vector3;
  rotation: THREE.Quaternion;
  wheels: { length: number; steer: number; spin: number }[];
  slip: number;
  roll: number; // of the body on its springs
  pitch: number;
  heave: number;
  handwheel: number; // rad, left positive
}

const emptySnapshot = (): Snapshot => ({
  position: new THREE.Vector3(),
  rotation: new THREE.Quaternion(),
  wheels: WHEEL_NAMES.map(() => ({ length: 0, steer: 0, spin: 0 })),
  slip: 0,
  roll: 0,
  pitch: 0,
  heave: 0,
  handwheel: 0,
});

type Belongs = (corner: THREE.Vector3, hub: THREE.Vector3) => boolean;

const isSteeringWheel: Belongs = (corner, hub) => {
  const offset = corner.clone().sub(hub);
  const along = offset.dot(STEERING.axis);
  const reach = offset.addScaledVector(STEERING.axis, -along).length();
  // The rim is thick; the column behind the hub stays still.
  return along > (reach > STEERING.rim ? -0.072 : -0.042) && along < 0.1 && reach < STEERING.radius;
};

/** Takes a part out of the body, whatever the meshes it shares, and centers it on `hub`. */
function detach(model: THREE.Object3D, hub: THREE.Vector3, belongs: Belongs): THREE.Group {
  const group = new THREE.Group();
  const sources: THREE.Mesh[] = [];
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    if (o instanceof THREE.Mesh) sources.push(o);
  });
  const corner = new THREE.Vector3();
  for (const source of sources) {
    const { index, attributes } = source.geometry as THREE.BufferGeometry;
    if (!index) continue;
    const kept: number[] = [];
    const taken: number[] = [];
    for (let t = 0; t < index.count; t += 3) {
      corner.fromBufferAttribute(attributes.position as THREE.BufferAttribute, index.getX(t)).applyMatrix4(source.matrixWorld);
      (belongs(corner, hub) ? taken : kept).push(index.getX(t), index.getX(t + 1), index.getX(t + 2));
    }
    if (!taken.length) continue;
    const geometry = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(attributes)) geometry.setAttribute(name, attribute);
    geometry.setIndex(taken);
    const part = new THREE.Mesh(geometry, source.material);
    part.applyMatrix4(source.matrixWorld);
    part.position.sub(hub);
    group.add(part);
    if (kept.length) source.geometry.setIndex(kept);
    else source.removeFromParent();
  }
  return group;
}

const wrapAngle = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

export class Vehicle {
  readonly tuning: Tuning;
  /** How far the springs sink under the weight at rest, m. */
  private readonly sag: number;
  readonly chassis: RAPIER.RigidBody;
  readonly controller: RAPIER.DynamicRayCastVehicleController;
  readonly body = new THREE.Group();
  readonly rider?: Rider;
  /** The tuk-tuk's driver: drawn like a rider, without the two-wheeler's balance and camera. */
  readonly driver?: Rider;
  private readonly fork?: THREE.Object3D;
  /** What the fork turns about, when the model tells: it leans back like the real one. Straight up otherwise. */
  private readonly forkAxis: THREE.Vector3 = UP;
  private bank = 0;
  private skim = 0; // 0..1, off the ground but held close to it
  private leap = false; // a real jump
  private judged = false; // whether this flight is long enough for a figure
  private auto = false; // a somersault from the throttle held since the ramp
  private braking = 0; // 0..1, for the airbrakes of the pod
  private readonly crank?: THREE.Object3D;
  /** The Batmobile's front mudguards wrap the tires: they steer with them. */
  private readonly fenders: THREE.Object3D[] = [];
  /** The DeLorean lays its wheels flat in the air, on these arms. */
  private readonly struts?: THREE.Object3D;
  private fold = 0; // 0 = on the road, 1 = in flight
  single(i: number): boolean {
    return !!this.rider || (this.car === 'tuktuk' && i < 2);
  }
  private readonly handwheel: THREE.Object3D;
  private readonly column: THREE.Vector3; // the axis it turns about
  private windows: THREE.Material[] = [];
  /** The body without its wheels, leaning on its springs. */
  readonly shell = new THREE.Group();
  readonly lean: BodyLean;
  /** Acceleration in the axes of the truck, m/s², smoothed over a few steps: what the driver feels. */
  readonly felt = new THREE.Vector3();
  private readonly lastVelocity = new THREE.Vector3();
  private readonly wheels: THREE.Object3D[] = [];
  readonly lights: Lights;
  /** The whole vehicle with its rider, in its own axes. */
  readonly extent: THREE.Box3;
  private readonly wheelBaseQuat: THREE.Quaternion[] = [];
  readonly connections: { x: number; y: number; z: number }[] = [];
  private readonly wheelbase: number;
  private readonly steerQuat = new THREE.Quaternion();
  private readonly spinQuat = new THREE.Quaternion();
  private previous = emptySnapshot();
  private current = emptySnapshot();
  private steer = 0;       // rad, front wheels
  private rearSteer = 0;   // rad, rear wheels, for the vehicle that turns with them
  private hurried = false; // still faster than it can go, from the vehicle it replaced
  private steerShare = 0;  // -1..1, eased keyboard steering
  private driftSide = 0;   // 1 = sliding through a left turn, -1 = right, 0 = not drifting
  /** The boost is held and nothing prevents it. */
  boosting = false;
  /** Same, eased: 0..1, for the effects. */
  boostLevel = 0;
  private boostTime = 0;   // s since the boost started, runs back once released
  /** s left of the stronger boost earned by landing a somersault. */
  megaLeft = 0;
  /** s left at the speed given by an arch. */
  rushLeft = 0;
  /** Somebody drives it: an empty one goes under the arches like anything else. */
  driven = true;
  private readonly before = new THREE.Vector3(NaN); // where it was at the last step
  private flipped = 0;     // rad of somersault since the takeoff, forward and backward cancel out
  private slide = 0;       // 0 = full grip, 1 = fully sliding
  private slip = 0;        // rad, nose angle relative to the direction of travel (positive = nose to the left)
  private travelHeading = 0;
  private airTime = 0;
  private choice: Handling = 'default';
  readonly collider: RAPIER.Collider;
  private readonly setCenterOfMass: (height: number) => void;
  private readonly radius: number;
  // Free handling only
  private readonly armed = { throttle: false, reverse: false, steer: false }; // in the air: the key was pressed there, not on the ramp
  private held = 0;        // s, a key spins the truck in the air
  private tippedTime = 0;  // s spent lying on the side or on the roof
  private righting: Righting | null = null;
  private steadyHeading = 0; // where the camera looks while the truck tumbles
  /** Speed into the ground at the last touchdown, in m/s. Read and cleared by the effects. */
  impact = 0;
  /** Speed at which the suspension hit its stops, in m/s. Read and cleared by the effects. */
  bottomed = 0;
  /** Heading for the camera: partly the direction of travel, so a slide is seen from the side. */
  viewHeading = 0;
  /** Direction the truck points to, as drawn. */
  drawnHeading = 0;

  constructor(model: THREE.Object3D, private readonly world: RAPIER.World, private readonly terrain: Terrain, readonly car: Car, readonly pod: Pod | null = null) {
    this.tuning = tuningOf(car);
    this.sag = GRAVITY / (4 * this.tuning.suspensionStiffness);
    this.lean = new BodyLean(this.tuning);
    const peugeot = car === 'peugeot';
    const bike = car === 'verona' || car === 'sv650';
    const taxi = car === 'tuktuk';
    const van = car === 'vw';
    const sized = BOXES[car];
    if (bike) this.rider = new Rider(car as Seat);
    if (!bike && car !== 'teemto') this.driver = new Rider(car as Seat);
    this.crank = model.getObjectByName('crank');
    this.extent = new THREE.Box3().setFromObject(model);
    if (bike) this.extent.max.y = Math.max(this.extent.max.y, RIDER_TOP);
    const spawn = new THREE.Vector3(0, terrain.height(0, 0) + 1, 0);

    // Pull the wheels out of the model: the rest becomes the body that follows the chassis.
    const hubs: THREE.Vector3[] = [];
    const radii: number[] = [];
    let radius = 0.47;

    // Four suspension rays support the hovercraft without visible wheels.
    if (pod) for (const z of [2.15, -2.15]) for (const x of [1, -1]) hubs.push(new THREE.Vector3(x, radius, z));
    for (const name of pod ? [] : WHEEL_NAMES) {
      // Two suspension rays per tyre keep the bike balanced at walking speed.
      if (this.single(hubs.length) && name.endsWith('R')) {
        const hub = hubs[hubs.length - 1].clone();
        hub.x = -hub.x;
        hubs.push(hub);
        radii.push(radius);
        continue;
      }
      const node = model.getObjectByName(name);
      if (!node) throw new Error(`Missing ${name} in vehicle model`);
      model.updateMatrixWorld(true);
      const hub = new THREE.Vector3().setFromMatrixPosition(node.matrixWorld);
      if (this.single(hubs.length)) hub.x = bike ? 0.21 : 0.09;
      hubs.push(hub);
      const box = new THREE.Box3().setFromObject(node);
      radius = (box.max.y - box.min.y) / 2;
      radii.push(radius);
      node.removeFromParent();
      node.position.set(0, 0, 0);
      this.wheelBaseQuat.push(node.quaternion.clone());
      this.wheels.push(node);
      this.body.add(node);
    }
    const pivot = model.getObjectByName('steering308') ?? model.getObjectByName('handwheel');
    if (bike || taxi) this.fork = model.getObjectByName('fork');
    if (this.fork?.userData.axis) this.forkAxis = new THREE.Vector3(...this.fork.userData.axis as [number, number, number]);
    this.handwheel = pivot ?? (car === 'ranger' ? detach(model, STEERING.center, isSteeringWheel) : new THREE.Group());
    this.column = pivot?.userData.axis ? new THREE.Vector3(...pivot.userData.axis as [number, number, number]) : STEERING.axis;
    if (!pivot) this.handwheel.position.copy(van ? VAN_WHEEL : STEERING.center);
    if (van) this.handwheel.add(plainWheel());
    this.shell.add(model, this.handwheel);
    this.body.add(this.shell);
    this.lights = new Lights(model, bike);
    this.struts = model.getObjectByName('struts');
    if (this.struts) this.struts.visible = false;
    for (const name of ['fender_FL', 'fender_FR']) {
      const fender = model.getObjectByName(name);
      if (!fender) continue;
      this.fenders.push(fender);
      // The glow of a headlight follows it.
      for (const o of [...model.children]) if (o instanceof THREE.Sprite && o.position.z > 0 && o.position.x * fender.position.x > 0) fender.attach(o);
    }
    // The wheels are no longer part of the model.
    this.body.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.castShadow = o.receiveShadow = true;
      if (o.material.name !== 'Vitres') return;
      o.castShadow = false; // the sun comes in
      this.windows.push(o.material);
    });


    // Chassis collider: a box over the wheels, from the sills to the roof.
    const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
    this.chassis = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(spawn.x, spawn.y, spawn.z)
        .setCanSleep(false)
        .setLinearDamping(DAMPING)
        .setAngularDamping(0.4),
    );
    const halfX = pod ? 1.5 : sized ? sized.halfX : taxi ? 0.68 : van ? 0.81 : bike ? 0.235 : peugeot ? 0.93 : BODY_WIDTH / 2;
    const halfZ = sized?.halfZ ? sized.halfZ : car === 'verona' ? 0.84 : bike ? 0.96 : size.z / 2 - 0.1;
    const bottom = pod ? 0.65 : sized ? sized.bottom : taxi || van ? 0.23 : bike ? 0.16 : peugeot ? 0.2 : radius + 0.1;
    const top = pod ? 2.5 : sized ? sized.top : taxi ? 1.91 : van ? 1.88 : bike ? 1.22 : (peugeot ? 1.46 : ROOF) - 0.05;
    const halfY = (top - bottom) / 2;
    // Box inertia, but the center of mass sits at axle height (collider-local), so the
    // truck does not roll over on every turn.
    const m = this.tuning.mass;
    const [w, h, l] = [2 * halfX, 2 * halfY, 2 * halfZ];
    const inertia = { x: (m / 12) * (h * h + l * l), y: (m / 12) * (w * w + l * l), z: (m / 12) * (w * w + h * h) };
    this.radius = radius;
    const centerOfMass = (height: number) => ({ x: 0, y: height - (bottom + halfY), z: 0 });
    this.collider = world.createCollider(
      RAPIER.ColliderDesc.cuboid(halfX, halfY, halfZ)
        .setCollisionGroups(0x0001fffb) // never block the driver with a fallen zombie
        .setTranslation(0, bottom + halfY, 0)
        .setMassProperties(m, centerOfMass(radius), inertia, { x: 0, y: 0, z: 0, w: 1 })
        .setFriction(BODY_FRICTION)
        .setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS)
        .setContactForceEventThreshold(3000 * Math.min(1, m / REFERENCE_MASS)),
      this.chassis,
    );
    this.setCenterOfMass = (height) => this.collider.setMassProperties(m, centerOfMass(height), inertia, { x: 0, y: 0, z: 0, w: 1 });

    this.controller = world.createVehicleController(this.chassis);
    this.controller.indexUpAxis = 1;
    this.controller.setIndexForwardAxis = 2;
    // The springs sink by this much under the weight: wheels then sit where the model has them.
    const { sag } = this;
    this.wheelbase = hubs[0].z - hubs[2].z;
    hubs.forEach((hub, i) => {
      const connection = { x: hub.x, y: hub.y + this.tuning.suspensionRest - sag, z: hub.z };
      this.connections.push(connection);
      this.controller.addWheel(connection, { x: 0, y: -1, z: 0 }, { x: -1, y: 0, z: 0 }, this.tuning.suspensionRest, taxi && i < 2 ? 0.278 : radii[i] ?? radius);
      this.controller.setWheelMaxSuspensionTravel(i, this.tuning.suspensionTravel);
      this.controller.setWheelSuspensionStiffness(i, this.tuning.suspensionStiffness);
      this.controller.setWheelSuspensionCompression(i, this.tuning.suspensionCompression);
      this.controller.setWheelSuspensionRelaxation(i, this.tuning.suspensionRelaxation);
      this.controller.setWheelMaxSuspensionForce(i, this.tuning.maxSuspensionForce);
      this.controller.setWheelFrictionSlip(i, this.tuning.frictionSlip);
      this.controller.setWheelSideFrictionStiffness(i, this.tuning.sideGrip);
    });

    if (!bench) this.applyHandling(storedHandling());
    this.write(this.previous);
    this.write(this.current);
  }

  get handling(): Handling {
    return this.choice;
  }

  setHandling(handling: Handling): void {
    storeHandling(handling);
    this.applyHandling(handling);
  }

  private applyHandling(handling: Handling): void {
    this.choice = handling;
    const free = handling === 'free';
    this.setCenterOfMass(this.rider ? 0.24 : free ? FREE.centerOfMass : this.radius);
    this.collider.setFriction(free ? FREE.bodyFriction : BODY_FRICTION);
    this.collider.setFrictionCombineRule(free ? RAPIER.CoefficientCombineRule.Min : RAPIER.CoefficientCombineRule.Average);
    this.standUp();
  }

  private standUp(): void {
    this.righting = null;
    this.tippedTime = 0;
    this.steadyHeading = this.motion().heading;
  }

  /** The tint looks right from outside, but it would dim the whole desert for the driver. */
  clearWindows(inside: boolean): void {
    for (const glass of this.windows) glass.opacity = inside ? GLASS.inside : GLASS.outside;
  }

  /** Ground speed in m/s (negative when reversing). */
  get speed(): number {
    const { forward, planar } = this.motion();
    return planar * (forward < -0.2 ? -1 : 1);
  }

  get drifting(): boolean {
    return this.driftSide !== 0;
  }

  get airborne(): boolean {
    return this.airTime > this.tuning.airDelay && !this.tippedTime && !this.righting;
  }

  update(input: DriveInput, dt: number): void {
    // Just out of the garage, Rapier only gives the mass back during the next step: any force now would divide by zero.
    if (!this.chassis.mass()) return;
    const turn = input.steer;
    const { forward, planar, heading } = this.motion();
    this.crossArches(dt);
    if (this.rushLeft) input = { ...input, throttle: 0, reverse: 0, handbrake: false, boost: true };
    this.braking = forward > 3 ? Math.max(input.reverse, Number(input.handbrake)) : 0;

    const grounded = [0, 1, 2, 3].some((i) => this.controller.wheelIsInContact(i));
    if (grounded) {
      if (this.airborne) {
        if (!this.skim) this.slide = Math.max(this.slide, this.tuning.landingSlide);
        this.impact = Math.max(0, -this.speedOffGround());
        const [fl, fr, rl, rr] = this.wheelContacts.map(Number);
        const touching = fl + fr + rl + rr;
        this.lean.land(this.impact, (fl + fr - rl - rr) / touching, (fl + rl - fr - rr) / touching);
        // The last degrees of a turn are often finished by the ground.
        if (Math.abs(this.flipped) > 2 * Math.PI - 0.5) this.megaLeft = this.tuning.megaBoostTime;
      }
      this.flipped = 0;
      this.airTime = 0;
      this.skim = 0;
      this.leap = this.judged = this.auto = false;
      this.held = 0;
      this.armed.throttle = this.armed.reverse = this.armed.steer = false;
    } else {
      this.hug(planar, false, dt);
      this.airTime += dt;
    }
    if (grounded && this.pod) this.hug(planar, true, dt);
    if (this.struts) {
      const flying = this.airborne && this.airTime > FOLDING.after;
      this.fold = THREE.MathUtils.clamp(this.fold + (flying ? FOLDING.out : -FOLDING.back) * dt, 0, 1);
      this.struts.visible = this.fold > 0.6;
    }

    // Nose angle relative to the direction of travel, and how fast that direction turns.
    let travelRate = 0;
    if (forward > 2) {
      const v = this.chassis.linvel();
      const travel = Math.atan2(v.x, v.z);
      travelRate = THREE.MathUtils.clamp(wrapAngle(travel - this.travelHeading) / dt, -3, 3);
      this.travelHeading = travel;
      this.slip = wrapAngle(heading - travel);
    } else {
      this.travelHeading = heading;
      this.slip = 0;
    }

    this.boosting = input.boost && !input.reverse && !(input.handbrake && !this.drifting) && !this.righting && !this.tippedTime;
    this.boostTime = THREE.MathUtils.clamp(this.boostTime + (this.boosting ? dt : -2 * dt), 0, this.tuning.boostKickTime);
    this.megaLeft = Math.max(0, this.megaLeft - dt);
    const level = this.boosting ? (this.megaLeft > 0 || this.rushLeft ? this.tuning.megaBoostLevel : 1) : 0;
    this.boostLevel += (level - this.boostLevel) * (1 - Math.exp(-(this.boosting ? 14 : 6) * dt));
    // On the ground the boost is also a floored throttle. In the air that key tilts the truck: leave it alone.
    const driven = this.boosting ? { ...input, throttle: 1 } : input;

    this.updateDrift(driven, turn, forward, grounded, dt);
    const free = this.handling === 'free';
    if (free) this.recover(dt);
    if (this.righting || this.tippedTime) this.flipped = 0; // a crash is not a figure
    if (this.righting) this.driftSide = 0;
    else if (this.airborne) {
      if (free) this.arm(input, turn);
      if (this.skim) this.levelInAir(NO_KEYS, 0, dt, this.pod ? 5 : 2, 0.12);
      else if (free) this.tumble(input, turn * (1 - this.airTurn(planar)), dt);
      else this.levelInAir(input, turn, dt);
    }
    else if (grounded && forward > 2 && this.slide > 0.01) this.holdSlide(turn, travelRate, dt);
    this.updateSteering(turn, planar, dt);
    if ((grounded || this.airborne) && !this.drifting && !this.righting && forward > 2) this.assistCorner(planar, grounded ? 0 : this.airTurn(planar), dt);
    this.drive(driven, forward, planar, dt);
    if (this.boosting && (grounded || this.airborne)) this.boost(forward, grounded, dt);
    if (grounded) {
      this.catchLanding();
      this.dragInSand(dt);
      if (this.hurried && !this.rushLeft) this.calmDown(dt);
    }
    if (this.rushLeft) this.holdRush(grounded, dt);
    this.swing(dt);
    if (this.crank && driven.throttle && !input.handbrake) {
      this.crank.rotation.x += (this.boosting ? 26 : Math.min(10, Math.abs(forward) * 1.25 + 2)) * dt; // rad/s: the boost drives the legs mad
    }
    if (this.rider) {
      const lateral = Math.tan(this.steer) * planar * planar / this.wheelbase;
      const bank = grounded ? -THREE.MathUtils.clamp(Math.atan(lateral / GRAVITY), -0.58 * this.tuning.leanRoll, 0.58 * this.tuning.leanRoll) : 0;
      this.bank = THREE.MathUtils.damp(this.bank, bank, 6, dt);
    }
  }

  /** Gives the speed of the arches, again from the start when it already has it. */
  rush(): void {
    if (!this.driven || this.righting || this.tippedTime) return;
    this.rushLeft = RUSH.time;
    this.hurried = true;
  }

  private crossArches(dt: number): void {
    this.rushLeft = this.driven && !this.righting && !this.tippedTime ? Math.max(0, this.rushLeft - dt) : 0;
    const at = this.chassis.translation(), { before } = this;
    if (!bench && Math.hypot(at.x - before.x, at.y - before.y, at.z - before.z) < RUSH.step && this.terrain.throughArch(before, at)) this.rush();
    before.set(at.x, at.y, at.z);
  }

  /** Along its path, or its nose when it hardly moves or backs up. On the ground the speed follows the slope. */
  private holdRush(grounded: boolean, dt: number): void {
    const v = this.chassis.linvel(), { forward, planar, heading } = this.motion();
    if (RUSH.time - this.rushLeft > RUSH.settle && planar < RUSH.speed / 2) { this.rushLeft = 0; return; }
    const straight = forward > 4, x = straight ? v.x / planar : Math.sin(heading), z = straight ? v.z / planar : Math.cos(heading);
    const pace = v.x * x + v.z * z, more = THREE.MathUtils.clamp(RUSH.speed * (1 + DAMPING * dt) - pace, -RUSH.push * dt, RUSH.push * dt), n = this.groundNormal();
    this.chassis.setLinvel({ x: v.x + x * more, y: v.y - (grounded ? ((n.x * x + n.z * z) / n.y) * more : 0), z: v.z + z * more }, true);
    // The keys held all along do not start a figure when it ends in the air.
    this.armed.throttle = this.armed.reverse = this.armed.steer = this.auto = false;
    this.judged = true;
    this.held = 0;
    // At that speed one bump would send it off sideways, then on its roof: nose ahead, wheels down.
    const up = grounded ? n : UP, ahead = new THREE.Vector3(x, 0, z).projectOnPlane(up).normalize(), side = new THREE.Vector3().crossVectors(up, ahead);
    const turn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, ahead)).multiply(this.rotation().invert());
    if (turn.w < 0) turn.set(-turn.x, -turn.y, -turn.z, -turn.w);
    this.chassis.setAngvel(new THREE.Vector3(turn.x, turn.y, turn.z).multiplyScalar(2 * RUSH.align).clampLength(0, RUSH.spin), true);
  }

  /** The body leans against the acceleration really felt since the last step. */
  private swing(dt: number): void {
    const { x, y, z } = this.chassis.linvel();
    const felt = new THREE.Vector3(x, y, z).sub(this.lastVelocity).divideScalar(dt).applyQuaternion(this.rotation().invert());
    this.lastVelocity.set(x, y, z);
    this.felt.lerp(felt.clone().clampLength(0, MAX_FELT), 0.25);
    if (this.airborne) this.lean.update(0, 0, dt);
    else this.lean.update(felt.x, felt.z, dt);
    if (!this.pod) return;
    const under = (i: number) => (this.tuning.suspensionRest - (this.controller.wheelSuspensionLength(i) ?? this.tuning.suspensionRest)) - this.sag;
    this.pod.step({
      speed: this.speed, boost: this.boostLevel, felt: this.felt, steer: this.steerShare, braking: this.braking,
      ground: [(under(0) + under(2)) / 2, (under(1) + under(3)) / 2],
    }, dt);
  }

  /** Bump stops: the springs alone would let a big landing push the truck through the ground. */
  private catchLanding(): void {
    const loaded = this.tuning.suspensionRest - this.sag;
    const length = [0, 1, 2, 3].reduce((sum, i) => sum + (this.controller.wheelSuspensionLength(i) ?? loaded), 0) / 4;
    const into = this.speedOffGround();
    if (into < -1 && length < loaded - this.tuning.bumpStop) {
      this.bottomed = Math.max(this.bottomed, -into);
      const v = this.chassis.linvel();
      const push = -into * (1 - this.tuning.bumpStopKeep);
      const n = this.groundNormal();
      this.chassis.setLinvel({ x: v.x + n.x * push, y: v.y + n.y * push, z: v.z + n.z * push }, true);
    }
  }

  /** Pushes the whole truck rather than the wheels, along its path: a boosted slide keeps its line. */
  private boost(forward: number, grounded: boolean, dt: number): void {
    const v = this.chassis.linvel();
    const mega = this.megaLeft > 0;
    let along: THREE.Vector3;
    let pace = forward;
    let hold = 1;
    if (grounded) {
      const nose = new THREE.Vector3(0, 0, 1).applyQuaternion(this.rotation());
      along = forward > 4 ? new THREE.Vector3(v.x, v.y, v.z).normalize() : nose;
      // No more than the wheels, it does not climb cliffs.
      hold = THREE.MathUtils.smoothstep(this.groundNormal().y, this.tuning.wallSlope, this.tuning.climbSlope);
    } else {
      // In the air the nose may point anywhere: push flat along the path, farther but neither up nor down.
      pace = Math.hypot(v.x, v.z);
      const { heading } = this.motion();
      along = pace > 4 ? new THREE.Vector3(v.x, 0, v.z).divideScalar(pace) : new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading));
    }
    const fade = Math.max(0, 1 - (Math.max(pace, 0) / (mega ? this.tuning.megaBoostSpeed : this.tuning.boostSpeed)) ** 4);
    const kick = this.tuning.boostKick * (1 - this.boostTime / this.tuning.boostKickTime);
    along.multiplyScalar(((mega ? this.tuning.megaBoostPush : this.tuning.boostPush) + kick) * hold * fade * dt);
    this.chassis.setLinvel({ x: v.x + along.x, y: v.y + along.y, z: v.z + along.z }, true);
  }

  private dragInSand(dt: number): void {
    const v = this.chassis.linvel();
    const speed = Math.hypot(v.x, v.y, v.z);
    if (speed < 0.5) return;
    const t = this.chassis.translation();
    const ground = this.terrain.surface(t.x, t.z, t.y);
    const share = THREE.MathUtils.lerp(1, this.tuning.firmGroundDrag, ground.firm) + this.tuning.mudDrag * ground.mud;
    const keep = Math.max(0, 1 - ((this.tuning.sandDrag + this.tuning.sandDragSpeed * speed) * share * dt) / speed);
    this.chassis.setLinvel({ x: v.x * keep, y: v.y * keep, z: v.z * keep }, true);
  }

  /** Taken over from a faster vehicle: down to its own speed in a few seconds, not at once. */
  private calmDown(dt: number): void {
    const v = this.chassis.linvel();
    const speed = Math.hypot(v.x, v.y, v.z);
    const most = HURRY.from * (this.megaLeft > 0 ? this.tuning.megaBoostSpeed : this.tuning.boostSpeed);
    if (speed <= most) { this.hurried = false; return; }
    const keep = 1 - HURRY.slow * dt * (1 - most / speed) - 2 * dt / speed;
    this.chassis.setLinvel({ x: v.x * keep, y: v.y * keep, z: v.z * keep }, true);
  }

  private groundNormal(): THREE.Vector3 {
    const t = this.chassis.translation();
    return this.drivableNormal(t.x, t.z);
  }

  private drivableNormal(x: number, z: number): THREE.Vector3 {
    const y = this.chassis.translation().y;
    const deck = this.terrain.deck(x, z, y);
    const n = deck === undefined ? this.terrain.normal(x, z) : new THREE.Vector3(
      (this.terrain.deck(x - 1, z, y) ?? deck) - (this.terrain.deck(x + 1, z, y) ?? deck), 2,
      (this.terrain.deck(x, z - 1, y) ?? deck) - (this.terrain.deck(x, z + 1, y) ?? deck),
    ).normalize();
    const tilt = Math.acos(Math.min(n.y, 1));
    return tilt <= this.tuning.maxGroundTilt ? n : n.lerpVectors(UP, n, this.tuning.maxGroundTilt / tilt).normalize();
  }

  private firmness(): number {
    const t = this.chassis.translation();
    return this.terrain.surface(t.x, t.z, t.y).firm;
  }

  /** Speed away from the ground surface (negative when falling into it), whatever the slope. */
  private speedOffGround(): number {
    const v = this.chassis.linvel();
    const n = this.groundNormal();
    return v.x * n.x + v.y * n.y + v.z * n.z;
  }

  private updateDrift(input: DriveInput, turn: number, forward: number, grounded: boolean, dt: number): void {
    if (grounded && input.handbrake && Math.abs(turn) > this.tuning.driftMinSteer && forward > this.tuning.driftMinSpeed) {
      this.driftSide = Math.sign(turn); // also flips a running slide to the other side
    } else if (this.drifting) {
      const straightened = turn * this.driftSide < -this.tuning.driftMinSteer && this.slip * this.driftSide < 12 * DEG;
      const released = input.throttle < 0.1 && !input.handbrake;
      if (straightened || released || forward < this.tuning.driftMinSpeed * 0.6) this.driftSide = 0;
    }
    if (this.drifting) this.slide = Math.min(1, this.slide + this.tuning.driftIn * dt);
    else if (grounded) this.slide = Math.max(0, this.slide - this.tuning.driftOut * dt);
  }

  /** Steer the nose toward the wanted slide angle: the player picks the angle, the truck never spins out. */
  private holdSlide(turn: number, travelRate: number, dt: number): void {
    let wanted = 0;
    if (this.drifting) {
      const into = turn * this.driftSide;
      const pick = (inside: number, neutral: number, outside: number) => THREE.MathUtils.lerp(neutral, into > 0 ? inside : outside, Math.abs(into));
      wanted = this.driftSide * this.slide * pick(this.tuning.driftAngleIn, this.tuning.driftAngle, this.tuning.driftAngleOut);

      // Bend the path without losing speed: sliding tires alone would let the truck run wide.
      const v = this.chassis.linvel();
      const curve = pick(this.tuning.driftCurveIn, this.tuning.driftCurve, this.tuning.driftCurveOut);
      const bend = (this.driftSide * this.slide * curve * dt) / Math.max(Math.hypot(v.x, v.z), this.tuning.driftMinSpeed);
      const bent = new THREE.Vector3(v.x, v.y, v.z).applyAxisAngle(UP, bend);
      this.chassis.setLinvel(bent, true);
    }
    const rate = THREE.MathUtils.clamp(
      travelRate + this.tuning.driftFollow * (wanted - this.slip), -this.tuning.driftMaxYawRate, this.tuning.driftMaxYawRate,
    );
    const w = this.chassis.angvel();
    const up = UP.clone().applyQuaternion(this.rotation()); // turn around the truck's own axis, also on slopes
    const turnRate = w.x * up.x + w.y * up.y + w.z * up.z;
    const add = (rate - turnRate) * Math.min(1, this.tuning.driftAssist * dt * this.slide);
    this.chassis.setAngvel({ x: w.x + up.x * add, y: w.y + up.y * add, z: w.z + up.z * add }, true);
  }

  /** In the air the truck lines up with the slope it is about to meet; the keys tilt it from there. */
  private levelInAir(input: DriveInput, turn: number, dt: number, firm = 1, ahead = 0.35): void {
    const q = this.rotation();
    const pitch = input.reverse ? -this.tuning.airNoseUp * input.reverse : this.tuning.airNoseDown * input.throttle;
    const wanted = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(pitch, this.motion().heading, -turn * this.tuning.airRoll, 'YXZ'),
    );
    const t = this.chassis.translation();
    const v = this.chassis.linvel();
    const slope = this.drivableNormal(t.x + v.x * ahead, t.z + v.z * ahead).lerp(UP, 0.25 / firm).normalize();
    wanted.premultiply(new THREE.Quaternion().setFromUnitVectors(UP, slope));
    const error = wanted.multiply(q.invert());
    if (error.w < 0) error.set(-error.x, -error.y, -error.z, -error.w);
    const w = this.chassis.angvel();
    const pull = (e: number, rate: number) => rate + (this.tuning.airStiffness * firm * firm * 2 * e - this.tuning.airDamping * firm * rate) * dt;
    this.chassis.setAngvel({ x: pull(error.x, w.x), y: w.y * (1 - (1 + this.tuning.airSpinStop * this.slide) * dt), z: pull(error.z, w.z) }, true);
  }

  /** Which keys start a figure. On the ramp they only drive: they count once pressed again, or held in a flight long enough. */
  private arm(input: DriveInput, turn: number): void {
    const { armed } = this;
    if (input.throttle < 0.1) armed.throttle = true;
    if (Math.abs(turn) < 0.1) armed.steer = true;
    if (input.reverse < 0.1) armed.reverse = true;
    if (!this.judged && this.airTime > FREE.holdDelay) {
      this.judged = true;
      const time = !this.pod && this.flightLeft() > FREE.wholeTurn / this.tuning.airSpin;
      // Under boost every dune is a long jump: the figure has to be asked for.
      this.auto = time && !input.boost && !armed.throttle && input.throttle > 0 && !input.reverse;
      if (this.auto) armed.throttle = true;
      if (time && !input.boost) armed.steer = true;
      armed.reverse = true;
      // Held since the ramp: no slow start.
      if (input.reverse || this.auto) this.held = FREE.spinUpTime;
    }
    // One turn is enough for a throttle that was never let go.
    if (this.auto && input.throttle < 0.1) this.auto = false;
    if (this.auto && this.flipped > 2 * Math.PI - 0.6) this.auto = armed.throttle = false;
    const asked = (armed.throttle && input.throttle) || (armed.reverse && input.reverse);
    if (this.skim && asked && this.height() > (this.pod ? 4 : 1.2)) {
      this.leap = true;
      this.skim = 0;
    }
  }

  /** Time before the ground, s, if nothing changes. */
  private flightLeft(): number {
    const { x, y, z } = this.chassis.translation();
    const v = this.chassis.linvel();
    for (let t = 0.2; t < 6; t += 0.2) {
      if (y + v.y * t - GRAVITY * t * t / 2 < this.terrain.height(x + v.x * t, z + v.z * t)) return t;
    }
    return 6;
  }

  /** Above the ground or the bridge below, m. */
  private height(): number {
    const { x, y, z } = this.chassis.translation();
    return Math.max(0, y - (this.terrain.deck(x, z, y) ?? this.terrain.height(x, z)));
  }

  /** Free handling: the keys pressed in the air spin the truck for as long as they are held. */
  private tumble(input: DriveInput, turn: number, dt: number): void {
    const { armed } = this;
    const flip = (armed.throttle ? input.throttle : 0) - (armed.reverse ? input.reverse : 0);
    const sideways = armed.steer ? turn : 0;

    const q = this.rotation();
    const { x, y, z } = this.chassis.angvel();
    const spin = new THREE.Vector3(x, y, z).applyQuaternion(q.clone().invert()); // around the axes of the truck
    this.held = flip || sideways ? this.held + dt : 0;
    const push = THREE.MathUtils.lerp(FREE.spinUpTap, FREE.spinUpHeld, Math.min(1, this.held / FREE.spinUpTime)) * this.tuning.airSpin * dt;
    const chase = (now: number, wanted: number) =>
      wanted ? now + THREE.MathUtils.clamp(wanted - now, -push, push) : now * (1 - FREE.spinDown * dt);
    this.flipped += spin.x * dt;
    spin.x = chase(spin.x, flip * FREE.flipRate * this.tuning.airSpin);
    spin.y = chase(spin.y, input.handbrake ? sideways * FREE.spinRate * this.tuning.airSpin : 0);
    spin.z = chase(spin.z, input.handbrake ? 0 : -sideways * FREE.rollRate * this.tuning.airSpin);
    spin.applyQuaternion(q);

    if (flip || sideways) this.driftSide = 0;
    else {
      const t = this.chassis.translation();
      const v = this.chassis.linvel();
      const slope = this.drivableNormal(t.x + v.x * 0.35, t.z + v.z * 0.35).lerp(UP, 0.25).normalize();
      const up = UP.clone().applyQuaternion(q);
      const angle = up.angleTo(slope);
      if (angle < FREE.assistAngle && angle > 1e-3) {
        const axis = up.cross(slope).normalize();
        spin.addScaledVector(axis, FREE.assistStiffness * angle * dt);
        // Damp the whole tilt, but leave the flat spin alone.
        const flat = slope.clone().multiplyScalar(spin.dot(slope));
        spin.sub(flat).multiplyScalar(1 - FREE.assistDamping * dt).add(flat);
      }
    }
    this.chassis.setAngvel(spin, true);
  }

  /** Free handling: a truck lying on its side or its roof rolls back onto its wheels, without losing its speed. */
  private recover(dt: number): void {
    if (this.righting) {
      const turn = this.righting.next(dt).multiply(this.rotation().invert());
      if (turn.w < 0) turn.set(-turn.x, -turn.y, -turn.z, -turn.w);
      this.chassis.setAngvel({ x: (2 * turn.x) / dt, y: (2 * turn.y) / dt, z: (2 * turn.z) / dt }, true);
      if (this.righting.done) {
        this.chassis.setAngvel({ x: 0, y: 0, z: 0 }, true);
        this.standUp();
        this.airTime = 0;
      }
      return;
    }
    const normal = this.groundNormal();
    const fallen = UP.clone().applyQuaternion(this.rotation()).dot(normal) < FREE.tippedUp;
    if (!fallen) this.tippedTime = 0;
    else if (this.tippedTime || this.touching()) this.tippedTime += dt; // it may bounce meanwhile
    if (this.tippedTime < FREE.rightingDelay || !this.touching()) return;

    const v = this.chassis.linvel();
    const { heading } = this.motion();
    const travel = Math.atan2(v.x, v.z);
    const turn = Math.hypot(v.x, v.z) > FREE.turnAroundSpeed ? wrapAngle(travel - heading) : 0;
    this.righting = new Righting(this.rotation(), normal, heading, turn);
    const hop = GRAVITY * this.righting.duration * FREE.rightingHop;
    this.chassis.setLinvel({ x: v.x, y: Math.max(v.y, 0) + hop, z: v.z }, true);
  }

  /** The body itself, not the wheels, rests on something. */
  private touching(): boolean {
    let touching = false;
    this.world.contactPairsWith(this.collider, (other) => {
      if (!touching) this.world.contactPair(this.collider, other, (manifold) => { touching ||= manifold.numContacts() > 0; });
    });
    return touching;
  }

  /** Just off the ground at speed: back to it at once, along the slope ahead. */
  private hug(planar: number, grounded: boolean, dt: number): void {
    const { pod } = this;
    const { x, z } = this.chassis.translation();
    const v = this.chassis.linvel();
    const n = this.drivableNormal(x, z).add(this.drivableNormal(x + v.x * 0.12, z + v.z * 0.12)).normalize();
    const away = v.x * n.x + v.y * n.y + v.z * n.z;
    if (!grounded && !this.airTime) this.leap = !pod && away > this.tuning.hugClimb;
    const height = this.height();
    const reach = pod ? this.tuning.podHeight : this.tuning.hugHeight;
    const hold = this.leap || this.tippedTime || this.righting ? 0
      : THREE.MathUtils.smoothstep(planar, this.tuning.hugFrom, this.tuning.hugFull) * (1 - THREE.MathUtils.smoothstep(height, reach / 2, reach));
    this.skim = grounded ? 0 : hold;
    const most = (pod ? this.tuning.podPull : this.tuning.hugPull) * hold * dt;
    const change = THREE.MathUtils.clamp(-Math.min(6 * height, this.tuning.podFall) - away, -most, pod && height < 2 ? most : 0);
    const weight = this.leap && !this.held ? this.tuning.leapPull * THREE.MathUtils.smoothstep(planar, this.tuning.airTurnFrom, this.tuning.hugFull) * dt : 0;
    this.chassis.setLinvel({ x: v.x + n.x * change, y: v.y + n.y * change - weight, z: v.z + n.z * change }, true);
  }

  /** In the air, how much the steering turns the path instead of rolling the vehicle. */
  private airTurn(planar: number): number {
    return this.pod ? 1 : Math.max(this.skim, THREE.MathUtils.smoothstep(planar, this.tuning.airTurnFrom, this.tuning.airTurnFull));
  }

  /** Fast on sand the tires give up before the lock: turn the path and the nose together by what they miss. */
  private assistCorner(planar: number, flying: number, dt: number): void {
    const share = this.steerShare * THREE.MathUtils.smoothstep(planar, this.tuning.cornerAssistFrom, this.tuning.cornerAssistFull);
    if (Math.abs(share) < 0.01) return;
    if (!this.wheelContacts.some(Boolean) && !flying) return;
    const push = this.tuning.cornerAssist + this.tuning.fastAssist * Math.max(0, planar - this.tuning.fastAssistFrom) + flying * this.tuning.cornering; // the wheels no longer do their part
    const bend = (share * push * dt) / planar;
    const v = this.chassis.linvel();
    this.chassis.setLinvel(new THREE.Vector3(v.x, v.y, v.z).applyAxisAngle(UP, bend), true);
    const r = this.chassis.rotation();
    const turned = new THREE.Quaternion().setFromAxisAngle(UP, bend).multiply(new THREE.Quaternion(r.x, r.y, r.z, r.w));
    this.chassis.setRotation(turned, true);
  }

  private updateSteering(turn: number, planar: number, dt: number): void {
    const centering = turn * this.steerShare < 0 || Math.abs(turn) < Math.abs(this.steerShare);
    const step = (centering ? this.tuning.steerOutRate : this.tuning.steerInRate) * dt;
    this.steerShare += THREE.MathUtils.clamp(turn - this.steerShare, -step, step);

    // Full lock always asks for the same cornering force: sharp when slow, stable when fast.
    const lock = Math.min(this.tuning.maxSteer, Math.atan((this.wheelbase * this.tuning.cornering) / Math.max(planar * planar, 1)));
    const gripping = this.steerShare * lock;
    // In a slide the front wheels point where the truck is going, like a driver counter-steering.
    const sliding = THREE.MathUtils.clamp(-this.slip + this.steerShare * 0.12, -this.tuning.maxSteer, this.tuning.maxSteer);
    this.steer = THREE.MathUtils.lerp(gripping, sliding, this.drifting ? this.slide : 0);
    if (this.tuning.rearSteer) this.rearSteer = THREE.MathUtils.lerp(-gripping, sliding, this.drifting ? this.slide : 0);
  }

  private drive(input: DriveInput, forward: number, planar: number, dt: number): void {
    // One pedal per direction: "forward" brakes while rolling backward, "reverse" brakes while rolling forward.
    const heft = this.tuning.mass / REFERENCE_MASS;
    const speedRatio = Math.min(Math.abs(forward) / this.tuning.topSpeed, 1);
    let engine = 0;
    let brake = 0;
    if (input.throttle && input.throttle >= input.reverse) {
      if (forward < -1) brake = this.tuning.brakeForce * input.throttle;
      else engine = this.tuning.engineForce * input.throttle * (1 - speedRatio ** 2) * (this.drifting ? THREE.MathUtils.lerp(1, this.tuning.driftEngine, this.slide) : 1);
    } else if (input.reverse) {
      if (forward > 1) brake = this.tuning.brakeForce * input.reverse;
      else engine = -this.tuning.reverseForce * input.reverse * Math.max(0, 1 + forward / 12);
    } else {
      brake = planar < 1.5 ? this.tuning.parkingBrake : this.tuning.idleBrake;
    }

    engine *= this.tuning.power * heft * (1 + this.tuning.launch * (1 - THREE.MathUtils.smoothstep(planar, LAUNCH.full, LAUNCH.over)));
    const pedal = Math.max(input.throttle, input.reverse);
    this.lights.brake.lit = input.handbrake || (pedal > 0.05 && brake > 0);
    if (engine) this.lights.reverse.lit = engine < 0;
    else if (pedal || planar < 0.5) this.lights.reverse.lit = false;
    this.lights.update(dt);

    // Grip is blended on a log scale, otherwise it would all come back in the last instant.
    const moving = THREE.MathUtils.lerp(this.tuning.sideGrip, this.tuning.sideGripFirm, this.firmness());
    const grip = THREE.MathUtils.lerp(this.tuning.sideGripStill, moving, THREE.MathUtils.smoothstep(planar, 1, 6));
    const sideGrip = grip * (this.tuning.sideGripSliding / grip) ** this.slide;
    for (let i = 0; i < 4; i++) {
      // Once sliding, the handbrake no longer slows the truck: it only keeps the slide going.
      const locked = input.handbrake && !FRONT[i] && !this.drifting;
      this.controller.setWheelSteering(i, FRONT[i] === !this.tuning.rearSteer ? (FRONT[i] ? this.steer : this.rearSteer) : 0);
      // A wheel against a cliff spins without climbing: the truck slides back down.
      const steepness = this.controller.wheelContactNormal(i)?.y ?? 1;
      const hold = THREE.MathUtils.smoothstep(steepness, this.tuning.wallSlope, this.tuning.climbSlope);
      const contact = this.controller.wheelIsInContact(i) && this.controller.wheelContactPoint(i);
      const surface = contact && this.terrain.surface(contact.x, contact.z, contact.y);
      const traction = surface && contact ? (1 + this.tuning.asphaltGrip * surface.asphalt - this.tuning.mudGrip * surface.mud) * (1 - 0.62 * this.terrain.slick(contact.x, contact.z)) : 1;
      this.controller.setWheelFrictionSlip(i, this.tuning.frictionSlip * Math.max(hold, 0.1) * traction);
      this.controller.setWheelEngineForce(i, locked ? 0 : engine * hold);
      this.controller.setWheelBrake(i, (locked ? this.tuning.handbrakeForce : brake * traction) * heft);
      this.controller.setWheelSideFrictionStiffness(i, sideGrip * traction);
    }
    this.controller.updateVehicle(dt, undefined, 0x0001fffb);
  }

  private rotation(): THREE.Quaternion {
    const r = this.chassis.rotation();
    return new THREE.Quaternion(r.x, r.y, r.z, r.w);
  }

  private motion(): { forward: number; planar: number; heading: number } {
    const v = this.chassis.linvel();
    const nose = new THREE.Vector3(0, 0, 1).applyQuaternion(this.rotation());
    return {
      forward: v.x * nose.x + v.y * nose.y + v.z * nose.z,
      planar: Math.hypot(v.x, v.z),
      heading: Math.atan2(nose.x, nose.z),
    };
  }

  /** Nose angle relative to the direction of travel, in radians. */
  get slipAngle(): number {
    return this.slip;
  }

  /** Share of the best possible hold: ground, wheels touching it, and slide. */
  get grip(): number {
    const touching = [0, 1, 2, 3].filter((i) => this.controller.wheelIsInContact(i)).length / 4;
    const hold = THREE.MathUtils.lerp(this.tuning.sideGrip, this.tuning.sideGripFirm, this.firmness()) / this.tuning.sideGripFirm;
    return hold * touching * (1 - this.slide * (1 - this.tuning.sideGripSliding / this.tuning.sideGrip));
  }

  /** Front left, front right, rear left, rear right. */
  get wheelContacts(): boolean[] {
    return [0, 1, 2, 3].map((i) => this.controller.wheelIsInContact(i));
  }

  /** Where the front wheels point, in radians, left positive. */
  get steering(): number {
    return this.steer;
  }

  /** How much the truck travels sideways: 0 = straight, 1 = fully across. */
  get sideways(): number {
    return this.airborne ? 0 : Math.abs(Math.sin(this.slip));
  }

  /** Where a wheel presses the sand, or null when it is off the ground. */
  contact(wheel: number): (TireMark & { y: number }) | null {
    if (!this.controller.wheelIsInContact(wheel)) return null;
    if (this.single(wheel) && wheel % 2) return null;
    const p = this.controller.wheelContactPoint(wheel);
    if (this.single(wheel) && p) {
      const other = this.controller.wheelContactPoint(wheel + 1);
      if (other && this.controller.wheelIsInContact(wheel + 1)) {
        return { x: (p.x + other.x) / 2, y: (p.y + other.y) / 2, z: (p.z + other.z) / 2, heading: this.motion().heading };
      }
    }
    return p && { x: p.x, y: p.y, z: p.z, heading: this.motion().heading };
  }

  /** How hard the tires throw sand (0 = rolling slowly, about 2 = full slide) and which way it goes. */
  churn(input: DriveInput): { amount: number; velocity: THREE.Vector3 } {
    const { planar } = this.motion();
    const v = this.chassis.linvel();
    const nose = new THREE.Vector3(0, 0, 1).applyQuaternion(this.rotation());
    const sideways = Math.abs(Math.sin(this.slip)) * Math.min(planar / 15, 1.5);
    const spinning = (this.boosting ? 1 : input.throttle) * 0.9 * Math.max(0, 1 - planar / 14);
    const t = this.chassis.translation();
    const ground = this.terrain.surface(t.x, t.z, t.y);
    const loose = 1 - Math.max(ground.asphalt, ground.rock * 0.92, ground.salt * 0.55, ground.gravel * 0.3);
    const amount = (Math.min(planar / 45, 0.6) + sideways * 2 + spinning) * loose;
    const back = spinning * 5 + Math.min(planar, 20) * 0.08;
    return {
      amount,
      velocity: new THREE.Vector3(v.x * 0.45 - nose.x * back, Math.max(v.y, 0) * 0.4 + 1.2 + amount * 1.8, v.z * 0.45 - nose.z * back),
    };
  }

  /** Record the state after a physics step. The previous one is kept for interpolation. */
  capture(): void {
    [this.previous, this.current] = [this.current, this.previous];
    this.write(this.current);
  }

  /** Place the meshes between the last two physics steps (alpha: 0 = previous, 1 = current). */
  sync(alpha: number): void {
    const { previous: a, current: b } = this;
    this.body.position.lerpVectors(a.position, b.position, alpha);
    this.body.quaternion.slerpQuaternions(a.rotation, b.rotation, alpha);

    const { lerp } = THREE.MathUtils;
    this.shell.rotation.set(-lerp(a.pitch, b.pitch, alpha), 0, lerp(a.roll, b.roll, alpha));
    this.shell.position.copy(this.rider ? ORIGIN : LEAN_CENTER).applyEuler(this.shell.rotation).negate().add(this.rider ? ORIGIN : LEAN_CENTER);
    this.shell.position.y += lerp(a.heave, b.heave, alpha);
    const turn = lerp(a.handwheel, b.handwheel, alpha);
    this.handwheel.quaternion.setFromAxisAngle(this.column, turn);
    if (this.driver && !this.fork) this.driver.steer(null, 0, turn);

    const nose = new THREE.Vector3(0, 0, 1).applyQuaternion(this.body.quaternion);
    this.drawnHeading = Math.atan2(nose.x, nose.z);
    this.viewHeading = this.drawnHeading - 0.6 * THREE.MathUtils.lerp(a.slip, b.slip, alpha);
    if (this.handling === 'free') {
      // Upside down the nose points the other way: the view keeps its direction instead of spinning around.
      if (this.airborne || this.tippedTime || this.righting) this.viewHeading = this.steadyHeading;
      else this.steadyHeading = this.viewHeading;
    }

    if (this.pod) {
      this.pod.pose(alpha);
      return;
    }
    for (let i = 0; i < 4; i++) {
      const single = this.single(i);
      if (single && i % 2) continue;
      const index = single ? i / 2 : this.car === 'tuktuk' ? i - 1 : i;
      const c = this.connections[i];
      const [wa, wb] = [a.wheels[i], b.wheels[i]];
      const steer = lerp(wa.steer, wb.steer, alpha);
      const spin = THREE.MathUtils.lerp(wa.spin, wb.spin, alpha);
      const wheel = this.wheels[index];
      let length = lerp(wa.length, wb.length, alpha);
      if (single) length = (length + lerp(a.wheels[i + 1].length, b.wheels[i + 1].length, alpha)) / 2;
      wheel.position.set(single ? 0 : c.x, c.y - length, c.z);
      this.steerQuat.setFromAxisAngle(i ? UP : this.forkAxis, steer);
      // The hub is a little in front of the steering axis.
      if (!i && this.fork && this.forkAxis !== UP) wheel.position.sub(this.fork.position).applyQuaternion(this.steerQuat).add(this.fork.position);
      this.spinQuat.setFromAxisAngle(AXLE, spin);
      wheel.quaternion.copy(this.steerQuat).multiply(this.spinQuat).multiply(this.wheelBaseQuat[index]);
      const fender = this.fenders[i];
      if (fender) {
        fender.quaternion.copy(this.steerQuat);
        fender.position.y = wheel.position.y;
      }
      if (this.fold) this.layFlat(wheel, i);
      if (this.rider) {
        wheel.position.applyQuaternion(this.shell.quaternion);
        wheel.quaternion.premultiply(this.shell.quaternion);
      }
      if (!i && this.fork) {
        this.fork.quaternion.copy(this.steerQuat);
        (this.rider ?? this.driver)?.steer(this.fork, this.crank?.rotation.x ?? 0);
      }
    }
  }

  /** Turn the drawn wheels as if the vehicle were `distance` m further, until the next `sync`. */
  rollWheels(distance: number): void {
    this.spinQuat.setFromAxisAngle(AXLE, distance / this.radius);
    this.wheels.forEach((wheel, i) => {
      const own = this.wheelBaseQuat[i];
      wheel.quaternion.multiply(this.steerQuat.copy(own).invert()).multiply(this.spinQuat).multiply(own);
    });
  }

  /** Places the wheel where the arm holds it, its outer face down. */
  private layFlat(wheel: THREE.Object3D, i: number): void {
    const side = i % 2 ? -1 : 1;
    const { x, z } = this.connections[i];
    FLAT.set(x + side * 0.08, this.struts!.position.y, z);
    wheel.position.lerp(FLAT, this.fold);
    this.steerQuat.setFromAxisAngle(NOSE, -side * this.fold * Math.PI / 2);
    wheel.quaternion.premultiply(this.steerQuat);
    wheel.position.applyQuaternion(this.spinQuat.identity().slerp(this.shell.quaternion, this.fold));
  }

  private write(s: Snapshot): void {
    const t = this.chassis.translation();
    const r = this.chassis.rotation();
    s.position.set(t.x, t.y, t.z);
    s.rotation.set(r.x, r.y, r.z, r.w);
    s.slip = this.slip;
    s.roll = this.rider ? this.bank : this.pod ? 0 : this.lean.roll; // the pod banks by itself
    s.pitch = this.lean.pitch;
    s.heave = this.lean.heave;
    s.handwheel = this.steerShare * 1.2 + this.steer * 2.5; // mostly what the driver asks, plus the counter-steering
    s.wheels.forEach((w, i) => {
      w.length = this.controller.wheelSuspensionLength(i) ?? this.tuning.suspensionRest;
      w.steer = this.controller.wheelSteering(i) ?? 0;
      w.spin = this.controller.wheelRotation(i) ?? 0;
    });
  }

  /** Keep only the selected chassis in the simulation. Both models use ground level as their origin. */
  takeOver(from: Vehicle): void {
    this.chassis.setEnabled(true);
    this.chassis.setTranslation(from.chassis.translation(), true);
    this.chassis.setRotation(from.chassis.rotation(), true);
    this.chassis.setLinvel(from.chassis.linvel(), true);
    const spin = new THREE.Vector3().copy(from.chassis.angvel()).clampLength(0, HURRY.spin);
    this.chassis.setAngvel(spin, true);
    this.hurried = true;
    this.lastVelocity.copy(from.lastVelocity);
    this.applyHandling(from.handling);
    this.bank = 0;
    this.lean.reset();
    this.steer = this.rearSteer = this.steerShare = this.driftSide = this.slide = this.slip = 0;
    this.held = this.flipped = this.airTime = 0;
    this.armed.throttle = this.armed.reverse = this.armed.steer = false;
    this.boosting = from.boosting;
    this.boostLevel = from.boostLevel;
    this.boostTime = from.boostTime;
    this.megaLeft = from.megaLeft;
    this.rushLeft = from.rushLeft;
    this.travelHeading = from.travelHeading;
    this.write(this.previous);
    this.write(this.current);
    this.sync(1);
    from.chassis.setEnabled(false);
  }

  reset(): void {
    const { x, z } = this.chassis.translation();
    this.place(x, z, 0);
  }

  /** Where it lands in another desert: known before it gets there, by who prepares the place. */
  static readonly ARRIVAL = { x: 0, z: 0 };

  /** At the start of another desert, still rolling. */
  arrive(): void {
    this.place(Vehicle.ARRIVAL.x, Vehicle.ARRIVAL.z, this.speed);
  }

  /** Anywhere in this desert, at rest: on top of the bridges, and out of the walls that are loaded. */
  travel(x: number, z: number): void {
    this.place(x, z, 0, true);
  }

  /** At rest at this very place, called by its driver. False when it has no room there. `level`: height of who calls, for the bridges. */
  deliver(x: number, z: number, heading: number, level: number): boolean {
    const deck = this.terrain.deck(x, z, level);
    if (deck === undefined && (this.terrain.normal(x, z).y < 0.88 || this.terrain.blocked(x, z))) return false;
    const spot = new THREE.Vector3(x, (deck ?? this.terrain.height(x, z)) + 1, z), q = new THREE.Quaternion().setFromAxisAngle(UP, heading);
    if (!this.fits(spot, q)) return false;
    this.put(spot, q, 0);
    return true;
  }

  private place(x: number, z: number, speed: number, far = false): void {
    // Keep the heading, drop the roll and pitch, lift it back on its wheels.
    const q = new THREE.Quaternion().setFromAxisAngle(UP, this.motion().heading);
    this.put(far ? this.nearestSafeSpot(x, z, Infinity, 200, (at) => this.fits(at, q)) : this.nearestSafeSpot(x, z), q, speed);
  }

  private put(pos: THREE.Vector3, q: THREE.Quaternion, speed: number): void {
    this.hurried = false;
    this.rushLeft = 0;
    this.chassis.setTranslation(pos, true);
    this.chassis.setRotation(q, true);
    const velocity = new THREE.Vector3(0, 0, speed).applyQuaternion(q);
    this.chassis.setLinvel(velocity, true);
    this.chassis.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.steer = this.rearSteer = this.steerShare = this.driftSide = this.slide = this.slip = this.airTime = 0;
    this.bank = 0;
    this.lean.reset();
    this.standUp();
    this.lastVelocity.copy(velocity);
    // Teleport: nothing to interpolate from.
    this.write(this.previous);
    this.write(this.current);
  }

  /** The current place, or the closest one that is not on a cliff, searched in a spiral. */
  private nearestSafeSpot(x: number, z: number, from = this.chassis.translation().y, reach = 80, fits: (at: THREE.Vector3) => boolean = () => true): THREE.Vector3 {
    for (let r = 0; r <= reach; r += 4) {
      for (let k = 0; k < (r ? 12 : 1); k++) {
        const px = x + Math.cos(k * 0.5236) * r;
        const pz = z + Math.sin(k * 0.5236) * r;
        const level = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].every(([dx, dz]) => this.terrain.normal(px + dx, pz + dz).y > 0.85) && !this.terrain.blocked(px, pz);
        const deck = this.terrain.deck(px, pz, from);
        if (deck === undefined && !level) continue;
        const spot = new THREE.Vector3(px, (deck ?? this.terrain.height(px, pz)) + 1, pz);
        if (fits(spot)) return spot;
      }
    }
    return new THREE.Vector3(x, this.terrain.height(x, z) + 1, z);
  }

  /** Open sky above, and no wall across the body. The ground itself does not count: it may slope. */
  private fits(at: THREE.Vector3, turn: THREE.Quaternion): boolean {
    const solid = (other: RAPIER.Collider) => other.shapeType() !== RAPIER.ShapeType.HeightField;
    const { ONLY_FIXED } = RAPIER.QueryFilterFlags;
    // Walls are hollow: from inside a building, only its roof tells.
    const sky = new RAPIER.Ray({ x: at.x, y: at.y + SKY, z: at.z }, { x: 0, y: -1, z: 0 });
    if (this.world.castRay(sky, SKY, true, ONLY_FIXED, undefined, undefined, undefined, solid)) return false;
    const half = this.extent.getSize(new THREE.Vector3()).multiplyScalar(0.5), middle = this.extent.getCenter(new THREE.Vector3()).applyQuaternion(turn).add(at);
    middle.y += STEP - 1; // `at` hangs 1 m above the ground
    return !this.world.intersectionWithShape(middle, turn, new RAPIER.Cuboid(half.x + ROOM, half.y, half.z + ROOM), ONLY_FIXED, undefined, undefined, undefined, solid);
  }
}
