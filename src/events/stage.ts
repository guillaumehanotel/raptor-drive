import * as THREE from 'three';
import { kitParts, type Level } from '../kit';
import { beast, type Gait, poseOf, SPECIES, type Species } from './beasts';
import { plain, shape, SHAPE_NAMES, type ShapeName } from './shapes';

const MID = 80, FAR = 230; // m, coarser models from there on
const FIRST = 8; // instances, doubled when needed
const WHITE = [1, 1, 1, 0] as const;
const STILL = [0, 0, 0, 0] as const;

class Batch {
  count = 0;
  private capacity = 0;
  private meshes: THREE.InstancedMesh[] = [];
  private pose: THREE.InstancedBufferAttribute | null = null;
  private tint: THREE.InstancedBufferAttribute | null = null;

  constructor(
    private readonly root: THREE.Group,
    private readonly parts: { geometry: THREE.BufferGeometry; material: THREE.Material; depth?: THREE.Material }[],
    private readonly posed: boolean,
    private readonly shadows: boolean,
  ) {}

  private grow(): void {
    const before = this.meshes, [pose, tint] = [this.pose, this.tint];
    this.capacity = Math.max(FIRST, this.capacity * 2);
    if (this.posed) {
      this.pose = new THREE.InstancedBufferAttribute(new Float32Array(this.capacity * 4), 4).setUsage(THREE.DynamicDrawUsage);
      this.tint = new THREE.InstancedBufferAttribute(new Float32Array(this.capacity * 4), 4).setUsage(THREE.DynamicDrawUsage);
      if (pose) (this.pose.array as Float32Array).set(pose.array);
      if (tint) (this.tint.array as Float32Array).set(tint.array);
    }
    this.meshes = this.parts.map(({ geometry, material, depth }, k) => {
      if (this.posed) {
        const own = new THREE.BufferGeometry();
        for (const [name, attribute] of Object.entries(geometry.attributes)) own.setAttribute(name, attribute);
        own.setIndex(geometry.index);
        own.setAttribute('pose', this.pose!);
        own.setAttribute('tint', this.tint!);
        geometry = own;
      }
      const mesh = new THREE.InstancedMesh(geometry, material, this.capacity);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      if (depth) mesh.customDepthMaterial = depth;
      mesh.castShadow = mesh.receiveShadow = this.shadows;
      if (before[k]) {
        (mesh.instanceMatrix.array as Float32Array).set(before[k].instanceMatrix.array);
        this.root.remove(before[k]);
        before[k].dispose();
      }
      this.root.add(mesh);
      return mesh;
    });
  }

  add(matrix: THREE.Matrix4, pose: readonly number[], tint: readonly number[]): void {
    if (this.count >= this.capacity) this.grow();
    for (const mesh of this.meshes) matrix.toArray(mesh.instanceMatrix.array, this.count * 16);
    if (this.posed) {
      this.pose!.setXYZW(this.count, pose[0], pose[1], pose[2], pose[3]);
      this.tint!.setXYZW(this.count, tint[0], tint[1], tint[2], tint[3]);
    }
    this.count++;
  }

  flush(): void {
    for (const mesh of this.meshes) {
      mesh.count = this.count;
      mesh.visible = this.count > 0;
      if (!this.count) continue;
      mesh.instanceMatrix.clearUpdateRanges();
      mesh.instanceMatrix.addUpdateRange(0, this.count * 16);
      mesh.instanceMatrix.needsUpdate = true;
    }
    if (this.posed && this.count) this.pose!.needsUpdate = this.tint!.needsUpdate = true;
    this.count = 0;
  }
}

/**
 * Whatever the events show. Nothing stays: each actor says again, at each image, what stands where.
 * One draw per kind of thing, whatever their number.
 */
export class Stage {
  readonly root = new THREE.Group();
  readonly eye = new THREE.Vector3();
  /** Nothing is seen beyond. */
  limit = 1200;
  private readonly batches = new Map<string, Batch>();
  private readonly at = new THREE.Vector3();
  private readonly matrix = new THREE.Matrix4();
  private readonly turn = new THREE.Quaternion();
  private readonly euler = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly size = new THREE.Vector3();
  drawn = 0;

