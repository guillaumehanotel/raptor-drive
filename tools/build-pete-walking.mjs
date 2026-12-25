// Builds public/models/pete-walking.glb, Prickly Pete on his feet, from the same source as build-pete.mjs
// (Prickly Pete by firaira, CC BY 4.0).
//
//   node tools/build-pete-walking.mjs [assets/sketchfab/prickly-pete-0bee55.glb]
//
// The source has no skeleton: Pete is frozen, leaning, legs apart, a gun in his right hand. Each of his own
// pieces is straightened into a neutral pose and tied to a skeleton of 25 joints:
//   - cactus, spines, moustache, brows, sombrero and flower: as they are, upright;
//   - trousers and boots: each leg straightened at the knee, the boots turned forward, longer legs (LEG);
//   - left arm and its open glove: laid out sideways, then mirrored for the right side. The gun hand, the
//     gun and the satchel are dropped, like all the scenery. The gun comes back in build-pete-revolver.mjs;
//   - shirt: its right half, whose sleeve points sideways, and its mirror. The seam is under the poncho;
//   - poncho: blown aside in the source, brought back to the middle.
//
// Output frame: metres, Y up, facing +Z, left = +X, origin on the ground between the boots, arms sideways.
// Every joint has the world's axes: src/player/animation.ts turns them without any rest rotation to undo.
// Only the gloves bring their texture: the game takes the others from pete.glb, by name of material.
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { prune, quantize, reorder, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { Matrix3, Matrix4, Quaternion, Vector3 } from 'three';
import { circleCentre, longAxis, mean, parts } from './pete-parts.mjs';

const SOURCE = process.argv[2] ?? 'assets/sketchfab/prickly-pete-0bee55.glb';
const OUTPUT = 'public/models/pete-walking.glb';
const HEIGHT = 0.98; // m, seat to flower once seated: the size of build-pete.mjs
const LEAN = 8 * Math.PI / 180;
const LEG = { thigh: 0.24, shin: 0.168, girth: 1.15, boot: 1.4 }; // m, m, and times the size in the source
const ARM = { upper: 0.15, fore: 0.16, cuff: 0.06, out: 0.175 }; // m; `out`: from the middle to the shoulder

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const source = await io.read(SOURCE);
const found = {};
for (const node of source.getRoot().listNodes()) {
  const world = new Matrix4().fromArray(node.getWorldMatrix());
  for (const prim of node.getMesh()?.listPrimitives() ?? []) found[prim.getMaterial().getName()] = { prim, world, pieces: parts(prim, world) };
}
const [cactus, ...others] = found.Cuerpo_Bigote.pieces;
const slim = ({ points }) => { const { along, across } = longAxis(points); return along > 2.5 * across; };
const stems = others.filter(slim), tufts = others.filter((piece) => !slim(piece));
const [poncho, shirt] = found.Poncho_camisa.pieces;
const [pelvis, ...limbs] = found.Abajo.pieces;
if (stems.length !== 2 || tufts.length !== 4 || limbs.length !== 4) throw new Error('unexpected pieces');

// 1. The frames of build-pete.mjs, without the lean of the driver: upright, facing +Z, shoulders squared.
const { centre, axis: up } = longAxis(cactus.points);
if (up.y < 0) up.negate();
const face = mean(tufts.map((t) => mean(t.points))).sub(centre);
const forward = face.addScaledVector(up, -face.dot(up)).normalize();
const upright = new Matrix4().makeBasis(new Vector3().crossVectors(up, forward), up, forward).transpose()
  .multiply(new Matrix4().makeTranslation(-centre.x, -centre.y, -centre.z));
const moved = (points, matrix) => points.map((p) => p.clone().applyMatrix4(matrix));
const root = (stem) => mean(moved(stem.points, upright).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)).slice(0, 8));
stems.sort((a, b) => root(b).x - root(a).x); // left first
const twist = Math.atan2(root(stems[0]).z - root(stems[1]).z, root(stems[0]).x - root(stems[1]).x);
const collar = Math.max(...moved(poncho.points, upright).map((p) => p.y));
const pivot = circleCentre(moved(cactus.points, upright).filter((p) => Math.abs(p.y - collar) < 0.15));
const untwist = new Matrix4().makeTranslation(pivot.x, 0, pivot.z).multiply(new Matrix4().makeRotationY(twist)).multiply(new Matrix4().makeTranslation(-pivot.x, 0, -pivot.z));
const seat = Math.min(...moved(pelvis.points, upright).map((p) => p.y));
const seated = new Matrix4().makeRotationX(LEAN).multiply(new Matrix4().makeTranslation(0, -seat, 0)).multiply(upright);
const scale = HEIGHT / Math.max(...moved(found.Sombrero.pieces.flatMap((s) => s.points), seated).map((p) => p.y));
const rough = new Matrix4().makeScale(scale, scale, scale).multiply(new Matrix4().makeTranslation(0, -seat, 0));

