// Builds public/models/pete.glb, the seated rider, from Prickly Pete by firaira (CC BY 4.0).
//
//   node tools/build-pete.mjs [assets/sketchfab/prickly-pete-0bee55.glb]
//
// The source is a whole scene (rock, bottles, smoke) with Pete standing, leaning and shooting, without a
// skeleton. Only his upper body is kept: cactus, moustache, spines, shirt, poncho, sombrero and the pelvis
// of his trousers, which closes the poncho from below and sits on the seat. His stick arms, gloves, gun,
// satchel and legs are dropped: src/rider.ts draws arms and legs that follow the handlebar and pedals.
//
// Output frame: metres, Y up, facing +Z, left = +X, origin on the seat under the cactus's axis. The cactus
// is straightened from its shooting pose and leant LEAN forward; the garments are also turned about it to
// square his shoulders. The scene's
// extras hold `shoulders` (left then right socket, mirrored), `width` (shirt width at the sockets) and `height`.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { Matrix4, Vector3 } from 'three';

const SOURCE = process.argv[2] ?? 'assets/sketchfab/prickly-pete-0bee55.glb';
const OUTPUT = 'public/models/pete.glb';
const HEIGHT = 0.98; // m from the seat to the top of the flower on the hat
const LEAN = 8 * Math.PI / 180; // forward lean of the cactus once seated
// Abajo is kept for its pelvis only, Boton (the satchel's button) goes with the satchel.
const KEEP = new Set(['Cuerpo_Bigote', 'Espinas', 'Poncho_camisa', 'Sombrero', 'Abajo']);

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(SOURCE);
const root = doc.getRoot();

/**
 * Connected parts of a primitive, vertices at the same place counted as joined (UV seams split them).
 * Each part lists its triangles (offsets in the index array) and its distinct vertices in the world frame.
 */
function parts(prim, world) {
  const pos = prim.getAttribute('POSITION'), idx = prim.getIndices().getArray();
  const n = pos.getCount(), parent = Int32Array.from({ length: n }, (_, i) => i);
  const find = i => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  const seen = new Map(), p = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    pos.getElement(i, p);
    const k = p.map(v => v.toFixed(4)).join();
    if (seen.has(k)) parent[find(i)] = find(seen.get(k)); else seen.set(k, i);
  }
  for (let t = 0; t < idx.length; t += 3) {
    parent[find(idx[t + 1])] = find(idx[t]);
    parent[find(idx[t + 2])] = find(idx[t]);
  }
  const groups = new Map();
  for (let t = 0; t < idx.length; t += 3) {
    const r = find(idx[t]);
    let g = groups.get(r);
    if (!g) groups.set(r, g = { triangles: [], ids: new Set() });
    g.triangles.push(t);
    for (let k = 0; k < 3; k++) g.ids.add(idx[t + k]);
  }
  return [...groups.values()].map(g => ({
    triangles: g.triangles,
    points: [...g.ids].map(i => new Vector3().fromArray(pos.getElement(i, p)).applyMatrix4(world)),
  })).sort((a, b) => b.triangles.length - a.triangles.length);
}

const mean = points => points.reduce((s, p) => s.add(p), new Vector3()).divideScalar(points.length);

/** Longest axis of a point cloud (power iteration on its covariance) and the spread along and across it. */
function longAxis(points) {
  const c = mean(points), m = [0, 0, 0, 0, 0, 0], d = new Vector3();
  for (const p of points) {
    d.subVectors(p, c);
    m[0] += d.x * d.x; m[1] += d.x * d.y; m[2] += d.x * d.z; m[3] += d.y * d.y; m[4] += d.y * d.z; m[5] += d.z * d.z;
  }
  const axis = new Vector3(1, 1, 1).normalize();
  for (let i = 0; i < 100; i++) {
    axis.set(m[0] * axis.x + m[1] * axis.y + m[2] * axis.z, m[1] * axis.x + m[3] * axis.y + m[4] * axis.z, m[2] * axis.x + m[4] * axis.y + m[5] * axis.z).normalize();
  }
  let along = 0, across = 0;
  for (const p of points) {
    d.subVectors(p, c);
    const a = d.dot(axis);
    along = Math.max(along, Math.abs(a));
    across = Math.max(across, d.addScaledVector(axis, -a).length());
  }
  return { centre: c, axis, along, across };
}

