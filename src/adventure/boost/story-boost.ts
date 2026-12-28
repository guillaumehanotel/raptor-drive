import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Arena, Part } from '../../labs/contract';
import type { Tuning } from '../../profiles';
import type { Vehicle } from '../../vehicle';

/** What fills the tank besides the time that goes by. */
export type Deed = 'jump' | 'drift' | 'graze' | 'arch' | 'figure' | 'rough';
export interface BoostSettings {
  /** s of boost when full. */
  tank: number;
  /** s of boost regained per second, once the button has been released for `rest` seconds. */
  trickle: number;
  rest: number;
  /** s of boost for each deed. `jump`, `drift` and `rough`: for each second in the air, sliding, or shaken by the ground. */
  gains: Record<Deed, number>;
  /** Top speeds, as shares of those of the vehicle in free roaming. */
  engine: number;
  turbo: number;
}

export type Style = 'sober' | 'generous' | 'earned' | 'toy';
export const STYLES: Record<Style, BoostSettings> = {
  sober: { tank: 5, trickle: 0.12, rest: 1.5, gains: { jump: 0.4, drift: 0.35, graze: 0.4, arch: 3, figure: 3, rough: 0.1 }, engine: 1, turbo: 1 },
  generous: { tank: 8, trickle: 0.3, rest: 0.8, gains: { jump: 0.9, drift: 0.8, graze: 0.9, arch: 8, figure: 8, rough: 0.25 }, engine: 1, turbo: 1 },
  earned: { tank: 6, trickle: 0.05, rest: 1.5, gains: { jump: 1.2, drift: 1, graze: 1.2, arch: 6, figure: 6, rough: 0.3 }, engine: 1, turbo: 1 },
  // A short burst, there again after one jump or one good slide: played with all the time, and never missed for long.
  toy: { tank: 3.2, trickle: 0.16, rest: 0.7, gains: { jump: 1.6, drift: 1.1, graze: 1, arch: 3.2, figure: 3.2, rough: 0.35 }, engine: 1, turbo: 1.04 },
};
export const settingsOf = (style: Style): BoostSettings => ({ ...STYLES[style], gains: { ...STYLES[style].gains } });

const RESTART = 0.5; // s of boost under which it does not start again: a puff would only be a hiccup
const JUMP = { from: 0.8, most: 2.5, settle: 0.5, keep: 0.6 }; // s in the air, s counted at most, s to prove the landing, share of the speed kept
const DRIFT = { from: 0.6, speed: 9 }; // s, m/s
const ROUGH = { speed: 14, shake: 5, ease: 3, from: 1.2 }; // m/s, m/s² up and down on average, 1/s, s of it before it counts
const GRAZE = { side: 1.3, speed: 18, keep: 0.8, again: 6, low: 0.8, high: 1.9 }; // m each side, m/s, share of the speed kept, s before the same thing counts again, m above the wheels

/**
 * The boost of the story mode: a tank that runs dry. The vehicle itself does not know: the button is let go for it,
 * and its top speeds are set. Taken out of the arena, it gives the vehicle back as it was.
 * An arch keeps its speed and takes nothing from the tank; a somersault fills it instead of its stronger boost.
 */
export class StoryBoost implements Part {
  left: number;
  /** Run dry: nothing until the button is released, or something fills the tank. */
  dry = false;
  /** The button is held, whether it gives anything or not. */
  held = false;
  /** Endless, as in free roaming: to compare. */
  endless = false;
  onGain: ((deed: Deed, seconds: number) => void) | null = null;
  onDry: (() => void) | null = null;
  private vehicle: Vehicle | null = null;
  private own: Pick<Tuning, 'topSpeed' | 'boostSpeed'> | null = null;
  private masked = false;
  private released = 0;
  private rush = 0;
  private air = 0;
  private launch = 0; // m/s when it left the ground
  private landed = 0;
  private flight = 0;
  private slide = 0;
  private shake = 0;
  private shaken = 0; // s
  private rose = 0; // m/s
  private clock = 0;
  private readonly close = new Map<number, { speed: number; seen: number }>();
  private readonly known = new Map<number, number>();
  private readonly up = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();
  private readonly middle = new THREE.Vector3();
  private box: RAPIER.Cuboid | null = null;

