import * as THREE from 'three';
import type { Builder, Clay, Look, P2, P3, Tone } from '../mesh';
import { PAINT } from '../parts';
import { archway, box, both, capsule, carve, cylinder, drop, ellipsoid, facets, fuse, lathe, leaf, less, meet, noise, outline, Path, peel, prism, rect, round, rule, shifted, wider, type Flat, type Shape } from './sdf';

const P = PAINT;
/** Walls as hands raise them: thick, round at the corners, worn where one rubs, never quite straight. Metres, y up, fronts toward +z. */
export const STONE: Look = { color: 0xd9bf92, kind: 'stone', wear: 0.05 };
const STONES = [0xdcc49a, 0xcfb185, 0xe2cda4, 0xc7a679, 0xd6b78c];
/** A stone among many others: its shape first. */
const CARE = 0.35, LARGE = 60;
/** The ground around: it darkens the foot of what stands on it. */
export const ground = (y = 0): Shape => box(LARGE * 2, 2, LARGE * 2).at(0, y - 2, 0);
const everywhere: [number, number, number, number, number, number] = [-1e3, -1e3, -1e3, 1e3, 1e3, 1e3];
const seedOf = (b: Builder) => Math.floor(b.random() * 997);
/** The same colour, a little lighter or darker, a little warmer or not. */
export function tinted(b: Builder, color: number, by = 0.07): number { const c = new THREE.Color(color), l = 1 + b.between(-by, by), w = b.between(-by, by) * 0.35; return c.setRGB(Math.min(1, c.r * (l + w)), Math.min(1, c.g * l), Math.min(1, c.b * (l - w))).getHex(); }

// --- Stones -------------------------------------------------------------------------------------------------------

