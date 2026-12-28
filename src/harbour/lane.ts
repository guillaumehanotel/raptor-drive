import { archway } from '../architecture/clay/masonry';
import type { Builder, Look, P2, P3 } from '../architecture/mesh';
import { agave, balk, bar, barrel, boat, box, bulbs, coil, curtain, drift, fuse, H, IRON, jar, mixed, mud, rect, rope, shipLamp, small, TAU, tinted, washing } from './kit';
import { crate, door, pot, sack, sash, shutters } from './more';

/**
 * Les Vases: two rows of houses that lean on one another along a lane three metres wide. The boats used to float over these
 * roofs; what is left of the boats is now the roofs. Frame of a row: x along the lane, the lane toward +z, the walls from z = 0 back.
 */
const WOOD: Look = { color: 0x7d5334, kind: 'wood', wear: 0.35 }, OLD: Look = { color: 0x9a8b7c, kind: 'wood', wear: 0.5 };
const PINK = 0xd9a698, YELLOW = 0xe3cc92, WHITE = 0xddd0bd, BLUE = 0x93b0bd, FRAME = 0x7a4c30;
/** Somebody is there: the light behind the small panes. */
export function glowPane(b: Builder, w: number, h: number): void { b.at([0, h / 2, 0.013], 0, () => b.slab([[-w * 0.43, -h * 0.43], [w * 0.43, -h * 0.43], [w * 0.43, h * 0.43], [-w * 0.43, h * 0.43]], 0.004, { color: 0xff8a30, kind: 'lamp', glow: 0.48, bevel: 0, ghost: true, front: true })); }
type Wall = { at: P3; yaw: number };
interface Opening { kind: 'door' | 'window' | 'open'; at: P3; w: number; h: number; yaw?: number; color?: number; lit?: number; ajar?: number; shut?: number; deep?: number }

/** A house: its volumes, what is cut in them and what fills the holes. */
function house(b: Builder, color: number, bodies: [x: number, z: number, w: number, d: number, h: number][], openings: Opening[], { scars = [] as P3[], worn = 1 } = {}): void {
  mud(b, {
    bodies: bodies.map(([x, z, w, d, h], k) => ({ w, h, d, at: [x, 0, z] as P3, round: 0.3 + 0.06 * (k % 2), batter: 0.16, parapet: [0.3 + 0.1 * (k % 2), 0.32] as [number, number], worn: k ? 0 : worn })),
    holes: openings.map(({ kind, at, w, h, yaw = 0, deep }) => ({ flat: kind === 'window' ? rect(w, h, 0, h / 2, 0.06) : archway(w, h, 0, 0, kind === 'open' ? w * 0.24 : w * 0.32), deep: deep ?? (kind === 'open' ? 2.4 : 0.3), flare: kind === 'open' ? 0.02 : 0.2, at, yaw })),
    look: { color: tinted(b, color, 0.05), kind: 'plaster', wear: 0.24 }, foot: { h: 1.5, look: { color: H.brick, kind: 'brick', wear: 0.25 } }, tide: 2.1, bare: { color: H.brick, kind: 'brick' }, reveal: { color: mixed(color, 0xf4e4c8, 0.45) }, chips: 6, scars: scars.map((at, k) => ({ at, size: 0.6 + 0.2 * (k % 3) })), cell: 0.105,
  });
  for (const { kind, at, w, h, yaw = 0, color: own = H.door, lit = 0, ajar = 0.08, shut } of openings) b.at(at, yaw, () => {
    if (kind === 'door') { b.at([0, 0, -0.26], 0, () => door(b, w - 0.06, h - 0.05, own, { arch: w * 0.3, ajar, frame: 0xd8cdb8 })); if (at[1] < 0.3) b.at([0, -0.06, 0.14], 0, () => small(b, box(w + 0.4, 0.12, 0.46, 0.03).uneven(0.01, 0.3, 2), { color: 0xd8cdbd, kind: 'stone', wear: 0.1 }, 0.04)); }
    if (kind === 'window') { b.at([0, 0, -0.22], 0, () => sash(b, w - 0.03, h - 0.03, { lit, frame: FRAME, bars: w > 0.6 ? [2, 2] : [1, 1] })); if (lit > 0.5) b.at([0, 0, -0.22], 0, () => glowPane(b, w, h)); b.at([0, -0.05, 0.06], 0, () => b.box(w + 0.22, 0.06, 0.26, { ...WOOD, color: tinted(b, 0x9a6a48, 0.1), bevel: 0.012, ghost: true })); if (shut) b.at([0, 0, 0.03], 0, () => shutters(b, w, h, shut, [b.between(0.1, 0.5), b.between(0.1, 0.9)])); if (lit > 0.5) b.lamp([0, h * 0.4, 0.5], 2.6, 0.3); }
  });
}
// --- What one adds to a blind wall. Frames: the wall at z = 0, facing +z -----------------------------------------------

