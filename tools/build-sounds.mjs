// Cut the soundza.com recordings for the game: node tools/build-sounds.mjs (needs ffmpeg and the originals in assets/soundza/).
// Each take starts right on its attack, at the same loudness as the others, in mono. Writes public/sounds/ and its license note.
// The voices of the Uruk-hai come from the folder given by URUK_SOUNDS (../uruk-hai/sounds by default), one file per number.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';

const RATE = 44100;
const LOUDNESS = 0.25; // RMS of the loudest 50 ms
// [file, page title, look for the attack from (s), longest (s)]
const TAKES = {
  crate: [['wooden-crate-breaking', 'Wooden Crate Breaking', 0, 0.8], ['wooden-crate-breaking-2', 'Wooden Crate Breaking 2', 0, 0.7], ['wood-smash-impact', 'Wood Smash Impact', 0.8, 0.6]],
  tree: [['break-crack-door', 'Break Crack Door', 0, 0.9], ['genuine-falling-tree', 'Genuine Falling Tree', 1.28, 1.8]],
  bush: [['crunching-dry-leaves-in-hand-31', 'Crunching Dry Leaves in Hand 31', 0, 0.5], ['crunching-dry-leaves-in-hand-13', 'Crunching Dry Leaves in Hand 13', 0, 0.5], ['crunching-dry-leaves-in-hand-8', 'Crunching Dry Leaves in Hand 8', 0, 0.55]],
  barrel: [['trash-can-falling', 'Trash Can Falling', 0.1, 1.2], ['bright-metallic-impact', 'Bright Metallic Impact', 0, 0.7], ['metal-trash-can-footstep-1', 'Metal Trash Can Footstep 1', 0, 0.5]],
  jerrycan: [['metal-trash-can-footstep-short-2', 'Metal Trash Can Footstep Short 2', 0, 0.45], ['cartoon-pop-can-bonk', 'Cartoon Pop Can Bonk', 0.15, 0.6], ['metallic-bang-hit', 'Metallic Bang Hit', 0, 0.39]],
  tire: [['heavy-rubber-car-tire-hit-once-1', null, 0, 0.3], ['heavy-rubber-car-tire-hit-once-2', null, 0, 0.3], ['heavy-rubber-car-tire-hit-once-3', null, 0, 0.3]],
  rock: [['rock-hit-dirt-impact', 'Rock Hit Dirt Impact', 0.28, 0.7], ['rocks-falling-debris', 'Rocks Falling Debris', 0, 0.73], ['debris-fall-foley', 'Debris Fall Foley', 0.72, 1.3]],
  metal: [['rally-car-metal-impact', 'Rally Car Metal Impact', 0, 1.3], ['car-crash-hit', 'Car Crash Hit', 0.55, 0.8], ['angry-crashshot', 'Angry Crash/Shot', 0, 0.54]],
  glass: [['glass-shattering-loudly', 'Glass Shattering Loudly', 0, 1.5], ['glass-breaking-1', 'Glass Breaking 1', 0, 0.48]],
  flesh: [['wet-impact-flesh-hit', 'Wet Impact Flesh Hit', 0, 0.6], ['bullet-impact-body-flesh-05', 'bullet impact body flesh 05', 0, 0.6], ['bullet-impact-body-flesh-06', 'bullet impact body flesh 06', 0, 0.6],
    ['bullet-impact-body-flesh-07', 'bullet impact body flesh 07', 0, 0.7], ['bone-crunch-fast', 'Bone Crunch Fast', 0.1, 0.55], ['punch-general-body-impact-01', 'punch general body impact 01', 0, 0.42]],
  groan: [['deep-zombie-moan', 'Deep Zombie Moan', 0, 2.26], ['zombie-groan-short', 'Zombie Groan Short', 0, 0.83], ['glassy-zombie-moan', 'Glassy Zombie Moan', 0, 0.9], ['spooky-zombie-growl', 'Spooky Zombie Growl', 0, 1.26],
    ['zombie-4', 'Zombie 4', 0, 0.73], ['zombie-7', 'Zombie 7', 0, 0.58], ['zombie-14', 'Zombie 14', 0, 0.67]],
  pain: [['zombie-pain-creature-vocal', 'Zombie Pain Creature Vocal', 0, 0.6], ['zombie-11', 'Zombie 11', 0, 0.5]],
};
// [number, longest (s)], sorted by length, attack and pitch: wordless, no title to go by.
const URUKS = {
  growl: [[1, 1.3], [2, 1.5], [4, 1.5], [5, 1.3], [9, 2.2]],
  roar: [[27, 2], [28, 1.9], [34, 1.8], [42, 1.9], [52, 2.3], [64, 1.8]],
  attack: [[16, 0.9], [18, 1], [20, 1.1], [54, 0.9], [67, 0.9]],
  pain: [[33, 1], [40, 1.1], [55, 1], [62, 1.1], [63, 0.9], [66, 1]],
};
const URUK_SOUNDS = process.env.URUK_SOUNDS ?? '../uruk-hai/sounds';
for (const [kind, takes] of Object.entries(URUKS)) TAKES[`uruk-${kind}`] = takes.map(([n, longest]) => [n, null, 0, longest]);
const OUT = 'public/sounds/';

