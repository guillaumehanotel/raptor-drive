import * as THREE from 'three';
import { adobeShape, archway, buttress, ground, painted, rect, round, tinted } from '../architecture/clay/masonry';
import { box, capsule, carve, cylinder, ellipsoid, fuse, meet, prism, rule, type Shape } from '../architecture/clay/sdf';
import { bent, curve, rectangle, type Builder, type Look, type P2, type P3 } from '../architecture/mesh';
import { fbm, smoothstep } from '../noise';
import { awning, HUE, lantern, pot, sash, shelf, sill, timber } from '../quarter/fittings';
import { chain, cup, deck, kettle, lerp, log, rim, TAU, throwOver, tyre } from '../quarter/parts-a';
import { cushion } from '../quarter/parts-b';
import { boots } from '../quarter/parts-e';
import { seated } from './ground';
import { cloth, lump, metal, paint, poncho, sheets, strand, TONE, wood, zigzag } from './iron';
import { ARCH, brim, CARAVAN, crown, DOOR, EYES, HALL, hatOver, SHED } from './plan';

const { w: W, d: D, wall: T, floor: F } = HALL, BEAM: Look = { color: 0x7a5238, kind: 'wood', wear: 0.2, ghost: true };
const above: Shape = rule((x, y, z) => (hatOver(x, z) - 0.01 - y) * 0.85, [-9, 2.5, -17, 9, 9, 8], 1.1);
/** The windows besides the eyes: over the bench, and behind the map. */
export const PANE = { side: { z: -3.75, y: 1.35, w: 1.05, h: 0.85 }, back: { x: 2.45, y: 2.75, r: 0.42 } } as const;

/** Walls of lime over earth, as thick as he is wide, and the floor. */
export function walls(b: Builder): void {
  const inner = box(W - T * 2, 8, D - T * 2, 0.4).at(0, F - 0.4, -D / 2), side = W / 2, look: Look = { color: TONE.lime, wear: 0.16 };
  const { shape, scars, tools } = adobeShape({
    look, bodies: [{ w: W, h: 5.6, d: D, at: [0, 0, -D / 2], round: 0.75, batter: 0.24 }], cut: [inner, above], soft: 0.07, chips: 7, hand: 0.05,
    more: [buttress(0.7, 2.6, 0.85).at(side - 0.06, 0, -0.9, Math.PI / 2), buttress(0.7, 2.3, 0.75).at(-side + 0.06, 0, -1.2, -Math.PI / 2), buttress(0.8, 2.6, 0.8).at(-1.6, 0, -D + 0.05, Math.PI), buttress(0.8, 2.4, 0.8).at(2.6, 0, -D + 0.05, Math.PI)],
    holes: [
      { flat: archway(DOOR.w, DOOR.h, 0, 0, DOOR.rise), at: [0, F, 0], flare: 0.12, deep: 1.3 },
      ...[-1, 1].map((s) => ({ flat: round(EYES.r), at: [s * EYES.x, EYES.y, 0] as P3, deep: 1, flare: 0.1, frame: [0.13, 0.09] as [number, number] })),
      { flat: archway(ARCH.w, ARCH.h, 0, 0, 0.55), at: [side, F, ARCH.z], yaw: Math.PI / 2, flare: 0.1, deep: 1 },
      { flat: rect(PANE.side.w, PANE.side.h, 0, PANE.side.h / 2, 0.08), at: [side, PANE.side.y, PANE.side.z], yaw: Math.PI / 2, deep: 1, flare: 0.16 },
      { flat: rect(CARAVAN.z1 - CARAVAN.z0 - 0.75, 2.05, 0, 1.02, 0.35), at: [-side, F, (CARAVAN.z0 + CARAVAN.z1) / 2], yaw: -Math.PI / 2, deep: 1.2, flare: 0.05 },
      { flat: round(PANE.back.r), at: [PANE.back.x, PANE.back.y, -D], yaw: Math.PI, deep: 1, flare: 0.16 },
    ],
    // Where the hat drips, where trucks have reversed, where he has leaned a hand for years.
    scars: [{ at: [-3.35, 0.95, 0], size: 0.95, tall: 1.1 }, { at: [3.55, 3.0, 0.02], size: 0.75, tall: 0.9 }, { at: [2.0, 1.2, 0.02], size: 0.5, tall: 1.2 }, { at: [side, 1.4, -1.9], size: 0.9 }, { at: [0.8, 1.5, -D], size: 1.1 }],
  }, 4);
  const room = box(W - T * 2 + 0.5, 7, D - T * 2 + 0.5, 0.4).at(0, F - 0.3, -D / 2), low = meet(0, room, painted(0.98, 3)), band = meet(0, painted(1.12, 2), carve(0, box(40, 6, 40).at(0, 0.86, 0)));
  // Two streaks under the eyes: thirty years of rain on rusted iron.
  const tears = fuse(0.02, ...[[-EYES.x - 0.1, 0.9], [-EYES.x + 0.16, 0.45], [EYES.x + 0.05, 0.75], [EYES.x + 0.2, 0.35]].map(([x, long]) => prism(rect(0.055, long, x, EYES.y - EYES.r - 0.1 - long / 2, 0.027), -0.3, 0.6)));
  const mats = b.far ? {} : { care: 0.8 }, plain = (color: number): Look => ({ color, kind: 'plain', wear: 0 });
  // Inside, each difference has its reason: whitened by halves and never on the same day, a frame that hung there, hands and grease along the bench.
  const halves = meet(0, room, rule((x, y, z) => (0.04 - fbm((x + z) * 0.55 + 4, y * 0.6 + (x - z) * 0.3, 2, 23)) * 0.9, [-6, -1, -11, 6, 8, 1], 1.4)), grease = (grow: number) => meet(0, room, ellipsoid(0.5, 0.3, 1.35).at(side - T, 1.12, -2.6).grow(grow).uneven(0.09, 0.5, 5)), hung = meet(0, room, fuse(0, box(0.5, 0.42, 0.56, 0.01).at(side - T, 1.75, -7.75), box(0.5, 0.3, 0.4, 0.01).at(-side + T, 1.7, -0.95)));
  b.clay(shape, look, { cell: 0.085, error: 0.008, ...mats, among: ground(), floor: -0.12, zones: [
    { in: carve(0, scars!, room), look: { color: 0xb77a50, kind: 'brick' } }, { in: room, look: plain(TONE.room) }, { in: halves, look: plain(0xeadbb9) }, { in: grease(0.16), look: plain(0xe0cba2) }, { in: grease(0), look: plain(0xcfb489) }, { in: hung, look: plain(0xfaf0d8) }, { in: low, look: plain(TONE.dado) },
    { in: tools!.grow(0.01), look: { color: 0xc98f63, wear: 0.12 } }, { in: tears, look: { color: 0xb8855a, wear: 0.2 } }, { in: band, look: { color: TONE.red, wear: 0.2 } }, { in: painted(0.26, 7), look: { color: 0xc89c6c, wear: 0.3 } },
  ] });
  // The floor: flagstones, darker where oil has run, paler where nobody walks, and the two ways of the wheels.
  b.clay(box(W - T + 0.1, 0.7, D - T + 0.1, 0.06).at(0, F - 0.71, -D / 2), { color: 0x9a7c5b, kind: 'sand', wear: 0 }, { cell: 0.2, error: 0.01, floor: -0.5 });
  const fw = W - T + 0.1, base = new THREE.Color(0xbfa27a), pale = new THREE.Color(0xd3b98f), oil = new THREE.Color(0x4a3a2e), tone = new THREE.Color();
  const flag = (x: number, z: number): number => {
    const n = fbm(x * 0.7, z * 0.7, 3, 41), edge = Math.min(fw / 2 - Math.abs(x), -z, z + D), wheel = Math.exp(-(((Math.abs(x - 0.15) - 0.78) / 0.24) ** 2)) * smoothstep(-6.6, -5.2, z), wob = 0.28 * fbm(x * 2.2, z * 2.2, 2, 11);
    let dark = 0; for (const [sx, sz, r, k] of [[0.3, -4.4, 0.72, 0.9], [-0.6, -2.6, 0.3, 0.75], [0.75, -2.2, 0.2, 0.7], [2.7, -4.9, 0.42, 0.7], [2.35, -2.6, 0.6, 0.4], [0.1, -3.4, 1.5, 0.22]] as const) dark = Math.max(dark, k * (1 - smoothstep(0.3, 1.2, Math.hypot(x - sx, z - sz) / r + wob)));
    tone.copy(base).lerp(pale, 0.7 * smoothstep(0.75, 0.1, edge)).multiplyScalar((1 + 0.22 * n) * (1 - 0.2 * wheel)); return tone.lerp(oil, dark).getHex();
  };
  b.sheet((u, v) => { const x = (0.5 - u) * fw, z = lerp(-D + T / 2, 0, v); return [x, F + 0.012 * fbm(x * 0.8, z * 0.8, 2, 4), z]; }, 60, 72, 0.01, { color: 0xbfa27a, kind: 'paving', wear: 0.1, ghost: true }, undefined, (u, v) => flag((0.5 - u) * fw, lerp(-D + T / 2, 0, v)));
  // Never seen: a core in the foot of the walls, without which the sun draws a bright thread along the floor (the shadows are cut from the back of what casts them).
  const core = (x0: number, x1: number, z0: number, z1: number) => b.at([(x0 + x1) / 2, -0.1, (z0 + z1) / 2], 0, () => b.box(Math.abs(x1 - x0), 0.75, Math.abs(z1 - z0), { color: TONE.room, kind: 'plain', bevel: 0, ghost: true })), wx = side - T + 0.08, wz = D - T + 0.08;
  core(-side + 0.12, side - 0.12, -wz, -wz - 0.2); core(wx, wx + 0.2, -wz, ARCH.z - ARCH.w / 2 - 0.12); core(wx, wx + 0.2, ARCH.z + ARCH.w / 2 + 0.12, -0.3); core(-wx, -wx - 0.2, -wz, CARAVAN.z0 + 0.25); core(-wx, -wx - 0.2, CARAVAN.z1 - 0.25, -0.3); for (const s of [-1, 1]) core(s * (DOOR.w / 2 + 0.2), s * (side - 0.2), -T + 0.08, -0.14);
  // The sill of the door: a sleeper of the old line, hollowed by the wheels.
  timber(b, [-DOOR.w / 2 - 0.1, 0.0, 0.06], [DOOR.w / 2 + 0.1, 0.0, 0.1], 0.34, 0.16, { color: 0x6b4a34, kind: 'wood', wear: 0.35 });
  b.at([side - 0.3, PANE.side.y, PANE.side.z], Math.PI / 2, () => { sash(b, PANE.side.w, PANE.side.h, { bars: [3, 2], lit: 0.7, frame: TONE.sage }); b.at([0, -0.02, 0.32], 0, () => sill(b, PANE.side.w, 0.34)); });
  b.at([PANE.back.x, PANE.back.y - PANE.back.r, -D + 0.25], Math.PI, () => sash(b, PANE.back.r * 2, PANE.back.r * 2, { round: 1, lit: 0.6, frame: TONE.sage }));
  eyes(b); moustache(b);
}