// 2. How high the legs hold him. The top of each trouser leg, inside the pelvis, is the hip.
const smooth = (x, from, to) => { const t = Math.min(1, Math.max(0, (x - from) / (to - from))); return t * t * (3 - 2 * t); };
const end = (points, axis, sign) => { const sorted = [...points].sort((a, b) => sign * (b.dot(axis) - a.dot(axis))); return mean(sorted.slice(0, 14)); };
const legs = limbs.filter((l) => l.triangles.length < 200).map((leg) => {
  const boot = limbs.filter((l) => l.triangles.length > 200).sort((a, b) => mean(a.points).distanceTo(mean(leg.points)) - mean(b.points).distanceTo(mean(leg.points)))[0];
  return { leg, boot, hip: end(leg.points, new Vector3(0, 1, 0), 1) };
});
const garment = rough.clone().multiply(untwist).multiply(upright);
for (const leg of legs) leg.side = Math.sign(leg.hip.clone().applyMatrix4(garment).x);
if (legs[0].side === legs[1].side) throw new Error('both legs on the same side');
const ANKLE = 0.2; // in the source, where the boot is the narrowest
const hipHeight = LEG.thigh + LEG.shin + ANKLE * scale * LEG.boot;
const hipAbove = mean(legs.map(({ hip }) => hip.clone().applyMatrix4(garment))).y; // above the seat
const lift = new Matrix4().makeTranslation(0, hipHeight - hipAbove, 0);
const frames = { body: lift.clone().multiply(rough).multiply(upright), garments: lift.clone().multiply(garment) };
const hipOut = mean(legs.map(({ hip, side }) => { const p = hip.clone().applyMatrix4(frames.garments); return new Vector3(side * p.x, p.y, p.z); }));

// 3. The skeleton. Joints are listed parents first, in the rest pose, with the world's axes.
const shoulder = mean(stems.map((s) => root(s).applyMatrix4(lift.clone().multiply(rough).multiply(untwist))));
const at = (piece) => mean(moved(piece.points, frames.body));
const browPieces = [...tufts].sort((a, b) => at(b).y - at(a).y).slice(0, 2).sort((a, b) => at(b).x - at(a).x);
const moustachePieces = tufts.filter((t) => !browPieces.includes(t));
const middle = mean(moved(cactus.points, frames.body));
const brim = mean(moved(found.Sombrero.pieces[0].points, frames.body));
const ankle = ANKLE * scale * LEG.boot;
const JOINTS = {
  root: [null, new Vector3()],
  hips: ['root', new Vector3(0, hipHeight, middle.z)],
  spine: ['hips', new Vector3(0, hipHeight + 0.06, middle.z)],
  chest: ['spine', new Vector3(0, shoulder.y - 0.06, middle.z)],
  head: ['chest', new Vector3(0, shoulder.y + 0.14, middle.z)],
  hat: ['head', new Vector3(0, brim.y - 0.02, middle.z)],
  moustache: ['head', mean(moustachePieces.map(at))],
  brow_L: ['head', at(browPieces[0])],
  brow_R: ['head', at(browPieces[1])],
  front: ['chest', new Vector3(0, shoulder.y + 0.03, middle.z + 0.16)],
  front_low: ['front', new Vector3(0, shoulder.y - 0.17, middle.z + 0.22)],
  back: ['chest', new Vector3(0, shoulder.y + 0.03, middle.z - 0.16)],
  back_low: ['back', new Vector3(0, shoulder.y - 0.17, middle.z - 0.2)],
};
for (const [name, s] of [['L', 1], ['R', -1]]) {
  JOINTS[`thigh_${name}`] = ['hips', new Vector3(s * hipOut.x, hipHeight, hipOut.z)];
  JOINTS[`shin_${name}`] = [`thigh_${name}`, new Vector3(s * hipOut.x, LEG.shin + ankle, hipOut.z)];
  JOINTS[`foot_${name}`] = [`shin_${name}`, new Vector3(s * hipOut.x, ankle, hipOut.z)];
  JOINTS[`arm_${name}`] = ['chest', new Vector3(s * ARM.out, shoulder.y, shoulder.z)];
  JOINTS[`forearm_${name}`] = [`arm_${name}`, new Vector3(s * (ARM.out + ARM.upper), shoulder.y, shoulder.z)];
  JOINTS[`hand_${name}`] = [`forearm_${name}`, new Vector3(s * (ARM.out + ARM.upper + ARM.fore), shoulder.y, shoulder.z)];
}
const names = Object.keys(JOINTS), joint = (name) => { const n = names.indexOf(name); if (n < 0) throw new Error(name); return n; };

