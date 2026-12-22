// The Sandshark from assets/private/sandshark_v2.glb. The file has it tiny, tilted and off centre, front wheels steered.
//
//   node tools/build-sandshark.mjs && node tools/pack-cars.mjs
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { transformMesh, prune, join } from '@gltf-transform/functions';
import { Matrix4, Quaternion, Vector3 } from 'three';

const SCALE = 3.385, MIDDLE = 8.3625; // metres per unit, the symmetry plane
const X = new Vector3(1, 0, 0);
// Hub and axle, both measured on the tyres. The hubs of the steered wheels are averaged, left and right.
const WHEELS = {
  wheel_FL: { nodes: /^Object812_/, hub: [8.624, 0.147, 0.262], axle: [0.936, 0.081, -0.342], z: 0.2885 },
  wheel_FR: { nodes: /^Tire_2_low_/, hub: [8.101, 0.147, 0.315], axle: [0.936, -0.086, -0.341], z: 0.2885 },
  wheel_RL: { nodes: /^Tire_1_low_/, hub: [8.654, 0.163, -0.291], axle: [0.996, 0.086, 0], z: -0.291 },
  wheel_RR: { nodes: /^Tire_1_low001_/, hub: [8.071, 0.163, -0.291], axle: [0.996, -0.086, 0], z: -0.291 },
};
const HANDWHEEL = { nodes: /^Interior_B_low_D_0\.001$/, at: [8.4295, 0.2565, 0.042], axis: [0.074, 0.158, 0.985] }; // the driver's, on the left

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read('assets/private/sandshark_v2.glb');
const root = doc.getRoot(), old = root.listScenes()[0], scene = doc.createScene('sandshark');
root.setDefaultScene(scene);
const place = (v) => new Vector3(v[0] - MIDDLE, v[1], v[2]).multiplyScalar(SCALE);
const base = new Matrix4().makeScale(SCALE, SCALE, SCALE).multiply(new Matrix4().makeTranslation(-MIDDLE, 0, 0));

const groups = [];
for (const [name, { nodes, hub, axle, z }] of Object.entries(WHEELS)) {
  const upright = new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(...axle).normalize(), X));
  const node = doc.createNode(name).setTranslation(place([hub[0], hub[1], z]).toArray());
  groups.push({ nodes, node, matrix: upright.multiply(new Matrix4().makeTranslation(...place(hub).negate())).multiply(base) });
}
{
  const at = place(HANDWHEEL.at);
  const axis = new Vector3(...HANDWHEEL.axis).normalize().negate(); // away from the driver's chest, as in vehicle.ts
  const node = doc.createNode('handwheel').setTranslation(at.toArray()).setExtras({ axis: axis.toArray() });
  groups.push({ nodes: HANDWHEEL.nodes, node, matrix: new Matrix4().makeTranslation(...at.negate()).multiply(base) });
}
for (const { node } of groups) scene.addChild(node);

/** The glass of the lamps: the same mesh holds the headlights and the tail lights. */
function splitLamps(mesh) {
  for (const p of mesh.listPrimitives()) {
    const position = p.getAttribute('POSITION'), index = [...p.getIndices().getArray()];
    const [front, back] = [[], []];
    for (let t = 0; t < index.length; t += 3) (position.getElement(index[t], [])[2] > 0 ? front : back).push(...index.slice(t, t + 3));
    const add = (triangles, name, tint) => {
      const material = root.listMaterials().find((m) => m.getName() === name) ?? p.getMaterial().clone().setName(name).setBaseColorFactor(tint);
      const accessor = doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(triangles)).setBuffer(root.listBuffers()[0]);
      mesh.addPrimitive(p.clone().setIndices(accessor).setMaterial(material));
    };
    add(front, 'Phare_blanc', [1, 1, 1, 1]);
    add(back, 'Feux_red_light', [0.55, 0.02, 0.015, 1]);
    mesh.removePrimitive(p);
  }
}

root.listMaterials().find((m) => m.getName() === 'sandshark_wheels').setName('Pneus');
for (const node of old.listChildren()[0].listChildren()) {
  const mesh = node.getMesh(), group = groups.find(({ nodes }) => nodes.test(node.getName()));
  transformMesh(mesh, (group?.matrix ?? base).toArray());
  if (node.getName().startsWith('headlights_C')) splitLamps(mesh);
  (group?.node ?? scene).addChild(doc.createNode().setMesh(mesh));
}
old.dispose();
await doc.transform(prune({ keepExtras: true }), join());
for (const { node } of groups) {
  const { min, max } = getBounds(node);
  console.log(node.getName(), min.map((v) => v.toFixed(3)).join(' '), '→', max.map((v) => v.toFixed(3)).join(' '));
}
await io.write('public/models/sandshark.glb', doc);
