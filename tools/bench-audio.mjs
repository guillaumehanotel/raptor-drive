// What the sound of the vehicle costs, for a block of 128 samples, that is 2667 µs of sound. After npm run build:
//   node tools/bench-audio.mjs [motor…]
// DIST=dist  VOICE=raw|simulated  SAVE=file.json  SCENES=downshift,hundred  CHROME=0: Node only
// Node gives each block, engine and whole synthesizer; Chrome only tells the mean, but in the real audio processor.
// Each vehicle has its own process: in the same one, the compiler gives up on code seen too many ways. Nothing else should run meanwhile.
import { execFile } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { bundle, RATE, synthesizer } from './worklet.mjs';

const { DIST = 'dist', VOICE, SAVE, MODULE, SCENES = 'downshift,hundred', CHROME = '1' } = process.env;
const motors = process.argv.slice(2).length ? process.argv.slice(2) : ['ranger', 'impala', 'batmobile', 'sv650', 'multipla', 'landcruiser'];
const wasm = () => { const file = readFileSync('src/audio/engine.wasm'); return file.buffer.slice(file.byteOffset, file.byteOffset + file.length); };

if (!MODULE) {
  const module = await bundle('src/audio/scenarios.ts'), table = {};
  for (const motor of motors) table[motor] = JSON.parse((await promisify(execFile)(process.execPath, [fileURLToPath(import.meta.url), motor], { env: { ...process.env, MODULE: module } })).stdout);
  if (CHROME !== '0') for (const [motor, mean] of Object.entries(await inChrome())) table[motor]['Chrome mean'] = mean;
  console.log('µs for a block of 2667 µs');
  console.table(table);
  if (SAVE) writeFileSync(SAVE, `{\n${Object.entries(table).map(([motor, v]) => `  "${motor}": ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
} else {
  const { SCENARIOS, TestDrive } = await import(MODULE);
  // The name of a property is the only string that compares as fast as one written in the code.
  const [motor] = Object.keys({ [motors[0]]: 0 });
  const synth = synthesizer(DIST), engine = Object.getPrototypeOf(synth.processor.synth.engine), { render } = engine;
  if (VOICE === 'simulated') { synth.send({ engine: wasm() }); await new Promise((done) => setTimeout(done, 300)); }
  let own = 0;
  engine.render = function (...a) { const from = performance.now(); render.apply(this, a); own += performance.now() - from; };
  const all = [], engines = [], at = (sorted, share) => Math.round(sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))] * 1000);
  // The first drive lets the compiler finish its work, the others count.
  for (const [i, id] of ['hundred', ...SCENES.split(',')].entries()) {
    const drive = new TestDrive(motor, SCENARIOS.find((s) => s.id === id));
    for (let frame = 0, due = 0; frame < drive.scenario.seconds * RATE; frame += 128) {
      while (due <= frame / RATE) { synth.send({ telemetry: drive.step(), hits: [] }); due += 1 / 60; }
      own = 0;
      const from = performance.now();
      synth.next();
      const spent = performance.now() - from;
      if (i) { all.push(spent); engines.push(own); }
    }
  }
  const mean = Math.round(all.reduce((a, b) => a + b, 0) / all.length * 1000);
  for (const list of [all, engines]) list.sort((a, b) => a - b);
  console.log(JSON.stringify({ 'engine p50': at(engines, 0.5), 'engine p99': at(engines, 0.99), 'all p50': at(all, 0.5), 'all p99': at(all, 0.99), 'all max': at(all, 1), 'all mean': mean }));
}

/** The real audio processor, as fast as it can go, at a steady 3 000 rpm. */
async function inChrome() {
  const server = await preview({ logLevel: 'error', configFile: false, build: { outDir: DIST }, preview: { host: '127.0.0.1', port: 0 } }), browser = await chromium.launch();
  try {
    const page = await browser.newPage(), worklet = `/assets/${readdirSync(`${DIST}/assets`).find((name) => name.startsWith('synth.worklet-'))}`;
    await page.goto(`${server.resolvedUrls.local[0]}favicon.svg`);
    return await page.evaluate(async ({ motors, worklet, rate, engine }) => {
      const means = {}, seconds = 12;
      for (const motor of motors) {
        const context = new OfflineAudioContext(2, rate * seconds, rate);
        await context.audioWorklet.addModule(worklet);
        const node = new AudioWorkletNode(context, 'vehicle-synth', { numberOfInputs: 0, outputChannelCount: [2] });
        node.connect(context.destination);
        if (engine) node.port.postMessage({ engine: new Uint8Array(engine).buffer });
        node.port.postMessage({ hits: [], telemetry: { motor, rpm: 3000, load: 0.7, running: 1, cranking: 0, gear: 3, shifting: false, speed: 30, contact: 1, slide: 0, sand: 1, gravel: 0, firm: 0, wet: 0,
          suspension: 0, brake: 0, scrape: 0, boost: 0, front: 0, distance: 7, approach: 0 } });
        await new Promise((done) => setTimeout(done, 300));
        const from = performance.now();
        await context.startRendering();
        means[motor] = Math.round((performance.now() - from) / (seconds * rate / 128) * 1000);
      }
      return means;
    }, { motors, worklet, rate: RATE, engine: VOICE === 'simulated' ? [...new Uint8Array(wasm())] : null });
  } finally {
    await browser.close();
    await server.close();
  }
}
