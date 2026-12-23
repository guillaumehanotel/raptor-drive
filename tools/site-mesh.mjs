// Mesh tools shared by the build scripts of the scenery: reading, merging, simplifying, writing with levels of detail.
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize, meshopt, textureCompress } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { Matrix4, Vector3 } from 'three';

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const LEVELS = ['near', 'mid', 'far'];

/** Every primitive in world axes. */
export async function read(file, matrix = new Matrix4()) {
  const document = await io.read(file.endsWith('.glb') ? file : `assets/sketchfab/${file}.glb`), parts = [];
  await document.transform(dequantize());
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
      uv: uv ? new Float32Array(uv.getArray()) : new Float32Array(count * 2),
      index: primitive.getIndices() ? new Uint32Array(primitive.getIndices().getArray()) : Uint32Array.from({ length: count }, (_, i) => i),
    });
  }
  return parts;
}

export function merge(parts) {
  const total = (key) => parts.reduce((n, p) => n + p[key].length, 0);
  const out = { material: parts[0].material, index: new Uint32Array(total('index')) };
  for (const key of ['position', 'normal', 'uv', 'color', 'wear']) if (parts[0][key]) out[key] = new Float32Array(total(key));
  let vertices = 0, triangles = 0;
  for (const p of parts) {
    for (const [key, width] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3], ['wear', 1]]) if (out[key]) out[key].set(p[key], vertices * width);
    out.index.set(p.index.map((i) => i + vertices), triangles);
    vertices += p.position.length / 3;
    triangles += p.index.length;
  }
  return out;
}

/** Keeps the triangles whose centre passes. */
export function filter(p, passes) {
  const kept = [], c = new Vector3(), v = new Vector3();
  for (let t = 0; t < p.index.length; t += 3) {
    c.set(0, 0, 0);
    for (let k = 0; k < 3; k++) c.add(v.fromArray(p.position, p.index[t + k] * 3));
    if (passes(c.divideScalar(3), t)) kept.push(p.index[t], p.index[t + 1], p.index[t + 2]);
  }
  return { ...p, index: new Uint32Array(kept) };
}

/** One vertex per place, so that hard edges no longer stop the simplifier. Seams stay when the texture is still needed. */
export function weld(p, step = 1e-3) {
  const ids = new Map(), map = new Uint32Array(p.position.length / 3), first = [];
  for (let i = 0; i < map.length; i++) {
    const key = [0, 1, 2].map((k) => Math.round(p.position[i * 3 + k] / step)).join() + (p.color ? '' : `,${p.uv[i * 2].toFixed(4)},${p.uv[i * 2 + 1].toFixed(4)}`);
    if (!ids.has(key)) { ids.set(key, first.length); first.push(i); }
    map[i] = ids.get(key);
  }
  const out = { material: p.material, index: p.index.map((i) => map[i]) };
  for (const [key, width] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3], ['wear', 1]]) {
    if (p[key]) out[key] = Float32Array.from({ length: first.length * width }, (_, k) => p[key][first[Math.floor(k / width)] * width + k % width]);
  }
  return out;
}

/** For the distance: down to `count` whatever it takes, shading and texture come second. */
export function reduce(p, count, error) {
  const lean = simplify(p, count, error, ['Prune'], 0.02);
  if (lean.index.length / 3 < count * 1.4) return lean;
  const [index] = MeshoptSimplifier.simplifySloppy(lean.index, lean.position, 3, null, Math.floor(count) * 3, 1);
  return compact({ ...lean, index });
}

/** Fewer triangles: down to `count`, moving nothing by more than `error` metres. */
export function simplify(p, count, error, flags = [], care = 1) {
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
export function compact(p) {
  const index = p.index.slice(), [remap, used] = MeshoptSimplifier.compactMesh(index), out = { material: p.material, index };
  for (const [key, width] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3], ['wear', 1]]) {
    if (!p[key]) continue;
    out[key] = new Float32Array(used * width);
    remap.forEach((to, from) => { if (to < used) out[key].set(p[key].subarray(from * width, (from + 1) * width), to * width); });
  }
  return out;
}

const linear = (c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
/** The colour of the texture, blurred, at each vertex: far away one plain material draws the whole model. */
export async function painted(p) {
  const factor = p.material.getBaseColorFactor(), image = p.material.getBaseColorTexture()?.getImage();
  const size = 16, pixels = image && await sharp(image).flatten().resize(size, size, { fit: 'fill' }).removeAlpha().raw().toBuffer();
  const color = new Float32Array(p.position.length);
  for (let i = 0; i < color.length / 3; i++) {
    const [u, v] = [p.uv[i * 2], p.uv[i * 2 + 1]].map((c) => Math.min(size - 1, Math.floor((c - Math.floor(c)) * size)));
    for (let k = 0; k < 3; k++) color[i * 3 + k] = factor[k] * (pixels ? linear(pixels[(v * size + u) * 3 + k] / 255) : 1);
  }
  return { ...p, color };
}

export const blank = (width, height) => ({ width, height, pixels: Buffer.alloc(width * height * 4), depth: new Float32Array(width * height).fill(-Infinity) });
/** What write() needs from a material, around a canvas. */
export async function pictured(name, { pixels, width, height }, mode) {
  const png = await sharp(pixels, { raw: { width, height, channels: 4 } }).png().toBuffer();
  const texture = { getImage: () => png, getMimeType: () => 'image/png' };
  return { getName: () => name, getBaseColorFactor: () => [1, 1, 1, 1], getBaseColorTexture: () => texture, getNormalTexture: () => null, getAlphaMode: () => mode, getDoubleSided: () => true };
}
/** Draws a textured model into a cell of the canvas. `flat`: x and y in pixels of the cell and nearness, for each vertex. */
export function photograph({ pixels, depth, width }, p, flat, cell, { data, info }, shadeOf) {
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
export function visible(p, { size = 420, least = 3 } = {}) {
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

/** Writes `models`: { name: { levels: [parts, parts, parts], extras } }. A part with `color` needs no texture. */
export async function write(file, models, { normals = [], big = [], size = 512, tint = [1, 1, 1], ceilings = null } = {}) {
  const out = new Document(), buffer = out.createBuffer(), scene = out.createScene(), made = new Map();
  const materialOf = (p) => {
    const key = p.wear ? 'Weathered' : p.color ? 'Painted' : p.material.getName();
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
      if (p.wear) primitive.setAttribute('COLOR_0', accessor('VEC4', Float32Array.from({ length: p.wear.length * 4 }, (_, i) => i % 4 === 3 ? p.wear[i >> 2] : p.color[(i >> 2) * 3 + i % 4])));
      else if (p.color) primitive.setAttribute('COLOR_0', accessor('VEC3', p.color.map((c, i) => c * tint[i % 3])));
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

export const byMaterial = (parts) => [...Map.groupBy(parts, (p) => p.material).values()].map(merge);
