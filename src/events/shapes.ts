import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { valueNoise3 } from '../noise';
import { linkSky } from '../sky';

/**
 * Small things drawn by code: what flies, rolls or falls. Forward is +Z, in metres.
 * `hinge` tells how a vertex moves: x = kind of joint, y = weight along it, z = side.
 */
type Triple = [number, number, number];

const scratch = new THREE.Color();
function paint(geometry: THREE.BufferGeometry, color: number, hinge: (p: THREE.Vector3) => Triple = () => [0, 0, 0]): THREE.BufferGeometry {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  const n = g.attributes.position.count, colors = new Float32Array(n * 3), joints = new Float32Array(n * 3), p = new THREE.Vector3();
  scratch.set(color);
  for (let i = 0; i < n; i++) {
    scratch.toArray(colors, i * 3);
    joints.set(hinge(p.fromBufferAttribute(g.attributes.position, i)), i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.setAttribute('hinge', new THREE.BufferAttribute(joints, 3));
  return g;
}
const merge = (...parts: THREE.BufferGeometry[]) => mergeGeometries(parts)!;

/** Flat pieces from outlines, given as lists of points. */
function facets(triangles: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(triangles), 3));
  return g;
}

/** A body along +Z from rings [z, y, half width, half height]. */
function hull(rings: [number, number, number, number][], sides = 8): THREE.BufferGeometry {
  const out: number[] = [];
  const at = ([z, y, w, h]: [number, number, number, number], k: number) => {
    const a = (k / sides) * Math.PI * 2;
    return [Math.cos(a) * w, y + Math.sin(a) * h, z];
  };
  for (let r = 1; r < rings.length; r++) for (let k = 0; k < sides; k++) {
    const [a, b, c, d] = [at(rings[r - 1], k), at(rings[r - 1], k + 1), at(rings[r], k), at(rings[r], k + 1)];
    out.push(...a, ...b, ...c, ...b, ...d, ...c);
  }
  return facets(out);
}

/** Wings in one sheet, bent at the shoulder and at the wrist by the shader. Points: [x, z front, z back]. */
function wings(sections: Triple[], y: number, color: number, tip = color): THREE.BufferGeometry {
  const span = sections[sections.length - 1][0], parts: THREE.BufferGeometry[] = [];
  for (const side of [1, -1]) for (let k = 1; k < sections.length; k++) {
    const [x0, f0, b0] = sections[k - 1], [x1, f1, b1] = sections[k];
    parts.push(paint(facets([
      side * x0, y, f0, side * x1, y, f1, side * x0, y, b0,
      side * x1, y, f1, side * x1, y, b1, side * x0, y, b0,
    ]), k === sections.length - 1 ? tip : color, (p) => [1, Math.abs(p.x) / span, side]));
  }
  return merge(...parts);
}

