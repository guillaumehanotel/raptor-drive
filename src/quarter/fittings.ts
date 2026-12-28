import * as THREE from 'three';
import { coping, STONE, tinted } from '../architecture/clay/masonry';
import { box, capsule, carve, cylinder, ellipsoid, fuse, lathe, outline, peel, prism, rect, torus, type Flat, type Shape } from '../architecture/clay/sdf';
import { bent, curve, rectangle, thrown, type Builder, type Look, type P2, type P3 } from '../architecture/mesh';

/**
 * What hangs, leans and stands on the houses of La Corolle, modelled one by one and set by hand. Every piece stands in its
 * own frame: a wall behind it at z = 0, the street toward +z, y up.
 */
export const HUE = {
  olive: 0xc4b37a, apricot: 0xe2a868, rose: 0xdba184, cream: 0xead2a4, chalk: 0xf2ead9, pale: 0xe8d3ab, gold: 0xd9a66b, earth: 0xb5794c,
  foot: 0xb4553c, red: 0xa83a2c, ivory: 0xefd9ae, chevron: 0xd9a441, water: 0x2f55a4, copper: 0x74bfa8, oxide: 0x7a5a40, hand: 0xf0b81e, mended: 0xe0503a,
  door: 0x3f8f83, slate: 0x56697f, green: 0x5d7f5c, wood: 0x7a4c2e, dark: 0x5a3826, grey: 0x8d7f72, iron: 0x4a3530, rust: 0x7a4428, brass: 0xc9973f,
  light: 0xffb45a, fire: 0xff7a22, glass: 0x274047, tile: 0xb8623c, moss: 0x55704e, bread: 0xc98238, crust: 0xa9602a, wheat: 0xdcae58, linen: 0xeadfc8,
  leaf: 0x7d9a3a, young: 0xa8b04a, deep: 0x4f7038, fuchsia: 0xc22f92, fuchsiaLight: 0xdd66b4, fuchsiaDeep: 0x8c1f70,
} as const;
const H = HUE, TAU = Math.PI * 2;
const WOOD: Look = { color: H.wood, kind: 'wood', wear: 0.12 }, IRON: Look = { color: H.iron, kind: 'metal', wear: 0.18 };
const v3 = (p: P3) => new THREE.Vector3(...p), p3 = ({ x, y, z }: THREE.Vector3): P3 => [x, y, z];
const small = (b: Builder, shape: Shape, look: Look, cell = 0.03) => b.clay(shape, look, { cell, error: cell * 0.12, care: 0.4, bump: 0.08 });

// --- Wood ---------------------------------------------------------------------------------------------------------