// 4. Straightening. A limb is a line broken once: each half has its own frame, and they melt into each other at the bend.
/** The middle line of a limb, from its start to its end, and where it bends the most. */
function broken(points, start) {
  const { axis } = longAxis(points);
  if (mean(points).sub(start).dot(axis) < 0) axis.negate();
  const along = points.map((p) => p.dot(axis)), least = Math.min(...along), most = Math.max(...along);
  const slice = (t) => { const x = least + (most - least) * t, near = points.filter((_, i) => Math.abs(along[i] - x) < (most - least) * 0.09); return near.length > 5 ? mean(near) : null; };
  const from = slice(0.06), to = slice(0.94), chord = to.clone().sub(from).normalize();
  let bend = null, far = 0;
  for (let t = 0.25; t < 0.86; t += 0.05) {
    const p = slice(t);
    if (!p) continue;
    const off = p.clone().sub(from).addScaledVector(chord, -p.clone().sub(from).dot(chord)).length();
    if (off > far) { far = off; bend = p; }
  }
  return { from, bend: bend ?? from.clone().lerp(to, 0.5), to };
}
/** Rows: aside, along, ahead. `ahead` is only a hint, made square to the limb. */
const frameOf = (along, ahead) => {
  const y = along.clone().normalize(), z = ahead.clone().addScaledVector(y, -ahead.dot(y)).normalize();
  return new Matrix4().makeBasis(new Vector3().crossVectors(y, z), y, z).transpose();
};

const meshes = {};
/** Adds triangles of a piece: `move` places a point of the source, `hold` gives the joints that carry it. */
function add(mesh, material, { prim, world }, triangles, move, hold, mirrored = false) {
  const m = meshes[mesh] ??= { material, position: [], normal: [], uv: [], joints: [], weights: [] };
  const pos = prim.getAttribute('POSITION'), nor = prim.getAttribute('NORMAL'), uv = prim.getAttribute('TEXCOORD_0'), index = prim.getIndices().getArray();
  const turn = new Matrix3().getNormalMatrix(world), a = [0, 0, 0], b = [0, 0], step = 0.01;
  const place = mirrored ? (p) => { const q = move(p); q.x = -q.x; return q; } : move;
  const made = new Map();
  const vertex = (i) => {
    if (!made.has(i)) {
      const p = new Vector3().fromArray(pos.getElement(i, a)).applyMatrix4(world), q = place(p), n = new Vector3().fromArray(nor.getElement(i, a)).applyMatrix3(turn).normalize();
      // How the straightening turns the surface here.
      const [dx, dy, dz] = [[step, 0, 0], [0, step, 0], [0, 0, step]].map((d) => place(p.clone().add(new Vector3(...d))).sub(q).divideScalar(step));
      const bent = new Matrix3().set(dx.x, dy.x, dz.x, dx.y, dy.y, dz.y, dx.z, dy.z, dz.z);
      n.applyMatrix3(bent.invert().transpose()).normalize();
      const held = hold(p, q).filter(([, w]) => w > 0.01).sort((x, y) => y[1] - x[1]).slice(0, 4), sum = held.reduce((s, [, w]) => s + w, 0);
      while (held.length < 4) held.push([names[0], 0]);
      made.set(i, { q, n, uv: [...uv.getElement(i, b)], joints: held.map(([name, w]) => (w ? joint(name) : 0)), weights: held.map(([, w]) => w / sum) });
    }
    return made.get(i);
  };
  for (const t of triangles) for (const k of mirrored ? [0, 2, 1] : [0, 1, 2]) {
    const v = vertex(index[t + k]);
    m.position.push(...v.q); m.normal.push(...v.n); m.uv.push(...v.uv); m.joints.push(...v.joints); m.weights.push(...v.weights);
  }
}
const swap = (hold) => (p, q) => hold(p, q).map(([name, w]) => [name.replace(/_L$/, '_R'), w]);
const all = (pieces) => pieces.flatMap((p) => p.triangles);
const by = (matrix) => (p) => p.clone().applyMatrix4(matrix);

