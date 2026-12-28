import type { Builder, Look } from '../../architecture/mesh';
import { ellipsoid } from '../../architecture/clay/sdf';
import { timber } from '../../quarter/fittings';
import { ARM, BEAM, CRATE, ENGINE, ROCKS, TENDER, TOWER } from './plan';

const RED: Look = { color: 0x8e3a2c, kind: 'metal', wear: 0.35 }, BLUE: Look = { color: 0x3f5f6b, kind: 'metal', wear: 0.4 }, DARK: Look = { color: 0x3a3330, kind: 'metal', wear: 0.3 }, OAK: Look = { color: 0x7a4c2e, kind: 'wood', wear: 0.25 };
export function engine(b: Builder): void {
  const { cab: [z0, z1], floor, wide, roof, boiler } = ENGINE;
  b.at([0, floor - 0.3, 0.2], 0, () => b.box(2.5, 0.3, 12, RED));
  b.at([0, boiler.y, z1], 0, () => b.lathe([[0, 0], [boiler.r, 0], [boiler.r, 7.6], [0.9, 8], [0, 8]], 28, BLUE), Math.PI / 2);
  b.at([0, 3.4, 4.35], 0, () => b.lathe([[0.3, 0], [0.28, 0.8], [0.7, 1.6], [0.5, 1.95]], 18, DARK));
  for (const s of [-1, 1]) b.at([s * wide, floor, (z0 + z1) / 2], (s * Math.PI) / 2, () => b.slab([[-1.45, 0], [-0.3, 0], [-0.3, 1], [0.3, 1], [1.45, 1], [1.45, 2.35], [-1.45, 2.35]], 0.1, RED));
  b.at([0, roof, (z0 + z1) / 2], 0, () => b.sheet((u, v) => [(0.5 - u) * 3.2, 0.4 * Math.sin(u * Math.PI), (v - 0.5) * 3.6], 10, 1, 0.1, DARK));
}
export function tender(b: Builder): void { b.at([0, 0.9, 0], 0, () => b.box(2.7, TENDER.top - 0.9, TENDER.half * 2, RED)); }
export function tower(b: Builder): void {
  for (const x of [-1.3, 1.3]) for (const z of [-1.3, 1.3]) timber(b, [x * 1.2, -1.5, z * 1.2], [x, TOWER.high, z], 0.26, 0.26, OAK);
  b.at([0, TOWER.high, 0], 0, () => b.lathe([[0, 0], [TOWER.r, 0], [TOWER.r * 0.94, TOWER.tall], [TOWER.r * 1.15, TOWER.tall], [0, TOWER.tall + 1.7]], 24, OAK));
}
export function arm(b: Builder): void { timber(b, [0, 0, 0], [-ARM.long, 0, 0], 0.26, 0.26, { color: 0xb5713c, kind: 'copper', wear: 0.2 }); b.at([-ARM.long, -1.3, 0], 0, () => b.lathe([[0.16, 0], [0.2, 1.2]], 12, { color: 0xcbb187, kind: 'cloth' })); }
export function cord(b: Builder): void { b.tube([[0, 0.65, 0], [0, 0, 0]], 0.012, 5, { color: 0xb08a55, kind: 'straw' }); b.at([0, -0.12, 0], 0, () => b.box(0.05, 0.12, 0.14, OAK, 0.02)); }
export function crate(b: Builder): void { const [x, y, z] = CRATE.half; b.at([0, -y, 0], 0, () => b.box(x * 2, y * 2, z * 2, OAK, 0.02)); }
export function boulder(b: Builder, k: number): void { const { r, seed } = ROCKS[k]; b.clay(ellipsoid(r * 1.06, r * 0.86, r * 0.96).uneven(r * 0.18, r * 0.9, seed, 2), { color: 0xbd6f49, kind: 'rock' }, { cell: 0.12 }); }
export function beam(b: Builder): void { const [x, y, z] = BEAM.half; b.at([0, -y, 0], 0, () => b.box(x * 2, y * 2, z * 2, OAK, 0.04)); }
