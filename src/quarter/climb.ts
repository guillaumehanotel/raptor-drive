import { box, archway, carve, prism, type Shape } from '../architecture/clay/sdf';
import { kerb, STONE, stairs } from '../architecture/clay/masonry';
import type { Builder, P3 } from '../architecture/mesh';
import { banner, climber, foliage, HUE, lantern, pot } from './fittings';
import { CLIMB, climbWall, streetLevel, WAY } from './plan';
import { post } from './square';
import { on, run, spot } from './street';

/** The climb: walls with niches, three gardens, and the water that comes down by steps. */
export function climb(b: Builder): void {
  const { s0, s1, wall: h } = CLIMB, niche = archway(1.5, 1.9);
  for (const side of [1, -1]) {
    const out = climbWall(side), line = run(s0, s1, side * out), count = Math.round(line.long / 5.4), each = line.long / count;
    for (let k = 0; k < count; k++) {
      const stair = k === (side > 0 ? 3 : 6);
      const holes: Shape[] = stair ? [box(2.5, h + 1, 3).at((k + 0.5) * each, 0.02, 0)] : [prism(niche, -0.4, 0.4).at((k + 0.5) * each, 0.35, side > 0 ? 0.55 : -0.55, side > 0 ? 0 : Math.PI)];
      b.clay(carve(0.08, box(each + 0.06, h + 1.3, 1, 0.09).at((k + 0.5) * each, -1, 0), ...holes).wobble(0.07, 2.2, 3).uneven(0.018, 0.5, k, 2).bend(line), { color: side > 0 ? 0xdcb883 : 0xe3c79a, wear: 0.16 }, { cell: 0.12, error: 0.012, bump: 0.1 });
      const at = s0 + ((s1 - s0) * (k + 0.5)) / count, face = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      if (stair) { on(b, at, side * (out - 0.4), () => stairs(b, 17, 2.1, { rise: 0.182, go: 0.31, wall: 2, foot: { h: 0.35, look: { color: HUE.foot } } }), face); continue; }
      on(b, at, side * (out - 0.35), () => {
        if (k % 4 === 1) { b.at([0, 1.15, -0.2], 0, () => lantern(b, 0.1, 1, 1, 6)); }
        else if (k % 4 === 3) b.at([0, 0.36, -0.1], 0, () => pot(b, 0.36, 0.55, HUE.tile, 'agave'));
        if (k % 3 === 0) climber(b, [[-1.6, h + 0.25, -0.1], [-0.9, h - 0.2, 0.12], [-1.1, 1.7, 0.14]], { flower: 0.6, r: 0.42 });
        if (k % 5 === 2) b.at([2.1, h - 0.1, 0.12], 0, () => banner(b, 0.8, 2.2));
      }, face);
    }
    // The gardens lean over the wall, by masses, with bare lengths between them.
    for (const [from, to] of side > 0 ? [[1, 13], [27, 39], [47, 57]] : [[5, 17], [24, 31], [43, 56]]) {
      const lumps: { at: P3; r: number }[] = [];
      for (let s = s0 + from; s < s0 + to; s += 1.15) lumps.push({ at: spot(s, side * (out + b.between(0.1, 1.1)), streetLevel(s) + h + b.between(0.5, 1)), r: b.between(0.55, 0.95) });
      foliage(b, lumps, { flower: from < 20 ? 0.45 : 0.1, leaf: 0.17 });
    }
    kerb(b, run(s0, s1, side * out, (s) => streetLevel(s) + h + 0.28), { wide: 1.12, h: 0.14, each: 0.86, look: { color: HUE.foot, kind: 'terracotta', wear: 0.14 } });
  }
  // Nine basins, one above the other.
  for (let k = 0; k < 9; k++) {
    const s = 152 + k * 3.7, y = streetLevel(s) + 0.12 + k * 0.05;
    b.at(spot(s, -7.4, y), WAY.heading(s), () => {
      b.clay(carve(0.05, box(2.9, 1.5, 3.72, 0.08).at(0, -1.02, 0), box(2.2, 1, 3.0, 0.12).at(0, 0.16, 0), box(1.2, 0.5, 1.2, 0.1).at(0, 0.3, -1.7)).uneven(0.014, 0.4, k, 2), { ...STONE, color: 0xd9bd90 }, { cell: 0.08, error: 0.008 });
      b.sheet((u, v) => [(0.5 - u) * 2.24, 0.36, (v - 0.5) * 3.1], 3, 3, 0.02, { color: 0x2f9fa3, kind: 'water', ghost: true });
      b.sheet((u, v) => [(0.5 - u) * 1.14, 0.38 - 0.42 * Math.max(0, v) ** 1.7, -1.62 - v * 0.42], 5, 6, 0.03, { color: 0xbfe9ea, kind: 'water', ghost: true });
    });
  }
  for (const [s, off] of [[128, 5.6], [139, -8.2], [157, 5.6], [172, 5.6], [187, -9]]) on(b, s, off, () => post(b), off < 0 ? Math.PI : 0);
  for (const [s, off, r] of [[131, -8.1, 0.42], [131.9, -8.2, 0.28], [146.5, 5.8, 0.44], [163, 5.8, 0.36], [180, 5.7, 0.46], [186, 6.6, 0.34]]) on(b, s, off, () => pot(b, r, r * 1.6, b.pick([HUE.tile, HUE.water]), b.pick(['agave', 'flower'] as const)), b.random() * 6);
}
