import { archway, box, carve, cylinder, ellipsoid, type Shape } from '../../architecture/clay/sdf';
import { stone, tinted, type Body } from '../../architecture/clay/masonry';
import { curve, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { HUE, lantern, main, timber, valve } from '../../quarter/fittings';
import { bucket, chevrons, drum, hoist, lerp, log, rim, shade, stool, table, tin, TOOL, tyre, washingLine } from '../../quarter/parts-a';
import { copperLeaf, trickle } from '../../quarter/parts-C';
import { drift } from '../../quarter/parts-d';
import { patched } from '../../quarter/parts-e';
import { aged, atWork, chassis, drawn, engine, IRON, jar, jib, moving, repotting, seedling, sign, soil, toolBoard, toned, truck, turnedBy } from '../craft';
import type { Own, Typology } from '../design';
import { Front, vine } from '../front';

const REPAIR = 0x3f7f78, WRENCH = [drawn(TOOL.wrench as [number, number][], 0.62, -0.9)], GIRDER: Look = { color: 0x93602f, kind: 'metal', wear: 0.42 }, SOIL = 0x4a2f20;
const sheets = (own: Own): number[] => (own.alive ? [0xa79c90, 0x9b8f84, 0xb3a690, 0xa5674c, 0xb9a88c, own.dress.door] : [0xa08e7e, 0x9a7a62, 0xa5674c, 0x9c8a78]);
/** The ground of a place where trucks drip: a floor of beaten earth, dark where they have stood. */
function ground(b: Builder, w: number, d: number, x: number, z: number, spots: readonly P3[], wet: readonly P3[] = []): void { b.clay(box(w, 0.4, d, 0.05).at(x, -0.35, z).uneven(0.014, 1.3, 4, 2), (px, _, pz) => ({ color: spots.some(([sx, , sz]) => Math.hypot(px - sx, pz - sz) < 0.7 + 0.2 * Math.sin(px * 5 + pz * 3)) ? 0x8a7058 : wet.some(([sx, , sz]) => Math.hypot((px - sx) * 0.8, pz - sz) < 0.8 + 0.22 * Math.sin(px * 4 - pz * 3)) ? 0x7c5f4c : 0xcaac86, kind: 'stone', wear: 0.2 }), { cell: 0.2, error: 0.01, floor: -0.3 }); }
/** One hole for two trades: trucks stand over it in the morning; at noon planks cover one half of it, and earth fills the other. A kerb of pale stones, for one has fallen in, and a ladder. */
function pit(b: Builder, own: Own, w = 1.5, d = 2.4): void {
  const kerb = 0.24, pale = (): Look => ({ color: tinted(b, 0xe0cfa8, 0.07), kind: 'stone', wear: 0.18 });
  for (const s of [-1, 1]) for (let k = 0, n = 5; k < n; k++) b.at([s * (w / 2 + 0.11), 0, ((k + 0.5) / n - 0.5) * (d + 0.4)], b.between(-0.03, 0.03), () => b.box(0.25, kerb + b.between(-0.02, 0.03), (d + 0.4) / n - 0.025, { ...pale(), bevel: 0.035, soft: true }));
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) b.at([((k + 0.5) / 3 - 0.5) * w, 0, s * (d / 2 + 0.08)], b.between(-0.03, 0.03), () => b.box(w / 3 - 0.025, kerb + b.between(-0.02, 0.02), 0.24, { ...pale(), bevel: 0.035, soft: true }));
  b.at([0, 0.052, 0], 0, () => b.slabFlat(w, d, { color: 0x2a1a13, kind: 'plain', ghost: true }));
  const front = d * 0.27; b.clay(box(w - 0.02, 0.34, d * 0.44, 0.05).at(0, own.alive ? -0.15 : -0.2, front).uneven(0.05, 0.25, 5, 2), { color: own.alive ? SOIL : 0xa58560, kind: 'sand', wear: 0.2 }, { cell: 0.09, error: 0.01, floor: 0 });
  own.lived(b, () => { for (let k = 0; k < 6; k++) b.at([(k % 3 - 1) * 0.42, 0.16, front + (k > 2 ? 0.24 : -0.2)], k, () => { for (let n = 0; n < 5; n++) b.blade([0, 0, 0], n * 1.26, b.between(0.5, 1.1), 0.2, 0.09, 0.6, HUE.leaf, HUE.young, 2); }); });
  // The ladder comes out of the dark end.
  for (const x of [-0.2, 0.2]) b.tube([[x, 0.03, -d * 0.12], [x, 1.02, -d * 0.44]], 0.032, 6, { color: 0xb98a54, kind: 'wood', wear: 0.2, ghost: true }); for (let k = 0; k < 4; k++) b.tube([[-0.24, 0.16 + k * 0.23, -d * (0.162 + k * 0.074)], [0.24, 0.16 + k * 0.23, -d * (0.162 + k * 0.074)]], 0.02, 5, { color: 0xb98a54, kind: 'wood', wear: 0.2, ghost: true });
  for (let k = 0; k < 2; k++) timber(b, [w * (-0.62 + 0.03 * k), kerb + 0.05, d * (0.015 - k * 0.1)], [w * (0.62 - 0.04 * k), kerb + 0.05, d * (0.02 - k * 0.1)], 0.22, 0.06, { ...own.wood, color: tinted(b, 0x9a6b42, 0.1) });
}
/** An old rail, one rust from end to end, and what rolls on it; the only bright thing is the hook. Along +z; it hangs by iron stirrups at `ties` [m along it, m up to what holds it]; its hook at `at`. */
function beam(b: Builder, from: number, to: number, at: number, drop: number, ties: readonly (readonly [number, number])[]): void {
  timber(b, [0, 0, from], [0, 0, to], 0.07, 0.24, GIRDER); for (const s of [-1, 1]) timber(b, [0, s * 0.12, from], [0, s * 0.12, to], 0.2, 0.04, GIRDER);
  b.at([0, 0.02, to - 0.07], 0, () => b.box(0.26, 0.2, 0.09, { ...GIRDER, color: 0x6e4a30, bevel: 0.02 }));
  for (const [z, up] of ties) { for (const s of [-1, 1]) b.tube([[s * 0.13, up, z], [s * 0.13, -0.15, z]], 0.02, 5, IRON, false); b.at([0, -0.17, z], 0, () => b.box(0.34, 0.035, 0.09, { ...IRON, bevel: 0.008, ghost: true })); b.at([0, up - 0.02, z], 0, () => b.box(0.34, 0.035, 0.09, { ...IRON, bevel: 0.008, ghost: true })); }
  b.at([0, 0, at], 0, () => { for (const s of [-1, 1]) { b.at([s * 0.07, -0.2, 0], 0, () => b.box(0.025, 0.26, 0.3, { ...GIRDER, color: 0x6e4a30, bevel: 0.01, ghost: true })); for (const z of [-0.09, 0.09]) b.at([s * 0.06, -0.06, z], 0, () => b.lathe([[0, -0.03], [0.055, -0.03], [0.055, 0.03], [0, 0.03]], 10, IRON), 0, Math.PI / 2); } b.at([0, -0.1, 0], 0, () => hoist(b, drop)); });
}
/** Wheels wait by size, and pots by size: one tries both on. */
function sizes(b: Builder, own: Own): void { for (let k = 0; k < own.some(4, 2); k++) b.at([b.between(-0.05, 0.05), k * 0.23, b.between(-0.04, 0.04)], k, () => tyre(b, 0.36, 0.24)); own.lived(b, () => own.extra(b, 0.4, () => b.at([0, 0.23 * own.some(4, 2), 0], 0, () => { jar(b, 0.2, 0.3, HUE.tile, false); for (let k = 0; k < 9; k++) b.blade([0, 0.26, 0], k * 0.7, b.between(0.6, 1.2), 0.36, 0.09, 0.8, HUE.leaf, HUE.young, 3); }))); }
/** The copper leaf that drinks the dew, and its foot. */
function dew(b: Builder, s: number, size = 1): void { for (const [a, l] of [[-0.75, 1.15], [0.55, 1.35], [1.75, 1.0]]) b.at([0, 0.35, 0], a * s, () => copperLeaf(b, l * size, l * 0.78 * size, 0.18), -0.62); b.lathe([[0.16, -0.3], [0.12, 0.1], [0.2, 0.36], [0.14, 0.4], [0, 0.36]], 14, { color: HUE.oxide, kind: 'copper', ghost: true }); }

