import * as THREE from 'three';
import { ground, tinted, worn, type Rough } from '../architecture/clay/masonry';
import { box, capsule, carve, cylinder, ellipsoid, fuse, meet, prism, rect, torus, type Shape } from '../architecture/clay/sdf';
import { curve, disc, rectangle, type Builder, type Clay, type Look, type P2, type P3 } from '../architecture/mesh';
import { HUE, timber } from './fittings';

/** Hardware of the first houses of the street: great stones, sheet iron, round timber, tools, washing. */
const H = HUE, TAU = Math.PI * 2, WOOD: Look = { color: H.wood, kind: 'wood', wear: 0.12 }, IRON: Look = { color: H.iron, kind: 'metal', wear: 0.18 };
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const v3 = (p: P3) => new THREE.Vector3(...p), p3 = ({ x, y, z }: THREE.Vector3): P3 => [x, y, z];
const small = (b: Builder, shape: Shape, look: Look, cell = 0.03) => b.clay(shape, look, { cell, error: cell * 0.12, care: 0.4, bump: 0.08 });

// --- Great stones -------------------------------------------------------------------------------------------------

interface Block { x: number; y: number; z: number; w: number; h: number; d: number; cos: number; sin: number; look: Look }
/** A wall of large swollen blocks, all in one clay: each keeps its own tint and the joints stay dark. */
export class Masonry {
  readonly parts: Shape[] = [];
  private readonly blocks: Block[] = [];
  constructor(private readonly b: Builder, private readonly look: Look, private readonly mix = 0.1) {}
  /** One block standing on `at`. */
  add(w: number, h: number, d: number, at: P3, yaw = 0, { look = this.look, round = 0.06, roll = 0, ...rough }: Rough & { look?: Look; roll?: number } = {}): this {
    const { b } = this, swollen = meet(0.05, box(w, h, d, round), ellipsoid(w * 0.9, h * 0.94, d * 0.62).at(0, h / 2, 0));
    this.parts.push(worn(b, swollen, { bites: 7, deep: 0.1, nicks: 1, uneven: 0.012, ...rough }).at(at[0], at[1], at[2], yaw, 0, roll));
    this.blocks.push({ x: at[0], y: at[1] + h / 2, z: at[2], w: w / 2, h: h / 2, d: d / 2, cos: Math.cos(yaw), sin: Math.sin(yaw), look: { ...look, color: tinted(b, look.color, this.mix) } });
    return this;
  }
  /** Blocks of every size over a face, fitted as they came: from `at`, along its own x, looking along its own z. `span`: where the face starts and stops, at each height. */
  face(at: P3, yaw: number, top: number, span: (y: number) => [number, number], { unit = [0.34, 0.3], deep = 0.5, out = 0.07, from = -0.5, lean = 0, large = 1, skip }: { unit?: P2; deep?: number; out?: number; from?: number; lean?: number; /** 0..1, how many large ones. */ large?: number; skip?: (x: number, y: number, w: number, h: number) => boolean } = {}): this {
    const { b } = this, cos = Math.cos(yaw), sin = Math.sin(yaw), rows = Math.max(1, Math.round((top - from) / unit[1])), [a0, a1] = span((from + top) / 2), cols = Math.max(1, Math.round((a1 - a0) / unit[0])), taken = new Uint8Array(rows * cols);
    const lines = Array.from({ length: rows + 1 }, (_, j) => lerp(from, top, j / rows) + (j && j < rows ? b.between(-0.05, 0.05) : 0));
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      if (taken[j * cols + i]) continue;
      let room = 1; while (i + room < cols && !taken[j * cols + i + room]) room++;
      const tall = Math.min(rows - j, b.random() < 0.3 * large ? 3 : b.random() < 0.62 ? 2 : 1), want = tall === 1 ? 2 + Math.floor(b.random() * 3) : 2 + Math.floor(b.random() * 2.4 + large * 0.7);
      const wide = room - want < 2 ? Math.min(room, want + 1) : want;
      for (let v = 0; v < tall; v++) for (let u = 0; u < wide; u++) taken[(j + v) * cols + i + u] = 1;
      const y0 = lines[j], y1 = lines[j + tall], h = y1 - y0, y = y0 + h / 2, [x0, x1] = span(y), jog = (k: number) => (k && k < cols ? 0.05 * Math.sin(k * 7.3 + j * 2.1) : 0), from0 = lerp(x0, x1, i / cols) + jog(i), to = lerp(x0, x1, (i + wide) / cols) + jog(i + wide), w = to - from0, x = (from0 + to) / 2;
      if (skip?.(x, y, w, h)) continue;
      const z = out + (b.random() < 0.18 ? b.between(0.04, 0.1) : 0) + b.between(-0.025, 0.025) - lean * Math.max(0, y) - deep / 2;
      this.add(w - 0.012, h - 0.01, deep, [at[0] + x * cos + z * sin, at[1] + y0, at[2] - x * sin + z * cos], yaw + b.between(-0.015, 0.015), { roll: b.between(-0.012, 0.012) });
    }
    return this;
  }
  tone = (x: number, y: number, z: number): Look => {
    let best = Infinity, look = this.look;
    for (const k of this.blocks) {
      const dy = Math.abs(y - k.y) - k.h; if (dy > best) continue;
      const u = x - k.x, v = z - k.z, d = Math.max(Math.abs(u * k.cos - v * k.sin) - k.w, dy, Math.abs(u * k.sin + v * k.cos) - k.d);
      if (d < best) { best = d; look = k.look; }
    }
    return look;
  };
  /** `core`: what is behind the joints. */
  draw(core: Shape[], tools: Shape[] = [], { wobble = 0.03, seed = 3, soft = 0.05, ...clay }: Clay & { wobble?: number; seed?: number; soft?: number } = {}): void {
    let shape = fuse(0.012, ...this.parts, ...core);
    if (tools.length) shape = carve(soft, shape, ...tools);
    this.b.clay(shape.wobble(wobble, 2.3, seed), this.tone, { cell: 0.075, error: 0.009, care: 0.7, among: ground(), floor: -0.45, bump: 0.08, ...clay });
  }
}
/** Flat stones laid over one another down a slope, from y = 0 at the wall along +z: thick, broken, none of the same size. */
export function slates(b: Builder, w: number, run: number, drop: number, look: Look = { color: 0xa8895f, kind: 'stone', wear: 0.15 }, { moss = 0.3, each = 0.55, thick = 0.095, rafters = 0.8, sag = 0.07 }: { moss?: number; each?: number; thick?: number; rafters?: number; sag?: number } = {}): void {
  const long = Math.hypot(run, drop), lean = Math.atan2(drop, run), step = 0.36, rows = Math.max(2, Math.round(long / step)), green = new THREE.Color(H.moss), own = new THREE.Color();
  b.at([0, 0, 0], 0, () => {
    b.at([0, -0.08 - sag, long / 2 - 0.03], 0, () => b.box(w - 0.12, 0.05, long - 0.1, { ...WOOD, color: H.dark, bevel: 0.01 }));
    for (let row = 0; row < rows; row++) {
      const z = (row + 1) * (long / rows) + b.between(-0.02, 0.02);
      for (let x = -w / 2 - (row % 2 ? each * 0.3 : 0); x < w / 2 - 0.08;) {
        let one = each * b.between(0.6, 1.45); if (w / 2 - x - one < each * 0.4) one = w / 2 - x + b.between(0, 0.06);
        const x0 = Math.max(x, -w / 2 - 0.05), wide = x + one - x0, deep = Math.min(z + 0.04, step * b.between(1.5, 1.85)), bite = () => b.between(0.02, 0.1), d = b.between(-0.05, 0.04);
        x += one;
        if (wide < 0.14) continue;
        // Its lower edge is broken, its corners gone: drawn from above, then laid down.
        const ring: P2[] = [[-wide / 2 + 0.012, deep], [-wide / 2 + 0.012, bite()], [-wide / 2 + bite() * 1.4, d * 0.5], [wide * b.between(-0.2, 0.2), d - 0.01], [wide / 2 - bite() * 1.4, -d * 0.4], [wide / 2 - 0.012, bite()], [wide / 2 - 0.012, deep]];
        const tone = own.setHex(tinted(b, look.color, 0.16)).lerp(green, b.random() < moss ? b.between(0.12, 0.5) : 0).getHex();
        b.at([x0 + wide / 2, 0.012 + b.between(0, 0.03) - sag * (1 - ((x0 + wide / 2) / (w / 2)) ** 2), z], b.between(-0.05, 0.05), () => b.slab(ring, thick * b.between(0.75, 1.3), { ...look, color: tone, bevel: 0.026, soft: true, ghost: true, front: rafters > 0 }), -Math.PI / 2 + 0.085 + b.between(-0.02, 0.03), 0);
      }
    }
  }, lean);
  if (rafters) for (let k = 0, n = Math.max(2, Math.round(w / rafters)); k < n; k++) { const x = ((k + 0.5) / n - 0.5) * w; log(b, [x, -0.2, -0.1], [x + b.between(-0.04, 0.04), -0.2 - drop, run + b.between(0.04, 0.16)], 0.075); }
}

