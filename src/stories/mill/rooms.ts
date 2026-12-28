import { course, stone, tinted } from '../../architecture/clay/masonry';
import { box, carve, cylinder, ellipsoid, fuse, rule, type Shape } from '../../architecture/clay/sdf';
import { bent, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { pipe } from '../../architecture/parts';
import { crate, HUE, jug, sack, sheaf, shelf, timber } from '../../quarter/fittings';
import { chain, chair, cup, table } from '../../quarter/parts-a';
import { rope } from '../../quarter/parts-b';
import { demijohn } from '../../quarter/parts-d';
import { earthBed, jar, pool, rug, stool } from '../../quarter/parts-e';
import { around, CEILING, CELLAR, CLOTH, HOLE, inner, lean, LEVER, RAMP, rampAt, SACK, SHAFT, STONES, VALVE, VAT, vault, WELL } from './plan';
import { TAU, upside } from './tower';

const WOOD: Look = { color: 0x7a4c2e, kind: 'wood', wear: 0.2 }, PALE: Look = { color: 0xeadcbd, kind: 'plain', wear: 0 };
const turnOf = (x: number, z: number) => { const a = Math.atan2(x, z); return a < 0 ? a + TAU : a; };
/** How to draw what hangs from a ceiling: its floor is up there. */
const nailed = (b: Builder, [x, y, z]: P3, yaw: number, draw: () => void) => b.at([x, y, z], yaw, draw, Math.PI);

/** Boards across a storey as he sees them from below: the floor he meant to walk on. */
function underside(b: Builder, y: number, skip: (x: number, z: number) => boolean): void {
  const R = inner(y) + 0.06, x0 = lean(y), wide = 0.42;
  for (let row = Math.ceil(-R / wide); row * wide < R; row++) {
    const x = (row + 0.5) * wide, half = Math.sqrt(Math.max(0, R * R - x * x));
    // By lengths, so that the holes stay open.
    for (let z = -half; z < half - 0.05;) { const long = Math.min(half - z, b.between(1.1, 1.9)), parts = Math.ceil(long / 0.55); let from = z; for (let p = 0; p <= parts; p++) { const at = z + (p / parts) * long, shut = p === parts || skip(x0 + x, z + ((p + 0.5) / parts) * long); if (shut) { if (at - from > 0.06) b.at([x0 + x, y, (from + at) / 2], 0, () => b.box(wide - 0.012, 0.045, at - from - 0.012, { color: tinted(b, 0x8f6440, 0.12), kind: 'wood', wear: 0.18, bevel: 0.008, ghost: true })); from = at + long / parts; } } z += long; }
  }
}
/** A storey: lime above, which was a ceiling, its beams across the way. */
function storey(b: Builder, y: number, thick: number, holes: Shape[], beams: (x: number, z: number) => boolean): void {
  const R = inner(y) + 0.12, x0 = lean(y);
  b.clay(carve(0.03, cylinder(R, thick, 0.02).at(x0, y - thick, 0), ...holes).uneven(0.012, 0.9, 3), PALE, { cell: 0.11, error: 0.01, bump: 0.03, zones: [{ in: rule((x, _, z) => (Math.hypot(x - x0, z) < R - 0.35 ? 1 : -1) * 0.2 + 0.1 * Math.sin(x * 3 + z * 2), [-7, y - 1, -7, 7, y + 1, 7], 4), look: { color: 0xe6d6b0, kind: 'plain', wear: 0 } }] });
  for (let row = -3; row <= 3; row++) {
    const x = row * 1.42, half = Math.sqrt(R * R - x * x) - 0.05, step = 0.5;
    let from: number | null = null;
    for (let z = -half; z <= half + step; z += step) { const open = z <= half && beams(x0 + x, z); if (open && from === null) from = z; if (!open && from !== null) { if (z - step - from > 0.4) timber(b, [x0 + x, y - 0.03, from], [x0 + x, y - 0.03, z - step], 0.2, 0.17, { ...WOOD, color: 0x6b432b }); from = null; } }
  }
}
const inWell = (x: number, z: number, y: number, more = 0) => { const a = turnOf(x - lean(y), z), r = Math.hypot(x - lean(y), z); return a > WELL.from - more / 3 && a < WELL.to + more / 3 && r > WELL.in - more; };
const well = (): Shape => rule((x, y, z) => { const a = turnOf(x - lean(y), z), r = Math.hypot(x - lean(y), z); return Math.max(WELL.in - r, (WELL.from - a) * r, (a - WELL.to) * r) * 0.8; }, [-7, STONES - 1, -4, 0, STONES + 1, 4], 1.4);

/** The attic, which is the bottom. The vault, the lamp standing on its chain, the bed over the bed. */
export function attic(b: Builder): void {
  const R = inner(1) + 0.1;
  b.clay(rule((x, y, z) => { const r = Math.hypot(x - lean(0.5), z); return Math.max(r - R, (y - vault(r)) * 0.92, -0.35 - y); }, [-5.2, -0.4, -5.2, 5, 1.2, 5], 1.1).uneven(0.012, 0.8, 5), { color: 0xe2d2ae, kind: 'plaster', wear: 0.1 }, { cell: 0.09, error: 0.007, bump: 0.02 });
  // Its ribs meet at his feet.
  for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU + 0.15; b.tube(Array.from({ length: 7 }, (_, n) => { const r = 0.55 + (n / 6) * (R - 0.62); return [lean(0.5) + Math.sin(a) * r, vault(r) - 0.035, Math.cos(a) * r] as P3; }), 0.095, 8, { color: 0xb8623c, kind: 'terracotta', wear: 0.2 }); }
  b.at([lean(0.5), vault(0) - 0.02, 0], 0, () => b.lathe([[0.62, 0], [0.6, 0.07], [0.42, 0.1], [0.36, 0.16], [0.12, 0.18], [0, 0.18]], 20, { color: 0xc98f63, kind: 'stone', wear: 0.1 }));
  // The lamp of the vault: a chain that stands, by habit.
  b.at([lean(0.5), vault(0) + 0.14, 0], 0, () => {
    chain(b, [0, 0, 0], [0.03, 1.02, 0.02], 0.055);
    b.at([0.03, 1.0, 0.02], 0, () => {
      b.lathe([[0.03, 0], [0.09, 0.05], [0.05, 0.12], [0.12, 0.2], [0.04, 0.3]], 14, { color: HUE.brass, kind: 'metal', wear: 0.15, ghost: true });
      for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU, x = Math.sin(a), z = Math.cos(a); b.tube(bent([[0, 0.12, 0], [x * 0.3, 0.02, z * 0.3], [x * 0.46, 0.16, z * 0.46]], 0.1), 0.016, 6, { color: HUE.brass, kind: 'metal', ghost: true }); b.at([x * 0.46, 0.16, z * 0.46], 0, () => { b.lathe([[0.05, 0], [0.06, 0.02], [0, 0.02]], 10, { color: HUE.brass, kind: 'metal', ghost: true }); b.lathe([[0.022, 0.02], [0.022, 0.13], [0, 0.13]], 8, { color: 0xf2ead9, kind: 'plain', ghost: true }); b.at([0, 0.14, 0], 0, () => b.lathe([[0, 0], [0.022, 0.03], [0, 0.09]], 7, { color: HUE.light, kind: 'lamp', glow: 1, ghost: true })); }); }
    });
    b.lamp([0, 1.35, 0], 9.5, 1.5);
  });
  stairs(b);
  // What was fallen of the stairs, and the sacks he climbs on: one, two, and the slope.
  for (const [a, r, n, y] of [[2.42, 3.55, 0.85, 0], [2.78, 3.75, 0.95, 0], [2.92, 3.45, 0.85, 0.94], [2.86, 4.1, 0.85, 0.94]] as const) { const [x, , z] = around(a, r, 1); b.at([x, vault(r) - 0.02 + y, z], a * 3, () => { b.stamp(`mill big sack ${n}`, (s) => sack(s, n, 0xcbb187)); }); }
  // Solid steps under the sacks: a pile does not roll under him.
  for (const [a, r, h, w] of [[2.4, 3.55, 0.92, 1.35], [2.84, 3.72, 1.84, 1.6]] as const) { const [x, , z] = around(a, r, 1); b.at([x, vault(r), z], a, () => { b.stamp(`mill bale ${h}`, (s) => { s.clay(box(w, h - 0.1, 1.25, 0.16).uneven(0.04, 0.3, 4, 2), { color: 0xb99a6c, kind: 'cloth', wear: 0.2 }, { cell: 0.06, error: 0.008 }); for (const x1 of [-0.3, 0.3]) s.at([x1, 0, 0], 0, () => s.box(0.05, h - 0.075, 1.29, { color: 0x7a4c2e, kind: 'straw', bevel: 0.02, ghost: true })); }); }); }
  { const [x, , z] = around(2.16, 3.3, 1); b.at([x, 0.6, z], 0.6, () => course(b, 0.9, 0.24, 0.35, { color: 0xeadcbd, kind: 'plaster', wear: 0.2 }, { each: 0.45 })); }
  { const [x, , z] = around(1.98, 3.95, 1); b.at([x, 0.62, z], 1.9, () => stone(b, 0.9, 0.2, 0.34, { color: 0xd8c49b, kind: 'plaster', wear: 0.2 })); }
  // The sieve for flour, on its frame: a cloth stretched tight as a drum.
  b.at(CLOTH, 0, () => { for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) timber(b, [x * 0.92, -CLOTH[1] + 0.45, z * 0.78], [x * 0.92, 0.06, z * 0.78], 0.1, 0.1); for (const s of [-1, 1]) { timber(b, [-0.98, 0, s * 0.8], [0.98, 0, s * 0.8], 0.09, 0.1); timber(b, [s * 0.94, 0, -0.82], [s * 0.94, 0, 0.82], 0.09, 0.1); } b.sheet((u, v) => [(u - 0.5) * 1.84, 0.04 - 0.12 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI), (0.5 - v) * 1.56], 8, 7, 0.015, { color: 0xefe2c4, kind: 'cloth', wear: 0.1, ghost: true }); for (let k = 0; k < 8; k++) { const u = (k + 0.5) / 8 - 0.5; for (const s of [-1, 1]) b.at([u * 1.84, 0.05, s * 0.8], 0, () => b.lathe([[0.02, 0], [0.02, 0.03], [0, 0.035]], 6, { color: HUE.brass, kind: 'metal', ghost: true, fine: true })); } });
  // Over his head, the bedroom, as the plan had it.
  const y = STONES - 0.24;
  underside(b, y - 0.04, (x, z) => inWell(x, z, STONES, 0.15) || Math.hypot(x - SHAFT.x, z - SHAFT.z) < 0.55 || Math.hypot(x + 0.75, z - 1.35) < 0.5 || Math.hypot(x - SACK[0], z - SACK[2]) < 0.4);
  nailed(b, [2.35, y - 0.05, -1.7], 0.5, () => { b.at([0, 0, 0], 0, () => earthBed(b, 1.05, 1.95, 0.5, [0xa83a2c, 0xefd9ae, 0x3f7f78, 0xd9a441])); });
  nailed(b, [3.35, y - 0.05, 0.2], 1.4, () => { crate(b, 0.5, 0.4, 0.5); b.at([0, 0.5, 0], 0, () => { b.lathe([[0.07, 0], [0.09, 0.02], [0.02, 0.05], [0.02, 0.22]], 10, { color: HUE.brass, kind: 'metal', ghost: true }); b.at([0, 0.2, 0], 0, () => b.lathe([[0.13, 0], [0.07, 0.15]], 12, { color: HUE.light, kind: 'lamp', glow: 0.8, ghost: true })); }); });
  b.lamp([3.0, y - 0.8, 0.1], 5.5, 1.3);
  nailed(b, [1.0, y - 0.05, -3.4], 0.2, () => { chair(b, 0x3f7f78); });
  nailed(b, [2.2, y - 0.045, -2.95], 0.5, () => b.at([0, 0, 0], 0, () => b.at([0, 0.02, 0], 0, () => rug(b, 1.4, 0.95, [0xa83a2c, 0xd9a441, 0x3f7f78, 0xa83a2c]), -Math.PI / 2)));
  // Under it, where he really sleeps.
  b.at([2.55, vault(3), 1.55], 1.0, () => { b.clay(box(0.95, 0.26, 1.85, 0.12).uneven(0.03, 0.3, 2, 2), { color: 0xd8c49b, kind: 'cloth', wear: 0.2 }, { cell: 0.05, error: 0.006 }); b.at([0, 0.24, -0.62], 0, () => b.clay(box(0.6, 0.15, 0.36, 0.07).uneven(0.02, 0.2, 3), { color: 0xefe2c4, kind: 'cloth' }, { cell: 0.04, error: 0.005 })); b.sheet((u, v) => { const x = (u - 0.5) * 1.15; return [x, 0.3 - 1.2 * Math.max(0, Math.abs(x) - 0.4) ** 1.3 * 1.4 + 0.015 * Math.sin(v * 9 + u * 5), 0.85 - v * 1.05]; }, 14, 12, 0.03, { color: 0xa83a2c, kind: 'cloth', wear: 0.2, ghost: true }, { color: 0x7a2a20, kind: 'cloth', ghost: true }, (_, v) => (Math.floor(v * 6) % 2 ? 0xa83a2c : 0xefd9ae)); });
  // Shelves on the wall, upside down too; what was on them did not hold.
  { const a = 0.95; const [x, , z] = around(a, inner(2.6) - 0.02, 2.6); b.at([x, 2.6, z], a + Math.PI, () => upside(b, 0, () => shelf(b, 1.3, 0.32))); b.at([x * 0.9, vault(3.9), z * 0.9], a, () => { b.stamp('mill jar', (s) => jar(s, 0.5, 0x3b4a9a)); b.at([-0.5, 0, -0.1], 0, () => jug(b, 0.3)); b.at([0.55, 0, 0.1], 0.6, () => sheaf(b, 16, 0.7, 0.28)); }); }
}

