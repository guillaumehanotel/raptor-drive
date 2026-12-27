// Packs the creatures drawn in Bestiarium (github.com/guillaumehanotel/bestiarium) for the game: one file each, with its
// three meshes over one skeleton, its movements and its sheet of facts.
//   in bestiarium:  node scripts/export-game.mjs <folder>
//   here:           node tools/build-bestiary.mjs <folder>
import { mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { NodeIO, VertexLayout } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dedup, prune, quantize, reorder } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const [from] = process.argv.slice(2), to = 'public/models/bestiary';
if (!from) { console.error('Usage : node tools/build-bestiary.mjs <dossier écrit par bestiarium/scripts/export-game.mjs>'); process.exit(1); }
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().setVertexLayout(VertexLayout.SEPARATE).registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
mkdirSync(to, { recursive: true });
const triangles = (mesh) => mesh.listPrimitives().reduce((sum, part) => sum + part.getIndices().getCount() / 3, 0);
let total = 0;
for (const file of readdirSync(from).filter((name) => name.endsWith('.json'))) {
  const sheet = JSON.parse(readFileSync(join(from, file), 'utf8')), id = sheet.id;
  const doc = await io.read(join(from, `${id}-near.glb`)), root = doc.getRoot(), buffer = root.listBuffers()[0], [scene] = root.listScenes();
  const body = root.listNodes().find((node) => node.getMesh()), skin = body.getSkin();
  body.setName('near').getMesh().setName('near');
  for (const level of ['mid', 'far']) {
    const other = await io.read(join(from, `${id}-${level}.glb`)), mesh = doc.createMesh(level);
    const joints = other.getRoot().listSkins()[0].listJoints().map((joint) => joint.getName()).join();
    if (joints !== skin.listJoints().map((joint) => joint.getName()).join()) throw new Error(`${id} : squelettes différents en ${level}`);
    for (const part of other.getRoot().listMeshes()[0].listPrimitives()) {
      const copy = (accessor) => doc.createAccessor().setBuffer(buffer).setType(accessor.getType()).setNormalized(accessor.getNormalized()).setArray(accessor.getArray().slice());
      const made = doc.createPrimitive().setMaterial(root.listMaterials()[0]).setIndices(copy(part.getIndices()));
      for (const name of part.listSemantics()) made.setAttribute(name, copy(part.getAttribute(name)));
      mesh.addPrimitive(made);
    }
    scene.addChild(doc.createNode(level).setMesh(mesh).setSkin(skin));
  }
  for (const node of root.listNodes()) node.setExtras({});
  scene.setExtras({ creature: sheet });
  await doc.transform(
    dedup(), prune({ keepLeaves: true }), reorder({ encoder: MeshoptEncoder }),
    // Positions stay as they are: the skeleton needs no correction then.
    quantize({ pattern: /^(NORMAL|COLOR_0|WEIGHTS_0)$/, quantizeNormal: 10, quantizeColor: 12, quantizeWeight: 8 }),
  );
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const out = join(to, `${id}.glb`);
  await io.write(out, doc);
  const { size } = statSync(out);
  total += size;
  console.log(id, root.listMeshes().map((mesh) => `${mesh.getName()} ${triangles(mesh)}`).join(' · '), `${Math.round(size / 1024)} Ko`);
}
console.log(`${Math.round(total / 1024)} Ko en tout`);
