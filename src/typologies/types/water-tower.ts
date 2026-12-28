import { tinted } from '../../architecture/clay/masonry';
import { archway, box, cylinder, lathe } from '../../architecture/clay/sdf';
import { curve, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { climber, foliage, HUE, lantern, pot, valve } from '../../quarter/fittings';
import { trickle } from '../../quarter/parts-C';
import { drift, tap } from '../../quarter/parts-d';
import { copperLeaf, pool, stool } from '../../quarter/parts-e';
import { basin, beam, BLUE, BRASS, copperBlade, floorboards, gauge, guard, hoopwall, IRON, ladder, leak, lerp, painted, pipe, side, strap, TAU, toward, trough, trunk, urn } from '../civic';
import type { Own, Typology } from '../design';
import { Front, vine } from '../front';

const STONEWORK: Look = { color: HUE.pale, kind: 'stone', wear: 0.15 }, COPPER: Look = { color: HUE.copper, kind: 'copper', wear: 0.2 }, JARS = [0x3b4a9a, 0xb4663f, 0x2f8f86, 0xd9a05a, 0x8f3f33];
/** Those who wait: one jar for each house, the smallest first since it is the one of a child. */
function queue(b: Builder, own: Own, from: P3, to: P3, most: number): void {
  const n = own.some(most, 1), { alive } = own;
  for (let k = 0; k < n; k++) b.apart(() => { const t = n > 1 ? k / (n - 1) : 0.5, h = k ? b.between(0.42, 0.8) : 0.3, down = !alive && k % 3 === 1; b.at([lerp(from[0], to[0], t) + b.between(-0.06, 0.06), down ? 0.2 : 0, lerp(from[2], to[2], t) + b.between(-0.12, 0.12)], b.random() * 6, () => urn(b, h, JARS[(k * 2 + own.design.seed) % 5], HUE.ivory, alive && k < 2), down ? 1.5 : 0); });
}
const lampOn = (b: Builder, own: Own, at: P3, out = 0.36, yaw = 0): void => b.at(at, yaw, () => { beam(b, [0, 0.03, -0.05], [0, 0.05, out + 0.05], 0.055, 0.065, IRON); b.at([0, 0, out], 0, () => lantern(b, 0.12, 0.95, own.alive ? 1 : 0, 5)); });
/** What the tank held each summer, painted by the one who read it: every line lower than the one before. */
const marks = (b: Builder, r: (h: number) => number, y: (t: number) => number, count: number, a0: number, step: number, color: number): void => { for (let k = 0; k < count; k++) { const a = a0 + step * k, h = y(k / (count - 1)); b.sheet((u, v) => { const q = a + (u - 0.5) * 0.17, w = r(h) + 0.022; return [Math.sin(q) * w, h + (v - 0.5) * 0.055 + 0.012 * Math.sin(u * 5 + k), Math.cos(q) * w]; }, 3, 1, 0.006, { color, kind: 'plain', wear: 0.2, ghost: true }); } };

/** A striped drum on six legs under a hat of copper. A float hangs outside: the street reads the level from afar. */
function drum(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, { alive, dress, wood } = own, s = side(b), R = Math.min(2.05, w * 0.235), foot = 1.25 + floors * 0.95, H = 2.7, xt = -s * (w / 2 - R - 0.55) * 0.6, zt = -R - 0.5, hw = 2.05, front = new Front(b, own);
  // The hut of the one who counts, slipped between two legs: half of it has the drum for a roof.
  const hh = 2.0, x0 = xt + s * R * 0.32, xh = x0 + (s * hw) / 2, hd = R * 1.3, zf = zt + R * 0.8, xd = xh + s * (hw / 2 - 0.58), xv = xh - s * (hw / 2 - 0.52);
  front.door({ at: [xd, 0, zf], w: 0.74, h: 1.8, frame: false, ajar: alive ? 0.4 : 0.1 }).window({ at: [xv, 0.95, zf], w: 0.52, h: 0.66, leaves: false, pot: 0.3 }).window({ at: [xh + s * hw / 2, 1.0, zf - hd / 2], yaw: s * Math.PI / 2, w: 0.5, h: 0.6, top: 'arch', leaves: false });
  front.raise([{ w: hw, h: hh, d: hd, at: [xh, 0, zf - hd / 2], round: 0.24, batter: 0.12 }], { cell: 0.085 });
  b.at([xd, 0, zf + 0.26], 0, () => b.box(1.0, 0.12, 0.4, { ...STONEWORK, bevel: 0.03, soft: true })); lampOn(b, own, [(xd + xv) / 2, 1.72, zf], 0.3);
  // Its roof: what could be found, laid on two beams; stones hold it down.
  b.at([xh, hh + 0.2, zf - hd / 2], 0, () => { const run = hw + 0.5, fall = 0.36, y = (t: number) => fall * (0.5 - t); for (const z of [-0.42, 0.42]) beam(b, [-s * run / 2, y(0) - 0.09, z * hd], [s * run / 2, y(1) - 0.09, z * hd], 0.1, 0.12, wood);
    const sheets: [number, number, number, number, number][] = [[0, 0.56, -0.5, 0.08, 0x8a9aa0], [0.5, 1, -0.5, 0.0, 0xa0603c], [0.02, 0.52, 0.02, 0.52, 0xa0603c], [0.46, 1.02, -0.04, 0.53, 0x7f9aa0], [0.3, 0.68, 0.18, 0.4, HUE.copper]];
    sheets.forEach(([t0, t1, z0, z1, hue], k) => b.sheet((u, v) => { const t = lerp(t0, t1, v), z = lerp(z0, z1, s > 0 ? u : 1 - u) * (hd + 0.45); return [s * (t - 0.5) * run, y(t) + 0.02 + 0.014 * k + 0.024 * Math.sin(z * 34), z]; }, 26, 1, 0.012, { color: tinted(b, alive ? hue : toward(hue, 0xa89880, 0.4), 0.06), kind: 'metal', wear: 0.45, ghost: true }));
    for (const [t, z] of [[0.3, 0.35], [0.8, -0.25], [0.9, 0.38]] as const) b.at([s * (t - 0.5) * run, y(t) + 0.07, z * hd], b.random() * 3, () => b.box(0.24, 0.14, 0.18, { ...STONEWORK, bevel: 0.05, soft: true }), 0, 0);
    b.at([s * (0.78 - 0.5) * run, y(0.78) - 0.05, -hd * 0.3], 0, () => { b.tube([[0, 0, 0], [0, 0.8, 0], [s * 0.05, 0.95, 0], [s * 0.05, 1.35, 0]], 0.075, 9, { ...IRON, wear: 0.4 }); b.at([s * 0.05, 1.38, 0], 0, () => b.lathe([[0.17, 0], [0.18, 0.02], [0.03, 0.13], [0, 0.13]], 10, IRON)); b.at([0, 0.1, 0], 0, () => b.lathe([[0.17, -0.04], [0.09, 0.06]], 10, IRON)); }); });
  // He does not go out to read it: a mirror on an arm looks up for him.
  b.at([xv - s * 0.36, 1.62, zf], 0, () => { b.tube([[0, 0, -0.05], [-s * 0.05, 0.06, 0.32], [s * 0.12, 0.08, 0.5]], 0.018, 6, IRON); b.at([s * 0.16, 0.08, 0.52], Math.PI + s * 0.35, () => { b.lathe([[0, -0.02], [0.15, -0.02], [0.165, 0], [0.15, 0.02]], 14, BRASS); b.at([0, 0.012, 0], 0, () => b.lathe([[0.145, 0.012], [0, 0.014]], 14, { color: 0xcfe6ea, kind: 'glass', ghost: true })); }, Math.PI / 2 - 0.5); });
  if (w > 8.2) b.at([s * (w / 2 - 0.9), 0, -1.0], 0, () => { trough(b, 1.3, 0.55, 0.4, wood); if (alive) foliage(b, [{ at: [-0.3, 0.5, 0], r: 0.3 }, { at: [0.32, 0.48, 0], r: 0.27 }], { leaf: 0.17, flower: 0.2 }); });
  own.extra(b, 0.35, () => b.at([xh + s * (hw / 2 + 0.42), 0, zf - 0.2], 0, () => pot(b, 0.24, 0.4, dress.roof === HUE.copper ? HUE.tile : dress.roof, alive ? 'agave' : 'none')));

  b.at([xt, 0, zt], 0, () => {
    // --- Six legs, none of the same tree, on six stones.
    const turns = [-44, 9, 125, 178, 228, 272].map((q) => (s * q * Math.PI) / 180);
    for (let k = 0; k < 6; k++) {
      const a = turns[k], x = Math.sin(a), z = Math.cos(a), out = R * 1.2;
      b.at([x * out, -0.2, z * out], a, () => b.box(0.62, 0.48, 0.62, { ...STONEWORK, color: tinted(b, HUE.pale, 0.1), bevel: 0.05, soft: true }));
      trunk(b, [x * out, 0.24, z * out], [x * R * 0.86, foot - 0.18, z * R * 0.86], 0.155, wood, 0);
      if (k > 1 && k < 5) { // Braces, bolted where they cross; the third pair was burnt one winter.
        const a2 = turns[(k + 1) % 6], at = (q: number, t: number): P3 => { const o = R * lerp(1.2, 0.86, t) + 0.08; return [Math.sin(q) * o, lerp(0.24, foot - 0.18, t), Math.cos(q) * o]; };
        beam(b, at(a, 0.2), at(a2, 0.78), 0.07, 0.13, wood); beam(b, at(a2, 0.2), at(a, 0.78), 0.07, 0.13, wood);
      }
    }
    for (const z of [-0.55, 0, 0.55]) beam(b, [-Math.sqrt(1 - z * z) * R * 1.08, foot, z * R], [Math.sqrt(1 - z * z) * R * 1.08, foot, z * R], 0.17, 0.2, wood);
    for (const x of [-0.6, 0.6]) beam(b, [x * R, foot - 0.18, -R * 0.95], [x * R, foot - 0.18, R * 0.95], 0.17, 0.2, wood);
    b.at([0, foot, 0], 0, () => b.lathe([[0, 0], [R * 1.12, 0], [R * 1.12, 0.09], [0, 0.09]], 24, wood));
    // --- The drum: sheets of iron painted in turn, a little fatter in its middle.
    const y0 = foot + 0.09, r = (y: number) => R * (0.965 + 0.05 * Math.sin(((y - y0) / H) * Math.PI)), stripes = 16, red = painted(own), pale: Look = { ...red, color: toward(HUE.ivory, own.wall.color, 0.2) };
    hoopwall(b, stripes, r, y0, y0 + H, (k) => (k === 5 ? { ...red, color: HUE.mended } : k % 2 ? pale : { ...red, color: tinted(b, dress.bright, 0.08) }));
    for (const t of [0.04, 0.36, 0.68, 0.97]) b.at([0, y0 + H * t, 0], 0, () => strap(b, r(y0 + H * t) + 0.03, 0.09, IRON, 16));
    b.lathe([[0, y0 + H - 0.06], [R, y0 + H - 0.06]].reverse() as P2[], 24, { color: 0x3a2b22, kind: 'metal', ghost: true });
    // Its hat: ten sheets of copper beaten by ear, one lifted by the wind.
    const petals = 10, tall = R * 0.78;
    for (let k = 0; k < petals; k++) { const a0 = (k / petals) * TAU, up = !alive && k === 3 ? 0.42 : k === 7 ? 0.09 : 0; b.sheet((u, v) => { const a = a0 + (u * 1.12 - 0.06) * (TAU / petals), q = lerp(R * 1.24, 0.1, v), h = tall * (v ** 1.25) + up * (1 - v) ** 2 - 0.05 * Math.cos((u - 0.5) * Math.PI) * (1 - v) + (k % 2) * 0.02; return [Math.sin(a) * q, y0 + H + 0.1 + h, Math.cos(a) * q]; }, 4, 5, 0.022, { ...COPPER, color: tinted(b, HUE.copper, 0.1) }, { color: HUE.oxide, kind: 'copper' }); }
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; beam(b, [Math.sin(a) * R * 0.9, y0 + H - 0.05, Math.cos(a) * R * 0.9], [Math.sin(a) * R * 1.14, y0 + H + 0.12, Math.cos(a) * R * 1.14], 0.08, 0.1, wood); }
    b.at([0, y0 + H + tall + 0.02, 0], 0, () => { b.lathe([[0.2, 0], [0.14, 0.1], [0.05, 0.16], [0.045, 0.62], [0.12, 0.72], [0.1, 0.86], [0, 0.95]], 12, BRASS); b.at([0, 0.52, 0], own.design.seed, () => copperLeaf(b, 0.85, 0.42, { lift: 0.1, droop: 0.2 })); });

    // --- The board of the level: painted bands, a rope, a red float. It has come down for eleven years.
    const ag = s * 0.3, level = alive ? 0.46 : 0.05, yb = y0 + 0.1, tb = H - 0.2, rb = R * 1.02 + 0.12;
    b.at([Math.sin(ag) * rb, 0, Math.cos(ag) * rb], ag, () => {
      for (let k = 0; k < 9; k++) b.at([0, yb + (k * tb) / 9, 0], 0, () => b.box(0.42, tb / 9 - 0.004, 0.05, { color: k % 2 ? HUE.ivory : HUE.water, kind: 'metal', wear: -0.1, bevel: 0.006 }));
      for (const y of [yb + 0.12, yb + tb - 0.15]) for (const x of [-0.16, 0.16]) beam(b, [x, y, 0], [x, y, -0.2], 0.05, 0.05, IRON);
      b.at([0, yb + tb + 0.06, 0.1], 0, () => { b.at([-0.04, 0, 0], 0, () => b.lathe([[0.1, 0], [0.075, 0.025], [0.1, 0.05]], 14, BRASS), 0, -Math.PI / 2); beam(b, [0, 0.02, 0.02], [0, 0.0, -0.32], 0.05, 0.06, IRON); });
      const yf = yb + tb * level; b.tube([[0.1, yb + tb + 0.06, 0.1], [0.1, yf + 0.2, 0.1]].map(([x, y, z]) => [x * 0, y, z + 0.02] as P3), 0.012, 5, { color: 0xd8c294, kind: 'straw', ghost: true });
      b.at([0, yf, 0.15], 0, () => { b.lathe([[0, -0.12], [0.15, -0.1], [0.19, 0], [0.15, 0.1], [0, 0.12]], 16, { color: HUE.red, kind: 'metal', wear: 0.05 }); b.lathe([[0.19, -0.03], [0.196, 0], [0.19, 0.03]], 16, { color: HUE.ivory, kind: 'metal' }); });
    });
    // One reads it at night too: a lantern on an arm at its top, another under the floor for whoever fills a jar.
    b.at([Math.sin(ag - s * 0.3) * R * 1.02, y0 + H * 0.93, Math.cos(ag - s * 0.3) * R * 1.02], ag - s * 0.3, () => lampOn(b, own, [0, 0, 0], 0.62)); if (alive) b.lamp([Math.sin(ag) * R * 1.75, y0 + H * 0.55, Math.cos(ag) * R * 1.75], 4.5, 0.9);
    b.at([-s * 0.35, foot - 0.04, R * 0.55], 0, () => lantern(b, 0.5, 0.95, alive ? 1 : 0, 6));
    marks(b, (h) => r(h), (t) => lerp(y0 + H * 0.88, y0 + H * 0.12, t ** 0.8), 10, ag + s * 0.26, s * 0.075, alive ? 0x3a2c26 : 0x6f5f50);
    // --- The way up, along a leg.
    const al = -s * 0.62; ladder(b, [Math.sin(al) * R * 1.6, 0, Math.cos(al) * R * 1.6], [Math.sin(al) * R * 1.12, y0 + H * 0.98, Math.cos(al) * R * 1.12], 0.46, wood);

    // --- What comes down: a pipe, a wheel to open it, a stone to fill a jar on.
    const xp = -s * 0.42; pipe(b, [[xp, foot + 0.02, R * 0.3], [xp, 1.25, R * 0.3], [xp, 1.25, R * 0.98], [xp, 0.98, R * 0.98]], 0.12, painted(own, HUE.water), { every: 1.4, mended: 2 });
    b.at([xp, 1.38, R * 0.62], 0, () => b.at([0, 0, 0], 0, () => valve(b, 0.24, 0.16), -Math.PI / 2));
    beam(b, [xp, 0.1, R * 0.5], [xp, 1.12, R * 0.5], 0.14, 0.14, wood);
    b.at([xp, 0, R * 0.66], 0, () => basin(b, 1.75, 0.8, 0.46, STONEWORK, alive));
    if (alive) trickle(b, [xp, 0.96, R * 0.98], 0.58, 0.045);
    else b.at([xp, 0.3, R * 0.9], 0, () => drift(b, 1.5, 0.2, 0.5));
    // --- A leak nobody mends: it is the only garden of the street.
    const aL = -s * 1.35, xl = Math.sin(aL) * R, zl = Math.cos(aL) * R;
    if (alive) leak(b, [xl * 1.02, y0 - 0.12, zl * 1.02], foot - 0.5);
    own.extra(b, 0.15, () => { if (alive) { foliage(b, [{ at: [xl, 0.3, zl], r: 0.42 }, { at: [xl * 0.75, 0.22, zl + 0.45], r: 0.34 }, { at: [xl * 1.05, 0.22, zl - 0.5], r: 0.32 }], { leaf: 0.2, flower: 0.18 }); climber(b, [[Math.sin(aL + 0.31) * R * 1.2, 0.3, Math.cos(aL + 0.31) * R * 1.2], [Math.sin(aL + 0.31) * R * 1.02, foot * 0.55, Math.cos(aL + 0.31) * R * 1.02], [Math.sin(aL + 0.2) * R * 0.98, foot - 0.1, Math.cos(aL + 0.2) * R * 0.98], [Math.sin(aL - 0.1) * R * 1.12, foot + 0.35, Math.cos(aL - 0.1) * R * 1.12]], { r: 0.24, hang: 0.5, flower: 0.25 }); } });
  });
  queue(b, own, [xt - s * 1.5, 0, 0.2], [xt - s * (R + 1.0), 0, -0.25], 3); queue(b, own, [xt + s * 0.3, 0, 0.35], [xv + s * 0.1, 0, 0.3], 3);
  if (!alive) b.at([xt, 0, -0.4], 0, () => drift(b, R * 2.2, 0.35, 1.0));
}