/** A squared beam from one point to another, its edges worn round. */
export function timber(b: Builder, from: P3, to: P3, w = 0.14, h = w, look: Look = WOOD): void {
  const a = v3(from), way = v3(to).sub(a), long = way.length(), flat = Math.hypot(way.x, way.z);
  b.at(p3(a.addScaledVector(way, 0.5)), Math.atan2(way.x, way.z), () => b.clay(box(w, h, long, Math.min(w, h) * 0.2).uneven(0.006, 0.3, Math.floor(b.random() * 99)), { ...look, color: tinted(b, look.color, 0.08) }, { cell: Math.max(0.03, Math.min(w, h) * 0.3), error: 0.005, care: 0.35, bump: 0.05 }), -Math.atan2(way.y, flat));
}
/** Boards side by side in an outline, each with its own tint, held by two bars and big nails. Its back at z = 0. */
export function boards(b: Builder, w: number, h: number, look: Look, { each = 0.17, arch = 0, bars = true, thick = 0.05 }: { each?: number; arch?: number; bars?: boolean; thick?: number } = {}): void {
  const count = Math.max(2, Math.round(w / each)), top = (x: number) => (arch ? h - arch + arch * Math.sqrt(Math.max(0, 1 - (x / (w / 2)) ** 2)) : h);
  for (let k = 0; k < count; k++) {
    const x0 = -w / 2 + (k * w) / count + 0.006, x1 = x0 + w / count - 0.012, low = b.between(0, 0.025), lines: P2[] = [[x0, low], [x1, low], [x1, top(x1)], [(x0 + x1) / 2, top((x0 + x1) / 2)], [x0, top(x0)]];
    b.at([0, 0, b.between(0, 0.012)], 0, () => b.slab(lines, thick, { ...look, color: tinted(b, look.color, 0.09), kind: 'wood', bevel: 0.012, soft: true, ghost: k > 0, front: true }));
  }
  if (bars) for (const y of [h * 0.17, h * 0.72]) {
    b.at([0, y, thick + 0.012], b.between(-0.01, 0.01), () => b.slab(rectangle(w * 0.93, 0.085, 0.02), 0.022, { ...IRON, bevel: 0.008, ghost: true, front: true, fine: true }));
    for (let k = 0; k < 4; k++) b.at([(k / 3 - 0.5) * w * 0.8, y, thick + 0.034], 0, () => b.lathe([[0.022, 0], [0.018, 0.012], [0, 0.018]], 7, { ...IRON, ghost: true, fine: true }), Math.PI / 2);
  }
}
/** A door in its frame, in a recess whose back is at z = 0. */
export function door(b: Builder, w = 0.8, h = 1.9, color: number = H.door, { arch = w / 2, ajar = 0, frame = H.wood as number, pane = false }: { arch?: number; ajar?: number; frame?: number; pane?: boolean } = {}): void {
  const rim: P3[] = [[-w / 2 - 0.05, 0, 0.05], [-w / 2 - 0.05, h - arch, 0.05]];
  if (arch) for (let k = 1; k < 12; k++) { const a = Math.PI - (k / 12) * Math.PI; rim.push([Math.cos(a) * (w / 2 + 0.05), h - arch + Math.sin(a) * (arch + 0.05), 0.05]); } else rim.push([w / 2 + 0.05, h, 0.05]);
  rim.push([w / 2 + 0.05, h - arch, 0.05], [w / 2 + 0.05, 0, 0.05]);
  b.tube(rim, 0.055, 6, { color: frame, kind: 'wood', wear: 0.1, ghost: true });
  b.at([-w / 2, 0, 0.02], -ajar, () => b.at([w / 2, 0, 0], 0, () => {
    boards(b, w, h, { color, kind: 'wood', wear: 0.2 }, { arch });
    if (pane) b.at([0, h * 0.66, 0.05], 0, () => { b.slab(rectangle(w * 0.46, 0.4, 0.08), 0.02, { color: H.glass, kind: 'glass', glow: 0.5, front: true, ghost: true }); b.tube([[-w * 0.23, 0, 0.02], [w * 0.23, 0, 0.02]], 0.014, 5, { ...WOOD, ghost: true, fine: true }); });
    b.at([w * 0.33, h * 0.46, 0.07], 0, () => b.lathe([[0.02, 0], [0.018, 0.03], [0.036, 0.045], [0.034, 0.07], [0, 0.08]], 9, { color: H.brass, kind: 'metal', ghost: true }), Math.PI / 2);
  }));
}
/** Two leaves folded back on the wall, each side of a window whose bottom is at y = 0. */
export function shutters(b: Builder, w: number, h: number, color: number, open: [number, number] = [0.1, 0.2]): void {
  for (const s of [-1, 1]) b.at([s * (w / 2 + 0.03), 0, 0.03], -s * open[s < 0 ? 0 : 1], () => b.at([(s * w) / 4 + s * 0.02, 0, 0], 0, () => {
    const own = w / 2, look: Look = { color: tinted(b, color, 0.05), kind: 'wood', wear: 0.25 };
    b.at([0, h / 2, 0], 0, () => b.slab(rectangle(own, h, 0.02), 0.035, { ...look, bevel: 0.01, soft: true, ghost: true }, [rectangle(own - 0.11, h - 0.13, 0.01)]));
    const rows = Math.round(h / 0.085);
    for (let k = 1; k < rows - 1; k++) b.at([0, ((k + 0.5) * h) / rows, 0.02], 0, () => b.slab(rectangle(own - 0.1, 0.085), 0.012, { ...look, bevel: 0.004, ghost: true, fine: true }), -0.6);
  }));
}
/** A window in a recess whose back is at z = 0, its bottom at y = 0: a frame, small panes, somebody's light behind. */
export function sash(b: Builder, w: number, h: number, { lit = 0.55, frame = H.wood as number, bars = [2, 2], round = 0 }: { lit?: number; frame?: number; bars?: [number, number]; round?: number } = {}): void {
  const ring = round ? Array.from({ length: 20 }, (_, k) => [Math.cos((k / 20) * TAU) * w * 0.5, h / 2 + Math.sin((k / 20) * TAU) * h * 0.5] as P2) : rectangle(w, h, 0.02, 0, h / 2), look: Look = { color: frame, kind: 'wood', wear: 0.15, ghost: true, bevel: 0.012, soft: true };
  b.slab(ring, 0.012, { color: H.glass, kind: 'glass', glow: lit, front: true, bevel: 0 });
  b.slab(ring, 0.06, look, [ring.map(([x, y]) => [x * (1 - 0.13 / w), h / 2 + (y - h / 2) * (1 - 0.13 / h)] as P2)]);
  for (let k = 1; k < bars[0]; k++) b.at([(k / bars[0] - 0.5) * w, h / 2, 0], 0, () => b.slab(rectangle(0.036, h * 0.95), 0.045, { ...look, fine: true, front: true }));
  for (let k = 1; k < bars[1]; k++) b.at([0, (k / bars[1]) * h, 0], 0, () => b.slab(rectangle(w * 0.95, 0.034), 0.042, { ...look, fine: true, front: true }));
}
/** A sill of stone or of tiles, over the wall: centred on x, its top at y = 0. */
export function sill(b: Builder, w: number, deep = 0.4, look: Look = { color: H.foot, kind: 'terracotta' }): void { b.at([0, -0.1, 0.13 - deep / 2], 0, () => coping(b, w + 0.26, deep, 0.1, look, 0.42)); }

// --- Cloth --------------------------------------------------------------------------------------------------------

