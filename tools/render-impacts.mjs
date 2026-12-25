// Listen to the impacts without the game: node tools/render-impacts.mjs out.f32 (48 kHz stereo float), after npm run build. Needs ffmpeg.
// Each material in turn: crate, tree, bush, barrel, jerrycan, tire, rock, bodywork; a light blow, a hard one, then a pile-up.
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const rate = 48000;
const asset = readdirSync('dist/assets').find((name) => name.startsWith('synth.worklet-'));
let processor;
runInNewContext(readFileSync('dist/assets/' + asset, 'utf8'), {
  sampleRate: rate, AudioWorkletProcessor: class { port = {}; }, registerProcessor(_, Processor) { processor = new Processor(); },
});
const samples = {};
for (const file of readdirSync('public/sounds').filter((name) => name.endsWith('.mp3')).sort()) {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', `public/sounds/${file}`, '-ac', '1', '-ar', rate, '-f', 'f32le', '-'], { maxBuffer: 1 << 26 });
  (samples[file.split('-')[0]] ??= []).push(new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)));
}
processor.port.onmessage({ data: { samples } });
const telemetry = { motor: 'ranger', rpm: 700, load: 0, running: 0, cranking: 0, gear: 1, shifting: false, speed: 0, contact: 1, slide: 0, sand: 1, gravel: 0, firm: 0,
  wet: 0, suspension: 0, brake: 0, scrape: 0, boost: 0, front: 0, distance: 9, pan: 0, cabin: 0, hidden: 0, approach: 0 };
const due = [];
const materials = ['crate', 'tree', 'bush', 'barrel', 'jerrycan', 'tire', 'rock', 'metal'];
materials.forEach((kind, i) => due.push([0.1 + i * 2.2, kind, 0.3], [0.9 + i * 2.2, kind, 0.9]));
const end = materials.length * 2.2;
[['metal', 0.9], ['crate', 1], ['barrel', 0.8], ['crate', 0.6], ['tire', 0.7], ['barrel', 0.5], ['crate', 0.4], ['jerrycan', 0.6], ['barrel', 0.3]]
  .forEach(([kind, strength], i) => due.push([end + 0.2 + i * 0.11, kind, strength]));
const block = [new Float32Array(128), new Float32Array(128)], pcm = [];
for (let frame = 0; frame < (end + 3) * rate; frame += 128) {
  const hits = [];
  while (due.length && due[0][0] <= frame / rate) { const [, kind, strength] = due.shift(); hits.push({ kind, strength, pan: 0 }); }
  processor.port.onmessage({ data: { telemetry, hits } });
  processor.process([], [block]);
  for (let i = 0; i < 128; i++) pcm.push(block[0][i], block[1][i]);
}
writeFileSync(process.argv[2], new Float32Array(pcm));
