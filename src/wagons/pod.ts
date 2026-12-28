import { archway, box, capsule, carve, ellipsoid, fuse, prism, type Shape } from '../architecture/clay/sdf';
import { curve, type Builder, type P3 } from '../architecture/mesh';
import { railing, rope } from '../quarter/parts-a';
import { axles, bar, beam, BRASS, chassis, dented, enamel, fan, fender, headlamp, hit, IRON, lerp, metal, petal, TAU, wood } from './parts';
import { wagon } from './plan';

const { axles: AXLES } = wagon('pod');
const GREEN = 0x7f9c4e, DEEP = 0x4f6b38, PALE = 0xeadcae, MID = 1.72;
/** Where its five peas are, from the tail to the nose: [z, r, how high]. */
const PEAS: [number, number, number][] = [[-2.72, 0.78, 0.06], [-1.45, 0.97, 0.02], [-0.05, 1.03, 0], [1.35, 0.98, 0], [2.55, 0.84, -0.06]];

/** The coach of the Company: a pod, and everyone who travels in it is a pea. It leaves when it is full, which it never is. */
export function pod(b: Builder, rolling = false): void {
  chassis(b, -2.7, 2.6, 0.72, 0.46, IRON, 5);
  beam(b, AXLES[0], 0.68); beam(b, AXLES[1], 0.68, 1.1);
  shell(b); cabin(b); face(b); roof(b);
  bar(b, [0, 0.35, -0.1], 2.0, 2.3, 6.4);
  if (!rolling) axles(b, AXLES);
}

/** The skin without its openings. */
function skin(): Shape {
  const line = curve([[0, MID + 0.28, -3.85], [0, MID + 0.1, -3.2], [0, MID, -1.8], [0, MID - 0.02, 0], [0, MID - 0.02, 1.8], [0, MID - 0.05, 2.7]], 11), parts: Shape[] = [];
  const wide = (z: number) => 0.8 * (z > 0 ? 1 - 0.05 * z : Math.max(0.05, 1 - Math.abs(z / 3.9) ** 3) ** 0.5);
  for (let k = 0; k + 1 < line.length; k++) { const a = line[k], c = line[k + 1]; parts.push(capsule(a, c, wide(a[2]), wide(c[2]))); }
  return fuse(0.14, fuse(0.05, ...parts), ...PEAS.map(([z, r, up]) => ellipsoid(r, r * 0.98, 0.62).at(0, MID + up, z)));
}
let SKIN: Shape | undefined;
const outer = () => (SKIN ??= dented(skin(), 0.016, 0.9, 4));

/** Glass laid on the skin: a disc or a rounded window, `on` giving the place of each point of it. A ring of brass around. */
function pane(b: Builder, on: (x: number, y: number) => P3, w: number, h: number, round = 1, sides = 14, drawn = false): void {
  const n = sides, edge = (a: number): [number, number] => { const c = Math.cos(a), s = Math.sin(a), q = round; return [Math.sign(c) * Math.abs(c) ** q * w, Math.sign(s) * Math.abs(s) ** q * h]; };
  b.sheet((u, v) => { const [x, y] = edge(u * TAU); const q = 0.04 + 0.96 * v; return on(x * q, y * q); }, b.far ? n * 2 : n, b.far ? 1 : 2, 0.006, { color: 0x4f7f7c, kind: 'glass', glow: 0.1, ghost: true, front: true });
  b.tube(Array.from({ length: n + 1 }, (_, k) => on(...edge((k / n) * TAU))), 0.032, b.far ? 4 : 6, BRASS, false);
  // Somebody has drawn a curtain: they sleep, or do not want to be seen.
  if (drawn) for (const s of [-1, 1]) b.sheet((u, v) => { const y = lerp(0.86, -0.72, v), open = Math.sqrt(Math.max(0, 1 - y * y)) * 0.93, x = s * lerp(open, lerp(0.02, 0.8, v ** 1.6) * open, s > 0 ? 1 - u : u); const p = on(x * w, y * h); return [p[0] + Math.sign(p[0]) * 0.022, p[1], p[2]]; }, b.far ? 3 : 4, 4, 0.012, { color: 0xb5493a, kind: 'cloth', wear: 0.1, ghost: true });
}

