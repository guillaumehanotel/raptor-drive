import * as THREE from 'three';
import { noise3 } from './rng';

/** Linear colour, as three.js wants its vertex colours. */
export type Rgb = readonly [number, number, number];
/** Two bones at most per vertex: `w` is the share of `b`. */
export interface Skin { a: number; b: number; w: number }
export const bind = (a: number, b = a, w = 0): Skin => ({ a, b, w });

/** The squares of the painted sheet (see paint.ts), four per row. */
export const TILES = ['skin', 'bark', 'leaf', 'husk', 'plain', 'hollow', 'rust', 'stripes'] as const;
export type Tile = typeof TILES[number];
const PAD = 0.012;

const scratch = new THREE.Color();
/** From a colour as written in a stylesheet (`0xb89a5e`). */
export function rgb(hex: number): Rgb {
  scratch.setHex(hex);
  return [scratch.r, scratch.g, scratch.b];
}
export const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const shade = (a: Rgb, k: number): Rgb => [a[0] * k, a[1] * k, a[2] * k];
export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mirror = (x: number) => { const f = x - 2 * Math.floor(x / 2); return f > 1 ? 2 - f : f; };

/** One ring of a tube. */
export interface Station {
  at: THREE.Vector3;
  r: number;
  /** Second radius over the first: 1 is round. */
  flat?: number;
  skin: Skin;
  color: Rgb;
}

export interface TubeLook {
  sides: number;
  tile: Tile;
  /** How many times the painted square repeats around (an even number, or a seam shows) and along. */
  around?: number;
  along?: number;
  /** The painted lines go around instead of along. */
  turned?: boolean;
  start?: 'point' | 'open' | 'flat';
  end?: 'point' | 'open' | 'flat';
  /** How far the closing point stands out, in radii. */
  bulge?: number;
  /** Grooves along the tube: how many, how deep (share of the radius), how dark, how much they turn. */
  ridges?: number;
  depth?: number;
  groove?: number;
  twist?: number;
  /** Bumps: share of the radius, and their size (1/m). */
  lumps?: number;
  grain?: number;
  seed?: number;
  /** Which way the first vertex of each ring points. `steady`: every ring looks for it again (a body), instead of following the previous ring (a limb). */
  up?: THREE.Vector3;
  steady?: boolean;
  /** Darker where the tube starts, as if in the shadow of what carries it: 0..1. */
  rooted?: number;
}

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3(), BI = new THREE.Vector3();

/**
 * Builds one mesh, piece after piece: positions, normals, colours, painted square, bones. Everything a creature shows is in
 * one geometry, so that it costs one draw.
 */
export class Sculpt {
  readonly position: number[] = [];
  readonly normal: number[] = [];
  readonly color: number[] = [];
  readonly uv: number[] = [];
  readonly skinIndex: number[] = [];
  readonly skinWeight: number[] = [];
  readonly index: number[] = [];

  get vertices(): number { return this.position.length / 3; }
  get triangles(): number { return this.index.length / 3; }

  /** Lifts what was added since the vertex `from`, as one piece, until none of it is under `floor`: a box around a belly that hangs low. */
  settle(from: number, floor = 0.012): void {
    let low = Infinity;
    for (let i = from * 3 + 1; i < this.position.length; i += 3) low = Math.min(low, this.position[i]);
    if (!(low < floor)) return;
    for (let i = from * 3 + 1; i < this.position.length; i += 3) this.position[i] += floor - low;
  }

  vertex(p: THREE.Vector3, n: THREE.Vector3, c: Rgb, u: number, v: number, tile: Tile, skin: Skin): number {
    const k = TILES.indexOf(tile), column = k % 4, row = k >> 2;
    this.position.push(p.x, p.y, p.z);
    this.normal.push(n.x, n.y, n.z);
    this.color.push(c[0], c[1], c[2]);
    this.uv.push((column + PAD + (1 - 2 * PAD) * mirror(u)) / 4, (row + PAD + (1 - 2 * PAD) * mirror(v)) / 2);
    this.skinIndex.push(skin.a, skin.b, 0, 0);
    this.skinWeight.push(1 - skin.w, skin.w, 0, 0);
    return this.vertices - 1;
  }