/** Planes that take the corners off a block, as a chisel or a century does. */
function chiselled(b: Builder, [x0, y0, z0, x1, y1, z1]: Shape['bounds'], bites: number, deep: number, ball = false): Shape {
  const planes: [number, number, number, number][] = [], c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2];
  for (let k = 0; k < bites; k++) {
    // An edge more often than a corner: one of the three ways stays small.
    const flat = Math.floor(b.random() * 3), n = [0, 1, 2].map((i) => (b.random() < 0.5 ? -1 : 1) * (i === flat ? (b.between(0, 0.35) * Math.min(...h)) / h[i] : b.between(0.5, 1))), l = Math.hypot(...n), u = n.map((v) => v / l);
    const out = ball ? Math.hypot(...u.map((v, i) => v * h[i])) : u.reduce((sum, v, i) => sum + Math.abs(v) * h[i], 0), at = u.reduce((sum, v, i) => sum + v * c[i], 0);
    planes.push([u[0], u[1], u[2], at + out - deep * b.between(0.35, 1.1) - (ball ? 0 : (out - Math.max(...u.map((v, i) => Math.abs(v) * h[i]))) * 0.12)]);
  }
  return facets(planes, everywhere);
}
export interface Rough { /** m, how round its edges are. */ round?: number; /** How many corners are gone. */ bites?: number; /** m, how much of each. */ deep?: number; cell?: number; uneven?: number; /** How many blows its edges have taken. */ nicks?: number }
/** Any block, worn: its edges round, some corners gone, its faces not quite flat. */
export function worn(b: Builder, shape: Shape, { bites = 5, deep = 0.05, uneven = 0.008, nicks = 2 }: Rough = {}): Shape {
  let cut = bites ? meet(0.008, shape, chiselled(b, shape.bounds, bites, deep)) : shape;
  if (nicks) {
    // A blow on an edge, now and then: a small hollow with flat sides.
    const [x0, y0, z0, x1, y1, z1] = shape.bounds, size = [x1 - x0, y1 - y0, z1 - z0], low = [x0, y0, z0], list = Array.from({ length: nicks }, () => {
      const free = b.random() < 0.75 ? size.indexOf(Math.max(...size)) : Math.floor(b.random() * 3), at = [0, 1, 2].map((i) => low[i] + size[i] * (i === free ? b.between(0.08, 0.92) : i === 1 ? (b.random() < 0.75 ? 1 : 0) : b.random() < 0.5 ? 0 : 1)), s = b.between(0.04, 0.1);
      return box(s * b.between(1, 2.2), s, s, 0.008).at(0, -s / 2, 0).at(at[0], at[1], at[2], b.random() * 3, b.between(-0.7, 0.7), b.between(-0.7, 0.7));
    });
    cut = carve(0.01, cut, ...list);
  }
  return uneven ? cut.uneven(uneven, 0.28, seedOf(b), 2) : cut;
}
/** One stone standing on y = 0. */
export function stone(b: Builder, w: number, h: number, d: number, look: Look = STONE, rough: Rough = {}, clay: Clay = {}): void {
  const least = Math.min(w, h, d), r = rough.round ?? Math.min(0.045, least * 0.18);
  b.clay(worn(b, box(w, h, d, r), { deep: Math.min(0.06, least * 0.25), ...rough }), look, { cell: rough.cell ?? Math.min(0.055, least / 4.5), error: 0.005, care: CARE, bump: 0.05, ...clay });
}
/** A row of stones along x, `long` in all, the first one starting at x = 0. Two rows never have their joints in line. */
export function course(b: Builder, long: number, h: number, d: number, look: Look = STONE, { each = 0.7, joint = 0.012, loose = 0.012, ...rough }: Rough & { each?: number; joint?: number; loose?: number } = {}): void {
  const count = Math.max(1, Math.round(long / each)), parts = Array.from({ length: count }, () => b.between(0.72, 1.28)), sum = parts.reduce((a, c) => a + c, 0);
  let x = 0;
  for (const part of parts) {
    const w = (part * long) / sum;
    b.at([x + w / 2, 0, b.between(-loose, loose)], b.between(-loose, loose) * 1.2, () => stone(b, w - joint, h * b.between(0.97, 1.02), d + b.between(0, loose * 2), { ...look, color: tinted(b, look.color) }, rough), 0, b.between(-loose, loose) * 0.5);
    x += w;
  }
}
/** The foot of a wall: one or two rows of large worn blocks, standing out of it. Along x, centred, their backs at z = 0. */
export function plinth(b: Builder, long: number, h = 0.7, deep = 0.18, look: Look = { color: P.brick, kind: 'stone', wear: 0.15 }, rows = h > 0.55 ? 2 : 1): void {
  for (let k = 0; k < rows; k++) b.at([-long / 2, (k * h) / rows, deep / 2 - k * 0.02], 0, () => course(b, long, h / rows - 0.01, deep, look, { each: k % 2 ? 0.62 : 0.78, bites: 4 }));
}
/** Stones laid on top of a wall, along a path or along x. Wider than the wall, their backs round. */
export function coping(b: Builder, along: number | Path, wide = 0.5, h = 0.16, look: Look = { color: P.brick, kind: 'terracotta' }, each = 0.62): void {
  const long = typeof along === 'number' ? along : along.long, count = Math.max(1, Math.round(long / each)), step = long / count;
  for (let k = 0; k < count; k++) {
    const own = worn(b, box(step - 0.014, h * b.between(0.94, 1.06), wide + b.between(-0.02, 0.02), Math.min(0.055, h * 0.36)), { bites: 4, deep: 0.035 }), s = (k + 0.5) * step, paint = { ...look, color: tinted(b, look.color) };
    if (typeof along === 'number') b.at([s - long / 2, b.between(-0.006, 0.006), 0], b.between(-0.015, 0.015), () => b.clay(own, paint, { cell: 0.045, error: 0.005, care: CARE, bump: 0.05 }));
    else b.clay(own.at(s, 0, 0).bend(along), paint, { cell: 0.045, error: 0.005, care: CARE, bump: 0.05 });
  }
}
/** The stones of an arch, each set by hand, in the xy plane: `w` between the jambs, springing at `spring`. The front at z = 0, `deep` behind it. */
export function voussoirs(b: Builder, w: number, spring: number, { rise = w / 2, tall = 0.34, deep = 0.3, out = 0.05, count = Math.max(5, Math.round((Math.PI * (w + tall)) / 2 / 0.36) | 1), look = { color: P.brick, kind: 'terracotta' } as Look, key, jambs = 0 }: { rise?: number; /** m, along the radius. */ tall?: number; deep?: number; /** m, how far it stands out of the wall. */ out?: number; count?: number; look?: Look; /** The stone on top, taller. */ key?: Look; /** m, blocks down the sides. */ jambs?: number } = {}): void {
  const at = (a: number, by: number): P2 => [-Math.cos(a) * (w / 2 + by), spring + Math.sin(a) * (rise + by)];
  for (let k = 0; k < count; k++) {
    const a0 = (k / count) * Math.PI, a1 = ((k + 1) / count) * Math.PI, middle = k === (count - 1) / 2, far = tall * (middle && key ? 1.32 : b.between(0.95, 1.07)), near = middle && key ? -0.07 : b.between(-0.04, -0.02), gap = 0.006 / (w / 2 + tall / 2);
    const ring: P2[] = [at(a0 + gap, near), at((a0 + a1) / 2, near), at(a1 - gap, near), at(a1 - gap, far), at((a0 + a1) / 2, far), at(a0 + gap, far)], own = middle && key ? key : look, front = out + (middle && key ? 0.05 : b.between(-0.012, 0.016));
    b.clay(worn(b, prism(outline(ring.reverse()), -deep, front, 0.03), { bites: 4, deep: 0.035 }), { ...own, color: tinted(b, own.color) }, { cell: 0.045, error: 0.005, care: CARE, bump: 0.05 });
  }
  if (jambs) for (const s of [-1, 1]) for (let y = spring; y > spring - jambs + 0.05;) { const left = y - (spring - jambs), each = b.between(0.28, 0.42), h = left < each + 0.2 ? left : each, wide = tall * b.between(0.92, 1.12); y -= h; b.at([s * (w / 2 + wide / 2 - 0.03), y, (out - deep) / 2], b.between(-0.01, 0.01), () => stone(b, wide, h - 0.01, out + deep + b.between(0, 0.02), { ...look, color: tinted(b, look.color) }, { bites: 4 })); }
}
/** Loose stones about the origin, half in the ground. */
export function rubble(b: Builder, r = 1, count = 9, size = 0.3, look: Look = { color: 0xc48a63, kind: 'rock' }): void {
  for (let k = 0; k < count; k++) {
    const away = Math.sqrt(b.random()) * r, a = k * 2.4 + b.random(), s = size * b.between(0.35, 1.25) * (1 - 0.4 * (away / r)), own = fuse(0, ellipsoid(s * 0.62, s * 0.46, s * 0.5).at(0, s * 0.3, 0));
    b.at([Math.cos(a) * away, 0, Math.sin(a) * away], b.random() * 6.28, () => b.clay(meet(s * 0.03, own, chiselled(b, own.bounds, 9, s * 0.15, true)).uneven(s * 0.03, s * 0.5, seedOf(b)), { ...look, color: tinted(b, look.color, 0.1) }, { cell: s / 7, error: s * 0.012, floor: -0.02, bump: s * 0.12 }));
  }
}

// --- Walls --------------------------------------------------------------------------------------------------------

/** A hole in a wall, in the frame of its face: x along it, y up, z out of it. */
export interface Hole {
  flat: Flat;
  /** m, how deep the recess is. The whole wall when missing. */
  deep?: number;
  /** m per m, how much its sides open toward the outside. */
  flare?: number;
  /** m wide, m out: a moulding of the same clay around it. */
  frame?: [wide: number, out: number];
}
export const cutter = ({ flat, deep = 3, flare = 0.22 }: Hole): Shape => prism(flat, -deep, 1.2, 0, flare, -Math.min(deep, 0.42));
/** The moulding, without its hole. `foot`: it stops at that height, a door has none under it. */
const moulding = ({ flat, frame }: Hole, foot = -1e3): Shape | null => (frame ? prism({ box: [flat.box[0] - frame[0], Math.max(foot, flat.box[1] - frame[0]), flat.box[2] + frame[0], flat.box[3] + frame[0]], d: (x, y) => Math.max(flat.d(x, y) - frame[0], foot - y) }, -0.12, frame[1], Math.min(0.03, frame[1] * 0.6)) : null);

