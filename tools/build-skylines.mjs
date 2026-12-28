// The finished towns of the canton as one sees them from kilometres away: public/models/canton/<name>.bin, one light mesh each.
// To be run again when a town changes. BASE is optional (see lab-shots.mjs):
//   ONLY=corolle node tools/lab-shots.mjs bench-results/skylines tools/build-skylines.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import { MeshoptSimplifier } from 'meshoptimizer';
import { createServer } from 'vite';

/** `error`: m, how far a face may move: under a pixel from where the real town takes over. `paint`: m that a change of colour from black to white is worth, for a place of painted planks. */
const TOWNS = { corolle: { error: 1.4 }, balcons: { error: 1.2 }, 'port-a-sec': { error: 0.5, paint: 0.5 }, garage: { error: 0.22 } };
const KEYS = [['position', 3], ['normal', 3], ['tint', 4], ['traits', 4], ['cavity', 1]], OUT = 'public/models/canton';

/** In the page: every solid of the town in its lightest model, and where each copy stands. */
const gather = async (id) => {
  const { stage, canton, PLACES } = window.__lab, place = PLACES.find((p) => p.id === id);
  stage.renderer.setAnimationLoop(null); stage.orbit.update = () => {};
  stage.focus.set(place.x, stage.ground.heightAt?.(place.x, place.z) ?? 0, place.z + 20); stage.camera.position.set(place.x, 400, place.z + 20); stage.camera.updateMatrixWorld();
  await canton.settle();
  const one = canton.sites.standing.get(id), { town } = one.near, back = town.group.matrixWorld.clone().makeRotationY(one.site.heading).setPosition(one.site.at).invert(), list = [], known = new Map();
  const b64 = (a) => { const bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let k = 0; k < bytes.length; k += 32768) s += String.fromCharCode(...bytes.subarray(k, k + 32768)); return btoa(s); };
  const put = (geometry, matrix, many = false) => {
    if (geometry.attributes.root || !geometry.attributes.traits) return;
    let k = known.get(geometry);
    if (k === undefined) { known.set(geometry, (k = list.length)); list.push({ many, at: [], index: b64(Uint32Array.from(geometry.index.array)), ...Object.fromEntries(['position', 'normal', 'tint', 'traits', 'cavity'].map((name) => [name, b64(geometry.attributes[name].array)])) }); }
    list[k].at.push(Array.from(matrix));
  };
  town.group.updateMatrixWorld(true);
  // What is only drawn from close, the people, and what comes by the hundred (below) are left out.
  const skip = new Set([town.crowd.group, town.throng.group, ...town.parts.flatMap(({ slices }) => [...slices.values()].flatMap(({ near }) => near))]);
  (function walk(o) { if (skip.has(o)) return; if (o.isMesh && !o.isInstancedMesh) put(o.geometry, back.clone().multiply(o.matrixWorld).elements); if (o.userData.plain) { const flat = o.userData.plain(); o.add(flat); o.updateMatrixWorld(true); walk(flat); return; } for (const child of o.children) walk(child); })(town.group);
  // (Hedges and bushes are lost at that distance: whatever stands lower than a door is.)
  const low = ({ geometry }) => { if (!geometry.boundingBox) geometry.computeBoundingBox(); return geometry.boundingBox.max.y < 2.4; };
  for (const { places, levels } of town.throng.kinds) for (const mesh of levels.at(-1)) if (!low(mesh)) for (let k = 0; k < places.length; k += 16) put(mesh.geometry, places.subarray(k, k + 16), true);
  return list;
};
const TYPE = { position: Float32Array, normal: Int8Array, tint: Uint8Array, traits: Uint8Array, cavity: Uint8Array, index: Uint32Array };
const read = (text, Type) => { const bytes = Buffer.from(text, 'base64'); return new Type(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)); };

export default async ({ open, page }) => {
  await MeshoptSimplifier.ready;
  const server = await createServer({ logLevel: 'error', configFile: false, cacheDir: `/tmp/raptor-skylines-${process.pid}`, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom' });
  const { pack } = await server.ssrLoadModule('/src/architecture/clay/pack.ts');
  await mkdir(OUT, { recursive: true });
  for (const [id, { error, paint = 0 }] of Object.entries(TOWNS)) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(id)) continue;
    await open('canton-lab&bare&mode=orbit', 300);
    const list = await page.evaluate(gather, id), to = { position: [], normal: [], tint: [], traits: [], cavity: [], index: [], marks: [0], root: [] };
    let before = 0, panes = 0;
    for (const raw of list) {
      const one = Object.fromEntries(Object.entries(TYPE).map(([key, Type]) => [key, read(raw[key], Type)])), scale = Math.hypot(raw.at[0][0], raw.at[0][1], raw.at[0][2]);
      // Points that are at the same spot are one: pieces that only touch hold together.
      const most = (raw.many ? error : error * 0.4) / scale, how = ['Prune', 'Permissive', 'ErrorAbsolute'], tints = one.position.length / 3;
      const [index] = paint ? MeshoptSimplifier.simplifyWithAttributes(one.index, one.position, 3, Float32Array.from({ length: tints * 3 }, (_, k) => one.tint[Math.floor(k / 3) * 4 + (k % 3)] / 255), 3, [paint, paint, paint], null, 0, most, how) : MeshoptSimplifier.simplify(one.index, one.position, 3, 0, most, how);
      const lit = [];
      for (let k = 0; k < one.index.length; k += 3) { const v = one.index[k]; if (one.traits[v * 4 + 1] > 12 && [3, 6].includes(Math.round((one.traits[v * 4] / 255) * 16))) lit.push(v, one.index[k + 1], one.index[k + 2]); }
      const faces = lit.length / 3 <= 24 ? [...index, ...lit] : [...index], names = new Map();
      if (lit.length / 3 <= 24) panes += (lit.length / 3) * raw.at.length;
      before += (one.index.length / 3) * raw.at.length;
      for (const v of faces) if (!names.has(v)) names.set(v, names.size);
      for (const m of raw.at) {
        const first = to.position.length / 3, s = Math.hypot(m[0], m[1], m[2]);
        for (const v of names.keys()) {
          const [x, y, z] = one.position.subarray(v * 3, v * 3 + 3), [a, b, c] = one.normal.subarray(v * 3, v * 3 + 3);
          to.position.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]);
          to.normal.push(...[0, 1, 2].map((r) => (m[r] * a + m[4 + r] * b + m[8 + r] * c) / s / 127));
          for (const [key, n] of KEYS.slice(2)) for (let k = 0; k < n; k++) to[key].push(one[key][v * n + k] / 255);
        }
        for (const v of faces) to.index.push(first + names.get(v));
      }
    }
    const none = { position: [], normal: [], tint: [], traits: [], cavity: [], index: [], marks: [], root: [], count: 0 };
    const bytes = await pack({ solid: { ...to, count: to.position.length / 3 }, plants: none, hull: { position: [], index: [] }, lamps: [] }, 0.02);
    await writeFile(`${OUT}/${id}.bin`, bytes);
    console.log(`${id}: ${list.length} models, ${before} -> ${to.index.length / 3} triangles (${panes} lit), ${(bytes.length / 1024) | 0} Kio`);
  }
  await server.close();
};
