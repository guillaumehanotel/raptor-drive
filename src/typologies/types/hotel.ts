import { tinted } from '../../architecture/clay/masonry';
import { archway, box, cylinder, ellipsoid, outline, prism, type Shape } from '../../architecture/clay/sdf';
import { curve, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { boards, foliage, HUE, lantern, pot, valve } from '../../quarter/fittings';
import { roofing, rope } from '../../quarter/parts-b';
import { boots, drift } from '../../quarter/parts-d';
import { rug, stool, watering } from '../../quarter/parts-e';
import { bleached, type Own, type Typology } from '../design';
import { vine } from '../front';
import { bar, block, boiler, cabin, dish, flight, pipe, reach, sheeting, Shell, slabs, stubs } from '../shell';

const TAU = Math.PI * 2;
const tileOf = (own: Own): number => (own.dress.roof === HUE.copper || own.dress.roof === 0x5a9c86 ? (own.alive ? HUE.tile : 0xb08068) : own.dress.roof);
const hue = (own: Own, color: number): number => (own.alive ? color : bleached(color, 0.45));

/** The bell of straw that makes the night, over who sleeps. */
function bell(b: Builder, r: number, h: number, color: number, band: number): void {
  const at = (t: number): number => r * (1 - 0.1 * t) * Math.sqrt(Math.max(0, 1 - (t * 0.96) ** 2.4)) + 0.02, tilt = b.random() < 0.3 ? b.between(0.1, 0.22) : 0;
  // Whoever is long sticks out.
  for (let k = 0; k < 5; k++) b.blade([0, 0.02, 0], b.random() * TAU, b.between(0.02, 0.2), r * b.between(1.25, 1.6), 0.13, 0.5, HUE.leaf, HUE.young, 2);
  b.at([0, tilt * r * 0.6, 0], b.random() * TAU, () => {
    b.lathe([...Array.from({ length: 9 }, (_, k): [number, number] => [at(k / 8) * (k % 2 ? 1 : 0.95), (k / 8) * h]), [0, h]], 12, { color: tinted(b, color, 0.16), kind: 'straw' });
    b.lathe([[at(0.24) + 0.012, h * 0.2], [at(0.3) + 0.03, h * 0.25], [at(0.36) + 0.012, h * 0.34]], 12, { color: band, kind: 'cloth', ghost: true });
    b.tube(curve([[-0.06, h - 0.02, 0], [-0.05, h + 0.1, 0], [0.05, h + 0.1, 0], [0.06, h - 0.02, 0]], 5), 0.016, 4, { color: 0x8a5a34, kind: 'straw', ghost: true });
  }, tilt);
}
type Night = 'bell' | 'asleep' | 'tucked' | 'open';
/** A bed of this town: a tub of boards, earth, a head board. Its foot toward +z, on y = 0. */
function bed(b: Builder, own: Own, w: number, long: number, night: Night): void {
  const h = 0.32, wood = (): Look => ({ color: tinted(b, own.alive ? 0x8c5a38 : 0x9a8468, 0.12), kind: 'wood', wear: 0.2, bevel: 0.012 });
  for (const s of [-1, 1]) b.at([(s * w) / 2, 0.03, 0], 0, () => b.box(0.045, 0.27, long, wood())); for (const y of [0.03, 0.17]) b.at([0, y, long / 2], 0, () => b.box(w + 0.04, 0.13, 0.045, wood()));
  for (const s of [-1, 1]) for (const z of [-1, 1]) b.at([(s * w) / 2, 0, (z * long) / 2], 0, () => b.lathe([[0.045, 0], [0.036, h + (z < 0 ? 0.42 : 0.1)], [0.056, h + (z < 0 ? 0.47 : 0.15)], [0, h + (z < 0 ? 0.53 : 0.2)]], 5, wood()));
  b.at([0, h - 0.04, -long / 2], 0, () => b.slab([[-w / 2, 0], [w / 2, 0], [w / 2, 0.3], [w * 0.3, 0.42], [0, 0.48], [-w * 0.3, 0.42], [-w / 2, 0.3]], 0.04, wood()));
  b.sheet((u, v) => [(u - 0.5) * (w - 0.04), h - 0.07 + 0.07 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) + 0.012 * Math.sin(u * 17 + v * 23), (v - 0.5) * (long - 0.04)], 4, 5, 0.01, { color: own.alive ? 0x4e3325 : 0xa98a66, kind: 'sand', ghost: true, front: true });
  if (night === 'bell') b.at([0, h - 0.02, -long * 0.12], 0, () => bell(b, w * 0.47, w * 0.98, 0xc79a56, b.pick([own.dress.cloth[0], own.dress.door, HUE.chevron, HUE.ivory])));
  if (night === 'asleep') {
    // A tuft of leaves out of the earth, a night-cap on it.
    const n = 7, tall = w * 0.8, cap = b.pick([own.dress.cloth[0], 0x5f7fa0, HUE.chevron, own.dress.door]); for (let k = 0; k < n; k++) b.blade([0, h - 0.02, -long * 0.16], (k / n) * TAU + b.between(-0.2, 0.2), b.between(0.35, 0.75), tall * b.between(0.8, 1.1), 0.12, 0.8, HUE.leaf, HUE.young, 3);
    b.at([0.02, h + tall * 0.3, -long * 0.16], b.between(-0.5, 0.5), () => { b.lathe([[w * 0.17, 0], [w * 0.18, 0.05], [w * 0.15, 0.06], [w * 0.1, w * 0.26], [0, w * 0.36]], 10, { color: cap, kind: 'cloth', ghost: true }); b.at([0, w * 0.33, 0], 0, () => b.tube(curve([[0, 0, 0], [0.06, 0.05, 0.02], [0.14, -0.05, 0.04]], 6), (t) => 0.035 * (1 - t * 0.6), 6, { color: cap, kind: 'cloth', ghost: true })); b.at([0.15, w * 0.33 - 0.08, 0.04], 0, () => b.lathe([[0, -0.03], [0.035, 0], [0, 0.03]], 7, { color: HUE.ivory, kind: 'cloth', ghost: true })); }, 0, 0.12);
  }
  if (night === 'tucked') {
    const wool = [own.dress.cloth[0], HUE.ivory, HUE.chevron, own.dress.cloth[0], HUE.ivory].map((c) => (own.alive ? c : bleached(c, 0.3)));
    for (let k = 0; k < 5; k++) b.sheet((u, v) => { const t = (k + v) / 5, s = (u - 0.5) * 2, side = Math.max(0, Math.abs(s) - 0.78) / 0.22, end = Math.max(0, (t - 0.86) / 0.14); return [Math.sign(s) * Math.min(1, Math.abs(s) / 0.78) * (w / 2 + 0.035), h + 0.09 * (1 - Math.min(1, Math.abs(s) / 0.78) ** 4) * (1 - end) - Math.max(side, end) * 0.17 + 0.03, -long * 0.18 + (long * 0.68 + 0.05) * Math.min(1, t / 0.86)]; }, 12, 2, 0.025, { color: wool[k], kind: 'cloth', ghost: true });
    b.at([0, h + 0.05, -long * 0.33], 0, () => b.lathe([[0, -0.06], [w * 0.3, -0.045], [w * 0.36, 0], [w * 0.3, 0.05], [0, 0.065]], 12, { color: 0xf1e8d6, kind: 'cloth', ghost: true }));
  }
}
/** Water at ten: a rose under the ceiling, its chain for the hand that comes round. */
function shower(b: Builder, drop: number): void {
  b.tube([[0, 0, 0], [0, -drop, 0]], 0.03, 7, { color: HUE.water, kind: 'metal', ghost: true });
  b.at([0, -drop, 0], 0, () => b.lathe([[0, -0.03], [0.15, -0.02], [0.155, 0.0], [0.05, 0.07], [0.03, 0.11]], 14, { color: HUE.brass, kind: 'metal', ghost: true }));
  b.tube([[0.12, -drop + 0.1, 0], [0.12, -drop - 0.45, 0]], 0.007, 4, { color: HUE.iron, kind: 'metal', ghost: true }); b.at([0.12, -drop - 0.5, 0], 0, () => b.lathe([[0, -0.05], [0.035, -0.03], [0.035, 0.03], [0, 0.05]], 8, { color: 0xf0b81e, kind: 'metal', ghost: true }));
}
/** The moon over a tub, on its iron: whoever cannot read sleeps too. */
function moon(b: Builder, own: Own, out: number, size: number): void {
  bar(b, [0, 0.2, -0.05], [0, 0.24, out + size * 0.6], 0.05, 0.05, { color: HUE.iron, kind: 'metal' }); b.tube(curve([[0, -0.35, 0], [0, -0.05, out * 0.35], [0, 0.18, out * 0.8]], 7), 0.016, 5, { color: HUE.iron, kind: 'metal' });
  const crescent: P2[] = []; for (let k = 0; k <= 16; k++) { const a = 0.75 + (k / 16) * (TAU - 1.5); crescent.push([Math.cos(a) * size, Math.sin(a) * size]); } for (let k = 16; k >= 0; k--) { const a = 1.02 + (k / 16) * (TAU - 2.04); crescent.push([Math.cos(a) * size * 0.8 + size * 0.34, Math.sin(a) * size * 0.8]); }
  b.at([0, 0.2 - size - 0.12, out], Math.PI / 2, () => { b.slab(crescent, 0.06, { color: hue(own, 0xe0b23e), kind: 'metal', wear: 0.15, bevel: 0.015 }); for (const s of [-0.35, 0.35]) b.tube([[s * size, size * 0.85, 0], [s * size, size + 0.16, 0]], 0.008, 4, { color: HUE.iron, kind: 'metal' }); b.at([size * 0.3, -size * 0.55, 0], 0, () => { b.box(size * 0.7, size * 0.3, 0.09, { color: own.dress.cloth[0], kind: 'wood', wear: 0.15 }); b.blade([0, size * 0.28, 0], 0.4, 0.9, size * 0.42, 0.1, 0.5, HUE.leaf, HUE.young, 3); b.blade([0, size * 0.28, 0], -1.2, 0.9, size * 0.36, 0.1, 0.5, HUE.leaf, HUE.young, 3); }); });
}
/** A post turned on the lathe by somebody who had seen one once. */
function post(b: Builder, h: number, r: number, look: Look): void { b.lathe([[r * 1.35, 0], [r * 1.35, h * 0.1], [r * 0.9, h * 0.13], [r * 1.05, h * 0.3], [r * 0.8, h * 0.62], [r * 1.15, h * 0.66], [r * 0.8, h * 0.7], [r * 0.9, h * 0.86], [r * 1.3, h * 0.88], [r * 1.3, h]], 9, { ...look, color: tinted(b, look.color, 0.08) }); }
/** Balusters sawn out of boards. From x = 0. */
function rail(b: Builder, w: number, h: number, look: Look, each = 0.24): void {
  const n = Math.max(2, Math.round(w / each)); b.at([w / 2, h - 0.05, 0], 0, () => b.box(w, 0.07, 0.09, { ...look, bevel: 0.015 })); b.at([w / 2, 0.07, 0], 0, () => b.box(w, 0.05, 0.06, look));
  for (let k = 0; k < n; k++) { const q = 0.062, x = ((k + 0.5) / n) * w, tall = h - 0.15; b.at([x, 0.1, 0], b.between(-0.06, 0.06), () => b.slab([[-q, 0], [q, 0], [q * 0.45, tall * 0.25], [q * 1.2, tall * 0.5], [q * 0.45, tall * 0.75], [q, tall], [-q, tall], [-q * 0.45, tall * 0.75], [-q * 1.2, tall * 0.5], [-q * 0.45, tall * 0.25]], 0.026, { ...look, color: tinted(b, look.color, 0.1), bevel: 0, ghost: true })); }
}

