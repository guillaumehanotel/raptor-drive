import * as THREE from 'three';
import type { Mood } from '../architecture/material';
import type { Packed } from '../architecture/clay/pack';
import { Model } from '../architecture/model';

/** m up to which each of the three models is drawn, the second less far for what is small; the shadows only reach the first two. */
const REACH = [20, 72] as const, SMALL = 5, SOON = 52, SHADED = 44;
interface Kind { places: Float32Array; middle: THREE.Vector3; radius: number; /** What stops people, of one of them. */ hull: Packed['hull']; levels: THREE.InstancedMesh[][] }
const frustum = new THREE.Frustum(), view = new THREE.Matrix4(), ball = new THREE.Sphere();

/** What a town has by the hundred: only what is before the eye is drawn, each copy with the model its distance asks for. */
export class Throng {
  readonly group = new THREE.Group();
  private readonly kinds: Kind[] = [];
  private readonly seen = new THREE.Matrix4();
  triangles = 0;
  /** What stands behind something large, for that eye: neither drawn nor sent. */
  hidden: ((eye: THREE.Vector3, x: number, z: number) => boolean) | null = null;

  constructor(private readonly mood: Mood, private readonly materials: { wall: THREE.Material; plant: THREE.Material }) {}

  /** `models`: close, away, on the skyline. */
  add(models: readonly Packed[], places: readonly THREE.Matrix4[]): void {
    if (!places.length) return;
    const list = new Float32Array(places.length * 16);
    places.forEach((at, k) => at.toArray(list, k * 16));
    let sphere = new THREE.Sphere();
    const levels = models.map((packed, level) => (new Model(packed, this.mood, this.materials).group.children as THREE.Mesh[]).map((mesh, part) => {
      if (!level && !part) sphere = mesh.geometry.boundingSphere!.clone();
      const some = new THREE.InstancedMesh(mesh.geometry, mesh.material, places.length);
      some.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      some.frustumCulled = false; some.count = 0; some.castShadow = level < 2; some.receiveShadow = true;
      this.group.add(some);
      return some;
    }));
    this.kinds.push({ places: list, middle: sphere.center, radius: sphere.radius * 1.15, hull: models[0].hull, levels });
  }

  /** For what makes them solid around whoever goes by: bumps.ts. */
  get solids(): readonly Pick<Kind, 'places' | 'radius' | 'hull'>[] { return this.kinds; }

  /** Once per image; does nothing while the eye rests. */
  update(camera: THREE.Camera): void {
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (this.seen.equals(view)) return;
    this.seen.copy(view);
    frustum.setFromProjectionMatrix(view);
    const eye = camera.position;
    this.triangles = 0;
    for (const { places, middle, radius, levels } of this.kinds) {
      const last = radius < SMALL ? SOON : REACH[1];
      for (const parts of levels) for (const mesh of parts) mesh.count = 0;
      for (let k = 0; k < places.length; k += 16) {
        const x = places[k + 12], y = places[k + 13] + middle.y, z = places[k + 14], away = Math.hypot(x - eye.x, y - eye.y, z - eye.z);
        ball.center.set(x, y, z); ball.radius = radius;
        const unseen = !frustum.intersectsSphere(ball) || !!this.hidden?.(eye, x, z);
        if (away > SHADED && unseen) continue;
        // Out of sight, only its shadow may show: the second model casts the same one.
        const near = away - radius * 0.6, level = near < REACH[0] && !unseen ? 0 : near < last ? 1 : 2;
        for (const mesh of levels[level]) { const to = mesh.instanceMatrix.array, at = mesh.count++ * 16; for (let c = 0; c < 16; c++) to[at + c] = places[k + c]; }
      }
      for (const parts of levels) for (const mesh of parts) {
        const { instanceMatrix, count } = mesh;
        mesh.visible = count > 0;
        if (!count) continue;
        instanceMatrix.clearUpdateRanges(); instanceMatrix.addUpdateRange(0, count * 16); instanceMatrix.needsUpdate = true;
        this.triangles += (mesh.geometry.index!.count / 3) * count;
      }
    }
  }
}
