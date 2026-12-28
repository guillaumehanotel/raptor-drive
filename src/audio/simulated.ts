import type { Maker } from './engine';
import { type Exhaust, type Motor, MOTORS } from './motors';
import type { Telemetry } from './synth';

/** What native/engine/bridge.cpp offers. */
interface Core {
  memory: WebAssembly.Memory;
  prepare(rate: number): void;
  count(): number;
  name(motor: number): number;
  idle(motor: number): number;
  redline(motor: number): number;
  track(i: number): number;
  choose(motor: number, rpm: number, silencer: number, length: number, uneven: number, exits: number): void;
  render(frames: number, rpm: number, load: number, cut: boolean, limiting: boolean, speed: number, boost: number): void;
  _initialize?(): void;
}

/** Loudness at rest, then from the middle of the revs up. Written by tools/level-engines.mjs. */
const LEVELS: Partial<Record<Motor, readonly [number, number]>> = {
  ranger: [0.48, 0.21],
  peugeot: [0.64, 0.32],
  landcruiser: [0.12, 0.15],
  multipla: [0.13, 0.33],
  impala: [0.51, 0.18],
  barbie: [0.56, 0.18],
  delorean: [0.32, 0.16],
  gti: [0.28, 0.36],
  nissan: [0.43, 0.25],
  vw: [0.37, 0.39],
  tuktuk: [0.37, 0.32],
  citroen: [0.61, 0.29],
  sandshark: [0.32, 0.21],
  hopper: [0.72, 0.12],
  sv650: [0.44, 0.31],
  oldtimer: [0.45, 0.2],
  forklift: [0.26, 0.59],
  boomlift: [0.055, 0.45],
};
const LONGEST = 1024; // samples, as in bridge.cpp
const LATE = 24; // blocks: beyond, the game has paused

/** Engines simulated from the inside: cylinders, valves and the waves in their pipes, by the WebAssembly of tools/build-engine.mjs. */
export class Simulated implements Maker {
  readonly pipes: [Float32Array, Float32Array];
  readonly bay: [Float32Array, Float32Array];
  readonly body: [Float32Array, Float32Array];
  private readonly places: Partial<Record<Motor, number>> = {};
  private motor: Motor = 'ranger';
  private heard: Telemetry | null = null;
  private since = 0; // blocks since the last news of the game
  private span = 1; // and between the two before
  private aim = 0;
  private rpm = 0;

  static async load(bytes: BufferSource, rate: number): Promise<Simulated> {
    const { instance } = await WebAssembly.instantiate(bytes, {});
    return new Simulated(instance.exports as unknown as Core, rate);
  }

  private constructor(private readonly core: Core, rate: number) {
    core._initialize?.();
    core.prepare(rate);
    const { buffer } = core.memory, bytes = new Uint8Array(buffer), track = (i: number) => new Float32Array(buffer, core.track(i), LONGEST);
    this.pipes = [track(0), track(1)];
    this.bay = [track(2), track(2)];
    this.body = [track(3), track(3)];
    for (let i = 0; i < core.count(); i++) {
      let name = '';
      for (let at = core.name(i); bytes[at]; at++) name += String.fromCharCode(bytes[at]);
      const { idle, redline } = MOTORS[name as Motor];
      if (core.idle(i) !== idle || core.redline(i) !== redline) throw new Error(`engine.wasm: ${name} has changed, run tools/build-engine.mjs`);
      this.places[name as Motor] = i;
    }
    this.places.oldtimer ??= this.places.impala; // an old V8, turning slower
  }

  knows(motor: Motor): boolean { return this.places[motor] !== undefined; }

  get levels(): readonly [number, number] { return LEVELS[this.motor]!; }

  take(t: Telemetry, { silencer, length, uneven, exits }: Exhaust): void {
    this.motor = t.motor;
    this.core.choose(this.places[t.motor]!, t.rpm, silencer, length, uneven, exits);
    this.aim = this.rpm = t.rpm;
  }

  render(t: Telemetry, frames: number): void {
    // The game speaks once per image: the revs glide from one to the next, else the ear hears the steps.
    if (t !== this.heard) {
      this.heard = t;
      this.span = Math.min(LATE, Math.max(1, this.since));
      this.since = 0;
    }
    this.aim += (t.rpm - this.aim) / Math.max(1, this.span - this.since++);
    this.rpm += (this.aim - this.rpm) * 0.35;
    this.core.render(frames, this.rpm, t.load, t.cut, t.limiting, t.speed, t.boost);
  }
}
