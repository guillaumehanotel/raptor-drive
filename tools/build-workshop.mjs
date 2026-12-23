// The 205 GTI, the Land Cruiser, the forklift and the boom lift by Little Pancake, CC0 (assets/private/). The files have no colours: each part gets its paint here.
//
//   node tools/build-workshop.mjs [gti|landcruiser|forklift|boomlift…] && node tools/pack-cars.mjs
import { Document, NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, join, weld } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';
import { Box3, BoxGeometry, Color, Matrix4, Quaternion, Vector3 } from 'three';
import { pieces } from './pieces.mjs';

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const V = (x, y, z) => new Vector3(x, y, z);
const X = V(1, 0, 0);

// Colour, roughness, metalness. The start of the name means something to the game (lights.ts, dirt.ts).
const PAINTS = {
  Carrosserie_rouge: [0xa80f14, 0.28, 0],
  Carrosserie_sable: [0xb59a6c, 0.42, 0],
  Carrosserie_orange: [0xe06a0c, 0.38, 0],
  Carrosserie_manitou: [0xb5121b, 0.4, 0],
  Carrosserie_fleche: [0xd9d6cc, 0.45, 0],
  Plastique: [0x17181a, 0.65, 0],
  Chassis: [0x2b2e31, 0.6, 0.2],
  Acier: [0x55595d, 0.45, 0.6],
  Chrome: [0xc4c7ca, 0.22, 0.9],
  Jantes: [0xa9adb1, 0.35, 0.7],
  Jantes_claires: [0xd8d6cf, 0.5, 0],
  Pneus: [0x141414, 0.9, 0],
  Interieur: [0x1b1c1e, 0.85, 0],
  Interieur_clair: [0x77716a, 0.9, 0],
  Siege: [0x202124, 0.8, 0],
  Bouteille_gaz: [0xb9bdc0, 0.4, 0.3],
  Gyrophare: [0xff7a00, 0.2, 0],
  Plaque_avant: [0xe9e9e4, 0.5, 0],
  Plaque_arriere: [0xe8b90c, 0.5, 0],
  Phare_blanc: [0xe4e8ea, 0.12, 0],
  Phare_optique: [0xf0d878, 0.12, 0],
  Clignotant: [0xf07a10, 0.25, 0],
  Feux_blanc: [0xdfe2e2, 0.2, 0],
  Feux_red_light: [0x5e0508, 0.2, 0],
  Vitres: [null, 0.05, 0],
};