/** The stairs, by the wrong side: a slope of lime to walk on, the teeth of the steps below, and the rail which hangs. */
function stairs(b: Builder): void {
  const x0 = lean(5), out = inner(5) + 0.35, rise = 0.21, per = (RAMP.to - RAMP.foot) / ((STONES - 0.75) / rise), tooth = (a: number) => rampAt(RAMP.from + Math.floor((a - RAMP.from) / per) * per) - 0.3;
  const slab = rule((x, y, z) => { const a = turnOf(x - x0, z), r = Math.hypot(x - x0, z); return Math.max((y - rampAt(a)) * 0.86, Math.min((tooth(a) - y), 0.6), RAMP.in - r, r - out, (RAMP.from - a) * r, (a - RAMP.to - 0.02) * r) * 0.85; }, [-5.6, 2.6, -5.4, 0.6, STONES + 0.05, 3.2], 1.5);
  b.clay(slab, { color: 0xe6d6b2, kind: 'plaster', wear: 0.12 }, { cell: 0.075, error: 0.008, bump: 0.03, zones: [{ in: rule((x, y, z) => y - tooth(turnOf(x - x0, z)) - 0.1, [-5.6, 2.4, -5.4, 0.6, 7, 3.2], 3), look: { color: 0xb8623c, kind: 'terracotta', wear: 0.2 } }] });
  const n = 16, rail: P3[] = [];
  for (let k = 0; k <= n; k++) { const a = RAMP.from + 0.06 + (k / n) * (RAMP.to - RAMP.from - 0.12), r = RAMP.in + 0.08, x = x0 + Math.sin(a) * r, z = Math.cos(a) * r, y = tooth(a); rail.push([x, y - 0.78, z]); if (k % 2 === 0) b.tube([[x, y + 0.04, z], [x, y - 0.78, z]], 0.024, 6, { color: 0x3f7f78, kind: 'wood', wear: 0.2, ghost: true }); }
  b.tube(rail, 0.045, 7, { color: 0x7a4c2e, kind: 'wood', wear: 0.25, ghost: true });
  // Where it is broken, brick shows.
  const [x, , z] = around(RAMP.from + 0.02, 3.9, 3.1); b.at([x, rampAt(RAMP.from) - 0.24, z], RAMP.from - Math.PI / 2, () => { for (let k = 0; k < 5; k++) b.at([b.between(-0.5, 0.5), b.between(-0.05, 0.08), b.between(-0.02, 0.1)], b.between(-0.3, 0.3), () => b.box(0.2, 0.08, 0.13, { color: tinted(b, 0xb5553a), kind: 'brick', bevel: 0.015, ghost: true })); });
}

