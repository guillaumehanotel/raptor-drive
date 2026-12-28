import { tinted } from '../../architecture/clay/masonry';
import { archway, box, carve, ellipsoid, fuse, lathe, rule, type Shape } from '../../architecture/clay/sdf';
import { curve, rectangle, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { bracket, HUE, lantern, plaque, pot, timber, towel, valve } from '../../quarter/fittings';
import { roofing } from '../../quarter/parts-b';
import { drift } from '../../quarter/parts-d';
import { boots, footprint, pool, stool, washing } from '../../quarter/parts-e';
import { archRing, beam, floorboards, hip, IRON, leak, lerp, mast, painted, pipe, side, spill, stream, TAU, coats, toward, urn, WET } from '../civic';
import type { Own, Typology } from '../design';
import { Front, vine } from '../front';

const STONEWORK: Look = { color: HUE.pale, kind: 'stone', wear: 0.15 }, STAIN: Look = { color: 0x6f9f97, kind: 'stone', wear: 0.1 }, LEATHER = [0x6a4128, 0x3f4a66, 0x7c3a2c, 0x5a5236, 0x8a6238] as const;
/** Five roots in a ring: feet. No letter says what one does here. */
const FEET = [-0.8, -0.4, 0, 0.4, 0.8].map((a) => ({ box: [-0.6, -0.5, 0.6, 0.6] as [number, number, number, number], d: (x: number, y: number) => { const px = x, py = y - 0.34, ex = Math.sin(a) * 0.62, ey = -Math.cos(a) * 0.62, t = Math.max(0, Math.min(1, (px * ex + py * ey) / (ex * ex + ey * ey))); return Math.hypot(px - ex * t, py - ey * t) - 0.075 * (1.15 - 0.7 * t); } }));
const sign = (b: Builder, own: Own): void => bracket(b, 1.0, () => plaque(b, 0.72, 0.72, own.dress.wood, FEET, HUE.ivory, 'arch', own.alive ? 0x2f55a4 : 0x667085));
const tile = (own: Own): number => (own.dress.roof === HUE.copper || own.dress.roof === 0x5a9c86 ? HUE.tile : own.dress.roof);
const lampOn = (b: Builder, own: Own, at: P3, out = 0.36, yaw = 0): void => b.at(at, yaw, () => { beam(b, [0, 0.03, -0.1], [0, 0.05, out + 0.05], 0.055, 0.065, IRON); b.at([0, 0, out], 0, () => lantern(b, 0.12, 0.95, own.alive ? 1 : 0, 5)); });
/** A seat with a bite for the roots, its top at y = 0, its bite toward +z: dark wood, polished by those who sat there, let into the stone. */
const seat = (b: Builder, own: Own, w = 0.52, used = true): void => { const ring: P2[] = [[-w / 2, -0.17], [w / 2, -0.17], [w / 2, 0.19], [0.1, 0.19], [0.09, 0.03], [0, -0.03], [-0.09, 0.03], [-0.1, 0.19], [-w / 2, 0.19]]; b.at([0, -0.05, 0], b.between(-0.05, 0.05), () => b.slab(ring.map(([x, y]) => [-x, -y] as P2), 0.055, { color: tinted(b, used && own.alive ? 0x7c4a2a : 0x93806a, 0.09), kind: 'wood', wear: used ? -0.1 : 0.25, bevel: 0.02, soft: true, ghost: true }), -Math.PI / 2); };
/** One leaves one's boots at the door. Some have not come back for theirs. */
function shoes(b: Builder, n: number, step: number): void { for (let k = 0; k < n; k++) b.at([(k - (n - 1) / 2) * step, 0, b.between(-0.04, 0.04)], b.between(-0.3, 0.3), () => boots(b, k % 3, LEATHER[k % 5])); }

/** A round hall wide open, water falling through the eye of its copper dome. The dome leans toward the street: one sees the eye. */
function rotunda(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, { alive, dress, wood } = own, s = side(b), R = Math.min(3.1, w * 0.29), H = 2.25 + floors * 0.4, xr = -s * (w / 2 - R - 0.35), zr = -R - 0.75, front = new Front(b, own), LEAN = 0.13, rise = R * 0.6;
  const ring: Shape = carve(0.03, lathe({ box: [R - 0.6, -0.3, R + 0.5, H + 0.9], d: (x, y) => { const out = R + 0.16 * Math.exp(-Math.max(0, y) / 0.5) + 0.04; return Math.max(x - out, R - 0.42 - x, y - H - 0.8, -0.3 - y); } }), box(9, 4, 9).at(0, H + 0.24, 0, 0, LEAN));
  const arches = [-0.98, 0, 0.98], wide = [R * 0.5, R * 0.74, R * 0.5], high = [H - 0.85, H - 0.72, H - 0.85], up = [0.34, 0.2, 0.34], kw = w - R * 2 - 0.55, xk = s * (w / 2 - kw / 2);
  arches.forEach((a, k) => front.hole({ flat: archway(wide[k], high[k]), at: [xr + Math.sin(a) * (R + 0.08), up[k], zr + Math.cos(a) * (R + 0.08)], yaw: a, deep: 0.85, flare: 0.04 }));
  for (const a of [2.5, -2.4, 3.6]) front.hole({ flat: archway(0.36, 0.8), at: [xr + Math.sin(a) * (R + 0.08), 1.25, zr + Math.cos(a) * (R + 0.08)], yaw: a, deep: 0.85, flare: 0.05 });
  // The cloakroom: as many holes as there are pairs of feet.
  const kh = 2.0, zk = -0.95; if (kw > 1.7) front.hole({ flat: archway(kw - 0.95, 1.15, 0, 0, 0.12), at: [xk, 0.62, zk], deep: 0.45 });
  front.raise([{ w: kw, h: kh + 0.55, d: 2.1, at: [xk, 0, zk - 1.05], round: 0.32, batter: 0.14 }], { more: [ring.at(xr, 0, zr), ...arches.filter((_, k) => k !== 1).map((a) => box(wide[0] + 0.5, 0.36, 0.62, 0.1).at(xr + Math.sin(a) * (R + 0.2), 0, zr + Math.cos(a) * (R + 0.2), a))], reveal: { color: dress.foot, wear: 0.15 }, cell: 0.095, soft: 0.12, look: coats(own, (x, y, z) => (y < 1.35 && Math.hypot(x - xr, z - zr) < R - 0.3 ? toward(dress.foot, HUE.apricot, 0.15) : null)) });
  b.at([xr, 0, zr], 0, () => {
    const zone = R - 0.4, rp = zone * 0.52, level = 0.4;
    b.at([0, 0.18, 0], 0, () => b.lathe([[zone + 0.1, 0], [0, 0]], 30, { color: 0xc98f63, kind: 'paving' }));
    // Benches along the wall behind the pool, their stone gone hollow in one place, always the same.
    b.at([0, 0, 0], Math.PI * 0.44, () => { b.lathe([[zone * 0.76, 0.16], [zone * 0.755, 0.52], [zone * 0.78, 0.56], [zone + 0.05, 0.57]], 20, { color: 0xd8b98c, kind: 'stone', wear: 0.12 }, Math.PI * 1.12); });
    for (let k = 0, n = 11; k < n; k++) { const a = Math.PI * 0.5 + ((k + 0.5) / n) * Math.PI; b.at([Math.sin(a) * zone * 0.88, 0.605, Math.cos(a) * zone * 0.88], a + Math.PI, () => seat(b, own, 0.5, k !== 4)); }
    // The pool: its rim lies over the water all around.
    b.lathe([[rp + 0.24, 0.14], [rp + 0.25, 0.42], [rp + 0.2, 0.5], [rp + 0.06, 0.5], [rp - 0.03, 0.45], [rp - 0.03, 0.18]], 26, STONEWORK); b.at([0, 0.2, 0], 0, () => b.lathe([[rp, 0], [0, 0]], 20, STAIN));
    for (let k = 0; k < 10; k++) b.at([0, 0.335, 0], (k / 10) * TAU, () => b.at([0, 0, rp + 0.245], 0, () => b.box(0.2, 0.09, 0.02, { color: k % 2 ? HUE.water : HUE.copper, kind: 'terracotta', bevel: 0, ghost: true, fine: true })));
    if (alive) b.at([0, level, 0], 0, () => pool(b, 0, rp, 0, TAU, WET)); else b.at([0.2, 0.2, 0.1], 0.6, () => drift(b, rp * 1.5, 0.28, 0.9));
    if (alive) { b.lamp([0, 1.9, -zone * 0.4], 7, 1.7); b.lamp([-s * zone * 0.5, 1.6, zone * 0.3], 5, 0.8); }
    for (const a of [2.0, 3.14, 4.3]) b.at([Math.sin(a) * (zone - 0.02), 1.95, Math.cos(a) * (zone - 0.02)], a + Math.PI, () => { b.tube([[-0.42, 0, 0.09], [0.42, 0.01, 0.09]], 0.018, 5, wood); own.lived(b, () => { for (const x of [-0.2, 0.18]) b.at([x, 0, 0.09], 0, () => towel(b, 0.3, 0.6, b.pick([HUE.ivory, 0xe9ddc2, dress.cloth[0]]), dress.cloth[0])); }); });
    // --- The dome: twelve petals of beaten copper over ribs of wood. The two in front are propped open: the hall breathes by there, and the street looks in.
    b.at([0, H + 0.32, 0], 0, () => {
      const n = 12, eye = 0.5, bow = (q: number) => rise * Math.sqrt(Math.max(0, 1 - ((q - 0.3) / (R + 0.28)) ** 2)), at = (a: number, v: number, lift = 0): P3 => { const q = lerp(R + 0.44, eye - 0.04, v); return [Math.sin(a) * (q + lift * 0.3 * (1 - v)), bow(q) - bow(R) + lift * (1 - v), Math.cos(a) * (q + lift * 0.3 * (1 - v))]; };
      const brown = 0x7a5a40, green = [0x74bfa8, 0x5fa893, 0x86bfa2, 0x6ab5a0, 0x5f9d8b, 0x93b795];
      for (let k = 0; k < n; k++) {
        const a0 = ((k - 0.5) / n) * TAU, lift = alive ? (k === 0 ? 0.62 : k === 1 ? 0.3 : 0) : k === 9 ? 0.5 : 0; if (!alive && k === 2) continue;
        const own2 = alive ? green[(k * 5) % 6] : toward(green[(k * 5) % 6], 0x9a9078, 0.45), petal = (u: number, v: number) => at(a0 + (u * 1.12 - 0.06) * (TAU / n), v, lift + 0.035 * (k % 2) + 0.05 * Math.sin(u * Math.PI) * (1 - v * 0.6));
        b.sheet(petal, 6, 8, 0.024, { color: own2, kind: 'copper', wear: 0.08, ghost: k % 2 > 0 }, { color: brown, kind: 'wood' }, (u, v) => (u < 0.05 || u > 0.95 || v < 0.05 ? brown : toward(own2, 0x3f7f70, 0.35 * v + (Math.abs(u - 0.5) > 0.3 ? 0.18 : 0))));
        b.tube(Array.from({ length: 9 }, (_, i) => { const p = petal(0.5, i / 8); return [p[0], p[1] + 0.012, p[2]] as P3; }), (t) => 0.036 * (1 - 0.4 * t), 5, { color: brown, kind: 'copper', ghost: true });
        for (let i = 0; i < 9; i++) for (const u of [0.07]) { const p = petal(u, (i + 0.5) / 9); b.at([p[0], p[1] + 0.008, p[2]], 0, () => b.lathe([[0.026, 0], [0.018, 0.018], [0, 0.024]], 5, { color: 0x9a6a3c, kind: 'metal', ghost: true, fine: true })); }
        if (lift && alive) for (const u of [0.12, 0.88]) { const p = petal(u, 0.04), q = at(a0 + (u * 1.12 - 0.06) * (TAU / n), 0.14, -0.1); beam(b, q, [p[0], p[1] - 0.03, p[2]], 0.055, 0.055, wood); }
      }
      for (let k = 0; k < n; k++) b.tube(Array.from({ length: 7 }, (_, i) => at(((k + 0.5) / n) * TAU, i / 6, -0.08)), 0.05, 5, wood);
      // The eye: a bronze ring one could put one's arms around, its lip turned out.
      b.at([0, bow(eye) - bow(R), 0], 0, () => b.lathe([[eye - 0.06, -0.14], [eye + 0.02, -0.1], [eye + 0.13, 0.0], [eye + 0.17, 0.1], [eye + 0.1, 0.15], [eye - 0.01, 0.1], [eye - 0.06, -0.14]], 24, { color: 0xa8713a, kind: 'metal', wear: -0.05 }));
    }, LEAN);
    b.at([0, H + 0.19, 0], 0, () => b.lathe([[R - 0.36, 0], [R + 0.12, 0], [R + 0.12, 0.09], [R - 0.36, 0.12]], 30, wood), LEAN);
  });
  arches.forEach((a, k) => archRing(b, [xr, 0, zr], () => R + 0.07, a, wide[k], up[k] + high[k], k === 1 ? STONEWORK : { color: own.foot.color, kind: 'terracotta', wear: 0.1 }, 0.25, k === 1 ? 13 : 9));
  // Two worn steps under the great arch, a gutter through them for what the pool has no more use for.
  for (const [z, y, long] of [[-0.02, 0.2, wide[1] + 0.75], [0.36, 0.1, wide[1] + 1.35]]) for (const q of [-1, 1]) b.at([xr + q * (0.17 + (long - 0.34) / 4), 0, z - 0.34 + 0.02], b.between(-0.02, 0.02), () => b.box((long - 0.34) / 2, y, 0.62, { ...STONEWORK, color: tinted(b, HUE.pale, 0.09), bevel: 0.035, soft: true }));
  b.at([xr, 0, 0.0], 0, () => { b.box(0.32, 0.05, 1.0, STAIN); if (alive) b.at([0, 0.085, 0], 0, () => b.slabFlat(0.3, 1.02, WET)); });
  // --- The swan: it comes from the canal, rises over the roof and drinks upside down.
  const eyeY = H + 0.32 + rise * 0.72, zeye = zr + (rise * 0.72) * LEAN, top = eyeY + 1.45, xs = xr + s * (R + 0.42), zs = zr - 0.2, neck: P3[] = [[xs, 0, zs], [xs, H + 0.3, zs], [xs - s * 0.2, top - 0.4, zs], [xr + s * R * 0.62, top + 0.25, zr - 0.1], [xr + s * 0.3, top - 0.02, zeye], [xr, eyeY + 0.72, zeye], [xr, eyeY + 0.42, zeye]];
  const line = curve(neck, 34), paint = painted(own, HUE.water); b.tube(line, 0.17, 14, paint);
  for (const k of [3, 9, 15, 21, 27]) { const p = line[k], q = line[k + 1], yaw = Math.atan2(q[0] - p[0], q[2] - p[2]), pitch = Math.PI / 2 - Math.asin((q[1] - p[1]) / Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])); b.at(p, yaw, () => b.lathe([[0.17, -0.06], [0.24, -0.055], [0.24, 0.055], [0.17, 0.06]], 14, k === 15 ? { color: HUE.mended, kind: 'metal' } : { ...paint, ghost: true }), pitch); }
  b.at([xr, eyeY + 0.4, zeye], 0, () => b.lathe([[0.17, 0.12], [0.235, 0.02], [0.24, -0.03], [0.17, -0.02], [0.15, 0.08]], 14, { ...paint, ghost: true }));
  if (alive) b.at([xr, eyeY + 0.42, zeye], 0, () => stream(b, eyeY + 0.02, 0.17));
  b.at([xs, 1.45, zs + 0.15], 0, () => valve(b, 0.3, 0.3));
  // --- Along the street: warm water, seats on it, for those who do not come in.
  arches.forEach((a, k) => { if (k === 1) return; const x = xr + Math.sin(a) * (R + 0.62), z = zr + Math.cos(a) * (R + 0.62); b.at([x, 0, z], a, () => { trench(b, wide[k] + 0.7, 0.6, 0.38, alive); for (const q of [-0.36, 0.36]) b.at([q * (wide[k] / 1.4), 0.425, -0.16], 0, () => seat(b, own, 0.46)); }); });
  // --- Boots.
  if (kw > 1.7) b.at([xk, 0.62, zk - 0.42], 0, () => { const sw = kw - 0.98; for (let j = 0; j < 3; j++) { b.at([0, j * 0.38 - 0.02, 0.2], 0, () => b.box(sw, 0.035, 0.42, { ...wood, bevel: 0.006 })); b.at([0, j * 0.38 + 0.015, 0.22], 0, () => { const n = Math.min(9, Math.floor(sw / 0.34)), step = Math.min(0.42, sw / n); for (let k = 0; k < n; k++) if (b.random() < (alive ? 0.35 + 0.6 * own.design.rich : 0.35)) b.at([(k - (n - 1) / 2) * step, 0, 0], b.between(-0.2, 0.2), () => boots(b, j === 0 ? 0 : k % 2, LEATHER[(k * 2 + j) % 5])); }); } });
  if (kw > 1.5) b.at([xk, kh + 0.52, zk - 0.05], 0, () => roofing(b, kw + 0.05, { run: 0.95, drop: 0.42, color: tile(own), rafters: 0.8, board: 0 }));
  b.at([xk - s * (kw / 2 - 0.1), 2.35, zk + 0.05], 0, () => sign(b, own)); lampOn(b, own, [xr + s * 0.62 * R * 0.95, 2.1, zr + R * 0.86], 0.34, s * 0.5);
  own.extra(b, 0.3, () => b.at([xk, 0, zk + 0.4], 0, () => { b.at([s * kw * 0.3, 0, 0.1], 0, () => stool(b, 0.38)); own.lived(b, () => b.at([s * kw * 0.3, 0.39, 0.1], 0.2, () => towels(b, dress.cloth[0]))); }));
  own.extra(b, 0.2, () => b.at([xr + s * (wide[1] / 2 + 0.95), 0, 0.1], 0.2, () => shoes(b, 2, 0.36)));
  own.lived(b, () => { for (let k = 0; k < 6; k++) b.at([xr - s * (0.55 + k * 0.1), k < 2 ? 0.204 : 0.021, -0.3 + k * 0.23 + (k > 1 ? 0.45 : 0)], Math.PI - s * 0.4, () => footprint(b)); }, () => b.at([xr, 0, 0.0], 0, () => drift(b, R * 1.6, 0.35, 1.1)));
  own.extra(b, 0.35, () => b.at([s * (w / 2 - 0.35), 0, -0.35], 0, () => pot(b, 0.25, 0.44, tile(own), alive ? 'agave' : 'none')));
  vine(b, own, [[xr - s * R * 0.72, 0.2, zr + R * 0.82], [xr - s * R * 0.74, 1.4, zr + R * 0.8], [xr - s * R * 0.62, 2.2, zr + R * 0.92], [xr - s * R * 0.4, H - 0.1, zr + R * 1.02]], 0.35, 0.35);
}
const towels = (b: Builder, stripe: number): void => { for (let k = 0; k < 4; k++) b.at([b.between(-0.01, 0.01), k * 0.055, 0], b.between(-0.1, 0.1), () => b.box(0.34, 0.052, 0.26, { color: k % 2 ? stripe : HUE.ivory, kind: 'cloth', bevel: 0.016, ghost: true })); };
/** A trench of warm water between two stones, along x, centred. */
function trench(b: Builder, w: number, d: number, h: number, full: boolean): void {
  const inner = box(w - 0.26, 1, d - 0.24, 0.12).at(0, h * 0.35, 0);
  b.clay(carve(0.04, box(w, h + 0.2, d, 0.1).at(0, -0.2, 0), inner).uneven(0.014, 0.35, Math.floor(b.random() * 99), 2), STONEWORK, { cell: 0.075, error: 0.01, care: 0.5, floor: -0.1, zones: [{ in: inner.grow(0.012), look: full ? STAIN : { ...STAIN, color: 0xb79c78 } }] });
  if (full) b.at([0, h - 0.09, 0], 0, () => b.slabFlat(w - 0.22, d - 0.2, WET));
}

