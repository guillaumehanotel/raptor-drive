// Run after exporting/rebuilding any vehicle. Already packed files are skipped.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, textureCompress } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
for (const name of ['ranger','peugeot','landcruiser','tuktuk','verona','vw','teemto','multipla','batmobile','impala','sandshark','hopper','delorean','citroen','sv650','gti','forklift','boomlift']) {
  const path = 'public/models/' + name + '.glb';
  if (!existsSync(path)) continue; // the last three stay on their owner's machine
  const original = await readFile(path);
  const { json } = await io.binaryToJSON(original);
  if (json.extensionsUsed?.includes('EXT_meshopt_compression')) continue;
  const doc = await io.readBinary(original);
  await doc.transform(
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: name === 'landcruiser' ? [2048,2048] : [1024,1024], quality: 90 }),
    meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 16, quantizeTexcoord: 14 }),
  );
  const packed = await io.writeBinary(doc);
  if (packed.length >= original.length) continue;
  await writeFile(path,packed);
  console.log(name, original.length, '→', packed.length);
}
