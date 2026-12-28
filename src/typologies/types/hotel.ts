import { tinted } from '../../architecture/clay/masonry';
import { archway, box, cylinder, ellipsoid, outline, prism, type Shape } from '../../architecture/clay/sdf';
import { curve, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { boards, foliage, HUE, lantern, pot } from '../../quarter/fittings';
import { roofing, rope } from '../../quarter/parts-b';
import { drift } from '../../quarter/parts-d';
import { rug, stool, watering } from '../../quarter/parts-e';
import { bleached, type Own, type Typology } from '../design';
import { vine } from '../front';
import { bar, block, boiler, boots, cabin, crescent, dish, flight, pipe, reach, sheeting, Shell, slabs, stubs, tub, valve } from '../shell';

const TAU = Math.PI * 2;
const tileOf = (own: Own): number => (own.dress.roof === HUE.copper || own.dress.roof === 0x5a9c86 ? (own.alive ? HUE.tile : 0xb08068) : own.dress.roof);
const hue = (own: Own, color: number): number => (own.alive ? color : bleached(color, 0.45));

/** Gold leaf, twenty years later. */
const MOON = 0xdcb867;
/** The bell of straw that makes the night, over who sleeps: three hands weave them, and some guests like to see the stars. */
function bell(b: Builder, r: number, h: number, color: number, band: number): void {
  const weave = b.pick(['tall', 'squat', 'slumped', 'tall'] as const), [wide, high, power] = { tall: [0.94, 1.18, 2.6], squat: [1.08, 0.74, 3.2], slumped: [1.0, 0.92, 2.0] }[weave], lift = b.random() < 0.3 ? b.between(0.2, 0.42) : 0, turn = b.random() * TAU, top = h * high, off = weave === 'slumped' ? r * 0.34 : 0;
  const at = (t: number): number => r * wide * (1 - 0.1 * t) * Math.sqrt(Math.max(0, 1 - (t * 0.96) ** power)) + 0.02, lean = (t: number): number => off * t * t, straw: Look = { color: tinted(b, color, 0.16), kind: 'straw' };
  // Whoever is long sticks out.
  for (let k = 0; k < 5; k++) b.blade([0, 0.02, 0], b.random() * TAU, b.between(0.02, 0.2) + lift * 0.6, r * b.between(1.25, 1.6), 0.13, 0.5, HUE.leaf, HUE.young, 2);
  b.at([0, lift * r * 0.75, 0], turn, () => {
    // Coil upon coil; the slumped one has been sat upon.
    b.sheet((u, v) => { const t = v * 0.985, a = -u * TAU, q = at(t) * (Math.round(v * 9) % 2 ? 1 : 0.94); return [Math.sin(a) * q + lean(t), t * top - (weave === 'slumped' ? 0.1 * h * t * Math.sin(a) : 0), Math.cos(a) * q]; }, 12, 9, 0.02, straw);
    b.tube(Array.from({ length: 13 }, (_, k) => { const a = (k / 12) * TAU, q = at(0.27) + 0.012; return [Math.sin(a) * q + lean(0.27), top * 0.27 - (weave === 'slumped' ? 0.027 * h * Math.sin(a) : 0), Math.cos(a) * q] as P3; }), 0.03, 5, { color: band, kind: 'cloth', ghost: true }, false);
    b.at([off, 0, 0], 0, () => b.tube(curve([[-0.06, top - 0.04, 0], [-0.05, top + 0.09, 0], [0.05, top + 0.09, 0], [0.06, top - 0.04, 0]], 5), 0.018, 4, { color: 0x8a5a34, kind: 'straw', ghost: true }));
  }, lift);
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
  // It is hot: the bell has been hung on the post.
  if (night === 'asleep' && b.random() < 0.22) b.at([w * 0.5 + 0.05, h + 0.1, -long / 2 + 0.06], 0, () => bell(b, w * 0.3, w * 0.62, 0xc79a56, own.dress.cloth[0]), 0.5, -0.35);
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
  b.at([0, 0.2 - size - 0.12, out], Math.PI / 2, () => { b.slab(crescent(size, 0.05, own.design.seed), 0.06, { color: hue(own, MOON), kind: 'metal', wear: 0.25, bevel: 0.015 }); for (const s of [-0.35, 0.35]) b.tube([[s * size, size * 0.86, 0], [s * size, size + 0.16, 0]], 0.008, 4, { color: HUE.iron, kind: 'metal' }); b.at([size * 0.3, -size * 0.55, 0], 0, () => { b.box(size * 0.7, size * 0.3, 0.09, { color: own.dress.cloth[0], kind: 'wood', wear: 0.15 }); b.blade([0, size * 0.28, 0], 0.4, 0.9, size * 0.42, 0.1, 0.5, HUE.leaf, HUE.young, 3); b.blade([0, size * 0.28, 0], -1.2, 0.9, size * 0.36, 0.1, 0.5, HUE.leaf, HUE.young, 3); }); });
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
 * and pulls the chains. The desk below does not count as a floor. On the first gallery a bed has been made up for months: nobody dares to undo it.
 */
function sizes(b: Builder, own: Own): void {
  const { width: w } = own.design, n = own.design.floors + 1, t = b.random() < 0.5 ? -1 : 1, shell = new Shell(b, own), H = [2.6, 2.2, 1.8, 1.4], D = [2.0, 1.56, 1.16, 0.86], y = [0, 1, 2, 3, 4].map((k) => H.slice(0, k).reduce((a, c) => a + c, 0) + 0.14), wide = [1, 0.76, 0.52, 0.34].map((s) => w * s - 0.25);
  const left = -t * (w / 2 - 0.12), mid = (k: number) => left + (t * wide[k]) / 2, edge = (k: number) => left + t * wide[k], coreAt = (k: number) => -1.85 - 0.5 * k, core = coreAt(0), back = -6.9, front = (k: number) => -0.16 - 0.5 * k, beam: Look = { color: own.dress.wood, kind: 'wood', wear: 0.12 + own.design.wear * 0.2 }, paint: Look = { color: own.dress.door, kind: 'wood', wear: 0.2 + own.design.wear * 0.2 };
  const bodies = [];
  for (let k = 0; k < n; k++) {
    bodies.push({ w: wide[k], h: y[k + 1] + (k === n - 1 ? 0.1 : 0.0), d: coreAt(k) - back, at: [mid(k), 0, (coreAt(k) + back) / 2] as P3, round: 0.2, batter: k ? 0.02 : 0.1 });
    const z = coreAt(k), doors = k ? 2 : 0, d = D[k], dw = d * 0.46, colors = [own.dress.door, own.dress.bright, 0x7a5a3a, own.dress.cloth[0]];
    for (let i = 0; i < doors; i++) shell.door({ at: [mid(k) + t * wide[k] * (k ? (i ? 0.24 : -0.26) : -0.3), y[k] + 0.02, z], w: dw, h: d, color: hue(own, colors[(k + i) % 4]), frame: true, ajar: i && own.alive ? 0.5 : undefined });
    if (k) shell.window({ at: [mid(k) - t * wide[k] * 0.02, y[k] + d * 0.42, z], w: dw * 0.95, h: d * 0.5, top: 'arch', color: own.dress.door, pot: 0.5, lit: 0.6 });
  }
  // Three doors in a row, for three sizes of guests: one goes in by one's own.
  for (const [i, x] of [-0.385, -0.27, -0.185].entries()) shell.door({ at: [mid(0) + t * wide[0] * x, y[0] + 0.02, core], w: [0.94, 0.72, 0.52][i], h: [2.0, 1.5, 1.02][i], color: hue(own, [own.dress.door, own.dress.bright, 0x7a5a3a][i]), band: 0.13 });
  // The desk: a hatch on the ground gallery; beside it the smallest door of the house.
  shell.window({ at: [mid(0) + t * w * 0.05, y[0] + 0.92, core], w: 1.5, h: 1.05, top: 'plain', open: own.dress.cloth[0], leaves: true, sill: false });
  shell.window({ at: [mid(0) + t * w * 0.3, y[0] + 0.85, core], w: 0.7, h: 1.0, top: 'arch', leaves: true, pot: 0.3 });
  for (let k = 0; k < n; k++) shell.window({ at: [mid(k) - t * 0.4, y[k] + 0.8, back], yaw: Math.PI, w: 0.55, h: D[k] * 0.45, top: 'arch', pot: 2 });
  shell.raise(bodies, { hand: 0.026, more: [box(w - 0.1, 0.3, 1.9, 0.05).at(0, -0.16, -0.98)] });
  b.at([0, 0.06, -0.02], 0, () => slabs(b, w - 0.05, 0.1, 0.4, { color: own.dress.foot, kind: 'terracotta' }, 0.8));
  // Where the pipe of ten o'clock passes, under the eave of each gallery.
  const tap = (k: number) => y[k] + H[k] - 0.52;
  const night: Night[][] = [['bell', 'open', 'bell'], ['asleep', 'tucked'], ['bell', 'asleep'], ['bell']];
  for (let k = 0; k < n; k++) {
    const deckW = wide[k], z = front(k), core = coreAt(k), h = H[k] - (k < n - 1 ? 0.4 : 0.16), posts = Math.max(2, Math.round(deckW / 2.1) + 1), over = k < n - 1 ? wide[k + 1] : wide[k], r = [0.085, 0.07, 0.055, 0.045][k];
    if (k) {
      // Its boards, their beams, a skirt of tiles that keeps the sun off who is below.
      b.at([mid(k), y[k] - 0.07, (core + z) / 2 - 0.05], 0, () => { b.box(deckW + 0.16, 0.07, z - core + 0.1, { color: 0x8a6545, kind: 'wood', wear: 0.25 }); });
      for (const zz of [z - 0.06, core + 0.6]) bar(b, [mid(k) - deckW / 2 - 0.12, y[k] - 0.15, zz], [mid(k) + deckW / 2 + 0.12, y[k] - 0.15, zz], 0.15, 0.17, beam);
      b.at([mid(k), y[k] - 0.03, z + 0.0], 0, () => roofing(b, deckW + 0.3, { run: 0.98, drop: 0.42, sag: 0.02, color: tileOf(own), tile: 0.4, step: 0.6, rafters: 0, ridge: false, board: 0.1 }));
      bar(b, [mid(k) - deckW / 2 - 0.12, y[k] - 0.32, front(k - 1) - 0.06], [mid(k) + deckW / 2 + 0.12, y[k] - 0.32, front(k - 1) - 0.06], 0.13, 0.15, beam);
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
    if (k) list.forEach((state, i) => { const x = mid(k) + t * wide[k] * (i ? 0.3 : -0.08) * (k > 1 ? 0.9 : 1); b.at([x, y[k] + (state === 'tucked' ? 0.34 : 0), z - 0.62], state === 'tucked' ? 0.12 : 0, () => { if (state === 'tucked') for (const e of [-0.4, 0.4]) b.at([0, -0.34, e], 0, () => b.box(size * 1.1, 0.34, 0.14, beam)); bed(b, own, size * 0.95, size * 1.42, own.alive || state === 'tucked' ? state : 'open'); }); if (k < 3) b.at([x, tap(k), z - 0.62], 0, () => shower(b, 0.2)); });
  }
  own.lived(b, () => {
    b.at([mid(0) + t * w * 0.05, y[0] + 0.84, core + 0.12], 0, () => { b.box(1.8, 0.07, 0.42, { color: 0x8a5a36, kind: 'wood', wear: 0.2 }); b.at([-0.45, 0.07, 0.02], 0, () => b.lathe([[0.09, 0], [0.09, 0.02], [0.07, 0.06], [0.02, 0.09], [0.015, 0.12], [0, 0.12]], 12, { color: 0xf0b81e, kind: 'metal' })); b.at([0.42, 0.07, 0], 0.6, () => watering(b, 0.8)); });
    b.at([mid(0) - t * wide[0] * 0.115, y[0], core + 0.3], 0.3, () => boots(b, 0x6a4128, 1.35, 0.2)); b.at([mid(1) - t * wide[1] * 0.26 + t * 0.5, y[1], coreAt(1) + 0.2], 0.2, () => boots(b, 0x46548c, 0.85)); if (n > 2) b.at([mid(2) - t * wide[2] * 0.26 + t * 0.34, y[2], coreAt(2) + 0.16], 0.3, () => boots(b, 0x9c3f30, 0.55, 0.1));
    own.extra(b, 0.35, () => b.at([mid(1) - t * wide[1] * 0.38, y[1] + 0.62, front(1) + 0.0], 0, () => rug(b, 0.75, 0.6, [own.dress.cloth[0], HUE.ivory, own.dress.cloth[0]], HUE.chevron, { folds: 0.03 })));
    own.extra(b, 0.2, () => { b.at([edge(0) - t * 0.45, y[1] + 0.0, core - 0.35], 0, () => pot(b, 0.26, 0.4, HUE.tile, 'agave')); b.at([edge(1) + t * 0.55, y[1], core - 0.4], 0, () => pot(b, 0.18, 0.26, HUE.tile, 'flower')); });
    own.extra(b, 0.5, () => { b.at([mid(0) + t * w * 0.17, y[0], -0.75], 0.5, () => stool(b, 0.42, 0.19)); b.at([mid(0) + t * w * 0.24, y[0], -0.55], 0, () => pot(b, 0.2, 0.3, own.dress.foot, 'flower')); });
  }, () => { b.at([mid(0), y[0], -0.7], 0, () => drift(b, w * 0.6, 0.4, 1.1)); b.at([mid(1), y[1], -0.6], 0, () => drift(b, w * 0.4, 0.12, 0.8)); });
  b.at([mid(0) - t * wide[0] * 0.05, y[0] + H[0] - 0.24, -0.95], 0, () => lantern(b, 0.15, 1.1, own.alive ? 1 : 0, 7)); for (let k = 1; k < n; k++) b.at([mid(k) + t * 0.1, y[k] + H[k] - 0.2, front(k) - 0.8], 0, () => lantern(b, 0.05, [0, 0.8, 0.7, 0.55][k], own.alive ? 1 : 0, 5));
  // --- The roof: a gable to the street, sawn like a lace, the moon in it.
  const last = n - 1, ry = y[n], rw = wide[last] / 2 + 0.4, up = rw * 0.72, zt = front(last) + 0.25, cx = mid(last), long = zt - back + 0.1;
  for (const s of [-1, 1]) b.at([cx, ry + up, (zt + back) / 2 - 0.05], (s * Math.PI) / 2, () => roofing(b, long, { run: rw, drop: up, sag: 0.05, color: tileOf(own), tile: 0.5, step: 0.8, rafters: 0.9, ridge: s > 0, board: 0.12 }));
  b.at([cx, ry - 0.1, (zt + back) / 2], 0, () => b.box(rw * 2 - 0.4, 0.06, long - 0.3, { color: 0x7a5636, kind: 'wood', wear: 0.2 }));
  const gable = (z: number, look: Look) => b.at([cx, ry - 0.06, z], 0, () => b.slab([[-rw + 0.28, 0], [rw - 0.28, 0], [0, up - 0.2]], 0.07, look));
  gable(zt - 0.27, beam); gable(back + 0.1, beam);
  // Board after board, none as wide as the next; two are from somewhere else.
  { const half = rw - 0.28, rise = up - 0.2, topAt = (x: number) => rise * (1 - Math.abs(x) / half), odd = 2 + Math.floor(b.random() * 3); let x = -half; for (let k = 0; x < half - 0.06; k++) { const x1 = Math.min(half, x + b.between(0.17, 0.25)), a = x + 0.006, c = x1 - 0.006, line: P2[] = a < 0 && c > 0 ? [[a, 0], [c, 0], [c, topAt(c)], [0, rise], [a, topAt(a)]] : [[a, 0], [c, 0], [c, topAt(c)], [a, topAt(a)]], low = b.between(-0.03, 0.03); b.at([cx, ry - 0.06, zt - 0.2 + b.between(-0.008, 0.008)], 0, () => b.slab(line.map(([p, q], i): P2 => [p, i < 2 ? low : Math.max(low + 0.02, q)]), 0.045, { color: tinted(b, k === odd || k === odd + 5 ? hue(own, k === odd ? 0xb98a58 : own.dress.cloth[1]) : bleached(paint.color, 0.16), 0.1), kind: 'wood', wear: 0.34 + own.design.wear * 0.2, bevel: 0.006 })); x = x1; } }
  // The lace, sawn in one plank: one tooth has gone with a storm.
  { const many = Math.round((rw * 2 - 0.4) / 0.24), long2 = rw * 2 - 0.4, one = long2 / many, gone = Math.floor(many * 0.62), line: P2[] = [[long2 / 2, 0.1], [-long2 / 2, 0.1]]; for (let k = 0; k < many; k++) { const x = -long2 / 2 + k * one; if (k === gone) line.push([x, -0.02], [x + one * 0.4, 0.015], [x + one, -0.03]); else for (let i = 0; i <= 4; i++) line.push([x + one * (i / 4) * 0.995, -0.02 - 0.13 * Math.sin((i / 4) * Math.PI)]); } b.at([cx, ry - 0.08, zt - 0.14], 0, () => b.slab(line, 0.035, { color: own.dress.cloth[1], kind: 'wood', wear: 0.25, bevel: 0 })); }
  // The moon, and under its horns the shutter of the loft: whoever watches there has a candle.
  b.at([cx - rw * 0.1, ry + up * 0.44, zt - 0.14], -0.0, () => b.slab(crescent(up * 0.29, 0.05, own.design.seed), 0.06, { color: hue(own, MOON), kind: 'metal', wear: 0.3, bevel: 0.012 }), 0, 0.35);
  b.at([cx + rw * 0.3, ry + 0.1, zt - 0.15], 0, () => { const q = 0.36, lit = own.alive; b.box(q + 0.1, q + 0.12, 0.05, { color: own.dress.wood, kind: 'wood', wear: 0.2 }); b.at([0, 0.06, 0.03], 0, () => b.box(q, q, 0.015, { color: lit ? HUE.light : 0x2a2018, kind: lit ? 'lamp' : 'plain', glow: lit ? 0.45 : 0, ghost: true })); b.at([-q / 2, 0.04, 0.05], -0.9, () => b.at([q / 2, 0, 0], 0, () => boards(b, q, q + 0.02, { color: own.dress.bright, kind: 'wood', wear: 0.3 }, { bars: false, thick: 0.03 }))); if (lit) b.lamp([0, 0.2, 0.3], 2, 0.4); });
  b.at([left + t * 0.35, y[1] - 0.55, -0.12], 0, () => moon(b, own, 0.55, 0.3));
  // --- The water of ten o'clock.
  // A tank on legs, so that it falls; one pipe, level, under the eave of a gallery then of the next, a rose over each bed.
  const vx = edge(0) - t * 0.7, vz = coreAt(1) - 1.5, stand = Math.max(0.3, H[1] - 1.55), round = edge(1) + t * 0.24, pz = (k: number) => front(k) - 0.62;
  b.at([vx, y[1] - 0.02, vz], 0, () => { for (const p of [-1, 1]) for (const q of [-1, 1]) bar(b, [p * 0.46, 0, q * 0.46], [p * 0.42, stand, q * 0.42], 0.11, 0.11, beam); b.at([0, stand, 0], 0, () => { b.box(1.1, 0.1, 1.1, beam); b.at([0, 0.1, 0], 0, () => boiler(b, 0.46, 1.4, own.alive ? 0x5fa893 : 0x8c8a72)); }); });
  const main: P3[] = [[vx - t * 0.44, tap(1), vz + 0.1], [round, tap(1), vz + 0.1], [round, tap(1), pz(1)], [left + t * 0.32, tap(1), pz(1)]]; for (let k = 2; k < Math.min(n, 4); k++) main.push([left + t * 0.32, tap(k), pz(k)], [mid(k) + t * wide[k] * 0.32, tap(k), pz(k)]);
  pipe(b, main, 0.036);
  pipe(b, [[vx, y[1] + stand + 0.35, vz + 0.42], [vx, y[1] + stand + 0.3, core + 0.1], [vx, 1.3, core + 0.12], [vx, 0.72, core + 0.3]], 0.055); b.at([vx, 1.5, core + 0.17], 0, () => valve(b, 0.16, 0.1, 5)); b.at([vx, y[0], core + 0.42], 0, () => tub(b, 0.3, 0.5, own.alive));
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
  if (n > 2) shell.window({ at: [tx - t * 0.42, 5.0, -0.1], w: 0.56, top: 'round', frame: true, lit: 1 });
  shell.window({ at: [tx + (t * tw) / 2, th - 2.0, -1.5], yaw: (t * Math.PI) / 2, w: 0.7, h: 0.9, top: 'arch', leaves: true, open: 0xefe2c2 });
  // Painted with a string and a nail by the first keeper; his son has never dared to do it again.
  { const my = th - (n > 2 ? 1.35 : 1.5); shell.coat(prism(outline(crescent(n > 2 ? 0.58 : 0.62, 0.06, 3)), -0.3, 0.3).at(tx + t * 0.28, my, -0.1), { color: hue(own, 0xf6e6bc), wear: 0.22 }); }
  shell.coat(box(tw + 0.3, 20, 3.6, 0.02).at(tx, -1, -1.6), { ...own.wall, color: tinted(b, own.wall.color, 0.05) }).coat(box(long + 0.6, 20, 9, 0.02).at(mx, -1, -4.5), { color: hue(own, 0xd9a878), kind: own.wall.kind, wear: own.wall.wear });
  shell.raise(bodies, { more, cut, hand: 0.026, cell: 0.1 });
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
  b.at([tx, th - 0.28, -1.6], 0, () => { for (const s of [-1, 1]) for (const z of [-0.5, 0.5]) bar(b, [s * 0.6, 0, z], [s * 0.5, 0.95, z * 0.9], 0.11, 0.11, own.wood); b.at([0, 0.95, 0], 0, () => { b.box(1.3, 0.1, 1.3, own.wood); b.at([0, 0.1, 0], 0, () => boiler(b, 0.55, 1.35, hue(own, 0x5fa893))); b.at([0.1, 1.75, 0.0], 0, () => dish(b, 0.95, { tilt: 0.62, flaw: 'patched', ...(own.alive ? {} : { color: 0x7d7a62, under: 0x5f5648 }) })); }); });
  // Down the back corner of the tower, a wheel, then from the gutter of a tier to that of the next, to the tub of the street.
  const px = tx + t * (tw / 2 + 0.09), pz = -2.72, gate = x0 + t * (aisle + 0.08), last = rows - 1, gutter = (i: number) => face(i) - 1.44; pipe(b, [[tx + t * 0.4, th + 0.95, -1.75], [px, th + 0.95, -1.75], [px, th - 0.1, pz], [px, top(last) + 0.55, pz], [px, top(last) + 0.55, gutter(last)], [gate + t * 0.2, top(last) + 0.12, gutter(last)]], 0.055);
  b.at([px + t * 0.05, top(last) + 1.25, pz], (t * Math.PI) / 2, () => valve(b, 0.2, 0.08, 5));
  for (let i = last; i >= 0; i--) pipe(b, [[gate + t * 0.12, top(i) + 0.05, gutter(i)], [gate, top(i) + 0.05, gutter(i) + 0.12], [gate, top(i) + 0.05, face(i) + 0.07], [gate, (i ? top(i - 1) : 0.45) + 0.1, face(i) + (i ? 0.07 : 0.16)]], 0.032);
  b.at([gate, 0, face(0) + 0.3], 0, () => tub(b, 0.23, 0.36, own.alive));
  // The board of the keys, on the side where one comes down in the morning.
  own.extra(b, 0.1, () => b.at([tx + t * (tw / 2 + 0.03), 1.55, -0.62], (t * Math.PI) / 2, () => { b.box(0.62, 0.5, 0.035, { color: own.dress.bright, kind: 'wood', wear: 0.25 }); b.at([0, 0.5, 0.03], 0, () => b.box(0.7, 0.05, 0.12, own.wood)); for (let k = 0; k < 8; k++) { const x = -0.22 + 0.147 * (k % 4), y2 = k < 4 ? 0.4 : 0.19; b.at([x, y2, 0.02], 0, () => { b.tube([[0, 0, 0], [0, 0, 0.04], [0, 0.015, 0.05]], 0.006, 4, { color: HUE.brass, kind: 'metal', ghost: true }); if (own.alive ? k !== 5 : k === 5) { b.tube([[0, 0.0, 0.035], [0.004, -0.11, 0.035]], 0.008, 4, { color: HUE.iron, kind: 'metal', ghost: true }); b.at([0.0, -0.15, 0.035], 0, () => b.box(0.045, 0.055, 0.012, { color: [HUE.ivory, own.dress.cloth[0], 0x5f7fa0, HUE.chevron][k % 4], kind: 'wood', bevel: 0, ghost: true })); } }); } }));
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
  b.at([0, ridge, zr], 0, () => roofing(b, W, { run: front, drop: front * slope, sag: 0.24, droop: (u, v) => 0.18 * v * Math.max(0, (t > 0 ? 1 - u : u) - 0.6) / 0.4, color, share: 0.09, tile: 0.58, step: 1.05, moss: 0.24, rafters: 0.9, ridge: false }));
  // The ridge: tiles astride both slopes, bedded in mortar; the wind has taken one, one has slid.
  { const m = Math.round(W / 0.46), gone = Math.floor(m * 0.7), sagAt = (x: number) => ridge - 0.24 * Math.sin((x / W + 0.5) * Math.PI); b.tube(Array.from({ length: 13 }, (_, k) => { const x = (k / 12 - 0.5) * (W - 0.1); return [x, sagAt(x) + 0.05, zr] as P3; }), 0.17, 8, { color: hue(own, 0xd8c7a4), kind: 'plaster', wear: 0.3 }); for (let k = 0; k < m; k++) { if (k === gone) continue; const x = ((k + 0.5) / m - 0.5) * W, one = W / m, sl = k === gone + 1 ? 0.12 : 0, big = 0.23; b.at([x + sl, sagAt(x) + 0.09, zr], 0, () => b.sheet((u, v) => { const a = (v - 0.5) * 3.5, q = big * (1 + 0.1 * (u - 0.5)); return [(u - 0.5) * (one + 0.05), Math.cos(a) * q, -Math.sin(a) * q * 1.15]; }, 1, 7, 0.03, { color: tinted(b, k % 6 === 2 ? 0x8f7a4a : color, 0.12), kind: 'terracotta', wear: 0.15 }), 0, b.between(-0.03, 0.03) + 0.24 * Math.PI / W * Math.cos((x / W + 0.5) * Math.PI) * -1); } }
  for (let k = 0; k < 3; k++) b.at([(k - 1) * (W / 3), ridge - [0.1, 0.13, 0.1][k], zr - 0.06], Math.PI, () => sheeting(b, W / 3 + (k === 1 ? 0.62 : 0.1), zr - back + 0.4, (zr - back + 0.4) * ((ridge - eave) / (zr - back)) - 0.22, hue(own, [0xa5503f, 0x8f9a94, 0x9a7a5a][k]), 0.27), 0, [0.055, 0, -0.055][k]);
  // Where it leaked: two sheets of tin and a stone. The roofer has left his ladder: he comes back every autumn.
  { const tilt = Math.atan(slope), patch = (x: number, z: number, pw: number, run: number, color2: number, lift: number) => b.at([x, on(z) + lift, z], 0, () => { sheeting(b, pw, run, run * slope, hue(own, color2)); b.tube([[-pw / 2, -run * slope - 0.012, run], [pw / 2, -run * slope - 0.012, run]], 0.026, 7, { color: hue(own, color2), kind: 'metal', wear: 0.4, ghost: true }); for (const q of [0.08, 0.5, 0.9]) for (const s of [-0.42, 0, 0.42]) b.at([s * pw, -run * slope * q + 0.024, run * q], 0, () => b.lathe([[0.03, 0], [0.024, 0.014], [0, 0.02]], 6, { color: HUE.iron, kind: 'metal', ghost: true, fine: true }), tilt); });
    const z = -1.5, x = t * w * 0.13; patch(x, z, 1.15, 0.95, 0x8f9a94, 0.17); patch(x + 0.62, z + 0.14, 0.8, 0.78, 0x5f7fa0, 0.21);
    // What it lets through has made a garden: a tuft between two tiles, under its edge.
    if (own.alive) b.at([x - 0.22, on(z + 1.12) + 0.13, z + 1.12], 0, () => { for (let k = 0; k < 6; k++) b.blade([0.03 * (k % 3), 0, 0], k * 1.1, 0.5, b.between(0.16, 0.28), 0.07, 0.6, HUE.leaf, HUE.young, 2); });
    // The ladder of the roofer is hooked over the ridge by two arms of iron.
    const lx = t * w * 0.42; for (const s of [-1, 1]) { b.tube([[lx + s * 0.19, on(zr + 0.32) + 0.17, zr + 0.32], [lx + s * 0.21, on(-1.3) + 0.17, -1.3]], 0.034, 6, { color: 0x9a7048, kind: 'wood', ghost: true }); b.tube(curve([[lx + s * 0.19, on(zr + 0.62) + 0.21, zr + 0.62], [lx + s * 0.19, on(zr + 0.25) + 0.23, zr + 0.25], [lx + s * 0.19, ridge + 0.24, zr - 0.02], [lx + s * 0.19, ridge + 0.02, zr - 0.3], [lx + s * 0.19, ridge - 0.22, zr - 0.38]], 8), 0.02, 5, { color: HUE.iron, kind: 'metal', ghost: true }); }
    for (let k = 0; k < 9; k++) { const q = zr + 0.45 + k * 0.26; b.tube([[lx - 0.25, on(q) + 0.2, q], [lx + 0.25, on(q) + 0.2, q]], 0.022, 5, { color: tinted(b, 0x9a7048, 0.1), kind: 'wood', ghost: true }); } }
  // --- Three dormers: large, middling, small. The small one is always the last awake.
  const dorm = (x: number, z: number, dw: number, dh: number, state: number) => b.apart(() => { const y = on(z) - 0.28, deep = Math.min(z - zr, (dh + 0.55) / slope + 0.4); b.at([x, y, z], 0, () => {
    const paint = [own.dress.door, own.dress.bright, own.dress.cloth[0]][state], up = dw * 0.42, side = dw / 2 + 0.24;
    cabin(b, own, { w: dw, h: dh, d: deep, colors: [paint, paint, tinted(b, paint, 0.1), own.dress.wood], frame: own.dress.wood, window: { x: 0, y: dh * 0.3, w: dw * 0.58, h: dh * 0.56, open: state === 1 ? undefined : state ? HUE.chevron : 0xefe2c2, shut: state === 1 }, back: false });
    for (const s of [-1, 1]) b.at([0, dh + up, -deep / 2 + 0.12], (s * Math.PI) / 2, () => roofing(b, deep + 0.42, { run: side, drop: up, sag: 0.01, color, tile: 0.44, step: 0.8, rafters: 0, ridge: s > 0, board: 0.08 }));
    b.at([0, dh - 0.02, 0.03], 0, () => b.slab([[-dw / 2, 0], [dw / 2, 0], [0, up - 0.08]], 0.06, { color: paint, kind: 'wood', wear: 0.25 })); if (state !== 1) b.at([0, dh + up * 0.36, 0.045], 0, () => (state ? b.lathe([[up * 0.17, 0], [up * 0.16, 0.012], [0, 0.012]], 12, { color: 0x2a2018, kind: 'plain', ghost: true }) : undefined), Math.PI / 2); if (!state) b.at([0, dh + up * 0.38, 0.08], 0, () => b.slab(crescent(up * 0.24, 0.04, 2), 0.03, { color: hue(own, MOON), kind: 'metal', wear: 0.25, bevel: 0.006 }), 0, 0.4);
    own.lived(b, () => { if (state !== 1) own.extra(b, 0.3, () => b.at([dw * 0.12, dh * 0.3, 0.14], 0, () => pot(b, 0.09 * dw + 0.03, 0.14 * dw + 0.04, HUE.tile, 'flower'))); if (!state) own.extra(b, 0.4, () => b.at([-dw * 0.14, dh * 0.3 + 0.02, 0.2], 0, () => rug(b, 0.5, 0.75, [own.dress.cloth[0], HUE.ivory, own.dress.cloth[0]], HUE.chevron, { folds: 0.03 }))); });
  }); });
  const low = z0 - 0.55; { const q = n > 2 ? 1 : 0.78; dorm(-t * w * 0.27, low, 2.05 * q, 1.75 * q, 0); dorm(-t * w * 0.0, low - 0.15 * q, 1.45 * q, 1.35 * q, 1); dorm(t * w * 0.25, low - 0.3 * q, 0.95 * q, 0.95 * q, 2); }
  // The second row, for those who come up to one's knee; and on the ridge, the light that one sees from the other side of the desert.
  { const z = zr + (n > 2 ? 1.05 : 0.95); const q = n > 2 ? 0.7 : 0.6; dorm(-t * w * 0.135, z, q, q * 0.94, 2); dorm(-t * w * 0.42, z + 0.05, q, q * 0.94, 1); if (n > 2) dorm(t * w * 0.06, z + 0.1, 0.7, 0.66, 2); }
  b.at([t * w * 0.2, ridge - 0.42, zr], 0, () => { const q = 0.42, tall = 0.95, look: Look = { color: own.dress.door, kind: 'wood', wear: 0.25 }; b.box(q * 2 + 0.2, 0.55, q * 2 + 0.2, look); for (const p of [-1, 1]) for (const r of [-1, 1]) bar(b, [p * q, 0.5, r * q], [p * q, 0.55 + tall, r * q], 0.09, 0.09, own.wood); for (let k = 0; k < 4; k++) b.at([0, 0.55, 0], (k * Math.PI) / 2, () => b.at([0, 0, q], 0, () => { b.box(q * 2, tall, 0.012, { color: own.alive ? 0xffd9a0 : 0x6a6454, kind: 'glass', glow: own.alive ? 0.7 : 0, ghost: true, bevel: 0 }); b.box(0.04, tall, 0.04, { ...look, ghost: true }); b.at([0, tall * 0.55, 0], 0, () => b.box(q * 2, 0.035, 0.04, { ...look, ghost: true })); })); b.at([0, 0.55 + tall, 0], Math.PI / 4, () => b.lathe([[0.72, -0.04], [0.74, 0], [0.4, 0.22], [0.1, 0.52], [0, 0.54]], 4, { color: own.alive ? 0x4d9584 : 0x8c8a72, kind: 'copper', wear: 0.2 })); b.at([0, 1.02 + tall, 0], 0, () => { b.lathe([[0.05, 0], [0.09, 0.08], [0.03, 0.17], [0, 0.18]], 10, { color: HUE.oxide, kind: 'copper' }); b.at([0, 0.38, 0], 0, () => b.slab(crescent(0.2, 0.03, 1), 0.03, { color: hue(own, MOON), kind: 'metal', wear: 0.2, bevel: 0.006 }), 0, 0.4); }); if (own.alive) b.lamp([0, 1.0, 0.7], 6, 0.9); });
  b.at([rx, ridge - 2.1, zr - 0.7], 0, () => { b.box(0.85, 3.35, 0.8, { ...own.wall, bevel: 0.06 }); b.at([0, 3.3, 0], 0, () => { block(b, 1.05, 0.14, 1.0, { color: own.dress.foot, kind: 'terracotta' }); for (const s of [-1, 1]) b.at([s * 0.22, 0.14, 0], 0, () => b.lathe([[0.15, 0], [0.12, 0.3], [0.17, 0.42], [0.1, 0.42], [0, 0.3]], 9, { color: HUE.tile, kind: 'terracotta' })); }); });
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
  vine(b, own, [[gx - t * 1.95, 0.1, z0 + 0.16], [gx - t * 1.95, 1.5, z0 + 0.16], [gx - t * 1.9, 2.35, z0 + 0.18], [gx - t * 1.6, 2.72, z0 + 0.2]], 0.35, 0.45);
}

export const TYPE: Typology = {
  name: 'Hôtel', floors: [2, 3], width: [9.5, 13], deep: 7.5, matters: ['adobe', 'lime', 'wood', 'brick'], dresses: ['petals', 'gardens', 'harbour', 'belt', 'cliff'],
  plans: ['Les trois tailles', 'Les gradins', 'Le grand toit'],
  draw(b, own) { [sizes, tiers, roofed][own.plan](b, own); },
};