mkdirSync(OUT, { recursive: true });
for (const file of readdirSync(OUT)) if (file.endsWith('.mp3')) rmSync(OUT + file); // world/ belongs to build-world-sounds.mjs
const notes = [];
for (const [kind, takes] of Object.entries(TAKES)) {
  takes.forEach(([file, title, from, longest], n) => {
    const uruk = typeof file === 'number';
    const source = uruk ? `${URUK_SOUNDS}/uruk-hai_${String(file).padStart(2, '0')}.wav` : `assets/soundza/${title ? 'soundza-' : ''}${file}.wav`;
    const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', source, '-ac', '1', '-ar', RATE, '-f', 'f32le', '-'], { maxBuffer: 1 << 27 });
    const all = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
    const first = Math.round(from * RATE);
    let peak = 0;
    for (let i = first; i < Math.min(all.length, first + longest * RATE); i++) peak = Math.max(peak, Math.abs(all[i]));
    let start = first;
    while (Math.abs(all[start]) < peak * 0.12) start++;
    start = Math.max(0, start - Math.round(0.001 * RATE));
    const cut = all.slice(start, start + Math.round(longest * RATE));

    let loudest = 0;
    const frame = Math.round(0.05 * RATE);
    for (let i = 0; i + frame <= cut.length; i += frame >> 2) loudest = Math.max(loudest, Math.hypot(...cut.subarray(i, i + frame)) / Math.sqrt(frame));
    const gain = LOUDNESS / loudest;
    const fadeIn = 0.0007 * RATE, fadeOut = Math.min(0.15, longest * 0.25) * RATE;
    for (let i = 0; i < cut.length; i++) {
      const y = cut[i] * gain, a = Math.abs(y);
      // Sharp peaks are rounded off above 0.7 instead of being clipped.
      const soft = a < 0.7 ? a : 0.7 + 0.27 * Math.tanh((a - 0.7) / 0.27);
      cut[i] = Math.sign(y) * soft * Math.min(1, i / fadeIn, (cut.length - i) / fadeOut);
    }
    const name = `${kind}-${n + 1}.mp3`;
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', RATE, '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-q:a', '3', OUT + name], { input: Buffer.from(cut.buffer) });
    if (uruk) return;
    const page = title?.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    notes.push(title ? `- ${name} — "${title}" — https://soundza.com/sound/${page}` : `- ${name} — made with the soundza.com AI sound generator`);
  });
}
writeFileSync(`${OUT}SOUNDZA-LICENSE.txt`, `The sounds of this folder listed below come from https://soundza.com, cut and leveled for this game.
They are NOT under the license of this repository, but under the Soundza Standard License: https://soundza.com/license
You may use them only as part of this game, including its builds, forks and mods: not on their own, not in another project,
and not to train an AI model.
If this project is shared publicly, a link to soundza.com is appreciated, e.g. 'Sound effects: soundza.com'.

${notes.join('\n')}

The uruk-*.mp3 files do not come from Soundza. Their origin and license are not recorded: check them before publishing.
`);
console.log(Object.values(TAKES).flat().length, 'sounds');
