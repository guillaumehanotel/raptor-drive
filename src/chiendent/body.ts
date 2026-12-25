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

  /** What it is doing right now, onto its bones. */
  pose(motion: Motion): void {
    const { species, genome, poser } = this.blueprint;
    species.pose(poser, genome, motion);
    poser.apply(this.skeleton.bones);
  }

  dispose(): void {
    this.skeleton.dispose();
  }
}
