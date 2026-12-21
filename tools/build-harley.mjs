// Adapt the Iron 883 by e-restrepo1114, CC BY 4.0 (assets/sketchfab/CREDITS.md).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { transformMesh, prune, join } from '@gltf-transform/functions';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read('assets/sketchfab/harley-davidson-iron-883-2018-94c9d4.glb');
const root = doc.getRoot();
const old = root.listScenes()[0];
const scene = doc.createScene('Iron 883');
root.setDefaultScene(scene);
// Rotate the source half a turn and put the tyre contact patches at y=0.
const scale = 1.515 / 6.44;
function pivot(name, y, z) {
  const part = doc.createNode(name).setTranslation([0, (y + 2.85026) * scale, (0.06 - z) * scale]);
  scene.addChild(part);
  return part;
}
const front = pivot('wheel_FL', -1.4675, -3.16);
const rear = pivot('wheel_RL', -1.4675, 3.28);
const fork = pivot('fork', -1.4675, -3.16);
for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const name = node.getName();
  let parent = scene;
  if (/^(neumatico delantero|rueda delantera|freno disco delantero)/.test(name)) parent = front;
  // The rear sprocket and swingarm share a mesh. Keep that assembly fixed.
  else if (/^(neumatico trasero|rueda trasera\.001|freno disco_)/.test(name)) parent = rear;
  else if (/^(barras_|barras\.00[234]|manubrio|tecometro|espejos|freno_)/.test(name)) parent = fork;
  const matrix = node.getWorldMatrix().map((v, i) => v * [-scale, scale, -scale, 1][i % 4]);
  matrix[13] += 2.85026 * scale;
  matrix[14] += 0.06 * scale;
  if (parent !== scene) parent.getTranslation().forEach((v, i) => matrix[i + 12] -= v);
  const lamp = { 'espejos_0': 'Miroir', 'barras.002_0': 'Phare_blanc', 'tapas traseras_3': 'Feux_red_light' }[name];
  if (lamp) for (const p of mesh.listPrimitives()) p.setMaterial(p.getMaterial().clone().setName(lamp));
  transformMesh(mesh, matrix);
  parent.addChild(doc.createNode().setMesh(mesh));
}
old.dispose();
await doc.transform(prune(), join());
await io.write('public/models/harley.glb', doc);