function vulture(): THREE.BufferGeometry {
  const body = paint(hull([[-0.42, 0.02, 0.02, 0.01], [-0.28, 0.02, 0.1, 0.03], [-0.12, 0, 0.13, 0.11], [0.1, 0, 0.14, 0.13], [0.26, 0.02, 0.07, 0.07], [0.3, 0.03, 0.045, 0.045]]), 0x1d1714);
  const head = paint(hull([[0.29, 0.03, 0.045, 0.045], [0.38, 0.05, 0.045, 0.05], [0.44, 0.04, 0.02, 0.025], [0.5, 0.01, 0.005, 0.01]]), 0x8e4a3c);
  return merge(body, head, wings([[0.08, 0.16, -0.2], [0.42, 0.24, -0.24], [0.8, 0.2, -0.22], [1.15, 0.02, -0.16]], 0.05, 0x231b17, 0x3b322c));
}
function crow(): THREE.BufferGeometry {
  const body = paint(hull([[-0.26, 0.01, 0.045, 0.005], [-0.16, 0.01, 0.035, 0.015], [-0.08, 0, 0.055, 0.05], [0.05, 0, 0.06, 0.06], [0.13, 0.03, 0.035, 0.04], [0.19, 0.045, 0.034, 0.036], [0.22, 0.04, 0.012, 0.014], [0.27, 0.03, 0.002, 0.003]]), 0x0d0d10);
  return merge(body, wings([[0.03, 0.08, -0.09], [0.2, 0.12, -0.11], [0.36, 0.08, -0.12], [0.46, -0.02, -0.1]], 0.03, 0x111116, 0x17171c));
}
function bat(): THREE.BufferGeometry {
  const body = paint(hull([[-0.06, 0, 0.005, 0.005], [0, 0, 0.022, 0.02], [0.05, 0.005, 0.018, 0.018], [0.08, 0.02, 0.006, 0.02]], 6), 0x1a1210);
  return merge(body, wings([[0.015, 0.04, -0.06], [0.1, 0.07, -0.03], [0.17, 0.05, -0.07], [0.24, 0, -0.03]], 0.01, 0x201615));
}
function flamingo(): THREE.BufferGeometry {
  const pink = 0xe28a86, body = paint(hull([[-0.42, 0, 0.02, 0.01], [-0.22, 0, 0.1, 0.09], [0.05, 0, 0.13, 0.12], [0.24, 0.02, 0.05, 0.05]]), pink);
  const neck = paint(hull([[0.24, 0.02, 0.04, 0.04], [0.55, 0.03, 0.025, 0.025], [0.9, 0.02, 0.022, 0.022], [0.98, 0.02, 0.04, 0.04], [1.05, 0, 0.02, 0.025], [1.1, -0.05, 0.005, 0.01]], 6), pink);
  const legs = paint(hull([[-1.15, -0.02, 0.012, 0.012], [-0.4, -0.02, 0.018, 0.012]], 4), 0xc45a5a);
  return merge(body, neck, legs, wings([[0.08, 0.16, -0.16], [0.4, 0.2, -0.18], [0.66, 0.12, -0.17], [0.84, -0.04, -0.12]], 0.06, 0xd96a68, 0x201416));
}

/** The same bird with its feet in the water. */
function wader(): THREE.BufferGeometry {
  const pink = 0xe28a86, body = paint(hull([[-0.3, 1.0, 0.02, 0.02], [-0.18, 1.05, 0.12, 0.11], [0.05, 1.1, 0.14, 0.13], [0.2, 1.14, 0.05, 0.06]]), pink);
  const neck = paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.18, 1.14], [0.34, 1.2], [0.3, 1.42], [0.22, 1.58], [0.32, 1.72], [0.42, 1.66]].map(([z, y]) => new THREE.Vector3(0, y, z))), 12, 0.026, 5), pink);
  const beak = paint(hull([[0.4, 1.67, 0.03, 0.035], [0.5, 1.6, 0.012, 0.02], [0.54, 1.55, 0.003, 0.005]], 5), 0x1c1614);
  const legs = merge(...[1, -1].map((side) => paint(new THREE.CylinderGeometry(0.012, 0.014, 1, 4).translate(side * 0.05, 0.5, 0), 0xc45a5a)));
  return merge(body, neck, beak, legs);
}

/** Original silhouette, only ever seen for a few seconds. */
function fighter(): THREE.BufferGeometry {
  const grey = 0x59605f, dark = 0x2c3032;
  const body = paint(hull([[9.6, 0, 0.03, 0.03], [8, 0.05, 0.42, 0.4], [6, 0.2, 0.72, 0.75], [3.2, 0.1, 1.15, 0.85], [-2, 0, 1.45, 0.78], [-6.4, 0, 1.3, 0.62], [-7.8, 0, 1.05, 0.5]], 10), grey);
  const canopy = paint(hull([[6.9, 0.55, 0.05, 0.05], [5.6, 0.85, 0.42, 0.42], [4, 0.8, 0.45, 0.45], [2.4, 0.6, 0.1, 0.1]], 8), 0x14181b);
  const flat = (points: number[][], y: number, color: number) => merge(...[1, -1].map((side) => {
    const out: number[] = [];
    for (let k = 1; k < points.length - 1; k++) for (const p of [points[0], points[k], points[k + 1]]) out.push(side * p[0], y + (p[2] ?? 0), p[1]);
    return paint(facets(out), color);
  }));
  const wing = flat([[1, 4.6], [5.6, -1.9], [5.7, -3.4], [1.2, -3.9]], 0, grey);
  const tail = flat([[1.1, -5.2], [3.6, -7.2], [3.7, -8.4], [1.1, -7.9]], 0, grey);
  const fins = merge(...[1, -1].map((side) => paint(facets([side * 1, 0.4, -4, side * 1.9, 3.1, -7.1, side * 1, 0.4, -7.4, side * 1.9, 3.1, -7.1, side * 1.9, 3.1, -8, side * 1, 0.4, -7.4]), grey)));
  const nozzles = merge(...[1, -1].map((side) => paint(new THREE.CylinderGeometry(0.48, 0.55, 1.1, 10).rotateX(Math.PI / 2).translate(side * 0.6, 0, -8.1), dark)));
  return merge(body, canopy, wing, tail, fins, nozzles);
}

