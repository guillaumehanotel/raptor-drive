import { box, both, capsule, carve, cylinder, ellipsoid, fuse, lathe, meet, noise, outline, prism, rect, round, rule, type Flat, type Shape } from '../../src/architecture/clay';
import { bake, mix, rgb, smooth, type Coat, type Node, type Piece, type RGB, type Spot } from './bake';

/** Pete's old truck, as in docs/villes-vegetales/les-balcons-arrivee.png. Front = +z, left = +x, on the ground. */
type P2 = [number, number];
const AXLE = 1.3, HUB = 0.475, TRACK = 0.77, SEAT = 0.37;
/** Drawn from the side (z, y), from x0 to x1. */
const side = (flat: Flat, x0: number, x1: number, soft = 0): Shape => prism(flat, -x1, -x0, soft).at(0, 0, 0, -Math.PI / 2);
const front = (flat: Flat, z0: number, z1: number, soft = 0): Shape => prism(flat, z0, z1, soft);
const twice = (make: (s: 1 | -1) => Shape): Shape[] => [make(1), make(-1)];
const symmetric = (half: P2[]): Flat => outline([...half, ...[...half].reverse().map(([x, y]): P2 => [-x, y])]);
const lying = (r: number, long: number, soft: number, x: number, y: number, z: number): Shape => cylinder(r, long, soft).at(x, y, z, 0, 0, -Math.PI / 2); // along +x from x
const arc = (r: number, from: number, to: number, cz: number, cy: number, n = 16): P2[] => Array.from({ length: n + 1 }, (_, k) => { const a = ((from + ((to - from) * k) / n) * Math.PI) / 180; return [cz + Math.cos(a) * r, cy + Math.sin(a) * r]; });

// --- Shapes ----------------------------------------------------------------------------------------------------

const cabSide = outline([[-0.5, 0.62], [-0.54, 1.32], [-0.47, 1.93], [-0.36, 2.02], [0.24, 2.02], [0.4, 1.93], [0.68, 1.36], [0.72, 0.62]]);
const cabFront = symmetric([[0.79, 0.6], [0.82, 0.95], [0.81, 1.33], [0.69, 1.9], [0.58, 2.06]]);
const cabOut = meet(0.05, side(cabSide, -0.9, 0.9), front(cabFront, -1, 1));
const cabIn = meet(0.04, side(outline([[-0.45, 0.72], [-0.485, 1.32], [-0.42, 1.92], [-0.34, 1.965], [0.22, 1.965], [0.35, 1.9], [0.6, 1.36], [0.62, 0.72]]), -0.9, 0.9), front(symmetric([[0.74, 0.7], [0.77, 0.95], [0.76, 1.33], [0.64, 1.88], [0.54, 2.0]]), -1, 1));
const sideHole = outline([[-0.3, 1.38], [-0.27, 1.82], [-0.22, 1.86], [0.2, 1.86], [0.26, 1.83], [0.47, 1.4], [0.44, 1.37]]), windshield = symmetric([[0.61, 1.42], [0.63, 1.46], [0.55, 1.85], [0.5, 1.88]]), rear = symmetric([[0.55, 1.44], [0.57, 1.48], [0.51, 1.82], [0.47, 1.85]]);
const holes = [side(sideHole, -1, 1), front(windshield, 0.12, 1), front(rear, -0.8, -0.2)];
const cab = carve(0.012, carve(0.01, cabOut, cabIn), ...holes);
const roof = meet(0.03, cabOut.grow(0.035), box(2, 0.4, 2).at(0, 1.905, 0));

const nose = meet(0.09, side(outline([[0.55, 0.7], [2.02, 0.7], [2.1, 0.95], [2.07, 1.17], [1.96, 1.28], [1.6, 1.36], [0.55, 1.42]]), -0.6, 0.6), front(symmetric([[0.48, 0.66], [0.51, 1.0], [0.48, 1.22], [0.34, 1.37], [0.12, 1.43]]), 0.4, 2.3));
const grillePlace = rect(0.66, 0.36, 0, 0.985, 0.13), grilleHole = front(grillePlace, 2.02, 2.3);
const hood = carve(0.015, nose, grilleHole);

