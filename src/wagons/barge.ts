import { capsule, ellipsoid, fuse, torus } from '../architecture/clay/sdf';
import { tinted } from '../architecture/clay/masonry';
import { curve, type Builder, type P3 } from '../architecture/mesh';
import { HUE, sack, timber } from '../quarter/fittings';
import { chain, rope, slack } from '../quarter/parts-a';
import { axles, bar, BRASS, cloth, dented, fan, IRON, lerp, metal, wood } from './parts';
import { wagon } from './plan';

const { axles: AXLES } = wagon('barge');
const BLUE = 0x7d9db5, WHITE = 0xe6ddcb, LEAD = 0xb5533c, SAIL = 0x9c3a2c;
/** The line of the hull, from its stern (0) to its stem (1): half its beam, its keel, its edge, m. */
const LONG: [from: number, to: number] = [-2.15, 2.35];
const half = (t: number): number => 0.8 * Math.sin(Math.min(1, 0.36 + t * 0.66) * Math.PI) ** 0.62 * (t > 0.94 ? Math.sqrt(Math.max(0, (1 - t) / 0.06)) : 1) + 0.012;
const keel = (t: number): number => 0.86 + 0.5 * Math.max(0, t - 0.55) ** 2 * 3.4 + 0.18 * Math.max(0, 0.25 - t) * 2;
const edge = (t: number): number => 1.52 + 0.75 * (t - 0.42) ** 2 * (t > 0.42 ? 2 : 1.1);
/** A point of the planking. `v`: from the keel to the edge. */
const plank = (t: number, v: number): P3 => { const a = v * Math.PI * 0.5, w = half(t); return [w * Math.sin(a) ** 0.72, lerp(keel(t), edge(t), 1 - Math.cos(a) ** 0.8 * (1 - v * 0.12)), lerp(...LONG, t)]; };

/** The sea left, and the boat did not wait for it. It crosses the salt on the evening wind, and drops its anchor to park. */
export function barge(b: Builder, rolling = false): void {
  hull(b); gear(b); rig(b); cargo(b, rolling);
  bar(b, [0, 0.3, 0], 1.6, 1.3, 4.4); bar(b, [0, 0.3, AXLES[0].z], 3.0, 0.95, 1.2);
  if (!rolling) axles(b, AXLES);
}

