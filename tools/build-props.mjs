// Downloads the Poly Haven models (CC0) and turns them into public/models/props.glb:
// for each prop a detailed mesh seen up close and a light one for the distance.
// Usage: node tools/build-props.mjs [cache folder]
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTTextureWebP } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const CACHE = process.argv[2] ?? 'node_modules/.cache/props';
const OUTPUT = 'public/models/props.glb';

// near / far: triangles wanted. nodes: part of the file to keep (everything when missing).
// leaves: parts made of many loose pieces, thinned out instead of simplified.
const PROPS = [
  { name: 'quiver_a', asset: 'quiver_tree_01', near: 9000, far: 900, leaves: /leaf/, texture: 1024 },
  { name: 'quiver_b', asset: 'quiver_tree_02', near: 7000, far: 700, texture: 1024 },
  { name: 'dead_trunk', asset: 'dead_quiver_trunk', near: 2500, far: 250, texture: 512 },
  { name: 'dead_branch', asset: 'dead_quiver_branch_01', near: 2500, far: 300, texture: 512 },
  { name: 'bush_a', asset: 'wild_rooibos_bush', nodes: /_a$/, near: 3600, far: 600, leaves: /leaves|twigs/, alpha: true, texture: 512 },
  { name: 'bush_b', asset: 'wild_rooibos_bush', nodes: /_b$/, near: 2600, far: 500, leaves: /leaves|twigs/, alpha: true, texture: 512 },
  { name: 'searsia_a', asset: 'searsia_lucida', nodes: /_c_LOD0$/, near: 8000, far: 900, leaves: /leaves|twigs/, alpha: true, texture: 1024 },
  { name: 'searsia_b', asset: 'searsia_lucida', nodes: /_d_LOD0$/, near: 6000, far: 700, leaves: /leaves|twigs/, alpha: true, texture: 1024 },
  ...[2, 3, 4, 5, 6].map((n) => ({ name: `boulder_${n}`, asset: `namaqualand_boulder_0${n}`, near: 2600, far: 220, texture: 1024 })),
  { name: 'barrel', asset: 'barrel_03', near: 1500, texture: 512 },
  { name: 'tire', asset: 'old_tyre', near: 1400, texture: 512 },
  { name: 'jerrycan', asset: 'metal_jerrycan_green', near: 1500, texture: 512 },
  { name: 'crate', asset: 'wooden_crate_02', near: 1800, texture: 512 },
];

async function download(asset, withAlpha) {
  const folder = join(CACHE, asset);
  const get = async (url, path) => {
    const file = join(folder, path);
    if (existsSync(file)) return;
    const response = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!response.ok) throw new Error(`${response.status} ${url}`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, Buffer.from(await response.arrayBuffer()));
  };
  const files = await (await fetch(`https://api.polyhaven.com/files/${asset}`, { headers: { 'User-Agent': 'Mozilla/5.0' } })).json();
  const gltf = files.gltf['1k'].gltf;
  await get(gltf.url, `${asset}.gltf`);
  for (const [path, { url }] of Object.entries(gltf.include)) {
    if (path.includes('..') || path.startsWith('/')) throw new Error(`Unexpected path ${path}`);
    await get(url, path);
  }
  if (withAlpha) await get(files.Alpha['1k'].png.url, 'alpha.png');
  return folder;
}