/** An arched wing, hollow underneath, its lip turned down around the wheel. */
function fender(z: number, s: 1 | -1, back: boolean): Shape {
  const low = back ? 0.62 : 0.55, out = outline([...arc(0.665, back ? -4 : 6, back ? 176 : 172, z, HUB + 0.05), [z - (back ? 0.7 : 0.78), low], [z + (back ? 0.66 : 0.66), low + 0.03]]);
  const far = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
  const solid = side(out, ...far(0.46, 0.955), 0.085), under = side(outline([...arc(0.615, 0, 180, z, HUB + 0.05), [z - 0.62, 0.2], [z + 0.62, 0.2]]), ...far(0.36, 0.915), 0.05), mouth = side(both(round(0.56, z, HUB + 0.045), rect(1.12, 0.6, z, HUB - 0.255)), ...far(0.5, 1.1));
  return carve(0.012, solid, under, mouth);
}
const lampAt = (s: number): [number, number, number] => [s * 0.665, 1.16, 1.62];
const pod = (s: 1 | -1): Shape => { const [x, y, z] = lampAt(s); return fuse(0.03, meet(0.02, ellipsoid(0.155, 0.155, 0.34).at(x, y, z), box(1, 1, 1).at(x, y - 0.5, z - 0.38)), box(0.1, 0.16, 0.16, 0.03).at(x - s * 0.01, y - 0.24, z - 0.08)); };
const wings = fuse(0.035, ...twice((s) => fender(AXLE, s, false)), ...twice(pod));
const bedZ: [number, number] = [-2.16, -0.6], bedLong = bedZ[1] - bedZ[0], bedMid = (bedZ[0] + bedZ[1]) / 2;
const bed = fuse(0.012,
  carve(0.012, box(1.46, 0.63, bedLong, 0.035).at(0, 0.7, bedMid), box(1.34, 1, bedLong - 0.12, 0.02).at(0, 0.8, bedMid)),
  ...twice((s) => capsule([s * 0.715, 1.33, bedZ[0] + 0.03], [s * 0.715, 1.33, bedZ[1] - 0.03], 0.042)), capsule([-0.7, 1.33, bedZ[0] + 0.02], [0.7, 1.33, bedZ[0] + 0.02], 0.038), capsule([-0.7, 1.33, bedZ[1] - 0.02], [0.7, 1.33, bedZ[1] - 0.02], 0.034),
  ...[-0.68, 0.0].flatMap(() => []), ...[-2.06, -0.72].flatMap((z) => twice((s) => box(0.05, 0.6, 0.1, 0.02).at(s * 0.735, 0.71, z))));
const wingsBack = fuse(0.02, ...twice((s) => fender(-AXLE, s, true)));
/** What never shows from above but would let the light through. */
const under = fuse(0, ...twice((s) => box(0.09, 0.13, 4.1, 0.015).at(s * 0.4, 0.53, -0.05)), box(1.5, 0.1, 1.2).at(0, 0.6, 0.08), box(0.9, 0.2, 1.3).at(0, 0.55, 1.3), lying(0.05, 1.36, 0, -0.68, HUB, AXLE), lying(0.05, 1.36, 0, -0.68, HUB, -AXLE), ellipsoid(0.17, 0.16, 0.18).at(0, HUB, -AXLE), ellipsoid(0.15, 0.14, 0.16).at(0.1, HUB, AXLE),
  ...twice((s) => box(0.07, 0.06, 1.1, 0.02).at(s * 0.52, 0.52, -AXLE)), capsule([-0.5, 0.45, 0.4], [-0.5, 0.42, -2.1], 0.035), cylinder(0.075, 0.7, 0.03).at(-0.5, 0.44, -0.2, 0, -Math.PI / 2));

