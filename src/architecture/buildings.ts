import type { Icon } from './icons';
import { arch, curve, disc, rectangle, type Builder, type Look, type P2, type P3 } from './mesh';
import * as parts from './parts';

const P = parts.PAINT;
/** All of them stand on y = 0, the front at z = 0 looking along +z, centred on x. */
export interface Plan {
  w: number;
  d: number;
  floors: number;
  /** m, of a floor. The ground floor is a third taller. */
  high: number;
  hue: number;
  /** Paint of the shutters, the plinth and the wings. */
  accent: number;
  /** 0..1, how many openings. */
  open: number;
  /** m each floor steps back, leaving a terrace. */
  step: number;
  seed: number;
}
export const HUES = [P.cream, P.chalk, P.ochre, P.rose, P.sand, P.adobe] as const;
export type Ground = 'home' | 'arcade' | 'bakery' | 'garage' | 'shop' | 'cafe' | 'post' | 'blind';
const HEADS: Partial<Record<Ground, Icon>> = { bakery: 'bread', garage: 'wrench', shop: 'drop', cafe: 'cup', post: 'parcel' };

/** What is seen through an open front: a floor, walls, shelves, a lamp. z goes from 0 to −d. */
export function room(b: Builder, w: number, h: number, d: number, kind: Ground): void {
  const inner: Look = { color: kind === 'garage' ? P.sand : P.ochre, wear: -0.1, bevel: 0 };
  b.at([0, 0.02, -d / 2], 0, () => b.slabFlat(w, d, { color: kind === 'garage' ? P.tar : P.clay, kind: 'stone', bevel: 0 }));
  b.at([0, 0, -d], 0, () => b.slab(rectangle(w, h, 0, 0, h / 2), 0.12, { ...inner, front: true }));
  for (const s of [-1, 1]) b.at([(s * w) / 2, 0, -d / 2], -s * Math.PI / 2, () => b.slab(rectangle(d, h, 0, 0, h / 2), 0.02, { ...inner, front: true }));
  if (b.far) return;
  const shelf = (y: number, x: number, long: number, z: number) => b.at([x, y, z], 0, () => b.box(long, 0.05, 0.42, { color: P.wood, kind: 'wood', bevel: 0.01, ghost: true }));
  if (kind === 'bakery' || kind === 'shop' || kind === 'cafe' || kind === 'post') {
    for (const y of [0.75, 1.25, 1.75, 2.25].filter((one) => one < h - 0.5)) for (const s of [-1, 1]) {
      const long = w * 0.3, x = s * w * 0.3;
      shelf(y, x, long, -d + 0.36);
      for (let t = -long / 2 + 0.16; t < long / 2 - 0.1; t += 0.27) {
        if (b.random() < 0.12) continue;
        b.at([x + t, y + 0.05, -d + 0.36], b.random() * 3, () => {
          if (kind === 'bakery') parts.ball(b, b.between(0.09, 0.13), b.pick([P.bread, 0xb8732f, 0xe0a558]), 0.13);
          else if (kind === 'post') b.box(b.between(0.15, 0.24), b.between(0.12, 0.26), 0.2, { color: b.pick([0xc89358, 0xb87e46, 0xd8ab74]), kind: 'plain', bevel: 0.01, ghost: true });
          else b.lathe([[0.07, 0], [0.08, 0.15], [0.03, 0.2], [0.03, 0.26]], 8, { color: b.pick([P.turquoise, P.clay, P.gold, P.blue]), kind: 'plain', ghost: true, fine: true });
        });
      }
    }
    if (kind === 'bakery') b.at([0, 0, -d + 0.1], 0, () => oven(b));
    b.at([w * 0.12, 0, -d * 0.42], 0, () => { b.box(w * 0.5, 0.92, 0.55, { color: P.red, kind: 'wood', bevel: 0.03 }); b.at([0, 0.92, 0], 0, () => b.box(w * 0.54, 0.07, 0.65, { color: P.wood, kind: 'wood' })); });
  } else if (kind === 'garage') {
    b.at([w * 0.3, 0, -d + 0.5], 0, () => { b.box(w * 0.34, 0.85, 0.6, { color: P.sea, kind: 'metal' }); b.at([0, 0.85, 0], 0, () => b.box(w * 0.36, 0.07, 0.7, { color: P.plank, kind: 'wood' })); });
    b.at([w * 0.3, 1.75, -d + 0.13], 0, () => { b.slab(rectangle(w * 0.32, 0.9), 0.03, { color: P.plank, kind: 'wood', ghost: true }); for (let k = 0; k < 6; k++) b.at([(k - 2.5) * w * 0.05, 0, 0.04], 0, () => b.slab(rectangle(0.05, b.between(0.35, 0.6)), 0.02, { color: P.chalk, kind: 'metal', bevel: 0.005, ghost: true })); });
    b.at([-w * 0.33, 0, -d + 0.7], 0, () => parts.tyres(b, 5));
    b.at([-w * 0.2, 0, -d + 0.6], 0, () => parts.tyres(b, 3));
    b.at([-w * 0.05, 0, -d + 0.5], 0, () => parts.barrel(b, P.red));
  } else if (kind === 'arcade') {
    b.at([w * 0.3, 0, -d + 0.4], 0, () => parts.crate(b, 0.6, P.gold));
    b.at([-w * 0.25, 0, -d + 0.5], 0, () => parts.barrel(b));
  }
  for (const x of w > 5 ? [-w * 0.24, w * 0.24] : [0]) parts.pendant(b, [x, h - 0.05, -d * 0.45], 0.55, 1.15, 6.5);
}
export function oven(b: Builder, r = 0.95): void {
  b.slab([...arch(r * 2, r * 1.75, 0, 0, r)], 0.45, { color: P.brick, kind: 'stone', bevel: 0.08 }, [arch(r * 0.95, r * 0.75, 0, 0.45, r * 0.45)]);
  b.at([0, 0, 0.08], 0, () => b.slab(arch(r * 1.05, r * 0.85, 0, 0.42, r * 0.45), 0.02, { color: 0xff8a2c, kind: 'lamp', glow: 1, bevel: 0, ghost: true, front: true }));
  b.lamp([0, 0.85, 0.9], 6, 1.5);
}

