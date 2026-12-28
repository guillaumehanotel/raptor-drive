import { MeshoptDecoder } from 'meshoptimizer/decoder';
import * as THREE from 'three';
import type { Lamp } from '../mesh';
import type { Tile } from '../tiles';

/** Whoever unpacks may do it at once. */
await MeshoptDecoder.ready;

/** Triangles of one kind, as a `Builder` holds them or as they come out of a file: bytes there, 0..255 for 0..1. */
export interface Drawn {
  position: ArrayLike<number>; normal: ArrayLike<number>; tint: ArrayLike<number>; traits: ArrayLike<number>; cavity: ArrayLike<number>;
  index: ArrayLike<number>; marks: ArrayLike<number>; root: ArrayLike<number>;
  readonly count: number;
  /** Already as the card wants it: made in a thread (src/quarter/sculptor.ts). */
  made?: { arrays: Record<string, { list: Float32Array | Int8Array | Uint8Array; size: number; whole: boolean }>; index: Uint16Array | Uint32Array; sphere: [number, number, number, number] };
}
/** All that a `Model` needs of a `Builder`. */
export interface Built { solid: Drawn; plants: Drawn; hull: { position: ArrayLike<number>; index: ArrayLike<number> }; lamps: Lamp[] }
export interface Packed extends Built { solid: Packs; plants: Packs; hull: { position: Float32Array; index: Uint32Array }; /** The hull in squares, for who builds while somebody drives. */ tiles?: Tile[] }
export interface Packs extends Drawn { position: Float32Array; normal: Int8Array; tint: Uint8Array; traits: Uint8Array; cavity: Uint8Array; index: Uint32Array; marks: Uint32Array; root: Float32Array }

const MAGIC = 0x4a50434c, VERSION = 1; // « JPCL »
/** m: the finest step kept. Half a millimetre is under what one sees at arm's length. */
const STEP = 0.0005;
interface Part { name: string; count: number; size: number; bytes: number; kind: 'points' | 'triangles' | 'list' }
interface Head { step: number; lamps: [number, number, number, number, number][]; parts: Part[] }

/** What a builder drew, in few bytes: about 9 a point and 2 a triangle, less once the server has pressed it. Slow, for the workshop: the encoder is only fetched here. */
export async function pack(built: Built, step = STEP): Promise<Uint8Array> {
  const { MeshoptEncoder: coder } = await import('meshoptimizer/encoder');
  await coder.ready;
  const parts: Part[] = [], blocks: Uint8Array[] = [];
  const put = (name: string, kind: Part['kind'], count: number, size: number, bytes: Uint8Array) => { if (!count) return; const done = kind === 'points' ? coder.encodeVertexBuffer(bytes, count, size) : kind === 'triangles' ? coder.encodeIndexBuffer(bytes, count, size) : coder.encodeIndexSequence(bytes, count, size); parts.push({ name, count, size, bytes: done.length, kind }); blocks.push(done); };
  const grid = (list: ArrayLike<number>, stride: number, pad: number) => { const count = list.length / stride, out = new Int32Array(count * pad); for (let k = 0; k < count; k++) for (let c = 0; c < stride; c++) out[k * pad + c] = Math.round(list[k * stride + c] / step); return new Uint8Array(out.buffer); };
  const byte = (v: number, raw: boolean) => (raw ? v : Math.max(0, Math.min(255, Math.round(v * 255))));
  for (const [name, one] of [['solid', built.solid], ['plants', built.plants]] as const) {
    const { count } = one, raw = one.tint instanceof Uint8Array, skin = new Uint8Array(count * 12), view = new Int8Array(skin.buffer), turned = one.normal instanceof Int8Array ? 1 : 127;
    for (let k = 0; k < count; k++) {
      for (let c = 0; c < 3; c++) view[k * 12 + c] = Math.round(one.normal[k * 3 + c] * turned);
      skin[k * 12 + 3] = byte(one.cavity[k], raw);
      for (let c = 0; c < 4; c++) { skin[k * 12 + 4 + c] = byte(one.tint[k * 4 + c], raw); skin[k * 12 + 8 + c] = byte(one.traits[k * 4 + c], raw); }
    }
    put(`${name}.at`, 'points', count, 12, grid(one.position, 3, 3));
    put(`${name}.skin`, 'points', count, 12, skin);
    if (one.root.length) put(`${name}.root`, 'points', count, 16, grid(one.root, 4, 4));
    put(`${name}.faces`, 'triangles', one.index.length, 4, new Uint8Array(Uint32Array.from(one.index).buffer));
    put(`${name}.marks`, 'list', one.marks.length, 4, new Uint8Array(Uint32Array.from(one.marks).buffer));
  }
  put('hull.at', 'points', built.hull.position.length / 3, 12, grid(built.hull.position, 3, 3));
  put('hull.faces', 'triangles', built.hull.index.length, 4, new Uint8Array(Uint32Array.from(built.hull.index).buffer));
  const head: Head = { step, lamps: built.lamps.map(({ at, reach, level }) => [at.x, at.y, at.z, reach, level].map((v) => Math.round(v * 1000) / 1000) as Head['lamps'][0]), parts }, text = new TextEncoder().encode(JSON.stringify(head));
  const out = new Uint8Array(12 + text.length + blocks.reduce((sum, block) => sum + block.length, 0)), view = new DataView(out.buffer);
  view.setUint32(0, MAGIC, true); view.setUint32(4, VERSION, true); view.setUint32(8, text.length, true);
  out.set(text, 12);
  let at = 12 + text.length;
  for (const block of blocks) { out.set(block, at); at += block.length; }
  return out;
}

