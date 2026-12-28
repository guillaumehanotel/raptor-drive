// The sculpted volumes (src/architecture/clay): closed surfaces, on the shape, light, quick, and the same once packed.
// Run with node tools/check-clay.mjs. No GPU or browser required.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
/** Edges that do not have a face on each side, once the points at the same place are one. */
function open({ position, index }) {
  const names = new Map(), name = (v) => { const key = `${position[v * 3]},${position[v * 3 + 1]},${position[v * 3 + 2]}`; if (!names.has(key)) names.set(key, names.size); return names.get(key); }, sides = new Map();
  for (let k = 0; k < index.length; k += 3) for (let e = 0; e < 3; e++) { const a = name(index[k + e]), b = name(index[k + ((e + 1) % 3)]), key = a < b ? `${a},${b}` : `${b},${a}`; sides.set(key, (sides.get(key) ?? 0) + (a < b ? 1 : -1)); }
  return [...sides.values()].filter((n) => n !== 0).length;
}
function volume({ position: p, index }) {
  let sum = 0;
  for (let k = 0; k < index.length; k += 3) { const [a, b, c] = [index[k] * 3, index[k + 1] * 3, index[k + 2] * 3]; sum += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) + p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]); }
  return sum / 6;
}
try {
  const load = (path) => server.ssrLoadModule(path), clay = await load('/src/architecture/clay/index.ts'), masonry = await load('/src/architecture/clay/masonry.ts'), { Builder } = await load('/src/architecture/mesh.ts');
  const { box, ellipsoid, archway, rect, fuse, carve, prism, capsule, cylinder, Path, skin, hull, pack, unpack } = clay;

  // Known volumes.
  for (const [name, shape, wanted] of [['box', box(2, 1, 3, 0.05), 5.98], ['ball', ellipsoid(1, 1, 1), 4.19], ['cylinder', cylinder(0.5, 2, 0.02), 1.57], ['two', fuse(0, box(1, 1, 1), box(1, 1, 1).at(0.5, 0, 0)), 1.5], ['turned', box(1, 1, 1).at(3, 2, 1, 0.7, 0.3, 0.2), 1], ['hole', carve(0, box(2, 2, 1), prism(archway(1, 1.5, 0, 0.2), -1, 1)), 4 - 1 - 0.393]]) {
    const [one] = skin(shape, { cell: 0.05, error: 0.002 });
    assert.equal(open(one), 0, `${name}: closed`);
    assert.ok(Math.abs(volume(one) / wanted - 1) < 0.03, `${name}: ${volume(one).toFixed(3)} m3 instead of ${wanted}`);
    for (let k = 0; k < one.position.length; k += 3) assert.ok(Math.abs(shape.d(one.position[k], one.position[k + 1], one.position[k + 2])) < 0.02, `${name}: a point off the surface`);
  }
  // Bent along a ring, a stone stays the length it had.
  const ring = new Path(Array.from({ length: 65 }, (_, k) => [Math.cos((k / 64) * 6.2832) * 2, 0, Math.sin((k / 64) * 6.2832) * 2]));
  for (const s of [1, 6, 11]) { const [one] = skin(box(0.8, 0.2, 0.3, 0.03).at(s, 0, 0).bend(ring), { cell: 0.04, error: 0.002 }); assert.equal(open(one), 0); assert.ok(Math.abs(volume(one) - 0.048) < 0.003, `a stone of the ring: ${volume(one)}`); }

  // A focused shape says the same as the whole, inside its ball.
  const plan = {
    look: { color: 0xffffff }, trim: { color: 1 }, chips: 5, foot: { h: 0.7, look: { color: 0xff0000 }, out: 0.03 }, reveal: { color: 0xffff00 }, scars: [{ at: [0.5, 3.2, 0], size: 0.8 }],
    bodies: [{ w: 9, h: 6, d: 7, at: [0, 0, -3.5], parapet: [0.7, 0.4] }],
    holes: [{ flat: archway(2.7, 2.9), at: [-2, 0, 0], deep: 1.4, flare: 0.1 }, { flat: archway(1.15, 2.25), at: [1.6, 0.02, 0], deep: 0.5, frame: [0.2, 0.06] }, ...[-3, -0.4, 2.4, 3.6].map((x) => ({ flat: rect(0.95, 1.2, 0, 0.6, 0.06), at: [x, 3.6, 0], deep: 0.36, frame: [0.13, 0.05] }))],
  }, house = masonry.adobeShape(plan, 3).shape;
  for (let k = 0; k < 3000; k++) {
    const c = [Math.random() * 10 - 5, Math.random() * 7, Math.random() * 8 - 7.5], r = 0.2 + Math.random(), near = house.focus(...c, r), p = c.map((v) => v + ((Math.random() * 2 - 1) * r) / 1.8), a = house.d(...p), b = near.d(...p);
    assert.ok(Math.sign(a) === Math.sign(b) || Math.abs(a - b) < 1e-9, `focus changes the shape at ${p}: ${a} and ${b}`);
    if (Math.abs(a) < 0.05) assert.ok(Math.abs(a - b) < 1e-6, `focus moves the surface at ${p}: ${a} and ${b}`);
  }

  // The house of the order: 9 x 7 x 6 m, an arch, a door, four windows, a parapet.
  let best = Infinity, told = {}, list;
  for (let k = 0; k < 4; k++) { const start = performance.now(); list = skin(house, { cell: 0.08, told, coarser: [0.03, 0.09], among: masonry.ground() }); best = Math.min(best, performance.now() - start); }
  const faces = list.map((one) => one.index.length / 3);
  console.log(`maison : ${Math.round(best)} ms, ${told.dense} triangles bruts, puis ${faces.join(' / ')}`);
  list.forEach((one, k) => assert.equal(open(one), 0, `level ${k} is closed`));
  assert.ok(faces[0] >= 5000 && faces[0] <= 15000, `near: ${faces[0]} triangles`);
  assert.ok(faces[1] < faces[0] / 3 && faces[2] < faces[1] / 2, 'the coarser ones are lighter');
  if (best > 700) console.warn('  plus de 700 ms : machine chargée ou régression');
  const rough = hull(list[0], 0.06);
  assert.ok(rough.index.length / 3 < 2500, `hull: ${rough.index.length / 3} triangles`);

  // Every piece draws, near and far, without a point astray, and its faces look the way its normals do.
  const pieces = {
    stone: (b) => masonry.stone(b, 0.6, 0.3, 0.3), course: (b) => masonry.course(b, 3, 0.3, 0.3), plinth: (b) => masonry.plinth(b, 3), coping: (b) => masonry.coping(b, 3), voussoirs: (b) => masonry.voussoirs(b, 2, 1.5, { jambs: 1.5, key: { color: 1 } }),
    wall: (b) => masonry.wall(b, 5, 3, 0.55, { color: 1 }, [{ flat: archway(1.4, 2.2), frame: [0.15, 0.05] }]), claustra: (b) => masonry.piercedWall(b, 5, 2.9, 0.42, { color: 1 }, { w: 2.6, h: 1.6, y: 0.8 }), stairs: (b) => masonry.stairs(b, 8, 1.5, { wall: 2 }),
    bridge: (b) => masonry.bridge(b, 8, 2.6, { turn: 0.5 }), kerb: (b) => masonry.kerb(b, ring), flags: (b) => masonry.flags(b, 6, 6), fountain: (b) => masonry.fountain(b), chimney: (b) => masonry.chimney(b), flue: (b) => masonry.flue(b), vigas: (b) => masonry.vigas(b, 5, 5), rubble: (b) => masonry.rubble(b), boulder: (b) => masonry.boulder(b, 1.2), cliff: (b) => masonry.cliff(b, 16, 9),
    soft: (b) => b.box(1, 0.4, 0.5, { color: 1, soft: true, bevel: 0.05, loose: 0.01 }),
  };
  for (const [name, draw] of Object.entries(pieces)) {
    const start = performance.now(), b = new Builder(false, 0.1), far = new Builder(true, 0.1);
    draw(b.reseed(1));
    const spent = performance.now() - start;
    draw(far.reseed(1));
    assert.equal(b.random(), far.random(), `${name}: near and far throw the same dice, or what comes next changes shape with distance`);
    const { solid } = b, n = solid.index.length / 3;
    assert.ok(n > 40 && solid.position.every(Number.isFinite) && solid.normal.every(Number.isFinite), `${name}: drawn`);
    assert.ok(far.solid.index.length < solid.index.length * 0.6, `${name}: far is lighter`);
    let wrong = 0;
    for (let k = 0; k < solid.index.length; k += 3) {
      const [i, j, l] = [solid.index[k] * 3, solid.index[k + 1] * 3, solid.index[k + 2] * 3], p = solid.position, u = [0, 1, 2].map((c) => p[j + c] - p[i + c]), v = [0, 1, 2].map((c) => p[l + c] - p[i + c]), f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (Math.hypot(...f) > 1e-5 && [i, j, l].every((o) => f[0] * solid.normal[o] + f[1] * solid.normal[o + 1] + f[2] * solid.normal[o + 2] < 0)) wrong++;
    }
    assert.ok(wrong <= n * 0.004, `${name}: ${wrong} faces inside out of ${n}`);
    console.log(`${name.padEnd(10)} ${String(n).padStart(6)} triangles, ${String(far.solid.index.length / 3).padStart(5)} de loin, ${String(solid.marks.length).padStart(3)} pièces, ${Math.round(spent)} ms`);
  }

  // What a far model leaves out does not move what follows.
  const after = [false, true].map((far) => { const b = new Builder(far).reseed(4); b.apart(() => { if (!far) b.random(); b.random(); }); return b.random(); });
  assert.equal(after[0], after[1]);

  // Drawn once, copied twice.
  const street = new Builder(); let drawn = 0;
  for (const x of [0, 4]) street.at([x, 0, 0], 0, () => street.stamp('bouteille', (b) => { drawn++; masonry.stone(b, 0.5, 0.5, 0.5); }));
  assert.equal(drawn, 1); assert.equal(street.solid.marks.length, 2); assert.ok(Math.abs(street.solid.position[(street.solid.count / 2) * 3] - street.solid.position[0] - 4) < 1e-6);

  // There and back.
  const b = new Builder(false, 0.1);
  masonry.adobe(b, plan); masonry.flags(b, 4, 4); b.blade([0, 0, 0], 1, 1, 0.5, 0.1, 0.4, 1, 2); b.lamp([1, 2, 3], 5, 0.7);
  const bytes = await pack(b), begun = performance.now(), back = unpack(bytes), spent = performance.now() - begun;
  assert.equal(back.solid.count, b.solid.count);
  assert.deepEqual([...back.solid.marks], b.solid.marks);
  assert.ok(back.solid.position.every((v, k) => Math.abs(v - b.solid.position[k]) < 3e-4), 'positions within half a step');
  assert.ok(back.solid.tint.every((v, k) => Math.abs(v / 255 - Math.min(1, b.solid.tint[k])) < 0.003), 'the paint is the same');
  const turnedAlike = [...Array(back.solid.index.length / 3).keys()].every((k) => { const own = b.solid.index.slice(k * 3, k * 3 + 3), read = [...back.solid.index.subarray(k * 3, k * 3 + 3)]; return [0, 1, 2].some((r) => own.every((v, c) => read[(c + r) % 3] === v)); });
  assert.ok(turnedAlike, 'the same faces, in the same order');
  assert.equal(back.plants.count, b.plants.count);
  assert.equal(back.lamps[0].reach, 5);
  const again = new Builder();
  again.at([10, 0, 0], 0, () => again.paste(back));
  assert.ok(Math.abs(again.solid.position[0] - b.solid.position[0] - 10) < 1e-3, 'pasted where it is told');
  console.log(`paquet : ${b.solid.count} points et ${b.solid.index.length / 3} triangles en ${Math.round(bytes.length / 1024)} Ko, relus en ${spent.toFixed(1)} ms`);
} finally { await server.close(); }
