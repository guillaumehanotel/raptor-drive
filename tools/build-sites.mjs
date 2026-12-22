// Scenery from four Sketchfab packs (CC BY, assets/sketchfab/CREDITS.md): gas station, utility poles, ruined towers, tank car.
// The two largest sources are not in git, fetch them again with: node tools/sketchfab.mjs get <uid>
//   723841490e264be39b2e3ca8e0a1df87 (gas station), 920706502b7b4bdf8641c02d453d9fb1 (tank car)
//
//   node tools/build-sites.mjs [station|poles|ruins|train…]
//
// One file per pack in public/models/sites/, with nodes `<name>__near`, `<name>__mid` and `<name>__far`.
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, textureCompress } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { Matrix4, Vector3 } from 'three';
import { pieces } from './pieces.mjs';

await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const LEVELS = ['near', 'mid', 'far'];
/** The packs look towards +Z, the sites of the game open on -X. */
const TURN = new Matrix4().makeRotationY(-Math.PI / 2);

/** Every primitive in world axes. */
async function read(file, matrix = new Matrix4()) {
  const document = await io.read(`assets/sketchfab/${file}.glb`), parts = [];
  for (const node of document.getRoot().listNodes()) for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
    const world = matrix.clone().multiply(new Matrix4().fromArray(node.getWorldMatrix()));
    const [at, n, uv] = ['POSITION', 'NORMAL', 'TEXCOORD_0'].map((s) => primitive.getAttribute(s));
    const count = at.getCount(), position = new Float32Array(count * 3), normal = new Float32Array(count * 3);
    const v = new Vector3(), e = [];
    for (let i = 0; i < count; i++) {
      v.fromArray(at.getElement(i, e)).applyMatrix4(world).toArray(position, i * 3);
      v.fromArray(n.getElement(i, e)).transformDirection(world).toArray(normal, i * 3);
    }
    let owner = node; // the name that means something is above the exporter's Object_12
    while (/^Object_/.test(owner.getName()) && owner.getParentNode()) owner = owner.getParentNode();
    parts.push({
      name: owner.getName(), material: primitive.getMaterial(), position, normal,
      uv: uv ? new Float32Array(uv.getArray()) : new Float32Array(count * 2), index: new Uint32Array(primitive.getIndices().getArray()),
    });
  }
  return parts;
}

function merge(parts) {
  const total = (key) => parts.reduce((n, p) => n + p[key].length, 0);
  const out = { material: parts[0].material, index: new Uint32Array(total('index')) };
  for (const key of ['position', 'normal', 'uv', 'color']) if (parts[0][key]) out[key] = new Float32Array(total(key));
  let vertices = 0, triangles = 0;
  for (const p of parts) {
    for (const [key, width] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) if (out[key]) out[key].set(p[key], vertices * width);
    out.index.set(p.index.map((i) => i + vertices), triangles);
    vertices += p.position.length / 3;
    triangles += p.index.length;
  }
  return out;
}

/** Keeps the triangles whose centre passes. */
function filter(p, passes) {
  const kept = [], c = new Vector3(), v = new Vector3();
  for (let t = 0; t < p.index.length; t += 3) {
    c.set(0, 0, 0);
    for (let k = 0; k < 3; k++) c.add(v.fromArray(p.position, p.index[t + k] * 3));
    if (passes(c.divideScalar(3), t)) kept.push(p.index[t], p.index[t + 1], p.index[t + 2]);
  }
  return { ...p, index: new Uint32Array(kept) };
}

/** One vertex per place, so that hard edges no longer stop the simplifier. Seams stay when the texture is still needed. */
function weld(p, step = 1e-3) {
  const ids = new Map(), map = new Uint32Array(p.position.length / 3), first = [];
  for (let i = 0; i < map.length; i++) {
    const key = [0, 1, 2].map((k) => Math.round(p.position[i * 3 + k] / step)).join() + (p.color ? '' : `,${p.uv[i * 2].toFixed(4)},${p.uv[i * 2 + 1].toFixed(4)}`);
    if (!ids.has(key)) { ids.set(key, first.length); first.push(i); }
    map[i] = ids.get(key);
  }
  const out = { material: p.material, index: p.index.map((i) => map[i]) };
  for (const [key, width] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) {
    if (p[key]) out[key] = Float32Array.from({ length: first.length * width }, (_, k) => p[key][first[Math.floor(k / width)] * width + k % width]);
  }
  return out;
}