/** The door boats came to, walled up since: its bricks, its ring, the sill polished by hulls. */
export function seaDoor(b: Builder, y = 2.3): void {
  b.at([0, y, -0.02], 0, () => {
    const outline: P2[] = [[-0.5, 0], [0.5, 0], [0.5, 1.4], ...Array.from({ length: 9 }, (_, k): P2 => [Math.cos(((k + 1) / 10) * Math.PI) * 0.5, 1.4 + Math.sin(((k + 1) / 10) * Math.PI) * 0.34]), [-0.5, 1.4]];
    b.slab(outline, 0.05, { color: 0xc49a90, kind: 'brick', wear: 0.3, ghost: true });
    b.tube([[-0.55, 0, 0.05], [-0.55, 1.4, 0.05], ...Array.from({ length: 9 }, (_, k): P3 => [-Math.cos(((k + 1) / 10) * Math.PI) * 0.55, 1.4 + Math.sin(((k + 1) / 10) * Math.PI) * 0.39, 0.05]), [0.55, 1.4, 0.05], [0.55, 0, 0.05]], 0.06, 6, { color: 0xe4dac8, kind: 'stone', wear: 0.2, ghost: true });
    b.at([0, -0.12, 0.12], 0, () => b.box(1.4, 0.13, 0.4, { color: 0xd8cdbd, kind: 'stone', wear: 0.15, bevel: 0.03 }));
  });
  b.at([0.86, y + 0.4, 0.05], 0, () => { b.lathe([[0.07, 0], [0.05, 0.03], [0, 0.04]], 8, { ...IRON, ghost: true }); b.tube(Array.from({ length: 13 }, (_, k): P3 => [Math.cos((k / 12) * TAU) * 0.12, -0.12 + Math.sin((k / 12) * TAU) * 0.12, 0.05]), 0.02, 5, { color: H.rust, kind: 'metal', wear: 0.5, ghost: true }, false); });
}
/** A roof made of the planks of a boat, on two posts, and what one keeps dry under it. */
export function leanTo(b: Builder, w: number, d = 1.6, h = 2.15, keep: () => void = () => {}): void {
  for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) { balk(b, [x, -0.2, d], [x + 0.03, h - 0.28, d - 0.05], 0.12, 0.12, OLD); bar(b, [x, h - 0.36, d + 0.12], [x, h + 0.05, 0.02], 0.09, OLD); }
  bar(b, [-w / 2 - 0.1, h - 0.3, d - 0.02], [w / 2 + 0.1, h - 0.27, d - 0.02], 0.1, OLD);
  const n = Math.round(w / 0.24), hues = [0x7d9db5, 0x9a8b7c, 0xc9b9a0, 0x8f5a42]; for (let k = 0; k < n; k++) { const x = -w / 2 + ((k + 0.5) * w) / n, long = b.between(-0.08, 0.2), hue = tinted(b, b.pick(hues), 0.1); b.sheet((u, v) => [x + (u - 0.5) * (w / n + 0.02), h + 0.08 - (h - (h - 0.36)) * (v * (d + 0.25 + long)) / d - 0.05 * Math.sin(v * Math.PI) + (k % 2) * 0.012, v * (d + 0.25 + long)], 1, 3, 0.025, { color: hue, kind: 'wood', wear: 0.5, ghost: k % 3 > 0 }); }
  keep();
}
/** A boat upside down over the walls: what one calls a good roof here. Along x, its rim on y = 0. */
export function keelRoof(b: Builder, long: number, beam: number, paint: number): void { b.at([0, 0.02, 0], 0, () => b.at([-long / 2, 0.62 * (beam / 1.9), 0], 0, () => boat(b, { long, beam, deep: 0.62 * (beam / 1.9), paint, band: H.flaked, tired: 0.12, thwarts: 0 }), Math.PI)); }
/** The pipe of the stove, out of the wall and up. */
export function stove(b: Builder, y: number, top: number, out = 0.32): void {
  const skin: Look = { color: 0x5a4a42, kind: 'metal', wear: 0.4, ghost: true };
  b.tube([[0, y, -0.2], [0, y, out - 0.06], [0, y + 0.08, out], [0, top, out]], 0.09, 9, skin); b.at([0, top, out], 0, () => { b.lathe([[0.1, 0.02], [0.19, 0.06], [0.03, 0.24], [0, 0.24]], 10, skin); }); for (let k = y + 0.7; k < top - 0.3; k += 1.1) { bar(b, [0, k, -0.05], [0, k, out], 0.03, { ...IRON, ghost: true }); b.at([0, k - 0.03, out], 0, () => b.lathe([[0.1, 0], [0.1, 0.05]], 9, { ...IRON, ghost: true })); }
}
/** The water of the house, high up on a frame of driftwood: a great jar, its lid, its tap. */
export function cistern(b: Builder, h: number, tall = 1.3): void { for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) balk(b, [x * 0.5, 0, z * 0.45], [x * 0.38, h, z * 0.34], 0.1, 0.1, OLD); for (const z of [-0.4, 0.4]) bar(b, [-0.44, h * 0.3, z], [0.44, h * 0.72, z], 0.06, OLD); b.at([0, h, 0], 0, () => { b.box(1.05, 0.07, 0.95, { ...OLD, bevel: 0.012 }); b.at([0, 0.07, 0], 0.4, () => jar(b, tall, H.jar, 'wood')); }); }
export function bench(b: Builder, w = 1.5): void { b.at([0, 0.4, 0.28], 0, () => b.box(w, 0.06, 0.36, { ...WOOD, color: tinted(b, 0x9a7a5c, 0.12), bevel: 0.014 })); for (const s of [-1, 1]) b.at([s * w * 0.38, 0, 0.28], 0, () => small(b, box(0.3, 0.42, 0.32, 0.05).uneven(0.02, 0.3, s + 4), { color: 0xcdbcae, kind: 'stone', wear: 0.15 }, 0.05)); }
export function doorLamp(b: Builder, level = 1, reach = 4): void { level *= 0.55; bar(b, [0, 0.12, -0.1], [0, 0.12, 0.4], 0.045, IRON); b.tube([[0, -0.2, 0], [0, 0.0, 0.16], [0, 0.1, 0.36]], 0.018, 4, { ...IRON, ghost: true }); b.at([0, 0.1, 0.38], 0, () => shipLamp(b, 1, level, reach)); }
/** A stair of stone against the wall, down toward +x (`way` 1) or -x. Its top at `h`, x = 0. */
function stair(b: Builder, h: number, way: 1 | -1, wide = 0.9, color = 0xcdbcae): void {
  const n = Math.round(h / 0.21); b.at([way * -0.5, h - 0.14, wide / 2 + 0.02], 0, () => small(b, box(1.2, 0.16, wide, 0.04).uneven(0.015, 0.4, 3), { color, kind: 'stone', wear: 0.2 }, 0.06));
  for (let k = 0; k < n; k++) b.at([way * (0.12 + (k + 0.5) * 0.25), 0, wide / 2 + 0.02], 0, () => b.box(0.27, h - ((k + 1) * h) / n + 0.06, wide, { color: tinted(b, color, 0.07), kind: k % 4 ? 'stone' : 'brick', wear: 0.2, bevel: 0.025 }));
  b.at([way * -0.5, 0, wide / 2 + 0.02], 0, () => b.box(1.1, h - 0.14, wide * 0.92, { color: H.brick, kind: 'brick', wear: 0.25, bevel: 0.03 }));
}
const back = (x: number, z: number): Wall => ({ at: [x, 0, z], yaw: Math.PI }), on = (b: Builder, { at, yaw }: Wall, draw: () => void) => b.at(at, yaw, draw);