/** One triangle soup per source primitive, in the space of its node (origin at the foot). */
function readParts(document, nodes) {
  const parts = [];
  for (const node of document.getRoot().listNodes()) {
    if (!node.getMesh() || (nodes && !nodes.test(node.getName()))) continue;
    const move = nodes ? [0, 0, 0] : node.getTranslation();
    const [qx, qy, qz, qw] = node.getRotation();
    const turn = ([x, y, z]) => {
      const [tx, ty, tz] = [2 * (qy * z - qz * y), 2 * (qz * x - qx * z), 2 * (qx * y - qy * x)];
      return [x + qw * tx + qy * tz - qz * ty, y + qw * ty + qz * tx - qx * tz, z + qw * tz + qx * ty - qy * tx];
    };
    for (const primitive of node.getMesh().listPrimitives()) {
      const read = (name, size) => {
        const accessor = primitive.getAttribute(name);
        const out = new Float32Array(accessor.getCount() * size);
        for (let i = 0; i < accessor.getCount(); i++) out.set(accessor.getElement(i, []), i * size);
        return out;
      };
      const position = read('POSITION', 3);
      const normal = read('NORMAL', 3);
      for (let i = 0; i < position.length; i += 3) {
        const p = turn(position.subarray(i, i + 3));
        position.set([p[0] + move[0], p[1] + move[1], p[2] + move[2]], i);
        normal.set(turn(normal.subarray(i, i + 3)), i);
      }
      parts.push({
        material: primitive.getMaterial(), position, normal, uv: read('TEXCOORD_0', 2),
        index: new Uint32Array(primitive.getIndices().getArray()),
      });
    }
  }
  if (!parts.length) throw new Error('No mesh found');
  return parts;
}

const triangles = (part) => part.index.length / 3;

function simplify(part, target, rough) {
  if (triangles(part) <= target) return part;
  const count = Math.floor(target) * 3;
  let [index] = MeshoptSimplifier.simplifyWithAttributes(
    part.index, part.position, 3, part.normal, 3, [0.3, 0.3, 0.3], null, count, 1, rough ? ['Prune', 'Permissive'] : ['Prune'],
  );
  if (index.length > count * 1.4) [index] = MeshoptSimplifier.simplifySloppy(part.index, part.position, 3, null, count, 1);
  return { ...part, index };
}

/** Keeps some of the loose pieces (leaves, twigs) and enlarges them, so the plant stays as dense. */
function thin(part, target) {
  if (triangles(part) <= target) return part;
  const { position, index } = part;
  const byPlace = new Map();
  const parent = Array.from({ length: position.length / 3 }, (_, i) => {
    const key = `${position[i * 3].toFixed(5)},${position[i * 3 + 1].toFixed(5)},${position[i * 3 + 2].toFixed(5)}`;
    if (!byPlace.has(key)) byPlace.set(key, i);
    return byPlace.get(key);
  });
  const root = (i) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  for (let t = 0; t < index.length; t += 3) {
    parent[root(index[t + 1])] = root(index[t]);
    parent[root(index[t + 2])] = root(index[t]);
  }
  const pieces = new Map();
  for (let t = 0; t < index.length; t += 3) {
    const key = root(index[t]);
    if (!pieces.has(key)) pieces.set(key, []);
    pieces.get(key).push(index[t], index[t + 1], index[t + 2]);
  }
  const share = target / triangles(part);
  const grow = Math.min(1 / Math.sqrt(share), 3.2);
  const moved = position.slice();
  const kept = [];
  let due = 0;
  for (const piece of pieces.values()) {
    due += share;
    if (due < 1) continue;
    due -= 1;
    const own = [...new Set(piece)];
    const center = [0, 1, 2].map((a) => own.reduce((sum, i) => sum + position[i * 3 + a], 0) / own.length);
    for (const i of own) for (let a = 0; a < 3; a++) moved[i * 3 + a] = center[a] + (position[i * 3 + a] - center[a]) * grow;
    for (const i of piece) kept.push(i);
  }
  return { ...part, position: moved, index: new Uint32Array(kept) };
}

/** Shares the triangles between the parts, wood first, then joins the ones that use the same image. */
function lighten(parts, target, leaves, far) {
  const total = parts.reduce((sum, part) => sum + triangles(part), 0);
  return parts.map((part) => {
    const loose = leaves?.test(part.material.getName());
    const solids = parts.filter((p) => !leaves?.test(p.material.getName())).reduce((sum, p) => sum + triangles(p), 0);
    const share = leaves ? (loose ? (0.65 * triangles(part)) / (total - solids) : (0.35 * triangles(part)) / solids) : triangles(part) / total;
    const wanted = Math.max(8, target * share);
    if (!loose) return simplify(part, wanted, far);
    // Thick leaves are simplified first, flat ones already are two triangles.
    return thin(simplify(part, wanted * 2.5, true), wanted);
  });
}

