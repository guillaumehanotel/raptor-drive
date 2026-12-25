// Mix the sounds of Pete's revolver: node tools/build-gun-sounds.mjs (needs ffmpeg and the originals in assets/cc0/sounds/ and assets/soundza/).
// Writes public/sounds/gun/ and its credits. A shot is made of layers: the recorded blow, its crack, a body, and the desert that answers.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const RATE = 44100, TAU = Math.PI * 2, OUT = 'public/sounds/gun/';
const CC0 = {
  shots: ['541818_9250976', 'revolver shots, Nox_Sound'], police: ['619029_781461', '.38 service revolver, mrrap4food'], magnum: ['645316_3139426', '.357 magnum, DarkShroom'],
  spin: ['139001_2534439', 'revolver chamber spin, jhka'], action: ['501560_8644110', 'single action revolver, shelbyshark'], dry: ['540066_9250976', 'revolver dry fire, Nox_Sound'],
};
const SOUNDZA = {
  holster: 'Pistol Holster Draw', 'metal-1': 'bullet impact metal light 01', 'metal-5': 'bullet impact metal light 05', casing: 'Metallic Bullet Drop 2',
  wood: 'Wood Smash Impact', rock: 'Rock Hit Dirt Impact',
};
const page = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const read = (file) => {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', RATE, '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
};
const takes = {};
for (const [name, [file]] of Object.entries(CC0)) takes[name] = read(`assets/cc0/sounds/${file}.mp3`);
for (const [name, title] of Object.entries(SOUNDZA)) takes[name] = read(`assets/soundza/soundza-${page(title)}.wav`);

let seed = 4711;
const roll = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const noise = () => roll() * 2 - 1;
const silence = (seconds) => new Float32Array(Math.round(seconds * RATE));
/** Every tool gives a new sound. */
const low = (sound, hz, times = 1) => { let out = sound; for (let n = 0; n < times; n++) { let y = 0; const k = 1 - Math.exp((-TAU * hz) / RATE); out = out.map((x) => (y += (x - y) * k)); } return out; };
const high = (sound, hz, times = 1) => { let out = sound; for (let n = 0; n < times; n++) { const under = low(out, hz); out = out.map((x, i) => x - under[i]); } return out; };
const make = (seconds, at) => { const out = silence(seconds); for (let i = 0; i < out.length; i++) out[i] = at(i / RATE, i); return out; };
/** A piece, its attack first, at another pitch. `fade`: s of its end that go away. */
const cut = (sound, from, seconds, { pitch = 1, fade = 0.3 * seconds, attack = 0.0006, seek = true } = {}) => {
  let first = Math.round(from * RATE);
  if (seek) {
    let peak = 0;
    for (let i = first; i < Math.min(sound.length, first + seconds * RATE * pitch); i++) peak = Math.max(peak, Math.abs(sound[i]));
    while (Math.abs(sound[first] ?? 1) < 0.1 * peak) first++;
    first = Math.max(0, first - Math.round(0.0008 * RATE));
  }
  return make(seconds, (t, i) => {
    const at = first + i * pitch, k = Math.floor(at), a = sound[k] ?? 0, b = sound[k + 1] ?? 0;
    return (a + (b - a) * (at - k)) * Math.min(1, t / attack, (seconds - t) / fade);
  });
};
const peakOf = (sound) => sound.reduce((most, x) => Math.max(most, Math.abs(x)), 0);
const even = (sound) => { const peak = peakOf(sound) || 1; return sound.map((x) => x / peak); };
const add = (out, sound, at = 0, gain = 1) => { const from = Math.round(at * RATE); for (let i = 0; i < sound.length && from + i < out.length; i++) out[from + i] += sound[i] * gain; return out; };
const loudest = (sound, seconds = 0.05) => { const n = Math.round(seconds * RATE); let most = 0; for (let i = 0; i + n <= sound.length; i += n >> 2) { let sum = 0; for (let k = i; k < i + n; k++) sum += sound[k] ** 2; most = Math.max(most, Math.sqrt(sum / n)); } return most; };
/** Same loudness for all, the peaks rounded instead of clipped. */
const level = (sound, rms) => { const gain = rms / loudest(sound); return sound.map((x) => 0.96 * Math.tanh((x * gain) / 0.96)); };