function hull(b: Builder): void {
  const rows = 7;
  for (const s of [-1, 1]) for (let k = 0; k < rows; k++) {
    // Each plank laps over the one below, as slates do.
    const v0 = k / rows, v1 = (k + 1.12) / rows, color = k < 3 ? LEAD : k === rows - 1 ? WHITE : tinted(b, BLUE, 0.07), spare = s < 0 && k === 4;
    b.sheet((u, v) => { const t = s > 0 ? 1 - u : u, [x, y, z] = plank(t, Math.min(1, lerp(v0, v1, v))), out = 0.022 * (1 - v) + 0.012; return [s * (x + out * Math.min(1, half(t) * 4)), y, z]; }, b.far ? 9 : 16, 1, 0.03, wood(spare ? 0xc49a62 : color, k < 3 ? 0.12 : 0.08), wood(0x7d5a40, 0.3));
  }
  // The stern is a board one can write on: it had a name, the salt took it.
  b.at([0, 0, LONG[0] + 0.01], Math.PI, () => b.slab([...Array.from({ length: 9 }, (_, k) => { const [x, y] = plank(0, k / 8); return [x + 0.02, y] as [number, number]; }), ...Array.from({ length: 9 }, (_, k) => { const [x, y] = plank(0, 1 - k / 8); return [-x - 0.02, y] as [number, number]; })], 0.05, wood(WHITE, 0.1)));
  // What it had for a name: a red foot, a blue band, and the old drawing over them. Then a rudder that has nothing left to push, turned up on its hinge.
  const across = (y: number) => { for (let k = 40; k >= 0; k--) { const [x, own] = plank(0, k / 40); if (own <= y) return x; } return 0; }, low = keel(0), high = edge(0);
  const bandOf = (y0: number, y1: number, color: number) => b.at([0, 0, LONG[0] - 0.045], Math.PI, () => b.sheet((u, v) => { const y = lerp(y0, y1, v); return [(u - 0.5) * 2 * across(y), y, 0.004]; }, 6, 4, 0.014, wood(color, 0.12)));
  bandOf(low + 0.02, lerp(low, high, 0.3), LEAD); bandOf(lerp(low, high, 0.3), lerp(low, high, 0.52), BLUE);
  b.at([0, 0, LONG[0] - 0.07], Math.PI, () => fan(b, 0.3, 0xb5533c, (x, y) => [x, lerp(low, high, 0.52) + 0.0 + y, 0]));
  b.at([0, high - 0.02, LONG[0] - 0.12], 0, () => { b.slab([[-0.06, 0.02], [-0.16, -0.5], [-0.13, -0.62], [0.05, -0.62], [0.06, 0.02]].map(([z, y]) => [z, y] as [number, number]), 0.045, { ...wood(0x8a5a38, 0.3), soft: true }); b.tube([[0, 0.02, 0.0], [0, 0.12, 0.02], [0, 0.16, 0.5]], 0.026, 6, wood(0x7a4c2e, 0.2)); }, 0.75);
  // Stem, keel, gunwales, ribs.
  const stem = curve([[0, keel(0) - 0.02, LONG[0]], [0, keel(0.4) - 0.04, lerp(...LONG, 0.4)], [0, keel(0.75) - 0.02, lerp(...LONG, 0.75)], [0, keel(0.95), lerp(...LONG, 0.95) + 0.04], [0, edge(1) - 0.2, LONG[1] + 0.05], [0, edge(1) + 0.22, LONG[1] + 0.1]], 22);
  b.tube(stem, 0.055, 7, wood(0x6b4630, 0.3));
  for (const s of [-1, 1]) b.tube(Array.from({ length: 19 }, (_, k) => { const t = k / 18, [x, , z] = plank(t, 1); return [s * (x + 0.02), edge(t) + 0.02, z] as P3; }), 0.042, 7, wood(0x8a5a38, 0.3));
  for (let k = 1; k < 8; k++) { const t = k / 8.6; if (!b.far) b.tube(Array.from({ length: 11 }, (_, n) => { const q = (n / 10) * 2 - 1, [x, y, z] = plank(t, Math.abs(q)); return [Math.sign(q) * (x - 0.05), y + 0.045, z] as P3; }), 0.026, 5, wood(0x7d5a40, 0.3)); }
  // A floor of planks over the bilge, and two benches.
  for (let k = 0; k < 5; k++) b.at([(k - 2) * 0.19, 1.13, -0.1], 0, () => b.box(0.175, 0.035, 3.1 - Math.abs(k - 2) * 0.3, wood(tinted(b, 0xa98a66, 0.1), 0.35)));
  for (const t of [0.2, 0.62]) { const w = half(t); b.at([0, edge(t) - 0.17, lerp(...LONG, t)], 0, () => b.box(w * 2 - 0.02, 0.05, 0.28, { ...wood(0x9a7048, 0.35), bevel: 0.012, soft: true })); }
  // An eye on each bow: she must see where the sea has gone.
  for (const s of [-1, 1]) { const [x, y, z] = plank(0.84, 0.72), [x1, , z1] = plank(0.88, 0.72); b.at([s * (x + 0.045), y, z], s > 0 ? Math.PI / 2 - Math.atan2(x - x1, z1 - z) : -Math.PI / 2 + Math.atan2(x - x1, z1 - z), () => { b.lathe([[0.1, 0], [0.1, 0.012], [0, 0.02]], 16, { color: 0xf2ead9, kind: 'plain', wear: 0.2, ghost: true }); b.at([0, 0.016, 0], 0, () => b.lathe([[0.05, 0], [0.045, 0.012], [0, 0.016]], 12, { color: 0x2f3f4c, kind: 'plain', ghost: true })); }, Math.PI / 2); }
}

function gear(b: Builder): void {
  const [hind, fore] = AXLES;
  // A mast that broke in the last storm makes the axle; it bends under the load, that is its spring.
  b.tube(curve([[-hind.x, hind.r, hind.z], [-0.6, 0.84, hind.z], [0, 0.9, hind.z], [0.6, 0.84, hind.z], [hind.x, hind.r, hind.z]], 16), 0.085, 10, wood(0x8a5a38, 0.25));
  for (const s of [-1, 1]) { b.tube([[s * 0.95, 0.77, hind.z], [s * 0.6, 1.1, hind.z + 0.85]], 0.03, 6, IRON); b.tube([[s * 0.95, 0.77, hind.z], [s * 0.6, 1.1, hind.z - 0.75]], 0.03, 6, IRON); b.at([s * 1.0, 0.75, hind.z], 0, () => { for (const d of [-0.05, 0, 0.05]) b.at([d * 1.3, 0, 0], 0, () => b.lathe([[0.1, -0.02], [0.112, 0], [0.1, 0.02]], 10, { color: 0xc09c64, kind: 'straw', ghost: true }), 0, Math.PI / 2 - s * 0.3); }); }
  // The front wheel turns in a fork of forged iron, with the bar of a rudder.
  for (const s of [-1, 1]) b.tube([[s * 0.17, fore.r, fore.z], [s * 0.17, 0.92, fore.z - 0.04], [s * 0.06, 1.02, fore.z - 0.05]], 0.03, 7, IRON);
  b.tube([[-0.19, fore.r, fore.z], [0.19, fore.r, fore.z]], 0.03, 7, IRON);
  b.tube([[0, 0.98, fore.z - 0.05], [0, 1.95, fore.z - 0.16]], 0.036, 8, IRON);
  b.tube(curve([[0, 1.93, fore.z - 0.16], [0.05, 2.0, fore.z - 0.6], [0.16, 1.86, 0.5], [0.24, 1.84, -0.3]], 12), (t) => 0.036 - 0.01 * t, 7, wood(0x8a5a38, 0.15));
}

