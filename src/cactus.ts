import * as THREE from 'three';
import { blight, crystal, irrigation } from './desert-relics';

/**
 * The plants of the American deserts, made here, of the same family as Pete: ribbed columns with raised arms, barrels
 * with a flower on top, and Joshua trees, whose every branch ends in a ball of daggers. And the dead trees of the
 * pans, which are of every desert.
 * They join the models of `props.glb` under the same names (`<name>_near`, `<name>_far`), so the scattered things take
 * them as any other: instances, shadows, a trunk one drives into. Trees and relics have a third copy, `<name>_distant`: what is
 * left of them at a few hundred metres, a few dozen triangles that keep the outline.
 *
 * Sizes are for a scale of 1, and a third of the real plant: what stands as a tree is given a trunk of a tenth of its
 * scale (see props.ts), and a saguaro is thick.
 */

export interface Shape { points: number[]; colors: number[]; index: number[] }
interface Arm { at: number; turn: number; reach: number; bend: number; rise: number }

const GREEN = new THREE.Color(0x6c8f47), FLOWER = new THREE.Color(0xf08a24), UP = new THREE.Vector3(0, 1, 0);
const BARK = new THREE.Color(0x86705a), LEAF = new THREE.Color(0x7d8c4c), THATCH = new THREE.Color(0xa9966e);
const RIB = 0.17; // share of the radius between a rib and the groove beside it
const SILHOUETTES = /^(saguaro|joshua|snag|blight|irrigation|crystal)/;
/** Set while the third copy of a tree is drawn: straight wood of three or four sides, a few blades for a head. */
let distant = false;

/** A ribbed limb along a path that stays in one upright plane, closed by a round end. `fine`: with its ribs. */
function limb(shape: Shape, path: THREE.Vector3[], across: THREE.Vector3, radius: (t: number) => number, ribs: number, fine: boolean, tint = GREEN): void {
  if (distant) path = path.length > 3 ? [path[0], path[path.length >> 1], path[path.length - 1]] : [path[0], path[path.length - 1]];
  const around = fine ? ribs * 2 : distant ? (ribs < 5 ? 3 : 4) : Math.max(ribs < 5 ? 4 : 5, Math.round(ribs * 0.6)), last = path.length - 1;
  const tangent = new THREE.Vector3(), other = new THREE.Vector3(), point = new THREE.Vector3(), color = new THREE.Color();
  const rings: { at: THREE.Vector3; side: THREE.Vector3; r: number; t: number }[] = [];
  for (let k = 0; k <= last; k++) {
    tangent.subVectors(path[Math.min(last, k + 1)], path[Math.max(0, k - 1)]).normalize();
    rings.push({ at: path[k].clone(), side: new THREE.Vector3().crossVectors(tangent, across).normalize(), r: radius(k / last), t: k / last });
  }
  // The end: two more rings on a dome, then its top.
  const end = rings[last], ahead = tangent.clone();
  for (const lift of distant ? [] : [0.5, 0.86]) rings.push({ at: end.at.clone().addScaledVector(ahead, end.r * lift * 0.9), side: end.side, r: end.r * Math.sqrt(1 - lift * lift), t: 1 });
  const first = shape.points.length / 3;
  for (const ring of rings) for (let s = 0; s < around; s++) {
    const a = (s / around) * Math.PI * 2, groove = fine && s % 2 === 1;
    other.copy(across).multiplyScalar(Math.cos(a)).addScaledVector(ring.side, Math.sin(a));
    point.copy(ring.at).addScaledVector(other, ring.r * (fine ? (groove ? 1 - RIB : 1 + RIB * 0.4) : 1));
    shape.points.push(point.x, point.y, point.z);
    // Grooves stay in the shade, the foot is dusty, the top is younger and paler.
    color.copy(tint).multiplyScalar((fine ? (groove ? 0.55 : 1.05) : 0.85) * (0.8 + 0.3 * ring.t));
    shape.colors.push(color.r, color.g, color.b);
  }
  for (let k = 0; k + 1 < rings.length; k++) for (let s = 0; s < around; s++) {
    const a = first + k * around + s, b = first + k * around + (s + 1) % around;
    shape.index.push(a, b, a + around, b, b + around, a + around);
  }
  const top = shape.points.length / 3, tip = end.at.clone().addScaledVector(ahead, end.r * 0.92), under = first + (rings.length - 1) * around;
  shape.points.push(tip.x, tip.y, tip.z);
  color.copy(tint).multiplyScalar(fine ? 0.95 : 0.9);
  shape.colors.push(color.r, color.g, color.b);
  for (let s = 0; s < around; s++) shape.index.push(under + s, under + (s + 1) % around, top);
}