/** The stones, the hopper, the brake. */
export function stones(b: Builder): void {
  const y = STONES, { x: sx, z: sz } = SHAFT;
  storey(b, y, 0.24, [well(), cylinder(0.34, 1).at(sx, y - 0.5, sz), cylinder(0.42, 1).at(-0.75, y - 0.5, 1.35), cylinder(0.26, 1).at(SACK[0], y - 0.5, SACK[2])], (x, z) => !inWell(x, z, y, 0.35) && Math.hypot(x - sx, z - sz) > 0.6 && Math.hypot(x + 0.75, z - 1.35) > 0.75 && Math.hypot(x - SACK[0], z - SACK[2]) > 0.45);
  // The frame, the sleeping stone in it.
  b.at([sx, y, sz], 0, () => {
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { timber(b, [x * 0.95, 0, z * 0.95], [x * 0.82, 0.62, z * 0.82], 0.2, 0.2); }
    for (const s of [-1, 1]) { timber(b, [-1.1, 0.7, s * 0.78], [1.1, 0.7, s * 0.78], 0.2, 0.2); timber(b, [s * 0.78, 0.68, -1.1], [s * 0.78, 0.68, 1.1], 0.18, 0.18); }
    b.clay(carve(0.02, cylinder(1.12, 0.36, 0.05).at(0, 0.78, 0).uneven(0.02, 0.3, 3, 2), cylinder(0.2, 1).at(0, 0.5, 0)), { color: 0xcdbb98, kind: 'stone', wear: 0.1 }, { cell: 0.06, error: 0.008 });
    b.lathe([[1.16, 0.86], [1.19, 0.86], [1.19, 0.96], [1.16, 0.96]], 34, { color: HUE.iron, kind: 'metal', wear: 0.3, ghost: true });
    // Horns over the stones, and the hopper, which he filled from below for a week.
    for (const s of [-1, 1]) timber(b, [s * 1.12, 0.7, -0.55], [s * 0.72, 2.35, -0.25], 0.12, 0.12);
    timber(b, [-0.85, 2.2, -0.28], [0.85, 2.2, -0.28], 0.12, 0.12);
    b.at([0, 1.72, -0.45], 0, () => { const board: Look = { color: 0x9a7048, kind: 'wood', wear: 0.15 }; b.at([0, 0, 0], Math.PI / 4, () => { for (let k = 0; k < 4; k++) b.at([0, 0, 0], (k * Math.PI) / 2, () => b.sheet((u, v) => { const w = 0.14 + 0.52 * v; return [(u - 0.5) * 2 * w, v * 0.95, w]; }, 3, 3, 0.03, { ...board, color: tinted(b, 0x9a7048), ghost: true })); }); b.at([0, 0.8, 0], 0, () => b.lathe([[0.62, 0], [0.35, 0.1], [0, 0.15]], 16, { color: HUE.wheat, kind: 'sand', ghost: true })); b.sheet((u, v) => { const a = u * TAU, r = 0.13 - 0.03 * v; return [Math.sin(a) * r, -v * 0.42, Math.cos(a) * r + 0.35 * v * v]; }, 12, 4, 0.012, { color: 0xcbb187, kind: 'cloth', ghost: true }); });
    // The sleeve of linen by which the flour goes down, that is to say up to the attic.
    b.tube(bent([[-0.95, 0.86, -0.5], [-1.45, 0.75, -1.2], [SACK[0] - sx, 0.35, SACK[2] - sz], [SACK[0] - sx, -0.9, SACK[2] - sz]], 0.3), (t) => 0.17 + 0.02 * Math.sin(t * 21), 11, { color: 0xe2d2ae, kind: 'cloth', wear: 0.15, ghost: true });
  });
  // The brake stands by the window from which one sees the sails; its rope goes down to the wheel.
  b.at(LEVER, 0, () => { for (const s of [-1, 1]) timber(b, [s * 0.2, 0, 0.1], [s * 0.2, 0.95, 0], 0.13, 0.18); timber(b, [-0.34, 0.03, 0.05], [0.34, 0.03, 0.05], 0.22, 0.12); b.tube([[-0.3, 0.82, 0], [0.3, 0.82, 0]], 0.04, 8, { color: HUE.iron, kind: 'metal', ghost: true }); });
  // Kitchen, on the ceiling: the table is laid.
  const top = CELLAR - 0.25;
  underside(b, top - 0.04, (x, z) => Math.hypot(x - HOLE.x, z - HOLE.z) < HOLE.r + 0.1);
  nailed(b, [-1.5, top - 0.05, -2.1], 0.25, () => {
    table(b, 1.5, 0.85, 0.72, 0x9a7048);
    for (const [x, z, a] of [[-0.45, 0.72, Math.PI], [0.45, 0.72, Math.PI], [0, -0.75, 0]]) b.at([x, 0, z], a, () => chair(b, 0xa83a2c));
    for (const x of [-0.4, 0.35]) b.at([x, 0.73, 0.12], 0, () => { b.lathe([[0.1, 0], [0.13, 0.015], [0, 0.012]], 14, { color: 0xefd9ae, kind: 'plain', ghost: true }); b.at([0.2, 0, 0], 0, () => cup(b)); });
    b.at([0, 0.73, -0.15], 0.3, () => jug(b, 0.26, 0x3f5f8a));
  });
  nailed(b, [2.7, top - 0.05, -2.5], -0.7, () => { b.box(0.9, 0.75, 0.55, { color: 0x3f7f78, kind: 'wood', wear: 0.3, bevel: 0.03 }); b.at([0, 0.75, 0], 0, () => { b.lathe([[0.18, 0], [0.24, 0.12], [0.2, 0.2], [0, 0.2]], 16, { color: 0x4f5a5f, kind: 'metal', ghost: true }); }); });
  // A lamp here as well, standing.
  b.at([2.9, y, -0.7], 0, () => { chain(b, [0, 0, 0], [0.02, 0.85, 0], 0.045); b.at([0.02, 0.85, 0], 0, () => { b.lathe([[0.05, 0], [0.24, 0.16], [0.25, 0.19], [0.04, 0.05]], 18, { color: 0x3f7f78, kind: 'metal', wear: 0.2, ghost: true }); b.at([0, 0.05, 0], 0, () => b.lathe([[0, 0], [0.07, 0.06], [0.05, 0.14], [0, 0.17]], 10, { color: HUE.light, kind: 'lamp', glow: 1, ghost: true })); }); b.lamp([0, 1.35, 0], 9, 1.55); b.lamp([-5.2, 1.7, 1.2], 7, 1.2); });
  for (const [a, r, h, n] of [[2.3, 4.2, 0.8, 0], [2.6, 4.25, 0.7, 1], [1.9, 4.35, 0.75, 2]] as const) { const [x, , z] = around(a, r, y); b.at([x, y, z], a, () => b.stamp(`mill sack ${n}`, (s) => sack(s, h, [0xcbb187, 0xb99a6c, 0xd8c49b][n]))); }
  { const [x, , z] = around(1.35, 4.5, y); b.at([x, y, z], 1.35 + Math.PI, () => { b.at([0, 0, 0], 0, () => { for (const [k, long] of [1.35, 1.2, 1.45].entries()) b.at([-0.2 + k * 0.2, 0, 0.05], 0, () => { b.tube([[0, 0, 0.18], [0.02, long, -0.12]], 0.022, 6, { color: 0x9a7048, kind: 'wood', ghost: true }); if (k === 1) b.at([0.02, long, -0.12], 0, () => b.slab([[-0.14, 0], [0.14, 0], [0.12, 0.34], [-0.12, 0.34]], 0.02, { color: 0x8d7f72, kind: 'metal', ghost: true })); }); }); }); }
}

