import * as THREE from 'three';

/**
 * Keep the full set on the CPU between scenery refreshes. The GPU gets one
 * compact list per model, even when the visible instances span many chunks.
 * Only for batches that do not cast into the directional shadow map.
 */
export class InstanceFilter {
  private readonly bounds: THREE.Sphere[] = [];
  private readonly previous: Int32Array;
  private readonly streams: { attribute: THREE.InstancedBufferAttribute; source: Float32Array }[];
  private count = 0;
  private readonly local = new THREE.Sphere();
  private readonly matrix = new THREE.Matrix4();

  constructor(
    private readonly meshes: THREE.InstancedMesh[],
    attributes: THREE.InstancedBufferAttribute[],
    wind: boolean,
  ) {
    const first = meshes[0];
    this.previous = new Int32Array(first.instanceMatrix.count);
    this.streams = [first.instanceMatrix, ...attributes].map(attribute => ({
      attribute, source: new Float32Array(attribute.array.length),
    }));
    const box = new THREE.Box3();
    for (const mesh of meshes) {
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      box.union(mesh.geometry.boundingBox!);
      mesh.frustumCulled = false; // culled per instance below
    }
    box.getBoundingSphere(this.local);
    // The gust shader displaces a tip by at most 0.02 * 6 * hypot(1.5, 0.62) times its height.
    if (wind) this.local.radius += 0.2 * Math.max(Math.abs(box.min.y), Math.abs(box.max.y));
  }

  /** Called after filling the attributes with all placements, before any camera renders. */
  capture(count: number): void {
    this.count = count;
    this.previous.fill(-1, 0, count);
    for (const { attribute, source } of this.streams) {
      source.set(attribute.array.subarray(0, count * attribute.itemSize));
    }
    for (let i = 0; i < count; i++) {
      this.meshes[0].getMatrixAt(i, this.matrix);
      (this.bounds[i] ??= new THREE.Sphere()).copy(this.local).applyMatrix4(this.matrix);
    }
  }

  select(view: THREE.Frustum): void {
    let visible = 0, changed = false;
    for (let i = 0; i < this.count; i++) {
      if (!view.intersectsSphere(this.bounds[i])) continue;
      if (this.previous[visible] !== i) {
        this.previous[visible] = i;
        changed = true;
        for (const { attribute, source } of this.streams) {
          const n = attribute.itemSize;
          for (let j = 0; j < n; j++) attribute.array[visible * n + j] = source[i * n + j];
        }
      }
      visible++;
    }
    for (const mesh of this.meshes) {
      mesh.count = visible;
      mesh.visible = visible > 0;
    }
    if (!changed) return;
    for (const { attribute } of this.streams) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, visible * attribute.itemSize);
      attribute.needsUpdate = true;
    }
  }
}