function rig(b: Builder): void {
  const foot: P3 = [0, 1.0, 0.62], top: P3 = [0, 5.75, 0.2];
  b.tube([foot, [0, 3.4, 0.42], top], (t) => 0.085 - 0.04 * t, 10, wood(0x8a5a38, 0.2));
  b.at([0, 5.72, 0.2], 0, () => b.lathe([[0.05, 0], [0.09, 0.02], [0.09, 0.05], [0.05, 0.09], [0, 0.1]], 10, BRASS));
  // The long yard: two poles spliced with rope. The sail hangs under it, one point at the stem, one in the sky.
  const tack: P3 = [0.1, 2.12, 2.15], peak: P3 = [0.12, 6.28, -1.55], clew: P3 = [0.62, 2.28, -2.05];
  const yard = (t: number): P3 => [lerp(tack[0], peak[0], t) + 0.05, lerp(tack[1], peak[1], t) + 0.24 * Math.sin(t * Math.PI), lerp(tack[2], peak[2], t) + 0.1 * Math.sin(t * Math.PI)];
  b.tube(Array.from({ length: 15 }, (_, k) => yard(-0.05 + (k / 14) * 1.1)), (t) => 0.026 + 0.03 * Math.sin(t * Math.PI), 8, wood(0x9a6a40, 0.2));
  for (let k = 0; k < 5; k++) { const [x, y, z] = yard(0.44 + k * 0.022); b.at([x, y, z], 0, () => b.lathe([[0.062, -0.02], [0.074, 0], [0.062, 0.02]], 9, { color: 0xc09c64, kind: 'straw', ghost: true }), -0.75); }
  // Cloths sewn side by side: old red ones, one that was an awning, one from somebody’s bed.
  const strips = 7, at = (s: number, t: number, off = 0): P3 => {
    // `s` from the luff at the tack to the peak; `t` from the yard to the free edge that runs from the clew.
    const [ax, ay, az] = yard(s), bx = lerp(tack[0], lerp(clew[0], peak[0], Math.max(0, s * 2 - 1)), Math.min(1, s * 2)), q = s < 0.5 ? s * 2 : 1, r = s < 0.5 ? 0 : s * 2 - 1;
    const ey = s < 0.5 ? lerp(tack[1], clew[1], q) - 0.16 * Math.sin(q * Math.PI) : lerp(clew[1], peak[1], r), ez = s < 0.5 ? lerp(tack[2], clew[2], q) : lerp(clew[2], peak[2], r) + 0.22 * Math.sin(r * Math.PI);
    const belly = 0.62 * Math.sin(t * Math.PI) ** 0.9 * Math.sin(Math.min(1, s * 1.05) * Math.PI) ** 0.7;
    return [lerp(ax, bx, t) + belly + 0.012 * Math.sin(t * 22 + s * 9) + off, lerp(ay, ey, t) - 0.03, lerp(az, ez, t)];
  };
  const tints = [SAIL, 0x8f3026, 0xa8452f, 0xc99a6a, SAIL, 0x8a3428, 0x7f93a0];
  for (let k = 0; k < strips; k++) b.sheet((u, v) => at(lerp(k, k + 1.03, u) / (strips + 0.03), v, 0.004 * (k % 2)), b.far ? 2 : 4, b.far ? 6 : 10, 0.012, cloth(tinted(b, tints[k], 0.05), 0.22), cloth(tinted(b, tints[k], 0.05), 0.3));
  // Two patches, and the drop with its three waves: the mark of the salt people.
  const stick = (s0: number, t0: number, w: number, h: number, color: number) => { for (const d of [1, -1]) b.sheet((u, v) => at(s0 + (d > 0 ? u : 1 - u) * w, t0 + v * h, d > 0 ? 0.016 : -0.026), 4, 4, 0.004, cloth(color, 0.2)); };
  stick(0.3, 0.55, 0.075, 0.17, 0xc9a873); stick(0.63, 0.25, 0.06, 0.13, 0x6f8792);
  b.tube(Array.from({ length: 11 }, (_, k) => at(0.5 + (k / 10) * 0.5, 0.995)), 0.014, 5, { color: 0xc09c64, kind: 'straw', ghost: true });
  b.tube(Array.from({ length: 11 }, (_, k) => at((k / 10) * 0.5, 0.995)), 0.014, 5, { color: 0xc09c64, kind: 'straw', ghost: true });
  const c = at(0.5, 0.995);
  rope(b, c, [0.45, 1.68, -2.05], 0.12, 0.018); rope(b, [0, 5.7, 0.2], [0, edge(1) + 0.18, LONG[1] + 0.06], 0.06, 0.012);
  for (const s of [-1, 1]) rope(b, [0, 5.6, 0.2], [s * half(0.36), edge(0.36) + 0.02, lerp(...LONG, 0.36)], 0.03, 0.012);
  // The pennant shows the wind to whoever sails, and the mood of the evening to the others.
  b.sheet((u, v) => [0.16 * Math.sin(u * 5) * u, 5.98 + (0.5 - v) * 0.24 * (1 - u) - 0.1 * u, 0.2 - u * 0.95], 8, 2, 0.008, cloth(HUE.chevron, 0.1)); b.tube([top, [0, 6.12, 0.18]], 0.012, 5, IRON);
}

