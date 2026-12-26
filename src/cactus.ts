import * as THREE from 'three';

/**
 * Cactuses made here, of the same family as Pete: ribbed columns with raised arms, and barrels with a flower on top.
 * They join the models of `props.glb` under the same names (`<name>_near`, `<name>_far`), so the scattered things take
 * them as any other: instances, shadows, a trunk one drives into.
 *
 * Sizes are for a scale of 1, and a third of the real plant: what stands as a tree is given a trunk of a tenth of its
 * scale (see props.ts), and a saguaro is thick.
 */

interface Shape { points: number[]; colors: number[]; index: number[] }
interface Arm { at: number; turn: number; reach: number; bend: number; rise: number }

const GREEN = new THREE.Color(0x6c8f47), FLOWER = new THREE.Color(0xf08a24), UP = new THREE.Vector3(0, 1, 0);
const RIB = 0.17; // share of the radius between a rib and the groove beside it

/** A ribbed limb along a path that stays in one upright plane, closed by a round end. `fine`: with its ribs. */
function limb(shape: Shape, path: THREE.Vector3[], across: THREE.Vector3, radius: (t: number) => number, ribs: number, fine: boolean): void {
  const around = fine ? ribs * 2 : Math.max(5, Math.round(ribs * 0.6)), last = path.length - 1;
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
    color.copy(GREEN).multiplyScalar((fine ? (groove ? 0.55 : 1.05) : 0.85) * (0.8 + 0.3 * ring.t));
    shape.colors.push(color.r, color.g, color.b);
  }
  for (let k = 0; k + 1 < rings.length; k++) for (let s = 0; s < around; s++) {
    const a = first + k * around + s, b = first + k * around + (s + 1) % around;
    shape.index.push(a, b, a + around, b, b + around, a + around);
  }
  const top = shape.points.length / 3, tip = end.at.clone().addScaledVector(ahead, end.r * 0.92), under = first + (rings.length - 1) * around;
  shape.points.push(tip.x, tip.y, tip.z);
  color.copy(GREEN).multiplyScalar(fine ? 0.95 : 0.9);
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
  barrel_a: (shape, fine) => barrel(shape, 0, 0, 1, fine),
  barrel_b: (shape, fine) => { barrel(shape, 0.12, 0.05, 1, fine); barrel(shape, -0.3, 0.16, 0.7, fine); barrel(shape, -0.02, -0.34, 0.55, fine); },
};

/** Every cactus, near and far, named as the scattered things expect. */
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