// The cactus bends like rubber, along three joints.
const trunk = (y) => { const c = smooth(y, JOINTS.spine[1].y + 0.04, JOINTS.chest[1].y + 0.08), h = smooth(y, JOINTS.chest[1].y + 0.12, JOINTS.head[1].y + 0.12); return [['spine', 1 - c], ['chest', c * (1 - h)], ['head', c * h]]; };
add('cactus', 'Cuerpo_Bigote', found.Cuerpo_Bigote, cactus.triangles, by(frames.body), (_, q) => trunk(q.y));
add('cactus', 'Cuerpo_Bigote', found.Cuerpo_Bigote, all(moustachePieces), by(frames.body), () => [['moustache', 1]]);
browPieces.forEach((piece, k) => add('cactus', 'Cuerpo_Bigote', found.Cuerpo_Bigote, piece.triangles, by(frames.body), () => [[k ? 'brow_R' : 'brow_L', 1]]));

// The brim and its band turn on the head; the flower grows on the cactus.
const [hat, ...petals] = found.Sombrero.pieces;
add('hat', 'Sombrero', found.Sombrero, hat.triangles, by(frames.body), () => [['hat', 1]]);
add('hat', 'Sombrero', found.Sombrero, all(petals), by(frames.body), () => [['head', 1]]);

// The left arm, and its mirror.
const [stem] = stems, stemLine = broken(stem.points, root(stem).applyMatrix4(upright.clone().invert()));
if (stemLine.from.distanceTo(root(stem).applyMatrix4(upright.clone().invert())) > stemLine.to.distanceTo(root(stem).applyMatrix4(upright.clone().invert()))) [stemLine.from, stemLine.to] = [stemLine.to, stemLine.from];
const restY = shoulder.y, restZ = shoulder.z;
/** A limb of two halves laid along `down`, its bend at `lengths[0]`. */
function straighten({ from, bend, to }, ahead, lengths, girth, out) {
  const first = bend.clone().sub(from), second = to.clone().sub(bend), one = frameOf(first, ahead), two = frameOf(second, ahead);
  const plane = first.clone().normalize().add(second.clone().normalize()).normalize(), soft = 0.12 * (first.length() + second.length());
  const [a, b] = [lengths[0] / first.length(), lengths[1] / second.length()], d = new Vector3();
  return (p) => {
    const w = smooth(d.subVectors(p, bend).dot(plane), -soft, soft);
    const u = new Vector3().subVectors(p, bend).applyMatrix4(one), v = new Vector3().subVectors(p, bend).applyMatrix4(two);
    u.y *= a; v.y *= b;
    const q = u.multiplyScalar(1).lerp(v, w);
    return out(q.x * girth, lengths[0] + q.y, q.z * girth);
  };
}
const armMove = straighten(stemLine, new Vector3(0, 1, 0), [ARM.upper, ARM.fore], scale * 1.05, (aside, along, ahead) => new Vector3(ARM.out - 0.02 + along * 1.03, restY + ahead, restZ - aside));
// `q` may be on the mirrored side.
const armHold = (_, q) => { const x = Math.abs(q.x) - ARM.out, e = smooth(x, ARM.upper - 0.05, ARM.upper + 0.05), h = smooth(x, ARM.upper + ARM.fore - 0.03, ARM.upper + ARM.fore + 0.03); return [['arm_L', 1 - e], ['forearm_L', e * (1 - h)], ['hand_L', e * h]]; };
for (const mirrored of [false, true]) add('cactus', 'Cuerpo_Bigote', found.Cuerpo_Bigote, stem.triangles, armMove, mirrored ? swap(armHold) : armHold, mirrored);

