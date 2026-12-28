// What Pete wears in the Adventure mode, as in the illustrations: a brown leather hat, and a woven poncho with its yellow
// chevrons all around, back included. Painted from the pictures of his model: public/textures/pete/*.webp.
//   node tools/build-attire.mjs
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const SIZE = 1024, out = 'public/textures/pete';
await mkdir(out, { recursive: true });
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const worn = await io.read('public/models/pete.glb'), walking = await io.read('public/models/pete-walking.glb');
const picture = async (name) => (await sharp(worn.getRoot().listMaterials().find((m) => m.getName() === name).getBaseColorTexture().getImage()).resize(SIZE, SIZE, { kernel: 'cubic' }).removeAlpha().raw().toBuffer());
const save = (data, name) => sharp(data, { raw: { width: SIZE, height: SIZE, channels: 3 } }).webp({ quality: 90 }).toFile(`${out}/${name}.webp`);
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * Math.min(1, Math.max(0, t)));
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };

/** Calls back for each point of the picture that a mesh shows, with its place on the resting body. */
function each(name, paint) {
  const part = walking.getRoot().listMeshes().find((m) => m.getName() === name).listPrimitives()[0], p = part.getAttribute('POSITION'), t = part.getAttribute('TEXCOORD_0'), index = part.getIndices().getArray();
  for (let k = 0; k < index.length; k += 3) {
    const at = [0, 1, 2].map((e) => p.getElement(index[k + e], [])), uv = [0, 1, 2].map((e) => t.getElement(index[k + e], []).map((v) => v * SIZE)), [[ax, ay], [bx, by], [cx, cy]] = uv, flat = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (!flat) continue;
    for (let y = Math.floor(Math.min(ay, by, cy)) - 1; y <= Math.max(ay, by, cy) + 1; y++) for (let x = Math.floor(Math.min(ax, bx, cx)) - 1; x <= Math.max(ax, bx, cx) + 1; x++) {
      if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) continue;
      const v = ((x + 0.5 - ax) * (cy - ay) - (cx - ax) * (y + 0.5 - ay)) / flat, w = ((bx - ax) * (y + 0.5 - ay) - (x + 0.5 - ax) * (by - ay)) / flat, u = 1 - v - w;
      if (Math.min(u, v, w) < -0.06) continue;
      paint((y * SIZE + x) * 3, [0, 1, 2].map((e) => at[0][e] * u + at[1][e] * v + at[2][e] * w));
    }
  }
}

const cloth = await picture('Poncho_camisa'), made = Buffer.from(cloth), RED = [158, 58, 38], DEEP = [112, 34, 28], GOLD = [232, 172, 62], CREAM = [238, 214, 160];
each('poncho', (o, [x, y, z]) => {
  const [r, g, b] = [cloth[o], cloth[o + 1], cloth[o + 2]];
  if (r < 105 && g < 80) return; // the inside, in the dark
  const angle = Math.atan2(x + 0.03, z), low = 0.47 + 0.05 * Math.cos(angle) ** 2, h = (y - low) / 0.3, teeth = (angle / (Math.PI * 2)) * 11, wave = Math.abs((((teeth % 1) + 1) % 1) * 2 - 1);
  const band = (at, wide, high) => Math.abs(h - at - (wave - 0.5) * high) < wide;
  const thread = 0.86 + 0.14 * Math.sin(y * 900) * Math.sin(angle * 210) + 0.16 * (noise(angle * 9, y * 60) - 0.5);
  let color = mix(RED, DEEP, 0.55 * noise(angle * 3, y * 14));
  if (band(0.3, 0.075, 0.3)) color = GOLD; else if (band(0.3, 0.12, 0.3)) color = DEEP;
  if (Math.abs(h - 0.02) < 0.035) color = CREAM;
  if (Math.abs(h - 0.66) < 0.025) color = GOLD;
  color.map((v) => v * thread).forEach((v, k) => { made[o + k] = Math.max(0, Math.min(255, v)); });
});
await save(made, 'poncho');

const hat = await picture('Sombrero');
for (let k = 0; k < SIZE * SIZE; k++) {
  const o = k * 3, [r, g, b] = [hat[o], hat[o + 1], hat[o + 2]], x = k % SIZE, y = Math.floor(k / SIZE);
  if (r > 225 && g > 110 && b > 80) { [236, 110, 146].forEach((v, e) => { hat[o + e] = v; }); continue; } // the flower
  const light = (r * 0.4 + g * 0.45 + b * 0.15) / 125, grain = 0.8 + 0.4 * noise(x / 5, y / 5) * noise(x / 23, y / 31) + 0.25 * noise(x / 90, y / 70);
  [112, 68, 42].forEach((v, e) => { hat[o + e] = Math.min(255, v * light ** 1.15 * grain); });
}
await save(hat, 'hat');
console.log(`${out}/poncho.webp, ${out}/hat.webp`);