/** Every mesh in vehicle axes, cut into connected pieces unless `whole`. */
async function read(file, base, { whole = false, digits = 4 } = {}) {
  const parts = [];
  for (const node of (await io.read(`assets/private/${file}`)).getRoot().listNodes()) {
    if (!node.getMesh()) continue;
    const world = base.clone().multiply(new Matrix4().fromArray(node.getWorldMatrix()));
    for (const primitive of node.getMesh().listPrimitives()) {
      const [at, n] = ['POSITION', 'NORMAL'].map((s) => primitive.getAttribute(s));
      const position = Array.from({ length: at.getCount() }, (_, i) => V(...at.getElement(i, [])).applyMatrix4(world));
      const normal = Array.from({ length: at.getCount() }, (_, i) => V(...n.getElement(i, [])).transformDirection(world));
      const index = primitive.getIndices()?.getArray() ?? position.map((_, i) => i);
      const all = Array.from({ length: index.length / 3 }, (_, t) => [...index.slice(t * 3, t * 3 + 3)]);
      for (const triangles of whole ? [all] : pieces(position, index, digits)) {
        parts.push(part(node.getName(), triangles.flat().map((i) => position[i]), triangles.flat().map((i) => normal[i])));
      }
    }
  }
  return parts;
}
function part(name, position, normal) {
  const box = new Box3().setFromPoints(position);
  return { name, position, normal, box, count: position.length / 3, center: box.getCenter(V()), size: box.getSize(V()) };
}
/** Triangles whose corners all pass, and the others. */
function split(p, passes) {
  const [yes, no] = [[], []];
  for (let i = 0; i < p.position.length; i += 3) (p.position.slice(i, i + 3).every(passes) ? yes : no).push(i, i + 1, i + 2);
  return [yes, no].map((list) => part(p.name, list.map((i) => p.position[i]), list.map((i) => p.normal[i])));
}
/** The same, by the middle of each triangle and the way it faces. */
function sift(p, passes) {
  const [yes, no] = [[], []];
  for (let i = 0; i < p.position.length; i += 3) {
    const [a, b, c] = p.position.slice(i, i + 3), facing = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    (passes(a.clone().add(b).add(c).divideScalar(3), facing) ? yes : no).push(i, i + 1, i + 2);
  }
  return [yes, no].map((list) => part(p.name, list.map((i) => p.position[i]), list.map((i) => p.normal[i])));
}
const moved = (p, matrix) => part(p.name, p.position.map((v) => v.clone().applyMatrix4(matrix)), p.normal.map((v) => v.clone().transformDirection(matrix)));
const block = (x, y, z, w, h, d) => {
  const box = new BoxGeometry(w, h, d).toNonIndexed().translate(x, y, z), get = (a) => Array.from({ length: a.count }, (_, i) => V().fromBufferAttribute(a, i));
  return part('lamp', get(box.attributes.position), get(box.attributes.normal));
};
/** Hard edges come back where the file smoothed everything. */
function crease(p, degrees = 35) {
  const least = Math.cos(degrees * Math.PI / 180), faces = [], around = new Map();
  const key = (v) => v.toArray().map((c) => c.toFixed(4)).join();
  for (let i = 0; i < p.position.length; i += 3) {
    const [a, b, c] = p.position.slice(i, i + 3), area = b.clone().sub(a).cross(c.clone().sub(a));
    faces.push(area);
    for (const v of [a, b, c]) around.set(key(v), [...around.get(key(v)) ?? [], area]);
  }
  p.normal = p.position.map((v, i) => {
    const own = faces[Math.floor(i / 3)], sum = V();
    for (const f of around.get(key(v))) if (f.dot(own) >= least * f.length() * own.length()) sum.add(f);
    return sum.lengthSq() ? sum.normalize() : p.normal[i];
  });
  return p;
}
/** The direction in which a flat ring is thinnest, on the side of `toward`. */
function axisOf(points, toward) {
  const center = new Box3().setFromPoints(points).getCenter(V());
  let best = toward.clone().normalize(), least = Infinity;
  for (let step = 0.5; step > 1e-4; step *= 0.7) {
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const c of [-1, 0, 1]) {
      const n = best.clone().add(V(a, b, c).multiplyScalar(step)).normalize();
      const out = points.map((p) => p.clone().sub(center).dot(n)), mean = out.reduce((s, d) => s + d, 0) / out.length;
      const spread = out.reduce((s, d) => s + (d - mean) ** 2, 0);
      if (spread < least) { least = spread; best = n; }
    }
  }
  return best;
}

