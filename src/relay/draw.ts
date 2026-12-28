import type { Builder } from '../architecture/mesh';
import { HOMES } from './hamlet';
import { PLACE, ROOF } from './site';
import { LIME } from './station';

/** Les Trois-Gouttes as one sees it from the other end of a plain: its masses, at their places, drawn in a blink. What stands there is in src/relay/models.ts. */
export function bones(b: Builder): void {
  b.reseed(5);
  const lime = { color: LIME, wear: 0.2 }, box = (x: number, z: number, w: number, h: number, d: number, color: number, yaw = 0, y = 0) => b.at([x, y, z], yaw, () => b.box(w, h, d, { color, wear: 0.2 }, 0.3));
  // The leaf: a third of what one sees of the place.
  b.sheet((u, v) => { const t = 1 - u, w = 5.5 * Math.sin(Math.PI * Math.min(1, 0.05 + 0.95 * t) ** 0.72) ** 0.8, s = 1 - v * 2; return [-14.2 + 22.4 * t, 5.1 + 1.25 * Math.sin(Math.PI * Math.min(1, t * 0.86)) + 1.9 * t ** 1.7 + 0.55 * Math.abs(s) ** 1.6 * (w / 5), 0.75 - s * w]; }, 16, 8, 0.12, { color: 0x74b3a0, kind: 'copper', wear: 0.3 }, { color: 0xa65a32, kind: 'copper' });
  b.tube([[-12.6, 0, 0.95], [-12.8, 3, 0.95], [-13.3, 4.8, 0.95], [-10, 6.1, 0.95]], (t) => 0.75 - 0.4 * t, 8, lime);
  box(-9.5, -6.1, 13.1, ROOF + 0.44, 7.7, LIME); b.at([-9.5, 0, -6.1], 0, () => b.box(13.2, 1, 7.8, { color: 0xa83a2c }));
  b.at([PLACE.bakery[0], 0, PLACE.bakery[1]], -0.14, () => { b.sheet((u, v) => { const a = (1 - u) * Math.PI; return [-Math.cos(a) * 6.6, Math.sin(a) * 4.6 * (1 - 0.35 * v * v), -0.2 - v * 8.5]; }, 12, 5, 0.1, { color: 0xc99a63, kind: 'sand' }); b.at([0, 0, 0], 0, () => b.box(9.4, 3.6, 0.7, lime, 1.6)); b.tube([[-0.5, 5.2, -1.3], [1.9, 7.15, -0.55], [6.7, 8.55, -0.1]], (t) => 0.12 + 0.4 * Math.sin(Math.PI * Math.min(1, t)), 6, { color: 0xd69a34, kind: 'metal' }); });
  const home = (key: keyof typeof HOMES, w: number, h: number, d: number, color: number) => { const { at: [x, z], yaw } = HOMES[key]; b.at([x, 0, z], yaw, () => b.at([0, 0, -d / 2], 0, () => b.box(w, h, d, { color, wear: 0.2 }, 0.3))); };
  home('josette', 6.4, 5.35, 5.2, 0xd9a183); home('depot', 8.2, 3.1, 5, 0xd8ae6c); home('stairs', 5.6, 5.75, 5.4, 0xd8ae6c); home('tall', 5.2, 6.2, 5, 0xe0c3a6); home('low', 6.6, 3.3, 5.2, LIME);
  b.at([HOMES.tall.at[0], 6, HOMES.tall.at[1] - 2], HOMES.tall.yaw, () => { b.box(3.2, 2.6, 3.2, { color: 0xe0c3a6 }); b.at([0, 2.5, 0], 0, () => b.lathe([[2.3, 0], [0, 1.15]], 12, { color: 0x79ab97, kind: 'copper' })); });
  b.at([PLACE.tower[0], 2.6, PLACE.tower[1]], 0, () => { b.lathe([[0, 0], [1.25, 0], [1.25, 2.5], [0, 3.3]], 12, { color: 0x9a5c38, kind: 'copper' }); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.tube([[x, -2.6, z], [x, 0, z]], 0.1, 4, { color: 0x7a5238 }); });
  // What rises over the plain: the great tank of enamel, and the three drops over the road.
  b.at([PLACE.beacon[0], 0, PLACE.beacon[1]], 0.35, () => {
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.tube([[x * 2.45, -0.3, z * 2.45], [x * 1.5, 9, z * 1.5]], 0.16, 4, { color: 0x6b4334, kind: 'metal' });
    b.at([0, 9, 0], 0, () => { b.lathe([[0, 0], [2.35, 0], [2.35, 0.62]], 12, { color: 0xb23a2b, kind: 'plain' }); b.lathe([[2.35, 0.62], [2.35, 3.58]], 12, { color: 0xf4e8cf, kind: 'plain' }); b.lathe([[2.35, 3.58], [2.35, 4]], 12, { color: 0xb23a2b, kind: 'plain' }); b.lathe([[2.77, 3.9], [2.77, 4], [0.28, 5.72], [0, 6]], 12, { color: 0x4f9a8b, kind: 'copper' }); });
  });
  b.at([45, -0.2, 12.2], 0.12, () => { b.tube([[0, 0, 0], [0, 12.9, 0.1], [0, 16.2, 1.3], [0, 17.2, 3.2], [0, 16.4, 4.9]], (t) => 0.32 - 0.18 * t, 5, { color: 0x86bfa9, kind: 'copper' }); for (const [y, z, r] of [[14.2, 4.9, 0.85], [13.4, 2.7, 0.7], [11.7, 4.3, 0.6]] as const) b.at([0, y, z], 0, () => b.lathe([[0, -r], [r * 0.8, -0.5 * r], [r, 0], [r * 0.5, r], [0, 1.9 * r]], 8, { color: 0x2f9fae, kind: 'plain' })); b.at([0, 7.6, 2.7], Math.PI / 2, () => b.box(6.6, 2.2, 0.2, { color: 0xf0e2c2, kind: 'plain' })); });
}
