import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { random, smoothstep } from '../noise';
import type { Model } from './models';

/** What the water left behind: boats and moorings on the salt, and the great pipe where it is broken. */

type Rgb = readonly [number, number, number];
const color = new THREE.Color();
const rgb = (hex: number, by = 1): Rgb => { color.set(hex); return [color.r * by, color.g * by, color.b * by]; };
const mixed = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** The colour of a point, by its place in the frame of the model. */
type Paint = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => Rgb;

const GREY = rgb(0x9c8873), DARK = rgb(0x4a382d), RUST = rgb(0x8a4527), EMBER = rgb(0xb8683a), SALT = rgb(0xf3ebdc), CREAM = rgb(0xe9dabb), RED = rgb(0xb0412c), TEAL = rgb(0x3f8f86), BLUE = rgb(0x4d7488), INK = rgb(0x17110f), STONE = rgb(0xc2b196);
const noise = (x: number, y: number, z: number, seed: number) => {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (v: number) => v * v * (3 - 2 * v), a = f(x - i), b = f(y - j), c = f(z - k), at = (u: number, v: number, w: number) => random(i + u + 57 * (k + w), j + v, seed), mix = (p: number, q: number, t: number) => p + (q - p) * t;
  return mix(mix(mix(at(0, 0, 0), at(1, 0, 0), a), mix(at(0, 1, 0), at(1, 1, 0), a), b), mix(mix(at(0, 0, 1), at(1, 0, 1), a), mix(at(0, 1, 1), at(1, 1, 1), a), b), c);
};
/** Old paint: whole in places, down to the wood or the iron in others, white with salt at its foot. */
const peeled = (coat: Rgb, under: Rgb, share: number, seed: number, scale = 3.4): Paint => (x, y, z) => { const a = noise(x * scale, y * scale * 1.6, z * scale * 0.7, seed), b = noise(x * 9, y * 9, z * 5, seed + 1); return mixed(mixed(coat, under, smoothstep(share + 0.1, share - 0.1, a * 0.75 + b * 0.25)), INK, 0.22 * b); };
const plank = (seed: number, base: Rgb = GREY): Paint => (x, y, z) => mixed(mixed(base, DARK, 0.15 + 0.5 * noise(x * 7, y * 7, z * 1.6, seed)), CREAM, 0.25 * noise(x * 2, y * 3, z * 2, seed + 3));
const iron = (seed: number, base: Rgb = RUST): Paint => (x, y, z) => mixed(mixed(base, DARK, 0.65 * noise(x * 5, y * 5, z * 5, seed)), EMBER, 0.55 * smoothstep(0.55, 0.8, noise(x * 8, y * 8, z * 8, seed + 1)));

function dyed(geometry: THREE.BufferGeometry, paint: Paint, foot = 0): THREE.BufferGeometry {
  const g = geometry.index ? geometry.toNonIndexed() : geometry, p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), tone = paint(x, y, z, n.getX(i), n.getY(i), n.getZ(i)); c.set([...(foot ? mixed(tone, SALT, 0.75 * smoothstep(foot, foot * 0.25, y + 0.12 * noise(x * 4, 0, z * 4, 9))) : tone), 0], i * 4); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 4));
  g.deleteAttribute('uv');
  return g;
}
const merge = (parts: THREE.BufferGeometry[]) => mergeGeometries(parts)!;
/** A beam from one point to another, a little thinner at its end. */
function beam(from: readonly number[], to: readonly number[], w: number, h: number, thin = 1): THREE.BufferGeometry {
  const a = new THREE.Vector3(...from as [number, number, number]), b = new THREE.Vector3(...to as [number, number, number]), long = a.distanceTo(b), g = new THREE.BoxGeometry(w, h, long).translate(0, 0, long / 2), p = g.attributes.position;
  if (thin !== 1) for (let i = 0; i < p.count; i++) if (p.getZ(i) > long / 2) p.setXY(i, p.getX(i) * thin, p.getY(i) * thin);
  return g.applyMatrix4(new THREE.Matrix4().lookAt(b, a, Math.abs(b.y - a.y) > 0.98 * long ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0)).setPosition(a));
}
const rod = (from: readonly number[], to: readonly number[], r: number, sides = 6) => { const a = new THREE.Vector3(...from as [number, number, number]), b = new THREE.Vector3(...to as [number, number, number]), long = a.distanceTo(b); return new THREE.CylinderGeometry(r, r, long, sides).translate(0, long / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())).translate(a.x, a.y, a.z); };

