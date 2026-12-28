import { stone, STONE } from '../architecture/clay/masonry';
import type { Builder, P3 } from '../architecture/mesh';
import { foliage } from './fittings';

/** A tree of the street: a high crown one passes under, a ring of stones at its foot, polished by those who sit there. */
export function plane(b: Builder, h: number, r: number): void {
  const bark = { color: 0x8a6c50, kind: 'wood', wear: 0.25 } as const, clumps: { at: P3; r: number }[] = [];
  b.tube([[0, -0.3, 0], [0.06, h * 0.3, 0.03], [-0.05, h * 0.62, 0], [0, h * 0.8, 0.04]], (t) => 0.2 - 0.09 * t + 0.012 * Math.sin(t * 31), 12, bark);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * 6.283 + b.between(-0.3, 0.3), out = r * b.between(0.7, 1.15), top = h + b.between(-0.1, 0.8), end: P3 = [Math.sin(a) * out, top, Math.cos(a) * out];
    b.tube([[0, h * (0.62 + 0.03 * k), 0], [end[0] * 0.45, h * 0.86, end[2] * 0.45], end], (t) => 0.085 - 0.06 * t, 6, { ...bark, ghost: true });
    clumps.push({ at: end, r: r * b.between(0.42, 0.6) }, { at: [end[0] * 0.5, top + r * 0.35, end[2] * 0.5], r: r * 0.5 });
  }
  foliage(b, clumps, { leaf: 0.2, thick: 0.6 });
  for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.283; b.at([Math.sin(a) * 0.52, -0.05, Math.cos(a) * 0.52], a, () => stone(b, 0.35, 0.26, 0.2, STONE)); }
}
