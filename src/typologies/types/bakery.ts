import { stone, tinted, vigas, voussoirs } from '../../architecture/clay/masonry';
import { archway, box, carve, cylinder, ellipsoid, fuse, outline, prism, rect, type Flat, type Shape } from '../../architecture/clay/sdf';
import { curve, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { awning, boards, crate, HUE, jug, lantern, plaque, pot, sack, sheaf, shelf, timber, towel } from '../../quarter/fittings';
import { copperLeaf } from '../../quarter/parts-C';
import { leafHeap, roofing, rope } from '../../quarter/parts-b';
import { drift } from '../../quarter/parts-d';
import { aged, creel, fallen, glowing, hearth, hoop, IRON, jar, loaf, profile, seedling, sign, smoked, TAU, tileOf, toned, turnedBy, vault, woodpile, pipe } from '../craft';
import type { Own, Typology } from '../design';
import { Front, vine } from '../front';
import { crack } from '../root';

const FOOD = 0x7a3a2a, CROWN = outline(curve([[-0.56, -0.15, 0], [-0.6, -0.03, 0], [-0.5, 0.13, 0], [-0.25, 0.25, 0], [0.05, 0.28, 0], [0.32, 0.23, 0], [0.54, 0.09, 0], [0.6, -0.05, 0], [0.53, -0.16, 0], [0, -0.2, 0], [-0.56, -0.15, 0]], 22).slice(0, -1).map(([x, y]) => [x, y]));
/** Raised on the sign: a loaf and its three cuts. */
const LOAF: Flat[] = [{ box: CROWN.box, d: (x, y) => { let cut = 1; for (const c of [-0.26, 0.02, 0.3]) { const u = x - c - (y - 0.05) * 0.75, v = (y - 0.05) / 0.13; cut = Math.min(cut, Math.abs(u) - 0.045 * Math.sqrt(Math.max(0, 1 - v * v))); } return Math.max(CROWN.d(x, y), Math.abs(y - 0.05) < 0.13 ? -cut : -1); } }];

/** Loaves in a row along x, some gone already. */
function loaves(b: Builder, w: number, many: number, size = 1.25): void { for (let k = 0; k < many; k++) { const long = b.random() < 0.35; b.at([((k + 0.5) / many - 0.5) * w, 0, b.between(-0.02, 0.02)], long ? 0.9 + b.between(-0.3, 0.3) : b.random() * 6, () => loaf(b, long), 0, 0, size * b.between(0.92, 1.08)); } }
/** What is behind the counter: a back wall of shelves, bread on them or only their mark in the soot. */
function racks(b: Builder, own: Own, w: number, z: number, heights: readonly number[]): void {
  for (const y of heights) b.at([0, y, z], 0, () => { shelf(b, w, 0.42); own.lived(b, () => b.at([0, 0.01, 0.22], 0, () => loaves(b, w * 0.92, Math.max(2, Math.round(w / 0.5)))), () => b.at([w * b.between(-0.3, 0.3), 0, 0.2], 0.4, () => jug(b, 0.26, 0x8f8478))); });
}
/** The counter: a thick plank hollowed where the coins have been put down for forty years, and what one takes away. */
function counter(b: Builder, own: Own, w: number, deep: number, side: number): void {
  const dip = side * w * 0.2;
  b.clay(carve(0.05, box(w, 0.13, deep, 0.045).at(0, -0.13, 0), ellipsoid(0.36, 0.07, 0.22).at(dip, 0.0, deep * 0.22)).uneven(0.01, 0.3, 3), (x, y, z) => ({ color: Math.hypot(x - dip, (z - deep * 0.22) * 1.5) < 0.32 && y > -0.08 ? 0xc99a62 : 0x8a5a36, kind: 'wood', wear: 0.12 }), { cell: 0.07, error: 0.008 });
  for (const s of [-1, 1]) b.at([s * w * 0.4, -0.13, deep / 2 - 0.12], 0, () => b.clay(prism(outline([[0, 0], [0, -0.34], [-0.1, -0.34], [-0.3, 0]]), -0.06, 0.06, 0.02).at(0, 0, 0, Math.PI / 2 * -1), own.wood, { cell: 0.04 }));
  own.lived(b, () => {
    b.at([-side * w * 0.26, 0, 0], 0.1, () => creel(b, 0.25, 0.14, () => { for (let k = 0; k < 4; k++) b.at([b.between(-0.05, 0.05), 0.05 + 0.02 * k, (k - 1.5) * 0.09], b.between(-0.3, 0.3), () => loaf(b, true), 0, 0, 1.15); }));
    for (const [x, z] of [[-0.02, -0.06], [-0.08, 0.13]]) b.at([-side * w * 0.02 + x, 0, z], x * 30, () => loaf(b), 0, 0, 1.3);
    own.extra(b, 0.3, () => b.at([side * w * 0.41, 0, 0.02], 2.6, () => { jug(b, 0.36); b.at([0, 0.18, 0], 0, () => sheaf(b, 15, 0.6)); }));
    own.extra(b, 0.45, () => b.at([-side * w * 0.44, 0, deep / 2 - 0.02], 0, () => towel(b, 0.36, 0.5, HUE.linen, own.dress.cloth[0])));
  }, () => b.at([0, -0.02, -0.05], 0, () => drift(b, w * 0.8, 0.1, deep * 0.4)));
}
/** The hatch at the foot of the wall where one tips the leaves one has gathered, and the baskets in line before it: a scarf on each says whose it is. */
function hatch(b: Builder, own: Own, side: number): void {
  b.at([0, 0, -0.24], 0, () => (own.alive ? b.at([0, 0.42, 0.22], 0, () => b.at([0, -0.42, 0], 0, () => boards(b, 0.5, 0.42, { color: own.dress.door, kind: 'wood', wear: 0.3 }, { bars: false, thick: 0.035 })), -1.0) : b.at([0, 0, 0.1], 0, () => boards(b, 0.5, 0.42, { color: own.dress.door, kind: 'wood', wear: 0.4 }, { bars: false, thick: 0.035 }), 0, 0.12)));
  own.lived(b, () => {
    b.at([0, -0.14, 0.0], 0, () => b.at([0, 0, 0.1], 0, () => fallen(b, 0.44, 0.4, 0.1, 26)));
    const tags = [own.dress.cloth[0], own.dress.door, HUE.chevron, 0x7d8aa0];
    for (let k = 0; k < own.some(4, 1); k++) b.at([side * (0.02 + 0.5 * k + b.between(-0.06, 0.06)), -0.16, 0.52 + 0.1 * (k % 2)], k, () => { const r = [0.23, 0.18, 0.26, 0.16][k]; creel(b, r, r, () => fallen(b, r * 1.75, r * 1.75, 0.12, 20)); b.tube(curve([[r, r * 0.9, 0], [r + 0.035, r * 0.6, 0.03], [r + 0.02, r * 0.1, 0.01]], 6), 0.02, 6, { color: tags[k], kind: 'cloth', ghost: true }); });
  }, () => b.at([side * 0.35, -0.16, 0.5], 0, () => { b.at([0, 0.12, 0], 0.5, () => creel(b, 0.22, 0.22), 1.35); }));
}
const soot = (base: number, low: number, high: number) => (_: number, y: number): Look => ({ color: smoked(base, ((y - low) / (high - low)) * 0.85), wear: 0.12 });

/** What keeps the rain out of a flue: a plate of fired clay as thick as a hand, which has sagged, on four short piers of brick. Around the top of the flue at the origin, `r` its radius. */
function cap(b: Builder, own: Own, r: number): void {
  for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.5; for (let j = 0; j < 3; j++) b.at([Math.sin(a) * r * 0.78, -0.1 + j * 0.125, Math.cos(a) * r * 0.78], a + b.between(-0.12, 0.12), () => b.box(0.2, 0.115, 0.16, { color: smoked(tinted(b, 0xb4553c, 0.1), 0.3 + j * 0.2), kind: 'rock', wear: 0.2, bevel: 0.015, ghost: true })); }
  b.at([0, 0.27, 0], 0, () => b.clay(fuse(0.05, cylinder(r * 1.3, 0.12, 0.05), ellipsoid(r * 1.12, 0.3, r * 1.06).at(0.04, 0.05, 0)).uneven(0.03, 0.35, 4), (_x, y) => ({ color: y < 0.015 ? 0x33201a : smoked(own.dress.foot, 0.08), kind: 'terracotta', wear: 0.2 }), { cell: 0.08, error: 0.01 }), 0.05, own.alive ? 0.06 : 0.24);
}

