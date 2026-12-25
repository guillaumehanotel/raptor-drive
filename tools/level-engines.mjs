// Sets how loud each simulated engine is: as RawCommit on the same drives, at rest and pulling, so that both sit alike next to the tires and the radio.
// After node tools/build-engine.mjs:
//   node tools/level-engines.mjs          rewrites LEVELS in src/audio/simulated.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { BLOCK, bundle, loudness, RATE } from './worklet.mjs';

const SOURCE = 'src/audio/simulated.ts';

if (isMainThread) {
  const modules = {};
  for (const name of ['rawcommit', 'simulated', 'scenarios', 'motors']) modules[name] = await bundle(`src/audio/${name}.ts`);
  const { MOTORS } = await import(modules.motors), queue = Object.keys(MOTORS), levels = {};
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() >> 1) }, () => new Promise((done, fail) => {
    const worker = new Worker(fileURLToPath(import.meta.url), { workerData: modules });
    const next = () => { const motor = queue.shift(); if (motor) worker.postMessage(motor); else worker.terminate().then(done, fail); };
    worker.on('message', ({ motor, pair }) => { if (pair) levels[motor] = pair; next(); });
    worker.on('error', fail);
    next();
  })));
  const rows = Object.keys(MOTORS).filter((motor) => levels[motor]).map((motor) => `  ${motor}: [${levels[motor].map((x) => +x.toPrecision(2)).join(', ')}],`);
  writeFileSync(SOURCE, readFileSync(SOURCE, 'utf8').replace(/(const LEVELS[^{]*\{\n)[^}]*(\};)/, `$1${rows.join('\n')}\n$2`));
  console.log(rows.join('\n'));
} else {
  const { RawCommit } = await import(workerData.rawcommit), { Simulated } = await import(workerData.simulated), { SCENARIOS, TestDrive } = await import(workerData.scenarios), { MOTORS } = await import(workerData.motors);
  const simulated = await Simulated.load(readFileSync('src/audio/engine.wasm'), RATE), raw = new RawCommit(RATE);

  /** Loudness (LUFS) of the tracks of a maker, without its levels, while `counts` says so. */
  const hear = (maker, motor, id, counts) => {
    const scenario = SCENARIOS.find((s) => s.id === id), drive = new TestDrive(motor, scenario), pcm = new Float32Array(Math.ceil((scenario.seconds * RATE) / BLOCK) * BLOCK * 2);
    let heard = 0, telemetry = null;
    for (let frame = 0, due = 0; frame < pcm.length / 2; frame += BLOCK) {
      while (due <= frame / RATE) { const first = !telemetry; telemetry = drive.step(); if (first) maker.take(telemetry); due += 1 / 60; }
      maker.render(telemetry, BLOCK, 1);
      if (frame < RATE || !counts(telemetry)) continue;
      heard += BLOCK;
      for (let c = 0; c < 2; c++) for (let i = 0; i < BLOCK; i++) pcm[2 * (frame + i) + c] = maker.pipes[c][i] + 0.9 * maker.bay[c][i] + maker.body[c][i];
    }
    return loudness(pcm).lufs + 10 * Math.log10(pcm.length / 2 / heard);
  };

  parentPort.on('message', (motor) => {
    if (!simulated.knows(motor)) return parentPort.postMessage({ motor });
    const { idle, redline } = MOTORS[motor], pulling = (t) => t.rpm > idle + 0.52 * (redline - idle) && t.load > 0.6 && !t.cut;
    const match = (id, counts) => 10 ** ((hear(raw, motor, id, counts) - hear(simulated, motor, id, counts)) / 20), at = [match('idle', () => true), match('twohundred', pulling)];
    parentPort.postMessage({ motor, pair: raw.levels.map((level, i) => level * at[i]) });
  });
}