  constructor(private readonly arena: Arena, public settings: BoostSettings) { this.left = settings.tank; }

  get share(): number { return this.endless ? 1 : this.left / this.settings.tank; }

  /** After a change of the settings, or of vehicle. */
  fit(): void {
    const { vehicle } = this.arena;
    if (vehicle !== this.vehicle) {
      this.giveBack();
      this.vehicle = vehicle;
      const { topSpeed, boostSpeed } = vehicle.tuning;
      this.own = { topSpeed, boostSpeed };
      const { min, max } = vehicle.extent;
      this.box = new RAPIER.Cuboid((max.x - min.x) / 2 + GRAZE.side, (GRAZE.high - GRAZE.low) / 2, (max.z - min.z) / 2);
      this.close.clear();
    }
    const { engine, turbo, tank } = this.settings, own = this.own!, { tuning } = vehicle;
    tuning.topSpeed = own.topSpeed * (this.endless ? 1 : engine);
    tuning.boostSpeed = own.boostSpeed * (this.endless ? 1 : turbo);
    this.left = Math.min(this.left, tank);
  }

  fill(): void { this.left = this.settings.tank; this.dry = false; }

  /** `amount`: seconds in the air or sliding; 1 for what happens at once. */
  gain(deed: Deed, amount = 1): void {
    if (this.endless) return;
    const seconds = Math.min(this.settings.gains[deed] * amount, this.settings.tank - this.left);
    if (deed !== 'drift' && deed !== 'rough') this.onGain?.(deed, seconds);
    if (seconds <= 0) return;
    this.left += seconds;
    if (this.left >= RESTART) this.dry = false;
  }

  step(): void {
    const { vehicle, controls: { drive }, hero } = this.arena;
    if (vehicle !== this.vehicle) this.fit();
    // The controls are read once per image and the physics may step twice in it: what this class wrote is not the hand.
    if (!this.masked) this.held = drive.boost;
    if (this.endless || hero.out) return;
    if (vehicle.megaLeft > 0) { vehicle.megaLeft = 0; this.gain('figure'); }
    if (!this.held && this.left >= RESTART) this.dry = false;
    drive.boost = this.held && !this.dry && (vehicle.boosting || this.left >= RESTART);
    this.masked = drive.boost !== this.held;
    // That button is a floored throttle too: dry, the engine still pulls.
    if (this.masked && !vehicle.airborne && !drive.reverse && !drive.handbrake) drive.throttle = 1;
  }

  after(dt: number): void {
    const { vehicle, hero } = this.arena, { settings } = this;
    this.clock += dt;
    if (this.endless) return;
    const driving = !hero.out, rushing = vehicle.rushLeft > 0;
    if (vehicle.rushLeft > this.rush + 1) this.gain('arch');
    this.rush = vehicle.rushLeft;
    if (driving && vehicle.boosting && !rushing) {
      this.released = 0;
      this.left = Math.max(0, this.left - dt);
      if (!this.left && !this.dry) { this.dry = true; this.onDry?.(); }
    } else if ((this.released += dt) > settings.rest) this.left = Math.min(settings.tank, this.left + settings.trickle * dt);
    if (!driving || rushing) { this.air = this.flight = this.slide = this.shake = this.shaken = 0; return; }
    this.watchGround(vehicle, dt);
    this.watchJump(vehicle, dt);
    this.watchDrift(vehicle, dt);
    this.watchClose(vehicle);
  }

  update(): void { this.masked = false; }