/** A few petals lying open on a top. */
function flower(shape: Shape, at: THREE.Vector3, size: number): void {
  const first = shape.points.length / 3;
  shape.points.push(at.x, at.y + size * 0.25, at.z);
  shape.colors.push(FLOWER.r * 0.7, FLOWER.g * 0.6, FLOWER.b * 0.5);
  for (let n = 0; n < 10; n++) {
    const a = (n / 10) * Math.PI * 2, r = size * (n % 2 ? 0.45 : 1);
    shape.points.push(at.x + Math.cos(a) * r, at.y + size * (n % 2 ? 0.2 : 0.42), at.z + Math.sin(a) * r);
    shape.colors.push(FLOWER.r, FLOWER.g, FLOWER.b);
  }
  for (let n = 0; n < 10; n++) shape.index.push(first, first + 1 + (n + 1) % 10, first + 1 + n);
}

function saguaro(shape: Shape, height: number, girth: number, arms: Arm[], fine: boolean): void {
  // The trunk: a little thicker halfway up, a hair off the plumb line.
  const trunk = [-0.12, 0.12, 0.3, 0.5, 0.72, 0.9, 1].map((t) => new THREE.Vector3(0.02 * height * t * t, (height - girth) * t, 0.012 * height * t));
  limb(shape, trunk, new THREE.Vector3(1, 0, 0), (t) => girth * (0.92 + 0.26 * t * (1 - t) * 4 * 0.5 - 0.06 * t), 11, fine);
  for (const { at, turn, reach, bend, rise } of arms) {
    // Out of the trunk, an elbow, then straight up: every arm ends on the sky.
    const out = new THREE.Vector3(Math.cos(turn), 0, Math.sin(turn)), path = [new THREE.Vector3(0, at, 0), out.clone().multiplyScalar(reach - bend).setY(at)];
    for (const angle of [30, 60, 90]) {
      const a = (angle * Math.PI) / 180;
      path.push(out.clone().multiplyScalar(reach - bend + bend * Math.sin(a)).setY(at + bend - bend * Math.cos(a)));
    }
    for (const t of [0.4, 0.75, 1]) path.push(out.clone().multiplyScalar(reach).setY(at + bend + rise * t));
    // Pinched where it leaves the trunk.
    limb(shape, path, new THREE.Vector3().crossVectors(UP, out).normalize(), (t) => girth * (0.5 + 0.24 * Math.min(1, t * 4) - 0.04 * t), 8, fine);
  }
}

function barrel(shape: Shape, x: number, z: number, size: number, fine: boolean): void {
  const tall = 0.42 * size, wide = 0.3 * size;
  const path = [-0.15, 0.1, 0.35, 0.6, 0.8].map((t) => new THREE.Vector3(x, tall * t, z));
  limb(shape, path, new THREE.Vector3(1, 0, 0), (t) => wide * (0.72 + 0.28 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5)), 12, fine);
  if (fine) flower(shape, new THREE.Vector3(x, tall * 0.8 + wide * 0.86, z), 0.075 * size);
}

