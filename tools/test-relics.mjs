// Geometry, instancing, wind and collider checks without a browser. Run with node tools/test-relics.mjs.
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

globalThis.location = new URL('http://localhost/?seed=177&gen=5&look=contrast');
const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
try {
  const { cactusModels } = await server.ssrLoadModule('/src/cactus.ts');
  const { Props } = await server.ssrLoadModule('/src/props.ts');
  await RAPIER.init();
  const group = new THREE.Group().add(...cactusModels()), scene = new THREE.Scene();
  const props = new Props(scene, null, {}, null, group);
  const grass = group.getObjectByName('spinifex_a_near').material, rigid = group.getObjectByName('saguaro_a_near').material;
  assert.notEqual(grass, rigid);
  for (const mesh of group.children) {
    if (mesh.name.startsWith('spinifex')) assert.equal(mesh.material, grass);
    else assert.notEqual(mesh.material, grass);
  }
  for (const material of [grass, rigid]) {
    const shader = { ...THREE.ShaderLib.standard, uniforms: {} };
    material.onBeforeCompile(shader);
    assert.equal(shader.vertexShader.includes('sway(instanceMatrix'), material === grass);
  }

  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (const name of ['irrigation_a', 'irrigation_b', 'blight_a', 'blight_b', 'crystal_a']) {
    const model = props.models.get(name);
    if (!name.startsWith('blight')) assert.ok(RAPIER.ColliderDesc.convexHull(model.hull));
    const counts = [];
    for (const level of ['near', 'far', 'distant']) {
      const { geometry, material } = group.getObjectByName(`${name}_${level}`);
      const { position, normal, color } = geometry.attributes, index = geometry.index;
      assert.equal(material, rigid);
      assert.equal(model.batches[level].meshes.length, 1);
      assert.equal(model.batches[level].meshes[0].geometry.attributes.position, position);
      assert.equal(position.count, color.count);
      assert.equal(position.count, normal.count);
      assert.ok(color.array.every(v => Number.isFinite(v) && v >= 0));
      for (let i = 0; i < normal.count; i++) assert.ok(Math.abs(a.fromBufferAttribute(normal, i).length() - 1) < 1e-4);
      let signedVolume = 0;
      for (let i = 0; i < index.count; i += 3) {
        a.fromBufferAttribute(position, index.getX(i));
        b.fromBufferAttribute(position, index.getX(i + 1)).sub(a);
        c.fromBufferAttribute(position, index.getX(i + 2)).sub(a);
        b.cross(c);
        assert.ok(b.length() > 1e-7, `${name} has a missing or degenerate face`);
        signedVolume += a.dot(b) / 6;
      }
      assert.ok(signedVolume > 0.01, 'outward winding');
      const { min, max } = geometry.boundingBox;
      assert.ok(min.y < 0 && min.y > -0.1 && Math.abs(max.y - 1) < 0.05);
      assert.ok(min.x < -0.2 && max.x > 0.2 && Math.max(-min.x, max.x, -min.z, max.z) < 0.4);
      counts.push(index.count / 3);
    }
    assert.ok(counts[0] > counts[1] && counts[1] > counts[2] && counts[2] < 128);
    console.log(`${name}: ${counts.join(' / ')} triangles`);
  }
} finally {
  await server.close();
}
