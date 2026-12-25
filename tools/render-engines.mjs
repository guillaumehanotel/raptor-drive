// Plays the drives of src/audio/scenarios.ts through the built synthesizer, without a browser. After npm run build:
//   node tools/render-engines.mjs [motor…]
// Writes a WAV and a spectrogram for each, and levels.json, in bench-results/audio/<NAME>.
// NAME=after  DIST=dist  SCENES=idle,hundred  VOICE=raw|simulated  MIX=1: tires and wind too  PICTURES=0: no spectrogram (they need ffmpeg)
// SAVE=file.json: writes the levels there as well.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { brightness, bundle, loudness, play, RATE, spectrum, synthesizer, wav } from './worklet.mjs';

const MOTORS = ['ranger', 'peugeot', 'landcruiser', 'tuktuk', 'vw', 'teemto', 'sandshark', 'hopper', 'multipla', 'batmobile', 'impala', 'delorean', 'citroen', 'sv650', 'gti', 'nissan', 'forklift', 'boomlift', 'verona'];
const { NAME = 'after', DIST = 'dist', SCENES, VOICE, MIX, PICTURES = '1', SAVE } = process.env;

if (isMainThread) {
  const motors = process.argv.slice(2).length ? process.argv.slice(2) : MOTORS, out = `bench-results/audio/${NAME}`;
  mkdirSync(out, { recursive: true });
  const module = await bundle('src/audio/scenarios.ts'), queue = [...motors], levels = {};
  // Half of the processors: somebody may be using this machine.
  await Promise.all(Array.from({ length: Math.min(queue.length, Math.max(1, availableParallelism() >> 1)) }, () => new Promise((done, fail) => {
    const worker = new Worker(fileURLToPath(import.meta.url), { workerData: { module, out } });
    const next = () => { const motor = queue.shift(); if (motor) worker.postMessage(motor); else worker.terminate().then(done, fail); };
    worker.on('message', ({ motor, result }) => { levels[motor] = result; next(); });
    worker.on('error', fail);
    next();
  })));
  const sorted = Object.fromEntries(motors.map((motor) => [motor, levels[motor]]));
  const text = `{\n${Object.entries(sorted).map(([motor, scenes]) => `  "${motor}": {\n${Object.entries(scenes).map(([id, v]) => `    "${id}": ${JSON.stringify(v)}`).join(',\n')}\n  }`).join(',\n')}\n}\n`;
  writeFileSync(`${out}/levels.json`, text);
  if (SAVE) writeFileSync(SAVE, text);
  const ids = Object.keys(Object.values(sorted)[0]);
  console.table(Object.fromEntries(Object.entries(sorted).map(([motor, scenes]) => [motor, Object.fromEntries(ids.map((id) => [id, scenes[id].lufs]))])));
} else {
  const { module, out } = workerData, { SCENARIOS, TestDrive } = await import(module);
  const engine = VOICE === 'simulated' ? readFileSync('src/audio/engine.wasm') : null;
  parentPort.on('message', (motor) => {
    const result = {};
    for (const scenario of SCENARIOS) {
      if (SCENES && !SCENES.split(',').includes(scenario.id)) continue;
      const synth = synthesizer(DIST), drive = new TestDrive(motor, scenario);
      if (engine) synth.send({ engine: engine.buffer.slice(engine.byteOffset, engine.byteOffset + engine.length) });
      const { pcm, track } = play(synth, drive, { solo: !MIX });
      const { lufs, peak } = loudness(pcm), file = `${out}/${motor}-${scenario.id}`;
      // In the middle of each half second: rpm, gear and level tell the whole story of the drive.
      const story = Array.from({ length: Math.floor(scenario.seconds * 2) }, (_, i) => {
        const t = track[Math.min(track.length - 1, Math.round((i + 0.5) * 30))];
        return [Math.round(t.rpm), t.gear, +loudness(pcm, (i * RATE) / 2, ((i + 1) * RATE) / 2).lufs.toFixed(1)];
      });
      const power = spectrum(pcm, Math.round(pcm.length / 4), 15);
      result[scenario.id] = { lufs: +lufs.toFixed(1), peak: +peak.toFixed(3), hz: Math.round(brightness(power)), story };
      writeFileSync(`${file}.wav`, wav(pcm));
      if (PICTURES !== '0') execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${file}.wav`, '-lavfi', 'aformat=channel_layouts=mono,showspectrumpic=s=900x420:scale=log:fscale=log:start=20:stop=12000:legend=0:drange=90', `${file}.png`]);
    }
    parentPort.postMessage({ motor, result });
  });
}
