import { tinted, vigas } from '../../architecture/clay/masonry';
import { archway, box, cylinder, rule, type Shape } from '../../architecture/clay/sdf';
import { rectangle, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { bracket, foliage, HUE, jug, lantern, plaque, pot, valve } from '../../quarter/fittings';
import { archStones, envelope, rope, trickle } from '../../quarter/parts-C';
import { cushion, hat } from '../../quarter/parts-b';
import { chair, drift, suitcase } from '../../quarter/parts-d';
import { boots, copperLeaf, patched, stool } from '../../quarter/parts-e';
import { bag, beam, BRASS, coats, counter, floorboards, guard, hip, IRON, ladder, leak, lerp, mast, painted, perron, pigeonholes, pipe, side, toward, trough, urn, WET } from '../civic';
import type { Own, Typology } from '../design';
import { Front, vine } from '../front';

const STONEWORK: Look = { color: HUE.pale, kind: 'stone', wear: 0.15 }, STRAW: Look = { color: 0xc7ad7d, kind: 'straw', ghost: true }, CLOTHS = [0xa83a2c, 0x2f55a4, 0xd9a441, 0x2f8f86, 0xefd9ae, 0x7a3f5c] as const;
const tile = (own: Own): number => (own.dress.roof === HUE.copper || own.dress.roof === 0x5a9c86 ? HUE.tile : own.dress.roof);
/** A drop over three rings: what is decided here is who has water. */
const DROP = [{ box: [-0.4, -0.3, 0.4, 0.62] as [number, number, number, number], d: (x: number, y: number) => { const t = Math.max(0, Math.min(1, (y - 0.02) / 0.55)); return Math.max(Math.hypot(x, Math.min(0, y - 0.02)) - 0.24 * (1 - t) ** 0.7 * (0.75 + 0.25 * Math.cos(t * 2)), y - 0.57); } }, { box: [-0.5, -0.5, 0.5, -0.2] as [number, number, number, number], d: (x: number, y: number) => Math.max(Math.abs(Math.hypot(x / 1.3, (y + 0.1) * 2.6) - 0.42) - 0.09, y + 0.2) }];
const sign = (b: Builder, own: Own, w = 0.72): void => bracket(b, 1.0, () => plaque(b, w, 0.78, own.alive ? 0x2b3a63 : 0x6f7180, DROP));
const lamp = (b: Builder, own: Own, at: P3, yaw = 0, out = 0.42): void => b.at(at, yaw, () => { b.tube([[0, 0, -0.08], [0, 0.05, out]], 0.024, 6, IRON); b.at([0, 0.05, out], 0, () => lantern(b, 0.12, 0.95, own.alive ? 1 : 0, 6)); });
/** A bell of the town, hung at the origin; its rope as long as an arm needs. */
function bell(b: Builder, r: number, cord = 0): void {
  b.tube([[0, 0.12, 0], [0, -0.05, 0]], 0.02, 5, IRON);
  b.lathe([[r * 0.8, -r * 1.75], [r, -r * 1.8], [r * 0.98, -r * 1.62], [r * 0.74, -r * 1.1], [r * 0.6, -r * 0.5], [r * 0.4, -r * 0.14], [0, -r * 0.05]], 18, BRASS); b.lathe([[0, -r * 1.15], [r * 0.92, -r * 1.74]], 14, { ...BRASS, color: 0x5a4226 });
  b.tube([[0, -r, 0], [0.01, -r * 1.95, 0]], 0.018, 5, IRON); b.at([0.01, -r * 2.05, 0], 0, () => b.lathe([[0, -0.05], [0.05, 0], [0, 0.05]], 8, IRON));
  if (cord) b.tube([[0.01, -r * 2.05, 0], [0.03, -r * 2 - cord * 0.5, 0.02], [0, -r * 2 - cord, 0.04]], 0.013, 5, STRAW);
}

/** The hour is a level: a tube of glass, twelve rings, a red float. Its foot at y = 0. `level` 0..1. */
function waterClock(b: Builder, r: number, tall: number, level: number, alive: boolean, arm: number): void {
  b.lathe([[r + 0.24, 0], [r + 0.26, 0.1], [r + 0.12, 0.2], [r + 0.04, 0.32], [r + 0.08, 0.44], [r + 0.02, 0.5], [0, 0.5]], 22, BRASS);
  const y0 = 0.5, each = tall / 12;
  b.at([0, y0, 0], Math.PI / 2, () => b.lathe([[r, tall], [r, 0]], 24, { color: 0xd3ebe0, kind: 'glass', wear: -0.2, ghost: true }, Math.PI));
  for (const s of [-1, 1]) b.tube([[s * r, y0, 0.01], [s * r, y0 + tall, 0.01]], 0.013, 6, { color: 0xe3f0e8, kind: 'glass', wear: -0.3, ghost: true });
  if (alive) b.at([0, y0, 0], 0, () => { b.lathe([[r - 0.02, 0], [r - 0.02, level * tall]], 24, { color: 0x3fb8bd, kind: 'glass', wear: 0.05, ghost: true }); b.at([0, level * tall, 0], 0, () => b.lathe([[r - 0.02, 0], [0, 0.01]], 18, { color: 0x8fe0dc, kind: 'glass', ghost: true })); });
  else for (const k of [0, 1, 2]) b.at([0, y0 + level * tall * (0.55 + k * 0.2), 0], Math.PI / 2, () => b.lathe([[r - 0.006, 0.05], [r - 0.006, 0]], 20, { color: 0xb89c6a, kind: 'glass', wear: 0.4, ghost: true }, Math.PI));
  for (let k = 1; k <= 12; k++) { const great = k % 3 === 0, own = great ? 0.05 : 0.026; b.at([0, y0 + k * each, 0], 0, () => { b.lathe([[r + 0.004, -own], [r + own * 1.1, 0], [r + 0.004, own]], 22, { ...BRASS, ghost: true }); if (great) for (const s of [-1, 1]) b.tube([[s * (r + 0.02), 0, -0.03], [s * arm, 0, -0.32]], 0.024, 6, { ...BRASS, ghost: true }); else b.tube([[r, 0, 0], [r + 0.14, 0, 0.02]], 0.014, 5, { ...BRASS, ghost: true }); }); }
  b.at([0, y0 + tall, 0], 0, () => b.lathe([[r - 0.04, 0], [r + 0.09, 0.03], [r + 0.09, 0.13], [r - 0.06, 0.22], [0.14, 0.36], [0.14, 0.5], [0, 0.5]], 22, BRASS));
  b.at([0, y0 + (alive ? level * tall : 0.3), 0], 0, () => { b.lathe([[0, -0.24], [r * 0.5, -0.2], [r * 0.9, -0.06], [r * 0.95, 0.02], [r * 0.85, 0.11], [r * 0.45, 0.22], [0.03, 0.26], [0.02, 0.4], [0, 0.41]], 20, { color: 0xc23a2a, kind: 'metal', wear: 0.05, ghost: true }); b.lathe([[r * 0.96, -0.03], [r * 0.985, 0.01], [r * 0.93, 0.05]], 18, { color: HUE.ivory, kind: 'metal', ghost: true }); }, 0, alive ? 0 : 0.16);
}
/** One queues by proxy: each has left something of his in his place. Along +x from the origin, every 0.62 m. */
function proxies(b: Builder, own: Own, n: number): void {
  const list = [() => urn(b, 0.52, HUE.water, HUE.ivory, false), () => { stool(b, 0.4, 0.17); b.at([0, 0.41, 0], 0.4, () => hat(b, 0.2, 0xd9b36a, CLOTHS[0])); }, () => boots(b, 1, 0x7a4a2c), () => suitcase(b, 0.46, 0.34), () => bag(b, 0.5, 0xc7ae80, 0xc27a3e), () => { stool(b, 0.42, 0.17); b.at([0, 0.43, 0], 0.2, () => cushion(b, 0.3, 0.24, 0.09, CLOTHS[3])); }];
  for (let k = 0; k < n; k++) b.at([k * 0.64, 0, b.between(-0.07, 0.07)], b.between(-0.4, 0.4), () => { if (own.alive || k % 3 !== 1) list[(k + own.design.seed) % 6](); });
}

/** The hour of the town stands in its tower, a column of water; two wings that are not of the same age hold it. */
function clockHouse(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, { alive, dress, wood } = own, s = side(b), tw = 2.6, xt = s * w * 0.1, th = 5.0 + floors * 0.62, zt = -0.75, big = w / 2 + s * xt * 1 - tw / 2, small = w - big - tw, h1 = 2.7 + (floors - 1) * 1.05, h2 = 2.75, front = new Front(b, own);
  const zw = -1.35, xb = xt - s * (tw / 2 + big / 2), xs = xt + s * (tw / 2 + small / 2), base = 0.48, tall = th - base - 2.15, nh = th - base - 0.95;
  // The niche of the clock, then what each wing needs: a tall room of the council, a counter.
  front.hole({ flat: archway(1.7, nh), at: [xt, base, zt], deep: 1.0, flare: 0.07, frame: [0.17, 0.08] });
  front.door({ at: [xb + s * big * 0.24, base, zw], w: 0.98, h: 2.05, deep: 0.36, frame: true, ajar: 0 });
  front.window({ at: [xb - s * big * 0.2, base + 0.75, zw], w: 1.05, h: 1.25, top: 'arch', deep: 0.32, frame: true, leaves: true });
  if (floors > 1) for (const [t, ww] of [[-0.27, 0.62], [0.0, 0.62], [0.27, 0.62]] as const) front.window({ at: [xb + s * big * t, h1 - 0.98, zw], w: ww, h: floors > 2 ? 0.72 : 0.6, top: 'arch', deep: 0.26, sill: t !== 0, pot: 0.4 });
  // Behind: the way in of those who work there.
  const back = zw - 4.2; front.door({ at: [xb + s * big * 0.2, 0.02, back], yaw: Math.PI, w: 0.84, h: 1.92, deep: 0.3 }); front.window({ at: [xb - s * big * 0.22, 1.15, back], yaw: Math.PI, w: 0.7, h: 0.9, deep: 0.28, pot: 2 }); front.window({ at: [xs, 1.5, zw - 3.5], yaw: Math.PI, w: 0.6, h: 0.7, deep: 0.28, pot: 2 }); front.window({ at: [xt, h1 + 0.9, zt - 2.7], yaw: Math.PI, w: 0.6, top: 'round', deep: 0.28, pot: 2 });
  const wide = Math.min(1.7, small - 0.95); front.hole({ flat: archway(wide, 1.35, 0, 0, 0.35), at: [xs, 1.15, zw - 0.1], deep: 0.95, flare: 0.05, frame: [0.12, 0.06] });
  front.raise([{ w: tw, h: th, d: 2.7, at: [xt, 0, zt - 1.35], round: 0.3, batter: 0.16, worn: 0 }, { w: big + 0.5, h: h1, d: 4.2, at: [xb + s * 0.25, 0, zw - 2.1], round: 0.26, batter: 0.12, worn: 0 }, { w: small + 0.5, h: h2 + 0.5, d: 3.4, at: [xs - s * 0.25, 0, zw - 1.8], round: 0.36, batter: 0.16, parapet: [0.42, 0.34], worn: 0.6 }], { cell: 0.108,
    // Three coats: the town never had enough paint of one colour.
    look: coats(own, (x, y, z) => { const u = s * (x - xt); if (y < 0.44) return null; if (z > zt - 0.95 && z < zt - 0.12 && Math.abs(x - xt) < 0.82) return toward(HUE.water, dress.walls[0], 0.45); return u < -tw / 2 - 0.02 ? toward(dress.foot, dress.walls[0], 0.45) : u > tw / 2 + 0.02 ? toward(dress.walls[1] ?? dress.walls[0], HUE.ivory, 0.25) : null; }) });
  b.at([xt, base, zt], 0, () => archStones(b, 1.7, nh, 0.85, { tall: 0.28, deep: 0.2, out: 0.1, each: 0.36, look: { ...STONEWORK, color: tinted(b, HUE.pale, 0.05) } }));
  // --- The clock. It says how much is left to share.
  b.at([xt, base + 0.02, zt - 0.42], 0, () => waterClock(b, 0.36, tall, 0.58, alive, 0.84));
  const paint = painted(own, HUE.water), xp = xt + s * (tw / 2 + 0.05); pipe(b, [[xp - s * 0.0, 0.15, zt - 0.5], [xp, th + 0.42, zt - 0.5], [xt, th + 0.42, zt - 0.5], [xt, base + tall + 0.9, zt - 0.42]], 0.1, paint, { mended: 1 }); b.at([xp + s * 0.02, 1.55, zt - 0.4], 0, () => valve(b, 0.22, 0.14));
  b.at([xt - s * 0.62, base, zt + 0.12], 0, () => own.lived(b, () => { ladder(b, [0, 0, 0.32], [0, tall * 0.62, -0.02], 0.36, wood); b.at([s * 0.02, tall * 0.4, 0.17], 0.2, () => { b.tube([[0, 0.12, 0], [0, 0, 0.02]], 0.01, 4, STRAW); b.at([0, -0.14, 0.03], 0, () => b.box(0.26, 0.2, 0.1, { color: 0x8a5a38, kind: 'cloth', bevel: 0.03, soft: true, ghost: true })); }); }));
  // Somebody lights it every evening.
  b.at([xt + s * 0.62, base + tall * 0.42 + 1.0, zt - 0.3], 0, () => { b.tube([[s * 0.2, 0.05, -0.1], [0, 0.05, 0.05]], 0.02, 5, IRON); b.at([0, 0.05, 0.05], 0, () => lantern(b, 0.08, 0.8, alive ? 1 : 0, 5)); }); if (alive) b.lamp([xt, base + tall + 0.1, zt + 0.25], 4, 0.9);
  if (!alive) leak(b, [xt + 0.1, base + 0.5, zt - 0.02], 0.4);
  // --- Above: four posts, a cap, a bell that says it for those who do not see it.
  b.at([xt, th, zt - 1.3], 0, () => {
    b.box(tw + 0.22, 0.14, 2.7, { ...STONEWORK, bevel: 0.05, soft: true }); for (const x of [-1, 1]) for (const z of [-1, 1]) beam(b, [x * 0.98, 0.05, z * 0.95], [x * 0.92, 1.42, z * 0.9], 0.19, 0.19, wood); for (const z of [-1, 1]) beam(b, [-1.15, 1.5, z * 0.9], [1.15, 1.5, z * 0.9], 0.16, 0.17, wood); beam(b, [0, 1.52, -1.0], [0, 1.52, 1.0], 0.15, 0.16, wood);
    b.at([0, 1.36, 0.1], 0, () => bell(b, 0.36, 0.5)); b.at([0, 1.55, 0], 0, () => hip(b, tw + 0.5, 2.7, 1.25, alive ? HUE.copper : 0x8fa08a, { tile: 0.36, step: 0.42, hollow: 0.55, moss: 0 })); b.at([0, 2.7, 0], 0, () => { mast(b, 0.75, 0.045, BRASS); b.at([0.03, 0.72, 0], s * 1.1, () => copperLeaf(b, 0.85, 0.4, { lift: 0.12, droop: 0.12 }), 0, 0.08); });
  });
  // --- The wing of the council: its roof, its gutter.
  b.at([xb, h1 - 0.06, zw - 2.1], 0, () => hip(b, big + 0.75, 5.05, 1.35 + floors * 0.08, tile(own), { tile: 0.39, step: 0.56, moss: alive ? 0.12 : 0.03 })); lamp(b, own, [xb + s * big * 0.24 - s * 0.85, 2.55, zw], 0);
  // --- The counter: a slip for each family, a stone hollow at one place.
  b.at([xs, 1.15, zw - 0.1], 0, () => { b.at([0, 0, -0.02], 0, () => counter(b, wide + 0.2, 0.5, STONEWORK, 0.6)); b.at([0, 0.12, -0.86], 0, () => pigeonholes(b, wide - 0.12, 0.8, alive ? own.design.rich : 0.1, 0.17)); own.lived(b, () => { b.at([-wide * 0.2, 0.09, 0.05], 0.3, () => jug(b, 0.2, 0x56697f)); b.lamp([0, 0.9, 0.1], 3, 0.8); }); });
  own.extra(b, 0.2, () => b.at([xs, 3.02, zw + 0.02], 0, () => { const c = alive ? [dress.cloth[0], dress.cloth[1]] : [0xcbb592, 0xd9c7a4]; for (const x of [-1, 1]) beam(b, [x * (wide / 2 + 0.2), -0.1, 0], [x * (wide / 2 + 0.2), -0.38, 0.95], 0.05, 0.05, wood); b.sheet((u, v) => [(u - 0.5) * (wide + 0.55), -0.02 - 0.32 * v - 0.05 * Math.sin(v * Math.PI), 1.0 * v] as P3, 16, 5, 0.02, { color: c[0], kind: 'cloth', wear: 0.15, ghost: true }, undefined, (u) => c[Math.floor(u * 7.99) % 2]); }));
  // --- The terrace of the small wing: the archive of rain, one jar a year.
  for (let k = 0, n = own.some(Math.floor(small / 0.5), 2); k < n; k++) b.at([xs + (k - (n - 1) / 2) * 0.48, h2 + 0.46, zw - 0.32], k, () => urn(b, b.between(0.34, 0.5) * (1 - 0.06 * k), k % 2 ? HUE.water : HUE.chevron, HUE.ivory, false));
  // --- The steps, and the queue on them.
  const pw = tw + big * 0.62, xc = xt - s * (pw / 2 - tw / 2 - 0.1); b.at([xc, 0, zt - 0.55], 0, () => b.box(pw, base, 1.5, { ...STONEWORK, bevel: 0.05, soft: true })); b.at([xc, 0, zt + 0.2], 0, () => perron(b, pw, 3, STONEWORK));
  b.at([xc - s * (pw / 2 - 0.45), base, zt - 0.2], s > 0 ? 0 : Math.PI, () => { if (s < 0) b.at([0, 0, 0], 0, () => proxies(b, own, own.some(4, 1))); else proxies(b, own, own.some(4, 1)); });
  b.at([xs, 0, -0.55], 0, () => { own.extra(b, 0.3, () => b.at([-s * small * 0.2, 0, 0], s > 0 ? 0 : 0, () => proxies(b, own, own.some(3, 1)))); });
  b.at([xt + s * (tw / 2 + 0.02), h2 + 2.35, zt - 0.2], s * Math.PI / 2, () => sign(b, own));
  vine(b, own, [[xb - s * (big / 2 - 0.2), 0, zw + 0.16], [xb - s * (big / 2 - 0.25), 1.7, zw + 0.1], [xb - s * big * 0.42, h1 - 0.55, zw + 0.06], [xb - s * big * 0.1, h1 - 0.32, zw + 0.05]], 0.3, 0.4);
  own.extra(b, 0.45, () => b.at([xs + s * (small / 2 - 0.3), 0, -0.75], 0, () => pot(b, 0.26, 0.44, tile(own), alive ? 'agave' : 'none')));
  if (!alive) { b.at([xb + s * big * 0.24, base, zw + 0.35], 0, () => drift(b, 1.5, 0.3, 0.7)); b.at([xs, 0, -0.9], 0, () => drift(b, small, 0.3, 0.9)); }
}

/** Below, the shade belongs to everybody; above, the council sits on its balcony, in front of the whole street. */
function arcade(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, { alive, dress, wood } = own, s = side(b), H1 = 2.85, H = H1 + 2.35 + (floors - 2) * 0.55, d = 4.4, z0 = -0.95, front = new Front(b, own), W = w - 0.5;
  // Arches of four widths: they were built one good year at a time.
  const share = w > 11 ? [0.24, 0.17, 0.3, 0.2] : [0.3, 0.22, 0.36], total = share.reduce((a, c) => a + c, 0), pier = (W * (1 - total * 0.98)) / (share.length + 1), arches: [number, number][] = []; let x = -W / 2 + pier;
  for (const q of share) { const aw = q * 0.98 * W; arches.push([s * (x + aw / 2), aw]); x += aw + pier; }
  arches.forEach(([ax, aw]) => front.hole({ flat: archway(aw, 2.35, 0, 0, Math.min(aw / 2, 0.8)), at: [ax, 0.12, z0], deep: 0.75, flare: 0.05 }));
  // The upper floor stops before the last arch: over that one, a terrace.
  const U = W * 0.75, bal = U - 2.35, e0 = s * (W / 2 - U), xb = e0 + s * (bal / 2 + 0.2), n = w > 11 ? 3 : 2, xg = s * (W / 2 - 1.05), xt = -s * (U / 2), tw = W - U;
  front.window({ at: [xb - bal * 0.33, H1 + 0.03, z0], w: 0.74, h: 1.8, top: 'arch', deep: 0.3, leaves: bal > 4.6, sill: false }); front.window({ at: [xb + bal * 0.33, H1 + 0.03, z0], w: 0.74, h: 1.8, top: 'arch', deep: 0.3, leaves: bal > 4.6, sill: false });
  front.hole({ flat: archway(1.5, 1.95, 0, 0, 0.5), at: [xb, H1 + 0.03, z0], deep: 0.7, flare: 0.05, frame: [0.14, 0.06] });
  if (w > 9.5) front.window({ at: [xg, H1 + 0.95, z0], w: 0.6, top: 'round', deep: 0.28, frame: true });
  const gw = 1.9, gh = 2.35, zg = z0 - 0.42; front.hole({ flat: archway(0.56, 0.86), at: [xg - 0.42, H + 0.42, zg + 0.25], deep: 0.8 }); front.hole({ flat: archway(0.46, 0.72), at: [xg + 0.44, H + 0.42, zg + 0.25], deep: 0.8 }); front.hole({ flat: archway(0.4, 0.52), at: [xg, H + 1.5, zg + 0.25], deep: 0.8 });
  const inner = z0 - 2.45; front.door({ at: [arches[1][0], 0.2, inner], w: 0.95, h: 1.98, deep: 0.3 });
  front.door({ at: [e0 + s * U * 0.62, 0.02, z0 - d], yaw: Math.PI, w: 0.86, h: 1.92, deep: 0.3 }); for (const [q, y, ww] of [[0.2, 1.1, 0.8], [0.35, H1 + 0.7, 0.7], [0.72, H1 + 0.7, 0.7]] as const) front.window({ at: [e0 + s * U * q, y, z0 - d], yaw: Math.PI, w: ww, h: 0.95, deep: 0.28, pot: 2 });
  front.raise([{ w: W, h: H1 + 0.5, d, at: [0, 0, z0 - d / 2], round: 0.26, batter: 0.1, parapet: [0.4, 0.32], worn: 0.6 }, { w: U, h: H + 0.36, d: d - 0.02, at: [s * (W / 2 - U / 2), 0, z0 - d / 2], round: 0.26, batter: 0.1, parapet: [0.36, 0.34], worn: 0.5 }, { w: gw, h: gh * 0.62, d: 0.5, at: [xg, H + 0.1, zg], round: 0.16, batter: 0.03, worn: 0 }, { w: gw * 0.52, h: gh, d: 0.5, at: [xg, H + 0.1, zg], round: 0.2, batter: 0.04, worn: 0 }], {
    cut: [box(W - 0.9, 2.49, 1.95, 0.12).at(0, 0.12, z0 - 1.48)], cell: 0.113, foot: { h: 0.42, look: own.foot, out: 0.05 },
    look: coats(own, (_x, y, z) => (z < z0 - 0.45 && z > inner - 0.3 && y < 2.7 ? toward(dress.foot, HUE.ivory, 0.25) : y > H1 - 0.1 ? null : y > 0.44 ? toward(dress.walls[0], HUE.ivory, 0.4) : null)) });
  arches.forEach(([ax, aw], k) => b.at([ax, 0.16, z0], 0, () => archStones(b, aw, 2.35, Math.min(aw / 2, 0.8), { tall: 0.24, deep: 0.2, out: 0.07, each: 0.36, look: k === 1 ? { ...STONEWORK, color: own.foot.color } : STONEWORK })));
  b.at([0, 0.0, z0 - 0.9], 0, () => b.box(W - 0.7, 0.2, 2.75, { ...STONEWORK, bevel: 0.04, soft: true })); b.at([0, 0, z0 + 0.38], 0, () => perron(b, W * 0.94, 1, STONEWORK, { rise: 0.16 }));
  // --- The long balcony, on beams that go through the wall.
  const deep = 0.98, zb = z0 + deep; for (let k = 0, m = Math.round(bal / 0.85); k <= m; k++) beam(b, [xb + (k / m - 0.5) * (bal - 0.2), H1 - 0.12, z0 - 0.2], [xb + (k / m - 0.5) * (bal - 0.2), H1 - 0.13, zb + 0.06], 0.14, 0.17, wood);
  b.at([xb, H1, z0 + deep / 2 - 0.02], 0, () => floorboards(b, bal, deep + 0.06, wood, 0.26)); for (let k = 1; k < arches.length; k++) { const [a0, w0] = arches[k - 1], [a1, w1] = arches[k], px = (a0 + s * w0 / 2 + a1 - s * w1 / 2) / 2; if (Math.abs(px - xb) < bal / 2 - 0.05) beam(b, [px, H1 - 1.05, z0 - 0.04], [px, H1 - 0.2, zb - 0.1], 0.13, 0.14, wood); }
  guard(b, [[xb - bal / 2 + 0.06, H1, z0 + 0.05], [xb - bal / 2 + 0.06, H1, zb - 0.04], [xb + bal / 2 - 0.06, H1, zb - 0.04], [xb + bal / 2 - 0.06, H1, z0 + 0.05]], 0.72, { ...wood, color: dress.door }, 0.8);
  // The council in session: a seat for each quarter, and the one of the water, which has a jar on it and votes first.
  const seats = own.some(n * 2 - 1, 3), mid = Math.floor(seats / 2); for (let k = 0; k < seats; k++) { const cx = xb + ((k + 0.5) / seats - 0.5) * (bal - 0.5); if (!alive && k % 2 && k !== mid) continue; if (k === mid) b.at([cx, H1, z0 + 0.42], 0, () => b.box(0.72, 0.3, 0.62, { color: dress.cloth[0], kind: 'cloth', bevel: 0.03, soft: true })); b.at([cx, H1 + (k === mid ? 0.305 : 0.005), z0 + 0.42], b.between(-0.22, 0.22), () => { if (!alive && k === 0) { b.at([0, 0.2, 0.1], 0, () => chair(b, 0x8a7a66), 1.5); return; } chair(b, k === mid ? HUE.water : [0x9a6638, 0x6b4630, 0x8a5a38][k % 3]); if (k === mid) b.at([0, 0.42, 0], 0, () => urn(b, 0.5, 0x3fb8bd, HUE.ivory, alive)); else own.lived(b, () => { if (k % 2) b.at([0, 0.44, 0], 0.2, () => cushion(b, 0.34, 0.3, 0.09, CLOTHS[k % 5])); }); }); }
  // What they have voted hangs from the rail, one cloth for each yes.
  own.extra(b, 0.2, () => { for (let k = 0, m = Math.round(bal / 0.72); k < m; k++) { if (k % 3 === 2 || Math.abs((k + 0.5) / m - 0.5) < 0.09) continue; const cx = xb + ((k + 0.5) / m - 0.5) * (bal - 0.3), c = alive ? CLOTHS[(k * 2 + own.design.seed) % 5] : toward(CLOTHS[(k * 2) % 5], 0xcbb592, 0.65), long = 0.42 + 0.1 * ((k * 7) % 3); b.sheet((u, v) => [cx + (u - 0.5) * 0.46, H1 + 0.74 - v * long, zb + 0.012 + 0.03 * Math.sin(u * 9 + k) * v] as P3, 6, 4, 0.012, { color: c, kind: 'cloth', wear: 0.15, ghost: true }, undefined, (_u, v) => (v > 0.7 && v < 0.86 ? HUE.ivory : c)); } });
  own.lived(b, () => { b.at([xb, H1 + 1.6, z0 - 0.35], 0, () => lantern(b, 0.1, 1.1, 1, 6)); b.lamp([xb, H1 + 1.2, z0 - 0.2], 4, 1.1); });
  b.at([xb, H1 + 0.03, z0 - 0.62], 0, () => { const c = alive ? [dress.cloth[0], dress.cloth[1]] : [0xb99a76, 0xcbb592]; for (const e of [-1, 1]) b.sheet((u, v) => [e * (0.75 - u * 0.42 * (0.7 + 0.5 * (1 - v))), 1.9 * v, 0.1 + 0.05 * Math.sin(u * 14)] as P3, 8, 5, 0.02, { color: c[0], kind: 'cloth', wear: 0.12, ghost: true }); b.at([0, 0, -0.04], 0, () => b.slab(rectangle(1.6, 1.9, 0, 0, 0.95), 0.02, { color: alive ? 0x7a4a2c : 0x4a3a2e, kind: 'plaster', bevel: 0, front: true, ghost: true })); });
  // --- The bells: one for the water, one for fire, and the small one for good news, whose rope is the most worn.
  b.at([xg - 0.42, H + 1.22, zg], 0, () => bell(b, 0.2, 0)); b.at([xg + 0.44, H + 1.08, zg], 0, () => (alive ? bell(b, 0.16, 0) : undefined)); b.at([xg, H + 1.95, zg], 0, () => bell(b, 0.13, 0));
  b.tube([[xg, H + 1.62, zg + 0.1], [xg + 0.04, H + 0.95, zg + 0.3], [xg + 0.02, H + 0.3, z0 + 0.12], [xg, 1.5, z0 + 0.16]], 0.013, 5, STRAW); b.at([xg, 1.42, z0 + 0.16], 0, () => b.lathe([[0, -0.14], [0.035, -0.08], [0.03, 0.06], [0, 0.08]], 8, { color: CLOTHS[0], kind: 'cloth', ghost: true }));
  own.extra(b, 0.3, () => b.at([xg + 0.05, H + 0.1 + gh, zg], 0.6, () => { b.lathe([[0.1, 0], [0.24, 0.06], [0.28, 0.14], [0.22, 0.15], [0, 0.07]], 12, { color: 0xa8875a, kind: 'straw', ghost: true }); if (alive) foliage(b, [{ at: [0, 0.16, 0], r: 0.2 }], { leaf: 0.12 }); }));
  // --- Under the arches: a long bench, notices nailed one over the other, water at the corner.
  b.at([arches[2][0], 0.2, inner + 0.3], 0, () => { b.at([0, 0.38, 0], 0, () => b.box(arches[2][1] * 0.86, 0.09, 0.42, { ...wood, bevel: 0.02, soft: true })); for (const e of [-1, 1]) b.at([e * arches[2][1] * 0.32, 0, 0], 0, () => b.box(0.16, 0.38, 0.34, STONEWORK)); b.at([-arches[2][1] * 0.25, 0.47, 0], 0, () => own.lived(b, () => hat(b, 0.2, 0xd9b36a, CLOTHS[0]))); });
  b.at([arches[2][0], 1.55, inner + 0.03], 0, () => { b.at([0, 0, 0], 0, () => b.slab(rectangle(1.25, 0.9), 0.04, { color: 0x9a7048, kind: 'wood', bevel: 0.01 })); for (let k = 0; k < own.some(9, 3); k++) b.at([((k % 4) - 1.5) * 0.28 + b.between(-0.05, 0.05), 0.2 - Math.floor(k / 4) * 0.24, 0.05 + k * 0.002], 0, () => envelope(b, 0.24, CLOTHS[k % 5]), 0, b.between(-0.2, 0.2)); });
  lamp(b, own, [(arches[0][0] + arches[1][0]) / 2, 2.15, z0 + 0.02], 0); lamp(b, own, [(arches[1][0] + arches[2][0]) / 2, 2.05, z0 - 0.5], 0, 0.2); if (alive) b.lamp([arches[2][0], 1.9, z0 - 1.4], 5, 1.0);
  const xw = arches[0][0]; b.at([xw, 0.2, inner + 0.42], 0, () => { trough(b, Math.min(1.5, arches[0][1] * 0.8), 0.6, 0.44, STONEWORK, alive ? WET : undefined); }); pipe(b, [[xw, 1.75, inner - 0.12], [xw, 1.75, inner + 0.24], [xw, 1.35, inner + 0.36]], 0.07, painted(own, HUE.water)); b.at([xw, 1.78, inner + 0.3], 0, () => valve(b, 0.19, 0.1)); if (alive) { trickle(b, [xw, 1.3, inner + 0.38], 0.7, 0.03); b.lamp([xw, 1.9, inner + 1.1], 4, 0.8); }
  b.at([xt, H1 + 0.1, z0 - 1.55], 0, () => { const q = tw / 2 - 0.28; for (const [px, pz, ph] of [[-q, -1.0, 2.3], [q, -1.0, 2.5], [q, 1.0, 2.0], [-q, 1.0, 2.1]] as const) beam(b, [px, -0.1, pz], [px, ph, pz], 0.09, 0.09, wood);
    if (alive) patched(b, [[-q, 2.05, 1.0], [q, 1.95, 1.0], [q, 2.45, -1.0], [-q, 2.25, -1.0]], [dress.cloth[0], dress.cloth[1], dress.cloth[0]], 0.4, { patches: own.some(2, 1), ropes: 0.08 }); else b.at([0, 2.1, -1.0], 0, () => b.sheet((u, v) => [(u - 0.5) * q * 1.5, -v * (1.2 + 0.4 * u) - 0.1 * Math.sin(u * 3), 0.05 * Math.sin(u * 9)] as P3, 7, 4, 0.014, { color: 0xcbb592, kind: 'cloth', wear: 0.3, ghost: true }));
    own.extra(b, 0.2, () => { b.at([-q * 0.3, 0.3, 1.32], 0, () => pot(b, 0.2, 0.34, tile(own), alive ? 'agave' : 'none')); b.at([q * 0.5, 0.3, 1.32], 0, () => pot(b, 0.17, 0.28, HUE.water, alive ? 'flower' : 'none')); }); });
  b.at([xb, H - 0.2, z0 + 0.02], 0, () => vigas(b, bal * 0.9, 4, 0.34)); b.at([-s * (W / 2 - 0.02), 2.75, z0 - 0.3], -s * Math.PI / 2, () => sign(b, own));
  const e = s * (W / 2 - 0.16); vine(b, own, [[e, 0, z0 + 0.16], [e, 1.8, z0 + 0.1], [e - s * 0.12, H1 + 0.6, z0 + 0.1], [e - s * 0.3, H - 0.3, z0 + 0.08]], 0.3, 0.4); own.extra(b, 0.3, () => b.at([-s * (W / 2 - 0.25), 0, -0.3], 0, () => proxies(b, own, 1)));
  if (!alive) { b.at([arches[1][0], 0.17, z0 - 0.4], 0, () => drift(b, arches[1][1] * 1.3, 0.3, 1.2)); b.at([arches[2][0], 0, -0.4], 0, () => drift(b, arches[2][1], 0.28, 0.9)); }
}

/** One votes with one's seat: those for sit in the shade, those against in the sun. The leaf of copper counts. */
function tiers(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, { alive, dress, wood } = own, s = side(b), R = Math.min(5.9, w / 2 - 0.15), n = floors + 3, up = 0.45, r0 = 1.55, wall = 0.55, go = (R - wall - r0) / n, zc = -0.9, H = n * up + 0.6, front = new Front(b, own);
  const steps: Shape = rule((x, y, z) => { const q = Math.hypot(x, z); let d = Math.max(q - R - 0.1 * Math.exp(-Math.max(0, y) / 0.3), y - H, R - wall - q); for (let k = 0; k < n; k++) d = Math.min(d, Math.max(q - R, r0 + k * go - q, y - (k + 1) * up)); return Math.max(d, z, -0.3 - y); }, [-R - 0.2, -0.3, -R - 0.2, R + 0.2, H + 0.05, 0.1], 1.1).at(0, 0, zc);
  // Two ways down through them, and under them the hall: its doors are in the cut of the steps.
  const aisle = (a: number): Shape[] => Array.from({ length: n }, (_, k) => box(0.72, 2, go * 0.5 + 0.06, 0.03).at(Math.sin(a) * (r0 + (k + 0.25) * go), (k + 0.5) * up, zc + Math.cos(a) * (r0 + (k + 0.25) * go), a));
  const xd = s * (R - 1.02), xo = -s * (R - 1.05); front.door({ at: [xd, 0.02, zc], w: 0.86, h: 1.9, deep: 0.36, frame: false }); front.hole({ flat: archway(1.1, 1.75), at: [xo, 0.02, zc], deep: 1.5, flare: 0.05 });
  for (const a of [Math.PI, Math.PI - 0.55, Math.PI + 0.55, Math.PI - 1.1, Math.PI + 1.1]) front.window({ at: [Math.sin(a) * R, 1.35, zc + Math.cos(a) * R], yaw: a, w: 0.62, top: 'round', deep: 0.26, frame: true });
  // At the top, the lodge of the clerk who counts.
  const zl = zc - R + 1.0, lw = 2.5, lh = H + 1.75 + (floors - 2) * 0.2; front.window({ at: [-0.45, n * up + 1.0, zl + 0.85], w: 0.7, h: 0.9, top: 'arch', deep: 0.26, leaves: true, pot: 0.2 }); front.door({ at: [0.66, n * up + 0.02, zl + 0.85], w: 0.72, h: 1.75, deep: 0.26, ajar: 0 });
  front.raise([{ w: lw, h: lh, d: 1.7, at: [0, 0, zl], round: 0.3, batter: 0.08, worn: 0 }], { more: [steps, cylinder(0.55, 0.42, 0.08).at(0, 0, zc + 0.15)], cut: [...aisle(Math.PI - 0.62), ...aisle(Math.PI + 0.62)], soft: 0.04, cell: 0.105, foot: { h: 0.2, look: own.foot, out: 0.02 },
    // The seats of the shade have their paint, the seats of the sun have lost it.
    look: coats(own, (x, y, z) => { const q = Math.hypot(x, z - zc); if (z > zc - 0.12 && y > 0.2) return null; if (z > zl - 1 && z < zl + 0.95 && Math.abs(x) < lw / 2 + 0.05 && y > n * up + 0.05) return toward(dress.foot, HUE.ivory, 0.2); if (q > R - wall - 0.05) return null; const f = ((q - r0) / go) % 1; return s * x < 0 && y > 0.1 && f < 0.9 ? toward(dress.door, dress.walls[0], 0.34) : toward(dress.walls[0], HUE.ivory, 0.35); }) });
  // --- The great needle, its dial on the ground, a stone for each hour.
  const tip: P3 = [s * 0.75, H + 3.1, zc - 1.9]; b.tube([[0, 0.3, zc + 0.15], [tip[0] * 0.45, tip[1] * 0.52, zc - 0.7], tip], (t) => 0.17 - 0.09 * t, 10, wood); for (const y of [0.42, 0.62]) b.at([0.015 * s, y, zc + 0.12], 0, () => b.lathe([[0.15, 0], [0.21, 0.01], [0.21, 0.08], [0.15, 0.09]], 14, IRON));
  b.at(tip, -s * 1.25, () => { b.lathe([[0.07, -0.2], [0.12, -0.1], [0.12, 0.06], [0, 0.14]], 10, BRASS); b.at([0, 0, 0], 0, () => copperLeaf(b, 2.3, 1.05, { lift: 0.62, droop: 0.72, cup: 0.2, color: alive ? HUE.copper : 0x8fa08a, under: alive ? 0x4f9683 : 0x7d7a62 }), -0.15); });
  for (const a of [Math.PI - 1.15, Math.PI + 1.15]) rope(b, [tip[0], tip[1] - 0.15, tip[2]], [Math.sin(a) * (R - 0.25), H, zc + Math.cos(a) * (R - 0.25)], 0.12, 0.014);
  for (let k = 0; k < 9; k++) { const a = Math.PI / 2 + ((k + 0.5) / 9) * Math.PI; b.at([Math.sin(a) * 1.18, 0, zc + Math.cos(a) * 1.18], a, () => b.box(0.2, k % 4 === 0 ? 0.24 : 0.12, 0.26, { ...STONEWORK, color: k % 4 === 0 ? HUE.chevron : tinted(b, HUE.pale, 0.08), bevel: 0.04, soft: true })); }
  // --- The shade: cloth over one half, from the rim to the needle.
  const rim = (a: number, y: number): P3 => [Math.sin(a) * (R - 0.27), y, zc + Math.cos(a) * (R - 0.27)], A = (q: number) => Math.PI + s * q, pale = toward(HUE.ivory, dress.cloth[1], 0.5), cl = alive ? [dress.cloth[0], pale, dress.cloth[0]] : [0xb99a76, 0xcbb592, 0xb99a76];
  for (const [q, h] of [[1.5, 1.9], [0.85, 2.3], [0.34, 2.0]] as const) { const p = rim(A(q), H - 0.1); b.tube([p, [p[0], p[1] + h, p[2]]], 0.065, 8, wood); b.at([p[0], p[1] + h, p[2]], 0, () => b.lathe([[0.05, -0.02], [0.095, 0.03], [0.07, 0.1], [0, 0.13]], 8, BRASS)); }
  const nd = (y: number): P3 => { const t = y / tip[1]; return [tip[0] * t * 0.95, y, lerp(zc + 0.15, tip[2], t)]; };
  if (alive) { patched(b, [nd(H + 0.9), rim(A(1.5), H + 1.65), rim(A(0.85), H + 2.05), nd(H + 1.9)], cl, 0.5, { patches: own.some(3, 1), ropes: 0.12 }); }
  else { const p = rim(A(0.85), H + 2.1), q = rim(A(1.5), H + 1.7); b.sheet((u, v) => { const x = lerp(p[0], q[0], u), z = lerp(p[2], q[2], u); return [x + 0.12 * Math.sin(u * 11) * v, lerp(p[1], q[1], u) - v * (1.6 + 0.5 * Math.sin(u * 5)) - 0.3 * Math.sin(u * Math.PI), z + 0.1 * Math.sin(u * 9)] as P3; }, 12, 5, 0.014, { color: cl[1], kind: 'cloth', wear: 0.3, ghost: true }, undefined, (u) => (u < 0.33 || u > 0.66 ? cl[0] : cl[1])); }
  // --- Today they are many in the shade; one alone, up there in the sun, with his hat.
  const sit = (q: number, k: number, draw: () => void) => b.at([Math.sin(A(q)) * (r0 + (k + 0.62) * go), (k + 1) * up + 0.005, zc + Math.cos(A(q)) * (r0 + (k + 0.62) * go)], A(q) + Math.PI, draw);
  if (alive) { let c = 0; for (let k = 0; k < n; k++) for (const q of [0.98, 1.2, 1.4]) { if (c % 5 === 3 || (k + c) % 4 === 3) { c++; continue; } if (c < own.some(3 * n, 4)) sit(q + b.between(-0.05, 0.05), k, () => cushion(b, 0.42, 0.34, 0.11, CLOTHS[(c * 3) % 5])); c++; } sit(-1.15, n - 2, () => { cushion(b, 0.42, 0.34, 0.11, CLOTHS[4]); b.at([0.05, 0.12, 0], 0, () => hat(b, 0.22, 0xd9b36a, CLOTHS[0])); }); own.extra(b, 0.5, () => { sit(-0.95, 1, () => jug(b, 0.3, 0x56697f)); sit(1.3, 0, () => boots(b, 0, 0x7a4a2c)); }); }
  else for (const [q, k] of [[1.1, 0], [-1.2, 1]] as const) sit(q, k, () => drift(b, 1.4, 0.22, 0.6));
  // Whoever speaks holds the jug. It stands there between two speeches.
  b.at([-s * 0.3, 0.43, zc + 0.42], 0, () => own.lived(b, () => jug(b, 0.32, HUE.water)));
  // --- The lodge.
  b.at([0, lh - 0.05, zl], 0, () => hip(b, lw + 0.75, 2.4, 1.0, tile(own), { tile: 0.34, step: 0.42, moss: 0.1 })); b.at([-s * (lw / 2 - 0.02), lh - 0.7, zl + 0.6], -s * Math.PI / 2, () => sign(b, own)); b.at([s * (lw / 2 + 0.35), lh - 0.4, zl + 0.3], 0, () => { beam(b, [-s * 0.45, 0.1, 0], [s * 0.12, 0.1, 0], 0.09, 0.1, wood); bell(b, 0.2, 0.5); });
  lamp(b, own, [0.12, n * up + 1.65, zl + 0.85], 0, 0.34);
  b.at([xo, 0, zc], 0, () => { archStones(b, 1.1, 1.77, 0.55, { tall: 0.2, deep: 0.16, out: 0.06, each: 0.3, look: STONEWORK }); b.at([0, 0.03, -1.0], 0, () => pigeonholes(b, 1.0, 1.35, alive ? own.design.rich : 0.1, 0.2)); if (alive) b.lamp([0, 1.4, -0.35], 4, 1.1); }); lamp(b, own, [xd - s * 0.66, 1.75, zc], 0, 0.36);
  b.at([-s * (R - 1.95), 0, zc + 0.42], 0, () => b.at([s > 0 ? 0 : -1.2, 0, 0], 0, () => proxies(b, own, own.some(3, 1)))); own.extra(b, 0.4, () => b.at([s * (R - 0.25), 0, zc + 0.45], 0, () => pot(b, 0.27, 0.46, tile(own), alive ? 'agave' : 'none')));
  vine(b, own, [[s * (R - 0.2), 0, zc + 0.14], [s * (R - 0.25), 1.6, zc + 0.1], [s * (R - 0.4), H - 0.1, zc + 0.08], [s * (R - 1.1), n * up - 0.35, zc + 0.08]], 0.25, 0.35);
  if (!alive) b.at([0, 0, zc + 0.5], 0, () => drift(b, r0 * 2.2, 0.34, 1.5));
}

/** Where the town decides, out loud and in front of everybody. */
export const TYPE: Typology = {
  name: 'Établissement municipal', floors: [2, 3], width: [9, 13], deep: 7, matters: ['lime', 'adobe', 'stone', 'brick'], dresses: ['belt', 'petals', 'pistil', 'under', 'harbour', 'gardens'],
  plans: ['L’horloge d’eau', 'L’arcade du conseil', 'Les gradins'],
  draw(b, own) { [clockHouse, arcade, tiers][own.plan](b, own); },
};