const ROUND = 0.55; // m, corners of the houses
/** One floor of a street front with what is behind it. The corners are round, as if shaped by hand. */
function storey(b: Builder, w: number, h: number, d: number, look: Look, openings: parts.Opening[], accent: number, sides = true): void {
  const r = ROUND, flat = w - 2 * r;
  parts.wall(b, flat, h, look, openings);
  for (const s of [-1, 1]) {
    // A quarter turn from the front to the side.
    b.at([s * (w / 2 - r), 0, -r], s > 0 ? 0 : -Math.PI / 2, () => b.lathe([[r, 0], [r, h]], 8, look, Math.PI / 2));
    b.at([(s * w) / 2, 0, -(d + r) / 2], (s * Math.PI) / 2, () => parts.wall(b, d - r, h, look, !sides || b.far || d < 5 ? [] : [{ outline: disc(0.36, -s * d * 0.12, h * 0.62, 16), lit: 0.5, bars: [1, 2], frame: accent }]));
  }
  b.at([0, 0, -d], Math.PI, () => parts.wall(b, w - 0.7, h, look, b.far || w < 5 ? [] : [-1, 1].map((s) => ({ outline: rectangle(0.9, 1.1, 0.05, s * w * 0.24, h * 0.56), lit: 0.5, bars: [2, 2] as [number, number], frame: accent, sill: true }))));
  b.at([0, h - 0.2, 0], 0, () => ring(b, w, d, 0.06, 0.2, look));
}
/** The ceiling, which stands out as a round cornice. */
function ring(b: Builder, w: number, d: number, grow: number, h: number, look: Look): void { b.at([0, 0, -d / 2], 0, () => b.box(w + grow * 2, h, d + grow * 2, { ...look, bevel: 0.07 }, ROUND + grow)); }
/** A low wall around a roof. */
function parapet(b: Builder, w: number, d: number, h: number, look: Look): void { b.at([0, 0, -d / 2], 0, () => b.slab(rectangle(w, d, ROUND), h, { ...look, bevel: 0.08 }, [rectangle(w - 0.5, d - 0.5, ROUND - 0.2)]), -Math.PI / 2); }