/**
 * Three sizes of guests, three sizes of floors: the higher one goes, the lower is the ceiling, the narrower the door; the
 * smallest pay less and have the view. Each gallery has its beds of earth, a rose over them; at ten, somebody goes round
 * and pulls the chains. On the first gallery a bed has been made up for months: nobody dares to undo it.
 */
function sizes(b: Builder, own: Own): void {
  const { width: w, floors: n } = own.design, t = b.random() < 0.5 ? -1 : 1, shell = new Shell(b, own), H = [2.85, 2.25, 1.72, 1.3], D = [2.2, 1.68, 1.2, 0.86], y = [0, 1, 2, 3, 4].map((k) => H.slice(0, k).reduce((a, c) => a + c, 0) + 0.14), wide = [1, 0.76, 0.52, 0.34].map((s) => w * s - 0.25);
  const left = -t * (w / 2 - 0.12), mid = (k: number) => left + (t * wide[k]) / 2, edge = (k: number) => left + t * wide[k], core = -1.85, back = -6.6, front = (k: number) => -0.16 - 0.1 * k, beam: Look = { color: own.dress.wood, kind: 'wood', wear: 0.12 + own.design.wear * 0.2 }, paint: Look = { color: own.dress.door, kind: 'wood', wear: 0.2 + own.design.wear * 0.2 };
  const bodies = [];
  for (let k = 0; k < n; k++) {
    bodies.push({ w: wide[k], h: y[k + 1] + (k === n - 1 ? 0.1 : 0.0), d: core - 0.12 * k - back, at: [mid(k), 0, (core - 0.12 * k + back) / 2] as P3, round: 0.2, batter: k ? 0.02 : 0.1 });
    const z = core - 0.12 * k, doors = k ? 2 : 1, d = D[k], dw = d * 0.46, colors = [own.dress.door, own.dress.bright, 0x7a5a3a, own.dress.cloth[0]];
    for (let i = 0; i < doors; i++) shell.door({ at: [mid(k) + t * wide[k] * (k ? (i ? 0.24 : -0.26) : -0.3), y[k] + 0.02, z], w: dw, h: d, color: hue(own, colors[(k + i) % 4]), frame: true, ajar: i && own.alive ? 0.5 : undefined });
    if (k) shell.window({ at: [mid(k) - t * wide[k] * 0.02, y[k] + d * 0.42, z], w: dw * 0.95, h: d * 0.5, top: 'arch', color: own.dress.door, pot: 0.5, lit: 0.6 });
  }
  // The desk: a hatch on the ground gallery; beside it the smallest door of the house.
  shell.window({ at: [mid(0) + t * w * 0.02, y[0] + 0.92, core], w: 1.5, h: 1.05, top: 'plain', open: own.dress.cloth[0], leaves: true, sill: false });
  shell.window({ at: [mid(0) + t * w * 0.3, y[0] + 0.85, core], w: 0.7, h: 1.0, top: 'arch', leaves: true, pot: 0.3 });
  for (let k = 0; k < n; k++) shell.window({ at: [mid(k) - t * 0.4, y[k] + 0.8, back], yaw: Math.PI, w: 0.55, h: D[k] * 0.45, top: 'arch', pot: 2 });
  shell.coat(reach(mid(0) - t * wide[0] * 0.3, 1.3, core, 0.95, 1.5, own.design.seed + 3), { color: own.dress.foot, wear: 0.12 });
  shell.raise(bodies, { more: [box(w - 0.1, 0.3, 1.9, 0.05).at(0, -0.16, -0.98)] });
  b.at([0, 0.06, -0.02], 0, () => slabs(b, w - 0.05, 0.1, 0.4, { color: own.dress.foot, kind: 'terracotta' }, 0.8));
  const night: Night[][] = [['bell', 'open', 'bell'], ['asleep', 'tucked'], ['bell', 'asleep'], ['bell']];
  for (let k = 0; k < n; k++) {
    const deckW = wide[k], z = front(k), h = H[k] - 0.16, posts = Math.max(2, Math.round(deckW / 2.1) + 1), over = k < n - 1 ? wide[k + 1] : wide[k], r = [0.085, 0.07, 0.055, 0.045][k];
    if (k) {
      // Its boards, their beams, a skirt of tiles that keeps the sun off who is below.
      b.at([mid(k), y[k] - 0.07, (core + z) / 2 - 0.05], 0, () => { b.box(deckW + 0.16, 0.07, z - core + 0.1, { color: 0x8a6545, kind: 'wood', wear: 0.25 }); });
      for (const zz of [z - 0.06, core + 0.6]) bar(b, [mid(k) - deckW / 2 - 0.12, y[k] - 0.15, zz], [mid(k) + deckW / 2 + 0.12, y[k] - 0.15, zz], 0.15, 0.17, beam);
      b.at([mid(k), y[k] - 0.05, z + 0.02], 0, () => roofing(b, deckW + 0.3, { run: 0.62, drop: 0.3, sag: 0.02, color: tileOf(own), tile: 0.4, step: 0.65, rafters: 0, ridge: false, board: 0.1 }));
    }
    for (let i = 0; i < posts; i++) { const x = left + t * (0.14 + ((over - 0.28) * i) / (posts - 1)); b.at([x, y[k], z - 0.06], 0, () => post(b, h, r, beam)); for (const s of [-1, 1]) if ((i || s === t) && (i < posts - 1 || s === -t)) bar(b, [x + s * r, y[k] + h - 0.42 * (h / 2.6), z - 0.06], [x + s * 0.42 * (h / 2.6), y[k] + h - 0.02, z - 0.06], r * 0.9, r, beam); }
    if (k) {
      const stop = k < n - 1 ? 0.95 : 0; b.at([Math.min(left, edge(k) - t * stop), y[k], z - 0.05], 0, () => rail(b, wide[k] - stop, 0.36 + 0.14 * (3 - k), k % 2 ? paint : { ...beam, color: tinted(b, own.dress.wood, 0.1) }));
      b.at([left + t * 0.02, y[k], core], Math.PI / 2 * 1, () => b.at([0, 0, 0], 0, () => rail(b, core - z > 0 ? 0 : 1.5, 0.36 + 0.14 * (3 - k), beam)));
    }
    // The way up, in the sun: its steps shrink like all the rest.
    if (k < n - 1) flight(b, [edge(k) - t * 0.35, y[k] + 0.02, z - 0.72], [edge(k + 1) + t * 0.02, y[k + 1], z - 0.72], 0.82 - 0.12 * k, beam, 1);
    // Beds, and what falls on them at ten.
    const list = night[k], size = [0.78, 0.68, 0.52, 0.4][k];
    if (k) list.forEach((state, i) => { const x = mid(k) + t * wide[k] * (i ? 0.3 : -0.08) * (k > 1 ? 0.9 : 1); b.at([x, y[k] + (state === 'tucked' ? 0.34 : 0), z - 0.62], state === 'tucked' ? 0.12 : 0, () => { if (state === 'tucked') for (const e of [-0.4, 0.4]) b.at([0, -0.34, e], 0, () => b.box(size * 1.1, 0.34, 0.14, beam)); bed(b, own, size * 0.95, size * 1.42, own.alive || state === 'tucked' ? state : 'open'); if (i || k > 1) b.at([0, h - 0.02, -0.1], 0, () => shower(b, h * 0.14)); }); });
  }
  own.lived(b, () => {
    b.at([mid(0) + t * w * 0.02, y[0] + 0.84, core + 0.12], 0, () => { b.box(1.8, 0.07, 0.42, { color: 0x8a5a36, kind: 'wood', wear: 0.2 }); b.at([-0.45, 0.07, 0.02], 0, () => b.lathe([[0.09, 0], [0.09, 0.02], [0.07, 0.06], [0.02, 0.09], [0.015, 0.12], [0, 0.12]], 12, { color: 0xf0b81e, kind: 'metal' })); b.at([0.42, 0.07, 0], 0.6, () => watering(b, 0.8)); });
    b.at([mid(0) - t * wide[0] * 0.3 + t * 0.72, y[0], core + 0.35], 0.3, () => boots(b, 0x6a4128, 1.35, 0.2)); b.at([mid(1) - t * wide[1] * 0.26 + t * 0.5, y[1], core + 0.2], 0.2, () => boots(b, 0x46548c, 0.85)); if (n > 2) b.at([mid(2) - t * wide[2] * 0.26 + t * 0.34, y[2], core + 0.05], 0.3, () => boots(b, 0x9c3f30, 0.55, 0.1));
    own.extra(b, 0.35, () => b.at([mid(1) - t * wide[1] * 0.38, y[1] + 0.62, front(1) + 0.0], 0, () => rug(b, 0.75, 0.6, [own.dress.cloth[0], HUE.ivory, own.dress.cloth[0]], HUE.chevron, { folds: 0.03 })));
    own.extra(b, 0.2, () => { b.at([edge(0) - t * 0.55, y[1] + 0.0, core - 0.5], 0, () => pot(b, 0.26, 0.4, HUE.tile, 'agave')); b.at([edge(1) + t * 0.5, y[1], core - 0.3], 0, () => pot(b, 0.18, 0.26, HUE.tile, 'flower')); });
    own.extra(b, 0.5, () => { b.at([mid(0) + t * w * 0.17, y[0], -0.75], 0.5, () => stool(b, 0.42, 0.19)); b.at([mid(0) + t * w * 0.24, y[0], -0.55], 0, () => pot(b, 0.2, 0.3, own.dress.foot, 'flower')); });
  }, () => { b.at([mid(0), y[0], -0.7], 0, () => drift(b, w * 0.6, 0.4, 1.1)); b.at([mid(1), y[1], -0.6], 0, () => drift(b, w * 0.4, 0.12, 0.8)); });
  b.at([mid(0) - t * wide[0] * 0.05, y[0] + H[0] - 0.24, -0.95], 0, () => lantern(b, 0.15, 1.1, own.alive ? 1 : 0, 7)); b.at([mid(1) - t * 0.4, y[1] + H[1] - 0.24, -1.1], 0, () => lantern(b, 0.05, 0.75, own.alive ? 0.8 : 0, 4));
  // --- The roof: a gable to the street, sawn like a lace, the moon in it.
  const last = n - 1, ry = y[n], rw = wide[last] / 2 + 0.4, up = rw * 0.72, zt = front(last) + 0.25, cx = mid(last), long = zt - back + 0.1;
  for (const s of [-1, 1]) b.at([cx, ry + up, (zt + back) / 2 - 0.05], (s * Math.PI) / 2, () => roofing(b, long, { run: rw, drop: up, sag: 0.05, color: tileOf(own), tile: 0.5, step: 0.8, rafters: 0.9, ridge: s > 0, board: 0.12 }));
  b.at([cx, ry - 0.1, (zt + back) / 2], 0, () => b.box(rw * 2 - 0.4, 0.06, long - 0.3, { color: 0x7a5636, kind: 'wood', wear: 0.2 }));
  const gable = (z: number, look: Look) => b.at([cx, ry - 0.06, z], 0, () => b.slab([[-rw + 0.28, 0], [rw - 0.28, 0], [0, up - 0.2]], 0.07, look));
  gable(zt - 0.2, paint); gable(back + 0.1, beam);
  for (let k = 0; k < 9; k++) { const x = ((k + 0.5) / 9 - 0.5) * (rw * 2 - 0.5); b.at([cx + x, ry - 0.06, zt - 0.14], 0, () => b.slab([[-0.09, 0], [0.09, 0], [0.09, 0.07], [0, -0.1], [-0.09, 0.07]].map(([p, q]) => [p, q] as P2), 0.03, { color: own.dress.cloth[1], kind: 'wood', wear: 0.2, bevel: 0 })); }
  b.at([cx, ry + up * 0.38, zt - 0.14], 0, () => { const q = up * 0.27; b.lathe([[q, 0], [q * 0.98, 0.05], [0, 0.07]], 20, { color: hue(own, 0xf0c03a), kind: 'metal', wear: 0.1 }); }, Math.PI / 2); b.at([cx + up * 0.12, ry + up * 0.45, zt - 0.075], 0, () => b.lathe([[up * 0.23, 0], [up * 0.22, 0.03], [0, 0.035]], 18, { ...paint }), Math.PI / 2);
  b.at([left + t * 0.35, y[1] - 0.55, -0.12], 0, () => moon(b, own, 0.55, 0.3));
  // --- The water of ten o'clock.
  const vx = edge(0) - t * 0.62; b.at([vx, y[1] - 0.02, core - 1.9], 0, () => { b.box(1.15, 0.12, 1.15, beam); b.at([0, 0.12, 0], 0, () => boiler(b, 0.46, 1.5, own.alive ? 0x5fa893 : 0x8c8a72)); });
  pipe(b, [[vx, y[1] + 0.45, core - 1.45], [vx, y[1] + 0.45, core + 0.12], [vx, 1.3, core + 0.12], [vx, 0.72, core + 0.25]], 0.055); b.at([vx, 1.5, core + 0.17], 0, () => valve(b, 0.16, 0.1, 5));
  pipe(b, [[vx - t * 0.46, y[1] + 1.2, core - 1.9], [edge(1) + t * 0.1, y[1] + 1.2, core - 1.9], [edge(1) + t * 0.1, y[1] + 1.2, core + 0.08], [mid(1), y[1] + H[1] - 0.3, core + 0.08], [mid(1), y[1] + H[1] - 0.24, -0.75]], 0.035);
  vine(b, own, [[left + t * 0.02, 0, -0.02], [left + t * 0.02, 1.4, -0.0], [left + t * 0.04, 2.6, 0.02], [left + t * 0.1, y[1] + 0.9, 0.0], [left + t * 0.5, y[1] + H[1] - 0.2, 0.05]], 0.3, 0.45);
}