/** A skin with two faces, `thick` m apart, given by a function of u and v, 0..1. `keep`: whether a piece of it is still there. */
function skin(of: (u: number, v: number) => readonly [number, number, number], nu: number, nv: number, thick: number, paint: (u: number, v: number, inside: boolean, at: THREE.Vector3) => Rgb, keep: (u: number, v: number) => boolean = () => true, out = 1): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [], c: number[] = [], index: number[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), at = new THREE.Vector3(), E = 0.004;
  for (const inside of [false, true]) {
    const first = p.length / 3;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv;
      at.set(...of(u, v));
      a.set(...of(Math.min(1, u + E), v)).sub(b.set(...of(Math.max(0, u - E), v)));
      const c0 = new THREE.Vector3(...of(u, Math.min(1, v + E))).sub(b.set(...of(u, Math.max(0, v - E))));
      a.cross(c0).normalize().multiplyScalar(out * (inside ? -1 : 1));
      if (inside) at.addScaledVector(a, thick);
      p.push(at.x, at.y, at.z); n.push(a.x, a.y, a.z); c.push(...paint(u, v, inside, at), 0);
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) if (keep((i + 0.5) / nu, (j + 0.5) / nv)) { const k = first + i * (nv + 1) + j, m = k + nv + 1; if (inside === out > 0) index.push(k, k + 1, m, m, k + 1, m + 1); else index.push(k, m, k + 1, k + 1, m, m + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(index);
  return g.toNonIndexed();
}
/** What the wind heaped up: steep on one side, long on the other (+z), its edge under the ground. */
function mound(wide: number, long: number, tall: number, seed: number, paint: Paint, rings = 6, turns = 18): THREE.BufferGeometry {
  const p: number[] = [0, tall, 0], index: number[] = [];
  for (let r = 1; r <= rings; r++) for (let k = 0; k < turns; k++) { const t = r / rings, a = (k / turns) * Math.PI * 2, c = Math.cos(a), reach = c > 0 ? long * (1 - 0.25 * noise(k * 0.7, seed, 0, 5)) : long * 0.42, edge = 0.82 + 0.36 * noise(Math.cos(a) * 2 + 5, Math.sin(a) * 2 + 5, 0, seed), x = Math.sin(a) * wide * edge * t, z = c * reach * edge * t; p.push(x, tall * (1 - t * t) ** 1.5 * (0.88 + 0.24 * noise(x * 3, z * 1.2, 0, seed)) - 0.14 * t ** 4, z); if (r > 1) { const m = 1 + (r - 1) * turns, q = m - turns, n = (k + 1) % turns; index.push(q + k, m + k, q + n, q + n, m + k, m + n); } else index.push(0, 1 + k, 1 + ((k + 1) % turns)); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(index);
  g.computeVertexNormals();
  return dyed(g, paint);
}
/** A block whose edges the wind and the salt have eaten. */
function worn(w: number, h: number, d: number, seed: number, paint: Paint, cells = 3, eaten = 0.12): THREE.BufferGeometry {
  const box = new THREE.BoxGeometry(w, h, d, cells, cells, cells);
  box.deleteAttribute('uv'); box.deleteAttribute('normal');
  const g = mergeVertices(box, 1e-4), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = Math.abs(x) / (w / 2), v = Math.abs(y) / (h / 2), t = Math.abs(z) / (d / 2), edge = Math.max(0, u + v + t - 1.95), bite = eaten * edge * (0.5 + 1.5 * noise(x * 3 + 8, y * 3 + 8, z * 3 + 8, seed));
    p.setXYZ(i, x - Math.sign(x) * bite * w * 0.5 * u, y - Math.sign(y) * bite * Math.min(h, w) * 0.5 * v, z - Math.sign(z) * bite * d * 0.5 * t);
  }
  const flat = g.toNonIndexed(); flat.computeVertexNormals();
  return dyed(flat, paint);
}

// ---- On the salt

/** A rowing boat on its side, a hole in its flank, the salt already inside. */
function boat(fine: boolean): THREE.BufferGeometry {
  const strakes = 5, parts: THREE.BufferGeometry[] = [], LONG = 4.6, seat = plank(4), coat = peeled(TEAL, GREY, 0.42, 21), top = peeled(CREAM, GREY, 0.36, 22), keel = peeled(RED, GREY, 0.45, 23);
  const wide = (z: number) => 0.86 * Math.max(0.02, 1 - Math.max(0, z) ** 2.3) ** 0.72 * (1 - 0.3 * Math.max(0, -z) ** 2), rise = (z: number) => 0.34 * Math.max(0, z) ** 2.6 + 0.08 * z * z;
  // From the keel to the gunwale, each plank over the one below.
  for (const side of [-1, 1]) {
    const flank = (u: number, v: number): [number, number, number] => { const z = u * 2 - 1, lap = v * strakes, over = 0.028 * (1 - (lap - Math.floor(Math.min(lap, strakes - 1e-6)))), a = v * 1.42, b = wide(z); return [side * (b * Math.sin(a) * (0.86 + 0.14 * v) + over), rise(z) + (0.78 - 0.06 * Math.abs(z)) * (1 - Math.cos(a)) * 1.08, z * LONG / 2 + 0.22 * Math.max(0, z) ** 3 * v]; };
    parts.push(skin(flank, fine ? 18 : 8, fine ? strakes * 2 : strakes, 0.045, (_u, v, inside, { x, y, z }) => (inside ? seat(x, y, z, 0, 0, 0) : (v > 0.8 ? top : v < 0.36 ? keel : coat)(x, y, z, 0, 0, 0)), side > 0 ? (u, v) => !(Math.hypot((u - 0.42) * 6.5, (v - 0.55) * 2.6) < 0.8 + 0.4 * random(Math.round(u * 18), Math.floor(v * strakes), 31)) : undefined, side));
  }
  const rim = (z: number, side: number): [number, number, number] => [side * (wide(z) * 0.99 + 0.02), rise(z) + (0.78 - 0.06 * Math.abs(z)) * 0.92, z * LONG / 2 + 0.22 * Math.max(0, z) ** 3];
  const steps = fine ? 10 : 4;
  for (const side of [-1, 1]) for (let k = 0; k < steps; k++) parts.push(dyed(beam(rim(-1 + (2 * k) / steps, side), rim(-1 + (2 * (k + 1)) / steps, side), 0.09, 0.075), seat));
  for (const z of [-0.45, 0.12, 0.62]) if (z !== 0.12 || fine) parts.push(dyed(beam([-wide(z) * 0.94, 0.52 + rise(z), z * 2.3], [wide(z) * 0.94, 0.52 + rise(z), z * 2.3], 0.26, 0.045), seat));
  if (fine) for (const z of [-0.7, -0.2, 0.36]) for (const side of [-1, 1]) for (let k = 0; k < 3; k++) { const at = (t: number) => { const a = t * 1.42, b = wide(z); return [side * (b * Math.sin(a) * 0.86 - 0.05), rise(z) + 0.76 * (1 - Math.cos(a)) + 0.04, z * 2.3]; }; parts.push(dyed(beam(at(0.05 + k * 0.32), at(0.05 + (k + 1) * 0.32), 0.07, 0.06), seat)); }
  // The flat board of the stern.
  parts.push(dyed(new THREE.CylinderGeometry(wide(-1), wide(-1) * 0.8, 0.07, 9, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2).scale(1, 0.98, 1).rotateZ(0).translate(0, 0.8, -LONG / 2 + 0.03), coat));
  const laid = merge(parts).rotateZ(1.02).translate(0.35, 0.18, 0).rotateX(0.05);
  const heap: Paint = (x, y, z) => mixed(SALT, CREAM, 0.6 * noise(x * 2, y * 2, z * 2, 5));
  return merge([laid, mound(1.1, 2.4, 0.34, 3, heap, fine ? 5 : 3, fine ? 16 : 9).translate(-0.65, 0, -0.5), ...(fine ? [dyed(beam([1.5, 0.05, 1.6], [2.1, 0.1, -0.9], 0.07, 0.05), seat), dyed(beam([2.1, 0.1, -0.9], [2.22, 0.12, -1.45], 0.2, 0.035), seat)] : [])]);
}
/** What is left of a fishing boat: its keel, its ribs, and no more. */
function ribs(fine: boolean): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [], wood = plank(41, rgb(0x7d6552)), count = 10, LONG = 11.5;
  parts.push(dyed(beam([0, 0.1, -LONG / 2], [0, 0.22, LONG / 2 - 1], 0.36, 0.42), wood));
  let last = [0, 0.2, LONG / 2 - 1.05];
  for (const next of [[0, 0.75, LONG / 2 - 0.15], [0, 1.75, LONG / 2 + 0.55], [0, 3.05, LONG / 2 + 0.95]]) { parts.push(dyed(beam(last, next, 0.3, 0.36, 0.9), wood)); last = next; }
  parts.push(dyed(beam([0, 0.1, -LONG / 2 + 0.1], [0, 2.15, -LONG / 2 - 0.5], 0.3, 0.34, 0.8), wood));
  for (let k = 0; k < count; k++) {
    const z = -LONG / 2 + 0.9 + (k * (LONG - 2.6)) / (count - 1), t = (z / (LONG / 2) + 1) / 2, wide = 2.15 * Math.sin(Math.PI * Math.min(1, 0.24 + 0.72 * t)) ** 0.7, tall = 2.25 + 0.5 * t * t;
    for (const side of [-1, 1]) {
      const luck = random(k, side + 2, 71), bits = fine ? 6 : 3, stop = luck < 0.25 ? 0.45 : luck < 0.5 ? 0.78 : 1;
      if (luck < 0.1) continue;
      const at = (v: number) => { const a = v * 1.62; return [side * wide * Math.sin(a) * (1 + 0.04 * luck), 0.2 + tall * (1 - Math.cos(a)) * 0.95, z + 0.14 * (luck - 0.5) * v]; };
      for (let n = 0; n < bits; n++) if ((n + 1) / bits <= stop + 0.01) parts.push(dyed(beam(at(n / bits), at((n + 1) / bits), 0.17 - 0.05 * (n / bits), 0.26 - 0.1 * (n / bits), 0.94), wood));
    }
  }
  // Two planks still hold, a third one hangs.
  const coat = peeled(BLUE, GREY, 0.5, 45);
  parts.push(dyed(beam([-1.92, 1.25, -2.6], [-2.12, 1.32, 2.3], 0.05, 0.3), coat), dyed(beam([-2.05, 1.72, -3.4], [-2.24, 1.78, 0.6], 0.05, 0.3), coat), dyed(beam([2.06, 1.3, 0.4], [2.45, 0.1, 3.1], 0.05, 0.3), coat));
  return merge([merge(parts).rotateZ(-0.13).translate(0, -0.12, 0), mound(1.7, 3.6, 0.42, 7, (x, y, z) => mixed(SALT, CREAM, 0.6 * noise(x, y, z, 5)), fine ? 5 : 3, fine ? 18 : 10).translate(-0.4, 0, -1.6)]);
}
/** The mark of a channel nobody sails any more. */
function buoy(fine: boolean): THREE.BufferGeometry {
  const sides = fine ? 20 : 9, red = peeled(RED, RUST, 0.38, 51), white = peeled(CREAM, RUST, 0.42, 52), metal = iron(53), lathe = (list: number[][], paint: Paint) => dyed(new THREE.LatheGeometry(list.map(([r, y]) => new THREE.Vector2(r, y)), sides), paint);
  const cage = [0, 1, 2, 3].flatMap((k) => { const a = k * 1.571 + 0.4, x = Math.cos(a), z = Math.sin(a); return [dyed(rod([x * 0.62, 1.5, z * 0.62], [x * 0.3, 3.1, z * 0.3], 0.045, 5), red), ...(fine ? [dyed(rod([x * 0.55, 1.95, z * 0.55], [Math.cos(a + 1.571) * 0.55, 1.95, Math.sin(a + 1.571) * 0.55], 0.03, 4), metal)] : [])]; });
  const own = merge([
    lathe([[0.02, -0.7], [0.75, -0.5], [1.16, 0.05], [1.2, 0.4]], red), lathe([[1.2, 0.4], [1.27, 0.42], [1.27, 0.56], [1.18, 0.58]], metal), lathe([[1.18, 0.58], [1.1, 1.0], [0.92, 1.24]], white), lathe([[0.92, 1.24], [0.72, 1.45], [0.02, 1.52]], red),
    ...cage, lathe([[0.02, 3.06], [0.36, 3.08], [0.36, 3.18], [0.02, 3.2]], metal), lathe([[0.17, 3.2], [0.19, 3.5], [0.12, 3.62], [0.02, 3.66]], (x, y, z) => mixed(rgb(0x7fb3a0), INK, 0.3 * noise(x * 9, y * 9, z * 9, 3))),
    ...(fine ? [0, 1, 2, 3, 4].map((k) => dyed(new THREE.TorusGeometry(0.11, 0.032, 4, 8).rotateY(k % 2 ? 1.57 : 0).rotateX(1.57).translate(0, 0, 1.25 + k * 0.19), metal)) : []),
  ]);
  return merge([own.rotateX(-0.36).rotateZ(0.16).translate(0, 0.35, 0), mound(1.6, 2.7, 0.42, 11, (x, y, z) => mixed(SALT, EMBER, 0.28 * smoothstep(0.6, 0.2, y) * noise(x * 2, y, z * 2, 6)), fine ? 5 : 3, fine ? 16 : 9).translate(0.1, -0.02, -0.3)]);
}
/** The chair of who watched the bathers, its ladder, its torn parasol and its ring. */
function chair(fine: boolean): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [], wood = peeled(CREAM, GREY, 0.45, 61, 4), bare = plank(62), H = 2.35;
  for (const x of [-1, 1]) { parts.push(dyed(beam([x * 0.72, -0.35, 0.85], [x * 0.42, H + 0.32, 0.18], 0.11, 0.11), wood, 0.5), dyed(beam([x * 0.72, -0.35, -0.75], [x * 0.42, H + 1.15, -0.42], 0.11, 0.11), wood, 0.5), dyed(beam([x * 0.46, H + 0.3, 0.32], [x * 0.44, H + 0.3, -0.45], 0.15, 0.05), bare)); if (fine) parts.push(dyed(beam([x * 0.66, 0.75, 0.6], [x * 0.5, 1.75, -0.54], 0.07, 0.05), wood)); }
  for (let k = 0; k < 6; k++) { const t = 0.12 + k * 0.145, y = -0.35 + (H + 0.67) * t, w = 0.72 - 0.3 * t; if (k !== 2) parts.push(dyed(beam([-w, y, 0.85 - 0.67 * t + 0.05], [w, y + (k === 4 ? 0.09 : 0), 0.85 - 0.67 * t + 0.05], 0.05, 0.1), bare)); }
  for (let k = 0; k < 3; k++) parts.push(dyed(beam([-0.5, H, 0.2 - k * 0.24], [0.5, H, 0.2 - k * 0.24], 0.2, 0.04), bare), dyed(beam([-0.46, H + 0.35 + k * 0.27, -0.4], [0.46, H + 0.35 + k * 0.27, -0.4], 0.04, 0.2), bare));
  // The parasol: eight panels, two of them gone with the wind.
  const mast = new THREE.Matrix4().makeRotationZ(-0.3).setPosition(0.48, H - 0.4, -0.35), shade: THREE.BufferGeometry[] = [dyed(rod([0, 0, 0], [0, 2.25, 0], 0.035, 5), bare)];
  for (let k = 0; k < 8; k++) { const a0 = k * 0.7854, coat = peeled(k % 2 ? RED : CREAM, k % 2 ? rgb(0x8f5a45) : GREY, 0.22, 65 + k); if (fine) shade.push(dyed(rod([0, 2.18, 0], [Math.cos(a0) * 1.25, 1.72, Math.sin(a0) * 1.25], 0.016, 3), bare)); if (k === 2 || k === 5) continue; shade.push(skin((u, v) => { const a = a0 + v * 0.7854, r = 0.03 + 1.27 * u * (1 - 0.055 * Math.sin(v * Math.PI)); return [Math.cos(a) * r, 2.24 - 0.47 * u ** 1.5 - 0.05 * Math.sin(v * Math.PI) * u, Math.sin(a) * r]; }, fine ? 4 : 2, fine ? 3 : 1, 0.012, (_u, _v, inside, { x, y, z }) => mixed(coat(x, y, z, 0, 0, 0), INK, inside ? 0.3 : 0), k === 7 ? (u) => u < 0.7 : undefined, -1)); }
  for (const g of shade) parts.push(g.applyMatrix4(mast));
  const ring = new THREE.TorusGeometry(0.3, 0.085, fine ? 7 : 5, fine ? 20 : 10);
  parts.push(dyed(ring.rotateY(1.45).rotateX(0.1).translate(-0.78, 1.45, 0.1), (_x, y, z) => (Math.abs(Math.sin(Math.atan2(y - 1.45, z - 0.1) * 2)) > 0.55 ? CREAM : RED)));
  return merge([merge(parts).rotateX(0.07).rotateZ(0.05), mound(1.0, 1.7, 0.24, 13, (x, y, z) => mixed(SALT, CREAM, 0.6 * noise(x * 2, y, z * 2, 5)), fine ? 4 : 2, fine ? 14 : 8)]);
}
/** A landing stage that lands on nothing. The dark of the piles says how high the water was. */
function jetty(fine: boolean): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [], wood = plank(81), LONG = 9.5, HIGH = 1.75, pile: Paint = (x, y, z) => mixed(mixed(wood(x, y, z, 0, 0, 0), rgb(0x33403a), 0.8 * smoothstep(1.32, 1.24, y + 0.06 * noise(x * 6, 1, z * 6, 4))), SALT, 0.85 * smoothstep(0.62, 0.3, y + 0.2 * noise(x * 7, 3, z * 7, 5)));
  for (let k = 0; k < 5; k++) for (const x of [-0.78, 0.78]) { const z = 0.3 + k * 2.25, lean = 0.1 * (random(k, x > 0 ? 1 : 2, 83) - 0.5), tall = HIGH + (k % 2 ? 0.85 : 0.1) * (x > 0 ? 1 : 0.6); parts.push(dyed(rod([x + lean, -0.5, z], [x, tall, z + lean], 0.12, fine ? 8 : 5), pile)); if (x > 0) parts.push(dyed(beam([-0.95, HIGH - 0.17, z], [0.95, HIGH - 0.17, z + 0.02], 0.13, 0.17), wood)); }
  const boards = fine ? 34 : 9;
  for (let k = 0; k < boards; k++) {
    const luck = random(k, 5, 84), z = (k + 0.5) * (LONG / boards), sag = -0.35 * smoothstep(LONG - 2.4, LONG, z);
    if (fine && (luck < 0.13 || (z > LONG - 1.9 && luck < 0.45))) continue;
    parts.push(dyed(beam([-0.98 - 0.09 * luck, HIGH + sag, z], [0.96 + 0.1 * random(k, 6, 84), HIGH + sag + 0.03 * (luck - 0.5), z + 0.07 * (luck - 0.5)], (LONG / boards) * 0.86, 0.05), wood));
  }
  if (fine) parts.push(dyed(beam([-0.6, HIGH - 0.02, LONG - 0.6], [-0.95, 0.02, LONG + 1.3], 0.22, 0.05), wood), dyed(beam([0.3, 0.04, LONG - 0.4], [1.9, 0.07, LONG + 0.8], 0.22, 0.05), wood));
  // Its ladder, down to where one swam.
  for (const z of [6.2, 6.62]) parts.push(dyed(rod([1.08, 0.12, z], [1.02, HIGH + 0.6, z], 0.03, 5), iron(86)));
  for (let k = 0; k < 5; k++) parts.push(dyed(rod([1.07, 0.3 + k * 0.34, 6.2], [1.07, 0.3 + k * 0.34, 6.62], 0.024, 4), iron(87)));
  parts.push(dyed(new THREE.TorusGeometry(0.17, 0.05, 5, 12).rotateX(1.35).translate(-0.8, HIGH + 0.18, 2.62), plank(88, rgb(0xb79a6c))));
  return merge(parts);
}
/** Half sunk, its chain gone off by itself. */
function anchor(fine: boolean): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [], metal = iron(91), side = fine ? 8 : 5;
  parts.push(dyed(rod([0, 0, 0], [0, 2.7, 0], 0.13, side), metal), dyed(rod([-0.95, 2.3, 0], [0.95, 2.3, 0], 0.08, side), metal), dyed(new THREE.TorusGeometry(0.27, 0.065, 6, fine ? 16 : 9).translate(0, 2.98, 0), metal), dyed(new THREE.SphereGeometry(0.15, 7, 5).translate(-0.95, 2.3, 0), metal), dyed(new THREE.SphereGeometry(0.15, 7, 5).translate(0.95, 2.3, 0), metal));
  for (const s of [-1, 1]) { const bits = fine ? 6 : 3, at = (t: number) => [0, 1.25 * (1 - Math.cos(t * 1.25)) - 0.05, s * 1.32 * Math.sin(t * 1.25)]; for (let k = 0; k < bits; k++) parts.push(dyed(beam(at(k / bits), at((k + 1) / bits), 0.24 - 0.08 * (k / bits), 0.26 - 0.08 * (k / bits)), metal)); parts.push(dyed(new THREE.ConeGeometry(0.36, 0.75, 4).scale(1, 1, 0.3).rotateX(-s * 0.55).translate(0, 0.85, s * 1.18), metal)); }
  const own = merge(parts).rotateX(-0.62).rotateZ(0.5).translate(0, 0.1, 0);
  const chain = Array.from({ length: fine ? 22 : 8 }, (_, k) => { const t = k / (fine ? 22 : 8), a = t * 4.4, r = 1.3 + 3.2 * t; return dyed(new THREE.TorusGeometry(0.13, 0.036, 4, fine ? 9 : 6).scale(1.4, 1, 1).rotateX(k % 2 ? 1.45 : 0.45).rotateY(-a).translate(Math.cos(a) * r * 0.8 + 0.6, 0.06, -Math.sin(a) * r * 0.62 - 1), metal); });
  return merge([own, ...chain, mound(1.2, 2.2, 0.36, 17, (x, y, z) => mixed(SALT, EMBER, 0.35 * noise(x * 2, y, z * 2, 6)), fine ? 5 : 3, fine ? 14 : 8).translate(0, -0.02, 0.4)]);
}

