import * as THREE from 'three';
import type { Motion } from './anatomy';
import { skeleton, type Blueprint } from './blueprint';
import { materials } from './paint';

const IDENTITY = new THREE.Matrix4();

/** One creature of the Chiendent in the scene: its own bones, the meshes of its genome. */
export class Body {
  readonly root = new THREE.Group();
  readonly skeleton: THREE.Skeleton;
  readonly near: THREE.SkinnedMesh;
  readonly mid: THREE.SkinnedMesh;

  constructor(readonly blueprint: Blueprint) {
    const look = materials();
    this.skeleton = skeleton(blueprint);
    this.root.add(this.skeleton.bones[0]);
    this.near = this.skin(blueprint.near, look.near);
    this.mid = this.skin(blueprint.mid, look.far);
    this.mid.visible = false;
    this.root.userData.blueprint = blueprint;
  }

  private skin(geometry: THREE.BufferGeometry, material: THREE.Material): THREE.SkinnedMesh {
    const mesh = new THREE.SkinnedMesh(geometry, material);
    mesh.bind(this.skeleton, IDENTITY);
    // Without it, three.js would measure every vertex of every creature, every image.
    mesh.boundingSphere = this.blueprint.sphere;
    this.root.add(mesh);
    return mesh;
  }

  private readonly held: { q: THREE.Quaternion; p: THREE.Vector3 }[] = [];

  /** Keeps the pose it has now, to leave it smoothly. */
  hold(): void {
    const { bones } = this.skeleton;
    for (let i = 0; i < bones.length; i++) {
      const kept = this.held[i] ??= { q: new THREE.Quaternion(), p: new THREE.Vector3() };
      kept.q.copy(bones[i].quaternion);
      kept.p.copy(bones[i].position);
    }
  }

  /** What it is doing right now, onto its bones. `keep`: 0..1, how much of the pose held is still in it. */
  pose(motion: Motion, keep = 0): void {
    const { species, genome, poser } = this.blueprint, { bones } = this.skeleton;
    species.pose(poser, genome, motion);
    poser.apply(bones);
    if (keep > 0 && this.held.length) for (let i = 0; i < bones.length; i++) {
      bones[i].quaternion.slerp(this.held[i].q, keep);
      bones[i].position.lerp(this.held[i].p, keep);
    }
  }

  dispose(): void {
    this.skeleton.dispose();
  }
}
