import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { cactusModels } from '../cactus';
import { random } from '../noise';
import { relics } from './relics';
import { SIGNS } from './plan';

/** `reach`: m up to which each level of detail is drawn. `solid`: half sizes of what one runs into, for a size of 1; `y`: its middle. */
export interface Model { stuff: 'plant' | 'stone' | 'gear' | 'sign' | 'shade'; near?: boolean; levels: { geometry: THREE.BufferGeometry; reach: number }[]; shade: number; solid?: { x: number; y: number; z: number; at?: [number, number, number] }; map?: THREE.Texture }

const color = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
/** Points, colours and triangles, by hand. `sway` is what the wind moves, 0..1. */
class Net {
  readonly p: number[] = []; readonly n: number[] = []; readonly c: number[] = []; readonly i: number[] = [];
  point(x: number, y: number, z: number, nx: number, ny: number, nz: number, r: number, g: number, b: number, sway = 0): number { const l = Math.hypot(nx, ny, nz) || 1; this.p.push(x, y, z); this.n.push(nx / l, ny / l, nz / l); this.c.push(r, g, b, sway); return this.p.length / 3 - 1; }
  tri(a: number, b: number, c: number): void { this.i.push(a, b, c); }
  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 4));
    g.setIndex(this.i);
    return g;
  }
}
const rgb = (hex: number, by = 1): [number, number, number] => { color.set(hex); return [color.r * by, color.g * by, color.b * by]; };
const mixed = (a: readonly number[], b: readonly number[], t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ---- Plants

/** A round bush of small leaves, dark inside. Its light is that of the ball, not of each leaf: soft, as painted. */
function bush(seed: number, leaves: number, size: number, tall: number, foot: number, tip: number, pale: number): THREE.BufferGeometry {
  const net = new Net(), dark = rgb(foot), light = rgb(tip), top = rgb(pale);
  for (let k = 0; k < leaves; k++) {
    const r = (n: number) => random(k, n, seed), turn = k * 2.39996 + r(1), lift = Math.acos(1 - 1.02 * (k + 0.5) / leaves), out = Math.sin(lift), up = Math.cos(lift), reach = 0.6 + 0.4 * r(2), nx = Math.cos(turn) * out, nz = Math.sin(turn) * out, x = nx * reach, y = (0.12 + up * reach * 0.88) * tall, z = nz * reach;
    // Each leaf: a small spray turned at random, four points.
    const a = r(3) * 6.28, wide = size * (0.7 + 0.6 * r(4)), tx = -Math.sin(turn + a * 0.4), tz = Math.cos(turn + a * 0.4), rise = 0.55 + 0.7 * r(5), shade = mixed(light, top, Math.max(0, up * 0.7 + 0.5 * (r(6) - 0.4))), low = mixed(dark, shade, 0.25 + 0.45 * reach * up);
    const root = net.point(x - nx * wide * 0.8, y - wide * rise * 0.8, z - nz * wide * 0.8, nx, up + 0.35, nz, ...low, 0.1), left = net.point(x + tx * wide * 0.42, y, z + tz * wide * 0.42, nx + tx * 0.4, up + 0.4, nz + tz * 0.4, ...mixed(low, shade, 0.7), 0.5), right = net.point(x - tx * wide * 0.42, y + wide * 0.1, z - tz * wide * 0.42, nx - tx * 0.4, up + 0.4, nz - tz * 0.4, ...mixed(low, shade, 0.7), 0.5), end = net.point(x + nx * wide * 0.7, y + wide * rise, z + nz * wide * 0.7, nx, up + 0.7, nz, ...shade, 1);
    net.tri(root, left, end); net.tri(root, end, right);
  }
  return net.geometry();
}
function tuft(blades: number, wide: number, foot: number, tip: number): THREE.BufferGeometry {
  const net = new Net(), low = rgb(foot), high = rgb(tip);
  for (let k = 0; k < blades; k++) {
    const r = (n: number) => random(k, n, 7), turn = k * 2.39996, out = 0.25 + 0.75 * r(1), tall = 0.55 + 0.55 * r(2), x = Math.cos(turn), z = Math.sin(turn), half = wide * (0.7 + 0.6 * r(3)), base = 0.12 * r(4);
    const a = net.point(x * base - z * half, 0, z * base + x * half, x * 0.5, 1, z * 0.5, ...low, 0), b = net.point(x * base + z * half, 0, z * base - x * half, x * 0.5, 1, z * 0.5, ...low, 0), middle = [x * (base + out * 0.32), tall * 0.62, z * (base + out * 0.32)], shade = mixed(low, high, 0.6 + 0.4 * r(5));
    const c = net.point(middle[0] - z * half * 0.8, middle[1], middle[2] + x * half * 0.8, x * 0.5, 1, z * 0.5, ...shade, 0.45), d = net.point(middle[0] + z * half * 0.8, middle[1], middle[2] - x * half * 0.8, x * 0.5, 1, z * 0.5, ...shade, 0.45), e = net.point(x * (base + out * 0.8), tall * 0.95, z * (base + out * 0.8), x * 0.4, 1, z * 0.4, ...mixed(shade, high, 0.7), 1);
    net.tri(a, b, c); net.tri(b, d, c); net.tri(c, d, e);
  }
  return net.geometry();
}
/** Thick leaves in a rose, bent up, pale on the edge, a dark thorn at the end. */
function agave(leaves: number, steps: number): THREE.BufferGeometry {
  const net = new Net(), green = rgb(0x5f8a7a), pale = rgb(0xa9bd92), thorn = rgb(0x4d2f24);
  for (let k = 0; k < leaves; k++) {
    const age = k / leaves, turn = k * 2.39996, long = 0.62 + 0.42 * age * (1.6 - age), lift = 1.32 - 1.12 * age, x = Math.cos(turn), z = Math.sin(turn);
    let last: number[] | null = null;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, bent = lift - 0.35 * t * age, reach = 0.05 + long * t * Math.cos(bent), y = 0.04 + long * t * Math.sin(bent), half = 0.105 * (1 - t) ** 0.7 * (0.7 + 1.1 * t) + 0.004, cup = half * 0.55, shade = mixed(green, pale, 0.15 + 0.35 * t), nx = -Math.sin(bent) * x, ny = Math.cos(bent) + 0.2, nz = -Math.sin(bent) * z, tone = s === steps ? thorn : shade;
      const row = [net.point(x * reach - z * half, y + cup, z * reach + x * half, nx + z * 0.5, ny, nz - x * 0.5, ...(s === steps ? thorn : mixed(shade, pale, 0.65)), t * 0.2), net.point(x * reach, y, z * reach, nx, ny, nz, ...mixed(tone, [0, 0, 0], 0.25 * (1 - t)), t * 0.2), net.point(x * reach + z * half, y + cup, z * reach - x * half, nx - z * 0.5, ny, nz + x * 0.5, ...(s === steps ? thorn : mixed(shade, pale, 0.65)), t * 0.2)];
      if (last) { net.tri(last[0], last[1], row[0]); net.tri(last[1], row[1], row[0]); net.tri(last[1], last[2], row[1]); net.tri(last[2], row[2], row[1]); }
      last = row;
    }
  }
  return net.geometry();
}
/** Flat pads one on another, pink flowers on their rims. */
function prickly(round: number, flowers: boolean): THREE.BufferGeometry {
  const net = new Net(), green = rgb(0x6f8f4a), pale = rgb(0x9db266), pink = rgb(0xd8447c);
  const pad = (x: number, y: number, z: number, turn: number, lean: number, size: number, deep: number) => {
    const across = new THREE.Vector3(Math.cos(turn), 0, Math.sin(turn)), up = UP.clone().multiplyScalar(Math.cos(lean)).addScaledVector(across, Math.sin(lean)), side = across.clone().multiplyScalar(Math.cos(lean)).addScaledVector(UP, -Math.sin(lean)), face = new THREE.Vector3().crossVectors(side, up), heart = new THREE.Vector3(x, y, z).addScaledVector(up, size * 0.92), shade = mixed(green, pale, random(deep * 7, Math.round(x * 100), 3)), thick = size * 0.17, at = new THREE.Vector3(), way = new THREE.Vector3();
    for (const front of [1, -1]) {
      at.copy(heart).addScaledVector(face, thick * front);
      const middle = net.point(at.x, at.y, at.z, face.x * front, face.y * front + 0.3, face.z * front, ...shade), ring: number[] = [];
      for (let k = 0; k < round; k++) { const a = (k / round) * Math.PI * 2, narrow = 0.8 + 0.12 * Math.sin(a); way.copy(side).multiplyScalar(Math.cos(a) * narrow).addScaledVector(up, Math.sin(a)); at.copy(heart).addScaledVector(way, size); ring.push(net.point(at.x, at.y, at.z, way.x + face.x * front * 0.6, way.y + 0.3, way.z + face.z * front * 0.6, ...mixed(shade, pale, 0.55))); }
      for (let k = 0; k < round; k++) if (front > 0) net.tri(middle, ring[k], ring[(k + 1) % round]); else net.tri(middle, ring[(k + 1) % round], ring[k]);
    }
    if (deep > 1) { if (flowers) for (const a of [0.9, 1.7, 2.3]) if (random(deep, Math.round((x + a) * 50), 5) > 0.35) { at.copy(heart).addScaledVector(side, Math.cos(a) * size * 0.85).addScaledVector(up, Math.sin(a) * size); const s = size * 0.2, t = net.point(at.x, at.y + s * 1.3, at.z, 0, 1, 0, ...mixed(pink, [1, 0.7, 0.5], 0.4)), q = [0, 1, 2, 3].map((n) => net.point(at.x + Math.cos(n * 1.571) * s * 0.7, at.y + s * 0.5, at.z + Math.sin(n * 1.571) * s * 0.7, Math.cos(n * 1.571), 0.6, Math.sin(n * 1.571), ...pink)), b = net.point(at.x, at.y - s * 0.4, at.z, 0, 1, 0, ...pink); q.forEach((v, n) => { net.tri(t, q[(n + 1) % 4], v); net.tri(b, v, q[(n + 1) % 4]); }); } return; }
    for (const [a, tilt, spin] of [[1.05, 0.55, 0.7], [2.15, -0.5, -0.5], [1.6, 0.1, 1.3]].slice(0, deep ? 2 : 3)) { at.copy(heart).addScaledVector(side, Math.cos(a) * size * 0.8).addScaledVector(up, Math.sin(a) * size * 0.88); pad(at.x, at.y, at.z, turn + spin, lean + tilt, size * 0.84, deep + 1); }
  };
  pad(0, -0.05, 0, 0.3, 0.1, 0.24, 0); pad(0.3, -0.05, 0.12, 1.9, -0.25, 0.21, 1); pad(-0.26, -0.05, 0.2, 2.9, 0.3, 0.2, 1);
  return net.geometry();
}
/** Long thorny canes, a red flame at the end of each. */
function ocotillo(canes: number, steps: number, sides: number): THREE.BufferGeometry {
  const net = new Net(), bark = rgb(0x6f6a4a), green = rgb(0x86944f), red = rgb(0xd1432a);
  for (let k = 0; k < canes; k++) {
    const r = (n: number) => random(k, n, 13), turn = k * 2.39996 + r(1), lean = 0.16 + 0.34 * r(2), long = 0.78 + 0.3 * r(3);
    let last: number[] | null = null;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, out = 0.03 + long * t * lean * (1 + 0.5 * t), wave = 0.03 * Math.sin(t * 7 + k), x = Math.cos(turn) * out - Math.sin(turn) * wave, z = Math.sin(turn) * out + Math.cos(turn) * wave, y = long * t * (1 - 0.12 * t * lean), half = 0.019 * (1 - 0.55 * t) * (t > 0.88 ? 1.9 : 1) * (s === steps ? 0.2 : 1), tone = t > 0.85 ? red : mixed(bark, green, t);
      const ring = Array.from({ length: sides }, (_, n) => { const a = (n / sides) * 6.283; return net.point(x + Math.cos(a) * half, y, z + Math.sin(a) * half, Math.cos(a), 0.35, Math.sin(a), ...tone, t * 0.5); });
      if (last) for (let n = 0; n < sides; n++) { const m = (n + 1) % sides; net.tri(last[n], ring[n], last[m]); net.tri(last[m], ring[n], ring[m]); }
      last = ring;
    }
  }
  return net.geometry();
}

