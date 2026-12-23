// The Toyota Land Cruiser by Little Pancake (assets/private/), dressed in Blender, which runs on Windows here: tools/blender/landcruiser.py
//
//   node tools/build-landcruiser.mjs [folder for control pictures] && node tools/pack-cars.mjs
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, join, prune, weld } from '@gltf-transform/functions';

const BLENDER = process.env.BLENDER ?? '/mnt/c/Program Files/Blender Foundation/Blender 5.3/blender.exe';
const windows = (path) => execFileSync('wslpath', ['-w', path], { encoding: 'utf8' }).trim();
const root = windows(new URL('..', import.meta.url).pathname).replace(/\\$/, '');
const shots = process.argv[2];
if (shots) mkdirSync(shots, { recursive: true });
const { status } = spawnSync(BLENDER, [
  '--background', '--factory-startup', '--python-exit-code', '1', '--python', `${root}\\tools\\blender\\landcruiser.py`, '--',
  `${root}\\assets\\private\\toyota-land-cruiser.glb`, `${root}\\public\\models\\landcruiser.glb`, `${root}\\assets\\landcruiser.blend`, shots ? windows(shots) : '-',
], { stdio: 'inherit', cwd: '/mnt/c' });
if (status) process.exit(status);
// One mesh per material; the wheels and the steering wheel stay apart.
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), path = 'public/models/landcruiser.glb', doc = await io.read(path);
await doc.transform(dedup(), weld(), join(), prune({ keepExtras: true, keepAttributes: false }));
await io.write(path, doc);