/** For the distance: down to `count` whatever it takes, shading and texture come second. */
function reduce(p, count, error) {
  const lean = simplify(p, count, error, ['Prune'], 0.02);
  if (lean.index.length / 3 < count * 1.4) return lean;
  const [index] = MeshoptSimplifier.simplifySloppy(lean.index, lean.position, 3, null, Math.floor(count) * 3, 1);
  return compact({ ...lean, index });
}

/** Fewer triangles: down to `count`, moving nothing by more than `error` metres. */
function simplify(p, count, error, flags = [], care = 1) {
  const extra = p.color ? [p.color, 3, 0.4] : [p.uv, 2, 0.6], vertices = p.position.length / 3, width = 3 + extra[1];
  const attributes = new Float32Array(vertices * width);
  for (let i = 0; i < vertices; i++) {
    attributes.set(p.normal.subarray(i * 3, i * 3 + 3), i * width);
    attributes.set(extra[0].subarray(i * extra[1], (i + 1) * extra[1]), i * width + 3);
  }
  const [index] = MeshoptSimplifier.simplifyWithAttributes(p.index, p.position, 3, attributes, width,
    [0.25, 0.25, 0.25, ...Array(extra[1]).fill(extra[2])].map((w) => w * care), null, Math.min(p.index.length, Math.floor(count) * 3), error, ['ErrorAbsolute', ...flags]);
  return compact({ ...p, index });
}
function compact(p) {
  const index = p.index.slice(), [remap, used] = MeshoptSimplifier.compactMesh(index), out = { material: p.material, index };
  for (const [key, width] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) {
    if (!p[key]) continue;
    out[key] = new Float32Array(used * width);
    remap.forEach((to, from) => { if (to < used) out[key].set(p[key].subarray(from * width, (from + 1) * width), to * width); });
  }
  return out;
}

const linear = (c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
/** The colour of the texture, blurred, at each vertex: far away one plain material draws the whole model. */
async function painted(p) {
  const factor = p.material.getBaseColorFactor(), image = p.material.getBaseColorTexture()?.getImage();
  const size = 16, pixels = image && await sharp(image).flatten().resize(size, size, { fit: 'fill' }).removeAlpha().raw().toBuffer();
  const color = new Float32Array(p.position.length);
  for (let i = 0; i < color.length / 3; i++) {
    const [u, v] = [p.uv[i * 2], p.uv[i * 2 + 1]].map((c) => Math.min(size - 1, Math.floor((c - Math.floor(c)) * size)));
    for (let k = 0; k < 3; k++) color[i * 3 + k] = factor[k] * (pixels ? linear(pixels[(v * size + u) * 3 + k] / 255) : 1);
  }
  return { ...p, color };
}

const blank = (width, height) => ({ width, height, pixels: Buffer.alloc(width * height * 4), depth: new Float32Array(width * height).fill(-Infinity) });
/** What write() needs from a material, around a canvas. */
async function pictured(name, { pixels, width, height }, mode) {
  const png = await sharp(pixels, { raw: { width, height, channels: 4 } }).png().toBuffer();
  const texture = { getImage: () => png, getMimeType: () => 'image/png' };
  return { getName: () => name, getBaseColorFactor: () => [1, 1, 1, 1], getBaseColorTexture: () => texture, getNormalTexture: () => null, getAlphaMode: () => mode, getDoubleSided: () => true };
}
/** Draws a textured model into a cell of the canvas. `flat`: x and y in pixels of the cell and nearness, for each vertex. */
function photograph({ pixels, depth, width }, p, flat, cell, { data, info }, shadeOf) {
  const wrap = (c, size) => Math.floor((c - Math.floor(c)) * size) % size;
  for (let t = 0; t < p.index.length; t += 3) {
    const ids = [0, 1, 2].map((k) => p.index[t + k]), [a, b, d] = ids.map((i) => flat[i]);
    const area = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
    if (Math.abs(area) < 1e-6) continue;
    for (let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], d[1]) - 0.5)); y + 0.5 <= Math.min(cell.h, Math.max(a[1], b[1], d[1])); y++) {
      for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], d[0]) - 0.5)); x + 0.5 <= Math.min(cell.w, Math.max(a[0], b[0], d[0])); x++) {
        const [px, py] = [x + 0.5 - a[0], y + 0.5 - a[1]];
        const u = (px * (d[1] - a[1]) - py * (d[0] - a[0])) / area, v = ((b[0] - a[0]) * py - (b[1] - a[1]) * px) / area;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const near = a[2] + (b[2] - a[2]) * u + (d[2] - a[2]) * v, at = (cell.y + y) * width + cell.x + x;
        if (near <= depth[at]) continue;
        depth[at] = near;
        const uv = [0, 1].map((k) => p.uv[ids[0] * 2 + k] * (1 - u - v) + p.uv[ids[1] * 2 + k] * u + p.uv[ids[2] * 2 + k] * v);
        const from = (wrap(uv[1], info.height) * info.width + wrap(uv[0], info.width)) * 3, shade = shadeOf(near);
        for (let k = 0; k < 3; k++) pixels[at * 4 + k] = data[from + k] * shade;
        pixels[at * 4 + 3] = 255;
      }
    }
  }
}