// Seams, rivets, dents: only in the picture of the relief.
const seam = (flat: Flat, wide = 0.011): Shape => side({ box: flat.box, d: (x, y) => Math.abs(flat.d(x, y)) - wide / 2 }, -1.2, 1.2);
const door = outline([[-0.4, 0.68], [-0.42, 1.3], [-0.35, 1.86], [-0.28, 1.91], [0.24, 1.91], [0.32, 1.86], [0.55, 1.36], [0.56, 0.68]]);
const skinOnly = (from: Shape, groove: Shape, deep: number): Shape => rule((x, y, z) => { const a = from.d(x, y, z); return a < -deep ? a : Math.max(a, Math.min(a + deep, -groove.d(x, y, z))); }, from.bounds, 1.3);
const dents = (from: Shape, seed: number, deep = 0.006): Shape => rule((x, y, z) => from.d(x, y, z) + deep * smooth(0.25, 0.75, noise(x * 3.1 + seed, y * 3.7, z * 3.1)) + 0.0009 * noise(x * 26, y * 26 + seed, z * 26), from.bounds, 1.2);
const rivet = (at: [number, number, number], r = 0.011): Shape => ellipsoid(r, r, r).at(...at);
const cabFine = fuse(0.004, dents(skinOnly(cab, fuse(0, seam(door), side(rect(1.6, 0.02, 0, 1.335), -1, -0.7), side(rect(1.6, 0.02, 0, 1.335), 0.7, 1)), 0.008), 3), ...twice((s) => box(0.045, 0.035, 0.15, 0.015).at(s * 0.845, 1.2, -0.3)), ...[0.86, 1.22].flatMap((y) => twice((s) => box(0.03, 0.09, 0.04, 0.01).at(s * 0.815, y, 0.585))));
const hoodFine = fuse(0.003, dents(skinOnly(hood, fuse(0, box(0.012, 1, 2.2).at(0, 1.1, 1.0), front(rect(1.4, 0.011, 0, 1.13), 0, 1.95), box(3, 2, 0.014).at(0, 0.6, 0.72), ...[0, 1, 2, 3, 4].map((k) => side(rect(0.022, 0.2, 1.0 + k * 0.1, 0.96, 0.01), -1, 1))), 0.012), 7), box(0.035, 0.03, 1.2, 0.013).at(0, 1.395, 1.3, 0, 0.045));
const embossed = (y: number, h: number, w: number): Flat => { const o = rect(w, h, 0, y, 0.05); return { box: o.box, d: (a, b) => Math.abs(o.d(a, b)) - 0.012 }; };
const bedFine = dents(skinOnly(bed, fuse(0, front(embossed(1.0, 0.36, 1.12), -2.4, -2.0), side(embossedSide(), -1, 1), ...twice((s) => front(rect(0.01, 1, s * 0.665, 1.1), -2.4, -2.1))), 0.012), 11);
function embossedSide(): Flat { const o = rect(1.1, 0.12, bedMid, 1.17, 0.05); return { box: o.box, d: (a, b) => Math.abs(o.d(a, b)) - 0.01 }; }
const rivets = (s: 1 | -1, z: number): Shape[] => [30, 62, 94, 126, 150].map((a) => { const r = (a * Math.PI) / 180; return rivet([s * 0.952, HUB + 0.05 + Math.sin(r) * 0.612, z + Math.cos(r) * 0.612], 0.012); });
const wingsFine = fuse(0.002, dents(wings, 5, 0.009), ...rivets(1, AXLE), ...rivets(-1, AXLE)), wingsBackFine = fuse(0.002, dents(wingsBack, 9, 0.01), ...rivets(1, -AXLE), ...rivets(-1, -AXLE));

// --- Paint -----------------------------------------------------------------------------------------------------

