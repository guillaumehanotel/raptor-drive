// Pete's old truck: sculpted and painted by tools/clay/oldtimer.ts, written to public/models/oldtimer.glb.
//   node tools/build-oldtimer.mjs [draft.glb]        with a name, the raw model goes there and the game's is left alone
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, textureCompress } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { stat } from 'node:fs/promises';
import { createServer } from 'vite';

const [draft] = process.argv.slice(2), raw = draft ?? '/tmp/oldtimer-raw.glb';
const server = await createServer({ logLevel: 'error', configFile: false, server: { middlewareMode: true, watch: null, hmr: false }, optimizeDeps: { noDiscovery: true } });
const { build, PANES } = await server.ssrLoadModule('/tools/clay/oldtimer.ts');
await build(raw);
await server.close();

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(raw), scene = doc.getRoot().listScenes()[0], buffer = doc.getRoot().listBuffers()[0];
// The panes: thin, seen from both sides.
const glass = doc.createMaterial('Vitres').setBaseColorFactor([0.62, 0.74, 0.72, 0.2]).setAlphaMode('BLEND').setRoughnessFactor(0.06).setMetallicFactor(0).setDoubleSided(true);
const { sideHole, halfX, front, frontZ, rear, rearZ } = PANES, panes = [
  ...[1, -1].map((s) => sideHole.map(([z, y]) => [s * halfX(y), y, z])),
  [[-front[0][0], front[0][1]], [-front[1][0], front[1][1]], [front[1][0], front[1][1]], [front[0][0], front[0][1]]].map(([x, y]) => [x, y, frontZ(y)]),
  [[-rear[0][0], rear[0][1]], [-rear[1][0], rear[1][1]], [rear[1][0], rear[1][1]], [rear[0][0], rear[0][1]]].map(([x, y]) => [x, y, rearZ(y)]),
], position = [], normal = [], index = [];
for (const pane of panes) {
  const o = position.length / 3, [a, b, , d] = pane, u = b.map((v, k) => v - a[k]), v = d.map((e, k) => e - a[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
  for (const p of pane) { position.push(...p); normal.push(...n.map((e) => e / l)); }
  index.push(o, o + 1, o + 2, o, o + 2, o + 3);
}
const list = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
scene.addChild(doc.createNode('glass').setMesh(doc.createMesh('glass').addPrimitive(doc.createPrimitive().setAttribute('POSITION', list('VEC3', new Float32Array(position))).setAttribute('NORMAL', list('VEC3', new Float32Array(normal))).setIndices(list('SCALAR', new Uint16Array(index))).setMaterial(glass))));
doc.getRoot().getAsset().extras = { tolerance: 0.001 }; // already as light as it should be: pack-cars.mjs leaves it alone
if (draft) await io.write(draft, doc);
else {
  await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 88 }), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 16, quantizeTexcoord: 14 }));
  await io.write('public/models/oldtimer.glb', doc);
}
const out = draft ?? 'public/models/oldtimer.glb';
console.log(out, ((await stat(out)).size / 1e6).toFixed(2), 'Mo');
