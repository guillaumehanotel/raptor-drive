// The Land Cruiser 78, modelled by script in Blender, which runs on Windows here: tools/blender/landcruiser.py
//
//   node tools/build-landcruiser.mjs [folder for control pictures] [draft] [only=left,right…] && node tools/pack-cars.mjs
//
// `draft` skips the painting and leaves the game's model alone: the shapes only, in assets/landcruiser-draft.glb.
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

// The stickers and the instruments are drawings: turned into pictures for Blender.
const sheets = mkdtempSync(`${home}assets/.sheets-`);
const marks = (from, to, step, major, red) => {
  let out = '';
  for (let v = from; v <= to; v += step) {
    const a = (-225 + (270 * (v - from)) / (to - from)) * Math.PI / 180, big = v % major === 0, r = big ? 96 : 106;
    out += `<path d="M${r * Math.cos(a)} ${r * Math.sin(a)} L${118 * Math.cos(a)} ${118 * Math.sin(a)}" stroke="${v >= red ? '#c8361f' : '#dfe3e4'}" stroke-width="${big ? 5 : 3}"/>`;
    if (big) out += `<text x="${76 * Math.cos(a)}" y="${76 * Math.sin(a) + 8}" font-size="22">${v}</text>`;
  }
  return `${out}<text y="62" font-size="18">${major === 1 ? 'x1000' : 'km/h'}</text><path d="M0 0 L-62 62" stroke="#e8641c" stroke-width="7" stroke-linecap="round"/><circle r="13" fill="#2a2d31"/>`;
};
try {
  await sharp(readFileSync(`${home}tools/blender/landcruiser-decals.svg`)).png().toFile(`${sheets}/landcruiser-decals.png`);
  const dials = readFileSync(`${home}tools/blender/landcruiser-dials.svg`, 'utf8').replace('<!--speed-->', marks(0, 180, 10, 20, 999)).replace('<!--revs-->', marks(0, 6, 0.5, 1, 4.5));
  await sharp(Buffer.from(dials)).png().toFile(`${sheets}/landcruiser-dials.png`);
  const path = draft ? 'assets/landcruiser-draft.glb' : 'public/models/landcruiser.glb', raw = `${sheets}/raw.glb`;
  const { status } = spawnSync(BLENDER, [
    '--background', '--factory-startup', '--python-exit-code', '1', '--python', `${root}\\tools\\blender\\landcruiser.py`, '--',
    windows(sheets) + '\\raw.glb', draft ? '-' : `${root}\\assets\\landcruiser.blend`, shots ? windows(shots) : '-', windows(sheets), ...flags,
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
