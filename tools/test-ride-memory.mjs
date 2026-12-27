// What a long ride keeps, measured by distance. Run with node tools/test-ride-memory.mjs. No GPU or browser required.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
try {
  const { RideMemory } = await server.ssrLoadModule('/src/ride-memory.ts');
  const ride = (length, geometriesAt, heap) => {
    const memory = new RideMemory(length, true);
    for (let at = 0; at <= length; at += 1.4) memory.note(at, { memory: { geometries: geometriesAt(at), textures: 40 }, programs: Array(90) }, heap ? { memory: { usedJSHeapSize: heap(at), totalJSHeapSize: 3e8 } } : {});
    memory.note(length, { memory: { geometries: geometriesAt(length), textures: 40 }, programs: null }, {});
    return memory.report();
  };
  const steady = ride(50000, (at) => 200 + Math.min(300, at / 5), (at) => 1e8 + 4e7 * ((at / 700) % 1));
  assert.ok(steady.points.length <= 201 && steady.points[0].metres === 0 && steady.points.at(-1).metres === 50000);
  assert.equal(steady.metrics.geometries.delta, 0);
  assert.equal(steady.metrics.textures.peak, 40);
  const leak = ride(50000, (at) => 200 + at / 100);
  assert.ok(leak.metrics.geometries.delta > 400);
  assert.equal(leak.metrics.heapUsedBytes, null, 'a browser that says nothing of its heap');
  assert.equal(ride(1200, () => 10).metrics.geometries.delta, null, 'too short to tell');
  console.log('Ride memory OK');
} finally {
  await server.close();
}