// Spines keep their shape: each follows the place it grows on. Those of the other arm are the mirror of these.
const nearest = (c, points) => points.reduce((best, q) => Math.min(best, c.distanceToSquared(q)), Infinity);
for (const spine of found.Espinas.pieces) {
  const c = mean(spine.points), own = [cactus, ...stems].map(({ points }) => nearest(c, points)), which = own.indexOf(Math.min(...own));
  if (which === 2) continue;
  if (which === 0) { const q = c.clone().applyMatrix4(frames.body); add('spines', 'Espinas', found.Espinas, spine.triangles, by(frames.body), () => trunk(q.y)); continue; }
  for (const mirrored of [false, true]) { const q = armMove(c); add('spines', 'Espinas', found.Espinas, spine.triangles, armMove, () => (mirrored ? swap(armHold) : armHold)(c, q), mirrored); }
}

// The open glove: fingers away from the arm, palm down, thumb ahead.
const glove = found.Guantes_Bolsa.pieces.filter((p) => p.triangles.length > 500).sort((a, b) => mean(a.points).distanceTo(stemLine.to) - mean(b.points).distanceTo(stemLine.to))[0];
{
  let { axis } = longAxis(glove.points);
  const c = mean(glove.points);
  if (c.clone().sub(stemLine.bend).dot(axis) < 0) axis = axis.clone().negate();
  // Across the fingers, the hand is the widest: that is where the thumb is, on the side of the body.
  const flat = glove.points.map((p) => p.clone().sub(c)).map((d) => d.addScaledVector(axis, -d.dot(axis)));
  const wide = longAxis(flat).axis, inwards = new Vector3(-1, 0, 0).transformDirection(frames.garments.clone().invert());
  if (wide.dot(inwards) < 0) wide.negate();
  const frame = frameOf(axis, wide), least = Math.min(...glove.points.map((p) => p.clone().sub(c).dot(axis)));
  const wrist = ARM.out + ARM.upper + ARM.fore, move = (p) => { const q = p.clone().sub(c).applyMatrix4(frame).multiplyScalar(scale); return new Vector3(wrist - ARM.cuff + q.y - least * scale, restY - q.x, restZ + q.z); };
  const hold = (_, q) => { const h = smooth(Math.abs(q.x), wrist - 0.04, wrist + 0.03); return [['forearm_L', 1 - h], ['hand_L', h]]; };
  const palm = mean(glove.points.map(move));
  if (Math.abs(palm.y - restY) > 0.1) throw new Error('the glove is not on the arm');
  // Two meshes: the right one is hidden while the hand is closed on the gun (build-pete-revolver.mjs).
  for (const mirrored of [false, true]) add(mirrored ? 'glove_R' : 'glove_L', 'Guantes_Bolsa', found.Guantes_Bolsa, glove.triangles, move, mirrored ? swap(hold) : hold, mirrored);
}

// The shirt: its right half and the mirror. What crosses the middle is flattened on it. Thinner than in the source,
// where the other sleeve pushed the poncho aside.
{
  const TUCKED = 0.84;
  const index = found.Poncho_camisa.prim.getIndices().getArray(), pos = found.Poncho_camisa.prim.getAttribute('POSITION'), a = [0, 0, 0];
  const placed = (i) => new Vector3().fromArray(pos.getElement(i, a)).applyMatrix4(found.Poncho_camisa.world).applyMatrix4(frames.garments);
  const half = shirt.triangles.filter((t) => Math.min(...[0, 1, 2].map((k) => placed(index[t + k]).x)) < 0);
  const move = (p) => { const q = p.clone().applyMatrix4(frames.garments); q.x *= q.x > 0 ? 0.02 : 0.97; return new Vector3(-q.x, q.y, middle.z + (q.z - middle.z) * TUCKED); };
  const hold = (_, q) => { const s = smooth(Math.abs(q.x), 0.2, 0.25) * smooth(q.y, restY - 0.1, restY - 0.05); return [...trunk(q.y).map(([n, w]) => [n, w * (1 - s)]), ['arm_L', s]]; };
  for (const mirrored of [false, true]) add('shirt', 'Poncho_camisa', found.Poncho_camisa, half, move, mirrored ? swap(hold) : hold, mirrored);
}

