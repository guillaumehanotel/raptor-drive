import type { BufferGeometry } from 'three';
import type { Built, Drawn } from '../architecture/clay/pack';
import { geometry } from '../architecture/geometry';
import { Builder } from '../architecture/mesh';
import { corolla } from '../cities/corolla';
import type { State } from '../cities/city';
import { sort, type Order as Trim } from '../cities/trim';
import { DRAWINGS, type Poses } from './places';
import { greatCollector } from './places/collector';

type List = Float32Array<ArrayBuffer> | Int8Array<ArrayBuffer> | Uint8Array<ArrayBuffer> | Uint16Array<ArrayBuffer> | Uint32Array<ArrayBuffer>;
/** Arrays of one mesh, ready for the card. */
export interface Sheet { arrays: Record<string, { list: List; size: number; whole: boolean }>; index: Uint16Array<ArrayBuffer> | Uint32Array<ArrayBuffer>; sphere: [number, number, number, number] }
export interface Cast { walls: Sheet; plants: Sheet | null; blocks: { position: Float32Array; index: Uint32Array; box: [number, number, number, number] }[]; lamps: number[] }
/** One mesh of a town, with its coarser models. */
export interface TownPiece extends Cast { k: number; orders: Trim[]; when?: State; turns: number[]; far: boolean; above: number; hidden: 0 | 1 | 2 }
/** What the light under the roofs is worked out from. */
export interface Shade { position: Float32Array; index: Uint32Array; lamps: number[] }
export type MasonOrder = { kind: 'draw'; key: number; name: string; far: boolean; poses: Poses } | { kind: 'town'; key: number; seed: number; state: State } | { kind: 'walls'; key: number; name: string; at: [number, number, number]; heading: number; near: number };
export type MasonAnswer = { key: number; cast: Cast } | { key: number; piece: TownPiece } | { key: number; shade: Shade } | { key: number; done: true } | { key: number; walls: Built };

const BLOCK = 44; // m
function blocks({ position, index }: { position: ArrayLike<number>; index: ArrayLike<number> }): Cast['blocks'] {
  const places = new Map<string, number[]>();
  for (let k = 0; k < index.length; k += 3) {
    const x = (position[index[k] * 3] + position[index[k + 1] * 3] + position[index[k + 2] * 3]) / 3, z = (position[index[k] * 3 + 2] + position[index[k + 1] * 3 + 2] + position[index[k + 2] * 3 + 2]) / 3, key = `${Math.floor(x / BLOCK)},${Math.floor(z / BLOCK)}`, there = places.get(key);
    if (there) there.push(k); else places.set(key, [k]);
  }
  return [...places.values()].map((faces) => {
    const names = new Map<number, number>(), points: number[] = [], own: number[] = [], box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const k of faces) for (let c = 0; c < 3; c++) {
      const v = index[k + c];
      let to = names.get(v);
      if (to === undefined) { to = points.length / 3; names.set(v, to); const x = position[v * 3], z = position[v * 3 + 2]; points.push(x, position[v * 3 + 1], z); box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], z); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], z); }
      own.push(to);
    }
    return { position: Float32Array.from(points), index: Uint32Array.from(own), box };
  });
}
function sheet(g: BufferGeometry): Sheet {
  const { center: { x, y, z }, radius } = g.boundingSphere!;
  return { arrays: Object.fromEntries(Object.entries(g.attributes).map(([name, { array, itemSize, normalized }]) => [name, { list: array as List, size: itemSize, whole: normalized }])), index: g.index!.array as Sheet['index'], sphere: [x, y, z, radius] };
}
const lampsOf = (b: Builder) => b.lamps.flatMap(({ at, reach, level }) => [at.x, at.y, at.z, reach, level]);
const cast = (b: Builder): Cast => ({ walls: sheet(geometry(b.solid)), plants: b.plants.count ? sheet(geometry(b.plants)) : null, blocks: blocks(b.hull), lamps: lampsOf(b) });
/** The arrays go over, they are not copied. */
function moved(message: unknown, list = new Set<ArrayBuffer>()): ArrayBuffer[] {
  if (ArrayBuffer.isView(message)) list.add(message.buffer as ArrayBuffer);
  else if (message && typeof message === 'object') for (const one of Object.values(message)) if (typeof one === 'object') moved(one, list);
  return [...list];
}
const answer = (message: MasonAnswer) => (self as unknown as Worker).postMessage(message, moved(message));