/** Striped cloth over a shop: wooden arms, a sag between them, a scalloped hem. Hangs from y = 0 at the wall. */
export function awning(b: Builder, w: number, { out = 1.35, drop = 0.6, a = H.red as number, c = H.ivory as number, hem = 0.3, band = 0.34, arms = 2, tired = 0 }: { out?: number; drop?: number; a?: number; c?: number; hem?: number; band?: number; arms?: number; tired?: number } = {}): void {
  const bands = Math.max(3, Math.round(w / band)) | 1, one = w / bands, lines = Array.from({ length: bands + 1 }, (_, k) => -w / 2 + k * one + (k && k < bands ? b.between(-0.02, 0.02) : 0)), bays = Math.max(1, arms - 1), phase = b.random() * 9;
  // The whole cloth sags together, then each band has its own flap.
  const cloth = (x: number, t: number): P3 => {
    const bay = ((x / w + 0.5) * bays) % 1, low = Math.sin(Math.min(1, t) * Math.PI) * 0.07 + Math.sin(bay * Math.PI) * (0.05 + tired * 0.12) * Math.min(1, t) + 0.014 * Math.sin(x * 7 + t * 5 + phase), over = Math.max(0, t - 1);
    return [x, -drop * Math.min(1, t) - low - over, out * Math.min(1, t) + 0.05 * Math.sin(Math.min(1, over / hem) * 2.2) + 0.02 * Math.sin(x * 9 + phase) * Math.min(1, over * 6)];
  };
  for (let k = 0; k < bands; k++) {
    const x0 = lines[k], x1 = lines[k + 1], look: Look = { color: tinted(b, k % 2 ? c : a, 0.05), kind: 'cloth', wear: 0.1 + tired * 0.4, ghost: true }, long = hem * b.between(0.94, 1.06);
    b.sheet((u, v) => { const x = x1 + (x0 - x1) * u, t = v < 0.62 ? v / 0.62 : 1 + ((v - 0.62) / 0.38) * long * (0.7 + 0.3 * Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2))); return cloth(x, t); }, 5, 11, 0.016, look, { ...look, color: k % 2 ? 0xc9ab82 : 0x7e2a22 });
  }
  const beam: Look = { ...WOOD, ghost: true };
  timber(b, [-w / 2 - 0.12, 0.02, 0.06], [w / 2 + 0.12, 0.02, 0.06], 0.13, 0.13, beam);
  timber(b, [-w / 2 - 0.1, -drop - 0.09, out - 0.06], [w / 2 + 0.1, -drop - 0.09, out - 0.06], 0.075, 0.075, beam);
  for (let k = 0; k < arms; k++) { const x = -w / 2 + 0.1 + ((w - 0.2) * k) / Math.max(1, arms - 1); timber(b, [x, -drop - 0.75, 0.04], [x, -drop - 0.12, out - 0.08], 0.09, 0.11, beam); }
}
/** A long red banner with the two chevrons of the old water round, on an iron rod. */
export function banner(b: Builder, w = 0.62, long = 1.5, color: number = H.red, mark: number = H.chevron): void {
  b.tube([[0, 0.02, -0.02], [0, 0.02, w + 0.16]], 0.02, 6, { ...IRON, ghost: true });
  const phase = b.random() * 9, at = (u: number, v: number, off = 0): P3 => { const fold = 0.05 * Math.sin(v * 4 + phase) * v + 0.018 * Math.sin(u * 9 + phase); return [fold + off, -v * (long + 0.13 * Math.abs(u * 2 - 1)), 0.08 + u * w]; };
  b.sheet((u, v) => at(u, v), 6, 14, 0.014, { color, kind: 'cloth', wear: 0.15, ghost: true });
  for (const s of [1, -1]) for (const y of [0.34, 0.56]) b.sheet((u, v) => { const x = 0.12 + u * 0.76, h = y + (v - 0.5) * 0.115 + 0.1 * (1 - Math.abs(x * 2 - 1)); const p = at(x, h, s > 0 ? 0.009 : -0.022); return p; }, s > 0 ? 8 : 8, 2, 0.002, { color: mark, kind: 'cloth', ghost: true, fine: true });
}
/** Over a bar or a rail: a cloth folded in two. */
export function towel(b: Builder, w = 0.34, long = 0.5, color: number = H.linen, stripe: number = H.red): void {
  const at = (u: number, v: number): P3 => { const t = (v - 0.45) * 2.2, down = Math.max(0, Math.abs(t) - 0.14); return [(u - 0.5) * w * (1 + 0.05 * Math.sin(v * 8)), 0.02 - down * long * 0.8, Math.sign(t) * Math.min(0.09, Math.abs(t) * 0.6) + 0.015 * Math.sin(u * 11) * down * 2]; };
  b.sheet((u, v) => at(1 - u, v), 8, 14, 0.014, { color, kind: 'cloth', ghost: true }, undefined, (_, v) => (v > 0.84 && v < 0.96 ? stripe : color));
}
/** Cloth stretched between points at different heights: shade over a market. */
export function sail(b: Builder, corners: [P3, P3, P3, P3], color: number = H.ivory, sag = 0.55): void {
  const [a, c, d, e] = corners.map(v3), pull = (u: number, v: number) => 16 * u * (1 - u) * v * (1 - v), edge = (t: number) => 0.1 * Math.sin(t * Math.PI);
  b.sheet((u, v) => { const s = u + (0.5 - u) * edge(v), t = v + (0.5 - v) * edge(u), p = a.clone().lerp(c, s).lerp(e.clone().lerp(d, s), t); return [p.x, p.y - sag * pull(s, t) * 0.8, p.z]; }, 14, 14, 0.018, { color, kind: 'cloth', wear: 0.12, ghost: true });
  // Seams: the cloth is made of what there was.
  for (const t of [0.33, 0.67]) b.tube(Array.from({ length: 13 }, (_, k) => { const s = k / 12, p = a.clone().lerp(c, s).lerp(e.clone().lerp(d, s), t); return [p.x, p.y - sag * pull(s, t) * 0.8 + 0.008, p.z] as P3; }), 0.014, 4, { color: new THREE.Color(color).multiplyScalar(0.78).getHex(), kind: 'cloth', ghost: true, fine: true });
}

// --- Iron and water -----------------------------------------------------------------------------------------------