/** The house of the illustrations: a shop under an arch, terraces that step back, wings of red metal, blue pipes. */
export function townhouse(b: Builder, plan: Plan, ground: Ground): number {
  const { w, d, floors, high, hue, accent, open, step, seed } = plan, base = high * 1.32, look: Look = { color: hue, bevel: 0.05 };
  b.reseed(seed);
  const shop = ground !== 'home' && ground !== 'blind', wide = ground === 'arcade';
  // --- Ground floor
  const openings: parts.Opening[] = [];
  if (wide) { const count = Math.max(1, Math.round((w - 1.2) / 4)), aw = (w - 1.3) / count - 0.6; for (let k = 0; k < count; k++) openings.push({ outline: arch(aw, Math.min(base - 0.45, aw * 0.62 + 1.7), ((k + 0.5) / count - 0.5) * (w - 1.3), 0.02, Math.min(aw / 2, 1.7), 16), fill: 'open' }); }
  else if (shop) {
    const aw = w > 7.5 ? Math.min(w * 0.55, 6) : w - 2 * ROUND - 0.7;
    openings.push({ outline: arch(aw, base - 0.75, w > 7.5 ? -w * 0.055 : 0, 0.02, ground === 'garage' ? 0.55 : Math.min(1.5, aw * 0.3), 16), fill: 'open' });
    if (w > 7.5) openings.push({ outline: disc(0.42, w * 0.36, base * 0.6, 18), bars: [2, 2], frame: accent });
  } else if (ground === 'home') {
    openings.push({ outline: arch(1.15, 2.25, -w * 0.28, 0.02, 0.5, 10), fill: 'open' });
    for (let k = 0; k < Math.max(1, Math.round((w - 3) / 2.2)); k++) openings.push({ outline: arch(1.05, 1.35, -w * 0.28 + 2 + k * 2, 1.05, 0.3, 8), shutters: k % 2 ? undefined : accent, sill: true, box: b.random() < 0.6, frame: P.wood });
  }
  storey(b, w, base, d, look, openings, accent);
  const plinth = openings.filter((one) => Math.min(...one.outline.map(([, y]) => y)) < 0.7).map((one) => { const xs = one.outline.map(([x]) => x); return [Math.min(...xs) - 0.02, Math.max(...xs) + 0.02]; }).sort((p, q) => p[0] - q[0]);
  let from = -w / 2 + ROUND;
  for (const s of [-1, 1]) b.at([s * (w / 2 - ROUND), 0, -ROUND], s > 0 ? 0 : -Math.PI / 2, () => b.lathe([[ROUND + 0.045, 0], [ROUND + 0.045, 0.76], [ROUND, 0.78]], 8, { color: accent, wear: 0.15, ghost: true }, Math.PI / 2));
  for (const [a, c] of [...plinth, [w / 2 - ROUND, w / 2 - ROUND]]) { if (a - from > 0.12) b.at([(from + a) / 2, 0, 0], 0, () => b.slab(rectangle(a - from, 0.78, 0, 0, 0.39), 0.045, { color: accent, bevel: 0.02, wear: 0.15, ghost: true, front: true })); from = c; }
  if (openings[0]?.fill === 'open') {
    const xs = openings[0].outline.map(([x]) => x), cx = wide ? 0 : (Math.min(...xs) + Math.max(...xs)) / 2, ow = Math.max(...xs) - Math.min(...xs);
    if (ground === 'home') { b.at([cx, 0, -0.24], 0, () => door(b, 1.15, 2.25, accent)); } else b.at([wide ? 0 : cx, 0, -0.34], 0, () => room(b, wide ? w - 0.75 : Math.min(ow + 0.9, w - 0.75), base - 0.28, Math.min(d - 0.9, 4.2), ground));
    if (ground === 'bakery') b.at([cx, base - 0.42, 0.02], 0, () => parts.dome(b, ow + 0.8));
    if (ground === 'shop' || ground === 'cafe') b.at([cx, base - 0.55, 0.02], 0, () => parts.awning(b, ow + 0.5, 1.4, 0.6, ground === 'cafe' ? P.turquoise : P.red));
    if (ground === 'garage') b.at([cx, base - 0.33, 0.03], 0, () => parts.emblem(b, 'wrench', 2.7, 0.95));
    if (ground === 'post') b.at([cx, base - 0.3, 0.03], 0, () => parts.emblem(b, 'parcel', 1.5, 0.95));
    const head = HEADS[ground];
    if (head && ground !== 'garage' && ground !== 'post') b.at([-w / 2 + 0.62, base - 1.0, 0], 0, () => parts.hangingSign(b, head));
  }
  // --- Upper floors
  let y = base, back = 0, side = 0, top = w;
  for (let f = 1; f < floors; f++) {
    const shift = Math.min(step * (f === 1 ? 0.35 : 1) * b.between(0.7, 1.3), Math.max(0, d - back - 3.4)), before = back, narrow = f > 1 && b.random() < 0.45 ? w * b.between(0.62, 0.85) : top;
    if (narrow < top) side += (b.pick([-1, 1]) * (top - narrow)) / 2;
    const under = top;
    top = narrow;
    back += shift;
    const count = Math.max(1, Math.round((narrow / 2.7) * (0.55 + 0.65 * open))), list: parts.Opening[] = [], loggia = f > 1 && b.random() < 0.4;
    for (let k = 0; k < count; k++) {
      const x = ((k + 0.5) / count - 0.5) * (narrow - 1.2), ow = Math.min(1.5, narrow / count - 0.75), style = b.random();
      if (loggia) list.push({ outline: arch(Math.min(2.1, narrow / count - 0.5), high - 0.75, x, 0.12, 0.7, 12), bars: [2, 2], frame: P.wood });
      else if (style < 0.16) list.push({ outline: disc(0.48, x, high * 0.52, 18), bars: [2, 2], frame: accent });
      else if (style < 0.42) list.push({ outline: rectangle(ow, 1.5, 0.05, x, high * 0.52), fill: 'shutter', shutters: b.pick([accent, accent, P.chalk]) });
      else list.push({ outline: rectangle(ow, 1.45, 0.05, x, high * 0.52), shutters: b.random() < 0.4 && narrow / count > ow * 2.2 ? accent : undefined, sill: true, box: b.random() < 0.35, bars: [2, 3] });
    }
    b.at([side, y, -back], 0, () => storey(b, narrow, high, d - back, look, list, accent));
    if (shift > 0.4 || narrow < under) b.at([0, y, -before], 0, () => parapet(b, w - 0.04, d - before, 0.55, look));
    if (shift > 0.4) b.at([side, y, -before], 0, () => { if (shift > 1.1) b.at([0, 0.05, -0.56], 0, () => parts.bed(b, under * 0.8, 0.55, 0)); for (let k = 0; k < under / 2.4; k++) parts.vines(b, [b.between(-under / 2 + 0.5, under / 2 - 1.4), 0.55, 0.0], b.between(0.5, 1.2), b.between(0.6, 1.7)); });
    // A wing of red metal shades the terrace, on two pierced fins.
    if (!b.far && shift > 0.8 && b.random() < 0.75) b.at([side, y + high - 0.12, -back], 0, () => { const ww = narrow * 0.72; for (const s of [-1, 1]) b.at([s * (ww / 2 - 0.2), 0, 0], 0, () => parts.fin(b, Math.min(2.4, shift + 0.9), 0.75, 0.22, hue)); parts.wing(b, ww, Math.min(2.4, shift + 0.9), 0.75, accent); });
    else if (f === floors - 1 && b.random() < 0.5) b.at([side, y + high - 0.3, -back], 0, () => parts.awning(b, narrow * 0.5, 1.1, 0.4, accent, P.chalk));
    y += high;
  }
  // --- Roof
  b.at([0, y, 0], 0, () => {
    const depth = d - back;
    b.at([side, 0, -back], 0, () => parapet(b, top, depth, 0.5, look));
    if (b.far) return;
    const extra = b.random();
    if (extra < 0.4) b.at([side + top * 0.22, 0, -back - depth * 0.6], 0, () => parts.tank(b, Math.min(1, top * 0.12), 1.5, 0.7));
    else if (extra < 0.62) b.at([side - top * 0.22, 0, -back - depth * 0.6], b.random(), () => parts.windmill(b, 3.4, 0.95));
    else if (extra < 0.85) b.at([side, 0, -back - 0.7], 0, () => parts.bed(b, top * 0.7, 0.7, 0));
    for (let k = 0; k < 2; k++) b.at([side + b.between(-0.35, 0.35) * top, 0, -back - depth * b.between(0.35, 0.8)], 0, () => b.lathe([[0.16, 0], [0.16, 0.8], [0.26, 0.85], [0.26, 0.93], [0.12, 1.05], [0, 1.08]], 10, { color: P.rust, kind: 'metal', ghost: true }));
  });
  // --- What brings the water
  if (!b.far) {
    const x = w / 2 - 0.62, z = 0.22, turnY = base + 0.35;
    b.at([0, 0, 0], 0, () => parts.pipe(b, floors > 1 ? [[x, 0.05, z], [x, turnY - 1.35, z], [x - 0.8, turnY - 1.35, z], [x - 0.8, turnY + 0.5, z], [x - 0.8, turnY + 0.5, -0.5]] : [[x, 0.05, z], [x, base - 0.4, z], [x, base - 0.4, -0.3]], 0.12));
    if (b.random() < 0.5) parts.pipe(b, [[-w / 2 + 0.3, base - 0.5, z + 0.05], [-w * 0.1, base - 0.5, z + 0.05], [-w * 0.1, base + 0.5, z + 0.05], [-w * 0.1, base + 0.5, -0.3]], 0.1);
  }
  return y;
}