const fbm = (x: number, y: number, z: number): number => noise(x, y, z) * 0.55 + noise(x * 2.1 + 5, y * 2.1, z * 2.1) * 0.28 + noise(x * 4.3, y * 4.3 + 9, z * 4.3) * 0.17;
const C = { blue: rgb(0x4b7380), pale: rgb(0x7c9f9f), cream: rgb(0xd9c396), ivory: rgb(0xeadbb6), rust: rgb(0x9a5230), ember: rgb(0xc07a45), dark: rgb(0x55301f), primer: rgb(0x8c5b49), dust: rgb(0xc29a70), grime: rgb(0x3b2c22), steel: rgb(0x8d8276), rubber: rgb(0x36322f), wood: rgb(0x9b6a42), leather: rgb(0x7c4526), brass: rgb(0xc79a4a), tan: rgb(0xb88a52) };
/** Old paint on sheet metal: bleached above, eaten along the edges and under, dusty below. */
function sheet(s: Spot, paint: RGB, light: RGB, worn = 0): Coat {
  const { x, y, z } = s, a = fbm(x * 3.2, y * 3.2, z * 3.2), b = fbm(x * 13 + 3, y * 13, z * 13), c = noise(x * 60, y * 60, z * 60), run = noise(x * 34 + 7, y * 2.4, z * 34);
  let color = mix(paint, light, 0.18 + 0.5 * smooth(0.2, 1, s.ny) + 0.3 * a);
  color = mix(color, mix(paint, C.grime, 0.35), 0.45 * smooth(0.75, 0.35, s.open));
  const low = smooth(1.0, 0.5, y), eaten = 0.62 * s.edge + 0.45 * a + 0.3 * b + 0.07 * c + 0.3 * low + 0.12 * smooth(0.9, 0.5, s.open) + worn - 0.47;
  let rough = 0.5 + 0.12 * b;
  // Runs of rust under what is eaten, then the primer around a chip, then the rust itself, darker in its middle.
  color = mix(color, C.rust, 0.3 * smooth(0.1, 0.55, run) * smooth(-0.35, 0.1, eaten));
  if (eaten > -0.055) { color = mix(color, mix(C.primer, light, 0.35), 0.8); rough = 0.75; }
  if (eaten > 0) { color = mix(C.ember, C.rust, smooth(0, 0.12, eaten + 0.05 * c)); color = mix(color, C.dark, 0.75 * smooth(0.12, 0.45, eaten + 0.12 * b)); rough = 0.92; }
  const dust = smooth(0.95, 0.45, y) * 0.5 + 0.35 * smooth(0.55, 1, s.ny) * smooth(0.95, 0.6, s.open);
  return { color: mix(color, C.dust, dust * (0.6 + 0.5 * a)), rough: rough + dust * 0.3 };
}
const body = (s: Spot): Coat => (s.z < 0.8 && s.y > 1.335 && s.z > -0.58 ? sheet(s, C.cream, C.ivory, -0.12) : sheet(s, C.blue, C.pale));
const blue = (s: Spot): Coat => sheet(s, C.blue, C.pale, 0.02), wing = (s: Spot): Coat => sheet(s, C.blue, C.pale, 0.1), cream = (s: Spot): Coat => sheet(s, C.cream, C.ivory, -0.1);
const dirty = (color: RGB, rough: number, metal = 0, spread = 0.25) => (s: Spot): Coat => { const a = fbm(s.x * 9, s.y * 9, s.z * 9), k = noise(s.x * 55, s.y * 55, s.z * 55); return { color: mix(mix(color, C.grime, 0.6 * (1 - s.open) + spread * smooth(-0.1, 0.5, a)), mix(color, [255, 240, 215], 0.35), 0.5 * s.edge + 0.12 * k), rough: rough + 0.12 * a, metal }; };
const wooden = (along: 'x' | 'z', tint = C.wood) => (s: Spot): Coat => { const l = along === 'x' ? s.x : s.z, w = along === 'x' ? s.z : s.x, g = noise(l * 3, w * 60, s.y * 60) * 0.6 + noise(l * 9, w * 130, s.y * 130) * 0.4, a = fbm(s.x * 4, s.y * 4, s.z * 4); return { color: mix(mix(mix(tint, C.dark, 0.35 + 0.45 * g), rgb(0xd1a878), 0.4 * s.edge + 0.25 * a), C.grime, 0.7 * (1 - s.open)), rough: 0.85 }; };
const straw = (color: RGB) => (s: Spot): Coat => { const g = noise(s.x * 120, s.y * 120, s.z * 120); return { color: mix(mix(color, C.grime, 0.55 * (1 - s.open)), rgb(0xf0dcb0), 0.25 * g + 0.3 * s.edge), rough: 0.95 }; };

// --- Smaller parts ---------------------------------------------------------------------------------------------