/** A great pipe of the water company: bolted flanges, a belly where it turns, rust under each joint. */
export function main(b: Builder, points: P3[], r = 0.24, { every = 2.2, mended = -1, color = H.water as number }: { every?: number; mended?: number; color?: number } = {}): void {
  b.tube(bent(points, r * 2.3), r, 18, { color, kind: 'metal', wear: 0.16 });
  let n = 0;
  for (let k = 0; k + 1 < points.length; k++) {
    const a = v3(points[k]), way = v3(points[k + 1]).sub(a), long = way.length(), rim = r * 2.5, spots = long < rim * 1.4 ? [long / 2] : [k ? rim : Math.min(0.1, rim), long - (k + 2 < points.length ? rim : Math.min(0.1, rim))];
    way.normalize();
    if (spots.length > 1) { const free = spots[1] - spots[0], more = Math.floor(free / every); for (let i = 1; i <= more; i++) spots.push(spots[0] + (free * i) / (more + 1)); }
    for (const s of spots) flange(b, p3(a.clone().addScaledVector(way, s)), way, r, n++ === mended ? { color: H.mended, kind: 'metal', wear: 0 } : { color, kind: 'metal', wear: 0.34 });
  }
}
export function flange(b: Builder, at: P3, way: THREE.Vector3, r: number, look: Look): void {
  b.at(at, Math.atan2(way.x, way.z), () => {
    for (const s of [-1, 1]) b.at([0, 0, s * r * 0.13], 0, () => b.lathe([[r, -r * 0.11], [r * 1.36, -r * 0.11], [r * 1.4, -r * 0.06], [r * 1.4, r * 0.06], [r * 1.36, r * 0.11], [r, r * 0.11]], 20, { ...look, ghost: true }), Math.PI / 2);
    for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * TAU; b.tube([[Math.cos(a) * r * 1.21, Math.sin(a) * r * 1.21, -r * 0.34], [Math.cos(a) * r * 1.21, Math.sin(a) * r * 1.21, r * 0.34]], r * 0.085, 6, { ...IRON, ghost: true, fine: true }); }
  }, -Math.asin(THREE.MathUtils.clamp(way.y, -1, 1)));
}
/** The yellow wheel one turns: its axle along z, from the pipe at z = 0. */
export function valve(b: Builder, r = 0.34, stem = 0.5, spokes = 5): void {
  const look: Look = { color: H.hand, kind: 'metal', wear: 0.05 };
  small(b, fuse(0.03, cylinder(0.13, 0.16, 0.03).at(0, 0, 0, 0, Math.PI / 2), cylinder(0.05, stem, 0.01).at(0, 0, 0, 0, Math.PI / 2)), { color: H.brass, kind: 'metal', wear: 0.15, ghost: true }, 0.025);
  b.at([0, 0, stem], b.random() * 0.2, () => {
    const parts: Shape[] = [torus(r, Math.min(0.042, r * 0.13)).at(0, 0, 0, 0, Math.PI / 2), ellipsoid(0.085, 0.085, 0.06)];
    for (let k = 0; k < spokes; k++) { const a = (k / spokes) * TAU; parts.push(capsule([0, 0, 0], [Math.cos(a) * r, Math.sin(a) * r, 0], Math.min(0.026, r * 0.08), Math.min(0.03, r * 0.09))); }
    small(b, fuse(0.03, ...parts), { ...look, ghost: true }, 0.024);
  });
}
const scroll = (from: P3, r: number, turns: number, way = 1): P3[] => Array.from({ length: 22 }, (_, k) => { const t = k / 21, a = t * turns * TAU, own = r * (1 - 0.8 * t); return [from[0], from[1] + way * (r - Math.cos(a) * own), from[2] + Math.sin(a) * own] as P3; });
/** An iron arm out of the wall, with its scrolls. `hang`: what is under its end, in a frame that looks along the street. */
export function bracket(b: Builder, out: number, hang: () => void): void {
  const iron: Look = { color: 0x5a3626, kind: 'metal', wear: 0.25, ghost: true };
  b.at([0, 0.02, 0.03], 0, () => small(b, box(0.17, 1.15, 0.07, 0.03).at(0, -0.6, 0), iron, 0.035));
  timber(b, [0, 0.4, 0], [0, 0.4, out + 0.22], 0.075, 0.085, { ...iron });
  b.tube(curve([[0, -0.4, 0.05], [0, -0.18, 0.4], [0, 0.18, out * 0.42], [0, 0.35, out * 0.66]], 16), 0.03, 7, iron);
  b.tube(scroll([0, 0.42, 0.34], 0.12, 1.25), 0.022, 6, iron);
  b.tube(scroll([0, 0.36, 0.52], 0.1, 1.2, -1), 0.02, 6, iron);
  b.at([0, 0.4, out + 0.26], 0, () => b.lathe([[0, -0.07], [0.06, -0.03], [0.07, 0.02], [0.03, 0.07], [0, 0.1]], 10, iron));
  for (const z of [out * 0.34, out * 0.96]) b.tube([[0, 0.38, z], [0, 0.2, z]], 0.016, 5, { ...iron, fine: true });
  b.at([0, 0.2, out * 0.65], 0, hang);
}
/** A plate of carved wood, its top at y = 0, read from both ends of the street. `drawing`: what is raised on it, in a square of 1. */
export function plaque(b: Builder, w: number, h: number, color: number, drawing: Flat[], paint: number = H.ivory, contour: 'arch' | 'plain' = 'arch', /** The panel painted flat inside its frame, for a sign in the shade. */ field?: number): void {
  b.at([0, -h / 2, 0], Math.PI / 2 + b.between(-0.02, 0.02), () => {
    const top = (x: number) => (contour === 'arch' ? h * 0.5 - 0.12 * h * Math.min(1, Math.max(0, Math.abs(x) / (w / 2) - 0.45) * 5) : h * 0.5), ring: P2[] = [[-w / 2, -h / 2 + 0.05], [-w / 2 + 0.05, -h / 2], [w / 2 - 0.05, -h / 2], [w / 2, -h / 2 + 0.05]];
    for (let k = 0; k <= 16; k++) { const x = w / 2 - (k / 16) * w; ring.push([x, top(x) - (k === 0 || k === 16 ? 0.05 : 0)]); }
    const plate = outline(ring), inner: Flat = { box: plate.box, d: (x, y) => plate.d(x, y) + 0.055 };
    const slab = carve(0.01, prism(plate, -0.045, 0.045, 0.018), prism(inner, 0.028, 0.2), prism(inner, -0.2, -0.028)).uneven(0.004, 0.2, 3);
    b.clay(slab, field === undefined ? { color, kind: 'wood', wear: 0.03, ghost: true } : (x, y, z) => (inner.d(x, y) < 0.004 && Math.abs(z) < 0.034 ? { color: field, kind: 'plain', wear: 0.05, ghost: true } : { color, kind: 'wood', wear: 0.03, ghost: true }), { cell: 0.026, error: 0.003, care: 0.4 });
    const size = Math.min(w * 0.74, h * 1.2);
    for (const s of [0, 1]) b.at([0, 0, 0], s * Math.PI, () => { for (const one of drawing) { const own: Flat = { box: one.box.map((v) => v * size) as Flat['box'], d: (x, y) => one.d(x / size, y / size) * size }; b.clay(prism(own, 0.02, 0.055, 0.014), { color: paint, kind: 'plain', wear: 0.1, ghost: true }, { cell: 0.02, error: 0.003, care: 0.3 }); } });
  }, 0, b.between(-0.02, 0.02));
}
/** An iron lantern under y = 0, its glass warm at night. */
export function lantern(b: Builder, drop = 0.35, size = 1, level = 1, reach = 7): void {
  const iron: Look = { color: 0x3d2f2b, kind: 'metal', wear: 0.1, ghost: true }, s = size;
  b.tube([[0, 0, 0], [0, -drop, 0]], 0.014, 5, iron);
  b.at([0, -drop, 0], 0, () => {
    b.lathe([[0.15 * s, -0.13 * s], [0.17 * s, -0.11 * s], [0.08 * s, -0.02 * s], [0.045 * s, 0.03 * s], [0, 0.05 * s]], 8, iron);
    b.lathe([[0, -0.46 * s], [0.1 * s, -0.45 * s], [0.115 * s, -0.41 * s], [0.1 * s, -0.4 * s]], 8, iron);
    b.lathe([[0.085 * s, -0.41 * s], [0.125 * s, -0.13 * s]], 8, { color: H.light, kind: 'lamp', glow: 0.8, ghost: true });
    for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.39; b.tube([[Math.cos(a) * 0.1 * s, -0.42 * s, Math.sin(a) * 0.1 * s], [Math.cos(a) * 0.145 * s, -0.12 * s, Math.sin(a) * 0.145 * s]], 0.01 * s, 4, { ...iron, fine: true }); }
    b.lamp([0, -0.34 * s, 0], reach, level);
  });
}