export function door(b: Builder, w: number, h: number, tint: number): void {
  b.slab(arch(w - 0.04, h - 0.02, 0, 0, w * 0.43, 10), 0.07, { color: tint, kind: 'wood', bevel: 0.02 }, [disc(0.2, 0, h * 0.68, 16)]);
  b.at([0, 0, 0.02], 0, () => b.slab(disc(0.2, 0, h * 0.68, 16), 0.02, { color: P.glass, kind: 'glass', glow: 0.8, bevel: 0, front: true, ghost: true }));
  b.slab(disc(0.27, 0, h * 0.68, 18), 0.1, { color: P.gold, kind: 'metal', bevel: 0.02, ghost: true, fine: true }, [disc(0.195, 0, h * 0.68, 16)]);
  b.at([w * 0.33, h * 0.42, 0.1], 0, () => b.lathe([[0, -0.05], [0.05, -0.03], [0.05, 0.03], [0, 0.05]], 8, { color: P.gold, kind: 'metal', ghost: true, fine: true }));
}

// --- The relay, and the works of the water ----------------------------------------------------------------------

/** The leaf over the pumps: turquoise above, copper below, on one bent stalk pierced with a hole. */
export function canopy(b: Builder, long = 13, wide = 7): void {
  const half = (t: number) => (wide / 2) * Math.sin(Math.PI * (0.13 + 0.87 * t) ** 0.72) ** 0.85 + 0.05;
  const spine = (t: number): P2 => [-long * 0.28 + t * long, 4.3 + 1.35 * Math.sin(t * Math.PI * 0.62) + 0.5 * t * t];
  const form = (u: number, v: number): P3 => { const [x, y] = spine(u), s = v * 2 - 1, w = half(u); return [x, y - 0.95 * Math.abs(s) ** 1.8 * Math.min(1, (w * 2.2) / wide) + 0.03 * Math.abs(Math.sin(u * 11 * Math.PI)), -s * w]; };
  b.sheet((u, v) => form(u, v), 44, 14, 0.09, { color: P.turquoise, kind: 'metal', wear: 0.1 }, { color: P.copper, kind: 'metal', wear: 0.15 });
  // Its veins, below.
  b.tube(Array.from({ length: 22 }, (_, k) => { const [x, y, z] = form(0.01 + (k / 21) * 0.98, 0.5); return [x, y - 0.14, z]; }), (t) => 0.13 * (1 - 0.7 * t), 7, { color: P.rust, kind: 'metal' });
  for (let k = 1; k < 9; k++) for (const s of [0, 1]) b.tube(Array.from({ length: 8 }, (_, n) => { const t = n / 7, [x, y, z] = form(Math.min(0.985, 0.08 + k * 0.095 + t * 0.07), 0.5 + (s ? 0.5 : -0.5) * t * 0.98); return [x, y - 0.12, z]; }), 0.035, 5, { color: P.rust, kind: 'metal', ghost: true, fine: true });
  // The stalk.
  const at: P2[] = [[-0.75, 0], [0.55, 0], [0.42, 1.6], [0.72, 3.1], [1.9, 4.35], [2.9, 4.95], [-1.7, 4.8], [-1.55, 4.2], [-1.0, 2.6]];
  b.at([-long * 0.2, 0, -0.28], 0, () => {
    b.slab(at, 0.56, { color: P.copper, kind: 'metal', bevel: 0.09, wear: 0.05 }, [Array.from({ length: 20 }, (_, k) => { const a = (k / 20) * Math.PI * 2; return [-0.12 + 0.36 * Math.cos(a) + 0.13 * Math.sin(a), 3.35 + 0.6 * Math.sin(a)] as P2; })]);
    b.at([-0.1, 0, 0.28], 0, () => b.box(2.2, 0.42, 1.5, { color: P.cream, bevel: 0.08 }, 0.35));
    b.at([-0.1, 0.4, 0], 0, () => b.slab([[-0.72, 0], [0.66, 0], [0.55, 0.85], [-0.78, 0.85]], 0.58, { color: P.chalk, bevel: 0.05, ghost: true }));
  });
}

