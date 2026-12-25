import { tuningOf } from '../profiles';
import { clamp, lerp } from './math';
import { limiterOf, type Motor, MOTORS } from './motors';

/**
 * Engine speed and gearbox for the sound and tachometer. The arcade physics keeps its own push.
 */
const SHIFT_TIME = 0.16; // s, torque is cut while the gears swap
const CRANK = { time: 0.75, rpm: 220, catch: 0.23 }; // s, then the revs jump to that share of their range before they settle
const TRIAL = { wait: 0.25, time: 2 }; // s: once the player stops browsing, then how long the engine is heard
const SPOOL = { up: 1.5, down: 1.3, trial: 3.2 }; // s, the turbines of the podracer, then how long they are tried
const MIN_GEAR_TIME = 0.45; // s
// Shares of the range of the engine, from its idle to its red line. [foot barely down, flat out]
const UP = [0.31, 0.94];
const DOWN = [0.13, 0.65];
const DOWN_SLIDING = 0.86;
const CLUTCH = 0.29; // how high it revs against wheels that do not turn yet
const TOP_GEAR = 0.93; // of the red line, where the last gear is when the boost stops pushing
/** Far beyond the speed of the last gear (somersault, arch), the revs stay just below the red line. */
const ease = (rpm: number, redline: number) => {
  const knee = 0.94 * redline, room = 0.99 * redline - knee;
  return rpm < knee ? rpm : knee + room * (1 - Math.exp((knee - rpm) / room));
};

export interface DriveState {
  /** m/s along the truck. */
  forward: number;
  /** Pedals, 0..1. */
  throttle: number;
  reverse: number;
  /** Extra wheel speed from tires digging into the sand, m/s. */
  wheelspin: number;
  airborne: boolean;
  sliding: boolean;
}

const RPM = 60 / (2 * Math.PI); // for 1 rad/s

/** Turns of the engine for one of the wheels, on top of the gear. */
function finalDrive(motor: Motor): number {
  const { redline, ratios, radius } = MOTORS[motor];
  return (TOP_GEAR * redline * radius) / (RPM * ratios.at(-1)! * tuningOf(motor).boostSpeed);
}

export class Drivetrain {
  constructor(public motor: Motor) { this.final = finalDrive(motor); }

  select(motor: Motor): void {
    this.motor = motor;
    this.final = finalDrive(motor);
    this.gear = Math.min(this.gear, MOTORS[motor].ratios.length);
    this.sinceShift = 1;
    if (this.running) this.rpm = MOTORS[motor].idle;
  }

  rpm = 0;
  gear = 1;
  load = 0; // 0 = foot off, 1 = full throttle
  /** The starter motor turns the engine. */
  cranking = false;
  running = false;
  private crank = 0; // s
  private trial = -1; // s since a vehicle was chosen on the title screen, -1 = not trying one
  private wheelSpeed = 0;
  private intent = 0; // slow memory of the pedal: gears are not swapped at every tap
  private sinceShift = 1;
  private final: number;

  get shifting(): boolean {
    return this.sinceShift < SHIFT_TIME;
  }

  /** On the title screen: the engine starts, is heard for a moment, then stops. */
  preview(): void {
    this.stop();
    this.trial = 0;
  }

  /** The driver got out. */
  cut(): void {
    if (this.running || this.cranking) this.stop();
  }

  private stop(): void {
    this.running = this.cranking = false;
    this.rpm = this.crank = this.load = 0;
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
    if (this.motor === 'teemto' || this.motor === 'verona') this.running = true;
    else if (!this.running) this.cranking = true;
  }

  update(s: DriveState, dt: number): void {
    if (this.trial >= 0) this.tryOut(dt);
    if (this.motor === 'teemto') {
      this.load = Math.max(s.throttle, s.reverse);
      const { idle } = MOTORS.teemto;
      if (!this.running) return;
      if (this.trial > TRIAL.wait + SPOOL.trial) {
        this.rpm = Math.max(0, this.rpm - idle * dt / SPOOL.down);
        return;
      }
      if (this.rpm < idle) {
        this.rpm = Math.min(idle, this.rpm + idle * dt / SPOOL.up);
        return;
      }
      const target = idle + 2100 * this.load + Math.min(2800, Math.abs(s.forward) * 18);
      this.rpm += (target - this.rpm) * (1 - Math.exp(-5 * dt));
      return;
    }
    if (this.motor === 'verona') {
      this.rpm = 0;
      this.load = s.throttle;
      this.cranking = false;
      return;
    }
    const { idle, redline, ratios, radius, reverse } = MOTORS[this.motor];
    if (!this.running) {
      if (!this.cranking) return;
      this.rpm += (CRANK.rpm - this.rpm) * (1 - Math.exp(-12 * dt));
      if ((this.crank += dt) < CRANK.time) return;
      this.cranking = false;
      this.running = true;
      this.rpm = lerp(idle, redline, CRANK.catch);
    }
    const ahead = s.forward > -1;
    const pedal = Math.max(ahead ? s.throttle : 0, s.forward < 1 ? s.reverse : 0);
    this.sinceShift += dt;
    this.intent += (pedal - this.intent) * (1 - Math.exp(-dt / (pedal > this.intent ? 0.25 : 0.9)));

    // In the air the wheels run free; on the ground they follow it, plus what they dig.
    const ground = Math.abs(s.forward) + s.wheelspin * pedal;
    if (s.airborne) this.wheelSpeed = clamp(this.wheelSpeed + (pedal ? 26 * pedal : -5) * dt, 0, 60);
    else this.wheelSpeed += (ground - this.wheelSpeed) * (1 - Math.exp(-14 * dt));

    const reversing = s.reverse > 0 && s.forward < 1;
    const inGear = (gear: number) =>
      (this.wheelSpeed / radius) * RPM * this.final * (reversing ? reverse : ratios[gear - 1]);
    if (reversing || (ground < 1 && !s.airborne)) this.gear = 1;
    else if (!s.airborne && this.sinceShift > MIN_GEAR_TIME) {
      const up = lerp(idle, redline, lerp(UP[0], UP[1], this.intent));
      const down = lerp(idle, redline, lerp(DOWN[0], s.sliding ? DOWN_SLIDING : DOWN[1], this.intent));
      if (inGear(this.gear) > up && this.gear < ratios.length) this.shift(1);
      else {
        // A kickdown skips gears, as the real 10-speed does.
        let lower = this.gear;
        while (lower > 1 && inGear(lower - 1) < down) lower--;
        if (lower < this.gear) this.shift(lower - this.gear);
      }
    }

    const load = this.shifting ? 0.15 * pedal : pedal;
    this.load += (load - this.load) * (1 - Math.exp(-dt / 0.045));

    // The torque converter slips: the engine can rev above the wheels at low speed, never stall.
    const coupled = inGear(this.gear);
    const wanted = Math.max(coupled, lerp(idle, redline, CLUTCH * pedal));
    const target = clamp(s.airborne ? wanted : ease(wanted, redline), idle, limiterOf(this.motor));
    const rate = this.shifting ? 16 : this.crank > 0 && (this.crank -= dt * 0.5) > 0 ? 3.5 : coupled > lerp(idle, redline, 0.08) ? 22 : 7;
    this.rpm += (target - this.rpm) * (1 - Math.exp(-rate * dt));
  }

  private shift(step: number): void {
    this.gear += step;
    this.sinceShift = 0;
  }
}
