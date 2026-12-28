import * as THREE from 'three';
import { FAN, ICONS, LEAF_MARK, type Icon } from './icons';
import { bent, curve, disc, rectangle, type Builder, type Look, type P2, type P3 } from './mesh';

/** The colours of the illustrations. */
export const PAINT = {
  cream: 0xecd6a8, chalk: 0xf3e6c8, ochre: 0xdcab6a, rose: 0xdaa083, adobe: 0xc98a5e, sand: 0xd2b184,
  red: 0xa63c29, brick: 0xb5563a, turquoise: 0x49a696, sea: 0x2f7f83, blue: 0x3278a8, copper: 0xa25c2e, rust: 0x6f3a24,
  gold: 0xe0a03a, wood: 0x94623a, plank: 0x7a5233, iron: 0x40383a, glass: 0x1d3038, stone: 0xb9a588, tar: 0x57504c, root: 0x7d5a41, bark: 0x5e4030,
  clay: 0xb8623c, bread: 0xd08a3e, white: 0xf6eedc, green: 0x6f9440, sage: 0x8aa56b, lime: 0x9dba4c, flower: 0xe2557f,
} as const;
const P = PAINT;

export function pipe(b: Builder, points: P3[], radius = 0.13, tint: number = P.blue): void {
  b.tube(bent(points, radius * 2.6), radius, 10, { color: tint, kind: 'metal', wear: 0.05 });
  // A collar at each end of a straight run, and one now and then along it.
  for (let k = 0; k + 1 < points.length; k++) {
    const a = new THREE.Vector3(...points[k]), c = new THREE.Vector3(...points[k + 1]), long = a.distanceTo(c), way = c.clone().sub(a).normalize(), spots: number[] = [];
    if (long < radius * 6) continue;
    const inner = radius * 3.1, count = Math.max(1, Math.round((long - 2 * inner) / 2.6));
    for (let n = 0; n <= count; n++) spots.push(inner + ((long - 2 * inner) * n) / count);
    for (const s of spots) { const at = a.clone().addScaledVector(way, s); collar(b, [at.x, at.y, at.z], way, radius); }
  }
}
export function collar(b: Builder, at: P3, way: THREE.Vector3, radius: number, tint: number = P.rust): void {
  const h = radius * 0.32, from: P3 = [at[0] - way.x * h, at[1] - way.y * h, at[2] - way.z * h], to: P3 = [at[0] + way.x * h, at[1] + way.y * h, at[2] + way.z * h];
  b.tube([from, to], radius * 1.32, 10, { color: tint, kind: 'metal', wear: 0.3, fine: true, ghost: true });
}