/**
 * Nobody sleeps under a roof here: the beds are in tiers, as seats before a play, and the play is the night. Small in front,
 * tall behind. A gutter runs at each step, and the tower waters: whoever keeps it sees all the bells from his window, and
 * the one bed that he makes every evening for a guest who has not come back.
 */
function tiers(b: Builder, own: Own): void {
  const { width: w, floors: n } = own.design, t = b.random() < 0.5 ? -1 : 1, shell = new Shell(b, own), rows = n + 1, tw = 2.35, tx = -t * (w / 2 - tw / 2), th = 3.4 + n * 1.35, x0 = -t * (w / 2 - tw), x1 = t * (w / 2 - 0.05), long = Math.abs(x1 - x0), mx = (x0 + x1) / 2, back = -7.3, aisle = 0.95, top = (i: number) => 1.0 + i * 0.86, face = (i: number) => -0.3 - i * 1.52, foot = own.dress.foot;
  const bodies: { w: number; h: number; d: number; at: P3; round: number; batter: number; parapet?: [number, number]; worn?: number }[] = [], more: Shape[] = [], cut: Shape[] = [], ax = x0 + t * (aisle / 2 + 0.1);
  for (let i = 0; i < rows; i++) bodies.push({ w: long + 0.3, h: top(i), d: face(i) - back, at: [mx - t * 0.15, 0, (face(i) + back) / 2], round: 0.12, batter: i ? 0.02 : 0.12 });
  bodies.push({ w: tw, h: th, d: 3.0, at: [tx, 0, -0.1 - 1.5], round: 0.24, batter: 0.12, parapet: [0.3, 0.24], worn: 1 });
  // The last wall, higher, with its holes for the wind of the evening.
  const wall = top(rows - 1) + 1.75, wz = back + 0.2; more.push(box(long + 0.3, wall, 0.42, 0.12).at(mx - t * 0.15, 0, wz), ellipsoid(long * 0.3, 0.75, 0.2).at(mx + t * long * 0.12, wall - 0.05, wz));
  const slots = Math.max(3, Math.round(long / 1.5)); for (let k = 0; k < slots; k++) shell.hole({ flat: archway(0.62, 0.95), at: [mx + ((k + 0.5) / slots - 0.5) * (long - 0.4), top(rows - 1) + 0.4, wz + 0.2], deep: 0.9, flare: 0.03 });
  for (const s of [t]) for (let i = 0; i < rows; i++) more.push(box(0.26, top(i) + 0.42, 1.62, 0.09).at(s * (w / 2 - 0.13), 0, face(i) - 0.72));
  // The way up between the bells: steps cut in each tier.
  for (let i = 0; i < rows; i++) for (let k = 1; k < 4; k++) cut.push(box(aisle, 0.9, 0.29, 0.03).at(ax, top(i) - k * 0.215 + 0.0, face(i) - 0.29 * (3 - k) - 0.1));
  // Below the first: a niche for each pair of boots.
  const nests = Math.max(3, Math.round((long - aisle - 0.4) / 0.78)), sx = (k: number) => x0 + t * (aisle + 0.55 + (k * (long - aisle - 0.8)) / Math.max(1, nests - 1));
  for (let k = 0; k < nests; k++) shell.hole({ flat: archway(0.46, 0.5), at: [sx(k), 0.17, face(0)], deep: 0.42, flare: 0.05 });
  // --- The tower.
  shell.door({ at: [tx - t * 0.5, 0.02, -0.1], w: 0.8, h: 1.85, stones: true }).window({ at: [tx + t * 0.52, 0.98, -0.1], w: 0.86, h: 0.95, top: 'arch', open: own.dress.cloth[0], sill: false, leaves: false });
  shell.window({ at: [tx, 2.85, -0.1], w: 0.85, h: 1.05, top: 'arch', leaves: true, box: 0.25, open: 0xefe2c2 });
  if (n > 2) shell.window({ at: [tx - t * 0.3, 5.05, -0.1], w: 0.6, top: 'round', frame: true });
  shell.window({ at: [tx + (t * tw) / 2, th - 2.0, -1.5], yaw: (t * Math.PI) / 2, w: 0.7, h: 0.9, top: 'arch', leaves: true });
  shell.coat(box(tw + 0.3, 20, 3.6, 0.02).at(tx, -1, -1.6), { ...own.wall, color: tinted(b, own.wall.color, 0.05) }).coat(box(long + 0.6, 20, 9, 0.02).at(mx, -1, -4.5), { color: hue(own, 0xd9a878), kind: own.wall.kind, wear: own.wall.wear });
  shell.raise(bodies, { more, cut });
  // --- Tiers: a lip of tiles, a gutter behind it, the beds.
  const bw = long - aisle - 0.45, bx = x0 + t * (aisle + 0.18 + bw / 2), pick: Night[] = ['bell', 'asleep', 'asleep', 'bell', 'open', 'asleep', 'bell', 'asleep'], chosen = 1;
  for (let i = 0; i < rows; i++) {
    b.at([bx, top(i) - 0.02, face(i) - 0.1], 0, () => slabs(b, bw, 0.08, 0.3, { color: foot, kind: 'terracotta' }, 0.75));
    const size = [0.56, 0.7, 0.84, 0.9][i], count = Math.max(2, Math.floor(bw / (size + 0.5)));
    for (let k = 0; k < count; k++) b.apart(() => { const made = i === Math.min(1, rows - 1) && k === chosen, state: Night = made ? 'tucked' : own.alive ? pick[(k * 3 + i * 5) % 8] : 'open'; if (!made && !own.alive && b.random() < 0.3) return; b.at([bx + ((k + 0.5) / count - 0.5) * bw, top(i), face(i) - 0.86], own.alive ? 0 : b.between(-0.2, 0.2), () => bed(b, own, size, Math.min(1.08, size * 1.45), state)); });
    b.at([bx, top(i) + 0.03, face(i) - 1.44], 0, () => { for (const s of [-1, 1]) b.at([0, 0, s * 0.055], 0, () => b.box(bw, 0.07, 0.015, { color: 0x9aa3a0, kind: 'metal', wear: 0.2 })); if (own.alive) b.at([0, 0.03, 0], 0, () => b.box(bw, 0.012, 0.1, { color: 0x5fb3b0, kind: 'water', ghost: true })); });
  }
  own.lived(b, () => { for (let k = 0; k < nests; k++) if (k !== 2) b.apart(() => b.at([sx(k), 0.18, face(0) - 0.16], b.between(-0.2, 0.2), () => boots(b, [0x6a4128, 0x46548c, 0x9c3f30, 0x5a6b45, 0x3d2c22][k % 5], [0.95, 0.7, 1, 0.85, 1.05][k % 5], 0.1))); }, () => { b.at([sx(0), 0.18, face(0) - 0.16], 0.1, () => boots(b, 0x7a6a58, 0.95, 0.1)); b.at([mx, 0, face(0)], 0, () => drift(b, long * 0.7, 0.42, 0.9)); b.at([mx, top(1), face(1) - 0.3], 0, () => drift(b, long * 0.4, 0.2, 0.9)); });
  // --- The desk, the tank, the moon.
  own.lived(b, () => { b.at([tx + t * 0.52, 0.9, 0.02], 0, () => { b.box(1.2, 0.07, 0.42, { color: 0x8a5a36, kind: 'wood', wear: 0.2 }); b.at([-0.32, 0.07, 0.04], 0, () => b.lathe([[0.09, 0], [0.09, 0.02], [0.07, 0.06], [0.02, 0.09], [0.015, 0.12], [0, 0.12]], 12, { color: 0xf0b81e, kind: 'metal' })); }); for (let k = 0; k < 3; k++) own.extra(b, 0.15 + 0.2 * k, () => b.at([tx + t * (0.2 + 0.34 * k), 0, 0.32], 0.4 + k, () => watering(b, [1.15, 0.9, 0.65][k], [0x7f9aa0, 0xb5673c, 0x9aa06a][k]))); });
  b.at([tx, th - 0.28, -1.6], 0, () => { for (const s of [-1, 1]) for (const z of [-0.5, 0.5]) bar(b, [s * 0.6, 0, z], [s * 0.5, 0.95, z * 0.9], 0.11, 0.11, own.wood); b.at([0, 0.95, 0], 0, () => { b.box(1.3, 0.1, 1.3, own.wood); b.at([0, 0.1, 0], 0, () => boiler(b, 0.55, 1.35, hue(own, 0x5fa893))); b.at([0.1, 1.75, 0.0], 0, () => dish(b, 0.95, { color: own.alive ? 0x5fa893 : 0x8c8a72, tilt: 0.3 })); }); });
  const px = tx + t * (tw / 2 + 0.1); pipe(b, [[tx + t * 0.4, th + 0.95, -1.6], [px, th + 0.95, -1.6], [px, th - 0.4, -1.6], [px, top(rows - 1) + 1.0, -2.7], [px, top(rows - 1) + 0.15, face(rows - 1) - 1.3]], 0.055); b.at([px + t * 0.05, Math.min(th - 2.4, 4.2), -1.95], (t * Math.PI) / 2, () => valve(b, 0.2, 0.08, 5));
  b.at([tx - t * 0.0, 2.35, -0.08], 0, () => moon(b, own, 0.6, 0.32)); b.at([tx, th - 0.62, -0.1], 0, () => stubs(b, tw * 0.8, 3, 0.32));
  own.lived(b, () => { for (const [x, i] of [[0.3, 0], [0.85, 1]] as const) if (i < rows) b.at([x0 + t * (aisle + 0.2 + bw * x), top(i) + 0.02, face(i) - 0.28], 0, () => { bar(b, [0, 0, 0], [0, 0.62, 0], 0.05, 0.05, own.wood); bar(b, [0, 0.6, 0], [0, 0.62, 0.22], 0.04, 0.04, own.wood); b.at([0, 0.6, 0.2], 0, () => lantern(b, 0.04, 0.62, 1, 5)); }); b.at([tx - t * 0.02, 2.05, -0.02], 0, () => lantern(b, 0.05, 0.7, 1, 5)); });
  // --- Lamps on a line, from the tower to the last pole: they go out one by one.
  const pole: P3 = [t * (w / 2 - 0.2), top(rows - 1) + 3.0, face(rows - 1) - 0.9], from: P3 = [tx + t * (tw / 2 - 0.05), th - 0.5, -0.5]; bar(b, [pole[0], top(rows - 1), pole[2]], [pole[0] + t * 0.04, pole[1] + 0.1, pole[2]], 0.09, 0.09, own.wood);
  const strand = (a: P3, c: P3, sag: number, many: number) => { rope(b, a, c, sag, 0.012); for (let k = 1; k < many; k++) { const u = k / many, p: P3 = [a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (c[2] - a[2]) * u]; b.at(p, 0, () => { b.lathe([[0.03, -0.04], [0.035, 0], [0, 0.01]], 6, { color: HUE.iron, kind: 'metal', ghost: true }); b.at([0, -0.1, 0], 0, () => b.lathe([[0, -0.06], [0.045, -0.04], [0.055, 0.01], [0.03, 0.06]], 8, { color: own.alive ? HUE.light : 0xa89a86, kind: own.alive ? 'lamp' : 'glass', glow: own.alive ? 0.75 : 0, ghost: true })); }); if (own.alive && k % 3 === 2) b.lamp([p[0], p[1] - 0.15, p[2]], 4.5, 0.6); } };
  own.extra(b, 0.25, () => { strand(from, pole, own.alive ? 0.55 : 1.3, 11); if (own.alive) strand([tx + t * (tw / 2 - 0.05), th - 0.5, -2.6], [mx, wall + 0.35, wz], 0.4, 7); });
  vine(b, own, [[t * (w / 2 - 0.1), 0, face(0) + 0.14], [t * (w / 2 - 0.15), 0.8, face(0) + 0.14], [t * (w / 2 - 0.3), 1.35, face(0) + 0.05], [t * (w / 2 - 0.2), 2.1, face(1)], [t * (w / 2 - 0.15), 2.7, face(1) - 0.5]], 0.4, 0.4);
  own.extra(b, 0.55, () => { if (own.alive) foliage(b, [{ at: [mx, wall + 0.1, wz], r: 0.35 }, { at: [mx + 0.6, wall + 0.05, wz], r: 0.3 }, { at: [mx - 0.7, wall, wz], r: 0.32 }], { leaf: 0.18, flower: 0.4 }); });
}