/** Two portholes set in iron, bent toward the road; before each pane, a potted cactus: seen from below, they are his eyes. */
const LOOKS_DOWN = 0.17;
function eyes(b: Builder): void {
  for (const s of [-1, 1]) b.at([s * EYES.x, EYES.y, 0.08], s * 0.05, () => {
    const r = EYES.r;
    b.at([0, 0, 0], 0, () => b.lathe([[r - 0.015, -0.06], [r + 0.005, 0.2], [r + 0.03, 0.225], [r + 0.075, 0.21], [r + 0.085, 0.16], [r + 0.05, 0.13], [r + 0.06, -0.24]], 30, { color: 0x86543a, kind: 'metal', wear: 0.1 }), Math.PI / 2);
    for (let k = 0; k < 10; k++) { const a = ((k + 0.5) / 10) * TAU; b.at([Math.cos(a) * (r + 0.05), Math.sin(a) * (r + 0.05), 0.215], 0, () => b.lathe([[0.017, 0], [0.013, 0.013], [0, 0.017]], 7, { ...metal(HUE.brass, 0), fine: true }), Math.PI / 2); }
    b.slab(Array.from({ length: 28 }, (_, k) => [Math.cos((k / 28) * TAU) * r, Math.sin((k / 28) * TAU) * r] as P2), 0.012, { color: 0xfff0d0, kind: 'glass', glow: 1, bevel: 0, front: true });
    for (const roll of [0, Math.PI / 2]) b.at([0, 0, 0.02], 0, () => b.tube([[-r, 0, 0], [r, 0, 0]], 0.014, 5, wood(0x5a3826)), 0, roll);
    b.at([s * -0.05, -r + 0.03, 0.13], 0, () => {
      b.at([0, 0, 0], 0.3, () => b.box(0.24, 0.07, 0.16, { color: 0xb4553c, kind: 'terracotta', bevel: 0.01, ghost: true }));
      b.at([0, 0.07, 0], 0, () => b.lathe([[0.085, 0], [0.115, 0.12], [0.13, 0.13], [0.125, 0.165], [0, 0.155]], 16, { color: 0x9c4a30, kind: 'terracotta', ghost: true }));
      b.clay(ellipsoid(0.17, 0.19, 0.15).at(0, 0.38, 0), (x, _, z) => paint(Math.cos(Math.atan2(x, z) * 9) > 0.35 ? 0x34492a : 0x25361f), { cell: 0.032, error: 0.004 });
      b.bud([0.04, 0.55, 0.03], 0.036, 0.06, 0xd8587e);
    });
  }, LOOKS_DOWN);
}
/** Lids of beaten iron, green as he is. The more people come, the wider they open. */
export function lids(b: Builder, state: number): void {
  const shut = [1.95, 1.22, 0.8][state], R = EYES.r + 0.115;
  for (const s of [-1, 1]) b.at([s * EYES.x, EYES.y, 0.17], s * 0.05, () => {
    const end = shut + (s > 0 ? 0.12 : -0.05), at = (u: number, v: number, off = 0): P3 => { const a = (u - 0.5) * Math.PI * 0.98, q = v * end; return [(R + off) * Math.sin(a), (R + off) * Math.cos(a) * Math.cos(q), (R * 0.62 + off) * Math.cos(a) * Math.sin(q)]; };
    b.sheet((u, v) => at(1 - u, v), 22, 12, 0.03, { color: 0x8db064, kind: 'metal', wear: 0.02 }, metal(0x3f5232), (u, v) => (v > 0.9 ? 0x5f7f48 : Math.abs(((u * 7) % 1) - 0.5) < 0.09 ? 0xb3cf86 : 0x8db064));
    b.tube(Array.from({ length: 17 }, (_, k) => at(k / 16, 1, 0.01)), 0.026, 7, metal(TONE.deep));
  }, LOOKS_DOWN);
}