function shell(b: Builder): void {
  const body = outer(), door = prism(archway(0.76, 1.68, 0, 0, 0.36), -2.4, -0.62, 0.04).at(0, 0.86, 1.36, Math.PI / 2);
  // Closed, but for its door: what the sheets do not hide, the glass keeps.
  b.clay(carve(0.02, body, door), enamel(GREEN), { cell: 0.1, error: 0.012, care: 0.5, zones: [{ in: prism(archway(0.78, 1.7, 0, 0, 0.36), -0.98, 0, 0.04).at(0, 0.85, 1.36, Math.PI / 2), look: wood(0x7a4530, 0.05) }, { in: box(4, 0.82, 9).at(0, 0.55, 0), look: enamel(PALE) }] });
  // One porthole for each pea.
  for (const [k, [z, r, up]] of PEAS.entries()) for (const s of [-1, 1]) if (k !== 3 || s > 0) pane(b, (x, y) => { const [px, py, pz] = hit(body, [s * 2.2, MID + up + 0.16 + y, z - s * x], [-s, 0, 0]); return [px + s * 0.012, py, pz]; }, r * 0.37, r * 0.37, 1, 14, s > 0 ? k === 1 || k === 4 : k === 0 || k === 2);
  // Its eyes, joined: the driver sees the road, and the road sees somebody.
  pane(b, (x, y) => { const p = hit(body, [x, MID + 0.2 + y, 5], [0, 0, -1]); return [p[0], p[1] + 0.004, p[2] + 0.012]; }, 0.56, 0.33, 0.55, 20);
  b.tube(Array.from({ length: 5 }, (_, k) => { const p = hit(body, [0, MID - 0.13 + k * 0.165, 5], [0, 0, -1]); return [0, p[1], p[2] + 0.014] as P3; }), 0.024, 5, BRASS);
  // Along its back the pod is open a little, and glazed: they need the sun as much as the road.
  const edge = (t: number, s: number): P3 => { const z = lerp(-2.1, 2.1, t), half = 0.27 * Math.sqrt(Math.max(0.03, 1 - (z / 2.12) ** 2)); return hit(body, [s * half, MID + 2, z], [0, -1, 0]); }, n = b.far ? 8 : 16;
  for (const s of [-1, 1]) b.tube(Array.from({ length: n + 1 }, (_, k) => edge(k / n, s)), 0.03, b.far ? 4 : 6, BRASS);
  for (let k = 0; k < 9; k++) { const t = 0.05 + (k / 8) * 0.9, l = edge(t, -1), r = edge(t, 1); b.tube([l, [0, (l[1] + r[1]) / 2 + 0.06, l[2]], r], 0.018, 4, { ...BRASS, fine: true }); }
  b.sheet((u, v) => { const l = edge(v, -1), r = edge(v, 1), q = u * 2 - 1; return [lerp(l[0], r[0], 1 - u) * -1, lerp(l[1], r[1], u) + 0.05 * (1 - q * q) + 0.004, l[2]]; }, b.far ? 2 : 4, n, 0.006, { color: 0x9fc4a4, kind: 'glass', glow: 0.16, ghost: true, front: true });
  // Hoops where the sheets overlap, and their rivets.
  for (const z of [-2.1, -0.76, 0.66, 1.96]) for (const s of [-1, 1]) {
    const steps = b.far ? 6 : 10, own = Array.from({ length: steps + 1 }, (_, k) => { const a = s * lerp(0.3, 2.5, k / steps); return { at: hit(body, [Math.sin(a) * 2, MID + Math.cos(a) * 2, z], [-Math.sin(a), -Math.cos(a), 0]), a }; }).filter(({ at }) => !(s < 0 && z === 1.96 && at[1] < 0.9));
    b.tube(own.map((one) => one.at), 0.02, b.far ? 3 : 5, metal(DEEP, 0.05));
    if (!b.far) for (const { at, a } of own) b.at([at[0] + Math.sin(a) * 0.002, at[1] + Math.cos(a) * 0.002, z + 0.065], 0, () => b.lathe([[0.016, 0], [0.012, 0.01], [0, 0.013]], 5, { ...BRASS, fine: true }), 0, -a);
  }
  // The brass line, and under it the fan of the Company.
  for (const s of [-1, 1]) for (const [z0, z1] of s < 0 ? [[-3.0, 0.92], [1.8, 2.9]] : [[-3.0, 2.9]]) { const m = Math.round((z1 - z0) * (b.far ? 2 : 4)); b.tube(Array.from({ length: m + 1 }, (_, k) => hit(body, [s * 2.2, 1.37, lerp(z0, z1, k / m)], [-s, 0, 0])), 0.022, b.far ? 3 : 5, BRASS); }
  fan(b, 0.36, DEEP, (x, y) => { const p = hit(body, [2.4, 0.9 + y, -0.7 - x], [-1, 0, 0]); return [p[0] + 0.008, p[1], p[2]]; });
}

