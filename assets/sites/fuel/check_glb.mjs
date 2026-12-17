// Independent check of the exported GLBs (no Blender): nodes, primitives, triangles, vertices,
// attributes, materials, textures (size, alpha) and geometry bytes. Usage: node check_glb.mjs export/*.glb
import { readFileSync } from 'node:fs';

function png(buf) {
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20), type = buf[25];
  return { w, h, alpha: type === 4 || type === 6 };
}
const report = {};
for (const file of process.argv.slice(2)) {
  const b = readFileSync(file);
  const jsonLen = b.readUInt32LE(12);
  const g = JSON.parse(b.subarray(20, 20 + jsonLen).toString());
  const bin = b.subarray(20 + jsonLen + 8);
  const imageViews = new Set((g.images || []).map(i => i.bufferView));
  const geometryBytes = g.bufferViews.reduce((s, v, i) => s + (imageViews.has(i) ? 0 : v.byteLength), 0);
  const nodes = (g.nodes || []).filter(n => n.mesh !== undefined).map(n => {
    const m = g.meshes[n.mesh];
    let tris = 0, verts = 0; const attrs = new Set(); const bounds = [];
    for (const p of m.primitives) {
      tris += g.accessors[p.indices].count / 3;
      const pos = g.accessors[p.attributes.POSITION];
      verts += pos.count; bounds.push({ min: pos.min.map(v => +v.toFixed(2)), max: pos.max.map(v => +v.toFixed(2)) });
      Object.keys(p.attributes).forEach(a => attrs.add(a));
    }
    return { node: n.name, translation: n.translation || [0, 0, 0], rotation: n.rotation || null, primitives: m.primitives.length,
      triangles: tris, vertices: verts, attributes: [...attrs], bounds: bounds[0] };
  });
  const images = (g.images || []).map(im => {
    const v = g.bufferViews[im.bufferView];
    return { name: im.name, mime: im.mimeType, ...png(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)) };
  });
  report[file.split('/').pop()] = { bytes: b.length, geometryBytes, materials: (g.materials || []).map(m => ({ name: m.name, alphaMode: m.alphaMode || 'OPAQUE' })),
    images, nodes };
}
console.log(JSON.stringify(report, null, 1));