// ---- Stones: a ball cut by planes, its edges worn, its beds showing

/** `flat`: height against width. `cuts`: how many faces. `shelf`: how deep its beds are worn. */
function boulder(seed: number, detail: number, { flat = 1, cuts = 9, shelf = 0.06, beds = 5, soft = 9, lumps = 0.07 }: { flat?: number; cuts?: number; shelf?: number; beds?: number; soft?: number; lumps?: number }): THREE.BufferGeometry {
  const ball = new THREE.IcosahedronGeometry(1, detail);
  ball.deleteAttribute('uv'); ball.deleteAttribute('normal');
  const shape = mergeVertices(ball, 1e-4), p = shape.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3(), planes: [THREE.Vector3, number][] = [];
  for (let k = 0; k < cuts; k++) { const y = 1 - 2 * (k + 0.5) / cuts, a = k * 2.39996 + 0.9 * random(k, 1, seed), out = Math.sqrt(1 - y * y); planes.push([new THREE.Vector3(Math.cos(a) * out, y * 0.8, Math.sin(a) * out).normalize(), 0.62 + 0.34 * random(k, 2, seed)]); }
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    // The closest of the planes along this direction, melted with the next ones: a worn edge.
    let sum = 0;
    for (const [n, far] of planes) { const c = v.dot(n); if (c > 0.05) sum += (c / far) ** soft; }
    let r = Math.min(1.25, sum ** (-1 / soft));
    const y = v.y * r * beds + 1.7 * random(seed, 1, 1), bed = y - Math.floor(y), hard = random(Math.floor(y), 5, seed);
    r *= 1 - shelf * (hard * 1.2 + 1.4 * Math.max(0, 1 - bed * 6) + 0.9 * Math.max(0, bed * 6 - 5)) * (1 - 0.7 * Math.abs(v.y));
    r *= 1 + lumps * (Math.sin(v.x * 5 + seed) * Math.sin(v.y * 4.3 + seed * 2) + Math.sin(v.z * 6.1 + seed * 1.3) * Math.sin(v.x * 3.7));
    p.setXYZ(i, v.x * r, v.y * r * flat, v.z * r);
  }
  shape.computeVertexNormals();
  return shape;
}
/** A piece of the bedrock that stands out: three or four thick beds, each set back, one of them broken off. */
function ledge(seed: number, detail: number, tall: boolean): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [], count = tall ? 4 : 3;
  let y = -0.3, wide = 1;
  for (let k = 0; k < count; k++) {
    const r = (n: number) => random(k, n, seed), h = tall ? 0.62 - 0.06 * k : 0.42 - 0.05 * k, part = boulder(seed * 7 + k, Math.max(1, detail - (k > 1 ? 2 : 0)), { flat: h / wide, cuts: 11, shelf: 0.09, beds: 4, soft: 13, lumps: 0.05 });
    part.scale(wide * (1 + 0.25 * r(1)), wide * 1.05, wide * (0.8 + 0.25 * r(2))).rotateY(r(3) * 3).translate((r(4) - 0.5) * 0.34, y + h * 0.55, (r(5) - 0.5) * 0.34);
    parts.push(part);
    y += h * (tall ? 1.05 : 0.92);
    wide *= tall ? 0.8 + 0.1 * r(6) : 0.7 + 0.2 * r(6);
  }
  if (!tall) parts.push(boulder(seed + 90, Math.max(1, detail - 3), { flat: 0.6 }).scale(0.34, 0.34, 0.34).translate(1.15, 0.02, 0.5), boulder(seed + 91, Math.max(1, detail - 3), { flat: 0.8 }).scale(0.22, 0.22, 0.22).translate(-0.7, 0, 1.05));
  else parts.push(boulder(seed + 92, Math.max(1, detail - 3), { flat: 0.7 }).scale(0.42, 0.42, 0.42).translate(0.95, 0, -0.6));
  return mergeGeometries(parts)!;
}

