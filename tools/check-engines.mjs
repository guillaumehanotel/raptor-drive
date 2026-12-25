// Run after npm run build. Optional argument writes the comparison as stereo float32 PCM.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';

const rate = 48000;
const asset = readdirSync('dist/assets').find(name => name.startsWith('synth.worklet-'));
let processor;
runInNewContext(readFileSync('dist/assets/' + asset, 'utf8'), {
  sampleRate: rate,
  AudioWorkletProcessor: class { port = {}; },
  registerProcessor(name, Processor) { processor = new Processor(); },
});
const block = [new Float32Array(128), new Float32Array(128)];
const pcm = [];
const signatures = new Set();
for (const [motor, idle] of [['ranger', 680], ['peugeot', 825], ['landcruiser', 700], ['tuktuk', 1280], ['vw', 790], ['teemto', 990], ['sandshark', 1050], ['hopper', 860], ['multipla', 840], ['batmobile', 720], ['impala', 640], ['delorean', 870], ['citroen', 780], ['sv650', 1250], ['gti', 890], ['nissan', 850], ['forklift', 760], ['boomlift', 920]]) {
  const sums = [0, 0, 0, 0];
  let peak = 0;
  let crossings = 0;
  let last = 0;
  for (let frame = 0; frame < 4 * rate; frame += 128) {
    const t = frame / rate;
    const load = t >= 1 && t < 3 ? 0.9 : 0;
    const rpm = t < 1 ? idle : t < 3 ? idle + (4900 - idle) * (t - 1) / 2 : 4900 - 3500 * (t - 3);
    const telemetry = { motor, rpm, load, running: 1, cranking: 0, gear: 1, shifting: false, speed: 0,
      contact: 1, slide: 0, sand: 0, gravel: 0, firm: 1, wet: 0, suspension: 0, brake: 0,
      scrape: 0, boost: 0, front: 0, distance: 6, approach: 0 };
    processor.port.onmessage({ data: { telemetry, hits: [] } });
    processor.process([], [block]);
    for (let i = 0; i < 128; i++) {
      const l = block[0][i], r = block[1][i];
      peak = Math.max(peak, Math.abs(l), Math.abs(r));
      sums[Math.floor(t)] += (l*l + r*r) / 2;
      if (t >= 1 && t < 3 && last < 0 && l >= 0) crossings++;
      last = l;
      if (process.argv[2]) pcm.push(l, r);
    }
  }
  const db = sums.map(sum => Math.round(10 * Math.log10(sum / rate)));
  console.log(motor, { db, peak, crossings });
  assert.ok(peak < 0.8 && db.every(n => n > -65));
  signatures.add(crossings);
}
assert.equal(signatures.size, 18);
if (process.argv[2]) writeFileSync(process.argv[2], new Float32Array(pcm));