/** What the hills send back: late, dull, and each time from elsewhere. */
function desert(out, blow, answers, tail) {
  for (const [at, gain, hz] of answers) add(out, low(blow, hz, 2), at, gain);
  if (!tail) return out;
  let y = 0, z = 0;
  return out.map((x, i) => { const t = i / RATE, n = noise(); y += (n - y) * 0.035; z += (y - z) * 0.05; return x + z * tail * Math.min(1, t * 9) * Math.exp(-t * 2.6) * (1 + 0.35 * Math.sin(TAU * 3.1 * t)); });
}
function shot(n, { pitch = 0.95, seconds = 0.85, weight = 1, answers, tail = 0, clack = 0 }) {
  const from = [0, 1, 1.93, 2.95, 3.91, 4.94][n], police = [0.18, 0.52, 0.83, 1.19, 1.49, 1.79][n], out = silence(seconds);
  const blow = even(cut(takes.shots, from, 0.45, { pitch, fade: 0.25 }));
  add(out, blow, 0, 1);
  add(out, even(low(high(cut(takes.police, police, 0.3, { pitch: 0.9 * pitch, fade: 0.18 }), 110), 1100)), 0, 0.75 * weight);
  add(out, even(high(cut(takes.magnum, 0, 0.12, { fade: 0.08 }), 1800, 2)), 0, 0.5);
  let phase = 0;
  add(out, make(0.32, (t) => { phase += (46 + 105 * Math.exp(-t * 24)) / RATE; return Math.sin(TAU * phase) * Math.min(1, t / 0.0015) * Math.exp(-t * (15 / weight)); }), 0, 0.75 * weight);
  if (clack) add(out, even(cut(takes.dry, 1.03, 0.09)), clack, 0.16); // the slide of the empty cylinder
  const far = desert(out, blow, answers, tail), fade = 0.35 * seconds;
  return far.map((x, i) => x * Math.min(1, (seconds - i / RATE) / fade));
}
const NEAR = [[0.19, 0.11, 1500], [0.34, 0.07, 1000], [0.52, 0.05, 700]], FAR = [[0.21, 0.2, 1500], [0.39, 0.16, 1100], [0.66, 0.13, 800], [1.02, 0.09, 550], [1.45, 0.05, 420]];

/** A bullet that goes away singing. */
const whine = (from, to, seconds) => { let phase = 0; return make(seconds, (t) => { const s = t / seconds; phase += (from + (to - from) * s ** 0.7) * (1 + 0.012 * Math.sin(TAU * 38 * t)) / RATE; return (Math.sin(TAU * phase) + 0.35 * Math.sin(TAU * 2.01 * phase)) * Math.min(1, t * 90) * Math.exp(-t * 6.5) * (0.75 + 0.25 * Math.sin(TAU * 38 * t)); }); };
const plop = (pitch) => { // into the sand, which falls back
  const out = silence(0.5);
  add(out, even(low(make(0.12, (t) => noise() * Math.exp(-t * 48)), 1300 * pitch, 2)), 0, 1);
  add(out, make(0.14, (t) => Math.sin(TAU * (150 * pitch - 480 * t) * t) * Math.exp(-t * 34)), 0, 0.7);
  let grain = 0;
  return add(out, even(high(make(0.42, (t) => { if (roll() < 420 / RATE) grain = noise(); grain *= 0.93; return grain * Math.sin(Math.min(1, t / 0.42) * Math.PI) ** 1.4; }), 1700)), 0.06, 0.2);
};
/** Six strings struck in one go, by calculation: each one is a delay that loses its trebles. */
function strum(notes, seconds) {
  const out = silence(seconds);
  notes.forEach((hz, n) => {
    const size = RATE / hz, line = Array.from({ length: Math.floor(size) }, noise);
    let k = 0, last = 0;
    const string = make(seconds - n * 0.013, (t) => { const x = line[k]; last = 0.5 * (x + last); line[k] = last * 0.9965; k = (k + 1) % line.length; return x * Math.exp(-t * 1.6); });
    add(out, low(string, 3200), n * 0.013, 0.5 - 0.03 * n);
  });
  return out.map((x, i) => x * Math.min(1, (seconds - i / RATE) / 0.5));
}

const click = (from, seconds, pitch = 1) => even(cut(takes.dry, from, seconds, { pitch }));
const steel = (from, seconds, pitch = 1) => even(cut(takes.action, from, seconds, { pitch }));
const leather = (from, seconds, options) => even(high(cut(takes.holster, from, seconds, { seek: false, ...options }), 160));
const shells = silence(0.55);
[0, 0.034, 0.075, 0.1, 0.155, 0.21].forEach((at, n) => add(shells, low(even(cut(takes.casing, 0, 0.3, { pitch: 0.92 + 0.09 * ((n * 5) % 6), fade: 0.2 })), 5200), at, 0.9 - 0.11 * n));

