import { type Motor, MOTORS, STOCK } from './motors';
import { Simulated } from './simulated';
import type { Telemetry } from './synth';

export interface Trial { engine: ArrayBuffer; rate: number }

const HEAVIEST: Motor = 'batmobile';
const SLICE = 8, SLICES = 60, LONGEST = 400; // blocks timed together, how many times, and ms at most

/** Runs the heaviest engine for an instant while the game loads. Gives the µs one block of 128 samples takes. */
async function time({ engine, rate }: Trial): Promise<number> {
  const simulated = await Simulated.load(engine, rate), { idle, redline } = MOTORS[HEAVIEST];
  const telemetry = { motor: HEAVIEST, rpm: (idle + redline) / 2, load: 0.8, cut: false, limiting: false, speed: 20, boost: 1 } as Telemetry, times: number[] = [], begin = performance.now();
  simulated.take(telemetry, STOCK);
  for (let i = 0; i < SLICES && performance.now() - begin < LONGEST; i++) {
    const from = performance.now();
    for (let k = 0; k < SLICE; k++) simulated.render(telemetry, 128);
    times.push(((performance.now() - from) / SLICE) * 1000);
  }
  // Everything loads at the same time: what counts is how fast it goes when nothing gets in the way.
  return times.sort((a, b) => a - b)[times.length >> 2];
}

self.onmessage = ({ data }: MessageEvent<Trial>) => {
  time(data).then((cost) => self.postMessage(cost), (error) => self.postMessage(String(error)));
};
