import { tuningOf } from '../profiles';
import type { Place } from './acoustics';
import { Drivetrain } from './drivetrain';
import { effort } from './effort';
import { clamp, lerp } from './math';
import type { Motor } from './motors';
import { closedOf } from './rain';
import type { Telemetry } from './synth';

/** What the driver and the road do at one moment. */
export interface Moment {
  throttle?: number;
  reverse?: number;
  boost?: boolean;
  /** rad, uphill is positive. */
  slope?: number;
  airborne?: boolean;
  /** Hard ground instead of sand. */
  road?: boolean;
}

export interface Scenario {
  id: string;
  label: string;
  seconds: number;
  /** Speed at the start, as a share of the top speed. */
  from?: number;
  /** The engine is off, the starter turns it. */
  cold?: boolean;
  at(t: number, drive: { speed: number; top: number }): Moment;
}

const DEG = Math.PI / 180;
/** The foot of somebody who wants that speed, in km/h. */
const hold = (speed: number, wanted: number) => clamp(0.3 + (wanted - speed * 3.6) / 15, 0, 1);
const within = (t: number, from: number, to: number) => t >= from && t < to;

/** The same drives for the tools and for the audio lab: the only way to compare two engines, or two versions of one. */
export const SCENARIOS: readonly Scenario[] = [
  { id: 'start', label: 'Démarrage à froid', seconds: 5, cold: true, at: () => ({}) },
  { id: 'idle', label: 'Ralenti', seconds: 6, at: () => ({}) },
  { id: 'revs', label: 'Accélérations à vide', seconds: 7, at: (t) => ({ airborne: true, throttle: within(t, 0.6, 1) || within(t, 2, 2.5) || within(t, 3.6, 4.6) ? 1 : 0 }) },
  { id: 'hundred', label: '0 → 100 km/h', seconds: 9, at: (t, { speed }) => ({ road: true, throttle: t > 0.6 ? hold(speed, 100) : 0 }) },
  { id: 'twohundred', label: '0 → 200 km/h', seconds: 14, at: (t, { speed, top }) => ({ road: true, throttle: t > 0.6 ? hold(speed, 200) : 0, boost: speed > 0.75 * top && speed < 190 / 3.6 }) },
  { id: 'shifts', label: 'Passage des rapports', seconds: 12, at: (t) => ({ road: true, throttle: t > 0.5 ? 0.7 : 0 }) },
  { id: 'downshift', label: 'Rétrogradage', seconds: 9, from: 0.62, at: (t) => (t < 2 ? { road: true, throttle: 0.3 } : t < 5 ? { road: true, throttle: 1 } : { road: true, reverse: 0.8 }) },
  { id: 'lift', label: 'Lever de pied', seconds: 9, from: 0.4, at: (t) => ({ road: true, throttle: within(t, 0.3, 3.5) || within(t, 6.5, 7.5) ? 1 : 0 }) },
  { id: 'lug', label: 'Reprise à bas régime', seconds: 7, from: 0.18, at: (t) => ({ road: true, throttle: t < 1.5 ? 0.15 : 1 }) },
  { id: 'dune', label: 'Franchissement d’une dune', seconds: 9, from: 0.3, at: (t) => (t < 1.5 ? { throttle: 0.6 } : t < 5 ? { slope: 22 * DEG, throttle: 1 } : { slope: -20 * DEG }) },
  { id: 'jump', label: 'Saut et réception', seconds: 6, from: 0.45, at: (t) => ({ throttle: 1, airborne: within(t, 1.2, 2.8) || within(t, 3.1, 3.5) }) },
  { id: 'limiter', label: 'Rupteur', seconds: 5, at: (t) => ({ airborne: true, throttle: within(t, 0.4, 4) ? 1 : 0 }) },
  { id: 'boost', label: 'Boost', seconds: 9, from: 0.5, at: (t) => ({ road: true, throttle: 0.6, boost: within(t, 1.5, 6.5) }) },
];

const OPEN: Place = { front: 0, distance: 7, pan: 0, cabin: 0, hidden: 0 };
/** Where the ears can be. */
export const SPOTS = {
  behind: { label: 'Derrière', ...OPEN },
  ahead: { label: 'Devant', ...OPEN, front: 1 },
  wheel: { label: 'Au volant', ...OPEN, front: 0.5, distance: 1, cabin: 1 },
  foot: { label: 'À pied', ...OPEN, front: 0.4, distance: 14, pan: -0.45 },
  dune: { label: 'Derrière une dune', ...OPEN, front: 0.4, distance: 24, pan: 0.3, hidden: 1 },
};
export type Spot = keyof typeof SPOTS;
/** Not all cabins are as closed. */
export function placeOf(spot: Spot, motor: Motor): Place {
  const { front, distance, pan, cabin, hidden } = SPOTS[spot];
  return { front, distance, pan, cabin: cabin * closedOf(motor), hidden };
}