/** `sorted`: [part, paint, node]. `groups`: nodes that move, with their hub, straightened by `turn`. */
async function write(id, sorted, groups) {
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene(id), materials = new Map(), nodes = new Map(), bins = new Map();
  for (const [name, { at, extras }] of Object.entries(groups)) {
    const node = doc.createNode(name).setTranslation(at.toArray());
    if (extras) node.setExtras(extras);
    scene.addChild(node);
    nodes.set(name, node);
  }
  for (const [p, paint, group] of sorted) {
    if (!PAINTS[paint]) throw new Error(`No paint ${paint}`);
    const key = `${group ?? ''}|${paint}`;
    if (!bins.has(key)) bins.set(key, { position: [], normal: [] });
    const { at, turn } = groups[group] ?? { at: V(0, 0, 0) };
    const matrix = new Matrix4().makeRotationFromQuaternion(turn ?? new Quaternion()).multiply(new Matrix4().makeTranslation(...at.clone().negate()));
    const bin = bins.get(key);
    for (const v of p.position) bin.position.push(...v.clone().applyMatrix4(matrix).toArray());
    for (const n of p.normal) bin.normal.push(...n.clone().transformDirection(matrix).toArray());
  }
  for (const [key, bin] of bins) {
    const [group, paint] = key.split('|');
    if (!materials.has(paint)) {
      const [color, roughness, metalness] = PAINTS[paint];
      const material = doc.createMaterial(paint).setRoughnessFactor(roughness).setMetallicFactor(metalness).setDoubleSided(true);
      if (color === null) material.setAlphaMode('BLEND').setBaseColorFactor([0.24, 0.35, 0.42, 0.33]);
      else material.setBaseColorFactor([...new Color(color).toArray(), 1]);
      materials.set(paint, material);
    }
    const accessor = (list) => doc.createAccessor().setType('VEC3').setArray(new Float32Array(list)).setBuffer(buffer);
    const primitive = doc.createPrimitive().setAttribute('POSITION', accessor(bin.position)).setAttribute('NORMAL', accessor(bin.normal)).setMaterial(materials.get(paint));
    (nodes.get(group) ?? scene).addChild(doc.createNode().setMesh(doc.createMesh().addPrimitive(primitive)));
  }
  await doc.transform(weld(), prune({ keepExtras: true }), join());
  for (const node of [scene, ...nodes.values()]) {
    const { min, max } = getBounds(node);
    console.log(id, node.getName(), min.map((v) => v.toFixed(3)).join(' '), '→', max.map((v) => v.toFixed(3)).join(' '), node.getExtras?.().axis?.map((v) => v.toFixed(3)).join(' ') ?? '');
  }
  await io.write(`public/models/${id}.glb`, doc);
}
const corner = (c) => `wheel_${c.z > 0 ? 'F' : 'R'}${c.x > 0 ? 'L' : 'R'}`;

const FORKLIFT = new Matrix4().makeRotationY(Math.PI / 2).multiply(new Matrix4().makeTranslation(-0.595, 0.02, 0)); // forks forward, origin between the axles
const forkliftParts = () => read('forklift.glb', FORKLIFT, { whole: true });