function compact(parts) {
  const out = { position: [], normal: [], uv: [], index: [] };
  for (const part of parts) {
    const places = new Map();
    for (const i of part.index) {
      if (!places.has(i)) {
        places.set(i, out.position.length / 3);
        out.position.push(...part.position.subarray(i * 3, i * 3 + 3));
        out.normal.push(...part.normal.subarray(i * 3, i * 3 + 3));
        out.uv.push(...part.uv.subarray(i * 2, i * 2 + 2));
      }
      out.index.push(places.get(i));
    }
  }
  return out;
}

await MeshoptSimplifier.ready;
MeshoptSimplifier.useExperimentalFeatures = true;
const result = new Document();
const buffer = result.createBuffer();
const scene = result.createScene('props');
result.createExtension(EXTTextureWebP).setRequired(true);
const materials = new Map();

async function materialFor(prop, source, folder) {
  const color = source.getBaseColorTexture();
  const key = `${prop.asset}/${color.getURI()}`;
  if (materials.has(key)) return materials.get(key);
  const size = prop.texture;
  let image = sharp(color.getImage()).resize(size, size);
  if (prop.alpha) {
    const alpha = await sharp(join(folder, 'alpha.png')).resize(size, size).greyscale().toColourspace('b-w').raw().toBuffer();
    image = sharp(await image.removeAlpha().png().toBuffer()).joinChannel(alpha, { raw: { width: size, height: size, channels: 1 } });
  }
  const texture = (name, bytes) => result.createTexture(name).setMimeType('image/webp').setImage(bytes);
  const material = result.createMaterial(key).setRoughnessFactor(0.9).setMetallicFactor(0)
    .setBaseColorTexture(texture(`${key} color`, await image.webp({ quality: 82 }).toBuffer()))
    .setNormalTexture(texture(`${key} normal`, await sharp(source.getNormalTexture().getImage()).resize(size / 2, size / 2).webp({ quality: 85 }).toBuffer()));
  if (prop.alpha) material.setAlphaMode('MASK').setAlphaCutoff(0.4).setDoubleSided(true);
  else if (prop.leaves && prop.leaves.test(source.getName())) material.setDoubleSided(true);
  materials.set(key, material);
  return material;
}

for (const prop of PROPS) {
  const folder = await download(prop.asset, prop.alpha);
  const parts = readParts(await new NodeIO().read(join(folder, `${prop.asset}.gltf`)), prop.nodes);
  const report = [`${prop.name}: ${parts.reduce((sum, p) => sum + triangles(p), 0)}`];
  for (const level of ['near', 'far']) {
    if (!prop[level]) continue;
    const light = lighten(parts, prop[level], prop.leaves, level === 'far');
    const groups = new Map();
    for (const part of light) {
      const material = await materialFor(prop, part.material, folder);
      groups.set(material, [...(groups.get(material) ?? []), part]);
    }
    const mesh = result.createMesh(`${prop.name}_${level}`);
    let count = 0;
    for (const [material, group] of groups) {
      const { position, normal, uv, index } = compact(group);
      count += index.length / 3;
      const accessor = (type, array) => result.createAccessor().setType(type).setArray(array).setBuffer(buffer);
      mesh.addPrimitive(result.createPrimitive().setMaterial(material)
        .setAttribute('POSITION', accessor('VEC3', new Float32Array(position)))
        .setAttribute('NORMAL', accessor('VEC3', new Float32Array(normal)))
        .setAttribute('TEXCOORD_0', accessor('VEC2', new Float32Array(uv)))
        .setIndices(accessor('SCALAR', position.length / 3 < 65536 ? new Uint16Array(index) : new Uint32Array(index))));
    }
    scene.addChild(result.createNode(`${prop.name}_${level}`).setMesh(mesh));
    report.push(`${level} ${count}`);
  }
  console.log(report.join(' -> '));
}
await new NodeIO().registerExtensions([EXTTextureWebP]).write(OUTPUT, result);
console.log(OUTPUT, (statSync(OUTPUT).size / 1e6).toFixed(1), 'MB');
