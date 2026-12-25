import { type Motor, MOTORS } from './motors';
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
  take(t: Telemetry): void;
  render(t: Telemetry, frames: number, bend: number): void;
}

/** 'auto' is the simulation wherever it runs, 'raw' is RawCommit. */
export type Voice = 'auto' | 'raw' | 'simulated';

/** The podracer has two turbines, each heard a little on the other side. */
class Pods implements Maker {
  readonly pipes: [Float32Array, Float32Array] = [new Float32Array(1024), new Float32Array(1024)];
  readonly bay: [Float32Array, Float32Array] = [new Float32Array(1024), new Float32Array(1024)];
  readonly body = this.bay;
  readonly levels = [0.58, 1.42] as const;
  private readonly turbines: [Turbine, Turbine];
  constructor(rate: number) { this.turbines = [new Turbine(rate, 0), new Turbine(rate, 1)]; }
  take(): void {}
  render(t: Telemetry, frames: number, bend: number): void {
    const [left, right] = this.pipes;
    this.turbines[0].render(left, frames, t.rpm, t.load, t.boost, bend);
    this.turbines[1].render(right, frames, t.rpm, t.load, t.boost, bend);
    for (let i = 0; i < frames; i++) {
      const [l, r] = [left[i], right[i]];
      left[i] = l + 0.32 * r;
      right[i] = r + 0.32 * l;
    }
  }
}

/** Picks how the engine of each vehicle is made, and fades from one to the next. */
export class EngineSound {
  voice: Voice = 'auto';
  /** Null until it has arrived, and for ever where it cannot run. */
  simulated: Simulated | null = null;
  private readonly raw: RawCommit;
  private readonly pods: Pods;
  private motor: Motor | null = null;
  private maker: Maker | null = null;
  private settled = false;
  private fade = 0;
  private readonly fadeStep: number;

  constructor(rate: number) {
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
    this.settled = t.motor === this.motor && maker === this.maker;
    if (!this.settled && this.fade === 0) {
      this.motor = t.motor;
      this.maker = maker;
      this.settled = true;
      maker?.take(t);
    }
    this.maker?.render(t, frames, bend);
  }

  get levels(): readonly [number, number] { return this.maker?.levels ?? [0, 0]; }

  /** Once per sample. */
  gain(): number {
    this.fade = this.settled ? Math.min(1, this.fade + this.fadeStep) : Math.max(0, this.fade - this.fadeStep);
    return this.fade;
  }

  /** What is heard from behind (0) or from the front (1) of the vehicle. */
  sample(channel: number, i: number, front: number): number {
    const { maker } = this;
    if (!maker) return 0;
    if (maker === this.pods) return maker.pipes[channel][i];
    return maker.bay[channel][i] * (0.9 + 0.4 * front) + maker.pipes[channel][i] * (1 - 0.48 * front) + maker.body[channel][i];
  }
}