const left = new THREE.Vector3(), over = new THREE.Vector3(), shade = new THREE.Color();
/** A stiff leaf from `heart` along `way`, `half` wide at its foot: a thin pyramid of three faces, `dark` at the foot and `pale` at the tip. */
function blade(shape: Shape, heart: THREE.Vector3, way: THREE.Vector3, length: number, half: number, tint: THREE.Color, dark: number, pale: number): void {
  left.crossVectors(way, Math.abs(way.y) < 0.9 ? UP : new THREE.Vector3(1, 0, 0)).normalize();
  over.crossVectors(way, left);
  const first = shape.points.length / 3;
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2, c = Math.cos(a) * half, s = Math.sin(a) * half;
    shape.points.push(heart.x + left.x * c + over.x * s, heart.y + left.y * c + over.y * s, heart.z + left.z * c + over.z * s);
    shade.copy(tint).multiplyScalar(dark);
    shape.colors.push(shade.r, shade.g, shade.b);
  }
  shape.points.push(heart.x + way.x * length, heart.y + way.y * length, heart.z + way.z * length);
  shade.copy(tint).multiplyScalar(pale);
  shape.colors.push(shade.r, shade.g, shade.b);
  for (let k = 0; k < 3; k++) shape.index.push(first + k, first + (k + 1) % 3, first + 3);
}

/**
 * The end of a branch of a Joshua tree: a ball of daggers, spread from straight ahead to a little backwards, and the
 * dry leaves of other years hanging down the wood, which make it shaggy. From afar, a few thick blades.
 */
function rosette(shape: Shape, at: THREE.Vector3, ahead: THREE.Vector3, size: number, spin: number, fine: boolean): void {
  const one = new THREE.Vector3().crossVectors(ahead, Math.abs(ahead.y) < 0.9 ? UP : new THREE.Vector3(1, 0, 0)).normalize(), two = new THREE.Vector3().crossVectors(ahead, one);
  const way = new THREE.Vector3(), heart = new THREE.Vector3();
  const aim = (tilt: number, turn: number) => way.copy(ahead).multiplyScalar(Math.cos(tilt)).addScaledVector(one, Math.sin(tilt) * Math.cos(turn)).addScaledVector(two, Math.sin(tilt) * Math.sin(turn));
  const leaves = fine ? 22 : distant ? 4 : 8;
  for (let n = 0; n < leaves; n++) {
    // By the golden angle: no two leaves hide each other.
    aim(Math.acos(1 - 1.5 * (n + 0.5) / leaves), n * 2.39996 + spin);
    heart.copy(at).addScaledVector(way, size * 0.06);
    blade(shape, heart, way, size * (0.78 + 0.22 * Math.sin(n * 12.9898 + spin) ** 2), size * (fine ? 0.085 : distant ? 0.3 : 0.19), LEAF, 0.45, 1.15);
  }
  // The shag: three rows of dry leaves folded back along the branch, shorter and shorter.
  const rows = fine ? 3 : distant ? 0 : 1;
  for (let row = 0; row < rows; row++) for (let n = 0; n < (fine ? 6 : 4); n++) {
    aim(2.45 + 0.12 * row + 0.25 * Math.sin(n * 7.1 + row), n * (Math.PI * 2 / (fine ? 6 : 4)) + row * 0.5 + spin * 1.7);
    heart.copy(at).addScaledVector(ahead, -size * (0.2 + 0.42 * row));
    blade(shape, heart, way, size * (0.72 - 0.1 * row), size * (fine ? 0.11 : 0.2), THATCH, 1, 0.72);
  }
}

/**
 * A Joshua tree: a thick shaggy trunk that forks, each branch leaving it on a wide lean and turning up, each end a
 * ball of daggers. Drawn with its features pushed, as everything of Pete's family: stout wood, large heads.
 */