/** Five strands a side, cut in the trunk of the last tree of the road. It holds the lintel, or the other way round. */
function moustache(b: Builder): void {
  const list: Shape[] = [];
  for (const s of [-1, 1]) for (let k = 0; k < 7; k++) {
    // Seven locks which leave the middle side by side, part in the belly and wind round one another into the curl.
    const t = k / 6, high = 3.05 - 0.42 * t, z = 0.27 + 0.24 * Math.sin((t + 0.12) * Math.PI), sag = 0.1 * (s > 0 ? 0.25 : 0), away = (t - 0.5) * 0.24, wind = Math.sin(t * TAU) * 0.05;
    list.push(strand([[s * 0.03, high - 0.03 + 0.02 * k, z], [s * 0.55, high + 0.08, z + 0.13], [s * 1.25, high - 0.03 - 0.025 * k - sag, z + 0.12], [s * 1.95, 2.72 - away - sag, z + 0.03], [s * 2.55, 2.47 - away * 0.85 - sag, 0.27 + wind], [s * (3.08 + away * 0.55), 2.56 - away * 0.6 - sag, 0.29 - wind], [s * (3.4 + away * 0.6), 2.9 - sag, 0.3 + wind * 0.6], [s * (3.3 + away * 0.35), 3.26 + away * 0.3 - sag, 0.3], [s * (2.98 + away * 0.1), 3.27 + away * 0.25 - sag, 0.3]], (q) => 0.094 * Math.min(1, 0.7 + q * 2) * (1 - 0.62 * Math.max(0, q - 0.55) / 0.45), 84));
  }
  const all = fuse(0.006, ...list, ellipsoid(0.16, 0.13, 0.14).at(0, 2.88, 0.45));
  b.clay(all.uneven(0.012, 0.09, 5, 2), { color: 0x5f3a26, kind: 'wood', wear: 0.06, ghost: true }, { cell: 0.03, error: 0.004, care: 0.7 });
}

/** The two halves of the poncho, one wide open, the other as the wind left it. */
export function gate(b: Builder): void {
  const w = DOOR.w / 2 - 0.02, h = DOOR.h - 0.06;
  // Hinge at the jamb, the leaf thrown outward.
  b.at([DOOR.w / 2 + 0.02, F, 0.12], -0.42, () => poncho(b, w, h, DOOR.rise));
  b.at([-DOOR.w / 2 - 0.02, F, 0.12], Math.PI + 0.86, () => poncho(b, w, h, DOOR.rise));
}