/** Without the triangles nobody can see from outside: draws their numbers from all around, from below as from the air. */
function visible(p, { size = 420, least = 3 } = {}) {
  const seen = new Uint32Array(p.index.length / 3), points = Array.from({ length: p.position.length / 3 }, (_, i) => new Vector3().fromArray(p.position, i * 3));
  const high = p.size[1], radius = Math.hypot(...p.size) / 2, middle = new Vector3(0, high / 2, 0);
  for (const elevation of [-0.75, -0.3, 0, 0.35, 0.8]) for (let turn = 0; turn < 16; turn++) {
    const angle = (turn + 0.5 * (elevation > 0)) * Math.PI / 8;
    const out = new Vector3(Math.sin(angle) * Math.cos(elevation), Math.sin(elevation), Math.cos(angle) * Math.cos(elevation));
    const right = new Vector3(Math.cos(angle), 0, -Math.sin(angle)), up = out.clone().cross(right);
    const scale = size / 2 / radius, depth = new Float32Array(size * size).fill(-Infinity), owner = new Int32Array(size * size).fill(-1), v = new Vector3();
    const flat = points.map((point) => { v.subVectors(point, middle); return [v.dot(right) * scale + size / 2, size / 2 - v.dot(up) * scale, v.dot(out)]; });
    for (let t = 0; t < seen.length; t++) {
      const [a, b, d] = [0, 1, 2].map((k) => flat[p.index[t * 3 + k]]), area = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
      if (Math.abs(area) < 1e-6) continue;
      for (let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], d[1]) - 0.5)); y + 0.5 <= Math.max(a[1], b[1], d[1]); y++) for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], d[0]) - 0.5)); x + 0.5 <= Math.max(a[0], b[0], d[0]); x++) {
        const px = x + 0.5 - a[0], py = y + 0.5 - a[1], u = (px * (d[1] - a[1]) - py * (d[0] - a[0])) / area, w = ((b[0] - a[0]) * py - (b[1] - a[1]) * px) / area;
        if (u < 0 || w < 0 || u + w > 1) continue;
        const near = a[2] + (b[2] - a[2]) * u + (d[2] - a[2]) * w, at = y * size + x;
        if (near > depth[at]) { depth[at] = near; owner[at] = t; }
      }
    }
    for (const t of owner) if (t >= 0) seen[t]++;
  }
  return { ...compact(filter(p, (_, t) => seen[t / 3] >= least)), size: p.size };
}

/**
 * Far away a tower is a box with a picture of itself on each side, holes included: fewer triangles only tear the storeys.
 * The pictures of all towers share one image.
 */
