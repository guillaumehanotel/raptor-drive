import { tuningOf } from '../profiles';
import { clamp, lerp } from './math';
import { fitted, type Gearbox, limiterOf, type Motor, MOTORS, type MotorSpec } from './motors';

/** What a kind of gearbox does to its engine. Revs are shares of its range, from its idle to its red line. */
interface Manners {
  /** s without pull while the gears swap. */
  time: number;
  /** Share of the pull left meanwhile. */
  keep: number;
  /** Goes up a gear above, foot barely down, then flat out. */
  up: readonly [number, number];
  /** Goes down a gear below. */
  down: readonly [number, number];
  /** The same while braking: the lower gear helps. */
  braking: number;
  /** 1/s, how fast the engine joins the wheels again. */
  grip: number;
  /** Revs given flat out before the wheels follow. */
  launch: number;
  /** How far ahead of the wheels it runs when it works hard. */
  slip: number;
  /** Foot off: takes a higher gear to rest the engine, instead of holding the vehicle back. */
  rests: boolean;
}

const BOXES: Record<Gearbox, Manners> = {
  automatic: { time: 0.14, keep: 0.35, up: [0.31, 0.94], down: [0.13, 0.72], braking: 0.2, grip: 18, launch: 0.3, slip: 0.015, rests: true },
  slushbox: { time: 0.55, keep: 0.8, up: [0.3, 0.93], down: [0.1, 0.66], braking: 0.12, grip: 3.6, launch: 0.34, slip: 0.07, rests: true },
  manual: { time: 0.28, keep: 0, up: [0.36, 0.94], down: [0.14, 0.7], braking: 0.36, grip: 24, launch: 0.36, slip: 0, rests: false },
  sequential: { time: 0.06, keep: 1, up: [0.42, 0.92], down: [0.2, 0.74], braking: 0.46, grip: 34, launch: 0.42, slip: 0, rests: false },
  governed: { time: 0, keep: 1, up: [1, 1], down: [0, 0], braking: 0, grip: 3, launch: 0, slip: 0, rests: false },
  none: { time: 0, keep: 1, up: [1, 1], down: [0, 0], braking: 0, grip: 1, launch: 0, slip: 0, rests: false },
};
const DOWN_SLIDING = 0.86; // a slide is held high in the revs
const MIN_GEAR_TIME = 0.45; // s
const TOP_GEAR = 0.93; // of the red line, where the last gear is when the boost stops pushing
const BLIP = { load: 0.6, over: 1.03 }; // the stab of throttle that brings the engine up to a lower gear
const FREE = { up: 2.2, down: 1.3, flying: 0.16, falling: 0.8 }; // ranges per second: at rest with the wheels in the air, both ways, in a jump, clutch open
const JOLT = { full: 0.7, dip: 0.09, fade: 0.11 }; // s in the air for all of it, share of the revs lost when the wheels touch down, s
const GOVERNOR = { hold: 0.9, sag: 0.07, boost: 1.08, up: 2, down: 3.2 }; // the last one lets go of it

const CRANK = { time: 0.75, rpm: 220, catch: 0.23 }; // s, then the revs jump to that share of their range before they settle
const TRIAL = { wait: 0.25, time: 2 }; // s: once the player stops browsing, then how long the engine is heard
const SPOOL = { up: 1.5, down: 1.3, trial: 3.2 }; // s, the turbines of the podracer, then how long they are tried

export interface DriveState {
  /** m/s along the truck. */
  forward: number;
  /** Pedals, 0..1. */
  throttle: number;
  reverse: number;
  boost: boolean;
  /** How hard the engine works, 0..1: see effort.ts. */
  effort: number;
  /** Sine of the slope, positive uphill. */
  slope: number;
  /** Extra wheel speed from tires digging into the sand, m/s. */
  wheelspin: number;
  airborne: boolean;
  sliding: boolean;
}

const RPM = 60 / (2 * Math.PI); // for 1 rad/s
const approach = (value: number, target: number, rate: number, dt: number) => value + (target - value) * (1 - Math.exp(-rate * dt));

/** Turns of the engine for one of the wheels, on top of the gear. */
function finalDrive(motor: Motor, engine: Motor): number {
  const { redline, ratios, radius } = fitted(motor, engine);
  return (TOP_GEAR * redline * radius) / (RPM * ratios.at(-1)! * tuningOf(motor).boostSpeed);
}

/** m/s of a vehicle whose engine turns at that speed, its clutch closed. */
export function speedIn(motor: Motor, gear: number, rpm: number, engine = motor): number {
  const { radius, ratios, gearbox } = MOTORS[motor];
  return gearbox === 'governed' || gearbox === 'none' ? 0 : (rpm * radius) / (RPM * finalDrive(motor, engine) * ratios[gear - 1]);
}

