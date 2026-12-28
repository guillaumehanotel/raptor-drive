import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { Mood, plantMaterial, wallMaterial } from './material';
import type { Built, Drawn } from './clay/pack';
import { KIND } from './mesh';
import { grainOf } from './skins';

const GRAINED = [KIND.wood, KIND.straw];
/** What comes out of a file is in bytes already. */
const bytes = (list: ArrayLike<number>) => (list instanceof Uint8Array ? list : Uint8Array.from(list, (v) => Math.max(0, Math.min(255, Math.round(v * 255)))));
function geometry(channel: Drawn): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(channel.position), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(channel.normal instanceof Int8Array ? channel.normal : Int8Array.from(channel.normal, (v) => Math.round(v * 127)), 3, true));
  g.setAttribute('tint', new THREE.BufferAttribute(bytes(channel.tint), 4, true));
  g.setAttribute('traits', new THREE.BufferAttribute(bytes(channel.traits), 4, true));
  g.setAttribute('cavity', new THREE.BufferAttribute(bytes(channel.cavity), 1, true));
  if (!channel.root.length) g.setAttribute('grain', new THREE.BufferAttribute(grainOf(channel.position, channel.traits instanceof Uint8Array ? Float32Array.from(channel.traits, (v) => v / 255) : channel.traits, channel.index, channel.marks, GRAINED), 4, true));
  if (channel.root.length) g.setAttribute('root', new THREE.BufferAttribute(Float32Array.from(channel.root), 4));
  g.setIndex(channel.count > 65535 ? new THREE.BufferAttribute(Uint32Array.from(channel.index), 1) : new THREE.BufferAttribute(Uint16Array.from(channel.index), 1));
  g.computeBoundingSphere();
  return g;
}

/** What a builder drew, now or in a file (clay/pack.ts), ready to be seen and bumped into. */
export class Model {
  readonly group = new THREE.Group();
  readonly materials: THREE.Material[] = [];
  private body: RAPIER.RigidBody | null = null;
  private readonly hull: { position: Float32Array; index: Uint32Array };

  constructor(readonly builder: Built, readonly mood: Mood, materials?: { wall: THREE.Material; plant: THREE.Material }) {
    const wall = materials?.wall ?? wallMaterial(mood);
    this.materials.push(wall);
    const walls = new THREE.Mesh(geometry(builder.solid), wall);
    walls.castShadow = walls.receiveShadow = true;
    this.group.add(walls);
    if (builder.plants.count) {
      const plant = materials?.plant ?? plantMaterial(mood), leaves = new THREE.Mesh(geometry(builder.plants), plant);
      this.materials.push(plant);
      leaves.castShadow = leaves.receiveShadow = true;
      this.group.add(leaves);
    }
    this.hull = { position: Float32Array.from(builder.hull.position), index: Uint32Array.from(builder.hull.index) };
  }

  /** The light under its roofs. `ground`: height of the land, in the frame of the model. */
  bake(ground?: (x: number, z: number) => number, cell?: number): Promise<void> { return this.mood.bake(this.builder.solid.position, this.builder.solid.index, this.builder.lamps, ground, cell); }

  /** Stops people and wheels, where the group stands now. */
  solidify(world: RAPIER.World): this {
    this.soften(world);
    if (!this.hull.index.length) return this;
    this.group.updateMatrixWorld(true);
    const p = this.group.getWorldPosition(new THREE.Vector3()), q = this.group.getWorldQuaternion(new THREE.Quaternion());
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(p.x, p.y, p.z).setRotation(q));
    world.createCollider(RAPIER.ColliderDesc.trimesh(this.hull.position, this.hull.index, RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(0.9), this.body);
    return this;
  }
  soften(world: RAPIER.World): void { if (this.body) world.removeRigidBody(this.body); this.body = null; }
  get triangles(): number { return (this.builder.solid.index.length + this.builder.plants.index.length) / 3; }

  dispose(world?: RAPIER.World): void {
    if (world) this.soften(world);
    this.group.removeFromParent();
    this.group.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    for (const material of this.materials) material.dispose();
  }
}