function cabin(b: Builder): void {
  // Behind the door: a curtain, half drawn, and the first step inside.
  b.at([-0.66, 0.9, 1.36], -Math.PI / 2, () => b.sheet((u, v) => [(u - 0.5) * 0.46 - 0.12, 1.5 - v * 1.32, 0.03 + 0.03 * Math.sin(u * 22)], b.far ? 4 : 14, 1, 0.012, { color: 0xa5503f, kind: 'cloth', wear: 0.1, ghost: true, front: true }));
  for (const k of [0, 1]) b.at([-0.92 - k * 0.17, 0.72 - k * 0.27, 1.36], 0, () => b.box(0.27, 0.045, 0.66 - k * 0.08, wood(0x9a6a40, 0.2)));
  for (const d of [-0.26, 0.26]) b.tube([[-0.72, 0.8, 1.36 + d], [-1.12, 0.44, 1.36 + d]], 0.018, 5, IRON);
  b.tube([[-0.99, 1.2, 0.93], [-1.07, 1.26, 0.92], [-1.07, 1.72, 0.92], [-1.0, 1.8, 0.93]], 0.017, 6, BRASS);
  // The leaf of the door folds back outside: it does not close any more.
  b.at([-1.02, 0.92, 1.78], -Math.PI / 2 - 0.12, () => { b.slab([[0, 0], [0.34, 0], [0.34, 1.3], [0.28, 1.5], [0.16, 1.6], [0, 1.62]], 0.03, { ...enamel(0xa83a2c), bevel: 0.01, soft: true }); b.at([0.05, 0.8, 0.032], 0, () => b.slab([[0, 0], [0.24, 0], [0.23, 0.48], [0.12, 0.64], [0, 0.66]], 0.006, { color: 0x4f7f7c, kind: 'glass', glow: 0.1, ghost: true })); });
}

function face(b: Builder): void {
  const body = outer();
  // What is left of the flower makes its peak; the stalk comes back over it and holds the lamp.
  for (const [k, a] of [-1.0, -0.5, 0, 0.5, 1.0].entries()) { const p = hit(body, [Math.sin(a) * 1.3, MID + 0.46 + 0.42 * Math.cos(a * 1.1), 4.6], [-Math.sin(a) * 0.16, 0, -1]); b.at([p[0], p[1], p[2] - 0.12], a * 0.8, () => petal(b, 0.66 + (k % 2) * 0.1, 0.44, 0.16, 0.2, DEEP, 0x9fb26a)); }
  const root = hit(body, [0, 5, 2.72], [0, -1, 0]);
  b.tube(curve([[0, root[1] - 0.05, 2.62], [0, root[1] + 0.24, 2.96], [0, root[1] + 0.3, 3.5], [0, root[1] - 0.02, 3.98], [0, root[1] - 0.36, 3.94], [0, root[1] - 0.38, 3.76]], 18), (t) => 0.105 - 0.055 * t, 9, enamel(DEEP));
  b.at([0, root[1] - 0.4, 3.86], 0, () => headlamp(b, 0.17));
  for (const s of [-1, 1]) {
    const p = hit(body, [s * 0.52, 1.24, 5], [0, 0, -1]);
    b.at([p[0], p[1], p[2] + 0.06], s * 0.2, () => headlamp(b, 0.1));
    for (const a of AXLES) b.at([s * a.x, a.r, a.z], 0, () => fender(b, 0.64, 0.42, enamel(DEEP, 0.1), 0.04, 0.96));
    const q = hit(body, [s * 0.5, 1.24, -6], [0, 0, 1]);
    b.at([q[0], q[1], q[2] - 0.03], Math.PI, () => headlamp(b, 0.06, 0xd8452e));
    b.tube(curve([[s * 1.0, 0.62, 1.52], [s * 1.05, 0.56, 0.6], [s * 1.05, 0.56, -0.6], [s * 1.0, 0.62, -1.36]], 8), 0.03, 7, metal(DEEP, 0.3));
  }
  b.tube(curve([[-1.02, 0.7, 2.96], [-0.74, 0.68, 3.3], [0, 0.67, 3.44], [0.74, 0.68, 3.3], [1.02, 0.7, 2.96]], 10), 0.05, 6, IRON);
  for (const s of [-1, 1]) b.tube([[s * 0.46, 0.7, 2.5], [s * 0.46, 0.68, 3.38]], 0.04, 6, IRON);
  b.tube(curve([[-0.86, 0.68, -2.9], [-0.5, 0.6, -3.35], [0.5, 0.6, -3.35], [0.86, 0.68, -2.9]], 10), 0.045, 6, IRON);
  for (const s of [-1, 1]) b.tube([[s * 0.46, 0.7, -2.6], [s * 0.46, 0.61, -3.34]], 0.036, 6, IRON);
  // A breath for the engine, five petals of it.
  for (let k = 0; k < 5; k++) { const a = (k - 2) * 0.5, x = Math.sin(a) * 0.24, y = 0.86 + Math.cos(a) * 0.24, p = hit(body, [x, y, 5], [0, 0, -1]), q = hit(body, [Math.sin(a) * 0.06, 0.86 + Math.cos(a) * 0.06, 5], [0, 0, -1]); b.tube([[q[0], q[1], q[2] + 0.03], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2 + 0.05], [p[0], p[1], p[2] + 0.03]], (t) => 0.02 + 0.03 * Math.sin((0.25 + t * 0.6) * Math.PI), 6, BRASS); }
}