/** Far beyond the speed of the last gear (somersault, arch), the revs stay just below the red line. */
function ease(rpm: number, redline: number): number {
  const knee = 0.94 * redline, room = 0.99 * redline - knee;
  return rpm < knee ? rpm : knee + room * (1 - Math.exp((knee - rpm) / room));
}

/**
 * Engine speed and gearbox for the sound and tachometer. The arcade physics keeps its own push.
 */
export class Drivetrain {
  rpm = 0;
  gear = 1;
  load = 0; // 0 = foot off, 1 = full throttle
  /** The ignition is off for an instant, throttle open: a gear going in. */
  cut = false;
  /** Held by its limiter. The audio thread blinks the ignition: an image lasts longer than a blink. */
  limiting = false;
  /** The starter motor turns the engine. */
  cranking = false;
  running = false;
  private crank = 0; // s
  private trial = -1; // s since a vehicle was chosen on the title screen, -1 = not trying one
  private wheelSpeed = 0;
  private intent = 0; // slow memory of the pedal: gears are not swapped at every tap
  private sinceShift = 1;
  private climbing = false; // the last change was to a higher gear
  private flight = 0; // s in the air
  private jolt = 0; // 0..1, the wheels just touched down
  private final: number;
  private spec: MotorSpec;

  /** `engine`: whose engine it is, when it comes from another vehicle. */
  constructor(public motor: Motor, private engine = motor) {
    this.spec = fitted(motor, engine);
    this.final = finalDrive(motor, engine);
  }

  select(motor: Motor): void {
    this.motor = this.engine = motor;
    this.spec = MOTORS[motor];
    this.final = finalDrive(motor, motor);
    this.gear = Math.min(this.gear, this.spec.ratios.length);
    this.sinceShift = 1;
    this.jolt = this.flight = 0;
    this.cut = this.limiting = false;
    if (this.running) this.rpm = this.spec.idle;
  }

  get shifting(): boolean {
    return this.sinceShift < this.swap;
  }

  /** s, how long this gearbox takes. */
  private get swap(): number {
    const { gearbox, swap } = this.spec;
    return swap ?? BOXES[gearbox].time;
  }

  /** On the title screen: the engine starts, is heard for a moment, then stops. */
  preview(): void {
    this.stop();
    this.trial = 0;
  }

  /** The driver got out. */
  shutDown(): void {
    if (this.running || this.cranking) this.stop();
  }

  private stop(): void {
    this.running = this.cranking = this.cut = this.limiting = false;
    this.rpm = this.crank = this.load = this.jolt = 0;
    this.trial = -1;
  }

  private tryOut(dt: number): void {
    const before = this.trial;
    this.trial += dt;
    if (before < TRIAL.wait && this.trial >= TRIAL.wait) this.ignite();
    if (this.motor === 'teemto') {
      if (this.trial > TRIAL.wait + SPOOL.trial + SPOOL.down) this.stop();
      return;
    }
    if (this.trial > TRIAL.wait + CRANK.time + TRIAL.time) this.stop();
  }

  start(): void {
    this.trial = -1; // an engine being tried keeps running
    this.ignite();
  }

  private ignite(): void {
    if (this.spec.gearbox === 'none') this.running = true;
    else if (!this.running) this.cranking = true;
  }