/** The row on the side of the quay: 16 m, three houses, the lane at +z. */
export function rowA(b: Builder): void {
  // The mender of nets: her workshop is as low as a boat, her room as high as a mast allowed.
  house(b, PINK, [[6, -1.9, 4.1, 3.8, 2.7], [5.1, -4.6, 5.2, 3, 4.5]], [{ kind: 'door', at: [5, 0.06, 0], w: 0.9, h: 1.85, color: 0x5f7f86, ajar: 0.5 }, { kind: 'window', at: [7, 1.0, 0], w: 0.7, h: 0.75, lit: 1 }, { kind: 'window', at: [7.68, 2.9, -4.5], w: 0.62, h: 0.75, yaw: Math.PI / 2, lit: 0, shut: 0x5f7f86 }, { kind: 'window', at: [4.4, 3.3, -6.1], w: 0.5, h: 0.55, yaw: Math.PI, lit: 0 }], { scars: [[6.2, 2.1, 0], [3.4, 3.6, -3.1]] });
  b.at([5.15, 4.5, -4.6], 0.03, () => keelRoof(b, 5.6, 3, 0x6b8fa8)); b.at([4.0, 0, -3.1], 0, () => stove(b, 3.1, 5.9)); b.at([5.72, 2.15, 0.04], 0, () => doorLamp(b, 1, 4.5));
  on(b, { at: [8.05, 0, -1.9], yaw: Math.PI / 2 }, () => leanTo(b, 3.2, 1.7, 2.2, () => { b.at([-0.9, 0, 0.5], 0.2, () => crate(b, 0.8, 0.55, 0.45)); b.at([-0.9, 0.45, 0.5], 0, () => coil(b, 0.26, 4, 0.035)); b.at([0.3, 0, 0.6], 0, () => barrel(b, 0.75, 0.28)); b.at([1.1, 0, 0.7], 0, () => coil(b, 0.38, 6, 0.045, 0x8a8f80)); curtain(b, [-1.4, 1.75, 1.6], [1.4, 1.7, 1.62], 1.0, { mesh: 0.17, sag: 0.15 }); }));
  on(b, back(6.2, -6.12), () => { curtain(b, [-1.5, 2.7, 0.2], [0.6, 2.6, 0.2], 1.9, { mesh: 0.2, sag: 0.2 }); for (const x of [-1.5, 0.6]) bar(b, [x, 2.72, -0.1], [x, 2.72, 0.28], 0.05, IRON); b.at([1.1, 0, 0], 0, () => bench(b, 1.1)); });
  // The tall one: one goes in by the first floor since the sea, by the ground floor since the salt.
  house(b, WHITE, [[1.3, -2.3, 4.9, 4.6, 5.3], [2.3, -5.4, 3, 2.2, 3.3]], [{ kind: 'door', at: [2.5, 2.5, 0], w: 0.86, h: 1.8, color: 0x8a3a2c }, { kind: 'window', at: [0.3, 3.2, 0], w: 0.72, h: 0.9, lit: 1, shut: 0x7d9db5 }, { kind: 'window', at: [-0.2, 0.95, 0], w: 0.55, h: 0.6, lit: 0 }, { kind: 'window', at: [-0.2, 3.4, -4.6], w: 0.6, h: 0.75, yaw: Math.PI, lit: 0 }, { kind: 'door', at: [2.2, 0.06, -6.5], w: 0.8, h: 1.75, yaw: Math.PI, color: 0x7a6a3a }], { scars: [[-0.7, 2.6, 0], [1.4, 4.6, 0]] });
  b.at([2.4, 0, 0], 0, () => stair(b, 2.5, -1, 0.82)); b.at([3.15, 4.45, 0.04], 0, () => doorLamp(b, 0.9, 4.5)); b.at([0.6, 0, 0.62], 0, () => { b.at([-1.15, 0, 0.2], 0, () => jar(b, 0.62, 0xb8744a, 'wood')); });
  b.at([1.2, 5.3, -2.6], 0.2, () => cistern(b, 0.9, 1.15)); b.at([-0.4, 5.25, -1.2], 0, () => pot(b, 0.26, 0.4, 0xb8694a, 'agave')); on(b, back(0.0, -4.62), () => { b.at([-1.05, 0, 0], 0, () => stove(b, 2.6, 6.1)); b.at([0.6, 0, 0], 0, () => bench(b, 1.3)); });
  // The two who dry fish of glass: a room, its shed, a terrace between them.
  house(b, YELLOW, [[-3, -2.1, 4, 4.2, 3.7], [-6.4, -1.7, 3.3, 3.4, 2.5]], [{ kind: 'door', at: [-2.2, 0.06, 0], w: 0.88, h: 1.85, color: H.door, ajar: 0.3 }, { kind: 'window', at: [-4, 1.35, 0], w: 0.7, h: 0.8, lit: 0.95, shut: 0x8a3a2c }, { kind: 'open', at: [-6.5, 0.05, 0], w: 1.7, h: 1.85, deep: 1.7 }, { kind: 'window', at: [-8.02, 1.1, -1.7], w: 0.5, h: 0.5, yaw: -Math.PI / 2, lit: 0.9 }], { scars: [[-3.2, 2.9, 0], [-7.5, 1.9, 0]] });
  b.at([-1.45, 2.2, 0.04], 0, () => doorLamp(b, 1, 4.5)); b.at([-6.5, 1.75, -0.9], 0, () => shipLamp(b, 0.9, 0.6, 3.5));
  b.at([-6.9, 0, -1.2], 0, () => { b.box(1.1, 0.75, 0.5, { ...WOOD, bevel: 0.015 }); for (let k = 0; k < 4; k++) b.at([-0.4 + k * 0.26, 0.75, 0.05], 0, () => jar(b, 0.22 + 0.06 * (k % 2), b.pick([0x9fc2c4, H.jar, 0xb8744a]), 'none')); });
  // Racks on the low roof, with the glass fish that catch the evening.
  b.at([-6.4, 2.45, -1.8], 0, () => { for (const z of [-0.7, 0.7]) { for (const x of [-1.2, 1.2]) balk(b, [x, 0, z], [x, 1.35, z], 0.07, 0.07, OLD); bar(b, [-1.3, 1.3, z], [1.3, 1.34, z], 0.05, OLD); for (let k = 0; k < 8; k++) b.at([-1.05 + k * 0.3, 1.28, z], b.between(-0.6, 0.6), () => { b.tube([[0, 0, 0], [0, -0.16, 0]], 0.006, 3, { color: H.rope, kind: 'straw', ghost: true, fine: true }, false); b.lathe([[0, -0.52], [0.045, -0.44], [0.055, -0.33], [0.02, -0.2], [0.045, -0.16], [0, -0.17]], 7, { color: b.pick([0x9fc2c4, 0xb9d0cc, 0xd8a090]), kind: 'glass', glow: 0.12, ghost: true }); }); } });
  on(b, back(-3, -4.22), () => { seaDoor(b, 1.5); b.at([-1.6, 0, 0.35], 0.3, () => jar(b, 0.66, H.jar)); b.at([1.5, 0, 0.3], 0, () => { b.box(1.1, 0.5, 0.4, { ...WOOD, color: 0x8f5a42, bevel: 0.02 }); b.at([-0.2, 0.5, 0], 0, () => sack(b, 0.4)); }); });
  on(b, back(-6.4, -3.42), () => { b.at([0, 0, 0], 0, () => { washing(b, [-1.5, 2.1, 0.5], [1.4, 2.0, 0.7], [0xe6dccb, 0x7d9db5, 0x8f3026, 0xc9a66a], 0.16); for (const x of [-1.5, 1.4]) balk(b, [x, -0.2, x < 0 ? 0.5 : 0.7], [x, 2.15, x < 0 ? 0.5 : 0.7], 0.08, 0.08, OLD); }); });
  for (const [x, z, w, d, yaw] of [[6, -6.3, 3.6, 1.4, Math.PI], [-1.6, -4.9, 2.6, 1.2, Math.PI], [-6.6, -3.6, 3, 1.3, Math.PI], [-8.2, -1.7, 3, 1.3, -Math.PI / 2], [0.4, 0.05, 1.4, 0.5, 0]] as const) b.at([x, 0, z], yaw, () => drift(b, w, d, 0.42, x + z));
}

