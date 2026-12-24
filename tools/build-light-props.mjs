// Adds a light copy of the crate and the tire to public/models/props.glb, for the piles of hundreds of them (src/gilbert):
// node tools/build-light-props.mjs, after build-props.mjs.
import { NodeIO } from '@gltf-transform/core';
import { EXTTextureWebP } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';

const FILE = 'public/models/props.glb', WANTED = { crate: 150, tire: 220 };
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions([EXTTextureWebP]), document = await io.read(FILE), root = document.getRoot(), [scene] = root.listScenes(), [buffer] = root.listBuffers();
for (const [name, triangles] of Object.entries(WANTED)) {
  root.listNodes().filter((n) => n.getName() === `${name}_light`).forEach((n) => { n.getMesh()?.dispose(); n.dispose(); });
  const mesh = document.createMesh(`${name}_light`);
  for (const near of root.listNodes().find((n) => n.getName() === `${name}_near`).getMesh().listPrimitives()) {
    const read = (key) => new Float32Array(near.getAttribute(key).getArray()), [position, normal, uv] = ['POSITION', 'NORMAL', 'TEXCOORD_0'].map(read);
    let [index] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(near.getIndices().getArray()), position, 3, normal, 3, [0.15, 0.15, 0.15], null, triangles * 3, 1, ['Prune', 'Permissive']);
    const places = new Map(), out = { position: [], normal: [], uv: [], index: [] };
    for (const i of index) {
      if (!places.has(i)) {
        places.set(i, places.size);
        out.position.push(...position.subarray(i * 3, i * 3 + 3)); out.normal.push(...normal.subarray(i * 3, i * 3 + 3)); out.uv.push(...uv.subarray(i * 2, i * 2 + 2));
      }
      out.index.push(places.get(i));
    }
    const accessor = (type, array) => document.createAccessor().setType(type).setArray(array).setBuffer(buffer);
    mesh.addPrimitive(document.createPrimitive().setMaterial(near.getMaterial()).setAttribute('POSITION', accessor('VEC3', new Float32Array(out.position))).setAttribute('NORMAL', accessor('VEC3', new Float32Array(out.normal)))
      .setAttribute('TEXCOORD_0', accessor('VEC2', new Float32Array(out.uv))).setIndices(accessor('SCALAR', new Uint16Array(out.index))));
    console.log(`${name}: ${near.getIndices().getCount() / 3} -> ${out.index.length / 3} triangles`);
  }
  scene.addChild(document.createNode(`${name}_light`).setMesh(mesh));
}
await io.write(FILE, document);
