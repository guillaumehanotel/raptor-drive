import type { BufferGeometry } from 'three';
import { unpack, type Drawn, type Packed } from '../architecture/clay/pack';
import { geometry } from '../architecture/geometry';
import { tiles } from '../architecture/tiles';

const sheet = ({ attributes, index, boundingSphere }: BufferGeometry): NonNullable<Drawn['made']> => {
  const { center: { x, y, z }, radius } = boundingSphere!;
  return { arrays: Object.fromEntries(Object.entries(attributes).map(([name, { array, itemSize, normalized }]) => [name, { list: array as Float32Array, size: itemSize, whole: normalized }])), index: index!.array as Uint16Array, sphere: [x, y, z, radius] };
};
/** What is not in a file and takes long to draw. */
const FLOORS: Record<string, () => Promise<BufferGeometry>> = { street: async () => (await import('./street')).streetFloor() };
/** Fetches a model, opens it and makes it ready for the card, away from the images. */
const make = async (url: string): Promise<Packed> => {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`Modèle absent : ${url}`);
  const packed = unpack(new Uint8Array(await answer.arrayBuffer()));
  for (const one of [packed.solid, packed.plants]) if (one.count) {
    one.made = sheet(geometry(one));
    one.position = one.made.arrays.position.list as Float32Array;
  }
  packed.tiles = tiles(packed.hull.position, packed.hull.index);
  return packed;
};
function moved(message: unknown, list = new Set<ArrayBuffer>()): ArrayBuffer[] {
  if (ArrayBuffer.isView(message)) list.add(message.buffer as ArrayBuffer);
  else if (message && typeof message === 'object') for (const one of Object.values(message)) if (one && typeof one === 'object') moved(one, list);
  return [...list];
}
const send = (message: unknown, over: ArrayBuffer[] = []) => (self as unknown as Worker).postMessage(message, over);
const floor = async (name: string) => { const drawn = await FLOORS[name](); if (!drawn.boundingSphere) drawn.computeBoundingSphere(); return { solid: { made: sheet(drawn) }, lamps: [] }; };
self.onmessage = ({ data: { key, url, hull } }: MessageEvent<{ key: number; url: string; hull?: { position: Float32Array; index: Uint32Array } }>) => {
  if (hull) { const packed = { tiles: tiles(hull.position, hull.index), lamps: [] }; send({ key, packed }, moved(packed)); return; }
  if (url.startsWith('floor:')) { void floor(url.slice(6)).then((packed) => send({ key, packed }, moved(packed)), (error: Error) => send({ key, error: error.message })); return; }
  void make(url).then((packed) => send({ key, packed }, moved(packed)), (error: Error) => send({ key, error: error.message }));
};
send('ready');
