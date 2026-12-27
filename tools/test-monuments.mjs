// The terrain, the colliders and the shadow caster all use the same volume. Run with node tools/test-monuments.mjs.
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import * as THREE from 'three';

globalThis.location = new URL('http://localhost/?seed=177&gen=5&look=contrast');
const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
try {
  const { distanceTo, goesUnder, landmarkSand, meshLandmark, volumeOf, LANDMARK_RADIUS, GIANT } = await server.ssrLoadModule('/src/landmarks.ts');
  const { rootSample } = await server.ssrLoadModule('/src/roots.ts');
  const { material } = rootSample(), shader = { ...THREE.ShaderLib.standard, uniforms: {} };
  material.onBeforeCompile(shader);
  assert.ok(shader.vertexShader.includes('vWood = vec4'));
  assert.ok(shader.fragmentShader.includes('totalEmissiveRadiance += vec3') && shader.fragmentShader.includes('directLight.color *= vWood.w'));
  assert.equal(shader.uniforms.uSkyLinked.value, 1);
  assert.ok(shader.uniforms.uRootNight && shader.uniforms.uRootTime);

  for (const kind of ['shelf', 'rootArch', 'tendril']) {
    let maxTriangles = 0;
    for (const [seed, yaw, size] of [[5, 0, 2.6], [177, -1.32, GIANT], [789, 0.63, 2.6], [8472, Math.PI, 3.2]]) {
      const room = 17, road = kind === 'rootArch', s = Math.sin(yaw), c = Math.cos(yaw);
      const l = { x: 2193.3, y: 145.7, z: -582.1, seed, kind, yaw, size, ...(road ? { room, clear: yaw } : {}) };
      const world = (x, y, z) => ({ x: l.x + x * c + z * s, y: l.y + y, z: l.z + z * c - x * s });
      const distance = distanceTo(l);
      const sample = (x, y, z) => {
        const p = world(x, y, z);
        return distance(p.x, p.y, p.z);
      };
      const volume = volumeOf(l), { position, index, normal, color } = meshLandmark(l, volume);
      assert.ok(index.length > 0 && index.length % 3 === 0 && index.length / 3 < 20000);
      maxTriangles = Math.max(maxTriangles, index.length / 3);
      assert.equal(normal.length, position.length);
      assert.ok(position.every(Number.isFinite) && normal.every(Number.isFinite));
      assert.ok(index.every(i => i * 3 < position.length));
      assert.equal(Boolean(color), kind !== 'shelf');
      if (color) assert.ok(color.length === position.length && color.every(Number.isFinite));
      const local = i => {
        const [x, y, z] = [position[3 * i], position[3 * i + 1], position[3 * i + 2]];
        return [x * c - z * s, y, z * c + x * s];
      };
      let flowers = 0, towards = 0, buried = false;
      for (const i of new Set(index)) {
        const [x, y, z] = local(i);
        assert.ok(Math.hypot(x, z) < LANDMARK_RADIUS * size && y < 23 * size);
        if (y < 0) buried = true;
        if (color && color[i * 3 + 2] - color[i * 3 + 1] > 0.14) {
          flowers++;
          towards += z / size;
        }
      }
      assert.ok(buried);
      if (color) assert.ok(flowers > 10, 'the bloom has vanished');
      if (kind === 'tendril') assert.ok(towards / flowers > 4, 'the flower must reach into the crater');
      if (kind === 'shelf') {
        assert.ok(sample(0, -size, -3 * size) < 0, 'anchored in the cliff');
        assert.ok(sample(0, -3 * size, 9 * size) > 0, 'a vehicle can pass below the lip');
        assert.ok([0, 1, 2, 3, 4].some(y => sample(0, y * size, 9 * size) < 0), 'there is a lip above the gap');
      }
      assert.equal(goesUnder(l, world(0, 1, -3), world(0, 1, 3)), road);
      assert.equal(landmarkSand(l, l.x, l.z, 1, 0), 0);
      if (!road) continue;
      // Conservative bounds of every collider triangle, in road coordinates. The road can climb either way.
      for (let i = 0; i < index.length; i += 3) {
        const [a, b, d] = [local(index[i]), local(index[i + 1]), local(index[i + 2])];
        if (Math.min(a[0], b[0], d[0]) > room || Math.max(a[0], b[0], d[0]) < -room) continue;
        for (const p of [a, b, d]) assert.ok(p[1] > 12 + 0.1 * Math.abs(p[2]), 'collider in the road');
      }
    }
    console.log(`${kind}: four meshes, up to ${maxTriangles} triangles`);
  }
} finally {
  await server.close();
}