  /** A surface around a line: limbs, roots, bodies, stalks, cans. */
  tube(stations: Station[], look: TubeLook): void {
    const n = stations.length, { sides } = look, ridges = look.ridges ?? 0, depth = look.depth ?? 0, seed = look.seed ?? 0;
    if (n < 2) return;
    const lengths = [0];
    for (let i = 1; i < n; i++) lengths.push(lengths[i - 1] + stations[i].at.distanceTo(stations[i - 1].at));
    const total = lengths[n - 1] || 1;
    const points: THREE.Vector3[][] = [], darks: number[][] = [], tangents: THREE.Vector3[] = [];
    N.copy(look.up ?? THREE.Object3D.DEFAULT_UP);
    for (let i = 0; i < n; i++) {
      const s = stations[i], t = new THREE.Vector3().subVectors(stations[Math.min(n - 1, i + 1)].at, stations[Math.max(0, i - 1)].at).normalize();
      tangents.push(t);
      // The ring keeps the bearing of the previous one: no twist of its own along a bent tube.
      if (look.steady && look.up) N.copy(look.up);
      N.addScaledVector(t, -N.dot(t));
      if (N.lengthSq() < 1e-6) N.set(t.y, t.z, t.x).addScaledVector(t, -(t.y * t.x + t.z * t.y + t.x * t.z));
      N.normalize();
      BI.crossVectors(t, N);
      const ring: THREE.Vector3[] = [], dark: number[] = [], along = lengths[i] / total;
      for (let j = 0; j < sides; j++) {
        const theta = (j / sides) * Math.PI * 2, turned = theta + (look.twist ?? 0) * along;
        const groove = ridges ? (0.5 + 0.5 * Math.cos(ridges * turned)) ** 3 : 0;
        const p = new THREE.Vector3().copy(s.at).addScaledVector(N, Math.cos(theta) * s.r).addScaledVector(BI, Math.sin(theta) * s.r * (s.flat ?? 1));
        let swell = -depth * groove;
        if (look.lumps) swell += look.lumps * noise3(p.x * (look.grain ?? 6), p.y * (look.grain ?? 6), p.z * (look.grain ?? 6), seed);
        if (swell) p.addScaledVector(A.subVectors(p, s.at), swell);
        ring.push(p);
        dark.push(1 - (look.groove ?? 0) * groove);
      }
      points.push(ring);
      darks.push(dark);
    }
    const first = this.vertices, around = look.around ?? 2, along = look.along ?? 1;
    for (let i = 0; i < n; i++) {
      const s = stations[i], lower = points[Math.max(0, i - 1)], upper = points[Math.min(n - 1, i + 1)], ring = points[i];
      const root = look.rooted ? 1 - look.rooted * (1 - smooth(0, 0.22, lengths[i] / total)) : 1;
      for (let j = 0; j <= sides; j++) {
        const k = j % sides, p = ring[k];
        A.subVectors(ring[(k + 1) % sides], ring[(k + sides - 1) % sides]);
        B.subVectors(upper[k], lower[k]);
        C.crossVectors(A, B);
        if (C.lengthSq() < 1e-12) C.subVectors(p, s.at);
        C.normalize();
        if (C.dot(T.subVectors(p, s.at)) < 0) C.negate();
        const u = (j / sides) * around, v = (lengths[i] / total) * along;
        this.vertex(p, C, shade(s.color, darks[i][k] * root), look.turned ? v : u, look.turned ? u : v, look.tile, s.skin);
      }
    }
    const row = sides + 1;
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < sides; j++) {
      const a = first + i * row + j, b = a + 1, c = a + row, d = c + 1;
      this.index.push(a, b, c, b, d, c);
    }
    this.close(stations[0], points[0], tangents[0], look, look.start ?? 'point', -1, first);
    this.close(stations[n - 1], points[n - 1], tangents[n - 1], look, look.end ?? 'point', 1, first + (n - 1) * row);
  }

  private close(s: Station, ring: THREE.Vector3[], tangent: THREE.Vector3, look: TubeLook, how: 'point' | 'open' | 'flat', side: number, at: number): void {
    if (how === 'open') return;
    const { sides } = look, out = T.copy(tangent).multiplyScalar(side);
    if (how === 'flat') {
      const rim = this.vertices;
      for (let j = 0; j < sides; j++) this.vertex(ring[j], out, shade(s.color, 0.8), 0.5 + 0.5 * Math.cos((j / sides) * 6.283), 0.5 + 0.5 * Math.sin((j / sides) * 6.283), look.tile, s.skin);
      const hub = this.vertex(s.at, out, shade(s.color, 0.62), 0.5, 0.5, look.tile, s.skin);
      for (let j = 0; j < sides; j++) { const a = rim + j, b = rim + ((j + 1) % sides); if (side < 0) this.index.push(hub, b, a); else this.index.push(hub, a, b); }
      return;
    }
    const tip = this.vertex(A.copy(s.at).addScaledVector(out, s.r * (look.bulge ?? 0.55)), out, s.color, 0.5, side < 0 ? 0 : (look.along ?? 1), look.tile, s.skin);
    for (let j = 0; j < sides; j++) { const a = at + j, b = at + j + 1; if (side < 0) this.index.push(tip, b, a); else this.index.push(tip, a, b); }
  }

  /** A rounded lump: an eye, a knot, a seed, an eyebrow. `axis` goes from its middle to one end. */
  blob(center: THREE.Vector3, axis: THREE.Vector3, radius: number, color: Rgb, skin: Skin, look: Partial<TubeLook> & { rings?: number; flat?: number; tip?: Rgb } = {}): void {
    const rings = look.rings ?? 4, stations: Station[] = [];
    for (let i = 0; i <= rings; i++) {
      const s = (i + 0.5) / (rings + 1), a = -Math.cos(s * Math.PI);
      stations.push({ at: new THREE.Vector3().copy(center).addScaledVector(axis, a), r: radius * Math.sin(s * Math.PI), flat: look.flat, skin, color: look.tip ? mix(color, look.tip, s) : color });
    }
    this.tube(stations, { sides: 6, tile: 'plain', bulge: 0.45, ...look });
  }

  /**
   * A blade seen from both sides. It starts at `base`, goes along `dir`, its face turned to `face`; it droops by `bend` rad
   * over its length and folds along its rib by `fold` rad.
   */
  leaf(o: {
    base: THREE.Vector3; dir: THREE.Vector3; face: THREE.Vector3; length: number; width: number; rows?: number;
    bend?: number; fold?: number; curl?: number; shape?: (t: number) => number;
    color: Rgb; tip?: Rgb; rim?: Rgb; ramp?: (t: number) => Rgb; skin: (t: number) => Skin; tile?: Tile;
    /** `ruffle`: how much its edges wave, in shares of its width, `waves` times along it. `vein`: the colour of its midrib. */
    ruffle?: number; waves?: number; vein?: Rgb;
  }): void {
    const rows = o.rows ?? 4, tile = o.tile ?? 'leaf', shape = o.shape ?? ((t: number) => Math.sin(Math.PI * t ** 0.75) ** 0.8);
    const dir = new THREE.Vector3().copy(o.dir).normalize(), face = new THREE.Vector3().copy(o.face).addScaledVector(dir, -o.face.dot(dir)).normalize();
    const side = new THREE.Vector3().crossVectors(face, dir).normalize(), at = new THREE.Vector3().copy(o.base), spin = new THREE.Quaternion();
    const fronts: number[] = [], backs: number[] = [], back = new THREE.Vector3();
    for (let i = 0; i <= rows; i++) {
      const t = i / rows, w = (o.width / 2) * shape(t), fold = (o.fold ?? 0.3) * (1 - 0.5 * t);
      const color = o.ramp ? o.ramp(t) : mix(o.color, o.tip ?? o.color, t), rim = o.ramp ? shade(color, 0.82) : o.rim ?? shade(color, 0.86), skin = o.skin(t);
      const middle = o.vein ? mix(color, o.vein, 0.8 * (1 - 0.55 * t)) : color;
      for (const e of [-1, 0, 1]) {
        // Each edge waves on its own: one is up where the other is not yet.
        const wave = o.ruffle ? o.ruffle * Math.sin(t * 2 * Math.PI * (o.waves ?? 2.5) + (e > 0 ? 0 : 1.7)) : 0;
        A.copy(at).addScaledVector(side, e * w * Math.cos(fold) * (1 + 0.4 * wave)).addScaledVector(face, Math.abs(e) * w * (Math.sin(fold) + wave));
        B.copy(face).addScaledVector(side, -e * Math.sin(fold) * 0.9).normalize();
        fronts.push(this.vertex(A, B, e ? rim : middle, 0.5 + 0.5 * e, t, tile, skin));
        backs.push(this.vertex(A, back.copy(B).negate(), shade(e ? rim : middle, 0.8), 0.5 + 0.5 * e, t, tile, skin));
      }
      if (i === rows) break;
      // Drooping: the blade turns around its own width as it goes.
      spin.setFromAxisAngle(side, ((o.bend ?? 0) / rows) * (1 + (o.curl ?? 0) * t));
      dir.applyQuaternion(spin);
      face.applyQuaternion(spin);
      at.addScaledVector(dir, o.length / rows);
    }
    for (let i = 0; i < rows; i++) for (let e = 0; e < 2; e++) {
      const a = i * 3 + e, b = a + 1, c = a + 3, d = c + 1;
      this.index.push(fronts[a], fronts[c], fronts[b], fronts[b], fronts[c], fronts[d]);
      this.index.push(backs[a], backs[b], backs[c], backs[b], backs[d], backs[c]);
    }
  }

  /** A flat plate with some thickness: a sign, a sheet of metal, a board. `x` and `y` are its half sides. */
  plate(center: THREE.Vector3, x: THREE.Vector3, y: THREE.Vector3, thick: number, color: Rgb, skin: Skin, tile: Tile = 'plain'): void {
    const z = new THREE.Vector3().crossVectors(x, y).normalize(), corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const face of [1, -1]) {
      const first = this.vertices;
      for (const [u, v] of corners) this.vertex(A.copy(center).addScaledVector(x, u).addScaledVector(y, v).addScaledVector(z, face * thick / 2), B.copy(z).multiplyScalar(face), color, 0.5 + 0.5 * u, 0.5 + 0.5 * v, tile, skin);
      if (face > 0) this.index.push(first, first + 1, first + 2, first, first + 2, first + 3); else this.index.push(first, first + 2, first + 1, first, first + 3, first + 2);
    }
    for (let e = 0; e < 4; e++) {
      const [u0, v0] = corners[e], [u1, v1] = corners[(e + 1) % 4], first = this.vertices;
      const out = new THREE.Vector3().copy(x).multiplyScalar((u0 + u1) / 2).addScaledVector(y, (v0 + v1) / 2).normalize(), edge = shade(color, 0.7);
      for (const [u, v, f] of [[u0, v0, 1], [u1, v1, 1], [u1, v1, -1], [u0, v0, -1]]) this.vertex(A.copy(center).addScaledVector(x, u).addScaledVector(y, v).addScaledVector(z, f * thick / 2), out, edge, 0.1, 0.1, tile, skin);
      this.index.push(first, first + 2, first + 1, first, first + 3, first + 2);
    }
  }

  /**
   * What the desert does to everything: soil on what touches the ground, dust on what faces the sky, and uneven tones so
   * that no surface is one flat colour. Called once, when the creature is whole.
   */
  weather(o: { soil: Rgb; dust: Rgb; seed: number; reach?: number; amount?: number }): void {
    const { position, normal, color } = this, reach = o.reach ?? 0.22, amount = o.amount ?? 1;
    for (let i = 0; i < position.length; i += 3) {
      const x = position[i], y = position[i + 1], z = position[i + 2];
      const blotch = 0.5 + 0.5 * noise3(x * 5.1, y * 5.1, z * 5.1, o.seed), fine = noise3(x * 19, y * 19, z * 19, o.seed + 7);
      const tone = 1 + amount * (0.2 * (blotch - 0.5) + 0.07 * fine);
      const soiled = amount * 0.75 * (1 - smooth(0, reach, y)) * (0.6 + 0.4 * blotch);
      const dusty = amount * 0.3 * smooth(0.35, 1, normal[i + 1]) * (0.5 + 0.5 * blotch);
      for (let k = 0; k < 3; k++) {
        let c = color[i + k] * tone;
        c += (o.soil[k] - c) * soiled;
        c += (o.dust[k] - c) * dusty;
        color[i + k] = c;
      }
    }
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normal, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.color, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.skinIndex, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.skinWeight, 4));
    g.setIndex(this.vertices > 65535 ? new THREE.Uint32BufferAttribute(this.index, 1) : new THREE.Uint16BufferAttribute(this.index, 1));
    return g;
  }
}

/** A line through points, rounded: a root never turns at a sharp angle. `t` runs from 0 to 1 over the whole line. */
export function along(points: THREE.Vector3[], t: number, out = new THREE.Vector3()): THREE.Vector3 {
  const n = points.length - 1, f = clamp01(t) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i;
  const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(n, i + 2)];
  const u2 = u * u, u3 = u2 * u;
  const c = (a: number, b: number, c2: number, d: number) => 0.5 * (2 * b + (-a + c2) * u + (2 * a - 5 * b + 4 * c2 - d) * u2 + (-a + 3 * b - 3 * c2 + d) * u3);
  return out.set(c(p0.x, p1.x, p2.x, p3.x), c(p0.y, p1.y, p2.y, p3.y), c(p0.z, p1.z, p2.z, p3.z));
}
