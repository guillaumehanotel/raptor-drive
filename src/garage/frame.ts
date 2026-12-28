import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Mood } from '../architecture/material';
import { Builder, type P3 } from '../architecture/mesh';
import { Model } from '../architecture/model';

const UP = new THREE.Vector3(0, 1, 0);

/** Where the garage stands. Its parts are thought in its own frame: door at the origin, looking along +z. */
export class Frame {
  readonly turn: THREE.Quaternion;
  private readonly cos: number;
  private readonly sin: number;
  constructor(readonly at: THREE.Vector3, readonly heading: number) {
    this.turn = new THREE.Quaternion().setFromAxisAngle(UP, heading);
    this.cos = Math.cos(heading);
    this.sin = Math.sin(heading);
  }
  out(x: number, y: number, z: number, target = new THREE.Vector3()): THREE.Vector3 { return target.set(this.at.x + x * this.cos + z * this.sin, this.at.y + y, this.at.z - x * this.sin + z * this.cos); }
  into(p: { x: number; y: number; z: number }, target: THREE.Vector3): THREE.Vector3 { const x = p.x - this.at.x, z = p.z - this.at.z; return target.set(x * this.cos - z * this.sin, p.y - this.at.y, x * this.sin + z * this.cos); }
}

/** What moves is drawn around its own origin, with the paint of the walls. */
export function moving(mood: Mood, material: THREE.Material, draw: (b: Builder) => void): THREE.Mesh {
  const builder = new Builder(false, 0.12);
  draw(builder);
  const [mesh] = new Model(builder, mood, { wall: material, plant: material }).group.children as [THREE.Mesh];
  mesh.removeFromParent();
  return mesh;
}

/** A box that carries and stops, moved by hand. */
export function mover(world: RAPIER.World, half: P3, offset: P3 = [0, 0, 0]): RAPIER.RigidBody {
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
  world.createCollider(RAPIER.ColliderDesc.cuboid(...half).setTranslation(...offset).setFriction(0.6), body);
  return body;
}
