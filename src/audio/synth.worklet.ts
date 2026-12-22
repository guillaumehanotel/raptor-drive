import type { Samples } from './samples';
import { type Hit, type Telemetry, VehicleSynth } from './synth';

// The audio thread has its own globals, unknown to the DOM library.
declare const sampleRate: number;
declare function registerProcessor(name: string, processor: unknown): void;
declare class AudioWorkletProcessor {
  readonly port: MessagePort;
}

class VehicleProcessor extends AudioWorkletProcessor {
  private readonly synth = new VehicleSynth(sampleRate);

  constructor() {
    super();
    this.port.onmessage = ({ data }: MessageEvent<{ telemetry: Telemetry; hits: Hit[] } | { samples: Samples }>) => {
      if ('samples' in data) return this.synth.load(data.samples);
      this.synth.set(data.telemetry);
      for (const hit of data.hits) this.synth.hit(hit);
    };
  }

  process(_inputs: Float32Array[][], outputs: Float32Array[][]): boolean {
    const [left, right] = outputs[0];
    this.synth.process(left, right ?? left);
    return true;
  }
}

registerProcessor('vehicle-synth', VehicleProcessor);
