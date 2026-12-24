// Cut the CC0 recordings of the events: node tools/build-world-sounds.mjs (needs ffmpeg and the originals in assets/cc0/sounds/).
// Writes public/sounds/world/ and its credits. Loops end where they start, everything is mono at the same loudness.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const RATE = 32000, LOUDNESS = 0.2;
// name: [Freesound file, start (s), length (s), melted into its start (s, 0 = plays once), { high: Hz below which nothing is kept, even: the loudness is flattened, soft: its peaks are rounded rather than left to hold the rest down }]
const TAKES = {
  'train-horn': ['166086_1661766', 14.7, 6.6, 0],
  'train-pass': ['455775_612689', 2, 11, 1.2],
  'crossing-bell': ['574678_7529214', 6, 6, 0.5],
  jet: ['168079_1038806', 27, 21, 0],
  helicopter: ['413655_2531187', 0.2, 5.4, 0.3],
  'rain-light': ['270349_3366749', 126, 13.5, 1.5, { high: 700, even: true, soft: true }],
  'rain-heavy': ['435221_8224400', 2, 13.5, 1.5, { high: 150, even: true, soft: true }],
  'rain-roof': ['535870_9250976', 1, 13, 1.2, { high: 90, soft: true }],
  'rain-glass': ['535868_9250976', 1.5, 13, 1.2, { high: 250, soft: true }],
  'wet-tires': ['647278_10643461', 70.4, 8, 1.5, { high: 350, even: true }],
  'puddle-1': ['506526_10890814', 0, 1.7, 0, { high: 90, soft: true }],
  'puddle-2': ['521950_311243', 0, 1.5, 0, { high: 90, soft: true }],
  'puddle-3': ['207371_2943165', 19.62, 1.7, 0, { high: 90, soft: true }],
  'thunder-1': ['505113_9395330', 0, 9, 0, { soft: true }],
  'thunder-2': ['717907_97550', 0, 13, 0, { soft: true }],
  'thunder-3': ['486557_5953161', 3.4, 14, 0],
};
const OUT = 'public/sounds/world/';
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const notes = ['Recordings of the events of the desert. All of them are in the public domain (CC0 1.0), from Freesound, cut and levelled for the game.', ''];
/** The loudness of each moment brought to the average one: a loop then has no beat. */
function flattened(sound) {
  const step = Math.round(0.25 * RATE), levels = [];
  for (let k = 0; k < sound.length; k += step) { let sum = 0, n = 0; for (let i = Math.max(0, k - step); i < Math.min(sound.length, k + step); i++, n++) sum += sound[i] ** 2; levels.push(Math.sqrt(sum / n) + 1e-6); }
  const usual = levels.reduce((a, b) => a + b) / levels.length;
  return sound.map((x, i) => { const at = i / step, k = Math.floor(at), here = levels[k] + (at - k) * ((levels[k + 1] ?? levels[k]) - levels[k]); return (x * usual) / here; });
}

for (const [name, [file, from, length, melt, { high = 0, even = false, soft = false } = {}]] of Object.entries(TAKES)) {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-ss', from, '-t', length, '-i', `assets/cc0/sounds/${file}.mp3`, ...(high ? ['-af', `highpass=f=${high},highpass=f=${high}`] : []), '-ac', '1', '-ar', RATE, '-f', 'f32le', '-'], { maxBuffer: 1 << 27 });
  let sound = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
  if (even) sound = flattened(sound);
  if (melt) {
    const n = Math.round(melt * RATE), out = sound.slice(0, sound.length - n);
    for (let i = 0; i < n; i++) out[i] = sound[i] * Math.sqrt(i / n) + sound[out.length + i] * Math.sqrt(1 - i / n);
    sound = out;
  } else {
    const fade = Math.round(0.4 * RATE);
    for (let i = 0; i < fade; i++) { sound[i] *= Math.min(1, i / (0.02 * RATE)); sound[sound.length - 1 - i] *= i / fade; }
  }
  let sum = 0, peak = 0;
  for (const x of sound) { sum += x * x; peak = Math.max(peak, Math.abs(x)); }
  const wanted = LOUDNESS / Math.sqrt(sum / sound.length), gain = soft ? wanted : Math.min(wanted, 0.95 / peak);
  sound = sound.map((x) => (soft ? 0.95 * Math.tanh((x * gain) / 0.95) : x * gain));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', RATE, '-ac', '1', '-i', '-', '-b:a', '80k', `${OUT}${name}.mp3`], { input: Buffer.from(sound.buffer) });
  const [id, user] = file.split('_');
  notes.push(`${name}.mp3: sound ${id} of user ${user}, https://freesound.org/s/${id}/`);
}
writeFileSync(`${OUT}CREDITS.txt`, `${notes.join('\n')}\n`);