/** Three straws of the same field: the hat is sewn from one plait, wound from the crown to the rim. */
const STRAW = [0xe2bf7c, 0xd6ae66, 0xcaa056] as const;
/** One turn of the plait between two circles of `on`. */
function plait(b: Builder, on: (turn: number, v: number, lift: number) => P3, count: number, ring: number, puff: number, turned = false): void {
  const tone = tinted(b, STRAW[(ring * 2) % 3], 0.05), deep = tinted(b, [0xb88c49, 0xc0954f, 0xa97f40][ring % 3], 0.05), n = b.far ? Math.round(count / 3) : count, seam = b.random();
  b.sheet((u, v) => on(((turned ? 1 - u : u) + seam) * TAU, v, puff * Math.sin(Math.PI * Math.min(1, v * 1.08)) ** 0.7 + (b.far ? 0 : 0.012 * Math.cos((u * count + v * 0.5) * TAU))), n * 2, 2, 0.02, { color: tone, kind: 'straw', wear: 0 }, { color: turned ? 0xb98c4c : 0xddb870, kind: 'straw', wear: 0 }, (u, v) => (Math.round(u * n * 2 + (v > 0.4 && v < 0.6 ? 1 : 0)) % 2 ? tone : deep));
}
/** The great hat: brim, band, crown. What rains on it is not lost. */
export function hat(b: Builder): void {
  const rings = 15, at = (turn: number, out: number, up: number): P3 => { const p = brim(turn, out); return [p[0], p[1] + up, p[2]]; };
  for (let k = 0; k < rings; k++) { const q0 = lerp(0.4, 0.985, k / rings), q1 = lerp(0.4, 0.985, (k + 1.12) / rings); plait(b, (turn, v, lift) => at(turn, lerp(q0, q1, v), lift + 0.012 * (rings - k) * 0.1), Math.round(26 + 42 * q0), k, 0.045); }
  // Its rim, bound round a pipe: it drinks the dew and gives it to the tank.
  b.tube(Array.from({ length: 73 }, (_, k) => at((k / 72) * TAU, 1, 0.02)), 0.1, 9, { color: 0xc4984f, kind: 'straw', wear: 0 }, false);
  for (let k = 0; k < 72; k++) { const a = (k / 72) * TAU; b.tube(Array.from({ length: 9 }, (_, n) => { const q = (n / 8) * TAU, p = at(a + 0.012 * Math.sin(q), 1, 0.02 + 0.103 * Math.sin(q)), out = 0.103 * Math.cos(q); return [p[0] + Math.sin(a) * out, p[1], p[2] + Math.cos(a) * out] as P3; }), 0.017, 4, { color: k % 2 ? 0x9c7436 : TONE.red, kind: 'straw', ghost: true, fine: true }, false); }
  // One red thread holds the whole; it stops where he has mended.
  b.tube(Array.from({ length: 97 }, (_, k) => at(0.86 + (k / 96) * (TAU - 0.5), 0.9 + 0.012 * (k % 2), 0.06 + 0.012 * (k % 2))), 0.026, 5, cloth(TONE.red, 0));
  // What the wind has torn: sheets of iron, from trucks, nailed over.
  for (const [turn, half, q0, q1, color] of [[0.62, 0.17, 0.66, 0.97, 0x5fa893], [5.15, 0.14, 0.5, 0.78, 0x8fa39a], [2.75, 0.2, 0.62, 0.95, 0xb0432e], [3.9, 0.14, 0.7, 0.98, 0x7d9aa0]] as const) {
    b.sheet((u, v) => at(turn + half - u * 2 * half, lerp(q0, q1, v), 0.085 + 0.05 * Math.max(0, u - 0.86) * 7 * v), 8, 5, 0.014, metal(color, 0.12), metal(0x6e5a4c));
    for (let k = 0; k < 18; k++) { const t = k / 18, side = Math.floor(t * 4), f = (t * 4) % 1, u = side === 0 ? f : side === 1 ? 1 : side === 2 ? 1 - f : 0, v = side === 0 ? 0 : side === 1 ? f : side === 2 ? 1 : 1 - f; b.at(at(turn + (0.5 - u) * 2 * half * 0.9, lerp(q0, q1, 0.05 + v * 0.9), 0.095), 0, () => b.lathe([[0.024, 0], [0.018, 0.016], [0, 0.021]], 7, { ...metal(TONE.iron), fine: true })); }
  }
  // Straws that have had enough.
  for (let k = 0; k < 46; k++) { const a = b.random() * TAU, p = at(a, 1.012, b.between(-0.06, 0.06)), long = b.between(0.1, 0.3); b.tube([p, [p[0] + Math.sin(a + b.between(-0.7, 0.7)) * long, p[1] + b.between(-0.14, 0.06), p[2] + Math.cos(a + b.between(-0.7, 0.7)) * long]], 0.008, 3, { color: 0xd9b26a, kind: 'straw', ghost: true, fine: true }); }
  // The crown: the same plait below and above; between, panes of old trucks behind its ribs.
  const col = 12;
  for (let k = 0; k < 3; k++) plait(b, (turn, v, lift) => crown(turn, lerp(0.21, -0.02, (k + v * 1.1) / 3), lift), 26, k, 0.03, true);
  for (let k = 0; k < 7; k++) { const u0 = lerp(0.995, 0.585, k / 7), u1 = lerp(0.995, 0.585, Math.min(1, (k + 1.1) / 7)); plait(b, (turn, v, lift) => crown(turn, lerp(u0, u1, v), lift), Math.round(10 + 15 * Math.sqrt((k + 1) / 7)), k + 1, 0.034, true); }
  for (let i = 2; i < col; i += 3) b.sheet((u, v) => crown(((i + 1 - u) / col) * TAU, lerp(0.2, 0.6, v)), 4, 4, 0.02, { color: STRAW[1], kind: 'straw', wear: 0 }, { color: 0xa67a40, kind: 'straw' });
  for (let k = 0; k < col; k++) b.tube(Array.from({ length: 6 }, (_, n) => crown((k / col) * TAU, lerp(0.12, 0.66, n / 5), 0.02)), 0.05, 7, { color: 0x8a5d3c, kind: 'wood', wear: 0.2 });
  for (const up of [0.2, 0.6]) b.tube(Array.from({ length: 49 }, (_, k) => crown((k / 48) * TAU, up, 0.02)), 0.045, 7, { color: 0x8a5d3c, kind: 'wood', wear: 0.2 }, false);
  for (let k = 0; k < col; k++) if (k % 3 !== 2) b.tube(Array.from({ length: 5 }, (_, n) => crown(((k + n / 4) / col) * TAU, 0.41, 0.0)), 0.018, 5, metal(TONE.iron));
  // At night the whole crown is a lantern: it is what one sees first from the road.
  for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + 0.4; b.at([Math.sin(a) * 0.85, 6.0 + 0.14 * (k % 2), -4.65 + Math.cos(a) * 0.95], 0, () => { b.tube([[0, 0.05, 0], [0, 1.2, 0]], 0.008, 4, metal(0x3a2a24)); b.lathe([[0, -0.13], [0.06, -0.1], [0.075, -0.04], [0.04, 0.03], [0.03, 0.07], [0, 0.07]], 10, { color: HUE.light, kind: 'lamp', glow: 1, ghost: true }); }); }
  b.lamp([0, 5.9, -4.6], 6, 0.8);
  // The band, and its zigzag.
  b.sheet((u, v) => crown((1 - u) * TAU, lerp(-0.035, 0.155, v), 0.06), 60, 3, 0.03, { color: TONE.red, kind: 'metal', wear: 0.2 });
  const teeth = 26;
  b.sheet((u, v) => { const q = ((u * teeth) % 1) * 2, zig = q < 1 ? q : 2 - q; return crown((1 - u) * TAU, 0.03 + 0.065 * zig + (v - 0.5) * 0.045, 0.085); }, teeth * 4, 1, 0.008, { ...metal(TONE.chevron, 0.15) });
  for (const up of [-0.03, 0.15]) b.tube(Array.from({ length: 49 }, (_, k) => crown((k / 48) * TAU, up, 0.09)), 0.028, 6, metal(0xe6d2ab), false);
  // Two tyres, so that it does not go with the wind.
  for (const [turn, out, r] of [[2.2, 0.62, 0.28], [4.45, 0.62, 0.32]] as const) b.at((() => { const p = brim(turn, out); return [p[0], p[1] + 0.07, p[2]] as P3; })(), turn, () => tyre(b, r, 0.2), 0.32);
  frame(b);
}
/** What holds it: a ring, spokes, two ties across the hall. */
function frame(b: Builder): void {
  const n = 20, wall = (turn: number) => { for (let q = 0.34; q < 1; q += 0.02) { const [x, , z] = brim(turn, q); if (Math.abs(x) > W / 2 - 0.25 || z > -0.25 || z < -D + 0.25) return q; } return 0.8; };
  b.tube(Array.from({ length: 37 }, (_, k) => { const [x, y, z] = brim((k / 36) * TAU, 0.43); return [x, y - 0.14, z] as P3; }), 0.095, 8, BEAM, false);
  for (let k = 0; k < n; k++) {
    const turn = ((k + 0.5) / n) * TAU, end = 0.94, at = (q: number, down: number): P3 => { const [x, y, z] = brim(turn, q); return [x, y - down, z]; };
    b.tube([at(0.42, 0.12), at(0.52, 0.12), at(0.64, 0.12), at(0.8, 0.11), at(end, 0.09)], (t) => 0.075 - 0.02 * t, 7, { ...BEAM, color: tinted(b, BEAM.color, 0.1) });
    // Outside, a leg against the wall every other one.
    const q = wall(turn), foot = at(q + 0.015, 0), far = Math.min(0.9, q + 0.2);
    if (k % 2 === 0 && q < 0.78 && !(foot[2] > -1 && Math.abs(foot[0]) < 2.6)) log(b, [foot[0], foot[1] - 0.85, foot[2]], at(far, 0.16), 0.06, 0.05, BEAM);
  }
  // On the walls, a plate of beams all round: no daylight between them and the hat.
  const px = W / 2 - T + 0.06, pz0 = -0.36, pz1 = -D + 0.36, ring: P2[] = [[-px, pz0], [0, pz0], [px, pz0], [px, pz0 - 3], [px, pz1 + 3], [px, pz1], [0, pz1], [-px, pz1], [-px, pz1 + 3], [-px, pz0 - 3], [-px, pz0]];
  for (let k = 0; k + 1 < ring.length; k++) { const [a, c] = [ring[k], ring[k + 1]]; for (let n = 0; n < 2; n++) { const p = [lerp(a[0], c[0], n / 2), lerp(a[1], c[1], n / 2)], q = [lerp(a[0], c[0], (n + 1) / 2), lerp(a[1], c[1], (n + 1) / 2)]; timber(b, [p[0], hatOver(p[0], p[1]) - 0.29, p[1]], [q[0], hatOver(q[0], q[1]) - 0.29, q[1]], 0.2, 0.22, BEAM); } }
  // Between the lime and the straw, clay pushed in by hand all the way round.
  const hx = W / 2 - T * 0.62, hz = D / 2 - T * 0.62, r = 0.5, way = (t: number): P2 => {
    const straight = [2 * (hz - r), 2 * (hx - r), 2 * (hz - r), 2 * (hx - r)], arc = (r * Math.PI) / 2, all = straight.reduce((sum, one) => sum + one + arc, 0); let q = t * all;
    for (let k = 0; k < 4; k++) { const [nx, nz] = [[1, 0], [0, -1], [-1, 0], [0, 1]][k], [dx, dz] = [[0, -1], [-1, 0], [0, 1], [1, 0]][k], half = straight[k] / 2; if (q <= straight[k]) return [nx * hx + dx * (q - half), nz * hz + dz * (q - half) - D / 2]; q -= straight[k]; if (q <= arc) { const a = q / r; return [nx * (hx - r) + dx * half + (nx * Math.cos(a) + dx * Math.sin(a)) * r, nz * (hz - r) + dz * half + (nz * Math.cos(a) + dz * Math.sin(a)) * r - D / 2]; } q -= arc; }
    return [hx, hz - r - D / 2];
  };
  b.sheet((u, v) => { const [x, z] = way(Math.min(0.9999, Math.max(0, u))), y = hatOver(x, z); return [x, lerp(y - 0.34, y + 0.03, v), z]; }, 150, 1, T * 0.42, { color: TONE.room, kind: 'plain', wear: 0, ghost: true });
  // The ties; the front one carries the rail of the hoist.
  for (const z of [-2.75, -6.6]) { const y = 3.72; log(b, [-W / 2 + 0.3, y, z], [W / 2 - 0.3, y + 0.05, z], 0.13, 0.12, BEAM); for (const s of [-1, 1]) { const top = hatOver(s * 1.5, z) - 0.24; log(b, [s * 1.5, y, z], [s * 1.35, top, z], 0.08, 0.075, BEAM); log(b, [s * (W / 2 - 0.4), y - 0.9, z], [s * (W / 2 - 1.25), y - 0.06, z], 0.075, 0.07, BEAM); } }
}