export interface Body {
  /** m, outside. */
  w: number; h: number; d: number;
  /** Middle of its foot. */
  at?: P3; yaw?: number;
  /** m, its upright corners and its top edge. */
  round?: number;
  /** m, how much thicker it is at the foot. */
  batter?: number;
  /** m, a parapet around the roof: how high, how thick. */
  parapet?: [h: number, thick: number];
  /** Dips in the parapet, in shares of the front: where the rain leaves. */
  worn?: number;
}
export interface Adobe {
  bodies: Body[];
  /** Where each hole is: a point of the face, and the way it looks. */
  holes?: (Hole & { at: P3; yaw?: number })[];
  /** Added before the holes are cut, as clay of the same wall: buttresses, benches, ovens. */
  more?: Shape[];
  /** Cut as well. */
  cut?: Shape[];
  look: Look;
  /** m, and its paint: the foot of the wall, painted, its line eaten by the splashes. */
  foot?: { h: number; look: Look; /** m, thicker than the wall. */ out?: number };
  /** Paint of the sides of the holes. */
  reveal?: Look;
  /** Paint of the mouldings. */
  trim?: Look;
  /** How many corners have lost a piece. */
  chips?: number;
  /** Where the coat has fallen: a point of the face, how wide, how high. */
  scars?: { at: P3; size: number; tall?: number }[];
  bare?: Look;
  /** m, how round the corner between two bodies is, and the edges of the holes. */
  soft?: number;
  /** m, how much the lines wander. */
  hand?: number;
  cell?: number;
}
/** The outline of the painted foot: straight, but for the places where it has gone. */
export function painted(h: number, seed = 0): Shape {
  const o = seed * 3.7;
  return rule((x, y, z) => { const n = noise((x + z) * 1.9 + o, o, (x - z) * 1.9), m = noise((x + z) * 5.3, o + 9, (x - z) * 5.3 + o), t = noise((x + z) * 13, y * 13, (x - z) * 13); return (y - h - 0.035 * n + 0.34 * Math.max(0, n * 0.7 + m * 0.5 - 0.42) + 0.022 * t) * 0.6; }, everywhere, 1.5);
}
/** A patch whose edge is broken, about a point. */
export function patch([x, y, z]: P3, size: number, tall = 0.7, seed = 0): Shape {
  return fuse(0.05, ellipsoid(size * 0.5, size * 0.5 * tall, size * 0.5).at(x, y, z), ellipsoid(size * 0.3, size * 0.34 * tall, size * 0.4).at(x + size * 0.32, y - size * 0.22, z)).uneven(size * 0.2, size * 0.27, seed, 3);
}
/** Several bodies of one clay, their holes and their paint: a house without its doors. */
export function adobeShape(plan: Adobe, seed = 1): { shape: Shape; scars: Shape | null; tools: Shape | null; trims: Shape | null } {
  const { bodies, holes = [], more = [], cut = [], soft = 0.05, hand = 0.042, foot, scars = [], chips = 0 } = plan, tools: Shape[] = [...cut], add: Shape[] = [], trims: Shape[] = [], gone: Shape[] = [];
  let turn = seed * 1.37;
  const next = () => { turn = (turn * 9301 + 0.4973) % 1; return turn; };
  for (const { w, h, d, at = [0, 0, 0], yaw = 0, round: r = 0.22, batter = 0.1, parapet, worn: dips = 0 } of bodies) {
    const deep = 0.6, tall = h + deep;
    let one: Shape = prism(rect(w, d, 0, 0, r), 0, tall, Math.min(r * 0.55, 0.13)).at(0, -deep, 0, 0, -Math.PI / 2);
    if (batter) one = one.swell((y) => batter * Math.max(0, 1 - y / (h * 0.62)) ** 2, batter, batter);
    if (foot?.out) { const { h: top, out } = foot; one = one.swell((y) => out * Math.min(1, Math.max(0, (top - y) / 0.05 + 0.5)), out, 0.8); }
    if (parapet) {
      const [high, thick] = parapet, inner = prism(rect(w - thick * 2, d - thick * 2, 0, 0, Math.max(0.05, r - thick * 0.4)), 0, 2).at(0, h - high, 0, 0, -Math.PI / 2);
      one = carve(0.07, one, inner, ...(dips ? [capsule([-w * 0.2, h + 0.42, d], [w * 0.05, h + 0.4, d], 0.5).at(0, 0, 0)] : []));
    }
    add.push(one.at(at[0], at[1], at[2], yaw));
    // On the upright corners and along the top, a wedge of the wall has come off.
    for (let k = 0; k < chips; k++) {
      const x = (next() < 0.5 ? -1 : 1) * (w / 2 - r * 0.1), z = (next() < 0.7 ? 1 : -1) * (d / 2 - r * 0.1), size = 0.16 + 0.22 * next(), top = k % 3 === 2, flat: P3 = top ? [(next() - 0.5) * w * 0.9, h + size * 0.22, d / 2 + size * 0.2] : [x + Math.sign(x) * size * 0.32, h * (0.12 + 0.8 * next()), z + Math.sign(z) * size * 0.32];
      gone.push(box(size, size * (0.8 + next()), size, size * 0.12).at(0, -size * 0.5, 0).at(...flat, 0.785 + (next() - 0.5) * 0.7, (next() - 0.5) * 0.9, (next() - 0.5) * 0.9).at(at[0], at[1], at[2], yaw));
    }
  }
  for (const hole of holes) {
    const { at, yaw = 0 } = hole, frame = moulding(hole, 0.02 - at[1]);
    if (frame) { add.push(frame.at(...at, yaw)); trims.push(frame.at(...at, yaw)); }
    tools.push(cutter(hole).at(...at, yaw));
  }
  let shape = fuse(0.09, ...add, ...more);
  shape = carve(soft, shape, ...tools);
  if (gone.length) shape = carve(0.018, shape, fuse(0, ...gone));
  if (hand) shape = shape.wobble(hand, 2.1, seed).uneven(hand * 0.36, 0.7, seed + 3, 2);
  const fallen = scars.length ? fuse(0, ...scars.map(({ at, size, tall }, k) => patch(at, size, tall, seed + k))) : null;
  if (fallen) shape = peel(shape, fallen, 0.04);
  const bare = fallen || gone.length ? fuse(0, ...(fallen ? [fallen] : []), ...gone.map((one) => one.grow(0.02))) : null;
  return { shape, scars: bare, tools: tools.length ? fuse(0, ...tools) : null, trims: trims.length ? fuse(0, ...trims) : null };
}
export function adobe(b: Builder, plan: Adobe): void {
  const seed = seedOf(b), { shape, scars, tools, trims } = adobeShape(plan, seed), { look, foot, reveal, trim, bare = { color: P.brick, kind: 'brick' }, cell = 0.08 } = plan, zones: Clay['zones'] = [];
  if (reveal && tools) zones.push({ in: tools.grow(0.012), look: reveal });
  if (trims && trim) zones.push({ in: trims.grow(0.012), look: trim });
  if (scars) zones.push({ in: scars, look: bare });
  if (foot) zones.push({ in: painted(foot.h, seed), look: foot.look });
  b.clay(shape, look, { cell, error: cell * 0.09, zones, among: ground(), floor: -0.12 });
}
/** A wall alone, along x, its front at z = 0, with holes through it. */
export function wall(b: Builder, w: number, h: number, thick: number, look: Look, holes: (Hole & { x?: number; y?: number })[] = [], more: Partial<Adobe> = {}): void {
  adobe(b, { bodies: [{ w, h, d: thick, at: [0, 0, -thick / 2], round: Math.min(0.14, thick * 0.3), batter: 0.05 }], look, holes: holes.map(({ x = 0, y = 0, ...hole }) => ({ ...hole, at: [x, y, 0] })), ...more });
}
/** Swells down to its foot, its back at z = 0: what holds a wall that leans. */
export function buttress(w: number, h: number, deep: number): Shape {
  return meet(0.12, prism(outline([[-0.6, -0.6], [deep * 1.12, -0.6], [deep, 0], [deep * 0.6, h * 0.24], [deep * 0.4, h * 0.55], [deep * 0.22, h * 0.86], [deep * 0.02, h], [-0.6, h]]), -w * 0.75, w * 0.75, 0.06).at(0, 0, 0, -Math.PI / 2), box(w, h * 2.2, deep * 4, 0.1).taper(0.1).at(0, -0.6, 0));
}
/** A beam that comes out of the wall, along +z from z = 0, about the origin. */
export function viga(b: Builder, out = 0.42, r = 0.085, look: Look = { color: 0x5b3a26, kind: 'wood' }): void {
  const own = cylinder(r, out + 0.12, 0.02).uneven(0.008, 0.16, seedOf(b), 2);
  b.at([0, b.between(-0.02, 0.02), -0.12], b.between(-0.04, 0.04), () => b.clay(worn(b, own, { bites: 2, deep: 0.03, uneven: 0 }), { ...look, color: tinted(b, look.color) }, { cell: 0.032, error: 0.004, care: CARE, bump: 0.05 }), Math.PI / 2 + b.between(-0.03, 0.03), 0);
}
export function vigas(b: Builder, w: number, count: number, out = 0.42, r = 0.085, look?: Look): void { for (let k = 0; k < count; k++) b.at([((k + 0.5) / count - 0.5) * w, 0, 0], 0, () => viga(b, out * b.between(0.85, 1.12), r * b.between(0.92, 1.1), look)); }

