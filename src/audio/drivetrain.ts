import { clamp, lerp } from './math';

/**
 * Engine speed and gearbox for the sound and tachometer. The arcade physics keeps its own push.
 */
export const IDLE_RPM = 680;
export const REDLINE = 5900;
export const LIMITER_RPM = REDLINE + 150;
export const RATIOS = [4.696, 2.985, 2.146, 1.769, 1.52, 1.275, 1, 0.854, 0.689, 0.636];
const REVERSE_RATIO = 4.866;
const FINAL_DRIVE = 4.1;
const WHEEL_RADIUS = 0.4675;
const SHIFT_TIME = 0.16; // s, torque is cut while the gears swap
const CRANK = { time: 0.75, rpm: 220, catch: 1900 }; // s, then the revs jump before they settle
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
  rpm = 0;
  gear = 1;
  load = 0; // 0 = foot off, 1 = full throttle
  /** The starter motor turns the engine. */
  cranking = false;
  running = false;
  private crank = 0; // s
  private wheelSpeed = 0;
  private intent = 0; // slow memory of the pedal: gears are not swapped at every tap
  private sinceShift = 1;

  get shifting(): boolean {
    return this.sinceShift < SHIFT_TIME;
  }

  start(): void {
    if (!this.running) this.cranking = true;
  }

  update(s: DriveState, dt: number): void {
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
    const inGear = (gear: number) =>
      (this.wheelSpeed / WHEEL_RADIUS) * (60 / (2 * Math.PI)) * FINAL_DRIVE * (reversing ? REVERSE_RATIO : RATIOS[gear - 1]);
    if (reversing || (ground < 1 && !s.airborne)) this.gear = 1;
    else if (!s.airborne && this.sinceShift > MIN_GEAR_TIME) {
      const up = lerp(2300, 5600, this.intent);
      const down = lerp(1350, s.sliding ? 5200 : 4100, this.intent);
      if (inGear(this.gear) > up && this.gear < RATIOS.length) this.shift(1);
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
    const target = clamp(Math.max(coupled, IDLE_RPM + pedal * 1500), IDLE_RPM, LIMITER_RPM);
    const rate = this.shifting ? 16 : this.crank > 0 && (this.crank -= dt * 0.5) > 0 ? 3.5 : coupled > IDLE_RPM + 400 ? 22 : 7;
    this.rpm += (target - this.rpm) * (1 - Math.exp(-rate * dt));
  }

  private shift(step: number): void {
    this.gear += step;
    this.sinceShift = 0;
  }
}