function roof(b: Builder): void {
  const body = outer(), up = (x: number, z: number): P3 => hit(body, [x, 5, z], [0, -1, 0]);
  // The luggage goes where there is no glass: at the back, under a rope.
  const y = up(0.3, -2.3)[1] - 0.02;
  b.at([0, y, -2.72], 0, () => {
    for (let k = 0; k < 4; k++) b.at([(k - 1.5) * 0.24, 0, 0], 0, () => b.box(0.06, 0.04, 1.0, wood(0x9a6a40, 0.3)));
    railing(b, [[-0.48, 0, -0.5], [-0.48, 0, 0.5]], 0.17, { each: 0.5, look: BRASS, post: 0.025, ends: true }); railing(b, [[0.48, 0, -0.5], [0.48, 0, 0.5]], 0.17, { each: 0.5, look: BRASS, post: 0.025, ends: true });
    for (const s of [-1, 1]) for (const d of [-0.4, 0.36]) b.tube([[s * 0.44, 0, d], [s * 0.4, up(s * 0.4, d - 2.72)[1] - y - 0.02, d]], 0.022, 5, IRON);
    b.at([-0.2, 0.04, 0.16], 0.1, () => trunk(b, 0.5, 0.3, 0.3, 0x9a4f38)); b.at([0.24, 0.04, 0.1], 1.4, () => trunk(b, 0.55, 0.24, 0.32, 0x9a6a40)); b.at([-0.06, 0.04, -0.28], 1.62, () => trunk(b, 0.36, 0.2, 0.62, 0x5f7f78));
    b.at([-0.12, 0.34, 0.12], 0.5, () => trunk(b, 0.4, 0.2, 0.26, 0xc9a55a));
    rope(b, [-0.48, 0.17, 0.12], [0, 0.6, 0.12], -0.05, 0.012); rope(b, [0, 0.6, 0.12], [0.48, 0.17, 0.12], -0.05, 0.012);
  });
}
/** Whatever people pack: a box, two straps, a handle. */
function trunk(b: Builder, w: number, h: number, d: number, color: number): void {
  b.box(w, h, d, { color, kind: 'cloth', wear: 0.2, ghost: true, bevel: 0.03, soft: true });
  for (const s of [-1, 1]) b.at([s * w * 0.28, -0.004, 0], 0, () => b.box(0.045, h + 0.012, d + 0.012, { color: 0x5a3826, kind: 'cloth', ghost: true, bevel: 0 }));
  b.tube([[-0.07, h * 0.62, d / 2 + 0.005], [-0.05, h * 0.62, d / 2 + 0.05], [0.05, h * 0.62, d / 2 + 0.05], [0.07, h * 0.62, d / 2 + 0.005]], 0.01, 4, { ...BRASS, fine: true });
}
