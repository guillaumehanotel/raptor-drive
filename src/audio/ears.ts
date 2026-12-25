import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import type { DriveInput } from '../input';
import { REFERENCE_MASS } from '../profiles';
import type { Terrain } from '../terrain';
import type { Vehicle } from '../vehicle';
import { Drivetrain } from './drivetrain';
import { effort } from './effort';
import type { Material } from './impacts';
import { lerp } from './math';
import { MOTORS } from './motors';
import { closedOf } from './rain';
import type { Hit, HitKind, Telemetry } from './synth';

const FALL = { silent: 0.8, full: 14 }; // m/s into the ground: 14 is a drop of 7 m
const FAINT = 16; // m at which a blow has lost half, for who stands outside
const LOOK = { every: 0.2, above: 0.6, least: 3 }; // s between two looks at what hides the engine from who walks, m over its middle, m
const HIT_PAUSE = 0.09; // s between two blows of the same kind, otherwise a pile of crates is a machine gun

/** Listens to the physics: turns what happens to the truck into sound telemetry. */
export class Ears {
  readonly drivetrain: Drivetrain;
  readonly events = new RAPIER.EventQueue(true);
  private readonly hits = new Map<HitKind, { strength: number; source?: RAPIER.Vector }>();
  private readonly lastHit = new Map<HitKind, number>();
  private readonly lengths: number[] = [];
  private suspension = 0;
  private contact = 1; // share of the wheels on the ground
  private scrape = 0;
  private clock = 0;
  private away = 0; // m from the camera at the last image
  private approach = 0;
  private hidden = 0;
  private looked = 0; // s before the next look
  private readonly sight = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });

  constructor(
    private vehicle: Vehicle,
    private readonly world: RAPIER.World,
    private readonly terrain: Terrain,
  ) { this.drivetrain = new Drivetrain(vehicle.car); }

  listenTo(vehicle: Vehicle): void {
    this.vehicle = vehicle;
    this.drivetrain.select(vehicle.car);
    this.lengths.length = 0;
    this.suspension = this.scrape = 0;
    this.silence();
  }

  /** After each physics step, before the effects clear `impact` and `bottomed`. */
  step(input: DriveInput, dt: number): void {
    const { vehicle } = this, { speed } = vehicle, ground = this.ground();
    this.clock += dt;
    let touching = 0;
    for (let i = 0; i < 4; i++) if (vehicle.controller.wheelIsInContact(i)) touching += 0.25;
    // One wheel leaving the ground for an instant is not heard.
    this.contact += (touching - this.contact) * (1 - Math.exp(-dt / 0.06));
    const r = vehicle.chassis.rotation(), way = speed < -1 ? -1 : 1;
    const slope = way * 2 * (r.y * r.z - r.x * r.w); // sine: how high the nose points
    const soft = 1 - ground.firm;
    // Each pedal pulls one way and brakes the other.
    const pedal = vehicle.boosting ? 1 : Math.max(speed > -1 ? input.throttle : 0, speed < 1 ? input.reverse : 0);
    const spin = Math.max(0, 1 - Math.abs(speed) / 14);
    this.drivetrain.update({
      forward: speed,
      throttle: vehicle.boosting ? 1 : input.throttle,
      reverse: input.reverse,
      boost: vehicle.boosting,
      wheelspin: (5 * spin + 7 * vehicle.sideways) * lerp(0.4, 1, soft),
      airborne: vehicle.airborne,
      sliding: vehicle.drifting,
      slope,
      effort: effort({ pedal, slope, soft, pace: Math.abs(speed) / vehicle.tuning.topSpeed, gain: way * vehicle.felt.z, slip: Math.min(1, spin + 1.6 * vehicle.sideways), contact: this.contact }),
    }, dt);

    let moving = 0;
    for (let i = 0; i < 4; i++) {
      const length = vehicle.controller.wheelSuspensionLength(i);
      if (length == null) continue;
      moving += Math.abs(length - (this.lengths[i] ?? length)) / dt / 4;
      this.lengths[i] = length;
    }
    this.suspension += (moving - this.suspension) * 0.35;

    const { firm } = ground;
    if (vehicle.impact > 1.2) this.hit(firm > 0.5 ? 'landing' : 'soft', (vehicle.impact - FALL.silent) / (FALL.full - FALL.silent));
    if (vehicle.bottomed > 2.5) this.hit('bottom', vehicle.bottomed / 11);

    this.scrape *= Math.exp(-dt / 0.07);
    const own = vehicle.chassis.collider(0).handle;
    this.events.drainContactForceEvents((event) => {
      const impulse = event.totalForceMagnitude() * dt;
      const [a, b] = [event.collider1(), event.collider2()];
      const other = this.world.getCollider(a === own ? b : a);
      if (!other) return;
      if (a !== own && b !== own) {
        // Either collider can be the terrain. Its chunk origin is not the impact point.
        const crate = other.parent() ? other : this.world.getCollider(b);
        if (!crate?.parent()) return;
        const t = vehicle.chassis.translation();
        const p = crate.translation();
        const distance = Math.hypot(p.x - t.x, p.y - t.y, p.z - t.z);
        this.hit(crate.parent()!.userData as Material, (impulse / (impulse + 800)) / (1 + (distance / 9) ** 2), p);
        return;
      }
      if (other.parent()) {
        const p = other.translation();
        this.hit(other.parent()!.userData as Material, impulse / (impulse + 700), p);
        if (impulse > 250) this.hit('metal', impulse / 2600, p);
        return;
      }
      const rock = firm > 0.5 || other.shapeType() !== RAPIER.ShapeType.HeightField;
      // Two thirds of the weight resting on the bodywork is no blow: it only rubs.
      const blow = impulse / Math.min(vehicle.tuning.mass, REFERENCE_MASS) - 0.4;
      if (blow > 0) {
        this.hit(rock ? 'metal' : 'soft', blow / 6);
        if (rock && !this.terrain.buildings.has(other.handle)) this.hit('rock', blow / 5);
      }
      this.scrape = Math.max(this.scrape, Math.min(Math.abs(vehicle.speed) / 10, 1) * (rock ? 1 : 0.45));
    });
  }

  /** Once per drawn frame. `afoot`: the vehicle may be far, and so may what hits it. `seated`: heard from the wheel. */
  listen(input: DriveInput, camera: THREE.Camera, dt: number, afoot = false, seated = false): { telemetry: Telemetry; hits: Hit[] } {
    const { vehicle, drivetrain } = this;
    const speed = Math.abs(vehicle.speed);
    const contact = [0, 1, 2, 3].filter((i) => vehicle.controller.wheelIsInContact(i)).length / 4;
    const ground = this.ground();
    const braking = vehicle.speed > 1 ? input.reverse : vehicle.speed < -1 ? input.throttle : 0;
    // Locked by the handbrake, half of the wheels no longer rub their pads.
    const brake = braking * (input.handbrake ? 0.5 : 1);
    const digging = !braking ? Math.max(vehicle.boosting ? 1 : input.throttle, input.reverse) * Math.max(0, 1 - speed / 12) * 0.65 : 0;

    const toCamera = camera.position.clone().sub(vehicle.body.position);
    const distance = toCamera.length();
    const closing = dt > 0 ? (this.away - distance) / dt : 0;
    this.away = distance;
    // Another view is a jump, not a movement.
    this.approach += ((Math.abs(closing) < 90 ? closing : 0) - this.approach) * (1 - Math.exp(-dt / 0.05));
    const ahead = new THREE.Vector3(0, 0, 1).applyQuaternion(vehicle.body.quaternion).dot(toCamera) / Math.max(distance, 0.1);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    if (!afoot || !drivetrain.running) this.hidden = this.looked = 0;
    else if ((this.looked -= dt) <= 0) {
      this.looked = LOOK.every;
      this.hidden = this.screened(camera.position) ? 1 : 0;
    }

    const hits: Hit[] = [];
    if (this.hits.size) {
      for (const [kind, { strength, source }] of this.hits) {
        const offset = new THREE.Vector3().copy(source ?? vehicle.body.position).sub(camera.position);
        const pan = THREE.MathUtils.clamp(1.7 * offset.dot(right) / Math.max(1, offset.length()), -0.75, 0.75);
        hits.push({ kind, strength: afoot ? strength / (1 + (offset.length() / FAINT) ** 1.5) : strength, pan });
      }
      this.hits.clear();
    }
    return {
      hits,
      telemetry: {
        motor: vehicle.car,
        // The turbines are heard spooling up from nothing; the other engines have their own starter.
        rpm: vehicle.pod ? drivetrain.rpm : Math.max(drivetrain.rpm, MOTORS[vehicle.car].idle),
        running: drivetrain.running ? 1 : 0,
        cranking: drivetrain.cranking ? 1 : 0,
        load: drivetrain.load,
        gear: drivetrain.gear,
        shifting: drivetrain.shifting,
        cut: drivetrain.cut,
        limiting: drivetrain.limiting,
        speed,
        contact,
        slide: Math.min(1, vehicle.sideways * 1.6 + digging + (input.handbrake && speed > 2 ? 0.35 : 0) + braking * 0.25),
        sand: Math.max(0, 1 - ground.gravel - Math.max(ground.rock, ground.salt, ground.asphalt) - ground.mud),
        gravel: ground.gravel * (1 - ground.asphalt) * (1 - ground.mud),
        wet: ground.mud,
        firm: Math.max(ground.rock, ground.salt, ground.asphalt),
        suspension: contact > 0 ? this.suspension : 0,
        brake,
        boost: vehicle.boostLevel,
        scrape: this.scrape,
        front: (ahead + 1) / 2,
        distance,
        // On foot, the engine is where the vehicle is. At the wheel or right behind, it is all around.
        pan: afoot ? THREE.MathUtils.clamp(-0.9 * toCamera.dot(right) / Math.max(distance, 3), -0.7, 0.7) : 0,
        cabin: seated ? closedOf(vehicle.car) : 0,
        hidden: this.hidden,
        approach: this.approach,
      },
    };
  }

  /** A dune, a rock or a wall stands between the ears and the engine. */
  private screened(from: THREE.Vector3): boolean {
    const { origin, dir } = this.sight, { position } = this.vehicle.body, x = position.x - from.x, y = position.y + LOOK.above - from.y, z = position.z - from.z, length = Math.hypot(x, y, z);
    if (length < LOOK.least) return false;
    [origin.x, origin.y, origin.z, dir.x, dir.y, dir.z] = [from.x, from.y, from.z, x / length, y / length, z / length];
    return this.world.castRay(this.sight, length - 1, true, RAPIER.QueryFilterFlags.ONLY_FIXED | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS) !== null;
  }

  /** Forget what was not heard yet. */
  silence(): void {
    this.hits.clear();
  }

  private ground(): ReturnType<Terrain['surface']> {
    const t = this.vehicle.chassis.translation();
    return this.terrain.surface(t.x, t.z, t.y);
  }

  hit(kind: HitKind, strength: number, source?: RAPIER.Vector): void {
    // Keep the strongest contact of a pile-up, regardless of Rapier's callback order.
    const pending = this.hits.get(kind);
    if (strength < 0.05 || (pending && pending.strength >= strength)) return;
    if (!pending && this.clock - (this.lastHit.get(kind) ?? -1) < HIT_PAUSE) return;
    this.lastHit.set(kind, this.clock);
    this.hits.set(kind, { strength: Math.min(strength, 1), source });
  }
}