const bars = fuse(0, ...[-3, -2, -1, 0, 1, 2, 3].map((k) => box(0.034, 0.36, 0.05, 0.014).at(k * 0.088, 0.805, 2.06)), box(0.7, 0.4, 0.02).at(0, 0.79, 1.995));
const bumper = (z: number, w: number): Shape => fuse(0.01, box(w, 0.17, 0.09, 0.03).at(0, 0.56, z), ...twice((s) => box(0.09, 0.27, 0.07, 0.03).at(s * 0.42, 0.52, z + Math.sign(z) * 0.05)));
const bumperFine = (z: number, w: number): Shape => dents(bumper(z, w), 21, 0.012);
const rings = fuse(0, ...twice((s) => { const [x, y, z] = lampAt(s); return carve(0, cylinder(0.142, 0.06, 0.02).at(x, y, z + 0.09, 0, Math.PI / 2), cylinder(0.112, 0.2).at(x, y, z + 0.02, 0, Math.PI / 2)); }));
const lens = fuse(0, ...twice((s) => { const [x, y, z] = lampAt(s); return meet(0, ellipsoid(0.122, 0.122, 0.06).at(x, y, z + 0.11), box(1, 1, 1).at(x, y - 0.5, z + 0.605)); }));
const mirrors = fuse(0.008, ...twice((s) => fuse(0.008, capsule([s * 0.8, 1.38, 0.5], [s * 0.99, 1.5, 0.55], 0.013), capsule([s * 0.8, 1.52, 0.42], [s * 0.99, 1.56, 0.55], 0.01), box(0.15, 0.24, 0.05, 0.022).at(s * 1.02, 1.42, 0.55))));
const mirrorGlass = fuse(0, ...twice((s) => box(0.118, 0.2, 0.012, 0.005).at(s * 1.02, 1.44, 0.523)));
const steps = fuse(0, ...twice((s) => box(0.3, 0.05, 1.12, 0.016).at(s * 0.8, 0.5, -0.03))), planks = fuse(0, ...[-3, -2, -1, 0, 1, 2, 3].map((k) => box(0.178, 0.03, bedLong - 0.13, 0.008).at(k * 0.19, 0.79, bedMid)));
const stops = fuse(0, ...twice((s) => box(0.1, 0.15, 0.05, 0.018).at(s * 0.645, 0.86, -2.175))), cases = fuse(0, ...twice((s) => carve(0.004, box(0.15, 0.2, 0.05, 0.02).at(s * 0.645, 0.835, -2.165), box(0.104, 0.154, 0.1, 0.018).at(s * 0.645, 0.858, -2.2)))), white = box(0.07, 0.07, 0.04, 0.015).at(-0.4, 0.62, -2.31);
// Inside: a bench, a dashboard, two dials, the gear lever.
const bench = fuse(0.02, box(1.38, 0.17, 0.48, 0.06).at(0, 0.95, -0.14), box(1.38, 0.52, 0.13, 0.06).at(0, 1.02, -0.4, 0, -0.12)), dash = fuse(0.02, box(1.42, 0.2, 0.16, 0.05).at(0, 1.2, 0.56), box(1.4, 0.45, 0.05).at(0, 0.75, 0.6)), stick = fuse(0.004, capsule([0.02, 0.72, 0.42], [0.06, 1.12, 0.2], 0.012), ellipsoid(0.03, 0.03, 0.03).at(0.06, 1.14, 0.19));
const dials = fuse(0, cylinder(0.065, 0.02, 0.006).at(SEAT, 1.32, 0.485, 0, -Math.PI / 2), cylinder(0.04, 0.02, 0.006).at(SEAT - 0.15, 1.31, 0.485, 0, -Math.PI / 2));
/** What he never unloads: against the cab, the rest of the bed stays free. */
const crate = (w: number, h: number, d: number): Shape => fuse(0, carve(0, box(w, h, d, 0.008), box(w - 0.05, h, d - 0.05).at(0, 0.03, 0), ...[0.33, 0.67].map((k) => box(w * 2, 0.016, d * 2).at(0, h * k, 0))), box(w - 0.03, h - 0.02, d - 0.03).at(0, 0.005, 0), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => box(0.05, h + 0.012, 0.05, 0.006).at(a * (w / 2 - 0.02), 0, b * (d / 2 - 0.02)))));
const load = fuse(0, crate(0.56, 0.42, 0.44).at(0.36, 0.82, -0.88, 0.06), crate(0.42, 0.3, 0.36).at(0.4, 1.25, -0.9, -0.14));
const roll = fuse(0.004, lying(0.13, 0.62, 0.05, -0.66, 1.0, -0.84), lying(0.1, 0.56, 0.04, -0.63, 1.2, -0.8)), straps = fuse(0, ...[-0.52, -0.2].map((x) => carve(0, lying(0.14, 0.035, 0.008, x, 1.0, -0.84), lying(0.12, 0.2, 0, x - 0.05, 1.0, -0.84))));
const can = fuse(0.01, box(0.13, 0.4, 0.3, 0.035).at(0.86, 0.56, -0.44), box(0.05, 0.06, 0.2, 0.02).at(0.86, 0.94, -0.44)), canFine = skinOnly(can, side(both({ box: [-1, 0, 1, 2], d: (a, b) => Math.abs((a + 0.44) * 0.8 - (b - 0.75) * 0.6) - 0.012 }, { box: [-1, 0, 1, 2], d: (a, b) => Math.abs((a + 0.44) * 0.8 + (b - 0.75) * 0.6) - 0.012 }), 0.9, 1), 0.008);
const rope = fuse(0, ...[0, 1, 2, 3].map((k) => lathe({ box: [0.07, -0.02, 0.15, 0.02], d: (r, y) => Math.hypot(r - 0.11 - 0.006 * (k % 2), y) - 0.017 }).at(-0.3 + 0.006 * k, 0.84 + k * 0.03, -1.0)));
const aerial = fuse(0, capsule([-0.72, 1.42, 0.62], [-0.8, 2.45, 0.42], 0.006, 0.003), cylinder(0.02, 0.05, 0.008).at(-0.72, 1.39, 0.62));
const ornament = fuse(0.006, ellipsoid(0.022, 0.055, 0.022).at(0, 1.37, 1.86), ...twice((s) => capsule([0, 1.36, 1.86], [s * 0.035, 1.365, 1.86], 0.01)), ...twice((s) => capsule([s * 0.035, 1.365, 1.86], [s * 0.037, 1.395, 1.86], 0.01)), box(0.05, 0.02, 0.09, 0.008).at(0, 1.3, 1.86));
const bloom = fuse(0.003, ...[0, 1, 2, 3, 4, 5].map((k) => ellipsoid(0.03, 0.012, 0.018).at(-0.8 + Math.cos(k * 1.047) * 0.028, 2.45, 0.42 + Math.sin(k * 1.047) * 0.028, -k * 1.047, 0, 0.35)), ellipsoid(0.014, 0.014, 0.014).at(-0.8, 2.455, 0.42));