/**
 * One roof for everybody, that comes down so low that one could sit on it; under it, a gate for the lorries. The three
 * dormers are cut to size. On both sides of the gate, at the height of a bumper, the stone has the paint of all those who
 * have thought that it would pass.
 */
function roofed(b: Builder, own: Own): void {
  const { width: w, floors: n } = own.design, t = b.random() < 0.5 ? -1 : 1, shell = new Shell(b, own), eave = 3.25, z0 = -0.75, back = -7.3, zr = -3.9, ridge = n > 2 ? 8.3 : 6.7, gx = t * (w / 2 - 2.35), rx = -t * 1.55, inn = w - 4.3, ix = -t * (w / 2 - inn / 2 - 0.15), slope = (ridge - eave) / (z0 + 0.55 - zr), on = (z: number) => ridge - (z - zr) * slope, wood: Look = { ...own.wood };
  shell.hole({ flat: archway(2.95, 2.85, 0, 0, 0.95), at: [gx, -0.2, z0], deep: 7.5, flare: 0.01, frame: [0.24, 0.08] });
  shell.door({ at: [ix + t * inn * 0.24, 0.12, z0], w: 0.95, h: 2.0, stones: true });
  shell.window({ at: [ix - t * inn * 0.12, 1.0, z0], w: 1.15, h: 1.1, top: 'lintel', open: own.dress.cloth[0], leaves: true, box: 0.2 });
  if (inn > 5.4) shell.window({ at: [ix - t * inn * 0.38, 1.1, z0], w: 0.62, h: 0.85, top: 'arch', leaves: true, pot: 0.4 });
  shell.window({ at: [-t * (w / 2 - 0.12), 1.0, -3.4], yaw: (-t * Math.PI) / 2, w: 0.8, h: 1.1, top: 'arch', leaves: true }); shell.window({ at: [-t * (w / 2 - 0.12), eave + 0.7, zr], yaw: (-t * Math.PI) / 2, w: 0.9, h: 1.2, top: 'arch', leaves: true, pot: 0.4 });
  for (const x of [-0.12, 0.3]) shell.window({ at: [ix + x * inn, 1.1, back], yaw: Math.PI, w: 0.65, h: 0.9, top: 'arch', pot: 2 });
  const end = outline([[back - zr + 0.0, -0.3], [z0 - zr, -0.3], [z0 - zr, 0.05], [0.12, ridge - eave - 0.28], [-0.12, ridge - eave - 0.28], [back - zr, 0.05]]), more: Shape[] = [-1, 1].map((s) => prism(end, -0.2, 0.2, 0.05).at(s * (w / 2 - 0.34), eave, zr, -Math.PI / 2));
  // Stones to throw the wheels off, and what the wheels have left.
  for (const s of [-1, 1]) more.push(cylinder(0.28, 0.72, 0.16).taper(0.35).at(gx + s * 1.62, -0.05, z0 + 0.1));
  for (const [s, c] of [[-1, 0xa8332a], [1, 0x3f6f9a]] as const) shell.coat(ellipsoid(0.16, 0.05, 1.3).at(gx + s * 1.54, 0.92, z0 - 0.5).uneven(0.05, 0.16, own.design.seed + 7 + s, 3), { color: hue(own, c), wear: 0.3 }).coat(ellipsoid(0.2, 0.035, 0.9).at(gx + s * 1.5, 0.72 + 0.1 * s, z0 - 0.3).uneven(0.05, 0.13, own.design.seed + 9 + s, 3), { color: hue(own, 0xe6d3a0), wear: 0.3 });
  shell.raise([{ w: w - 0.2, h: eave + 0.12, d: z0 - back, at: [0, 0, (z0 + back) / 2], round: 0.18, batter: 0.14 }], { more, scars: [{ at: [gx - 1.75, 1.5, z0], size: 0.9, tall: 0.6 }] });
  // --- The roof. It has sunk between its two gables, as backs do.
  const front = z0 + 0.72 - zr, W = w + 0.5, color = tileOf(own);
  b.at([0, ridge, zr], 0, () => roofing(b, W, { run: front, drop: front * slope, sag: 0.24, droop: (u, v) => 0.18 * v * Math.max(0, (t > 0 ? 1 - u : u) - 0.6) / 0.4, color, share: 0.09, tile: 0.5, step: 0.85, moss: 0.24, rafters: 0.8 }));
  for (let k = 0; k < 3; k++) b.at([(k - 1) * (W / 3), ridge + 0.14 - (k === 1 ? 0.04 : 0), zr], Math.PI, () => sheeting(b, W / 3 + 0.12, zr - back + 0.45, (zr - back + 0.45) * ((ridge - eave) / (zr - back)) - 0.2, hue(own, [0xa5503f, 0x8f9a94, 0x9a7a5a][k])));
  // Where it leaked: two sheets of tin and a stone. The roofer has left his ladder: he comes back every autumn.
  { const z = -1.35, x = t * w * 0.13; b.at([x, on(z) + 0.15, z], 0, () => sheeting(b, 1.15, 0.95, 0.95 * slope, hue(own, 0x8f9a94))); b.at([x + 0.6, on(z + 0.16) + 0.18, z + 0.16], 0.05, () => sheeting(b, 0.85, 0.8, 0.8 * slope, hue(own, 0x5f7fa0))); const lx = t * w * 0.4; for (const s of [-1, 1]) b.tube([[lx + s * 0.19, on(zr + 0.3) + 0.13, zr + 0.3], [lx + s * 0.21, on(-1.3) + 0.13, -1.3]], 0.034, 6, { color: 0x9a7048, kind: 'wood', ghost: true }); for (let k = 0; k < 9; k++) { const q = zr + 0.45 + k * 0.26; b.tube([[lx - 0.25, on(q) + 0.16, q], [lx + 0.25, on(q) + 0.16, q]], 0.022, 5, { color: tinted(b, 0x9a7048, 0.1), kind: 'wood', ghost: true }); } }
  // --- Three dormers: large, middling, small. The small one is always the last awake.
  const dorm = (x: number, z: number, dw: number, dh: number, state: number) => b.apart(() => { const y = on(z) - 0.28, deep = Math.min(z - zr, (dh + 0.55) / slope + 0.4); b.at([x, y, z], 0, () => {
    const paint = [own.dress.door, own.dress.bright, own.dress.cloth[0]][state], up = dw * 0.42, side = dw / 2 + 0.24;
    cabin(b, own, { w: dw, h: dh, d: deep, colors: [paint, paint, tinted(b, paint, 0.1), own.dress.wood], frame: own.dress.wood, window: { x: 0, y: dh * 0.3, w: dw * 0.58, h: dh * 0.56, open: state === 1 ? undefined : state ? HUE.chevron : 0xefe2c2, shut: state === 1 }, back: false });
    for (const s of [-1, 1]) b.at([0, dh + up, -deep / 2 + 0.12], (s * Math.PI) / 2, () => roofing(b, deep + 0.42, { run: side, drop: up, sag: 0.01, color, tile: 0.4, step: 0.6, rafters: 0, ridge: s > 0, board: 0.08 }));
    b.at([0, dh - 0.02, 0.03], 0, () => b.slab([[-dw / 2, 0], [dw / 2, 0], [0, up - 0.08]], 0.06, { color: paint, kind: 'wood', wear: 0.25 })); b.at([0, dh + up * 0.4, 0.07], 0, () => b.lathe([[up * 0.2, 0], [up * 0.19, 0.03], [0, 0.04]], 12, { color: hue(own, 0xf0c03a), kind: 'metal' }), Math.PI / 2);
    own.lived(b, () => { if (state !== 1) own.extra(b, 0.3, () => b.at([dw * 0.12, dh * 0.3, 0.14], 0, () => pot(b, 0.09 * dw + 0.03, 0.14 * dw + 0.04, HUE.tile, 'flower'))); if (!state) own.extra(b, 0.4, () => b.at([-dw * 0.14, dh * 0.3 + 0.02, 0.2], 0, () => rug(b, 0.5, 0.75, [own.dress.cloth[0], HUE.ivory, own.dress.cloth[0]], HUE.chevron, { folds: 0.03 }))); });
  }); });
  const low = z0 - 0.55; dorm(-t * w * 0.27, low, 2.05, 1.75, 0); dorm(-t * w * 0.0, low - 0.15, 1.45, 1.35, 1); dorm(t * w * 0.24, low - (n > 2 ? 0.75 : 0.35), 0.95, 0.95, 2);
  b.at([rx, ridge - 1.1, zr - 0.7], 0, () => { b.box(0.85, 2.35, 0.8, { ...own.wall, bevel: 0.06 }); b.at([0, 2.3, 0], 0, () => { block(b, 1.05, 0.14, 1.0, { color: own.dress.foot, kind: 'terracotta' }); for (const s of [-1, 1]) b.at([s * 0.22, 0.14, 0], 0, () => b.lathe([[0.15, 0], [0.12, 0.3], [0.17, 0.42], [0.1, 0.42], [0, 0.3]], 9, { color: HUE.tile, kind: 'terracotta' })); }); });
  // --- The porch side: posts under the eave, a bench of earth, the bed that is always made.
  const pz = z0 + 0.6, count = Math.max(3, Math.round(inn / 1.9) + 1);
  for (let k = 0; k < count; k++) { const x = -t * (w / 2 - 0.25) + t * (k * (inn - 0.1)) / (count - 1); b.at([x, 0.1, pz], 0, () => post(b, on(pz) - 0.42, 0.085, wood)); for (const s of [-1, 1]) if ((k || s === t) && (k < count - 1 || s === -t)) bar(b, [x + s * 0.06, on(pz) - 0.85, pz], [x + s * 0.55, on(pz) - 0.36, pz], 0.08, 0.09, wood); }
  bar(b, [-t * (w / 2 - 0.05), on(pz) - 0.32, pz], [-t * (w / 2 - 0.05) + t * (inn + 0.2), on(pz) - 0.32, pz], 0.15, 0.17, wood); b.at([ix, 0.0, z0 + 0.36], 0, () => slabs(b, inn + 0.2, 0.12, 0.85, { color: own.dress.foot, kind: 'terracotta' }, 0.75));
  b.at([ix - t * inn * 0.1, 0.12, z0 + 0.3], -Math.PI / 2, () => bed(b, own, 0.62, 1.25, 'tucked'));
  own.lived(b, () => {
    b.at([ix + t * inn * 0.24 - t * 0.75, 0.12, z0 + 0.3], 0.2, () => boots(b, 0x6a4128, 1.1)); own.extra(b, 0.3, () => b.at([ix - t * inn * 0.42, 0.12, z0 + 0.3], 0, () => pot(b, 0.24, 0.36, HUE.tile, 'agave')));
    own.extra(b, 0.4, () => b.at([gx + t * 1.9, 0, z0 + 0.45], 0.5, () => { b.lathe([[0.02, 0.02], [0.27, 0.02], [0.3, 0.5], [0.33, 0.52], [0.33, 0.56], [0.27, 0.56], [0.25, 0.45], [0, 0.45]], 16, { color: 0x8a5a3a, kind: 'wood', wear: 0.2 }); b.at([0, 0.46, 0], 0, () => b.lathe([[0.26, 0], [0, 0.004]], 12, { color: 0x4f9fa0, kind: 'water' })); }));
  }, () => { b.at([gx, 0, z0 - 0.3], 0, () => drift(b, 3.0, 0.6, 1.8)); b.at([ix, 0.1, z0 + 0.3], 0, () => drift(b, inn * 0.6, 0.3, 0.8)); });
  b.at([gx, 2.95, z0 - 1.6], 0, () => lantern(b, 0.3, 1.2, own.alive ? 1 : 0, 8)); b.at([ix + t * inn * 0.24, on(pz) - 0.4, pz - 0.15], 0, () => lantern(b, 0.16, 0.95, own.alive ? 1 : 0, 6));
  b.at([-t * (w / 2 - 0.25) + t * inn, 2.6, pz + 0.05], 0, () => moon(b, own, 0.55, 0.34));
  // Leaves of the gate, folded back inside; they have not been shut for thirty years.
  for (const s of [-1, 1]) b.at([gx + s * 1.44, 0.05, z0 - 1.35], (-s * Math.PI) / 2, () => boards(b, 1.45, 2.35, { color: own.dress.door, kind: 'wood', wear: 0.35 }, { each: 0.24 }));
  pipe(b, [[t * (w / 2 - 0.2), eave - 0.1, z0 + 0.2], [t * (w / 2 - 0.2), 1.0, z0 + 0.14], [t * (w / 2 - 0.2), 0.7, z0 + 0.3]], 0.055); b.at([t * (w / 2 - 0.2), 1.35, z0 + 0.2], 0, () => valve(b, 0.15, 0.08, 5));
  vine(b, own, [[gx - t * 1.95, 0.1, z0 + 0.16], [gx - t * 1.95, 1.5, z0 + 0.16], [gx - t * 1.8, 2.8, z0 + 0.16], [gx - t * 1.0, 3.35, z0 + 0.12]], 0.35, 0.45);
}

export const TYPE: Typology = {
  name: 'Hôtel', floors: [2, 3], width: [9.5, 13], deep: 7.5, matters: ['adobe', 'lime', 'wood', 'brick'], dresses: ['petals', 'gardens', 'harbour', 'belt', 'cliff'],
  plans: ['Les trois tailles', 'Les gradins', 'Le grand toit'],
  draw(b, own) { [sizes, tiers, roofed][own.plan](b, own); },
};