// ---- The pipe where it is broken

const PIPE_IN = 0.655, PIPE_OUT = 0.72;
/** How far the tear goes, all around. */
const tear = (a: number, seed: number) => 0.55 + 0.75 * noise(Math.cos(a) * 1.7 + 4, Math.sin(a) * 1.7 + 4, 0, seed) + 0.42 * Math.abs(Math.sin(a * 3.5 + seed)) ** 3;
/** From the last flange on: iron torn open, its lips bent out, and the dark inside. Toward +z. */
function torn(fine: boolean): THREE.BufferGeometry {
  const around = fine ? 36 : 14, rows = fine ? 5 : 2, coat = peeled(BLUE, RUST, 0.4, 101), rust = iron(102, rgb(0xa1532d));
  const lip = (v: number, u: number, r: number): [number, number, number] => { const a = v * Math.PI * 2, far = tear(a, 7), t = u * far, out = r + 0.34 * Math.max(0, u - 0.45) ** 2 * (0.4 + 1.8 * noise(Math.cos(a) * 2 + 3, Math.sin(a) * 2 + 3, 1, 9)); return [Math.cos(a) * out, Math.sin(a) * out * (1 - 0.06 * u), t]; };
  const parts = [skin((u, v) => lip(v, u, PIPE_OUT), rows, around, PIPE_OUT - PIPE_IN, (u, _v, inside, { x, y, z }) => mixed((inside ? rust : coat)(x, y, z, 0, 0, 0), inside ? INK : EMBER, inside ? 0.35 * (1 - u) : 0.8 * smoothstep(0.62, 1, u)), undefined, -1)];
  // The thickness of the iron, bright where it broke.
  const p: number[] = [], index: number[] = [];
  for (let k = 0; k <= around; k++) { p.push(...lip(k / around, 1, PIPE_OUT), ...lip(k / around, 1, PIPE_IN)); if (k) { const m = k * 2; index.push(m - 2, m - 1, m, m, m - 1, m + 1, m - 2, m, m - 1, m, m + 1, m - 1); } }
  const edge = new THREE.BufferGeometry(); edge.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); edge.setIndex(index); edge.computeVertexNormals(); edge.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: p.length }, (_, k) => (k % 3 === 2 ? 1 : 0)), 3));
  parts.push(dyed(edge, () => EMBER));
  // What one sees of its inside.
  const deep = 2.6, inner = new THREE.CylinderGeometry(PIPE_IN, PIPE_IN, deep, around, 3, true).rotateX(Math.PI / 2).translate(0, 0, -deep / 2 + 0.02).toNonIndexed(), q = inner.attributes.position, n = inner.attributes.normal;
  for (let i = 0; i < q.count; i += 3) { const [x, y, z] = [q.getX(i), q.getY(i), q.getZ(i)]; q.setXYZ(i, q.getX(i + 1), q.getY(i + 1), q.getZ(i + 1)); q.setXYZ(i + 1, x, y, z); }
  for (let i = 0; i < q.count; i++) { const l = Math.hypot(q.getX(i), q.getY(i)); n.setXYZ(i, -q.getX(i) / l, -q.getY(i) / l, 0); }
  parts.push(dyed(inner, (x, y, z) => mixed(mixed(rust(x, y, z, 0, 0, 0), INK, smoothstep(0.1, -1.9, z)), CREAM, 0.3 * smoothstep(-0.45, -0.62, y) * smoothstep(-1.5, 0, z))), dyed(new THREE.CircleGeometry(PIPE_IN, around).translate(0, 0, -deep + 0.03), () => INK));
  // The lime of the last drops, in beards under the lip.
  if (fine) for (let k = 0; k < 7; k++) { const x = -0.36 + k * 0.12, a = Math.asin(Math.max(-1, -Math.sqrt(1 - (x / 0.74) ** 2))), long = 0.16 + 0.34 * random(k, 1, 105), at = lip((a < 0 ? (x < 0 ? -Math.PI - a : a) + Math.PI * 2 : a) / (Math.PI * 2), 0.9, 0.7); parts.push(dyed(new THREE.ConeGeometry(0.035 + 0.03 * random(k, 2, 105), long, 5).rotateX(Math.PI).translate(at[0], at[1] - long * 0.42, at[2]), (px, y, z) => mixed(SALT, EMBER, 0.45 * noise(px * 9, y * 6, z * 9, 3)))); }
  return merge(parts);
}
/** The section that is missing, or what the junk men left of it, and the joint that let go. */
function fallen(fine: boolean): THREE.BufferGeometry {
  const around = fine ? 28 : 12, coat = peeled(BLUE, RUST, 0.5, 111), rust = iron(112), LONG = 3.6, parts: THREE.BufferGeometry[] = [];
  const wall = (u: number, v: number): [number, number, number] => { const a = v * Math.PI * 2, z0 = -LONG / 2 - 0.35 * noise(Math.cos(a) * 2 + 4, Math.sin(a) * 2 + 4, 0, 113), z1 = LONG / 2 + 0.6 * (tear(a, 12) - 0.9), dent = 0.24 * Math.exp(-(((u - 0.62) * 4) ** 2)) * Math.max(0, Math.cos(a - 1.2)) ** 2; return [Math.cos(a) * (PIPE_OUT - dent), Math.sin(a) * (PIPE_OUT * 0.95 - dent), z0 + (z1 - z0) * u]; };
  parts.push(skin(wall, fine ? 10 : 4, around, 0.06, (u, _v, inside, { x, y, z }) => mixed((inside ? rust : coat)(x, y, z, 0, 0, 0), inside ? INK : EMBER, inside ? 0.45 : 0.7 * smoothstep(0.42, 0.5, Math.abs(u - 0.5))), (u, v) => !(Math.abs(v - 0.3) < 0.045 && u > 0.55), -1));
  const pipe = merge(parts).rotateX(0.07).translate(0, 0.36, 0);
  const joint = [dyed(new THREE.TorusGeometry(0.85, 0.085, fine ? 6 : 4, fine ? 26 : 12).scale(1, 1, 1.5), rust), ...(fine ? Array.from({ length: 10 }, (_, k) => dyed(new THREE.CylinderGeometry(0.045, 0.045, 0.32, 5).rotateX(1.571).translate(Math.cos(k * 0.628) * 0.86, Math.sin(k * 0.628) * 0.86, 0), iron(114))) : [])];
  return merge([pipe, merge(joint).rotateX(-1.32).rotateY(0.6).translate(1.75, 0.12, 1.2)]);
}
/** What the last water left under the mouth: a tongue of lime, rust at its rim. */
function crust(): THREE.BufferGeometry { return mound(0.95, 2.9, 0.13, 23, (x, y, z) => { const t = Math.hypot(x / 0.95, (z > 0 ? z / 2.9 : z / 1.2)); return mixed(mixed(SALT, rgb(0xb98a5e), 0.75 * smoothstep(0.35, 0.9, t + 0.4 * (noise(x * 5, 0, z * 2, 7) - 0.5))), RUST, 0.55 * smoothstep(0.35, 0.05, Math.abs(x - 0.18 * Math.sin(z * 2)) * 2.2) * smoothstep(0.95, 0.2, t)); }, 7, 22); }
/** Cast concrete, a saddle for the pipe on it. The pipe is at 0. */
function support(fine: boolean): THREE.BufferGeometry {
  const cast: Paint = (x, y, z) => { const run = noise(x * 6, y * 0.7, z * 6, 121), spot = noise(x * 3, y * 3, z * 3, 122); return mixed(mixed(STONE, rgb(0x7d6a57), 0.55 * run * smoothstep(-3.4, -0.6, y) + 0.2 * spot), RUST, 0.5 * smoothstep(0.62, 0.9, run) * smoothstep(-2.2, -0.7, y)); }, cells = fine ? 4 : 1, eaten = fine ? 0.17 : 0;
  const shaft = worn(1.62, 6, 0.86, 3, cast, cells, eaten * 0.35).translate(0, -3.62, 0), cap = worn(2.08, 0.46, 1.14, 4, cast, cells, eaten).translate(0, -0.86, 0);
  // Two horns hold the pipe, a round bed between them.
  const bed = new THREE.Shape(); bed.moveTo(-0.98, -0.66); bed.lineTo(0.98, -0.66); bed.lineTo(0.94, 0.06); bed.lineTo(0.76, 0.12); for (let k = 0; k <= 8; k++) { const a = -0.12 - (k / 8) * (Math.PI - 0.24); bed.lineTo(Math.cos(a) * 0.745, Math.sin(a) * 0.745); } bed.lineTo(-0.76, 0.02); bed.lineTo(-0.96, -0.08);
  const saddle = new THREE.ExtrudeGeometry(bed, { depth: 0.66, bevelEnabled: fine, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 1, curveSegments: 4 }).translate(0, 0, -0.33);
  return merge([shaft, cap, dyed(saddle, cast), ...(fine ? [dyed(rod([0.93, -0.75, 0.42], [1.12, -0.38, 0.5], 0.018, 4), iron(5)), dyed(rod([-0.9, -1.0, 0.5], [-1.1, -0.72, 0.62], 0.018, 4), iron(6))] : [])].map((g) => { g.deleteAttribute('uv'); return g; }));
}
/** Sand, or salt, blown against a pillar: takes the colour of the ground there. */
function drift(): THREE.BufferGeometry { return mound(1.5, 3.4, 0.62, 31, (x, y, z) => mixed([0.86, 0.86, 0.86], [1.12, 1.12, 1.12], smoothstep(0, 0.6, y) * 0.7 + 0.3 * noise(x * 2, 0, z * 2, 8)), 6, 16); }