/** The caravan Dédé had for sale. Nobody else wanted it; he took a saw to its side and pushed it against the wall. */
export function caravan(b: Builder): void {
  const { x0, x1, z0, z1, h } = CARAVAN, long = z1 - z0, zm = (z0 + z1) / 2, wide = x1 - x0, body: Look = { color: 0xeadcbc, kind: 'metal', wear: 0.18 };
  const side = (grow: number, base = 0.05) => { const r = 0.62 - grow; return rule((_, y, z) => { const p = Math.abs(z - zm) - (long / 2 - grow - r), q = y - (h - grow - r), u = Math.max(0, p), v = Math.max(0, y - (h - grow - r)); return Math.max(Math.hypot(u, v) - r, p - r, q - r, base - y); }, [x0 - 1, Math.min(0, base), z0 - 0.2, x1 + 1, h + 0.2, z1 + 0.2], 1.2); };
  const out = meet(0.16, side(0), box(wide, 4, long + 1, 0.05).at((x0 + x1) / 2, -0.5, zm)), into = meet(0.12, side(0.11, -0.4), box(wide, 4, long + 1).at((x0 + x1) / 2 + 0.1, -0.5, zm));
  const windows = [prism(rect(1.35, 0.66, 0, 0, 0.14), -0.5, 0.5).at(x0, 1.52, -5.5, -Math.PI / 2), prism(rect(1.3, 0.62, 0, 0, 0.2), -0.5, 0.5).at((x0 + x1) / 2 - 0.05, 1.55, z1)];
  const shell = carve(0.02, out, into, ...windows), outside = box(20, 6, 20).at(x1 - 10.22, -1, zm), low = meet(0, outside, rule((_, y) => y - 1.06, [-9, -1, -12, 9, 1.1, 2], 1)), stripe = meet(0, outside, rule((_, y, z) => Math.abs(y - 1.1 - 0.04 * Math.sin(z * 2)) - 0.05, [-9, 0.9, -12, 9, 1.3, 2], 1.1));
  const lining = meet(0, box(wide + 1, 5, long + 1).at((x0 + x1) / 2 + 0.55, -0.5, zm), side(0.08, -0.4));
  b.clay(shell.uneven(0.012, 0.5, 6, 2), body, { cell: 0.05, error: 0.005, care: 0.7, bump: 0.1, zones: [{ in: stripe, look: { color: TONE.red, kind: 'metal', wear: 0.2 } }, { in: low, look: { color: 0x7fa39a, kind: 'metal', wear: 0.25 } }, { in: lining, look: { color: 0xf1e2c0, kind: 'wood', wear: -0.06 } }, { in: meet(0, lining, ellipsoid(0.55, 0.75, 0.6).at(-5.85, 2.0, -3.3).uneven(0.08, 0.4, 4)), look: { color: 0xd8c39a, kind: 'wood', wear: -0.06 } }, { in: meet(0, lining, ellipsoid(0.34, 0.5, 0.45).at(-5.8, 2.15, -3.3).uneven(0.07, 0.3, 4)), look: { color: 0xa88f6c, kind: 'wood', wear: -0.06 } }] });
  fitted(b);
  // Its floor, its skirt of boards, its wheels gone into the sand.
  b.at([(x0 + x1) / 2 + 0.05, F - 0.03, zm], 0, () => b.box(wide + 0.1, 0.02, long - 0.12, { color: 0xa07a50, kind: 'wood', wear: 0, bevel: 0, ghost: true }));
  b.at([(x0 + x1) / 2 + 0.1, F + 0.02, zm], 0, () => deck(b, wide + 0.06, long - 0.14, { color: 0xd9b586, kind: 'wood', wear: 0 }, { each: 0.17 }));
  b.at([(x0 + x1) / 2, -0.44, zm], 0, () => b.box(wide - 0.1, 0.42, long - 0.3, { color: 0x4d3a30, kind: 'wood', wear: 0.3 }));
  b.at([x1 + 0.12, F - 0.02, zm], 0, () => b.box(0.78, 0.055, long - 0.72, { color: 0x8a5a3c, kind: 'wood', wear: 0.2, bevel: 0.015 }));
  for (const z of [-5.0, -6.2]) b.at([x0 + 0.1, 0.2, z], 0, () => { b.at([-0.16, 0, 0], 0, () => { tyre(b, 0.36, 0.16); rim(b, 0.2, 0.16, 0xeadcbc); }, 0, Math.PI / 2); });
  b.at([x0 - 0.02, 0, -5.6], -Math.PI / 2, () => b.sheet((u, v) => { const a = u * Math.PI, r = 0.5 + 0.05 * v; return [Math.cos(a) * r * 1.9, 0.28 + Math.sin(a) * r * 0.62, 0.02 + v * 0.17]; }, 18, 2, 0.03, metal(0x7fa39a)));
  // Panes, frames, and the cloth he holds out with two poles.
  const frameOf = (w: number, tall: number) => { b.slab(rectangle(w + 0.12, tall + 0.12, 0.18), 0.05, { color: TONE.steel, kind: 'metal', wear: 0.2, bevel: 0.015, soft: true, ghost: true }, [rectangle(w - 0.04, tall - 0.04, 0.12)]); b.at([0, 0, -0.02], 0, () => b.slab(rectangle(w, tall, 0.12), 0.01, { color: 0xdfe8dc, kind: 'glass', glow: 0, bevel: 0 })); b.at([0.05, 0, 0.0], 0, () => b.slab(rectangle(0.03, tall), 0.03, metal(TONE.steel))); };
  b.at([x0 + 0.01, 1.52, -5.5], -Math.PI / 2, () => { frameOf(1.35, 0.66); });
  b.at([(x0 + x1) / 2 - 0.05, 1.55, z1 - 0.02], 0, () => { frameOf(1.3, 0.62); b.at([0, 0.42, 0.02], 0, () => awning(b, 1.55, { out: 0.75, drop: 0.3, a: 0xc9743f, c: HUE.ivory, hem: 0.14, band: 0.2 })); });
  for (const s of [-1, 1]) for (const y of [0.62, 0.95]) b.at([(x0 + x1) / 2 + s * 0.92, y, z1 - 0.02], 0, () => b.lathe([[0.07, -0.02], [0.075, 0.02], [0.05, 0.045], [0, 0.05]], 14, { color: y > 0.8 ? 0xc2452e : 0xe0a040, kind: 'glass', ghost: true }), Math.PI / 2);
  // The hitch: nobody has asked it to pull anything for a long time. It holds a pot.
  for (const s of [-1, 1]) b.tube([[(x0 + x1) / 2 + s * 0.6, 0.34, z1 - 0.1], [(x0 + x1) / 2, 0.36, z1 + 0.85]], 0.045, 7, metal(TONE.iron, 0.4));
  b.at([(x0 + x1) / 2, 0, z1 + 0.85], 0, () => { b.lathe([[0.12, 0], [0.12, 0.02], [0.03, 0.03], [0.03, 0.4], [0.07, 0.42], [0.05, 0.5], [0, 0.52]], 12, metal(TONE.iron, 0.4)); });
  b.at([(x0 + x1) / 2 - 0.06, 0.37, z1 + 0.42], 0, () => pot(b, 0.17, 0.27, 0xb5623f, 'agave'));
  // Its hatch and its chimney.
  b.at([-5.5, h + 0.01, -6.6], 0, () => { b.box(0.62, 0.05, 0.62, metal(TONE.steel)); b.at([0, 0.06, -0.28], 0, () => b.box(0.66, 0.03, 0.66, metal(0xd8cba8)), -0.4); });
  b.tube([[-5.75, h - 0.15, -3.75], [-5.75, h + 0.75, -3.75], [-5.72, h + 1.02, -3.75]], 0.085, 10, metal(0x5a4f48, 0.4)); b.at([-5.71, h + 1.08, -3.75], 0, () => b.lathe([[0.21, 0], [0.2, 0.02], [0.04, 0.14], [0, 0.15]], 12, metal(0x8a5a44, 0.4)), 0, 0.12);
  // The cut, dressed with wood; two curtains.
  const cut = x1 + 0.03, half = (z1 - z0 - 0.75) / 2 + 0.03;
  for (const s of [-1, 1]) timber(b, [cut + 0.24, F, zm + s * half], [cut + 0.24, 2.02, zm + s * half], 0.11, 0.16, { ...wood(0x8a5a3c), ghost: false });
  timber(b, [cut + 0.24, 2.1, zm - half - 0.05], [cut + 0.24, 2.1, zm + half + 0.05], 0.14, 0.16, wood(0x8a5a3c));
  b.tube([[cut + 0.38, 1.98, zm - half], [cut + 0.38, 1.98, zm + half]], 0.014, 6, metal(HUE.brass));
  for (const [s, wide] of [[-1, 0.62], [1, 0.42]] as const) b.sheet((u, v) => { const z = zm + s * (half - 0.03 - u * wide * (1 - 0.35 * Math.sin(v * Math.PI * 0.8))) * 1; return [cut + 0.38 + 0.045 * Math.sin(u * 34) * (0.5 + 0.5 * v), 1.97 - v * 1.78, z]; }, 28, 8, 0.012, cloth(0xd9b98a), undefined, (_, v) => (v > 0.8 && v < 0.86 ? TONE.red : v > 0.9 && v < 0.93 ? TONE.red : 0xd9c39a));
}