export const STEP = 1 / 60; // s
const GRAVITY = 14; // m/s², as in vehicle.ts
const HEFT = 4 / 2200; // four wheels, and the mass their forces are written for
const AIR = 0.05; // 1/s, the damping of the chassis there

/** A vehicle on an imaginary road: just enough physics to work its engine as the game does. */
export class TestDrive {
  time = 0;
  speed: number;
  readonly drivetrain: Drivetrain;
  private readonly tuning: ReturnType<typeof tuningOf>;
  private boost = 0;
  private kick = 0;
  private gain = 0; // m/s²

  /** `engine`: whose engine it is, when it comes from another vehicle. */
  constructor(readonly motor: Motor, readonly scenario: Scenario, private readonly engine = motor) {
    this.tuning = tuningOf(motor);
    this.drivetrain = new Drivetrain(motor, engine);
    this.speed = (scenario.from ?? 0) * this.tuning.topSpeed;
    if (scenario.cold) return;
    // Already running and warm, in the right gear.
    this.drivetrain.start();
    for (let t = 0; t < 6; t += STEP) this.turn(scenario.from ? { throttle: 0.3 } : {});
  }

  get over(): boolean { return this.time >= this.scenario.seconds; }

  /** One image of the game later. */
  step(): Telemetry {
    if (this.scenario.cold && this.time < 0.3 && this.time + STEP >= 0.3) this.drivetrain.start();
    const moment = this.scenario.at(this.time, { speed: this.speed, top: this.tuning.topSpeed });
    this.move(moment);
    this.turn(moment);
    this.time += STEP;
    const { drivetrain, speed } = this, air = moment.airborne ? 0 : 1, sand = moment.road ? 0 : 1;
    const digging = moment.reverse ? 0 : (moment.boost ? 1 : moment.throttle ?? 0) * Math.max(0, 1 - speed / 12) * 0.65;
    return {
      motor: this.engine, rpm: drivetrain.rpm, running: drivetrain.running ? 1 : 0, cranking: drivetrain.cranking ? 1 : 0, load: drivetrain.load,
      gear: drivetrain.gear, shifting: drivetrain.shifting, cut: drivetrain.cut, limiting: drivetrain.limiting,
      speed, contact: air, slide: air * digging, sand, gravel: 0, firm: 1 - sand, wet: 0,
      suspension: 0, brake: moment.reverse ?? 0, scrape: 0, boost: this.boost, ...OPEN, approach: 0,
    };
  }

  private move({ throttle = 0, reverse = 0, boost = false, slope = 0, airborne = false, road = false }: Moment): void {
    const { tuning: t, speed } = this;
    this.boost += ((boost ? 1 : 0) - this.boost) * (1 - Math.exp(-(boost ? 14 : 6) * STEP));
    this.kick = clamp(this.kick + (boost ? STEP : -2 * STEP), 0, t.boostKickTime);
    // Revving in the air at a standstill is revving in neutral.
    this.gain = 0;
    if (airborne) return;
    const pedal = boost ? 1 : throttle;
    let push = t.engineForce * HEFT * t.power * pedal * Math.max(0, 1 - (speed / t.topSpeed) ** 2) * (1 + t.launch * clamp((16 - speed) / 12, 0, 1));
    if (boost) push += (t.boostPush + t.boostKick * (1 - this.kick / t.boostKickTime)) * Math.max(0, 1 - (speed / t.boostSpeed) ** 4);
    const drag = AIR * speed + (speed > 0.5 ? (t.sandDrag + t.sandDragSpeed * speed) * (road ? t.firmGroundDrag : 1) : 0);
    const brake = (reverse * t.brakeForce + (pedal ? 0 : t.idleBrake)) * HEFT / STEP;
    this.speed = Math.max(0, speed + (push - drag - GRAVITY * Math.sin(slope) - (speed > 0 ? brake : 0)) * STEP);
    this.gain = (this.speed - speed) / STEP;
  }

  private turn({ throttle = 0, reverse = 0, boost = false, slope = 0, airborne = false, road = false }: Moment): void {
    const { speed } = this, pedal = boost ? 1 : Math.max(throttle, speed < 1 ? reverse : 0), spin = Math.max(0, 1 - speed / 14), soft = road ? 0 : 1;
    this.drivetrain.update({
      forward: speed, throttle: boost ? 1 : throttle, reverse, boost, wheelspin: 5 * spin * lerp(0.4, 1, soft), airborne, sliding: false, slope: Math.sin(slope),
      effort: effort({ pedal, soft, slope: Math.sin(slope), pace: speed / this.tuning.topSpeed, gain: this.gain, slip: spin, contact: airborne ? 0 : 1 }),
    }, STEP);
  }
}
