import { Document, NodeIO, type Material } from '@gltf-transform/core';
import sharp from 'sharp';
import { skin, type Shape, type Skin } from '../../src/architecture/clay';

/**
 * From clay to a model for the game: the light surface of a shape, laid flat, and every point of its texture painted from
 * where it stands on the detailed one. Seams, rivets and dents cost no triangle; rust goes to the edges by itself.
 */
export type RGB = [number, number, number];
export interface Spot {
  x: number; y: number; z: number;
  /** Outward, on the detailed shape. */
  nx: number; ny: number; nz: number;
  /** 1 = in the open, 0 = at the bottom of a corner. */
  open: number;
  /** 1 on a sharp ridge. */
  edge: number;
}
export interface Coat { color: RGB; rough: number; metal?: number }
export interface Piece {
  /** Of its material: the game knows some of them (lights.ts, dirt.ts). */
  material: string;
  shape: Shape;
  /** The same with what is too small for triangles. */
  fine?: Shape;
  cell: number;
  error?: number;
  paint(spot: Spot): Coat;
}
export interface Node { name: string; at?: [number, number, number]; turn?: [number, number, number, number]; pieces: Piece[]; extras?: Record<string, unknown>; /** Drawn again from another node. */ like?: string }

export const rgb = (hex: number): RGB => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
export const mix = (a: RGB, b: RGB, t: number): RGB => { const k = t < 0 ? 0 : t > 1 ? 1 : t; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
export const smooth = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const AXES: [number, number, number][] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
/** The two directions of a sheet that faces an axis: u to the right, v down. */
const SHEET: [[number, number, number], [number, number, number]][] = [[[0, 0, -1], [0, -1, 0]], [[0, 0, 1], [0, -1, 0]], [[1, 0, 0], [0, 0, 1]], [[1, 0, 0], [0, 0, -1]], [[1, 0, 0], [0, -1, 0]], [[-1, 0, 0], [0, -1, 0]]];
interface Chart { piece: number; way: number; triangles: number[]; box: [number, number, number, number]; x: number; y: number; w: number; h: number }

/** Neighbours that look the same way make one sheet; crumbs join the sheet beside them. */
function unfold(mesh: Skin, piece: number): Chart[] {
  const { position: p, index } = mesh, n = index.length / 3, way = new Uint8Array(n), area = new Float64Array(n), sides = new Map<string, number[]>();
  const names = new Map<string, number>(), id = (v: number) => { const key = `${Math.round(p[v * 3] * 2e4)},${Math.round(p[v * 3 + 1] * 2e4)},${Math.round(p[v * 3 + 2] * 2e4)}`; let k = names.get(key); if (k === undefined) names.set(key, (k = names.size)); return k; };
  const next: number[][] = Array.from({ length: n }, () => []);
  for (let t = 0; t < n; t++) {
    const [a, b, c] = [index[t * 3], index[t * 3 + 1], index[t * 3 + 2]], u = [0, 1, 2].map((k) => p[b * 3 + k] - p[a * 3 + k]), v = [0, 1, 2].map((k) => p[c * 3 + k] - p[a * 3 + k]);
    const m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    area[t] = Math.hypot(m[0], m[1], m[2]) / 2;
    let best = -Infinity;
    AXES.forEach((axis, k) => { const d = m[0] * axis[0] + m[1] * axis[1] + m[2] * axis[2]; if (d > best) { best = d; way[t] = k; } });
    const ids = [id(a), id(b), id(c)];
    for (let e = 0; e < 3; e++) { const x = ids[e], y = ids[(e + 1) % 3], key = x < y ? `${x}_${y}` : `${y}_${x}`; const list = sides.get(key); if (list) list.push(t); else sides.set(key, [t]); }
  }
  for (const list of sides.values()) if (list.length === 2) { next[list[0]].push(list[1]); next[list[1]].push(list[0]); }
  let charts: Chart[] = [];
  for (let round = 0; round < 6; round++) {
    const seen = new Uint8Array(n);
    charts = [];
    let moved = false;
    for (let t = 0; t < n; t++) if (!seen[t]) {
      const list = [t], own = way[t], around = new Map<number, number>();
      let size = 0;
      seen[t] = 1;
      for (let k = 0; k < list.length; k++) { size += area[list[k]]; for (const o of next[list[k]]) if (way[o] === own) { if (!seen[o]) { seen[o] = 1; list.push(o); } } else around.set(way[o], (around.get(way[o]) ?? 0) + 1); }
      charts.push({ piece, way: own, triangles: list, box: [0, 0, 0, 0], x: 0, y: 0, w: 0, h: 0 });
      if (round < 5 && size < 0.0025 && around.size) { const to = [...around].sort((a, b) => b[1] - a[1])[0][0]; if (to !== (own ^ 1)) { for (const o of list) way[o] = to; moved = true; } }
    }
    if (!moved) break;
  }
  for (const chart of charts) {
    const [u, v] = SHEET[chart.way], box = [Infinity, Infinity, -Infinity, -Infinity];
    for (const t of chart.triangles) for (let k = 0; k < 3; k++) { const i = index[t * 3 + k] * 3, a = p[i] * u[0] + p[i + 1] * u[1] + p[i + 2] * u[2], b = p[i] * v[0] + p[i + 1] * v[1] + p[i + 2] * v[2]; box[0] = Math.min(box[0], a); box[1] = Math.min(box[1], b); box[2] = Math.max(box[2], a); box[3] = Math.max(box[3], b); }
    chart.box = box as Chart['box'];
  }
  return charts;
}
const PAD = 4;
/** Shelf after shelf, the tall ones first. False when they do not fit. */
function pack(charts: Chart[], size: number, density: number): boolean {
  for (const c of charts) { c.w = Math.ceil((c.box[2] - c.box[0]) * density) + PAD * 2; c.h = Math.ceil((c.box[3] - c.box[1]) * density) + PAD * 2; if (c.w > size) return false; }
  // A skyline: each goes where it lies lowest.
  const line = new Int32Array(size);
  for (const c of [...charts].sort((a, b) => b.h - a.h || b.w - a.w)) {
    let best = Infinity, at = 0;
    for (let x = 0; x + c.w <= size; x += 4) { let top = 0; for (let k = x; k < x + c.w && top < best; k += 2) if (line[k] > top) top = line[k]; if (top < best) { best = top; at = x; } }
    if (best + c.h > size) return false;
    c.x = at; c.y = best;
    line.fill(best + c.h, at, at + c.w);
  }
  return true;
}

export interface Atlas { size: number; /** Names of the pieces' materials that share it. */ }
/** Writes the model. One texture sheet for each material. */
export async function bake(file: string, nodes: Node[], sizes: Record<string, number>, log = console.log): Promise<void> {
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
  interface Part { node: Node; piece: Piece; mesh: Skin; charts: Chart[] }
  const parts: Part[] = [];
  for (const node of nodes) for (const piece of node.pieces) { const [mesh] = skin(piece.shape, { cell: piece.cell, error: piece.error ?? piece.cell * 0.08 }); parts.push({ node, piece, mesh, charts: [] }); }
  const materials = new Map<string, Material>(), made = new Map<string, ReturnType<Document['createMesh']>>();
  for (const name of new Set(parts.map((part) => part.piece.material))) {
    const own = parts.filter((part) => part.piece.material === name), size = sizes[name] ?? 512, charts: Chart[] = [];
    own.forEach((part, k) => { part.charts = unfold(part.mesh, k); charts.push(...part.charts); });
    let low = 1, high = 4000;
    while (high / low > 1.01) { const middle = Math.sqrt(low * high); if (pack(charts, size, middle)) low = middle; else high = middle; }
    pack(charts, size, low);
    log(`${name}: ${own.reduce((sum, part) => sum + part.mesh.index.length / 3, 0)} triangles, ${charts.length} feuilles, ${low.toFixed(0)} points/m`);
    const color = Buffer.alloc(size * size * 3), orm = Buffer.alloc(size * size * 3), bump = Buffer.alloc(size * size * 3), full = new Uint8Array(size * size);
    for (let k = 0; k < size * size; k++) { bump[k * 3] = bump[k * 3 + 1] = 128; bump[k * 3 + 2] = 255; }
    own.forEach((part, k) => {
      const { mesh: { position: p, normal: q, index }, piece } = part, fine = piece.fine ?? piece.shape;
      for (const chart of charts) if (chart.piece === k) {
        const [u, v] = SHEET[chart.way], ox = chart.x + PAD - chart.box[0] * low, oy = chart.y + PAD - chart.box[1] * low;
        for (const t of chart.triangles) {
          const i = [index[t * 3] * 3, index[t * 3 + 1] * 3, index[t * 3 + 2] * 3], X = i.map((a) => (p[a] * u[0] + p[a + 1] * u[1] + p[a + 2] * u[2]) * low + ox), Y = i.map((a) => (p[a] * v[0] + p[a + 1] * v[1] + p[a + 2] * v[2]) * low + oy);
          const flat = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]);
          if (Math.abs(flat) < 1e-9) continue;
          const c = [0, 1, 2].map((a) => (p[i[0] + a] + p[i[1] + a] + p[i[2] + a]) / 3), r = Math.max(...i.map((a) => Math.hypot(p[a] - c[0], p[a + 1] - c[1], p[a + 2] - c[2])));
          const near = fine.focus(c[0], c[1], c[2], r + 0.05), wide = fine.focus(c[0], c[1], c[2], r + 0.34);
          const x0 = Math.max(0, Math.floor(Math.min(...X) - 0.5)), x1 = Math.min(size - 1, Math.ceil(Math.max(...X) + 0.5)), y0 = Math.max(0, Math.floor(Math.min(...Y) - 0.5)), y1 = Math.min(size - 1, Math.ceil(Math.max(...Y) + 0.5));
          for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
            const px = x + 0.5, py = y + 0.5, b = ((px - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (py - Y[0])) / flat, d = ((X[1] - X[0]) * (py - Y[0]) - (px - X[0]) * (Y[1] - Y[0])) / flat, a = 1 - b - d, at = y * size + x;
            const inside = a >= -1e-4 && b >= -1e-4 && d >= -1e-4;
            if (!inside && (full[at] || Math.min(a, b, d) < -0.4)) continue;
            if (full[at] === 2) continue;
            full[at] = inside ? 2 : 1;
            const three = (from: Float32Array): number[] => [0, 1, 2].map((e) => from[i[0] + e] * a + from[i[1] + e] * b + from[i[2] + e] * d), at3 = three(p), base = three(q), long = Math.hypot(base[0], base[1], base[2]) || 1;
            for (let e = 0; e < 3; e++) base[e] /= long;
            // On the detailed surface, right under or over the light one.
            const gap = Math.max(-0.02, Math.min(0.02, near.d(at3[0], at3[1], at3[2])));
            for (let e = 0; e < 3; e++) at3[e] -= base[e] * gap;
            const h = 0.0016, [sx, sy, sz] = at3, g = [near.d(sx + h, sy, sz) - near.d(sx - h, sy, sz), near.d(sx, sy + h, sz) - near.d(sx, sy - h, sz), near.d(sx, sy, sz + h) - near.d(sx, sy, sz - h)], gl = Math.hypot(g[0], g[1], g[2]) || 1;
            for (let e = 0; e < 3; e++) g[e] /= gl;
            if (g[0] * base[0] + g[1] * base[1] + g[2] * base[2] < 0.1) for (let e = 0; e < 3; e++) g[e] = base[e];
            let open = 1;
            for (const [far, share] of [[0.012, 0.16], [0.04, 0.2], [0.11, 0.26], [0.28, 0.3]]) { const e = wide.d(sx + base[0] * far, sy + base[1] * far, sz + base[2] * far); if (e < far) open -= share * (1 - Math.max(0, e) / far); }
            const inner = near.d(sx - g[0] * 0.022, sy - g[1] * 0.022, sz - g[2] * 0.022), edge = Math.min(1, Math.max(0, (1 + inner / 0.022) * 1.7 - 0.1));
            const coat = piece.paint({ x: sx, y: sy, z: sz, nx: g[0], ny: g[1], nz: g[2], open, edge }), o = at * 3;
            for (let e = 0; e < 3; e++) color[o + e] = Math.max(0, Math.min(255, coat.color[e]));
            orm[o] = 255 * open; orm[o + 1] = 255 * Math.min(1, Math.max(0.05, coat.rough)); orm[o + 2] = 255 * (coat.metal ?? 0);
            // In the axes of the sheet, as three.js finds them again from the places on the picture.
            const tangent = u.map((e, j) => e - base[j] * (u[0] * base[0] + u[1] * base[1] + u[2] * base[2])), up = v.map((e, j) => -(e - base[j] * (v[0] * base[0] + v[1] * base[1] + v[2] * base[2])));
            const tl = Math.hypot(...tangent) || 1, ul = Math.hypot(...up) || 1, n3 = [(g[0] * tangent[0] + g[1] * tangent[1] + g[2] * tangent[2]) / tl, (g[0] * up[0] + g[1] * up[1] + g[2] * up[2]) / ul, g[0] * base[0] + g[1] * base[1] + g[2] * base[2]], nl = Math.hypot(...n3) || 1;
            for (let e = 0; e < 3; e++) bump[o + e] = Math.max(0, Math.min(255, 127.5 + (127.5 * n3[e]) / nl));
          }
        }
      }
    });
    // The paint goes a little beyond each sheet: no light line along the seams.
    for (let turn = 0; turn < PAD; turn++) { const was = full.slice(); for (let y = 1; y < size - 1; y++) for (let x = 1; x < size - 1; x++) { const at = y * size + x; if (was[at]) continue; for (const o of [at - 1, at + 1, at - size, at + size]) if (was[o]) { for (const from of [color, orm, bump]) for (let e = 0; e < 3; e++) from[at * 3 + e] = from[o * 3 + e]; full[at] = 1; break; } } }
    const picture = async (data: Buffer, label: string) => doc.createTexture(`${name}-${label}`).setMimeType('image/png').setImage(new Uint8Array(await sharp(data, { raw: { width: size, height: size, channels: 3 } }).png().toBuffer()));
    const ormTexture = await picture(orm, 'orm');
    materials.set(name, doc.createMaterial(name).setBaseColorTexture(await picture(color, 'color')).setMetallicRoughnessTexture(ormTexture).setOcclusionTexture(ormTexture).setNormalTexture(await picture(bump, 'normal')).setRoughnessFactor(1).setMetallicFactor(1));
    // A point on the border of two sheets is drawn once in each.
    own.forEach((part, k) => {
      const { mesh: { position: p, normal: q, index } } = part, position: number[] = [], normal: number[] = [], uv: number[] = [], out: number[] = [];
      for (const chart of charts) if (chart.piece === k) {
        const [u, v] = SHEET[chart.way], ox = chart.x + PAD - chart.box[0] * low, oy = chart.y + PAD - chart.box[1] * low, seen = new Map<number, number>();
        for (const t of chart.triangles) for (let e = 0; e < 3; e++) {
          const a = index[t * 3 + e];
          let to = seen.get(a);
          if (to === undefined) { seen.set(a, (to = position.length / 3)); const i = a * 3; position.push(p[i], p[i + 1], p[i + 2]); normal.push(q[i], q[i + 1], q[i + 2]); uv.push(((p[i] * u[0] + p[i + 1] * u[1] + p[i + 2] * u[2]) * low + ox) / size, ((p[i] * v[0] + p[i + 1] * v[1] + p[i + 2] * v[2]) * low + oy) / size); }
          out.push(to);
        }
      }
      const list = (type: 'VEC3' | 'VEC2' | 'SCALAR', array: Float32Array | Uint32Array) => doc.createAccessor().setType(type).setArray(array as Float32Array<ArrayBuffer>).setBuffer(buffer);
      let mesh = made.get(part.node.name);
      if (!mesh) made.set(part.node.name, (mesh = doc.createMesh(part.node.name)));
      mesh.addPrimitive(doc.createPrimitive().setAttribute('POSITION', list('VEC3', new Float32Array(position))).setAttribute('NORMAL', list('VEC3', new Float32Array(normal))).setAttribute('TEXCOORD_0', list('VEC2', new Float32Array(uv))).setIndices(list('SCALAR', new Uint32Array(out))).setMaterial(materials.get(name)!));
    });
  }
  for (const node of nodes) { const one = doc.createNode(node.name).setTranslation(node.at ?? [0, 0, 0]).setRotation(node.turn ?? [0, 0, 0, 1]).setExtras(node.extras ?? {}), mesh = made.get(node.like ?? node.name); if (mesh) one.setMesh(mesh); scene.addChild(one); }
  await new NodeIO().write(file, doc);
}