/**
 * The oven is the house. It is as big as two rooms and never cold: the first thing one sees from the plain, the wall one
 * sits against at night. The quarter brings its seedlings to it: they go up the pegs one step a week, from the coolest
 * to the warmest, and come down in flower.
 */
function kiln(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, s = b.random() < 0.5 ? -1 : 1, R = Math.min(2.15, w * 0.225), H = floors > 1 ? 7.3 : 6.2, cx = -s * (w / 2 - R - 0.12), cz = -R + 0.42, front = new Front(b, own);
  const r = profile([[0, R], [0.9, R * 0.985], [2.1, R * 0.86], [H * 0.56, R * 0.6], [H * 0.8, R * 0.38], [H * 0.93, R * 0.32], [H * 0.955, R * 0.4], [H, R * 0.385]]), cone = turnedBy(r, -0.6, H, R).at(cx, 0, cz);
  const x0 = cx + s * R * 0.7, x1 = s * (w / 2 - 0.05), shopW = Math.abs(x1 - x0), sx = (x0 + x1) / 2, h = 2.95, d = 5.6, zf = -0.18, cw = Math.min(2.7, shopW * 0.5), cxx = cx + s * (R + 0.3 + cw / 2), doorX = x1 - s * 0.86, sillY = 0.74;
  const mouth = archway(1.36, 0.98, 0, 0, 0.62), low = archway(0.72, 0.4, 0, 0, 0.3), my = 0.98, zm = cz + R;
  front.hole({ flat: archway(cw, 1.42, 0, 0, 0.42), at: [cxx, sillY, zf], deep: 0.6, flare: 0.04 }).hole({ flat: rect(0.5, 0.42, 0, 0.21, 0.04), at: [cxx + s * (cw / 2 - 0.3), 0.16, zf], deep: 0.34, flare: 0.1 });
  front.door({ at: [doorX, 0, zf], top: 'lintel', ajar: own.alive ? 0.5 : 0.2 });
  front.hole({ flat: mouth, at: [cx, my, zm], deep: 0.8, flare: 0.1 }).hole({ flat: low, at: [cx, 0.3, zm], deep: 0.7, flare: 0.06 });
  // Behind, the door of the night: flour on its sill, and one window that is lit at three in the morning.
  const rear = zf - d; front.door({ at: [sx - s * shopW * 0.18, 0, rear], yaw: Math.PI, top: 'arch', ajar: own.alive ? 0.3 : 0.1 }).window({ at: [sx + s * shopW * 0.22, 1.15, rear], yaw: Math.PI, w: 0.7, h: 0.62, leaves: true, pot: 2 });
  if (floors > 1) front.window({ at: [sx - s * shopW * 0.02, h + 0.82, zf - 1.75], w: 0.58, h: 0.78, leaves: true, pot: 0.2 }).window({ at: [sx + s * shopW * 0.25, h + 1.05, zf - 1.75], w: 0.5, top: 'round' });
  const inOven = (x: number, y: number, z: number) => Math.hypot(x - cx, y - 1.35, z - cz) < R * 0.78 + 0.25 && z < zm + 0.02 && Math.abs(x - cx) < 0.85 && y < 2.2 && y > 0.2;
  // The bench keeps to the side away from the shop: from beside the mouth to the back.
  const ring: Shape = carve(0.04, turnedBy(() => R + 0.5, 0, 0.43, R + 0.5).at(cx, 0, cz), box(20, 2, 20).at(cx, -0.5, cz - 10 - R * 0.35), box(20, 2, 20).at(cx + s * (10 - 0.72), -0.5, cz), ellipsoid(0.3, 0.1, 0.34).at(cx - s * Math.sin(0.92) * (R + 0.3), 0.47, cz + Math.cos(0.92) * (R + 0.3)));
  front.raise([
    { w: shopW, h, d, at: [sx, 0, zf - d / 2], round: 0.42, batter: 0.16, parapet: [0.38, 0.38], worn: 1 },
    ...(floors > 1 ? [{ w: shopW * 0.78, h: h + 2.3, d: 3.2, at: [sx - s * shopW * 0.02, 0, zf - 1.75 - 1.6] as P3, round: 0.42, batter: 0.08, parapet: [0.3, 0.36] as [number, number], worn: 1 }] : []),
  ], {
    cell: 0.112, more: [cone, ring, box(cw + 0.5, sillY - 0.1, 0.36, 0.09).at(cxx, 0, zf + 0.08)],
    cut: [box(shopW - 1.2, 2.05, 2.5, 0.14).at(sx + s * 0.35, 0.08, zf - 0.55 - 1.25), ellipsoid(R * 0.68, 0.98, R * 0.62).at(cx, my + 0.02, cz + 0.1), cylinder(R * 0.24, 1.6).at(cx, H - 0.9, cz)],
    look: aged(own, [{ x: x1 - s * 0.35, y: h - 0.1, z: zf, wide: 0.4, long: 2 }, { x: sx + s * shopW * 0.4, y: h - 0.1, z: rear, wide: 0.8, long: 2.3 }, { x: sx + s * shopW * 0.02, y: h - 0.3, z: rear, wide: 0.5, long: 1.4 }], (x, y, z, look) => (Math.hypot(x - cx, z - cz) < R + 0.1 && y > H * 0.6 ? { ...look, color: smoked(look.color, ((y - H * 0.6) / (H * 0.4)) * 0.62) } : z < rear + 0.3 && y < 0.5 + 0.2 * Math.sin(x * 7) && Math.abs(x - (sx - s * shopW * 0.18)) < 0.7 ? { ...look, color: 0xe9d9b4 } : look)),
    reveal: toned((x, y, z) => (inOven(x, y, z) ? { color: smoked(0x9a5a3c, y > 1.7 ? 0.8 : 0.5), wear: 0.05 } : y > H - 1.2 ? { color: 0x2c1b15 } : z < zf - 0.5 ? soot(0x8a5a3c, 0.6, 2.4)(x, y) : own.inside)),
  });
  // The mouth, its arch of bricks, its lip worn by the peel; the fire, and what comes out of it.
  b.at([cx, my, zm - 0.06], 0, () => { voussoirs(b, 1.36, 0.36, { rise: 0.62, tall: 0.24, deep: 0.26, out: 0.1, count: 9, look: { color: 0xa8543a, kind: 'terracotta', wear: 0.12 } }); b.at([0, -0.13, 0.1], 0, () => stone(b, 1.9, 0.15, 0.52, { color: HUE.pale, kind: 'stone', wear: 0.18 }, { bites: 6 })); });
  b.at([cx, my + 0.02, cz + 0.1], 0, () => { vault(b, R * 0.665, 0.96, R * 0.605); if (own.alive) glowing(b, R * 0.665, 0.96, R * 0.605); }); b.at([cx, my + 0.02, cz + R * 0.52], 0, () => { hearth(b, 1.25, 0.9, own.alive); if (own.alive) b.lamp([0, 0.45, 0.75], 3.4, 2.4); });
  own.lived(b, () => { for (const [x, z, k] of [[-0.42, 0.12, 1.3], [0.44, 0.16, 1.2]]) b.at([cx + x, my + 0.02, zm + z], x * 9, () => loaf(b), 0, 0, k); b.at([cx, 0.31, zm - 0.34], 0, () => { b.fire('embers', (u, v) => [(u - 0.5) * 0.76, 0.012, 0.3 - v * 0.62], 2, 2); for (let k = 0; k < 5; k++) b.at([b.between(-0.26, 0.26), 0.01, b.between(-0.1, 0.24)], k, () => b.lathe([[0, 0], [0.04, 0.004], [0.035, 0.035], [0, 0.04]], 6, { color: 0x4a2c20, kind: 'rock', ghost: true })); }); }, () => b.at([cx, my + 0.0, zm - 0.1], 0, () => drift(b, 1.2, 0.2, 0.4)));
  b.at([sx - s * shopW * 0.18, 0, rear], Math.PI, () => { b.at([0, 0, 0.3], 0, () => stone(b, 1.25, 0.13, 0.46, { color: HUE.pale, kind: 'stone', wear: 0.15 })); own.lived(b, () => { b.at([0.05, 0.125, 0.3], 0.2, () => b.lathe([[0.4, 0], [0.3, 0.012], [0, 0.016]], 12, { color: 0xf2e6c8, kind: 'sand', ghost: true }), 0, 0, [1.2, 1, 0.5]); own.extra(b, 0.2, () => { b.at([s * 0.95, 0, 0.36], 0, () => sack(b, 0.62)); b.at([s * 1.15, 0, 0.85], 2.2, () => creel(b, 0.24, 0.3)); }); }); });
  // The peel leans where the hand looks for it.
  b.at([cx + s * 0.98, 0.0, zm - 0.02], 0, () => { b.tube([[0, 0.02, 0.24], [s * 0.05, 1.9, -0.12]], 0.024, 7, { color: 0xa5733f, kind: 'wood' }); b.at([s * 0.05, 1.86, -0.11], 0, () => b.slab([[-0.05, 0], [0.05, 0], [0.18, 0.15], [0.19, 0.46], [0.12, 0.56], [-0.12, 0.56], [-0.19, 0.46], [-0.18, 0.15]], 0.026, { color: 0xb98348, kind: 'wood', bevel: 0.008, ghost: true }), -0.18); });
  // Iron holds the clay together: the heat opens it a little more each winter.
  for (const [y, tilt] of [[H * 0.45, 0.02], [H * 0.66, -0.03], [H * 0.84, 0.015]] as const) b.at([cx, y, cz], b.random() * 6, () => { hoop(b, r(y) + 0.012, 0.11, { ...IRON, color: 0x5d3c2e, wear: 0.4 }); b.at([0, 0, r(y) + 0.06], 0, () => b.box(0.2, 0.2, 0.06, { ...IRON, bevel: 0.015, ghost: true })); }, tilt, tilt * 0.6);
  b.at([cx, H - 0.02, cz], 0, () => cap(b, own, R * 0.36));
  // Pegs up the cone, from the roof of the shop: a seedling on each, older as it goes up.
  const steps = 13, from = 0.62, to = -2.3;
  for (let k = 0; k < steps; k++) {
    const t = k / (steps - 1), y = h + 0.06 + t * (H * 0.79 - h), a = s * (from + (to - from) * t) , rr = r(y);
    b.at([cx + Math.sin(a) * rr, y, cz + Math.cos(a) * rr], a, () => b.apart(() => {
      if (!own.alive && k % 5 === 3) return;
      b.tube([[0, -0.03, -0.12], [0, 0, 0.42]], 0.055, 6, { ...own.wood, ghost: true });
      b.at([0, 0.045, 0.25], 0, () => b.box(0.36, 0.045, 0.32, { ...own.wood, color: 0xa5764a, bevel: 0.01, ghost: true }));
      if (k / steps < 0.25 + own.design.rich) b.at([0.0, 0.09, 0.25], b.random() * 3, () => seedling(b, b.between(0.105, 0.125), 0.06 + 0.94 * t, HUE.tile, own.alive));
    }));
  }
  // The warm bench: one place is hollow, a blanket waits there.
  const at = (a: number, away: number, y = 0): P3 => [cx - s * Math.sin(a) * away, y, cz + Math.cos(a) * away];
  own.lived(b, () => {
    own.extra(b, 0.2, () => b.at(at(1.3, R + 0.02, 0.44), s * -1.3, () => { const [a, c] = own.dress.cloth; b.sheet((u, v) => { const t = v * 0.95; return [(u - 0.5) * 0.62, t < 0.42 ? 0.035 + 0.02 * Math.sin(u * 9) : 0.035 - (t - 0.42) * 0.72, t < 0.42 ? 0.08 + t : 0.51 + 0.02 * Math.sin(u * 7)]; }, 9, 12, 0.02, { color: a, kind: 'cloth', wear: 0.2, ghost: true }, undefined, (u, v) => (Math.abs(((v * 4 + Math.abs(((u * 3) % 1) * 2 - 1) * 0.5) % 1) - 0.5) < 0.13 ? HUE.chevron : v > 0.93 ? c : a)); }));
    own.extra(b, 0.4, () => b.at(at(0.52, R + 0.28, 0.43), 0.3, () => b.lathe([[0.04, 0], [0.05, 0.05], [0.052, 0.1], [0.044, 0.1], [0.04, 0.03], [0, 0.03]], 11, { color: 0x56697f, kind: 'metal', ghost: true })));
  }, () => b.at(at(1.15, R + 0.62), -s * 1.15, () => drift(b, 1.7, 0.36, 0.4)));

  // The shop: dark, and bread wherever the light falls.
  b.at([cxx, 0, zf], 0, () => {
    b.clay(prism({ box: [-cw / 2 - 0.2, 0, cw / 2 + 0.2, 1.7], d: (x, y) => { const f = archway(cw, 1.42, 0, 0, 0.42).d(x, y); return Math.max(f - 0.15, -f - 0.02, -y); } }, -0.12, 0.09, 0.025).at(0, sillY, 0).uneven(0.008, 0.3, 6, 2), { ...own.wood, ghost: true }, { cell: 0.075, error: 0.009 });
    b.at([0, sillY + 0.04, 0.08], 0, () => counter(b, own, cw + 0.42, 0.72, s));
    b.at([0, 0, 0], 0, () => racks(b, own, cw + 0.5, -2.98, [1.02, 1.56]));
    b.at([s * cw * 0.18, 2.12, -1.1], 0, () => lantern(b, 0.1, 0.8, own.alive ? 1.2 : 0, 5));
    b.at([0, 2.36, 0.03], 0, () => awning(b, cw + 0.7, { out: 1.25, drop: 0.5, hem: 0.26, band: 0.42, a: own.dress.cloth[0], c: own.dress.cloth[1], tired: own.alive ? 0.1 + own.design.wear * 0.3 : 1 }));
    b.at([s * (cw / 2 - 0.3), 0.16, 0.06], 0, () => hatch(b, own, s));
  });
  b.at([doorX, 0, zf], 0, () => { b.at([-0.62, 0, 0.3], 0, () => stone(b, 1.24, 0.13, 0.44, { color: HUE.pale, kind: 'stone', wear: 0.15 }, {}, {}));
    own.lived(b, () => own.extra(b, 0.5, () => { b.at([-s * 0.78, 0, 0.32], 0.2, () => sack(b, 0.58)); }), () => b.at([0, 0, 0.1], 0, () => drift(b, 1.7, 0.34, 0.6))); });
  // Over the door, its face to the street: from two irons, so that one reads it from the other side of the square.
  if (own.alive) b.at([doorX, 2.52, zf + 0.42], 0, () => { for (const q of [-0.42, 0.42]) { b.tube([[q, 0.42, -0.5], [q, 0.44, 0.02]], 0.026, 6, { ...IRON, ghost: true }); b.tube([[q, 0.1, -0.44], [q, 0.42, -0.06]], 0.018, 6, { ...IRON, ghost: true }); b.tube([[q, 0.44, 0], [q, -0.12, 0]], 0.016, 6, { ...IRON, ghost: true }); } b.at([0, 0, 0], Math.PI / 2, () => plaque(b, 1.12, 0.68, FOOD, LOAF)); });
  else b.at([doorX, 2.52, zf], 0, () => sign(b, 0.9, 0.82, 0.56, FOOD, LOAF, { lost: true }));
  // Over the roof: the leaf, its pipe down to the jar where the dough finds its water.
  const px = x1 + s * 0.02;
  b.at([x1 - s * 0.55, h + 0.1, zf - 0.5], 0, () => { for (const [a, l] of [[-0.75, 1.15], [0.55, 1.35], [1.75, 1.0]]) b.at([0, 0.35, 0], a * s, () => copperLeaf(b, l, l * 0.78, 0.18), -0.62); b.lathe([[0.16, -0.3], [0.12, 0.1], [0.2, 0.36], [0.14, 0.4], [0, 0.36]], 14, { color: HUE.oxide, kind: 'copper', ghost: true }); });
  pipe(b, [[x1 - s * 0.55, h + 0.28, zf - 0.5], [px + s * 0.12, h + 0.28, zf - 0.5], [px + s * 0.12, h + 0.28, zf - 0.9], [px + s * 0.12, 0.62, zf - 0.9], [px + s * 0.12, 0.62, zf + 0.12]].map((p) => p as P3), 0.085);
  b.at([px + s * 0.05, 0, zf + 0.42], 0, () => jar(b, 0.3, 0.64, own.dress.door, own.alive));
  if (floors < 2) own.extra(b, 0.45, () => { for (const [k, x] of [0.05, 0.42].entries()) b.at([sx - s * shopW * (0.2 - x), h - 0.28, zf - 1.3 - k * 0.4], 0.1 * s, () => { crate(b, 0.95, 0.7, 0.2); b.at([0, 0.2, 0], 0, () => fallen(b, 0.86, 0.6, 0.09, 26)); }); });
  b.at([sx + s * shopW * 0.06, h - 0.3, zf], 0, () => vigas(b, shopW * 0.66, Math.max(3, Math.round(shopW / 1.3)), 0.3, 0.075));
  vine(b, own, [[x1 + s * 0.0, 0, zf - 1.6], [x1 + s * 0.12, 1.3, zf - 1.5], [x1 + s * 0.06, 2.5, zf - 1.2], [x1 - s * 0.3, h + 0.1, zf - 0.9]], 0.6, 0.5);
}

