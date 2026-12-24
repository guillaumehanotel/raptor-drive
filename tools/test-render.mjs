// Exercise the view-dependent CPU work without a GPU or a full world.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createServer } from 'vite';

globalThis.location = new URL('http://localhost/?render=live-ground');
const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
try {
  const { InstanceFilter } = await server.ssrLoadModule('/src/instance-filter.ts');
  const { GroundMesh, GroundMaterials, MIXED } = await server.ssrLoadModule('/src/ground.ts');
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
  function view(yaw) {
    camera.rotation.y = yaw;
    camera.updateMatrixWorld();
    return new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  }

  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 3);
  const data = new THREE.InstancedBufferAttribute(new Float32Array([1, 2, 3, 4, 5, 6]), 2);
  const filter = new InstanceFilter([mesh], [data], false);
  for (const [i, z] of [-10, 20, -30].entries()) mesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(0, 0, z));
  filter.capture(3);
  // A rear view can replace the entire prefix. Restore the main camera without another scenery refresh.
  for (const [yaw, ids] of [[0, [0, 2]], [Math.PI, [1]], [Math.PI / 2, []], [0, [0, 2]]]) {
    filter.select(view(yaw));
    assert.equal(mesh.count, ids.length);
    assert.equal(mesh.visible, ids.length > 0);
    ids.forEach((id, i) => {
      assert.equal(mesh.instanceMatrix.array[i * 16 + 14], [-10, 20, -30][id]);
      assert.equal(data.getX(i), id * 2 + 1);
      assert.equal(data.getY(i), id * 2 + 2);
    });
  }
  const version = data.version;
  filter.select(view(0));
  assert.equal(data.version, version);
  data.setXY(0, 80, 90);
  filter.capture(1);
  filter.select(view(0));
  assert.equal(mesh.count, 1);
  assert.equal(data.getX(0), 80);
  assert(data.version > version);

  const tracks = { center: new THREE.Vector2(1000, 1000) };
  const materials = new GroundMaterials(tracks);
  const tile = new GroundMesh(new THREE.BoxGeometry(128, 1, 128), materials, 0);
  // One shader for the ground of any single desert, another one where they meet.
  assert.notEqual(materials.of(1)[0], materials.of(0)[0]);
  assert.equal(materials.of(1)[0].customProgramCacheKey(), 'ground-near');
  assert.equal(materials.of(MIXED)[0].customProgramCacheKey(), 'ground-near-mixed');
  function check(z, tier) {
    tile.place(0, 0, z);
    tile.updateMatrixWorld();
    materials.select(tile, camera.matrixWorldInverse);
    assert.equal(tile.material.customProgramCacheKey(), 'ground-' + tier);
  }
  // The closest edge is 64 m nearer than the center. Check both ends of each fade.
  check(-194, 'near');
  check(-195, 'middle');
  check(-364, 'middle');
  check(-365, 'far');
  tracks.center.set(0, -365);
  check(-365, 'near');
  const rear = view(Math.PI);
  assert(!tile.intersectsFrustum(rear));
  check(500, 'far');
  assert(tile.intersectsFrustum(rear));
  // A low, flat tile above this view intersects the bounding sphere only.
  const forward = view(0);
  tile.place(0, 110, -100);
  tile.updateMatrixWorld();
  assert(forward.intersectsObject(tile));
  assert(!tile.intersectsFrustum(forward));
  console.log('View selection, instance attributes, terrain cutoffs and tile reuse passed.');
} finally {
  await server.close();
}
