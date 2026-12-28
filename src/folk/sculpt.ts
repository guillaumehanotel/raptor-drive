import * as THREE from 'three';

export type V3 = [x: number, y: number, z: number];
/** What the surface is made of: the shader gives each its own light. */
export const STUFF = { skin: 0, cloth: 1, gloss: 2, leather: 3, leaf: 4, metal: 5, straw: 6, wood: 7, glow: 8 } as const;
export type Stuff = keyof typeof STUFF;
/** The joints of everybody. `lace`: leaves and hats, which lag behind. `hold`: what the hands carry. */
export const BONE = { body: 0, head: 1, lace: 2, eyes: 3, armL: 4, foreL: 5, armR: 6, foreR: 7, thighL: 8, shinL: 9, footL: 10, thighR: 11, shinR: 12, footR: 13, hold: 14, rootL: 15, rootR: 16, hat: 17, pack: 18 } as const;
export const BONES = 19;
/** What may have another colour on each of them. A point of the shape says which, the person says the colour. */
export const DYE = { none: 0, cloth: 1, shirt: 2, trim: 3, skin: 4, hat: 5 } as const;
export const DYES = 5;
export type Bind = number | [a: number, b: number, share: number];
type Paint = number | ((u: number, v: number, p: V3) => number);
export interface Skin { paint: Paint; stuff?: Stuff; bone?: Bind | ((u: number, v: number, p: V3) => Bind); /** Both sides are seen. */ double?: boolean; /** One of DYE. */ dye?: number | ((u: number, v: number, p: V3) => number) }