// --- Openwork -----------------------------------------------------------------------------------------------------

/** The holes of a claustra: a fan of leaves over its foot, drops in the corners. Centred on x, standing on y = 0. */
export function fanOf(w: number, h: number): Flat {
  const list: Flat[] = [], r = Math.min(w / 2, h), foot = h * 0.05, k = r / 1.1;
  // The middle leaf, then pairs that lean more and more.
  for (const [a, from, to, wide] of [[0, 0.3, 0.9, 0.2], [0.5, 0.36, 0.95, 0.19], [1.0, 0.38, 0.97, 0.18], [1.42, 0.36, 0.95, 0.14]]) for (const s of a ? [-1, 1] : [1]) {
    const u = Math.sin(a) * s, v = Math.cos(a), far = Math.min(to * k * 1.05, (w / 2 - 0.02) / Math.max(1e-3, Math.abs(u)));
    list.push(drop([u * from * k, foot + v * from * k], 0.028 * k, [u * (far - wide * 0.45 * k), foot + v * (far - wide * 0.45 * k)], wide * 0.5 * k));
  }
  return both(...list);
}
/** A plate pierced with fans or with leaves, in a wall: about 2.2 m x 1.5 m each. Stands on y = 0, front at z = 0. */
export function claustra(w: number, h: number, thick = 0.2): { plate: Shape; holes: Flat } {
  const r = Math.min(w / 2, h) * 0.98, foot = h * 0.05, holes: Flat[] = [], limit = (u: number, v: number) => Math.min((w / 2 - 0.05) / Math.max(1e-3, Math.abs(u)), (h - 0.05 - foot) / Math.max(1e-3, v));
  // A drop along a ray, its round end outside, `wide` across there. It never leaves the plate.
  const ray = (a: number, from: number, to: number, wide: number) => { for (const s of a ? [-1, 1] : [1]) { const u = Math.sin(a) * s, v = Math.cos(a), k = wide * r * 0.5, far = Math.min(to * r, limit(u, v)) - k; if (far > from * r + k * 0.5) holes.push(drop([u * from * r, foot + v * from * r], k * 0.22, [u * far, foot + v * far], k)); } };
  ray(0, 0.2, 0.72, 0.17); ray(0.36, 0.24, 0.74, 0.18); ray(0.74, 0.28, 0.8, 0.19); ray(1.12, 0.3, 0.86, 0.19); ray(1.43, 0.34, 0.9, 0.14);
  for (const [a, from, wide] of [[0.19, 0.78, 0.17], [0.56, 0.82, 0.2], [0.94, 0.92, 0.22], [1.29, 0.98, 0.2]] as const) ray(a, from, 2, wide);
  const inside = rect(w - 0.06, h - 0.06, 0, h / 2, 0.12), all = both(...holes), flat: Flat = { box: all.box, d: (x, y) => Math.max(all.d(x, y), inside.d(x, y)) };
  return { plate: carve(0.016, prism(rect(w + 0.24, h + 0.24, 0, h / 2, 0.05), -thick, 0, 0.02), prism(flat, -thick - 0.1, 0.1, 0, 0.16, -thick * 0.5)), holes: flat };
}
/** A wall pierced with a claustra, framed by a round recess. Along x, front at z = 0. `at`: foot of the plate. */
export function piercedWall(b: Builder, w: number, h: number, thick: number, look: Look, plate: { w: number; h: number; y: number; x?: number }, more: Partial<Adobe> = {}): void {
  const { w: pw, h: ph, y, x = 0 } = plate, { plate: fan } = claustra(pw, ph, Math.min(0.22, thick * 0.5)), seed = seedOf(b);
  const opening: Hole & { at: P3 } = { flat: rect(pw, ph, 0, ph / 2, 0.2), flare: 0.18, at: [x, y, 0] }, { shape, tools } = adobeShape({ look, bodies: [{ w, h, d: thick, at: [0, 0, -thick / 2], round: Math.min(0.14, thick * 0.3), batter: 0.04 }], holes: [opening], ...more }, seed);
  const inside = fan.at(x, y, -0.12), zones: Clay['zones'] = [{ in: fuse(0, prism(rect(pw - 0.02, ph - 0.02, x, y + ph / 2, 0.2), -thick - 0.2, -0.16)), look: more.reveal ?? { color: P.brick, kind: 'plaster' } }];
  if (more.foot) zones.push({ in: painted(more.foot.h, seed), look: more.foot.look });
  void tools;
  b.clay(fuse(0.02, shape, inside.uneven(0.006, 0.3, seed)), look, { cell: 0.045, error: 0.005, zones, among: ground(), floor: -0.1 });
}