const BUILDS = {
  async gti() {
    // In centimetres and too large: brought to the real wheelbase, 2.42 m.
    const S = 0.00773;
    const parts = await read('peugeot-205-gti.glb', new Matrix4().makeScale(S, S, S).multiply(new Matrix4().makeTranslation(0, -1.11, -0.4)), { digits: 5 });
    const of = (p) => p.name.match(/^(Peugeot_Body|Peugeot_Divers02|Peugeot_Divers|Glass|Black|Peugeot_Wheels|Dots)/)[1];
    const groups = {};
    for (const rim of parts.filter((p) => of(p) === 'Peugeot_Wheels' && p.count > 6000 && Math.abs(p.center.x) > 0.3)) {
      groups[corner(rim.center)] = { at: rim.center, turn: new Quaternion().setFromUnitVectors(axisOf(rim.position, X), X) };
    }
    // The tyre, wider than the rim, gives the middle.
    for (const tyre of parts.filter((p) => of(p) === 'Peugeot_Wheels' && p.count === 936 && Math.abs(p.center.x) > 0.3)) groups[corner(tyre.center)].at = tyre.center;
    const hubs = Object.entries(groups);
    const wheelOf = (p) => hubs.find(([, { at }]) => p.center.distanceTo(at) < 0.17 && p.size.y < 0.58 && p.size.z < 0.62)?.[0];
    const handwheel = parts.find((p) => of(p) === 'Black' && p.count === 208);
    groups.handwheel = { at: handwheel.center, extras: { axis: axisOf(handwheel.position, V(0, 0.4, -0.9)).toArray() } };
    const black = new Set([1444, 848]);
    const sorted = parts.map((p) => {
      const wheel = wheelOf(p), kind = of(p);
      if (p === handwheel) return [p, 'Interieur', 'handwheel'];
      if (wheel && (kind === 'Peugeot_Wheels' || kind === 'Black')) return [p, kind === 'Black' ? 'Plastique' : p.count === 936 ? 'Pneus' : 'Jantes', wheel];
      if (kind === 'Peugeot_Wheels') return [p, p.count === 936 ? 'Pneus' : 'Acier'];
      if (kind === 'Glass') return [p, 'Vitres'];
      if (kind === 'Black') return [p, 'Interieur'];
      if (kind === 'Peugeot_Body') return [p, black.has(p.count) ? 'Plastique' : p.count < 400 ? 'Acier' : 'Carrosserie_rouge'];
      if (kind === 'Peugeot_Divers') {
        if (p.count === 664) return [p, 'Phare_blanc'];
        if (p.count === 480) return [p, 'Phare_optique'];
        if (p.count === 336) return [p, 'Feux_red_light'];
        if (p.count === 756) return [p, 'Acier'];
        return [p, p.count === 204 ? 'Chrome' : 'Plastique'];
      }
      if (kind === 'Peugeot_Divers02' && p.count === 84 && p.size.x > 0.45) return [p, p.center.z > 0 ? 'Plaque_avant' : 'Plaque_arriere'];
      if (kind === 'Peugeot_Divers02' && (p.count === 974 || (p.center.z < -1.7 && p.center.y < 0.66 && p.center.y > 0.55))) return [p, 'Chrome'];
      return [p, 'Plastique'];
    });
    await write('gti', sorted, groups);
  },

  async landcruiser() {
    // In millimetres, bonnet towards -X. Brought to the real wheelbase, 2.98 m, origin between the axles.
    const S = 0.000979;
    const parts = await read('toyota-land-cruiser.glb', new Matrix4().makeScale(S, S, S).multiply(new Matrix4().makeRotationY(Math.PI / 2)).multiply(new Matrix4().makeTranslation(914.5, 984.5, -1289)));
    const groups = {}, sorted = [], wheels = parts.filter((p) => p.count === 1288), fixed = (p) => p.center.z < -2.4;
    for (const w of wheels) if (!fixed(w)) groups[corner(w.center)] = { at: w.center };
    const ring = parts.find((p) => p.count === 320), body = parts.find((p) => p.count === 1992);
    groups.handwheel = { at: ring.center, extras: { axis: axisOf(ring.position, V(0, 0.4, -0.9)).toArray() } };
    for (const p of parts) {
      const { center: c, count } = p, wheel = wheels.find((w) => w.center.distanceTo(c) < 0.2);
      if (p === body) continue;
      crease(p);
      if (wheel) {
        const node = fixed(wheel) ? undefined : corner(wheel.center), axis = node ? X : axisOf(wheel.position, V(0, 0, 1));
        if (p !== wheel) { sorted.push([p, 'Acier', node]); continue; }
        const [rim, tyre] = split(p, (v) => { const d = v.clone().sub(wheel.center); return d.addScaledVector(axis, -d.dot(axis)).length() < 0.225; });
        sorted.push([rim, 'Jantes_claires', node], [tyre, 'Pneus', node]);
      } else if (p === ring) sorted.push([p, 'Interieur', 'handwheel']);
      else if (count === 28 || count < 30 && p.size.x < 1) sorted.push([p, 'Vitres']);
      else if (Math.abs(c.x) > 0.75) { // the mirrors
        const [glass, shell] = sift(p, (_, n) => p.size.y > 0.15 && n.z < -0.7);
        if (glass.count) sorted.push([glass, 'Chrome']);
        sorted.push([shell, 'Plastique']);
      } else sorted.push([p, [94, 86, 50, 32, 108].includes(count) || c.y > 1.9 ? 'Interieur_clair' : 'Interieur']);
    }
    crease(body, 25);
    let rest = body;
    const cut = (paint, passes) => { const [yes, no] = sift(rest, passes); if (!yes.count) throw new Error(`Nothing for ${paint}`); sorted.push([yes, paint]); rest = no; };
    cut('Phare_optique', (c) => c.z > 2.2 && c.y > 0.61 && c.y < 0.79 && Math.abs(c.x) > 0.6 && Math.abs(c.x) < 0.81 && c.z < 2.375); // fog lamps
    cut('Plastique', (c) => (c.z > 1.86 && c.y < 0.86) || (c.z < -2.3 && c.y < 0.82)); // bumpers
    cut('Chassis', (c, n) => n.y < -0.35 && c.y < 0.96);
    cut('Phare_blanc', (c) => c.z > 1.98 && Math.abs(c.x) > 0.5 && Math.abs(c.x) < 0.66 && c.y > 0.91 && c.y < 1.09); // behind the glass
    cut('Clignotant', (c) => c.z > 1.9 && Math.abs(c.x) > 0.74 && c.y > 0.93 && c.y < 1.07);
    cut('Plastique', (c, n) => c.z > 2.05 && n.z > 0.9 && c.y > 0.84 && c.y < 1.08); // grille
    sorted.push([rest, 'Carrosserie_sable']);
    for (const y of [0.93, 0.98, 1.03]) sorted.push([block(0, y, 2.18, 0.86, 0.014, 0.03), 'Chrome']);
    sorted.push([block(0, 0.715, 2.36, 0.5, 0.1, 0.02), 'Plaque_avant'], [block(0, 0.65, -2.685, 0.5, 0.1, 0.02), 'Plaque_arriere'], [block(-0.5, 0.515, -2.5, 0.055, 0.055, 0.5), 'Acier']);
    // The file has no axles and no rear lamps.
    for (const z of [1.49, -1.49]) sorted.push([block(0, 0.4, z, 1.3, 0.09, 0.09), 'Chassis'], [block(-0.12, 0.4, z, 0.24, 0.2, 0.24), 'Chassis']);
    for (const x of [0.765, -0.765]) for (const [y, h, paint] of [[1.1, 0.13, 'Feux_red_light'], [1, 0.06, 'Clignotant'], [0.94, 0.05, 'Feux_blanc']]) sorted.push([block(x, y, -2.645, 0.11, h, 0.07), paint]);
    await write('landcruiser', sorted, groups);
  },

  async forklift() {
    const parts = await forkliftParts();
    const id = (p) => p.name.replace(/_*(Mat(\.\d)?)?_0$/, '').replace(/_+$/, '');
    const tyres = parts.filter((p) => ['Scale2_33', 'Scale2_85', 'Scale2_39', 'Scale2_57'].includes(id(p)));
    const groups = Object.fromEntries(tyres.map((p) => [corner(p.center), { at: p.center }]));
    const wheelOf = (p) => tyres.find((t) => t.box.clone().expandByScalar(0.012).containsBox(p.box) && p.center.distanceTo(t.center) < 0.3);
    const ring = parts.find((p) => id(p) === 'Scale2_141');
    groups.handwheel = { at: ring.center, extras: { axis: axisOf(ring.position, V(0, 0.8, -0.6)).toArray() } };
    const PAINT = {
      Carrosserie_orange: ['Scale2_66', 'Scale2_78', 'Split14_1', 'Scale2_42'],
      Chassis: ['Split14_2', 'Scale2_18', 'Scale2_52', 'Scale2_104', 'Scale2_54', 'Scale2_9', 'Scale2_55', 'Scale2_11'],
      Siege: ['Scale2_53'],
      Phare_blanc: ['Scale2_91', 'Scale2_134'],
      Clignotant: ['Scale2_36', 'Scale2_44'],
      Feux_red_light: ['Scale2_43', 'Mirror14_3', 'Scale2_46', 'Mirror14_2'],
      Bouteille_gaz: ['33lb_Propane_Tank'],
      Interieur: ['Scale2_8', 'Scale2_84', 'Scale2_93', 'Scale2_128', 'Scale2_71', 'Scale2_102', 'Scale2_103', 'Scale2_75', 'Scale2_135', 'Scale2_100', 'Scale2_129', 'Scale2_130'],
      Plastique: ['Body_Move_Copy4_1', 'Scale2_5', 'Scale2_87', 'Scale2_22', 'Scale2_122', 'Scale2_70', 'Scale2_136', 'Scale2_38', 'Scale2_120', 'Scale2_25', 'Scale2_59', 'DeleteFace3', 'DeleteFace4', 'Scale2_107', 'Scale2_123', 'Scale2_125', 'Scale2_133'],
      Chrome: ['Mirror14_1', 'Scale2_114'],
    };
    const paintOf = new Map(Object.entries(PAINT).flatMap(([paint, names]) => names.map((n) => [n, paint])));
    const sorted = parts.filter((p) => !(p.size.length() < 0.12 && /^(Boss_Extrude|CirPattern|Fillet|Cut_Extrude|Inner|Outer|Split1_)/.test(p.name))) // the gauge of the gas bottle: thousands of triangles in 6 cm
      .map((p) => {
        const wheel = wheelOf(p);
        if (p === ring) return [p, 'Interieur', 'handwheel'];
        if (wheel) return [p, p === wheel ? 'Pneus' : 'Jantes_claires', corner(wheel.center)];
        return [p, paintOf.get(id(p)) ?? 'Acier'];
      });
    await write('forklift', sorted, groups);
  },

  async boomlift() {
    // Basket forward. Its wheels are rough polygons: those of the forklift, same author, take their place.
    const S = 0.8;
    const parts = await read('manitou-boom-lift.glb', new Matrix4().makeRotationY(Math.PI / 2).multiply(new Matrix4().makeScale(S, S, S)));
    const donor = await forkliftParts();
    const tyre = donor.find((p) => /^Scale2_33_/.test(p.name)), rim = donor.find((p) => /^Scale2_23_/.test(p.name));
    const groups = {}, sorted = [];
    for (const p of parts) {
      const c = p.center, at = p.size;
      if (p.count === 524) { // an axle with both its wheels
        const [wheels, axle] = split(p, (v) => Math.abs(v.x) > 1.12 * S);
        sorted.push([crease(axle), 'Chassis']);
        for (const side of split(wheels, (v) => v.x > 0)) {
          const name = corner(side.center), scale = side.size.y / tyre.size.y, left = side.center.x > 0 ? 1 : -1;
          groups[name] = { at: side.center };
          // The donor is a left wheel: turned round for the right.
          const fit = new Matrix4().makeTranslation(...side.center).multiply(new Matrix4().makeRotationY(left > 0 ? 0 : Math.PI))
            .multiply(new Matrix4().makeScale(side.size.x / tyre.size.x, scale, scale)).multiply(new Matrix4().makeTranslation(...tyre.center.clone().negate()));
          sorted.push([moved(tyre, fit), 'Pneus', name], [moved(rim, fit), 'Jantes_claires', name]);
        }
        continue;
      }
      crease(p);
      const beacon = c.z < -0.8 && at.y < 0.25 && at.x < 0.2 && c.y > 1.7;
      if (beacon) sorted.push([p, p.count === 202 || p.count === 120 ? 'Gyrophare' : 'Plastique']);
      else if (c.z < 1.1 && c.y < 0.7) sorted.push([p, 'Chassis']);
      else if ([62, 60].includes(p.count) && at.x > 0.5 && c.y < 1.5) sorted.push([p, 'Carrosserie_manitou']);
      else if ([114, 104, 72, 64].includes(p.count)) sorted.push([p, p.count === 64 || p.count === 114 ? 'Carrosserie_manitou' : 'Carrosserie_fleche']);
      else if (p.count === 60) sorted.push([p, 'Carrosserie_manitou']);
      else sorted.push([p, c.z > 2.2 ? (p.count === 140 ? 'Chassis' : p.count === 82 || p.count === 28 ? 'Plastique' : 'Carrosserie_manitou') : 'Acier']);
    }
    // The file has no lamps.
    const deck = sorted.filter(([p]) => p.count === 208)[0][0].box;
    for (const x of [0.55, -0.55]) sorted.push([block(x, 0.66, deck.max.z - 0.005, 0.2, 0.1, 0.05), 'Phare_blanc'], [block(x, 0.66, deck.min.z + 0.005, 0.2, 0.09, 0.05), 'Feux_red_light']);
    await write('boomlift', sorted, groups);
  },
};
const wanted = process.argv.slice(2);
for (const [name, build] of Object.entries(BUILDS)) if (!wanted.length || wanted.includes(name)) await build();