const jitter = (seed: number) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

/** Twigs bent around a ball: nothing in the middle, light comes through. */
function tumbleweed(): THREE.BufferGeometry {
  const roll = jitter(77), parts: THREE.BufferGeometry[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), side = new THREE.Vector3();
  for (let n = 0; n < 46; n++) {
    a.set(roll() - 0.5, roll() - 0.5, roll() - 0.5).normalize();
    b.set(roll() - 0.5, roll() - 0.5, roll() - 0.5).normalize();
    const out: number[] = [], start = 0.32 + 0.16 * roll(), arc = 1.1 + 1.4 * roll();
    side.crossVectors(a, b).normalize();
    const at = (t: number, w: number) => {
      const p = a.clone().applyAxisAngle(side, t * arc).multiplyScalar((start + 0.16 * t) * (1 + 0.06 * Math.sin(t * 9 + n)));
      return p.addScaledVector(side, w).toArray();
    };
    for (let k = 0; k < 4; k++) {
      const w = 0.011 * (1 - k / 5);
      out.push(...at(k / 4, -w), ...at(k / 4, w), ...at((k + 1) / 4, 0), ...at((k + 1) / 4, 0), ...at((k + 1) / 4, w * 0.8), ...at(k / 4, w));
    }
    parts.push(paint(facets(out), n % 3 ? 0x7d5f38 : 0x9a7a4a));
  }
  return merge(...parts);
}

/** A sheet that waves: the shader bends it. */
function sheet(width: number, length: number, color: number, steps = 4, ink = 0): THREE.BufferGeometry {
  const g = paint(new THREE.PlaneGeometry(width, length, steps, steps).rotateX(-Math.PI / 2), color, (p) => [2, p.z / length + 0.5, p.x / width]);
  if (ink) {
    const { position, color: c } = g.attributes, print = new THREE.Color(ink);
    for (let i = 0; i < position.count; i += 3) {
      const x = (position.getX(i) + position.getX(i + 1) + position.getX(i + 2)) / 3, z = (position.getZ(i) + position.getZ(i + 1) + position.getZ(i + 2)) / 3;
      if (Math.abs(x) < width * 0.42 && Math.sin(z * 90) > -0.2) for (let k = 0; k < 3; k++) c.setXYZ(i + k, print.r, print.g, print.b);
    }
  }
  return g;
}
function bag(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(0.2, 9, 6), { position } = g.attributes, roll = jitter(5);
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i), pinch = y > 0.1 ? 0.45 : 1;
    position.setXYZ(i, position.getX(i) * pinch, y * (y > 0.1 ? 1.7 : 1), position.getZ(i) * pinch * (0.8 + 0.4 * roll()));
  }
  return paint(g, 0xd7d5cc, (p) => [2, p.y * 2 + 0.5, p.x * 2]);
}