// --- Stairs, bridges ----------------------------------------------------------------------------------------------

/** Steps going up toward -z, from z = 0, `wide` along x; on the side `wall`, a parapet whose top follows them in one curve, its end rolled. */
export function stairs(b: Builder, count: number, wide: number, { rise = 0.18, go = 0.31, wall: side = 1, high = 0.62, thick = 0.26, tread = { color: P.brick, kind: 'terracotta' } as Look, look = { color: P.cream } as Look, foot }: { rise?: number; go?: number; wall?: -1 | 0 | 1 | 2; high?: number; thick?: number; tread?: Look; look?: Look; foot?: Adobe['foot'] } = {}): void {
  const long = count * go, top = count * rise;
  for (let k = 0; k < count; k++) b.at([0, k * rise, -(k + 0.5) * go], b.between(-0.006, 0.006), () => {
    // Two or three slabs to a step, their noses worn in the middle by the feet.
    const cut = b.between(0.36, 0.64), parts: [number, number][] = wide > 1.9 ? [[-wide / 2, -wide / 2 + wide * cut], [-wide / 2 + wide * cut, wide / 2]] : [[-wide / 2, wide / 2]];
    for (const [x0, x1] of parts) b.clay(carve(0.03, worn(b, box(x1 - x0 - 0.01, rise + 0.12, go + 0.07, 0.035).at((x0 + x1) / 2, -0.12, 0.01), { bites: 3, deep: 0.03 }), ellipsoid(wide * 0.36, 0.028, go * 1.1).at(0, rise, go * 0.2)), { ...tread, color: tinted(b, tread.color, 0.05) }, { cell: 0.05, error: 0.005, care: CARE, bump: 0.05 });
  });
  // What carries them.
  b.clay(prism(outline([[0, -0.4], [long, -0.4], [long, top - 0.05], [long - go, top - rise - 0.03], [go * 0.6, -0.04]]), -wide / 2 + 0.03, wide / 2 - 0.03, 0.02).at(0, 0, 0, Math.PI / 2), look, { cell: 0.1, error: 0.01, among: ground(), floor: -0.1 });
  for (const s of side === 2 ? [-1, 1] : side ? [side] : []) {
    const slope = rise / go, crest: P2[] = [[-0.5, -0.5], [-0.5, high * 0.62]], seed = seedOf(b), steps = 18;
    // Low at the foot, then along the steps, flat on top: two soft turns.
    for (let k = 1; k <= steps; k++) { const z = -0.5 + (k / steps) * (long + 0.5), t = Math.max(0, Math.min(1, (z + 0.35) / 0.9)), up = Math.max(0, Math.min(z, long - 0.5)) * slope; crest.push([z, high * (0.62 + 0.38 * t * t * (3 - 2 * t)) + up + 0.04 * Math.sin((z / 1.15) * 6.28)]); }
    crest.push([long, -0.5]);
    const flat = outline(crest), roll = round(high * 0.42, -0.42, high * 0.44), side = both(flat, roll), shape = prism(side, -thick / 2, thick / 2, 0.075).wobble(0.02, 1.1, seed).uneven(0.008, 0.4, seed, 2);
    b.at([s * (wide / 2 + thick / 2 - 0.02), 0, 0], Math.PI / 2, () => b.clay(shape, look, { cell: 0.06, error: 0.005, among: ground(), floor: -0.1, zones: foot ? [{ in: painted(foot.h, seed), look: foot.look }] : [] }));
  }
}
/** A solid parapet along a path, pierced with small arches between its piers, under a round coping. */
export function parapet(b: Builder, path: Path, { h = 0.92, thick = 0.4, bay = 0.95, look = STONE, ends = true, cap = look }: { h?: number; thick?: number; bay?: number; look?: Look; ends?: boolean; cap?: Look } = {}): void {
  const seed = seedOf(b), count = Math.max(1, Math.round(path.long / bay)), step = path.long / count, under = h - 0.24, hole = archway(step * 0.52, under * 0.72, 0, 0.13), around = ground();
  for (let k = 0; k < count; k++) {
    // From one pier to the next: its joints are in the middle of the piers.
    const s = (k + 0.5) * step, one = carve(0.035, box(step - 0.01, under + 0.35, thick, 0.022).at(0, -0.35, 0), prism(hole, -thick, thick, 0, 0.22, 0.02), prism(hole, -thick, thick, 0, 0.22, 0.02).at(0, 0, 0, Math.PI)).at(s, 0, 0);
    b.clay(worn(b, one, { bites: 0, uneven: 0.011, nicks: 1 }).wobble(0.014, 0.8, seed).bend(path), { ...look, color: tinted(b, look.color, 0.05) }, { cell: 0.05, error: 0.007, care: CARE, among: around, bump: 0.08, floor: -0.3 });
  }
  // The coping has its own joints: longer stones, their backs round, sagging a little.
  const stones = Math.max(1, Math.round(path.long / 1.05)), run = path.long / stones;
  for (let k = 0; k < stones; k++) {
    const half = thick / 2 + 0.06, back = (half * half + 0.003) / 0.11, own = meet(0.03, box(run - 0.014, 0.21, half * 2, 0.026), prism(round(back, 0, 0.215 - back), -run, run).at(0, 0, 0, Math.PI / 2));
    b.clay(worn(b, own, { bites: 7, deep: 0.055, uneven: 0.01, nicks: 4 }).at((k + 0.5) * run, under - 0.005 + b.between(-0.006, 0.006), 0).bend(path), { ...cap, color: tinted(b, cap.color, 0.06) }, { cell: 0.05, error: 0.005, care: CARE, bump: 0.08 });
  }
  if (ends) for (const s of [0, path.long]) { const { at, yaw } = path.spot(s); b.at([at[0], at[1] - 0.3, at[2]], yaw, () => { stone(b, 0.62, h + 0.3, thick + 0.2, { ...look, color: tinted(b, look.color, 0.04) }, { round: 0.07, bites: 6, deep: 0.07 }); b.at([0, h + 0.29, 0], 0, () => stone(b, 0.74, 0.17, thick + 0.32, { ...cap, color: tinted(b, cap.color, 0.04) }, { round: 0.065, bites: 5 })); }); }
}
/** Where a stone bridge goes: along x from one bank to the other, its back rising to `rise`. `turn`: rad, the bend seen from above. */
export function bridgePath(long: number, rise: number, off = 0, turn = 0): Path {
  const r = turn ? long / turn : 0;
  return new Path(Array.from({ length: 49 }, (_, k) => { const t = k / 48, s = (t - 0.5) * long, a = turn * (t - 0.5), y = rise * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 1.25; return turn ? [Math.sin(a) * (r + off), y, r - Math.cos(a) * (r + off)] as P3 : [s, y, -off] as P3; }));
}
/** A bridge of stone over one arch, along x. Its road is `wide`, paved with large slabs. */
export function bridge(b: Builder, long: number, wide: number, { rise = 0.75, span = long * 0.42, deep = 1.4, turn = 0, look = STONE, slab = { color: 0xb98f74, kind: 'stone' } as Look }: { rise?: number; span?: number; deep?: number; turn?: number; look?: Look; slab?: Look } = {}): void {
  const middle = bridgePath(long, rise, 0, turn), half = wide / 2 + 0.2, seed = seedOf(b);
  for (const s of [-1, 1]) parapet(b, bridgePath(long, rise, s * half, turn), { look });
  const vault = archway(span, deep + rise - 0.42, middle.long / 2, -deep, Math.min(span / 2, deep + rise - 0.6));
  b.clay(carve(0.04, box(long, deep + 0.4, wide + 0.75, 0.05).at(middle.long / 2, -deep - 0.5, 0), prism({ box: vault.box, d: (x, y) => vault.d(x, y + rise * Math.sin(Math.PI * Math.min(1, Math.max(0, x / middle.long))) ** 1.25) }, -wide, wide)).wobble(0.02, 1.2, seed).bend(middle), look, { cell: 0.09, error: 0.008 });
  // The road: rows of slabs across it.
  for (let s = 0.02, row = 0; s < middle.long - 0.2; row++) {
    const w = Math.min(b.between(0.42, 0.62), middle.long - s), parts = wide > 2.4 ? 3 : 2;
    let z = -wide / 2 + 0.01;
    const shares = Array.from({ length: parts }, () => b.between(0.7, 1.3)), sum = shares.reduce((a, c) => a + c, 0);
    for (const share of shares) {
      const d = ((wide - 0.02) * share) / sum, { at, yaw } = middle.spot(s + w / 2), { at: next } = middle.spot(s + w), { at: last } = middle.spot(s), pitch = Math.atan2(next[1] - last[1], w), zz = z + d / 2;
      b.at([at[0] + Math.sin(yaw) * zz, at[1] - 0.12 + b.between(-0.008, 0.008), at[2] + Math.cos(yaw) * zz], yaw, () => stone(b, w - 0.018, 0.14, d - 0.018, { ...slab, color: tinted(b, slab.color, 0.09) }, { round: 0.022, bites: 6, deep: 0.05, cell: 0.05, uneven: 0.007 }, { error: 0.006 }), 0, pitch);
      z += d;
    }
    s += w;
  }
}
/** Stones along the edge of a road or of a canal, on a path, their tops at `h`. */
export function kerb(b: Builder, path: Path, { wide = 0.32, h = 0.16, each = 0.72, look = STONE }: { wide?: number; h?: number; each?: number; look?: Look } = {}): void {
  const count = Math.max(1, Math.round(path.long / each)), step = path.long / count;
  for (let k = 0; k < count; k++) b.clay(worn(b, box(step - 0.012, h + 0.2, wide + b.between(-0.02, 0.03), 0.04).at((k + 0.5) * step, -0.2 + b.between(-0.01, 0.01), b.between(-0.012, 0.012)), { bites: 5, deep: 0.05 }).bend(path), { ...look, color: tinted(b, look.color, 0.08) }, { cell: 0.055, error: 0.005, care: CARE, floor: -0.12, among: ground(), bump: 0.05 });
}
/** Flat stones of every shape, close together: a yard. Within a rectangle about the origin, where `inside` says so. */
export function flags(b: Builder, w: number, d: number, { size = 0.75, look = { color: 0xb88b74, kind: 'stone' } as Look, inside }: { size?: number; look?: Look; inside?: (x: number, z: number) => boolean } = {}): void {
  const nx = Math.ceil(w / size) + 2, nz = Math.ceil(d / size) + 2, seeds: P2[] = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) seeds.push([(i - nx / 2 + 0.5 + (j % 2 ? 0.25 : -0.25) + b.between(-0.42, 0.42)) * size, (j - nz / 2 + 0.5 + b.between(-0.42, 0.42)) * size]);
  seeds.forEach(([x, z], k) => {
    if (Math.abs(x) > w / 2 || Math.abs(z) > d / 2 || (inside && !inside(x, z))) return;
    let ring: P2[] = [[x - size * 1.4, z - size * 1.4], [x + size * 1.4, z - size * 1.4], [x + size * 1.4, z + size * 1.4], [x - size * 1.4, z + size * 1.4]];
    const i = k % nx, j = Math.floor(k / nx);
    for (let v = Math.max(0, j - 2); v <= Math.min(nz - 1, j + 2); v++) for (let u = Math.max(0, i - 2); u <= Math.min(nx - 1, i + 2); u++) {
      if (u === i && v === j) continue;
      // Only what is nearer to this seed than to that one, less half a joint.
      const [p, q] = seeds[v * nx + u], far = Math.hypot(p - x, q - z), a = (p - x) / far, c = (q - z) / far, edge = a * x + c * z + far / 2 - 0.011, side = ring.map(([m, n]) => a * m + c * n - edge), next: P2[] = [];
      ring.forEach(([m, n], e) => { const f = (e + 1) % ring.length; if (side[e] <= 0) next.push([m, n]); if (side[e] * side[f] < 0) { const t = side[e] / (side[e] - side[f]); next.push([m + (ring[f][0] - m) * t, n + (ring[f][1] - n) * t]); } });
      ring = next;
    }
    // Two corners too close make one.
    ring = ring.filter(([m, n], e) => { const [p, q] = ring[(e + 1) % ring.length]; return Math.hypot(p - m, q - n) > 0.07; });
    if (ring.length < 3) return;
    b.at([x, b.between(-0.008, 0.008) - 0.05, z], 0, () => b.slab(ring.map(([m, n]) => [m - x, -(n - z)] as P2), 0.06, { ...look, color: tinted(b, look.color, 0.11), soft: true, bevel: 0.022, front: true, ghost: true }), -Math.PI / 2 + b.between(-0.008, 0.008), 0);
  });
}

