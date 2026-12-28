import * as THREE from 'three';
import { stone, STONE } from '../architecture/clay/masonry';
import { capsule, ellipsoid, fuse, noise } from '../architecture/clay/sdf';
import { KIND, type Builder, type P3, type Tone } from '../architecture/mesh';

/** One mass of leaves. `tall`: how many times higher than wide. */
export interface Lump { at: P3; r: number; tall?: number }
/** Three greens from the underside to the sun, and how the leaves lie. */
export interface Foliage {
  under: number; body: number; sun: number;
  /** m, one leaf; twice that from afar, where one leaf stands for a spray. */
  leaf: number;
  /** Its width, in shares of its length. */
  wide?: number;
  /** 1 = hides what is behind it. */
  cover?: number;
  /** -1: they hang as tiles on a roof. 1: they rise as a flame. */
  rise?: number;
  /** m per m, how far their tips stand off the mass: what frays its outline. */
  fray?: number;
  /** Share of flowers, on the side of the light, and their paints. */
  bloom?: number; petals?: readonly number[];
  /** Share of each lump taken by the solid mass under the leaves. 0: none, the sky shows through. */
  core?: number;
}
const FUCHSIA = [0xd23a86, 0xc9356f, 0xe25f9c, 0xb02a68] as const;
export const GREENS = {
  broad: { under: 0x33461f, body: 0x647d33, sun: 0x9fac4c, leaf: 0.3, wide: 0.6, fray: 0.6 },
  citrus: { under: 0x33502a, body: 0x55803a, sun: 0x96ab4a, leaf: 0.24, wide: 0.6, fray: 0.4 },
  cypress: { under: 0x263d24, body: 0x43602f, sun: 0x7f9142, leaf: 0.3, wide: 0.42, rise: 1, fray: 0.34 },
  poplar: { under: 0x33482a, body: 0x5a7636, sun: 0x8f9e4a, leaf: 0.3, wide: 0.62, rise: 0.5, fray: 0.5 },
  hedge: { under: 0x36492a, body: 0x647f36, sun: 0x9dab4c, leaf: 0.24, wide: 0.6, fray: 0.45 },
  bougain: { under: 0x3f5a2b, body: 0x6d8b3a, sun: 0xa3b04e, leaf: 0.22, wide: 0.75, fray: 0.5, bloom: 0.75 },
} satisfies Record<string, Foliage>;

const up = new THREE.Vector3(0, 1, 0), out = new THREE.Vector3(), way = new THREE.Vector3(), side = new THREE.Vector3(), base = new THREE.Vector3(), point = new THREE.Vector3(), zero = new THREE.Vector3(), tone = new THREE.Color();
/** A leaf of two triangles, folded along its rib, lit as the mass it belongs to and not on its own: a crown is one shape. */
function leafAt(b: Builder, from: THREE.Vector3, to: THREE.Vector3, face: THREE.Vector3, wide: number, color: THREE.Color, open: number): void {
  const { plants } = b, first = plants.position.length / 3, piece = b.random(), long = to.length();
  side.crossVectors(to, face).normalize().multiplyScalar(wide / 2);
  b.place([0, 0, 0], zero);
  b.place([from.x, from.y, from.z], base);
  plants.marks.push(plants.index.length);
  color.convertLinearToSRGB();
  for (const [t, s] of [[0, 0], [0.45, 1], [1, 0], [0.45, -1]] as const) {
    b.place([from.x + to.x * t + side.x * s + face.x * wide * 0.12 * Math.abs(s), from.y + to.y * t + side.y * s + face.y * wide * 0.12 * Math.abs(s), from.z + to.z * t + side.z * s + face.z * wide * 0.12 * Math.abs(s)], point);
    plants.position.push(point.x, point.y, point.z);
    const shade = 0.82 + 0.22 * t;
    plants.tint.push(color.r * shade, color.g * shade, color.b * shade, 0.2);
    b.place([face.x + side.x * s * 0.8 / wide, face.y + side.y * s * 0.8 / wide, face.z + side.z * s * 0.8 / wide], point).sub(zero).normalize();
    plants.normal.push(point.x, point.y, point.z);
    plants.traits.push(KIND.plain / 16, 0, Math.abs(s), piece);
    plants.cavity.push(open);
    plants.root.push(base.x, base.y, base.z, t * t * long * 0.1);
  }
  plants.index.push(first, first + 1, first + 2, first, first + 2, first + 3);
}