async function facades(towers) {
  const [W, H, COLUMNS] = [128, 256, 8], width = W * COLUMNS, height = H * Math.ceil(towers.length * 4 / COLUMNS);
  const source = await sharp(towers[0].material.getBaseColorTexture().getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const canvas = blank(width, height), { pixels } = canvas;
  const boxes = towers.map((p, tower) => {
    const half = [0, 1, 2].map((k) => { let m = 0; for (let i = k; i < p.position.length; i += 3) m = Math.max(m, Math.abs(p.position[i])); return m; });
    const box = { material: null, position: [], normal: [], uv: [], index: [] };
    for (let side = 0; side < 4; side++) {
      const [c, s] = [[1, 0], [0, 1], [-1, 0], [0, -1]][side]; // the side looks towards (s, c) in XZ, its right is (c, -s)
      const across = side % 2 ? half[2] : half[0], out = side % 2 ? half[0] : half[2], cell = tower * 4 + side;
      const [x0, y0] = [cell % COLUMNS * W, Math.floor(cell / COLUMNS) * H];
      const flat = Array.from({ length: p.position.length / 3 }, (_, i) => {
        const [x, y, z] = p.position.subarray(i * 3, i * 3 + 3);
        return [((x * c - z * s) / across / 2 + 0.5) * W, (1 - y / half[1]) * H, x * s + z * c];
      });
      photograph(canvas, p, flat, { x: x0, y: y0, w: W, h: H }, source, (near) => 1 - 0.5 * Math.min(1, Math.max(0, (out - near - 1.2) / 5))); // rooms are dark
      const base = box.position.length / 3;
      for (const [r, up] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
        box.position.push(r * across * c + out * s, up * half[1], -r * across * s + out * c);
        box.normal.push(s, 0, c);
        box.uv.push((x0 + 0.5 + (r + 1) / 2 * (W - 1)) / width, (y0 + 0.5 + (1 - up) * (H - 1)) / height);
      }
      box.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    return { position: new Float32Array(box.position), normal: new Float32Array(box.normal), uv: new Float32Array(box.uv), index: new Uint32Array(box.index) };
  });
  // Empty pixels take the average colour, or their black would show around the holes.
  const mean = [0, 1, 2].map((k) => { let sum = 0, n = 0; for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 3]) { sum += pixels[i + k]; n++; } return sum / n; });
  for (let i = 0; i < pixels.length; i += 4) if (!pixels[i + 3]) mean.forEach((c, k) => { pixels[i + k] = c; });
  const material = await pictured('Facades', canvas, 'MASK');
  return boxes.map((box) => ({ ...box, material }));
}