const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), tone = new THREE.Color(), other = new THREE.Color();
export const mix = (x: number, y: number, t: number): number => tone.setHex(x).lerp(other.setHex(y), Math.max(0, Math.min(1, t))).getHex();
export const smooth = (from: number, to: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - from) / (to - from))); return t * t * (3 - 2 * t); };
/** Smooth through [value, height] points, from bottom to top. */
export function profile(points: [r: number, y: number][]): (t: number) => [r: number, y: number] {
  const line = new THREE.CatmullRomCurve3(points.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal');
  return (t) => { line.getPoint(t, c); return [Math.max(0, c.x), c.y]; };
}

/** Everything a person is made of is a bent sheet: one function of u and v, with its colours and its joints. */
export class Sculpt {
  readonly position: number[] = [];
  readonly normal: number[] = [];
  readonly color: number[] = [];
  readonly traits: number[] = []; // stuff and dye, joint a, joint b, share of b
  readonly index: number[] = [];

  sheet(form: (u: number, v: number) => V3, nu: number, nv: number, { paint, stuff = 'skin', bone = 0, double, dye = 0 }: Skin): this {
    const e = 2e-3, sides = double ? [1, -1] : [1];
    for (const side of sides) {
      const first = this.position.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const u = i / nu, v = j / nv, p = form(u, v), iu = Math.min(1 - e, Math.max(e, u)), iv = Math.min(1 - e, Math.max(e, v));
        a.set(...form(iu + e, iv)).sub(b.set(...form(iu - e, iv)));
        b.set(...form(iu, iv + e)).sub(c.set(...form(iu, iv - e)));
        a.cross(b);
        if (a.lengthSq() < 1e-20) a.set(0, 1, 0);
        a.normalize().multiplyScalar(side);
        const bind = typeof bone === 'function' ? bone(u, v, p) : bone, [ja, jb, share] = typeof bind === 'number' ? [bind, bind, 0] : bind;
        tone.setHex(typeof paint === 'function' ? paint(u, v, p) : paint).convertLinearToSRGB();
        const { r, g, b: blue } = tone;
        this.position.push(p[0] + a.x * (side < 0 ? 0.004 : 0), p[1] + a.y * (side < 0 ? 0.004 : 0), p[2] + a.z * (side < 0 ? 0.004 : 0));
        this.normal.push(a.x, a.y, a.z);
        this.color.push(r, g, blue);
        this.traits.push(STUFF[stuff] + 16 * (typeof dye === 'function' ? dye(u, v, p) : dye), ja, jb, Math.round(share * 255));
        if (i && j) { const k = first + j * (nu + 1) + i, q = [k - nu - 2, k - nu - 1, k, k - 1]; if (side > 0) this.index.push(q[0], q[1], q[2], q[0], q[2], q[3]); else this.index.push(q[0], q[2], q[1], q[0], q[3], q[2]); }
      }
    }
    return this;
  }

  /** Turned about a vertical axis; `swell` changes the radius around and along. u goes round from the back, v upward. */
  turn(shape: (t: number) => [number, number], nu: number, nv: number, skin: Skin, { at = [0, 0, 0], swell, arc = [-Math.PI, Math.PI], flat = 1 }: { at?: V3; swell?: (angle: number, v: number) => number; arc?: [number, number]; flat?: number } = {}): this {
    return this.sheet((u, v) => { const [r, y] = shape(v), t = arc[0] + (arc[1] - arc[0]) * u, q = r * (swell?.(t, v) ?? 1); return [at[0] + Math.sin(t) * q, at[1] + y, at[2] + Math.cos(t) * q * flat]; }, nu, nv, skin);
  }

  ball([x, y, z]: V3, [rx, ry, rz]: V3, skin: Skin, n = 8, tilt = 0): this {
    const cos = Math.cos(tilt), sin = Math.sin(tilt);
    return this.sheet((u, v) => { const t = u * Math.PI * 2, f = (v - 0.5) * Math.PI, px = Math.sin(t) * Math.cos(f) * rx, py = Math.sin(f) * ry; return [x + px * cos - py * sin, y + px * sin + py * cos, z + Math.cos(t) * Math.cos(f) * rz]; }, n, Math.max(4, Math.round(n * 0.7)), skin);
  }

  tube(path: V3[], radius: number | ((t: number) => number), skin: Skin, sides = 7, parts = path.length > 2 ? 12 : 4): this {
    const line = path.length > 2 ? new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p))) : new THREE.LineCurve3(new THREE.Vector3(...path[0]), new THREE.Vector3(...path[1])), frames = Array.from({ length: 65 }, () => [new THREE.Vector3(), new THREE.Vector3()]);
    const along = new THREE.Vector3(), before = new THREE.Vector3(), side = new THREE.Vector3(), spin = new THREE.Quaternion();
    frames.forEach(([n, m], k) => {
      line.getTangent(k / 64, along);
      if (!k) side.set(Math.abs(along.y) > 0.9 ? 1 : 0, Math.abs(along.y) > 0.9 ? 0 : 1, 0).cross(along).normalize(); else side.applyQuaternion(spin.setFromUnitVectors(before, along)).normalize();
      before.copy(along); n.copy(side); m.crossVectors(along, side);
    });
    const p = new THREE.Vector3(), size = typeof radius === 'number' ? () => radius : radius;
    return this.sheet((u, v) => { line.getPoint(v, p); const [n, m] = frames[Math.round(v * 64)], t = u * Math.PI * 2, r = size(v); return [p.x + (n.x * Math.cos(t) + m.x * Math.sin(t)) * r, p.y + (n.y * Math.cos(t) + m.y * Math.sin(t)) * r, p.z + (n.z * Math.cos(t) + m.z * Math.sin(t)) * r]; }, sides, parts, skin);
  }

  /** A leaf from its foot, falling under its weight, folded along its middle. */
  leaf([x, y, z]: V3, yaw: number, rise: number, long: number, wide: number, flop: number, low: number, high: number, bone: Bind = BONE.lace, wave = 0): this {
    const N = 24, spine: [number, number, number][] = [[0, 0, rise]];
    for (let k = 1; k <= N; k++) { const t = k / N, pitch = rise - flop * t * t, [h, w] = spine[k - 1]; spine.push([h + (Math.cos(pitch) * long) / N, w + (Math.sin(pitch) * long) / N, pitch]); }
    const sin = Math.sin(yaw), cos = Math.cos(yaw), of = (t: number, k: 0 | 1 | 2) => { const s = Math.min(N - 1e-6, Math.max(0, t * N)), i = Math.floor(s); return spine[i][k] + (spine[Math.min(N, i + 1)][k] - spine[i][k]) * (s - i); };
    return this.sheet((u, v) => {
      const s = u * 2 - 1, half = (wide / 2) * Math.sin(Math.PI * Math.min(1, 0.1 + 0.9 * v) ** 0.75) ** 0.8 + 0.002, pitch = of(v, 2), lift = 0.3 * Math.abs(s) * half + wave * Math.sin(v * 17) * s * s * half, h = of(v, 0) - Math.sin(pitch) * lift, up = of(v, 1) + Math.cos(pitch) * lift;
      return [x + sin * h + cos * s * half, y + up, z + cos * h - sin * s * half];
    }, 4, 9, { paint: (u, v) => mix(mix(low, high, v), 0xf4f2c0, 0.35 * (1 - smooth(0.03, 0.16, Math.abs(u - 0.5)))), stuff: 'leaf', bone, double: true });
  }

  geometry(): THREE.InstancedBufferGeometry {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(this.position), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(this.normal, (v) => Math.round(v * 127)), 3, true));
    g.setAttribute('tint', new THREE.BufferAttribute(Uint8Array.from(this.color, (v) => Math.round(Math.max(0, Math.min(1, v)) * 255)), 3, true));
    g.setAttribute('bind', new THREE.BufferAttribute(Uint8Array.from(this.traits), 4));
    g.setIndex(new THREE.BufferAttribute(Uint16Array.from(this.index), 1));
    return g;
  }
  get triangles(): number { return this.index.length / 3; }
}
