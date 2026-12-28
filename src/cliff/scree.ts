import { tinted } from '../architecture/clay/masonry';
import type { Builder, P2 } from '../architecture/mesh';
import { northZ, roadLevel, roadY, roadZ } from './plan';
import { gorge, rockTone, type Side } from './rock';

/** The heart of a stone, which the sun has not bleached yet. */
const reddened = (color: number): number => [16, 8, 0].reduce((to, s) => to | (Math.round(((color >> s) & 255) * 0.6 + ((0xa04c30 >> s) & 255) * 0.4) << s), 0);
/** What the walls let fall: a plate of the bed it broke from, of the same colour, leaning on the ground. */
function shard(b: Builder, x: number, y: number, z: number, r: number, thick: number): void {
  const n = 5 + Math.floor(b.random() * 3), long = b.between(0.62, 0.95), first = b.random(), { color } = rockTone(x, y - 0.6, z);
  const ring = Array.from({ length: n }, (_, k): P2 => { const a = ((k + first + b.between(-0.26, 0.26)) / n) * Math.PI * 2, far = r * b.between(0.78, 1.08); return [Math.cos(a) * far, Math.sin(a) * far * long]; });
  b.at([x, y + r * thick * 0.28, z], b.random() * 6.28, () => b.slab(ring, r * thick, { color: tinted(b, reddened(color), 0.1), kind: 'rock', wear: 0, bevel: r * 0.13 }), -Math.PI / 2 + b.between(-0.2, 0.2), b.between(-0.16, 0.16));
}
/** The first rock under a place, m. */
function floorOf(x: number, z: number, from: number, side: Side): number {
  let y = from;
  for (let k = 0; k < 160; k++) { const e = gorge(x, y, z, side); if (e < 0.02) break; y -= Math.max(0.04, e * 0.6); }
  return y;
}
/** Along the foot of the wall of the corniche, in heaps, where nobody has built; then the broken edge of the plateau. */
const BUILT: readonly [number, number][] = [[-116, -100], [-97, -80], [-74.5, -46], [-45, -34], [-32, -4], [12, 37], [43, 57], [77, 81]];
export function scree(b: Builder): void {
  for (let x = 104; x > -112; x -= b.between(1.7, 3)) {
    if (BUILT.some(([from, to]) => x > from && x < to)) continue;
    const many = b.random() < 0.45 ? 6 : 3;
    for (let k = 0; k < many; k++) {
      const u = x + b.between(-0.9, 0.9), r = k ? b.between(0.1, 0.22) : b.between(0.26, 0.48), y = roadY(u); let z = roadZ(u) + 2.6;
      while (z < roadZ(u) + 6 && gorge(u, y + 0.25, z, 'south') > 0.04) z += 0.08;
      z -= r * 0.7 + (k ? b.between(0, 0.55) : 0);
      if (z > roadZ(u) + 2.7) shard(b, u, roadLevel(u, z - roadZ(u)) - 0.03, z, r, b.between(0.3, 0.7));
    }
  }
  for (const [side, edge, from, to] of [['south', roadZ, 146, 62], ['north', northZ, 124, 70]] as const) for (let x: number = from; x > to; x -= b.between(1.6, 3.6)) {
    // From the land toward the void, up to where the rock gives way.
    const out = side === 'south' ? -1 : 1, heap = b.random() < 0.35 ? 5 : 1; let z = edge(x) - out * 24;
    for (let k = 0; k < 90 && gorge(x, 34, z, side) < -0.5; k++) z += out * 0.4;
    for (let k = 0; k < heap; k++) {
      const u = x + b.between(-1, 1), r = k ? b.between(0.07, 0.16) : b.between(0.15, 0.27); let v = z - out * (k ? b.between(0.6, 4.5) : b.between(0.8, 2));
      // Never over the void: back until the ground is level under all of it.
      for (let t = 0; t < 12 && floorOf(u, v, 44, side) - floorOf(u, v + out * (r + 0.35), 44, side) > 0.22; t++) v -= out * 0.3;
      const y = floorOf(u, v, 44, side); if (y > 34) shard(b, u, y - 0.07 - 0.12 * r, v, r, b.between(0.35, 0.6));
    }
  }
}
