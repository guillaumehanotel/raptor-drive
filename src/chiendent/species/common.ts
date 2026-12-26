import * as THREE from 'three';
import type { Genome } from '../genome';
import { noise3, Rng } from '../rng';
import { along, bind, mix, rgb, shade, type Rgb, type Sculpt, type Skin, type Station, type TubeLook } from '../sculpt';

export const V = THREE.Vector3;
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const UP = v3(0, 1, 0), AHEAD = v3(0, 0, 1), LEFT = v3(1, 0, 0);
export const TAU = Math.PI * 2;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0..1: where a gene sits between its bounds. */
export const share = (value: number, min: number, max: number) => (value - min) / (max - min);

/**
 * How finely a creature is modelled: close, at mid distance, in a horde. `thrift`: 0..1, how much is saved on every round
 * shape, for the few that would not fit their budget of triangles otherwise.
 */
export function quality(detail: number, thrift = 0) {
  const k = (detail >= 1 ? 1 : detail >= 0.5 ? 0.62 : 0.42) * (1 - thrift);
  return {
    sides: (n: number) => Math.max(3, Math.round(n * k)),
    rings: (n: number) => Math.max(2, Math.round(n * k)),
    /** Fingers, knots, pupils: only from close. */
    fine: detail >= 1,
    /** Leaves and faces: not in a horde. */
    mid: detail >= 0.5,
  };
}

/** The dust of each desert, in the order of the game: Sahara, Mojave, Outback, Atacama, Namib, Arizona. */
export const DUSTS: Rgb[] = [0xd9bd86, 0xb9ab94, 0xb5633a, 0xe6e0d2, 0xd08a45, 0xa9623f].map(rgb);
export const SOILS: Rgb[] = [0x9a7a4c, 0x7d7262, 0x7a3d24, 0xa39c8c, 0x96592a, 0x6f3d27].map(rgb);

export interface BulbShape {
  bottom: THREE.Vector3;
  top: THREE.Vector3;
  /** How far its middle stands off the straight line from bottom to top. */
  bow: THREE.Vector3;
  radius: number;
  /** 0..1 along it: where it is widest. */
  belly: number;
  /** How each end closes: 2 is round, 1 a cone, more is blunt. */
  low: number;
  high: number;
  /** Depth over width. */
  flat: number;
  /** A pinch: how much, and where. */
  waist?: number;
  waistAt?: number;
  /** A second lobe above the pinch: how much wider, and where. */
  swell?: number;
  swellAt?: number;
}

const D0 = v3(), D1 = v3(), D2 = v3(), D3 = v3();

/** A swollen body around a bent line: a bulb, a tuber, a beet. It knows its own surface, to set eyes, limbs and leaves on it. */
export class Bulb {
  constructor(readonly shape: BulbShape, readonly up = AHEAD) {}

  center(s: number, out = v3()): THREE.Vector3 {
    const { bottom, top, bow } = this.shape, a = (1 - s) * (1 - s), b = 2 * s * (1 - s), c = s * s;
    return out.set(
      a * bottom.x + b * ((bottom.x + top.x) / 2 + 2 * bow.x) + c * top.x,
      a * bottom.y + b * ((bottom.y + top.y) / 2 + 2 * bow.y) + c * top.y,
      a * bottom.z + b * ((bottom.z + top.z) / 2 + 2 * bow.z) + c * top.z,
    );
  }

  tangent(s: number, out = v3()): THREE.Vector3 {
    return out.subVectors(this.center(Math.min(1, s + 0.01), D0), this.center(Math.max(0, s - 0.01), D1)).normalize();
  }

  radius(s: number): number {
    const { belly, low, high, waist, waistAt, swell, swellAt } = this.shape;
    const x = s < belly ? (belly - s) / belly : (s - belly) / (1 - belly), k = s < belly ? low : high;
    let r = this.shape.radius * Math.max(0, 1 - Math.min(1, x) ** k) ** (1 / k);
    if (waist) r *= 1 - waist * Math.exp(-(((s - (waistAt ?? 0.5)) / 0.11) ** 2));
    if (swell) r *= 1 + swell * Math.exp(-(((s - (swellAt ?? 0.8)) / 0.13) ** 2));
    return r;
  }

  /** A point of the skin: `s` along, `theta` around (0 in front, a quarter turn to its left). `lift`: share of the radius above the skin. */
  surface(s: number, theta: number, out = v3(), lift = 0): THREE.Vector3 {
    const t = this.tangent(s, D2), n = D3.copy(this.up).addScaledVector(t, -this.up.dot(t)).normalize(), r = this.radius(s) * (1 + lift);
    this.center(s, out).addScaledVector(n, Math.cos(theta) * r);
    return out.addScaledVector(D0.crossVectors(t, n), Math.sin(theta) * r * this.shape.flat);
  }