/** A shaft of clay which opens into a cistern, and leaves of copper which open over it at dawn for the dew. */
function calyx(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, { alive, dress, wood } = own, s = side(b), high = 3.0 + floors * 1.25, R = Math.min(2.1, w * 0.26), xt = -s * Math.min(0.5, w * 0.05), zt = -2.35, front = new Front(b, own), tank = 1.75, base = 1.72, waist = 1.02;
  const r = (y: number): number => { const t = Math.max(0, Math.min(1, y / high)); const flare = Math.max(0, (t - 0.6) / 0.4); return y > high ? R + 0.05 * (y - high) : lerp(base, waist, Math.min(1, t / 0.62) ** 0.75) + (R - waist) * flare * flare * (3 - 2 * flare); };
  const body = lathe({ box: [0, -0.3, R + 0.4, high + tank], d: (x, y) => Math.max((x - r(y)) * 0.66, y - high - tank, -0.3 - y) }).at(xt, 0, zt), hollow = cylinder(R - 0.3, 1.5, 0.05).at(xt, high + tank - 0.55, zt), n = 12, level = alive ? 0.52 : 0.1;
  const bay = (k: number) => ((k + 0.5) / n) * TAU, rim = lathe({ box: [0, 0, R + 0.5, 0.4], d: (x, y) => Math.hypot(Math.max(0, Math.abs(x - R - 0.02) - 0.12), Math.max(0, Math.abs(y - 0.12) - 0.05)) - 0.06 });
  for (let k = 0; k < n; k++) { const a = bay(k); front.hole({ flat: archway(0.62, 1.12), at: [xt + Math.sin(a) * (R + 0.03), high + 0.28, zt + Math.cos(a) * (R + 0.03)], yaw: a, deep: 0.13, flare: 0.03 }); }
  front.hole({ flat: archway(1.5, 2.05), at: [xt, 0.1, zt + base - 0.02], deep: 0.95, flare: 0.1 });
  front.window({ at: [xt + Math.sin(0.12) * r(high * 0.5), high * 0.5, zt + r(high * 0.5) - 0.03], w: 0.34, h: 0.56, top: 'arch', sill: false }).door({ at: [xt - s * (base - 0.05), 0, zt + 0.1], yaw: -s * Math.PI / 2, w: 0.8, h: 1.8, deep: 0.45 });
  // An arm of wall on each side, low, to lean on while one waits.
  front.raise([{ w: w - 0.3, h: 0.95, d: 0.5, at: [0, 0, zt - 0.6], round: 0.2, batter: 0.08 }], { more: [body, rim.at(xt, high - 0.05, zt), rim.at(xt, high + tank - 0.12, zt), box(w * 0.26, 0.46, 0.55, 0.1).at(s * w * 0.32, 0, zt - 0.15)], cut: [hollow], cell: 0.1, soft: 0.14 });
  // --- In each bay, tiles: glazed as far as the water goes behind them. The line goes all around.
  for (let k = 0; k < n; k++) { const a = bay(k); b.at([xt + Math.sin(a) * (R - 0.085), high + 0.29, zt + Math.cos(a) * (R - 0.085)], a, () => { const rows = 7, cols = 3, cw = 0.2, ch = 0.158; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const wet = (j + 0.5) / rows < level, high2 = j === rows - 1 && i !== 1; if (high2 || (!wet && b.random() < own.design.wear * 0.3)) continue; b.at([(i - 1) * cw, j * ch, b.between(-0.006, 0.006)], 0, () => b.box(cw - 0.012, ch - 0.012, 0.03, { color: tinted(b, wet ? 0x2b8f97 : toward(HUE.ivory, own.wall.color, 0.25), 0.12), kind: wet ? 'metal' : 'terracotta', wear: 0, bevel: 0, ghost: true })); } }); }
  b.at([xt, high + tank - 0.42, zt], 0, () => { if (alive) pool(b, 0, R - 0.28); });

  // --- The calyx: seven leaves, none at the same hour.
  b.at([xt, high + tank + 0.08, zt], 0, () => {
    // Five, of five sizes, held up like hands: each has its strut, its collar, its spout over the tank.
    b.at([0, -0.62, 0], 0, () => b.lathe([[R - 0.02, -0.07], [R + 0.13, -0.06], [R + 0.13, 0.06], [R - 0.02, 0.07]], 28, IRON));
    const sizes = [1, 0.8, 1.12, 0.72, 0.92]; for (let k = 0; k < 5; k++) b.apart(() => { const a = (k / 5) * TAU + s * 0.5 + b.between(-0.08, 0.08), open = alive ? [0.78, 1.0, 0.66, 1.12, 0.86][k] : k % 3 === 1 ? -0.7 : 1.2, long = 2.35 * sizes[k] * (R / 1.9), wide = 2.5 * (0.75 + 0.25 * sizes[k]) * (R / 1.9), lift = 0.16;
      b.at([Math.sin(a) * (R - 0.1), 0.02, Math.cos(a) * (R - 0.1)], a, () => { b.at([0, 0, 0], 0, () => copperBlade(b, long, wide, { lift, droop: alive ? 0.24 : 0.4, cup: 0.34, alive }), -open);
        const q = 0.42, py = long * (lift * Math.sin(q * 1.9) - 0.24 * q ** 2.4) - 0.07, pz = q * long, to: P3 = [0, Math.sin(open) * pz + Math.cos(open) * py, Math.cos(open) * pz - Math.sin(open) * py]; if (open > 0) { beam(b, [0, -0.6, 0.2], to, 0.075, 0.085, IRON); b.at(to, 0, () => b.lathe([[0.05, -0.05], [0.085, -0.03], [0.085, 0.03], [0.05, 0.05]], 9, BRASS)); }
        b.at([0, 0.02, -0.02], 0, () => { b.sheet((u, v) => { const t = (u - 0.5) * 2.6; return [Math.sin(t) * 0.13, 0.13 * (1 - Math.cos(t)) - 0.1 * (1 - v), -0.55 * (1 - v)]; }, 8, 2, 0.014, { ...BRASS, color: 0xb08a48 }); if (alive && k % 2 === 0) leak(b, [0, -0.1, -0.55], 0.4); }); }); });
  });

  // --- The stair round the shaft: every one has gone up to look, nobody all the way.
  const top = high + 0.2, steps = Math.round(top / 0.24), rise = top / steps, a0 = s * 0.92, turn = 0.25, spot = (a: number, q: number, y: number): P3 => [xt + Math.sin(a) * q, y, zt + Math.cos(a) * q], stone = toward(own.wall.color, HUE.pale, 0.55);
  for (let k = 0; k < steps - 1; k++) { const y = (k + 1) * rise, a = a0 + s * k * turn, q = Math.max(r(y), r(y - 0.12)); if (!alive && (k === 9 || k === 10)) continue; b.at(spot(a, q + 0.2, y - 0.12), a, () => {
      b.box(0.56, 0.12, 0.9, { ...STONEWORK, color: tinted(b, stone, 0.08), bevel: 0.03, soft: true }); b.at([0, 0.112, 0.06], 0, () => b.box(0.34, 0.014, 0.5, { ...STONEWORK, color: toward(stone, HUE.ivory, 0.55), bevel: 0.006, soft: true, ghost: true }));
      b.at([0, 0, -0.28], Math.PI / 2, () => b.at([0, 0, 0], 0, () => b.slab([[0.1, -0.34], [0.1, 0.02], [-0.5, 0.02], [-0.46, -0.05], [-0.2, -0.13]], 0.24, { color: own.wall.color, kind: 'plaster', wear: 0.1, bevel: 0.04, soft: true, ghost: true }))); }, b.between(-0.02, 0.02), b.between(-0.02, 0.02)); }
  const end = a0 + s * (steps - 0.4) * turn; b.at(spot(end, R + 0.36, high + 0.08), end, () => { b.box(1.15, 0.12, 0.95, { ...STONEWORK, color: stone, bevel: 0.03, soft: true }); for (const x of [-0.36, 0.36]) beam(b, [x, -0.62, -0.42], [x, -0.03, 0.26], 0.1, 0.12, wood); b.at([0, 0.12, -0.34], 0, () => { b.at([0, 0, 0.05], 0, () => b.box(0.86, 1.36, 0.1, { ...wood, bevel: 0.03, soft: true })); b.at([0, 0.06, 0.11], 0, () => { for (let j = 0; j < 4; j++) b.at([(j - 1.5) * 0.17, 0, 0], 0, () => b.box(0.16, 1.2, 0.05, { color: tinted(b, dress.door, 0.1), kind: 'wood', wear: 0.2, bevel: 0.008 })); for (const y of [0.22, 0.92]) b.at([0, y, 0.03], 0, () => b.box(0.7, 0.07, 0.02, IRON)); }); }); });
  // A rope on six pins, and the hand it has taken from everybody.
  const pins = Array.from({ length: 6 }, (_, k) => { const n0 = 1 + Math.round((k / 5) * (steps - 3)), y = (n0 + 1) * rise, a = a0 + s * n0 * turn; return [spot(a, r(y) + 0.58, y - 0.03), spot(a, r(y) + 0.6, y + 0.86)] as const; }); for (const [low, up] of pins) { b.tube([low, up], 0.02, 6, IRON); b.at(up, 0, () => b.lathe([[0.02, -0.02], [0.045, 0.01], [0, 0.05]], 7, BRASS)); }
  { const line: P3[] = []; for (let k = 0; k < 5; k++) { const n0 = 1 + (k / 5) * (steps - 3), n1 = 1 + ((k + 1) / 5) * (steps - 3); for (let j = 0; j < 6; j++) { const t = j / 6, m = lerp(n0, n1, t), y = (m + 1) * rise; line.push(spot(a0 + s * m * turn, r(y) + 0.6, y + 0.84 - 0.16 * 4 * t * (1 - t) * 0.6)); } } line.push(pins[5][1]); b.tube(line, 0.022, 5, { color: 0xb99a66, kind: 'straw', ghost: true }); }

  // --- The fountain in its foot.
  for (let k = 0; k < 11; k++) { const q = ((k + 0.5) / 11 - 0.5) * Math.PI, x = Math.sin(q) * 0.9, y = 1.4 + Math.cos(q) * 0.86, out = r(y); b.at([xt + x, y, zt + Math.sqrt(out * out - x * x) - 0.12], Math.asin(x / out), () => b.box(0.25, 0.27, 0.3, { ...STONEWORK, color: tinted(b, k === 5 ? own.foot.color : HUE.pale, 0.1), bevel: 0.03, soft: true }), 0, -q); }
  b.at([xt, 0, zt + base - 0.55], 0, () => {
    pipe(b, [[0, 1.45, -0.42], [0, 1.45, 0.05], [0, 1.2, 0.05]], 0.09, painted(own, HUE.water)); b.at([0, 1.58, -0.1], 0, () => valve(b, 0.2, 0.12), -Math.PI / 2);
    if (alive) trickle(b, [0, 1.18, 0.05], 0.75, 0.05); b.lamp([0, 1.5, 0.3], 3.5, alive ? 0.9 : 0);
  });
  b.at([xt, 0, zt + base - 0.75], 0, () => basin(b, 1.75, 1.35, 0.5, STONEWORK, alive));
  if (!alive) b.at([xt, 0.3, zt + base], 0, () => drift(b, 1.4, 0.22, 0.5));
  lampOn(b, own, [xt - s * 1.12, 1.95, zt + r(1.95) * 0.72], 0.4, -s * 0.5);
  queue(b, own, [xt + s * 1.5, 0, -0.35], [s * (w / 2 - 0.4), 0, -0.9], 5);
  own.extra(b, 0.3, () => b.at([xt - s * (w * 0.32), 0, -1.6], 0, () => pot(b, 0.26, 0.45, dress.roof === HUE.copper ? HUE.tile : dress.roof, alive ? 'agave' : 'none')));
  vine(b, own, [[s * w * 0.42, 0.2, zt - 0.25], [s * w * 0.36, 0.9, zt - 0.25], [s * w * 0.25, 1.05, zt - 0.2], [xt + s * r(1.6) * 0.98, 1.5, zt + 0.1]], 0.35, 0.3);
}

