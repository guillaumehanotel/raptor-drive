import { Builder } from '../architecture/mesh';
import type { Packed, Packs } from '../architecture/clay/pack';
import { Own, TYPES, type Design } from './design';
import { grip } from './grip';

/** One building in its own frame: its front at z = 0 looks toward +z, x along the street, its threshold on y = 0. */
export function sculpt(b: Builder, design: Design): Builder {
  const type = TYPES[design.type], own = new Own(design, type.plans.length);
  b.reseed(design.seed + 11);
  type.draw(b, own);
  if (design.corruption > 0) { let high = 0; const { position } = b.hull; for (let k = 1; k < position.length; k += 3) if (position[k] > high) high = position[k]; b.apart(() => grip(b, design.corruption, design.width, high)); }
  return b;
}

const scaled = (list: number[], by: number, low: number): number[] => list.map((v) => Math.min(by, Math.max(low, Math.round(v * by))));
const channel = ({ position, normal, tint, traits, cavity, index, marks, root, count }: Builder['solid']): Packs => ({
  position: Float32Array.from(position), normal: Int8Array.from(scaled(normal, 127, -128)), tint: Uint8Array.from(scaled(tint, 255, 0)), traits: Uint8Array.from(scaled(traits, 255, 0)), cavity: Uint8Array.from(scaled(cavity, 255, 0)),
  index: Uint32Array.from(index), marks: Uint32Array.from(marks), root: Float32Array.from(root), count,
});
/** Ready to go from a thread to another. */
export function parcel(b: Builder): { built: Packed; owned: ArrayBufferLike[] } {
  const built: Packed = { solid: channel(b.solid), plants: channel(b.plants), hull: { position: Float32Array.from(b.hull.position), index: Uint32Array.from(b.hull.index) }, lamps: b.lamps };
  return { built, owned: [built.solid, built.plants, built.hull].flatMap((one) => Object.values(one).flatMap((list) => (ArrayBuffer.isView(list) ? [list.buffer] : []))) };
}