/**
 * A hall under one bent sheet of iron, and its gable is a flower: the boards go round a window like petals. The beam comes
 * out of its heart, with somebody in the slings: in the afternoon the hoist that lifts engines lifts people out of a pot
 * that has become too tight.
 */
function vault(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, s = b.random() < 0.5 ? -1 : 1, H = Math.min(4.1, w * 0.335), cx = -s * (w / 2 - H - 0.25), y0 = 2.5, R = H * 0.68, z0 = -6.9, z1 = 0.95, front = new Front(b, own), wood = own.wood;
  const curveOf = (t: number, z: number, up = 0): P3 => { const a = t * 1.62; return [cx + Math.sin(a) * (H + 0.32 + up), y0 - 0.02 + Math.cos(a) * (R + up) - 0.12 * Math.sin((Math.min(0, z) / z0) * Math.PI), z]; };
  const ox0 = cx + s * (H + 0.1), ox1 = s * (w / 2), ow = Math.abs(ox1 - ox0), ox = (ox0 + ox1) / 2, zo = -0.5, oh = floors > 1 ? 4.9 : 2.75, doorX = ox + s * Math.min(0.2, ow * 0.1), office = ow > 1.5;
  if (office) { front.door({ at: [doorX, 0, zo], top: 'arch', ajar: own.alive ? 0.4 : 0.1 }); if (floors > 1) front.window({ at: [doorX, 3.1, zo], w: 0.62, h: 0.85, top: 'arch', leaves: true, pot: 0.2 }); }
  front.hole({ flat: archway(1.15, 1.05), at: [cx - s * 0.5 * H, 1.0, z0 + 0.42], deep: 0.7 }).window({ at: [cx + s * 0.55 * H, 1.15, z0 - 0.02], yaw: Math.PI, w: 0.72, h: 0.8, leaves: true, pot: 0.2 });
  const side: Body = { w: 0.62, h: y0 + 0.1, d: 7.0, at: [0, 0, 0], round: 0.2, batter: 0.16, parapet: [0.12, 0.12], worn: 0 };
  const buttress: Shape[] = [-1, 1].map((q) => box(0.95, 1.5, 1.05, 0.3).at(cx + q * (H + 0.02), 0, -0.05));
  front.raise([{ ...side, at: [cx - H, 0, -3.35] }, { ...side, at: [cx + H, 0, -3.35] }, { w: H * 2, h: y0 + 0.05, d: 0.45, at: [cx, 0, z0 + 0.2], round: 0.12, batter: 0.05 }, ...(office ? [{ w: ow + 0.2, h: oh, d: 4.2, at: [ox - s * 0.1, 0, zo - 2.1] as P3, round: 0.4, batter: 0.16, parapet: [0.36, 0.42] as [number, number], worn: 1 }] : [])], { cell: 0.1, more: buttress,
    look: aged(own, [{ x: cx + s * H * 0.98, y: y0 - 0.1, z: z0, wide: 0.8, long: 2 }, { x: cx + s * (H + 0.1), y: oh, z: zo, wide: 0.45, long: 1.7 }], (x, _y, z, look) => (Math.abs(x - cx) < H - 0.2 && z > z0 + 0.3 && z < 0.4 ? { ...look, color: own.alive ? 0xe2c79c : 0xc9ab84, wear: 0.05 } : look)),
    // Its coat has gone at one corner only, where the lorries turn.
    scars: [{ at: [cx - s * (H + 0.2), 0.75, z0 + 0.1], size: 0.5 + own.design.wear, tall: 1.1 }, { at: [cx - s * (H - 0.35), 0.35, z0], size: 0.4 + own.design.wear, tall: 0.6 }, { at: [cx + s * (H - 0.1), 0.5, 0.45], size: 0.35 + own.design.wear * 0.6, tall: 0.9 }] });
  ground(b, H * 2 - 0.4, 7.6, cx, -3.0, [[cx + s * 1.2, 0, 0.2], [cx - s * H * 0.45, 0, -4.6]]);

  // Ribs of bent wood, and what the roof is nailed to.
  for (const [k, z] of [0.12, -2.3, -4.6, z0 + 0.25].entries()) { b.tube(Array.from({ length: 17 }, (_, n) => curveOf(lerp(-0.95, 0.95, n / 16), z, -0.17)), k ? 0.1 : 0.14, 8, wood); timber(b, [cx - H - 0.1, y0, z], [cx + H + 0.1, y0 - 0.03, z], k ? 0.16 : 0.26, k ? 0.18 : 0.3, wood); }
  for (const t of [-0.75, -0.4, 0, 0.4, 0.75]) b.tube([0.85, -3, z0 - 0.2].map((z) => curveOf(t, z, -0.06)), 0.055, 5, wood);
  const colors = sheets(own), gone = (i: number, j: number) => !own.alive && ((i === 2 && j === 0) || (i === 4 && j === 1));
  tin(b, (u, v) => curveOf(lerp(0, 1, v), lerp(z1, z0 - 0.4, u), 0.03), [6, 2], { waves: 4, colors, nv: 4, deep: 0.03, gone });
  tin(b, (u, v) => curveOf(-lerp(0, 1, v), lerp(z0 - 0.4, z1, u), 0.03), [6, 2], { waves: 4, colors, nv: 4, deep: 0.03 });
  for (const [from, to] of [[-0.98, -0.34], [-0.33, 0.36], [0.37, 0.98]] as const) b.sheet((u, v) => { const p = curveOf(lerp(from, to, u), z1 - 0.03); return [p[0], p[1] - 0.24 + v * 0.32, p[2]]; }, 12, 1, 0.07, { color: tinted(b, own.dress.door, 0.08), kind: 'wood', wear: 0.3, ghost: true });
  // The flower of boards. Its heart is a window; two petals have been changed.
  const petals = 13, r0 = 0.86, zg = 0.16, edge = (a: number) => 1 / Math.hypot(Math.sin(a) / (H + 0.1), Math.cos(a) / (R - 0.16)), yb = y0 + 0.14;
  for (let k = 0; k < petals; k++) {
    if (!own.alive && (k === 3 || k === 9)) continue;
    const a = (k / (petals - 1) - 0.5) * Math.PI * 0.965, half = (Math.PI / (petals - 1)) * 0.47, out = edge(a), at = (q: number, r: number): [number, number] => [Math.sin(a + q * half) * r, Math.max(0, Math.cos(a + q * half) * r)];
    const color = k === 4 ? HUE.slate : k === 10 ? 0xc49a68 : k % 2 ? own.dress.door : HUE.pale;
    b.at([cx, yb, zg + (k % 2) * 0.03], 0, () => b.slab([at(-1, r0), at(1, r0), at(1.0, lerp(r0, out, 0.5)), at(0.98, out * 0.93), at(0.5, Math.min(out, edge(a + half * 0.5)) - 0.01), at(-0.5, Math.min(out, edge(a - half * 0.5)) - 0.01), at(-0.98, out * 0.93), at(-1.0, lerp(r0, out, 0.5))].reverse().filter((p, i, all) => { const q = all[(i + 1) % all.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.01; }).reverse() as [number, number][], 0.05, { color: tinted(b, color, 0.06), kind: 'wood', wear: 0.3, bevel: 0.012 }));
  }
  b.at([cx, yb, zg - 0.02], 0, () => { b.slab(Array.from({ length: 15 }, (_, k) => { const a = (k / 14) * Math.PI; return [Math.cos(a) * r0, Math.sin(a) * r0] as [number, number]; }), 0.03, { color: own.alive ? 0xffc070 : 0x4a4038, kind: own.alive ? 'lamp' : 'glass', glow: 0.42, bevel: 0 }); b.tube(Array.from({ length: 15 }, (_, k) => { const a = (k / 14) * Math.PI; return [Math.cos(a) * r0, Math.sin(a) * r0, 0.05] as P3; }), 0.055, 6, wood); for (const a of [0.55, 1.05, 2.1, 2.6]) b.tube([[0, 0, 0.05], [Math.cos(a) * r0, Math.sin(a) * r0, 0.05]], 0.025, 5, wood); });
  // Behind, plain boards, as wide as the tree they came from: they have shrunk, and the light of the yard comes in by stripes. Two have been changed for a door.
  { const n = 12, cuts = [0]; for (let k = 0; k < n; k++) cuts.push(cuts[k] + b.between(0.68, 1.32)); const top = (x: number) => R * Math.sqrt(Math.max(0, 1 - (x / (H + 0.1)) ** 2)) - 0.12;
    for (let k = 0; k < n; k++) { const x0 = (cuts[k] / cuts[n]) * 2 * H - H + 0.014, x1 = (cuts[k + 1] / cuts[n]) * 2 * H - H - 0.014, l = top(x0), h1 = top(x1), changed = k === 7 || k === 8, low = changed ? -0.08 : b.between(0, 0.05); if (Math.min(l, h1) > 0.1 && (own.alive || k !== 5)) b.at([cx, y0, z0 + (changed ? 0.05 : 0.12)], 0, () => b.slab([[x0, low], [x1, low], [x1, h1], [x0, l]], 0.045, { color: changed ? own.dress.door : tinted(b, k === 2 ? 0xc49a68 : 0xa07a54, 0.16), kind: 'wood', wear: changed ? 0.25 : 0.4, bevel: 0 })); } timber(b, [cx - H * 0.86, y0 + 0.9, z0 + 0.02], [cx + H * 0.84, y0 + 0.94, z0 + 0.02], 0.14, 0.06, wood); }
  // The rail, and the heart of a truck. Up on the roof, on the same afternoon, somebody else is being lifted: out of a pot, into the light.
  const bx = cx - s * H * 0.42, tx = cx + s * H * 0.36;
  b.at([bx, y0 - 0.34, 0], 0, () => { beam(b, -5.2, 0.78, 0.36, 0.42, [[0.12, 0.5], [-2.3, 0.44], [-4.6, 0.44]]); own.lived(b, () => b.at([0, -0.66, 0.36], 0.3, () => engine(b))); });
  b.at([bx, 0.03, -2.0], 0, () => pit(b, own));
  b.at([tx, 0.04, -1.9], s * -0.07, () => truck(b, own.alive ? 0x7d9aa0 : 0x9a8874, { shoe: true, open: true }));
  b.at([tx - s * 1.35, 0.02, -0.55], 0.3 * s, () => atWork(b, own.dress.cloth[0], own.alive));
  b.at([tx + s * 1.25, 0.35, -0.2], s * 0.5, () => b.at([0, 0, 0], 0, () => { tyre(b, 0.34, 0.22); rim(b, 0.19, 0.22, HUE.pale); }, 0, s * 1.25));
  b.at([cx + s * H * 0.2, 0.02, z0 + 0.72], 0, () => { b.at([0, 1.74, -0.24], 0, () => toolBoard(b, 2.2, own.alive, REPAIR)); table(b, 2.8, 0.6, 0.72, 0x9a6b42); own.lived(b, () => { b.at([-0.9, 0.72, 0], 0, () => jar(b, 0.13, 0.24, own.dress.door, false)); b.at([0.7, 0.72, 0.02], 0.3, () => b.box(0.42, 0.2, 0.24, { color: own.dress.cloth[0], kind: 'metal', wear: 0.3, bevel: 0.02, ghost: true })); }); });
  b.at([tx - s * 0.9, y0 - 0.05, -0.9], 0, () => shade(b, 0.42, 0.36, REPAIR, own.alive ? 2.2 : 0)); b.at([bx + s * 0.55, y0 - 0.1, -2.9], 0, () => shade(b, 0.3, 0.32, REPAIR, own.alive ? 1.9 : 0)); if (own.alive) b.lamp([cx + s * H * 0.2, 1.7, z0 + 1.6], 3.6, 1.4);
  // What stands on the street.
  b.at([cx - s * (H - 0.55), 0, 0.72], 0, () => own.extra(b, 0.15, () => sizes(b, own)));
  own.extra(b, 0.35, () => b.at([cx + s * (H - 0.5), 0, 0.75], 0, () => drum(b, own.dress.door, { r: 0.25, h: 0.74 })));
  if (office) {
    b.at([doorX, 0, zo], 0, () => { b.at([0, 0, 0.3], 0, () => stone(b, 1.2, 0.13, 0.44, { color: HUE.pale, kind: 'stone', wear: 0.15 })); b.at([-s * 0.05, 2.25, 0.06], 0, () => lantern(b, 0.1, 0.8, own.alive ? 1 : 0, 5)); });
    b.at([ox1 - s * 0.36, floors > 1 ? 2.9 : 2.35, zo], 0, () => sign(b, 0.85, 0.8, 0.55, REPAIR, WRENCH, { lost: !own.alive }));
    b.at([ox0 + s * 0.42, oh - 0.32, zo - 0.75], s > 0 ? 0 : Math.PI, () => jib(b, own, 3.35, Math.max(1.7, ow - 0.55), 2.45, () => { b.at([0, 0, 0], 0, () => b.tube(curve([[0, 0.05, 0], [0.06, -0.05, 0], [0, -0.13, 0], [-0.07, -0.07, 0]], 10), 0.022, 7, { color: HUE.hand, kind: 'metal', wear: 0.1, ghost: true })); b.at([0, -0.1, 0], 0, () => moving(b, own.alive, own.dress.bright, 0.92)); }, false));
    own.lived(b, () => b.at([ox1 - s * 0.85, oh - 0.32, zo - 0.75], 0, () => jar(b, 0.44, 0.52, HUE.tile, false)));
    b.at([ox + s * ow * 0.12, oh + 0.05, zo - 3.0], 0, () => dew(b, s, 0.85));
    main(b, [[ox + s * ow * 0.12, oh + 0.2, zo - 3.0], [ox1 + s * 0.1, oh + 0.2, zo - 3.0], [ox1 + s * 0.1, 0.62, zo - 3.0], [ox1 + s * 0.1, 0.62, zo + 0.3]], 0.085, { every: 5 });
    b.at([ox1 + s * 0.02, 0, zo + 0.6], 0, () => jar(b, 0.3, 0.62, own.dress.door, own.alive));
  }
  b.at([cx, 0.02, 0.3], 0, () => own.lived(b, () => {}, () => drift(b, H * 1.5, 0.36, 1.1)));
  vine(b, own, [[cx - s * (H + 0.35), 0, 0.2], [cx - s * (H + 0.4), 1.4, 0.3], [cx - s * (H + 0.2), 2.5, 0.35], [cx - s * (H - 0.6), 3.0, 0.4]], 0.5, 0.4);
}

/**
 * A roof that falls inward. What the sky leaves on it, which is dew, runs to the middle and down into a cistern between
 * the two bays: on one side one changes wheels, on the other one washes roots. The same tap for both.
 */
function butterfly(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, s = b.random() < 0.5 ? -1 : 1, out = (q: number): number => (q === s ? w / 2 - 1.05 : w / 2 + 0.2), low = 2.95, high = floors > 1 ? 5.3 : 4.35, z1 = 0.62, z0 = -5.9, r = 0.92, front = new Front(b, own), wood = own.wood, cz = -0.62, cx = s * w * 0.0;
  const roof = (x: number, z: number, up = 0): number => { const q = x > cx ? 1 : -1, t = Math.abs(x - cx) / (out(q) - q * cx); return low + (high - low) * t ** 0.88 + up + 0.1 * (1 - t) * (z / z0) - 0.05 * Math.sin((z / z0) * Math.PI); };
  const tank: Shape = turnedBy((y) => r * (1 - 0.1 * Math.min(1, y / 2.6)) + 0.09 * Math.max(0, Math.min(1, (y - 2.3) / 0.12)), -0.6, 2.62, r + 0.1).at(cx, 0, cz);
  front.hole({ flat: archway(0.62, 0.72, 0, 0, 0.3), at: [cx, 0.72, cz + r * 0.95], deep: 0.32 });
  const doorX = -s * (w / 2 - 1.15), zr = -5.8;
  front.door({ at: [doorX, 0, -4.1], top: 'lintel', color: own.dress.door, ajar: 0.3 }).window({ at: [doorX + s * 1.6, 1.0, -4.1], w: 0.7, h: 0.8 });
  if (floors > 1) front.window({ at: [-s * w * 0.32, 3.05, -4.1], w: 0.6, h: 0.75, leaves: true }).window({ at: [s * w * 0.3, 3.05, -4.1], w: 0.6, h: 0.75, leaves: true });
  front.raise([{ w: w - 1.2, h: 2.62, d: 1.7, at: [-s * 0.55, 0, -4.95], round: 0.25, batter: 0.08, parapet: [0.2, 0.25] }, ...(floors > 1 ? [-1, 1].map((q) => ({ w: w * 0.32, h: 4.1, d: 1.6, at: [q * w * 0.32, 0, -4.9] as P3, round: 0.22, batter: 0.05 })) : []), ...[-1, 1].map((q): Body => ({ w: 0.42, h: 1.25, d: 4.3, at: [q * (out(q) - 0.45), 0, -2.35], round: 0.18, batter: 0.08, parapet: [0.1, 0.1], worn: 1 }))], { cell: 0.095, more: [tank, box(1.25, 0.52, 0.95, 0.12).at(cx, 0, cz + r + 0.26)], cut: [ellipsoid(0.44, 0.2, 0.3).at(cx, 0.56, cz + r + 0.32)], look: aged(own, [{ x: cx, y: 2.5, z: cz + r, wide: 0.5, long: 1.9, hue: 0x5f6a48 }, { x: cx + 0.3, y: 2.5, z: zr, wide: 0.8, long: 2.3, hue: 0x5f6a48 }]),
    scars: [{ at: [-s * (w / 2 - 0.1), 0.6, zr + 0.2], size: 0.5 + own.design.wear, tall: 1 }, { at: [-s * (w / 2 - 0.7), 0.3, zr], size: 0.4 + own.design.wear, tall: 0.5 }] });
  // Behind, the other end of the valley: it fills a trough, and what has been washed dries above it.
  b.at([cx, 0, zr - 0.02], Math.PI, () => {
    b.at([0, 0, 0.42], 0, () => { b.clay(carve(0.03, box(2.0, 0.52, 0.62, 0.07), box(1.72, 0.4, 0.36, 0.06).at(0, 0.2, 0)), { color: own.dress.foot, kind: 'stone', wear: 0.2 }, { cell: 0.075, error: 0.008 }); own.lived(b, () => b.at([0, 0.44, 0], 0, () => b.box(1.7, 0.02, 0.36, { color: 0x3fb8bd, kind: 'water', bevel: 0, ghost: true }))); });
    if (own.alive) trickle(b, [0, low - 0.1, 0.34], low - 0.6, 0.026);
    for (const e of [-1, 1]) timber(b, [e * 2.1, 0, 0.5], [e * 2.12, 1.95, 0.46], 0.09, 0.09, wood);
    own.lived(b, () => washingLine(b, [-2.1, 1.88, 0.47], [2.1, 1.86, 0.47], 0.16, [['shirt', own.dress.cloth[0]], ['towel', HUE.linen], ['sock', HUE.chevron], ['sock', HUE.chevron], ['towel', own.dress.door], ['shirt', HUE.linen]]));
  });
  ground(b, w - 0.3, 5.7, 0, -1.75, [[-s * w * 0.27, 0, -0.4], [-s * w * 0.27, 0, -2.6]], [[s * (w / 2 - 0.9), 0, 0.2], [s * w * 0.2, 0, 0.5], [cx, 0, 0.9]]);
  // Posts, no two from the same tree; braces like open hands.
  for (const q of [-1, 1]) for (const z of [0.35, -2.4]) { const x = q * (out(q) - 0.45), top = roof(x, z, -0.14); b.at([x, 0, z], 0, () => stone(b, 0.5, 0.3, 0.5, { color: HUE.pale, kind: 'stone', wear: 0.15 })); log(b, [x, 0.25, z], [x + q * 0.06, top, z], 0.15, 0.12, wood); for (const [dx, up] of [[-q * 1.15, 1.15]] as const) log(b, [x, top - up, z], [x + dx, roof(x + dx, z, -0.26), z], 0.08, 0.07, wood); log(b, [x, top - 0.8, z], [x, top - 0.04, z + (z > 0 ? 0.55 : -0.7)], 0.07, 0.06, wood); }
  for (const z of [0.35, -2.4, -4.6]) for (const q of [-1, 1]) { const xe = q * out(q); timber(b, [cx + q * 0.1, roof(cx, z, -0.18), z], [xe, roof(xe, z, -0.16), z], 0.18, 0.24, wood); }
  for (const q of [-1, 1]) for (const t of [0.3, 0.64, 0.96]) { const x = lerp(cx, q * out(q), t); timber(b, [x, roof(x, z1, -0.05), z1 - 0.05], [x, roof(x, z0, -0.05), z0], 0.1, 0.1, wood); }
  const colors = sheets(own);
  tin(b, (u, v) => { const x = lerp(out(1) + 0.12, cx + 0.05, v), z = lerp(z1, z0, u); return [x, roof(x, z, 0.05), z]; }, [6, 2], { waves: 4, colors, nv: 2, deep: 0.03, gone: (i, j) => !own.alive && i === 1 && j === 0 });
  tin(b, (u, v) => { const x = lerp(-out(-1) - 0.12, cx - 0.05, v), z = lerp(z0, z1, u); return [x, roof(x, z, 0.05), z]; }, [6, 2], { waves: 4, colors, nv: 2, deep: 0.03, gone: (i, j) => !own.alive && i === 4 && j === 1 });
  for (const q of [-1, 1]) { const x = q * (out(q) + 0.12); timber(b, [cx + q * 0.12, roof(cx, z1, -0.02), z1 + 0.05], [x, roof(x, z1, 0), z1 + 0.05], 0.07, 0.26, { color: own.dress.door, kind: 'wood', wear: 0.3 }); }
  // The valley: a copper gutter, and its tongue over the cistern.
  b.sheet((u, v) => { const a = (v - 0.5) * 2.6; return [cx + Math.sin(a) * 0.26, roof(cx, z1, 0.2) - Math.cos(a) * 0.24 - 0.12 * u, lerp(z0, z1 + 0.16, u)]; }, 8, 8, 0.03, { color: HUE.copper, kind: 'copper', wear: 0.2, ghost: true }, { color: HUE.oxide, kind: 'copper' });
  b.at([cx, 0, cz], 0, () => {
    own.lived(b, () => { trickle(b, [0, low - 0.06, z1 + 0.1 - cz], low - 0.62, 0.03); b.at([0, 0.5, r + 0.32], 0, () => b.slabRound(0.34, { color: 0x3fb8bd, kind: 'water', ghost: true, front: true })); b.at([0, 2.5, 0], 0, () => b.slabRound(r * 0.7, { color: 0x3fb8bd, kind: 'water', ghost: true, front: true })); });
    main(b, [[-s * 0.62, 1.05, r * 0.72], [-s * 0.62, 1.05, r + 0.2], [0, 1.05, r + 0.2], [0, 0.86, r + 0.2]].map((p) => p as P3), 0.05, { every: 9 }); b.at([-s * 0.3, 1.05, r + 0.22], 0, () => valve(b, 0.13, 0.12));
  });
  b.at([-s * w * 0.27, 0.04, -1.3], 0.05 * s, () => b.at([0, 0, -1.1], Math.PI, () => truck(b, own.alive ? 0xb9684a : 0x9a7a62, { bed: () => { for (const [k, [x, z, rr]] of [[-0.42, 0.55, 0.17], [0.05, 0.6, 0.21], [0.45, 0.4, 0.15], [-0.35, 0.0, 0.2], [0.3, -0.15, 0.18]].entries()) if (own.alive || k % 2) b.at([x, 0, -z], k, () => seedling(b, rr, 0.5 + 0.12 * k, k % 2 ? HUE.tile : own.dress.door, own.alive)); } })));
  b.at([s * (out(s) - 0.45), 2.55, 0.5], 0, () => sign(b, 0.8, 0.8, 0.55, REPAIR, WRENCH, { lost: !own.alive }));
  // The other bay.
  const px = s * w * 0.225, ry = low + 0.62, tie = (q: number) => lerp(cx, s * out(s), q);
  b.at([px, 0.03, -1.9], 0, () => pit(b, own));
  // The rail goes across, and out past the last post: there, nobody splashes the tools.
  const zt = 0.06, x0 = tie(0.58), reach = s * (w / 2 + 0.12);
  b.at([x0, ry, zt], (s * Math.PI) / 2, () => { const long = Math.abs(reach - x0), at = (q: number) => Math.abs(tie(q) - x0); beam(b, 0, long, long - 0.5, 0.42, [[at(0.64), roof(tie(0.64), zt, -0.02) - ry], [at(0.96), roof(tie(0.96), zt, -0.02) - ry]]); b.at([0, -0.66, long - 0.5], 0, () => moving(b, own.alive, own.dress.bright, 0.98)); });
  // Under it the tub where one rinses roots, the buckets, a broom.
  b.at([reach - s * 0.55, 0.02, zt], 0, () => { b.clay(carve(0.02, cylinder(0.62, 0.42, 0.03), cylinder(0.55, 0.5).at(0, 0.12, 0)), { color: 0x8a5a36, kind: 'wood', wear: 0.25 }, { cell: 0.06, error: 0.007 }); for (const y of [0.09, 0.33]) b.at([0, y, 0], 0, () => b.tube(Array.from({ length: 25 }, (_, k) => [Math.cos((k / 24) * Math.PI * 2) * 0.63, 0, Math.sin((k / 24) * Math.PI * 2) * 0.63] as P3), 0.022, 5, IRON, false)); own.lived(b, () => b.at([0, 0.33, 0], 0, () => b.slabRound(0.55, { color: 0x3fb8bd, kind: 'water', ghost: true, front: true })), () => b.at([0, 0.1, 0], 0, () => drift(b, 0.8, 0.12, 0.8))); });
  own.lived(b, () => { b.at([px + s * 0.1, 0.02, 0.5], 0.4, () => bucket(b, 0.17, 0.3, 0x7f9aa0, HUE.water)); own.extra(b, 0.3, () => { b.at([px + s * 0.55, 0.02, 0.72], 1.4, () => bucket(b, 0.15, 0.27, own.dress.bright, HUE.water)); b.at([px - s * 0.45, 0.16, 0.7], 0.8, () => bucket(b, 0.15, 0.27, 0x9b938a), 0, Math.PI / 2); b.at([cx + s * 1.05, 0, -0.1], 0, () => { b.tube([[0, 0.24, 0.12], [s * 0.08, 1.5, -0.14]], 0.022, 6, { color: 0xa5733f, kind: 'wood', ghost: true }); b.at([0, 0, 0.12], 0, () => { for (let k = 0; k < 14; k++) b.tube([[0, 0.28, 0], [(k / 13 - 0.5) * 0.36, 0, b.between(-0.04, 0.04)]], 0.011, 3, { color: 0xc9a35e, kind: 'straw', ghost: true }, false); }); }); }); });
  b.at([px - s * 0.2, 1.65, -4.06], 0, () => toolBoard(b, 1.75, own.alive, REPAIR));
  b.at([-s * w * 0.27, roof(-s * w * 0.27, -1, -0.1), -1.0], 0, () => shade(b, 0.8, 0.32, REPAIR, own.alive ? 1.6 : 0)); b.at([px + s * 0.8, roof(px + s * 0.8, -2.4, -0.2), -2.4], 0, () => shade(b, 1.0, 0.32, REPAIR, own.alive ? 1.6 : 0));
  b.at([-s * (w / 2 - 0.75), 0, 0.62], 0, () => own.extra(b, 0.15, () => sizes(b, own)));
  own.lived(b, () => {}, () => { b.at([px, 0.02, 0.4], 0, () => drift(b, 2.6, 0.4, 0.9)); b.at([-s * w * 0.3, 0.02, 0.9], 0, () => drift(b, 2.2, 0.3, 0.7)); });
}

/**
 * No hall: a gantry over a yard, because the trees one brings here do not go through a door. The rooms stay low behind.
 * The chassis at the side is not for sale: its owner has not come back, and something has moved in.
 */
function gantry(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, s = b.random() < 0.5 ? -1 : 1, zb = -2.42, top = floors > 1 ? 5.9 : 5.1, gx = s * w * 0.05, span = w * 0.225, wood = own.wood, front = new Front(b, own), bay = Math.min(2.7, w * 0.27), bx = -s * w * 0.34, doorX = -s * w * 0.085, h = 2.95;
  front.hole({ flat: archway(bay, 2.25, 0, 0, 0.75), at: [bx, 0, zb], deep: 0.7, flare: 0.05 }).door({ at: [doorX, 0, zb], top: 'arch', ajar: own.alive ? 0.4 : 0.1 }).window({ at: [s * w * 0.2, 1.05, zb], w: 0.85, h: 0.8, leaves: true, pot: 0.2 });
  if (floors > 1) front.window({ at: [s * w * 0.3, h + 0.7, zb - 0.3], w: 0.6, h: 0.8, top: 'arch', leaves: true, pot: 0.1 }).window({ at: [s * w * 0.16, h + 1.0, zb - 0.3], w: 0.5, top: 'round' });
  front.raise([{ w: w - 0.3, h, d: 3.8, at: [0, 0, zb - 1.9], round: 0.42, batter: 0.2, parapet: [0.4, 0.4], worn: 1 }, floors > 1 ? { w: w * 0.42, h: h + 2.3, d: 2.8, at: [s * w * 0.23, 0, zb - 1.7], round: 0.4, batter: 0.1, parapet: [0.32, 0.38], worn: 1 } : { w: 1.9, h: 4.0, d: 1.9, at: [s * (w / 2 - 1.2), 0, zb - 1.8], round: 0.4, batter: 0.12, parapet: [0.3, 0.3] }], { cell: 0.108, cut: [box(bay + 1.0, 2.4, 2.6, 0.2).at(bx, 0.02, zb - 0.6 - 1.3)], reveal: toned((_, y, z) => (z < zb - 0.6 ? { color: y > 2.1 ? 0x7a5a42 : 0xc49a6c, wear: 0.12 } : own.inside)), look: aged(own, [{ x: s * w * 0.12, y: h - 0.35, z: zb - 3.8, wide: 0.6, long: 2 }, { x: -s * w * 0.2, y: h - 0.3, z: zb, wide: 0.5, long: 1.4 }]),
    scars: [{ at: [s * (w / 2 - 0.15), 0.7, zb - 3.7], size: 0.55 + own.design.wear, tall: 1.2 }, { at: [s * (w / 2 - 0.2), 0.7, zb], size: 0.4 + own.design.wear, tall: 1 }] });
  // Behind, out of the wind: those who have just been moved stay a week under a roof of tin before they see anybody.
  b.at([-s * w * 0.12, 0, zb - 3.82], Math.PI, () => {
    const l = 3.6; for (const e of [-1, 0, 1]) { timber(b, [e * l * 0.48, 0, 0.95], [e * l * 0.48, 1.72, 0.92], 0.11, 0.11, wood); timber(b, [e * l * 0.48, 2.16, -0.1], [e * l * 0.48, 1.72, 1.1], 0.09, 0.11, wood); }
    tin(b, (u, v) => [lerp(-l * 0.54, l * 0.54, u), 2.28 - 0.46 * v - 0.05 * Math.sin(u * 3.1), lerp(-0.08, 1.25, v)], [4, 1], { waves: 4, colors: sheets(own), nv: 2, gone: (i) => !own.alive && i === 2 });
    timber(b, [-l * 0.5, 0.46, 0.4], [l * 0.5, 0.46, 0.4], 0.5, 0.07, { ...wood, color: 0x9a6b42 }); for (const e of [-1, 0, 1]) timber(b, [e * l * 0.42, 0, 0.4], [e * l * 0.42, 0.44, 0.4], 0.12, 0.34, wood);
    for (let k = 0; k < 7; k++) if (own.alive || k % 3 === 1) b.at([((k + 0.5) / 7 - 0.5) * l * 0.95, 0.5, 0.4 + 0.06 * (k % 2)], k, () => seedling(b, 0.14 + 0.035 * ((k * 3) % 4), 0.35 + 0.1 * ((k * 5) % 7), k % 3 ? HUE.tile : own.dress.door, own.alive));
  });
  ground(b, w - 0.4, 3.4, 0, -1.2, [[bx, 0, -1.6], [gx, 0, -0.9]]);
  // The gantry: two pairs of legs, a tree laid over them.
  const zg = -0.6;
  for (const q of [-1, 1]) {
    const x = gx + q * span;
    for (const z of [-1, 1]) { b.at([x, 0, zg + z * 1.25], 0, () => stone(b, 0.52, 0.28, 0.52, { color: HUE.pale, kind: 'stone', wear: 0.15 })); log(b, [x, 0.2, zg + z * 1.25], [x, top + 0.18, zg - z * 0.16], 0.15, 0.115, wood); }
    timber(b, [x, 1.35, zg - 1.05], [x, 1.33, zg + 1.05], 0.14, 0.16, wood); timber(b, [x, 3.1, zg - 0.62], [x, 3.1, zg + 0.62], 0.12, 0.14, wood);
    log(b, [x, top - 1.35, zg], [x - q * 1.2, top + 0.14, zg], 0.09, 0.085, wood);
    // Where the brace meets the tree: five turns of rope.
    b.at([x - q * 1.13, top + 0.08, zg], 0, () => { for (let k = 0; k < 4; k++) b.tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [k * 0.045 - 0.07 + 0.02 * Math.sin(a), Math.cos(a) * 0.215 - 0.02, Math.sin(a) * 0.205] as P3; }), 0.024, 5, { color: 0xb99a66, kind: 'straw', ghost: true }, false); });
    b.at([x, top - 0.02, zg], 0, () => { for (const y of [0.05, 0.13, 0.21]) b.tube(Array.from({ length: 13 }, (_, k) => { const a = (k / 12) * Math.PI * 2; return [0.05 * Math.sin(a * 2), y + 0.06 * Math.sin(a), Math.cos(a) * 0.27 + 0.02] as P3; }), 0.026, 5, { color: 0xb99a66, kind: 'straw', ghost: true }, false); });
  }
  log(b, [gx - span - 1.0, top + 0.06, zg], [gx + span + 1.15, top + 0.16, zg], 0.19, 0.15, wood);
  const hx = gx + s * span * 0.12;
  b.at([hx, top - 0.1, zg], 0, () => { for (const e of [-1, 1]) b.tube([[e * 0.09, 0.3, 0.2], [e * 0.09, 0.4, 0], [e * 0.09, 0.3, -0.2], [e * 0.09, -0.12, -0.16], [e * 0.09, -0.16, 0.0], [e * 0.09, -0.12, 0.16], [e * 0.09, 0.3, 0.2]], 0.026, 6, IRON, false); b.at([0, -0.2, 0], 0, () => b.box(0.34, 0.12, 0.3, { ...GIRDER, bevel: 0.03, soft: true, ghost: true })); hoist(b, own.alive ? 1.35 : 2.6); b.at([0, own.alive ? -1.5 : -2.75, 0], 0, () => moving(b, own.alive, own.dress.bright, 1.35)); });
  b.at([hx, 0.03, zg], 0, () => { own.lived(b, () => { b.clay(ellipsoid(1.0, 0.24, 0.8).uneven(0.05, 0.25, 4), { color: SOIL, kind: 'sand', wear: 0.2 }, { cell: 0.1, error: 0.01, floor: 0 }); for (let k = 0; k < 7; k++) b.at([Math.sin(k * 0.9) * 0.98, 0, Math.cos(k * 0.9) * 0.8], k, () => stone(b, 0.34, 0.24, 0.24, { color: tinted(b, 0xc9a583), kind: 'stone', wear: 0.2 })); }, () => drift(b, 2.6, 0.5, 1.4)); });
  // Shade: old covers of trucks sewn together, from the wall to the legs.
  const pole = -s * (w / 2 - 0.12), tints = [own.dress.cloth[0], own.dress.cloth[1], 0xc49a68, HUE.linen];
  if (own.alive) patched(b, [[pole, 2.35, zg + 1.25], [gx - s * span - (s > 0 ? 0.05 : -0.05), 3.0, zg + 0.55], [gx - s * span, 3.05, zb + 0.1], [pole, 2.75, zb + 0.1]] as [P3, P3, P3, P3], tints, 0.28, { patches: own.some(4, 1), ropes: 0.2 });
  if (own.alive) log(b, [pole, 0, zg + 1.4], [pole, 2.5, zg + 1.28], 0.07, 0.06, wood);
  // The bay: it is dark, the board of tools is at the back.
  b.at([bx, 0.02, zb - 2.75], 0, () => {
    for (const [k, y] of [0.5, 1.05, 1.6].entries()) { timber(b, [-bay * 0.62, y, 0], [bay * 0.62, y + 0.02, 0], 0.38, 0.06, { ...wood, color: 0x9a6b42 }); for (let n = 0; n < 5; n++) if (own.alive ? b.random() < 0.55 + own.design.rich * 0.45 : n % 4 === 1) b.at([((n + 0.5) / 5 - 0.5) * bay * 1.15, y + 0.03, 0.02], n, () => (k === 2 ? jar(b, 0.13, 0.24, n % 2 ? HUE.tile : own.dress.door, false) : seedling(b, 0.13 - 0.01 * k, 0.25 + 0.16 * n, n % 3 ? HUE.tile : own.dress.door, own.alive))); }
    for (const e of [-1, 1]) timber(b, [e * bay * 0.6, 0, 0], [e * bay * 0.6, 1.95, 0], 0.1, 0.34, wood);
  });
  // The potting table: what goes out of one pot and into another passes here.
  b.at([bx + s * bay * 0.08, 0.02, zb - 1.25], 0.05, () => { table(b, bay * 0.66, 0.62, 0.72, 0x9a6b42); own.lived(b, () => { b.at([0.1, 0.72, 0], 0, () => soil(b, 0.24, true, false)); b.at([-bay * 0.22, 0.72, 0.04], 0, () => seedling(b, 0.15, 1, own.dress.door)); b.at([bay * 0.24, 0.72, 0], 0, () => jar(b, 0.15, 0.26, HUE.tile, false)); }); });
  b.at([bx, 2.75, zb - 1.3], 0, () => shade(b, 0.55, 0.34, REPAIR, own.alive ? 2 : 0)); b.at([bx + s * (bay / 2 + 0.32), 2.05, zb + 0.06], 0, () => lantern(b, 0.1, 0.8, own.alive ? 1 : 0, 5));
  own.lived(b, () => own.extra(b, 0.55, () => b.at([bx, 2.36, zb + 0.05], 0, () => chevrons(b, bay * 0.96, 0.5, { color: own.dress.cloth[0] }))), () => b.at([bx, 0, zb + 0.1], 0, () => drift(b, bay, 0.4, 0.8)));
  own.extra(b, 0.1, () => b.at([s * (w / 2 - 1.15), 0.03, -0.45], Math.PI / 2 + 0.1 * s, () => chassis(b, own.alive, own.dress.bright, HUE.gold)));
  b.at([s * w * 0.035, 2.5, zb], 0, () => sign(b, 0.95, 0.82, 0.56, REPAIR, WRENCH, { lost: !own.alive }));
  own.extra(b, 0.3, () => b.at([s * w * 0.03, 0.02, zb + 0.55], 0, () => { stool(b, 0.42); }));
  b.at([-s * (w / 2 - 0.7), 0, 0.1], 0, () => own.extra(b, 0.2, () => {
    // Pots too small for anybody now, one in the other, and one that rolled.
    for (let k = 0; k < 5; k++) b.at([0.02 * (k % 2), 0.02 + k * 0.17, 0], k, () => b.lathe([[0.17, 0], [0.24, 0.3], [0.29, 0.31], [0.3, 0.42], [0.25, 0.42], [0.22, 0.3], [0, 0.29]], 14, { color: tinted(b, k === 3 ? own.dress.door : HUE.tile, 0.1), kind: 'terracotta', wear: 0.15 }), 0, 0.03);
    b.at([s * 0.62, 0.27, 0.1], 0.6, () => b.lathe([[0.15, -0.2], [0.21, 0.08], [0.25, 0.09], [0.26, 0.19], [0.22, 0.19], [0.18, 0.06], [0, 0.0]], 14, { color: tinted(b, HUE.tile, 0.1), kind: 'terracotta', wear: 0.2 }), 0, Math.PI / 2);
  }));
  own.extra(b, 0.4, () => b.at([gx - 0.12, 0.02, 0.95], -0.08, () => repotting(b, own.dress.door, own.alive)));
  const tx = s * (w / 2 - 1.2), ty = floors > 1 ? h + 2.25 : 3.95;
  b.at([tx, ty, zb - 1.7], 0, () => dew(b, s, 1.1));
  main(b, [[tx, ty + 0.2, zb - 1.7], [s * (w / 2 + 0.02), ty + 0.2, zb - 1.7], [s * (w / 2 + 0.02), ty + 0.2, zb + 0.18], [s * (w / 2 + 0.02), 0.7, zb + 0.18], [s * (w / 2 - 0.35), 0.7, zb + 0.18]].map((p) => p as P3), 0.09, { every: 5 });
  b.at([s * (w / 2 - 0.5), 0, zb + 0.4], 0, () => jar(b, 0.3, 0.6, own.dress.door, own.alive));
  vine(b, own, [[-s * (w / 2 - 0.1), 0, zb + 0.05], [-s * (w / 2 - 0.25), 1.4, zb + 0.12], [-s * (w / 2 - 0.5), 2.5, zb + 0.12], [-s * (w / 2 - 1.3), h - 0.1, zb + 0.14]], 0.45, 0.4);
}

/** Trucks in the morning, roots in the afternoon: the same pit, the same hoist, the same man who says it will hold. */
export const TYPE: Typology = {
  name: 'Garage', floors: [1, 2], width: [10, 13.5], deep: 7.5, matters: ['adobe', 'lime', 'brick', 'stone'], dresses: ['under', 'harbour', 'belt', 'edge', 'petals'],
  plans: ['La halle en fleur', 'Le toit papillon', 'Le portique'],
  draw(b, own) { [vault, butterfly, gantry][own.plan](b, own); },
};
