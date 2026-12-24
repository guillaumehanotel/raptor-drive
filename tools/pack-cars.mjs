// Run after exporting/rebuilding any vehicle: node --experimental-strip-types tools/pack-cars.mjs [name…]
// Removes the triangles nobody can see, then packs the file. What is already done is skipped.
import { Logger, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { compactPrimitive, meshopt, prune, reorder, textureCompress } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';
import { lightener } from '../src/lighter.ts';
import { GARAGE } from './garage.mjs';

const TOLERANCE = 0.001; // m, how far a surface may move: about a point of the screen, seen from the driver's seat
const LEAST = 100; // triangles: a smaller part has nothing to give

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().setLogger(new Logger(Logger.Verbosity.WARN)).registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

function raw(attribute) {
  if (!attribute) return null;
  const width = attribute.getElementSize(), array = new Float32Array(attribute.getCount() * width), one = [];
  for (let i = 0; i < attribute.getCount(); i++) array.set(attribute.getElement(i, one), i * width);
  return { array, stride: width, offset: 0, unit: 1 };
}

/** Gives the triangles drawn before and after. */
function lighten(doc) {
  const users = new Map();
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh(), m = node.getWorldMatrix();
    if (mesh && !node.getSkin()) users.set(mesh, [...users.get(mesh) ?? [], Math.max(...[0, 4, 8].map((i) => Math.hypot(m[i], m[i + 1], m[i + 2])))]);
  }
  let [before, after] = [0, 0];
  for (const [mesh, sizes] of users) for (const part of mesh.listPrimitives()) {
    const points = part.getAttribute('POSITION'), count = points.getCount();
    const whole = part.getIndices() ? new Uint32Array(part.getIndices().getArray()) : Uint32Array.from({ length: count }, (_, i) => i);
    before += whole.length / 3 * sizes.length;
    let index = whole;
    const material = part.getMaterial();
    // A window lies on its black border, less than a millimeter away: they would go through each other.
    const glass = material && material.getAlphaMode() !== 'OPAQUE';
    if (whole.length >= LEAST * 3 && part.getMode() === 4 && !part.listTargets().length && !glass) {
      const pictured = material && doc.getGraph().listChildren(material).some((child) => child.propertyType === 'Texture');
      index = lightener({
        index: whole, count, points: raw(points), normals: raw(part.getAttribute('NORMAL')),
        places: pictured ? raw(part.getAttribute('TEXCOORD_0')) : null, size: Math.max(...sizes),
      }).look(whole, TOLERANCE);
      if (index.length && index.length < whole.length) {
        part.setIndices(doc.createAccessor().setType('SCALAR').setArray(count > 65535 ? index : new Uint16Array(index)).setBuffer(doc.getRoot().listBuffers()[0]));
        compactPrimitive(part);
      } else index = whole;
    }
    after += index.length / 3 * sizes.length;
  }
  return [before, after];
}

for (const name of process.argv.slice(2).length ? process.argv.slice(2) : GARAGE) {
  const path = `public/models/${name}.glb`, original = await readFile(path);
  const { json } = await io.binaryToJSON(original);
  const packed = json.extensionsUsed?.includes('EXT_meshopt_compression'), light = json.asset.extras?.tolerance <= TOLERANCE;
  if (packed && light) continue;
  const doc = await io.readBinary(original);
  const [before, after] = light ? [0, 0] : lighten(doc);
  doc.getRoot().getAsset().extras = { ...doc.getRoot().getAsset().extras, tolerance: TOLERANCE };
  await doc.transform(...packed ? [
    prune({ keepExtras: true, keepLeaves: true, keepAttributes: true, keepSolidTextures: true }), reorder({ encoder: MeshoptEncoder, target: 'size' }),
  ] : [
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: name === 'landcruiser' ? [2048, 2048] : [1024, 1024], quality: 90 }),
    meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 16, quantizeTexcoord: 14 }),
  ]);
  const smaller = await io.writeBinary(doc);
  if (smaller.length >= original.length) { // it had nothing to give
    console.log(name.padEnd(12), 'inchangé');
    continue;
  }
  await writeFile(path, smaller);
  console.log(`${name.padEnd(12)} ${before} → ${after} triangles, ${(original.length / 1e6).toFixed(2)} → ${(smaller.length / 1e6).toFixed(2)} Mo`);
}