/** Writes `models`: { name: { levels: [parts, parts, parts], extras } }. A part with `color` needs no texture. */
async function write(file, models, { normals = [], big = [], size = 512, tint = [1, 1, 1], ceilings = null } = {}) {
  const out = new Document(), buffer = out.createBuffer(), scene = out.createScene(), made = new Map();
  const materialOf = (p) => {
    const key = p.color ? 'Painted' : p.material.getName();
    if (made.has(key)) return made.get(key);
    const material = out.createMaterial(key).setRoughnessFactor(0.92).setMetallicFactor(0).setDoubleSided(!p.color && p.material.getDoubleSided());
    made.set(key, material);
    if (p.color) return material;
    const copy = (texture, name) => out.createTexture(name).setImage(texture.getImage()).setMimeType(texture.getMimeType());
    const [r, g, b] = p.material.getBaseColorFactor(), base = p.material.getBaseColorTexture(), relief = p.material.getNormalTexture();
    material.setBaseColorFactor([r * tint[0], g * tint[1], b * tint[2], 1]);
    if (base) material.setBaseColorTexture(copy(base, key));
    if (relief && normals.includes(key)) material.setNormalTexture(copy(relief, `${key}_normal`));
    if (p.material.getAlphaMode() === 'MASK') material.setAlphaMode('MASK');
    return material;
  };
  for (const [name, { levels, extras = {} }] of Object.entries(models)) levels.forEach((parts, level) => {
    if (!parts) return;
    // The name is on a parent of its own: compression moves and scales the node that holds the mesh.
    const mesh = out.createMesh(`${name}_${LEVELS[level]}`);
    scene.addChild(out.createNode(`${name}__${LEVELS[level]}`).setExtras(level ? {} : extras).addChild(out.createNode().setMesh(mesh)));
    let triangles = 0;
    for (const p of parts) {
      if (!p.index.length) continue;
      triangles += p.index.length / 3;
      const accessor = (type, array) => out.createAccessor().setType(type).setArray(array).setBuffer(buffer);
      const primitive = out.createPrimitive().setMaterial(materialOf(p)).setIndices(accessor('SCALAR', p.position.length / 3 > 65535 ? p.index : new Uint16Array(p.index)))
        .setAttribute('POSITION', accessor('VEC3', p.position)).setAttribute('NORMAL', accessor('VEC3', p.normal));
      if (p.color) primitive.setAttribute('COLOR_0', accessor('VEC3', p.color.map((c, i) => c * tint[i % 3])));
      else {
        primitive.setAttribute('TEXCOORD_0', accessor('VEC2', p.uv));
        // Ceilings: the light that the sand sends up does not reach that far inside.
        if (ceilings) primitive.setAttribute('COLOR_0', accessor('VEC3', p.normal.map((_, i) => p.normal[i - i % 3 + 1] < -0.5 ? ceilings[i % 3] : 1)));
      }
      mesh.addPrimitive(primitive);
    }
    console.log(name, LEVELS[level], triangles, 'triangles,', mesh.listPrimitives().length, 'materials');
  });
  const wide = new RegExp(`^(${big.join('|') || '-'})$`);
  await out.transform(
    textureCompress({ encoder: sharp, targetFormat: 'webp', pattern: wide, resize: [1024, 1024], quality: 85 }),
    textureCompress({ encoder: sharp, targetFormat: 'webp', pattern: new RegExp(`^(?!(${big.join('|') || '-'})$)`), resize: [size, size], quality: 85 }),
    meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 16, quantizeTexcoord: 14 }),
  );
  const bytes = await io.writeBinary(out);
  await io.write(`public/models/sites/${file}.glb`, out);
  console.log(`${file}.glb`, bytes.length, 'octets');
}

const byMaterial = (parts) => [...Map.groupBy(parts, (p) => p.material).values()].map(merge);

