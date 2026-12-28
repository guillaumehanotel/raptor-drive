import type { Builder, Look, P3 } from '../architecture/mesh';
import { gunwale, Hull, liner, plate } from './hull';
import { agave, balk, bar, barrel, bollard, box, chain, coil, curtain, drift, fence, H, IRON, jar, lampPost, mixed, noise, porthole, rope, shipLamp, small, TAU, tin, tinted, washing } from './kit';
import { bench, glowPane } from './lane';
import { crate, door, pot, sack, sash } from './more';

/** The quay toward the south, in three beats: a tug one lives in, the bridge of the harbour master, the nets under a sail; then the ribs of a ship over the road, and the light. */
const WOOD: Look = { color: 0x74462c, kind: 'wood', wear: 0.3 }, OLD: Look = { color: 0x9a8b7c, kind: 'wood', wear: 0.5 }, TAR: Look = { color: H.tar, kind: 'wood', wear: 0.04 };
const ring = (r: number, n = 16): P3[] => Array.from({ length: n + 1 }, (_, k) => [Math.cos((k / n) * TAU) * r, Math.sin((k / n) * TAU) * r, 0]);
const pane = (b: Builder, w: number, h: number, lit: number) => { sash(b, w, h, { lit, frame: 0x6b4128 }); if (lit > 0.5) glowPane(b, w, h); };

