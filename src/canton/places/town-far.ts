import type { Builder, P3 } from '../../architecture/mesh';
import { smoothstep } from '../../noise';
import { greatCollector } from './collector';

const dome = (r: number) => 13 * (1 - smoothstep(30, 760, r)), RINGS = 1130;
/** La Corolle from a few kilometres: its collector, its ring of arches, the mass of its roofs climbing toward it. */
export function townFar(b: Builder): void {
  greatCollector(b);
  const bays = 120, wall = { color: 0xdcc39c, kind: 'plaster', bevel: 0, ghost: true } as const;
  for (let k = 0; k < bays; k++) { const a = ((k + 0.5) / bays) * Math.PI * 2, w = (RINGS * Math.PI * 2) / bays; b.at([Math.sin(a) * RINGS, 0, Math.cos(a) * RINGS], a, () => { b.at([0, 11, 0], 0, () => b.box(w + 1, 5, 9, wall)); b.at([w / 2, -2, 0], 0, () => b.box(13, 14, 10, wall)); }); }
  for (const r of [70, 130, 190, 260, 340, 430, 530, 640, 760, 880, 1000]) for (let a = 0; a < Math.PI * 2;) {
    const long = b.between(16, 46), tall = b.between(6, r < 300 ? 19 : 11), at: P3 = [Math.sin(a + long / r / 2) * r, dome(r) - 1, Math.cos(a + long / r / 2) * r];
    if (b.random() < 0.78) b.at(at, a + long / r / 2, () => { b.box(long, tall, b.between(12, 24), { color: b.pick([0xead2a4, 0xdcb98a, 0xe2a868, 0xdba184, 0xf2ead9]), bevel: 0, ghost: true }); if (b.random() < 0.3) b.at([0, tall, 0], 0, () => b.box(long * 0.5, 3.4, 8, { color: 0xb8623c, kind: 'terracotta', bevel: 0, ghost: true })); });
    else b.at(at, a, () => b.lathe([[4, 0], [6.5, 4], [5, 9], [0.5, 13]], 6, { color: b.pick([0x6d7f45, 0x5b7040, 0x849050]), bevel: 0, ghost: true }));
    a += (long + b.between(4, 22)) / r;
  }
}
