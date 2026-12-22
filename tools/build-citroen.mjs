// The 2CV Charleston by MaximePages, CC BY 4.0 (assets/sketchfab/CREDITS.md).
// The file looks backwards, 6 % too large, front wheels steered, and everything in it is marked transparent.
//
//   node tools/build-citroen.mjs && node tools/pack-cars.mjs
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, join } from '@gltf-transform/functions';
import { Box3, Matrix4, Quaternion, Vector3 } from 'three';
import sharp from 'sharp';
import { pieces } from './pieces.mjs';

const SCALE = 0.00945; // to the real wheelbase, 2.40 m
const X = new Vector3(1, 0, 0);
const base = new Matrix4().makeRotationY(Math.PI)
  .multiply(new Matrix4().makeScale(SCALE, SCALE, SCALE)).multiply(new Matrix4().makeTranslation(0, 40.47, -79));

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read('assets/sketchfab/free-2cv-charleston-1986-abdb2d.glb');
const root = doc.getRoot(), old = root.listScenes()[0], scene = doc.createScene('citroen');
root.setDefaultScene(scene);

/** The direction in which a flat ring is thinnest. */
function axisOf(points) {
  const center = points.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(points.length);
  let best, least = Infinity;
  const spread = (n) => points.reduce((sum, p) => sum + (p.clone().sub(center).dot(n)) ** 2, 0);
  for (let step = 0.2, around = null; step > 1e-4; step /= 3, around = best) {
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) for (const n of around
      ? [around.clone().add(new Vector3(i * step / 4, j * step / 4, 0)), around.clone().add(new Vector3(0, i * step / 4, j * step / 4))]
      : [new Vector3(1, i / 8, j / 8), new Vector3(i / 8, 1, j / 8), new Vector3(i / 8, j / 8, 1)]) {
      const s = spread(n.normalize());
      if (s < least) { least = s; best = n; }
    }
  }
  return { center, axis: best };
}

const parts = [];
for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh || node.getName() === 'CV_UV_Plane040_Windshield_0') continue; // the same glass again
  const world = base.clone().multiply(new Matrix4().fromArray(node.getWorldMatrix()));
  for (const primitive of mesh.listPrimitives()) {
    const at = primitive.getAttribute('POSITION'), uv = primitive.getAttribute('TEXCOORD_0');
    const source = primitive.getMaterial();
    if (source.getName() === 'glass') continue; // it hides the dials
    const { data, info } = await sharp(source.getBaseColorTexture().getImage()).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const position = Array.from({ length: at.getCount() }, (_, i) => new Vector3(...at.getElement(i, [])).applyMatrix4(world));
    const alpha = (i) => {
      const [u, v] = uv.getElement(i, []).map((c, k) => Math.floor((c - Math.floor(c)) * [info.width, info.height][k]));
      return data[(v * info.width + u) * 4 + 3] / 255;
    };
    for (const triangles of pieces(position, primitive.getIndices().getArray(), 4)) {
      const points = [...new Set(triangles.flat())];
      const box = new Box3().setFromPoints(points.map((i) => position[i]));
      parts.push({ primitive, source, world, triangles, box, count: triangles.length, position, points,
        center: box.getCenter(new Vector3()), size: box.getSize(new Vector3()), alpha: points.reduce((s, i) => s + alpha(i), 0) / points.length });
    }
  }
}
if (process.argv.includes('--list')) {
  for (const p of parts.sort((a, b) => b.count - a.count)) console.log(p.source.getName().padEnd(14), String(p.count).padStart(6), p.center.toArray().map((v) => v.toFixed(2)).join(' '), '|', p.size.toArray().map((v) => v.toFixed(2)).join(' '), '| alpha', p.alpha.toFixed(2));
  process.exit();
}

