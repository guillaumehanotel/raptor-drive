// Builds public/models/pete-revolver.glb, the gun of Prickly Pete, from the same source as build-pete.mjs
// (Prickly Pete by firaira, CC BY 4.0).
//
//   node tools/build-pete-walking.mjs && node tools/build-pete-revolver.mjs [assets/sketchfab/prickly-pete-0bee55.glb]
//
// In the source, Pete already holds it: the gun is twelve pieces of the material `Pistola`, and the hand that
// closes on it is one of the pieces of `Guantes_Bolsa`. Both are taken as they are, UVs included:
//   - the gun: one mesh on three joints (frame, cylinder, hammer), so that two parts can move for one draw;
//   - the fist: worn in place of the open right glove while the gun is out;
//   - holster and belt: he has none in the source. Shaped here around his own gun and his own hips, and cut in
//     the stitched leather of his gloves: same texture, same material.
//
// Output frame of the gun, the fist and the holster: metres, muzzle to +Z, up +Y, its left +X, origin in the palm.
// The belt stands in the frame of pete-walking.glb. The leather has no texture here: the game takes it from there.
// Points for the game are empty nodes: grip, muzzle, hammer, cylinder, wrist (its +Z goes on along the forearm).
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { prune, quantize, reorder, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { Matrix3, Matrix4, Quaternion, Vector3 } from 'three';
import { longAxis, mean, parts } from './pete-parts.mjs';

const SOURCE = process.argv[2] ?? 'assets/sketchfab/prickly-pete-0bee55.glb';
const WALKER = 'public/models/pete-walking.glb';
const OUTPUT = 'public/models/pete-revolver.glb';
const CUFF = 0.06; // m of glove before the wrist, as in build-pete-walking.mjs
const LEATHER = { u: [0.035, 0.2], v: [0.02, 0.255] }; // a stitched panel of the gloves

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const source = await io.read(SOURCE), walker = await io.read(WALKER);
const { scale } = walker.getRoot().getDefaultScene().getExtras();
if (!scale) throw new Error('build pete-walking.glb first');
const found = {};
for (const node of source.getRoot().listNodes()) {
  const world = new Matrix4().fromArray(node.getWorldMatrix());
  for (const prim of node.getMesh()?.listPrimitives() ?? []) found[prim.getMaterial().getName()] = { prim, world, pieces: parts(prim, world) };
}

// 1. Which piece is what. Sizes and places are those of this very file: anything else must be looked at first.
const gun = found.Pistola, sizes = gun.pieces.map((p) => p.triangles.length).join();
if (sizes !== '408,372,292,196,196,132,104,52,52,48,40,40') throw new Error(`unexpected gun: ${sizes}`);
const [drum, barrel, , ...rest] = gun.pieces;
const hammer = rest.slice(0, 2).sort((a, b) => mean(b.points).y - mean(a.points).y)[0]; // the other one is the trigger guard
const grips = gun.pieces.filter((p) => p.triangles.length === 52);
const near = mean(grips.flatMap((p) => p.points));
const fist = found.Guantes_Bolsa.pieces.filter((p) => p.triangles.length > 500).sort((a, b) => mean(a.points).distanceTo(near) - mean(b.points).distanceTo(near))[0];

// 2. The frame of the gun: along the barrel, upright, seen from its left.
const ahead = longAxis(barrel.points).axis;
if (ahead.dot(mean(barrel.points).sub(near)) < 0) ahead.negate();
const middle = mean(drum.points), bore = mean(barrel.points);
ahead.copy(bore).sub(middle).normalize().lerp(ahead.normalize(), 0.5).normalize();
// Its own upright: from the grips to the drum, square to the barrel.
const up = middle.clone().sub(near).addScaledVector(ahead, -middle.clone().sub(near).dot(ahead)).normalize();
const left = new Vector3().crossVectors(up, ahead);
const frame = new Matrix4().makeScale(scale, scale, scale).multiply(new Matrix4().makeBasis(left, up, ahead).transpose()).multiply(new Matrix4().makeTranslation(-near.x, -near.y, -near.z));
const placed = (points) => points.map((p) => p.clone().applyMatrix4(frame));

const tube = placed(barrel.points), tip = Math.max(...tube.map((p) => p.z));
const muzzle = mean(tube.filter((p) => p.z > tip - 0.004));
const axle = mean(placed(drum.points));
const spur = placed(hammer.points), crest = Math.max(...spur.map((p) => p.y));
const strike = mean(spur.filter((p) => p.y > crest - 0.012)); // where the palm hits it
const root = Math.min(...spur.map((p) => p.y)), pin = mean(spur.filter((p) => p.y < root + 0.012));
// The cuff opens at one end of the fist: the forearm comes through it.
const hand = placed(fist.points), line = longAxis(hand), c = line.centre;
const arm = line.axis.clone();
if (arm.dot(new Vector3(0, 0, 1)) < 0) arm.negate(); // from the cuff to the fingers
const least = Math.min(...hand.map((p) => p.clone().sub(c).dot(arm)));
const opening = mean(hand.filter((p) => p.clone().sub(c).dot(arm) < least + 0.006));
// From the middle of the opening to the middle of the palm: truer than the longest axis, which the thumb pulls aside.
const palm = mean(hand.filter((p) => p.clone().sub(c).dot(arm) > least + CUFF));
arm.copy(palm).sub(opening).normalize();
const wrist = opening.clone().addScaledVector(arm, CUFF);

// 3. Copies of triangles, placed.
const meshes = {};
const mesh = (name, material) => (meshes[name] ??= { material, position: [], normal: [], uv: [], joints: [], weights: [] });
function take(name, material, { prim, world }, triangles, joint = null) {
  const m = mesh(name, material), all = frame.clone().multiply(world), turn = new Matrix3().getNormalMatrix(all), a = [0, 0, 0], b = [0, 0];
  const pos = prim.getAttribute('POSITION'), nor = prim.getAttribute('NORMAL'), uv = prim.getAttribute('TEXCOORD_0'), index = prim.getIndices().getArray();
  for (const t of triangles) for (const k of [0, 1, 2]) {
    const i = index[t + k];
    m.position.push(...new Vector3().fromArray(pos.getElement(i, a)).applyMatrix4(all));
    m.normal.push(...new Vector3().fromArray(nor.getElement(i, a)).applyMatrix3(turn).normalize());
    m.uv.push(...uv.getElement(i, b));
    if (joint !== null) { m.joints.push(joint, 0, 0, 0); m.weights.push(1, 0, 0, 0); }
  }
}
for (const piece of gun.pieces) take('gun', 'Pistola', gun, piece.triangles, piece === drum ? 1 : piece === hammer ? 2 : 0);
take('fist', 'Guantes_Bolsa', found.Guantes_Bolsa, fist.triangles);

// 4. The holster and the belt: sheets of leather, given as grids of points.
/** `at(u, v)` for u, v in 0..1; `cloth(u, v)` = where that is on the panel, 0..1. */
function sheet(name, across, along, at, cloth = (u, v) => [u, v], turned = false) {
  const m = mesh(name, 'Guantes_Bolsa'), e = 1e-3;
  const point = (i, j) => {
    const u = i / across, v = j / along, p = at(u, v), du = at(u + e, v).sub(at(u - e, v)), dv = at(u, v + e).sub(at(u, v - e));
    const n = du.cross(dv).normalize(), [s, t] = cloth(u, v);
    if (turned) n.negate();
    return { p, n, uv: [LEATHER.u[0] + (LEATHER.u[1] - LEATHER.u[0]) * s, LEATHER.v[0] + (LEATHER.v[1] - LEATHER.v[0]) * t] };
  };
  for (let i = 0; i < across; i++) for (let j = 0; j < along; j++) {
    const [a, b, c, d] = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)];
    for (const q of turned ? [a, c, b, a, d, c] : [a, b, c, a, c, d]) { m.position.push(...q.p); m.normal.push(...q.n); m.uv.push(...q.uv); }
  }
}
const lerp = (a, b, t) => a + (b - a) * t, TURN = 2 * Math.PI;
const smooth = (x, from, to) => { const t = Math.min(1, Math.max(0, (x - from) / (to - from))); return t * t * (3 - 2 * t); };
/** Half width and half height of what is inside, at a place along the barrel. */
const slice = (z, wide = 0.02) => {
  const ring = gun.pieces.filter((p) => p !== hammer).flatMap((p) => placed(p.points)).filter((p) => Math.abs(p.z - z) < wide);
  const y = ring.map((p) => p.y), low = Math.min(...y), high = Math.max(...y);
  return { x: Math.max(...ring.map((p) => Math.abs(p.x - axle.x))), low, high };
};
const drumBack = Math.min(...placed(drum.points).map((p) => p.z)), drumFront = Math.max(...placed(drum.points).map((p) => p.z));
const mouth = lerp(drumBack, drumFront, 0.45), end = tip + 0.022;
const big = slice((mouth + drumFront) / 2), small = slice(tip - 0.03);
const ROOM = 0.005; // m of leather and air
const HOOK = -0.03; // m along the barrel, where the flap passes under the belt
{
  // Rounded, a little pinched under the barrel, closed at the end. The lip opens.
  const section = (t) => {
    const k = smooth(t, 0.04, 0.5), close = Math.sqrt(Math.max(0, 1 - smooth(t, 0.84, 1.0) ** 2)), lip = 0.003 * (1 - smooth(t, 0, 0.1));
    const half = lerp(big.x, small.x, k) + ROOM + lip, low = lerp(big.low, small.low, k) - ROOM - lip, high = lerp(big.high, small.high, k) + ROOM + lip * 0.6;
    const cy = (low + high) / 2;
    return { half: half * (0.25 + 0.75 * close), tall: ((high - low) / 2) * (0.25 + 0.75 * close), cy };
  };
  const round = (x, power) => Math.sign(x) * Math.abs(x) ** power;
  const wall = (inset) => (u, v) => {
    const { half, tall, cy } = section(v), a = u * TURN;
    // The mouth is cut lower on the outer side: the trigger guard and the hand must get in.
    const z = lerp(mouth - 0.012 * Math.cos(a) - 0.024 * Math.sin(a), end, v);
    return new Vector3(axle.x + round(Math.sin(a), 0.82) * (half - inset), cy + round(Math.cos(a), 0.82) * (tall - inset), z);
  };
  const seam = (u, v) => [Math.abs(1 - 2 * ((u + 0.5) % 1)), v]; // the stitches of the panel run down the front edge, twice
  sheet('holster', 18, 9, wall(0), seam);
  sheet('holster', 18, 2, (u, v) => wall(0.005)(u, v * 0.3), seam, true); // what one sees of the inside
  // The toe.
  sheet('holster', 18, 1, (u, v) => wall(0)(u, 1).lerp(new Vector3(axle.x, section(1).cy, end + 0.004), v), (u) => [0.5 + 0.2 * Math.sin(u * TURN), 0.8]);
  // The flap that hangs from the belt, behind the gun: flat against the hip.
  const { half, cy } = section(0.1), inner = axle.x + half + 0.001, top = HOOK, bottom = lerp(mouth, end, 0.42);
  const flap = (depth) => (u, v) => {
    const t = lerp(-1, 1, u), wide = lerp(0.027, 0.036, smooth(v, 0, 0.75)) * (v > 0.8 ? Math.sqrt(1 - ((v - 0.8) / 0.2) ** 2 * 0.7) : 1);
    return new Vector3(inner + depth - 0.006 * t * t, cy + 0.004 + t * wide, lerp(top, bottom, v));
  };
  sheet('holster', 4, 6, flap(0.004), (u, v) => [u, v]);
  sheet('holster', 4, 6, flap(0), (u, v) => [u, v], true);
  // A strap around it.
  sheet('holster', 18, 1, (u, v) => { const p = wall(0)(u, 0.3 + 0.13 * v), q = new Vector3(axle.x, section(0.36).cy, p.z); return p.add(p.clone().sub(q).setZ(0).setLength(0.004)); }, (u, v) => [0.55 + 0.35 * Math.abs(1 - 2 * u), 0.9 + 0.08 * v]);
}
// The belt goes around his hips, lower on the side of the gun.
const HIPS = { high: 0.522, low: 0.472, tall: 0.042 }; // m above the ground
{
  const points = [];
  for (const node of walker.getRoot().listNodes()) {
    if (!['trousers', 'shirt'].includes(node.getName())) continue;
    const pos = node.getMesh().listPrimitives()[0].getAttribute('POSITION'), e = [0, 0, 0];
    for (let i = 0; i < pos.getCount(); i++) points.push(new Vector3().fromArray(pos.getElement(i, e)));
  }
  const line = (a) => lerp(HIPS.high, HIPS.low, 0.5 - 0.5 * Math.sin(a)); // his right side is at -x
  const cz = mean(points.filter((p) => Math.abs(p.y - 0.5) < 0.03)).z;
  // The leather is stretched over the belly: the farthest point around each direction.
  const STEPS = 48, reach = Array.from({ length: STEPS }, (_, k) => {
    const a = (k / STEPS) * TURN, d = new Vector3(Math.sin(a), 0, Math.cos(a));
    return Math.max(...points.filter((p) => Math.abs(p.y - line(a)) < 0.035).map((p) => p.clone().sub(new Vector3(0, p.y, cz)).dot(d)));
  });
  const eased = reach.map((_, k) => { let s = 0, w = 0; for (let j = -3; j <= 3; j++) { const g = Math.exp(-(j * j) / 5); s += g * reach[(k + j + STEPS) % STEPS]; w += g; } return s / w; });
  const radius = (u) => { const x = (((u % 1) + 1) % 1) * STEPS, i = Math.floor(x), f = x - i; return lerp(eased[i % STEPS], eased[(i + 1) % STEPS], f); };
  // `reach` measures planes, not points: the envelope of a round belly is close enough to its outline.
  const band = (u, v) => { const a = u * TURN, r = radius(u) + 0.006; return new Vector3(Math.sin(a) * r, line(a) + (v - 0.5) * HIPS.tall, cz + Math.cos(a) * r); };
  sheet('belt', 28, 1, band, (u, v) => [Math.abs(1 - 2 * ((u * 5) % 1)) * 0.9 + 0.05, 0.86 + 0.14 * v]);
  console.log('belt', eased.filter((_, k) => k % 6 === 0).map((r) => r.toFixed(3)).join(' '), 'cz', cz.toFixed(3));
}