// The poncho hangs from the collar in two panels, each on two joints. The wind of the source is taken out of it.
{
  const points = moved(poncho.points, frames.garments), top = Math.max(...points.map((p) => p.y)), low = Math.min(...points.map((p) => p.y)), mid = JOINTS.chest[1].z;
  const drift = [1, -1].map((side) => {
    let dd = 0, dc = 0;
    for (let k = 1; k <= 8; k++) {
      const y = top - ((top - low) * k) / 9, row = points.filter((p) => Math.sign(p.z - mid) === side && Math.abs(p.y - y) < (top - low) / 14);
      if (row.length < 4) continue;
      const d = (top - y) ** 1.5, c = (Math.min(...row.map((p) => p.x)) + Math.max(...row.map((p) => p.x))) / 2;
      dd += d * d; dc += d * c;
    }
    return dc / dd;
  });
  const move = (p) => { const q = p.clone().applyMatrix4(frames.garments), front = smooth(q.z, mid - 0.08, mid + 0.08); q.x -= (top - q.y) ** 1.5 * (drift[0] * front + drift[1] * (1 - front)); return q; };
  const hold = (_, q) => {
    const u = (top - q.y) / (top - low), hang = smooth(u, 0.12, 0.5), end = smooth(u, 0.45, 0.85), front = smooth(q.z, mid - 0.06, mid + 0.06);
    return [['chest', 1 - hang], ['front', hang * (1 - end) * front], ['front_low', hang * end * front], ['back', hang * (1 - end) * (1 - front)], ['back_low', hang * end * (1 - front)]];
  };
  add('poncho', 'Poncho_camisa', found.Poncho_camisa, poncho.triangles, move, hold);
  console.log('poncho drift', drift.map((d) => d.toFixed(2)), 'hem', low.toFixed(3), 'collar', top.toFixed(3));
}

// Trousers and boots.
add('trousers', 'Abajo', found.Abajo, pelvis.triangles, by(frames.garments), () => [['hips', 1]]);
for (const { leg, boot, side, hip } of legs) {
  const name = side > 0 ? 'L' : 'R', line = broken(leg.points, hip);
  if (line.from.y < line.to.y) [line.from, line.to] = [line.to, line.from];
  // The knee points ahead.
  const chord = line.to.clone().sub(line.from).normalize(), knee = line.bend.clone().sub(line.from), ahead = knee.addScaledVector(chord, -knee.dot(chord));
  const rest = JOINTS[`thigh_${name}`][1], stretch = LEG.thigh / line.bend.distanceTo(line.from);
  const move = straighten(line, ahead, [LEG.thigh, line.to.distanceTo(line.bend) * stretch], scale * LEG.girth, (aside, along, z) => new Vector3(rest.x - aside, rest.y - along, rest.z + z));
  const hold = (_, q) => { const k = smooth(q.y, JOINTS[`shin_${name}`][1].y + 0.045, JOINTS[`shin_${name}`][1].y - 0.045); const h = smooth(q.y, hipHeight - 0.03, hipHeight + 0.02) * 0.5; return [['hips', h], [`thigh_${name}`, (1 - k) * (1 - h)], [`shin_${name}`, k]]; };
  add('trousers', 'Abajo', found.Abajo, leg.triangles, move, hold);

  const base = Math.min(...boot.points.map((p) => p.y)), ring = (y, wide) => mean(boot.points.filter((p) => Math.abs(p.y - base - y) < wide));
  const neck = ring(ANKLE, 0.04), shaft = ring(0.42, 0.1).sub(neck).normalize();
  const toe = boot.points.filter((p) => p.y - base < 0.16).reduce((far, p) => { const d = Math.hypot(p.x - neck.x, p.z - neck.z); return d > far.d ? { d, p } : far; }, { d: 0, p: null }).p;
  const yaw = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -Math.atan2(toe.x - neck.x, toe.z - neck.z)), raise = new Quaternion().setFromUnitVectors(shaft, new Vector3(0, 1, 0));
  const foot = JOINTS[`foot_${name}`][1], size = scale * LEG.boot;
  const step = (p) => {
    const d = p.clone().sub(new Vector3(neck.x, base + ANKLE, neck.z)), w = smooth(p.y - base, ANKLE - 0.02, ANKLE + 0.1);
    d.lerp(d.clone().applyQuaternion(raise), w).applyQuaternion(yaw).multiplyScalar(size);
    return d.add(foot);
  };
  add('trousers', 'Abajo', found.Abajo, boot.triangles, step, (_, q) => { const f = smooth(q.y, foot.y + 0.03, foot.y - 0.015); return [[`shin_${name}`, 1 - f], [`foot_${name}`, f]]; });
}

