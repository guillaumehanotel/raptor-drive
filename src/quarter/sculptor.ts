import * as THREE from 'three';
import type { Packed } from '../architecture/clay/pack';
import { geometry } from '../architecture/geometry';
import type { Tile } from '../architecture/tiles';

interface Order { key: number; url: string; hull?: { position: Float32Array; index: Uint32Array } }
type Answer = 'ready' | { key: number; packed: Packed } | { key: number; error: string };
const wait = new Map<number, { done(packed: Packed): void; fail(error: Error): void }>();
let worker: Worker | null = null, ready = false, next = 1, early: Order[] = [], rest = 0;
/** A model by its address, ready for `Model`. The thread leaves when it has nothing to do. */
export function sculpt(url: string, hull?: { position: Float32Array; index: Uint32Array }): Promise<Packed> {
  window.clearTimeout(rest);
  if (!worker) {
    ready = false;
    const own = worker = new Worker(new URL('./sculptor.worker.ts', import.meta.url), { type: 'module' });
    // It waits for its decoder before it listens, and what is sent meanwhile is lost: it says when.
    own.onmessage = ({ data }: MessageEvent<Answer>) => {
      if (data === 'ready') { ready = true; for (const one of early.splice(0)) own.postMessage(one); return; }
      const asked = wait.get(data.key);
      wait.delete(data.key);
      if ('error' in data) asked?.fail(new Error(data.error)); else { for (const one of data.packed.lamps) one.at = new THREE.Vector3(one.at.x, one.at.y, one.at.z); asked?.done(data.packed); }
      if (!wait.size) rest = window.setTimeout(() => { if (!wait.size) { worker?.terminate(); worker = null; } }, 20000);
    };
    own.onerror = (error) => { for (const { fail } of wait.values()) fail(new Error(error.message)); wait.clear(); early = []; own.terminate(); worker = null; };
  }
  return new Promise((done, fail) => { const key = next++, order: Order = { key, hull, url: url.startsWith('floor:') ? url : new URL(url, location.href).href }; wait.set(key, { done, fail }); if (ready) worker!.postMessage(order); else early.push(order); });
}
/** What stops people, in squares, cut in the thread. */
export const cutTiles = async (position: ArrayLike<number>, index: ArrayLike<number>): Promise<Tile[]> => (await sculpt('', { position: Float32Array.from(position), index: Uint32Array.from(index) })).tiles!;
/** A floor drawn in the thread: the names are in sculptor.worker.ts. */
export const layFloor = async (name: string): Promise<THREE.BufferGeometry> => geometry((await sculpt(`floor:${name}`)).solid);