/** A surface over a grid, height `y(u, v)`, 1 m wide and long. */
function surface(nu: number, nv: number, at: (u: number, v: number) => Triple, tone: (u: number, v: number) => number = () => 1): THREE.BufferGeometry {
  const out: number[] = [], tones: number[] = [];
  for (let i = 0; i < nu; i++) for (let k = 0; k < nv; k++) for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) {
    const u = (i + a) / nu, v = (k + b) / nv;
    out.push(...at(u, v)); tones.push(tone(u, v));
  }
  const painted = paint(facets(out), 0xffffff), { color, normal } = painted.attributes;
  // The light goes round smoothly: normals from the surface itself, not from its facets.
  const e = 0.01, p = new THREE.Vector3(), q = new THREE.Vector3(), o = new THREE.Vector3();
  for (let n = 0, i = 0; i < nu; i++) for (let k = 0; k < nv; k++) for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) {
    const u = (i + a) / nu, v = (k + b) / nv;
    o.set(...at(u - e, v - e)); p.set(...at(u + e, v - e)).sub(o); q.set(...at(u - e, v + e)).sub(o); q.cross(p).normalize();
    if (q.y < 0) q.negate();
    normal.setXYZ(n, q.x, q.y, q.z); color.setXYZ(n, tones[n], tones[n], tones[n]); n++;
  }
  return painted;
}
/** A crescent dune, its two horns downwind along +Z. 1 m high, 2 m wide, about 2 m long. */
function dune(): THREE.BufferGeometry {
  const ease = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
  return surface(26, 26, (u, v) => {
    const x = u * 2 - 1, body = Math.max(0, 1 - Math.abs(x) ** 2.1), z = v * 2 - 1, crest = -0.05 + 0.75 * x * x, back = 0.92 * body ** 0.7 + 0.02, front = 0.34 * body ** 0.6 + 0.02;
    const y = z < crest ? body * ease((z - crest + back) / back) ** 1.15 : body * (1 - ease((z - crest) / front));
    return [x, y > 0.015 ? y : -0.25, z];
  });
}
/** Running water, 1 m wide and long, rounded at both ends, streaked along X. */
export const waterHalf = (u: number): number => 0.5 * Math.min(1, 2 * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)));
const water = (): THREE.BufferGeometry => surface(56, 96, (u, v) => [u - 0.5, 0.004 * Math.sin(u * 61 + 4 * Math.sin(v * 9)), (v * 2 - 1) * waterHalf(u)],
  (u, v) => { const streak = Math.sin(v * 173 + 3 * Math.sin(u * 13) + 1.5 * Math.sin(u * 31)) * Math.sin(v * 67 - 2 * Math.sin(u * 17)) * (0.6 + 0.4 * Math.sin(u * 23 + v * 9)); return 0.86 + 0.16 * streak + (streak > 0.62 ? 0.9 * (streak - 0.5) : 0); });
/** The raised edge of a hole, 1 m of radius inside. */
function rim(): THREE.BufferGeometry {
  return surface(40, 7, (u, v) => {
    const a = u * Math.PI * 2, wave = 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7) + 0.03 * Math.sin(a * 11 + 2), r = 0.9 + wave + v * 0.42, y = -0.06 * v ** 6 + 0.2 * Math.sin(Math.min(1, v * 1.9) * Math.PI * 0.5) * Math.max(0, 1 - v) ** 0.8 * (1 + 2 * wave);
    return [Math.sin(a) * r, v === 0 ? -0.02 : y, Math.cos(a) * r];
  }, (_u, v) => 0.45 + 0.55 * Math.min(1, v * 2.2));
}