function joshua(shape: Shape, seed: number, height: number, girth: number, forks: number, fine: boolean): void {
  let draws = seed;
  const draw = (): number => { const v = Math.sin(++draws * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const grow = (from: THREE.Vector3, turn: number, lean: number, length: number, thick: number, more: number): void => {
    const out = new THREE.Vector3(Math.cos(turn), 0, Math.sin(turn)), path = [from.clone()], at = from.clone(), steps = fine ? 4 : 2;
    for (let k = 1; k <= steps; k++) {
      // An elbow: out first, then up.
      const tilt = lean * (1 - 0.85 * smooth((k - 0.5) / steps));
      at.addScaledVector(out, Math.sin(tilt) * length / steps).setY(at.y + Math.cos(tilt) * length / steps);
      path.push(at.clone());
    }
    limb(shape, path, new THREE.Vector3().crossVectors(UP, out).normalize(), (t) => thick * (1 - 0.18 * t), thick > 0.13 ? 6 : 3, fine, BARK); // (old wood is furrowed)
    const end = path[steps], ahead = end.clone().sub(path[steps - 1]).normalize();
    if (more <= 0) return rosette(shape, end.clone().addScaledVector(ahead, thick * 0.4), ahead, 0.2 + thick * 1.5, draw() * 6.28, fine);
    const branches = draw() < 0.3 ? 3 : 2, first = draw() * Math.PI * 2;
    for (let n = 0; n < branches; n++) {
      grow(end.clone().addScaledVector(ahead, -thick * 0.5), first + (n / branches) * Math.PI * 2 + (draw() - 0.5) * 0.9, 0.85 + 0.5 * draw(), length * (0.52 + 0.24 * draw()), thick * 0.82, more - 1 - (more > 1 && draw() < 0.25 ? 1 : 0));
    }
  };
  grow(new THREE.Vector3(0, -0.06 * height, 0), draw() * 6.28, 0.06 + 0.12 * draw(), height * (forks ? 0.46 : 0.8), girth, forks);
}
const smooth = (t: number) => t * t * (3 - 2 * t);

const DEADWOOD = new THREE.Color(0x6b5a4c);
/**
 * A dead tree, as they stand on the pans the water left: a stout trunk that splits low into crooked limbs, each of
 * them splitting again and ending in a point. No leaf and no bark: wood the sun has bleached or burnt, furrowed along
 * its grain. `spread`: how far its limbs lean out, in radians.
 */
function snag(shape: Shape, seed: number, height: number, girth: number, forks: number, spread: number, fine: boolean): void {
  let draws = seed;
  const draw = (): number => { const v = Math.sin(++draws * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const grow = (from: THREE.Vector3, turn: number, lean: number, length: number, thick: number, more: number): void => {
    const out = new THREE.Vector3(Math.cos(turn), 0, Math.sin(turn)), path = [from.clone()], at = from.clone(), steps = fine ? 5 : 3;
    // Crooked: it leans out, straightens, leans again.
    const kink = (draw() - 0.5) * 1.3, twigs = more <= (distant ? 1 : 0); // (from afar the twigs are not there: the limbs that bore them end in a point)
    for (let k = 1; k <= steps; k++) {
      const t = (k - 0.5) / steps, tilt = lean * (1 - 0.45 * smooth(t)) + kink * Math.sin(t * Math.PI * 2) * 0.45;
      at.addScaledVector(out, Math.sin(tilt) * length / steps).setY(at.y + Math.cos(tilt) * length / steps);
      path.push(at.clone());
    }
    limb(shape, path, new THREE.Vector3().crossVectors(UP, out).normalize(), (t) => thick * (twigs ? 1 - 0.86 * t : 1 - 0.3 * t), thick > 0.07 ? 6 : 3, fine, DEADWOOD);
    if (twigs) return;
    const end = path[steps], ahead = end.clone().sub(path[steps - 1]).normalize(), branches = draw() < 0.4 ? 3 : 2, first = draw() * Math.PI * 2;
    for (let n = 0; n < branches; n++) {
      grow(end.clone().addScaledVector(ahead, -thick * 0.4), first + (n / branches) * Math.PI * 2 + (draw() - 0.5) * 0.9, spread * (0.65 + 0.7 * draw()), length * (0.6 + 0.3 * draw()), thick * 0.62, more - 1);
    }
  };
  grow(new THREE.Vector3(0, -0.06 * height, 0), draw() * 6.28, 0.05 + 0.2 * draw(), height * 0.36, girth, forks);
}

const CLAY = new THREE.Color(0xa87850), STRAW = new THREE.Color(0xd6b25a);
interface Spire { x: number; z: number; height: number; girth: number; lean: number; turn: number }

/**
 * A termite mound of the red deserts: spires of baked earth, fluted by the rain, the tall one a little off the plumb
 * line and lesser ones against its foot. It is made of the ground it stands on, and takes its colour (see props.ts).
 */
function mound(shape: Shape, spires: Spire[], fine: boolean): void {
  for (const { x, z, height, girth, lean, turn } of spires) {
    const out = new THREE.Vector3(Math.cos(turn), 0, Math.sin(turn));
    const path = [-0.1, 0.07, 0.22, 0.4, 0.58, 0.75, 0.9].map((t) => new THREE.Vector3(x, height * t, z).addScaledVector(out, lean * height * t * t));
    // Wide at the foot, pinched here and there, and a blunt point.
    limb(shape, path, new THREE.Vector3().crossVectors(UP, out).normalize(), (t) => girth * (1.3 - 0.98 * t ** 0.75 + 0.1 * Math.sin(t * 8 + turn * 3)), 7, fine, CLAY);
  }
}

const LIME = new THREE.Color(0xe6dccb);
/**
 * A concretion of the salt lakes: towers of salt and lime that grew around a spring under the water, and stand in the
 * dry now. Knobbly, stacked, never plumb; paler than the crust it stands on, ringed with the ochre of its layers.
 */
function tufa(shape: Shape, spires: Spire[], fine: boolean, ribs = 10): void {
  for (const { x, z, height, girth, lean, turn } of spires) {
    const out = new THREE.Vector3(Math.cos(turn), 0, Math.sin(turn));
    const path = [-0.08, 0.05, 0.16, 0.28, 0.4, 0.52, 0.64, 0.76, 0.88, 0.97].map((t) => new THREE.Vector3(x, height * t, z).addScaledVector(out, lean * height * (t * t + 0.12 * Math.sin(t * 9 + turn))));
    const from = shape.colors.length;
    limb(shape, path, new THREE.Vector3().crossVectors(UP, out).normalize(), (t) => girth * (1.15 - 0.78 * t ** 0.9) * (1 + 0.18 * Math.sin(t * 13 + turn * 5) + 0.11 * Math.sin(t * 29 + turn)), ribs, fine, LIME);
    // It grew by layers: rings of ochre where the spring ran with iron, most of them near the foot, and a rusty skirt.
    for (let k = from; k < shape.colors.length; k += 3) {
      const t = Math.max(0, shape.points[k + 1] / height), ring = 0.5 + 0.5 * Math.sin(t * 31 + turn * 7), rust = (1 - smooth(Math.min(1, Math.max(0, (t - 0.05) / 0.55)))) * 0.75 + 0.3 * ring * ring * (1 - 0.6 * t);
      shape.colors[k] *= 1 - 0.14 * rust; shape.colors[k + 1] *= 1 - 0.36 * rust; shape.colors[k + 2] *= 1 - 0.55 * rust;
    }
  }
}

/** A hummock of spinifex: a dome of stiff golden blades, the grass of the red deserts. */
function hummock(shape: Shape, seed: number, width: number, fine: boolean): void {
  const leaves = fine ? 44 : 12, way = new THREE.Vector3(), heart = new THREE.Vector3();
  for (let n = 0; n < leaves; n++) {
    const tilt = Math.acos(1 - 0.93 * (n + 0.5) / leaves), turn = n * 2.39996 + seed, dice = Math.sin(n * 12.9898 + seed * 78.233) ** 2;
    way.set(Math.cos(turn) * Math.sin(tilt), Math.cos(tilt), Math.sin(turn) * Math.sin(tilt));
    heart.set(way.x * width * 0.16, -0.02 * width, way.z * width * 0.16);
    blade(shape, heart, way, width * (0.5 + 0.32 * dice), width * (fine ? 0.04 : 0.1), STRAW, 0.42, 1.12);
  }
}

/** By the names scatter.ts gives them. */
const MODELS: Record<string, (shape: Shape, fine: boolean, detail: 0 | 1 | 2) => void> = {
  saguaro_a: (shape, fine) => saguaro(shape, 2.3, 0.105, [
    { at: 0.95, turn: 0.3, reach: 0.37, bend: 0.15, rise: 0.78 },
    { at: 1.28, turn: 3.75, reach: 0.33, bend: 0.14, rise: 0.46 },
  ], fine),
  saguaro_b: (shape, fine) => saguaro(shape, 1.5, 0.115, [], fine),
  saguaro_c: (shape, fine) => saguaro(shape, 2.65, 0.11, [
    { at: 0.9, turn: 5.2, reach: 0.4, bend: 0.16, rise: 1.05 },
    { at: 1.2, turn: 2.2, reach: 0.34, bend: 0.14, rise: 0.4 },
    { at: 1.55, turn: 0.6, reach: 0.31, bend: 0.13, rise: 0.62 },
  ], fine),
  saguaro_d: (shape, fine) => saguaro(shape, 1.95, 0.108, [{ at: 1.05, turn: 1.4, reach: 0.34, bend: 0.14, rise: 0.3 }], fine),
  joshua_a: (shape, fine) => joshua(shape, 3, 2.3, 0.14, 3, fine),
  joshua_b: (shape, fine) => joshua(shape, 11, 2, 0.125, 2, fine),
  joshua_c: (shape, fine) => joshua(shape, 24, 1.75, 0.118, 2, fine),
  joshua_d: (shape, fine) => joshua(shape, 37, 1.35, 0.108, 1, fine),
  joshua_e: (shape, fine) => joshua(shape, 52, 0.95, 0.1, 0, fine),
  // (The ancient one: a trunk as thick as a truck is wide, and a wide crown.)
  joshua_f: (shape, fine) => joshua(shape, 71, 2.7, 0.19, 3, fine),
  snag_a: (shape, fine) => snag(shape, 5, 2.2, 0.15, 3, 1, fine),
  snag_b: (shape, fine) => snag(shape, 19, 1.9, 0.13, 2, 0.8, fine),
  snag_c: (shape, fine) => snag(shape, 33, 1.5, 0.14, 2, 1.2, fine),
  // (What is left of a giant: a trunk two men could not circle, limbs as thick as trees.)
  snag_d: (shape, fine) => snag(shape, 47, 2.6, 0.22, 3, 0.9, fine),
  barrel_a: (shape, fine) => barrel(shape, 0, 0, 1, fine),
  barrel_b: (shape, fine) => { barrel(shape, 0.12, 0.05, 1, fine); barrel(shape, -0.3, 0.16, 0.7, fine); barrel(shape, -0.02, -0.34, 0.55, fine); },
  mound_a: (shape, fine) => mound(shape, [{ x: 0, z: 0, height: 1, girth: 0.2, lean: 0.07, turn: 0.6 }], fine),
  mound_b: (shape, fine) => mound(shape, [
    { x: 0, z: 0, height: 1, girth: 0.21, lean: 0.05, turn: 2.2 }, { x: 0.2, z: 0.08, height: 0.56, girth: 0.14, lean: 0.12, turn: 0.3 }, { x: -0.1, z: -0.2, height: 0.36, girth: 0.12, lean: 0.1, turn: 4.4 },
  ], fine),
  mound_c: (shape, fine) => mound(shape, [{ x: 0, z: 0, height: 0.62, girth: 0.3, lean: 0.03, turn: 1.1 }, { x: 0.24, z: -0.1, height: 0.4, girth: 0.17, lean: 0.14, turn: 5.6 }], fine),
  tufa_a: (shape, fine) => tufa(shape, [
    { x: 0, z: 0, height: 1, girth: 0.2, lean: 0.06, turn: 0.9 }, { x: 0.24, z: 0.1, height: 0.55, girth: 0.15, lean: 0.1, turn: 2.8 }, { x: -0.16, z: 0.2, height: 0.34, girth: 0.13, lean: 0.08, turn: 4.9 },
  ], fine),
  tufa_b: (shape, fine) => tufa(shape, [
    { x: -0.1, z: 0, height: 1, girth: 0.17, lean: 0.1, turn: 3.4 }, { x: 0.16, z: -0.06, height: 0.78, girth: 0.16, lean: 0.09, turn: 0.2 }, { x: 0.05, z: 0.24, height: 0.3, girth: 0.14, lean: 0.05, turn: 1.7 },
  ], fine),
  tufa_c: (shape, fine) => tufa(shape, [
    { x: 0, z: 0, height: 0.5, girth: 0.3, lean: 0.03, turn: 1.3 }, { x: 0.3, z: 0.12, height: 0.36, girth: 0.16, lean: 0.12, turn: 0.4 },
    { x: -0.26, z: -0.14, height: 0.28, girth: 0.15, lean: 0.1, turn: 3.9 }, { x: 0.02, z: -0.3, height: 0.2, girth: 0.13, lean: 0.06, turn: 5.5 },
  ], fine),
  // (The colossus of a field: a tower as high as a house of several floors, lesser ones against its foot.)
  tufa_d: (shape, fine) => tufa(shape, [
    { x: 0, z: 0, height: 1, girth: 0.17, lean: 0.07, turn: 2.1 }, { x: 0.2, z: 0.06, height: 0.7, girth: 0.13, lean: 0.1, turn: 0.5 }, { x: -0.12, z: 0.17, height: 0.46, girth: 0.12, lean: 0.12, turn: 4.2 },
    { x: -0.16, z: -0.14, height: 0.3, girth: 0.11, lean: 0.08, turn: 3.3 }, { x: 0.1, z: -0.2, height: 0.22, girth: 0.1, lean: 0.05, turn: 5.6 },
  ], fine, 14),
  spinifex_a: (shape, fine) => hummock(shape, 1, 1, fine),
  spinifex_b: (shape, fine) => { hummock(shape, 4, 0.8, fine); hummock(shape, 9, 0.55, fine); },
  irrigation_a: (shape, _, detail) => irrigation(shape, false, detail),
  irrigation_b: (shape, _, detail) => irrigation(shape, true, detail),
  blight_a: (shape, _, detail) => blight(shape, false, detail),
  blight_b: (shape, _, detail) => blight(shape, true, detail),
  crystal_a: (shape, _, detail) => crystal(shape, detail),
};

/** Every one of them, named as the scattered things expect. */
export function cactusModels(): THREE.Object3D[] {
  const material = new THREE.MeshStandardMaterial({ name: 'cactus', vertexColors: true, roughness: 0.82, metalness: 0 });
  // Props selects the wind shader by material name. Only these two tufts bend.
  const grass = material.clone();
  grass.name = 'spinifex';
  // (Named as a stone is: props.ts gives it the colour of the ground at its foot.)
  const earth = new THREE.MeshStandardMaterial({ name: 'mound', vertexColors: true, roughness: 1, metalness: 0 });
  return Object.entries(MODELS).flatMap(([name, build]) => (SILHOUETTES.test(name) ? ['near', 'far', 'distant'] : ['near', 'far']).map((level) => {
    const shape: Shape = { points: [], colors: [], index: [] }, geometry = new THREE.BufferGeometry();
    distant = level === 'distant';
    build(shape, level === 'near', level === 'near' ? 2 : distant ? 0 : 1);
    distant = false;
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(shape.points, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(shape.colors, 3));
    geometry.setIndex(shape.index);
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    const mesh = new THREE.Mesh(geometry, name.startsWith('mound') ? earth : name.startsWith('spinifex') ? grass : material);
    mesh.name = `${name}_${level}`;
    return mesh;
  }));
}