/** Smooth through these points. */
const soft = (points: P2[]): P2[] => new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(points.length * 3).map(({ x, y }) => [x, y]);
// --- Round things -------------------------------------------------------------------------------------------------

/** A basin with its rim of stones, a cup on a baluster. Returns the heights of its two waters. */
export function fountain(b: Builder, r = 1.5, look: Look = STONE, paint: Look = { color: P.brick, kind: 'terracotta' }): { low: number; high: number } {
  const seed = seedOf(b), wallOf = lathe(both(rect(0.24, 0.62, r - 0.12, 0.29, 0.05), rect(0.36, 0.42, r - 0.12, 0.01, 0.035))), count = Math.max(10, Math.round((r * 6.28) / 0.55)), ring = new Path(Array.from({ length: 97 }, (_, k) => { const a = (k / 96) * Math.PI * 2; return [Math.cos(a) * (r - 0.12), 0, Math.sin(a) * (r - 0.12)] as P3; }));
  b.clay(fuse(0.03, wallOf, cylinder(r - 0.1, 0.12)).wobble(0.012, 0.9, seed).uneven(0.006, 0.3, seed, 2), look, { cell: 0.055, error: 0.005, care: CARE, among: ground(), floor: -0.02, zones: [{ in: rule((x, y, z) => Math.max(y - 0.24, r + 0.025 - Math.hypot(x, z) - 0.02 * noise(x * 4, y * 4, z * 4)), everywhere, 1.2), look: paint }] });
  for (let k = 0; k < count; k++) b.clay(worn(b, box(ring.long / count - 0.012, 0.13, 0.4, 0.045).at((k + 0.5) * (ring.long / count), 0.58, 0), { bites: 4, deep: 0.035 }).bend(ring), { ...look, color: tinted(b, look.color) }, { cell: 0.045, error: 0.005, care: CARE, bump: 0.05 });
  const foot = lathe(outline([[-0.1, 0], ...soft([[r * 0.23, 0], [r * 0.25, 0.14], [r * 0.23, 0.29], [r * 0.15, 0.4], [r * 0.095, 0.66], [r * 0.14, 0.92], [r * 0.095, 1.06], [r * 0.14, 1.16]]), [-0.1, 1.16]])), cup = lathe(outline([[-0.1, 1.12], ...soft([[r * 0.14, 1.12], [r * 0.34, 1.2], [r * 0.47, 1.32], [r * 0.52, 1.45], [r * 0.49, 1.5], [r * 0.44, 1.47], [r * 0.36, 1.36], [r * 0.2, 1.29]]), [-0.1, 1.28]]));
  b.clay(fuse(0.035, foot, cup, ellipsoid(r * 0.09, 0.2, r * 0.09).at(0, 1.5, 0)).grow(0.012).uneven(0.006, 0.25, seed + 1), look, { cell: 0.035, error: 0.004, bump: 0.06 });
  return { low: 0.46, high: 1.42 };
}
/** A flue of clay with its hat, standing on y = 0. */
export function chimney(b: Builder, h = 1.5, w = 0.7, look: Look = { color: P.cream }, hat: Look = { color: P.brick, kind: 'terracotta' }): void {
  const seed = seedOf(b), holes = [0, Math.PI / 2].map((yaw) => fuse(0, ...[-1, 1].map((s) => prism(archway(w * 0.2, w * 0.34, s * w * 0.17, h - w * 0.52), -w, w))).at(0, 0, 0, yaw));
  b.clay(carve(0.02, box(w, h + 0.3, w, 0.09).at(0, -0.3, 0).taper(0.12), ...holes).wobble(0.02, 0.8, seed).uneven(0.008, 0.35, seed), look, { cell: 0.045, error: 0.005, care: CARE, bump: 0.08 });
  b.at([0, h - 0.02, 0], b.between(-0.03, 0.03), () => stone(b, w * 1.02, 0.12, w * 1.02, hat, { round: 0.045, bites: 5 }));
  b.at([0, h + 0.095, 0], b.between(-0.05, 0.05), () => stone(b, w * 0.72, 0.1, w * 0.72, hat, { round: 0.04, bites: 4 }));
}
/** A round chimney pot, wider at its foot. */
export function flue(b: Builder, h = 1.3, r = 0.42, look: Look = { color: P.brick, kind: 'terracotta' }): void {
  const seed = seedOf(b);
  b.clay(carve(0.02, fuse(0.02, lathe(outline([[0, -0.2], [r * 1.12, -0.2], [r * 0.86, h * 0.8], [0, h * 0.8]])), lathe(rect(r * 2.04, h * 0.2, 0, h * 0.89, 0.04))), cylinder(r * 0.62, 1).at(0, h - 0.35, 0)).wobble(0.018, 0.7, seed).uneven(0.008, 0.3, seed, 2), look, { cell: 0.05, error: 0.005, care: CARE, bump: 0.08 });
}
/** The dome of an oven and its mouth, looking along +z. To fuse with a wall, or alone. */
export function oven(r = 0.9): Shape {
  return carve(0.05, fuse(0.12, ellipsoid(r, r * 0.92, r).at(0, 0.1, 0), box(r * 1.15, r * 0.86, r * 0.5, 0.08).at(0, 0, r * 0.82)), prism(archway(r * 0.68, r * 0.56, 0, r * 0.08), 0, r * 3, 0, 0.2, r * 0.9), ellipsoid(r * 0.72, r * 0.66, r * 0.72).at(0, r * 0.08, 0), box(r * 3, 2, r * 3).at(0, -2, 0));
}