// --- Timber and sheet iron ----------------------------------------------------------------------------------------

/** A trunk hardly squared, thinner at its end, its knots left on. */
export function log(b: Builder, from: P3, to: P3, r = 0.11, r1 = r * 0.86, look: Look = WOOD): void {
  const a = v3(from), way = v3(to).sub(a), long = way.length(), seed = Math.floor(b.random() * 99), knots = Math.min(3, Math.round(long / 1.1)), parts: Shape[] = [capsule([0, 0, r * 0.4], [0, 0, long - r1 * 0.4], r, r1)];
  for (let k = 0; k < knots; k++) { const t = b.between(0.2, 0.85), q = b.random() * TAU, own = lerp(r, r1, t); parts.push(ellipsoid(own * 0.42, own * 0.42, own * 0.6).at(Math.cos(q) * own * 0.8, Math.sin(q) * own * 0.8, long * t)); }
  const shape = meet(0.02, fuse(r * 0.5, ...parts), box(r * 5, r * 5, long, 0.02).at(0, -r * 2.5, long / 2)).wobble(r * 0.16, 0.9, seed).uneven(r * 0.07, r * 2.4, seed, 2);
  b.at(from, Math.atan2(way.x, way.z), () => b.clay(shape, { ...look, color: tinted(b, look.color, 0.08) }, { cell: Math.max(0.034, r * 0.48), error: 0.0105, care: 0.3, bump: 0.05 }), -Math.atan2(way.y, Math.hypot(way.x, way.z)));
}
/** Boards laid flat, along x, their top at y = 0. None quite as long as its neighbour. */
export function deck(b: Builder, w: number, d: number, look: Look = { ...WOOD, color: 0x8a6545 }, { each = 0.19, thick = 0.055, gone = 0 }: { each?: number; thick?: number; gone?: number } = {}): void {
  const n = Math.max(2, Math.round(d / each));
  for (let k = 0; k < n; k++) { if (b.random() < gone) continue; b.at([b.between(-0.03, 0.03), -thick + b.between(-0.006, 0.006), ((k + 0.5) / n - 0.5) * d], b.between(-0.008, 0.008), () => b.box(w + b.between(-0.05, 0.05), thick, d / n - 0.014, { ...look, color: tinted(b, look.color, 0.12), bevel: 0.014, soft: true, ghost: true })); }
  b.at([0, -thick / 2, 0], 0, () => b.at([0, 0, 0], 0, () => b.stopPlate(w, d), Math.PI / 2));
}
/** Posts and rails along a line: every baluster cut from what there was. */
export function railing(b: Builder, line: P3[], h = 0.78, { each = 0.2, look = WOOD, post = 0.05, ends = true }: { each?: number; look?: Look; post?: number; ends?: boolean } = {}): void {
  for (let k = 0; k + 1 < line.length; k++) {
    const a = line[k], c = line[k + 1], long = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = Math.max(1, Math.round(long / each)), up = (p: P3, y: number): P3 => [p[0], p[1] + y, p[2]];
    timber(b, up(a, h), up(c, h + b.between(-0.02, 0.02)), post * 1.5, post * 1.7, look); timber(b, up(a, 0.13), up(c, 0.13), post * 1.1, post * 1.2, { ...look, ghost: true });
    for (let i = 1; i < n; i++) { const t = i / n + b.between(-0.012, 0.012), p: P3 = [lerp(a[0], c[0], t), lerp(a[1], c[1], t), lerp(a[2], c[2], t)], r = b.between(0.017, 0.026); b.tube([up(p, 0.12), [p[0] + b.between(-0.012, 0.012), p[1] + h * 0.5, p[2]], up(p, h)], r, 6, { ...look, color: tinted(b, look.color, 0.14), ghost: true, fine: true }); }
  }
  line.forEach(([x, y, z], k) => { if (ends || (k && k < line.length - 1)) log(b, [x, y - 0.12, z], [x + b.between(-0.015, 0.015), y + h + 0.09, z], post * 1.05, post * 0.9, look); });
}
/** Wavy iron nailed on a slope, from y = 0 at the wall down along +z; or over any curve: `form` gives the point and what is up there. */
export function tin(b: Builder, form: (u: number, v: number) => P3, [cols, rows]: [number, number], { waves = 7, deep = 0.022, colors = [0xa39a92, 0x9a8f86, 0xa5503f, 0x8d7468], wear = 0.3, nv = 3, gone }: { waves?: number; deep?: number; colors?: readonly number[]; wear?: number; nv?: number; /** The wind took it. */ gone?: (i: number, j: number) => boolean } = {}): void {
  const n = waves * (b.far ? 1 : 3), a = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    if (gone?.(i, j)) continue;
    const u0 = (i - 0.04) / cols, u1 = (i + 1.04) / cols, v0 = (j - (j ? 0.07 : 0)) / rows, v1 = (j + 1 + b.between(-0.02, 0.05)) / rows, lift = 0.012 * ((i % 2) + (rows - j) * 0.9) + b.between(0, 0.012), curl = b.random() < 0.3 ? b.between(0.03, 0.09) : 0.01, corner = b.random() < 0.5 ? 0 : 1, look: Look = { color: tinted(b, b.pick(colors), 0.08), kind: 'metal', wear: wear + b.between(-0.1, 0.2) };
    b.sheet((u, v) => {
      const s = lerp(u1, u0, u), t = lerp(v0, v1, v), e = 0.004, at = form(s, t);
      a.set(...form(s + e, t)).sub(c.set(...form(s - e, t))); d.set(...form(s, t + e)).sub(c.set(...form(s, t - e)));
      const up = d.cross(a).normalize(), rise = deep * Math.sin(u * waves * TAU) + lift + curl * Math.max(0, v - 0.72) ** 2 * 9 * Math.abs(u - corner);
      return [at[0] + up.x * rise, at[1] + up.y * rise, at[2] + up.z * rise];
    }, n, nv, 0.012, look, { ...look, color: 0x6e5a4c });
  }
}
/** Hung between two points. */
export const slack = (from: P3, to: P3, sag: number, parts = 14): P3[] => Array.from({ length: parts + 1 }, (_, k) => { const t = k / parts; return [lerp(from[0], to[0], t), lerp(from[1], to[1], t) - sag * 4 * t * (1 - t), lerp(from[2], to[2], t)] as P3; });
export function rope(b: Builder, from: P3, to: P3, sag = 0, r = 0.014, color = 0xb99a66): void { b.tube(sag ? slack(from, to, sag) : [from, to], r, 5, { color, kind: 'straw', ghost: true }); }
export function chain(b: Builder, from: P3, to: P3, size = 0.045, color: number = H.iron): void {
  const a = v3(from), way = v3(to).sub(a), n = Math.max(1, Math.round(way.length() / (size * 1.5)));
  b.at(from, Math.atan2(way.x, way.z), () => { for (let k = 0; k < n; k++) b.at([0, 0, (k + 0.5) * (way.length() / n)], 0, () => b.stamp(`link ${size} ${color}`, (s) => s.tube(Array.from({ length: 7 }, (_, i) => { const q = (i / 6) * TAU; return [Math.cos(q) * size * 0.55, 0, Math.sin(q) * size] as P3; }), size * 0.2, 4, { color, kind: 'metal', wear: 0.2, ghost: true, fine: true }, false)), 0, (k % 2) * (Math.PI / 2)); }, -Math.atan2(way.y, Math.hypot(way.x, way.z)));
}