// The wheel, turning about x, its outside toward +x.
const around = (count: number, make: (angle: number, r: number, x: number) => number, bounds: Shape['bounds'], steep = 1.4): Shape => rule((x, y, z) => { const r = Math.hypot(y, z), step = (Math.PI * 2) / count, a = Math.atan2(z, y); return make((((a % step) + step * 1.5) % step) - step / 2, r, x); }, bounds, steep);
const tyreFlat = (x: number, r: number): number => Math.hypot(Math.max(0, Math.abs(x) - 0.075), Math.max(0, Math.abs(r - 0.365) - 0.035)) - 0.06, wide: Shape['bounds'] = [-0.16, -0.48, -0.48, 0.16, 0.48, 0.48];
const lugs = around(22, (a, r, x) => { const s = Math.abs(x) - 0.075, t = a * r + x * 0.35 * Math.sign(x); return Math.max(Math.abs(t) - 0.036, Math.abs(s) - 0.062, r - HUB, 0.4 - r) * 0.9; }, wide), lugs2 = around(22, (a, r, x) => Math.max(Math.abs(a * r) - 0.03, Math.abs(x) - 0.03, r - HUB + 0.004, 0.4 - r) * 0.9, wide);
const tyre = fuse(0.006, rule((x, y, z) => tyreFlat(x, Math.hypot(y, z)), wide), lugs, lugs2);
const rimFlat = outline([[0, -0.1], [0.285, -0.1], [0.3, -0.12], [0.31, 0.105], [0.29, 0.12], [0.272, 0.1], [0.25, 0.035], [0.2, 0.02], [0.13, 0.055], [0.085, 0.06], [0.08, 0.1], [0.05, 0.12], [0, 0.122]].map(([r, x]): P2 => [r, x]));
const rim = carve(0.008, fuse(0.003, lathe(rimFlat).at(0, 0, 0, 0, 0, -Math.PI / 2), around(6, (a, r, x) => Math.hypot(a * r, r - 0.108, Math.max(0, Math.abs(x - 0.06) - 0.012)) - 0.012, wide)), around(8, (a, r, x) => Math.max(Math.hypot(a * r * 0.8, r - 0.215) - 0.026, -x - 0.02), wide));
const rubber = (s: Spot): Coat => { const r = Math.hypot(s.y, s.z), k = noise(s.x * 40, s.y * 40, s.z * 40), dust = smooth(0.41, 0.33, r) * 0.25 + smooth(0.46, 0.42, r) * 0.45 + 0.15 * k; return { color: mix(mix(C.rubber, rgb(0x5a534c), 0.4 * s.edge + 0.2 * k), C.dust, dust), rough: 0.93 }; };
const disc = (s: Spot): Coat => ({ ...sheet({ ...s, y: s.y + 1.2 }, C.tan, rgb(0xd8b27a), 0.13), metal: 0 });
const handle = lathe({ box: [0.15, -0.02, 0.21, 0.02], d: (r, y) => Math.hypot(r - 0.178, y) - 0.0125 }), spokes = fuse(0.006, cylinder(0.035, 0.03, 0.01).at(0, -0.02, 0), ...[0, 1, 2].map((k) => capsule([0, -0.012, 0], [Math.sin(k * 2.094) * 0.176, 0, Math.cos(k * 2.094) * 0.176], 0.009)));

