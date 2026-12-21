// Run from the project root. Source and licence in assets/sketchfab/CREDITS.md.
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { transformMesh, prune, join, textureCompress } from '@gltf-transform/functions';
import sharp from 'sharp';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read('assets/sketchfab/2022-peugeot-308-0d9c9c.glb');
const root = doc.getRoot();
const original = root.listScenes()[0];
const scene = doc.createScene('308');
root.setDefaultScene(scene);
const pivots = new Map();
function pivot(name, center) {
  const node = doc.createNode(name).setTranslation(center);
  scene.addChild(node);
  pivots.set(name, node);
}
for (const [side, x] of [['L', 0.797], ['R', -0.797]]) {
  pivot('wheel_F' + side, [x, 0.342, 1.377]);
  pivot('wheel_R' + side, [x, 0.339, -1.402]);
}
pivot('steering308', [0.36, 0.81, 0.513]);

const lamps = { brakel: 'Feux_red_light', reverse: 'Feux_blanc', lowbeam: 'Phare_blanc', hightbeam: 'Phare_optique', Trunk: 'Feux_stop' };
for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const name = node.getName();
  const matrix = node.getWorldMatrix().map((v, i) => i % 4 === 3 ? v : v * 100);
  let parent = scene;
  if (name.startsWith('_mesh') && name.includes('vehicle_tire')) {
    const { min } = getBounds(node);
    parent = pivots.get('wheel_' + (min[2] > 0 ? 'F' : 'R') + (min[0] > 0 ? 'L' : 'R'));
  } else if (/^Geometry_(068|079|080|087|057|(?:086|040|043)-mesh_001_001)/.test(name)) {
    parent = pivots.get('steering308');
  }
  if (parent !== scene) parent.getTranslation().forEach((v, i) => matrix[12 + i] -= v);
  const lamp = lamps[name.split('_')[0]];
  if (lamp) for (const p of mesh.listPrimitives()) p.setMaterial(p.getMaterial().clone().setName(lamp));
  transformMesh(mesh, matrix);
  parent.addChild(doc.createNode().setMesh(mesh));
}
original.dispose();
for (const mat of root.listMaterials()) {
  const name = mat.getName();
  if (name === 'MIRROR') mat.setName('Miroir');
  if (name === 'ext_glass') mat.setName('Vitres').setAlphaMode('BLEND');
  if (name.includes('interior') || name === 'int_glass') mat.setName('Interieur_' + name);
}
await doc.transform(prune(), join({ keepMeshes: false }), textureCompress({ encoder: sharp, resize: [1024, 1024] }));
await io.write('public/models/peugeot.glb', doc);
console.log(getBounds(pivots.get("steering308")));