/** Centre of the circle that best fits the points seen from above (least squares, x and z only). */
function circleCentre(points) {
  const c = mean(points);
  let uu = 0, uv = 0, vv = 0, bu = 0, bv = 0;
  for (const p of points) {
    const u = p.x - c.x, v = p.z - c.z, r2 = u * u + v * v;
    uu += u * u; uv += u * v; vv += v * v; bu += u * r2 / 2; bv += v * r2 / 2;
  }
  const det = uu * vv - uv * uv;
  return new Vector3(c.x + (bu * vv - bv * uv) / det, c.y, c.z + (bv * uu - bu * uv) / det);
}

const distanceTo = (p, points) => points.reduce((best, q) => Math.min(best, p.distanceToSquared(q)), Infinity);

// 1. Sort the connected parts of each material; `kept` maps a primitive to the triangles that stay.
const kept = new Map();
const found = {};
for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const world = new Matrix4().fromArray(node.getWorldMatrix());
  for (const prim of mesh.listPrimitives()) {
    const name = prim.getMaterial()?.getName();
    if (!KEEP.has(name)) { prim.dispose(); continue; }
    found[name] = { prim, pieces: parts(prim, world) };
  }
}
for (const name of KEEP) if (!found[name]) throw new Error(`material ${name} not found`);

// The body material holds the cactus (biggest part), the moustache (four tufts) and the two stick arms,
// long and thin.
const [body, ...others] = found.Cuerpo_Bigote.pieces;
const arms = [], tufts = [];
for (const piece of others) {
  const { along, across } = longAxis(piece.points);
  (along > 2.5 * across ? arms : tufts).push(piece);
}
if (arms.length !== 2 || tufts.length !== 4) throw new Error(`expected 2 arms and 4 moustache tufts, found ${arms.length} and ${tufts.length}`);
kept.set(found.Cuerpo_Bigote.prim, [body, ...tufts]);

// Spines are tiny separate parts: those that grew on the arms go with the arms.
const armPoints = arms.flatMap(a => a.points);
const spines = found.Espinas.pieces.filter(s => {
  const c = mean(s.points);
  return distanceTo(c, body.points) <= distanceTo(c, armPoints);
});
kept.set(found.Espinas.prim, spines);

// The trousers: pelvis (biggest part), two legs and two boots. Only the pelvis stays.
if (found.Abajo.pieces.length !== 5) throw new Error(`expected 5 trouser parts, found ${found.Abajo.pieces.length}`);
const pelvis = found.Abajo.pieces[0];
kept.set(found.Abajo.prim, [pelvis]);

for (const [prim, pieces] of kept) {
  const idx = prim.getIndices().getArray(), keep = [];
  for (const piece of pieces) for (const t of piece.triangles) keep.push(idx[t], idx[t + 1], idx[t + 2]);
  prim.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(keep)).setBuffer(prim.getIndices().getBuffer()));
}
for (const mesh of root.listMeshes()) if (!mesh.listPrimitives().length) mesh.dispose();

// 2. Pete's own frame. Up is the cactus's long axis (he leans in the source), forward is where the
//    moustache sits around that axis, left = up x forward.
const { centre, axis: up } = longAxis(body.points);
if (up.y < 0) up.negate();
const face = mean(tufts.map(t => mean(t.points))).sub(centre);
const forward = face.addScaledVector(up, -face.dot(up)).normalize();
const left = new Vector3().crossVectors(up, forward);
const tilt = Math.acos(up.y), yaw = Math.atan2(forward.x, forward.z);
// Source world -> upright frame centred on the cactus's axis.
const upright = new Matrix4().makeBasis(left, up, forward).transpose().multiply(new Matrix4().makeTranslation(-centre.x, -centre.y, -centre.z));