/** A rock, broken along a few planes, rough between them. */
function rock(seed: number, tall = 1): THREE.BufferGeometry {
  const roll = jitter(seed), g = mergeVertices(new THREE.IcosahedronGeometry(0.5, 7).deleteAttribute('uv').deleteAttribute('normal')), { position } = g.attributes, p = new THREE.Vector3();
  const planes = Array.from({ length: 13 }, () => ({ n: new THREE.Vector3(roll() - 0.5, roll() - 0.5, roll() - 0.5).normalize(), d: 0.29 + 0.15 * roll() })), tones: number[] = [];
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    for (const { n, d } of planes) { const over = p.dot(n) - d; if (over > 0) p.addScaledVector(n, -over * 0.93); }
    const rough = valueNoise3(p.x * 5, p.y * 7, p.z * 5, seed) - 0.5, fine = valueNoise3(p.x * 16, p.y * 21, p.z * 16, seed + 3) - 0.5;
    p.multiplyScalar(1 + 0.09 * rough + 0.035 * fine);
    position.setXYZ(i, p.x * 1.2, p.y * 1.2 * tall, p.z * 1.2);
    tones.push(0.9 + 0.22 * rough + 0.28 * fine + 0.05 * Math.sin(p.y * 38 + rough * 5));
  }
  g.computeVertexNormals();
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(tones.flatMap((t) => [t, t, t])), 3));
  g.setAttribute('hinge', new THREE.BufferAttribute(new Float32Array(position.count * 3), 3));
  return g;
}

function balloon(): THREE.BufferGeometry {
  const ball = paint(new THREE.SphereGeometry(1.5, 16, 12).scale(1, 1.15, 1).translate(0, 6, 0), 0xe8e4da);
  const string = paint(new THREE.CylinderGeometry(0.02, 0.02, 4.4, 4).translate(0, 2.2, 0), 0x40403c);
  const box = paint(new THREE.BoxGeometry(0.5, 0.35, 0.4), 0x9b3a2a);
  return merge(ball, string, box);
}
function parachute(): THREE.BufferGeometry {
  const dome = paint(new THREE.SphereGeometry(3.4, 14, 5, 0, Math.PI * 2, 0, Math.PI * 0.42).translate(0, 3.2, 0), 0xb9a06f);
  const { color } = dome.attributes, stripe = new THREE.Color(0x8c4a2c), { position } = dome.attributes;
  for (let i = 0; i < position.count; i += 3) {
    const x = position.getX(i) + position.getX(i + 1) + position.getX(i + 2), z = position.getZ(i) + position.getZ(i + 1) + position.getZ(i + 2);
    if (Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 7) % 2) for (let k = 0; k < 3; k++) color.setXYZ(i + k, stripe.r, stripe.g, stripe.b);
  }
  const lines = Array.from({ length: 7 }, (_, k) => {
    const a = (k / 7) * Math.PI * 2, x = Math.cos(a) * 3.3, z = Math.sin(a) * 3.3;
    return paint(facets([x, 4.0, z, x + 0.04, 4.0, z, 0, 0.6, 0]), 0x2b2a26);
  });
  return merge(dome, ...lines);
}
function drone(): THREE.BufferGeometry {
  const parts = [paint(new THREE.BoxGeometry(0.34, 0.12, 0.5), 0x23272a), paint(new THREE.SphereGeometry(0.09, 8, 6).translate(0, -0.1, 0.2), 0x0b0c0d)];
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    parts.push(paint(new THREE.CylinderGeometry(0.025, 0.025, 0.62, 5).rotateX(Math.PI / 2).rotateY((x * z * Math.PI) / 4).translate(x * 0.24, 0.02, z * 0.24), 0x2f3437));
    parts.push(paint(new THREE.CylinderGeometry(0.26, 0.26, 0.012, 14).translate(x * 0.44, 0.09, z * 0.44), 0x4b5154));
  }
  return merge(...parts);
}

const lizard = () => paint(hull([[-0.24, 0.02, 0.003, 0.003], [-0.12, 0.025, 0.012, 0.01], [-0.04, 0.03, 0.026, 0.018], [0.05, 0.032, 0.026, 0.02], [0.09, 0.034, 0.016, 0.014], [0.13, 0.034, 0.02, 0.013], [0.17, 0.03, 0.004, 0.005]], 6), 0x8a6a3f, (p) => [3, 0.5 - p.z * 2, 0]);
const snake = () => paint(hull(Array.from({ length: 15 }, (_, k) => {
  const t = k / 14, w = 0.028 * Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.95)) ** 0.5;
  return [t * 1.3 - 0.65, 0.025, w, w * 0.8] as [number, number, number, number];
}), 6), 0x6e5533, (p) => [4, p.z, 0]);

