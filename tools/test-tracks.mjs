// Inspect the real batches and partial texture updates, without opening a WebGL context.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createServer } from 'vite';

globalThis.location = new URL('http://localhost/?seed=177&gen=5&look=contrast');
const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
try {
  const { Tracks, TRACK_TEXELS, TRACK_LEVELS } = await server.ssrLoadModule('/src/tracks.ts');
  const { BREEZE } = await server.ssrLoadModule('/src/wind.ts');
  const { render } = await server.ssrLoadModule('/src/benchmark.ts');
  const draws = [], reads = [], calm = { rain: 0, hail: 0, sand: 0, storm: 0, wet: 0 };
  let blits = 0, firm = 0;
  const terrain = { surface(x, z) { reads.push([x, z]); return { firm }; } };
  const gl = {
    createFramebuffer: () => ({}), framebufferTexture2D() {},
    blitFramebuffer(x0, y0, x1, y1, a, b, c, d) {
      assert.deepEqual([x0, y0, x1, y1], [2 * a, 2 * b, 2 * c, 2 * d]);
      assert.ok(x0 >= 0 && y0 >= 0 && x1 <= TRACK_TEXELS && y1 <= TRACK_TEXELS);
      blits++;
    },
  };
  const renderer = {
    autoClear: true, target: null, getRenderTarget() { return this.target; }, setRenderTarget(t) { this.target = t; },
    getContext: () => gl, state: { bindFramebuffer() {} }, properties: { get: () => ({}) },
    render(scene) {
      const { geometry, material } = scene.children[0], count = geometry.drawRange.count / 6;
      if (!count) return;
      assert.equal(geometry.attributes.position.updateRanges[0].count, count * 12);
      const amount = Array.from({ length: count * 4 }, (_, n) => geometry.attributes.position.getZ(n));
      draws.push({ eq: material.blendEquation, count, amount });
    },
  };
  const wheel = (tracks, x, z, heading = 0) => tracks.mark(0, { x, z, heading });
  const boot = (tracks, x, z) => tracks.stamp(x, z, 0.3, 0.13, 0.24);
  const frame = (tracks, dt = 0, sky = calm, x = 0) => tracks.render(renderer, x, 0, dt, sky, terrain);
  const tracks = new Tracks();
  tracks.warmUp(renderer);
  assert.deepEqual(draws.map(d => d.eq), [THREE.ReverseSubtractEquation, THREE.MaxEquation]);
  draws.length = blits = 0;
  boot(tracks, 0, 0);
  frame(tracks);
  assert.equal(draws[0].count, 4, 'boot straddling a corner');
  assert.equal(blits, TRACK_LEVELS * 4);
  assert.ok(draws[0].amount.every(a => a === -1));
  assert.ok(reads.some(([x, z]) => x === -10 && z === -10), 'negative tile reads stay nearby');
  reads.length = draws.length = 0;
  wheel(tracks, 1, 1); wheel(tracks, 1, 2); wheel(tracks, 2, 2);
  tracks.mark(0, null); wheel(tracks, 3, 2); wheel(tracks, 6, 3);
  tracks.stamp(2, 3, 0.5, 0.42, 0.5);
  frame(tracks);
  assert.deepEqual(draws[0].amount.filter((_, n) => n % 4 === 0), [0, 1, -2], 'rut, skid, no line after flight or jump, slide');
  assert.equal(reads.length, 0, 'same piece of ground');
  assert.equal(renderer.autoClear, true);
  assert.equal(renderer.target, null);
  wheel(tracks, 6, 4);
  tracks.clear();
  draws.length = 0;
  for (let n = 0; n < 60; n++) frame(tracks, 1 / 30);
  assert.equal(draws.length, 0, 'a new world has no old tracks, pending or visible');

  function wear(wind, hardness, sky = calm) {
    firm = hardness;
    BREEZE.uFlow.value.z = wind;
    tracks.clear();
    boot(tracks, 4, 2);
    frame(tracks);
    draws.length = 0;
    for (let n = 0; n < 60; n++) frame(tracks, 1 / 30, sky);
    assert.ok(draws.length >= 2 && draws.every(d => d.eq === THREE.ReverseSubtractEquation && d.count === 1));
    return draws.reduce((sum, d) => sum + d.amount[0], 0);
  }
  const dry = wear(2, 0);
  assert.ok(dry > 0 && dry < 1);
  assert.ok(dry > wear(2, 1) && dry > wear(2, 0, { ...calm, wet: 1 }));
  assert.ok(wear(0, 1, { ...calm, rain: 1 }) > wear(0, 1));
  const storm = { ...calm, sand: 1, storm: 1 };
  assert.ok(wear(4, 0, storm) > dry);
  for (let n = 0; n < 300; n++) frame(tracks, 1 / 30, storm);
  draws.length = 0;
  for (let n = 0; n < 60; n++) frame(tracks, 1 / 30, storm);
  assert.equal(draws.length, 0, 'worn tiles go idle');
  boot(tracks, 4, 2);
  frame(tracks);
  frame(tracks, 0, calm, 160);
  assert.equal(draws.at(-1).count, 256);
  draws.length = reads.length = 0;
  for (let n = 0; n < 60; n++) frame(tracks, 1 / 30, calm, 160);
  assert.equal(draws.length, 0, 'a recycled tile forgets its weather');
  render.trackWear = false;
  const still = new Tracks();
  boot(still, 4, 2);
  for (let n = 0; n < 60; n++) frame(still, 1 / 30, storm);
  assert.equal(draws.length, 1);
  assert.equal(reads.length, 0);
  render.tracks = false;
  const off = new Tracks();
  off.warmUp(renderer);
  boot(off, 4, 2); wheel(off, 1, 1); wheel(off, 2, 2); frame(off, 1, storm);
  assert.equal(draws.length, 1, 'no-tracks suppresses all passes');
  console.log('Boots, skids, texture seams, weather, tile recycling and disabled tracks passed.');
} finally {
  await server.close();
}