/** Back from a file: to give to `Model`, or to `Builder.paste` to set it somewhere among other things. */
export function unpack(bytes: Uint8Array): Packed {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0, true) !== MAGIC || view.getUint32(4, true) !== VERSION) throw new Error('Maillage d’une autre version');
  const long = view.getUint32(8, true), { step, lamps, parts } = JSON.parse(new TextDecoder().decode(bytes.subarray(12, 12 + long))) as Head, found = new Map<string, Uint8Array>();
  let at = 12 + long;
  for (const { name, count, size, bytes: length, kind } of parts) {
    // The decoder works by groups of four points.
    const to = new Uint8Array((kind === 'points' ? Math.ceil(count / 4) * 4 : count) * size), from = bytes.subarray(at, (at += length));
    if (kind === 'points') MeshoptDecoder.decodeVertexBuffer(to, count, size, from); else if (kind === 'triangles') MeshoptDecoder.decodeIndexBuffer(to, count, size, from); else MeshoptDecoder.decodeIndexSequence(to, count, size, from);
    found.set(name, to.subarray(0, count * size));
  }
  const points = (name: string) => { const own = found.get(name); if (!own) return new Float32Array(0); const grid = new Int32Array(own.buffer, 0, own.length / 4), out = new Float32Array(grid.length); for (let k = 0; k < grid.length; k++) out[k] = grid[k] * step; return out; };
  const list = (name: string) => { const own = found.get(name); return own ? new Uint32Array(own.buffer, 0, own.length / 4) : new Uint32Array(0); };
  const channel = (name: string): Packs => {
    const position = points(`${name}.at`), count = position.length / 3, skin = found.get(`${name}.skin`) ?? new Uint8Array(0), turned = new Int8Array(skin.buffer, 0, skin.length), normal = new Int8Array(count * 3), tint = new Uint8Array(count * 4), traits = new Uint8Array(count * 4), cavity = new Uint8Array(count);
    for (let k = 0; k < count; k++) { const o = k * 12; normal[k * 3] = turned[o]; normal[k * 3 + 1] = turned[o + 1]; normal[k * 3 + 2] = turned[o + 2]; cavity[k] = skin[o + 3]; for (let c = 0; c < 4; c++) { tint[k * 4 + c] = skin[o + 4 + c]; traits[k * 4 + c] = skin[o + 8 + c]; } }
    return { position, normal, tint, traits, cavity, index: list(`${name}.faces`), marks: list(`${name}.marks`), root: points(`${name}.root`), count };
  };
  return { solid: channel('solid'), plants: channel('plants'), hull: { position: points('hull.at'), index: list('hull.faces') }, lamps: lamps.map(([x, y, z, reach, level]) => ({ at: new THREE.Vector3(x, y, z), reach, level })) };
}