/**
 * They bake with what falls. The leaves go up under the roof by the rope, dry there on racks in the draught, and come down
 * as flour by the canvas sleeve. The great roof is for them: people live under it, in its shade.
 */
function loft(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, s = b.random() < 0.5 ? -1 : 1, h = 2.62, up = floors > 1 ? 2.1 : 0, L = Math.min(5.8, w * 0.62), lx = -s * (w / 2 - L / 2 - 0.45), zb = -1.35, base = h + up - 0.16, eave = base + 1.15, ridge = eave + L * 0.6, z1 = 0.2, z0 = -5.6, front = new Front(b, own), wood = own.wood;
  const kx = s * (w / 2 - 1.42), kr = 1.36, KH = ridge + 0.35, cone = profile([[0, kr], [1.0, kr * 0.98], [2.0, kr * 0.72], [3.2, kr * 0.46], [KH * 0.8, kr * 0.34], [KH * 0.93, kr * 0.3], [KH * 0.96, kr * 0.4], [KH, kr * 0.38]]), kz = -1.25, mouth = archway(1.02, 0.76, 0, 0, 0.5), my = 0.86, zm = kz + kr;
  const cw = Math.min(2.5, L * 0.46), cx = lx - s * (L / 2 - cw / 2 - 0.62), doorX = lx + s * (L / 2 - 0.95), sillY = 0.74;
  front.hole({ flat: archway(cw, 1.4, 0, 0, 0.3), at: [cx, sillY, zb], deep: 0.6, flare: 0.04 }).hole({ flat: rect(0.5, 0.42, 0, 0.21, 0.04), at: [cx + s * (cw / 2 + 0.42), 0.16, zb], deep: 0.34, flare: 0.1 });
  front.door({ at: [doorX, 0, zb], top: 'lintel', ajar: own.alive ? 0.35 : 0.2 }).hole({ flat: mouth, at: [kx, my, zm], deep: 0.7, flare: 0.1 }).hole({ flat: archway(0.6, 0.36, 0, 0, 0.26), at: [kx, 0.26, zm], deep: 0.5 });
  front.window({ at: [s * w * 0.28, 1.2, zb - 5], yaw: Math.PI, w: 0.8, h: 0.6, leaves: true, pot: 0.3 });
  if (up) front.window({ at: [lx - s * L * 0.22, h + 0.72, zb], w: 0.58, leaves: true, pot: 0.1 }).window({ at: [lx + s * L * 0.2, h + 0.72, zb], w: 0.58, leaves: true });
  front.raise([{ w: w - 0.5, h, d: 5, at: [-s * 0.1, 0, zb - 2.5], round: 0.34, batter: 0.14, parapet: [0.3, 0.36], worn: 0 }, ...(up ? [{ w: L - 0.3, h: base + 0.1, d: 4.2, at: [lx, 0, zb - 2.1] as P3, round: 0.3, batter: 0.1 }] : [])], {
    cell: 0.102, more: [turnedBy(cone, -0.6, KH, kr).at(kx, 0, kz), box(cw + 0.5, sillY - 0.1, 0.36, 0.09).at(cx, 0, zb + 0.08)],
    cut: [box(L - 1.0, 2.0, 2.4, 0.14).at(lx, 0.08, zb - 0.5 - 1.2), ellipsoid(kr * 0.68, 0.74, kr * 0.62).at(kx, my + 0.02, kz + 0.08), cylinder(kr * 0.22, 1.6).at(kx, KH - 0.9, kz)],
    look: aged(own, [{ x: -s * (w / 2 - 0.9), y: h - 0.1, z: zb - 5, wide: 0.7, long: 2 }, { x: s * w * 0.3, y: h - 0.1, z: zb - 5, wide: 0.9, long: 1.8 }], (x, y, _z, look) => (Math.abs(x - kx) < kr + 0.1 && y > h + 0.5 && (!up || Math.abs(x - lx) > L / 2) ? { ...look, color: smoked(look.color, ((y - h) / (KH - h)) * 0.6) } : look)),
    reveal: toned((x, y, z) => (Math.abs(x - kx) < 1 && z > kz - 1.2 && y < 2 ? { color: smoked(0x9a5a3c, y > 1.4 ? 0.8 : 0.5), wear: 0.05 } : y > KH - 1.2 ? { color: 0x2c1b15 } : z < zb - 0.5 ? soot(0x8a5a3c, 0.6, 2.4)(x, y) : own.inside)),
  });
  b.at([kx, my, zm - 0.05], 0, () => { voussoirs(b, 1.02, 0.26, { rise: 0.5, tall: 0.22, deep: 0.24, out: 0.09, count: 9, look: { color: 0xa8543a, kind: 'terracotta', wear: 0.12 } }); b.at([0, -0.13, 0.1], 0, () => stone(b, 1.5, 0.14, 0.5, { color: HUE.pale, kind: 'stone', wear: 0.18 })); });
  b.at([kx, my + 0.02, kz + 0.08], 0, () => { vault(b, kr * 0.665, 0.725, kr * 0.605); if (own.alive) glowing(b, kr * 0.665, 0.725, kr * 0.605); }); b.at([-s * w * 0.14, 0, zb - 5.02], Math.PI, () => woodpile(b, own));
  b.at([kx, my + 0.02, kz + kr * 0.4], 0, () => { hearth(b, 0.8, 0.66, own.alive); if (own.alive) b.lamp([0, 0.4, 0.6], 3, 2); });
  own.lived(b, () => { for (const [x, z] of [[-0.45, 0.14], [0.4, 0.17]]) b.at([kx + x, my + 0.01, zm + z], x * 9, () => loaf(b), 0, 0, 1.25); }, () => b.at([kx, my, zm - 0.1], 0, () => drift(b, 0.9, 0.16, 0.34)));
  for (const y of [2.05, KH * 0.62]) b.at([kx, y, kz], 1, () => hoop(b, cone(y) + 0.012, 0.1, { ...IRON, color: 0x5d3c2e, wear: 0.4 }));

  // The loft: posts and braces first, for they carry everything.
  const xl = lx - L / 2 + 0.12, xr = lx + L / 2 - 0.12;
  for (const x of [xl, xr]) { b.at([x, 0, z1 - 0.12], 0, () => stone(b, 0.46, 0.34, 0.46, { color: HUE.pale, kind: 'stone', wear: 0.15 }, { bites: 5 })); timber(b, [x, 0.3, z1 - 0.12], [x + b.between(-0.04, 0.04), base - 0.05, z1 - 0.12], 0.24, 0.24, wood); const q = x < lx ? 1 : -1; timber(b, [x, base - 1.0, z1 - 0.12], [x + q * 0.95, base - 0.1, z1 - 0.12], 0.15, 0.15, wood); timber(b, [x, base - 0.95, z1 - 0.12], [x, base - 0.08, z1 - 1.05], 0.13, 0.14, wood); }
  timber(b, [xl - 0.3, base, z1 - 0.12], [xr + 0.3, base - 0.03, z1 - 0.12], 0.24, 0.27, wood);
  for (let k = 0, n = 6; k < n; k++) { const x = xl + ((xr - xl) * k) / (n - 1); timber(b, [x, base + 0.17, zb - 0.4], [x, base + 0.17, z1 + b.between(0.12, 0.24)], 0.13, 0.15, wood); }
  b.at([lx, base + 0.28, (z1 + z0) / 2], 0, () => b.box(L - 0.02, 0.07, z1 - z0, { ...wood, color: 0x6a4630, bevel: 0.02 }));
  const roofAt = (x: number) => ridge - Math.abs(x - lx) * ((ridge - eave) / (L / 2));
  // The gable, open to the wind: racks and what dries on them.
  const zg = z1 - 0.06;
  for (const x of [xl, lx - L * 0.17, lx + L * 0.17, xr]) timber(b, [x, base + 0.3, zg], [x, roofAt(x) - 0.12, zg], 0.17, 0.17, wood);
  timber(b, [xl, eave - 0.02, zg], [xr, eave - 0.04, zg], 0.17, 0.2, wood);
  timber(b, [lx, eave, zg], [lx, ridge - 0.2, zg], 0.16, 0.16, wood);
  // Its trays lean toward the street, as in a shop window: bread on the two that one sees best, leaves above, where it is hottest.
  b.at([lx, 0, 0], 0, () => { for (let k = 0; k < 4; k++) { const y = base + 0.5 + k * 0.56, half = Math.min(L / 2 - 0.22, (ridge - y) / ((ridge - eave) / (L / 2)) - 0.42); if (half < 0.4) break; b.apart(() => b.at([0, y, zg - 0.12], 0, () => {
    b.box(half * 2, 0.045, 0.78, { ...wood, color: 0xb98c5a, bevel: 0.01, ghost: true }); b.at([0, 0.03, 0.4], 0, () => b.box(half * 2, 0.09, 0.035, { ...wood, color: 0xa5764a, bevel: 0.008, ghost: true }));
    if (k > 1) { b.at([0, 0.05, 0], 0, () => (own.alive ? fallen(b, half * 1.94, 0.74, 0.2, Math.round(half * 24 * (0.5 + own.design.rich * 0.5)), 0.25) : b.at([half * 0.4, 0, 0], 0, () => fallen(b, half * 0.6, 0.6, 0.06, 12)))); return; }
    own.lived(b, () => { const n = Math.round(half * 2.3); for (let j = 0; j < n; j++) if (j !== (k ? 1 : n - 2)) b.at([((j + 0.5) / n - 0.5) * half * 1.9, 0.045, 0.02], (j + k) % 3 ? j * 2.1 : 1.3, () => loaf(b, (j + k) % 3 === 0), 0, 0, b.between(1.6, 1.8)); }, () => b.at([half * 0.5, 0.04, 0], 0, () => fallen(b, half * 0.5, 0.5, 0.05, 8)));
  }, 0.26, own.alive || k !== 2 ? 0 : 0.05)); } });
  b.at([lx - s * 0.5, eave - 0.1, zg + 0.2], 0, () => lantern(b, 0.02, 0.9, own.alive ? 1.7 : 0, 5));
  // Behind the racks it is dark.
  b.at([lx, 0, zg - 0.95], 0, () => b.slab([[-L / 2 + 0.1, base + 0.3], [L / 2 - 0.1, base + 0.3], [L / 2 - 0.1, eave - 0.1], [0, ridge - 0.2], [-L / 2 + 0.1, eave - 0.1]], 0.04, { color: 0x4a3022, kind: 'wood', wear: 0.2, bevel: 0 }));
  { const zr = z0 + 0.25, n = 9; for (let k = 0; k < n; k++) { const x0 = lx + ((k + 0.03) / n - 0.5) * (L - 0.2), x1 = lx + ((k + 0.95) / n - 0.5) * (L - 0.2); if (k === 4 || (!own.alive && k === 6)) continue; b.at([0, 0, zr], 0, () => b.slab([[x0, base + 0.25], [x1, base + 0.25 - b.between(0, 0.06)], [x1, roofAt(x1) - 0.2], [x0, roofAt(x0) - 0.2]], 0.045, { ...wood, color: tinted(b, k === 2 ? own.dress.door : 0xa27a50, 0.13), bevel: 0 })); } }
  // The sides: slats that turn with the season.
  for (const q of [-1, 1]) b.at([lx + q * (L / 2 - 0.06), 0, 0], (q * Math.PI) / 2, () => { for (let k = 0; k < 5; k++) for (let n = 0; n < 3; n++) b.at([-q * (z1 - 0.95 - n * 1.9), base + 0.44 + k * 0.16, 0], 0, () => b.slab([[-0.93, -0.085], [0.93, -0.085], [0.93, 0.085], [-0.93, 0.085]], 0.028, { ...wood, color: tinted(b, 0xa27a50, 0.12), bevel: 0.008, ghost: true }), -0.5 + b.between(-0.05, 0.05), b.between(-0.008, 0.008) + (!own.alive && k === 3 && n === 1 ? 0.12 : 0)); });
  for (const q of [-1, 1]) b.at([lx, ridge + 0.1, (z1 + z0) / 2 + 0.22], (q * Math.PI) / 2, () => roofing(b, z1 - z0 + 1.1, { run: L / 2 + 0.5, drop: (ridge - eave) * (1 + 1 / L), sag: 0.1, color: tileOf(own), droop: own.alive ? undefined : (u) => (q > 0 ? 0.3 * Math.max(0, u - 0.7) : 0), rafters: 1, board: 0.12, ridge: q > 0, step: 0.68, tile: 0.46, moss: own.alive ? 0.2 : 0.02 }));
  // The barge boards, and the beam that lifts.
  for (const q of [-1, 1]) timber(b, [lx, ridge + 0.02, z1 + 0.68], [lx + q * (L / 2 + 0.42), eave - 0.5 * ((ridge - eave) / (L / 2)) + 0.02, z1 + 0.68], 0.09, 0.24, wood);
  timber(b, [lx, ridge - 0.34, -1.2], [lx, ridge - 0.3, z1 + 1.35], 0.17, 0.2, wood);
  const hx = lx, hz = z1 + 1.12, low = own.alive ? 1.75 : 0.62;
  b.at([hx, ridge - 0.58, hz], 0, () => { b.lathe([[0.04, -0.05], [0.16, -0.045], [0.12, 0], [0.16, 0.045], [0.04, 0.05]], 16, { color: 0x8a5a36, kind: 'wood', ghost: true }); }, 0, Math.PI / 2);
  rope(b, [hx + 0.12, ridge - 0.56, hz], [hx + 0.12, low + 0.62, hz], 0, 0.016); rope(b, [hx - 0.12, ridge - 0.56, hz], [xl + (s > 0 ? 0 : xr - xl), 1.3, z1 + 0.03], 0.12, 0.016);
  b.at([hx + 0.12, low, hz], 0.3, () => { creel(b, 0.34, 0.4, () => (own.alive ? fallen(b, 0.6, 0.6, 0.18, 28) : undefined)); for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; b.tube([[Math.sin(a) * 0.35, 0.4, Math.cos(a) * 0.35], [0, 0.64, 0]], 0.012, 5, { color: 0xb08a55, kind: 'straw', ghost: true }); } }, 0, own.alive ? 0 : 0.2);
  // The sleeve: what comes down is as fine as flour.
  b.at([cx + s * (cw / 2 + 0.44), 0, zb + 0.62], 0, () => {
    if (own.alive) { const [a, c] = [HUE.linen, 0xd9c7a0]; b.sheet((u, v) => { const t = u * TAU, r = 0.3 - 0.17 * v ** 0.7 + 0.018 * Math.sin(v * 24) + 0.012 * Math.sin(t * 5); return [Math.cos(t) * r + 0.05 * Math.sin(v * 3), base + 0.2 - v * (base - 0.95), Math.sin(t) * r]; }, 14, 14, 0.012, { color: a, kind: 'cloth', wear: 0.12, ghost: true }, undefined, (_, v) => (Math.abs(((v * 6) % 1) - 0.5) < 0.06 ? c : a)); }
  });
  b.at([cx, 0, zb], 0, () => {
    b.at([0, sillY + 0.04, 0.08], 0, () => counter(b, own, cw + 0.42, 0.7, -s)); racks(b, own, cw + 0.4, -2.8, [1.02, 1.56]); b.at([0, 2.05, -1.0], 0, () => lantern(b, 0.08, 0.8, own.alive ? 1.2 : 0, 5));
    timber(b, [-cw / 2 - 0.25, sillY + 1.5, 0.02], [cw / 2 + 0.25, sillY + 1.48, 0.02], 0.2, 0.22, wood);
    b.at([s * (cw / 2 + 0.42), 0.16, 0.06], 0, () => { b.at([0, -0.16, 0.56], 0, () => { b.clay(carve(0.02, cylinder(0.36, 0.62, 0.03), cylinder(0.3, 0.6).at(0, 0.14, 0)), { color: 0x8a5a36, kind: 'wood', wear: 0.2 }, { cell: 0.05 }); for (const y of [0.14, 0.48]) b.at([0, y, 0], 0, () => hoop(b, 0.36, 0.05)); own.lived(b, () => b.at([0, 0.5, 0], 0, () => b.lathe([[0.31, 0], [0.18, 0.08], [0, 0.15]], 16, { color: 0xe6d3a4, kind: 'sand', ghost: true }))); }); });
  });
  b.at([doorX + s * 0.0, 0, zb], 0, () => { b.at([0, 0, 0.3], 0, () => stone(b, 1.2, 0.13, 0.44, { color: HUE.pale, kind: 'stone', wear: 0.15 })); own.lived(b, () => own.extra(b, 0.4, () => b.at([s * 0.72, 0, 0.36], 0, () => sack(b, 0.56))), () => b.at([0, 0, 0.1], 0, () => drift(b, 1.7, 0.34, 0.6))); });
  own.lived(b, () => { b.at([xr + (s > 0 ? 0.7 : xl - xr - 0.7), 0, 0.35], 0, () => leafHeap(b, 0.5, 0.42, own.design.rich)); });
  b.at([lx - s * (L / 2 - 0.12), base - 0.85, z1], 0, () => sign(b, 0.8, 0.8, 0.55, FOOD, LOAF, { lost: !own.alive }));
}