const groups = new Map();
const group = (name, at, turn = new Quaternion(), extras) => {
  const node = doc.createNode(name).setTranslation(at.toArray());
  if (extras) node.setExtras(extras);
  scene.addChild(node);
  groups.set(name, { node, matrix: new Matrix4().makeRotationFromQuaternion(turn).multiply(new Matrix4().makeTranslation(...at.clone().negate())) });
};
for (const tyre of parts.filter((p) => p.source.getName() === 'Wheels' && p.count > 6000)) {
  const { axis } = axisOf(tyre.points.map((i) => tyre.position[i]));
  if (axis.x < 0) axis.negate();
  group(`wheel_${tyre.center.z > 0 ? 'F' : 'R'}${tyre.center.x > 0 ? 'L' : 'R'}`, tyre.center, new Quaternion().setFromUnitVectors(axis, X));
}
const isHandwheel = (p) => p.source.getName() === 'Interior' && p.count === 892;
{
  const rim = parts.find(isHandwheel);
  const { axis } = axisOf(rim.points.map((i) => rim.position[i]));
  if (axis.z > 0) axis.negate(); // toward the driver
  group('handwheel', rim.center, undefined, { axis: axis.toArray() });
  console.log('handwheel', rim.center.toArray(), axis.toArray());
}

/** Node and material of a piece. */
function sort(p) {
  const name = p.source.getName();
  if (name === 'Wheels') return [`wheel_${p.center.z > 0 ? 'F' : 'R'}${p.center.x > 0 ? 'L' : 'R'}`, 'Pneus'];
  if (isHandwheel(p)) return ['handwheel', 'Interieur'];
  if (name === 'Material_0') return [null, 'Feux_red_light'];
  if (name === 'material' && p.count === 600) return [null, 'Phare_blanc'];
  if (name === 'Grid') return [null, 'Grille'];
  if (name === 'material' && p.count === 126) return [null, 'Carrosserie']; // the bulbs
  if (p.alpha < 0.75) return [null, 'Vitres'];
  return [null, /Interior/.test(name) ? 'Interieur' : 'Carrosserie'];
}

const bins = new Map();
for (const p of parts) {
  const [parent, name] = sort(p);
  const key = `${parent ?? ''}|${name}`;
  if (!bins.has(key)) bins.set(key, new Map());
  const bin = bins.get(key);
  if (!bin.has(p.primitive)) bin.set(p.primitive, { ...p, triangles: [] });
  bin.get(p.primitive).triangles.push(...p.triangles);
}
const materials = new Map(), buffer = root.listBuffers()[0];
for (const [key, bin] of bins) {
  const [parent, name] = key.split('|');
  const { node, matrix } = groups.get(parent) ?? { node: scene, matrix: new Matrix4() };
  for (const [primitive, { source, world, triangles }] of bin) {
    const id = `${name}|${source.getName()}`;
    if (!materials.has(id)) {
      const material = source.clone().setName(name).setAlphaMode('OPAQUE').setDoubleSided(true);
      if (name === 'Vitres') material.setAlphaMode('BLEND').setBaseColorTexture(null).setNormalTexture(null).setMetallicRoughnessTexture(null)
        .setBaseColorFactor([0.24, 0.35, 0.42, 0.33]).setMetallicFactor(0).setRoughnessFactor(0.05);
      if (name === 'Grille') material.setAlphaMode('MASK').setAlphaCutoff(0.5);
      if (name === 'Feux_red_light') material.setBaseColorFactor([0.45, 0.012, 0.01, 1]).setBaseColorTexture(null).setMetallicRoughnessTexture(null).setMetallicFactor(0).setRoughnessFactor(0.2);
      materials.set(id, material);
    }
    const index = doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(triangles.flat())).setBuffer(buffer);
    const whole = matrix.clone().multiply(world);
    const copy = doc.createPrimitive().setIndices(index).setMaterial(materials.get(id));
    for (const semantic of ['POSITION', 'NORMAL', 'TEXCOORD_0']) {
      const from = primitive.getAttribute(semantic), out = new Float32Array(from.getCount() * from.getElementSize());
      for (let i = 0; i < from.getCount(); i++) {
        const e = from.getElement(i, []);
        out.set(semantic === 'POSITION' ? new Vector3(...e).applyMatrix4(whole).toArray() : semantic === 'NORMAL' ? new Vector3(...e).transformDirection(whole).toArray() : e, i * e.length);
      }
      copy.setAttribute(semantic, doc.createAccessor().setType(from.getType()).setArray(out).setBuffer(buffer));
    }
    node.addChild(doc.createNode().setMesh(doc.createMesh().addPrimitive(copy)));
  }
}
old.dispose();
await doc.transform(prune({ keepExtras: true }), join());
for (const { node } of groups.values()) {
  const { min, max } = getBounds(node);
  console.log(node.getName(), min.map((v) => v.toFixed(3)).join(' '), '→', max.map((v) => v.toFixed(3)).join(' '));
}
await io.write('public/models/citroen.glb', doc);