/** Names used by the planter; WRECKS in plan.ts says where those of the salt lie. */
export function relics(): [string, Model][] {
  const gear = (make: (fine: boolean) => THREE.BufferGeometry, near: number, far: number, shade: number, solid?: Model['solid']): Model => ({ stuff: 'gear', shade, solid, levels: [{ geometry: make(true), reach: near }, { geometry: make(false), reach: far }] });
  return [
    ['boat', gear(boat, 60, 520, 60, { x: 0.8, y: 0.5, z: 2.1, at: [0, 0.4, 0] })], ['ribs', gear(ribs, 80, 900, 80, { x: 1.7, y: 1, z: 5, at: [0, 0.8, 0] })], ['buoy', gear(buoy, 60, 650, 60, { x: 0.95, y: 1, z: 0.95, at: [0, 0.8, 0] })],
    ['chair', gear(chair, 60, 480, 60, { x: 0.6, y: 1.5, z: 0.7, at: [0, 1.5, 0] })], ['jetty', gear(jetty, 70, 650, 70, { x: 0.95, y: 0.9, z: 4.7, at: [0, 0.9, 4.75] })], ['anchor', gear(anchor, 45, 260, 45, { x: 0.5, y: 0.9, z: 0.8, at: [0, 0.8, 0] })],
    ['torn', gear(torn, 60, 420, 40)], ['fallen', gear(fallen, 60, 260, 40, { x: 0.7, y: 0.6, z: 1.8, at: [0, 0.4, 0] })],
    ['crust', { stuff: 'gear', shade: 0, levels: [{ geometry: crust(), reach: 110 }] }], ['drift', { stuff: 'gear', shade: 0, levels: [{ geometry: drift(), reach: 260 }] }],
    ['support', { stuff: 'gear', shade: 55, solid: { x: 0.85, y: 3, z: 0.45, at: [0, -3.5, 0] }, levels: [{ geometry: support(true), reach: 55 }, { geometry: support(false), reach: 750 }] }],
  ];
}