/** Low, rounded, with a red belt: the garage of the relay. Its ends are half circles. */
export function lowGarage(b: Builder, w = 13, d = 6.5, h = 3.4, hue: number = P.cream): void {
  const look: Look = { color: hue, bevel: 0.06 }, r = d / 2, straight = w - d;
  const doors: parts.Opening[] = [{ outline: rectangle(4.2, 2.75, 0.12, straight * 0.12, 1.39), fill: 'open' }, { outline: rectangle(2.7, 1.3, 0.05, -straight * 0.36, 1.75), bars: [4, 2], frame: P.iron, sill: true }];
  parts.wall(b, straight, h, look, doors);
  b.at([0, 0, -d], Math.PI, () => parts.wall(b, straight, h, look, []));
  // Round ends, in narrow panels.
  const parts8 = 9;
  for (const s of [-1, 1]) for (let k = 0; k < parts8; k++) {
    const a = ((k + 0.5) / parts8) * Math.PI, pw = 2 * r * Math.sin(Math.PI / parts8 / 2) + 0.09;
    b.at([s * (straight / 2 + Math.sin(a) * r * Math.cos(Math.PI / parts8 / 2)), 0, -r + Math.cos(a) * r * Math.cos(Math.PI / parts8 / 2)], s * a, () => parts.wall(b, pw, h, { ...look, bevel: 0 }, k === 3 || k === 5 ? [{ outline: disc(0.3, 0, 1.9, 14), bars: [1, 1], frame: P.red }] : [], 0.3));
  }
  const ring = (grow: number): P2[] => { const out: P2[] = []; for (const s of [1, -1]) for (let k = 0; k <= 16; k++) { const a = s > 0 ? -Math.PI / 2 + (k / 16) * Math.PI : Math.PI / 2 + (k / 16) * Math.PI; out.push([s * (straight / 2) + Math.cos(a) * (r + grow), r + Math.sin(a) * (r + grow)]); } return out; };
  b.at([0, h, 0], 0, () => b.slab(ring(0.38), 0.24, { color: hue, bevel: 0.1 }), -Math.PI / 2);
  b.at([0, h + 0.24, 0], 0, () => b.slab(ring(0.1), 0.2, { color: P.red, bevel: 0.05 }), -Math.PI / 2);
  // The belt.
  b.at([0, h - 0.62, 0], 0, () => b.slab(ring(0.035), 0.3, { color: P.red, ghost: true, bevel: 0.02, wear: 0.1 }, []), -Math.PI / 2);
  for (const [x, long] of [[-straight * 0.34, straight * 0.3], [straight * 0.42, straight * 0.14]]) b.at([x, 0, 0], 0, () => b.slab(rectangle(long, 0.85, 0, 0, 0.42), 0.04, { color: P.red, wear: 0.2, ghost: true, front: true }));
  b.at([straight * 0.12, 0, -0.32], 0, () => room(b, 6.5, h - 0.65, d - 1.1, 'garage'));
  b.at([-straight * 0.36 - 2.3, 1.75, 0.02], 0, () => parts.mark(b, 'leaf', 1.15, P.green));
  b.at([straight * 0.43, 1.85, 0.03], 0, () => { b.slab(rectangle(1.7, 0.09, 0, 0, 0.42), 0.05, { color: P.iron, kind: 'metal', ghost: true }); for (let k = 0; k < 4; k++) b.at([(k - 1.5) * 0.38, 0, 0.03], 0, () => b.slab([[-0.045, -0.35], [0.045, -0.35], [0.045, 0.25], [0.11, 0.38], [0.045, 0.38], [0, 0.3], [-0.045, 0.38], [-0.11, 0.38], [-0.045, 0.25]], 0.03, { color: P.chalk, kind: 'metal', bevel: 0.008, ghost: true, fine: true })); });
}