/** Panes in a frame, in an opening whose outline is given. Stands back in the wall. `lit`: chance that somebody lives there. */
export function glazing(b: Builder, outline: P2[], look: { frame?: number; bars?: [number, number]; lit?: number; depth?: number; /** One sees through. */ clear?: boolean } = {}): void {
  const { frame = P.wood, bars = [2, 3], lit = 0.6, depth = 0.1 } = look;
  const xs = outline.map(([x]) => x), ys = outline.map(([, y]) => y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = x1 - x0, h = y1 - y0;
  if (!look.clear) b.at([0, 0, -0.02], 0, () => b.slab(outline, 0.02, { color: P.glass, kind: 'glass', glow: b.random() < lit ? b.between(0.45, 1) : 0, front: true, bevel: 0 }));
  if (b.far) return;
  const inner = outline.map(([x, y]) => [x0 + w / 2 + (x - x0 - w / 2) * (1 - 0.16 / w), y0 + h / 2 + (y - y0 - h / 2) * (1 - 0.16 / h)] as P2);
  b.slab(outline, depth, { color: frame, kind: 'wood', bevel: 0.015, fine: true, ghost: true, front: true }, [inner]);
  const top = (x: number) => { // where the frame is above x
    let high = y0;
    outline.forEach(([ax, ay], k) => { const [bx, by] = outline[(k + 1) % outline.length]; if ((ax - x) * (bx - x) <= 0 && ax !== bx) high = Math.max(high, ay + ((by - ay) * (x - ax)) / (bx - ax)); });
    return high;
  };
  const side = (y: number) => { let far = 0; outline.forEach(([ax, ay], k) => { const [bx, by] = outline[(k + 1) % outline.length]; if ((ay - y) * (by - y) <= 0 && ay !== by) far = Math.max(far, Math.abs(ax + ((bx - ax) * (y - ay)) / (by - ay) - x0 - w / 2)); }); return far; };
  for (let k = 1; k < bars[0]; k++) { const x = x0 + (w * k) / bars[0], t = top(x); b.slab(rectangle(0.05, t - y0, 0, x, (t + y0) / 2), depth * 0.7, { color: frame, kind: 'wood', bevel: 0.01, fine: true, ghost: true, front: true }); }
  for (let k = 1; k < bars[1]; k++) { const y = y0 + (h * k) / bars[1], s = side(y); b.slab(rectangle(s * 2, 0.045, 0, x0 + w / 2, y), depth * 0.6, { color: frame, kind: 'wood', bevel: 0.01, fine: true, ghost: true, front: true }); }
}

/** Slatted, folded back on the wall or rolled down over the window. */
export function shutter(b: Builder, w: number, h: number, tint: number): void {
  b.slab(rectangle(w, h), 0.04, { color: tint, kind: 'metal', bevel: 0.015, ghost: true });
  const rows = Math.max(3, Math.round(h / 0.13));
  for (let k = 0; k < rows; k++) b.at([0, -h / 2 + ((k + 0.5) * h) / rows, 0.055], 0, () => b.slab(rectangle(w - 0.12, (h / rows) * 0.8), 0.02, { color: tint, kind: 'metal', bevel: 0.008, fine: true, ghost: true, front: true }), -0.45);
}

export interface Opening { outline: P2[]; fill?: 'window' | 'shutter' | 'open'; frame?: number; bars?: [number, number]; lit?: number; shutters?: number; sill?: boolean; box?: boolean }

/** A wall in the xy plane whose outer face is at z = 0, standing on y = 0, centred on x, with everything its openings need. */
export function wall(b: Builder, w: number, h: number, look: Look, openings: Opening[] = [], thick = 0.35, outline?: P2[]): void {
  b.at([0, 0, -thick], 0, () => b.slab(outline ?? rectangle(w, h, 0, 0, h / 2), thick, look, openings.map((one) => one.outline)));
  for (const one of openings) {
    const xs = one.outline.map(([x]) => x), ys = one.outline.map(([, y]) => y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), ow = x1 - x0, oh = y1 - y0, cx = (x0 + x1) / 2;
    if (one.fill !== 'open') b.at([0, 0, -Math.min(0.26, thick * 0.8)], 0, () => glazing(b, one.outline, one));
    if (one.fill === 'shutter') b.at([cx, (y0 + y1) / 2, -0.12], 0, () => shutter(b, ow - 0.04, oh - 0.04, one.shutters ?? P.red));
    else if (one.shutters !== undefined) for (const s of [-1, 1]) b.at([cx + s * (ow * 0.75 + 0.04), (y0 + y1) / 2, 0.01], 0, () => shutter(b, ow / 2, oh, one.shutters!));
    if (one.sill) b.at([cx, y0 - 0.1, -0.12], 0, () => b.slab(rectangle(ow + 0.3, 0.12, 0, 0, 0.05), 0.24, { ...look, color: P.stone, kind: 'stone', bevel: 0.03, fine: true, ghost: true }));
    if (one.box) b.at([cx, y0 - 0.12, 0.17], 0, () => { trough(b, ow * 0.95, 0.3, P.clay); for (let k = 0; k < ow * 3.2; k++) tuft(b, [b.between(-0.42, 0.42) * ow, 0.24, b.between(-0.06, 0.06)], 0.3, k % 3 ? P.sage : P.lime, k % 4 === 1 ? P.flower : 0); });
  }
}

export function trough(b: Builder, w: number, d: number, tint: number, h = 0.26): void { b.box(w, h, d, { color: tint, kind: 'stone', bevel: 0.03, ghost: true }); }

// --- Plants -------------------------------------------------------------------------------------------------------

export function agave(b: Builder, at: P3, size = 1, low: number = P.sage, high: number = P.lime): void {
  const count = b.far ? 6 : Math.round(b.between(11, 16));
  for (let k = 0; k < count; k++) { const inner = k / count; b.blade([at[0], at[1], at[2]], k * 2.399 + b.between(-0.15, 0.15), 0.35 + inner * 0.95, size * b.between(0.75, 1) * (1 - 0.25 * inner), size * 0.17, 0.55 - 0.45 * inner, low, high, 4); }
}
export function tuft(b: Builder, at: P3, size = 0.35, tint: number = P.sage, flower = 0): void {
  const count = b.far ? 3 : Math.round(b.between(5, 8));
  for (let k = 0; k < count; k++) b.blade(at, k * 2.399 + b.random(), b.between(0.8, 1.45), size * b.between(0.6, 1.1), size * 0.12, b.between(0.3, 1.2), tint, tint, 3);
  if (flower) b.blade(at, b.random() * 6.28, 1.52, size * 0.95, 0.03, 0.05, tint, tint, 2);
  if (flower) b.bud([at[0], at[1] + size * 0.88, at[2]], size * 0.17, size * 0.22, flower, at);
}
/** Hangs over an edge: from `from`, along x for `w`, down for `long`. z is out of the wall. */
export function vines(b: Builder, from: P3, w: number, long: number, thick = 1): void {
  const strands = Math.max(2, Math.round(w * 5 * thick));
  for (let s = 0; s < strands; s++) {
    const x = from[0] + (s + b.random()) * (w / strands), end = long * b.between(0.35, 1), step = b.far ? 0.5 : 0.17;
    for (let y = 0; y < end; y += step) b.blade([x + 0.09 * Math.sin(y * 3 + s), from[1] - y, from[2] + 0.05 + 0.1 * Math.min(1, y)], b.between(-1.3, 1.3), b.between(-0.7, 0.2), 0.24, 0.16, 0.9, y % 0.5 < 0.2 ? P.lime : P.green, P.green, 2);
  }
}
export function cactus(b: Builder, at: P3, tall = 1.6): void {
  b.bud(at, tall * 0.16, tall, P.green);
  b.bud([at[0] + tall * 0.24, at[1] + tall * 0.4, at[2]], tall * 0.09, tall * 0.42, P.green, at);
  b.bud([at[0], at[1] + tall * 0.97, at[2]], tall * 0.07, tall * 0.09, P.flower, at);
}
export function pot(b: Builder, at: P3, size = 0.5, plant: 'agave' | 'tuft' | 'cactus' = 'agave'): void {
  b.at(at, 0, () => {
    b.lathe([[size * 0.3, 0], [size * 0.42, size * 0.62], [size * 0.5, size * 0.64], [size * 0.5, size * 0.8], [size * 0.4, size * 0.8], [size * 0.38, size * 0.66], [0, size * 0.66]], 12, { color: P.clay, kind: 'stone' });
    const top: P3 = [0, size * 0.66, 0];
    if (plant === 'agave') agave(b, top, size * 1.25); else if (plant === 'cactus') cactus(b, top, size * 1.9); else for (let k = 0; k < 3; k++) tuft(b, [b.between(-0.1, 0.1), size * 0.66, b.between(-0.1, 0.1)], size * 0.9, P.green, P.flower);
  });
}
/** A bed along a parapet: what spills over it hangs down the wall. */
export function bed(b: Builder, w: number, d = 0.6, spill = 0.9): void {
  trough(b, w, d, P.cream, 0.42);
  for (let x = -w / 2 + 0.4; x < w / 2 - 0.2; x += b.between(0.7, 1.25)) { if (b.random() < 0.55) agave(b, [x, 0.4, 0], b.between(0.6, 1.05)); else for (let k = 0; k < 3; k++) tuft(b, [x + b.between(-0.2, 0.2), 0.4, b.between(-0.15, 0.15)], b.between(0.35, 0.6), b.pick([P.sage, P.green, P.lime]), b.random() < 0.3 ? P.flower : 0); }
  if (spill) for (let x = -w / 2 + 0.3; x < w / 2 - 0.6; x += b.between(1.2, 2.6)) vines(b, [x, 0.4, d / 2], b.between(0.5, 1.1), spill * b.between(0.6, 1.5));
}

// --- Things of the street ----------------------------------------------------------------------------------------

/** An enamel plate over a bulb, hanging from y = 0. */
export function pendant(b: Builder, at: P3, drop = 0.5, level = 1, reach = 7): void {
  b.at(at, 0, () => {
    b.tube([[0, 0, 0], [0, -drop, 0]], 0.012, 4, { color: P.iron, kind: 'metal', fine: true, ghost: true });
    b.lathe([[0.34, -drop - 0.17], [0.3, -drop - 0.1], [0.1, -drop + 0.02], [0.05, -drop + 0.1], [0, -drop + 0.1]], 14, { color: P.sea, kind: 'metal', ghost: true });
    b.lathe([[0, -drop - 0.21], [0.09, -drop - 0.17], [0.31, -drop - 0.13], [0.33, -drop - 0.17]], 14, { color: 0xffd9a0, kind: 'lamp', glow: 1, ghost: true });
    b.lamp([0, -drop - 0.35, 0], reach, level);
  });
}
export function hangingSign(b: Builder, icon: Icon, w = 1.7, plate: number = P.rust): void {
  // Looks along x: it stands out of the wall, for who comes along the street.
  const iron: Look = { color: P.iron, kind: 'metal', ghost: true };
  b.tube([[0, 0.75, 0], [0, 0.75, w + 0.35]], 0.035, 6, iron);
  b.tube([[0, 0.2, 0.02], [0, 0.72, 0.75]], 0.025, 6, iron);
  for (const z of [0.32, w + 0.02]) b.tube([[0, 0.75, z], [0, 0.6, z]], 0.018, 5, { ...iron, fine: true });
  b.at([-0.03, 0.02, 0.17 + w / 2], Math.PI / 2, () => b.at([0, 0, 0], 0, () => emblem(b, icon, w, w * 0.68, plate, true)));
}
/** A plate with its drawing, in the xy plane, facing +z, and −z too when `both`. */
export function emblem(b: Builder, icon: Icon, w: number, h: number, plate: number = P.rust, both = false): void {
  b.slab(rectangle(w, h, 0.08), 0.06, { color: plate, kind: 'metal', bevel: 0.015, ghost: true });
  const size = Math.min(w * 0.92, h * 1.05), draw = () => { for (const { outline, holes, color } of ICONS[icon] as { outline: P2[]; holes?: P2[][]; color?: number }[]) b.slab(outline.map(([x, y]) => [x * size, y * size]), 0.035, { color: color ?? P.chalk, kind: 'metal', wear: -0.2, bevel: 0.012, ghost: true, front: true, glow: 0.05 }, holes?.map((hole) => hole.map(([x, y]) => [x * size, y * size]))); };
  b.at([0, 0, 0.06], 0, draw);
  if (both) b.at([0, 0, 0], Math.PI, draw);
}
export function mark(b: Builder, which: 'fan' | 'leaf', size: number, tint: number): void {
  for (const outline of which === 'fan' ? FAN : LEAF_MARK) b.slab(outline.map(([x, y]) => [x * size, y * size]), 0.012, { color: tint, bevel: 0, ghost: true, front: true, wear: 0.1 });
}

/** The ribbed half-dome over a shop window. Hangs from y = 0 at the wall, out along z. */
export function dome(b: Builder, w: number, out = 1.5, drop = 1.05, tint: number = P.turquoise): void {
  const ribs = Math.max(6, Math.round(w / 0.42));
  const form = (u: number, v: number): P3 => {
    const a = v * Math.PI * 0.5, side = Math.abs(u * 2 - 1), pinch = Math.sqrt(Math.max(0, 1 - (side ** 5))), rib = 0.035 * Math.abs(Math.sin(u * ribs * Math.PI));
    return [(u - 0.5) * w, -drop * (1 - Math.cos(a)) * 1 + rib - (1 - pinch) * 0.25 * drop, 0.02 + (out + rib) * Math.sin(a) * (0.35 + 0.65 * pinch)];
  };
  b.sheet((u, v) => form(1 - u, v), Math.min(56, ribs * 4), 8, 0.03, { color: tint, kind: 'metal', ghost: true }, { color: P.copper, kind: 'metal' });
  if (!b.far) b.tube(Array.from({ length: 25 }, (_, k) => form(0.001 + (k / 24) * 0.998, 1)), 0.035, 6, { color: P.sea, kind: 'metal', ghost: true });
}
/** Striped cloth on two arms, with a scalloped hem. */
export function awning(b: Builder, w: number, out = 1.3, drop = 0.55, a: number = P.red, c: number = P.white, torn = 0): void {
  const bands = Math.max(4, Math.round(w / 0.36));
  // One piece per band: the colours do not run into each other.
  for (let k = 0; k < bands; k++) {
    if (torn && b.random() < torn * 0.4) continue;
    const x0 = -w / 2 + (k * w) / bands, x1 = x0 + w / bands, sag = 0.07, long = torn ? b.between(1 - torn * 0.6, 1) : 1;
    b.sheet((u, v) => { const t = v * long, hem = Math.max(0, t - 0.8) / 0.2; return [x1 + (x0 - x1) * u, -drop * Math.min(1, t / 0.8) - sag * Math.sin(Math.min(1, t / 0.8) * Math.PI) - hem * (0.13 + 0.06 * Math.sin(u * Math.PI)), out * Math.min(1, t / 0.8) + 0.02 * hem]; }, 2, 6, 0.012, { color: k % 2 ? a : c, kind: 'cloth', ghost: true });
  }
  for (const s of [-1, 1]) b.tube([[(s * w) / 2, -drop - 0.3, 0.02], [(s * w) / 2, -drop, out]], 0.02, 5, { color: P.iron, kind: 'metal', ghost: true, fine: true });
}
/** A sail of plaster over a terrace: thick at the wall, thin at the tip, pierced with a round hole. */
export function fin(b: Builder, out = 2.6, rise = 1.1, thick = 0.24, tint: number = P.cream): void {
  // Drawn from the side, z being out of the wall.
  const under: P2[] = [], over: P2[] = [];
  for (let k = 0; k <= 10; k++) { const t = k / 10; over.push([t * out, rise * t ** 1.8 + 0.12]); under.push([t * out, rise * t ** 1.8 - 0.1 - 1.5 * (1 - t) ** 3.2]); }
  b.at([-thick / 2, 0, 0], Math.PI / 2, () => b.at([0, 0, 0], 0, () => b.slab([...under.map(([x, y]) => [-x, y] as P2), ...over.reverse().map(([x, y]) => [-x, y] as P2)], thick, { color: tint, bevel: 0.04 }, [disc(0.17, -0.42, -0.24, 14)])));
}
/** The curved red roof held by such fins. */
export function wing(b: Builder, w: number, out = 2.6, rise = 1.1, tint: number = P.red): void {
  b.sheet((u, v) => [(0.5 - u) * (w + 0.5), rise * v ** 1.8 + 0.2 + 0.02 * Math.abs(Math.sin(u * w * 4)), v * (out + 0.35)], Math.max(6, Math.round(w * 2)), 8, 0.09, { color: tint, kind: 'metal' }, { color: P.wood, kind: 'wood' });
}

export function lantern(b: Builder, tall = 4.2, level = 1.3): void {
  b.lathe([[0.2, 0], [0.2, 0.16], [0.1, 0.3], [0.065, 0.5], [0.05, tall - 0.6]], 10, { color: P.sea, kind: 'metal' });
  b.tube(curve([[0, tall - 0.7, 0], [0, tall - 0.1, 0.05], [0, tall + 0.25, 0.5], [0, tall, 1]], 12), 0.035, 6, { color: P.sea, kind: 'metal', ghost: true });
  // The head is a flower upside down.
  b.at([0, tall + 0.02, 1], 0, () => {
    b.lathe([[0.36, -0.34], [0.27, -0.13], [0.09, 0], [0, 0.02]], 12, { color: P.turquoise, kind: 'metal', ghost: true });
    b.lathe([[0, -0.36], [0.13, -0.29], [0.3, -0.25], [0.34, -0.33]], 12, { color: 0xffd9a0, kind: 'lamp', glow: 1, ghost: true });
    b.lamp([0, -0.6, 0], 11, level);
  });
}
/** The long pierced seat of the root bath, over the water it is made for. */
export function rootBath(b: Builder, w = 3.2): void {
  const seat = (u: number, v: number): P3 => { const t = v * 1.25; return t < 0.55 ? [(u - 0.5) * w, 0.52 - 0.05 * Math.sin((t / 0.55) * Math.PI), 0.32 - t] : [(u - 0.5) * w, 0.52 + (t - 0.55) * 0.95, -0.23 - (t - 0.55) * 0.32]; };
  b.sheet((u, v) => seat(u, v), 4, 9, 0.05, { color: P.red, kind: 'metal' });
  for (let x = -w / 2 + 0.2; x < w / 2 - 0.1; x += 0.26) for (const y of [0.72, 0.94]) b.at([x, y, -0.27 - (y - 0.5) * 0.3], 0, () => b.slab(disc(0.075, 0, 0, 10), 0.006, { color: P.bark, kind: 'metal', bevel: 0, fine: true, ghost: true, front: true }), -0.32);
  for (const s of [-1, 0, 1]) b.tube(curve([[s * (w / 2 - 0.2), 0, -0.4], [s * (w / 2 - 0.2), 0.42, -0.22], [s * (w / 2 - 0.2), 0.45, 0.2], [s * (w / 2 - 0.2), 0, 0.28]], 10), 0.04, 6, { color: P.rust, kind: 'metal' });
  b.at([0, 0, 0.78], 0, () => { for (const z of [-0.36, 0.36]) b.at([0, 0, z], 0, () => b.box(w + 0.6, 0.2, 0.16, { color: P.stone, kind: 'stone', bevel: 0.04 })); b.at([0, 0.11, 0], 0, () => b.slabFlat(w + 0.6, 0.6, { color: 0x2f6f70, kind: 'water', ghost: true, front: true, bevel: 0 })); });
}
export function crate(b: Builder, s = 0.6, filled = 0): void {
  for (let k = 0; k < 3; k++) for (const [x, z, turn] of [[0, s / 2, 0], [0, -s / 2, 0], [s / 2, 0, 1], [-s / 2, 0, 1]]) b.at([x, s * (0.12 + k * 0.24), z], (turn * Math.PI) / 2, () => b.slab(rectangle(s, s * 0.19), 0.025, { color: P.wood, kind: 'wood', bevel: 0.008, ghost: true }));
  b.at([0, 0.02, 0], 0, () => b.box(s * 0.94, s * 0.5, s * 0.94, { color: P.plank, kind: 'wood', bevel: 0 }));
  if (filled) for (let k = 0; k < 9; k++) b.at([b.between(-0.32, 0.32) * s, s * 0.55, b.between(-0.32, 0.32) * s], b.random() * 6, () => ball(b, s * 0.15, filled));
}
export function ball(b: Builder, r: number, tint: number, tall = r * 1.5): void { b.lathe([[0, 0], [r * 0.7, tall * 0.12], [r, tall * 0.45], [r * 0.75, tall * 0.85], [0, tall]], 9, { color: tint, kind: 'plain', ghost: true, fine: true }); }
export function barrel(b: Builder, tint: number = P.blue): void { b.lathe([[0.29, 0], [0.3, 0.02], [0.3, 0.29], [0.32, 0.3], [0.32, 0.33], [0.3, 0.34], [0.3, 0.58], [0.32, 0.59], [0.32, 0.62], [0.3, 0.63], [0.3, 0.9], [0.27, 0.9], [0.27, 0.87], [0, 0.87]], 14, { color: tint, kind: 'metal', wear: 0.2 }); }
export function tyre(b: Builder, r = 0.42): void { const w = 0.26; b.lathe([[r * 0.58, 0], [r * 0.92, 0], [r, 0.05], [r, w - 0.05], [r * 0.92, w], [r * 0.58, w], [r * 0.55, w / 2], [r * 0.58, 0]], 16, { color: 0x2c2927, kind: 'plain' }); }
export function tyres(b: Builder, count = 4): void { for (let k = 0; k < count; k++) b.at([b.between(-0.05, 0.05), k * 0.27, b.between(-0.05, 0.05)], 0, () => tyre(b)); }

/** The petrol pump under its gilded bud. */
export function pump(b: Builder): void {
  b.box(0.95, 0.16, 0.75, { color: P.stone, kind: 'stone', bevel: 0.04 }, 0.1);
  b.at([0, 0.16, 0], 0, () => {
    b.box(0.72, 1.62, 0.48, { color: P.red, kind: 'metal', bevel: 0.07 }, 0.12);
    b.at([0, 0.98, 0.242], 0, () => { b.slab(rectangle(0.5, 0.62, 0.05), 0.03, { color: P.chalk, kind: 'metal', bevel: 0.015, ghost: true, front: true }); b.at([0, 0.09, 0.03], 0, () => b.slab(rectangle(0.36, 0.2, 0.03), 0.012, { color: P.glass, kind: 'glass', glow: 0.7, bevel: 0.004, ghost: true, front: true })); for (const x of [-0.1, 0.1]) b.at([x, -0.13, 0.03], 0, () => b.slab(disc(0.07), 0.02, { color: P.iron, kind: 'metal', bevel: 0.008, ghost: true, front: true })); });
    b.at([0, 1.62, 0], 0, () => { b.lathe([[0.26, 0], [0.22, 0.07], [0.09, 0.13], [0.07, 0.2]], 12, { color: P.red, kind: 'metal' }); b.at([0, 0.18, 0], 0, () => bud(b, 0.27)); });
    b.tube(curve([[0.37, 1.2, 0.05], [0.62, 1.05, 0.1], [0.66, 0.45, 0.12], [0.5, 0.3, 0.14], [0.42, 0.7, 0.14]], 22), 0.03, 6, { color: 0x2a2624, kind: 'plain', ghost: true });
    b.at([0.4, 0.68, 0.14], 0, () => b.box(0.07, 0.34, 0.1, { color: P.iron, kind: 'metal', ghost: true }));
  });
}
/** A lotus of gilded metal. */
export function bud(b: Builder, r: number, open = 0.35): void {
  for (const [ring, count] of [[0, 5], [1, 6]]) for (let k = 0; k < count; k++) b.at([0, 0, 0], ((k + ring * 0.5) / count) * Math.PI * 2, () => b.sheet((u, v) => { const w = Math.sin(Math.PI * Math.min(1, v * 0.86 + 0.14)) ** 0.8, bulge = Math.sin(v * Math.PI * (0.72 - 0.1 * ring)) * (0.72 + ring * open); return [(0.5 - u) * r * 1.05 * w, v * r * (2 - ring * 0.5), r * 0.12 + r * bulge * 0.85 - Math.abs(u - 0.5) ** 2 * r * 0.7]; }, 4, 6, 0.012, { color: P.gold, kind: 'metal', wear: -0.25, ghost: true, glow: 0.12 }));
}
export function tank(b: Builder, r = 1.1, h = 2, legs = 1.1): void {
  b.at([0, legs, 0], 0, () => {
    b.lathe([[0, 0], [r * 0.95, 0], [r, 0.08], [r, h * 0.33], [r + 0.035, h * 0.34], [r + 0.035, h * 0.38], [r, h * 0.39], [r, h * 0.72], [r + 0.035, h * 0.73], [r + 0.035, h * 0.77], [r, h * 0.78], [r, h], [r * 0.9, h + 0.1], [r * 0.3, h + 0.42], [0, h + 0.46]], 22, { color: P.turquoise, kind: 'metal', wear: 0.12 });
    b.tube(curve([[-0.28, h + 0.36, 0], [-0.26, h + 0.7, 0], [0.26, h + 0.7, 0], [0.28, h + 0.36, 0]], 10), 0.03, 6, { color: P.rust, kind: 'metal', fine: true });
  });
  for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + (k * Math.PI) / 2, x = Math.sin(a) * r * 0.82, z = Math.cos(a) * r * 0.82; b.tube([[x * 1.15, 0, z * 1.15], [x, legs + 0.04, z]], 0.075, 6, { color: P.rust, kind: 'metal' }); }
  if (!b.far && legs > 0.8) for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + (k * Math.PI) / 2, c = a + Math.PI / 2; b.tube([[Math.sin(a) * r * 0.92, 0.3, Math.cos(a) * r * 0.92], [Math.sin(c) * r * 0.84, legs - 0.05, Math.cos(c) * r * 0.84]], 0.025, 5, { color: P.rust, kind: 'metal', ghost: true }); }
  b.at([r + 0.12, 0, 0], Math.PI / 2, () => ladder(b, legs + h));
}
export function ladder(b: Builder, h: number): void {
  for (const x of [-0.22, 0.22]) b.tube([[x, 0, 0], [x, h, 0]], 0.025, 5, { color: P.rust, kind: 'metal', ghost: true, fine: true });
  for (let y = 0.3; y < h; y += 0.32) b.tube([[-0.22, y, 0], [0.22, y, 0]], 0.018, 5, { color: P.rust, kind: 'metal', ghost: true, fine: true });
}
/** Turns with the wind if it is drawn apart. */
export function windmill(b: Builder, tall = 7, r = 1.6): void {
  for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + (k * Math.PI) / 2; b.tube([[Math.sin(a) * tall * 0.13, 0, Math.cos(a) * tall * 0.13], [Math.sin(a) * 0.08, tall, Math.cos(a) * 0.08]], 0.05, 5, { color: P.iron, kind: 'metal' }); }
  for (let y = tall * 0.2; y < tall; y += tall * 0.22) { const w = tall * 0.13 * (1 - y / tall) + 0.06; for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + (k * Math.PI) / 2, c = a + Math.PI / 2; b.tube([[Math.sin(a) * w, y, Math.cos(a) * w], [Math.sin(c) * w, y, Math.cos(c) * w]], 0.025, 4, { color: P.iron, kind: 'metal', ghost: true, fine: true }); } }
  b.at([0, tall, 0.25], 0, () => rotor(b, r));
  b.at([0, tall, -0.6], 0, () => b.at([0, 0, 0], Math.PI / 2, () => b.slab([[0, -0.08], [0.9, -0.42], [0.9, 0.42], [0, 0.08]], 0.03, { color: P.red, kind: 'metal', ghost: true })));
}
export function rotor(b: Builder, r: number, blades = 8): void {
  b.lathe([[0, -0.1], [0.12, -0.1], [0.12, 0.1], [0, 0.14]], 8, { color: P.iron, kind: 'metal', ghost: true });
  for (let k = 0; k < blades; k++) b.at([0, 0, 0], 0, () => b.at([0, r * 0.2, 0], 0, () => b.slab([[-r * 0.06, 0], [r * 0.06, 0], [r * 0.2, r * 0.78], [-r * 0.2, r * 0.78]], 0.025, { color: k % 2 ? P.rust : P.copper, kind: 'metal', bevel: 0.008, ghost: true }), 0, 0), 0, (k / blades) * Math.PI * 2);
}
/** Bulbs on a wire between two points. */
export function garland(b: Builder, from: P3, to: P3, sag = 0.7, level = 0.35): void {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]), count = Math.max(3, Math.round(long / 0.8)), at = (t: number): P3 => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t];
  b.tube(Array.from({ length: 15 }, (_, k) => at(k / 14)), 0.012, 4, { color: P.iron, kind: 'metal', ghost: true, fine: true });
  for (let k = 0; k < count; k++) { const [x, y, z] = at((k + 0.5) / count); b.at([x, y - 0.17, z], 0, () => b.lathe([[0, 0], [0.065, 0.05], [0.055, 0.12], [0.02, 0.17]], 7, { color: 0xffdf9c, kind: 'lamp', glow: 1, ghost: true })); if (k % 3 === 1) b.lamp([x, y - 0.3, z], 5, level); }
}
export function cloth(b: Builder, corners: [P3, P3, P3, P3], sag = 0.5, tint: number = P.red): void {
  const [p, q, r, s] = corners;
  b.sheet((u, v) => { const out: P3 = [0, 0, 0]; for (let c = 0; c < 3; c++) out[c] = (p[c] * (1 - u) + q[c] * u) * (1 - v) + (s[c] * (1 - u) + r[c] * u) * v; out[1] -= sag * 16 * u * (1 - u) * v * (1 - v); return out; }, 8, 8, 0.012, { color: tint, kind: 'cloth', ghost: true });
}
/** Steps going up along −z, from the origin. */
export function stairs(b: Builder, w: number, rise: number, look: Look, step = 0.18, run = 0.3): number {
  const count = Math.max(1, Math.round(rise / step)), h = rise / count, side: P2[] = [[0, 0]];
  for (let k = 0; k < count; k++) side.push([k * run, (k + 1) * h], [(k + 1) * run, (k + 1) * h]);
  side.push([count * run, 0]);
  b.at([w / 2, 0, 0], Math.PI / 2, () => b.at([0, 0, -w], 0, () => b.slab(side, w, { ...look, bevel: 0.02 })));
  return count * run;
}
/** Thin posts and two rails, along x. */
export function railing(b: Builder, w: number, h = 0.95, tint: number = P.rust): void {
  const posts = Math.max(1, Math.round(w / 1.3));
  for (let k = 0; k <= posts; k++) b.tube([[-w / 2 + (k * w) / posts, 0, 0], [-w / 2 + (k * w) / posts, h, 0]], 0.03, 6, { color: tint, kind: 'metal', ghost: true });
  for (const y of [h, h * 0.55]) b.tube([[-w / 2, y, 0], [w / 2, y, 0]], y === h ? 0.035 : 0.02, 6, { color: tint, kind: 'metal', ghost: true });
  b.at([0, h / 2, -0.02], 0, () => { if (!b.far) b.stopPlate(w, h); });
}
/** What broke the town: thick at the base, forked, creeping over whatever stands there. */
export function root(b: Builder, path: P3[], thick = 0.35, forks = 2, tint: number = P.root): void {
  const line = curve(path, Math.max(10, path.length * 6));
  b.tube(line, (t) => thick * (1 - 0.82 * t) * (1 + 0.16 * Math.sin(t * 23)), 9, { color: tint, kind: 'wood', wear: 0.1 });
  if (thick < 0.09) return;
  for (let k = 0; k < forks; k++) {
    const at = line[Math.floor(b.between(0.25, 0.8) * (line.length - 1))], a = b.random() * 6.28, r = thick * b.between(3, 6);
    root(b, [at, [at[0] + Math.sin(a) * r * 0.5, at[1] + thick * b.between(0.4, 2.2), at[2] + Math.cos(a) * r * 0.5], [at[0] + Math.sin(a + 0.5) * r, at[1] - thick * 0.6, at[2] + Math.cos(a + 0.5) * r]], thick * 0.42, forks - 1, tint);
  }
}
