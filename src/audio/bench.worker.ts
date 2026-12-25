import { type Motor, MOTORS } from './motors';
import { SCENARIOS, STEP, TestDrive } from './scenarios';
import { VehicleSynth } from './synth';

export interface Trial { motor: Motor; rate: number; seconds: number }
/** µs to make a block of 128 samples: the mean, and what one block in a hundred takes. */
export interface Cost { mean: number; worst: number }

const BLOCK = 128;
const SLICE = 6; // blocks timed together: the clocks of browsers are coarse

/** What the sound of one vehicle costs on this machine. One worker for each: in the same one, the compiler gives up on code seen too many ways. */
self.onmessage = ({ data: { motor, rate, seconds } }: MessageEvent<Trial>) => {
  // The name of a property is the only string that compares as fast as one written in the code.
  const own = (Object.keys(MOTORS) as Motor[]).find((name) => name === motor)!;
  const synth = new VehicleSynth(rate), left = new Float32Array(BLOCK), right = new Float32Array(BLOCK), slices: number[] = [];
  // The first drive lets the compiler finish its work.
  for (const [counted, id] of ['revs', 'hundred'].entries()) {
    const drive = new TestDrive(own, SCENARIOS.find((s) => s.id === id)!), blocks = (Math.min(seconds, drive.scenario.seconds) * rate) / BLOCK;
    for (let block = 0, due = 0; block < blocks; block += SLICE) {
      const from = performance.now();
      for (let i = 0; i < SLICE; i++) {
        if (due <= ((block + i) * BLOCK) / rate) { synth.set(drive.step()); due += STEP; }
        synth.process(left, right);
      }
      if (counted) slices.push((performance.now() - from) / SLICE);
    }
  }
  slices.sort((a, b) => a - b);
  const mean = slices.reduce((a, b) => a + b, 0) / slices.length;
  self.postMessage({ mean: 1000 * mean, worst: 1000 * slices[Math.floor(0.99 * slices.length)] } satisfies Cost);
};