/** Half buried under its planted roof, a round door on the side and a sheaf of gilded metal on top. */
export function burrow(b: Builder, w = 10, h = 4.3, d = 8, look: { hue?: number; ear?: boolean; planted?: boolean; torn?: number; /** Without its awning, drawn apart. */ bare?: boolean } = {}): void {
  const { hue = P.cream, ear = true, planted = true, torn = 0, bare = false } = look, front = (x: number) => h * Math.max(0, 1 - Math.abs((x * 2) / w) ** 2.6) ** 0.62;
  const outline: P2[] = [[-w / 2, 0], [w / 2, 0]];
  for (let k = 1; k < 26; k++) { const x = w / 2 - (k / 26) * w; outline.push([x, front(x)]); }
  const bay = (grow = 0): P2[] => { const x0 = -w * 0.34 - grow, x1 = w * 0.16 + grow, ring: P2[] = [[x0, 0.55 - grow], [x1, 0.55 - grow], [x1, 2.35 + grow]]; for (let k = 1; k < 10; k++) { const t = k / 10, x = x1 + (x0 - x1) * t; ring.push([x, Math.min(front(x) - 0.62, 2.35 + 0.6 * Math.sin(t * Math.PI)) + grow]); } ring.push([x0, 1.35 + grow]); return ring; };
  const gate = arch(1.35, 2.3, w * 0.3, 0.02, 0.66, 12);
  b.at([0, 0, -0.45], 0, () => b.slab(outline, 0.45, { color: hue, bevel: 0.1 }, [bay(), gate]));
  // The shell behind the front goes down into the sand.
  b.sheet((u, v) => { const x = (0.5 - u) * w * 1.02, back = v * d, low = 1 - v ** 2.4; return [x * (1 - 0.18 * v), Math.max(-0.4, front(x * 0.985) * low - 0.05) - 0.25 * v, -0.2 - back]; }, 30, 12, 0.25, { color: planted ? 0xbb9a5f : hue, kind: planted ? 'stone' : 'plaster' });
  b.at([-w * 0.06, 0, -0.42], 0, () => room(b, w * 0.6, Math.min(2.9, h - 1), d * 0.42, 'bakery'));
  b.at([0, 0, -0.3], 0, () => { const ring = bay(0.001); parts.glazing(b, ring, { bars: [6, 3], clear: true, frame: P.wood }); });
  b.at([w * 0.3, 0, -0.2], 0, () => door(b, 1.35, 2.3, P.red));
  if (!bare) b.at([-w * 0.09, 2.95, 0.02], 0, () => parts.awning(b, w * 0.47, 1.25, 0.55, P.red, P.white, torn));
  b.at([w * 0.3 - 1.25, 2.6, 0.02], 0, () => { b.box(0.22, 0.3, 0.2, { color: 0xffd9a0, kind: 'lamp', glow: 1, ghost: true, fine: true }); b.lamp([0, 0.1, 0.45], 7, 0.9); });
  b.at([w * 0.42, 0, 0.45], 0, () => parts.pot(b, [0, 0, 0], 0.6, 'cactus'));
  if (planted) for (let k = 0; k < 60; k++) { const x = b.between(-0.46, 0.46) * w, v = b.between(0.05, 0.6), y = front(x * 0.985) * (1 - v ** 2.4) - 0.05 - 0.25 * v; if (b.random() < 0.35) parts.agave(b, [x * (1 - 0.18 * v), y, -0.2 - v * d], b.between(0.45, 0.95)); else parts.tuft(b, [x * (1 - 0.18 * v), y, -0.2 - v * d], b.between(0.3, 0.6), b.pick([P.sage, P.lime, P.green]), b.random() < 0.2 ? P.flower : 0); }
  if (planted) for (const x of [-w * 0.42, -w * 0.3, w * 0.12, w * 0.4]) parts.vines(b, [x, front(x + 0.4) - 0.03, 0.0], 0.9, b.between(0.5, 1.4));
  if (ear) b.at([w * 0.12, h - 0.15, -0.5], 0, () => wheat(b, 5.2));
}
export function wheat(b: Builder, long = 5): void {
  const stem = curve([[0, -0.4, 0], [0.25, long * 0.14, 0], [long * 0.22, long * 0.32, 0], [long * 0.62, long * 0.5, 0], [long, long * 0.6, 0]], 24);
  b.tube(stem, (t) => long * 0.016 * (1 - 0.6 * t), 7, { color: P.copper, kind: 'metal' });
  for (let k = 0; k < 9; k++) for (const s of k === 8 ? [0] : [-1, 1]) {
    const [x, y] = stem[Math.min(24, 11 + Math.floor(k * 1.55))], a = 0.32 + s * 0.5;
    b.at([x, y, 0], 0, () => b.at([0, 0, 0], 0, () => b.sheet((u, v) => { const w = Math.sin(Math.PI * Math.min(1, v * 0.92 + 0.06)) ** 0.7; return [v * long * 0.2, (u - 0.5) * long * 0.085 * w, long * 0.026 * w * Math.cos((u - 0.5) * Math.PI)]; }, 5, 7, 0.03, { color: P.gold, kind: 'metal', wear: -0.2, glow: 0.04 }), 0, a));
  }
}

/** A cup that gathers the dew, on a trunk. The great one of La Corolle is the same, forty times as tall as Pete. */
export function collector(b: Builder, tall = 9, r = 3.2, cups = 1): void {
  const cup = (radius: number) => {
    b.lathe([[radius * 0.07, 0], [radius * 0.2, radius * 0.1], [radius * 0.5, radius * 0.36], [radius * 0.82, radius * 0.8], [radius, radius * 1.18], [radius * 0.96, radius * 1.18], [radius * 0.79, radius * 0.85], [radius * 0.47, radius * 0.43], [0, radius * 0.2]], Math.max(20, Math.round(radius * 4)), { color: P.turquoise, kind: 'metal', wear: 0.12 });
    const ribs = 12;
    for (let k = 0; k < ribs; k++) { const a = (k / ribs) * Math.PI * 2; b.tube([[radius * 0.2, radius * 0.08], [radius * 0.51, radius * 0.34], [radius * 0.83, radius * 0.78], [radius * 1.01, radius * 1.18]].map(([p, y]) => [Math.sin(a) * p, y, Math.cos(a) * p] as P3), radius * 0.014 + 0.02, 5, { color: P.rust, kind: 'metal', ghost: true }); }
  };
  if (cups === 1) {
    b.lathe([[r * 0.26, 0], [r * 0.2, tall * 0.05], [r * 0.11, tall * 0.25], [r * 0.085, tall * 0.6], [r * 0.11, tall * 0.92], [r * 0.16, tall]], 14, { color: P.chalk });
    b.at([0, tall - 0.05, 0], 0, () => cup(r));
    return;
  }
  // A trunk of pale concrete that opens into branches.
  b.lathe([[r * 0.62, 0], [r * 0.46, tall * 0.03], [r * 0.34, tall * 0.1], [r * 0.25, tall * 0.28], [r * 0.21, tall * 0.5], [r * 0.24, tall * 0.62], [r * 0.34, tall * 0.7], [0, tall * 0.72]], 30, { color: P.chalk });
  for (let k = 0; k < cups; k++) {
    const middle = k === cups - 1 && cups > 4, a = (k / (middle ? 1 : cups > 4 ? cups - 1 : cups)) * Math.PI * 2, out = middle ? 0 : r * 1.22, y = middle ? tall * 1.02 : tall * (0.86 + 0.04 * (k % 2)), size = middle ? r * 0.62 : r * 0.78;
    b.tube(curve([[Math.sin(a) * r * 0.12, tall * 0.6, Math.cos(a) * r * 0.12], [Math.sin(a) * out * 0.35, tall * 0.72, Math.cos(a) * out * 0.35], [Math.sin(a) * out * 0.8, y - tall * 0.05, Math.cos(a) * out * 0.8], [Math.sin(a) * out, y + 0.05, Math.cos(a) * out]], 16), (t) => r * (0.13 - 0.065 * t), 12, { color: P.chalk });
    b.at([Math.sin(a) * out, y, Math.cos(a) * out], a, () => cup(size), middle ? 0 : 0.2);
  }
  b.tube([[0, tall * 0.7, 0], [0, tall * 1.55, 0]], (t) => r * 0.025 * (1 - 0.8 * t), 6, { color: P.rust, kind: 'metal' });
}