/** A barrel as long as a street on its arcade. Its wood has drunk so long that it has taken root again: it is in leaf as high as the water goes. */
function barrel(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, { alive, dress, wood } = own, s = side(b), R = Math.min(1.6, 1.0 + w * 0.06), long = w - 0.7, foot = 1.5 + floors * 0.42, d = 1.75, zc = -d / 2 - 0.45, front = new Front(b, own), yc = foot + R - 0.35, n = w > 7.5 ? 3 : 2, bay = (w - 0.6) / n;
  const gh = R * 1.55, gx = s * long * 0.13, gz = R + 0.2;
  const r = (x: number) => R * (1 - 0.15 * ((2 * x) / long) ** 2), spring = foot - 0.55;
  for (let k = 0; k < n; k++) front.hole({ flat: archway(bay - 0.72, spring - 0.12, 0, 0, Math.min(0.75, (bay - 0.72) / 2)), at: [(k - (n - 1) / 2) * bay, -0.05, zc + d / 2], deep: n > 2 && k === (s > 0 ? n - 1 : 0) ? d + 0.4 : d - 0.42, flare: 0.03 });
  front.raise([{ w, h: foot + 0.12, d, at: [0, 0, zc], round: 0.22, batter: 0.16 }], { cut: [cylinder(R + 0.03, long + 0.4, 0.02).at(-long / 2 - 0.2, yc, zc, 0, 0, -Math.PI / 2)], cell: 0.09, reveal: own.wall, more: Array.from({ length: n + 1 }, (_, k) => box(0.62, foot * 0.5, 0.5, 0.12).at((k - n / 2) * bay * 0.985, 0, zc + d / 2 + 0.05)) });

  // --- Staves: dark as high as they are wet.
  const count = 24, level = alive ? 0.18 : -0.86, yl = level * R;
  b.at([0, yc, zc], 0, () => {
    for (let k = 0; k < count; k++) {
      const stripe = k === 9 ? HUE.mended : Math.floor(k / 2) % 2 ? toward(dress.bright === HUE.water ? HUE.red : dress.bright, 0x9a3a2a, 0.25) : toward(HUE.ivory, 0xc99a68, 0.25), a0 = (k / count) * TAU, a1 = ((k + 1) / count) * TAU - 0.012, h = Math.sin((a0 + a1) / 2) * R, wet = h < yl, odd = k === 9, out = b.between(-0.012, 0.016), e0 = b.between(-0.05, 0.03), e1 = b.between(-0.05, 0.03);
      b.sheet((u, v) => { const x = lerp(-long / 2 - e0, long / 2 + e1, u), a = lerp(a0, a1, v), q = r(x) + out; return [x, Math.sin(a) * q, Math.cos(a) * q]; }, 9, 2, 0.05, { color: tinted(b, toward(alive ? stripe : toward(stripe, 0xb3946e, 0.4), 0x4a2c1e, wet ? 0.42 : 0.06), 0.08), kind: 'wood', wear: 0.3 });
    }
    for (const x of [-0.47, -0.24, 0.02, 0.27, 0.47]) { const broken = !alive && x === 0.27; b.at([x * long, broken ? -0.12 : 0, 0], 0, () => b.at([0, 0, 0], 0, () => strap(b, r(x * long) + 0.03, 0.12, { ...IRON, wear: 0.35 }, 12), 0, -Math.PI / 2 + (broken ? 0.06 : 0))); }
    // Its two heads, a hand inside.
    for (const q of [-1, 1]) b.at([q * (long / 2 - 0.12), 0, 0], q * Math.PI / 2, () => { const rh = r(long / 2) - 0.02, m = 9; for (let k = 0; k < m; k++) { const x0 = lerp(-rh, rh, k / m), x1 = lerp(-rh, rh, (k + 1) / m) - 0.012, h0 = Math.sqrt(Math.max(0, rh * rh - x0 * x0)), h1 = Math.sqrt(Math.max(0, rh * rh - x1 * x1)); b.slab([[x0, -h0], [x1, -h1], [x1, h1], [x0, h0]], 0.05, { color: tinted(b, 0x9a6b42, 0.12), kind: 'wood', wear: 0.12, bevel: 0.008 }); } b.at([0, 0, 0.05], 0, () => { b.slab([[-rh * 0.95, -0.09], [rh * 0.95, -0.09], [rh * 0.95, 0.09], [-rh * 0.95, 0.09]], 0.06, { ...wood, bevel: 0.012 }); b.at([0, 0, 0.06], 0, () => b.lathe([[rh * 0.36, 0], [rh * 0.34, 0.03], [0, 0.035]], 18, painted(own)), Math.PI / 2); b.at([0, 0, 0.092], 0, () => b.lathe([[rh * 0.22, 0], [rh * 0.2, 0.02], [0, 0.022]], 16, { color: HUE.ivory, kind: 'metal', wear: 0.15 }), Math.PI / 2); }); });

    // --- It drank so long that it buds: out of the joints, as high as the water goes and not higher.
    const on = (x: number, a: number, off = 0): P3 => { const q = r(x) + off; return [x, Math.sin(a) * q, Math.cos(a) * q]; }, wetA = Math.round((Math.asin(level) / TAU) * count) * (TAU / count);
    if (alive) for (let k = 0, m = own.some(13, 5); k < m; k++) b.apart(() => {
      const x = lerp(-long / 2 + 0.42, long / 2 - 0.42, (k + b.between(0.2, 0.8)) / m), a = wetA - (k % 3 === 2 ? TAU / count : 0), up = b.between(0.3, 0.7), lean = b.between(-0.14, 0.14), from = on(x, a, 0.0), p1: P3 = [x + lean * 0.3, from[1] + up * 0.28, from[2] + 0.17], p2: P3 = [x + lean, from[1] + up, from[2] + 0.2 + b.between(-0.04, 0.06)]; if (Math.abs(x - gx) < 0.3) return;
      b.at(from, 0, () => { b.at([0, 0, 0], 0, () => b.lathe([[0.1, -0.03], [0.085, 0.015], [0.04, 0.06], [0, 0.065]], 9, { color: 0x9a7048, kind: 'wood', wear: 0.1, ghost: true }), 0, 0, [1.5, 1, 0.7]); }, Math.PI / 2 - a); b.tube(curve([from, p1, p2], 8), (t) => 0.036 - 0.024 * t, 6, { color: 0x6f6a34, kind: 'wood', ghost: true });
      for (let j = 0; j < 9; j++) { const t = 0.35 + (j / 8) * 0.65, q = t < 0.5 ? t * 2 : 1, c: P3 = [lerp(p1[0], p2[0], (t - 0.35) / 0.65), lerp(p1[1], p2[1], (t - 0.35) / 0.65), lerp(p1[2], p2[2], (t - 0.35) / 0.65)]; b.blade(c, j * 2.4, lerp(-0.1, 0.9, (t - 0.35) / 0.65), 0.24 * q + 0.03, 0.13, 0.5, HUE.deep, j > 5 ? HUE.young : HUE.leaf, 3); } if (k % 4 === 1) for (let j = 0; j < 3; j++) b.blade(p2, j * 2.1, 0.6, 0.13, 0.12, 0.3, HUE.fuchsia, HUE.fuchsiaLight, 2);
    });
    // --- The glass that tells, and beside it what it has told: one line a summer, its year in notches.
    b.at([gx, -R * 0.84, 0], 0, () => { b.at([0, 0, gz], 0, () => gauge(b, 0.13, gh, (yl + R * 0.84) / gh, alive, 0)); for (const [y, a] of [[-0.02, Math.asin(-0.84)], [gh + 0.24, Math.asin(Math.min(0.95, (gh + 0.24) / R - 0.84))]] as const) b.tube([[0, y, gz], [0, y, Math.cos(a) * r(gx) - 0.1]], 0.05, 8, BRASS); b.at([0, 0, gz], 0, () => b.lathe([[0, -0.1], [0.1, -0.08], [0.16, -0.02], [0.16, 0.03], [0.12, 0.05]], 14, BRASS)); });
    for (let k = 0; k < 6; k++) { const a = Math.asin(lerp(0.86, Math.max(level, 0.1) + 0.07, (k / 5) ** 0.8)), from = gx - s * (0.32 + 0.05 * k), len = b.between(0.7, 1.5); b.tube(Array.from({ length: 8 }, (_, q) => on(from - s * (q / 7) * len, a + 0.012 * Math.sin(q * 1.7 + k), 0.012)), 0.017, 5, { color: 0x4a3226, kind: 'plain', wear: 0.3, ghost: true }); for (let j = 0; j < 2 + (k % 3); j++) b.at(on(from - s * (0.06 + j * 0.055), a + 0.055, 0.03), 0, () => b.box(0.018, 0.075, 0.01, { color: 0x4a3226, kind: 'plain', bevel: 0, ghost: true }), -a); }
    // --- On its back: a walk, a hatch, a leaf of copper for what falls.
    b.at([0, R * 0.985, 0], 0, () => {
      for (const q of [-0.4, -0.13, 0.14, 0.4]) beam(b, [q * long, 0.08, -0.55], [q * long, 0.08, 0.55], 0.12, 0.18, wood);
      b.at([0, 0.14, 0], 0, () => { floorboards(b, long * 0.86, 0.95, wood); guard(b, [[-long * 0.42, 0, -0.42], [long * 0.42, 0, -0.42]], 0.7, wood, 1.2); });
      b.at([-s * long * 0.2, 0.14, 0.02], 0, () => { b.lathe([[0.4, 0], [0.42, 0.24], [0.36, 0.26], [0.34, 0.05]], 16, IRON); b.at([0, 0.27, -0.36], 0, () => b.at([0, 0, 0.36], 0, () => b.lathe([[0, -0.03], [0.42, -0.03], [0.45, 0], [0.44, 0.04], [0, 0.07]], 16, { ...wood, color: toward(wood.color, 0x9a6b42, 0.5) })), alive ? -1.0 : -0.1); });
      b.at([s * long * 0.34, 0.14, -0.1], 0, () => { b.tube([[0, 0, 0], [s * 0.1, 0.8, 0], [0, 1.35, 0]], (t) => 0.1 - 0.04 * t, 9, wood); b.at([0, 1.33, 0], -s * Math.PI / 2, () => { b.lathe([[0.06, -0.12], [0.1, -0.05], [0.1, 0.05], [0, 0.1]], 10, BRASS); copperBlade(b, long * 0.54 - 0.1, 1.35, { lift: 0.4, droop: alive ? 0.62 : 0.85, cup: 0.22, alive }); }); });
    });
  });
  // It stands clear of the belly, held by two hooks; the last steps are irons driven in the staves.
  { const xl = s * (long * 0.47 - 0.42), tilt = 0.16, off = r(xl) + 0.2, zAt = (y: number) => zc + (off - (y - yc) * Math.sin(tilt)) / Math.cos(tilt), yt = yc + R * 0.62; ladder(b, [xl, 0, zAt(0)], [xl, yt, zAt(yt)], 0.46, wood);
    for (const e of [-1, 1]) b.tube([[xl + e * 0.23, yc + 0.2, zAt(yc + 0.2)], [xl + e * 0.23, yc + 0.24, zc + r(xl) * 0.98]], 0.022, 6, IRON); for (let k = 0; k < 4; k++) { const a = 0.72 + k * 0.22, q = r(xl), at = (e: number, o: number): P3 => [xl + e * 0.17, yc + Math.sin(a) * (q + o), zc + Math.cos(a) * (q + o)]; b.tube([at(-1, -0.02), at(-1, 0.13), at(1, 0.13), at(1, -0.02)], 0.016, 5, IRON); } }

  // --- Under it is the best shade of the town: taps, a bench worn at one place, jars.
  const ym = spring + 0.02, zm = zc + d / 2 + 0.2;
  for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * bay; if (k === (s > 0 ? n - 1 : 0) && n > 2) { b.at([x, 0, zc - 0.1], 0, () => { b.at([0, 0.42, 0], 0, () => b.box(bay - 1.0, 0.09, 0.5, { ...wood, bevel: 0.02, soft: true })); for (const q of [-1, 1]) b.at([q * (bay / 2 - 0.8), 0, 0], 0, () => b.box(0.2, 0.42, 0.42, { ...STONEWORK, bevel: 0.03 })); own.extra(b, 0.3, () => b.at([0.5, 0, 0.75], 0, () => stool(b, 0.36, 0.17))); }); continue; }
    b.at([x, 0, zc + d / 2 - 0.12], 0, () => basin(b, bay - 1.0, 0.78, 0.5, STONEWORK, alive));
    for (const q of bay > 2.4 ? [-0.32, 0.32] : [0]) { b.tube([[x + q, ym, zm], [x + q, 1.0, zm]], 0.05, 9, BLUE); tap(b, [x + q, 1.03, zm + 0.02], 1.3); if (alive && q <= 0) trickle(b, [x + q, 0.9, zm + 0.23], 0.45, 0.025); } }
  // One pipe for all of them, out of the belly, along the crown of the arches.
  const xs = -s * (w / 2 - 0.62); pipe(b, [[xs, yc - R * 0.35, zc + r(xs) * 0.9], [xs, yc - R * 0.35, zm], [xs, ym, zm], [s * ((n > 2 ? 0 : 0.5) * bay + 0.42), ym, zm]], 0.1, painted(own, HUE.water), { every: 1.6, mended: 3 }); b.at([xs, (yc - R * 0.35 + ym) / 2 + 0.02, zm + 0.1], 0, () => valve(b, 0.2, 0.12)); for (let k = 0; k <= n; k++) { const x = (k - n / 2) * bay * 0.97; if (s * x < s * ((n > 2 ? 0.2 : 0.5) * bay) + 0.3 && Math.abs(x) < w / 2 - 0.7) b.at([x, ym, zm - 0.12], 0, () => b.box(0.09, 0.3, 0.2, IRON)); }
  const lx = (0.5 - n / 2) * bay + bay / 2; lampOn(b, own, [n % 2 ? lx : 0, ym + 0.28, zc + d / 2 + 0.02], 0.55); lampOn(b, own, [gx + s * 0.42, yc + R * 0.62, zc + R * 0.76], 0.42); if (alive) b.lamp([gx + s * 0.4, yc + R * 0.4, zc + R + 0.7], 3.2, 0.8); b.lamp([0, spring - 0.3, zc], 6, alive ? 0.7 : 0);
  queue(b, own, [-s * (w / 2 - 0.5), 0, 0.35], [s * w * 0.06, 0, 0.15], 6);
  if (!alive) b.at([0, 0, -0.2], 0, () => drift(b, w * 0.7, 0.3, 0.9));
}

/** The town reads its water from the road, and it goes down. */
export const TYPE: Typology = {
  name: 'Château d’eau', floors: [2, 4], width: [6, 10], deep: 5.5, matters: ['adobe', 'stone', 'brick', 'lime'], dresses: ['petals', 'pistil', 'belt', 'under', 'edge', 'harbour'],
  plans: ['Le tambour', 'Le calice', 'La citerne couchée'],
  draw(b, own) { [drum, calyx, barrel][own.plan](b, own); },
};