/** The cellar, up here in the cool: the vat nobody told the root about. */
export function cellar(b: Builder): void {
  const y = CELLAR, x0 = lean(y);
  storey(b, y, 0.22, [cylinder(HOLE.r, 1, 0.1).at(HOLE.x, y - 0.5, HOLE.z).uneven(0.07, 0.35, 4, 2)], (x, z) => Math.hypot(x - HOLE.x, z - HOLE.z) > HOLE.r + 0.35 && Math.hypot(x - VAT.x, z - VAT.z) > VAT.r + 0.1);
  // Its ceiling: flagstones, which were to be cool underfoot.
  b.clay(cylinder(inner(CEILING) + 0.15, 0.3).at(lean(CEILING), CEILING, 0).uneven(0.03, 0.8, 6), { color: 0xc4a57c, kind: 'paving', wear: 0.1 }, { cell: 0.16, error: 0.015 });
  for (let k = -2; k <= 2; k++) { const x = k * 1.7, half = Math.sqrt((inner(14) + 0.05) ** 2 - x * x); timber(b, [x0 + x, CEILING - 0.08, -half], [x0 + x, CEILING - 0.08, half], 0.24, 0.22, { ...WOOD, color: 0x6b432b }); }
  // The vat: staves and hoops, as tall as him.
  b.at([VAT.x, y, VAT.z], 0, () => {
    const n = 26, { r, h } = VAT;
    for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * TAU, w = (r * TAU) / n - 0.008; b.sheet((u, v) => { const own = r * (0.93 + 0.1 * Math.sin((0.12 + v * 0.76) * Math.PI)), t = a + ((u - 0.5) * w) / r; return [Math.sin(t) * own, 0.12 + v * (h - 0.12 + ((k * 7) % 5) * 0.008), Math.cos(t) * own]; }, 2, 7, 0.07, { color: tinted(b, 0x8f5f3a, 0.12), kind: 'wood', wear: 0.12, ghost: true }); }
    b.lathe([[r * 0.94, 0.1], [r * 1.0, h * 0.5], [r * 0.95, h]], 20, { color: 0x6b432b, kind: 'wood' });
    b.lathe([[0, 0.25], [r * 0.93, 0.25], [r * 0.93, h]].reverse() as [number, number][], 20, { color: 0x4a5a50, kind: 'wood', wear: 0.2 });
    for (const [q, g] of [[0.2, 0.965], [0.75, 1.02], [1.3, 1.028], [1.72, 0.985]]) b.lathe([[r * g, q], [r * g + 0.03, q + 0.01], [r * g + 0.03, q + 0.09], [r * g, q + 0.1]], 34, { color: HUE.copper, kind: 'copper', wear: 0.15, ghost: true });
    for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + 0.3; b.at([Math.sin(a) * r * 0.75, 0, Math.cos(a) * r * 0.75], a, () => b.box(0.34, 0.16, 0.34, { color: 0xb97a52, kind: 'stone', bevel: 0.03 })); }
  });
  // From its foot the blue pipe, the valve, the wall, and out.
  pipe(b, [[VAT.x, y + 0.42, VAT.z + VAT.r - 0.05], [VAT.x, y + 0.42, VALVE[2] - 0.12], [VALVE[0] + 1.6, y + 0.42, VALVE[2] - 0.12], [around(1.9, inner(y) + 0.3, y)[0], y + 0.42, around(1.9, inner(y) + 0.3, y)[2]]], 0.13);
  b.at([VALVE[0], y + 0.42, VALVE[2] - 0.12], 0, () => { b.lathe([[0.17, -0.16], [0.21, -0.1], [0.21, 0.1], [0.13, 0.2], [0.09, 0.36], [0.055, 0.4]], 14, { color: HUE.brass, kind: 'metal', wear: 0.12, ghost: true }); });
  // He washes his feet here. The stool, the towel, the duck.
  b.at([2.3, y, -1.75], -0.7, () => { stool(b, 0.42, 0.2, 0xa83a2c); b.at([-0.75, 0, 0.1], 0, () => { b.lathe([[0.3, 0], [0.36, 0.2], [0.38, 0.21], [0.35, 0.22], [0.29, 0.03], [0, 0.03]], 22, { color: 0xb9c9bd, kind: 'metal', wear: 0.15 }); b.at([0, 0.13, 0], 0, () => pool(b, 0, 0.32)); b.at([0.08, 0.15, 0.05], 0.8, () => { b.clay(fuse(0.02, ellipsoid(0.06, 0.04, 0.08).at(0, 0.03, 0), ellipsoid(0.035, 0.035, 0.035).at(0, 0.09, 0.05)), { color: 0xf0b81e, kind: 'plain', wear: -0.2, ghost: true }, { cell: 0.014, error: 0.002 }); b.at([0, 0.085, 0.085], 0, () => b.box(0.03, 0.012, 0.03, { color: 0xe0503a, kind: 'plain', bevel: 0.004, ghost: true })); }); }); });
  // Bottles laid by with care, corks down; those of the ceiling have held.
  for (const a of [2.0, 2.45, -2.3]) { const [x, , z] = around(a, inner(y + 1) - 0.18, y); b.at([x, y, z], a + Math.PI, () => { for (const h of [0.55, 1.25]) { b.at([0, h, 0], 0, () => b.box(1.25, 0.05, 0.36, { ...WOOD, bevel: 0.012 })); for (let k = 0; k < 4; k++) if (b.random() < 0.8) b.at([-0.45 + k * 0.3, h + 0.02, 0], b.random() * 3, () => upside(b, 0.36, () => b.stamp(`mill bottle ${k % 3}`, (s) => s.lathe([[0.055, 0], [0.065, 0.02], [0.065, 0.2], [0.025, 0.27], [0.025, 0.35], [0.03, 0.36], [0, 0.36]], 10, { color: [0x4f7a5a, 0x7a5a2e, 0x3f6f7c][k % 3], kind: 'glass', glow: 0.15, ghost: true })))); } for (const s of [-1, 1]) b.at([s * 0.6, 0, 0], 0, () => b.box(0.06, 1.7, 0.34, { ...WOOD, bevel: 0.012 })); }); }
  b.at([-3.1, y, -1.9], 0.8, () => { b.stamp('mill jar big', (s) => jar(s, 0.95, 0x3b4a9a)); b.at([0.8, 0, 0.35], 0, () => demijohn(b, 0.5, 0.2, 0x5fa9a4)); });
  b.at([2.35, y, 2.35], 0, () => { chain(b, [0, 0, 0], [0.02, 0.7, 0], 0.045); b.at([0.02, 0.7, 0], 0, () => { b.lathe([[0.1, 0], [0.12, 0.02], [0.12, 0.26], [0.02, 0.33]], 6, { color: HUE.iron, kind: 'metal', ghost: true }); b.at([0, 0.05, 0], 0, () => b.lathe([[0.095, 0], [0.095, 0.18], [0, 0.2]], 6, { color: HUE.light, kind: 'lamp', glow: 1, ghost: true })); }); b.lamp([0, 1.15, 0], 9, 1.55); b.lamp([-4.6, 1.6, -2.6], 7, 1.2); });
  rope(b, [-3.3, y + 2.4, 2.3], [-0.6, y + 2.5, 3.9], 0.25);
}