// --- Things one works with ----------------------------------------------------------------------------------------

/** An iron drum with its two ribs, dented. */
export function drum(b: Builder, color: number, { r = 0.27, h = 0.82, open = false, wear = 0.3 }: { r?: number; h?: number; open?: boolean; wear?: number } = {}): void {
  b.lathe([[r * 0.96, 0], [r * 1.03, 0.012], [r, 0.03], [r, h * 0.31], [r * 1.05, h * 0.33], [r, h * 0.35], [r * 0.99, h * 0.64], [r * 1.05, h * 0.66], [r, h * 0.68], [r, h - 0.03], [r * 1.03, h - 0.012], [r * 0.95, h], [r * 0.93, h - 0.025], [open ? r * 0.92 : 0, open ? h * 0.72 : h - 0.028], ...(open ? [[0, h * 0.72] as P2] : [])], 22, { color, kind: 'metal', wear });
  if (!open) b.at([r * 0.5, h - 0.025, 0], 0, () => b.lathe([[0.04, 0], [0.035, 0.02], [0, 0.022]], 9, { ...IRON, ghost: true, fine: true }));
}
/** A fat tyre with its blocks, lying at y = 0. */
export function tyre(b: Builder, r = 0.36, w = 0.24): void {
  b.stamp(`tyre ${r} ${w}`, (s) => {
    const rubber: Look = { color: 0x3b3431, kind: 'plain', wear: 0.2 };
    s.lathe([[r * 0.56, w * 0.3], [r * 0.6, w * 0.08], [r * 0.78, 0], [r * 0.93, w * 0.08], [r * 0.97, w * 0.3], [r * 0.97, w * 0.7], [r * 0.93, w * 0.92], [r * 0.78, w], [r * 0.6, w * 0.92], [r * 0.56, w * 0.7], [r * 0.6, w * 0.5], [r * 0.56, w * 0.3]], 20, rubber);
    for (let k = 0; k < 14; k++) for (const side of [0, 1]) { const a = ((k + side * 0.5) / 14) * TAU; s.at([Math.sin(a) * r * 0.955, w * (0.27 + side * 0.46), Math.cos(a) * r * 0.955], a, () => s.at([0, 0, 0], 0, () => s.slab(rectangle(r * 0.26, w * 0.4), r * 0.075, { ...rubber, color: 0x453d38, bevel: 0, ghost: true, front: true, fine: true }), 0, side ? 0.25 : -0.25)); }
  });
}
/** The iron of a wheel, in a tyre lying at y = 0. */
export function rim(b: Builder, r = 0.2, w = 0.24, color: number = H.copper): void {
  const look: Look = { color, kind: 'metal', wear: 0.35, ghost: true };
  b.lathe([[r * 0.25, w * 0.5], [r * 0.62, w * 0.42], [r * 0.95, w * 0.56], [r * 1.04, w * 0.86], [r, w * 0.88], [r * 0.9, w * 0.6], [r * 0.6, w * 0.5], [r * 0.3, w * 0.62], [r * 0.24, w * 0.74], [0, w * 0.76]], 18, look);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; b.at([Math.sin(a) * r * 0.42, w * 0.55, Math.cos(a) * r * 0.42], 0, () => b.lathe([[0.02, 0], [0.018, 0.03], [0, 0.034]], 6, { ...IRON, ghost: true, fine: true })); }
}
export function bucket(b: Builder, r = 0.15, h = 0.27, color = 0x9b938a, fill?: number): void {
  b.lathe([[r * 0.72, 0], [r * 0.74, 0.015], [r, h - 0.01], [r * 1.06, h], [r * 0.95, h], [r * 0.9, h * 0.8], [0, h * 0.8]], 16, { color, kind: 'metal', wear: 0.25, ghost: true });
  if (fill !== undefined) b.at([0, h * 0.82, 0], 0, () => b.slabRound(r * 0.9, { color: fill, kind: fill === H.water ? 'water' : 'sand', ghost: true, front: true }));
  b.tube(curve([[-r, h * 0.96, 0], [-r * 0.9, h * 1.25, r * 0.4], [0, h * 1.38, r * 0.62], [r * 0.9, h * 1.25, r * 0.4], [r, h * 0.96, 0]], 12), 0.008, 5, { ...IRON, ghost: true, fine: true });
}
export function kettle(b: Builder, r = 0.12, color = 0x3f5f6a): void {
  const look: Look = { color, kind: 'metal', wear: 0.25, ghost: true };
  b.lathe([[r * 0.8, 0], [r, r * 0.25], [r * 0.96, r * 0.85], [r * 0.6, r * 1.3], [r * 0.5, r * 1.32], [r * 0.4, r * 1.45], [r * 0.12, r * 1.52], [r * 0.14, r * 1.7], [0, r * 1.75]], 16, look);
  b.tube(curve([[r * 0.8, r * 0.5, 0], [r * 1.4, r * 0.8, 0], [r * 1.65, r * 1.35, 0]], 8), (t) => r * (0.22 - 0.1 * t), 7, look);
  b.tube(curve([[-r * 0.8, r * 1.0, 0], [-r * 0.9, r * 1.9, 0], [0, r * 2.35, 0], [r * 0.7, r * 1.95, 0], [r * 0.55, r * 1.3, 0]], 14), r * 0.08, 5, { ...IRON, ghost: true });
}
export function cup(b: Builder, r = 0.045, color: number = H.ivory): void { b.lathe([[r * 0.7, 0], [r, r * 0.5], [r * 1.02, r * 1.9], [r * 0.88, r * 1.9], [r * 0.8, r * 1.4], [0, r * 1.4]], 11, { color, kind: 'metal', wear: 0.1, ghost: true, fine: true }); }
/** Three legs and a round seat, polished by whom one guesses. */
export function stool(b: Builder, h = 0.4, r = 0.17, color: number = H.wood): void {
  b.at([0, h - 0.05, 0], 0, () => b.lathe([[0, 0], [r * 0.9, 0], [r, 0.02], [r * 0.98, 0.045], [r * 0.6, 0.042], [0, 0.034]], 16, { color, kind: 'wood', wear: 0.2 }));
  for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU + 0.4; b.tube([[Math.sin(a) * r * 0.6, h - 0.05, Math.cos(a) * r * 0.6], [Math.sin(a) * r * 1.15, 0, Math.cos(a) * r * 1.15]], 0.022, 6, { ...WOOD, ghost: true }); }
}
export function chair(b: Builder, color: number = H.wood, seat = 0.4): void {
  const look: Look = { color, kind: 'wood', wear: 0.25, bevel: 0.01, soft: true, ghost: true };
  b.at([0, seat - 0.035, 0], 0, () => b.box(0.4, 0.035, 0.38, look));
  for (const x of [-0.17, 0.17]) { b.tube([[x, 0, 0.16], [x, seat - 0.03, 0.15]], 0.02, 6, look); b.tube([[x * 1.05, 0, -0.19], [x, seat, -0.16], [x * 1.04, seat + 0.46, -0.23]], 0.021, 6, look); }
  for (const y of [0.17, 0.31, 0.43]) b.at([0, seat + y, -0.17 - y * 0.12], 0, () => b.slab(rectangle(0.35, 0.06, 0.02), 0.018, look), -0.14);
}
/** Four legs, a thick top whose upper side is at y = `h`. */
export function table(b: Builder, w = 0.9, d = 0.5, h = 0.66, color: number = H.wood): void {
  b.at([0, h, 0], 0, () => deck(b, w, d, { color, kind: 'wood', wear: 0.2 }, { each: 0.16, thick: 0.05 }));
  for (const x of [-1, 1]) for (const z of [-1, 1]) timber(b, [x * (w / 2 - 0.06), 0, z * (d / 2 - 0.05)], [x * (w / 2 - 0.08), h - 0.04, z * (d / 2 - 0.07)], 0.06, 0.06, { color, kind: 'wood', wear: 0.15, ghost: true });
}
/** What tools leave on a board: their drawing. Around the middle of the handle, `long` high. */
export const TOOL: Record<'wrench' | 'hammer' | 'saw' | 'trowel' | 'pliers' | 'shears', P2[]> = {
  wrench: [[-0.05, -0.38], [0.05, -0.38], [0.055, 0.22], [0.15, 0.34], [0.14, 0.5], [0.06, 0.52], [0.05, 0.4], [-0.05, 0.4], [-0.06, 0.52], [-0.14, 0.5], [-0.15, 0.34], [-0.055, 0.22]],
  hammer: [[-0.04, -0.5], [0.04, -0.5], [0.035, 0.3], [0.2, 0.3], [0.21, 0.48], [0.03, 0.48], [-0.24, 0.42], [-0.03, 0.31]],
  saw: [[-0.16, -0.5], [0.12, -0.5], [0.14, -0.26], [0.05, 0.5], [-0.02, 0.5], [-0.14, -0.24]],
  trowel: [[-0.035, -0.5], [0.035, -0.5], [0.03, -0.12], [0.14, -0.04], [0.15, 0.2], [0, 0.5], [-0.15, 0.2], [-0.14, -0.04], [-0.03, -0.12]],
  pliers: [[-0.13, -0.5], [-0.06, -0.5], [0, 0.04], [0.06, -0.5], [0.13, -0.5], [0.07, 0.14], [0.08, 0.32], [0.015, 0.46], [-0.015, 0.46], [-0.08, 0.32], [-0.07, 0.14]],
  shears: [[-0.17, -0.5], [-0.05, -0.48], [-0.02, -0.12], [0.02, -0.12], [0.05, -0.48], [0.17, -0.5], [0.12, -0.2], [0.05, 0], [0.09, 0.5], [0, 0.12], [-0.09, 0.5], [-0.05, 0], [-0.12, -0.2]],
};
export function tool(b: Builder, which: keyof typeof TOOL, long = 0.4, look: Look = { color: 0x8d8780, kind: 'metal', wear: 0.2 }): void { b.slab(TOOL[which].map(([x, y]) => [x * long, y * long]), 0.028, { ...look, bevel: 0.008, ghost: true, front: true, fine: true }); }
/** A lamp of enamelled iron over a bench, its cord from y = 0. */
export function shade(b: Builder, drop = 0.6, r = 0.24, color = 0x3f5a50, level = 0.9): void {
  b.tube([[0, 0, 0], [0, -drop, 0]], 0.01, 5, { color: 0x2d2420, kind: 'plain', ghost: true });
  b.at([0, -drop, 0], 0, () => {
    b.lathe([[r * 0.97, -r * 0.72], [r, -r * 0.7], [r * 0.82, -r * 0.4], [r * 0.3, -r * 0.12], [r * 0.2, r * 0.14], [0, r * 0.18]], 20, { color, kind: 'metal', wear: 0.15, ghost: true });
    b.lathe([[r * 0.24, -r * 0.14], [r * 0.78, -r * 0.42], [r * 0.95, -r * 0.7]].reverse() as P2[], 20, { color: 0xf0dcb4, kind: 'metal', ghost: true });
    b.lathe([[0, -r * 0.82], [r * 0.2, -r * 0.7], [r * 0.24, -r * 0.5], [r * 0.12, -r * 0.24]], 10, { color: H.light, kind: 'lamp', glow: 1, ghost: true });
    b.lamp([0, -r * 0.9, 0], 6, level);
  });
}

