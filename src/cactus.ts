import * as THREE from 'three';

/**
 * The plants of the American deserts, made here, of the same family as Pete: ribbed columns with raised arms, barrels
 * with a flower on top, and Joshua trees, whose every branch ends in a ball of daggers.
 * They join the models of `props.glb` under the same names (`<name>_near`, `<name>_far`), so the scattered things take
 * them as any other: instances, shadows, a trunk one drives into.
 *
 * Sizes are for a scale of 1, and a third of the real plant: what stands as a tree is given a trunk of a tenth of its
 * scale (see props.ts), and a saguaro is thick.
 */

interface Shape { points: number[]; colors: number[]; index: number[] }
interface Arm { at: number; turn: number; reach: number; bend: number; rise: number }

const GREEN = new THREE.Color(0x6c8f47), FLOWER = new THREE.Color(0xf08a24), UP = new THREE.Vector3(0, 1, 0);
const BARK = new THREE.Color(0x86705a), LEAF = new THREE.Color(0x7d8c4c), THATCH = new THREE.Color(0xa9966e);
const RIB = 0.17; // share of the radius between a rib and the groove beside it

/** A ribbed limb along a path that stays in one upright plane, closed by a round end. `fine`: with its ribs. */
function limb(shape: Shape, path: THREE.Vector3[], across: THREE.Vector3, radius: (t: number) => number, ribs: number, fine: boolean, tint = GREEN): void {
  const around = fine ? ribs * 2 : Math.max(ribs < 5 ? 4 : 5, Math.round(ribs * 0.6)), last = path.length - 1;
  const tangent = new THREE.Vector3(), other = new THREE.Vector3(), point = new THREE.Vector3(), color = new THREE.Color();
  const rings: { at: THREE.Vector3; side: THREE.Vector3; r: number; t: number }[] = [];
  for (let k = 0; k <= last; k++) {
    tangent.subVectors(path[Math.min(last, k + 1)], path[Math.max(0, k - 1)]).normalize();
    rings.push({ at: path[k].clone(), side: new THREE.Vector3().crossVectors(tangent, across).normalize(), r: radius(k / last), t: k / last });
  }
  // The end: two more rings on a dome, then its top.
  const end = rings[last], ahead = tangent.clone();
  for (const lift of [0.5, 0.86]) rings.push({ at: end.at.clone().addScaledVector(ahead, end.r * lift * 0.9), side: end.side, r: end.r * Math.sqrt(1 - lift * lift), t: 1 });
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
  const leaves = fine ? 22 : 8;
  for (let n = 0; n < leaves; n++) {
    // By the golden angle: no two leaves hide each other.
    aim(Math.acos(1 - 1.5 * (n + 0.5) / leaves), n * 2.39996 + spin);
    heart.copy(at).addScaledVector(way, size * 0.06);
    blade(shape, heart, way, size * (0.78 + 0.22 * Math.sin(n * 12.9898 + spin) ** 2), size * (fine ? 0.085 : 0.19), LEAF, 0.45, 1.15);
  }
  // The shag: three rows of dry leaves folded back along the branch, shorter and shorter.
  const rows = fine ? 3 : 1;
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
    limb(shape, path, new THREE.Vector3().crossVectors(UP, out).normalize(), (t) => thick * (1 - 0.18 * t), 3, fine, BARK);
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

/** By the names scatter.ts gives them. */
const MODELS: Record<string, (shape: Shape, fine: boolean) => void> = {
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
  barrel_a: (shape, fine) => barrel(shape, 0, 0, 1, fine),
  barrel_b: (shape, fine) => { barrel(shape, 0.12, 0.05, 1, fine); barrel(shape, -0.3, 0.16, 0.7, fine); barrel(shape, -0.02, -0.34, 0.55, fine); },
};

/** Every one of them, near and far, named as the scattered things expect. */
export function cactusModels(): THREE.Object3D[] {
  const material = new THREE.MeshStandardMaterial({ name: 'cactus', vertexColors: true, roughness: 0.82, metalness: 0 });
  return Object.entries(MODELS).flatMap(([name, build]) => [true, false].map((fine) => {
    const shape: Shape = { points: [], colors: [], index: [] }, geometry = new THREE.BufferGeometry();
    build(shape, fine);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(shape.points, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(shape.colors, 3));
    geometry.setIndex(shape.index);
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = `${name}_${fine ? 'near' : 'far'}`;
    return mesh;
  }));
}