/** Leaves over a few soft masses: dark under each of them, yellow where the sun is, their outline frayed by the tips. */
export function crown(b: Builder, lumps: readonly Lump[], { under, body, sun, leaf, wide = 0.6, cover = 1, rise = -1, fray = 0.42, bloom = 0, petals = FUCHSIA, core = 0.86 }: Foliage): void {
  const lows = Math.min(...lumps.map(({ at, r, tall = 1 }) => at[1] - r * tall)), tops = Math.max(...lumps.map(({ at, r, tall = 1 }) => at[1] + r * tall)), seed = b.random() * 40;
  const [deep, plain, bright] = [under, body, sun].map((one) => new THREE.Color(one)), flowers = petals.map((one) => new THREE.Color(one));
  /** 0 under, 1 in the sun: the side of its own mass counts more than its place in the tree. */
  const light = (x: number, y: number, z: number, ny: number, by: number) => 0.44 + 0.42 * ny + 0.26 * ((y - lows) / (tops - lows) - 0.5) + by + 0.1 * noise(x * 1.1 + seed, y * 1.1, z * 1.1);
  const paint = (t: number) => (t < 0.5 ? tone.copy(deep).lerp(plain, Math.max(0, t) * 2) : tone.copy(plain).lerp(bright, Math.min(1, t * 2 - 1)));
  const nearest = (x: number, y: number, z: number, but = -1): number => { let least = 9; lumps.forEach(({ at, r, tall = 1 }, k) => { if (k !== but) least = Math.min(least, Math.hypot(x - at[0], (y - at[1]) / tall, z - at[2]) / r); }); return least; };
  if (core) {
    const big = Math.max(...lumps.map(({ r }) => r)), least = Math.min(...lumps.map(({ r }) => r));
    // What is painted on it is what the leaves would show: from the skyline there is nothing else.
    const under: Tone = (x, y, z) => {
      let own = lumps[0], close = 1e9;
      for (const one of lumps) { const d = Math.hypot(x - one.at[0], (y - one.at[1]) / (one.tall ?? 1), z - one.at[2]) / one.r; if (d < close) { close = d; own = one; } }
      const t = light(x, y, z, 1.15 * (y - own.at[1]) / (own.r * (own.tall ?? 1)), b.far ? -0.05 : -0.12), petal = bloom > 0 && t > 0.3 && noise(x * 2.3 + seed, y * 2.3, z * 2.3) > 0.55 - bloom;
      return { color: (petal ? tone.copy(flowers[0]).multiplyScalar(0.62 + 0.4 * t) : paint(t)).getHex(), kind: 'plain', wear: -0.3 };
    };
    b.clay(fuse(least * 0.06, ...lumps.map(({ at: [x, y, z], r, tall = 1 }) => ellipsoid(r * core, r * core * tall, r * core).at(x, y, z))).uneven(least * (b.far ? 0.24 : 0.13), least * (b.far ? 0.5 : 0.42), Math.floor(b.random() * 90), 2), under, { cell: b.far ? Math.max(0.085, least * 0.12) : Math.max(0.06, least * 0.16), error: Math.max(b.far ? 0.045 : 0.03, big * (b.far ? 0.045 : 0.03)), care: b.far ? 0.6 : 0.4, bump: 1 });
  }
  const size = leaf * (b.far ? 2.1 : 1), full = cover * (b.far ? 0.72 : 1.15);
  lumps.forEach(({ at, r, tall = 1 }, own) => {
    const count = Math.ceil((full * 12.6 * r * r * (0.35 + 0.65 * tall)) / (size * size * wide * 0.5) / 1.6);
    for (let k = 0; k < count; k++) {
      const h = 1 - (2 * (k + 0.5)) / count, a = k * 2.39996 + seed, flat = Math.sqrt(1 - h * h);
      // Hollows and swellings, and one spray in nine that has grown past the others: no tree here is clipped.
      const far = b.between(0.86, 1) * (1 + 0.24 * noise(Math.sin(a) * flat * 2.2 + own * 5 + seed, h * 2.2, Math.cos(a) * flat * 2.2)) * (k % 9 ? 1 : b.between(1.06, 1.2)), x = at[0] + Math.sin(a) * flat * r * far, y = at[1] + h * r * tall * far, z = at[2] + Math.cos(a) * flat * r * far;
      const dice = b.random(), dice2 = b.random(), dice3 = b.random();
      // Neither in the next mass, nor where the crown is dark anyway.
      if (nearest(x, y, z, own) < 0.86 || (h < -0.55 && dice < 0.5)) continue;
      out.set(Math.sin(a) * flat, h / tall, Math.cos(a) * flat).normalize();
      way.copy(up).multiplyScalar(rise < 0 ? -1 : 1).addScaledVector(out, -out.y * (rise < 0 ? -1 : 1));
      if (way.lengthSq() < 0.09) way.set(Math.sin(k * 1.7), 0, Math.cos(k * 1.7)).addScaledVector(out, -out.dot(way)); // on top they lie as they fell
      way.normalize().applyAxisAngle(out, (dice2 - 0.5) * (rise > 0.8 ? 0.9 : 2.6)).addScaledVector(out, fray * (0.35 + 1.5 * dice3)).normalize();
      const long = size * (0.72 + 0.62 * dice), t = light(x, y, z, h, 0.26 * (dice2 - 0.5) + 0.08), rose = bloom > 0 && t > 0.24 && b.random() < bloom * (0.55 + 0.6 * noise(x * 1.6, y * 1.6 + seed, z * 1.6)) * 1.3;
      if (rose) tone.copy(flowers[Math.floor(dice3 * flowers.length)]).multiplyScalar(0.72 + 0.45 * t); else paint(t);
      leafAt(b, base.set(x, y, z).addScaledVector(way, -long * 0.3).clone(), way.clone().multiplyScalar(long), out.clone(), long * wide * (rose ? 1.25 : 1), tone.clone(), 0.55 + 0.45 * Math.min(1, Math.max(0, t + 0.25)));
    }
  });
}