/** Inside, hoops of ash over the panels, a rail where the wall meets the ceiling, a board along the floor. */
function fitted(b: Builder): void {
  const { x0, x1, z0, z1, h } = CARAVAN, zm = (z0 + z1) / 2, r = 0.5, half = (z1 - z0) / 2 - 0.115, top = h - 0.115, ash: Look = { color: 0xb07a4a, kind: 'wood', wear: 0, ghost: true };
  const hoop = (x: number): P3[] => { const line: P3[] = [[x, F, zm + half]]; for (let k = 0; k <= 6; k++) { const a = (k / 6) * Math.PI / 2; line.push([x, top - r + Math.sin(a) * r, zm + half - r + Math.cos(a) * r]); } for (let k = 0; k <= 6; k++) { const a = Math.PI / 2 + (k / 6) * Math.PI / 2; line.push([x, top - r + Math.sin(a) * r, zm - half + r + Math.cos(a) * r]); } line.push([x, F, zm - half]); return line; };
  for (const x of [x0 + 0.13, x0 + 0.52, x1 - 0.55, x1 + 0.02]) { const line = hoop(x); b.tube(line, 0.03, 6, ash); for (let k = 1; k < line.length - 1; k += 2) b.at([line[k][0], line[k][1], line[k][2]], 0, () => b.lathe([[0.02, -0.035], [0.02, 0.035], [0, 0.04]], 6, { ...metal(HUE.brass, 0), fine: true })); }
  // Ceiling: battens every sixty centimetres, their screws.
  for (let z = z0 + 0.72; z < z1 - 0.6; z += 0.6) { b.at([(x0 + x1) / 2, top - 0.012, z], 0, () => b.box(x1 - x0 - 0.15, 0.022, 0.06, { ...ash, bevel: 0.006 })); for (let k = 0; k < 5; k++) b.at([x0 + 0.35 + k * 0.48, top - 0.016, z], 0, () => b.lathe([[0, -0.006], [0.014, -0.003], [0.014, 0.003]], 6, { ...metal(HUE.brass, 0), fine: true })); }
  for (const z of [-7.15, -6.45, -4.5, -3.85]) b.at([x0 + 0.115, (F + top) / 2, z], 0, () => b.at([0, -(top - F) / 2, 0], 0, () => b.box(0.022, top - F, 0.05, { ...ash, bevel: 0.005 })));
  b.tube([[x0 + 0.13, top - 0.02, z0 + 0.5], [x0 + 0.13, top - 0.02, z1 - 0.5]], 0.045, 7, ash);
  b.at([x0 + 0.12, F, zm], 0, () => b.box(0.03, 0.13, z1 - z0 - 0.2, { ...ash, color: 0x8a5a3c, bevel: 0.006 })); for (const s of [-1, 1]) b.at([(x0 + x1) / 2, F, zm + s * half], 0, () => b.box(x1 - x0 - 0.1, 0.13, 0.03, { ...ash, color: 0x8a5a3c, bevel: 0.006 }));
}

