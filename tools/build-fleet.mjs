// Source models and CC BY 4.0 credits in assets/sketchfab/CREDITS.md.
// Node indices refer to the unmodified downloads, before merging by material.
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { transformMesh, prune, join } from '@gltf-transform/functions';
import { Matrix4, Vector3 } from 'three';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const models = {
  tuktuk: ['hw-xyz-school-detailed-draft-of-tuk-tuk-916b76', 40, Math.PI / 2, [-0.0006, -0.02298, 0]],
  verona: ['bike-ardis-verona-28-99d6dc', 0.098, Math.PI, [0, -6.249, -0.162]],
  vw: ['vw-van-718f8f', 0.155, 0, [0, -2.094, 0.245]],
};
for (const [id, [file, scale, angle, origin]] of Object.entries(models)) {
  const doc = await io.read('assets/sketchfab/' + file + '.glb');
  const root = doc.getRoot();
  const old = root.listScenes()[0];
  const scene = doc.createScene(id);
  root.setDefaultScene(scene);
  const base = new Matrix4().makeRotationY(angle).multiply(new Matrix4().makeScale(scale, scale, scale))
    .multiply(new Matrix4().makeTranslation(...origin.map(v => -v)));
  const pivots = new Map();
  function pivot(name, source) {
    const at = new Vector3(...source).applyMatrix4(base);
    const group = doc.createNode(name).setTranslation(at.toArray());
    scene.addChild(group);
    pivots.set(name, group);
  }
  if (id === 'tuktuk') {
    pivot('wheel_FL', [-0.03034, -0.01603, 0]);
    pivot('wheel_RL', [0.02033, -0.01539, 0.01542]);
    pivot('wheel_RR', [0.02019, -0.01539, -0.01554]);
    pivot('fork', [-0.0195, 0.002, 0]);
  } else if (id === 'verona') {
    pivot('wheel_FL', [0, -2.625, -6.015]);
    pivot('wheel_RL', [0, -2.625, 5.691]);
    pivot('fork', [0, 3.8, -3.25]);
    pivot('crank', [0, -3.16, 0.817]);
  } else {
    for (const [side, x] of [['L', 4.3], ['R', -4.3]]) {
      pivot('wheel_F' + side, [x, 0.086, 8.135]);
      pivot('wheel_R' + side, [x, 0.086, -8.42]);
    }
    const orange = root.listMaterials()[0];
    orange.setBaseColorTexture(null).setBaseColorFactor([1, 0.175, 0.009, 1]).setMetallicFactor(0.18).setRoughnessFactor(0.36);
  }
  for (const [i, node] of root.listNodes().entries()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    let group, material;
    const world = base.clone().multiply(new Matrix4().fromArray(node.getWorldMatrix()));
    if (id === 'tuktuk') {
      if (i >= 98 && i <= 104) group = 'wheel_FL';
      if (i >= 301 && i <= 304) group = 'wheel_RR';
      if (i >= 306 && i <= 309) group = 'wheel_RL';
      if ([244,246,250,313,314].includes(i)) group = 'fork';
      if ([42,45,126].includes(i)) material = 'Phare_blanc';
      if (i === 95) material = 'Vitres';
    } else if (id === 'verona') {
      if ([66,68].includes(i)) continue; // kickstand
      if ([34,226,228,230,232,234].includes(i)) group = 'wheel_FL';
      if ([32,188,208,210,221,223,236].includes(i)) group = 'wheel_RL';
      if ([36,38,40,42,44,70,72,74,76,86,88,90,190,212,258,260].includes(i) || (i >= 192 && i <= 202)) group = 'fork';
      if ([56,58,60,62,150,152,154,204,215,217,219].includes(i) || (i >= 291 && i <= 311)) group = 'crank';
      // The supplied left pedal is superimposed on the right one.
      if (i >= 291 && i <= 311) world.premultiply(new Matrix4().makeRotationY(Math.PI).setPosition(0,0,2*pivots.get('crank').getTranslation()[2]));
    } else {
      if ([67,68].includes(i)) group = 'wheel_FL';
      if ([70,71].includes(i)) group = 'wheel_FR';
      if ([81,82].includes(i)) group = 'wheel_RL';
      if ([84,85].includes(i)) group = 'wheel_RR';
      if (i === 10 || i === 14) material = 'Phare_blanc';
      if (i === 59) material = 'Feux_red_light';
      if (i === 44) material = 'Miroir';
      if (i >= 102 && i <= 126) material = 'Vitres';
    }
    const parent = pivots.get(group) ?? scene;
    if (group) world.premultiply(new Matrix4().makeTranslation(...parent.getTranslation().map(v => -v)));
    if (material) for (const p of mesh.listPrimitives()) {
      const m = p.getMaterial().clone().setName(material);
      if (material === 'Vitres') m.setAlphaMode('BLEND').setBaseColorFactor([0.24,0.35,0.42,0.33]);
      p.setMaterial(m);
    }
    transformMesh(mesh, world.toArray());
    parent.addChild(doc.createNode().setMesh(mesh));
  }
  old.dispose();
  await doc.transform(prune(), join());
  for (const [name, node] of pivots) {
    const { min, max } = getBounds(node);
    console.log(id, name, min.map((v,k) => (max[k]-v).toFixed(2)));
  }
  await io.write('public/models/' + id + '.glb', doc);
}
