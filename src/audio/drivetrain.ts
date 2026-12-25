import { clamp, lerp } from './math';

/**
 * Engine speed and gearbox for the sound and tachometer. The arcade physics keeps its own push.
 */
export const IDLE_RPM = 680;
export const REDLINE = 5900;
export const LIMITER_RPM = REDLINE + 150;
export const RATIOS = [4.696, 2.985, 2.146, 1.769, 1.52, 1.275, 1, 0.854, 0.689, 0.636];
// Sound and tachometer only. These ratios are tuned for arcade speeds.
export const DRIVES = {
  tuktuk: { idle: 1280, ratios: [3.6, 2.1, 1.4, 1], reverse: 3.6, final: 5.3, radius: 0.302 },
  verona: { idle: 0, ratios: [1], reverse: 1, final: 1, radius: 0.355 },
  teemto: { idle: 990, ratios: [1], reverse: 1, final: 1, radius: 0.47 },
  vw: { idle: 790, ratios: [3.8, 2.06, 1.32, 0.89], reverse: 3.8, final: 4.85, radius: 0.338 },
  ranger: { idle: IDLE_RPM, ratios: RATIOS, reverse: 4.866, final: 4.1, radius: 0.4675 },
  sandshark: { idle: 1050, ratios: [3.4, 2.1, 1.5, 1.14, 0.92], reverse: 3.4, final: 4.7, radius: 0.53 },
  hopper: { idle: 860, ratios: [3.3, 2.05, 1.45, 1.1, 0.88], reverse: 3.2, final: 4.6, radius: 0.565 },
  multipla: { idle: 840, ratios: [3.9, 2.24, 1.44, 1.03, 0.77], reverse: 3.9, final: 3.7, radius: 0.31 },
  batmobile: { idle: 720, ratios: [3.1, 2.1, 1.55, 1.2, 0.96, 0.76], reverse: 3, final: 4.2, radius: 0.66 },
  impala: { idle: 640, ratios: [2.48, 1.48, 1], reverse: 2.08, final: 3.9, radius: 0.338 },
  delorean: { idle: 870, ratios: [3.36, 2.06, 1.38, 1.06, 0.82], reverse: 3.18, final: 3.44, radius: 0.32 },
  citroen: { idle: 780, ratios: [5.2, 2.8, 1.85, 1.32], reverse: 5.2, final: 4.1, radius: 0.306 },
  sv650: { idle: 1250, ratios: [2.46, 1.78, 1.38, 1.13, 0.96, 0.85], reverse: 2.46, final: 4, radius: 0.315 },
  gti: { idle: 890, ratios: [2.92, 1.85, 1.36, 1.07, 0.87], reverse: 3.33, final: 4.05, radius: 0.279 },
  nissan: { idle: 850, ratios: [3.32, 1.9, 1.31, 1, 0.76], reverse: 3.38, final: 3.95, radius: 0.311 },
  forklift: { idle: 760, ratios: [4.4, 2.3], reverse: 4.4, final: 4.4, radius: 0.319 },
  boomlift: { idle: 920, ratios: [4.2, 2.2], reverse: 4.2, final: 5.2, radius: 0.37 },
  peugeot: { idle: 825, ratios: [4.1, 2.37, 1.56, 1.16, 0.86, 0.67], reverse: 3.7, final: 3.25, radius: 0.326 },
  landcruiser: { idle: 700, ratios: [4.1, 2.35, 1.52, 1.12, 0.88], reverse: 4, final: 4.3, radius: 0.4 },
};
export type Motor = keyof typeof DRIVES;
const SHIFT_TIME = 0.16; // s, torque is cut while the gears swap
const CRANK = { time: 0.75, rpm: 220, catch: 1900 }; // s, then the revs jump before they settle
const TRIAL = { wait: 0.25, time: 2 }; // s: once the player stops browsing, then how long the engine is heard
const SPOOL = { up: 1.5, down: 1.3, trial: 3.2 }; // s, the turbines of the podracer, then how long they are tried
const MIN_GEAR_TIME = 0.45; // s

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

export class Drivetrain {
  constructor(public motor: Motor) {}

  select(motor: Motor): void {
    this.motor = motor;
    this.gear = Math.min(this.gear, DRIVES[motor].ratios.length);
    this.sinceShift = 1;
    if (this.running) this.rpm = DRIVES[motor].idle;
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
      const { idle } = DRIVES.teemto;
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
    if (!this.running) {
      if (!this.cranking) return;
      this.rpm += (CRANK.rpm - this.rpm) * (1 - Math.exp(-12 * dt));
      if ((this.crank += dt) < CRANK.time) return;
      this.cranking = false;
      this.running = true;
      this.rpm = CRANK.catch;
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
    const { idle, ratios, radius, final, reverse } = DRIVES[this.motor];
    const inGear = (gear: number) =>
      (this.wheelSpeed / radius) * (60 / (2 * Math.PI)) * final * (reversing ? reverse : ratios[gear - 1]);
    if (reversing || (ground < 1 && !s.airborne)) this.gear = 1;
    else if (!s.airborne && this.sinceShift > MIN_GEAR_TIME) {
      const up = lerp(2300, 5600, this.intent);
      const down = lerp(1350, s.sliding ? 5200 : 4100, this.intent);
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
    const target = clamp(Math.max(coupled, idle + pedal * 1500), idle, LIMITER_RPM);
    const rate = this.shifting ? 16 : this.crank > 0 && (this.crank -= dt * 0.5) > 0 ? 3.5 : coupled > idle + 400 ? 22 : 7;
    this.rpm += (target - this.rpm) * (1 - Math.exp(-rate * dt));
  }

  private shift(step: number): void {
    this.gear += step;
    this.sinceShift = 0;
  }
}
