// Sets how loud each simulated engine is: as RawCommit on the same drives, at rest and pulling, so that both sit alike next to the tires and the radio.
// After node tools/build-engine.mjs:
//   node tools/level-engines.mjs          rewrites LEVELS in src/audio/simulated.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { isMainThread, workerData } from 'node:worker_threads';
import { answer, BLOCK, bundle, loudness, RATE, share } from './worklet.mjs';

const SOURCE = 'src/audio/simulated.ts';

if (isMainThread) {
  const modules = {};
  for (const name of ['rawcommit', 'simulated', 'scenarios', 'motors', 'acoustics']) modules[name] = await bundle(`src/audio/${name}.ts`);
  const { MOTORS } = await import(modules.motors), levels = Object.entries(await share(import.meta.url, Object.keys(MOTORS), modules));
  const rows = levels.filter(([, pair]) => pair).map(([motor, pair]) => `  ${motor}: [${pair.map((x) => +x.toPrecision(2)).join(', ')}],`);
  writeFileSync(SOURCE, readFileSync(SOURCE, 'utf8').replace(/(const LEVELS[^{]*\{\n)[^}]*(\};)/, `$1${rows.join('\n')}\n$2`));
  console.log(rows.join('\n'));
} else {
  const { RawCommit } = await import(workerData.rawcommit), { Simulated } = await import(workerData.simulated), { placeOf, SCENARIOS, TestDrive } = await import(workerData.scenarios), { Acoustics } = await import(workerData.acoustics), { MOTORS, STOCK } = await import(workerData.motors);
  const simulated = await Simulated.load(readFileSync('src/audio/engine.wasm'), RATE), raw = new RawCommit(RATE);

  /** Loudness (LUFS) of a maker from behind the vehicle, without its levels, while `counts` says so. */
  const hear = (maker, motor, id, counts) => {
    const scenario = SCENARIOS.find((s) => s.id === id), drive = new TestDrive(motor, scenario), pcm = new Float32Array(Math.ceil((scenario.seconds * RATE) / BLOCK) * BLOCK * 2);
    const ears = new Acoustics(RATE), place = placeOf('behind', motor);
    let heard = 0, telemetry = null;
    ears.aim(place);
    for (let frame = 0, due = 0; frame < pcm.length / 2; frame += BLOCK) {
      while (due <= frame / RATE) { const first = !telemetry; telemetry = drive.step(); if (first) maker.take(telemetry, STOCK); due += 1 / 60; }
      maker.render(telemetry, BLOCK, 1);
      if (frame < RATE || !counts(telemetry)) continue;
      heard += BLOCK;
      for (let i = 0; i < BLOCK; i++) { ears.hear(maker, i, 1, place); pcm[2 * (frame + i)] = ears.left; pcm[2 * (frame + i) + 1] = ears.right; }
    }
    return loudness(pcm).lufs + 10 * Math.log10(pcm.length / 2 / heard);
  };

  answer((motor) => {
    if (!simulated.knows(motor)) return null;
    const { idle, redline } = MOTORS[motor], pulling = (t) => t.rpm > idle + 0.52 * (redline - idle) && t.load > 0.6 && !t.cut && t.boost < 0.05;
    const match = (id, counts) => 10 ** ((hear(raw, motor, id, counts) - hear(simulated, motor, id, counts)) / 20), at = [match('idle', () => true), match('twohundred', pulling)];
    return raw.levels.map((level, i) => level * at[i]);
  });
}
