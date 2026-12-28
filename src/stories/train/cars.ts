import type { Builder, Look } from '../../architecture/mesh';
import { BAGS, CAR, PANES, pane } from './plan';

const DARK: Look = { color: 0x3a3330, kind: 'metal', wear: 0.3 };
/** Two wheels on their axle, along x. */
export function wheels(b: Builder, r: number): void {
  b.at([0, 0, 0], 0, () => { b.lathe([[0.07, -0.74], [0.07, 0.74]], 10, DARK); for (const s of [-1, 1]) b.at([0, s * 0.72, 0], 0, () => b.lathe([[0.1, 0.07], [r * 0.8, 0.05], [r * 0.95, 0.06], [r, 0.06], [r, -0.06], [r * 0.8, -0.05], [0.1, -0.07]], 22, DARK)); }, 0, Math.PI / 2);
}
export function carriage(b: Builder, k: number): void {
  const hue: Look = { color: [0, 0, 0xc98a4a, 0x4f8c80, 0x9a4334, 0x5f7a4c, 0xd2a044][k], kind: 'wood', wear: 0.3 }, { half, end, floor, high, wide, wall, door, doorHigh } = CAR;
  b.at([0, floor - 0.12, 0], 0, () => b.box(wide * 2 + 0.3, 0.12, end * 2, hue));
  for (const s of [-1, 1]) b.at([s * wide, floor, 0], (s * Math.PI) / 2, () => b.slab([[-half, 0], [half, 0], [half, high], [-half, high]], wall, hue, Array.from({ length: PANES.count }, (_, i) => { const x = pane(i), w = PANES.w / 2, { sill, h } = PANES; return [[x - w, sill], [x + w, sill], [x + w, sill + h], [x - w, sill + h]] as [number, number][]; })));
  for (const z of [-half, half]) b.at([0, floor, z], 0, () => b.slab([[-wide, 0], [-door / 2, 0], [-door / 2, doorHigh], [door / 2, doorHigh], [door / 2, 0], [wide, 0], [wide, high], [-wide, high]], wall, hue));
  b.at([0, floor + high, 0], 0, () => b.sheet((u, v) => [(0.5 - u) * 3.5, 0.5 * Math.sin(u * Math.PI), (v - 0.5) * end * 2], 12, 1, 0.1, { color: 0x6b5a4c, kind: 'metal', wear: 0.4 }));
  for (const z of [-3.9, 3.9]) b.at([0, 0.5, z], 0, () => b.box(1.2, 0.3, 2.4, DARK));
}
export function bag(b: Builder, k: number): void { const { half: [x, y, z], color } = BAGS[k]; b.at([0, -y, 0], 0, () => b.box(x * 2, y * 2, z * 2, { color, kind: 'cloth' }, 0.04)); }