/** A tunnel of glass over beds of green. */
export function greenhouse(b: Builder, long = 14, w = 6, h = 3.6): void {
  const bays = Math.round(long / 1.8), half = (t: number): P2 => [Math.cos(t * Math.PI) * (w / 2), 0.6 + Math.sin(t * Math.PI) ** 0.85 * (h - 0.6)];
  for (const s of [-1, 1]) b.at([(s * w) / 2, 0, 0], Math.PI / 2, () => b.box(long, 0.7, 0.3, { color: P.cream, bevel: 0.05 }));
  for (let k = 0; k <= bays; k++) { const z = -long / 2 + (k * long) / bays; b.tube(Array.from({ length: 17 }, (_, n) => { const [x, y] = half(n / 16); return [x, y, z]; }), k % 3 ? 0.035 : 0.06, 6, { color: P.sea, kind: 'metal', ghost: true }); }
  for (let n = 1; n < 8; n++) { const [x, y] = half(n / 8); b.tube([[x, y, -long / 2], [x, y, long / 2]], 0.022, 5, { color: P.sea, kind: 'metal', ghost: true, fine: true }); }
  b.stopTunnel(half, long);
  for (const x of [-w * 0.27, w * 0.27]) b.at([x, 0, 0], Math.PI / 2, () => { parts.trough(b, long - 1.6, w * 0.26, P.stone, 0.5); for (let k = 0; k < long * 5; k++) { const at: P3 = [b.between(-0.5, 0.5) * (long - 2), 0.48, b.between(-0.1, 0.1) * w]; if (k % 5) parts.tuft(b, at, b.between(0.5, 1), b.pick([P.green, P.lime]), k % 3 === 0 ? P.red : 0); else parts.agave(b, at, 0.8, P.green, P.lime); } });
  for (let k = 0; k < 3; k++) parts.pendant(b, [0, h - 0.05, -long * 0.33 + k * long * 0.33], 0.35, 0.8, 7);
  for (const s of [-1, 1]) b.at([0, 0, (s * long) / 2], s < 0 ? Math.PI : 0, () => b.slab(Array.from({ length: 17 }, (_, n) => { const [x, y] = half(n / 16); return [x, y] as P2; }).concat([[-w / 2, 0], [w / 2, 0]] as P2[]), 0.12, { color: P.cream, bevel: 0.04 }, [arch(1.7, 2.5, 0, 0.01, 0.8, 12)]));
}