  /** Away from the skin at that point. */
  normal(s: number, theta: number, out = v3()): THREE.Vector3 {
    const a = this.surface(s, theta + 0.02, v3()).sub(this.surface(s, theta - 0.02, v3()));
    const b = this.surface(Math.min(0.99, s + 0.02), theta, v3()).sub(this.surface(Math.max(0.01, s - 0.02), theta, v3()));
    out.crossVectors(a, b).normalize();
    if (out.dot(a.copy(this.surface(s, theta, a)).sub(this.center(s, b))) < 0) out.negate();
    return out;
  }

  /**
   * A point of its front end, as seen by who faces it: `u` to its left and `v` upwards, in shares of its radius. Gives where
   * along and around that point is, for `surface` and `normal`.
   */
  cap(u: number, v: number): [number, number] {
    const { flat, belly } = this.shape, r = this.shape.radius * Math.hypot(v, u / flat), theta = Math.atan2(-u / flat, v);
    let low = belly, high = 0.999;
    for (let i = 0; i < 18; i++) { const mid = (low + high) / 2; if (this.radius(mid) > r) low = mid; else high = mid; }
    return [(low + high) / 2, theta];
  }

  /** Its rings, closer together near both ends, where it curves most. */
  stations(n: number, skin: (s: number) => Skin, color: (s: number) => Rgb, from = 0.035, to = 0.965): Station[] {
    const list: Station[] = [];
    for (let i = 0; i < n; i++) {
      const s = from + (to - from) * (0.5 - 0.5 * Math.cos((Math.PI * i) / (n - 1)));
      list.push({ at: this.center(s), r: this.radius(s), flat: this.shape.flat, skin: skin(s), color: color(s) });
    }
    return list;
  }
}

/**
 * A limb through its joints: thicker where it leaves the body, swollen at each joint, never quite straight in between.
 * `bones[i]` carries the stretch from `joints[i]` to `joints[i + 1]`.
 * `haunch`: for a limb as thick as the body is, it starts closed and at that share of its radius, and swells out of the
 * body like a muscle, where an open end would stick out of it.
 * `knuckle`: how much it swells at its joints, the same for all or one for each joint.
 */
export function limb(sculpt: Sculpt, o: {
  joints: THREE.Vector3[]; bones: number[]; radii: number[]; colors: Rgb[]; sides: number; rings: number;
  knuckle?: number | number[]; collar?: number; haunch?: number; wobble?: number; seed?: number; look?: Partial<TubeLook>; anchor?: Skin; blend?: number;
}): void {
  const n = o.bones.length, stations: Station[] = [], seed = o.seed ?? 0, blend = o.blend ?? 0.3, p = v3();
  const knot = (joint: number) => (typeof o.knuckle === 'number' ? o.knuckle : o.knuckle?.[joint] ?? 0);
  for (let i = 0; i < n; i++) for (let k = i ? 1 : 0; k <= o.rings; k++) {
    const u = k / o.rings, f = (i + u) / n;
    along(o.joints, f, p);
    if (o.wobble) {
      const w = o.wobble * Math.sin(Math.PI * u);
      p.x += w * noise3(f * 3.1, seed * 0.37, 1.7, seed); p.y += w * 0.5 * noise3(f * 3.1, seed * 0.37, 5.3, seed); p.z += w * noise3(f * 3.1, seed * 0.37, 9.1, seed);
    }
    let r = lerp(o.radii[i], o.radii[i + 1], u);
    const swell = (x: number) => Math.exp(-((x / 0.2) ** 2));
    if (o.knuckle) r *= 1 + (i > 0 ? knot(i) * swell(u) : 0) + (i < n - 1 ? knot(i + 1) * swell(1 - u) : 0);
    if (o.collar && i === 0) r *= 1 + o.collar * Math.exp(-((u / 0.25) ** 2));
    if (o.haunch && i === 0) r *= o.haunch + (1 - o.haunch) * Math.sin((Math.min(1, u / 0.3) * Math.PI) / 2);
    let skin: Skin = bind(o.bones[i]);
    if (i === 0 && k === 0 && o.anchor) skin = o.anchor;
    else if (u < blend && i > 0) skin = { a: o.bones[i - 1], b: o.bones[i], w: 0.5 + (0.5 * u) / blend };
    else if (u > 1 - blend && i < n - 1) skin = { a: o.bones[i], b: o.bones[i + 1], w: (0.5 * (u - (1 - blend))) / blend };
    stations.push({ at: p.clone(), r, skin, color: mix(o.colors[i], o.colors[i + 1], u) });
  }
  sculpt.tube(stations, { sides: o.sides, tile: 'bark', along: 2, start: o.haunch ? 'point' : 'open', rooted: 0.45, ...o.look });
}