// 3. Square his shoulders. He shoots side-on: the shirt, poncho and pelvis are turned about the cactus's
//    axis relative to his face. Each dropped arm leaves its sleeve at its end closest to that axis; the
//    garments are turned back until the line between the two is across. The cactus is round, nothing parts.
const GARMENTS = new Set(['Poncho_camisa', 'Abajo']);
const roots = arms.map(arm => {
  const local = arm.points.map(p => p.clone().applyMatrix4(upright)).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  return mean(local.slice(0, 8));
}).sort((a, b) => b.x - a.x); // left (+X) first
const twist = Math.atan2(roots[0].z - roots[1].z, roots[0].x - roots[1].x);
// The cactus is slightly banana-shaped, so the pivot is the centre of its cross-section at the poncho's
// collar, where the two touch, rather than its mean axis.
const collar = Math.max(...found.Poncho_camisa.pieces[0].points.map(p => p.clone().applyMatrix4(upright).y));
const pivot = circleCentre(body.points.map(p => p.clone().applyMatrix4(upright)).filter(p => Math.abs(p.y - collar) < 0.15));
const untwist = new Matrix4().makeTranslation(pivot.x, 0, pivot.z)
  .multiply(new Matrix4().makeRotationY(twist))
  .multiply(new Matrix4().makeTranslation(-pivot.x, 0, -pivot.z));

// 4. Sit him: the pelvis's underside on the origin, lean forward about the seat, scale to HEIGHT.
const seat = Math.min(...pelvis.points.map(p => p.clone().applyMatrix4(upright).y));
const lean = new Matrix4().makeRotationX(LEAN).multiply(new Matrix4().makeTranslation(0, -seat, 0));
const frames = { body: lean.clone().multiply(upright), garments: lean.clone().multiply(untwist).multiply(upright) };
const posed = name => (GARMENTS.has(name) ? frames.garments : frames.body);
let top = 0;
for (const [name, info] of Object.entries(found)) {
  for (const piece of kept.get(info.prim) ?? info.pieces) for (const p of piece.points) top = Math.max(top, p.clone().applyMatrix4(posed(name)).y);
}
const scale = HEIGHT / top;
for (const frame of Object.values(frames)) frame.premultiply(new Matrix4().makeScale(scale, scale, scale));

// 5. Shoulder sockets: the two arm roots, now level with each other, averaged and mirrored.
const [a, b] = roots.map(r => r.clone().applyMatrix4(untwist).applyMatrix4(lean).multiplyScalar(scale));
const socket = new Vector3((a.x - b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
// Width of the torso (cactus and shirt, sleeves included) in a slab around the sockets.
const torso = [
  ...body.points.map(p => p.clone().applyMatrix4(frames.body)),
  ...found.Poncho_camisa.pieces[1].points.map(p => p.clone().applyMatrix4(frames.garments)),
].filter(p => Math.abs(p.y - socket.y) < 0.03);
const width = Math.max(...torso.map(p => p.x)) - Math.min(...torso.map(p => p.x));
const round = x => +x.toFixed(3);

const scene = root.getDefaultScene();
const groups = { body: doc.createNode('pete').setMatrix(frames.body.toArray()), garments: doc.createNode('pete_garments').setMatrix(frames.garments.toArray()) };
const materialOf = node => {
  let name;
  node.traverse(n => { name ??= n.getMesh()?.listPrimitives()[0]?.getMaterial()?.getName(); });
  return name;
};
for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  if (mesh.listPrimitives().length !== 1) throw new Error('expected one material per mesh');
  // Keep the node's own world matrix under its new parent.
  const world = node.getWorldMatrix();
  node.getParentNode()?.removeChild(node);
  node.setMatrix(world);
  groups[GARMENTS.has(materialOf(node)) ? 'garments' : 'body'].addChild(node);
}
for (const child of scene.listChildren()) scene.removeChild(child);
scene.addChild(groups.body).addChild(groups.garments);
scene.setExtras({
  shoulders: [[round(socket.x), round(socket.y), round(socket.z)], [round(-socket.x), round(socket.y), round(socket.z)]],
  width: round(width),
  height: HEIGHT,
});

await doc.transform(
  prune(), dedup(), weld(),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 88 }),
  meshopt({ encoder: MeshoptEncoder, level: 'high' }),
);
await io.write(OUTPUT, doc);
const deg = a => (a * 180 / Math.PI).toFixed(1);
console.log(OUTPUT, 'tilt', deg(tilt), 'yaw', deg(yaw), 'twist', deg(twist), 'pivot', JSON.stringify([round(pivot.x), round(pivot.z)]), 'scale', scale.toFixed(3),
  'spines', `${spines.length}/${found.Espinas.pieces.length}`,
  'arm roots', JSON.stringify([a, b].map(s => s.toArray().map(round))),
  'extras', JSON.stringify(scene.getExtras()));