// 5. The file.
const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene('pete'), nodes = {};
doc.getRoot().setDefaultScene(scene);
for (const [name, [parent, p]] of Object.entries(JOINTS)) {
  const from = parent ? JOINTS[parent][1] : new Vector3();
  nodes[name] = doc.createNode(name).setTranslation(p.clone().sub(from).toArray());
  if (parent) nodes[parent].addChild(nodes[name]); else scene.addChild(nodes[name]);
}
const bind = new Float32Array(names.flatMap((name) => new Matrix4().makeTranslation(JOINTS[name][1].clone().negate()).elements));
const skin = doc.createSkin('pete').setSkeleton(nodes.root).setInverseBindMatrices(doc.createAccessor().setType('MAT4').setArray(bind).setBuffer(buffer));
for (const name of names) skin.addJoint(nodes[name]);
const materials = {};
for (const [name, m] of Object.entries(meshes)) {
  const material = materials[m.material] ??= doc.createMaterial(m.material).setDoubleSided(true).setMetallicFactor(0);
  const given = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  const prim = doc.createPrimitive().setMaterial(material).setAttribute('POSITION', given('VEC3', new Float32Array(m.position))).setAttribute('NORMAL', given('VEC3', new Float32Array(m.normal)))
    .setAttribute('TEXCOORD_0', given('VEC2', new Float32Array(m.uv))).setAttribute('JOINTS_0', given('VEC4', new Uint8Array(m.joints))).setAttribute('WEIGHTS_0', given('VEC4', new Float32Array(m.weights)))
    .setIndices(given('SCALAR', Uint32Array.from({ length: m.position.length / 3 }, (_, i) => i)));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)).setSkin(skin));
}
const leather = found.Guantes_Bolsa.prim.getMaterial();
for (const [kind, texture] of [['BaseColorTexture', leather.getBaseColorTexture()], ['NormalTexture', leather.getNormalTexture()]]) {
  if (texture) materials.Guantes_Bolsa[`set${kind}`](doc.createTexture(kind).setImage(texture.getImage()).setMimeType(texture.getMimeType()));
}
materials.Guantes_Bolsa.setRoughnessFactor(0.85);
const top = Math.max(...meshes.hat.position.filter((_, i) => i % 3 === 1));
scene.setExtras({ height: +top.toFixed(3), hip: +hipHeight.toFixed(4), thigh: LEG.thigh, shin: LEG.shin, ankle: +ankle.toFixed(4), scale: +scale.toFixed(5) });

await doc.transform(
  weld(), prune({ keepLeaves: true, keepAttributes: true }),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 86 }),
  // Positions stay whole: packed, each mesh would need its own copy of the skeleton.
  quantize({ pattern: /^(NORMAL|TEXCOORD|JOINTS|WEIGHTS)(_\d+)?$/ }),
  reorder({ encoder: MeshoptEncoder, target: 'performance' }),
);
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(OUTPUT, doc);
console.log(OUTPUT, 'scale', scale.toFixed(3), JSON.stringify(scene.getExtras()), 'skins', doc.getRoot().listSkins().length);
for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) console.log(' ', mesh.getName(), prim.getIndices().getCount() / 3, 'triangles', prim.getAttribute('POSITION').getCount(), 'points');
for (const name of names) console.log(' ', name.padEnd(11), JOINTS[name][1].toArray().map((x) => x.toFixed(3)).join(' '));
