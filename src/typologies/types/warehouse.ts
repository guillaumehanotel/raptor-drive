import { archway, box, outline, prism, rect, round, type Flat, type Shape } from '../../architecture/clay/sdf';
import { stone, tinted, type Body } from '../../architecture/clay/masonry';
import { curve, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { crate, HUE, lantern, main, timber, valve } from '../../quarter/fittings';
import { chain, lerp, log, tin, tyre } from '../../quarter/parts-a';
import { handcart, trickle } from '../../quarter/parts-C';
import { drift } from '../../quarter/parts-d';
import { creel, fallen, hoop, IRON, jar, sign, smoked, TAU, toned } from '../craft';
import type { Own, Typology } from '../design';
import { Front, vine } from '../front';

const STORE = 0x4f6b3a, BARK = 0x8d7a66;
/** On the sign: a bale and its two ropes. */
const BALE: Flat[] = [[-0.12, 0.085], [0.12, 0.085], [-0.12, -0.085], [0.12, -0.085]].map(([x, y]) => rect(0.21, 0.145, x, y, 0.03));

// --- The root -----------------------------------------------------------------------------------------------------

/** The root of something that was here before the town, dead for longer than anybody: grey, twisted, hollow. `r` along it, 0..1. */
function giant(b: Builder, path: P3[], r: (t: number) => number, { hairs = 6, solid = true }: { hairs?: number; solid?: boolean } = {}): P3[] {
  const line = curve(path, Math.max(18, path.length * 7)), phase = b.random() * 6, own = (t: number) => r(t) * (1 + 0.09 * Math.sin(t * 23 + phase) + 0.06 * Math.sin(t * 51 + phase * 2));
  b.tube(line, own, 14, { color: BARK, kind: 'wood', wear: 0.3, ghost: !solid });
  // Its cords: they turn around it, as in a rope that somebody has wrung.
  for (let k = 0; k < 4; k++) { const a0 = (k / 4) * TAU + phase, from = Math.floor(b.between(0, 0.15) * line.length), to = Math.floor(b.between(0.8, 1) * line.length); b.tube(line.slice(from, to).map((p, i): P3 => { const t = (from + i) / (line.length - 1), n = line[Math.min(line.length - 1, from + i + 1)], q = line[Math.max(0, from + i - 1)], d: P3 = [n[0] - q[0], n[1] - q[1], n[2] - q[2]], flat = Math.abs(d[1]) < Math.hypot(d[0], d[2]), a = a0 + t * 5, R = own(t) * 0.9, along = Math.hypot(d[0], d[2]) || 1; return flat ? [p[0] - (d[2] / along) * Math.cos(a) * R, p[1] + Math.sin(a) * R, p[2] + (d[0] / along) * Math.cos(a) * R] : [p[0] + Math.cos(a) * R, p[1], p[2] + Math.sin(a) * R]; }), (t) => r(0.5) * 0.24 * Math.sin(Math.PI * Math.min(1, 0.12 + 0.8 * t)), 6, { color: tinted(b, 0x7d6a58, 0.08), kind: 'wood', wear: 0.3, ghost: true }, false); }
  for (let k = 0; k < hairs; k++) { const i = Math.floor(b.between(0.1, 0.9) * (line.length - 1)), p = line[i], R = own(i / (line.length - 1)), a = b.random() * TAU, l = b.between(0.35, 0.8); b.tube(curve([[p[0], p[1] - R * 0.7, p[2]], [p[0] + Math.sin(a) * 0.12, p[1] - R - l * 0.5, p[2] + Math.cos(a) * 0.12], [p[0] + Math.sin(a) * 0.26, p[1] - R - l, p[2] + Math.cos(a) * 0.2]], 7), (t) => 0.035 * (1 - t) ** 1.2 + 0.004, 5, { color: tinted(b, 0x9a8672, 0.1), kind: 'wood', ghost: true }, false); }
  return line;
}
/** Its leaf. The only one, as big as a door, where the roof lets the day in; nobody has ever stacked anything under it. Hangs from the origin toward +z. */
function lastLeaf(b: Builder, own: Own, long: number): void {
  own.lived(b, () => {
    b.tube(curve([[0, 0.12, -0.12], [0.06, 0.02, 0.1], [0.02, -0.12, 0.3], [0, -0.3, 0.34]], 9), (t) => 0.05 - 0.022 * t, 7, { color: 0x6f8a3c, kind: 'plain', ghost: true });
    // A heart: two lobes above the stalk, widest at a third, a long tip that turns up. Folded along its middle, waved at its edge.
    const form = (u: number, v: number): P3 => { const q = 1 - u * 2, a = Math.abs(q), wide = long * 0.46 * Math.sin(Math.PI * Math.min(1, 0.1 + 0.9 * v ** 0.62)) ** 0.85, lobe = 0.2 * long * a * (1 - v) ** 3; return [q * wide + 0.05 * Math.sin(v * 5), -0.3 - v * long + lobe, 0.34 + 0.3 * long * Math.sin(v * 2.3) - a * a * wide * 0.45 + 0.035 * Math.sin(v * 21 + q * 2) * a + 0.22 * long * v ** 4]; };
    const vein = (u: number, v: number): number => { const q = Math.abs(u * 2 - 1), side = (((v - q * 0.2) * 6) % 1 + 1) % 1; return q < 0.09 ? 0xb9c76a : side < 0.16 ? 0x86a648 : v > 0.93 ? 0x9a8a44 : side > 0.6 ? 0x47752f : 0x528336; };
    b.sheet(form, 14, 16, 0.012, { color: 0x528336, kind: 'plain', ghost: true }, { color: 0x6a9440, kind: 'plain' }, vein);
    b.lamp([0.3, 0.1, 1.3], long * 2.6, 0.7);
  }, () => { b.tube(curve([[0, 0.1, -0.1], [0.05, -0.12, 0.12], [0, -0.3, 0.3], [-0.04, -0.62, 0.32]], 9), (t) => 0.035 - 0.02 * t, 6, { color: 0x8a7048, kind: 'wood', ghost: true }); b.sheet((u, v) => { const q = u * 2 - 1, wide = 0.16 * Math.sin(Math.PI * (0.05 + 0.9 * v)) + 0.01; return [-0.04 + Math.sin(q * 2.2) * wide, -0.6 - v * long * 0.5, 0.32 + Math.cos(q * 2.2) * wide * 0.7]; }, 7, 7, 0.01, { color: 0x9a7a42, kind: 'straw', ghost: true }); });
}

// --- What is stored -----------------------------------------------------------------------------------------------

/** A bale of dead leaves, pressed and tied twice: it swells between its ropes, no two layers of the same autumn, and it loses a few. */
function pack(b: Builder): void {
  const w = 0.66, h = 0.4, d = 0.47, tones = [0x8f5a30, 0xa67a42, 0x7a5230, 0x7f7a44, 0x9a6a3a], first = Math.floor(b.random() * 5), at = b.random() * 9;
  // Around: a square with its corners broken. Along: closed at both ends, fullest between the ropes.
  const ring: [number, number][] = [[0.5, -0.36], [0.36, -0.5], [-0.36, -0.5], [-0.5, -0.36], [-0.5, 0.36], [-0.36, 0.5], [0.36, 0.5], [0.5, 0.36], [0.5, -0.36]], rows: [number, number][] = [[-0.47, 0], [-0.5, 0.86], [-0.44, 0.97], [-0.18, 0.95], [0, 1.03], [0.18, 0.95], [0.44, 0.97], [0.5, 0.86], [0.47, 0]];
  b.sheet((u, v) => { const n = u * 8, k = Math.min(7, Math.floor(n)), m = v * 8, l = Math.min(7, Math.floor(m)), f = n - k, g = m - l, r = lerp(rows[l][1], rows[l + 1][1], g); return [lerp(rows[l][0], rows[l + 1][0], g) * w, h / 2 + lerp(ring[k][1], ring[k + 1][1], f) * r * h, lerp(ring[k][0], ring[k + 1][0], f) * r * d]; }, 8, 8, 0, { color: 0x8a5a2c, kind: 'straw', wear: 0.3 }, { color: 0x6a4426, kind: 'plain', ghost: true }, (u, v) => tones[(first + Math.round(u * 8) * 2 + Math.floor(v * 4 + at)) % 5]);
  for (const x of [-0.125, 0.125]) b.tube([[x, 0.02, d / 2 - 0.01], [x, h - 0.03, d / 2 - 0.01], [x, h - 0.012, d / 2 - 0.05], [x, h - 0.012, -d / 2 + 0.04]], 0.014, 4, { color: 0xe0c78e, kind: 'straw', ghost: true }, false);
  for (let k = 0; k < (b.far ? 0 : 6); k++) { const front = k < 5, hue = b.pick(tones); b.blade(front ? [b.between(-0.3, 0.3), b.between(0.05, 0.36), d / 2 - 0.03] : [b.between(-0.3, 0.3), h - 0.02, b.between(-0.18, 0.2)], front ? b.between(-0.7, 0.7) : b.random() * 6, b.between(0.1, 0.8), 0.13, 0.08, b.between(-0.5, 0.6), hue, 0xd9a24c, 2); }
}
/** A sack of leaf flour: heavy at the bottom, sunk on one side, its neck folded over. */
function bag(b: Builder, h: number): void {
  const r0 = h * 0.52, tone = tinted(b, b.pick([0xb08e62, 0xa98a5c, 0x9c7c58]), 0.08), lean = b.between(-0.14, 0.14);
  b.at([0, 0, 0], b.random() * 6, () => b.lathe([[0, 0], [r0 * 0.9, 0.01], [r0 * 1.04, h * 0.12], [r0 * 1.02, h * 0.34], [r0 * 0.86, h * 0.58], [r0 * 0.52, h * 0.74], [r0 * 0.24, h * 0.8], [r0 * 0.4, h * 0.93], [r0 * 0.3, h * 0.9], [0, h * 0.84]], 14, { color: tone, kind: 'cloth', wear: 0.3 }, TAU, (turn, along) => (0.8 + 0.2 * along) * (1 - 0.2 * along * Math.max(0, Math.sin(turn * TAU * 7 + along * 2)))), 0, lean);
}
/** Bales, sacks, baskets, crates of dead leaves, along `w`, standing against z = 0; what was left behind when they went. */
function goods(b: Builder, own: Own, w: number, high = 3): void {
  own.lived(b, () => {
    const n = Math.max(1, Math.round(w / 0.75));
    for (let k = 0; k < n; k++) { const x = ((k + 0.5) / n - 0.5) * w, what = k % 4, rows = Math.max(1, Math.round(high * b.between(0.45, 1) * (0.5 + own.design.rich * 0.5))); b.apart(() => b.at([x, 0, 0.34 + b.between(-0.04, 0.06)], b.between(-0.1, 0.1), () => {
      if (what === 0 || what === 2) for (let j = 0; j < rows; j++) b.at([b.between(-0.04, 0.04), j * 0.39, b.between(-0.03, 0.03)], b.between(-0.12, 0.12), () => pack(b));
      else if (what === 1) { bag(b, 0.62); if (rows > 1) b.at([0.2, 0, 0.36], 0.5, () => bag(b, 0.44)); }
      else for (let j = 0; j < Math.min(2, rows); j++) b.at([0, j * 0.36, 0], b.between(-0.08, 0.08), () => crate(b, 0.66, 0.5, 0.35, () => fallen(b, 0.58, 0.42, 0.08, 10)));
    })); }
  }, () => { b.at([-w * 0.28, 0, 0.36], 0.25, () => crate(b, 0.66, 0.5, 0.35)); b.at([w * 0.2, 0.0, 0.5], 0.9, () => creel(b, 0.25, 0.28), 1.4); });
}
/** The front of a quay: a beam trucks have bitten, and worn tyres that take the blow. `w` along x, its top at y = 0, its edge at z = 0. */
function edge(b: Builder, own: Own, w: number, h: number): void {
  const n = Math.max(2, Math.round(w / 2.4)); for (let k = 0; k < n; k++) timber(b, [(k / n - 0.5) * w + 0.02, -0.09, 0.02], [((k + 1) / n - 0.5) * w - 0.02, -0.09 + b.between(-0.015, 0.015), 0.02], 0.24, 0.2, own.wood);
  for (let k = 0; k < n; k++) b.at([((k + 0.5) / n - 0.5) * w, -h * 0.52, 0.06], 0, () => { b.at([0, 0, 0], 0, () => tyre(b, 0.29, 0.17), Math.PI / 2); b.tube([[-0.1, 0.24, 0.1], [-0.05, h * 0.5, 0.06]], 0.016, 4, { color: 0xb99a66, kind: 'straw', ghost: true }, false); b.tube([[0.1, 0.24, 0.1], [0.05, h * 0.5, 0.06]], 0.016, 4, { color: 0xb99a66, kind: 'straw', ghost: true }, false); });
}
const steps = (x: number, z: number, h: number, wide: number, count = 4): Shape[] => Array.from({ length: count }, (_, k) => box(wide, (h * (count - k)) / (count + 1), 0.3, 0.05).at(x, 0, z + 0.15 + k * 0.29));
/** Two leaves of a great door that slide on an iron rail, `w` wide each when open, on the wall at z = 0. */
function slider(b: Builder, own: Own, w: number, h: number, open: number): void {
  b.tube([[-w * 1.12, h + 0.16, 0.12], [w * 1.12, h + 0.14, 0.12]], 0.032, 6, IRON);
  for (const s of [-1, 1]) b.at([s * (w / 4 + open * w * 0.5), 0.02, 0.1], 0, () => { const half = w / 2 - 0.02, n = 5; for (let k = 0; k < n; k++) b.at([((k + 0.5) / n - 0.5) * half, 0, 0], 0, () => b.box(half / n - 0.012, h, 0.05, { color: tinted(b, own.dress.door, 0.1), kind: 'wood', wear: 0.22, bevel: 0.01, ghost: k % 2 > 0 }), 0, own.alive ? 0 : s > 0 ? 0.02 : 0); timber(b, [-half / 2, 0.25, 0.045], [half / 2, h - 0.25, 0.045], 0.13, 0.04, own.wood); for (const y of [0.18, h - 0.18]) timber(b, [-half / 2, y, 0.05], [half / 2, y, 0.05], 0.14, 0.045, own.wood); for (const x of [-0.3, 0.3]) b.at([x * half, h + 0.13, 0.02], 0, () => b.lathe([[0.02, -0.02], [0.075, -0.02], [0.075, 0.02], [0.02, 0.02]], 12, { ...IRON, ghost: true }), Math.PI / 2); });
}
/** Where the root ends: an iron collar, the company's pipe, a tap over a jar. A dead thing can still carry water. */
function spring(b: Builder, own: Own, from: P3, r: number, down: number): void {
  b.at(from, 0, () => { hoop(b, r + 0.03, 0.16, { ...IRON, wear: 0.4 }); main(b, [[0, 0.1, 0], [0, -0.35, 0], [0, -0.35, 0.34], [0, -down + 0.72, 0.34]], 0.075, { every: 9 }); b.at([0, -0.35 - (down - 1.07) * 0.5, 0.34], 0, () => valve(b, 0.17, 0.16)); own.lived(b, () => trickle(b, [0, -down + 0.72, 0.34], 0.24, 0.018)); b.at([0, -down, 0.34], 0, () => jar(b, 0.3, 0.52, own.dress.door, own.alive)); });
}
const sheets = (own: Own): number[] => (own.alive ? [0xa79c90, 0x9b8f84, 0xb3a690, 0xa5674c, 0xb9a88c, own.dress.roof, own.dress.door] : [0xa08e7e, 0x9a7a62, 0xa5674c, 0x9c8a78]);
const shadow = (own: Own, z: number) => toned((_x, y, pz) => (pz < z ? { color: smoked(0x9a7452, (y - 1.6) * 0.3), wear: 0.15 } : own.inside));

/**
 * They found the root when they dug, and could not take it away; so they built under it. It is the ridge of the roof and
 * it still brings a little water. The iron hangs from it like a skin from a back. In the third winter it made a leaf.
 */
function spine(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, s = b.random() < 0.5 ? -1 : 1, q = 0.88, up = floors > 1 ? 1.5 : 0, zw = -1.75, d = 5.0, L = w - 1.7, cx = -s * 0.75, zr = zw - 2.1, h = q + 2.75 + up, front = new Front(b, own);
  // Its back: high near one end, long and low toward the other, where it goes into the ground.
  const back = (x: number): number => { const t = (s * (x - cx)) / L + 0.5; return h + 1.15 + 1.0 * Math.sin(Math.PI * Math.min(1, 0.22 + 0.9 * (1 - t))) - 0.6 * Math.max(0, t - 0.6); };
  const eave = (x: number): number => h - 0.2 + 0.16 * Math.sin(x * 1.3 + 1) - 0.12 * Math.sin((x - cx) / L * Math.PI);
  const gate = Math.min(3.0, L * 0.3), gx = cx - s * L * 0.2, doorX = cx + s * L * 0.17;
  front.hole({ flat: rect(gate, 2.3, 0, 1.15, 0.12), at: [gx, q, zw], deep: 0.55, flare: 0.02 }).door({ at: [doorX, q, zw], top: 'lintel', ajar: own.alive ? 0.3 : 0.1 }).window({ at: [cx + s * L * 0.35, q + 0.95, zw], w: 0.8, h: 0.75, leaves: true, pot: 0.2 });
  if (up) for (const t of [-0.38, -0.12, 0.17, 0.36]) front.window({ at: [cx + s * L * t, q + 2.95, zw], w: 0.55, h: 0.6, leaves: t > 0, pot: 0.5 });
  const zr0 = zw - d; front.window({ at: [cx - s * L * 0.24, q + 0.9, zr0], yaw: Math.PI, w: 0.7, h: 0.7, leaves: true, pot: 0.6 }).window({ at: [cx + s * L * 0.3, q + 1.1, zr0], yaw: Math.PI, w: 0.5, top: 'round', pot: 0 });
  front.raise([{ w: L, h: h - 0.1, d, at: [cx, 0, zw - d / 2], round: 0.35, batter: 0.16, parapet: [0.1, 0.1], worn: 0 }], { cell: 0.11, more: [box(w - 0.9, q, 2.6, 0.14).at(-s * 0.3, 0, zw + 1.0), ...steps(doorX + s * 0.35, zw + 2.24, q, 1.35)], cut: [box(L - 1.0, 4.4, 3.4, 0.2).at(cx, q + 0.02, zw - 0.5 - 1.7)], reveal: shadow(own, zw - 0.45) });
  // Ribs: smaller roots, tied to the great one, down to the eaves.
  const n = Math.round(L / 1.15), ze = zw + 1.35, zb = zw - d - 0.35;
  for (let k = 0; k <= n; k++) { const x = cx + (k / n - 0.5) * (L + 0.5), y = back(x), e = eave(x); b.tube(curve([[x, y - 0.1, zr], [x + 0.03, lerp(y, e, 0.42) - 0.12, lerp(zr, ze, 0.4)], [x, e - 0.06, ze + 0.1]], 9), (t) => 0.1 - 0.035 * t, 7, { color: k % 3 ? own.wood.color : BARK, kind: 'wood', wear: 0.25 }); }
  timber(b, [cx - L / 2, eave(cx - L / 2) - 0.2, zw + 0.95], [cx + L / 2, eave(cx + L / 2) - 0.2, zw + 0.95], 0.15, 0.17, own.wood);
  for (const t of [-0.49, -0.02, 0.3, 0.49]) { const x = cx + s * L * t; log(b, [x, q, zw + 0.95], [x + 0.03, eave(x) - 0.26, zw + 0.95], 0.1, 0.08, own.wood); log(b, [x, eave(x) - 0.95, zw + 0.95], [x + (t > 0.4 || t === -0.02 ? -s : s) * 0.6, eave(x) - 0.28, zw + 0.95], 0.055, 0.05, own.wood); }
  // The skin.
  const hang = (y0: number, y1: number, v: number) => lerp(y0, y1, v) - 0.26 * Math.sin(Math.PI * v) * (1 - 0.3 * v), colors = sheets(own), gap = (i: number, j: number) => (own.alive ? i === 2 && j === 0 : (i === 2 && j === 0) || (i === 5 && j === 1) || (i === 4 && j === 1));
  const cols = Math.max(6, Math.round(L / 1.5));
  tin(b, (u, v) => { const x = cx + (u - 0.5) * (L + 0.9); return [x, hang(back(x) + 0.08, eave(x) + 0.04, v), lerp(zr + 0.05, ze + 0.28, v)]; }, [cols, 2], { waves: 5, colors, nv: 4, deep: 0.03, gone: gap });
  tin(b, (u, v) => { const x = cx - (u - 0.5) * (L + 0.9); return [x, hang(back(x) + 0.08, eave(x) - 0.1, v), lerp(zr - 0.05, zb, v)]; }, [cols, 1], { waves: 5, colors, nv: 4, deep: 0.03 });
  // The ends are closed by planks, not one like the other.
  for (const e of [-1, 1]) { const x = cx + e * (L / 2 - 0.12); for (let k = 0; k < 12; k++) { const z = lerp(zb + 0.3, zw + 0.02, (k + 0.5) / 12), t = z > zr ? (z - zr) / (ze - zr) : (zr - z) / (zr - zb), top = hang(back(x), eave(x), t) - 0.12, y0 = h - 0.25; if (top - y0 < 0.1 || (!own.alive && k === 7)) continue; b.at([x, y0, z], 0, () => b.box(0.05, top - y0, (zw - zb) / 12 - 0.02, { color: tinted(b, 0xa07a54, 0.14), kind: 'wood', wear: 0.35, bevel: 0 })); } }
  // The root.
  const ends = (t: number): number => cx + s * (t - 0.5) * L, r = (t: number) => 0.42 * (0.55 + 0.6 * Math.sin(Math.PI * Math.min(1, 0.28 + 0.62 * t))) * (t > 0.85 ? 1 - (t - 0.85) * 1.6 : 1);
  giant(b, [[ends(-0.1), back(ends(0)) - 0.55, zr + 0.35], [ends(-0.035), back(ends(0)) - 0.02, zr + 0.1], ...[0.1, 0.28, 0.46, 0.64, 0.82, 0.97].map((t): P3 => [ends(t), back(ends(t)) + 0.14, zr + 0.06 * Math.sin(t * 9)]), [ends(1.07), back(ends(1)) - 0.75, zr + 0.5], [ends(1.1), 1.7, zr + 1.15], [ends(1.09), 0.4, zr + 1.75], [ends(1.05), -0.35, zr + 2.1]], r, { hairs: 3 });
  giant(b, [[ends(1.06), back(ends(1)) - 0.9, zr + 0.6], [ends(1.13), 2.0, zr + 1.9], [ends(1.11), 0.7, zr + 2.7], [ends(1.14), -0.3, zr + 3.3]], (t) => 0.2 - 0.07 * t, { hairs: 0 });
  spring(b, own, [ends(-0.1), back(ends(0)) - 0.6, zr + 0.35], 0.26, back(ends(0)) - 0.6);
  // Inside: the leaf in its day, and everything that has been stacked around it.
  b.at([gx, q + 2.75, zr + 0.35], 0, () => { b.tube(curve([[0, back(gx) - q - 2.8, -0.3], [0.08, (back(gx) - q - 2.8) * 0.5, -0.24], [0, 0.08, -0.1]], 7), 0.055, 6, { color: BARK, kind: 'wood', ghost: true }); lastLeaf(b, own, 1.5); });
  b.at([gx, q + 0.02, zw - 3.75], 0, () => goods(b, own, gate * 1.5, 4)); b.at([gx, q, zw], 0, () => slider(b, own, gate, 2.32, own.alive ? 0.92 : 0.6));
  // The quay.
  b.at([-s * 0.3, q, zw + 2.3], 0, () => edge(b, own, w - 1.0, q));
  b.at([cx - s * L * 0.43, q + 0.01, zw + 0.42], 0, () => goods(b, own, 1.1, 3)); b.at([cx + s * L * 0.36, q + 0.01, zw + 0.3], 0, () => own.extra(b, 0.25, () => goods(b, own, 1.5, 2)));
  own.lived(b, () => own.extra(b, 0.3, () => b.at([gx + s * gate * 0.28, q, zw + 1.55], 0.5, () => handcart(b, () => { pack(b); }))));
  b.at([cx + s * L * 0.02, q + 2.5, zw + 1.03], 0, () => sign(b, 0.85, 0.82, 0.56, STORE, BALE, { lost: !own.alive }));
  b.at([doorX - s * 0.72, q + 2.0, zw + 0.05], 0, () => lantern(b, 0.1, 0.9, own.alive ? 1.1 : 0, 6));
  own.lived(b, () => {}, () => { b.at([gx, q, zw + 0.1], 0, () => drift(b, gate, 0.4, 0.9)); b.at([doorX, 0, zw + 3.6], 0, () => drift(b, 2.6, 0.34, 0.8)); });
  vine(b, own, [[cx - s * (L / 2 - 0.02), 0.9, zw + 0.14], [cx - s * (L / 2 - 0.1), 2.2, zw + 0.16], [cx - s * (L / 2 - 0.5), q + 2.5, zw + 0.14]], 0.6, 0.35);
}

/**
 * Two naves, the second built when the first was full. The root goes out of one and into the other by two round windows,
 * and since it crosses the yard anyway, one hangs the hoist on it.
 */
function naves(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, s = b.random() < 0.5 ? -1 : 1, q = 0.85, A = w * 0.285, B = w * 0.165, ax = -s * (w / 2 - A - 0.1), bx = s * (w / 2 - B - 0.1), ah = q + (floors > 1 ? 6.4 : 5.0), bh = q + (floors > 1 ? 4.5 : 3.45), za = -0.95, zb = -1.75, depth = 5.8, front = new Front(b, own);
  /** Half the width of a nave at `y`: a loaf cut upright. */
  const half = (R: number, top: number, y: number): number => R * Math.sqrt(Math.max(0, 1 - (Math.max(0, y) / top) ** 2.1));
  const gable = (R: number, top: number): Flat => outline([...Array.from({ length: 15 }, (_, k): [number, number] => { const y = top * Math.sin((k / 14) * (Math.PI / 2)); return [half(R, top, y), y]; }), ...Array.from({ length: 14 }, (_, k): [number, number] => { const y = top * Math.sin(((13 - k) / 14) * (Math.PI / 2)); return [-half(R, top, y), y]; }), [-R, -0.6], [R, -0.6]]);
  const gate = Math.min(2.7, A * 0.95), gate2 = Math.min(1.6, B * 0.95), ya = ah * 0.7, yb = bh * 0.77, oa = 0.52, ob = 0.4;
  front.hole({ flat: archway(gate, 2.5, 0, 0, 0.9), at: [ax, q, za], deep: 0.6 }).hole({ flat: round(oa, 0, oa), at: [ax + s * A * 0.22, ya, za], deep: 0.7, flare: 0.08 }).hole({ flat: archway(gate2, 2.05, 0, 0, 0.6), at: [bx, q, zb], deep: 0.6 }).hole({ flat: round(ob, 0, ob), at: [bx, yb, zb], deep: 0.7, flare: 0.08 });
  front.window({ at: [ax - s * A * 0.42, ya - 0.1, za], w: 0.5, top: 'round' });
  front.window({ at: [ax, ah * 0.6, za - depth], yaw: Math.PI, w: 0.8, top: 'round', pot: 0.7 }).window({ at: [bx, q + 1.0, zb - depth + 0.8], yaw: Math.PI, w: 0.6, h: 0.75, leaves: true });
  const x0 = ax + s * A, x1 = bx - s * B, mid = (x0 + x1) / 2, doorX = mid;
  front.door({ at: [doorX, 0, -2.6], top: 'arch', w: 0.8, ajar: own.alive ? 0.3 : 0.1 });
  const link: Body = { w: Math.abs(x1 - x0) + 0.9, h: 2.75, d: 2.6, at: [mid, 0, -2.6 - 1.3], round: 0.25, batter: 0.06, parapet: [0.3, 0.34], worn: 0 };
  front.raise([link], { cell: 0.105, more: [prism(gable(A, ah), -0.46, 0, 0.12).at(ax, 0, za), prism(gable(B, bh), -0.44, 0, 0.12).at(bx, 0, zb), prism(gable(A - 0.05, ah - 0.1), -0.35, 0, 0.05).at(ax, 0, za - depth), prism(gable(B - 0.05, bh - 0.1), -0.35, 0, 0.05).at(bx, 0, zb - depth + 0.8), box(A * 2 - 0.2, q, 1.9, 0.14).at(ax, 0, za + 0.35), box(B * 2 - 0.1, q, 1.5, 0.14).at(bx, 0, zb + 0.45), box(A * 2 - 0.5, q, depth - 0.2).at(ax, 0, za - depth / 2), box(B * 2 - 0.4, q, depth - 1).at(bx, 0, zb - depth / 2 + 0.4), ...steps(ax - s * A * 0.6, za + 1.24, q, 1.1)], cut: [], reveal: shadow(own, za - 0.6) });
  // The iron: from one foot of the loaf to the other, in three lengths.
  const colors = sheets(own);
  for (const [cx, R, top, z0, z1] of [[ax, A, ah, za - 0.3, za - depth - 0.2], [bx, B, bh, zb - 0.3, zb - depth + 0.6]] as const) {
    const at = (t: number, z: number, more: number): P3 => { const a = t * (Math.PI / 2), y = top * Math.sin(Math.PI / 2 - Math.abs(a)) ; return [cx + Math.sign(a || 1) * (half(R, top, y) + more * Math.sin(Math.abs(a))), y - 0.13 + more * Math.cos(a), z]; };
    for (const e of [1, -1]) tin(b, (u, v) => at(e * v * 0.985, e > 0 ? lerp(z1, z0, u) : lerp(z0, z1, u), 0.02), [4, 2], { waves: 4, colors, nv: 4, deep: 0.036, gone: (i, j) => !own.alive && ((e > 0 && i === 2 && j === 0) || (e < 0 && i === 1 && j === 1)) });
    for (const z of [lerp(z0, z1, 0.33), lerp(z0, z1, 0.68)]) b.tube(Array.from({ length: 15 }, (_, k) => at(lerp(-0.96, 0.96, k / 14), z, -0.12)), 0.07, 6, own.wood);
    // A line of bricks along the edge of the wall, as a crust.
    const rows = Math.round((top * 1.55 + R) * 2 / 0.4); for (let k = 0; k < rows; k++) { const t = lerp(-0.93, 0.93, k / (rows - 1)), p = at(t, 0, 0.02), n = at(t + 0.01, 0, 0.02); if (b.random() < 0.03 + own.design.wear * 0.18) continue; b.at([p[0], p[1] + 0.09, z0 + 0.12], 0, () => b.box(0.34, 0.09, 0.42, { color: tinted(b, own.dress.foot, 0.1), kind: 'terracotta', wear: 0.15, bevel: 0 }), 0, Math.atan2(n[1] - p[1], n[0] - p[0])); }
  }
  // The root: out of the big one, over the yard, into the small one.
  const ox = ax + s * A * 0.22, sagY = Math.max(yb + 0.75, ya - 0.5);
  giant(b, [[ox - s * 0.7, ya + oa + 0.35, za - 3.2], [ox - s * 0.2, ya + oa + 0.05, za - 1.4], [ox, ya + oa, za + 0.05], [ox + s * 0.35, ya + oa + 0.14, za + 0.75], [lerp(ox, bx, 0.5), sagY + oa, za + 0.75], [bx - s * 0.35, yb + ob + 0.35, zb + 0.95], [bx, yb + ob, zb + 0.05], [bx + s * 0.1, yb + ob - 0.1, zb - 1.6]], (t) => 0.4 - 0.12 * t, { hairs: 5 });
  giant(b, [[lerp(ox, bx, 0.34), sagY + oa - 0.05, za + 0.78], [x0 + s * 0.12, sagY - 0.9, za + 0.6], [x0 + s * 0.02, 1.6, za + 0.42], [x0 + s * 0.16, 0.5, za + 0.65], [x0 + s * 0.42, -0.3, za + 0.95]], (t) => 0.2 - 0.05 * t, { hairs: 1 });
  // What hangs on it.
  const hx = lerp(ox, bx, 0.62), hy = sagY + oa - 0.05, low = own.alive ? 1.55 : 0.9;
  b.at([hx, hy, za + 0.82], 0, () => { for (const x of [-0.05, 0.05]) b.tube(Array.from({ length: 15 }, (_, k) => { const a = (k / 14) * TAU; return [x, Math.cos(a) * 0.35, Math.sin(a) * 0.35] as P3; }), 0.028, 5, { color: 0xb99a66, kind: 'straw', ghost: true }, false); chain(b, [0, -0.35, 0], [0, low + 0.75 - hy, 0], 0.045); b.at([0, low - hy, 0], 0.4, () => { own.lived(b, () => { pack(b); b.at([0.02, 0.39, 0], 0.2, () => pack(b)); }); for (const e of [-1, 1]) b.tube([[0, 0.76, 0], [e * 0.33, own.alive ? 0.42 : 0.3, 0], [e * 0.3, 0.0, 0]], 0.014, 4, { color: 0xc9a35e, kind: 'cloth', ghost: true }, false); }); });
  b.at([ax, 0, za], 0, () => { b.at([0, q, 0], 0, () => { b.at([-s * 0.1, 2.72, -1.5], 0, () => { b.tube(curve([[s * 0.4, ya + oa - q - 2.72, -1.1], [s * 0.2, 0.9, -0.5], [0, 0.08, -0.1]], 8), 0.06, 6, { color: BARK, kind: 'wood', ghost: true }); lastLeaf(b, own, 1.5); }); b.at([0, 0.0, -3.9], 0, () => goods(b, own, A * 1.35, 4)); b.at([gate * 0.42, 0, -2.2], -Math.PI / 2, () => goods(b, own, 1.2, 3)); }); });
  b.at([bx, q, zb - 2.3], 0, () => { goods(b, own, B * 1.4, 4); b.at([0, 2.0, 1.2], 0, () => lantern(b, 0.05, 0.9, own.alive ? 1.2 : 0, 5)); });
  b.at([ax, q, za + 1.3], 0, () => edge(b, own, A * 2 - 0.5, q)); b.at([bx, q, zb + 1.2], 0, () => edge(b, own, B * 2 - 0.4, q));
  b.at([ax + s * (gate / 2 + 0.42), q, za], 0, () => own.extra(b, 0.2, () => goods(b, own, 0.7, 2))); b.at([ax - s * A * 0.1, q, za + 0.72], 0.6, () => own.lived(b, () => own.extra(b, 0.55, () => b.at([0, 0, 0], 0, () => creel(b, 0.24, 0.26, () => fallen(b, 0.42, 0.42, 0.1, 16))))));
  b.at([ax - s * (gate / 2 + 0.42), q + 2.35, za], 0, () => sign(b, 0.85, 0.82, 0.56, STORE, BALE, { lost: !own.alive }));
  b.at([doorX, 0, -2.6], 0, () => { b.at([0, 2.12, 0.05], 0, () => lantern(b, 0.1, 0.9, own.alive ? 1.1 : 0, 6)); b.at([0, 0, 0.3], 0, () => stone(b, 1.1, 0.13, 0.44, { color: HUE.pale, kind: 'stone', wear: 0.15 })); });
  own.lived(b, () => own.extra(b, 0.35, () => b.at([mid + s * 0.1, 0, -0.55], 0.4, () => handcart(b, () => { bag(b, 0.5); }))), () => { b.at([ax, q, za + 0.2], 0, () => drift(b, gate, 0.36, 0.8)); b.at([mid, 0, -1.8], 0, () => drift(b, 1.8, 0.45, 1)); });
  vine(b, own, [[bx + s * B * 0.98, 0.2, zb + 0.1], [bx + s * B * 0.94, 1.4, zb + 0.12], [bx + s * B * 0.75, bh * 0.66, zb + 0.12], [bx + s * B * 0.35, bh * 0.9, zb + 0.12]], 0.4, 0.4);
}

/**
 * Narrow and high, for the street was already full. Everything goes in by the front, floor by floor, at the end of a rope:
 * a chest of drawers. The root comes out under the gable; they have only had to tie a pulley to it.
 */
function drawers(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, s = b.random() < 0.5 ? -1 : 1, q = 0.7, levels = floors > 1 ? 4 : 3, step = 2.15, tw = Math.min(5.8, w * 0.5), tx = -s * (w / 2 - tw / 2 - 0.35), eave = q + levels * step + 0.15, ridge = eave + 2.0, d = 5.6, z = -0.7, front = new Front(b, own), dw = 1.45, wx0 = tx + s * (tw / 2 - 0.3), wx1 = s * (w / 2 - 0.1), ww = Math.abs(wx1 - wx0), wx = (wx0 + wx1) / 2, wh = 2.9;
  for (let k = 0; k < levels; k++) { front.hole({ flat: archway(dw, 1.72, 0, 0, k === levels - 1 ? 0.7 : 0.22), at: [tx, q + k * step, z], deep: 0.55, flare: 0.02 }); for (const e of [-1, 1]) if ((k + (e > 0 ? 1 : 0)) % 2 === 0) front.window({ at: [tx + e * (dw / 2 + (tw / 2 - dw / 2) * 0.5), q + k * step + 0.62, z], w: 0.46, h: 0.66, top: 'arch', leaves: false, pot: 0.35 }); }
  front.hole({ flat: round(0.36, 0, 0.36), at: [tx, eave + 0.42, z], deep: 0.6, flare: 0.06 });
  const bay = Math.min(2.3, ww * 0.5); front.hole({ flat: archway(bay, 2.0, 0, 0, 0.55), at: [wx + s * ww * 0.18, 0, z - 0.35], deep: 0.55 }).door({ at: [wx - s * ww * 0.27, 0, z - 0.35], top: 'lintel', ajar: own.alive ? 0.35 : 0.1 });
  for (let k = 0; k < levels; k++) front.window({ at: [tx + (k % 2 ? 0.9 : -0.8), q + k * step + 0.8, z - d], yaw: Math.PI, w: 0.5, h: 0.7, top: k % 2 ? 'round' : 'arch', leaves: k === 0, pot: 0.4 });
  // The gable is a petal cut in three waves.
  const G = tw / 2 + 0.04, wave: [number, number][] = [[G, eave - 0.7], [G, eave + 0.12], [G * 0.86, eave + 0.3], [G * 0.8, eave + 0.72], [G * 0.6, eave + 1.05], [G * 0.52, eave + 1.5], [G * 0.3, ridge - 0.06], [0, ridge + 0.22]], ring = curve([...wave, ...wave.slice(0, -1).reverse().map(([x, y]): [number, number] => [-x, y])].map(([x, y]): P3 => [x, y, 0]), 46).map(([x, y]): [number, number] => [x, y]);
  front.raise([{ w: tw, h: eave, d, at: [tx, 0, z - d / 2], round: 0.3, batter: 0.3, parapet: [0.05, 0.05], worn: 0 }, { w: ww + 0.2, h: wh, d: 4.2, at: [wx - s * 0.1, 0, z - 0.35 - 2.1], round: 0.36, batter: 0.14, parapet: [0.34, 0.4], worn: 1 }], { cell: 0.125, more: [prism(outline(ring), -0.44, 0, 0.1).at(tx, 0, z), prism(outline([[-G + 0.1, eave - 0.5], [G - 0.1, eave - 0.5], [G - 0.1, eave], [0, ridge - 0.1], [-G + 0.1, eave]]), -0.35, 0, 0.05).at(tx, 0, z - d + 0.36), box(tw + 0.3, q, 1.5, 0.14).at(tx, 0, z + 0.4), ...steps(tx + s * (tw / 2 - 0.65), z + 1.1, q, 1.0, 3)], cut: [...Array.from({ length: levels }, (_, k) => box(tw - 1.0, step - 0.28, 2.2, 0.08).at(tx, q + k * step + 0.02, z - 0.45 - 1.1)), box(ww - 1.0, 2.7, 2.4, 0.12).at(wx, -0.4, z - 0.8 - 1.2)], reveal: shadow(own, z - 0.5) });
  const colors = sheets(own);
  for (const e of [1, -1]) tin(b, (u, v) => { const t = e > 0 ? 1 - v : 1 - v, x = tx + e * (tw / 2 + 0.22) * t; return [x, lerp(ridge, eave - 0.05, t) - 0.12 * Math.sin(t * Math.PI), e > 0 ? lerp(z - 0.25, z - d - 0.2, u) : lerp(z - d - 0.2, z - 0.25, u)]; }, [4, 2], { waves: 4, colors, nv: 3, deep: 0.034, gone: (i, j) => !own.alive && e > 0 && i === 1 && j === 0 });
  // Its drawers: a sill of planks, two leaves, and what is in.
  for (let k = 0; k < levels; k++) b.at([tx, q + k * step, z], 0, () => b.apart(() => {
    const top = k === levels - 1;
    if (k) { for (const e of [-1, 1]) timber(b, [e * 0.55, -0.12, -0.25], [e * 0.55, -0.1, 0.5], 0.11, 0.13, own.wood); for (let j = 0; j < 3; j++) b.at([b.between(-0.02, 0.02), -0.05, 0.14 + j * 0.16], b.between(-0.01, 0.01), () => b.box(dw + 0.24, 0.05, 0.145, { color: tinted(b, 0x9a7452, 0.12), kind: 'wood', wear: 0.25, bevel: 0.01 })); }
    const swing = own.alive ? [2.55, 2.4, 2.7, 2.5][k] : [0.35, 1.9, 0.1, 0.6][k];
    for (const e of [-1, 1]) b.at([e * (dw / 2 + 0.01), k ? 0.02 : 0.12, k ? 0.05 : 0.2], e * swing * (e > 0 && !own.alive ? 0.6 : 1), () => { for (let j = 0; j < 3; j++) b.at([-e * (0.12 + j * 0.235), 0, 0], 0, () => b.box(0.225, top ? 1.34 : 1.6, 0.045, { color: tinted(b, own.dress.door, 0.09), kind: 'wood', wear: 0.22, bevel: 0.01, ghost: true })); for (const y of [0.3, 1.1]) timber(b, [0, y, 0.035], [-e * 0.7, y, 0.035], 0.09, 0.03, own.wood); });
    if (top) { b.at([0, 1.72, -1.0], 0, () => lastLeaf(b, own, 1.05)); } else b.at([0, 0.02, -1.5], 0, () => { goods(b, own, dw + 0.5, k ? 3 : 4); if (own.alive) b.lamp([0, 1.4, 1.0], 3.2, 1.2); });
  }));
  // The root: out of the round window, over the street; a branch of it has come down along the wall to drink.
  const ry = eave + 0.78;
  giant(b, [[tx + 0.2, ry - 0.3, z - 3.4], [tx, ry - 0.02, z - 1.2], [tx, ry, z + 0.1], [tx + s * 0.06, ry + 0.12, z + 0.9], [tx - s * 0.03, ry + 0.1, z + 1.75], [tx - s * 0.12, ry - 0.12, z + 2.15]], (t) => 0.32 - 0.14 * t, { hairs: 3 });
  const e = tx - s * tw / 2;
  giant(b, [[tx - s * 0.1, ry - 0.12, z + 0.2], [tx - s * tw * 0.26, ry - 0.32, z + 0.2], [e + s * 0.3, eave - 0.55, z + 0.14], [e + s * 0.2, eave * 0.6, z + 0.14], [e + s * 0.1, eave * 0.36, z + 0.26], [e + s * 0.16, 1.55, z + 0.62]], (t) => 0.19 - 0.06 * t, { hairs: 2 });
  spring(b, own, [e + s * 0.16, 1.62, z + 0.62], 0.13, 1.62);
  const hz = z + 1.5, low = own.alive ? q + step * 1.12 : q + 0.25;
  b.at([tx, ry - 0.22, hz], 0, () => { for (const y of [0, 0.05]) b.tube(Array.from({ length: 13 }, (_, k) => { const a = (k / 12) * TAU; return [Math.sin(a) * 0.26, 0.28 + Math.cos(a) * 0.27, y] as P3; }), 0.025, 5, { color: 0xb99a66, kind: 'straw', ghost: true }, false); b.at([0, -0.14, 0], 0, () => b.lathe([[0.03, -0.05], [0.17, -0.045], [0.12, 0], [0.17, 0.045], [0.03, 0.05]], 16, { color: 0xf0b81e, kind: 'metal', wear: 0.2, ghost: true }), 0, Math.PI / 2); for (const x of [-0.15, 0.15]) b.tube(x < 0 ? [[x, -0.14, 0], [x - 0.02, low + 0.72 - ry + 0.22, 0]] : [[x, -0.14, 0], [x + 0.45, q + 1.0 - ry + 0.22, -1.32]], 0.016, 5, { color: 0xb99a66, kind: 'straw', ghost: true }, false); });
  b.at([tx - 0.17, low, hz], 0.3, () => { own.lived(b, () => { pack(b); b.at([0.03, 0.39, 0.02], 0.3, () => bag(b, 0.4)); }); for (const g of [-1, 1]) b.tube([[0, 0.74, 0], [g * 0.33, own.alive ? 0.4 : 0.2, 0], [g * 0.3, 0, 0]], 0.014, 4, { color: 0xc9a35e, kind: 'cloth', ghost: true }, false); });
  b.at([tx, q, z + 1.18], 0, () => edge(b, own, tw - 0.1, q));
  // The low wing: the office, the scales, carts at rest.
  const oz = z - 0.35;
  b.at([wx + s * ww * 0.18, 0, oz], 0, () => { b.at([0, 0, -1.9], 0, () => goods(b, own, bay * 1.1, 4)); b.at([0, 2.05, -0.9], 0, () => lantern(b, 0.05, 0.9, own.alive ? 1.2 : 0, 5)); own.lived(b, () => own.extra(b, 0.25, () => b.at([s * 0.35, 0, 0.75], 0.5, () => handcart(b, () => { pack(b); }))), () => b.at([0, 0, 0.1], 0, () => drift(b, bay, 0.4, 0.9))); });
  b.at([wx - s * ww * 0.27, 0, oz], 0, () => { b.at([0, 0, 0.3], 0, () => stone(b, 1.2, 0.13, 0.44, { color: HUE.pale, kind: 'stone', wear: 0.15 })); });
  b.at([wx - s * ww * 0.06, 2.3, oz], 0, () => sign(b, 0.85, 0.82, 0.56, STORE, BALE, { lost: !own.alive }));
  b.at([wx, wh - 0.28, oz - 1.3], 0, () => own.extra(b, 0.4, () => goods(b, own, ww * 0.6, 2)));
  own.lived(b, () => {}, () => b.at([tx, q, z + 0.5], 0, () => drift(b, tw * 0.6, 0.3, 0.6)));
  vine(b, own, [[wx1, 0, oz - 0.4], [wx1 + s * 0.04, 1.4, oz - 0.1], [wx1 - s * 0.1, 2.4, oz + 0.1], [wx1 - s * 0.9, wh - 0.05, oz + 0.12]], 0.45, 0.4);
}

/** One does not empty it: one goes around what has started to grow. */
export const TYPE: Typology = {
  name: 'Entrepôt industriel', floors: [1, 2], width: [10.5, 14], deep: 7.5, matters: ['adobe', 'brick', 'lime', 'stone'], dresses: ['harbour', 'under', 'edge', 'belt', 'cliff'],
  plans: ['L’échine', 'Les deux nefs', 'Les tiroirs'],
  draw(b, own) { [spine, naves, drawers][own.plan](b, own); },
};
