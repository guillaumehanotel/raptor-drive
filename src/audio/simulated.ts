import type { Maker } from './engine';
import { type Motor, MOTORS } from './motors';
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
  choose(motor: number, rpm: number): void;
  render(frames: number, rpm: number, load: number, cut: boolean, limiting: boolean, speed: number): void;
  _initialize?(): void;
}

/** Loudness at rest, then from the middle of the revs up. Written by tools/level-engines.mjs. */
const LEVELS: Partial<Record<Motor, readonly [number, number]>> = {
  ranger: [0.49, 0.19],
  multipla: [0.099, 0.29],
  sv650: [0.44, 0.31],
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
  }

  knows(motor: Motor): boolean { return this.places[motor] !== undefined; }

  get levels(): readonly [number, number] { return LEVELS[this.motor]!; }

  take(t: Telemetry): void {
    this.motor = t.motor;
    this.core.choose(this.places[t.motor]!, t.rpm);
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
    this.core.render(frames, this.rpm, t.load, t.cut, t.limiting, t.speed);
  }
}
