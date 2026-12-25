// Every engine at rest, pulling up to its red line, then foot off: none is silent, none clips, no two sound the same. With RawCommit, then simulated.
// Run after npm run build. Optional argument writes the comparison as stereo float32 PCM.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { bundle, RATE, simulate, synthesizer } from './worklet.mjs';

const { MOTORS } = await import(await bundle('src/audio/motors.ts'));
const synth = synthesizer(), pcm = [], signatures = new Set(), motors = Object.keys(MOTORS).filter((motor) => motor !== 'verona');
await simulate(synth);
const { engine } = synth.processor.synth, simulated = motors.filter((motor) => engine.simulated.knows(motor));
for (const [voice, motor] of [...motors.map((motor) => ['raw', motor]), ...simulated.map((motor) => ['simulated', motor])]) {
  synth.send({ voice });
  const { idle, redline } = MOTORS[motor], high = idle + 0.9 * (redline - idle);
  const sums = [0, 0, 0, 0];
  let peak = 0, crossings = 0, last = 0;
  for (let frame = 0; frame < 4 * RATE; frame += 128) {
    const t = frame / RATE;
    const load = t >= 1 && t < 3 ? 0.9 : 0;
    const rpm = t < 1 ? idle : t < 3 ? idle + (high - idle) * (t - 1) / 2 : high + (idle - high) * 0.8 * (t - 3);
    synth.send({ hits: [], telemetry: { motor, rpm, load, running: 1, cranking: 0, gear: 1, shifting: false, cut: false, limiting: false, speed: 0,
      contact: 1, slide: 0, sand: 0, gravel: 0, firm: 1, wet: 0, suspension: 0, brake: 0,
      scrape: 0, boost: 0, front: 0, distance: 6, approach: 0 } });
    const [left, right] = synth.next();
    for (let i = 0; i < 128; i++) {
      const l = left[i], r = right[i];
      peak = Math.max(peak, Math.abs(l), Math.abs(r));
      sums[Math.floor(t)] += (l * l + r * r) / 2;
      if (t >= 1 && t < 3 && last < 0 && l >= 0) crossings++;
      last = l;
      if (process.argv[2]) pcm.push(l, r);
    }
  }
  const db = sums.map((sum) => Math.round(10 * Math.log10(sum / RATE)));
  assert.equal(synth.processor.synth.simulating, voice === 'simulated');
  console.log(voice.padEnd(10), motor.padEnd(12), 'dB', db.join(' '), ' peak', peak.toFixed(2), ' crossings', crossings);
  assert.ok(peak < 0.8 && db.every((n) => n > -65), motor);
  signatures.add(crossings);
}
assert.equal(signatures.size, motors.length + simulated.length);
if (process.argv[2]) writeFileSync(process.argv[2], new Float32Array(pcm));