const BUILDS = {
  /** Its front faces -X, on the apron where the access tracks arrive. */
  async station() {
    const parts = (await read('abandoned-gas-station-723841', new Matrix4().makeTranslation(-3, 0.05, 0).multiply(TURN)))
      .filter((p) => !/^Ground_Dirt/.test(p.name)); // the desert is the ground
    // No second road: its paint fills slots of the asphalt, so it becomes asphalt.
    const asphalt = parts.find((p) => p.material.getName() === 'GS_Asphalt').material;
    for (const p of parts.filter((p) => /^Ground_Asphalt/.test(p.name) && /Line/.test(p.material.getName()))) {
      parts.push({ ...filter(p, (c) => c.x <= -13), material: asphalt, uv: Float32Array.from({ length: p.uv.length }, (_, i) => p.position[(i >> 1) * 3 + i % 2 * 2] / 4) });
      p.index = filter(p, (c) => c.x > -13).index;
    }
    const near = byMaterial(parts).map((p) => simplify(p, p.index.length / 3 * 0.45, 0.006));
    const all = weld(merge(await Promise.all(parts.map(painted))));
    await write('station', { station: { levels: [near, [reduce(all, 12000, 0.12)], [reduce(all, 1500, 0.6)]] } }, {
      normals: ['GS_Asphalt', 'GS_Concrete', 'GS_Wall', 'GS_Corrugated', 'GS_Rust', 'GS_PaintRW', 'GS_RollDoor', 'GS_Roof'],
      ceilings: [0.5, 0.58, 0.7],
      big: ['GS_Asphalt', 'GS_Concrete', 'GS_Wall', 'GS_Store', 'GS_PriceSign', 'GS_PumpPanel', 'GS_Brand', 'GS_RollDoor'],
    });
  },

  /** The line runs along Z. `posts` (collisions) and `hooks` (cables) are in the axes of the model. */
  async poles() {
    const SCALE = 1.35, models = {};
    // Middle of each pole in the pack: along the line, across it.
    const PLACES = { 1: [-18.95, 0.89], 2: [24.07, 0.89], 3: [8.45, 0.89], 4: [-4.385, 0.89], 5: [24.14, -12.34], 6: [8.45, -12.36], 7: [-4.97, -12.33] };
    for (const [id, [x, z]] of Object.entries(PLACES)) {
      const base = TURN.clone().scale(new Vector3(SCALE, SCALE, SCALE)).multiply(new Matrix4().makeTranslation(-x, 0, -z));
      const [pole] = (await read('abandoned-street-lights-pack-c853ec', base)).filter((p) => p.name.startsWith(`pillar_0${id}`));
      const points = Array.from({ length: pole.position.length / 3 }, (_, i) => new Vector3().fromArray(pole.position, i * 3));
      const posts = [], insulators = [];
      const round = (v) => v.toArray().map((c) => Math.round(c * 100) / 100);
      for (const triangles of pieces(points, pole.index, 3)) {
        const own = triangles.flat().map((i) => points[i]).sort((a, b) => a.y - b.y);
        const height = own.at(-1).y - own[0].y;
        const middle = (list) => list.reduce((s, v) => s.add(v), new Vector3()).divideScalar(list.length);
        if (height > 5) posts.push([...round(middle(own.slice(0, 24))), ...round(middle(own.slice(-24)))]);
        else if (triangles.length === 44 && height < 0.2 * SCALE && own.every((v) => v.distanceTo(own[0]) < 0.3)) insulators.push(middle(own));
      }
      // Four wires on the top arm and two on the next one, from left to right.
      insulators.sort((a, b) => b.y - a.y);
      const row = (y) => insulators.filter((v) => Math.abs(v.y - y) < 0.15 && v.z < insulators[0].z + 0.2 && v.z > insulators[0].z - 0.2).sort((a, b) => a.x - b.x);
      const top = row(insulators[0].y), next = row(insulators.find((v) => v.y < insulators[0].y - 0.3)?.y ?? NaN);
      const at = (list, shares) => shares.map((s) => round(list[Math.round(s * (list.length - 1))]));
      const hooks = [...at(top, [0, 0.29, 0.71, 1]), ...(next.length ? at(next, [0, 1]) : at(top, [0.14, 0.86]))];
      const lite = weld(await painted(pole));
      models[`pole${id}`] = { extras: { posts, hooks }, levels: [[pole], [reduce(weld(pole), 300, 0.06)], [reduce(lite, 150, 0.12)]] };
    }
    await write('poles', models, { normals: ['pillars'], big: ['pillars'] });
  },

  async ruins() {
    const SCALE = 5.6, models = {}; // storeys of about 2.8 m
    const parts = await read('ruined-buildings-pack-free-download-690edb', new Matrix4().makeScale(SCALE, SCALE, SCALE));
    for (const p of parts) {
      const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
      p.position.forEach((c, k) => { low[k % 3] = Math.min(low[k % 3], c); high[k % 3] = Math.max(high[k % 3], c); });
      const middle = low.map((c, k) => k === 1 ? c : (c + high[k]) / 2);
      p.position = p.position.map((c, k) => c - middle[k % 3]);
      p.size = low.map((c, k) => Math.round((high[k] - c) * 10) / 10);
    }
    const boxes = await facades(parts);
    parts.forEach((p, i) => {
      console.log(`tower${i}`, p.size.join(' × ')); // TOWERS in src/sites.ts
      models[`tower${i}`] = { levels: [[simplify(visible(p), 1000, 0.04)], null, [boxes[i]]] };
    });
    await write('ruins', models, { big: ['Facades'], tint: [1.12, 1, 0.86], ceilings: [0.2, 0.24, 0.3] });
  },

  /** A raw scan of 2.5 million triangles, with the ground around it. Lies along X, wheels on y = 0. */
  async train() {
    const raw = await read('abandoned-train-car-free-raw-scan-920706');
    const base = new Matrix4().makeRotationY(Math.PI / 2 - TRAIN.yaw).multiply(new Matrix4().makeTranslation(-TRAIN.x, -TRAIN.rail, -TRAIN.z)).premultiply(new Matrix4().makeScale(TRAIN.scale, TRAIN.scale, TRAIN.scale));
    let car = weld(merge(raw), 1e-4);
    car = simplify(car, 300000, 0.004);
    const v = new Vector3();
    for (let i = 0; i < car.position.length; i += 3) {
      v.fromArray(car.position, i).applyMatrix4(base).toArray(car.position, i);
      v.fromArray(car.normal, i).transformDirection(base).toArray(car.normal, i);
    }
    const texture = car.material.getBaseColorTexture();
    const { data, info } = await sharp(texture.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const colorAt = (i) => {
      const x = Math.min(info.width - 1, Math.max(0, Math.floor(car.uv[i * 2] * info.width))), y = Math.min(info.height - 1, Math.max(0, Math.floor(car.uv[i * 2 + 1] * info.height)));
      return data.subarray((y * info.width + x) * 3, (y * info.width + x) * 3 + 3);
    };
    // The ground goes, and what the scan made out of the sky above the tank.
    car = filter(car, (c, t) => {
      if (c.y < 0.03 || Math.abs(c.z) > 2 || (c.y < 0.5 && (Math.abs(c.z) > 1.25 || Math.abs(c.x) < 5.2))) return false;
      if (c.y < TRAIN.top) return true;
      if (c.y > TRAIN.top + 0.7) return false;
      const [r, g, b] = colorAt(car.index[t]);
      return b < r * 0.86 && r < 225;
    });
    // On the upper half of the tank, patches of sky and holes become rust again.
    const patch = new Uint8Array(info.width * info.height);
    for (let t = 0; t < car.index.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => car.index[t + k]);
      if (Math.min(car.position[a * 3 + 1], car.position[b * 3 + 1], car.position[c * 3 + 1]) < TRAIN.axis + 0.2) continue;
      const [p, q, r] = [a, b, c].map((i) => [car.uv[i * 2] * info.width, car.uv[i * 2 + 1] * info.height]);
      const area = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
      for (let y = Math.floor(Math.min(p[1], q[1], r[1])) - 1; y <= Math.max(p[1], q[1], r[1]) + 1; y++) for (let x = Math.floor(Math.min(p[0], q[0], r[0])) - 1; x <= Math.max(p[0], q[0], r[0]) + 1; x++) {
        const u = ((x - p[0]) * (r[1] - p[1]) - (y - p[1]) * (r[0] - p[0])) / area, w = ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])) / area;
        if (u > -0.3 && w > -0.3 && u + w < 1.3 && x >= 0 && y >= 0 && x < info.width && y < info.height) patch[y * info.width + x] = 1;
      }
    }
    for (let i = 0; i < patch.length; i++) {
      if (!patch[i]) continue;
      const [r, g, b] = data.subarray(i * 3, i * 3 + 3), light = (r + g + b) / 3;
      const sky = Math.min(1, Math.max(0, (b / Math.max(1, r) - 0.9) / 0.1)), hole = Math.min(1, Math.max(0, (40 - light) / 15)), wrong = Math.max(sky, hole);
      const grain = 0.86 + 0.28 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1) * 0.5 + 0.14 * Math.sin((i % info.width) * 0.21) * Math.sin(Math.floor(i / info.width) * 0.13);
      [150, 86, 58].forEach((c, k) => { data[i * 3 + k] = Math.round(data[i * 3 + k] * (1 - wrong) + c * grain * wrong); });
    }
    const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
    for (const i of car.index) for (let k = 0; k < 3; k++) { const c = car.position[i * 3 + k]; low[k] = Math.min(low[k], c); high[k] = Math.max(high[k], c); }
    console.log('wagon', low.map((c) => c.toFixed(2)).join(' '), '→', high.map((c) => c.toFixed(2)).join(' '));
    // The scan comes with its image in thousands of crumbs, which no simplified mesh can use: take new pictures from five sides.
    const solid = compact(car), PIXELS = 49, [L, T, D] = low.map((c, k) => Math.ceil((high[k] - c) * PIXELS) + 2);
    const VIEWS = [ // towards the viewer, then right and up in the picture
      { cell: { x: 0, y: 0, w: L, h: T }, out: [2, 1], right: [0, 1], up: [1, 1] },
      { cell: { x: 0, y: T, w: L, h: T }, out: [2, -1], right: [0, -1], up: [1, 1] },
      { cell: { x: 0, y: 2 * T, w: L, h: D }, out: [1, 1], right: [0, 1], up: [2, -1] },
      { cell: { x: 0, y: 2 * T + D, w: D, h: T }, out: [0, 1], right: [2, -1], up: [1, 1] },
      { cell: { x: D, y: 2 * T + D, w: D, h: T }, out: [0, -1], right: [2, 1], up: [1, 1] },
    ];
    const canvas = blank(1024, Math.max(1024, 3 * T + D)), { pixels } = canvas;
    const along = (p, i, [axis, sign]) => 1 + PIXELS * (sign > 0 ? p.position[i * 3 + axis] - low[axis] : high[axis] - p.position[i * 3 + axis]);
    for (const { cell, out: towards, right, up } of VIEWS) {
      const flat = Array.from({ length: solid.position.length / 3 }, (_, i) => [along(solid, i, right), cell.h - along(solid, i, up), along(solid, i, towards)]);
      photograph(canvas, solid, flat, cell, { data, info }, () => 1);
    }
    for (let pass = 0; pass < 12; pass++) { // colours spread into the empty pixels
      const before = Buffer.from(pixels);
      for (let i = 0; i < pixels.length; i += 4) {
        if (before[i + 3]) continue;
        const near = [i - 4, i + 4, i - canvas.width * 4, i + canvas.width * 4].filter((j) => before[j + 3]);
        if (!near.length) continue;
        for (let k = 0; k < 3; k++) pixels[i + k] = near.reduce((n, j) => n + before[j + k], 0) / near.length;
        pixels[i + 3] = 255;
      }
    }
    for (let i = 3; i < pixels.length; i += 4) pixels[i] = 255;
    const material = await pictured('Wagon', canvas, 'OPAQUE');
    const plain = weld({ ...solid, color: new Float32Array(solid.position.length).fill(0.5) }, 0.002);
    const levels = [simplify(plain, 22000, 0.03, ['Prune'], 0.5), reduce(plain, 5000, 0.2), reduce(plain, 700, 0.6)].map((p) => {
      // Each triangle uses the picture it faces.
      const ids = new Map(), out = { material, position: [], normal: [], uv: [], index: [] };
      const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
      for (let t = 0; t < p.index.length; t += 3) {
        [a, b, c].forEach((v, k) => v.fromArray(p.position, p.index[t + k] * 3));
        const n = b.sub(a).cross(c.sub(a)).normalize().toArray();
        const score = VIEWS.map(({ out: [axis, sign] }, i) => n[axis] * sign * (i > 2 ? 0.8 : 1)), view = score.indexOf(Math.max(...score)), { cell, right, up } = VIEWS[view];
        for (let k = 0; k < 3; k++) {
          const i = p.index[t + k], key = `${i},${view}`;
          if (!ids.has(key)) {
            ids.set(key, ids.size);
            out.position.push(...p.position.subarray(i * 3, i * 3 + 3));
            out.normal.push(...p.normal.subarray(i * 3, i * 3 + 3));
            out.uv.push((cell.x + along(p, i, right)) / canvas.width, (cell.y + cell.h - along(p, i, up)) / canvas.height);
          }
          out.index.push(ids.get(key));
        }
      }
      return [{ material, position: new Float32Array(out.position), normal: new Float32Array(out.normal), uv: new Float32Array(out.uv), index: new Uint32Array(out.index) }];
    });
    await write('train', { tankcar: { levels } }, { big: ['Wagon'] });
  },
};
/** In the axes of the scan: middle, turn that lays it along the track, top of the rails. Then in metres: axis and top of the tank. */
const TRAIN = { x: -0.17, z: 3.6, yaw: 0.0467, rail: -3.57, scale: 0.9, axis: 2.7, top: 4.5 };

for (const name of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(BUILDS)) await BUILDS[name]();
