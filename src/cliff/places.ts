import { boulder, stone, tinted } from '../architecture/clay/masonry';
import type { Builder, Look, P3 } from '../architecture/mesh';
import { banner, basket, climber, crate, foliage, heap, lantern, main, pot, sack, valve } from '../quarter/fittings';
import type { Dweller } from '../quarter/house';
import { home, lowWall } from './homes';
import { barrel, DARK, decking, IRON, railing, ring, rope, strut, timber, TONE, tomatoes, tresses, WOOD } from './kit';
import { BED, HAMLET, LIFT, onTerrace, QUAY } from './plan';

/** Past the Porch, in the bend: the house of the mender of nets, whose front everybody sees through the vault. It looks at the road. */
export function landing(b: Builder): void {
  home(b, { w: 7.4, h: 5.6, d: 4, color: 0xecd3a4, eyes: [{ x: -1.9, y: 0.1, w: 1.5, h: 2.5, kind: 'door', color: TONE.green }, { x: 1.1, y: 1.05, kind: 'big' }, { x: 2.7, y: 3.4, kind: 'shut', color: TONE.green }, { x: -0.2, y: 3.4, kind: 'shut', color: TONE.green }, { x: -2.6, y: 3.6, kind: 'slit' }, { x: 0.4, y: 3.4, kind: 'slit', side: true }, { x: 0.9, y: 1.1, kind: 'shut', side: true, color: TONE.green }], top: 'garden', shade: [1.1, 1.9, 2.95], scars: 3, beams: 6, cell: 0.085 });
  b.at([3.3, 4.5, 0.5], Math.PI / 2 - 0.1, () => banner(b, 1.1, 2.1));
  main(b, [[-4.3, 7.4, 0.2], [-4.3, 2.6, 0.45], [-5.6, 2.4, 0.5], [-5.6, -0.4, 0.5]], 0.26, { every: 1.7 }); b.at([-4.3, 4.6, 0.75], 0, () => valve(b, 0.4, 0.25));
  climber(b, [[-3.4, 0.2, 0.25], [-3.3, 1.6, 0.25], [-3.5, 3, 0.25], [-3, 4.4, 0.3], [-1.6, 4.9, 0.3]], { r: 0.42, flower: 0.6, thick: 1.2 });
  // Nets hung to dry, helmets to mend.
  for (const x of [0.2, 3.6]) timber(b, [x, 0, 1.7], [x, 2.3, 1.6], 0.12, 0.12, { ...DARK, ghost: true }); timber(b, [0, 2.2, 1.65], [3.8, 2.24, 1.65], 0.1, 0.1, { ...DARK, ghost: true });
  if (!b.far) { const at = (u: number, v: number): P3 => [0.3 + 3.2 * u, 2.18 - 1.5 * v * (0.8 + 0.2 * Math.sin(u * 7)), 1.66 + 0.12 * Math.sin(u * 9 + v * 3)]; for (let k = 0; k <= 9; k++) b.tube(Array.from({ length: 6 }, (_, i) => at(k / 9, i / 5)), 0.012, 3, { color: 0xb59a6a, kind: 'straw', ghost: true }); for (let k = 0; k <= 4; k++) b.tube(Array.from({ length: 10 }, (_, i) => at(i / 9, k / 4)), 0.012, 3, { color: 0xb59a6a, kind: 'straw', ghost: true }); }
  b.at([2.3, 0, 1.0], 0.2, () => barrel(b)); b.at([-0.6, 0, 0.8], 0, () => crate(b, 0.7, 0.5, 0.4, () => heap(b, 0.6, 0.4, 0.09, [TONE.tomato, 0xe58a2e]))); b.at([-3.3, 0, 0.9], 1, () => pot(b, 0.26, 0.44, 0x9a6a48, 'agave')); b.at([4.2, 0, 0.8], 1, () => sack(b, 0.6));
  b.at([-1.9, 2.95, 0.5], 0, () => lantern(b, 0.2, 1, 1.1, 7)); timber(b, [-1.9, 3, -0.1], [-1.9, 3, 0.55], 0.07, 0.08, IRON);
}
/** What stands on the needle, over the café: a room for one, its tomatoes, the great hoist. In the frame of the café. */
export function perch(b: Builder): void {
  b.at([-1.3, 4.35, -2.3], -0.2, () => home(b, { w: 3.2, h: 2.5, d: 2.7, color: 0xf0dcc0, eyes: [{ x: 0.6, y: 0, kind: 'door', color: TONE.green }, { x: -0.8, y: 1.05, kind: 'shut' }, { x: 0, y: 1.1, kind: 'slit', side: true }], top: 'garden', beams: 4, cell: 0.08 }));
  tomatoes(b, [[-3.2, 4.4, -1.2], [-2.6, 4.55, -0.9], [-1.9, 4.45, -0.8], [-1.2, 4.3, -0.7]], { r: 0.45, fruits: 10, size: 0.13 });
  tomatoes(b, [[0.6, 4.4, -1.1], [1.4, 4.45, -1.0], [2.1, 4.2, -1.2]], { r: 0.42, fruits: 6, size: 0.12 });
}
/** La serre du plateau: a house of glass hung under the rim, one hour of sun by ticket. x along the wall, the void along +z, its floor at y = 0. */
export function glasshouse(b: Builder): void {
  const w = 9.6, d = 4.2, h = 2.6, rib: Look = { color: TONE.copper, kind: 'copper', wear: 0.12, ghost: true }, glass: Look = { color: 0xbfe0d8, kind: 'glass', glow: 0.22, ghost: true };
  b.at([0, 0, d / 2 - 0.4], 0, () => decking(b, w + 0.6, d + 1.4, { each: 0.32, joists: 4 }));
  railing(b, [[-w / 2 - 0.2, 0, d + 0.2], [w / 2 + 0.2, 0, d + 0.2], [w / 2 + 0.2, 0, 0.4]], 0.6, 0.4, { solid: false });
  // Its section: a wall of glass, then half a vault that comes back to the rock.
  const section = (t: number): [number, number] => (t < 0.42 ? [d - 0.35, 0.1 + (h - 0.1) * (t / 0.42)] : [Math.cos(((t - 0.42) / 0.58) * Math.PI * 0.5) * (d - 0.35), h + Math.sin(((t - 0.42) / 0.58) * Math.PI * 0.5) * 1.9]);
  const bays = 8, rows = 7;
  for (let k = 0; k <= bays; k++) b.tube(Array.from({ length: 15 }, (_, i) => { const [z, y] = section(i / 14); return [(-0.5 + k / bays) * w, y, z] as P3; }), k % 4 ? 0.055 : 0.09, 6, rib);
  for (let r = 0; r <= rows; r++) { const [z, y] = section(r / rows); b.tube([[-w / 2, y, z], [w / 2, y, z]], r % 3 ? 0.035 : 0.07, 5, rib); }
  for (let k = 0; k < bays; k++) for (let r = 0; r < rows; r++) { // Low, most of the panes are open or gone: one sees what grows. The roof keeps nearly all of its own.
      if (b.random() < [0.8, 0.9, 0.62, 0.5, 0.3, 0.2, 0.1][r]) continue; const [z0, y0] = section((r + 0.04) / rows), [z1, y1] = section((r + 0.96) / rows), x0 = (-0.5 + k / bays) * w + 0.05, x1 = (-0.5 + (k + 1) / bays) * w - 0.05; b.sheet((u, v): P3 => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * (1 - v), z0 + (z1 - z0) * (1 - v)], 1, 1, 0.012, { ...glass, color: tinted(b, 0xbfe0d8, 0.08) }); }
  for (const s of [-1, 1]) { const x = (s * w) / 2; b.at([x, 0, 0], (s * Math.PI) / 2, () => { for (let k = 1; k < 5; k++) { if (s < 0 && (k === 2 || k === 3)) continue; const z = (k / 5) * (d - 0.35), top = h + 1.9 * Math.sqrt(1 - (z / (d - 0.35)) ** 2); b.tube([[-s * z, 0, 0], [-s * z, top, 0]], 0.04, 5, rib); } b.tube([[0, h, 0], [-s * (d - 0.35), h, 0]], 0.06, 5, rib); }); }
  // Beams out of the rim, chains, struts under it.
  for (const x of [-3.6, 0, 3.6]) { timber(b, [x, h + 3.6, -2.4], [x, h + 3.7, d + 0.6], 0.32, 0.36, DARK); rope(b, [x, h + 3.5, d + 0.2], [x, 0, d + 0.2], 0, 0.04, IRON); b.at([0, -0.25, -0.6], 0, () => strut(b, x, 3.2, d + 0.2, 0.26)); }
  b.at([3.6, h + 3.45, d + 0.5], 0, () => ring(b, 0.6, 0.42));
  // What grows in it: everything that has paid.
  for (let k = 0; k < 9; k++) { const x = (-0.44 + (0.88 * k) / 8) * w, z = b.between(0.8, 3); b.at([x, 0.05, z], k, () => pot(b, 0.26, 0.4, [0x9a6a48, 0x5f7f8a, 0xc98a4a][k % 3], 'none')); foliage(b, Array.from({ length: 3 }, (_, i) => ({ at: [x + b.between(-0.2, 0.2), 0.75 + i * 0.5, z + b.between(-0.2, 0.2)] as P3, r: b.between(0.35, 0.55) })), { low: 0x5f8a2e, high: 0xb4cf4a, leaf: 0.17, thick: 0.9, flower: 0.26, tints: [0xd8379a, 0xf0cf5a, 0xe58a2e, 0xf4e4d0] }); }
  for (const x of [-3, 0.4, 3.4]) b.at([x, h + 1.1, 1.4], 0, () => lantern(b, 0.3, 1.2, 1.6, 8));
  b.at([-2, 0.05, d + 0.2], 0, () => tresses(b, 2.4, 2.4, { flower: 0.4 })); b.at([2.4, 0.05, d + 0.2], 0, () => tresses(b, 1.8, 1.7, { flower: 0.4 }));
}
/** Le Fond: the landing of the river, its lanterns lit in full day, a boat that waits. In the frame of the town. */
export function bottom(b: Builder): void {
  const y = QUAY[1], wet: Look = { color: 0xa9786a, kind: 'stone', wear: 0.25 };
  b.at(QUAY, 0.1, () => {
    for (let k = 0; k < 9; k++) for (let j = 0; j < 3; j++) b.at([-5.2 + k * 1.3 + b.between(-0.05, 0.05), -0.9, -1.4 + j * 1.25], b.between(-0.03, 0.03), () => stone(b, 1.27, 1.0, 1.22, { ...wet, color: tinted(b, 0x9c6a5c, 0.09) }, { bites: 5, deep: 0.08, cell: 0.12 }));
b.at([-3, 0, 2.4], Math.PI + 0.1, () => home(b, { w: 4.4, h: 2.7, d: 3, color: 0xd0a184, eyes: [{ x: -0.9, y: 0, kind: 'door', color: TONE.green }, { x: 1, y: 0.95, kind: 'shut', lit: 1 }, { x: 0, y: 1, kind: 'slit', side: true, lit: 1 }], top: 'lean' }));
    b.at([4.4, 0, 3.1], Math.PI - 0.3, () => home(b, { w: 3.6, h: 4.4, d: 3.2, color: 0xc99a80, eyes: [{ x: 0.7, y: 0, kind: 'door', color: TONE.indigo }, { x: -0.8, y: 1, kind: 'shut', lit: 1 }, { x: 0.3, y: 2.9, kind: 'shut', lit: 1 }], top: 'garden' }));
    b.at([9.6, 0, 1.6], Math.PI + 0.35, () => home(b, { w: 3.2, h: 2.4, d: 2.8, color: 0xd9ac8c, eyes: [{ x: 0, y: 0, w: 1.3, h: 1.9, kind: 'door', color: 0x8a5a34 }], top: 'line' }));
    for (const x of [-4.6, -1.4, 1.9, 5.0]) { timber(b, [x, 0, -1.7], [x, 2.6, -1.7], 0.14, 0.14, DARK); timber(b, [x, 2.5, -1.7], [x, 2.55, -2.3], 0.08, 0.09, IRON); b.at([x, 2.48, -2.2], 0, () => lantern(b, 0.2, 1.3, 2, 11)); }
    for (const x of [0.6, 1.5, 3.6]) b.at([x, 0.1, 0.4], x, () => crate(b, 0.8, 0.6, 0.5, () => {})); b.at([2.6, 0.1, 0.7], 0, () => barrel(b)); b.at([4.4, 0.1, 0.2], 0, () => basket(b, 0.36, 0.4));
    // The boat, patched with copper.
    b.at([1.4, -0.95, -4.1], 0.12, () => { const hull = (u: number, v: number): P3 => { const x = (u - 0.5) * 5, half = 0.85 * Math.sqrt(Math.max(0.02, 1 - (2 * u - 1) ** 4)), a = (v - 0.5) * Math.PI; return [x, 0.75 - Math.cos(a) * 0.95 * (0.6 + 0.4 * half) + 0.35 * (2 * u - 1) ** 4, Math.sin(a) * half]; }; b.sheet((u, v) => hull(1 - u, v), 18, 9, 0.06, { ...WOOD, color: 0x3f7d72, wear: 0.4 }); for (const x of [-1, 0.2, 1.3]) timber(b, [x, 0.62, -0.75], [x, 0.62, 0.75], 0.3, 0.06, WOOD); });
  });
  for (let k = 0; k < 11; k++) b.at([QUAY[0] + b.between(-20, 20), y - 0.9, QUAY[2] + b.between(7, 15)], k, () => boulder(b, b.between(0.7, 2), { color: 0x8a4c3a, kind: 'rock' }));
  // What grows where there is water: reeds along the bank, and five willows.
  const green = { low: 0x47702a, high: 0x9dbb42, leaf: 0.36, thick: 0.7 };
  for (let k = 0; k < 16; k++) { const side = k % 2 ? 1 : -1; foliage(b, [{ at: [QUAY[0] + side * b.between(8, 24), y - 0.3, QUAY[2] + b.between(-1.6, 6)], r: b.between(0.6, 1.2) }], green); }
  for (const [x, z, h] of [[-9, 3, 3.4], [-15, 0.5, 4.2], [14.5, 3.5, 3.8], [19, -0.5, 3], [0.8, 7, 4.4]]) { const X = QUAY[0] + x, Z = QUAY[2] + z; b.tube([[X, y - 0.6, Z], [X + 0.2, y + h * 0.5, Z - 0.1], [X - 0.1, y + h, Z + 0.1]], (t) => 0.22 - 0.1 * t, 7, { color: 0x6e4a35, kind: 'wood', ghost: true }); foliage(b, Array.from({ length: 6 }, (_, k) => ({ at: [X + Math.cos(k * 1.1) * 1.0, y + h + b.between(-0.7, 0.8), Z + Math.sin(k * 1.1) * 1.0] as P3, r: b.between(0.9, 1.25) })), green); }
  // Where the cage of the ferryman comes down: planks, a lantern, what waits to go up.
  b.at([LIFT.x, BED + 2.6, LIFT.z], 0.3, () => { decking(b, 5, 4.2); for (const s of [-2.1, 2.1]) for (const e of [-1.7, 1.7]) timber(b, [s, -2.4, e], [s, 0, e], 0.24, 0.24, DARK); timber(b, [2.1, 0, 1.7], [2.1, 2.7, 1.7], 0.16, 0.16, DARK); timber(b, [2.1, 2.6, 1.7], [1.5, 2.6, 1.7], 0.09, 0.1, IRON); b.at([1.55, 2.55, 1.7], 0, () => lantern(b, 0.2, 1.3, 2, 12)); b.at([-1.7, 0, 1.3], 0.2, () => crate(b, 0.8, 0.6, 0.5, () => {})); b.at([-1.6, 0.52, 1.25], 0.5, () => crate(b, 0.6, 0.5, 0.4, () => {})); b.at([1.9, 0, -1.4], 0, () => barrel(b)); });
}
/** The hamlet of the next spur, and the small viaduct a kilometre down the river: seen, not visited. */
export function hamlet(b: Builder): void {
  const raw = b as unknown as { far: boolean }, far = raw.far; raw.far = true;
  const spots: [number, number, number, number, number, 'garden' | 'gable' | 'bare'][] = [[-0.6, 0.1, 5, 4, 0.3, 'bare'], [-0.1, -0.1, 4.4, 6, 0.5, 'garden'], [0.42, 0.15, 5, 3.4, 0.2, 'bare'], [0.75, -0.2, 4, 5, 0.6, 'garden'], [-0.35, 0.62, 4, 2.8, 0.4, 'garden'], [0.2, 0.66, 4.6, 2.6, 0.1, 'bare'], [-0.8, -0.35, 4, 6.4, 0.2, 'bare']];
  for (const [u, v, w, h, yaw, top] of spots) b.at(onTerrace(HAMLET, u, v), yaw, () => home(b, { w, h, d: 4, color: b.pick([TONE.lime, 0xf0d5b0, 0xe8b898]), eyes: [{ x: -w * 0.2, y: 0, kind: 'door' }, { x: w * 0.22, y: Math.min(1, h - 1.6), kind: 'big' }, { x: 0, y: h - 1.5, w: 0.7, h: 0.9, kind: 'slit' }, { x: 0, y: 1, w: 0.7, h: 0.9, kind: 'slit', side: true }], top, cell: 0.13, scars: 0 }));
  lowWall(b, Array.from({ length: 9 }, (_, i) => { const t = -0.3 + (2.9 * i) / 8, co = Math.cos(t), s = Math.sin(t), r = 0.95 / (Math.abs(co) ** 3.4 + Math.abs(s) ** 3.4) ** (1 / 3.4); return onTerrace(HAMLET, co * r, s * r); }));
  raw.far = far;
}
export function viaduct(b: Builder): void {
  const long = 200, high = -12, n = 11, span = long / n, look: Look = { color: 0xc98f5a, kind: 'stone', wear: 0.1 };
  b.slab([[-long / 2, -46], [long / 2, -46], [long / 2, high], [-long / 2, high]], 7, look, Array.from({ length: n }, (_, k) => { const c = -long / 2 + (k + 0.5) * span, half = span * 0.4, spring = high - 5 - half; return [[c + half * 0.82, -45.5], [c + half, spring], ...Array.from({ length: 9 }, (_, i) => { const a = ((i + 1) / 10) * Math.PI; return [c + Math.cos(a) * half, spring + Math.sin(a) * half] as [number, number]; }), [c - half, spring], [c - half * 0.82, -45.5]] as [number, number][]; }));
  b.at([0, high - 0.4, 3.5], 0, () => b.box(long, 1.2, 8.4, look));
  for (let k = 0; k < 7; k++) b.at([b.between(-0.36, 0.36) * long, high + 0.7, 3.5], 0, () => b.box(b.between(5, 9), b.between(4, 7), 5, { color: tinted(b, TONE.hut, 0.08) }));
}
export const MENDERS: Dweller[] = [{ who: 'leek', at: [1.6, 0, 2.2], face: 2.9, act: 'wrench', holds: 'wrench', size: 1.05 }], TICKETS: Dweller[] = [{ who: 'pear', at: [-3.4, 0, 4.0], face: 0.2, act: 'sit' }, { who: 'pumpkin', at: [-1.6, 0, 4.0], face: 0.2, act: 'bathe' }, { who: 'garlic', at: [2.8, 0, 2.2], face: 0.4, act: 'water', holds: 'watering' }], FERRY: Dweller[] = [{ who: 'onion', at: [0, 0.12, -1], face: 3, act: 'wave' }];