// --- Rock ---------------------------------------------------------------------------------------------------------

/** Sandstone as it stands: tall buttresses parted by fissures, all cut by the same beds, thick ones that bulge and thin ones that the wind has eaten. Along x, `w` long, about `h` high, its face about z = 0, the rock behind it. `lean`: m, how far each height stands out. */
export function cliffShape(b: Builder, w: number, h: number, { deep = 3, bed = 3, column = 7, rough = 1.1, lean = () => 0 }: { deep?: number; bed?: number; column?: number; rough?: number; lean?: (t: number, x: number) => number } = {}): { shape: Shape; beds: number[]; /** z of what stands farthest back. */ back: number } {
  const blocks: Shape[] = [], beds: number[] = [-0.8];
  for (let y = -0.8, k = 0; y < h * 1.2; k++) beds.push((y += bed * (k % 3 === 1 ? b.between(0.13, 0.22) : b.between(0.55, 1.5))));
  let back = 0, top = h, before = 0;
  for (let x = -w / 2 - column * 0.3; x < w / 2;) {
    // Wide ones that come forward, narrow ones between them, farther back. Their tops go up and down together.
    const wide = column * (before > 0 ? b.between(0.3, 0.7) : b.between(0.8, 1.5)), out = before > 0 ? -b.between(0.3, 1) * rough : b.between(0.1, 1) * rough, yaw = b.between(-0.13, 0.13), middle = x + wide / 2;
    before = out;
    top += (h * b.between(0.84, 1.1) - top) * 0.65;
    for (let k = 0; k + 1 < beds.length && beds[k] + (beds[k + 1] - beds[k]) * 0.4 < top; k++) {
      const y = beds[k], tall = beds[k + 1] - y, thin = k % 3 === 1, r = Math.min(tall * 0.3, 0.42), parts = !thin && wide > column * 0.8 && b.random() < 0.3 ? b.between(0.3, 0.7) : 1;
      // Most beds follow the one below: a joint is a line there. A few have slid, or have lost their front.
      const slid = thin ? -b.between(0.18, 0.5) : b.random() < 0.3 ? b.between(-0.7, 0.35) : b.between(-0.08, 0.08);
      for (const [from, to] of parts < 1 ? [[0, parts], [parts, 1]] : [[0, 1]]) {
        const own = wide * (to - from), one = box(own + 0.5, tall + 0.24, deep * 2, r), step = lean(Math.max(0, y) / h, middle) + out + slid + (from ? b.between(-0.3, 0.1) : 0);
        back = Math.min(back, step);
        blocks.push(meet(0.05, one, chiselled(b, one.bounds, thin ? 2 : 6, Math.min(0.9, tall * 0.38))).at(x + wide * ((from + to) / 2), y - 0.12, step - deep, yaw + b.between(-0.03, 0.03), b.between(-0.03, 0.03), b.between(-0.012, 0.012)));
      }
    }
    x += wide;
  }
  // Behind the joints, more rock: one never sees through.
  blocks.push(box(w * 0.97, h * 0.8 + 0.8, deep * 2, 0.3).at(0, -0.8, back - 0.6 - deep));
  const seed = seedOf(b);
  return { shape: fuse(0.12, ...blocks).wobble(0.2, 3.1, seed).uneven(0.09, 1.7, seed + 2, 3, 3.2), beds, back };
}
/** The tints of the beds, one over the other. */
export function strata(beds: number[], tints: number[], look: Look = { color: 0, kind: 'rock', wear: -0.05 }): Tone {
  const looks = beds.map((_, k) => ({ ...look, color: tints[(k * 7 + (k % 3)) % tints.length] }));
  return (x, y) => { const at = y + 0.12 * noise(x * 0.5, y, 3.3); let k = 0; while (k + 1 < beds.length && beds[k + 1] < at) k++; return looks[k]; };
}
const RED = [0xbd7354, 0xca8562, 0xb06650, 0xd29a78, 0xc07a5e];
export function cliff(b: Builder, w: number, h: number, options: Parameters<typeof cliffShape>[3] & { tints?: number[]; cell?: number } = {}): void {
  const { shape, beds, back } = cliffShape(b, w, h, options);
  // Closed behind too, by a flat cut: the sun would come through.
  const shut = back - 1.6, own = meet(0, shape, box(LARGE * 8, LARGE * 8, LARGE).at(0, -LARGE * 4, shut + LARGE / 2));
  b.clay(own, strata(beds, options.tints ?? RED), { cell: options.cell ?? Math.min(0.24, 0.1 + h * 0.007), error: 0.02, care: 0.6, among: ground(), floor: -0.2, bump: 0.15, within: [-LARGE * 4, -1, shut - 0.5, LARGE * 4, LARGE * 4, LARGE] });
}
/** One large rock, its foot in the ground: flat facets, soft ridges. */
export function boulder(b: Builder, r = 1, look: Look = { color: 0xb8674a, kind: 'rock' }): void {
  const own = ellipsoid(r, r * b.between(0.62, 0.85), r * b.between(0.7, 0.95)).at(0, r * 0.25, 0), seed = seedOf(b);
  b.clay(meet(0.03 * r, own, chiselled(b, own.bounds, 13, r * 0.26, true)).uneven(r * 0.035, r * 0.5, seed, 3), { ...look, color: tinted(b, look.color, 0.08) }, { cell: Math.max(0.05, r / 13), error: Math.max(0.004, r * 0.007), among: ground(), floor: -0.08, bump: r * 0.08 });
}
export { archway, leaf, rect, round, shifted, wider };