// --- Cloth --------------------------------------------------------------------------------------------------------

const cloth = (color: number, wear = 0.12): Look => ({ color, kind: 'cloth', wear, ghost: true });
/** Any flat piece of cloth hanging from y = 0, given by its half width at each depth. */
function hung(b: Builder, long: number, half: (v: number) => [number, number], color: number, stripe?: [number, number], phase = b.random() * 9): void {
  b.sheet((u, v) => { const [x0, x1] = half(v), x = lerp(x0, x1, u); return [x, -v * long - 0.015 * Math.cos(x * 9 + phase) * v, 0.035 * Math.sin(x * 11 + phase) * v + 0.02 * Math.sin(v * 5 + phase)]; }, 8, 12, 0.012, cloth(color), undefined, stripe && ((_, v) => ((v * long) % stripe[1] < stripe[1] * 0.42 ? stripe[0] : color)));
}
export type Washing = 'sock' | 'shirt' | 'towel' | 'pants' | 'sheet';
/** One piece of the washing, pinned at y = 0. A sock here has five toes: one for each root. */
export function washing(b: Builder, what: Washing, color: number, second: number = H.red): void {
  if (what === 'sock') {
    b.stamp(`sock ${color} ${second}`, (s) => {
      const parts: Shape[] = [capsule([0, -0.02, 0], [0, -0.24, 0], 0.052, 0.048), ellipsoid(0.058, 0.055, 0.05).at(0, -0.28, 0)];
      for (let k = 0; k < 5; k++) { const a = (k - 2) * 0.42; parts.push(capsule([Math.sin(a) * 0.035, -0.3, 0], [Math.sin(a) * 0.125, -0.32 - Math.cos(a) * 0.11, 0.012 * (k % 2)], 0.021, 0.017)); }
      s.clay(fuse(0.012, ...parts), (_, y) => ({ ...cloth(y > -0.07 || y < -0.35 || (y < -0.14 && y > -0.18) ? second : color) }), { cell: 0.018, error: 0.003, care: 0.4 });
    });
  } else if (what === 'shirt') { hung(b, 0.52, (v) => (v < 0.36 ? [-0.36 + 0.12 * v, 0.36 - 0.12 * v] : [-0.2, 0.2]), color); }
  else if (what === 'pants') { for (const s of [-1, 1]) b.at([s * 0.1, 0, 0], 0, () => hung(b, 0.62, (v) => [-0.1 + (s > 0 ? 0 : 0.02) * v, 0.1], color)); }
  else if (what === 'towel') hung(b, 0.5, () => [-0.2, 0.2], color, [second, 0.17]); else hung(b, 0.85, () => [-0.48, 0.48], color);
  for (const x of what === 'sock' ? [0] : what === 'sheet' ? [-0.42, 0.42] : [-0.15, 0.15]) b.at([x, -0.025, 0.012], 0, () => b.box(0.018, 0.07, 0.024, { ...WOOD, color: 0xc79b62, bevel: 0.004, ghost: true, fine: true }));
}
/** A line and what dries on it. */
export function washingLine(b: Builder, from: P3, to: P3, sag: number, list: readonly [Washing, number, number?][]): void {
  const path = slack(from, to, sag, 40); rope(b, from, to, sag, 0.009, 0xd8c49a);
  const wide = { sock: 0.17, shirt: 0.6, towel: 0.42, pants: 0.42, sheet: 1 } as const, all = list.reduce((s, [w]) => s + wide[w], 0), long = Math.hypot(to[0] - from[0], to[2] - from[2]), gap = Math.max(0.03, (long - all) / (list.length + 1)), yaw = Math.atan2(-(to[2] - from[2]), to[0] - from[0]);
  let x = gap;
  for (const [what, color, second] of list) { const at = path[Math.min(40, Math.round(((x + wide[what] / 2) / long) * 40))]; x += wide[what] + gap; b.at(at, yaw + b.between(-0.1, 0.1), () => washing(b, what, color, second)); }
}
/** A roll of cloth lying along x, its end loose. */
export function bolt(b: Builder, long: number, r: number, color: number, stripe?: number): void {
  b.at([-long / 2, r, 0], 0, () => {
    const bands = stripe === undefined ? 1 : Math.max(3, Math.round(long / 0.3)) | 1;
    for (let k = 0; k < bands; k++) b.at([(k * long) / bands, 0, 0], 0, () => b.lathe([[k ? r : 0, 0], [r, 0], [r * 1.01, long / bands / 2], [r, long / bands], [k === bands - 1 ? 0 : r, long / bands]], 16, { ...cloth(tinted(b, k % 2 ? stripe! : color, 0.05)), ghost: k > 0 }), 0, -Math.PI / 2);
    // The spiral one sees at its end.
    for (const s of [0, 1]) b.tube(Array.from({ length: 30 }, (_, k) => { const q = k * 0.62, own = r * (0.16 + 0.8 * (k / 29)); return [s * long + (s ? 0.004 : -0.004), Math.sin(q) * own, Math.cos(q) * own] as P3; }), 0.006, 4, { ...cloth(new THREE.Color(color).multiplyScalar(0.62).getHex()), fine: true });
    b.at([0, 0, 0], 0, () => b.lathe([[0, -0.06], [r * 0.13, -0.055], [r * 0.13, long + 0.055], [0, long + 0.06]], 8, { ...WOOD, ghost: true, fine: true }), 0, -Math.PI / 2);
  });
}
/** A blanket thrown over something: `form` in metres, u across and v along, its hem fringed. */
export function throwOver(b: Builder, form: (u: number, v: number) => P3, color: number, mark?: number, [nu, nv]: [number, number] = [10, 16]): void {
  b.sheet(form, nu, nv, 0.018, cloth(color, 0.18), undefined, mark === undefined ? undefined : (u, v) => { const k = Math.abs(((u * 3) % 1) * 2 - 1); return Math.abs(((v * 3 + k * 0.5) % 1) - 0.5) < 0.12 ? mark : color; });
}
export { WOOD, IRON, small, v3, p3, TAU, cylinder, torus, prism, rect, disc };
/** The red cloth of the old water round over a wide opening: from y = 0 down, its zigzag sewn on, its hem in threads. */
export function chevrons(b: Builder, w: number, long: number, { color = H.red as number, mark = H.chevron as number, teeth = 5, tear = 0 }: { color?: number; mark?: number; teeth?: number; tear?: number } = {}): void {
  const phase = b.random() * 9, down = (x: number) => long * (1 + 0.1 * Math.sin(x * 2.1 + phase) + (tear && x > w * 0.28 ? tear * (x / w - 0.28) * 4 : 0)), at = (x: number, t: number, out = 0): P3 => [x, -t * down(x) - 0.05 * Math.sin((x / w + 0.5) * Math.PI) * 1.2, 0.05 * Math.sin(x * 4.6 + phase) * (0.25 + t) + 0.16 * t * t + out];
  b.sheet((u, v) => at((u - 0.5) * w, v), 34, 9, 0.016, cloth(color, 0.2), { ...cloth(color, 0.2), color: 0x7e2a22 });
  for (const mid of [0.4, 0.66]) b.sheet((u, v) => { const k = ((u * teeth) % 1) * 2, zig = k < 1 ? k : 2 - k; return at((u - 0.5) * w, mid + (v - 0.5) * 0.13 + (0.5 - zig) * 0.34, 0.024); }, teeth * 6, 1, 0.003, { ...cloth(mark, 0.15), fine: false });
  for (let k = 0, n = Math.round(w / 0.07); k < n; k++) { const x = ((k + 0.5) / n - 0.5) * w, p = at(x, 0.99); b.tube([p, [p[0] + b.between(-0.02, 0.02), p[1] - b.between(0.05, 0.13), p[2]]], 0.009, 4, { ...cloth(k % 3 ? color : mark), fine: true }); }
}
/** Empty boots, side by side, as one leaves them. */
export function boots(b: Builder, color: number = 0x6a4128): void {
  for (const s of [-1, 1]) b.at([s * 0.08, 0, s * 0.02], s * 0.14, () => b.stamp(`boot ${color}`, (one) => one.clay(carve(0.008, fuse(0.03, cylinder(0.055, 0.2, 0.015).at(0, 0.02, -0.02), ellipsoid(0.055, 0.05, 0.11).at(0, 0.045, 0.045)), cylinder(0.042, 0.2).at(0, 0.12, -0.02), box(0.3, 0.1, 0.5).at(0, -0.1, 0)), (_, y) => ({ color: y < 0.022 ? 0x2b1a10 : color, kind: 'plain', wear: 0.3 }), { cell: 0.02, error: 0.003, care: 0.4 })));
}
/** Two wheels with grooves and a hook, hung from a beam. `drop`: m from the beam to the hook. */
export function hoist(b: Builder, drop: number): void {
  const iron: Look = { ...IRON, ghost: true };
  b.at([0, -0.18, 0], 0, () => { b.lathe([[0.05, -0.05], [0.13, -0.045], [0.1, 0], [0.13, 0.045], [0.05, 0.05]], 16, { ...iron, color: 0x5f4a3e }); for (const s of [-1, 1]) b.at([0, 0, 0], 0, () => b.at([0, s * 0.055, 0], 0, () => b.slab([[-0.035, -0.17], [0.035, -0.17], [0.05, 0.1], [-0.05, 0.1]], 0.014, { ...iron, bevel: 0.004 }), -Math.PI / 2)); }, 0, Math.PI / 2);
  for (const z of [-0.12, 0.12]) chain(b, [0, -0.2, z], [0, -drop + 0.16, z * 0.25], 0.042);
  b.at([0, -drop, 0], 0, () => { b.lathe([[0, 0.2], [0.05, 0.18], [0.06, 0.1], [0.03, 0.07], [0, 0.06]], 10, iron); b.tube(curve([[0, 0.08, 0], [0, 0, 0], [0.07, -0.08, 0], [0, -0.15, 0], [-0.075, -0.09, 0], [-0.07, -0.05, 0]], 14), (t) => 0.024 * (1 - 0.4 * t), 8, { color: H.hand, kind: 'metal', wear: 0.1, ghost: true }); });
}
/** One open flower, its face along +z: five to seven petals and a heart. */
export function blossom(b: Builder, r: number, color: number, heart = 0x7a4a20, petals = 6): void {
  const light = new THREE.Color(color).lerp(new THREE.Color(0xfff0c0), 0.3).getHex();
  // Petals go round the way out: a blade rises from its foot, so each one is laid in a turned frame.
  for (let k = 0; k < petals; k++) b.at([0, 0, 0], 0, () => b.at([0, r * 0.1, 0], 0, () => b.blade([0, 0, 0], 0, 1.25 + b.between(-0.15, 0.15), r, r * 0.85, 0.5, color, light, 2)), 0, (k / petals) * TAU);
  b.at([0, 0, r * 0.12], 0, () => b.bud([0, -r * 0.2, 0], r * 0.24, r * 0.4, heart));
}
