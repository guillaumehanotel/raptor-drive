import { tinted } from '../../architecture/clay/masonry';
import { archway, box, cylinder, lathe } from '../../architecture/clay/sdf';
import { curve, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { branch, climber, foliage, HUE, lantern, pot, valve } from '../../quarter/fittings';
import { trickle } from '../../quarter/parts-C';
import { drift, tap } from '../../quarter/parts-d';
import { copperLeaf, pool, stool } from '../../quarter/parts-e';
import { basin, beam, BLUE, BRASS, floorboards, guard, hoopwall, IRON, ladder, leak, lerp, mast, painted, pipe, side, strap, TAU, toward, trunk, urn } from '../civic';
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
const marks = (b: Builder, r: number, y: (t: number) => number, count: number, a0: number, step: number, color: number): void => { for (let k = 0; k < count; k++) { const a = a0 + step * k, h = y(k / (count - 1)); b.sheet((u, v) => { const q = a + (u - 0.5) * 0.17, w = r + 0.024; return [Math.sin(q) * w, h + (v - 0.5) * 0.055 + 0.012 * Math.sin(u * 5 + k), Math.cos(q) * w]; }, 3, 1, 0.006, { color, kind: 'plain', wear: 0.2, ghost: true }); } };

/** A striped drum on six legs under a hat of copper. A float hangs outside: the street reads the level from afar. */
function drum(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, { alive, dress, wood } = own, s = side(b), R = Math.min(2.05, w * 0.235), foot = 1.25 + floors * 0.95, H = 2.7, xt = -s * (w / 2 - R - 0.55), zt = -R - 0.35, hw = w - R * 2 - 0.75, front = new Front(b, own);
  // The hut of the one who counts.
  const hh = 2.45, xh = s * (w / 2 - hw / 2), hd = 2.7;
  if (hw > 1.6) {
    front.door({ at: [xh + s * (hw / 2 - 0.72), 0, -0.5], frame: true, ajar: alive ? 0.4 : 0.1 }); if (hw > 2.6) front.window({ at: [xh - s * (hw / 2 - 0.8), 1.0, -0.5], leaves: true, pot: 0.3 });
    front.window({ at: [xh + s * hw / 2, 1.0, -1.9], yaw: s * Math.PI / 2, top: 'arch' }).window({ at: [xh, 1.1, -0.5 - hd], yaw: Math.PI, w: 0.5, h: 0.6 });
    front.raise([{ w: hw, h: hh + 0.3, d: hd, at: [xh, 0, -0.5 - hd / 2], round: 0.34, batter: 0.16, parapet: [0.3, 0.3], worn: 0.5 }], { cell: 0.09 });
    b.at([xh + s * (hw / 2 - 0.72) - 0.6, 0, -0.18], 0, () => b.at([0.6, 0, 0], 0.02, () => b.box(1.15, 0.13, 0.42, { ...STONEWORK, bevel: 0.03, soft: true })));
    lampOn(b, own, [xh + s * (hw / 2 - 1.32), 2.05, -0.5]);
    own.extra(b, 0.35, () => b.at([xh + s * hw * 0.2, hh, -1.2], 0, () => pot(b, 0.24, 0.4, dress.roof === HUE.copper ? HUE.tile : dress.roof, alive ? 'agave' : 'none')));
  }

  b.at([xt, 0, zt], 0, () => {
    // --- Six legs, none of the same tree, on six stones.
    for (let k = 0; k < 6; k++) {
      const a = ((k + 0.5) / 6) * TAU, x = Math.sin(a), z = Math.cos(a), out = R * 1.2;
      b.at([x * out, -0.2, z * out], a, () => b.box(0.62, 0.48, 0.62, { ...STONEWORK, color: tinted(b, HUE.pale, 0.1), bevel: 0.05, soft: true }));
      trunk(b, [x * out, 0.24, z * out], [x * R * 0.86, foot - 0.18, z * R * 0.86], 0.155, wood, 0);
      if (k % 3 !== 2) { // Braces, bolted where they cross; the third pair was burnt one winter.
        const a2 = ((k + 1.5) / 6) * TAU, at = (q: number, t: number): P3 => { const o = R * lerp(1.2, 0.86, t) + 0.08; return [Math.sin(q) * o, lerp(0.24, foot - 0.18, t), Math.cos(q) * o]; };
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
    marks(b, R * 1.035, (t) => lerp(y0 + H * 0.88, y0 + H * 0.12, t ** 0.8), 10, ag + s * 0.26, s * 0.075, alive ? 0x3a2c26 : 0x6f5f50);
    // --- The way up, along a leg.
    const al = -s * 0.62; ladder(b, [Math.sin(al) * R * 1.6, 0, Math.cos(al) * R * 1.6], [Math.sin(al) * R * 1.12, y0 + H * 0.98, Math.cos(al) * R * 1.12], 0.46, wood);

    // --- What comes down: a pipe, a wheel to open it, a stone to fill a jar on.
    pipe(b, [[0.1, foot + 0.02, R * 0.3], [0.1, 1.25, R * 0.3], [0.1, 1.25, R * 0.98], [0.1, 0.98, R * 0.98]], 0.12, painted(own, HUE.water), { every: 1.4, mended: 2 });
    b.at([0.1, 1.38, R * 0.62], 0, () => b.at([0, 0, 0], 0, () => valve(b, 0.24, 0.16), -Math.PI / 2));
    beam(b, [0.1, 0.1, R * 0.5], [0.1, 1.12, R * 0.5], 0.14, 0.14, wood);
    b.at([0.1, 0, R * 0.66], 0, () => basin(b, 2.2, 0.8, 0.46, STONEWORK, alive));
    if (alive) trickle(b, [0.1, 0.96, R * 0.98], 0.58, 0.045);
    else b.at([0.2, 0.3, R * 0.9], 0, () => drift(b, 1.7, 0.2, 0.5));
    // --- A leak nobody mends: it is the only garden of the street.
    const aL = -s * 1.35, xl = Math.sin(aL) * R, zl = Math.cos(aL) * R;
    if (alive) leak(b, [xl * 1.02, y0 - 0.12, zl * 1.02], foot - 0.5);
    own.extra(b, 0.15, () => { if (alive) { foliage(b, [{ at: [xl, 0.3, zl], r: 0.42 }, { at: [xl * 0.75, 0.22, zl + 0.45], r: 0.34 }, { at: [xl * 1.05, 0.22, zl - 0.5], r: 0.32 }], { leaf: 0.2, flower: 0.18 }); climber(b, [[Math.sin(aL + 0.31) * R * 1.2, 0.3, Math.cos(aL + 0.31) * R * 1.2], [Math.sin(aL + 0.31) * R * 1.02, foot * 0.55, Math.cos(aL + 0.31) * R * 1.02], [Math.sin(aL + 0.2) * R * 0.98, foot - 0.1, Math.cos(aL + 0.2) * R * 0.98], [Math.sin(aL - 0.1) * R * 1.12, foot + 0.35, Math.cos(aL - 0.1) * R * 1.12]], { r: 0.24, hang: 0.5, flower: 0.25 }); } });
  });
  queue(b, own, [xt + s * 1.5, 0, 0.2], [xh + s * hw * 0.05, 0, 0.35], 6);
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
    for (let k = 0; k < 7; k++) b.apart(() => { const a = (k / 7) * TAU + 0.2, open = alive ? b.between(0.36, 0.62) : k % 3 === 1 ? -0.75 : b.between(0.95, 1.15), long = b.between(2.0, 2.5) * (R / 2.1); b.at([Math.sin(a) * (R - 0.18), 0, Math.cos(a) * (R - 0.18)], a, () => { b.at([0, 0, 0], 0, () => copperLeaf(b, long, 1.55 * (R / 2.1), { lift: 0.32, droop: 0.42, cup: 0.2, color: alive ? HUE.copper : 0x8fa08a, under: alive ? 0x4f9683 : 0x7d7a62 }), -open); beam(b, [0, -0.2, 0.04], [0, 0.1 + Math.sin(open) * long * 0.42, Math.max(0.1, Math.cos(open) * long * 0.42)], 0.06, 0.07, IRON); }); });
    if (alive) b.at([0, 0.35, 0], 0, () => mast(b, 0.5, 0.05, wood));
  });

  // --- The stair round the shaft: every one has gone up to look, nobody all the way.
  const steps = Math.round((high + 0.1) / 0.235), a0 = s * 0.92;
  for (let k = 0; k < steps; k++) { const y = (k + 1) * 0.235, a = a0 + s * k * 0.235, q = r(y); if (!alive && (k === 9 || k === 10)) continue; b.at([xt + Math.sin(a) * (q + 0.24), y - 0.15, zt + Math.cos(a) * (q + 0.24)], a, () => { b.box(0.4 + 0.05 * (k % 2), 0.15, 0.78, { ...STONEWORK, color: tinted(b, k < steps * 0.4 ? 0xd9c093 : HUE.pale, 0.08), bevel: 0.03, soft: true }); }, b.between(-0.02, 0.02), b.between(-0.03, 0.03)); }
  const rail = Array.from({ length: 18 }, (_, k) => { const t = k / 17, y = lerp(0.4, high, t), a = a0 + s * (y / 0.235) * 0.235; return [xt + Math.sin(a) * (r(y) + 0.06), y + 0.85, zt + Math.cos(a) * (r(y) + 0.06)] as P3; });
  b.tube(curve(rail, 40), 0.022, 5, { color: 0xb99a66, kind: 'straw', ghost: true });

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
  const r = (x: number) => R * (1 - 0.15 * ((2 * x) / long) ** 2), spring = foot - 0.55;
  for (let k = 0; k < n; k++) front.hole({ flat: archway(bay - 0.72, spring, 0, 0, Math.min(0.75, (bay - 0.72) / 2)), at: [(k - (n - 1) / 2) * bay, -0.05, zc + d / 2], deep: n > 2 && k === (s > 0 ? n - 1 : 0) ? d + 0.4 : d - 0.42, flare: 0.03 });
  front.raise([{ w, h: foot + 0.12, d, at: [0, 0, zc], round: 0.22, batter: 0.16 }], { cut: [cylinder(R + 0.03, long + 0.4, 0.02).at(-long / 2 - 0.2, yc, zc, 0, 0, -Math.PI / 2)], cell: 0.09, reveal: own.wall, more: Array.from({ length: n + 1 }, (_, k) => box(0.62, foot * 0.5, 0.5, 0.12).at((k - n / 2) * bay * 0.985, 0, zc + d / 2 + 0.08)) });

  // --- Staves: dark as high as they are wet.
  const count = 24, level = alive ? 0.18 : -0.86, yl = level * R;
  b.at([0, yc, zc], 0, () => {
    for (let k = 0; k < count; k++) {
      const a0 = (k / count) * TAU, a1 = ((k + 1) / count) * TAU - 0.012, h = Math.sin((a0 + a1) / 2) * R, wet = h < yl, odd = k === 4 || k === 15, out = b.between(-0.012, 0.016), e0 = b.between(-0.05, 0.03), e1 = b.between(-0.05, 0.03);
      b.sheet((u, v) => { const x = lerp(-long / 2 - e0, long / 2 + e1, u), a = lerp(a0, a1, v), q = r(x) + out; return [x, Math.sin(a) * q, Math.cos(a) * q]; }, 9, 2, 0.05, { color: tinted(b, odd ? toward(dress.door, 0x9a6b42, 0.25) : wet ? 0x7a4a2c : alive ? 0xb07a48 : 0xb3946e, 0.12), kind: 'wood', wear: 0.12 });
    }
    for (const x of [-0.47, -0.24, 0.02, 0.27, 0.47]) { const broken = !alive && x === 0.27; b.at([x * long, broken ? -0.12 : 0, 0], 0, () => b.at([0, 0, 0], 0, () => strap(b, r(x * long) + 0.03, 0.12, { ...IRON, wear: 0.35 }, 12), 0, -Math.PI / 2 + (broken ? 0.06 : 0))); }
    // Its two heads, a hand inside.
    for (const q of [-1, 1]) b.at([q * (long / 2 - 0.12), 0, 0], q * Math.PI / 2, () => { const rh = r(long / 2) - 0.02, m = 9; for (let k = 0; k < m; k++) { const x0 = lerp(-rh, rh, k / m), x1 = lerp(-rh, rh, (k + 1) / m) - 0.012, h0 = Math.sqrt(Math.max(0, rh * rh - x0 * x0)), h1 = Math.sqrt(Math.max(0, rh * rh - x1 * x1)); b.slab([[x0, -h0], [x1, -h1], [x1, h1], [x0, h0]], 0.05, { color: tinted(b, 0x9a6b42, 0.12), kind: 'wood', wear: 0.12, bevel: 0.008 }); } b.at([0, 0, 0.05], 0, () => { b.slab([[-rh * 0.95, -0.09], [rh * 0.95, -0.09], [rh * 0.95, 0.09], [-rh * 0.95, 0.09]], 0.06, { ...wood, bevel: 0.012 }); b.at([0, 0, 0.06], 0, () => b.lathe([[rh * 0.36, 0], [rh * 0.34, 0.03], [0, 0.035]], 18, painted(own)), Math.PI / 2); b.at([0, 0, 0.092], 0, () => b.lathe([[rh * 0.22, 0], [rh * 0.2, 0.02], [0, 0.022]], 16, { color: HUE.ivory, kind: 'metal', wear: 0.15 }), Math.PI / 2); }); });

    // --- It buds along the water line.
    if (alive) own.extra(b, 0.05, () => { const m = own.some(9, 4); for (let k = 0; k < m; k++) b.apart(() => { const x = lerp(-0.44, 0.44, (k + b.between(0.2, 0.8)) / m) * long, a = Math.asin(level) + b.between(-0.75, 0.0), q = r(x), at: P3 = [x, Math.sin(a) * q, Math.cos(a) * q], up = b.between(0.4, 1.0); branch(b, [at, [x + b.between(-0.15, 0.15), at[1] + up * 0.35, at[2] + 0.32], [x + b.between(-0.3, 0.3), at[1] + up, at[2] + 0.42 + b.between(0, 0.2)]], 0.045, 0.9); }); foliage(b, Array.from({ length: own.some(5, 2) }, (_, k) => ({ at: [lerp(-0.42, 0.4, ((k * 0.618) % 1)) * long, yl - 0.1 * (k % 3), r(0) * 0.98] as P3, r: 0.24 })), { leaf: 0.17, flower: 0.22 }); });
    // --- On its back: a walk, a hatch, a leaf of copper for what falls.
    b.at([0, R * 0.985, 0], 0, () => {
      for (const q of [-0.4, -0.13, 0.14, 0.4]) beam(b, [q * long, 0.08, -0.55], [q * long, 0.08, 0.55], 0.12, 0.18, wood);
      b.at([0, 0.14, 0], 0, () => { floorboards(b, long * 0.86, 0.95, wood); guard(b, [[-long * 0.42, 0, -0.42], [long * 0.42, 0, -0.42]], 0.7, wood, 1.2); });
      b.at([-s * long * 0.2, 0.14, 0.02], 0, () => { b.lathe([[0.4, 0], [0.42, 0.24], [0.36, 0.26], [0.34, 0.05]], 16, IRON); b.at([0, 0.27, -0.36], 0, () => b.at([0, 0, 0.36], 0, () => b.lathe([[0, -0.03], [0.42, -0.03], [0.45, 0], [0.44, 0.04], [0, 0.07]], 16, { ...wood, color: toward(wood.color, 0x9a6b42, 0.5) })), alive ? -1.0 : -0.1); });
      b.at([s * long * 0.16, 0.14, 0], 0, () => { mast(b, 1.0, 0.07, wood); for (const [a, q] of [[0.4, 1.35], [2.3, 1.2], [4.4, 1.3]]) b.at([0, 0.86, 0], a, () => copperLeaf(b, q, 0.95, { lift: 0.5, droop: alive ? 0.25 : 0.75, cup: 0.24, color: alive ? HUE.copper : 0x8fa08a, under: alive ? 0x4f9683 : 0x7d7a62 })); });
    });
  });
  ladder(b, [s * (w / 2 - 0.9), 0, zc + d / 2 + 0.95], [s * (w / 2 - 1.05), yc + R * 0.9, zc + R * 0.7], 0.48, wood);

  // --- Under it is the best shade of the town: taps, a bench worn at one place, jars.
  const ys = foot - 0.02;
  for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * bay; if (k === (s > 0 ? n - 1 : 0) && n > 2) { b.at([x, 0, zc - 0.1], 0, () => { b.at([0, 0.42, 0], 0, () => b.box(bay - 1.0, 0.09, 0.5, { ...wood, bevel: 0.02, soft: true })); for (const q of [-1, 1]) b.at([q * (bay / 2 - 0.8), 0, 0], 0, () => b.box(0.2, 0.42, 0.42, { ...STONEWORK, bevel: 0.03 })); own.extra(b, 0.3, () => b.at([0.5, 0, 0.75], 0, () => stool(b, 0.36, 0.17))); }); continue; }
    b.at([x, 0, zc - 0.25], 0, () => basin(b, bay - 1.15, 0.72, 0.5, STONEWORK, alive));
    for (const q of bay > 2.4 ? [-0.32, 0.32] : [0]) { b.tube([[x + q, ys + 0.1, zc + 0.1], [x + q, 1.05, zc + 0.1]], 0.05, 9, BLUE); tap(b, [x + q, 1.08, zc + 0.12], 1.3); if (alive && q <= 0) trickle(b, [x + q, 0.95, zc + 0.33], 0.55, 0.02); } }
  const lx = (0.5 - n / 2) * bay + bay / 2; lampOn(b, own, [n % 2 ? lx : 0, spring + 0.32, zc + d / 2 + 0.05], 0.38); b.lamp([0, spring - 0.3, zc], 6, alive ? 0.7 : 0);
  queue(b, own, [-s * (w / 2 - 0.5), 0, 0.35], [s * w * 0.06, 0, 0.15], 6);
  if (!alive) b.at([0, 0, -0.2], 0, () => drift(b, w * 0.7, 0.3, 0.9));
}

/** The town reads its water from the road, and it goes down. */
export const TYPE: Typology = {
  name: 'Château d’eau', floors: [2, 4], width: [6, 10], deep: 5.5, matters: ['adobe', 'stone', 'brick', 'lime'], dresses: ['petals', 'pistil', 'belt', 'under', 'edge', 'harbour'],
  plans: ['Le tambour', 'Le calice', 'La citerne couchée'],
  draw(b, own) { [drum, calyx, barrel][own.plan](b, own); },
};