/** The row on the side of the sea: 27 m, a sail over an open workshop, then a yard set back from the lane. */
export function rowB(b: Builder): void {
  // The boat builder without a sea: he makes tables. His front is open.
  house(b, BLUE, [[-10.6, -2.2, 4.8, 4.4, 2.9], [-11.8, -5.2, 2.6, 2, 2.3]], [{ kind: 'open', at: [-10.9, 0.04, 0], w: 2.5, h: 2.15, deep: 3 }, { kind: 'window', at: [-13.02, 1.2, -2.2], w: 0.7, h: 0.8, yaw: -Math.PI / 2, lit: 0, shut: 0xd8cdb8 }, { kind: 'window', at: [-9.6, 1.3, -4.4], w: 0.6, h: 0.65, yaw: Math.PI, lit: 0.9 }], { scars: [[-9, 2.3, 0]] });
  b.at([-10.9, 2.0, -1.4], 0, () => shipLamp(b, 1.1, 0.75, 4.5)); b.at([-11.2, 0, -1.9], 0, () => { b.box(1.9, 0.08, 0.7, { ...WOOD, color: 0xa87a4c, bevel: 0.02 }); }); b.at([-11.2, 0.0, -1.9], 0, () => { b.at([0, 0.72, 0], 0, () => b.box(2, 0.09, 0.75, { ...WOOD, color: 0xa87a4c, bevel: 0.02 })); for (const x of [-0.85, 0.85]) for (const z of [-0.26, 0.26]) balk(b, [x, 0, z], [x * 0.95, 0.72, z], 0.09, 0.09, WOOD); b.at([-0.2, 0.81, 0], 0.2, () => b.box(0.7, 0.05, 0.16, { ...WOOD, color: 0xd0a870, bevel: 0.01, ghost: true })); });
  // A sail for an awning, held by an oar.
  b.sheet((u, v) => [-12.4 + u * 3.3, 2.62 - 0.35 * v - 0.16 * Math.sin(u * Math.PI) * v - 0.1 * Math.sin(v * Math.PI), 0.02 + v * 1.25], 9, 5, 0.014, { color: 0xc9b48e, kind: 'cloth', wear: 0.35, ghost: true }, undefined, (u) => (Math.floor(u * 4.6) === 2 ? 0x9aa7a4 : 0xc9b48e)); for (const x of [-12.35, -9.15]) balk(b, [x, 0, 1.24], [x, 2.3, 1.24], 0.075, 0.075, OLD);
  b.at([-8.75, 0, 0.2], -0.12, () => { for (const [x, long, hue] of [[0, 2.6, 0xc9b9a0], [0.2, 2.9, 0x8a5e3e], [0.42, 2.2, 0x7d9db5]]) balk(b, [x, 0, 0.35], [x - 0.08, long, 0], 0.16, 0.03, { color: hue, kind: 'wood', wear: 0.4 }); });
  on(b, back(-11.9, -6.22), () => { leanTo(b, 2.4, 1.3, 1.9, () => { for (let k = 0; k < 7; k++) balk(b, [-0.9, 0.12 + 0.13 * (k % 3), 0.3 + 0.2 * Math.floor(k / 3)], [0.95, 0.14 + 0.13 * (k % 3), 0.34 + 0.2 * Math.floor(k / 3)], 0.17, 0.05, { ...OLD, color: tinted(b, 0xa88a68, 0.12) }); }); });
  // The highest: its balcony is the bridge wing of a trawler. She hangs her washing across the lane.
  house(b, PINK, [[-5.6, -2.4, 5.1, 4.8, 5.1]], [{ kind: 'door', at: [-6.9, 0.06, 0], w: 0.9, h: 1.9, color: 0x8a3a2c }, { kind: 'window', at: [-4.7, 1.0, 0], w: 0.75, h: 0.85, lit: 1, shut: H.door }, { kind: 'door', at: [-5.2, 2.75, 0], w: 0.84, h: 1.75, color: 0xd8cdb8, ajar: 0.7 }, { kind: 'window', at: [-7.1, 3.3, 0], w: 0.55, h: 0.7, lit: 0 }, { kind: 'window', at: [-5, 3.1, -4.8], w: 0.7, h: 0.85, yaw: Math.PI, lit: 0, shut: 0x5f7f86 }, { kind: 'window', at: [-3.02, 3.3, -2.6], w: 0.6, h: 0.7, yaw: Math.PI / 2, lit: 0.95 }], { scars: [[-6, 4.4, 0], [-3.9, 2.2, 0]] });
  b.at([-5.2, 2.7, 0.44], 0, () => { b.box(2.3, 0.09, 0.9, { ...WOOD, bevel: 0.014 }); for (const s of [-0.95, 0.95]) balk(b, [s, -0.75, -0.42], [s, 0, 0.32], 0.09, 0.1, WOOD); tinRail(b, 2.2); }); b.at([-7.75, 2.15, 0.04], 0, () => doorLamp(b, 1, 4.5)); b.at([-3.4, 0, -0.1], 0, () => stove(b, 4.3, 6.2, 0.26));
  washing(b, [-4.2, 4.5, 0.15], [-3.2, 4.3, 3.5], [0xe6dccb, 0x7d9db5, 0x8f3026, 0xc9a66a], 0.28); bulbs(b, [-7.8, 3.7, 0.1], [-9.6, 3.2, 3.6], { sag: 0.35, each: 0.8, level: 0.25, reach: 3.5, size: 0.9 });
  on(b, back(-6.6, -4.82), () => { seaDoor(b, 2.2); for (const s of [-0.24, 0.24]) balk(b, [s, 0, 0.9], [s, 2.3, 0.18], 0.06, 0.06, OLD); for (let k = 1; k < 5; k++) b.at([0, k * 0.36, 0.9 - k * 0.112], 0, () => b.box(0.5, 0.04, 0.05, { ...OLD, ghost: true })); b.at([-1.6, 0, 0], 0, () => bench(b, 1.1)); });
  // The yard: a low wall, the oven for all, the jar nobody lets go dry.
  house(b, YELLOW, [[0, -5.6, 5.4, 3, 3.6]], [{ kind: 'door', at: [0.9, 0.06, -4.1], w: 0.88, h: 1.85, color: H.door, ajar: 0.45 }, { kind: 'window', at: [-0.8, 1.2, -4.1], w: 0.72, h: 0.85, lit: 1, shut: 0x7d9db5 }, { kind: 'window', at: [0.9, 2.0, -7.1], w: 0.6, h: 0.65, yaw: Math.PI, lit: 0 }], { scars: [[-1.9, 2.7, -4.1]] });
  b.at([0.1, 3.6, -5.7], 0.02, () => keelRoof(b, 5.9, 2.9, 0xa8604a)); b.at([1.65, 2.15, -4.06], 0, () => doorLamp(b, 1.1, 5)); b.at([-1.8, 0, -3.1], 0, () => oven(b));
  for (const [x0, x1] of [[-2.9, -0.7], [0.8, 2.7]]) b.at([(x0 + x1) / 2, 0, -0.25], 0, () => small(b, box(x1 - x0, 0.8, 0.36, 0.12).uneven(0.05, 0.6, Math.round(x1)), { color: 0xd8c3b0, kind: 'plaster', wear: 0.3 }, 0.07));
  b.at([1.9, 0, -1.2], 0.2, () => jar(b, 1.15, H.jar, 'wood')); b.at([1.15, 0, -1.0], 0, () => jar(b, 0.5, 0xb8744a, 'none')); b.at([-1.9, 0.76, -0.25], 0, () => pot(b, 0.2, 0.28, 0xb8694a, 'agave')); b.at([2.3, 0.0, -2.6], -Math.PI / 2, () => bench(b, 1.4));
  on(b, back(-1, -7.12), () => { curtain(b, [-1.5, 2.5, 0.25], [1.4, 2.6, 0.25], 1.8, { mesh: 0.22 }); for (const x of [-1.5, 1.4]) bar(b, [x, 2.6, -0.1], [x, 2.6, 0.3], 0.05, IRON); b.at([-1.9, 0, 0.5], 0.3, () => barrel(b, 0.8, 0.3)); });
  // The old pilot, who still goes up to look: a tower as wide as a bed.
  house(b, WHITE, [[5, -2, 4.9, 4, 3.4], [7.1, -3, 2.3, 2.3, 6]], [{ kind: 'door', at: [4, 0.06, 0], w: 0.88, h: 1.85, color: 0x5f7f86 }, { kind: 'window', at: [5.9, 1.25, 0], w: 0.75, h: 0.85, lit: 0, shut: 0x5f7f86 }, { kind: 'window', at: [7.1, 4.7, -1.85], w: 0.7, h: 0.7, lit: 1 }, { kind: 'window', at: [8.25, 4.7, -3], w: 0.7, h: 0.7, yaw: Math.PI / 2, lit: 1 }, { kind: 'window', at: [7.1, 4.7, -4.15], w: 0.7, h: 0.7, yaw: Math.PI, lit: 1 }, { kind: 'window', at: [4.4, 1.4, -4], w: 0.6, h: 0.7, yaw: Math.PI, lit: 0.9 }], { scars: [[4.9, 2.7, 0], [6.6, 3.8, -1.85]] });
  b.at([7.1, 6, -3], 0, () => { balk(b, [0, -0.3, 0], [0, 2.6, 0], 0.09, 0.09, OLD); rope(b, [0, 2.4, 0], [-3.6, -2.2, 1.2], 0.2, 0.014); b.sheet((u, v) => [0.04 + u * 0.9, 2.4 - v * 0.5 - 0.1 * u, 0.1 * Math.sin(u * 5) * u], 6, 3, 0.012, { color: 0x8f3026, kind: 'cloth', ghost: true }); b.at([-0.3, 0.02, 0.5], 0.6, () => { b.tube([[0, 0.7, -0.3], [0, 0.86, 0.35]], 0.05, 8, { color: H.brass, kind: 'metal', wear: 0.2, ghost: true }); for (const a of [0, 2.1, 4.2]) b.tube([[0, 0.76, 0], [Math.sin(a) * 0.28, 0, Math.cos(a) * 0.28]], 0.016, 4, { ...WOOD, ghost: true }, false); }); });
  b.at([3.2, 2.15, 0.04], 0, () => doorLamp(b, 1, 4.5)); b.at([5.6, 0, 0.05], 0, () => bench(b, 1.5)); on(b, back(5.7, -4.02), () => { leanTo(b, 2.6, 1.5, 2.2, () => { b.at([-0.6, 0, 0.6], 0.2, () => crate(b, 0.7, 0.5, 0.4)); b.at([0.5, 0, 0.7], 0, () => { for (let k = 0; k < 3; k++) b.at([k * 0.06 - 0.1, 0.05 + k * 0.1, 0], k, () => b.tube(Array.from({ length: 17 }, (_, n): P3 => [Math.cos((n / 16) * TAU) * 0.3, 0, Math.sin((n / 16) * TAU) * 0.3]), 0.07, 6, { color: [0xb5533c, 0xe6dccb, 0xb5533c][k], kind: 'plain', wear: 0.3, ghost: true }, false)); }); }); });
  // The last one, before the salt: half dug in, its roof is a terrace with chairs.
  house(b, PINK, [[10.2, -2, 4.5, 4, 2.5]], [{ kind: 'door', at: [9.2, 0.06, 0], w: 0.88, h: 1.85, color: 0x7a6a3a, ajar: 0.2 }, { kind: 'window', at: [11, 1.05, 0], w: 0.7, h: 0.75, lit: 0.95 }, { kind: 'window', at: [12.45, 1.05, -2], w: 0.7, h: 0.75, yaw: Math.PI / 2, lit: 1, shut: 0x8a3a2c }], { scars: [[10.2, 1.9, 0]] });
  b.at([10, 2.15, 0.04], 0, () => doorLamp(b, 1, 4.5)); b.at([10.4, 2.5, -2], 0, () => { b.at([0.6, 0, 0.3], 0.5, () => { b.box(0.7, 0.5, 0.7, { ...WOOD, bevel: 0.015 }); }); b.at([0.6, 0.5, 0.3], 0, () => shipLampOn(b)); for (const [x, z, yaw] of [[-0.3, 0.3, 1.4], [1.5, 0.1, -1.6]]) b.at([x, 0, z], yaw, () => chair(b)); b.at([-1.5, 0, -1.1], 0, () => cistern(b, 0.8, 0.95)); washing(b, [-1.7, 1.5, 1.4], [1.8, 1.4, 1.4], [0xe6dccb, 0x7d9db5, 0xc9a66a], 0.18); for (const x of [-1.7, 1.8]) balk(b, [x, -0.2, 1.4], [x, 1.55, 1.4], 0.07, 0.07, OLD); });
  on(b, { at: [10.2, 0, -4.02], yaw: Math.PI }, () => { b.at([-0.6, 0, 0.0], 0, () => stove(b, 1.5, 3.9)); b.at([1, 0, 0], 0, () => bench(b, 1.3)); b.at([1.9, 0, 0.4], 0, () => agave(b, 0.45)); });
  for (const [x, z, w, d, yaw] of [[-9, -4.6, 2.6, 1.3, Math.PI], [-4, -5, 2.4, 1.2, Math.PI], [2.4, -7.2, 2.6, 1.4, Math.PI], [10.4, -4.2, 4.2, 1.4, Math.PI], [12.7, -2, 3.4, 1.4, Math.PI / 2], [-13.2, -3, 3, 1.3, -Math.PI / 2], [7.6, 0.02, 1.3, 0.5, 0]] as const) b.at([x, 0, z], yaw, () => drift(b, w, d, 0.42, x - z));
}
function tinRail(b: Builder, w: number): void { for (const x of [-w / 2, 0, w / 2]) balk(b, [x, 0.05, 0.4], [x, 0.95, 0.4], 0.055, 0.055, WOOD); bar(b, [-w / 2, 0.92, 0.4], [w / 2, 0.92, 0.4], 0.05, WOOD); for (let k = 0; k < 6; k++) b.at([-w / 2 + ((k + 0.5) * w) / 6, 0.14, 0.41], 0, () => b.box(w / 6 - 0.02, 0.62, 0.025, { color: tinted(b, [0x7d9db5, 0xe0d6c4][k % 2], 0.1), kind: 'wood', wear: 0.5, ghost: true, bevel: 0.006 })); }
function shipLampOn(b: Builder): void { b.at([0, 0.44, 0], 0, () => shipLamp(b, 0.95, 0.6, 4)); }
function chair(b: Builder): void { b.at([0, 0.42, 0], 0, () => b.box(0.42, 0.045, 0.42, { ...WOOD, bevel: 0.01, ghost: true })); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) balk(b, [x * 0.18, 0, z * 0.18], [x * 0.17, z < 0 ? 0.95 : 0.42, z * 0.18], 0.04, 0.04, WOOD); for (const y of [0.66, 0.84]) bar(b, [-0.18, y, -0.18], [0.18, y, -0.18], 0.03, WOOD, 0.08); }
/** The oven for all: a dome of salt clay, its mouth red. */
function oven(b: Builder): void {
  small(b, fuse(0.1, box(1.7, 0.75, 1.5, 0.1)), { color: H.brick, kind: 'brick', wear: 0.25 }, 0.07);
  b.at([0, 0.72, 0], 0, () => { b.lathe([[0.8, 0], [0.8, 0.2], [0.68, 0.5], [0.42, 0.75], [0.1, 0.84], [0, 0.84]], 18, { color: 0xdcc0a8, kind: 'plaster', wear: 0.3 }); b.at([0, 0.02, 0.62], 0, () => { b.slab([[-0.28, 0], [0.28, 0], [0.28, 0.24], [0.16, 0.38], [-0.16, 0.38], [-0.28, 0.24]], 0.2, { color: 0xc49a90, kind: 'brick', ghost: true }); b.at([0, 0.02, 0.202], 0, () => b.slab([[-0.2, 0], [0.2, 0], [0.2, 0.2], [0.1, 0.3], [-0.1, 0.3], [-0.2, 0.2]], 0.01, { color: 0xff7a22, kind: 'lamp', glow: 0.9, ghost: true })); }); b.lamp([0, 0.3, 1.2], 3, 0.6); b.tube([[0.1, 0.8, -0.2], [0.1, 1.5, -0.2]], 0.09, 8, { color: 0x5a4a42, kind: 'metal', wear: 0.4, ghost: true }); });
  b.at([1.15, 0, 0.3], 0, () => { for (let k = 0; k < 8; k++) balk(b, [-0.3, 0.08 + 0.1 * Math.floor(k / 3), -0.2 + 0.14 * (k % 3)], [0.32, 0.08 + 0.1 * Math.floor(k / 3), -0.18 + 0.14 * (k % 3)], 0.08, 0.08, OLD); });
}