self.onmessage = ({ data }: MessageEvent<MasonOrder>) => {
  const { key } = data;
  if (data.kind === 'draw') { const b = new Builder(data.far, 0.12); DRAWINGS[data.name](b.reseed(3), data.poses); answer({ key, cast: cast(b) }); return; }
  if (data.kind === 'walls') {
    const b = new Builder(false, data.near), whole = ({ position, normal, tint, traits, cavity, index, marks, root, count }: Drawn): Drawn => ({ position: Float32Array.from(position), normal: Float32Array.from(normal), tint: Float32Array.from(tint), traits: Float32Array.from(traits), cavity: Float32Array.from(cavity), index: Uint32Array.from(index), marks: Uint32Array.from(marks), root: Float32Array.from(root), count });
    b.at(data.at, data.heading, () => DRAWINGS[data.name](b, []));
    answer({ key, walls: { solid: whole(b.solid), plants: whole(b.plants), hull: { position: Float32Array.from(b.hull.position), index: Uint32Array.from(b.hull.index) }, lamps: b.lamps } });
    return;
  }
  const city = corolla(data.seed, { tower: greatCollector, alone: true }), pieces = city.pieces();
  let around = 0;
  pieces.forEach(({ builder, when, solid = true, turns = [0], far = false, above = -Infinity }, k) => {
    const side = far ? 60 : 14, meshes = [builder.solid, builder.plants].filter((one) => one.count).map((channel) => { const g = geometry(channel); return { g, order: sort(g, channel.marks, side) }; }), orders = meshes.map(({ order }) => order), hidden = turns.length > 1 && far ? (around++ < 4 ? 1 : 2) : 0;
    const own: Cast = { walls: sheet(meshes[0].g), plants: meshes[1] ? sheet(meshes[1].g) : null, blocks: solid ? blocks(builder.hull) : [], lamps: [] };
    // The full lists are in the models: one point for each corner is enough here.
    for (const one of [own.walls, own.plants]) if (one) one.index = new Uint16Array(0);
    answer({ key, piece: { ...own, k, orders, when, turns, far, above, hidden } });
  });
  const position: number[] = [], index: number[] = [], lamps: number[] = [], { x0, x1, z0, z1, top } = city.box, inside = (x: number, y: number, z: number) => x > x0 && x < x1 && z > z0 && z < z1 && y < top;
  for (const { builder, when, shade } of pieces) {
    if (!shade || (when && when !== data.state)) continue;
    const { position: p, index: faces } = builder.solid, names = new Map<number, number>(), name = (n: number) => { let to = names.get(n); if (to === undefined) { to = position.length / 3; position.push(p[n * 3], p[n * 3 + 1], p[n * 3 + 2]); names.set(n, to); } return to; };
    for (let k = 0; k < faces.length; k += 3) { const [a, b, c] = [faces[k], faces[k + 1], faces[k + 2]]; if ([a, b, c].every((n) => inside(p[n * 3], p[n * 3 + 1], p[n * 3 + 2]))) index.push(name(a), name(b), name(c)); }
    for (const { at, reach, level } of builder.lamps) if (inside(at.x, at.y, at.z)) lamps.push(at.x, at.y, at.z, reach, level);
  }
  answer({ key, shade: { position: Float32Array.from(position), index: Uint32Array.from(index), lamps } });
  answer({ key, done: true });
};
(self as unknown as Worker).postMessage('ready');