/** A tug on its trestles, along x, its stem toward -x, the road at +z. Its deck at 4.4 m, its funnel at 9. */
export function tug(b: Builder): void {
  const hull = new Hull({ long: 15, beam: 5, depth: 3.4, rake: 1.2, counter: 1.4, sheer: [1.5, 0.5], bow: [0.4, 0.34], run: [0.36, 0.2], bilge: 1.3, flare: 0.28 }), up = 1.5;
  b.at([-7.5, up, 0], 0, () => {
    plate(b, hull, { strakes: 9, each: 2.7, paint: (u) => (u > 0.86 ? 0xd8c8ae : u > 0.46 ? 0x2f3d45 : 0x6e2f2a), weeps: [2.4, 5.2, 8.8, 12].map((x) => ({ x, y: 3.1, wide: 0.3, long: 2.2, much: 0.8 })), wear: 0.2, fine: b.far ? 0.3 : 0.9 }); liner(b, hull, 0, 1, { color: 0x3a2a22, kind: 'wood' });
    for (const side of [1, -1] as const) { b.tube(gunwale(hull, 0, 1, side, 0.05, 0, 24), 0.1, 6, { ...WOOD, ghost: true }); b.tube(gunwale(hull, 0.02, 0.98, side, -0.55, 0.12, 24), 0.13, 7, { color: 0x2a211e, kind: 'plain', wear: 0.4, ghost: true }); }
    b.sheet((u, v) => { const p = hull.at(0.04 + 0.92 * v, 1); return [p[0], p[1] - 0.45, (u * 2 - 1) * (p[2] - 0.05)]; }, 3, 12, 0.06, { color: 0x9a7a5c, kind: 'wood', wear: 0.45 });
    for (const x of [3.6, 5.4, 9.6]) { const [t, u] = hull.find(x, 2.35), p = hull.at(t, u, 1, 0.05); b.at(p, 0, () => porthole(b, 0.2, x > 5 && x < 6 ? 0.1 : 0.95)); }
    // The wheelhouse is the kitchen, the funnel still smokes at mealtimes.
    b.at([6.6, 3.0, 0], 0, () => {
      b.box(5.6, 2.1, 3, { color: 0xddcfb6, kind: 'wood', wear: 0.3, bevel: 0.05 }, 0.4); b.at([0, 2.1, 0], 0, () => b.box(6.1, 0.14, 3.6, { color: 0x8f3a2c, kind: 'metal', wear: 0.35, bevel: 0.03 }, 0.4));
      for (const [x, lit] of [[-1.7, 1], [-0.4, 0], [2, 1]]) b.at([x, 0.85, 1.52], 0, () => pane(b, 0.75, 0.75, lit)); b.at([0.85, 0.1, 1.5], 0, () => door(b, 0.75, 1.75, 0x5f7f86, { arch: 0.1, ajar: 0.5 }));
      b.at([-1.6, 2.24, 0], 0, () => { b.box(2.3, 1.75, 2.3, { color: 0xddcfb6, kind: 'wood', wear: 0.3, bevel: 0.05 }, 0.5); b.at([0, 1.75, 0], 0, () => b.box(2.9, 0.12, 2.9, { color: 0x8f3a2c, kind: 'metal', wear: 0.35, bevel: 0.03 }, 0.5)); for (const [x, z, yaw] of [[-0.5, 1.17, 0], [0.5, 1.17, 0], [-1.17, 0, -Math.PI / 2], [0.4, -1.17, Math.PI]]) b.at([x, 0.7, z], yaw, () => pane(b, 0.8, 0.72, 1)); b.lamp([0, 1, 1.8], 3.5, 0.6); b.at([0.2, 1.87, 0], 0, () => { b.lathe([[0.18, 0], [0.18, 0.1], [0.05, 0.14]], 9, IRON); b.at([0, 0.32, 0], 0.4, () => b.lathe([[0, -0.2], [0.16, -0.18], [0.24, 0.1], [0, 0.12]], 12, { color: H.brass, kind: 'metal', wear: 0.25, ghost: true }), 1.2); }); });
      b.at([1.6, 2.2, 0], 0, () => { b.lathe([[0.62, 0], [0.62, 1.0], [0.63, 1.0], [0.63, 1.5], [0.6, 1.5], [0.6, 2.5], [0.66, 2.55], [0.66, 2.7], [0.5, 2.72], [0.5, 2.2], [0, 2.2]], 20, { color: 0x2f2b2c, kind: 'metal', wear: 0.35 }); b.at([0, 1.02, 0], 0, () => b.lathe([[0.645, 0], [0.645, 0.46]], 20, { color: 0xc9a66a, kind: 'metal', wear: 0.3, ghost: true })); for (const s of [-1, 1]) rope(b, [0, 2.5, 0], [s * 1.6, 0, 1.4], 0.06, 0.014); });
    });
    balk(b, [3.2, 3.2, 0], [3.0, 8.6, 0], 0.17, 0.17, WOOD); rope(b, [3, 8.4, 0], [0.2, 4.9, 0], 0.15, 0.016); rope(b, [3, 8.4, 0], [8.2, 7.8, 0], 0.4, 0.016); washing(b, [3.05, 6.6, 0.1], [4.7, 6.4, 1.0], [0xe6dccb, 0x8f3026], 0.12); b.at([3.05, 7.2, 0.14], 0, () => shipLamp(b, 1, 0.8, 6));
    washing(b, [10.2, 5.2, 1.2], [14.2, 4.9, 0.8], [0xe6dccb, 0x7d9db5, 0xc9a66a, 0x8f3026], 0.25); for (const [x, z] of [[14.2, 0.8]]) balk(b, [x, 3, z], [x, 5, z], 0.08, 0.08, OLD); b.at([12.2, 3.05, 0.3], 0, () => { pot(b, 0.3, 0.4, 0xb8694a, 'agave'); }); b.at([1.8, 3.9, 0.1], 0, () => coil(b, 0.4, 5, 0.05));
    for (const [x, k] of [[2, 0], [7.4, 1], [12.4, 2]]) { const [t, u] = hull.find(x, 2.5), p = hull.at(t, u, 1, 0.2); b.at([p[0], p[1] - 0.2, p[2] + 0.05], 0, () => b.tube(ring(0.33), 0.12, 7, { color: 0x2a2422, kind: 'plain', wear: 0.4 + 0.1 * k, ghost: true }, false)); rope(b, [p[0], p[1] + 0.15, p[2] + 0.05], [p[0], 3.6, hull.half(t, 3.4) + 0.05], 0, 0.016); }
  });
  // Trestles, wedges, the ladder of the crew.
  for (const x of [-5.2, -1.6, 2.2, 5.2]) { for (const s of [-1, 1]) { balk(b, [x, -0.2, s * 2.7], [x, up + 1.9, s * 1.95], 0.26, 0.26, TAR); balk(b, [x, 0.9, s * 2.5], [x, up + 0.12, s * 0.3], 0.18, 0.2, TAR); } balk(b, [x, up - 0.05, -2.2], [x, up - 0.05, 2.2], 0.32, 0.34, TAR); balk(b, [x + 0.02, -0.1, 0], [x + 0.02, up - 0.1, 0], 0.5, 0.4, TAR); }
  b.at([1.9, 0, 2.5], 0, () => { for (let n = 0; n < 14; n++) b.at([-1.7 + n * 0.26, 0.24 + n * 0.29, 0.55], 0, () => b.box(0.28, 0.05, 0.75, { ...WOOD, bevel: 0.01 })); for (const z of [0.18, 0.92]) balk(b, [-1.95, 0, z], [1.95, 4.2, z], 0.07, 0.2, WOOD); fence(b, [-1.8, -0.5, 0.8, 1.9].map((x): P3 => [x, ((x + 1.9) / 3.8) * 4.15, 0.95]), 0.85, WOOD); b.at([2.35, 4.13, 0.3], 0, () => b.box(0.9, 0.08, 1.4, { ...WOOD, bevel: 0.012 })); balk(b, [2.7, -0.2, 0.9], [2.7, 4.1, 0.9], 0.12, 0.12, TAR); });
  b.at([-4, 0, 3], 0.1, () => bench(b, 1.6)); b.at([-2.6, 0, 3.3], 0, () => barrel(b, 0.8, 0.3)); b.at([5.6, 0, 3], 0.4, () => { crate(b, 0.8, 0.55, 0.45); b.at([0.05, 0.45, 0], 0.2, () => sack(b, 0.4)); }); b.at([6.8, 0, 2.6], 0, () => jar(b, 0.7, H.jar)); b.at([-6, 0, 2.2], 0, () => agave(b, 0.5));
  // Its propeller, at its foot since the day it was sold and nobody came for it.
  b.at([6.7, 0.62, 1.4], 0.5, () => { for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.4; b.sheet((u, v) => { const r = 0.12 + 0.62 * u, w = 0.44 * Math.sin(Math.min(1, u * 1.1 + 0.12) * 2.6) * (v - 0.5), c = Math.cos(a), s = Math.sin(a); return [c * r - s * w, s * r + c * w, 0.35 * (v - 0.5) * (1 - 0.5 * u)]; }, 6, 4, 0.03, { color: 0xb08a4a, kind: 'copper', wear: 0.4, ghost: true }); } b.at([0, 0, -0.16], 0, () => b.lathe([[0.17, 0], [0.15, 0.24], [0, 0.34]], 12, { color: 0xb08a4a, kind: 'copper', wear: 0.4 }), Math.PI / 2); }, -0.35);
  for (const [x, z, w, yaw] of [[-2, 2.9, 4, 0], [3.6, 3.2, 3, 0], [0, -2.7, 9, Math.PI], [-6.6, 0, 3, -Math.PI / 2]]) b.at([x, 0, z], yaw, () => drift(b, w, 1.3, 0.35, x + z));
}

