// The sound of the game without a browser: the built audio processor run by Node, and the modules of src/ its tools need.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parentPort, Worker } from 'node:worker_threads';
import { build } from 'vite';

export const RATE = 48000, BLOCK = 128;

/** Bundles a TypeScript module of the game for Node. Returns the file to import. */
export async function bundle(entry) {
  const [{ output }] = await build({ configFile: false, logLevel: 'error', build: { write: false, minify: false, target: 'esnext', lib: { entry, formats: ['es'], fileName: 'module' } } });
  const file = `node_modules/.cache/raptor-tools/${entry.replaceAll(/\W+/g, '-')}-${process.pid}.mjs`;
  mkdirSync('node_modules/.cache/raptor-tools', { recursive: true });
  writeFileSync(file, output[0].code);
  return pathToFileURL(file).href;
}

/** Runs the same tool in several threads, which `answer`. Half of the processors: somebody may be using this machine. Gives the answers by motor. */
export async function share(tool, motors, workerData) {
  const queue = [...motors], answers = {};
  await Promise.all(Array.from({ length: Math.min(queue.length, Math.max(1, availableParallelism() >> 1)) }, () => new Promise((done, fail) => {
    const worker = new Worker(fileURLToPath(tool), { workerData });
    const next = () => { const motor = queue.shift(); if (motor) worker.postMessage(motor); else worker.terminate().then(done, fail); };
    worker.on('message', ({ motor, result }) => { answers[motor] = result; next(); });
    worker.on('error', fail);
    next();
  })));
  return Object.fromEntries(motors.map((motor) => [motor, answers[motor]]));
}
export const answer = (work) => parentPort.on('message', async (motor) => parentPort.postMessage({ motor, result: await work(motor) }));

/** One vehicle synthesizer, as the browser would make it. */
export function synthesizer(dist = 'dist', rate = RATE) {
  const asset = readdirSync(`${dist}/assets`).find((name) => name.startsWith('synth.worklet-'));
  const said = [];
  let processor;
  // Not in a context of node:vm: every global is looked up slowly there, ten times slower than in a browser.
  new Function('sampleRate', 'AudioWorkletProcessor', 'registerProcessor', readFileSync(`${dist}/assets/${asset}`, 'utf8'))(
    rate, class { port = { postMessage: (message) => said.push(message) }; }, (_, Processor) => { processor = new Processor(); });
  const block = [new Float32Array(BLOCK), new Float32Array(BLOCK)];
  return {
    processor, block, said,
    send: (data) => processor.port.onmessage({ data }),
    next() { processor.process([], [block]); return block; },
  };
}

/** Hands it the engine simulator, as the page does. */
export async function simulate(synth) {
  const bytes = readFileSync('src/audio/engine.wasm');
  synth.send({ engine: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), steadfast: true });
  while (!synth.said.length) await new Promise((done) => setTimeout(done, 1));
  const { engine, why } = synth.said.pop();
  if (engine !== 'simulated') throw new Error(why);
}

/** Plays a TestDrive to its end. `solo`: the engine alone, neither tires nor wind. Returns interleaved stereo and the telemetry of each image. */
export function play(synth, drive, more = {}) {
  const step = 1 / 60, rate = RATE, pcm = new Float32Array(Math.ceil((drive.scenario.seconds * rate) / BLOCK) * BLOCK * 2), track = [];
  for (let frame = 0, due = 0; frame < pcm.length / 2; frame += BLOCK) {
    while (due <= frame / rate) {
      const telemetry = drive.step();
      track.push(telemetry);
      synth.send({ telemetry: { ...telemetry, solo: true, ...more }, hits: [] });
      due += step;
    }
    const [left, right] = synth.next();
    for (let i = 0; i < BLOCK; i++) { pcm[2 * (frame + i)] = left[i]; pcm[2 * (frame + i) + 1] = right[i]; }
  }
  return { pcm, track };
}

/** 16-bit stereo WAV. */
export function wav(pcm, rate = RATE) {
  const bytes = Buffer.alloc(44 + pcm.length * 2);
  bytes.write('RIFF', 0); bytes.writeUInt32LE(36 + pcm.length * 2, 4); bytes.write('WAVEfmt ', 8);
  bytes.writeUInt32LE(16, 16); bytes.writeUInt16LE(1, 20); bytes.writeUInt16LE(2, 22); bytes.writeUInt32LE(rate, 24);
  bytes.writeUInt32LE(rate * 4, 28); bytes.writeUInt16LE(4, 32); bytes.writeUInt16LE(16, 34); bytes.write('data', 36); bytes.writeUInt32LE(pcm.length * 2, 40);
  for (let i = 0; i < pcm.length; i++) bytes.writeInt16LE(Math.round(Math.max(-1, Math.min(1, pcm[i])) * 32767), 44 + 2 * i);
  return bytes;
}

const SHELF = [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585];
const HIGH = [1, -2, 1, -1.99004745483398, 0.99007225036621];
/** How loud it sounds, in LUFS without the gate (ITU-R BS.1770, at 48 kHz), and its highest sample. */
export function loudness(pcm, from = 0, to = pcm.length / 2) {
  let sum = 0, peak = 0;
  for (let c = 0; c < 2; c++) {
    const s = [0, 0, 0, 0];
    for (let i = from; i < to; i++) {
      const x = pcm[2 * i + c];
      peak = Math.max(peak, Math.abs(x));
      const y = SHELF[0] * x + s[0];
      s[0] = SHELF[1] * x - SHELF[3] * y + s[1];
      s[1] = SHELF[2] * x - SHELF[4] * y;
      const z = HIGH[0] * y + s[2];
      s[2] = HIGH[1] * y - HIGH[3] * z + s[3];
      s[3] = HIGH[2] * y - HIGH[4] * z;
      sum += z * z;
    }
  }
  return { lufs: -0.691 + 10 * Math.log10(sum / Math.max(1, to - from) + 1e-12), peak };
}

/** Power spectrum of 2^bits samples of the mono sum starting at `from`, Hann window. */
export function spectrum(pcm, from, bits = 14) {
  const n = 1 << bits, re = new Float64Array(n), im = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let j = 0;
    for (let b = 0, k = i; b < bits; b++, k >>= 1) j = (j << 1) | (k & 1);
    const at = from + i;
    re[j] = at * 2 + 1 < pcm.length ? (pcm[2 * at] + pcm[2 * at + 1]) * 0.5 * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n)) : 0;
  }
  for (let size = 2; size <= n; size *= 2) {
    const half = size / 2, step = (-2 * Math.PI) / size;
    for (let k = 0; k < half; k++) {
      const c = Math.cos(step * k), s = Math.sin(step * k);
      for (let i = k; i < n; i += size) {
        const j = i + half, x = re[j] * c - im[j] * s, y = re[j] * s + im[j] * c;
        re[j] = re[i] - x; im[j] = im[i] - y; re[i] += x; im[i] += y;
      }
    }
  }
  const power = new Float64Array(n / 2);
  for (let i = 0; i < n / 2; i++) power[i] = (re[i] ** 2 + im[i] ** 2) / (n * n);
  return power;
}

/** Hz under and above which there is as much sound: how bright it is. */
export function brightness(power, rate = RATE) {
  const hz = rate / 2 / power.length;
  let sum = 0, weighted = 0;
  for (let i = 2; i < power.length; i++) { sum += power[i]; weighted += power[i] * i * hz; }
  return sum ? weighted / sum : 0;
}
