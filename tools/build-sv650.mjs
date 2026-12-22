// The 2020 Suzuki SV650 by johnnokomis, CC BY 4.0 (assets/sketchfab/CREDITS.md).
// A scan of a real motorcycle on its stand: one single skin of a million triangles, leaning, handlebar turned.
// It is stood up, then cut by place: wheels, steering, and a stand that is folded away.
//
//   node tools/build-sv650.mjs && node tools/pack-cars.mjs
import { Document, NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, join } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { Matrix4, Quaternion, Vector3 } from 'three';

await MeshoptSimplifier.ready;
const V = (x, y, z) => new Vector3(x, y, z);
// Hubs and axles (toward the left), measured on the crowns of the tyres, away from the flat they have on the ground.
// The source is in metres.
const REAR = { hub: V(-1.1345, -0.3017, 0.7242), axle: V(0.0716, -0.1944, -0.9783).normalize(), radius: 0.3147 };
const FRONT = { hub: V(0.3224, -0.3156, 0.7827), axle: V(-0.2651, -0.3287, -0.9065).normalize(), radius: 0.3009 };
const LEFT = V(0.0463, -0.1793, -0.9821).normalize(); // of the body, between the rear axle and the symmetry of tank and seat
const RAKE = 24.5 * Math.PI / 180;
const HEAD = V(0, 0, 0); // on the steering axis, set below
const TRAIL = 0.035; // m, from the steering axis to the front hub
const TRIANGLES = 350000;
const X = V(1, 0, 0);

// Game axes: left = +X, up = +Y, front = +Z, the ground under the middle.
const ahead = FRONT.hub.clone().sub(REAR.hub);
const forward = ahead.clone().addScaledVector(LEFT, -ahead.dot(LEFT)).normalize();
const up = forward.clone().cross(LEFT);
const wheelbase = ahead.dot(forward);
const base = new Matrix4().makeRotationX(Math.asin((REAR.radius - FRONT.radius) / wheelbase))
  .multiply(new Matrix4().makeBasis(LEFT, up, forward).transpose()).multiply(new Matrix4().makeTranslation(...REAR.hub.clone().negate()));
base.premultiply(new Matrix4().makeTranslation(0, REAR.radius, -wheelbase / 2));
const rear = REAR.hub.clone().applyMatrix4(base), front = FRONT.hub.clone().applyMatrix4(base);
const axis = V(0, Math.cos(RAKE), -Math.sin(RAKE));
HEAD.copy(front).setX(0).add(V(0, -Math.sin(RAKE), -Math.cos(RAKE)).multiplyScalar(TRAIL));
const frontAxle = FRONT.axle.clone().transformDirection(base), rearAxle = REAR.axle.clone().transformDirection(base);
// The turn that brings the front axle across the road again.
const flat = (v) => v.clone().addScaledVector(axis, -v.dot(axis)).normalize();
const STEERED = Math.atan2(flat(frontAxle).cross(flat(X)).dot(axis), flat(frontAxle).dot(flat(X)));
/** Turns the steering straight again. */
const straighten = new Matrix4().makeTranslation(...HEAD).multiply(new Matrix4().makeRotationAxis(axis, STEERED)).multiply(new Matrix4().makeTranslation(...HEAD.clone().negate()));
console.log('steered', STEERED, 'rear', rear.toArray(), 'front', front.toArray(), 'front axle once straight', frontAxle.clone().transformDirection(straighten).toArray());

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const source = await io.read('assets/sketchfab/2020-suzuki-sv650-motorcycle-f087d9.glb');
const positions = [], uvs = [], index = [];
for (const node of source.getRoot().listNodes()) for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
  const world = base.clone().multiply(new Matrix4().fromArray(node.getWorldMatrix())), first = positions.length / 3;
  const at = primitive.getAttribute('POSITION'), uv = primitive.getAttribute('TEXCOORD_0');
  for (let i = 0; i < at.getCount(); i++) {
    positions.push(...V(...at.getElement(i, [])).applyMatrix4(world).toArray());
    uvs.push(...uv.getElement(i, []));
  }
  for (const i of primitive.getIndices().getArray()) index.push(first + i);
}
const position = new Float32Array(positions), uv = new Float32Array(uvs);