/** The harbour master lives over the road: he still notes who comes in. Frame: the road along z through the origin, 6 m free between the legs, 4.1 m under the beams. */
export function bridge(b: Builder): void {
  const h = 4.1;
  // Legs: on one side a stair tower of planks, on the other the bare frame of a crane, standing at the very edge.
  for (const z of [-1.7, 1.7]) { balk(b, [3.75, -0.4, z * 1.06], [3.5, h, z], 0.32, 0.32, TAR); balk(b, [-3.5, -0.4, z], [-3.5, h, z], 0.32, 0.32, TAR); balk(b, [-6.2, -0.4, z], [-6.2, h, z], 0.3, 0.3, TAR); balk(b, [3.6, 2.6, z], [1.9, h - 0.1, z], 0.2, 0.22, TAR); balk(b, [-3.5, 2.6, z], [-1.9, h - 0.1, z], 0.2, 0.22, TAR); }
  balk(b, [3.7, 0.9, -1.75], [3.58, 3.4, 1.75], 0.16, 0.2, TAR); balk(b, [3.7, 0.9, 1.75], [3.58, 3.4, -1.75], 0.16, 0.2, TAR);
  for (const z of [-1.8, -0.6, 0.6, 1.8]) balk(b, [-6.6, h + 0.18, z], [4.1, h + 0.18, z], 0.26, 0.34, TAR);
  for (let k = 0; k < 21; k++) b.at([-6.5 + k * 0.52, h + 0.24, 0], b.between(-0.02, 0.02), () => b.box(0.49, 0.08, 4.9 + b.between(-0.1, 0.1), { color: tinted(b, 0x8a6444, 0.12), kind: 'wood', wear: 0.4, bevel: 0.012 }));
  // His room: tin on three sides, the bridge of a ship toward the town.
  b.at([-0.6, h + 0.32, -0.2], 0, () => {
    const w = 7.4, d = 3.3, t = 2.35;
    for (const [yaw, long, z, wet] of [[0, w, d / 2, 1], [Math.PI, w, d / 2, 0], [Math.PI / 2, d, w / 2, 0], [-Math.PI / 2, d, w / 2, 0]] as const) b.at([Math.sin(yaw) * z, 0, Math.cos(yaw) * z], yaw, () => {
      tin(b, long, 0.95, [0x3f5560, 0x4a6470, 0x35474f], { wear: 0.35 }); b.at([0, t - 0.36, 0], 0, () => tin(b, long, 0.38, [0x3f5560, 0x4a6470], { wear: 0.35 }));
      const n = Math.round(long / 1.05); for (let k = 0; k <= n; k++) balk(b, [-long / 2 + (k * long) / n, 0.9, -0.05], [-long / 2 + (k * long) / n, t - 0.3, -0.05], 0.09, 0.09, { color: 0xcdbfa6, kind: 'wood', wear: 0.3 });
      for (let k = 0; k < n; k++) b.at([-long / 2 + ((k + 0.5) * long) / n, 0.95, -0.12], 0, () => pane(b, long / n - 0.1, t - 1.3, (k * 5 + (wet ? 1 : 3)) % 4 === 0 ? 1 : 0.12));
    });
    b.at([-2.3, 0.4, d / 2 + 0.7], 0, () => b.lamp([0, 0.8, 0], 3.5, 0.6));
    for (const s of [-1, 1]) b.sheet((u, v) => [(u - 0.5) * (w + 1) * (s > 0 ? 1 : -1), t + 0.95 - 0.9 * v + 0.03 * Math.sin(u * 50), s * v * (d / 2 + 0.75)], b.far ? 8 : 60, 3, 0.03, { color: s > 0 ? 0x7d3a2e : 0x6b3228, kind: 'metal', wear: 0.4 });
    b.at([2.4, t + 0.3, 0.5], 0, () => { b.lathe([[0.12, 0], [0.12, 1.5]], 9, IRON); b.at([0, 1.5, 0], 0, () => b.lathe([[0.13, 0.02], [0.24, 0.06], [0.03, 0.3], [0, 0.3]], 10, IRON)); });
    // Balls and cones on a yard: what he used to tell the ships, now what he cooks.
    balk(b, [-2.9, t + 0.2, 0], [-2.9, t + 4.6, 0], 0.14, 0.14, WOOD); bar(b, [-4.1, t + 3.7, 0], [-1.7, t + 3.7, 0], 0.08, WOOD); rope(b, [-2.9, t + 4.5, 0], [3.4, t + 0.4, 0], 0.3, 0.014);
    for (const [x, k] of [[-3.9, 0], [-2.0, 1]]) { rope(b, [x, t + 3.7, 0], [x, t + 1.6, 0], 0, 0.01); if (k) for (const y of [2.7, 2.15]) b.at([x, t + y, 0], 0, () => b.lathe([[0, -0.2], [0.24, -0.2], [0, 0.26]], 12, { color: 0x241f1f, kind: 'plain', wear: 0.3, ghost: true })); else for (const y of [2.9, 2.2]) b.at([x, t + y, 0], 0, () => b.lathe([[0, -0.24], [0.17, -0.17], [0.24, 0], [0.17, 0.17], [0, 0.24]], 12, { color: y > 2.5 ? 0x8f3026 : 0x241f1f, kind: 'plain', wear: 0.3, ghost: true })); }
    b.at([-2.9, t + 4.6, 0], 0, () => shipLampUp(b));
  });
  fence(b, [[-4.6, h + 0.32, 2.35], [-2.4, h + 0.32, 2.35], [0, h + 0.32, 2.35], [2.2, h + 0.32, 2.35], [3.9, h + 0.32, 2.35]], 0.9, WOOD);
  // Under it: the lamp of the passage, the stair behind the legs, what waits for a signature.
  b.at([0, h - 0.02, 0.4], 0, () => { b.tube([[0, 0.1, 0], [0, -0.35, 0]], 0.02, 4, { ...IRON, ghost: true }); b.at([0, -0.4, 0], 0, () => shipLamp(b, 1.4, 1, 7)); });
  b.at([-4.85, 0, 0], 0, () => { for (let n = 0; n < 14; n++) b.at([0, 0.29 * (n + 1), 2.9 - n * 0.3], 0, () => b.box(1.05, 0.06, 0.33, { ...WOOD, color: tinted(b, 0x8a5e3e, 0.12), bevel: 0.01 })); for (const s of [-0.5, 0.5]) balk(b, [s, 0, 3.1], [s, 4.15, -1.05], 0.08, 0.22, WOOD); fence(b, [[0.55, 0.3, 2.9], [0.55, 1.75, 1.4], [0.55, 3.2, -0.1]], 0.9, WOOD); });
  b.at([-5.4, 0, -2.4], 0, () => { for (const [x, z, y, w] of [[0, 0, 0, 0.9], [0.95, 0.1, 0, 0.75], [0.3, 0, 0.5, 0.8]]) b.at([x, y, z], b.between(-0.2, 0.2), () => crate(b, w, 0.6, 0.48)); b.at([-1, 0, 0.2], 0, () => barrel(b, 0.85, 0.32)); });
  b.at([-6.9, 0, 0.2], 0, () => { for (let k = 0; k < 4; k++) balk(b, [0.2, 0, -1.2 + k * 0.7], [0.45, 2.6 + 0.3 * (k % 2), -1.1 + k * 0.7], 0.14, 0.05, { ...OLD, color: tinted(b, 0x9a8b7c, 0.15) }); });
  for (const [x, z, w, yaw] of [[-6.4, 2, 2.4, 0], [3.9, 0, 3, Math.PI / 2], [-5.6, -2.9, 3, Math.PI]]) b.at([x, 0, z], yaw, () => drift(b, w, 1.1, 0.3, x + z));
}
function shipLampUp(b: Builder): void { b.at([0, 0.42, 0], 0, () => shipLamp(b, 1.1, 0.8, 5)); }

