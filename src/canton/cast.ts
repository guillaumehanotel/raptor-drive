import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { wallShadow } from '../architecture/material';
import type { Sheet, Cast } from './mason.worker';

/** Sent by the thread as it is, for the card. */
export function unfold({ arrays, index, sphere: [x, y, z, r] }: Sheet): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  for (const [name, { list, size, whole }] of Object.entries(arrays)) g.setAttribute(name, new THREE.BufferAttribute(list, size, whole));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), r);
  return g;
}
export interface Paints { wall: THREE.Material; plant: THREE.Material }

/** What stops people in a place, cut in squares: each one stands only when somebody comes near, one per image. */
export class Bumps {
  private readonly bodies: (RAPIER.Collider | null)[];
  private readonly body: RAPIER.RigidBody;
  constructor(private readonly world: RAPIER.World, private readonly blocks: Cast['blocks'], at: THREE.Vector3, turn: THREE.Quaternion, private readonly reach = 90) {
    this.bodies = blocks.map(() => null);
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(at.x, at.y, at.z).setRotation(turn));
  }
  /** `near`: in the frame of the place. True when all that is wanted is there. */
  follow(near: THREE.Vector3, all = false): boolean {
    let whole = true, made = 0;
    this.blocks.forEach(({ position, index, box: [x0, z0, x1, z1] }, k) => {
      const gap = Math.hypot(Math.max(0, x0 - near.x, near.x - x1), Math.max(0, z0 - near.z, near.z - z1)), there = this.bodies[k];
      if (!there && gap < this.reach) {
        if (made && !all) { whole = false; return; }
        made++;
        this.bodies[k] = this.world.createCollider(RAPIER.ColliderDesc.trimesh(position, index, RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(0.9), this.body);
      } else if (there && gap > this.reach * 1.4) { this.world.removeCollider(there, false); this.bodies[k] = null; }
    });
    return whole;
  }
  dispose(): void { this.world.removeRigidBody(this.body); }
}

/** One drawing standing in the canton. */
export class Prefab {
  readonly group = new THREE.Group();
  readonly triangles: number;
  bumps: Bumps | null = null;
  private readonly near = new THREE.Vector3();
  constructor(readonly cast: Cast, paints: Paints, at: { x: number; y: number; z: number }, heading: number, shadows: boolean) {
    const { walls, plants } = cast;
    for (const [sheet, material] of [[walls, paints.wall], [plants, paints.plant]] as const) {
      if (!sheet) continue;
      const mesh = new THREE.Mesh(unfold(sheet), material);
      mesh.castShadow = shadows;
      if (material === paints.wall) mesh.customDepthMaterial = wallShadow();
      mesh.receiveShadow = true;
      this.group.add(mesh);
    }
    this.triangles = (walls.index.length + (plants?.index.length ?? 0)) / 3;
    this.group.position.set(at.x, at.y, at.z);
    this.group.rotation.y = heading;
    this.group.updateMatrixWorld(true);
    this.group.traverse((o) => { o.matrixAutoUpdate = false; });
  }
  solidify(world: RAPIER.World): this { this.bumps = new Bumps(world, this.cast.blocks, this.group.position, this.group.quaternion); return this; }
  touch(focus: THREE.Vector3, all = false): boolean { return this.bumps?.follow(this.group.worldToLocal(this.near.copy(focus)), all) ?? true; }
  dispose(): void { this.bumps?.dispose(); this.group.removeFromParent(); this.group.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); }
}