const BARK = { color: 0x7d5f45, kind: 'wood', wear: 0.25 } as const;
/** Earth heaped at the foot, some dry grass: nothing here comes out of a clean floor. */
export function mound(b: Builder, r: number): void {
  b.lathe([[r * 1.25, -0.5], [r, -0.02], [r * 0.55, 0.12], [0, 0.17]], 9, { color: 0xa9744c, kind: 'sand' });
  const n = b.far ? 4 : 12;
  for (let k = 0; k < n; k++) { const a = k * 2.4, from = r * b.between(0.35, 0.95), long = b.between(0.3, 0.55) * (b.far ? 1.4 : 1); leafAt(b, new THREE.Vector3(Math.sin(a) * from, 0, Math.cos(a) * from), new THREE.Vector3(Math.sin(a) * 0.35 * long, long, Math.cos(a) * 0.35 * long), new THREE.Vector3(Math.sin(a), 0.5, Math.cos(a)).normalize(), long * 0.24, new THREE.Color(b.pick([0xc9a95c, 0xb99a4e, 0x8f9447])), 0.9); }
}
/** A tree with room under it. `h`: m, where its crown starts to open. */
export function broadTree(b: Builder, h: number, r: number, paint: Foliage = GREENS.broad): void {
  mound(b, r * 0.42);
  const lean = b.random() * 6.3, fork: P3 = [Math.sin(lean) * r * 0.14, h * 0.5, Math.cos(lean) * r * 0.14], lumps: Lump[] = [{ at: [fork[0] * 0.4, h + r * 0.94, fork[2] * 0.4], r: r * 0.5 }, { at: [0, h + r * 0.42, 0], r: r * 0.58 }];
  b.tube([[0, -1.4, 0], [0, 0.1, 0], [fork[0] * 0.3, h * 0.28, fork[2] * 0.3], fork], (t) => r * (0.115 - 0.045 * t), 8, BARK);
  // A ring of masses low down, a second one tighter above it: a dome with valleys, not a parasol.
  for (const [arms, wide, low, high, size] of [[5, 0.6, 0.12, 0.34, 0.5], [3, 0.36, 0.62, 0.86, 0.48]] as const) for (let k = 0; k < arms; k++) {
    const a = lean + ((k + b.between(-0.2, 0.2)) / arms) * 6.283 + (arms === 3 ? 0.6 : 0), far = r * wide * b.between(0.88, 1.12), end: P3 = [Math.sin(a) * far, h + r * b.between(low, high), Math.cos(a) * far];
    if (arms === 5) b.tube([fork, [end[0] * 0.5 + fork[0] * 0.5, h * 0.82, end[2] * 0.5 + fork[2] * 0.5], end], (t) => r * (0.062 - 0.035 * t), 5, { ...BARK, ghost: true });
    lumps.push({ at: end, r: r * size * b.between(0.88, 1.1), tall: 0.94 });
  }
  crown(b, lumps, paint);
}
/** A dark flame of leaves, thinnest at both ends, that leans a little. */
export function cypressTree(b: Builder, h: number): void {
  mound(b, h * 0.075);
  const lean = b.between(-0.02, 0.02) * h, r = h * 0.088;
  b.tube([[0, -1.4, 0], [0, h * 0.12, 0]], h * 0.017, 6, BARK);
  crown(b, [{ at: [0, h * 0.24, 0], r: r * 0.92, tall: 2.3 }, { at: [r * 0.22, h * 0.42, r * 0.1], r, tall: 2.6 }, { at: [lean * 0.5 - r * 0.16, h * 0.6, 0], r: r * 0.82, tall: 2.8 }, { at: [lean, h * 0.8, 0], r: r * 0.5, tall: 4 }], GREENS.cypress);
}
/** The tall ones of the roads: columns of leaves, one over the other, lighter than a cypress and never as smooth. */
export function poplarTree(b: Builder, h: number): void {
  mound(b, h * 0.07);
  b.tube([[0, -1.4, 0], [0.05, h * 0.3, 0], [0, h * 0.7, 0]], (t) => h * (0.02 - 0.012 * t), 6, BARK);
  const r = h * 0.125, lumps: Lump[] = [{ at: [0, h * 0.84, 0], r: r * 0.5, tall: 2.6 }, { at: [0, h * 0.48, 0], r: r * 0.82, tall: 3.2 }];
  for (let k = 0; k < 8; k++) { const a = k * 2.4 + b.random() * 0.6, t = k / 7, own = r * (0.72 - 0.26 * t), out = r * (0.5 - 0.3 * t); lumps.push({ at: [Math.sin(a) * out, h * (0.24 + 0.5 * t), Math.cos(a) * out], r: own, tall: 2.1 }); }
  crown(b, lumps, GREENS.poplar);
}
/** Its fronds are the largest leaves of the town: they bend by their own weight. */
export function palmTree(b: Builder, h: number, r: number): void {
  mound(b, 0.8);
  const lean = b.between(0.2, 0.7), top: P3 = [lean, h, lean * 0.4], n = b.far ? 9 : 24, rows = 13;
  b.tube(Array.from({ length: n + 2 }, (_, k): P3 => { const t = Math.max(-0.25, k / n - 0.02); return [lean * t * Math.abs(t), h * t, lean * 0.4 * t * Math.abs(t)]; }), (t) => 0.2 - 0.06 * t + (b.far ? 0 : 0.018 * Math.cos(t * n * Math.PI)), 8, { color: 0x8d6b4a, kind: 'straw', wear: 0.1 });
  crown(b, [{ at: [top[0], top[1] + 0.05, top[2]], r: 0.42 }], { under: 0x5a4a28, body: 0x8a7a3a, sun: 0xb0a850, leaf: 0.3, core: 0.9 });
  for (let k = 0; k < 15; k++) {
    const a = k * 2.4, lift = 1.05 - 1.25 * (k / 14), long = r * b.between(0.88, 1.1), rib = (t: number): THREE.Vector3 => { const d = long * t; return new THREE.Vector3(top[0] + Math.sin(a) * d * Math.cos(lift * 0.7) * (1 - 0.16 * t), top[1] + 0.2 + d * Math.sin(lift) - long * 0.72 * t * t, top[2] + Math.cos(a) * d * Math.cos(lift * 0.7) * (1 - 0.16 * t)); };
    const shade = 0.25 + 0.65 * (1 - k / 14);
    if (b.far) { if (k % 5 < 4) b.sheet((u, v) => { const p = rib(v * 0.98), half = r * 0.27 * Math.sin(Math.PI * (0.12 + 0.86 * v)) * (0.5 - u) * 2; return [p.x + Math.cos(a) * half, p.y - Math.abs(half) * 0.45, p.z - Math.sin(a) * half]; }, 4, 7, 0.05, { color: new THREE.Color(0x46642c).lerp(new THREE.Color(0xa3ac4d), shade * 0.85).getHex(), kind: 'plain', ghost: true }); continue; }
    for (let j = 0; j < rows; j++) for (const s of [-1, 1]) {
      const t = 0.12 + (0.88 * (j + 0.5)) / rows, at = rib(t), ahead = rib(Math.min(1.05, t + 0.05)).sub(at).normalize(), cross = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(s), size = r * 0.36 * Math.sin(Math.PI * (0.2 + 0.72 * t));
      leafAt(b, at, ahead.multiplyScalar(0.75).add(cross).add(new THREE.Vector3(0, -0.42, 0)).normalize().multiplyScalar(size), new THREE.Vector3(Math.sin(a) * 0.3 - cross.x * 0.2, 0.9, Math.cos(a) * 0.3 - cross.z * 0.2).normalize(), size * 0.26, new THREE.Color(0x46642c).lerp(new THREE.Color(0xb1b852), shade * 0.8 + 0.2 * b.random()), 0.95);
    }
  }
}
/** Leaves and flowers poured over the edge of a wall: along x, its edge at the origin, the drop toward +z. */
export function pour(b: Builder, w: number, drop: number, paint: Foliage = GREENS.bougain): void {
  const lumps: Lump[] = [], n = Math.max(2, Math.round(w / 0.8));
  for (let k = 0; k <= n; k++) { const t = k / n, x = (t - 0.5) * w, bell = Math.sin(Math.PI * (0.16 + 0.68 * t)), r = 0.5 * b.between(0.8, 1.15) * bell + 0.12; lumps.push({ at: [x, 0.16 + 0.14 * bell, 0.02], r }); if (k % 2) lumps.push({ at: [x + b.between(-0.2, 0.2), -drop * b.between(0.3, 0.55) * bell, 0.24], r: r * 0.78, tall: 1 + drop * 0.5 * bell }); }
  crown(b, lumps, paint);
}
/** A round bush, or three. */
export const bush = (b: Builder, spots: readonly { at: P3; r: number }[], paint: Foliage = GREENS.hedge): void => crown(b, spots.map(({ at, r }) => ({ at, r, tall: 0.85 })), paint);
/** What one grows to eat: rows of green on a bed of earth deep enough for a slope. */
export function rows(b: Builder, w: number, count: number): void {
  const long = count * 1.5;
  b.at([0, -1.3, 0], 0, () => b.box(w + 1, 1.4, long + 0.8, { color: 0x9a6a45, kind: 'sand' }));
  for (let j = 0; j < count; j++) {
    const z = (j - (count - 1) / 2) * 1.5, seed = j * 7 + 3;
    b.clay(capsule([-w / 2, 0.2, z], [w / 2, 0.2, z], 0.36).uneven(0.16, 0.6, seed, 2), (x, y) => ({ color: tone.setHex(0x3f5c28).lerp(new THREE.Color(j % 2 ? 0xa7b64c : 0x83a044), Math.min(1, Math.max(0, y * 1.5 + 0.25 * noise(x * 2, seed, y)))).getHex(), kind: 'plain', wear: -0.3 }), { cell: 0.15, error: 0.03, care: 0.4 });
    const n = Math.round(w * (b.far ? 2.2 : 9)), size = b.far ? 0.62 : 0.32;
    for (let k = 0; k < n; k++) { const x = b.between(-0.5, 0.5) * w, a = b.random() * 6.28, lift = b.between(0.5, 1.2); leafAt(b, new THREE.Vector3(x, 0.32 + b.between(0, 0.2), z + b.between(-0.25, 0.25)), new THREE.Vector3(Math.sin(a) * Math.cos(lift), Math.sin(lift), Math.cos(a) * Math.cos(lift)).multiplyScalar(size), new THREE.Vector3(Math.sin(a) * 0.3, 1, Math.cos(a) * 0.3).normalize(), size * 0.5, new THREE.Color(0x6f8f38).lerp(new THREE.Color(0xc0c65c), b.random()), 1); }
  }
}

