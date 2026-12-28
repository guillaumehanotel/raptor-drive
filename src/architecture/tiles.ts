import RAPIER from '@dimforge/rapier3d-compat';
import { paced } from './pace';

/** m: what stops people is cut in squares of this side, so that none of them takes long to be made. */
const SIDE = 16, MOST = 900;
export interface Tile { position: Float32Array; index: Uint32Array }
/** A mesh of solids in squares; a square with too many faces is cut again. */
export function tiles(position: ArrayLike<number>, index: ArrayLike<number>, side = SIDE): Tile[] {
  if (index.length / 3 <= MOST) return index.length ? [{ position: position instanceof Float32Array ? position : new Float32Array(position), index: index instanceof Uint32Array ? index : new Uint32Array(index) }] : [];
  const places = new Map<number, number[]>();
  for (let k = 0; k < index.length; k += 3) {
    const a = index[k] * 3, b = index[k + 1] * 3, c = index[k + 2] * 3, key = Math.floor((position[a] + position[b] + position[c]) / 3 / side) * 65536 + Math.floor((position[a + 2] + position[b + 2] + position[c + 2]) / 3 / side), there = places.get(key);
    if (there) there.push(k); else places.set(key, [k]);
  }
  const all: Tile[] = [];
  for (const faces of places.values()) {
    const names = new Map<number, number>(), points: number[] = [], own = new Uint32Array(faces.length * 3);
    let n = 0;
    for (const k of faces) for (let c = 0; c < 3; c++) { const v = index[k + c]; let to = names.get(v); if (to === undefined) { to = names.size; names.set(v, to); points.push(position[v * 3], position[v * 3 + 1], position[v * 3 + 2]); } own[n++] = to; }
    const tile = { position: Float32Array.from(points), index: own };
    if (faces.length > MOST && side > 3) all.push(...tiles(tile.position, tile.index, side / 2)); else all.push(tile);
  }
  return all;
}
/** All of them on one body, one after the other. `gone`: nobody wants them any more. */
export async function solidify(world: RAPIER.World, body: RAPIER.RigidBody, all: readonly Tile[], gone: () => boolean): Promise<void> {
  for (const { position, index } of all) await paced(() => { if (!gone()) world.createCollider(RAPIER.ColliderDesc.trimesh(position, index, RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(0.9), body); });
}
