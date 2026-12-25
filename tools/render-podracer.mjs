// Listen to the podracer without the game: node tools/render-podracer.mjs out.f32 (48 kHz stereo float), after npm run build.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const rate = 48000;
const asset = readdirSync('dist/assets').find((name) => name.startsWith('synth.worklet-'));
let processor;
runInNewContext(readFileSync('dist/assets/' + asset, 'utf8'), {
  sampleRate: rate, AudioWorkletProcessor: class { port = {}; }, registerProcessor(_, Processor) { processor = new Processor(); },
});
const block = [new Float32Array(128), new Float32Array(128)], pcm = [];
let rpm = 0, speed = 0;
for (let frame = 0; frame < 24 * rate; frame += 128) {
  const t = frame / rate, dt = 128 / rate;
  // Start 0-1.5, idle to 5, throttle to 11, boost to 14, coast to 18, fly past the camera to 21, stop.
  const load = t > 5 && t < 14 ? 1 : 0, boost = t > 11 && t < 14 ? 1 : 0;
  if (t < 1.5) rpm = 990 * t / 1.5;
  else if (t > 21) rpm = Math.max(0, rpm - 990 * dt / 1.3);
  else {
    speed += ((t < 5 ? 0 : t < 14 ? 60 + 40 * boost : t < 18 ? 0 : 30) - speed) * dt;
    rpm += (990 + 2100 * load + Math.min(2800, speed * 18) - rpm) * (1 - Math.exp(-5 * dt));
  }
  const pass = t > 18 && t < 21 ? (t - 19.5) * 50 : 0, distance = Math.hypot(9, pass);
  processor.port.onmessage({ data: { hits: [], telemetry: { motor: 'teemto', rpm, load, running: 1, cranking: 0, gear: 1, shifting: false, speed,
    contact: 1, slide: 0, sand: 1, gravel: 0, firm: 0, wet: 0, suspension: 0, brake: 0, scrape: 0, boost, front: 0.3, distance, pan: 0, cabin: 0, hidden: 0, approach: -50 * pass / distance } } });
  processor.process([], [block]);
  for (let i = 0; i < 128; i++) pcm.push(block[0][i], block[1][i]);
}
writeFileSync(process.argv[2], new Float32Array(pcm));
