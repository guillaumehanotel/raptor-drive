import type { Voice } from './engine';
import type { Exhaust } from './motors';
import type { Samples } from './samples';
import { Simulated } from './simulated';
import { type Hit, type Telemetry, VehicleSynth } from './synth';

// The audio thread has its own globals, unknown to the DOM library.
declare const sampleRate: number;
declare function registerProcessor(name: string, processor: unknown): void;
declare class AudioWorkletProcessor {
  readonly port: MessagePort;
}

/** From the page: what the game does, or once, the recorded blows, the engine simulator, the voice of the engines and their exhaust. */
export type News = { telemetry: Telemetry; hits: Hit[] } | { samples: Samples } | { engine: ArrayBuffer; steadfast: boolean } | { voice: Voice } | { exhaust: Exhaust };
/** To the page: the simulator runs, or why it does not. */
export type Reply = { engine: 'simulated' } | { engine: 'raw'; why: string };

// The simulator gives way when making the sound takes too much of the time it lasts: at once when it cannot keep up, after a while when it hardly can.
const WATCH = { seconds: 1, never: 0.95, long: 0.65, times: 3, longest: 20 }; // ms at most for one block: the computer may have slept in the middle

class VehicleProcessor extends AudioWorkletProcessor {
  private readonly synth = new VehicleSynth(sampleRate);
  private steadfast = false; // asked for by its address: no way back
  private blocks = 0;
  private spent = 0; // ms
  private strained = 0; // seconds in a row

  constructor() {
    super();
    this.port.onmessage = ({ data }: MessageEvent<News>) => {
      if ('telemetry' in data) {
        this.synth.set(data.telemetry);
        for (const hit of data.hits) this.synth.hit(hit);
      } else if ('samples' in data) this.synth.load(data.samples);
      else if ('voice' in data) this.synth.speak(data.voice);
      else if ('exhaust' in data) this.synth.wear(data.exhaust);
      else {
        this.steadfast = data.steadfast;
        Simulated.load(data.engine, sampleRate).then((simulated) => {
          this.synth.simulate(simulated);
          this.reply({ engine: 'simulated' });
        }, (error) => this.reply({ engine: 'raw', why: String(error) }));
      }
    };
  }

  private reply(message: Reply): void {
    this.port.postMessage(message);
  }

  process(_inputs: Float32Array[][], outputs: Float32Array[][]): boolean {
    const [left, right] = outputs[0];
    if (!this.synth.simulating || this.steadfast) {
      this.synth.process(left, right ?? left);
      return true;
    }
    // The only clock here counts whole milliseconds, but over many blocks it is right on average.
    const from = Date.now();
    this.synth.process(left, right ?? left);
    this.spent += Math.min(WATCH.longest, Date.now() - from);
    if (++this.blocks * left.length >= WATCH.seconds * sampleRate) this.judge();
    return true;
  }

  private judge(): void {
    const share = this.spent / (1000 * WATCH.seconds);
    this.blocks = this.spent = 0;
    this.strained = share > WATCH.long ? this.strained + 1 : 0;
    if (share < WATCH.never && this.strained < WATCH.times) return;
    this.synth.simulate(null);
    this.reply({ engine: 'raw', why: `${Math.round(100 * share)} % du temps` });
  }
}

registerProcessor('vehicle-synth', VehicleProcessor);
