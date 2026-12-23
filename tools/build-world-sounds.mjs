// Cut the CC0 recordings of the events: node tools/build-world-sounds.mjs (needs ffmpeg and the originals in assets/cc0/sounds/).
// Writes public/sounds/world/ and its credits. Loops end where they start, everything is mono at the same loudness.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const RATE = 32000, LOUDNESS = 0.2;
// name: [Freesound file, start (s), length (s), melted into its start (s, 0 = plays once)]
const TAKES = {
  'train-horn': ['166086_1661766', 14.7, 6.6, 0],
  'train-pass': ['455775_612689', 2, 11, 1.2],
  'crossing-bell': ['574678_7529214', 6, 6, 0.5],
  jet: ['168079_1038806', 27, 21, 0],
  helicopter: ['413655_2531187', 0.2, 5.4, 0.3],
};
const OUT = 'public/sounds/world/';
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const notes = ['Recordings of the events of the desert. All of them are in the public domain (CC0 1.0), from Freesound, cut and levelled for the game.', ''];
for (const [name, [file, from, length, melt]] of Object.entries(TAKES)) {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-ss', from, '-t', length, '-i', `assets/cc0/sounds/${file}.mp3`, '-ac', '1', '-ar', RATE, '-f', 'f32le', '-'], { maxBuffer: 1 << 27 });
  let sound = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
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
  const gain = Math.min(LOUDNESS / Math.sqrt(sum / sound.length), 0.95 / peak);
  sound = sound.map((x) => x * gain);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', RATE, '-ac', '1', '-i', '-', '-b:a', '80k', `${OUT}${name}.mp3`], { input: Buffer.from(sound.buffer) });
  const [id, user] = file.split('_');
  notes.push(`${name}.mp3: sound ${id} of user ${user}, https://freesound.org/s/${id}/`);
}
writeFileSync(`${OUT}CREDITS.txt`, `${notes.join('\n')}\n`);