// --- Roofs --------------------------------------------------------------------------------------------------------

/** Round tiles over a slope, laid by hand over rafters: from y = 0 at the wall down along +z. */
export function tiles(b: Builder, w: number, run: number, drop: number, color: number = H.tile, { rafters = true, moss = 0.25 }: { rafters?: boolean; moss?: number } = {}): void {
  const long = Math.hypot(run, drop), lean = Math.atan2(drop, run), across = 0.235, step = 0.36, cols = Math.round(w / across), rows = Math.ceil(long / step), green = new THREE.Color(H.moss), own = new THREE.Color();
  b.at([0, 0, 0], 0, () => {
    b.at([0, -0.09, long / 2], 0, () => b.box(w - 0.1, 0.05, long - 0.08, { ...WOOD, color: H.dark, bevel: 0.01 }));
    for (let row = 0; row < rows; row++) for (let k = 0; k < cols; k++) {
      if (b.random() < 0.012) continue;
      const x = (k + 0.5) * (w / cols) - w / 2 + b.between(-0.012, 0.012), z = (row + 0.5) * step, tone = own.setHex(tinted(b, color, 0.14)).lerp(green, b.random() < moss ? b.between(0.15, 0.6) : 0).getHex(), r = across * 0.56;
      b.at([x, 0.004 * (k % 2) + b.between(0, 0.012), z], b.between(-0.04, 0.04), () => b.sheet((u, v) => { const a = (0.04 + u * 0.92) * Math.PI, wide = r * (0.86 + 0.16 * v); return [Math.cos(a) * wide, Math.sin(a) * wide * 0.72 - 0.05, (v - 0.5) * (step + 0.1)]; }, b.far ? 2 : 5, 1, 0.018, { color: tone, kind: 'terracotta', wear: 0.12, ghost: true }), 0.055);
    }
    // One plate stops people and wheels for all of them.
  }, lean);
  if (rafters) for (let k = 0, n = Math.max(2, Math.round(w / 0.75)); k < n; k++) { const x = ((k + 0.5) / n - 0.5) * w; timber(b, [x, -0.2, -0.05], [x, -0.2 - drop * 1.02, run * 1.02 + b.between(0.02, 0.1)], 0.1, 0.13, { ...WOOD, ghost: true }); }
}

// --- What grows ---------------------------------------------------------------------------------------------------