/** A tree of the street: it forks low and bends, its crown is a few great masses one passes under, a ring of stones at its foot, polished by those who sit there. */
export function plane(b: Builder, h: number, r: number): void {
  const lean = r * 0.16, fork: P3 = [lean * 0.6, h * 0.4, -lean * 0.35], lumps: Lump[] = [];
  b.tube([[0, -0.3, 0], [0.02, h * 0.1, 0], [lean * 0.15, h * 0.26, -lean * 0.3], fork], (t) => 0.24 - 0.09 * t + 0.012 * Math.sin(t * 29), 12, BARK);
  // Three boughs, two masses each; one more on top.
  for (let k = 0; k < 3; k++) {
    const a = 0.5 + (k / 3) * 6.283 + b.between(-0.25, 0.25), mid: P3 = [fork[0] + Math.sin(a) * r * 0.42, h * 0.72, fork[2] + Math.cos(a) * r * 0.42];
    b.tube([fork, [fork[0] + Math.sin(a) * r * 0.16, h * 0.55, fork[2] + Math.cos(a) * r * 0.16], mid], (t) => 0.135 - 0.05 * t, 8, { ...BARK, ghost: true });
    for (const [turn, far, tall, wide] of [[-0.45, b.between(0.86, 1.0), b.between(1.0, 1.07), 0.62], [0.55, b.between(0.6, 0.76), b.between(1.12, 1.2), 0.68]] as const) {
      const end: P3 = [Math.sin(a + turn) * r * far, h * tall, Math.cos(a + turn) * r * far];
      b.tube([mid, [(mid[0] + end[0]) / 2, h * (0.72 + tall) * 0.52, (mid[2] + end[2]) / 2], end], (t) => 0.082 - 0.05 * t, 6, { ...BARK, ghost: true });
      lumps.push({ at: [end[0], end[1] + r * 0.12, end[2]], r: r * wide, tall: 0.84 });
    }
  }
  lumps.push({ at: [0, h * 1.12 + r * 0.42, 0], r: r * 0.74, tall: 0.84 });
  crown(b, lumps, { under: 0x42582a, body: 0x74903a, sun: 0xaab552, leaf: b.far ? 0.17 : 0.2, wide: 0.56, cover: 1.05, core: 0.6, fray: 0.8 });
  for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.283; b.at([Math.sin(a) * 0.52, -0.05, Math.cos(a) * 0.52], a, () => stone(b, 0.35, 0.26, 0.2, STONE)); }
}