// 5. The file.
const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene('pete-revolver');
doc.getRoot().setDefaultScene(scene);
const revolver = doc.createNode('revolver');
scene.addChild(revolver);
const joints = [['frame', new Vector3()], ['drum', axle], ['cock', pin]].map(([name, p]) => { const node = doc.createNode(name).setTranslation(p.toArray()); revolver.addChild(node); return { node, p }; });
const skin = doc.createSkin('revolver').setSkeleton(revolver).setInverseBindMatrices(doc.createAccessor().setType('MAT4').setArray(new Float32Array(joints.flatMap(({ p }) => new Matrix4().makeTranslation(p.clone().negate()).elements))).setBuffer(buffer));
for (const { node } of joints) skin.addJoint(node);
const materials = {
  Pistola: doc.createMaterial('Pistola').setRoughnessFactor(gun.prim.getMaterial().getRoughnessFactor()).setMetallicFactor(gun.prim.getMaterial().getMetallicFactor()).setDoubleSided(true),
  Guantes_Bolsa: doc.createMaterial('Guantes_Bolsa').setMetallicFactor(0).setRoughnessFactor(0.85).setDoubleSided(true),
};
const steel = gun.prim.getMaterial();
for (const [kind, texture] of [['BaseColorTexture', steel.getBaseColorTexture()], ['NormalTexture', steel.getNormalTexture()], ['MetallicRoughnessTexture', steel.getMetallicRoughnessTexture()]]) {
  if (texture) materials.Pistola[`set${kind}`](doc.createTexture(kind).setImage(texture.getImage()).setMimeType(texture.getMimeType()));
}
for (const [name, m] of Object.entries(meshes)) {
  const given = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  const prim = doc.createPrimitive().setMaterial(materials[m.material]).setAttribute('POSITION', given('VEC3', new Float32Array(m.position))).setAttribute('NORMAL', given('VEC3', new Float32Array(m.normal)))
    .setAttribute('TEXCOORD_0', given('VEC2', new Float32Array(m.uv))).setIndices(given('SCALAR', Uint32Array.from({ length: m.position.length / 3 }, (_, i) => i)));
  const node = doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim));
  if (m.joints.length) { prim.setAttribute('JOINTS_0', given('VEC4', new Uint8Array(m.joints))).setAttribute('WEIGHTS_0', given('VEC4', new Float32Array(m.weights))); node.setSkin(skin); }
  (name === 'gun' || name === 'fist' ? revolver : scene).addChild(node);
}
const points = { grip: new Vector3(), muzzle, hammer: strike, cylinder: axle, wrist };
for (const [name, p] of Object.entries(points)) {
  const node = doc.createNode(`at_${name}`).setTranslation(p.toArray());
  if (name === 'wrist') node.setRotation(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), arm).toArray());
  revolver.addChild(node);
}
await doc.transform(
  weld(), prune({ keepLeaves: true, keepAttributes: true }),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 86 }),
  quantize({ pattern: /^(NORMAL|TEXCOORD|JOINTS|WEIGHTS)(_\d+)?$/ }), // positions stay whole: packed, the skin would need its own frame
  reorder({ encoder: MeshoptEncoder, target: 'performance' }),
);
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(OUTPUT, doc);
console.log(OUTPUT, 'scale', scale);
for (const m of doc.getRoot().listMeshes()) for (const prim of m.listPrimitives()) console.log(' ', m.getName(), prim.getIndices().getCount() / 3, 'triangles', prim.getAttribute('POSITION').getCount(), 'points');
for (const [name, p] of Object.entries(points)) console.log(' ', name.padEnd(9), p.toArray().map((x) => x.toFixed(3)).join(' '));
console.log('  forearm', arm.toArray().map((x) => x.toFixed(3)).join(' '), 'pin', pin.toArray().map((x) => x.toFixed(3)).join(' '), 'mouth', mouth.toFixed(3), 'end', end.toFixed(3));