/** Leaves all over a soft shape: `at` gives the middle of a clump, its size, and how it hangs. */
export function foliage(b: Builder, clumps: { at: P3; r: number }[], { low = H.deep as number, high = H.leaf as number, leaf = 0.16, thick = 1, flower = 0, tints = [H.fuchsia, H.fuchsiaLight, H.fuchsiaDeep] as readonly number[] }: { low?: number; high?: number; leaf?: number; thick?: number; flower?: number; tints?: readonly number[] } = {}): void {
  const a = new THREE.Color(low), c = new THREE.Color(high), young = new THREE.Color(H.young), tone = new THREE.Color();
  for (const { at, r } of clumps) {
    const count = Math.round((b.far ? 9 : 46) * thick * (r / 0.4) ** 2);
    for (let k = 0; k < count; k++) {
      const y = 1 - (2 * (k + 0.5)) / count, turn = k * 2.399 + b.random(), flat = Math.sqrt(1 - y * y), deep = r * b.between(0.62, 1.06), from: P3 = [at[0] + Math.sin(turn) * flat * deep, at[1] + y * deep * 0.85, at[2] + Math.cos(turn) * flat * deep], up = y * 0.5 + 0.5;
      const size = leaf * b.between(0.7, 1.25) * (b.far ? 2.1 : 1), bloom = b.random() < flower * (0.5 + 0.8 * up);
      if (bloom) { const hue = b.pick(tints); for (let n = 0; n < 3; n++) b.blade(from, turn + n * 2.1, b.between(0.1, 1), size * 0.72, size * 0.7, 0.3, hue, new THREE.Color(hue).lerp(new THREE.Color(0xffc0d0), 0.25).getHex(), 2); continue; }
      tone.copy(a).lerp(c, up * 0.8 + b.random() * 0.2); if (b.random() < 0.18) tone.lerp(young, 0.7);
      const hue = tone.getHex();
      b.blade(from, turn + b.between(-0.5, 0.5), b.between(-0.3, 0.7) + y * 0.4, size, size * 0.62, b.between(0.4, 1.1), hue, tone.multiplyScalar(1.12).getHex(), 2);
    }
  }
}
/** A climber along a line, thicker where it has light, hanging in tresses. */
export function climber(b: Builder, line: P3[], { r = 0.3, hang = 0.8, flower = 0.4, thick = 1, stem = true }: { r?: number; hang?: number; flower?: number; thick?: number; stem?: boolean } = {}): void {
  const path = curve(line, Math.max(4, line.length * 5)), long = path.reduce((sum, p, k) => (k ? sum + v3(p).distanceTo(v3(path[k - 1])) : 0), 0);
  if (stem) for (const s of [-0.03, 0.04]) b.tube(path.map(([x, y, z], k) => [x + s + 0.03 * Math.sin(k * 0.9 + s * 60), y, z - 0.02] as P3), (t) => 0.034 * (1 - 0.6 * t), 6, { color: 0x6d5138, kind: 'wood', ghost: true });
  const count = Math.max(2, Math.round(long / (r * 0.95))), clumps: { at: P3; r: number }[] = [];
  for (let k = 0; k <= count; k++) { const p = path[Math.round((k / count) * (path.length - 1))], own = r * b.between(0.65, 1.2) * (0.6 + 0.5 * (k / count)); clumps.push({ at: [p[0] + b.between(-0.1, 0.1), p[1] + b.between(-0.05, 0.12), p[2] + own * 0.45], r: own }); }
  foliage(b, clumps, { flower, thick });
  if (hang) for (let k = 0; k < count * 1.4; k++) {
    const [x, y, z] = path[Math.floor(b.between(0.25, 1) * (path.length - 1))], end = hang * b.between(0.3, 1), lean = b.between(-0.2, 0.2), rose = b.random() < flower * 1.3;
    for (let d = 0; d < end; d += b.far ? 0.3 : 0.1) { const t = d / end, from: P3 = [x + lean * d + 0.04 * Math.sin(d * 9 + k), y - d, z + r * 0.8 - 0.1 * t]; b.blade(from, b.random() * 6.3, b.between(-1, 0), rose && t > 0.3 ? 0.11 : 0.14, 0.09, 0.8, rose && t > 0.3 ? H.fuchsia : H.leaf, rose && t > 0.3 ? H.fuchsiaLight : H.young, 2); }
  }
}
/** A branch over the street, seen against the sky. */
export function branch(b: Builder, line: P3[], r = 0.06, leaves = 1): void {
  const path = curve(line, 14);
  b.tube(path, (t) => r * (1 - 0.8 * t) + 0.008, 7, { color: 0x6a4a34, kind: 'wood', ghost: true });
  for (let k = 3; k < path.length; k++) for (let n = 0; n < 2; n++) {
    const from = v3(path[k]), turn = b.random() * TAU, long = b.between(0.35, 0.8), tip = from.clone().add(new THREE.Vector3(Math.sin(turn) * long, b.between(-0.3, 0.25), Math.cos(turn) * long));
    b.tube([p3(from), p3(tip)], 0.012, 4, { color: 0x6a4a34, kind: 'wood', ghost: true, fine: true });
    for (let j = 0; j < 9 * leaves; j++) { const p = from.clone().lerp(tip, 0.25 + (0.75 * j) / 9), side = turn + (j % 2 ? 1 : -1) * 0.9; b.blade(p3(p), side, b.between(-0.3, 0.4), b.between(0.17, 0.26), 0.11, 0.6, H.leaf, H.young, 3); }
  }
}
/** A thrown pot, never the same shoulder twice. */
export function pot(b: Builder, r = 0.22, h = r * 1.7, color: number = H.tile, plant: 'agave' | 'herb' | 'flower' | 'none' = 'agave'): void {
  const belly = b.between(0.85, 1.02), lip = r * 1.12;
  b.lathe([[r * 0.62, 0], [r * 0.7, h * 0.05], [r * belly, h * 0.55], [r, h * 0.82], [lip, h * 0.84], [lip * 1.03, h * 0.9], [lip, h * 0.99], [r * 0.9, h], [r * 0.84, h * 0.9], [0, h * 0.88]], 18, { color: tinted(b, color, 0.1), kind: 'terracotta', wear: 0.12 });
  const top = h * 0.88;
  if (plant === 'agave') { const n = b.far ? 6 : 15; for (let k = 0; k < n; k++) { const t = k / n; b.blade([0, top, 0], k * 2.399, 0.3 + t * 1.0, r * b.between(2, 2.6) * (1 - 0.25 * t), r * 0.5, 0.5 - 0.35 * t, 0x5f8560, 0x9db577, 4); } }
  if (plant === 'herb') foliage(b, [{ at: [0, top + r * 0.8, 0], r: r * 1.25 }], { leaf: r * 0.5, thick: 1.5 });
  if (plant === 'flower') foliage(b, [{ at: [0, top + r * 0.8, 0], r: r * 1.3 }, { at: [r * 0.8, top + r * 0.3, r * 0.5], r: r * 0.8 }], { leaf: r * 0.45, thick: 1.4, flower: 0.4 });
}

