// node tools/test-wind.mjs — no browser or capture. Exercise the field and the same sheets as the game.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createServer } from 'vite';

globalThis.location = new URL('http://localhost/?seed=177&gen=5&look=contrast');
const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
try {
  const { BREEZE, advanceWind, driftSand, gustAt } = await server.ssrLoadModule('/src/wind.ts');
  const { meteor } = await server.ssrLoadModule('/src/atmosphere.ts');
  const { bestLip, Plumes } = await server.ssrLoadModule('/src/plumes.ts');
  const { Terrain } = await server.ssrLoadModule('/src/terrain.ts');
  const { Survey, LEVELS } = await server.ssrLoadModule('/src/survey.ts');
  const { World, SIDE, CELLS } = await server.ssrLoadModule('/src/worldgen.ts');
  const { render } = await server.ssrLoadModule('/src/benchmark.ts');
  const { Weather } = await server.ssrLoadModule('/src/events/weather.ts');
  const { MASK_STRIDE } = await server.ssrLoadModule('/src/surface-masks.ts');
  const close = (x, y, error = 1e-8) => assert.ok(Math.abs(x - y) < error, `${x} != ${y}`);
  const east = new THREE.Vector2(1, 0), south = new THREE.Vector2(0, 1);
  const start = gustAt(20, 40);
  for (let n = 0; n < 180; n++) advanceWind(1 / 60, east, 1, -22);
  close(gustAt(44, 40), start);
  close(BREEZE.uDriveSpeed.value, 22);
  advanceWind(10, south, 2, 0);
  close(gustAt(44, 200), start);
  for (let k = 0; k < 1000; k++) {
    const value = gustAt(k * 193, -k * 151);
    assert.ok(value >= 0.25 && value <= 1.15);
  }
  // The same texel stays under the eye even if the wind turns by 90 degrees far from home.
  const x = 37381, z = -64103, period = [225.28, 30.72], along = driftSand(0, x, z, south, 0, east, 17, period);
  const integer = n => close(n, Math.round(n));
  integer((z - along - (x - 17)) / period[0]);
  integer((-x - BREEZE.uCreepSlip.value - z) / period[1]);
  const streak = new THREE.Vector4();
  meteor(27.5, streak);
  close(streak.w, 1);
  close(Math.hypot(streak.x, streak.y, streak.z), 1);
  meteor(30, streak);
  close(streak.w, 0);

  const size = SIDE * SIDE, k = 13 * SIDE + 15;
  const test = {
    level: 0, i: -1, j: -1, least: 0, most: 5, heights: new Float32Array(size * 2),
    surface: new Uint8ClampedArray(size * 4), routes: new Float32Array(size * 4), masks: new Uint8Array(size * MASK_STRIDE),
  };
  test.heights[k * 2] = 5;
  test.masks[k * MASK_STRIDE] = 215;
  assert.equal(bestLip(test, -2, -2), k);
  assert.equal(bestLip(test, -1, -1), -1);
  for (const [array, offset, value] of [[test.surface, 0, 255], [test.surface, 1, 255], [test.routes, 0, 1], [test.routes, 3, -1]]) {
    array[4 * k + offset] = value;
    assert.equal(bestLip(test, -2, -2), -1);
    array[4 * k + offset] = 0;
  }

  const generator = new World(177, 5), survey = new Survey(generator);
  const scene = new THREE.Scene(), weather = new Weather(), eye = new THREE.Vector3();
  const sheets = new Map(), width = LEVELS[1].cell * CELLS;
  const terrain = { generator, probe: Terrain.prototype.probe, under: (x, z) => sheets.get(`${Math.floor(x / width)},${Math.floor(z / width)}`) };
  const plumes = new Plumes(scene, terrain), mesh = scene.getObjectByName('Panaches');
  const sources = mesh.geometry.getAttribute('source'), timing = mesh.geometry.getAttribute('timing');
  const tally = () => {
    for (let n = 0; n < 13; n++) plumes.update(eye, weather);
    const counts = [0, 0, 0];
    for (let k = 0; k < 169; k++) if (sources.getW(k)) counts[timing.getX(k)]++;
    assert.ok(sources.data.array.every(Number.isFinite));
    return counts;
  };
  let crests = 0;
  for (const [place, x, z] of [['Namib', 105, 1659], ['Sahara', -9916, 1920]]) {
    eye.set(x, 0, z);
    sheets.clear();
    const left = Math.round(x / width), top = Math.round(z / width);
    for (let i = left - 1; i <= left; i++) for (let j = top - 1; j <= top; j++) sheets.set(`${i},${j}`, survey.sheet(1, i, j));
    const counts = tally(), version = sources.data.version;
    assert.deepEqual(tally(), counts);
    assert.equal(sources.data.version, version, 'stationary field re-uploaded');
    console.log(`${place} — ${counts[0]} crest sources, ${counts[1]} mist banks, ${counts[2]} whirl sites`);
    crests += counts[0];
  }
  assert.ok(crests > 0);
  assert.ok(mesh.geometry.instanceCount >= 169 && mesh.geometry.instanceCount <= 193);
  // Flat Outback, then the same place stripped of vegetation. Leaves share a column's exact origin and clock.
  const flat = { ...test, most: 0, biomes: new Uint8Array(), climate: 2 };
  terrain.generator = { gen: 5, seed: 177 };
  terrain.probe = (_x, _z, out) => {
    Object.assign(out, { sheet: flat, height: 2, steep: 0, salt: 0, rock: 0, blight: 0, route: 0, from: 6, to: 18 });
    return true;
  };
  eye.set(0, 3, 0);
  assert.ok(tally()[2] > 0);
  const strips = mesh.geometry.instanceCount;
  assert.ok(strips > 169 && strips <= 193 && scene.children.length === 1);
  for (let k = 169; k < strips; k++) {
    assert.ok(timing.getX(k) >= 3);
    let found = false;
    for (let i = 0; i < 169; i++) if (timing.getX(i) === 2 && timing.getY(i) === timing.getY(k) &&
      sources.getX(i) === sources.getX(k) && sources.getZ(i) === sources.getZ(k)) found = true;
    assert.ok(found);
  }
  const spin = mesh.material.uniforms.uWhirl;
  assert.ok(spin.value > 0);
  const version = sources.data.version;
  for (const key of ['rain', 'wet', 'storm']) {
    weather[key] = 0.6;
    plumes.update(eye, weather);
    assert.equal(spin.value, 0);
    weather[key] = 0;
  }
  advanceWind(0, east, 0, 0);
  plumes.update(eye, weather);
  assert.equal(spin.value, 0);
  assert.equal(sources.data.version, version, 'weather rewrote the dry debris');
  flat.climate = 3;
  terrain.generator = { gen: 5, seed: 177 };
  assert.equal(tally()[2], 0);
  assert.equal(mesh.geometry.instanceCount, 169);
  terrain.generator = { gen: 4 };
  plumes.update(eye, weather);
  assert.equal(mesh.visible, false);
  terrain.generator = generator;
  render.plumes = render.mist = false;
  plumes.update(eye, weather);
  assert.equal(mesh.visible, false);
  mesh.geometry.dispose();
  mesh.material.dispose();
  console.log('Wind, sand advection, meteor, crest exclusions and rolling window passed.');
} finally {
  await server.close();
}