// The skin is only cut along the seams of the picture: smooth normals come from the places, not from the vertices.
const places = new Map(), place = new Uint32Array(position.length / 3), sums = [];
for (let i = 0; i < place.length; i++) {
  const key = [0, 1, 2].map((k) => position[i * 3 + k].toFixed(5)).join();
  if (!places.has(key)) { places.set(key, places.size); sums.push(V(0, 0, 0)); }
  place[i] = places.get(key);
}
const point = (i) => V(position[i * 3], position[i * 3 + 1], position[i * 3 + 2]);
const [a, b, c] = [V(), V(), V()];
for (let t = 0; t < index.length; t += 3) {
  a.fromArray(position, index[t] * 3); b.fromArray(position, index[t + 1] * 3); c.fromArray(position, index[t + 2] * 3);
  b.sub(a); c.sub(a); b.cross(c);
  for (let k = 0; k < 3; k++) sums[place[index[t + k]]].add(b);
}
const normal = new Float32Array(position.length);
for (let i = 0; i < place.length; i++) sums[place[i]].clone().normalize().toArray(normal, i * 3);

/** Place in the frame of a wheel: reach from the hub, distance along the axle, angle from the front (up = 90°). */
function onWheel(p, hub, axle) {
  const from = p.clone().sub(hub), across = from.dot(axle);
  from.addScaledVector(axle, -across);
  const ahead = V(0, 0, 1).addScaledVector(axle, -axle.z).normalize();
  return { reach: from.length(), across, angle: Math.atan2(from.dot(ahead.clone().cross(axle)), from.dot(ahead)) };
}
// What the fork, the swingarm and the ground hide of a wheel is missing. It has five identical spokes: one fifth, taken where
// nothing is in the way, is repeated. `half` is how far from the middle, on the left and on the right, the wheel goes.
const WHEELS = {
  wheel_FL: { hub: front, axle: frontAxle, radius: FRONT.radius, from: -50, half: (r) => r > 0.2 ? 0.075 : 0.07 },
  wheel_RL: { hub: rear, axle: rearAxle, radius: REAR.radius, from: 168, half: (r) => r > 0.2 ? 0.1 : 0.07 },
};
function partOf(p) {
  for (const [name, { hub, axle, radius, half }] of Object.entries(WHEELS)) {
    const { reach, across, angle } = onWheel(p, hub, axle);
    // The mudguards hug the tyres.
    const guard = name === 'wheel_FL' ? angle > 0.4 && angle < 2.6 : angle > 0.2 && angle < 2.4;
    if (reach < radius + (guard ? (name === 'wheel_FL' ? -0.003 : 0.006) : 0.02) && Math.abs(across) < half(reach)) return null;
  }
  return isFork(p) ? 'fork' : isStand(p) ? null : 'body';
}
/** `p` is where the scan has it; once the steering is straight, what turns lies along the steering axis or above the tank. */
function isFork(p) {
  const { x, y, z } = p, side = Math.abs(x);
  if (y < 0.76) return z > 0.44;
  if (y < 0.93) {
    if (z < 0.36) return false;
    const straight = p.clone().applyMatrix4(straighten), from = straight.clone().sub(HEAD);
    const before = from.z * Math.cos(RAKE) + from.y * Math.sin(RAKE);
    return before > (Math.abs(straight.x) > 0.07 ? -0.03 : 0.01);
  }
  return !(side < 0.18 && y < (z < 0.2 ? 1.035 : 1.005) && z < 0.335);
}
const isStand = ({ x, y, z }) => x > 0.085 && y < 0.265 && z > -0.3 && z < 0.05;
const picture = source.getRoot().listTextures()[0];
const pixels = await sharp(picture.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
function colour(corners) {
  const [u, v] = [0, 1].map((k) => corners.reduce((sum, i) => sum + uv[i * 2 + k] / 3, 0));
  const { data, info } = pixels, at = (Math.min(info.height - 1, Math.floor(v * info.height)) * info.width + Math.min(info.width - 1, Math.floor(u * info.width))) * 3;
  return data.subarray(at, at + 3);
}
/** The lenses that glow. */
function lampOf(part, p, corners) {
  if (part === 'body' && p.z < -0.8 && p.y > 0.86 && Math.abs(p.x) < 0.12) {
    const [r, g, b] = colour(corners);
    if (r > 45 && r > 1.7 * Math.max(g, b)) return 'tail';
  }
  if (part === 'fork') {
    const { x, y, z } = p.clone().applyMatrix4(straighten);
    if (z > 0.54 && Math.hypot(x + aside, y - 0.845) < 0.086) return 'head';
  }
  return part;
}
const hub = front.clone().applyMatrix4(straighten), aside = -hub.x; // the fork goes with its wheel, in the middle
hub.setX(0);
const bins = { body: [], fork: [], tail: [], head: [] };
for (let t = 0; t < index.length; t += 3) {
  const middle = point(index[t]).add(point(index[t + 1])).add(point(index[t + 2])).divideScalar(3);
  const corners = [index[t], index[t + 1], index[t + 2]], part = partOf(middle);
  if (part) bins[lampOf(part, middle, corners)].push(...corners);
}

/** One fifth of a wheel, cut clean along two planes through the axle. */
function fifth({ hub, axle, radius, from, half }) {
  const ahead = V(0, 0, 1).addScaledVector(axle, -axle.z).normalize(), above = ahead.clone().cross(axle);
  const edge = (angle, side) => above.clone().multiplyScalar(Math.cos(angle) * side).addScaledVector(ahead, -Math.sin(angle) * side);
  const first = from * Math.PI / 180, planes = [edge(first, 1), edge(first + 2 * Math.PI / 5, -1)];
  const cut = { position: [], normal: [], uv: [], index: [] };
  for (let t = 0; t < index.length; t += 3) {
    let corners = [0, 1, 2].map((k) => { const i = index[t + k]; return { p: point(i), n: V(...normal.subarray(i * 3, i * 3 + 3)), u: [uv[i * 2], uv[i * 2 + 1]] }; });
    const middle = corners.reduce((sum, { p }) => sum.addScaledVector(p, 1 / 3), V());
    const { reach, across } = onWheel(middle, hub, axle);
    if (reach > radius + 0.02 || Math.abs(across) > half(reach)) continue;
    for (const plane of planes) {
      const kept = [];
      corners.forEach((one, k) => {
        const two = corners[(k + 1) % corners.length], [d, e] = [one, two].map(({ p }) => p.clone().sub(hub).dot(plane));
        if (d >= 0) kept.push(one);
        if (d * e < 0) { const s = d / (d - e); kept.push({ p: one.p.clone().lerp(two.p, s), n: one.n.clone().lerp(two.n, s).normalize(), u: one.u.map((v, i) => v + (two.u[i] - v) * s) }); }
      });
      corners = kept;
    }
    const start = cut.position.length / 3;
    for (const { p, n, u } of corners) { cut.position.push(...p); cut.normal.push(...n); cut.uv.push(...u); }
    for (let k = 2; k < corners.length; k++) cut.index.push(start, start + k - 1, start + k);
  }
  // The pieces of triangles do not share their corners yet.
  const seen = new Map(), out = { position: [], normal: [], uv: [], index: [] };
  for (const i of cut.index) {
    const key = [...cut.position.slice(i * 3, i * 3 + 3), ...cut.uv.slice(i * 2, i * 2 + 2)].map((v) => v.toFixed(6)).join();
    if (!seen.has(key)) { seen.set(key, seen.size); out.position.push(...cut.position.slice(i * 3, i * 3 + 3)); out.normal.push(...cut.normal.slice(i * 3, i * 3 + 3)); out.uv.push(...cut.uv.slice(i * 2, i * 2 + 2)); }
    out.index.push(seen.get(key));
  }
  return { position: new Float32Array(out.position), normal: new Float32Array(out.normal), uv: new Float32Array(out.uv), index: out.index };
}

const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene('sv650');
const texture = doc.createTexture('sv650').setImage(picture.getImage()).setMimeType(picture.getMimeType());
const paint = (name, roughness) => doc.createMaterial(name).setBaseColorTexture(texture).setMetallicFactor(0).setRoughnessFactor(roughness).setDoubleSided(true);
const materials = { body: paint('Carrosserie', 0.55), tyres: paint('Pneus', 0.8), head: paint('Phare_blanc', 0.2), tail: paint('Feux_red_light', 0.25) };
const upright = new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(frontAxle, X));
const from = (v) => new Matrix4().makeTranslation(...v.clone().negate());
const nodes = {
  body: { at: V(0, 0, 0), matrix: new Matrix4() },
  fork: { at: HEAD, matrix: new Matrix4().makeTranslation(aside, 0, 0).multiply(from(HEAD)).multiply(straighten), extras: { axis: axis.toArray() } },
  wheel_FL: { at: hub, matrix: upright.multiply(from(front)) },
  wheel_RL: { at: rear.clone().setX(0), matrix: new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(rearAxle, X)).multiply(from(rear)) },
};
nodes.tail = nodes.body;
nodes.head = nodes.fork;
const made = new Map();
for (const [name, place] of Object.entries(nodes)) {
  const { at, matrix, extras } = place;
  const wheel = WHEELS[name] && fifth(WHEELS[name]);
  const mesh = wheel ?? { position, normal, uv, index: bins[name] };
  const node = made.get(place) ?? doc.createNode(name).setTranslation(at.toArray());
  made.set(place, node);
  if (extras) node.setExtras(extras);
  scene.addChild(node);
  const target = wheel ? 5000 * 3 : Math.round(TRIANGLES * mesh.index.length / index.length) * 3;
  const [simple] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(mesh.index), mesh.position, 3, mesh.uv, 2, [0.5, 0.5], null, target, 0.01, wheel ? ['LockBorder'] : []);
  const [remap, count] = MeshoptSimplifier.compactMesh(simple);
  for (let turn = 0; turn < (wheel ? 5 : 1); turn++) {
    const whole = new Matrix4().makeRotationX(turn * 2 * Math.PI / 5).multiply(matrix);
    const [p, n, u] = [new Float32Array(count * 3), new Float32Array(count * 3), new Float32Array(count * 2)];
    remap.forEach((to, i) => {
      if (to >= count) return;
      V(...mesh.position.subarray(i * 3, i * 3 + 3)).applyMatrix4(whole).toArray(p, to * 3);
      V(...mesh.normal.subarray(i * 3, i * 3 + 3)).transformDirection(whole).toArray(n, to * 3);
      u.set(mesh.uv.subarray(i * 2, i * 2 + 2), to * 2);
    });
    const accessor = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
    node.addChild(doc.createNode().setMesh(doc.createMesh().addPrimitive(doc.createPrimitive()
      .setAttribute('POSITION', accessor('VEC3', p)).setAttribute('NORMAL', accessor('VEC3', n)).setAttribute('TEXCOORD_0', accessor('VEC2', u))
      .setIndices(accessor('SCALAR', simple.slice())).setMaterial(wheel ? materials.tyres : materials[name] ?? materials.body))));
  }
  const { min, max } = getBounds(node);
  console.log(name, mesh.index.length / 3, '→', simple.length / 3 * (wheel ? 5 : 1), min.map((v) => v.toFixed(3)).join(' '), '→', max.map((v) => v.toFixed(3)).join(' '));
}
await doc.transform(prune({ keepExtras: true }), join());
await io.write('public/models/sv650.glb', doc);