// --- Put together ----------------------------------------------------------------------------------------------

const piece = (material: string, shape: Shape, cell: number, paint: Piece['paint'], fine?: Shape, error?: number): Piece => ({ material, shape, cell, paint, fine, error });
const tilt = 0.62; // rad, of the steering column
const nodes: Node[] = [
  { name: 'body', pieces: [
    piece('Carrosserie', cab, 0.018, body, cabFine, 0.0018), piece('Carrosserie', roof, 0.02, cream, dents(roof, 31, 0.01), 0.002), piece('Carrosserie', hood, 0.02, blue, hoodFine, 0.002),
    piece('Carrosserie', wings, 0.018, wing, wingsFine, 0.002), piece('Carrosserie', wingsBack, 0.018, wing, wingsBackFine, 0.002), piece('Carrosserie', bed, 0.018, blue, bedFine, 0.002),
    piece('Equipement', under, 0.03, dirty(rgb(0x4d4036), 0.9), undefined, 0.006), piece('Equipement', bars, 0.012, cream), piece('Equipement', bumper(2.2, 1.78), 0.018, cream, bumperFine(2.2, 1.78)), piece('Equipement', bumper(-2.27, 1.66), 0.018, cream, bumperFine(-2.27, 1.66)),
    piece('Equipement', rings, 0.011, dirty(C.steel, 0.35, 0.8)), piece('Equipement', mirrors, 0.009, dirty(rgb(0x5a5048), 0.5, 0.5)), piece('Equipement', steps, 0.016, wooden('z')), piece('Equipement', planks, 0.014, wooden('z', rgb(0x8a6547))), piece('Equipement', cases, 0.012, dirty(rgb(0x6b4a35), 0.8)),
    piece('Equipement', load, 0.014, wooden('x', rgb(0xa9764a))), piece('Equipement', roll, 0.016, straw(rgb(0xa88a5c))), piece('Equipement', straps, 0.009, dirty(C.leather, 0.7)), piece('Equipement', can, 0.014, (s) => sheet(s, rgb(0x9c3d29), rgb(0xb85c40), -0.1), canFine), piece('Equipement', rope, 0.009, straw(rgb(0xc8a468))),
    piece('Equipement', aerial, 0.006, dirty(C.steel, 0.4, 0.7)), piece('Equipement', ornament, 0.007, dirty(C.brass, 0.3, 0.85)), piece('Equipement', bloom, 0.006, (s) => ({ color: Math.hypot(s.x + 0.8, s.z - 0.42) < 0.014 ? rgb(0xf2c14a) : mix(rgb(0xe0558c), rgb(0xf6a4c0), smooth(0.02, 0.055, Math.hypot(s.x + 0.8, s.z - 0.42))), rough: 0.7 })),
    piece('Interieur_cuir', bench, 0.018, dirty(C.leather, 0.6)), piece('Interieur_cuir', dash, 0.018, cream), piece('Interieur_cuir', stick, 0.008, dirty(rgb(0x4a4038), 0.5, 0.4)), piece('Interieur_cuir', dials, 0.008, (s) => { const big = Math.hypot(s.x - SEAT, s.y - 1.32), r = Math.min(big / 0.065, Math.hypot(s.x - SEAT + 0.15, s.y - 1.31) / 0.04); return { color: r > 0.86 ? C.brass : r > 0.62 && r < 0.78 && Math.sin(Math.atan2(s.y - 1.32, s.x - SEAT) * 14) > 0.4 ? rgb(0x3a2a20) : C.ivory, rough: 0.4 }; }),
    piece('Miroir', mirrorGlass, 0.008, () => ({ color: rgb(0xb9cdd2), rough: 0.08, metal: 0.9 })), piece('Phare_blanc', lens, 0.01, (s) => ({ color: mix(rgb(0xf4e9cc), rgb(0xd8c79c), Math.abs(Math.sin(s.x * 170)) * 0.6), rough: 0.18 })),
    piece('Feux_stop', stops, 0.01, () => ({ color: rgb(0xc22a16), rough: 0.25 })), piece('Feux_blanc', white, 0.01, () => ({ color: rgb(0xe9dfc8), rough: 0.3 })),
  ] },
  { name: 'wheel_FL', at: [TRACK, HUB, AXLE], pieces: [piece('Pneus', tyre, 0.011, rubber, undefined, 0.0024), piece('Pneus', rim, 0.0095, disc, undefined, 0.0014)] },
  { name: 'wheel_RL', at: [TRACK, HUB, -AXLE], pieces: [], like: 'wheel_FL' },
  { name: 'wheel_FR', at: [-TRACK, HUB, AXLE], turn: [0, 1, 0, 0], pieces: [], like: 'wheel_FL' },
  { name: 'wheel_RR', at: [-TRACK, HUB, -AXLE], turn: [0, 1, 0, 0], pieces: [], like: 'wheel_FL' },
  { name: 'handwheel', at: [SEAT, 1.29, 0.34], extras: { axis: [0, Math.sin(tilt), -Math.cos(tilt)] }, pieces: [piece('Interieur_cuir', fuse(0.004, handle, spokes).at(0, 0, 0, 0, tilt - Math.PI / 2), 0.007, (s) => ({ color: mix(rgb(0x3a2b22), C.brass, Math.hypot(s.x, s.y, s.z) < 0.04 ? 0.9 : 0.15 * s.edge), rough: 0.45 }))] },
];
/** Glass: a plain pane in each frame, without a picture. Added by build-oldtimer.mjs. */
export const PANES = { sideHole: [[-0.31, 1.37], [-0.28, 1.87], [0.24, 1.87], [0.48, 1.37]], halfX: (y: number) => 0.79 - (y - 1.33) * 0.215, front: [[0.62, 1.41], [0.53, 1.89]], frontZ: (y: number) => 0.655 - (y - 1.36) * 0.49, rear: [[0.56, 1.43], [0.5, 1.86]], rearZ: (y: number) => -0.515 + (y - 1.32) * 0.115 };
export const build = (file: string, log?: (text: string) => void): Promise<void> => bake(file, nodes, { Carrosserie: 2048, Equipement: 2048, Pneus: 1024, Interieur_cuir: 512, Miroir: 64, Phare_blanc: 128, Feux_stop: 64, Feux_blanc: 64 }, log);