/** The nets of the last fleet, folded in heaps as high as a house, their buoys, under a sail nobody will hoist. The road at +z. */
export function nets(b: Builder): void {
  const heap = (x: number, z: number, r: number, h: number, hue: number) => b.at([x, 0, z], b.random() * 3, () => b.clay(box(r * 2, h, r * 1.6, Math.min(r, h) * 0.45).uneven(r * 0.16, r * 0.55, Math.floor(b.random() * 90), 2), (px, py, pz) => ({ color: mixed(hue, 0x241f1c, 0.35 + 0.35 * noise(px * 5, py * 7, pz * 5)), kind: 'straw', wear: 0 }), { cell: 0.11, error: 0.012, floor: -0.1, bump: 0.12 }));
  heap(-2.6, -1.8, 1.3, 1.3, 0x5f7f6a); heap(-0.6, -2.2, 1.5, 1.7, 0x7a5a3c); heap(1.8, -1.7, 1.2, 1.1, 0x4f6f86); heap(-1.6, -0.6, 0.9, 0.75, 0x9a5a3c);
  // Buoys of three sizes, one per boat that was.
  for (const [x, y, z, r, hue] of [[2.9, 0.42, -0.4, 0.45, 0xa8432f], [3.5, 0.32, 0.3, 0.33, 0xd8c8ae], [2.35, 0.3, 0.45, 0.3, 0xc9862f], [0.4, 1.95, -2, 0.4, 0xa8432f], [-0.4, 1.9, -1.7, 0.28, 0xd8c8ae], [-2.9, 1.5, -1.7, 0.34, 0xc9862f], [3.1, 1.05, -0.2, 0.28, 0xc9862f], [-3.6, 0.3, -0.3, 0.32, 0xa8432f]] as const) b.at([x, y, z], b.random() * 6, () => { b.lathe([[0, -r], [r * 0.5, -r * 0.87], [r * 0.87, -r * 0.5], [r, 0], [r * 0.87, r * 0.5], [r * 0.5, r * 0.87], [r * 0.14, r * 1.02], [r * 0.12, r * 1.25], [0, r * 1.25]], 16, { color: tinted(b, hue, 0.08), kind: 'plain', wear: 0.4, ghost: r < 0.4 }); }, b.between(-0.5, 0.5), b.between(-0.5, 0.5));
  // The sail, on three masts of different ages.
  const posts: P3[] = [[-4, 4.1, -3.2], [4, 3.5, -3.1], [-3.6, 2.9, 1.3], [3.9, 3.3, 1.2]]; for (const [x, y, z] of posts) { balk(b, [x * 1.06, -0.3, z * 1.08], [x, y + 0.25, z], 0.16, 0.16, OLD); rope(b, [x, y, z], [x * 1.45, 0, z * 1.5], 0.05, 0.016); }
  b.sheet((u, v) => { const [a, c, d, e] = posts, x = (a[0] * (1 - u) + c[0] * u) * (1 - v) + (d[0] * (1 - u) + e[0] * u) * v, y = (a[1] * (1 - u) + c[1] * u) * (1 - v) + (d[1] * (1 - u) + e[1] * u) * v, z = (a[2] * (1 - u) + c[2] * u) * (1 - v) + (d[2] * (1 - u) + e[2] * u) * v; return [x, y - 0.75 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) ** 0.7 + 0.04 * Math.sin(u * 19) * v, z]; }, 18, 12, 0.02, { color: 0xb09a78, kind: 'cloth', wear: 0.4, ghost: true }, { color: 0x8f7a5c, kind: 'cloth', wear: 0.4, ghost: true }, (u, v) => ((Math.floor(u * 5) + Math.floor(v * 2)) % 4 === 1 ? 0x8a4a3a : Math.floor(u * 5) % 2 ? 0xb8a482 : 0xa89272));
  curtain(b, [-3.6, 2.6, 1.3], [-0.6, 2.7, 1.35], 2.1, { mesh: 0.2, color: 0x6f8a78 }); balk(b, [-0.6, -0.2, 1.4], [-0.6, 2.9, 1.35], 0.1, 0.1, OLD); b.at([3.2, 2.7, 1.1], 0, () => shipLamp(b, 1.15, 0.9, 6)); b.at([1.3, 0, 0.9], 0.2, () => bench(b, 1.4)); b.at([-2.4, 0, 1.6], 0, () => coil(b, 0.5, 6, 0.055)); chain(b, [2.4, 0.08, 1.6], [4.6, 0.1, 0.4], 0.13, { color: H.rust, kind: 'metal', wear: 0.5 });
  b.at([4.7, 0, -1.4], 0.3, () => small(b, box(0.5, 1.5, 0.36, 0.08).uneven(0.02, 0.3, 4), { color: 0x4a3a30, kind: 'wood', wear: 0.4 }, 0.05)); for (const [x, z, w, yaw] of [[-0.6, -3.2, 6, Math.PI], [3.4, 0.6, 2.4, 0.3], [-3.8, 0.2, 2.6, -1.4]]) b.at([x, 0, z], yaw, () => drift(b, w, 1.4, 0.45, x + z));
}

