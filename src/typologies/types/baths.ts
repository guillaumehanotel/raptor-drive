import { tinted } from '../../architecture/clay/masonry';
import { archway, box, carve, cylinder, ellipsoid, lathe, rule, type Shape } from '../../architecture/clay/sdf';
import { curve, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { bracket, HUE, lantern, plaque, pot, towel, valve } from '../../quarter/fittings';
import { roofing } from '../../quarter/parts-b';
import { trickle } from '../../quarter/parts-C';
import { drift } from '../../quarter/parts-d';
import { boots, copperLeaf, fall, footprint, parasol, pool, stool, washing } from '../../quarter/parts-e';
import { archRing, beam, floorboards, hip, IRON, lerp, mast, painted, pipe, side, TAU, coats, toward, urn, WET } from '../civic';
import type { Own, Typology } from '../design';
import { Front, vine } from '../front';

const STONEWORK: Look = { color: HUE.pale, kind: 'stone', wear: 0.15 }, STAIN: Look = { color: 0x6f9f97, kind: 'stone', wear: 0.1 }, LEATHER = [0x6a4128, 0x3f4a66, 0x7c3a2c, 0x5a5236, 0x8a6238] as const;
/** Five roots in a ring: feet. No letter says what one does here. */
const FEET = [-0.8, -0.4, 0, 0.4, 0.8].map((a) => ({ box: [-0.6, -0.5, 0.6, 0.6] as [number, number, number, number], d: (x: number, y: number) => { const px = x, py = y - 0.34, ex = Math.sin(a) * 0.62, ey = -Math.cos(a) * 0.62, t = Math.max(0, Math.min(1, (px * ex + py * ey) / (ex * ex + ey * ey))); return Math.hypot(px - ex * t, py - ey * t) - 0.075 * (1.15 - 0.7 * t); } }));
const sign = (b: Builder, own: Own): void => bracket(b, 1.0, () => plaque(b, 0.72, 0.72, own.alive ? 0x2b3a63 : 0x667085, FEET));
const tile = (own: Own): number => (own.dress.roof === HUE.copper || own.dress.roof === 0x5a9c86 ? HUE.tile : own.dress.roof);
const lampOn = (b: Builder, own: Own, at: P3, out = 0.36, yaw = 0): void => b.at(at, yaw, () => { beam(b, [0, 0.03, -0.1], [0, 0.05, out + 0.05], 0.055, 0.065, IRON); b.at([0, 0, out], 0, () => lantern(b, 0.12, 0.95, own.alive ? 1 : 0, 5)); });
/** A seat with a hole for the roots, its top at y = 0. Everybody has polished it, or nobody. */
const seat = (b: Builder, color: number, r = 0.27): void => b.lathe([[r * 0.36, -0.08], [r * 0.95, -0.09], [r, -0.05], [r * 0.95, -0.012], [r * 0.7, 0], [r * 0.45, -0.012], [r * 0.36, -0.03], [r * 0.36, -0.08]], 14, { color: tinted(b, color, 0.07), kind: 'metal', wear: 0.05 });
/** One leaves one's boots at the door. Some have not come back for theirs. */
function shoes(b: Builder, n: number, step: number): void { for (let k = 0; k < n; k++) b.at([(k - (n - 1) / 2) * step, 0, b.between(-0.04, 0.04)], b.between(-0.3, 0.3), () => boots(b, k % 3, LEATHER[k % 5])); }

/** A round hall wide open, water falling through the eye of its copper dome. */
function rotunda(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, { alive, dress, wood } = own, s = side(b), R = Math.min(3.1, w * 0.29), H = 2.25 + floors * 0.4, xr = -s * (w / 2 - R - 0.35), zr = -R - 0.55, front = new Front(b, own), ring: Shape = lathe({ box: [R - 0.6, -0.3, R + 0.5, H], d: (x, y) => { const out = R + 0.16 * Math.exp(-Math.max(0, y) / 0.5) + 0.04; return Math.max(x - out, R - 0.42 - x, y - H, -0.3 - y); } }), rise = R * 0.6;
  const arches = [-0.98, 0, 0.98], wide = [R * 0.5, R * 0.72, R * 0.5], kw = w - R * 2 - 0.55, xk = s * (w / 2 - kw / 2);
  arches.forEach((a, k) => front.hole({ flat: archway(wide[k], k === 1 ? H - 0.55 : H - 0.85), at: [xr + Math.sin(a) * (R + 0.08), k === 1 ? 0.12 : 0.34, zr + Math.cos(a) * (R + 0.08)], yaw: a, deep: 0.85, flare: 0.04 }));
  for (const a of [2.5, -2.4, 3.6]) front.hole({ flat: archway(0.36, 0.8), at: [xr + Math.sin(a) * (R + 0.08), 1.1, zr + Math.cos(a) * (R + 0.08)], yaw: a, deep: 0.85, flare: 0.05 });
  // The cloakroom: as many holes as there are pairs of feet.
  const kh = 2.0, zk = -0.95; if (kw > 1.7) front.hole({ flat: archway(kw - 0.95, 1.15, 0, 0, 0.12), at: [xk, 0.62, zk], deep: 0.45 });
  front.raise([{ w: kw, h: kh + 0.55, d: 2.1, at: [xk, 0, zk - 1.05], round: 0.32, batter: 0.14 }], { more: [ring.at(xr, 0, zr), ...arches.filter((_, k) => k !== 1).map((a) => box(wide[0] + 0.5, 0.36, 0.62, 0.1).at(xr + Math.sin(a) * (R + 0.2), 0, zr + Math.cos(a) * (R + 0.2), a))], reveal: { color: dress.foot, wear: 0.15 }, cell: 0.095, soft: 0.12 });
  b.at([xr, 0, zr], 0, () => {
    const zone = R - 0.4;
    b.at([0, 0.1, 0], 0, () => b.lathe([[zone + 0.1, 0], [0, 0]], 30, { color: 0xc98f63, kind: 'paving' }));
    // The steps of the bench turn their back to the wall; one place is worn, always the same.
    for (const [r0, r1, y0, y1] of [[zone * 0.78, zone + 0.05, 0.1, 0.52]]) b.lathe([[r0, y0], [r0 - 0.02, y1 - 0.05], [r0 + 0.03, y1], [r1, y1 + 0.01]].map(([x, y]) => [x, y] as P2), 28, { color: 0xd0a878, kind: 'plaster', wear: 0.2 }, TAU);
    for (let k = 0, n = 11; k < n; k++) { const a = Math.PI * 0.5 + ((k + 0.5) / n) * Math.PI; b.at([Math.sin(a) * zone * 0.87, 0.6, Math.cos(a) * zone * 0.87], a, () => seat(b, k === 4 ? 0xe8c86a : dress.bright)); }
    // The pool, and what falls in it.
    const rp = zone * 0.46; b.lathe([[rp + 0.22, 0.05], [rp + 0.24, 0.4], [rp + 0.18, 0.46], [rp + 0.04, 0.45], [rp, 0.38], [rp, 0.12]], 24, STONEWORK); b.at([0, 0.13, 0], 0, () => b.lathe([[rp, 0], [0, 0]], 20, STAIN));
    if (alive) { b.at([0, 0.36, 0], 0, () => pool(b, 0, rp + 0.02)); b.at([0, H + rise * 0.72 + 0.1, 0], 0, () => fall(b, H + rise * 0.72 - 0.28, 0.11, 7)); } else b.at([0.2, 0.12, 0.1], 0.6, () => drift(b, rp * 1.5, 0.28, 0.9));
    if (alive) { b.lamp([0, 1.9, -zone * 0.4], 7, 1.5); b.lamp([-s * zone * 0.5, 1.6, zone * 0.3], 5, 0.8); }
    for (const a of [2.0, 3.14, 4.3]) b.at([Math.sin(a) * (zone - 0.02), 1.85, Math.cos(a) * (zone - 0.02)], a + Math.PI, () => { b.tube([[-0.42, 0, 0.09], [0.42, 0.01, 0.09]], 0.018, 5, wood); own.lived(b, () => { for (const x of [-0.2, 0.18]) b.at([x, 0, 0.09], 0, () => towel(b, 0.3, 0.6, b.pick([HUE.ivory, 0xe9ddc2, dress.cloth[0]]), dress.cloth[0])); }); });
    // --- The dome: ribs of wood, leaves of copper laid over one another. One is propped open for the steam.
    const bow = (q: number) => rise * Math.sqrt(Math.max(0, 1 - ((q - 0.3) / (R + 0.25)) ** 2)), at = (a: number, v: number, up = 0): P3 => { const q = lerp(R + 0.42, 0.42, v); return [Math.sin(a) * q, H + 0.12 + bow(q) - bow(R) + up * (1 - v), Math.cos(a) * q]; };
    const n = 11; for (let k = 0; k < n; k++) { const a0 = (k / n) * TAU, open = alive ? (k === 1 ? 0.34 : 0) : k === 9 ? 0.5 : 0; if (!alive && k === 2) continue; b.sheet((u, v) => { const p = at(a0 + (u * 1.14 - 0.07) * (TAU / n), v, open + 0.03 * (k % 2) + 0.03 * Math.sin(u * Math.PI)); return p; }, 4, 7, 0.024, { color: tinted(b, k === 6 ? HUE.oxide : HUE.copper, 0.1), kind: 'copper', wear: 0.2 }, { color: 0x7a5a40, kind: 'wood' }); if (open && alive) beam(b, at(a0 + 0.28, 0.02), at(a0 + 0.28, 0.02, open + 0.05), 0.05, 0.05, wood); }
    for (let k = 0; k < n; k++) b.tube(Array.from({ length: 7 }, (_, i) => at((k / n) * TAU, i / 6, -0.07)), 0.05, 5, wood);
    b.at([0, H + 0.1 + bow(0.42) - bow(R), 0], 0, () => b.lathe([[0.4, -0.12], [0.5, -0.08], [0.52, 0.06], [0.44, 0.1], [0.38, 0.04]], 18, { color: HUE.oxide, kind: 'copper' }));
    b.at([0, H - 0.07, 0], 0, () => b.lathe([[R - 0.36, 0], [R + 0.1, 0], [R + 0.1, 0.07], [R - 0.36, 0.1]], 28, wood));
  });
  arches.forEach((a, k) => archRing(b, [xr, 0, zr], () => R + 0.06, a, wide[k], k === 1 ? 0.12 + H - 0.55 : 0.34 + H - 0.85, { ...STONEWORK, color: k === 1 ? HUE.pale : own.foot.color }, 0.24, k === 1 ? 13 : 9));
  // --- The swan: it comes from the canal, rises over the roof and drinks upside down.
  const eye = H + 0.1 + rise * 0.72, top = eye + 1.25, xs = xr + s * (R + 0.42), zs = zr - 0.2, neck: P3[] = [[xs, 0, zs], [xs, H + 0.2, zs], [xs - s * 0.25, top - 0.35, zs], [xr + s * R * 0.62, top + 0.2, zr - 0.1], [xr + s * 0.3, top - 0.05, zr], [xr, eye + 0.5, zr], [xr, eye + 0.02, zr]];
  const line = curve(neck, 34), paint = painted(own, HUE.water); b.tube(line, 0.15, 14, paint);
  for (const k of [3, 9, 15, 21, 27]) { const p = line[k], q = line[k + 1], yaw = Math.atan2(q[0] - p[0], q[2] - p[2]), pitch = Math.PI / 2 - Math.asin((q[1] - p[1]) / Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])); b.at(p, yaw, () => b.lathe([[0.15, -0.06], [0.215, -0.055], [0.215, 0.055], [0.15, 0.06]], 14, k === 15 ? { color: HUE.mended, kind: 'metal' } : { ...paint, ghost: true }), pitch); }
  b.at([xs, 1.45, zs + 0.15], 0, () => valve(b, 0.3, 0.3));
  // --- Along the street: warm water, seats on it, for those who do not come in.
  arches.forEach((a, k) => { if (k === 1) return; const x = xr + Math.sin(a) * (R + 0.62), z = zr + Math.cos(a) * (R + 0.62); b.at([x, 0, z], a, () => { trench(b, wide[k] + 0.7, 0.6, 0.38, alive); for (const q of [-0.36, 0.36]) b.at([q * (wide[k] / 1.5), 0.5, -0.05], 0, () => { seat(b, dress.bright, 0.25); beam(b, [-0.02, -0.05, -0.34], [-0.02, -0.05, 0.3], 0.07, 0.07, wood); }); }); });
  // --- Boots.
  if (kw > 1.7) b.at([xk, 0.62, zk - 0.42], 0, () => { const sw = kw - 0.98; for (let j = 0; j < 3; j++) { b.at([0, j * 0.38 - 0.02, 0.2], 0, () => b.box(sw, 0.035, 0.42, { ...wood, bevel: 0.006 })); b.at([0, j * 0.38 + 0.015, 0.22], 0, () => { const n = Math.floor(sw / 0.34); for (let k = 0; k < n; k++) if (b.random() < (alive ? 0.35 + 0.6 * own.design.rich : 0.35)) b.at([(k - (n - 1) / 2) * 0.33, 0, 0], b.between(-0.2, 0.2), () => boots(b, j === 0 ? 0 : k % 2, LEATHER[(k * 2 + j) % 5])); }); } });
  if (kw > 1.5) b.at([xk, kh + 0.52, zk - 0.05], 0, () => roofing(b, kw + 0.05, { run: 0.95, drop: 0.42, color: tile(own), rafters: 0.8, board: 0 }));
  b.at([xk - s * (kw / 2 - 0.1), 2.35, zk + 0.05], 0, () => sign(b, own)); lampOn(b, own, [xr + s * 0.62 * R * 0.95, 2.1, zr + R * 0.86], 0.34, s * 0.5);
  own.extra(b, 0.3, () => b.at([xk, 0, zk + 0.4], 0, () => { b.at([s * kw * 0.3, 0, 0.1], 0, () => stool(b, 0.38)); own.lived(b, () => b.at([s * kw * 0.3, 0.39, 0.1], 0.2, () => towels(b, dress.cloth[0]))); }));
  own.extra(b, 0.2, () => b.at([xr + 0.3, 0, 0.25], 0.2, () => shoes(b, 3, 0.36)));
  own.lived(b, () => { for (let k = 0; k < 6; k++) b.at([xr - 0.3 + k * 0.17 * s, 0.021, 0.05 + k * 0.23], Math.PI + s * 0.5, () => footprint(b)); }, () => b.at([xr, 0, -0.2], 0, () => drift(b, R * 1.6, 0.35, 1.1)));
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