/**
 * The oven of everybody. Three mouths, three heats: the bread, the leaves to dry, the feet to warm. Each family has its
 * board and its mark. The smallest has not been lit since the cut: somebody has hung a curtain there, and sleeps in it.
 */
function common(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, s = b.random() < 0.5 ? -1 : 1, k0 = Math.min(1.08, w / 9.2), radii = [1.36 * k0, 1.1 * k0, 0.86 * k0], tops = floors > 1 ? [6.4, 5.5, 5.0] : [5.1, 3.9, 2.95], front = new Front(b, own), h = 2.35, zw = -1.5;
  let x = -s * (w / 2 - 0.1);
  const domes = radii.map((r, k) => { const at = x + s * r; x += s * r * 1.84; const neck = profile([[0, r], [0.55, r * 1.0], [r * 0.95 + 0.25, r * 0.74], [r * 1.25 + 0.45, r * 0.46], [tops[k] * 0.75, Math.max(0.29, r * 0.3)], [tops[k] - 0.36, Math.max(0.27, r * 0.27)], [tops[k] - 0.22, Math.max(0.36, r * 0.36)], [tops[k], Math.max(0.34, r * 0.34)]]); return { x: at, r, z: -r + 0.25, top: tops[k], neck, y: [0.8, 0.72, 0.42][k], mw: r * [0.82, 0.8, 0.95][k], mh: r * [0.62, 0.6, 0.86][k] }; });
  const shed = Math.abs(s * w / 2 - x) - 0.15, sx = s * (w / 2 - shed / 2 - 0.05);
  for (const one of domes) front.hole({ flat: archway(one.mw, one.mh, 0, 0, one.mw * 0.46), at: [one.x, one.y, one.z + one.r], deep: 0.7, flare: 0.1 });
  front.door({ at: [sx + s * shed * 0.2, 0, zw - 0.6], top: 'lintel', w: 0.8, ajar: own.alive ? 0.4 : 0.15 });
  // The end of the row, and behind: an oven that has grown fat has pushed the wall out.
  const back = zw - 4.6, end = -s * (w / 2 - 0.15), bulges = domes.slice(0, 2).map((one, k) => ({ x: one.x + s * (k ? 0.25 : 0.12), y: 0.75, r: one.r * (k ? 0.72 : 0.9) }));
  front.window({ at: [end, 1.05, zw - 2.4], yaw: (-s * Math.PI) / 2, w: 0.66, h: 0.7, leaves: true, pot: 0.2 }).door({ at: [s * w * 0.3, 0, back], yaw: Math.PI, top: 'lintel', ajar: own.alive ? 0.25 : 0.1 });
  if (floors > 1) for (const [k, q] of [-0.3, -0.06, 0.2].entries()) front.window({ at: [s * w * q, h + 0.75, zw - 0.9], w: 0.5, h: 0.7, leaves: k !== 1, pot: 0.2 + k * 0.2 });
  front.raise([{ w: w - 0.3, h, d: 4, at: [0, 0, zw - 0.6 - 2], round: 0.36, batter: 0.12, parapet: [0.3, 0.36], worn: 1 }, { w: w - shed - 0.7, h: h - 0.15, d: 2, at: [-s * (shed / 2 + 0.2), 0, zw - 0.2], round: 0.4, batter: 0.1 }, ...(floors > 1 ? [{ w: w * 0.78, h: h + 2.25, d: 3, at: [-s * w * 0.04, 0, zw - 0.9 - 1.5] as P3, round: 0.4, batter: 0.08, parapet: [0.3, 0.36] as [number, number], worn: 1 }] : [])], {
    cell: 0.085, more: domes.map((one) => turnedBy(one.neck, -0.6, one.top, one.r).at(one.x, 0, one.z)).concat(box(w - shed - 0.5, 0.42, 1.0, 0.1).at(-s * (shed / 2 + 0.1), 0, 0.05), ...bulges.map((one) => ellipsoid(one.r, one.r * 1.15, 0.62).at(one.x, one.y, back + 0.08))),
    cut: domes.flatMap((one) => [ellipsoid(one.r * 0.7, one.mh * 1.05, one.r * 0.66).at(one.x, one.y + 0.02, one.z + 0.06), cylinder(one.r * 0.17, 0.6).at(one.x, one.top - 0.32, one.z)]),
    look: aged(own, [{ x: -s * w * 0.1, y: h - 0.1, z: back, wide: 0.6, long: 1.8 }, { x: s * w * 0.42, y: h - 0.1, z: back, wide: 0.6, long: 2 }], (px, y, _z, tones) => { let t = 0; for (const one of domes) if (Math.abs(px - one.x) < one.r * 0.6 && y > one.top * 0.62) t = Math.max(t, (y / one.top - 0.62) * 1.8); if (_z < back + 0.3) for (const one of bulges) t = Math.max(t, 0.42 * (1 - Math.hypot(px - one.x, (y - one.y - 0.25) * 0.8) / one.r)); return t > 0 ? { ...tones, color: smoked(tones.color, t) } : tones; }),
    reveal: toned((px, y, z) => (z > zw - 0.1 && y < 2.2 ? { color: smoked(0x9a5a3c, 0.55), wear: 0.05 } : y > 2.4 ? { color: 0x2c1b15 } : own.inside)),
  });
  for (const one of bulges) b.at([one.x, one.y, back - 0.42], Math.PI, () => { crack(b, [[one.r * 0.2, one.r * 0.6], [one.r * 0.55, one.r * 1.05], [one.r * 0.5, one.r * 1.6]], 0.024); crack(b, [[-one.r * 0.5, one.r * 0.3], [-one.r * 0.85, one.r * 0.75]], 0.02); });
  own.lived(b, () => own.extra(b, 0.25, () => b.at([bulges[0].x + s * bulges[0].r * 1.5, 0, back - 0.4], 0.2, () => { stone(b, 0.5, 0.42, 0.4, { color: HUE.pale, kind: 'stone', wear: 0.15 }); b.at([0, 0.42, 0], 0.4, () => creel(b, 0.2, 0.16)); })));
  domes.forEach((one, k) => b.apart(() => {
    if (k < 2) b.at([one.x, one.y + 0.02, one.z + 0.06], 0, () => { vault(b, one.r * 0.685, one.mh * 1.03, one.r * 0.645); if (own.alive) glowing(b, one.r * 0.685, one.mh * 1.03, one.r * 0.645); });
    b.at([one.x, one.y, one.z + one.r - 0.06], 0, () => { voussoirs(b, one.mw, one.mh - one.mw * 0.46, { rise: one.mw * 0.46, tall: 0.2, deep: 0.24, out: 0.09, count: 11, look: { color: [0xa8543a, 0xb97a4a, 0xc9a878][k], kind: 'brick', wear: 0.12 } }); b.at([0, -0.12, 0.08], 0, () => stone(b, one.mw + 0.4, 0.13, 0.46, { color: HUE.pale, kind: 'stone', wear: 0.18 })); });
    for (const y of [one.top * 0.5, one.top * 0.78]) b.at([one.x, y, one.z], k, () => hoop(b, one.neck(y) + 0.012, 0.08, { ...IRON, color: 0x5d3c2e, wear: 0.4 }));
    b.at([one.x, one.y + 0.02, one.z + one.r * 0.42], 0, () => {
      if (k === 0) { hearth(b, one.mw * 0.8, 0.62, own.alive); if (own.alive) b.lamp([0, 0.4, 0.7], 3, 2); }
      if (k === 1) { hearth(b, one.mw * 0.7, 0.2, own.alive); own.lived(b, () => { b.at([0, 0.02, 0.36], 0, () => fallen(b, one.mw * 0.8, 0.4, 0.07, 26, 0.2)); b.lamp([0, 0.3, 0.6], 2.2, 0.9); }); }
      if (k === 2) own.lived(b, () => {
        const [a, c] = own.dress.cloth, hw = one.mw * 0.5;
        // Drawn on one side only: it is warm in there.
        b.sheet((u, v) => { const px = -hw + u * hw * 1.15 * (1 - 0.35 * v * (1 - v)); return [px, one.mh * 0.94 - v * one.mh * 0.9, one.r * 0.5 + 0.035 * Math.sin(u * 22)]; }, 18, 8, 0.012, { color: a, kind: 'cloth', wear: 0.2, ghost: true }, undefined, (_, v) => (v > 0.84 && v < 0.93 ? c : a));
        b.at([0.05, 0, 0.0], 0, () => b.box(one.r * 0.95, 0.12, one.r * 0.8, { color: 0xd9c7a0, kind: 'cloth', bevel: 0.05, soft: true, ghost: true })); b.at([one.mw * 0.22, 0.12, 0.1], 0.2, () => b.box(0.3, 0.1, 0.2, { color: own.dress.bright, kind: 'cloth', bevel: 0.045, soft: true, ghost: true }));
        b.at([one.mw * 0.28, one.mh * 0.95, 0.05], 0, () => lantern(b, 0.02, 0.5, 1.2, 3));
      });
    });
    own.lived(b, () => { if (k === 0) for (const px of [-0.36, 0.38]) b.at([one.x + px, one.y + 0.01, one.z + one.r + 0.14], px * 9, () => loaf(b), 0, 0, 1.3); }, () => b.at([one.x, one.y, one.z + one.r - 0.1], 0, () => drift(b, one.mw * 0.9, 0.14, 0.32)));
  }));
  // The shed: the table where all the quarter kneads, the boards of the families.
  const zt = 0.35, wood = own.wood;
  for (const q of [-1, 1]) b.apart(() => { const px = sx + q * (shed / 2 - 0.12); b.at([px, 0, zt - 0.15], 0, () => stone(b, 0.36, 0.22, 0.36, { color: HUE.pale, kind: 'stone', wear: 0.15 })); timber(b, [px, 0.2, zt - 0.15], [px + b.between(-0.04, 0.04), 2.08, zt - 0.15], 0.17, 0.17, wood); timber(b, [px, 1.45, zt - 0.15], [px - q * 0.55, 2.04, zt - 0.15], 0.1, 0.1, wood); });
  timber(b, [sx - shed / 2 - 0.1, 2.14, zt - 0.15], [sx + shed / 2 + 0.1, 2.11, zt - 0.15], 0.18, 0.2, wood);
  b.at([sx, 2.86, zw - 0.62], 0, () => roofing(b, shed + 0.4, { run: zt - zw + 0.95, drop: 0.52, sag: own.alive ? 0.06 : 0.2, color: tileOf(own), moss: own.alive ? 0.2 : 0.02 }));
  b.at([sx - s * 0.1, 0, -0.55], 0, () => { b.clay(carve(0.04, box(shed - 0.7, 0.12, 0.72, 0.04).at(0, 0.62, 0), ellipsoid(shed * 0.3, 0.05, 0.24).at(0, 0.75, 0.05)).uneven(0.01, 0.3, 4), { color: 0xb88a58, kind: 'wood', wear: 0.12 }, { cell: 0.05 }); for (const q of [-1, 1]) timber(b, [q * (shed / 2 - 0.55), 0, 0], [q * (shed / 2 - 0.6), 0.62, 0], 0.16, 0.42, wood); own.lived(b, () => { for (const [px, z, k] of [[-0.35, 0.05, 1.2], [0.0, -0.08, 1.1], [0.34, 0.1, 1.25]]) b.at([px, 0.73, z], px, () => b.lathe([[0.1, 0], [0.13, 0.03], [0.11, 0.09], [0, 0.12]], 14, { color: 0xeedcb4, kind: 'plain', ghost: true }), 0, 0, k); }); });
  own.extra(b, 0.2, () => b.at([sx - s * (shed / 2 - 0.55), 0, zw - 0.58], 0, () => { const marks = [own.dress.cloth[0], own.dress.door, HUE.chevron, HUE.slate, 0x9c6f86, HUE.green]; for (let k = 0; k < own.some(6, 2); k++) b.at([(k % 3 - 1) * 0.29, 0.86 + Math.floor(k / 3) * 0.62, 0.03], 0, () => { b.slab([[-0.11, 0], [0.11, 0], [0.12, 0.42], [0.04, 0.46], [0.03, 0.54], [-0.03, 0.54], [-0.04, 0.46], [-0.12, 0.42]], 0.03, { color: 0xc99b63, kind: 'wood', bevel: 0.01, ghost: true, front: true }); b.at([0, 0.21, 0.03], 0, () => b.slab(k % 3 === 0 ? [[-0.06, -0.06], [0.06, -0.06], [0, 0.07]] : k % 3 === 1 ? [[-0.06, -0.02], [0.06, -0.02], [0.06, 0.02], [-0.06, 0.02]] : [[0, -0.07], [0.055, 0], [0, 0.07], [-0.055, 0]], 0.012, { color: marks[k], kind: 'plain', bevel: 0.002, ghost: true, front: true })); }, 0, b.between(-0.05, 0.05)); }));
  b.at([sx, 1.95, -0.3], 0, () => lantern(b, 0.04, 0.8, own.alive ? 1 : 0, 5));
  own.lived(b, () => own.extra(b, 0.35, () => { b.at([sx + s * (shed / 2 - 0.62), 0, 0.1], 0, () => sack(b, 0.55)); b.at([domes[1].x, 0.42, 0.42], 0, () => creel(b, 0.2, 0.18, () => fallen(b, 0.34, 0.34, 0.1, 18))); b.at([domes[2].x + s * 0.5, 0.42, 0.3], 0, () => pot(b, 0.11, 0.17, HUE.tile, 'flower')); }), () => b.at([sx, 0, 0.1], 0, () => drift(b, shed, 0.4, 0.8)));
  b.at([domes[1].x - s * 0.95, 2.3, zw + 0.85], 0, () => sign(b, 0.9, 0.82, 0.56, FOOD, LOAF, { lost: !own.alive }));
}

/** The oven decides of everything: who lives near it, who waits before it, what is put to dry above it. */
export const TYPE: Typology = {
  name: 'Boulangerie', floors: [1, 2], width: [8, 11], deep: 7, matters: ['adobe', 'brick', 'lime', 'stone'], dresses: ['petals', 'belt', 'gardens', 'under', 'pistil'],
  plans: ['Le grand four', 'Le séchoir', 'Le four commun'],
  draw(b, own) { [kiln, loft, common][own.plan](b, own); },
};