/** The end of the quay: three ribs of a ship over the road, the bell of the arrivals, and beside them the little light of the port, 11 m. The road along z. */
export function ribs(b: Builder): void {
  const half = 4.3, top = 8.4, line = (s: number, z: number, lean: number): P3[] => Array.from({ length: 11 }, (_, k): P3 => { const t = k / 10, a = t * Math.PI * 0.5; return [s * (half + 0.35 * Math.sin(t * 3) ) * Math.cos(a) ** 0.72 * (1 - 0.0 * t) + 0.02 * lean, -0.5 + (top + 0.5) * Math.sin(a) ** 0.86, z + lean * t]; });
  const steel: Look = { color: 0x5a4038, kind: 'wood', wear: 0.45 };
  for (const [z, lean, gone] of [[-2.6, 0.2, 0], [0, 0, 0], [2.7, -0.3, 1]]) for (const s of [-1, 1]) { const path = line(s, z, lean); b.tube(gone && s > 0 ? path.slice(0, 7) : path, (t) => 0.27 - 0.09 * t, 8, { ...steel, color: tinted(b, steel.color, 0.1) }); }
  for (const s of [-1, 1]) for (const k of [3, 6]) { const a = line(s, -2.6, 0.2)[k], c = line(s, 2.7, -0.3)[k]; bar(b, [a[0] + s * 0.2, a[1], a[2] - 0.4], [c[0] + s * 0.2, c[1], c[2] + 0.4], 0.1, { ...OLD, color: 0x7d5a44 }, 0.26); }
  balk(b, [0, top - 0.1, -3.4], [0, top - 0.25, 3.3], 0.34, 0.36, TAR);
  // The bell: whoever comes in rings it, whoever leaves too.
  b.at([0, top - 0.45, 0.2], 0, () => { b.tube([[0, 0.1, 0], [0, -1.1, 0]], 0.03, 5, { ...IRON, ghost: true }); b.at([0, -1.85, 0], 0, () => b.lathe([[0.42, 0], [0.44, 0.05], [0.34, 0.24], [0.27, 0.55], [0.17, 0.7], [0, 0.74]], 18, { color: 0xa8843f, kind: 'copper', wear: 0.35, ghost: true })); b.tube([[0, -1.6, 0], [0.12, -2.6, 0.1], [0.5, -4.4, 0.2]], 0.018, 4, { color: H.rope, kind: 'straw', ghost: true }, false); });
  for (const [x, z] of [[-3.7, -2.4], [3.75, 0.1]]) b.at([x, 4.1, z], 0, () => { b.at([0, 0, 0], 0, () => shipLamp(b, 1.2, 1, 6.5)); b.tube([[0, 0, 0], [0, 0.4, 0], [x > 0 ? 0.3 : -0.3, 0.6, 0]], 0.02, 4, { ...IRON, ghost: true }, false); });
  // The light.
  b.at([-7.4, 0, 0.6], 0, () => {
    b.at([0, -0.2, 0], 0, () => small(b, box(3, 1.3, 3, 0.18).uneven(0.05, 0.7, 3), { color: 0xb9a596, kind: 'stone', wear: 0.2 }, 0.1));
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) balk(b, [x * 1.15, 0.9, z * 1.15], [x * 0.62, 8.2, z * 0.62], 0.24, 0.24, { color: 0x8a5a34, kind: 'metal', wear: 0.4 });
    for (let k = 0; k < 4; k++) { const y0 = 1.3 + k * 1.75, y1 = y0 + 1.7, r = (y: number) => 1.15 - (y - 0.9) * 0.0726; for (const [ax, az, cx, cz] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) { bar(b, [ax * r(y0), y0, az * r(y0)], [cx * r(y1), y1, cz * r(y1)], 0.08, { color: 0x8a5a34, kind: 'metal', wear: 0.4 }); bar(b, [ax * r(y0), y0, az * r(y0)], [cx * r(y0), y0, cz * r(y0)], 0.08, { color: 0x8a5a34, kind: 'metal', wear: 0.4 }); } }
    b.at([0, 8.2, 0], 0, () => { b.lathe([[0, -0.08], [1.25, -0.08], [1.3, 0], [0, 0.02]], 16, { ...OLD, color: 0x6b4630 }); fence(b, Array.from({ length: 9 }, (_, k): P3 => [Math.cos((k / 8) * TAU) * 1.15, 0, Math.sin((k / 8) * TAU) * 1.15]), 0.75, OLD); b.lathe([[0.62, 0], [0.62, 0.55], [0.55, 0.58]], 14, { color: 0xb5533c, kind: 'metal', wear: 0.35 }); b.lathe([[0.42, 0.6], [0.5, 1.0], [0.42, 1.5]], 14, { color: H.bulb, kind: 'lamp', glow: 1, ghost: true }); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; b.tube([[Math.cos(a) * 0.58, 0.55, Math.sin(a) * 0.58], [Math.cos(a) * 0.58, 1.6, Math.sin(a) * 0.58]], 0.03, 5, { ...IRON, ghost: true }); } b.at([0, 1.55, 0], 0, () => b.lathe([[0.72, 0], [0.74, 0.06], [0.4, 0.42], [0.1, 0.6], [0.08, 0.95], [0, 1]], 14, { color: 0xb5533c, kind: 'metal', wear: 0.35 })); b.lamp([0, 1, 0], 13, 1); });
    for (const s of [-0.22, 0.22]) balk(b, [s, 0.9, 1.5], [s, 8.3, 0.9], 0.06, 0.06, OLD); for (let k = 0; k < 24; k++) b.at([0, 1.2 + k * 0.29, 1.47 - k * 0.0235], 0, () => b.box(0.46, 0.035, 0.045, { ...OLD, ghost: true, bevel: 0.006 }));
    b.at([2, 0, 0.4], Math.PI / 2, () => drift(b, 3, 1.3, 0.4, 3)); b.at([0, 0, 2], 0, () => bench(b, 1.4));
  });
  for (const s of [-1, 1]) for (const z of [-2.6, 0, 2.7]) b.at([s * half, 0, z], s * Math.PI / 2, () => drift(b, 1.9, 0.9, 0.35, z + s)); b.at([4.9, 0, -3.8], 0, () => bollard(b)); b.at([5, 0, 3.9], 0, () => lampPost(b, 1.5, 1.2));
}
/** Posts where one used to tie, that go on toward the water, each leaning its own way; a rope still joins some. 34 m along x. */
export function posts(b: Builder): void {
  let last: P3 | null = null;
  for (let k = 0; k < 13; k++) { const x = -17 + k * 2.8 + b.between(-0.5, 0.5), z = 0.7 * Math.sin(k * 0.8), h = b.between(1.3, 3.1), dx = b.between(-0.5, 0.5), dz = b.between(-0.45, 0.45), top: P3 = [x + dx, h, z + dz]; balk(b, [x, -0.6, z], top, 0.27, 0.27, { color: mixed(0x5a4438, 0x9a8b7c, b.random()), kind: 'wood', wear: 0.45 }, 0.9); if (last && k % 3) rope(b, [last[0], last[1] - 0.25, last[2]], [top[0], top[1] - 0.25, top[2]], 0.55, 0.028); last = top; if (k % 4 === 1) b.at([x + 0.2, 0, z + 0.3], b.random() * 6, () => drift(b, 1.6, 0.8, 0.3, k)); if (k === 6) b.at([top[0], top[1] + 0.02, top[2]], 0, () => shipLampUp(b)); }
  for (const x of [-9, 3, 9]) { b.at([x, 0, 1.6], 0.4 + x, () => coil(b, 0.4, 4, 0.05)); }
}