  begin(eye: THREE.Vector3, limit: number): void {
    this.eye.copy(eye);
    this.limit = limit;
    this.drawn = 0;
  }

  private batch(key: string, make: () => Batch): Batch {
    let batch = this.batches.get(key);
    if (!batch) this.batches.set(key, batch = make());
    return batch;
  }

  /** Something of the kit. */
  put(name: string, matrix: THREE.Matrix4, finest = 0): void {
    const d = this.at.setFromMatrixPosition(matrix).distanceTo(this.eye);
    if (d > this.limit + 30) return;
    const level: Level = d + finest < MID ? 'near' : d < FAR ? 'mid' : 'far';
    this.batch(`${name}/${level}`, () => new Batch(this.root, kitParts(name, level), false, level === 'near')).add(matrix, STILL, WHITE);
    this.drawn++;
  }

  /** The same, from a place and angles. Pitch: nose down. */
  set(name: string, x: number, y: number, z: number, yaw = 0, pitch = 0, roll = 0, scale = 1): THREE.Matrix4 {
    this.put(name, this.pose(x, y, z, yaw, pitch, roll, scale));
    return this.matrix;
  }

  /** Something drawn by code. `tint`: colour, then light of its own. */
  shape(name: ShapeName, matrix: THREE.Matrix4, pose: readonly number[] = STILL, tint: readonly number[] = WHITE): void {
    const d = this.at.setFromMatrixPosition(matrix).distanceTo(this.eye);
    if (d > this.limit + 30) return;
    const close = d < 60;
    this.batch(`${name}${close ? '' : '-far'}`, () => new Batch(this.root, [{ geometry: shape(name), material: plain }], true, close)).add(matrix, pose, tint);
    this.drawn++;
  }

  /** An animal at one moment of its gait. */
  beast(name: Species, matrix: THREE.Matrix4, gait: Gait, turn: number, tint: readonly number[] = WHITE): void {
    const animal = beast(name), d = this.at.setFromMatrixPosition(matrix).distanceTo(this.eye);
    if (!animal || d > this.limit + 30) return;
    const close = d < 55;
    this.batch(`${name}${close ? '' : '-far'}`, () => new Batch(this.root, [animal.parts[close ? 0 : 1]], true, close)).add(matrix, poseOf(gait, turn, this.gait), tint);
    this.drawn++;
  }
  private readonly gait = [0, 0, 0, 0];

  pose(x: number, y: number, z: number, yaw = 0, pitch = 0, roll = 0, scale: number | THREE.Vector3 = 1): THREE.Matrix4 {
    this.turn.setFromEuler(this.euler.set(pitch, yaw, roll));
    return this.matrix.compose(this.at.set(x, y, z), this.turn, typeof scale === 'number' ? this.size.setScalar(scale) : scale);
  }

  /** High in the sky, beyond the haze: drawn closer and smaller, which looks the same. */
  nearer(matrix: THREE.Matrix4, share = 0.55): THREE.Matrix4 {
    const { elements: e } = matrix, d = this.at.setFromMatrixPosition(matrix).distanceTo(this.eye), most = this.limit * share;
    if (d <= most) return matrix;
    const k = most / d;
    for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) e[i] *= k;
    e[12] = this.eye.x + (e[12] - this.eye.x) * k;
    e[13] = this.eye.y + (e[13] - this.eye.y) * k;
    e[14] = this.eye.z + (e[14] - this.eye.z) * k;
    return matrix;
  }

  flush(): void {
    for (const batch of this.batches.values()) batch.flush();
  }

  /** One of each, drawn behind the loading screen. */
  samples(): THREE.Group {
    const root = new THREE.Group(), matrix = new THREE.Matrix4();
    for (const name of SHAPE_NAMES) for (const shadows of [true, false]) {
      const batch = new Batch(root, [{ geometry: shape(name), material: plain }], true, shadows);
      batch.add(matrix, STILL, WHITE);
      batch.flush();
    }
    for (const name of SPECIES()) for (const k of [0, 1]) {
      const batch = new Batch(root, [beast(name)!.parts[k]], true, !k);
      batch.add(matrix, STILL, WHITE);
      batch.flush();
    }
    return root;
  }
}