/** Basins one over the other in the open air, round as the lips of a spring, under one great neck. Each year one bathes one step higher. */
function terraces(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, { alive, dress, wood } = own, s = side(b), n = floors + 2, rise = 0.62, go = 3.9 / n, ZW = -4.95, ax0 = w * 0.35, cx = -s * (w / 2 - ax0 - 0.12), front = new Front(b, own);
  const tier = (k: number) => ({ y: 0.55 + k * rise, ax: lerp(ax0, 1.2, (k / (n - 1)) ** 0.9), az: -ZW - 0.15 - k * go }), top = tier(n - 1).y;
  /** A point of the lip of a basin: `a` rad, 0 toward the street, `out` m beyond it. Its way out is `yaw`. */
  const wave = (a: number, k: number) => 1 + 0.045 * Math.cos(a * 4 + k * 1.9) + 0.02 * Math.sin(a * 7 + k);
  const lip = (k: number, a: number, out = 0): { x: number; z: number; yaw: number } => { const { ax, az } = tier(k), q = wave(a, k), yaw = Math.atan2(Math.sin(a) / ax, Math.cos(a) / az); return { x: cx + Math.sin(a) * ax * q + Math.sin(yaw) * out, z: ZW + Math.cos(a) * az * q + Math.cos(yaw) * out, yaw }; };
  const off = (k: number, x: number, z: number): number => { const { ax, az } = tier(k), p = (x - cx) / ax, q = (z - ZW) / az, r = Math.hypot(p, q) || 1e-4, a = Math.atan2(p, q), own2 = r / wave(a, k), slope = Math.hypot(p / ax, q / az) / r; return (own2 - 1) / Math.max(slope, 1 / Math.max(ax, az)); };
  const solid = (k: number): Shape => { const { y, ax, az } = tier(k), r = 0.1; return rule((x, h, z) => { const p = off(k, x, z) - 0.05 * Math.exp(-Math.max(0, h - (k ? y - rise : 0)) / 0.2) + r, q = h - y + r; return Math.max(Math.min(Math.max(p, q), 0) + Math.hypot(Math.max(p, 0), Math.max(q, 0)) - r, ZW - 0.3 - z); }, [cx - ax * 1.1 - 0.2, -0.3, ZW - 0.3, cx + ax * 1.1 + 0.2, y, ZW + az * 1.1 + 0.2], 1.25); };
  const hollow = (k: number): Shape => { const { y, ax, az } = tier(k); return rule((x, h, z) => Math.max(off(k, x, z) + 0.25, k < n - 1 ? 0.02 - off(k + 1, x, z) : -9, y - (k ? 0.44 : 0.3) - h, ZW + 0.1 - z), [cx - ax * 1.1, y - 0.5, ZW, cx + ax * 1.1, y + 0.3, ZW + az * 1.1], 1.25); };
  const tiers = Array.from({ length: n }, (_, k) => k), mouths = tiers.map((k) => (k % 2 ? 1 : -1) * s * [0, 0.42, 0.34, 0.5, 0.4][k]), notch = (k: number): Shape => { const { x, z, yaw } = lip(k, mouths[k], -0.12); return box(0.72, 0.3, 0.62, 0.05).at(x, tier(k).y - 0.13, z, yaw); };
  const holes = tiers.map(hollow), gaps = tiers.slice(1).map(notch), stains = tiers.slice(1).map((k) => { const { x, z, yaw } = lip(k, mouths[k], 0); return box(0.5, rise - 0.02, 0.4, 0.1).uneven(0.13, 0.3, k, 3).at(x, tier(k).y - rise, z, yaw); });
  // Small lamps in the wall under the first water: at night the basins float.
  const niches = [-0.95, -0.55, -0.12, 0.72, 1.05].map((a) => lip(1, a * s, 0)), nooks = niches.map((p) => ellipsoid(0.15, 0.17, 0.2).at(p.x, tier(1).y - 0.24, p.z, p.yaw));
  // Flight at the side: three stones to the first lip.
  const foot = lip(0, -s * 0.95, 0.42), stairs = [0, 1].map((k) => { const p = lip(0, -s * 0.95, 0.22 + 0.34 * k); return box(0.95, 0.38 - k * 0.19, 0.44, 0.07).at(p.x, 0, p.z, p.yaw); });
  b.clay(carve(0.05, fuse(0.05, ...tiers.map(solid), ...stairs), ...holes, ...gaps, ...nooks).uneven(0.014, 0.6, 5, 2), own.wall, { cell: 0.09, error: 0.011, floor: -0.12, zones: [
    ...holes.map((one, k) => ({ in: one.grow(0.015), look: (k && alive ? { color: 0x4f9c9a, kind: 'terracotta', wear: 0.05 } : { color: 0xcaa67a, kind: 'plaster', wear: 0.15 }) as Look })),
    ...nooks.map((one) => ({ in: one.grow(0.02), look: { color: 0x9c4f36, kind: 'plaster', wear: 0.1 } as Look })), ...stains.map((one) => ({ in: one, look: { color: alive ? 0xb9cdb4 : 0xd3bd96, kind: 'plaster', wear: 0.05 } as Look })), { in: rule((x, y, z) => (y - 0.24 - 0.05 * Math.sin(x * 2.3) - 0.03 * Math.sin(x * 7 + z * 3)) * 0.8, [-20, -9, -20, 20, 9, 20], 1.2), look: own.foot }] });
  // --- What it leans on: the tank, and a low wall behind.
  const TH = top + 1.45; front.raise([{ w: w - 0.3, h: 1.5, d: 0.42, at: [0, 0, ZW - 0.75], round: 0.18, batter: 0.08 }, { w: 2.5, h: TH, d: 1.15, at: [cx, 0, ZW - 0.42], round: 0.42, batter: 0.16 }], { soft: 0.05, cell: 0.1, reveal: undefined, chips: 5 });
  for (let k = 0; k < 4; k++) b.at([cx + (k - 1.5) * 0.62, TH - 0.02, ZW - 0.42], b.between(-0.03, 0.03), () => b.box(0.6, 0.15, 1.28, { color: tinted(b, dress.foot, 0.1), kind: 'terracotta', wear: 0.1, bevel: 0.05, soft: true, ghost: true }));
  // --- The water, one hand under each lip.
  for (const k of tiers) {
    const { y } = tier(k); if (!k || !alive) continue;
    b.at([0, y - 0.085, 0], 0, () => b.sheet((u, v) => { const a = (0.5 - u) * Math.PI * 0.985, p = lip(k, a, -0.2), q = k < n - 1 ? lip(k + 1, a, -0.05) : { x: cx + (0.5 - u) * 0.2, z: ZW + 0.05 }; return [lerp(p.x, q.x, v), 0, lerp(p.z, q.z, v)]; }, 22, k < n - 1 ? 1 : 3, 0.015, WET));
    const m = lip(k, mouths[k], 0.02), drop = y - 0.08 - (tier(k - 1).y - (k === 1 ? 0.42 : 0.09));
    b.at([m.x, y - 0.075, m.z], m.yaw, () => { b.at([0, 0, -0.22], 0, () => b.slabFlat(0.6, 0.5, WET)); if (k > 1) spill(b, 0.6, drop, 0.2); else leak(b, [0.1, 0, 0.03], 0.5); });
  }
  for (const p of niches) b.at([p.x - Math.sin(p.yaw) * 0.08, tier(1).y - 0.38, p.z - Math.cos(p.yaw) * 0.08], p.yaw, () => { b.lathe([[0.03, 0], [0.07, 0.035], [0.062, 0.045], [0, 0.03]], 9, { color: HUE.tile, kind: 'terracotta', ghost: true }); if (alive) b.lathe([[0.022, 0.03], [0.03, 0.07], [0, 0.14]], 6, { color: HUE.light, kind: 'lamp', glow: 0.9, ghost: true }); });
  if (alive) b.lamp([cx, 0.75, ZW + tier(1).az + 0.5], 4, 0.9);
  // --- Seats let into the lips. The higher, the more polished.
  tiers.forEach((k) => { const count = Math.round((tier(k).ax * 2.4) / 0.74); for (let i = 0; i < count; i++) { const a = ((i + 0.5) / count - 0.5) * 2.5; if (Math.abs(a - mouths[k]) * tier(k).ax < 0.72 || (k && b.random() > 0.35 + own.design.rich * 0.5) || (!k && (Math.abs(a + s * 0.95) < 0.35 || i % 2))) continue; const p = lip(k, a, -0.1); b.at([p.x, tier(k).y + 0.02, p.z], p.yaw + Math.PI, () => seat(b, own, 0.48, k > 0)); } });
  own.lived(b, () => { const p = lip(n - 2, s * 0.95, -0.06); b.at([p.x, tier(n - 2).y + 0.01, p.z], p.yaw, () => towels(b, dress.cloth[0])); });
  // The lowest has been dry for years: one goes over its cracked mud in boots, and leaves them there.
  own.extra(b, 0.1, () => { const many = own.some(6, 2); for (let k = 0; k < many; k++) { const p = lip(0, lerp(-0.62, 0.5, k / 5) * -s, -0.52); b.at([p.x, tier(0).y - 0.29, p.z], p.yaw + b.between(-0.5, 0.5) + (k === 3 ? 2 : 0), () => boots(b, k % 3, LEATHER[(k * 2) % 5])); } });
  if (!alive) for (const k of tiers) { const p = lip(k, s * 0.3 * (k % 2 ? 1 : -1), -0.6); b.at([p.x, tier(k).y - 0.42, p.z], p.yaw, () => drift(b, tier(k).ax * 1.1, 0.3, 0.55)); }
  // --- The neck: it is seen from the end of the street. It comes up behind the tank and drinks upside down.
  const Y = top + 3.15, zb = ZW - 1.15, ze = ZW + 0.72, xb = cx + s * 0.72, paint = painted(own, HUE.water), line = curve([[xb, 0, zb], [xb, Y - 1.5, zb], [xb - s * 0.02, Y - 0.62, zb + 0.08], [xb - s * 0.32, Y - 0.06, (zb * 2 + ze) / 3], [cx + s * 0.1, Y, (zb + ze * 2) / 3], [cx, Y - 0.42, ze], [cx, Y - 1.0, ze]], 34), R = 0.2;
  b.tube(line, R, 15, paint);
  for (const k of [6, 13, 18, 23, 28]) { const p = line[k], q = line[k + 1], yaw = Math.atan2(q[0] - p[0], q[2] - p[2]), pitch = Math.PI / 2 - Math.asin((q[1] - p[1]) / Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])); b.at(p, yaw, () => b.lathe([[R, -0.075], [R * 1.36, -0.07], [R * 1.4, 0], [R * 1.36, 0.07], [R, 0.075]], 15, k === 18 ? { color: HUE.mended, kind: 'metal' } : { ...paint, ghost: true }), pitch); }
  b.at([cx, Y - 1.0, ze], 0, () => b.lathe([[R, 0.16], [R * 1.5, 0.0], [R * 1.55, -0.06], [R * 1.3, -0.06], [R * 0.9, 0.05]], 15, { ...paint, ghost: true }));
  if (alive) { b.at([cx, Y - 1.0, ze], 0, () => stream(b, Y - 1.0 - top + 0.08, 0.19)); b.lamp([cx - s * 0.6, top + 1.1, ZW + 1.0], 7, 1.3); b.lamp([cx + s * 0.6, tier(1).y + 1.2, ZW + tier(1).az * 0.7], 5, 0.7); }
  b.at([cx + s * 0.72, top + 0.7, ZW + 0.16], 0, () => valve(b, 0.3, 0.16)); lampOn(b, own, [cx - s * 0.85, TH - 0.3, ZW + 0.14], 0.36);
  // One leaf, the roof of the highest basin: whoever bathes there sits in the shade at noon.
  b.at([cx - s * 0.7, TH, ZW - 0.55], -s * 0.55, () => awningLeaf(b, own, s));
  // --- Where one undresses: two cabins on the same side, each with its gangway to its own lip.
  for (const [k, x, z, turn] of [[1, s * (w / 2 - 0.78), -2.35, -0.3], [2, s * (w / 2 - 1.15), -4.7, -0.1]] as const) {
    if (k > n - 1) continue; const y = tier(k).y, yaw = s * turn, goal = lip(k, s * (k === 1 ? 0.98 : 1.22), -0.16), land: P3 = [x - s * 1.0, y, z + 0.35];
    b.apart(() => { b.at([x, y, z], yaw, () => { cabin(b, own, y, k); b.at([-s * 0.92, 0, 0.32], 0, () => { floorboards(b, 0.66, 0.8, wood); beam(b, [0, -y, 0.3], [0, -0.05, 0.3], 0.1, 0.1, wood); }); if (alive) b.lamp([0, 1.5, 0], 3, 0.8); });
      const dx = goal.x - land[0], dz = goal.z - land[2], long = Math.hypot(dx, dz), way = Math.atan2(dx, dz); b.at([land[0], y + 0.01, land[2]], way, () => { for (let i = 0; i < 3; i++) b.at([(i - 1) * 0.21, -0.05, long / 2], b.between(-0.01, 0.01), () => b.box(0.19, 0.05, long + 0.2 + b.between(-0.12, 0.12), { ...wood, color: tinted(b, dress.wood, 0.14), bevel: 0.01 }), b.between(-0.01, 0.01));
        for (const q of [-1, 1]) { for (const t of [0.06, 0.55, 0.98]) b.at([q * 0.34, -0.06, long * t], 0, () => b.box(0.05, 0.72, 0.05, { ...wood, ghost: true, bevel: 0.006 })); b.tube(Array.from({ length: 9 }, (_, i) => { const t = 0.06 + (i / 8) * 0.92; return [q * 0.34, 0.6 - 0.11 * Math.abs(Math.sin(((t - 0.06) / 0.46) * Math.PI)), long * t] as P3; }), 0.016, 5, { color: 0xb08a55, kind: 'straw', ghost: true }); } }); });
  }
  own.extra(b, 0.45, () => own.lived(b, () => { const pole: P3 = [s * (w / 2 - 0.15), 0, ZW - 0.6]; b.at(pole, 0, () => mast(b, 3.5, 0.055, wood)); washing(b, [cx + s * 1.25, TH - 0.12, ZW - 0.5], [pole[0], 3.4, pole[2]], ['cloth', 'sock', 'cloth', 'none', 'cloth', 'sock', 'cloth'], 0.3, [HUE.ivory, dress.cloth[0], 0xe9ddc2, dress.cloth[1], HUE.apricot]); }));
  const post: P3 = [-s * (w / 2 - 0.3), 0, -0.55]; b.at(post, 0, () => { mast(b, 2.8, 0.06, wood); b.at([0, 2.5, 0.02], 0, () => sign(b, own)); }); lampOn(b, own, [post[0], 1.85, post[2] + 0.04], 0.3);
  own.extra(b, 0.35, () => { b.at([s * (w / 2 - 0.45), 0, -0.75], 0, () => pot(b, 0.29, 0.5, tile(own), alive ? 'agave' : 'none')); b.at([s * (w / 2 - 1.05), 0, -0.5], 0, () => urn(b, 0.62, 0x2f8f86, HUE.ivory, alive)); });
  own.extra(b, 0.2, () => b.at([foot.x - s * 0.7, 0, foot.z + 0.45], 0.3, () => shoes(b, 2, 0.36)));
  vine(b, own, [[-s * (w / 2 - 0.35), 0.2, ZW - 0.4], [-s * (w / 2 - 0.4), 1.2, ZW - 0.42], [cx - s * 1.5, 1.7, ZW - 0.4], [cx - s * 1.2, 2.5, ZW + 0.05]], 0.35, 0.45);
}
/** A leaf as wide as a room, bent over the front by its own weight, its stalk rooted at the origin. It leans to the side `-s`. */
function awningLeaf(b: Builder, own: Own, s: 1 | -1): void {
  const { alive } = own, brown = 0x7a5a40, hue = alive ? 0x6ab5a0 : 0x8f9a84, long = 3.0, half = 1.45, line = (v: number): P2 => [-0.5 + v * long, 1.0 + 0.55 * Math.sin(0.35 + v * 2.2) - 0.95 * v * v];
  const at = (u: number, v: number, off = 0): P3 => { const q = u * 2 - 1, wide = half * Math.sin(Math.PI * Math.min(1, 0.1 + 0.9 * v) ** 0.72) ** 0.62 + 0.03, [z, y] = line(v), notch = 0.07 * Math.abs(Math.sin(v * 13)) * Math.abs(q) ** 3; return [-s * 0.35 * v - q * (wide - notch), y - 0.36 * q * q * wide + 0.05 * Math.cos(q * 11) * (1 - Math.abs(q)) + off, z - 0.25 * q * q]; };
  b.sheet((u, v) => at(u, v), 14, 12, 0.026, { color: hue, kind: 'copper', wear: 0.1, ghost: true }, { color: brown, kind: 'copper' }, (u, v) => (u < 0.04 || u > 0.96 || v > 0.96 ? brown : toward(hue, 0x3f7f70, 0.3 * Math.abs(Math.cos((u * 2 - 1) * 11)))));
  b.tube(Array.from({ length: 11 }, (_, k) => at(0.5, k / 10, 0.02)), (t) => 0.06 * (1 - 0.7 * t), 6, { color: brown, kind: 'copper', ghost: true });
  for (const q of [-1, 1]) for (const v of [0.18, 0.38, 0.58]) b.tube(Array.from({ length: 6 }, (_, k) => at(0.5 + q * 0.46 * (k / 5), v + 0.16 * (k / 5), 0.012)), (t) => 0.026 * (1 - 0.6 * t), 4, { color: brown, kind: 'copper', ghost: true });
  // The stalk is a trunk: it comes out of the masonry and forks under the leaf.
  b.tube(curve([[0, -0.3, 0], [0.02 * s, 0.45, -0.12], at(0.5, 0.06, -0.05)], 9), (t) => 0.13 - 0.06 * t, 8, { color: 0x86624a, kind: 'copper', wear: 0.1 });
  for (const q of [-1, 1]) b.tube(curve([[0, 0.3, -0.08], [q * 0.3, 0.8, 0.35], at(0.5 - q * 0.2, 0.42, -0.04)], 8), (t) => 0.05 - 0.02 * t, 6, { color: 0x86624a, kind: 'copper', ghost: true });
}
/** One metre and a bit, for one person at a time. Its floor at the origin, `under` it the void. */
function cabin(b: Builder, own: Own, under: number, k: number): void {
  const { alive, dress, wood } = own, w = 1.15, d = 1.1, h = 1.95, paint: Look = { color: tinted(b, k % 2 ? dress.door : toward(dress.bright, HUE.ivory, 0.12), 0.06), kind: 'wood', wear: (alive ? 0.05 : 0.4) + own.design.wear * 0.2 };
  for (const x of [-1, 1]) for (const z of [-1, 1]) beam(b, [x * (w / 2 + 0.08), -under, z * (d / 2 + 0.06)], [x * (w / 2 - 0.02), h, z * (d / 2 - 0.02)], 0.12, 0.12, wood);
  beam(b, [-w / 2 - 0.05, -under * 0.75, d / 2 + 0.05], [w / 2, -0.12, d / 2 + 0.02], 0.06, 0.09, wood);
  b.at([0, 0, 0.12], 0, () => floorboards(b, w + 0.2, d + 0.45, wood));
  const wall = (x: number, z: number, yaw: number, wide: number) => b.at([x, 0, z], yaw, () => { const n = Math.round(wide / 0.23); for (let i = 0; i < n; i++) b.at([((i + 0.5) / n - 0.5) * wide, 0, 0], 0, () => b.box(wide / n - 0.01, h - 0.02 + b.between(-0.03, 0.03), 0.045, { ...paint, color: tinted(b, i % 2 ? paint.color : toward(HUE.ivory, paint.color, 0.15), 0.06), bevel: 0.006 })); });
  wall(0, -d / 2, Math.PI, w - 0.1); wall(-w / 2, 0, -Math.PI / 2, d - 0.1); wall(w / 2, 0, Math.PI / 2, d - 0.1);
  // Half drawn; when nobody is left, it has come off half of its rings.
  b.tube([[-w / 2, h - 0.18, d / 2], [w / 2, h - 0.17, d / 2]], 0.02, 5, IRON);
  const wide = alive ? (k ? 0.92 : 0.5) : 0.7, slip = alive ? 0 : 0.5; b.sheet((u, v) => [-w / 2 + 0.06 + (1 - u) * wide, h - 0.2 - v * 1.55 - slip * u * u * 0.8, d / 2 + 0.05 * Math.sin(u * 22) * (0.5 + 0.5 * v) + 0.02] as P3, 14, 4, 0.012, { color: dress.cloth[0], kind: 'cloth', ghost: true }, undefined, (u) => (Math.floor(u * 6.99) % 2 ? dress.cloth[1] : k % 2 ? dress.door : dress.cloth[0]));
  b.at([0, h, 0], 0, () => hip(b, w + 0.5, d + 0.5, 0.55, tile(own), { tile: 0.27, step: 0.36 }));
  own.lived(b, () => own.extra(b, 0.3, () => b.at([w / 2 + 0.03, 1.35, 0.1], Math.PI / 2, () => { b.tube([[-0.2, 0, 0.08], [0.2, 0, 0.08]], 0.015, 5, wood); towel(b, 0.32, 0.6, HUE.ivory, dress.cloth[0]); })));
}

