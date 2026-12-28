import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import * as THREE from 'three';
import { HATS, PACKS } from './cast';
import { Sculpt } from './sculpt';
import { SPECIES, THINGS, type Hat, type Kind, type Pack, type Thing } from './species';

export type Shape = Kind | Thing | Hat | Pack;
/** m of error allowed for whoever is seen from away, from far, and in the shadows. */
const WORN = [0.006, 0.026, 0.012] as const, SMALL = [0.005, 0.02, 0.02] as const;
const DRAWERS: Record<string, (s: Sculpt) => void> = { ...THINGS, ...HATS, ...PACKS };
await MeshoptSimplifier.ready;
/** Of a shape: its points, and the triangles that count at each distance. */
export interface Cut { from: THREE.InstancedBufferGeometry; lists: Uint16Array<ArrayBuffer>[] }
/** Worked out once, whatever the number of crowds. */
const cuts = new Map<Shape, Cut>();
/** A hat or a basket is little: the first two are the same. */
export function carve(key: Shape): Cut {
  let one = cuts.get(key);
  if (!one) {
    const drawn = new Sculpt(), body = key in SPECIES;
    if (body) { const { frame, draw } = SPECIES[key as Kind]; draw(drawn, frame); } else DRAWERS[key](drawn);
    const from = drawn.geometry(), full = from.index!.array, points = from.attributes.position.array as Float32Array;
    cuts.set(key, (one = { from, lists: [body ? 0 : 0.002, ...(body ? WORN : SMALL)].map((error) => Uint16Array.from(error ? MeshoptSimplifier.simplify(Uint32Array.from(full), points, 3, 0, error, ['ErrorAbsolute', 'Permissive', 'Prune'])[0] : full)) }));
  }
  return one;
}

export interface Carved { key: Shape; arrays: Record<string, { list: THREE.TypedArray; size: number; whole: boolean }>; index: Uint16Array<ArrayBuffer>; lists: Uint16Array<ArrayBuffer>[] }
/** The same away from the images, for a place that somebody drives to. It takes tens of ms for one kind. */
export function carveAside(keys: Iterable<Shape>): Promise<void> {
  const left = new Set([...keys].filter((key) => !cuts.has(key)));
  if (!left.size) return Promise.resolve();
  return new Promise((done) => {
    const worker = new Worker(new URL('./carving.worker.ts', import.meta.url), { type: 'module' }), end = () => { worker.terminate(); done(); };
    // It waits for its simplifier before it listens, and says when. If it fails, `carve` does the work when somebody shows up.
    worker.onerror = end;
    worker.onmessage = ({ data }: MessageEvent<'ready' | Carved>) => {
      if (data === 'ready') { worker.postMessage([...left]); return; }
      const { key, arrays, index, lists } = data;
      if (!cuts.has(key)) {
        const from = new THREE.InstancedBufferGeometry();
        for (const [name, { list, size, whole }] of Object.entries(arrays)) from.setAttribute(name, new THREE.BufferAttribute(list, size, whole));
        from.setIndex(new THREE.BufferAttribute(index, 1));
        cuts.set(key, { from, lists });
      }
      left.delete(key);
      if (!left.size) end();
    };
  });
}
