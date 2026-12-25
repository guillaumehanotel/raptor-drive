import { type Exhaust, type Motor, MOTORS, STOCK } from './motors';
import { RawCommit } from './rawcommit';
import type { Simulated } from './simulated';
import type { Telemetry } from './synth';
import { Turbine } from './turbine';

/** One way to make the sound of engines. Its tracks, left and right, are those of the last block. */
export interface Maker {
  /** The ends of the exhaust. */
  readonly pipes: [Float32Array, Float32Array];
  /** Under the bonnet: what the engine breathes in, its turbo. */
  readonly bay: [Float32Array, Float32Array];
  /** Valves, gears and panels. */
  readonly body: [Float32Array, Float32Array];
  /** Loudness at rest, then from the middle of the revs up. */
  readonly levels: readonly [number, number];
  /** Another vehicle, already at that speed. */
  take(t: Telemetry, exhaust: Exhaust): void;
  render(t: Telemetry, frames: number, bend: number): void;
}

/** Share of a turbine heard by its intake: as loud in front as behind. */
const INTAKES = 0.35;

/** 'auto' is the simulation wherever it runs, 'raw' is RawCommit. */
export type Voice = 'auto' | 'raw' | 'simulated';

/** The podracer has two turbines, each heard a little on the other side, and by its intake as well as by its flames. */
class Pods implements Maker {
  readonly pipes: [Float32Array, Float32Array] = [new Float32Array(1024), new Float32Array(1024)];
  readonly bay: [Float32Array, Float32Array] = [new Float32Array(1024), new Float32Array(1024)];
  readonly body: [Float32Array, Float32Array] = [new Float32Array(1024), new Float32Array(1024)];
  readonly levels = [0.58, 1.42] as const;
  private readonly turbines: [Turbine, Turbine];
  constructor(rate: number) { this.turbines = [new Turbine(rate, 0), new Turbine(rate, 1)]; }
  take(): void {}
  render(t: Telemetry, frames: number, bend: number): void {
    const [left, right] = this.pipes, [near, far] = this.bay;
    this.turbines[0].render(left, frames, t.rpm, t.load, t.boost, bend);
    this.turbines[1].render(right, frames, t.rpm, t.load, t.boost, bend);
    for (let i = 0; i < frames; i++) {
      const [l, r] = [left[i] + 0.32 * right[i], right[i] + 0.32 * left[i]];
      left[i] = l * (1 - INTAKES);
      right[i] = r * (1 - INTAKES);
      near[i] = l * INTAKES;
      far[i] = r * INTAKES;
    }
  }
}

/** s before a simulated engine is heard: its pipes are empty when it takes the place of another. */
const FILLING = 0.07;

/** Picks how the engine of each vehicle is made, and fades from one to the next. */
export class EngineSound {
  voice: Voice = 'auto';
  /** Null until it has arrived, and for ever where it cannot run. */
  simulated: Simulated | null = null;
  private readonly raw: RawCommit;
  private readonly pods: Pods;
  /** Whose tracks are those of the last block. */
  maker: Maker | null = null;
  private motor: Motor | null = null;
  /** Of the simulated engines, whatever the vehicle. Another object is another exhaust. */
  exhaust = STOCK;
  private worn = STOCK;
  private settled = false;
  private hush = 0; // samples
  private fade = 0;
  private readonly fadeStep: number;

  constructor(private readonly rate: number) {
    this.raw = new RawCommit(rate);
    this.pods = new Pods(rate);
    this.fadeStep = 1 / (0.025 * rate);
  }

  /** The simulation is at work. */
  get simulating(): boolean { return this.maker !== null && this.maker === this.simulated; }

  private makerOf(motor: Motor): Maker | null {
    if (motor === 'verona') return null;
    if (motor === 'teemto') return this.pods;
    const wanted = this.voice === 'simulated' || (this.voice === 'auto' && MOTORS[motor].voice !== 'raw');
    return wanted && this.simulated?.knows(motor) ? this.simulated : this.raw;
  }

  /** Stopped, and silent: nothing to work out. */
  rest(): void { this.fade = 0; }

  render(t: Telemetry, frames: number, bend: number): void {
    const maker = this.makerOf(t.motor);
    this.settled = t.motor === this.motor && maker === this.maker && this.exhaust === this.worn;
    if (!this.settled && this.fade === 0) {
      this.motor = t.motor;
      this.maker = maker;
      this.worn = this.exhaust;
      this.settled = true;
      this.hush = this.simulating ? FILLING * this.rate : 0;
      maker?.take(t, this.worn);
    }
    this.maker?.render(t, frames, bend);
  }

  get levels(): readonly [number, number] { return this.maker?.levels ?? [0, 0]; }

  /** Once per sample. */
  gain(): number {
    if (this.hush > 0) { this.hush--; return 0; }
    this.fade = this.settled ? Math.min(1, this.fade + this.fadeStep) : Math.max(0, this.fade - this.fadeStep);
    return this.fade;
  }
}