// --- Food and small things ----------------------------------------------------------------------------------------

const CRUST = (x: number, y: number): Look => ({ color: new THREE.Color(H.crust).lerp(new THREE.Color(H.wheat), Math.max(0, Math.min(1, 0.55 + 0.45 * Math.sin(x * 38) - y * 1.6))).getHex(), kind: 'plain', ghost: true });
export function roundLoaf(b: Builder, r = 0.17): void { b.stamp('round loaf', (s) => { const cuts = [-0.3, 0.3].map((a) => box(0.02, 0.05, 0.3, 0.008).at(a * 0.2, 0.128, 0, a)); s.clay(carve(0.01, ellipsoid(0.17, 0.115, 0.17).at(0, 0.09, 0).uneven(0.008, 0.09, 4), ...cuts), (x, y, z) => ({ ...CRUST(x + z, y - 0.1), color: Math.min(...[-0.3, 0.3].map((a) => Math.abs(x - a * 0.2 - z * a))) < 0.022 && y > 0.12 ? H.linen : 0xb06a30 }), { cell: 0.02, error: 0.003, care: 0.4, floor: 0 }); }); void r; }
export function baguette(b: Builder): void { b.stamp('baguette', (s) => s.clay(peel(capsule([-0.27, 0, 0], [0.27, 0, 0], 0.052).uneven(0.004, 0.07, 2), fuse(0, ...[-0.2, -0.07, 0.06, 0.19].map((x) => box(0.035, 0.05, 0.09, 0.012).at(x, 0.055, 0, 0.7))), 0.012), (x, y) => CRUST(x, y), { cell: 0.018, error: 0.0025, care: 0.35 })); }
/** Standing in something: long loaves, tools, wheat. */
export function sheaf(b: Builder, count = 14, tall = 0.62, spread = 0.3): void {
  for (let k = 0; k < count; k++) {
    const turn = k * 2.399, lean = spread * Math.sqrt((k + 0.5) / count), h = tall * b.between(0.85, 1.1), tip: P3 = [Math.sin(turn) * lean * h, h, Math.cos(turn) * lean * h];
    b.tube([[tip[0] * 0.1, 0, tip[2] * 0.1], [tip[0] * 0.45, h * 0.55, tip[2] * 0.45], tip], 0.006, 4, { color: H.wheat, kind: 'straw', ghost: true, fine: true });
    for (let j = 0; j < 7; j++) b.blade([tip[0] * (1 + j * 0.035), tip[1] + j * 0.024, tip[2] * (1 + j * 0.035)], turn + (j % 2 ? 1.3 : -1.3), 1.05, 0.062, 0.028, 0.1, 0xc98f3a, H.wheat, 2);
  }
}
export function jug(b: Builder, h = 0.34, color = 0x9a9088): void {
  const r = h * 0.36;
  b.lathe([[r * 0.8, 0], ...thrown([[r * 0.86, 0.015], [r, h * 0.22], [r * 0.9, h * 0.62], [r * 0.72, h * 0.8], [r * 0.86, h]], b.far ? 1 : 3), [r * 0.78, h], [r * 0.62, h * 0.8], [0, h * 0.6]], 24, { color, kind: 'metal', wear: 0.12, ghost: true });
  b.tube(curve([[r * 0.84, h * 0.86, 0], [r * 1.6, h * 0.8, 0], [r * 1.55, h * 0.35, 0], [r * 0.95, h * 0.3, 0]], 10), 0.016, 6, { color, kind: 'metal', ghost: true });
}
/** Woven, open: full of `fill`. */
export function basket(b: Builder, r = 0.24, h = 0.24, fill: () => void = () => {}): void {
  const rows = b.far ? 3 : 7;
  for (let k = 0; k < rows; k++) { const t = k / (rows - 1), own = r * (0.78 + 0.26 * t); b.tube(Array.from({ length: 25 }, (_, n) => { const a = (n / 24) * TAU; return [Math.cos(a) * (own + 0.008 * Math.sin(n * Math.PI + k * Math.PI)), t * h + 0.02, Math.sin(a) * (own + 0.008 * Math.sin(n * Math.PI + k * Math.PI))] as P3; }), (h / rows) * 0.62, 5, { color: tinted(b, 0xb98548, 0.1), kind: 'straw', ghost: true }, false); }
  b.lathe([[r * 0.76, 0], [r * 0.98, h * 0.9], [0, h * 0.7]], 14, { color: 0x7a5230, kind: 'straw' });
  b.at([0, h * 0.72, 0], 0, fill);
}
/** A box of thick boards. `fill` draws what is in it, at its brim. */
export function crate(b: Builder, w = 0.62, d = 0.44, h = 0.3, fill: () => void = () => {}, color: number = 0xa5733f): void {
  const look: Look = { color, kind: 'wood', wear: 0.1, bevel: 0.01, soft: true, ghost: true };
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {
    const y = h * (0.26 + k * 0.5);
    b.at([0, y, s * d / 2], b.between(-0.01, 0.01), () => b.box(w, h * 0.43, 0.026, { ...look, color: tinted(b, color, 0.1) }));
    b.at([s * w / 2, y, 0], 0, () => b.box(0.026, h * 0.43, d, { ...look, color: tinted(b, color, 0.1) }));
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.at([x * (w / 2 - 0.03), h / 2, z * (d / 2 - 0.03)], 0, () => b.box(0.045, h, 0.045, look));
  b.at([0, h * 0.3, 0], 0, () => b.box(w - 0.04, h * 0.58, d - 0.04, { color: H.dark, kind: 'wood', bevel: 0 }));
  b.at([0, h * 0.62, 0], 0, fill);
}
/** Round things heaped in a rectangle, two layers: fruit fallen this morning. */
export function heap(b: Builder, w: number, d: number, r: number, colors: readonly number[], leaf = true): void {
  for (let layer = 0; layer < 2; layer++) { const shrink = layer * r * 1.1; for (let x = -w / 2 + r + shrink; x < w / 2 - shrink - r * 0.5; x += r * 1.85) for (let z = -d / 2 + r + shrink; z < d / 2 - shrink - r * 0.5; z += r * 1.85) {
    const own = r * b.between(0.88, 1.08), at: P3 = [x + b.between(-0.2, 0.2) * r, layer * r * 1.25, z + b.between(-0.2, 0.2) * r];
    b.at(at, b.random() * 6, () => { b.lathe([[0, 0], [own * 0.7, own * 0.18], [own, own * 0.85], [own * 0.75, own * 1.5], [own * 0.2, own * 1.68], [0, own * 1.58]], 9, { color: tinted(b, b.pick(colors), 0.1), kind: 'plain', ghost: true, fine: layer > 0 }); if (leaf && !b.far) b.tube([[0, own * 1.55, 0], [own * 0.1, own * 1.85, 0]], own * 0.09, 4, { color: 0x5d6a33, kind: 'wood', ghost: true, fine: true }); });
  } }
}
/** A sack that has stood there for a week, open on what it holds. */
export function sack(b: Builder, h = 0.55, color = 0xcbb187, fill = 0xe9d9b4): void {
  const r = h * 0.42;
  b.clay(carve(0.02, lathe({ box: [-r, 0, r, h], d: (x, y) => { const t = y / h, own = r * (0.92 + 0.16 * Math.sin(t * 2.6) - 0.24 * Math.max(0, t - 0.72) + 0.3 * Math.max(0, t - 0.9)); return Math.max(x - own, -y, y - h) * 0.85; } }).uneven(0.03, 0.17, 5), cylinder(r * 0.72, 0.3, 0.02).at(0, h * 0.88, 0)), { color, kind: 'cloth', wear: 0.15 }, { cell: 0.04, error: 0.006, care: 0.5, floor: 0 });
  b.at([0, h * 0.84, 0], 0, () => b.lathe([[r * 0.76, 0], [r * 0.4, 0.05], [0, 0.07]], 12, { color: fill, kind: 'sand', ghost: true }));
}
/** A shelf of thick wood on two brackets, its top at y = 0. */
export function shelf(b: Builder, w: number, deep = 0.3): void {
  b.at([0, -0.025, deep / 2], 0, () => b.box(w, 0.05, deep, { ...WOOD, bevel: 0.015, soft: true, ghost: true }));
  for (const s of [-1, 1]) timber(b, [s * (w / 2 - 0.12), -0.26, 0.02], [s * (w / 2 - 0.12), -0.06, deep - 0.05], 0.045, 0.05, { ...WOOD, ghost: true });
}
/** Parcels tied with string, as Pete carries them. */
export function parcel(b: Builder, w = 0.42, h = 0.3, d = 0.34): void {
  b.at([0, h / 2, 0], b.between(-0.12, 0.12), () => {
    b.at([0, -h / 2, 0], 0, () => b.box(w, h, d, { color: tinted(b, 0xc69558, 0.1), kind: 'plain', wear: 0.1, bevel: 0.018, soft: true }));
    for (const [a, c] of [[w, d], [d, w]] as const) b.at([0, 0, 0], a === w ? 0 : Math.PI / 2, () => b.tube([[-a / 2 - 0.004, -h / 2, 0], [-a / 2 - 0.004, h / 2 + 0.004, 0], [a / 2 + 0.004, h / 2 + 0.004, 0], [a / 2 + 0.004, -h / 2, 0]], 0.009, 4, { color: 0x6b4a2c, kind: 'straw', ghost: true, fine: true }));
    b.tube(curve([[-0.07, h / 2 + 0.02, 0.05], [-0.05, h / 2 + 0.07, 0], [0, h / 2 + 0.01, 0], [0.06, h / 2 + 0.07, 0.01], [0.08, h / 2 + 0.02, -0.05]], 12), 0.008, 4, { color: 0x6b4a2c, kind: 'straw', ghost: true, fine: true });
  });
}
export { rect, STONE };