/** Cards, hats and glasses: what a hanging or lying piece of cloth looks like from afar. */
const cloth = () => sheet(2.2, 1.6, 0x6d7466, 6);
const plate = () => paint(new THREE.CylinderGeometry(0.5, 0.5, 0.02, 18), 0xffffff);
const box = () => paint(new THREE.BoxGeometry(1, 1, 1), 0xffffff);
const crate = () => {
  const wood = 0x8a6237, dark = 0x5d4022, parts = [paint(new THREE.BoxGeometry(0.94, 0.94, 0.94), wood)];
  for (const axis of [0, 1, 2]) for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const size: Triple = [0.12, 0.12, 0.12], at: Triple = [0, 0, 0];
    size[axis] = 1; at[(axis + 1) % 3] = a * 0.45; at[(axis + 2) % 3] = b * 0.45;
    parts.push(paint(new THREE.BoxGeometry(...size).translate(...at), dark));
  }
  return merge(...parts);
};
const can = () => merge(paint(new THREE.CylinderGeometry(0.033, 0.033, 0.12, 10).rotateZ(Math.PI / 2), 0xa8322a), paint(new THREE.CylinderGeometry(0.03, 0.03, 0.123, 10).rotateZ(Math.PI / 2), 0xb9bcbe));

const MAKERS = {
  vulture, crow, bat, flamingo, wader, fighter, tumbleweed, bag, balloon, parachute, drone, lizard, snake, cloth, plate, box, crate, can,
  paper: () => sheet(0.3, 0.42, 0xd9d2bf, 4, 0x7c776a),
  dune: () => dune(), rim: () => rim(), water: () => water(),
  rock_a: () => rock(11), rock_b: () => rock(29, 0.8), rock_c: () => rock(53, 1.25),
};
export type ShapeName = keyof typeof MAKERS;
export const SHAPE_NAMES = Object.keys(MAKERS) as ShapeName[];

/** Without the wear of the kit: feathers, paper and stone. Each instance has a pose, a colour and its own light. */
export const plain = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
plain.onBeforeCompile = (shader) => {
  linkSky(shader);
  shader.vertexShader = `attribute vec3 hinge;\nattribute vec4 pose;\nattribute vec4 tint;\nvarying vec4 vTint;\n${shader.vertexShader}`
    .replace('#include <begin_vertex>', `
      vec3 transformed = position;
      vTint = tint;
      if (hinge.x > 0.5 && hinge.x < 1.5) {
        // Wings: pose.x lifts them, pose.y bends the wrist, pose.z folds them along the body.
        float reach = abs(position.x), wrist = 0.45 * reach / max(hinge.y, 0.01);
        float inner = min(reach, wrist), outer = max(0.0, reach - wrist);
        float a = pose.x, b = pose.x + pose.y;
        vec2 bent = vec2(cos(a), sin(a)) * inner + vec2(cos(b), sin(b)) * outer;
        bent.x *= 1.0 - 0.86 * pose.z;
        transformed.x = hinge.z * bent.x;
        transformed.y += bent.y * (1.0 - pose.z) + 0.03 * pose.z;
        transformed.z -= pose.z * reach * 0.42;
      } else if (hinge.x > 1.5 && hinge.x < 2.5) {
        // Paper and cloth: a wave of amplitude pose.x travels along it, phase pose.y; pose.z = free from which end.
        float loose = mix(1.0, hinge.y, pose.z);
        transformed.y += pose.x * loose * (sin(pose.y + hinge.y * 5.0 + hinge.z * 2.0) + 0.4 * sin(pose.y * 1.7 - hinge.z * 6.0));
      } else if (hinge.x > 2.5) {
        transformed.x += pose.x * hinge.y * sin(pose.y + position.z * (hinge.x > 3.5 ? 11.0 : 16.0));
      }`);
  shader.fragmentShader = `varying vec4 vTint;\n${shader.fragmentShader}`
    .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= vTint.rgb;')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vTint.a;');
};

export function shape(name: ShapeName): THREE.BufferGeometry {
  const g = MAKERS[name]();
  g.computeBoundingSphere();
  return g;
}
