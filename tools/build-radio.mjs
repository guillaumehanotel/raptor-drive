// Prepares the radio: node tools/build-radio.mjs
// Reads radio/source/<station>/<NN - Artist - Title>.mp3 and writes radio/stations.json, with the length of each
// track and the gain that brings all of them to the same loudness. The tracks themselves are not touched.
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const ROOT = new URL('../radio/', import.meta.url).pathname;
const SOURCE = join(ROOT, 'source');
const OUTPUT = join(ROOT, 'stations.json');
const LOUDNESS = -16; // LUFS

const known = new Map();
if (existsSync(OUTPUT)) {
  for (const { tracks } of JSON.parse(await readFile(OUTPUT, 'utf8'))) for (const track of tracks) known.set(track.file, track);
}

async function describe(file) {
  if (known.has(file)) return known.get(file);
  const path = join(SOURCE, file);
  const probe = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path]);
  const { stderr } = await run('ffmpeg', ['-hide_banner', '-nostats', '-i', path, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-'], { maxBuffer: 1 << 26 });
  const summary = stderr.slice(stderr.lastIndexOf('Summary:'));
  const loudness = Number(/I:\s+(-?[\d.]+) LUFS/.exec(summary)[1]);
  const peak = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(summary)[1]);
  // Quiet recordings are raised only as far as their peaks allow.
  const gain = Math.min(LOUDNESS - loudness, -1 - peak);
  const [, artist, title] = /^\d+ - (.+?) - (.+)\.mp3$/.exec(file.slice(file.indexOf('/') + 1));
  return { file, artist, title, duration: Number(Number(probe.stdout).toFixed(2)), gain: Number(gain.toFixed(1)) };
}

const stations = [];
const jobs = [];
for (const entry of (await readdir(SOURCE, { withFileTypes: true })).filter((e) => e.isDirectory())) {
  const station = { name: entry.name, tracks: [] };
  stations.push(station);
  const files = (await readdir(join(SOURCE, entry.name))).filter((name) => name.endsWith('.mp3')).sort();
  files.forEach((name, i) => jobs.push(async () => { station.tracks[i] = await describe(`${entry.name}/${name}`); }));
}
await Promise.all(Array.from({ length: Math.min(8, availableParallelism()) }, async () => {
  while (jobs.length) await jobs.shift()();
}));
stations.sort((a, b) => a.name.localeCompare(b.name, 'en'));
await writeFile(OUTPUT, JSON.stringify(stations, null, 1));
console.log(`${stations.length} stations, ${stations.reduce((n, s) => n + s.tracks.length, 0)} tracks`);
