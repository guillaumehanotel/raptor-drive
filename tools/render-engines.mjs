// Plays the drives of src/audio/scenarios.ts through the built synthesizer, without a browser. After npm run build:
//   node tools/render-engines.mjs [motor…]
// Writes a WAV and a spectrogram for each, and levels.json, in bench-results/audio/<NAME>.
// NAME=after  DIST=dist  SCENES=idle,hundred  VOICE=raw|simulated  PLACE=behind|ahead|wheel|foot|dune  MIX=1: tires and wind too  PICTURES=0: no spectrogram (they need ffmpeg)
// SAVE=file.json: writes the levels there as well.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { isMainThread, workerData } from 'node:worker_threads';
import { answer, brightness, bundle, loudness, play, RATE, share, simulate, spectrum, synthesizer, wav } from './worklet.mjs';

const MOTORS = ['ranger', 'peugeot', 'landcruiser', 'tuktuk', 'vw', 'teemto', 'sandshark', 'hopper', 'multipla', 'batmobile', 'impala', 'delorean', 'citroen', 'sv650', 'gti', 'nissan', 'forklift', 'boomlift', 'verona'];
const { NAME = 'after', DIST = 'dist', SCENES, VOICE, PLACE = 'behind', MIX, PICTURES = '1', SAVE } = process.env;

if (isMainThread) {
  const motors = process.argv.slice(2).length ? process.argv.slice(2) : MOTORS, out = `bench-results/audio/${NAME}`;
  mkdirSync(out, { recursive: true });
  const sorted = await share(import.meta.url, motors, { module: await bundle('src/audio/scenarios.ts'), out });
  const text = `{\n${Object.entries(sorted).map(([motor, scenes]) => `  "${motor}": {\n${Object.entries(scenes).map(([id, v]) => `    "${id}": ${JSON.stringify(v)}`).join(',\n')}\n  }`).join(',\n')}\n}\n`;
  writeFileSync(`${out}/levels.json`, text);
  if (SAVE) writeFileSync(SAVE, text);
  const ids = Object.keys(Object.values(sorted)[0]);
  console.table(Object.fromEntries(Object.entries(sorted).map(([motor, scenes]) => [motor, Object.fromEntries(ids.map((id) => [id, scenes[id].lufs]))])));
} else {
  const { module, out } = workerData, { placeOf, SCENARIOS, TestDrive } = await import(module);
  answer(async (motor) => {
    const result = {};
    for (const scenario of SCENARIOS) {
      if (SCENES && !SCENES.split(',').includes(scenario.id)) continue;
      const synth = synthesizer(DIST), drive = new TestDrive(motor, scenario);
      if (VOICE === 'simulated') await simulate(synth);
      const { pcm, track } = play(synth, drive, { ...placeOf(PLACE, motor), solo: !MIX });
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
    return result;
  });
}
