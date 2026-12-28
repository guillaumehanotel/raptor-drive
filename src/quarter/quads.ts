import type { Built, Drawn } from '../architecture/clay/pack';
import { KIND, type Kind, type P3 } from '../architecture/mesh';

/** Four corners, counterclockwise as one looks at it. */
export interface Quad { at: readonly [P3, P3, P3, P3]; way: P3; color: number; kind: Kind; wear?: number }
/** Flat faces, two triangles each: for what repeats by the hundred and is only ever seen from afar. `Builder.paste` takes them. */
export function quads(list: readonly Quad[]): Built {
  const position: number[] = [], normal: number[] = [], tint: number[] = [], traits: number[] = [], cavity: number[] = [], index: number[] = [], none: Drawn = { position: [], normal: [], tint: [], traits: [], cavity: [], index: [], marks: [], root: [], count: 0 };
  list.forEach(({ at, way, color, kind, wear = 0.2 }, n) => {
    for (const point of at) { position.push(...point); normal.push(...way); tint.push((color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255, wear); traits.push(KIND[kind] / 16, 0, 0, (n * 0.618) % 1); cavity.push(1); }
    index.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4, n * 4 + 2, n * 4 + 3);
  });
  return { solid: { ...none, position, normal, tint, traits, cavity, index, marks: [0], count: position.length / 3 }, plants: none, hull: { position: [], index: [] }, lamps: [] };
}