function cargo(b: Builder, rolling: boolean): void {
  for (const [x, z, h, turn] of [[-0.3, -0.35, 0.62, 0.2], [0.28, -0.22, 0.56, 1.4], [-0.02, -0.3, 0.42, 0.8]] as const) b.at([x, h < 0.5 ? 1.62 : 1.16, z], turn, () => sack(b, h, 0xd6c39c, 0xf5f0e2));
  // Floats of glass in their nets, as if there were still something to hold up.
  for (const [x, y, z, r, tint] of [[-0.62, 1.38, -1.62, 0.17, 0x4f8f86], [-0.76, 1.18, -1.3, 0.13, 0x8fae7a]] as const) { b.at([x - 0.2, y, z], 0, () => { b.lathe([[0, -r], [r * 0.7, -r * 0.7], [r, 0], [r * 0.7, r * 0.7], [0, r]], 14, { color: tint, kind: 'glass', glow: 0.12, ghost: true }); for (let k = 0; k < 4; k++) b.tube(Array.from({ length: 13 }, (_, n) => { const a = (n / 12) * Math.PI * 2, q = (k / 4) * Math.PI; return [Math.sin(a) * Math.cos(q) * r * 1.03, Math.cos(a) * r * 1.03, Math.sin(a) * Math.sin(q) * r * 1.03] as P3; }), 0.007, 4, { color: 0xc09c64, kind: 'straw', fine: true, ghost: true }, false); }); rope(b, [x - 0.2, y + r, z], [x - 0.02, 1.66, z + 0.05], 0.02, 0.01); }
  // A lamp at the stern, green on one side: rules are rules.
  b.tube([[-0.42, 1.36, -2.08], [-0.42, 1.8, -2.12], [-0.42, 2.3, -2.2]], 0.018, 6, IRON); b.at([-0.42, 2.3, -2.2], 0, () => { b.lathe([[0.06, 0], [0.075, 0.03], [0.075, 0.16], [0.05, 0.2]], 10, { color: 0xffb45a, kind: 'lamp', glow: 0.8, ghost: true }); b.lathe([[0.1, 0.19], [0.1, 0.21], [0.03, 0.27], [0, 0.28]], 10, BRASS); });
  const anchor = () => b.clay(dented(fuse(0.02, capsule([0, 0.02, 0], [0, 0.72, 0], 0.036), capsule([-0.2, 0.62, 0], [0.2, 0.62, 0], 0.026), torus(0.075, 0.02).at(0, 0.8, 0, 0, Math.PI / 2), ...[-1, 1].flatMap((s) => [capsule([0, 0, 0], [s * 0.2, 0.06, 0], 0.036), capsule([s * 0.2, 0.06, 0], [s * 0.31, 0.24, 0], 0.034, 0.02), ellipsoid(0.07, 0.09, 0.02).at(s * 0.29, 0.21, 0, 0, 0, s * 0.5)])), 0.003, 0.1, 2), metal(0x7a4a34, 0.5), { cell: 0.035, error: 0.005 });
  if (rolling) { b.at([0.74, 0.98, 1.0], Math.PI / 2, anchor, 0, 0.25); return; }
  // Its brake.
  b.at([0.22, 0.06, -3.0], 0.6, anchor, -1.15, 0.3);
  b.tube([...slack([0.3, 1.6, -2.1], [0.36, 0.05, -2.45], -0.02, 6), ...slack([0.36, 0.03, -2.45], [0.02, 0.09, -2.72], 0, 3)], 0.02, 5, { color: 0xc09c64, kind: 'straw', ghost: true });
  chain(b, [0.02, 0.07, -2.7], [0.2, 0.32, -2.66], 0.045);
}