  update(s: DriveState, dt: number): void {
    if (this.trial >= 0) this.tryOut(dt);
    if (this.motor === 'teemto') return this.spool(s, dt);
    if (this.motor === 'verona') {
      this.rpm = 0;
      this.load = s.throttle;
      this.cranking = false;
      return;
    }
    const { idle, redline, gearbox, ratios, radius, reverse, diesel, spirit = 1 } = this.spec, box = BOXES[gearbox], range = redline - idle;
    if (!this.running) {
      if (!this.cranking) return;
      this.rpm = approach(this.rpm, CRANK.rpm, 12, dt);
      if ((this.crank += dt) < CRANK.time) return;
      this.cranking = false;
      this.running = true;
      this.rpm = idle + range * CRANK.catch;
    }
    const settling = this.crank > 0 && (this.crank -= dt * 0.5) > 0;
    const ahead = s.forward > -1;
    const pedal = Math.max(ahead ? s.throttle : 0, s.forward < 1 ? s.reverse : 0);
    if (gearbox === 'governed') {
      const target = idle + range * (s.boost ? GOVERNOR.boost : GOVERNOR.hold * pedal - GOVERNOR.sag * s.effort);
      this.load = approach(this.load, s.effort, 14, dt);
      this.rpm = approach(this.rpm, Math.max(idle, target), settling ? 3.5 : target > this.rpm ? GOVERNOR.up : GOVERNOR.down, dt);
      return;
    }
    this.sinceShift += dt;
    // Foot off for a moment, whoever holds the lever still means to go on.
    this.intent = approach(this.intent, pedal, pedal > this.intent ? 4 : pedal < 0.05 && !box.rests ? 0.2 : 1.1, dt);

    const reversing = s.reverse > 0 && s.forward < 1;
    const perMeter = (RPM * this.final) / radius * (reversing ? reverse : 1); // rpm for 1 m/s, in a gear of 1
    const inGear = (gear: number) => this.wheelSpeed * perMeter * (reversing ? 1 : ratios[gear - 1]);

    // On the ground the wheels follow it, plus what they dig. In the air nothing holds them.
    const ground = Math.abs(s.forward) + s.wheelspin * pedal;
    if (s.airborne) {
      this.flight += dt;
      const each = perMeter * (reversing ? 1 : ratios[this.gear - 1]), most = Math.max(this.wheelSpeed, (1.03 * limiterOf(this.engine)) / each);
      const revs = this.gear > 1 ? (pedal ? pedal * FREE.flying : -FREE.flying) : pedal ? pedal * FREE.up : -FREE.down;
      this.wheelSpeed = clamp(this.wheelSpeed + ((revs * range * spirit) / each) * dt, 0, most);
    } else {
      if (this.flight > 0.12) this.jolt = Math.max(this.jolt, Math.min(1, this.flight / JOLT.full));
      this.flight = 0;
      this.wheelSpeed = approach(this.wheelSpeed, ground, 14, dt);
    }
    this.jolt *= Math.exp(-dt / JOLT.fade);

    const braking = s.reverse > 0 && s.forward > 1;
    if (reversing || (ground < 1 && !s.airborne)) this.gear = 1;
    else if (!s.airborne && this.jolt < 0.1 && this.sinceShift > Math.max(MIN_GEAR_TIME, this.swap * 1.6)) {
      const holding = pedal < 0.05 && (!box.rests || s.slope < -0.1);
      const up = idle + range * (holding ? 1 : lerp(box.up[0], box.up[1], Math.max(this.intent, pedal)));
      const down = idle + range * (braking ? box.braking : lerp(box.down[0], s.sliding ? DOWN_SLIDING : box.down[1], this.intent));
      if (inGear(this.gear) > up && this.gear < ratios.length) this.shift(1);
      else {
        // A kickdown skips gears, as the real 10-speed does.
        let lower = this.gear;
        while (lower > 1 && inGear(lower - 1) < down) lower--;
        if (lower < this.gear) this.shift(lower - this.gear);
      }
    }

    // The torque converter slips, or the clutch: the engine can rev above the wheels at low speed, never stall.
    const wheels = inGear(this.gear), coupled = wheels * (1 + box.slip * this.load), swapping = this.shifting;
    const wanted = Math.max(coupled, idle + (range * box.launch * pedal) / this.gear);
    let target = s.airborne && this.gear === 1 ? wanted : ease(wanted, redline);
    let rate = settling ? 3.5 : wheels > idle + 0.08 * range ? box.grip : 7;
    let load = s.effort;
    this.cut = false;
    if (swapping && gearbox === 'manual') {
      if (this.climbing) { load = 0; rate = 0; this.rpm = Math.max(target, this.rpm - range * FREE.falling * spirit * dt); }
      else { load = BLIP.load; target *= BLIP.over; rate = 14; }
    } else if (swapping && gearbox === 'sequential') {
      if (this.climbing) this.cut = true;
      else { load = BLIP.load; target *= BLIP.over; }
    } else if (swapping) load *= box.keep;
    // Back on the ground, the wheels were turning too fast: the whole driveline is jerked.
    target *= 1 - JOLT.dip * this.jolt;
    load = Math.min(1, load + 0.5 * this.jolt * pedal);
    const most = limiterOf(this.engine);
    const held = target >= most - 5 && pedal > 0.3 && this.rpm > most - 0.04 * range;
    this.limiting = held && !diesel;
    if (held && diesel) load *= 0.45;
    this.load = approach(this.load, load, 22, dt);
    this.rpm = approach(this.rpm, clamp(target, idle, most), rate, dt);
  }

  private shift(step: number): void {
    this.gear += step;
    this.climbing = step > 0;
    this.sinceShift = 0;
  }

  /** The turbines of the podracer. */
  private spool(s: DriveState, dt: number): void {
    const { idle } = MOTORS.teemto;
    this.load = Math.max(s.throttle, s.reverse);
    if (!this.running) return;
    if (this.trial > TRIAL.wait + SPOOL.trial) this.rpm = Math.max(0, this.rpm - idle * dt / SPOOL.down);
    else if (this.rpm < idle) this.rpm = Math.min(idle, this.rpm + idle * dt / SPOOL.up);
    else this.rpm = approach(this.rpm, idle + 2100 * this.load + Math.min(2800, Math.abs(s.forward) * 18), 5, dt);
  }
}