/** Basins one over the other in the open air. Each year one bathes one step higher. */
function terraces(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, { alive, dress, wood } = own, s = side(b), n = floors + 2, go = 1.05, up = 0.62, front = new Front(b, own), shapes: Shape[] = [], cuts: Shape[] = [], tier = (k: number) => ({ y: 0.5 + k * up, z: -k * go, wide: w * (0.62 - 0.065 * k), x: (k % 2 ? 1 : -1) * s * w * 0.03 });
  const deepest = -(n * go) - 1.0, topY = tier(n - 1).y;
  for (let k = 0; k < n; k++) { const { y, z, wide, x } = tier(k), back = deepest - z; shapes.push(box(wide, y, -back, 0.42).at(x, 0, z + back / 2)); cuts.push(box(wide - 0.5, 0.9, go - 0.3 + (k === n - 1 ? 0.5 : 0), 0.3).at(x, y - 0.36, z - go / 2 - 0.02 - (k === n - 1 ? 0.25 : 0)), box(0.5, 0.2, 0.7, 0.08).at(x - s * wide * 0.12 * (k % 2 ? -1 : 1), y - 0.12, z)); }
  // The wall it leans on, and the tank behind it.
  front.raise([{ w: w - 0.4, h: 1.15 + n * 0.22, d: 0.5, at: [0, 0, deepest - 0.15], round: 0.2, batter: 0.1 }, { w: w * 0.34, h: topY + 1.35, d: 1.15, at: [s * w * 0.06, 0, deepest - 0.35], round: 0.4, batter: 0.14 }], { more: shapes, cut: cuts, soft: 0.05, cell: 0.1, reveal: undefined, foot: { h: 0.3, look: own.foot, out: 0.04 }, look: coats(own, (x, y, z) => { for (let k = 0; k < n; k++) { const t = tier(k); if (z < t.z - 0.1 && z > t.z - go + 0.02 && y < t.y - 0.05 && y > t.y - 0.5 && Math.abs(x - t.x) < t.wide / 2 - 0.2) return k === 0 || !alive ? 0xb79c78 : 0x7fb0a6; } return null; }) });
  for (let k = 0; k < n; k++) {
    const { y, z, wide, x } = tier(k), full = alive && k > 0, last = k === n - 1;
    if (full) { b.at([x, y - 0.11, z - go / 2 - 0.02 - (last ? 0.25 : 0)], 0, () => b.slabFlat(wide - 0.42, go - 0.24 + (last ? 0.5 : 0), WET)); if (k > 1) { const xf = x - s * wide * 0.12 * (k % 2 ? -1 : 1); b.at([xf, y - 0.06, z + 0.03], 0, () => { for (const q of [-0.14, 0.0, 0.13]) b.at([q, 0, 0], 0, () => fall(b, up - 0.04, 0.055, 3, 0.12)); }); } }
    // Seats along the lip: polished high up, dull below.
    const m = Math.floor((wide - 0.9) / 0.62); for (let i = 0; i < m; i++) { const xi = x + ((i + 0.5) / m - 0.5) * (wide - 0.7); if (Math.abs(xi - (x - s * wide * 0.12 * (k % 2 ? -1 : 1))) < 0.42 || b.random() > 0.4 + own.design.rich * 0.5) continue; b.at([xi, y + 0.055, z - 0.08], 0, () => seat(b, full ? dress.bright : toward(dress.bright, 0xb09a80, 0.6), 0.24)); }
  }
  // The lowest one has been dry for years: one goes over its cracked mud in boots, and leaves them there.
  b.at([tier(0).x, tier(0).y - 0.35, -go / 2], 0, () => { b.at([0, -0.02, 0], 0, () => b.slabFlat(tier(0).wide - 0.44, go - 0.26, { color: 0xb28a62, kind: 'paving', wear: 0.2 })); own.extra(b, 0.1, () => b.at([-s * 0.2, 0, 0.02], 0, () => shoes(b, own.some(6, 1), 0.42))); });
  if (!alive) for (let k = 0; k < n; k++) b.at([tier(k).x + s * 0.3 * (k % 2), tier(k).y - 0.36, tier(k).z - go / 2 - 0.3], 0, () => drift(b, tier(k).wide * 0.7, 0.24, 0.5));
  // --- The neck of the swan over the highest.
  const xt = s * w * 0.06, zt = deepest + 0.25, yt = topY + 1.35;
  b.tube(curve([[xt, yt - 0.2, zt - 0.4], [xt, yt + 0.55, zt - 0.4], [xt, yt + 1.0, zt - 0.1], [xt, yt + 0.85, zt + 0.4], [xt, yt + 0.25, zt + 0.55]], 22), 0.17, 14, painted(own, HUE.water)); for (const y of [0.1, 0.45]) b.at([xt, yt + y, zt - 0.4], 0, () => b.lathe([[0.17, -0.06], [0.24, -0.055], [0.24, 0.055], [0.17, 0.06]], 14, painted(own, y > 0.3 ? HUE.mended : HUE.water)));
  if (alive) b.at([xt, yt + 0.2, zt + 0.55], 0, () => fall(b, yt + 0.2 - topY + 0.1, 0.13, 7)); if (alive) b.lamp([xt - s * 0.5, topY + 1.2, zt + 0.9], 6, 1.2);
  lampOn(b, own, [xt - s * w * 0.12, yt - 0.35, deepest + 0.24], 0.34); b.at([xt + s * 0.05, yt - 0.55, deepest + 0.24], 0, () => valve(b, 0.28, 0.2));
  for (const [q, long, a] of [[-0.55, 1.9, -0.75], [0.6, 1.7, 0.7]] as const) b.at([xt + q * w * 0.28, yt - 0.35, deepest - 0.3], a, () => copperLeaf(b, long, 1.35, { lift: 0.55, droop: alive ? 0.35 : 0.8, cup: 0.2, color: alive ? HUE.copper : 0x8fa08a, under: alive ? 0x4f9683 : 0x7d7a62 }));
  // --- Where one undresses: cabins on stilts, a cloth for a door, each at the height of its basin.
  const spots: [number, number, number][] = floors > 1 ? [[-s, 1.15, -1.5], [s, 1.9, -2.7], [-s, 2.6, -3.6]] : [[-s, 1.1, -1.4], [s, 1.7, -2.4]];
  spots.forEach(([q, y, z], k) => b.apart(() => { const x = q * (w / 2 - 0.68 - (k === 2 ? 0.12 : 0)); b.at([x, y, z], b.between(-0.05, 0.05) - q * 0.12, () => { cabin(b, own, y, k); if (k === 0 && alive) b.lamp([0, 1.5, 0], 3, 0.8); }); }));
  // Steps on the side, from one lip to the next.
  for (let k = 0; k < n * 2 - 1; k++) { const t = tier(Math.floor(k / 2)), x = t.x + s * (t.wide / 2 + 0.24); b.at([x, 0, -k * go * 0.5 + 0.05], b.between(-0.04, 0.04), () => b.box(0.66, 0.24 + k * up * 0.5, go * 0.5 + 0.06, { ...STONEWORK, color: tinted(b, HUE.pale, 0.08), bevel: 0.035, soft: true })); }
  own.lived(b, () => { own.extra(b, 0.3, () => b.at([tier(1).x - s * tier(1).wide * 0.4, tier(1).y, tier(1).z - go * 0.45], 0, () => parasol(b, 0.95, dress.cloth[0], dress.cloth[1], 1.35, 0.1))); own.extra(b, 0.45, () => washing(b, [-s * (w / 2 - 0.7), 3.0, -1.0], [s * (w / 2 - 0.7), 3.9, -2.2], ['cloth', 'cloth', 'sock', 'cloth', 'none', 'cloth', 'sock'], 0.4)); });
  b.at([-s * (w * 0.31 + 0.2), 0, 0.1], 0, () => { mast(b, 2.7, 0.06, wood); b.at([0, 2.45, 0.02], 0, () => sign(b, own)); }); lampOn(b, own, [-s * (w * 0.31 + 0.2), 1.9, 0.12], 0.3);
  own.extra(b, 0.35, () => { b.at([s * (w / 2 - 0.4), 0, -0.6], 0, () => pot(b, 0.27, 0.46, tile(own), alive ? 'agave' : 'none')); b.at([s * (w / 2 - 0.9), 0, -0.2], 0, () => urn(b, 0.6, 0x2f8f86, HUE.ivory, alive)); });
  vine(b, own, [[s * (w / 2 - 0.35), 0.2, deepest + 0.2], [s * (w / 2 - 0.4), 1.3, deepest + 0.25], [s * w * 0.3, 1.9, deepest + 0.3], [s * w * 0.22, 2.4, deepest + 0.35]], 0.35, 0.4);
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

/** Three bells of clay full of steam, studded with the bottoms of bottles: at noon it is dark in there, and in colour. */
function bells(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, { alive, dress, wood } = own, s = side(b), k0 = w / 10, tall = 0.82 + floors * 0.16, front = new Front(b, own);
  const list = [{ x: -s * 0.4 * k0, z: -2.35, r: 2.0 * Math.min(1.1, k0), h: 4.3 * tall }, { x: s * 2.75 * k0, z: -2.0, r: 1.5 * Math.min(1.1, k0), h: 3.0 * tall }, { x: -s * 3.1 * k0, z: -1.75, r: 1.28 * Math.min(1.1, k0), h: 2.35 * tall }];
  // Raised by hand without a scaffold: ridges in the clay, one row between those of the last, were the ladder. Open at the top.
  const radius = (r: number, h: number, y: number): number => { const t = Math.max(0, Math.min(1, y / h)); return r * Math.pow(1 - (t * 0.955) ** 2, 0.56) + 0.16 * Math.exp(-Math.max(0, y) / 0.35); };
  const ridge = (a: number, y: number, r: number, h: number): number => { const n = Math.round(r * 5), row = Math.floor((y - 0.5) / 0.62), t = (y - 0.5) / 0.62 - row; if (row < 0 || y > h - 0.35) return 0; const c = Math.cos(a * n + (row % 2) * Math.PI), up = Math.sin(Math.min(1, t * 1.05) * Math.PI); return Math.max(0, c - 0.2) * Math.max(0, up) ** 0.4 * 0.13; };
  const bell = (k: number): Shape => { const { x, z, r, h } = list[k]; return rule((px, y, pz) => { const q = Math.hypot(px, pz), a = Math.atan2(px, pz); return Math.max((q - radius(r, h, y) - ridge(a, y, r, h)) * 0.72, y - h, -0.3 - y); }, [-r - 0.4, -0.3, -r - 0.4, r + 0.4, h, r + 0.4], 1.25).at(x, 0, z); };
  const [big, mid, low] = list, tint = [own.wall.color, toward(dress.foot, HUE.apricot, 0.55), toward(HUE.chalk, own.wall.color, 0.25)];
  front.door({ at: [big.x + s * 0.55, 0, big.z + Math.sqrt(big.r ** 2 - 0.3) + 0.02], yaw: s * 0.26, w: 0.95, h: 1.85, deep: 0.55, ajar: alive ? 0.5 : 0.1, frame: false });
  front.hole({ flat: archway(0.95, 1.15), at: [mid.x, 0.45, mid.z + mid.r + 0.02], deep: 0.75, flare: 0.05 });
  // Round windows by the dozen: each its hole, each its glass.
  const eyes: { at: P3; yaw: number; pitch: number; r: number; hue: number }[] = [], hues = [0x3fa79a, 0xd98a2b, 0xd98a2b, 0x3fa79a, 0xb5402f];
  list.forEach(({ x, z, r, h }, k) => { for (let row = 0; row < [2, 1, 1][k]; row++) { const y = Math.floor((h * (k ? 0.62 : 0.6) - 0.5) / 0.62 + row) * 0.62 + 0.5, m = Math.round(r * (row ? 3 : 4)), q = radius(r, h, y), slope = Math.atan2(radius(r, h, y - 0.1) - radius(r, h, y + 0.1), 0.2); for (let i = 0; i < m; i++) { const a = ((i + (row % 2) * 0.5) / m) * TAU + k; eyes.push({ at: [x + Math.sin(a) * q, y, z + Math.cos(a) * q], yaw: a, pitch: -slope, r: 0.115 + 0.025 * ((i + row) % 2), hue: hues[(i * 2 + row + k) % 5] }); } } });
  const inside = (e: P3) => list.some(({ x, z, r, h }) => e[1] < h && Math.hypot(e[0] - x, e[2] - z) < radius(r, h, e[1]) - 0.12), shown = eyes.filter((e) => !inside(e.at));
  front.raise([{ w: w - 0.5, h: 1.05, d: 0.5, at: [0, 0, -3.2], round: 0.2, batter: 0.08 }], {
    more: [bell(0), bell(1), bell(2), ...list.map(({ x, z, h, r }) => lathe({ box: [0, -0.2, 1.2, 0.2], d: (q, y) => Math.hypot(q - radius(r, h, h) - 0.02, y) - 0.12 }).at(x, h - 0.06, z)), box(1.75 * k0, 0.46, 0.62, 0.12).at(low.x, 0, low.z + low.r + 0.12)],
    cut: [...shown.map((e) => cylinder(e.r, 0.3, 0.02).at(...e.at, e.yaw, Math.PI / 2 + e.pitch, 0).grow(0.012)), ...list.map(({ x, z, h, r }) => cylinder(radius(r, h, h) - 0.12, 0.9).at(x, h - 0.6, z)), ellipsoid(0.24, 0.05, 0.22).at(low.x + s * 0.32, 0.47, low.z + low.r + 0.16), ellipsoid(mid.r - 0.42, 1.25, mid.r - 0.42).at(mid.x, 0.55, mid.z)],
    soft: 0.14, cell: 0.105, look: coats(own, (x, y, z) => { let best = 0, near = 9; list.forEach((one, k) => { const d = Math.hypot(x - one.x, z - one.z) - radius(one.r, one.h, y); if (d < near) { near = d; best = k; } }); return z < -2.9 && y < 1.1 && near > 0.1 ? null : y < 0.42 + 0.04 * Math.sin(x * 5) ? null : tint[best]; }),
  });
  for (const e of shown) b.at(e.at, e.yaw, () => b.at([0, 0, 0], 0, () => { b.lathe([[e.r * 1.18, -0.01], [e.r * 1.2, 0.035], [e.r * 0.98, 0.045], [e.r * 0.94, 0.0]], 12, { color: HUE.oxide, kind: 'copper', ghost: true }); b.lathe([[e.r, 0.0], [e.r * 0.6, 0.03], [e.r * 0.25, 0.02], [0, 0.0]], 12, { color: e.hue, kind: alive ? 'lamp' : 'glass', glow: alive ? 0.25 : 0, wear: alive ? 0 : 0.3 }); }, Math.PI / 2 + e.pitch));
  // --- Chimneys and hats, the breath over them.
  list.forEach(({ x, z, h, r }, k) => { const q = radius(r, h, h); b.at([x, h, z], 0, () => { for (const a of [0.5, 2.6, 4.7]) b.tube([[Math.sin(a) * q, -0.05, Math.cos(a) * q], [Math.sin(a) * q * 0.95, 0.42, Math.cos(a) * q * 0.95]], 0.03, 5, own.wood); b.at([0, 0.38, 0], k * 2, () => b.lathe([[0, -0.03], [q + 0.24, -0.05], [q + 0.22, 0.02], [q * 0.6, 0.2], [0.1, 0.36], [0.06, 0.5], [0, 0.56]], 14, { color: tinted(b, HUE.copper, 0.1), kind: 'copper', wear: 0.2 }), alive || k ? 0.05 : 0.3, 0.05); }); });
  if (alive) { b.lamp([big.x + s * 0.55, 1.4, big.z + big.r - 0.7], 4, 1); b.lamp([mid.x, 1.3, mid.z + 0.2], 4, 1.3); }
  // --- The niche of the middle one: a basin, two seats, whoever wants.
  b.at([mid.x, 0.42, mid.z], 0, () => { b.lathe([[mid.r - 0.42, 0.01], [0, 0.01]], 20, STAIN); if (alive) b.at([0, 0.06, 0], 0, () => pool(b, 0, mid.r - 0.44)); });
  b.at([mid.x, 0, mid.z + mid.r + 0.32], 0, () => { trench(b, 1.9 * k0, 0.62, 0.36, alive); for (const q of [-0.4, 0.4]) b.at([q * k0, 0.5, -0.04], 0, () => { seat(b, dress.bright, 0.25); beam(b, [0, -0.05, -0.33], [0, -0.05, 0.29], 0.07, 0.07, wood); }); });
  if (alive) trickle(b, [mid.x, 0.46, mid.z + mid.r + 0.04], 0.2, 0.05);
  // --- A pipe goes from one to the next, and has been moved each time one was added.
  const yp = 1.55; pipe(b, [[low.x - s * 0.1, 0.1, low.z + low.r + 0.22 - 0.02], [low.x - s * 0.1, yp, low.z + low.r + 0.2], [low.x - s * 0.1, yp, low.z + low.r * 0.55]], 0.085, painted(own, HUE.water)); b.at([low.x - s * 0.1, 1.05, low.z + low.r + 0.28], 0, () => valve(b, 0.22, 0.14));
  pipe(b, [[big.x + s * big.r * 0.5, big.h * 0.66, big.z], [big.x + s * big.r * 1.15, big.h * 0.66, big.z], [mid.x, big.h * 0.66, mid.z], [mid.x, mid.h * 0.8, mid.z]].slice(0, 4) as P3[], 0.11, painted(own, HUE.water), { mended: 1 });
  // --- The bench: many could sit. One did.
  b.at([low.x - s * 0.35, 0.47, low.z + low.r + 0.18], 0.1, () => own.lived(b, () => towels(b, dress.cloth[0]))); own.extra(b, 0.15, () => b.at([low.x + s * 0.3, 0, low.z + low.r + 0.72], 0, () => shoes(b, 1, 0.4)));
  own.extra(b, 0.1, () => b.at([big.x - s * 0.62, 0, big.z + big.r + 0.25], -s * 0.2, () => { shelf(b, own); }));
  b.at([big.x + s * 1.25, 2.2, big.z + big.r * 0.86], s * 0.3, () => sign(b, own)); lampOn(b, own, [big.x - s * 0.12, 2.05, big.z + big.r * 0.93], 0.34);
  // --- Towels dry over the roofs, in the warm air.
  own.extra(b, 0.3, () => { const pole: P3 = [-s * (w / 2 - 0.3), 0, -2.9]; b.at(pole, 0, () => mast(b, 3.3, 0.055, wood)); own.lived(b, () => washing(b, [pole[0], 3.2, pole[2]], [big.x - s * radius(big.r, big.h, big.h), big.h - 0.05, big.z], ['cloth', 'cloth', 'sock', 'cloth', 'cloth', 'none'], 0.35, [HUE.ivory, dress.cloth[0], 0xe9ddc2, dress.cloth[0], HUE.ivory])); });
  if (!alive) { b.at([big.x, 0, big.z + big.r + 0.1], 0, () => drift(b, big.r * 1.6, 0.4, 0.8)); }
  own.extra(b, 0.35, () => b.at([s * (w / 2 - 0.3), 0, -0.8], 0, () => pot(b, 0.26, 0.45, tile(own), alive ? 'agave' : 'none')));
  vine(b, own, [[(big.x + mid.x) / 2, 0.2, -1.1], [(big.x + mid.x) / 2 + s * 0.05, 1.2, -1.15], [(big.x + mid.x) / 2 - s * 0.1, 2.0, -1.4], [big.x + s * big.r * 0.62, big.h * 0.62, big.z + big.r * 0.45]], 0.35, 0.45);
}
/** Three boards on the ground, boots on them. */
function shelf(b: Builder, own: Own): void { for (let j = 0; j < 2; j++) { b.at([0, 0.08 + j * 0.36, -j * 0.12], 0, () => { b.box(1.15, 0.04, 0.32, { ...own.wood, bevel: 0.008 }); b.at([0, 0.04, 0.0], 0, () => shoes(b, own.some(3, 1), 0.36)); }); } for (const q of [-1, 1]) beam(b, [q * 0.52, 0, 0.12], [q * 0.52, 0.5, -0.2], 0.05, 0.06, own.wood); }

/** One comes here to put one's roots in warm water, all in the same one. */
export const TYPE: Typology = {
  name: 'Bain de racines', floors: [1, 3], width: [8, 12], deep: 7, matters: ['adobe', 'lime', 'stone', 'brick'], dresses: ['petals', 'pistil', 'gardens', 'cliff', 'under'],
  plans: ['La rotonde', 'Les gradins d’eau', 'Les trois cloches'],
  draw(b, own) { [rotunda, terraces, bells][own.plan](b, own); },
};
