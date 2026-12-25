import type { Voice } from './engine';
import { type Motor, MOTORS } from './motors';
import { SCENARIOS, STEP, TestDrive } from './scenarios';
import { Simulated } from './simulated';
import { type Telemetry, VehicleSynth } from './synth';

/** One vehicle, and how its engine is made: without the simulator, by RawCommit. `swap`: the engine of another vehicle. */
export interface Trial { motor: Motor; swap?: Motor; voice: Voice; engine: ArrayBuffer | null; rate: number }
/** The same on a drive of scenarios.ts, or without one just as `telemetry` says, which always has the last word. */
export interface Take extends Trial { scenario?: string; telemetry: Partial<Telemetry> }
/** µs to make a block of 128 samples: the mean, and what one block in a hundred takes. */
export interface Cost { mean: number; worst: number }

const BLOCK = 128;
const SLICE = 6; // blocks timed together: the clocks of browsers are coarse
const LONGEST = 6; // s of one drive
/** What the ear makes of each frequency, at 48 kHz (ITU-R BS.1770). */
const EAR = [[1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585], [1, -2, 1, -1.99004745483398, 0.99007225036621]];

const left = new Float32Array(BLOCK), right = new Float32Array(BLOCK);
/** The name of a property is the only string that compares as fast as one written in the code. */
const own = (motor: Motor) => (Object.keys(MOTORS) as Motor[]).find((name) => name === motor)!;
const find = (id: string) => SCENARIOS.find((s) => s.id === id)!;

async function synthesizer({ voice, engine, rate }: Trial): Promise<VehicleSynth> {
  const synth = new VehicleSynth(rate);
  synth.speak(voice);
  if (engine) synth.simulate(await Simulated.load(engine, rate));
  return synth;
}

/** What the sound of one vehicle costs on this machine. One worker for each: in the same one, the compiler gives up on code seen too many ways. */
async function cost(trial: Trial): Promise<Cost> {
  const synth = await synthesizer(trial), slices: number[] = [];
  // The first drive lets the compiler finish its work.
  for (const [counted, id] of ['revs', 'hundred'].entries()) {
    const drive = new TestDrive(own(trial.motor), find(id), own(trial.swap ?? trial.motor)), blocks = (Math.min(LONGEST, drive.scenario.seconds) * trial.rate) / BLOCK;
    for (let block = 0, due = 0; block < blocks; block += SLICE) {
      const from = performance.now();
      for (let i = 0; i < SLICE; i++) {
        if (due <= ((block + i) * BLOCK) / trial.rate) { synth.set(drive.step()); due += STEP; }
        synth.process(left, right);
      }
      if (counted) slices.push((performance.now() - from) / SLICE);
    }
  }
  slices.sort((a, b) => a - b);
  const mean = slices.reduce((a, b) => a + b, 0) / slices.length;
  return { mean: 1000 * mean, worst: 1000 * slices[Math.floor(0.99 * slices.length)] };
}

/** How loud it sounds, in dB, on the first seconds of the drive. */
async function loudness(take: Take): Promise<number> {
  const synth = await synthesizer(take), drive = take.scenario ? new TestDrive(own(take.motor), find(take.scenario), own(take.swap ?? take.motor)) : null, seconds = Math.min(8, drive?.scenario.seconds ?? 1.5);
  const state = [0, 0, 0, 0, 0, 0, 0, 0];
  let sum = 0, count = 0;
  for (let due = 0; count < seconds * take.rate; count += BLOCK) {
    while (due <= count / take.rate) { synth.set({ ...drive?.step(), ...take.telemetry } as Telemetry); due += STEP; }
    synth.process(left, right);
    for (const [c, out] of [left, right].entries()) for (let x of out) {
      for (const [k, [b0, b1, b2, a1, a2]] of EAR.entries()) {
        const at = 4 * c + 2 * k, y = b0 * x + state[at];
        state[at] = b1 * x - a1 * y + state[at + 1];
        state[at + 1] = b2 * x - a2 * y;
        x = y;
      }
      sum += x * x;
    }
  }
  return 10 * Math.log10(sum / count + 1e-12);
}

self.onmessage = async ({ data }: MessageEvent<Trial | Take>) => self.postMessage(await ('telemetry' in data ? loudness(data) : cost(data)));
