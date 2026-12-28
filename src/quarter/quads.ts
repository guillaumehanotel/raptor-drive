import type { Built, Drawn } from '../architecture/clay/pack';
import { KIND, type Kind, type P3 } from '../architecture/mesh';

/** Four corners, counterclockwise as one looks at it. `color`: of all, or of each corner. `piece`: the same for those that are of one casting, 0..1. */
export interface Quad { at: readonly [P3, P3, P3, P3]; way: P3; color: number | readonly [number, number, number, number]; kind: Kind; wear?: number; piece?: number }
/** Flat faces, two triangles each: for what repeats by the hundred and is only ever seen from afar. `Builder.paste` takes them. */
export function quads(list: readonly Quad[]): Built {
  const position: number[] = [], normal: number[] = [], tint: number[] = [], traits: number[] = [], cavity: number[] = [], index: number[] = [], none: Drawn = { position: [], normal: [], tint: [], traits: [], cavity: [], index: [], marks: [], root: [], count: 0 };
  list.forEach(({ at, way, color, kind, wear = 0.2, piece }, n) => {
    for (const [k, point] of at.entries()) { const own = typeof color === 'number' ? color : color[k]; position.push(...point); normal.push(...way); tint.push((own >> 16) / 255, ((own >> 8) & 255) / 255, (own & 255) / 255, wear); traits.push(KIND[kind] / 16, 0, 0, piece ?? (n * 0.618) % 1); cavity.push(1); }
    index.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4, n * 4 + 2, n * 4 + 3);
  });
  return { solid: { ...none, position, normal, tint, traits, cavity, index, marks: [0], count: position.length / 3 }, plants: none, hull: { position: [], index: [] }, lamps: [] };
}
