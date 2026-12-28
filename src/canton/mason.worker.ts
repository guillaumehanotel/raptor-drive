import type { BufferGeometry } from 'three';
import type { Built, Drawn } from '../architecture/clay/pack';
import { geometry } from '../architecture/geometry';
import { Builder } from '../architecture/mesh';
import { DRAWINGS, type Poses } from './places';

type List = Float32Array<ArrayBuffer> | Int8Array<ArrayBuffer> | Uint8Array<ArrayBuffer> | Uint16Array<ArrayBuffer> | Uint32Array<ArrayBuffer>;
/** Arrays of one mesh, ready for the card. */
export interface Sheet { arrays: Record<string, { list: List; size: number; whole: boolean }>; index: Uint16Array<ArrayBuffer> | Uint32Array<ArrayBuffer>; sphere: [number, number, number, number] }
export interface Cast { walls: Sheet; plants: Sheet | null; blocks: { position: Float32Array; index: Uint32Array; box: [number, number, number, number] }[]; lamps: number[] }
export type MasonOrder = { kind: 'draw'; key: number; name: string; far: boolean; poses: Poses } | { kind: 'walls'; key: number; name: string; at: [number, number, number]; heading: number; near: number };
export type MasonAnswer = { key: number; cast: Cast } | { key: number; walls: Built };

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
  const b = new Builder(false, data.near), whole = ({ position, normal, tint, traits, cavity, index, marks, root, count }: Drawn): Drawn => ({ position: Float32Array.from(position), normal: Float32Array.from(normal), tint: Float32Array.from(tint), traits: Float32Array.from(traits), cavity: Float32Array.from(cavity), index: Uint32Array.from(index), marks: Uint32Array.from(marks), root: Float32Array.from(root), count });
  b.at(data.at, data.heading, () => DRAWINGS[data.name](b, []));
  answer({ key, walls: { solid: whole(b.solid), plants: whole(b.plants), hull: { position: Float32Array.from(b.hull.position), index: Uint32Array.from(b.hull.index) }, lamps: b.lamps } });
};
(self as unknown as Worker).postMessage('ready');