  private watchJump(vehicle: Vehicle, dt: number): void {
    if (vehicle.airborne) {
      if (!this.air) this.launch = Math.abs(vehicle.speed);
      this.air += dt;
      return;
    }
    if (this.air) {
      if (this.air >= JUMP.from) { this.flight = Math.min(JUMP.most, this.air); this.landed = 0; }
      this.air = 0;
    }
    if (!this.flight || (this.landed += dt) < JUMP.settle) return;
    // Landed on its wheels, and still going: a crash gives nothing.
    if (this.upright(vehicle) > 0.75 && Math.abs(vehicle.speed) > JUMP.keep * this.launch) this.gain('jump', this.flight);
    this.flight = 0;
  }

  private watchDrift(vehicle: Vehicle, dt: number): void {
    if (vehicle.drifting && Math.abs(vehicle.speed) > DRIFT.speed) {
      const before = this.slide;
      this.slide += dt;
      if (this.slide >= DRIFT.from) this.gain('drift', before < DRIFT.from ? this.slide : dt);
    } else if (this.slide) {
      if (this.slide >= DRIFT.from) this.onGain?.('drift', this.settings.gains.drift * this.slide);
      this.slide = 0;
    }
  }

  /** Stones and ridges taken at full speed: what shakes him pays him. */
  private watchGround(vehicle: Vehicle, dt: number): void {
    const { y } = vehicle.chassis.linvel(), hit = vehicle.airborne ? 0 : Math.min(40, Math.abs(y - this.rose) / dt);
    this.rose = y;
    this.shake += (hit - this.shake) * Math.min(1, ROUGH.ease * dt);
    if (this.shake > ROUGH.shake && Math.abs(vehicle.speed) > ROUGH.speed) {
      this.shaken += dt;
      if (this.shaken > ROUGH.from) this.gain('rough', dt);
    } else if (this.shaken) {
      if (this.shaken > ROUGH.from + 1) this.onGain?.('rough', this.settings.gains.rough * (this.shaken - ROUGH.from));
      this.shaken = 0;
    }
  }

  /** Something solid went by within arm's reach, at speed, without being touched. */
  private watchClose(vehicle: Vehicle): void {
    const speed = Math.abs(vehicle.speed), { clock } = this;
    if (speed > GRAZE.speed && !vehicle.airborne) {
      const { chassis, extent } = vehicle, r = chassis.rotation();
      this.turn.set(r.x, r.y, r.z, r.w);
      this.middle.set((extent.min.x + extent.max.x) / 2, (GRAZE.low + GRAZE.high) / 2, (extent.min.z + extent.max.z) / 2).applyQuaternion(this.turn).add(chassis.translation() as THREE.Vector3);
      const { EXCLUDE_DYNAMIC, EXCLUDE_SENSORS } = RAPIER.QueryFilterFlags;
      this.arena.world.intersectionsWithShape(this.middle, this.turn, this.box!, this.meet, EXCLUDE_DYNAMIC | EXCLUDE_SENSORS, undefined, undefined, chassis, notGround);
    }
    for (const [handle, one] of this.close) {
      if (one.seen === clock) continue;
      this.close.delete(handle);
      this.known.set(handle, clock);
      if (speed > GRAZE.keep * one.speed) this.gain('graze');
    }
    if (this.known.size > 40) for (const [handle, when] of this.known) if (clock - when > GRAZE.again) this.known.delete(handle);
  }

  private readonly meet = ({ handle }: RAPIER.Collider): boolean => {
    const { clock } = this, one = this.close.get(handle);
    if (one) one.seen = clock;
    else if (clock - (this.known.get(handle) ?? -Infinity) > GRAZE.again) this.close.set(handle, { speed: Math.abs(this.vehicle!.speed), seen: clock });
    else this.known.set(handle, clock);
    return true;
  };

  private upright(vehicle: Vehicle): number {
    const r = vehicle.chassis.rotation();
    return this.up.set(0, 1, 0).applyQuaternion(this.turn.set(r.x, r.y, r.z, r.w)).y;
  }

  private giveBack(): void { if (this.vehicle && this.own) Object.assign(this.vehicle.tuning, this.own); }
  dispose(): void { this.giveBack(); this.vehicle = this.own = null; }
}

const notGround = (other: RAPIER.Collider): boolean => other.shapeType() !== RAPIER.ShapeType.HeightField;