/** Stalls under sails, around a well-head. */
export function market(b: Builder, w = 12, d = 9): void {
  const high = 4.2;
  for (const x of [-w / 2, 0, w / 2]) for (const z of [-d / 2, d / 2]) b.at([x, 0, z], 0, () => { b.box(0.55, 0.35, 0.55, { color: P.stone, kind: 'stone', bevel: 0.05 }); b.lathe([[0.13, 0.3], [0.09, high * 0.5], [0.12, high - 0.35], [0.3, high - 0.05], [0.34, high]], 10, { color: P.turquoise, kind: 'metal' }); });
  for (const [k, x] of [-w / 4, w / 4].entries()) parts.cloth(b, [[x - w / 4, high, -d / 2], [x + w / 4, high, -d / 2], [x + w / 4, high, d / 2], [x - w / 4, high, d / 2]], 0.8, k ? P.gold : P.red);
  for (let k = 0; k < 6; k++) b.at([(k % 3 - 1) * w * 0.3, 0, (k < 3 ? -1 : 1) * d * 0.27], k < 3 ? 0 : Math.PI, () => {
    b.box(2.4, 0.75, 1, { color: b.pick([P.sea, P.red, P.wood]), kind: 'wood', bevel: 0.03 });
    b.at([0, 0.8, 0.05], 0.0, () => b.slab(rectangle(2.6, 1.15), 0.05, { color: P.plank, kind: 'wood' }), -Math.PI / 2 + 0.16);
    for (let n = 0; n < 4; n++) b.at([-0.9 + n * 0.6, 0.86, 0], b.between(-0.1, 0.1), () => parts.crate(b, 0.5, b.pick([P.gold, P.red, P.lime, P.clay, 0x7d3a63])));
  });
  for (const x of [-w / 4, w / 4]) parts.pendant(b, [x, high - 0.7, 0], 0.4, 1.2, 8);
}
export function fountain(b: Builder, r = 3): void {
  b.lathe([[r, 0], [r, 0.55], [r + 0.12, 0.6], [r + 0.12, 0.72], [r - 0.3, 0.72], [r - 0.36, 0.6], [r - 0.36, 0.12], [0, 0.1]], 30, { color: P.stone, kind: 'stone' });
  b.at([0, 0.5, 0], 0, () => b.slabRound(r - 0.34, { color: 0x2f7577, kind: 'water', ghost: true, front: true, bevel: 0 }));
  b.lathe([[0.5, 0.1], [0.34, 0.5], [0.2, 1.3], [0.28, 1.75], [0.5, 1.95]], 14, { color: P.chalk });
  b.at([0, 1.85, 0], 0, () => { for (let k = 0; k < 7; k++) b.at([0, 0, 0], (k / 7) * Math.PI * 2, () => b.sheet((u, v) => { const w = Math.sin(Math.PI * Math.min(1, v * 0.8 + 0.18)); return [(0.5 - u) * 1.15 * w, 0.05 + 0.75 * v - 0.55 * v * v + 0.14 * (2 * u - 1) ** 2, 0.15 + v * 1.45]; }, 4, 8, 0.03, { color: P.turquoise, kind: 'metal' }, { color: P.copper, kind: 'metal' })); parts.bud(b, 0.3); });
}
export function warehouse(b: Builder, w = 16, d = 11, h = 5.6, hue: number = P.sand): void {
  const look: Look = { color: hue, bevel: 0.05 }, teeth = 3;
  parts.wall(b, w, h, look, [{ outline: rectangle(4.4, 3.9, 0.06, -w * 0.22, 1.97), fill: 'open' }, { outline: rectangle(4.4, 3.9, 0.06, w * 0.17, 1.97), fill: 'shutter', shutters: P.turquoise }, { outline: disc(0.55, w * 0.41, h * 0.66, 18), frame: P.red }]);
  b.at([0, 0, -d], Math.PI, () => parts.wall(b, w, h, look, [-1, 0, 1].map((k) => ({ outline: rectangle(2.6, 1, 0.05, k * w * 0.28, h * 0.68), bars: [4, 1], frame: P.iron }))));
  for (const s of [-1, 1]) b.at([(s * w) / 2, 0, -d / 2], (s * Math.PI) / 2, () => parts.wall(b, d, h, look, [{ outline: arch(2.2, 2.4, 0, 1.4, 0.8), bars: [3, 3], frame: P.iron }]));
  b.at([-w * 0.22, 0, -0.32], 0, () => room(b, 7, h - 0.7, d - 1, 'arcade'));
  // Sheds that gather the water toward one gutter.
  for (let k = 0; k < teeth; k++) b.at([-w / 2 + ((k + 0.5) * w) / teeth, h, -d / 2], 0, () => { const tw = w / teeth; b.sheet((u, v) => [(0.5 - u) * tw, 0.15 + 1.7 * u ** 1.25, (v - 0.5) * (d + 0.6)], 10, 6, 0.08, { color: P.red, kind: 'metal' }, { color: P.wood, kind: 'wood' }); b.at([-tw / 2 + 0.05, 0, 0], -Math.PI / 2, () => b.at([0, 0.85, 0], 0, () => parts.glazing(b, rectangle(d - 0.4, 1.45), { bars: [8, 1], frame: P.sea, lit: 1 }))); });
  parts.pipe(b, [[w / 2 - 0.5, h - 0.1, 0.25], [w / 2 - 0.5, 1.6, 0.25], [w / 2 + 1.5, 1.6, 0.25], [w / 2 + 1.5, 1.6, -1.2]], 0.17);
  b.at([w / 2 + 1.7, 0, -2.4], 0, () => parts.tank(b, 1.2, 2.1, 0.7));
  b.at([-w * 0.22, h - 0.75, 0.03], 0, () => parts.emblem(b, 'parcel', 1.9, 1.15));
  b.box(w + 1, 0.35, 0.01, { ...look, ghost: true, fine: true });
  b.at([-w * 0.02, 0, 0.9], 0.3, () => parts.crate(b, 0.9)); b.at([0.35, 0, 1.6], 0.8, () => parts.crate(b, 0.7, P.lime));
}
/** Raised above the roofs, with a stair around it: seen from far away. */
export function waterTower(b: Builder, tall = 11, r = 2.6): void {
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a), c = ((k + 1) / 6) * Math.PI * 2; b.tube([[x * r * 1.15, 0, z * r * 1.15], [x * r * 0.8, tall, z * r * 0.8]], 0.14, 8, { color: P.rust, kind: 'metal' }); for (let n = 0; n < 3; n++) { const p = 1.15 - 0.35 * (n / 3), q = 1.15 - 0.35 * ((n + 1) / 3); b.tube([[x * r * p, (tall * n) / 3, z * r * p], [Math.sin(c) * r * q, (tall * (n + 1)) / 3, Math.cos(c) * r * q]], 0.035, 5, { color: P.rust, kind: 'metal', ghost: true }); } }
  b.at([0, tall, 0], 0, () => {
    b.lathe([[0, -1.1], [r * 0.45, -0.85], [r * 0.9, 0], [r * 0.98, 0.15], [r, 2.4], [r * 1.05, 2.45], [r * 1.05, 2.6], [r * 0.96, 2.62]], 28, { color: P.turquoise, kind: 'metal', wear: 0.1 });
    for (let k = 0; k < 8; k++) b.at([0, 2.5, 0], (k / 8) * Math.PI * 2, () => b.sheet((u, v) => { const w = Math.sin(Math.PI * Math.min(1, 0.32 + v * 0.66)); return [(0.5 - u) * r * 0.86 * w, v * 1.5 - 0.35 * v * v, r * 0.97 - v * v * r * 0.35 + 0.1 * Math.cos((u - 0.5) * Math.PI)]; }, 4, 6, 0.04, { color: k % 2 ? P.turquoise : P.sea, kind: 'metal' }, { color: P.copper, kind: 'metal' }));
    b.lathe([[r * 1.0, -0.1], [r * 1.42, -0.1], [r * 1.42, 0.02], [r * 1.0, 0.02]], 24, { color: P.wood, kind: 'wood' });
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; b.tube([[Math.sin(a) * r * 1.38, 0, Math.cos(a) * r * 1.38], [Math.sin(a) * r * 1.38, 0.9, Math.cos(a) * r * 1.38]], 0.022, 5, { color: P.rust, kind: 'metal', ghost: true, fine: true }); }
    b.lathe([[r * 1.36, 0.88], [r * 1.4, 0.88], [r * 1.4, 0.94], [r * 1.36, 0.94]], 24, { color: P.rust, kind: 'metal', ghost: true });
  });
  parts.pipe(b, [[0, tall - 0.9, 0], [0, 0.6, 0], [r * 1.6, 0.6, 0]], 0.2);
  b.at([0, 0, r * 1.42], 0, () => parts.ladder(b, tall));
}
