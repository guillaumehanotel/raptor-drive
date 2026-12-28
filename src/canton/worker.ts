import { CantonLand, type Baked } from './land';
import { buildSquare, type SquareMesh } from './mesh';
import { Planter, type Sown } from './planter';

/** Everything of the canton that takes time, away from the images. One order at a time, answered in turn. */
export type Order = { kind: 'open'; baked: Baked } | { kind: 'square'; key: string; level: number; i: number; j: number; solid: boolean } | { kind: 'sow'; key: string; near: boolean; i: number; j: number } | { kind: 'sand'; sand: number } | { kind: 'relief' };
export type Answer = { kind: 'ready' } | { kind: 'square'; key: string; mesh: SquareMesh } | { kind: 'sow'; key: string; sown: Sown } | { kind: 'relief'; normals: Uint8Array };

let land: CantonLand, planter: Planter;
const answer = (message: Answer, moved: ArrayBufferLike[]) => (self as unknown as Worker).postMessage(message, moved as ArrayBuffer[]);
self.onmessage = ({ data }: MessageEvent<Order>) => {
  if (data.kind === 'open') { land = new CantonLand(data.baked); planter = new Planter(land); }
  else if (data.kind === 'sand') land.sand = data.sand;
  else if (data.kind === 'relief') { const normals = land.normals(); answer({ kind: 'relief', normals }, [normals.buffer]); }
  else if (data.kind === 'sow') { const sown = planter.sow(data.near, data.i, data.j); answer({ kind: 'sow', key: data.key, sown }, sown.flatMap(({ list }) => list.buffer)); }
  else { const mesh = buildSquare(land, data.level, data.i, data.j, data.solid); answer({ kind: 'square', key: data.key, mesh }, [mesh.position.buffer, mesh.normal.buffer, mesh.loose.buffer, mesh.stone.buffer, ...(mesh.solid ? [mesh.solid.buffer] : [])]); }
};
// The lands of the towns come with libraries that are waited for: what is sent before is lost.
answer({ kind: 'ready' }, []);
