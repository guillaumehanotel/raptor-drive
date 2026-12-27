// The pink convertible, a toy car modelled by script in Blender, which runs on Windows here: tools/blender/barbie.py
//
//   node tools/build-barbie.mjs [folder for control pictures] [draft] [only=A,left…] && node --experimental-strip-types tools/pack-cars.mjs barbie
//
// `draft` skips the painting and leaves the game's model alone: the shapes only, in assets/barbie-draft.glb.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, join, prune, weld } from '@gltf-transform/functions';
import sharp from 'sharp';

const BLENDER = process.env.BLENDER ?? '/mnt/c/Program Files/Blender Foundation/Blender 5.3/blender.exe';
const windows = (path) => execFileSync('wslpath', ['-w', path], { encoding: 'utf8' }).trim();
const home = new URL('..', import.meta.url).pathname, root = windows(home).replace(/\\$/, '');
const flags = process.argv.slice(2).filter((a) => a === 'draft' || a.startsWith('only='));
const shots = process.argv.slice(2).find((a) => !flags.includes(a)), draft = flags.includes('draft');
if (shots) mkdirSync(shots, { recursive: true });

// The stickers are drawings: turned into a picture for Blender.
const sheets = mkdtempSync(`${home}assets/.sheets-`);
try {
  await sharp(readFileSync(`${home}tools/blender/barbie-decals.svg`)).png().toFile(`${sheets}/barbie-decals.png`);
  const path = draft ? 'assets/barbie-draft.glb' : 'public/models/barbie.glb', raw = `${sheets}/raw.glb`;
  const { status } = spawnSync(BLENDER, [
    '--background', '--factory-startup', '--python-exit-code', '1', '--python', `${root}\\tools\\blender\\barbie.py`, '--',
    windows(sheets) + '\\raw.glb', draft ? '-' : `${root}\\assets\\barbie.blend`, shots ? windows(shots) : '-', windows(sheets), ...flags,
  ], { stdio: 'inherit', cwd: '/mnt/c' });
  if (status) process.exitCode = status;
  else {
    // One mesh per material; the wheels and the steering wheel stay apart.
    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(raw);
    for (const m of doc.getRoot().listMaterials()) if (m.getName() === 'Autocollants') m.setAlphaMode('MASK').setAlphaCutoff(0.4);
    await doc.transform(dedup(), weld(), join(), prune({ keepExtras: true, keepAttributes: false }));
    await io.write(home + path, doc);
  }
} finally { rmSync(sheets, { recursive: true, force: true }); }