/** Three vessels of coiled clay: a low one one sits in, a tall one full of steam, an open one under the neck of the swan. Studded with the bottoms of bottles: at noon it is dark in there, and in colour. */
function bells(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, { alive, dress, wood } = own, s = side(b), f = w / 10, front = new Front(b, own), PITCH = 0.27;
  const low = { x: -s * 2.6 * f, z: -2.75, r: 2.15 * Math.min(1.12, f), h: 2.75 }, tall = { x: s * 0.85 * f, z: -2.95, r: 1.62 * Math.min(1.1, f), h: 3.6 + floors * 0.75 }, tub = { x: s * 3.4 * f, z: -1.95, r: 1.22 * Math.min(1.1, f), h: 1.72 }, list = [low, tall, tub];
  const line = [(t: number) => Math.pow(Math.max(0, 1 - (t * 0.985) ** 2.3), 0.5), (t: number) => { const q = Math.max(0, Math.min(1, (t - 0.12) / 0.76)); return 1 - 0.76 * q * q * (3 - 2 * q) + 0.1 * Math.max(0, t - 0.86) * 5; }, (t: number) => 0.84 + 0.2 * Math.sin(0.25 + t * 2.7)];
  const radius = (k: number, y: number): number => { const { r, h } = list[k]; return r * line[k](Math.max(0, Math.min(1, y / h))) + 0.14 * Math.exp(-Math.max(0, y) / 0.3); };
  // Raised by hand, one coil on the other, without a wheel: the coil goes up as it turns.
  const coil = (a: number, y: number): number => { const c = y / PITCH + a / TAU, q = 2 * (c - Math.floor(c)) - 1; return 0.052 * Math.sqrt(Math.max(0, 1 - q * q)); };
  const bell = (k: number): Shape => { const { x, z, r, h } = list[k]; return rule((px, y, pz) => { const q = Math.hypot(px, pz); return Math.max((q - radius(k, y) - (y < 0.45 ? 0.03 : coil(Math.atan2(px, pz), y))) * (k === 0 && y > h * 0.6 ? 0.5 : 0.72), y - h, -0.3 - y); }, [-r - 0.4, -0.3, -r - 0.4, r + 0.4, h, r + 0.4], 1.35).at(x, 0, z); };
  const face = (k: number, y: number) => list[k].z + radius(k, y), tint = [toward(own.wall.color, HUE.apricot, 0.2), toward(dress.foot, HUE.rose, 0.45), toward(HUE.chalk, own.wall.color, 0.15)];
  const inner = low.r - 0.32, mouth = 1.75 * Math.min(1.1, f);
  front.door({ at: [tall.x, 0, face(1, 0.9) + 0.02], w: 0.92, h: 1.85, deep: 0.5, ajar: alive ? 0.45 : 0.1, frame: false });
  front.raise([{ w: w - 0.5, h: 1.25, d: 0.42, at: [0, 0, -4.6], round: 0.18, batter: 0.08 }], {
    more: [bell(0), bell(1), bell(2), box(1.5 * f, 0.44, 0.6, 0.12).at(s * 2.2 * f, 0, -1.25)],
    cut: [box(mouth, 1.75, 2.2, 0.5).at(low.x, 0.34, low.z + low.r), rule((x, y, z) => Math.max((Math.hypot(x, z) - inner * line[0](Math.min(1, Math.max(0, y / 2.45)))) * 0.7, 0.34 - y), [-inner, 0.3, -inner, inner, 2.45, inner], 1.3).at(low.x, 0, low.z),
      lathe({ box: [0, 0.6, 0.3, 3], d: (x, y) => Math.max(x - 0.26, 0.6 - y) }).at(low.x, 1.8, low.z), lathe({ box: [0, 0.4, tub.r, 3], d: (x, y) => Math.max(x - radius(2, tub.h) + 0.2, 0.75 - y) }).at(tub.x, 0, tub.z), box(0.6, 0.3, 0.7, 0.05).at(tub.x, tub.h - 0.13, tub.z + radius(2, tub.h) - 0.1)],
    soft: 0.06, cell: 0.082, foot: { h: 0.4, look: own.foot, out: 0.03 }, reveal: { color: toward(dress.foot, HUE.apricot, 0.35), wear: 0.12 }, look: coats(own, (x, y, z) => { let best = 0, near = 9; list.forEach((one, k) => { const d = Math.hypot(x - one.x, z - one.z) - radius(k, y); if (d < near) { near = d; best = k; } }); return z < -4.2 && near > 0.12 ? null : tint[best]; }),
  });
  // --- Bottoms of bottles, in the hollow between two coils, up and up. A lamp behind them lights the street in colours.
  const hues = [0x3fa79a, 0xd98a2b, 0x5f9f5a, 0xe0b040, 0x3fa79a, 0xb5402f, 0x4a78b8];
  const studs = (k: number, count: number, from: number, step: number, turn: number): void => { for (let i = 0; i < count; i++) { const a = turn - i * step, row = (Math.ceil(from / PITCH + turn / TAU) + Math.floor(i / 4) - a / TAU + 0.5) * PITCH, q = radius(k, row) + 0.034; if (row > list[k].h - 0.45 || row < 0.7) continue;
    const { x, z } = list[k], at: P3 = [x + Math.sin(a) * q, row, z + Math.cos(a) * q], slope = Math.atan2(radius(k, row - 0.1) - radius(k, row + 0.1), 0.2), front2 = Math.cos(a) * q; if (k === 0 && front2 > 0 && Math.abs(at[0] - x) < mouth / 2 + 0.2 && row < 2.25) continue; if (k === 1 && front2 > 0 && Math.abs(at[0] - x) < 0.75 && row < 2.1) continue;
    if (list.some((o, j) => j !== k && row < o.h && Math.hypot(at[0] - o.x, at[2] - o.z) < radius(j, row))) continue;
    const g = b.between(0.055, 0.085), hue = hues[(i * 3 + k) % 7]; b.at(at, a, () => b.lathe([[g * 1.3, 0.0], [g * 1.22, 0.026], [g, 0.03], [g * 0.72, 0.012], [g * 0.3, 0.02], [0, 0.026]], 8, { color: alive ? toward(hue, 0x1c2a2a, 0.22) : toward(hue, 0x8a7a66, 0.5), kind: alive ? 'lamp' : 'glass', glow: alive ? 0.22 : 0.05, ghost: true }), Math.PI / 2 - slope); } };
  studs(1, own.some(44, 18), 0.8, 0.62, 0.3); studs(0, own.some(30, 12), 1.0, 0.71, 1.9);
  // --- The way up to the vent: pegs left in the clay while it was wet.
  for (let k = 0; k < 11; k++) { const y = 0.75 + k * 0.37, a = s * (0.95 + k * 0.11), q = radius(1, y); if (y > tall.h - 0.3) break; b.tube([[tall.x + Math.sin(a) * (q - 0.1), y, tall.z + Math.cos(a) * (q - 0.1)], [tall.x + Math.sin(a) * (q + 0.27), y + 0.03, tall.z + Math.cos(a) * (q + 0.27)]], 0.036, 6, { ...wood, color: tinted(b, dress.wood, 0.12), ghost: true }); }
  // --- A hat of copper on the tall one, hung from a chain when it is hot; a pot without a bottom on the low one.
  b.at([tall.x, tall.h, tall.z], 0, () => { const q = radius(1, tall.h); b.lathe([[q + 0.06, -0.1], [q + 0.12, 0], [q + 0.06, 0.1], [q - 0.1, 0.08], [q - 0.12, -0.1]], 16, { color: dress.foot, kind: 'terracotta' }); for (const a of [0.5, 2.6, 4.7]) b.tube([[Math.sin(a) * q, -0.05, Math.cos(a) * q], [Math.sin(a) * q, 0.45, Math.cos(a) * q]], 0.03, 5, wood); b.at([0, 0.42, 0], 0.4, () => b.lathe([[0, -0.03], [q + 0.3, -0.06], [q + 0.28, 0.02], [q * 0.6, 0.24], [0.1, 0.42], [0.06, 0.56], [0, 0.62]], 14, { color: tinted(b, 0x6ab5a0, 0.1), kind: 'copper', wear: 0.1 }), alive ? 0.13 : 0.4, 0.06); });
  b.at([low.x, low.h - 0.06, low.z], 0, () => b.lathe([[0.42, -0.06], [0.34, 0.1], [0.27, 0.34], [0.33, 0.42], [0.24, 0.42], [0.2, 0.3], [0.22, 0]], 14, { color: dress.foot, kind: 'terracotta', wear: 0.1 }));
  // --- In the low one: a round basin, the bench around it, a light, whoever wants.
  b.at([low.x, 0.34, low.z], 0, () => { b.lathe([[inner, 0.01], [0, 0.01]], 22, { color: 0xc98f63, kind: 'paving' }); const r = inner * 0.6; b.lathe([[r + 0.2, 0], [r + 0.2, 0.3], [r + 0.13, 0.36], [r + 0.02, 0.36], [r - 0.03, 0.3], [r - 0.03, 0.05]], 22, STONEWORK); b.lathe([[r, 0.06], [0, 0.06]], 18, STAIN); if (alive) { b.at([0, 0.27, 0], 0, () => pool(b, 0, r, 0, TAU, WET)); b.lamp([0, 1.25, 0.2], 5, 1.9); } else b.at([0, 0.05, 0], 0, () => drift(b, r * 1.6, 0.25, r)); for (let k = 0; k < 7; k++) { const a = Math.PI * (0.45 + k / 6 * 1.1); b.at([Math.sin(a) * (r + 0.42), 0.36, Math.cos(a) * (r + 0.42)], a + Math.PI, () => { b.at([0, -0.36, -0.03], 0, () => b.box(0.42, 0.32, 0.3, { color: tinted(b, 0xc99b6c, 0.08), kind: 'stone', bevel: 0.03, ghost: true })); seat(b, own, 0.44, k !== 2); }); } });
  b.at([low.x, 0, low.z + low.r + 0.12], 0, () => { for (const q of [-1, 0, 1]) b.at([q * mouth * 0.36, 0, 0.05 + 0.03 * Math.abs(q)], -q * 0.12, () => b.box(mouth * 0.35, 0.19, 0.46, { ...STONEWORK, color: tinted(b, HUE.pale, 0.09), bevel: 0.035, soft: true })); });
  // --- The open one, full to the brim: what it cannot hold falls in the trench of the street.
  const q2 = radius(2, tub.h); b.at([tub.x, tub.h, tub.z], 0, () => { b.lathe([[q2 - 0.24, -0.12], [q2 - 0.22, 0.04], [q2 - 0.05, 0.09], [q2 + 0.13, 0.05], [q2 + 0.14, -0.08], [q2 + 0.02, -0.14]], 22, { color: dress.foot, kind: 'terracotta', wear: 0.1 }, TAU); if (alive) { b.at([0, -0.05, 0], 0, () => pool(b, 0, q2 - 0.16, 0, TAU, WET)); b.at([0, 0.075, q2 + 0.1], 0, () => { b.at([0, 0.0, -0.18], 0, () => b.slabFlat(0.5, 0.4, WET)); spill(b, 0.5, tub.h + 0.05 - 0.28, 0.26); }); } });
  for (let k = 0, m = 26; k < m; k++) { const a = (k / m) * TAU, y = tub.h - 0.42, q = radius(2, y) + 0.03; if (Math.abs(Math.sin(a)) * q < 0.3 && Math.cos(a) > 0) continue; b.at([tub.x + Math.sin(a) * q, y, tub.z + Math.cos(a) * q], a, () => b.box((q * TAU) / m - 0.03, 0.2, 0.035, { color: tinted(b, k % 2 ? 0x3f8f9f : HUE.ivory, 0.1), kind: 'terracotta', bevel: 0.008, ghost: true })); }
  b.at([tub.x, 0, tub.z + tub.r + 0.42], 0, () => { trench(b, 2.1 * f, 0.66, 0.36, alive); for (const q of [-0.72, 0.72]) b.at([q * f, 0.41, -0.2], 0, () => seat(b, own, 0.44)); });
  // --- One neck over them all, for the three.
  const Y = tall.h + 1.25, zb = tub.z - 1.75, xb = s * 2.35 * f, paint = painted(own, HUE.water), path = curve([[xb, 0, zb], [xb, Y - 1.4, zb], [xb + s * 0.03, Y - 0.55, zb + 0.05], [xb + s * 0.32, Y - 0.05, zb + 0.5], [tub.x - s * 0.2, Y - 0.06, tub.z - 0.5], [tub.x, Y - 0.6, tub.z], [tub.x, Y - 1.25, tub.z]], 32), R = 0.17;
  b.tube(path, R, 14, paint); for (const k of [6, 12, 17, 21, 26]) { const p = path[k], q = path[k + 1], yaw = Math.atan2(q[0] - p[0], q[2] - p[2]), pitch = Math.PI / 2 - Math.asin((q[1] - p[1]) / Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])); b.at(p, yaw, () => b.lathe([[R, -0.065], [R * 1.4, -0.06], [R * 1.4, 0.06], [R, 0.065]], 14, k === 12 ? { color: HUE.mended, kind: 'metal' } : { ...paint, ghost: true }), pitch); }
  b.at([tub.x, Y - 1.25, tub.z], 0, () => b.lathe([[R, 0.14], [R * 1.5, 0], [R * 1.52, -0.05], [R * 0.95, 0.04]], 14, { ...paint, ghost: true })); if (alive) b.at([tub.x, Y - 1.25, tub.z], 0, () => stream(b, Y - 1.25 - tub.h + 0.05, 0.15)); b.at([xb, 1.7, zb + R], 0, () => valve(b, 0.26, 0.2));
  if (alive) b.lamp([tall.x, 1.4, tall.z + tall.r - 0.7], 4, 1);
  // --- The bench: many could sit. One did.
  b.at([s * 2.2 * f, 0.45, -1.2], 0.1, () => own.lived(b, () => towels(b, dress.cloth[0])));
  own.extra(b, 0.1, () => b.at([tall.x + s * 1.1 * f, 0, tall.z + tall.r + 0.35], -s * 0.2, () => shelf(b, own))); own.extra(b, 0.15, () => b.at([low.x + s * mouth * 0.75, 0, low.z + low.r + 0.3], 0, () => shoes(b, 1, 0.4)));
  const xs = tall.x - s * (tall.r * 0.72); b.at([xs, 2.35, tall.z + radius(1, 2.35) * 0.72], -s * 0.35, () => sign(b, own)); lampOn(b, own, [tall.x + s * 0.72, 2.2, tall.z + radius(1, 2.2) * 0.86], 0.34);
  own.extra(b, 0.3, () => own.lived(b, () => { const pole: P3 = [-s * (w / 2 - 0.2), 0, -4.3]; b.at(pole, 0, () => mast(b, 3.7, 0.055, wood)); washing(b, [pole[0], 3.55, pole[2]], [tall.x - s * radius(1, 3.7), 3.75, tall.z - 0.1], ['cloth', 'cloth', 'sock', 'cloth', 'none', 'cloth', 'sock', 'cloth'], 0.18, [HUE.ivory, dress.cloth[0], 0xe9ddc2, dress.door, HUE.ivory]); }));
  if (!alive) { b.at([low.x, 0, low.z + low.r + 0.3], 0, () => drift(b, low.r * 1.5, 0.45, 0.9)); b.at([tub.x, 1.0, tub.z], 0, () => drift(b, tub.r * 1.2, 0.35, 0.7)); }
  own.extra(b, 0.35, () => b.at([-s * (w / 2 - 0.3), 0, -0.9], 0, () => pot(b, 0.27, 0.47, tile(own), alive ? 'agave' : 'none')));
  const xv = (low.x + tall.x) / 2 - s * 0.1; vine(b, own, [[xv, 0.2, -1.6], [xv + s * 0.05, 1.2, -1.75], [xv - s * 0.05, 2.0, -2.1], [low.x + s * low.r * 0.3, low.h - 0.1, low.z + 0.5]], 0.35, 0.45);
}
/** Three boards on the ground, boots on them. */
function shelf(b: Builder, own: Own): void { for (let j = 0; j < 2; j++) { b.at([0, 0.08 + j * 0.36, -j * 0.12], 0, () => { b.box(1.15, 0.04, 0.32, { ...own.wood, bevel: 0.008 }); b.at([0, 0.04, 0.0], 0, () => shoes(b, own.some(3, 1), 0.36)); }); } for (const q of [-1, 1]) beam(b, [q * 0.52, 0, 0.12], [q * 0.52, 0.5, -0.2], 0.05, 0.06, own.wood); }

/** One comes here to put one's roots in warm water, all in the same one. */
export const TYPE: Typology = {
  name: 'Bain de racines', floors: [1, 3], width: [8, 12], deep: 7, matters: ['adobe', 'lime', 'stone', 'brick'], dresses: ['petals', 'pistil', 'gardens', 'cliff', 'under'],
  plans: ['La rotonde', 'Les gradins d’eau', 'Les trois cloches'],
  draw(b, own) { [rotunda, terraces, bells][own.plan](b, own); },
};