// ---- What people left

type Solid = [geometry: THREE.BufferGeometry, hex: number, wear?: number];
/** Coloured solids in one geometry. Rust and dust climb from the foot. */
function pile(...solids: Solid[]): THREE.BufferGeometry {
  const all = solids.map(([geometry, hex, wear = 0.35], n) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry, p = g.attributes.position, c = new Float32Array(p.count * 4), base = rgb(hex), rust = rgb(0x7a4028), dust = rgb(0xb98358);
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    for (let i = 0; i < p.count; i++) { const spot = random(Math.floor(p.getX(i) * 3.1), Math.floor(p.getZ(i) * 2.3 + p.getY(i) * 1.7), n), up = (p.getY(i) - min.y) / (max.y - min.y || 1), tone = mixed(mixed(base, rust, wear * (spot > 0.72 ? 0.8 : 0.12)), dust, wear * 0.7 * (1 - up) ** 3); c.set([...tone, 0], i * 4); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 4));
    g.deleteAttribute('uv');
    return g;
  });
  return mergeGeometries(all)!;
}
const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => new THREE.BoxGeometry(w, h, d).rotateZ(rz).rotateX(rx).rotateY(ry).translate(x, y, z);
const tube = (r0: number, r1: number, h: number, sides: number, x = 0, y = 0, z = 0) => new THREE.CylinderGeometry(r1, r0, h, sides).translate(x, y + h / 2, z);
/** Lying along z, from 0 to `long`. */
const lying = (r: number, long: number, sides: number, x = 0, y = 0, z = 0, rows = 1) => new THREE.CylinderGeometry(r, r, long, sides, rows, true).rotateX(Math.PI / 2).translate(x, y, z + long / 2);
const BLUE = 0x4d7488, WOOD = 0x8a6748, RUST = 0x93502f, CONCRETE = 0xb7a48b;

