import { fuse, rule, noise, box, cylinder, type Shape } from '../../architecture/clay/sdf';
import { ground, tinted } from '../../architecture/clay/masonry';
import { curve, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { greatRoot } from '../../architecture/street';
import { branch, foliage, HUE } from '../../quarter/fittings';
import { BASIN, GRIP, POT, RING, WINDLASS } from './plan';

const BARK: Look = { color: 0x7a5238, kind: 'wood', wear: 0.08 };
/** The ways of the great roots: the tall one that carries the pot, the low one behind the house, the arm that comes down to the yard. */
export const TALL: P3[] = [[-16.2, -2.5, 6.2], [-14.6, 3.2, 5.0], [-11, 8.8, 3.4], [-5.2, 12.9, 1.8], [1, 14.1, 1.2], [7.4, 12.6, 1.4], [12.2, 8.2, 2.6], [15.3, 2.8, 3.2], [16.4, -2.5, 3.6]];
const LOW: P3[] = [[-20, -3, -8.5], [-17.4, 3.4, -9.4], [-9.5, 9.0, -10], [1, 10.4, -9.6], [10.6, 8.6, -9.4], [18, 2.6, -8.4], [20.5, -3, -7.6]];
const ARM: P3[] = [[-7.6, 11.4, 2.4], [-9.4, 9.2, 6.2], [-13.6, 5.0, 9.4], [-19, 2.4, 11.2], [-24.6, 0.4, 10.4], [-29, -2.2, 9.2]];
const BACK: P3[] = [[8.6, 12.0, 1.5], [10.4, 11.2, -3], [12.8, 7.8, -8], [15.4, 2.2, -12.6], [16.6, -2.4, -14.5]];

/** Knuckles where it goes into the ground, earth heaped against them. */
function foot(b: Builder, [x, , z]: P3, r: number, seed: number): void {
  for (let k = 0; k < 6; k++) {
    const a = seed + (k / 6) * 6.283 + b.between(-0.25, 0.25), long = r * b.between(2.1, 3.6), bend = b.between(-0.5, 0.5);
    b.tube(curve([[x + Math.sin(a) * r * 0.3, r * 1.2, z + Math.cos(a) * r * 0.3], [x + Math.sin(a) * r * 0.95, r * 0.42, z + Math.cos(a) * r * 0.95], [x + Math.sin(a + bend * 0.4) * long * 0.7, 0.12, z + Math.cos(a + bend * 0.4) * long * 0.7], [x + Math.sin(a + bend) * long, -0.3, z + Math.cos(a + bend) * long]], 16), (t) => r * (0.42 - 0.3 * t), 8, { ...BARK, color: b.pick([0x86603f, 0x6d482f, 0x7a5238]) });
  }
  const mound: Shape = rule((px, y, pz) => { const q = Math.hypot(px - x, pz - z) / (r * 2.6); return (y + 0.06 - 0.5 * Math.exp(-2.4 * q * q) * (1 + 0.3 * noise(px, seed, pz))) * 0.75; }, [x - r * 4, -0.3, z - r * 4, x + r * 4, 0.8, z + r * 4], 1.3);
  b.clay(mound, { color: 0xc48f5c, kind: 'sand', wear: 0.1, ghost: true }, { cell: 0.17, error: 0.016, floor: -0.02, among: ground() });
}
/** What broke the crossroads, eleven years ago, and holds the lamps now. */
export function roots(b: Builder): void {
  // The light of the pot once it hangs, and of the strings: it climbs along the bark.
  b.lamp([POT.up[0], POT.up[1] - 1.9, POT.up[2]], 15, 1.1); b.lamp([-8.4, 5.6, 3.4], 9, 0.7); b.lamp([9.4, 5.9, 2.4], 9, 0.7); b.lamp([0.2, 10.4, 1.6], 8, 0.7);
  const strands = b.far ? 3 : 6;
  greatRoot(b, TALL, 1.75, 0.82, strands); greatRoot(b, LOW, 1.2, 0.62, strands - 1); greatRoot(b, ARM, 0.95, 0.4, strands - 2); greatRoot(b, BACK, 0.8, 0.6, strands - 2);
  for (const [at, r, seed] of [[TALL[0], 1.5, 0.3], [TALL[TALL.length - 1], 1.35, 1.2], [LOW[0], 1.0, 2], [LOW[LOW.length - 1], 0.9, 0.8], [BACK[BACK.length - 1], 0.7, 2.6]] as const) foot(b, at as P3, r, seed);
  // Rootlets that hang from the underside, some with a drop of earth still on them.
  const line = curve(TALL, 60);
  for (let k = 6; k < 54; k += b.far ? 4 : 1) { const [x, y, z] = line[k]; if (y < 6 || Math.abs(x - POT.up[0]) < 2.2) continue; const long = b.between(0.6, 2.6), px = x + b.between(-0.4, 0.4), pz = z + b.between(-0.7, 0.7), sway = b.between(-0.4, 0.4); b.tube(curve([[px, y - 0.9, pz], [px + sway * 0.4, y - 1.2 - long * 0.5, pz], [px + sway, y - 1.1 - long, pz + sway * 0.3]], 8), (t) => 0.07 * (1 - 0.8 * t) + 0.008, 5, { ...BARK, color: tinted(b, 0x86603f, 0.15), ghost: true, fine: long < 1.4 }); }
  // Three that went looking for water, as far as the basin somebody promised them.
  for (const [dx, dz, up] of [[-0.35, -0.9, 0.75], [0.3, -0.7, 0.8], [0.9, -0.5, 0.72]] as const) b.tube(curve([[16.5 + dx * 0.5, 0.9, 4.4], [16.6 + dx, 0.35, 6.2], [16.4 + dx, 0.3, 7.6], [16.4 + dx, up, BASIN.at[2] - 1.2], [16.4 + dx * 0.6, up - 0.02, BASIN.at[2] + dz * 0.8 - 0.1], [16.4 + dx * 0.5, 0.3, BASIN.at[2] + dz * 0.5]], 24), (t) => 0.13 * (1 - 0.7 * t), 7, { ...BARK, color: b.pick([0x86603f, 0x6d482f]), ghost: true });
  // The pulley of the pot, on an iron strap; the ring its rope goes through.
  const iron: Look = { color: 0x4a3530, kind: 'metal', wear: 0.2, ghost: true };
  b.at([POT.pulley[0], POT.pulley[1], POT.pulley[2]], 0, () => { b.at([0, 0, 0], 0, () => b.lathe([[0.08, -0.1], [0.3, -0.1], [0.24, -0.02], [0.24, 0.02], [0.3, 0.1], [0.08, 0.1]], 20, { ...iron, color: HUE.brass }), 0, Math.PI / 2); for (const s of [-0.16, 0.16]) b.tube([[s, -0.12, 0], [s, 1.1, 0]], 0.04, 6, iron); });
  b.at(RING, 0.5, () => { b.at([0, 0, 0], 0, () => b.lathe([[0.05, -0.07], [0.2, -0.07], [0.16, 0], [0.2, 0.07], [0.05, 0.07]], 16, { ...iron, color: HUE.brass }), 0, Math.PI / 2); for (const s of [-0.1, 0.1]) b.tube([[s, -0.05, 0], [s, 1.3, 0.1]], 0.03, 6, iron); });
}
/** What grows on them once there is water again: it greens over the house like a hat. */
export function crown(b: Builder): void {
  const clumps: { at: P3; r: number }[] = [], hang = (line: P3[], from: number, to: number, count: number, r: number): void => { const path = curve(line, 80); for (let k = 0; k < count; k++) { const t = from + ((to - from) * (k + 0.5)) / count, [x, y, z] = path[Math.min(path.length - 1, Math.round(t * (path.length - 1)))], own = r * b.between(0.65, 1.2); clumps.push({ at: [x + b.between(-0.6, 0.6), y + own * 0.75 + 0.5, z + b.between(-0.9, 0.9)], r: own }); } };
  hang(TALL, 0.17, 0.86, 34, 1.35); hang(LOW, 0.2, 0.8, 17, 1.05); hang(ARM, 0.05, 0.6, 8, 0.75); hang(BACK, 0.05, 0.6, 6, 0.8);
  foliage(b, clumps, { leaf: b.far ? 0.52 : 0.36, thick: b.far ? 0.7 : 0.5, flower: 0.22 });
  // Tresses, longer at the sides, never before the pot.
  const line = curve(TALL, 70);
  for (let k = 12; k < 58; k += 1) {
    const [x, y, z] = line[k];
    if (Math.abs(x - POT.up[0]) < 2.6 || y < 7) continue;
    for (const side of [-1, 1]) { const long = b.between(0.8, 3.2) * (0.6 + 0.5 * Math.abs(x) / 11), px = x + b.between(-0.3, 0.3), pz = z + side * b.between(0.9, 1.5), rose = b.random() < 0.4; for (let d = 0; d < long; d += b.far ? 0.42 : 0.16) { const t = d / long, bloom = rose && t > 0.35; b.blade([px + 0.09 * Math.sin(d * 5 + k), y + 0.2 - d, pz], b.random() * 6.3, b.between(-1, 0.1), (bloom ? 0.2 : 0.26) * (b.far ? 1.6 : 1), 0.15, 0.8, bloom ? HUE.fuchsia : HUE.leaf, bloom ? HUE.fuchsiaLight : HUE.young, 2); } }
  }
  for (const [n, from, to] of [[0, [-9, 11, 2.6], [-13.5, 14.2, 4.6]], [1, [3, 14.6, 1.2], [6.2, 17.4, 2.8]], [2, [-3, 14.2, 1.4], [-5.4, 17, -0.8]], [3, [10.4, 10.4, 2], [14.8, 12.8, 0.6]]] as const) branch(b, [from as unknown as P3, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + 0.5, (from[2] + to[2]) / 2 + (n % 2 ? 0.6 : -0.6)], to as unknown as P3], 0.24, b.far ? 0.5 : 2);
}
/** The one that holds the pipe: three turns, and where it comes from. Its line is also what it leaves by. */
export const COIL: P3[] = (() => {
  const [x, y, z] = GRIP, turns: P3[] = [];
  for (let k = 0; k <= 30; k++) { const t = k / 30, a = 1.2 + t * 3.1 * Math.PI * 2; turns.push([x + Math.sin(a) * 0.36, y + Math.cos(a) * 0.36, z + 0.85 - 1.5 * t]); }
  return [[15.6, 1.7, 3.3], [14.8, 0.9, 3.0], [13.7, 0.35, 2.9], [12.95, 0.42, 2.3], ...turns] as P3[];
})();
export function coil(b: Builder): void { b.tube(COIL, (t) => 0.21 * (1 - 0.72 * t) * (1 + 0.1 * Math.sin(t * 60)), 9, { color: 0x86603f, kind: 'wood', wear: 0.05, ghost: true }); }

/** Two posts, a drum, a crank on each side of it by a wheel as tall as Pete. */
export function windlass(b: Builder): void {
  const wood: Look = { color: 0x7a4c2e, kind: 'wood', wear: 0.2 };
  b.at(WINDLASS, 0.5, () => {
    for (const s of [-1, 1]) { b.clay(fuse(0.05, box(0.24, 1.7, 0.3, 0.05).at(s * 0.72, 0.8, 0), box(0.26, 0.22, 1.3, 0.05).at(s * 0.72, 0.1, 0)).uneven(0.012, 0.3, 3 + s), wood, { cell: 0.06, error: 0.006, floor: 0 }); b.tube([[s * 0.72, 0.95, 0.06], [s * 0.72, 0.15, 0.58]], 0.05, 6, { ...wood, ghost: true }); }
    b.at([0, 0, 0], 0, () => b.clay(cylinder(0.5, 0.05).at(0, 0, 0), { color: 0xb98452, kind: 'sand', ghost: true }, { cell: 0.09, error: 0.01, floor: 0 }));
  });
}