/** The lean-to: four posts, a slope of iron, what is not finished under it. */
export function shed(b: Builder): void {
  const { x, z0, z1 } = SHED, x0 = W / 2 - 0.1, high = 3.25, low = 2.45, drop = (at: number) => lerp(high, low, (at - x0) / (x - x0));
  for (const z of [z0 + 0.3, (z0 + z1) / 2, z1 - 0.3]) { log(b, [x - 0.25, -0.4, z], [x - 0.25 + b.between(-0.05, 0.05), low - 0.12, z], 0.115, 0.095, { ...BEAM, ghost: false }); log(b, [x0 + 0.1, high - 0.12, z], [x + 0.05, low - 0.1, z], 0.085, 0.075, BEAM); log(b, [x - 0.25, 1.75, z], [x - 0.95, drop(x - 0.95) - 0.12, z], 0.055, 0.05, BEAM); }
  for (const at of [x0 + 0.3, (x0 + x) / 2, x - 0.25]) log(b, [at, drop(at) - 0.05, z0], [at, drop(at) - 0.06, z1 + 0.05], 0.065, 0.06, BEAM);
  sheets(b, (u, v) => [lerp(x0, x + 0.35, v), lerp(high, low - 0.06, v) - 0.05 * Math.sin(v * Math.PI) + 0.03 * Math.sin(u * 7), lerp(z0 - 0.25, z1 + 0.35, u)], [6, 2], { waves: 5, colors: [0xa79c90, 0x9b8f84, 0xb98a5e, 0xa5674c, 0x8fa39a], nv: 3, under: 0x8a7866 });
  for (const [px, pz, r] of [[6.4, -3.4, 0.3], [5.2, -6.8, 0.28]] as const) b.at([px, drop(px) + 0.05, pz], 0, () => tyre(b, r, 0.2), 0, -0.19);
  // Behind, boards against the wind; one is missing and one sees the rock.
  for (let k = 0; k < 15; k++) { if (k === 9) continue; const px = lerp(x0 + 0.15, x - 0.2, (k + 0.5) / 15); b.at([px, -0.1, z0 + 0.12 + b.between(0, 0.02)], 0, () => b.slab(rectangle(0.25, drop(px) - 0.05, 0, 0, (drop(px) - 0.05) / 2), 0.035, { color: b.pick([0xb5926a, 0xa58058, 0xc2a27a, 0x9a7550, 0x7fa39a]), kind: 'wood', wear: 0.3, bevel: 0.008, ghost: k % 3 > 0 })); }
  boat(b);
}
/** A boat, in a country where it has not rained for forty years: ribs, half its planks, and four wheels in case. */
function boat(b: Builder): void {
  b.at([6.05, 0, -5.1], 0.06, () => {
    const L = 2.35, keel = (t: number) => 0.62 + 0.5 * Math.max(0, t - 0.62) ** 2 * 6 * 0.5 + 0.1 * t * t, half = (t: number) => 0.92 * Math.sqrt(Math.max(0.001, 1 - Math.max(0, (t - 0.25) / 0.78) ** 2.2)) * (t < 0 ? 1 - 0.16 * t * t : 1), rail = (t: number) => 1.42 + 0.42 * Math.max(0, t) ** 2 + 0.1 * t * t;
    const at = (t: number, a: number, off = 0): P3 => { const c = Math.sin(a * Math.PI * 0.5), up = 1 - Math.cos(a * Math.PI * 0.5); return [c * (half(t) + off) * (0.86 + 0.14 * Math.abs(a)), lerp(keel(t), rail(t), Math.abs(up) ** 0.8), t * L]; };
    for (let k = 0; k <= 11; k++) { const t = lerp(-0.98, 0.94, k / 11); b.tube(Array.from({ length: 13 }, (_, n) => at(t, lerp(-1, 1, n / 12), -0.03)), 0.034, 6, wood(tinted(b, 0xc79a62, 0.1), 0.05)); }
    b.tube(Array.from({ length: 16 }, (_, n) => { const t = lerp(-1, 1.04, n / 15); return [0, keel(Math.min(1, t)) - 0.05, t * L] as P3; }), 0.06, 7, { ...wood(0x8a5a3c), ghost: false });
    for (const s of [-1, 1]) b.tube(Array.from({ length: 16 }, (_, n) => at(lerp(-1, 1, n / 15), s, 0.01)), 0.04, 6, wood(0xa9744a));
    // Planked on one side to the rail, on the other he has stopped at the third.
    for (const [s, rows] of [[1, 3], [-1, 6]] as const) for (let r = 0; r < rows; r++) { const from = b.between(-1, -0.97), to = r === rows - 1 && s > 0 ? 0.2 : 0.985; b.sheet((u, v) => { const a = (0.1 + (r + v * 0.97) * 0.15) * s; return at(lerp(from, to, u), a, 0.028); }, 16, 1, 0.022, { ...wood(tinted(b, r === 4 ? 0x7fa39a : 0xcfa36a, 0.12), 0.12), ghost: false }); }
    b.at([0, 0, -L * 0.99], 0, () => b.slab([[-0.78, 1.5], [-0.6, 0.95], [0, 0.62], [0.6, 0.95], [0.78, 1.5]], 0.05, { ...wood(0xb98450), ghost: false }));
    for (const z of [-1.35, 1.1]) { timber(b, [-0.85, 0.42, z], [0.85, 0.42, z], 0.09, 0.1, { ...wood(0x6b4a34), ghost: false }); for (const s of [-1, 1]) if (!(s > 0 && z > 0)) b.at([s * 0.86, 0.34, z], 0, () => b.at([-0.1, 0, 0], 0, () => { tyre(b, 0.33, 0.2); rim(b, 0.19, 0.2, 0xcf9a4a); }, 0, -Math.PI / 2)); else for (let k = 0; k < 4; k++) b.at([0.72, k * 0.1, z], k * 0.4, () => b.box(0.3, 0.095, 0.2, { color: 0xa8573a, kind: 'terracotta', bevel: 0.012, soft: true })); }
    // Its mast lies across, its sail is a poncho nobody claimed.
    log(b, [-0.9, 1.62, -1.9], [0.75, 1.98, 2.5], 0.05, 0.035, wood(0xb98450));
    throwOver(b, (u, v) => { const t = lerp(-0.62, -0.05, u), a = lerp(-1.25, -0.15, v), p = at(t, Math.max(-1, a), 0.05); return a < -1 ? [p[0] - 0.02, p[1] + (a + 1) * 1.6 * -1 * -1, p[2]] : [p[0], Math.max(p[1], 1.45 + 0.03 * Math.sin(u * 9)), p[2]]; }, 0xd8c49a, TONE.red);
    // The one tool in use: a plane, and its shavings.
    b.at([0.95, 0, 0.3], 0, () => { for (let k = 0; k < 18; k++) { const x = b.between(-0.35, 0.45), z = b.between(-0.9, 0.9), r = b.between(0.03, 0.06); b.tube(Array.from({ length: 9 }, (_, n) => [x + Math.sin(n * 0.9) * r, 0.03 + r + Math.cos(n * 0.9) * r, z + n * 0.012] as P3), 0.009, 3, { ...wood(0xe6c590, 0), fine: true }); } });
  });
  // Two trestles, a pot of tar, a plank being measured.
  b.at([4.9, 0, -2.75], 1.5, () => { for (const x of [-0.7, 0.7]) { for (const s of [-1, 1]) for (const e of [-1, 1]) log(b, [x + e * 0.08, 0.66, s * 0.04], [x + e * 0.14, 0, s * 0.24], 0.028, 0.026, wood(0x9a6a45)); b.at([x, 0.66, 0], 0, () => b.box(0.34, 0.07, 0.1, wood(0x9a6a45))); } b.at([0.1, 0.73, 0], 0.04, () => b.box(2.1, 0.04, 0.2, wood(0xd8b078, 0.02))); });
}

/** The rock behind him, and what has rolled from it. */
export function rock(b: Builder): void {
  const look: Look = { color: 0xb8714a, kind: 'rock', wear: 0 };
  for (const [x, z, r, yaw, tall] of [[-9, -25, 4.6, 0.4, 1.35], [-2.5, -29, 5.4, 1.7, 1.6], [5, -25.5, 3.8, 2.6, 1.15], [-15, -21, 2.8, 0.9, 1.1], [11.5, -21, 2.9, 0.1, 1.0]] as const) seated(b, x, z, r, { yaw, tall, look: { ...look, color: tinted(b, look.color, 0.06) }, fallen: 9 });
  for (const [x, z, r] of [[-12.5, -13.5, 0.9], [-11.2, -14.6, 0.5], [9.6, -13.6, 0.8], [14.6, -9.5, 1.5], [16.4, -11.2, 0.9], [18.5, 3, 1.3], [-18, 1, 1.2]] as const) seated(b, x, z, r, { look });
}
export { bent, capsule, chain, cup, curve, cushion, cylinder, kettle, lantern, lump, metal, shelf, boots, zigzag };