function pipe(sides: number): THREE.BufferGeometry {
  const list: Solid[] = [[lying(0.72, 11, sides, 0, 0, 0, 6), BLUE, 0.5]];
  if (sides > 8) for (const z of [0.12, 5.5]) { list.push([lying(0.98, 0.2, sides, 0, 0, z - 0.1), 0x3f5f70, 0.7], [new THREE.RingGeometry(0.7, 0.98, sides).translate(0, 0, z + 0.1), 0x3f5f70, 0.7], [new THREE.RingGeometry(0.7, 0.98, sides).rotateY(Math.PI).translate(0, 0, z - 0.1), 0x3f5f70, 0.7]); for (let k = 0; k < 10; k++) list.push([box(0.09, 0.09, 0.34, Math.cos(k * 0.628) * 0.88, Math.sin(k * 0.628) * 0.88, z), 0x2b3f52, 0.6]); }
  return pile(...list);
}
function wreck(): THREE.BufferGeometry {
  const wheel = (x: number, z: number, lean: number) => new THREE.TorusGeometry(0.3, 0.12, 6, 12).rotateY(Math.PI / 2 + lean).translate(x, 0.34, z), arch = (x: number, z: number) => new THREE.CylinderGeometry(0.52, 0.56, 0.42, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).translate(x, 0.42, z);
  return pile([box(1.36, 0.5, 2, 0, 0.82, 1.25, -0.04), 0x7a9c96, 0.9], [box(1.62, 0.55, 1.7, 0, 0.72, -0.35), 0x7a9c96, 0.8], [box(1.34, 0.6, 1.2, 0, 1.28, -0.45), 0x86a49b, 0.8], [box(1.2, 0.42, 1.24, 0, 1.3, -0.45), 0x2a2422, 0], [box(1.4, 0.4, 1.24, 0, 1.3, -0.45).scale(1, 0.96, 0.7), 0x2a2422, 0], [box(1.5, 0.42, 1.3, 0, 0.72, -1.8), 0x7a9c96, 0.95], [arch(0.74, 1.45), 0x6f8f8a, 0.9], [arch(-0.74, 1.45), 0x6f8f8a, 0.9], [arch(0.74, -1.55), 0x6f8f8a, 0.9], [arch(-0.74, -1.55), 0x6f8f8a, 0.9], [box(1.7, 0.14, 0.16, 0, 0.5, 2.36, 0, 0.05), 0xa9a196, 0.9], [box(1.0, 0.36, 0.1, 0, 0.8, 2.27), 0x3a2c26, 0.5], [new THREE.SphereGeometry(0.15, 8, 6).translate(0.62, 0.9, 2.2), 0xcfc3a4, 0.2], [new THREE.SphereGeometry(0.15, 8, 6).translate(-0.62, 0.9, 2.2), 0x4a3a30, 0.2], [wheel(0.78, 1.45, 0.3), 0x2b2523, 0.2], [wheel(-0.78, 1.45, 0.3), 0x2b2523, 0.2], [wheel(-0.78, -1.55, 0), 0x2b2523, 0.2]);
}
function trailer(): THREE.BufferGeometry {
  // A round caravan, cream and tin.
  const body = new THREE.Shape(); body.moveTo(-2.3, 0.55); body.lineTo(2.3, 0.55); body.quadraticCurveTo(2.75, 1.4, 2.2, 2.2); body.quadraticCurveTo(1.7, 2.62, 0, 2.62); body.quadraticCurveTo(-1.7, 2.62, -2.2, 2.2); body.quadraticCurveTo(-2.75, 1.4, -2.3, 0.55);
  const hull = new THREE.ExtrudeGeometry(body, { depth: 1.9, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -0.95).rotateY(Math.PI / 2);
  return pile([hull, 0xe4d6bd, 0.3], [box(2.2, 0.42, 4.6, 0, 1.0, 0), 0xa9563a, 0.4], [box(2.24, 0.62, 1.2, 0, 1.75, -1.1), 0x36434a, 0.1], [box(2.24, 0.62, 0.8, 0, 1.75, 1.2), 0x36434a, 0.1], [box(2.22, 1.5, 0.75, 0, 1.45, 0.2), 0xb98f66, 0.3], [new THREE.TorusGeometry(0.32, 0.13, 6, 12).rotateY(Math.PI / 2).translate(1.05, 0.38, -0.3), 0x2b2523], [new THREE.TorusGeometry(0.32, 0.13, 6, 12).rotateY(Math.PI / 2).translate(-1.05, 0.38, -0.3), 0x2b2523], [box(0.12, 0.12, 1.3, 0, 0.6, 3), RUST], [box(0.2, 0.62, 0.2, 0, 0.3, 3.5), WOOD]);
}
function tank(sides: number): THREE.BufferGeometry {
  const list: Solid[] = [[tube(2.6, 2.6, 4.2, sides, 0, 0.35), 0xa9452e, 0.5], [tube(2.63, 2.63, 1.1, sides, 0, 2), 0xe6d3b2, 0.35], [new THREE.CylinderGeometry(0.35, 2.75, 0.9, sides).translate(0, 5, 0), 0x8f3b29, 0.6], [tube(3, 2.9, 0.4, sides, 0, 0), CONCRETE, 0.2]];
  if (sides > 10) list.push([tube(0.36, 0.3, 0.35, 10, 0, 5.4), 0x7a3324], [tube(0.16, 0.16, 3.7, 8, 2.85, 0.1), BLUE, 0.5], [box(0.9, 0.3, 0.3, 2.5, 3.8), BLUE, 0.5], ...[0.6, 1.9, 3.2, 4.45].map((y): Solid => [tube(2.67, 2.67, 0.09, sides, 0, y), 0x6b3022, 0.4]), ...Array.from({ length: 11 }, (_, k): Solid => [box(0.5, 0.05, 0.05, 0, 0.6 + k * 0.38, 2.75), 0x5b3a2a]), [box(0.05, 4.4, 0.05, 0.25, 2.5, 2.75), 0x5b3a2a], [box(0.05, 4.4, 0.05, -0.25, 2.5, 2.75), 0x5b3a2a]);
  return pile(...list);
}
function mill(fine: boolean): THREE.BufferGeometry {
  const list: Solid[] = [], tall = 10, leg = (x: number, z: number): Solid => { const g = new THREE.BoxGeometry(0.16, tall + 0.2, 0.16).translate(0, tall / 2, 0), a = Math.atan(1.25 / tall); return [g.rotateZ(x * a).rotateX(-z * a).translate(x * 1.5, 0, z * 1.5), WOOD, 0.3]; };
  for (const x of [-1, 1]) for (const z of [-1, 1]) list.push(leg(x, z));
  for (let k = 1; k < 5; k++) { const y = k * 2.1, w = 1.5 - (1.25 * y) / tall; for (const s of [-1, 1]) list.push([box(2 * w, 0.1, 0.1, 0, y, s * w), WOOD, 0.3], [box(0.1, 0.1, 2 * w, s * w, y, 0), WOOD, 0.3]); if (fine) for (const s of [-1, 1]) list.push([box(0.06, 2.7 - k * 0.1, 0.06, 0, y - 1, s * (w + 0.12), 0, 0, 0.75 - k * 0.08), WOOD, 0.3]); }
  list.push([lying(0.2, 1.4, 8, 0, tall + 0.1, -0.5), RUST, 0.8], [box(0.05, 0.9, 1.5, 0, tall + 0.2, -1.7), 0xa9452e, 0.7], [box(0.07, 0.07, 1.2, 0, tall + 0.1, -0.9), RUST]);
  const blades = 16;
  for (let k = 0; k < blades; k++) { const a = (k / blades) * Math.PI * 2; if (k === 5 || k === 11) continue; list.push([new THREE.BoxGeometry(0.42, 1.15, 0.03).rotateY(0.5).translate(0, 1.25, 0).rotateZ(a).translate(0, tall + 0.1, 1), k % 5 === 2 ? RUST : 0x8d7a68, 0.7]); }
  list.push([new THREE.TorusGeometry(0.72, 0.03, 4, 16).translate(0, tall + 0.1, 1), RUST], [new THREE.TorusGeometry(1.6, 0.03, 4, 20).translate(0, tall + 0.1, 1), RUST]);
  return pile(...list);
}
/** Two wires between two poles, seen from both sides. `thick`: m, more from afar, where a true one is thinner than a point of the screen. */
function wire(steps: number, thick: number): THREE.BufferGeometry {
  const net = new Net(), ink = rgb(0x2c2320);
  for (const [x, sag] of [[-0.95, 1.15], [0.95, 1.45]]) for (const face of [1, -1]) { let last: number[] | null = null; for (let s = 0; s <= steps; s++) { const t = s / steps, y = 8.15 - 4 * sag * t * (1 - t), row = [net.point(x - thick / 2, y - thick / 2, 0.12 + t * 46, face, 0.6, 0, ...ink), net.point(x + thick / 2, y + thick / 2, 0.12 + t * 46, face, 0.6, 0, ...ink)]; if (last) { if (face > 0) { net.tri(last[0], last[1], row[0]); net.tri(last[1], row[1], row[0]); } else { net.tri(last[0], row[0], last[1]); net.tri(last[1], row[0], row[1]); } } last = row; } }
  return net.geometry();
}
function rails(fine: boolean): THREE.BufferGeometry {
  const list: Solid[] = [];
  if (fine) for (let k = 0; k < 12; k++) list.push([box(2.5, 0.16, 0.26, 0, 0.04, (k + 0.5) * (8 / 12), 0, 0.05 * (random(k, 1, 3) - 0.5)), 0x5a4234, 0.3]);
  for (const x of [-0.72, 0.72]) list.push([box(0.075, 0.17, 8, x, 0.2, 4), 0x8a5a42, 0.4]);
  return pile(...list);
}

/** The dark at the foot of a thing, then what it throws on the ground: see `shadeMaterial` in herds.ts. x across, y along, z: which of the two. */
function shade(): THREE.BufferGeometry {
  const p: number[] = [], index: number[] = [], steps = 6;
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.push(x, y, 0);
  index.push(0, 2, 1, 1, 2, 3);
  for (let k = 0; k <= steps; k++) { p.push(-1, k / steps, 1, 1, k / steps, 1); if (k) { const v = 4 + k * 2; index.push(v - 2, v, v - 1, v - 1, v, v + 1); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(index);
  return g;
}

/** All the signs, painted on one sheet each: few of them, and their words must be read from the wheel. */
function sign(n: number): { geometry: THREE.BufferGeometry; map: THREE.Texture } {
  const { style, lines } = SIGNS[n], bill = style === 'bill', w = bill ? 9 : style === 'way' ? 3.4 : 2.6, h = bill ? 4 : style === 'way' ? 0.62 * lines.length + 0.3 : lines.length > 1 ? 1.25 : 0.85, low = bill ? 2.6 : 1.5, canvas = document.createElement('canvas'), K = bill ? 110 : 190;
  canvas.width = w * K; canvas.height = h * K;
  const g = canvas.getContext('2d')!, W = canvas.width, H = canvas.height, paper = bill ? '#ead9b4' : style === 'way' ? '#2f6f68' : '#e8d8b6', ink = bill ? '#9c3a26' : style === 'way' ? '#f4e6c4' : '#3a2a22';
  g.fillStyle = paper; g.fillRect(0, 0, W, H);
  g.lineWidth = H * 0.035; g.strokeStyle = ink; g.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H * 0.9 );
  g.fillStyle = ink; g.textBaseline = 'middle';
  const font = "'Barlow Condensed', 'Arial Narrow', sans-serif", fit = (text: string, size: number, wide: number) => { g.font = `700 ${size}px ${font}`; const l = g.measureText(text).width; if (l > wide) g.font = `700 ${(size * wide) / l}px ${font}`; };
  if (style === 'way') lines.forEach((line, k) => { const y = ((k + 0.5) / lines.length) * H * 0.86 + H * 0.07, [name, far] = line.split('  '); g.textAlign = 'left'; fit(name, (H / lines.length) * 0.62, W * (far ? 0.74 : 0.9)); g.fillText(name, W * 0.05, y); if (far) { g.textAlign = 'right'; g.fillText(far, W * 0.95, y); } });
  else { g.textAlign = 'center'; const [a, b] = lines; if (bill) { g.save(); g.fillStyle = '#4fa79a'; for (const [x, y, r] of [[0.13, 0.42, 0.2], [0.075, 0.6, 0.13], [0.19, 0.62, 0.12]]) { g.beginPath(); g.ellipse(W * x, H * y, H * r, H * r * 0.4, 0, 0, 7); g.fill(); } g.fillStyle = '#c9b48c'; g.fillRect(W * 0.123, H * 0.45, W * 0.014, H * 0.42); g.restore(); } const x = bill ? W * 0.6 : W / 2; fit(a, H * (b ? 0.42 : 0.6), W * (bill ? 0.68 : 0.86)); g.fillText(a, x, H * (b ? 0.38 : 0.52)); if (b) { g.fillStyle = bill ? '#3a2a22' : ink; fit(b, H * 0.24, W * (bill ? 0.62 : 0.8)); g.fillText(b, x, H * 0.74); } }
  // Rust, peeled paint, dust thrown by the wheels.
  for (let k = 0; k < 90; k++) { const x = random(k, 1, n + 50) * W, y = random(k, 2, n + 50) * H, r = (0.004 + 0.03 * random(k, 3, n + 50) ** 3) * W; g.fillStyle = `rgba(${k % 3 ? '122,64,40' : '205,170,125'},${0.12 + 0.4 * random(k, 4, n)})`; g.beginPath(); g.ellipse(x, y, r, r * (0.4 + random(k, 5, n)), random(k, 6, n) * 3, 0, 7); g.fill(); }
  const shade = g.createLinearGradient(0, H * 0.5, 0, H); shade.addColorStop(0, 'rgba(190,135,85,0)'); shade.addColorStop(1, 'rgba(190,135,85,0.4)'); g.fillStyle = shade; g.fillRect(0, 0, W, H);
  g.fillStyle = '#8a6748'; g.fillRect(0, 0, 3, 3);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const board = new THREE.PlaneGeometry(w, h).translate(0, low + h / 2, 0.08), wood = [box(w + 0.12, h + 0.12, 0.1, 0, low + h / 2, 0), ...(bill ? [-0.36, 0, 0.36] : style === 'way' || w > 2.5 ? [-0.36, 0.36] : [0]).map((x) => box(bill ? 0.3 : 0.13, low + h, bill ? 0.3 : 0.13, x * w, (low + h) / 2, -0.12)), ...(bill ? [-0.36, 0.36].map((x) => box(0.2, 5.2, 0.2, x * w, 2.2, -1.5, 0.55)) : [])].map((one) => { const uv = one.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 1.5 / W, 1 - 1.5 / H); return one; });
  return { geometry: mergeGeometries([board, ...wood])!, map };
}

export function models(): Map<string, Model> {
  const out = new Map<string, Model>(), old = new Map(cactusModels().map((o) => [o.name, (o as THREE.Mesh).geometry]));
  const plant = (name: string) => { const g = old.get(name)!, c = g.attributes.color, four = new Float32Array(c.count * 4); for (let i = 0; i < c.count; i++) four.set([c.getX(i), c.getY(i), c.getZ(i), 0], i * 4); g.setAttribute('color', new THREE.BufferAttribute(four, 4)); g.deleteAttribute('uv'); return g; };
  for (const name of ['saguaro_a', 'saguaro_c', 'saguaro_d', 'joshua_b']) out.set(name, { stuff: 'plant', shade: 90, solid: { x: 0.13, y: 1, z: 0.13, at: [0, 1, 0] }, levels: [{ geometry: plant(`${name}_near`), reach: 95 }, { geometry: plant(`${name}_far`), reach: 330 }, { geometry: plant(`${name}_distant`), reach: 1700 }] });
  out.set('ocotillo', { stuff: 'plant', shade: 70, levels: [{ geometry: ocotillo(13, 7, 4), reach: 70 }, { geometry: ocotillo(8, 3, 3), reach: 600 }] });
  out.set('agave', { stuff: 'plant', shade: 45, levels: [{ geometry: agave(26, 4), reach: 45 }, { geometry: agave(14, 2), reach: 380 }] });
  out.set('prickly', { stuff: 'plant', shade: 50, levels: [{ geometry: prickly(12, true), reach: 45 }, { geometry: prickly(6, false), reach: 380 }] });
  const sage = [0x4b4630, 0x8f9565, 0xc5c08a] as const;
  out.set('sage', { stuff: 'plant', shade: 55, levels: [{ geometry: bush(1, 150, 0.3, 0.86, ...sage), reach: 48 }, { geometry: bush(1, 44, 0.52, 0.86, ...sage), reach: 150 }, { geometry: bush(1, 11, 0.95, 0.86, ...sage), reach: 420 }, { geometry: bush(1, 5, 1.35, 0.86, ...sage), reach: 1050 }] });
  out.set('tuft', { stuff: 'plant', near: true, shade: 0, levels: [{ geometry: tuft(26, 0.022, 0x7d5c34, 0xe3c47c), reach: 40 }, { geometry: tuft(9, 0.05, 0x7d5c34, 0xe3c47c), reach: 170 }] });
  out.set('sprig', { stuff: 'plant', near: true, shade: 0, levels: [{ geometry: bush(4, 48, 0.36, 0.95, ...sage), reach: 45 }, { geometry: bush(4, 14, 0.62, 0.95, ...sage), reach: 200 }] });
  out.set('pebble', { stuff: 'stone', near: true, shade: 0, levels: [{ geometry: boulder(5, 2, { flat: 0.72, cuts: 7 }), reach: 26 }, { geometry: boulder(5, 0, { flat: 0.72, cuts: 7 }), reach: 150 }] });
  const stone = (name: string, make: (detail: number) => THREE.BufferGeometry, details: number[], reach: number[], solid: Model['solid']) => out.set(name, { stuff: 'stone', shade: 110, solid, levels: details.map((d, k) => ({ geometry: make(d), reach: reach[k] })) });
  stone('block', (d) => boulder(11, d, { flat: 0.92, cuts: 10, shelf: 0.07, soft: 12 }), [7, 3, 1], [48, 170, 1300], { x: 0.72, y: 0.7, z: 0.72, at: [0, 0, 0] });
  stone('slab', (d) => boulder(23, d, { flat: 0.55, cuts: 9, shelf: 0.12, beds: 7, soft: 12 }), [7, 3, 1], [48, 170, 1300], { x: 0.75, y: 0.42, z: 0.75, at: [0, 0, 0] });
  stone('round', (d) => boulder(37, d, { flat: 0.8, cuts: 14, shelf: 0.03, soft: 6 }), [7, 3, 1], [48, 170, 1300], { x: 0.68, y: 0.62, z: 0.68, at: [0, 0, 0] });
  stone('ledge', (d) => ledge(3, d, false), [10, 5, 2, 1], [100, 300, 800, 2600], { x: 0.85, y: 0.55, z: 0.75, at: [0, 0.15, 0] });
  stone('tower', (d) => ledge(8, d, true), [10, 5, 2, 1], [100, 300, 800, 2600], { x: 0.75, y: 1.1, z: 0.7, at: [0, 0.6, 0] });
  const gear = (name: string, levels: Model['levels'], shade = 90, solid?: Model['solid']) => out.set(name, { stuff: 'gear', shade, solid, levels });
  gear('pipe', [{ geometry: pipe(16), reach: 110 }, { geometry: pipe(8), reach: 1500 }], 110, { x: 0.72, y: 0.72, z: 5.5, at: [0, 0, 5.5] });
  for (const [name, model] of relics()) out.set(name, model);
  gear('bracket', [{ geometry: pile([box(0.3, 0.3, 3.4, 0, -0.9, 0, 0, Math.PI / 2), RUST, 0.6], [new THREE.TorusGeometry(0.82, 0.09, 5, 14), RUST, 0.6]), reach: 420 }]);
  gear('valve', [{ geometry: pile([tube(0.3, 0.24, 1.1, 8, 0, 0.6), BLUE, 0.6], [new THREE.TorusGeometry(0.42, 0.06, 6, 14).rotateX(Math.PI / 2).translate(0, 1.72, 0), 0xc99a35, 0.3], [box(0.84, 0.05, 0.07, 0, 1.72), 0xc99a35, 0.3], [box(0.07, 0.05, 0.84, 0, 1.72), 0xc99a35, 0.3]), reach: 260 }]);
  gear('pole', [{ geometry: pile([tube(0.16, 0.11, 9.2, 8), 0x6d4f38, 0.25], [box(2.5, 0.16, 0.14, 0, 8.3, 0.12), 0x6d4f38, 0.2], [box(1.7, 0.13, 0.12, 0, 7.5, 0.12), 0x6d4f38, 0.2], ...[-0.95, 0.95, -0.55, 0.55].map((x, k): Solid => [tube(0.05, 0.07, 0.2, 6, x, k < 2 ? 8.38 : 7.56, 0.12), 0x77aba0, 0])), reach: 160 }, { geometry: pile([tube(0.16, 0.11, 9.2, 4), 0x6d4f38, 0.25], [box(2.5, 0.16, 0.14, 0, 8.3, 0.12), 0x6d4f38, 0.2]), reach: 1300 }], 110, { x: 0.15, y: 4, z: 0.15, at: [0, 4, 0] });
  gear('wire', [{ geometry: wire(9, 0.055), reach: 95 }, { geometry: wire(5, 0.12), reach: 430 }], 0);
  gear('fence', [{ geometry: pile([tube(0.09, 0.08, 1.35, 6, 0, -0.25), WOOD, 0.3], [box(0.06, 0.13, 3.5, 0.05, 0.86, 1.7), WOOD, 0.25], [box(0.06, 0.13, 3.5, 0.05, 0.45, 1.7, 0.02), WOOD, 0.25]), reach: 420 }], 70);
  gear('guard', [{ geometry: pile([box(0.2, 1.1, 0.2, 0, 0.1), 0xdccdb0, 0.3], [box(0.12, 0.3, 4.05, -0.02, 0.62, 2), 0xb9b0a2, 0.8], [box(0.16, 0.07, 4.05, -0.02, 0.62, 2), 0x8d7a68, 0.8]), reach: 700 }], 60, { x: 0.1, y: 0.5, z: 2, at: [0, 0.4, 2] });
  gear('post', [{ geometry: pile([tube(0.075, 0.07, 0.78, 6), 0xece0c8, 0.2], [tube(0.08, 0.075, 0.22, 6, 0, 0.78), 0xb5402c, 0.1]), reach: 420 }], 40);
  gear('rails', [{ geometry: rails(true), reach: 170 }, { geometry: rails(false), reach: 700 }], 40);
  gear('wreck', [{ geometry: wreck(), reach: 700 }], 90, { x: 0.8, y: 0.7, z: 2.3, at: [0, 0.7, 0] });
  gear('trailer', [{ geometry: trailer(), reach: 900 }], 90, { x: 1.05, y: 1.3, z: 2.4, at: [0, 1.4, 0] });
  gear('tank', [{ geometry: tank(26), reach: 170 }, { geometry: tank(10), reach: 1800 }], 120, { x: 2.3, y: 2.5, z: 2.3, at: [0, 2.5, 0] });
  gear('mill', [{ geometry: mill(true), reach: 170 }, { geometry: mill(false), reach: 1600 }], 120, { x: 1.2, y: 4, z: 1.2, at: [0, 4, 0] });
  gear('drum', [{ geometry: pile([tube(0.3, 0.3, 0.88, 14), 0xa9452e, 0.7], [tube(0.32, 0.32, 0.05, 14, 0, 0.29), 0x7a3324], [tube(0.32, 0.32, 0.05, 14, 0, 0.58), 0x7a3324]), reach: 260 }]);
  gear('tires', [{ geometry: pile(...[0, 1, 2].map((k): Solid => [new THREE.TorusGeometry(0.36, 0.14, 7, 14).rotateX(Math.PI / 2).translate(0.05 * k, 0.15 + 0.27 * k, 0.04 * (k % 2)), 0x2b2523, 0.25]), [new THREE.TorusGeometry(0.36, 0.14, 7, 14).rotateX(1.1).translate(0.75, 0.36, 0.1), 0x2b2523, 0.25]), reach: 260 }]);
  gear('crate', [{ geometry: pile([box(0.9, 0.9, 0.9, 0, 0.45), 0x9a7350, 0.3], [box(0.7, 0.6, 0.7, 1, 0.3, 0.2, 0, 0.4), 0x9a7350, 0.3], [box(0.96, 0.1, 0.96, 0, 0.1), 0x6d4f38], [box(0.96, 0.1, 0.96, 0, 0.8), 0x6d4f38]), reach: 260 }]);
  out.set('shade', { stuff: 'shade', shade: 0, levels: [{ geometry: shade(), reach: 430 }] });
  SIGNS.forEach(({ style }, n) => { const { geometry, map } = sign(n); out.set(`sign_${n}`, { stuff: 'sign', map, shade: 110, levels: [{ geometry, reach: style === 'bill' ? 1400 : 600 }] }); });
  return out;
}