/**
 * A thin root that curls: a finger, a toe, a hair, a shoot. It bends towards `droop` by `bend` rad over its length.
 * `floor`: the height it never goes under at rest; what hangs lower trails on the ground.
 */
export function tendril(sculpt: Sculpt, o: {
  base: THREE.Vector3; dir: THREE.Vector3; droop?: THREE.Vector3; bend?: number; length: number; r: number; tip?: number;
  skin: Skin | ((t: number) => Skin); color: Rgb; end?: Rgb; sides?: number; rings?: number; look?: Partial<TubeLook>; floor?: number;
}): THREE.Vector3 {
  const rings = o.rings ?? 3, dir = o.dir.clone().normalize(), at = o.base.clone(), stations: Station[] = [], spin = new THREE.Quaternion();
  const axis = o.droop ? v3().crossVectors(dir, o.droop).normalize() : v3();
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const r = lerp(o.r, o.tip ?? o.r * 0.25, t ** 0.8);
    if (o.floor !== undefined && at.y < o.floor + r) { at.y = o.floor + r; dir.y = Math.max(dir.y, 0); dir.normalize(); }
    stations.push({ at: at.clone(), r, skin: typeof o.skin === 'function' ? o.skin(t) : o.skin, color: mix(o.color, o.end ?? o.color, t) });
    if (i === rings) break;
    if (o.droop && axis.lengthSq() > 0.5) dir.applyQuaternion(spin.setFromAxisAngle(axis, (o.bend ?? 0) / rings));
    at.addScaledVector(dir, o.length / rings);
  }
  sculpt.tube(stations, { sides: o.sides ?? 4, tile: 'bark', start: 'open', bulge: 1.2, rooted: 0.35, ...o.look });
  return at;
}

/** The light at the bottom of an eye gives back more than it gets: it is what headlights catch first at night. */
const GLEAM = 1.7;
/** A hollow eye flat against the skin, and the pale light at the bottom of it. `stray`: where that light looks, in shares of the eye. */
export function socket(sculpt: Sculpt, o: { at: THREE.Vector3; out: THREE.Vector3; size: number; skin: Skin; sides: number; dark: Rgb; light?: Rgb; pupil?: number; stray?: [number, number] }): void {
  const { at, out: n, size } = o, across = v3().crossVectors(UP, n).normalize(), upward = v3().crossVectors(n, across);
  sculpt.blob(at.clone().addScaledVector(n, -size * 0.16), n.clone().multiplyScalar(size * 0.24), size, o.dark, o.skin, { tile: 'hollow', sides: o.sides, rings: 3, bulge: 0.2 });
  if (!o.light) return;
  const [x, y] = o.stray ?? [0, 0];
  sculpt.blob(at.clone().addScaledVector(n, size * 0.12).addScaledVector(across, size * x).addScaledVector(upward, size * y), n.clone().multiplyScalar(size * 0.1), size * (o.pupil ?? 0.26), shade(o.light, GLEAM), o.skin, { sides: Math.max(5, Math.round(o.sides * 0.7)), rings: 2, bulge: 0.3 });
}

/**
 * How far ahead and behind a foot can go without leaving the ground nor folding the limb onto itself: half of that, in m.
 * `hip`, `knee` and `end` are those of the limb at rest.
 */
export function sweep(hip: THREE.Vector3, knee: THREE.Vector3, end: THREE.Vector3): number {
  const first = knee.distanceTo(hip), second = end.distanceTo(knee), most = 0.96 * (first + second), least = 1.08 * Math.abs(first - second) + 0.02;
  const far = (a: number) => Math.hypot(end.x - hip.x, end.y - hip.y, end.z + a - hip.z);
  let reach = 0;
  for (let a = 0.01; a < 3; a += 0.01) {
    if (far(a) > most || far(-a) > most || far(a) < least || far(-a) < least) break;
    reach = a;
  }
  return reach;
}

/** Leaves, fresh to dead: `dry` 0..1. */
export function wilt(fresh: Rgb, dead: Rgb, dry: number): Rgb { return mix(fresh, dead, dry); }

/** The same draws for the same genome and the same purpose, whatever is drawn elsewhere. */
export const stream = (genome: Genome, purpose: string) => new Rng(genome.seed).fork(`${genome.plan}/${purpose}`);

export { along, bind, mix, rgb, shade, noise3 };
export type { Rgb, Skin, Station };