/** name: [sound, loudness of its loudest moment] */
const SOUNDS = {
  'shot-1': [shot(1, { answers: NEAR }), 0.36],
  'shot-2': [shot(3, { answers: NEAR, pitch: 0.92 }), 0.36],
  'shot-3': [shot(5, { answers: NEAR, pitch: 0.98 }), 0.36],
  'shot-4': [shot(2, { answers: NEAR, pitch: 0.94 }), 0.36],
  'shot-last': [shot(4, { answers: FAR, pitch: 0.86, seconds: 2, weight: 1.3, tail: 0.9, clack: 0.13 }), 0.38],
  draw: [add(leather(0.1, 0.16, { pitch: 1.25, attack: 0.012, fade: 0.05 }), click(0.05, 0.05), 0.085, 0.35), 0.2],
  holster: [add(add(silence(0.4), leather(0.2, 0.36, { pitch: 1.1, attack: 0.03, fade: 0.14 })), low(make(0.1, (t) => noise() * Math.exp(-t * 40)), 420, 2), 0.14, 2.2), 0.2],
  cock: [add(click(0.05, 0.07, 1.12), steel(6.35, 0.05), 0.012, 0.3), 0.2],
  open: [add(add(silence(0.3), click(1.03, 0.12, 0.8)), steel(3.73, 0.16, 0.85), 0.04, 0.8), 0.2],
  shells: [shells, 0.16],
  load: [add(add(silence(0.3), steel(5.5, 0.1, 0.9)), steel(6.35, 0.12, 0.8), 0.07, 0.9), 0.18],
  spin: [even(cut(takes.spin, 0.12, 0.42, { pitch: 1.3, fade: 0.2, attack: 0.01, seek: false })), 0.16],
  close: [add(add(silence(0.24), click(2.08, 0.14, 0.72)), low(make(0.12, (t) => Math.sin(TAU * 210 * t) * Math.exp(-t * 46)), 900), 0.004, 0.7), 0.24],
  twirl: [make(0.34, (t) => { const s = Math.sin((t / 0.34) * Math.PI) ** 2; return noise() * s * (0.5 + 0.5 * Math.sin(TAU * 26 * t)); }), 0.08],
  'metal-1': [add(add(silence(0.75), even(cut(takes['metal-1'], 0, 0.5))), whine(3300, 1500, 0.62), 0.03, 0.26), 0.26],
  'metal-2': [even(cut(takes['metal-5'], 0, 0.45)), 0.26],
  'metal-3': [add(add(silence(0.7), even(cut(takes['metal-1'], 0, 0.4, { pitch: 1.18 }))), whine(2500, 3100, 0.5), 0.02, 0.2), 0.26],
  'sand-1': [plop(1), 0.2],
  'sand-2': [plop(0.82), 0.2],
  wood: [even(cut(takes.wood, 0.8, 0.32, { pitch: 1.15 })), 0.26],
  stone: [add(even(high(cut(takes.rock, 0.28, 0.34, { pitch: 1.25 }), 240)), whine(2900, 1900, 0.3), 0.01, 0.12), 0.24],
  blow: [low(high(make(0.42, (t) => noise() * Math.sin(Math.min(1, t / 0.42) * Math.PI) ** 1.5), 700), 2600), 0.09],
  proud: [strum([82.41, 123.47, 164.81, 207.65, 246.94, 329.63], 1.9), 0.2], // a chord of E, and nothing more
};
SOUNDS.twirl[0] = low(high(SOUNDS.twirl[0], 900), 3400);

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const [name, [sound, rms]] of Object.entries(SOUNDS)) {
  const done = level(sound, rms);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', RATE, '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-q:a', '4', `${OUT}${name}.mp3`], { input: Buffer.from(done.buffer) });
}
writeFileSync(`${OUT}CREDITS.txt`, `Sounds of Pete's revolver, mixed by tools/build-gun-sounds.mjs. What is not listed is made by calculation.

In the public domain (CC0 1.0), from Freesound:
${Object.values(CC0).map(([file, what]) => `- ${what}: https://freesound.org/s/${file.split('_')[0]}/`).join('\n')}

From https://soundza.com, NOT under the license of this repository but under the Soundza Standard License (https://soundza.com/license),
to be used only as part of this game (draw, holster, shells, metal-1, metal-2, metal-3, wood, stone):
${Object.values(SOUNDZA).map((title) => `- "${title}": https://soundza.com/sound/${page(title)}`).join('\n')}
`);
