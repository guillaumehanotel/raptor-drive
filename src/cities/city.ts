import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { plantMaterial, wallMaterial, type Mood } from '../architecture/material';
import type { Builder, Lamp } from '../architecture/mesh';
import { Model } from '../architecture/model';
import type { Way } from '../architecture/street';
import type { Land } from '../labs/ground';
import { sort, Trimmed } from './trim';

/** What a town is going through: left dry, or alive again. */
export type State = 'ruin' | 'alive';
/** One mesh of a town. */
export interface Piece {
  builder: Builder;
  /** Only in this state. Always there without it. */
  when?: State;
  /** Nobody bumps into it when false. */
  solid?: boolean;
  /** Drawn once for each of these turns about the middle of the town. */
  turns?: number[];
  /** Counts in the light worked out under the roofs. */
  shade?: boolean;
  /** No shadow of its own: too far. */
  far?: boolean;
  /** m over the land from where it can be seen: what lies flat, far behind the houses. */
  above?: number;
  /** True where the houses hide it, for this turn. */
  hidden?(turn: number, x: number, z: number, high: number): boolean;
}
/** Where one looks from: the eye of a bird, or the feet of Pete, or the wheel. */
export type View =
  | { name: string; mode: 'orbit'; look: [x: number, z: number, distance: number, yaw: number, pitch: number, y?: number]; hour?: number }
  | { name: string; mode: 'walk' | 'drive'; at: [x: number, z: number, heading: number, y?: number]; car?: [x: number, z: number, heading: number] };
export interface City {
  land: Land;
  views: Record<string, View>;
  pieces(): Piece[];
  /** Roads over the land. */
  deck?(x: number, z: number, y: number): number | undefined;
  /** Its main street, for the tests. */
  way?: Way;
  /** x, y, z, heading: the foot of a stair, for the tests. */
  steps?: number[];
  /** Cabins that carry Pete between two floors. `out`: where one stands to call it, below then above. */
  lifts?: { at: [x: number, z: number]; low: number; high: number; out: [[x: number, z: number], [x: number, z: number]] }[];
  /** Wheels in the wind, turned to the north. `at`: the hub. */
  mills?: { at: [x: number, y: number, z: number]; r: number }[];
  /** What the lamps and the shade are worked out for. Nothing above `top`. */
  box: { x0: number; x1: number; z0: number; z1: number; top: number };
}

/** Stands a town up in the scene, and changes it from one state to the other. */
export class Standing {
  readonly group = new THREE.Group();
  readonly triangles: number;
  private readonly bodies: { when?: State; body: RAPIER.RigidBody }[] = [];
  private readonly parts: { when?: State; group: THREE.Group; above: number; far?: boolean; hidden?: Piece['hidden']; turn: number; meshes: Trimmed[] }[] = [];
  private state: State = 'alive';
  private last = 0;

  constructor(private readonly city: City, private readonly mood: Mood, world: RAPIER.World, private readonly ground: (x: number, z: number) => number, private readonly pieces = city.pieces()) {
    const materials = { wall: wallMaterial(mood), plant: plantMaterial(mood) };
    let triangles = 0;
    for (const { builder, when, solid = true, turns = [0], far, above = -Infinity, hidden } of pieces) {
      const model = new Model(builder, mood, materials), { position, index } = builder.hull, [walls, leaves] = model.group.children as THREE.Mesh[], side = far ? 60 : 14, orders = [sort(walls.geometry, builder.solid.marks, side), ...(leaves ? [sort(leaves.geometry, builder.plants.marks, side)] : [])];
      triangles += model.triangles * turns.length;
      turns.forEach((turn, k) => {
        const group = k ? model.group.clone() : model.group;
        group.rotation.y = turn;
        group.matrixAutoUpdate = true;
        group.updateMatrixWorld(true);
        group.traverse((one) => { one.matrixAutoUpdate = false; if (far) one.castShadow = false; });
        this.group.add(group);
        this.parts.push({ when, group, above, far, hidden, turn, meshes: group.children.map((mesh, n) => {
          // Its own list of triangles, over the same points.
          const shared = (mesh as THREE.Mesh).geometry, own = new THREE.BufferGeometry();
          for (const [name, attribute] of Object.entries(shared.attributes)) own.setAttribute(name, attribute);
          own.setIndex(new THREE.BufferAttribute(new (orders[n].index[0].constructor as Uint32ArrayConstructor)(0), 1));
          own.boundingSphere = shared.boundingSphere;
          (mesh as THREE.Mesh).geometry = own;
          return new Trimmed(mesh as THREE.Mesh, orders[n], turn, !!far);
        }) });
        if (!solid || !index.length) return;
        const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setRotation({ x: 0, y: Math.sin(turn / 2), z: 0, w: Math.cos(turn / 2) }));
        world.createCollider(RAPIER.ColliderDesc.trimesh(Float32Array.from(position), Uint32Array.from(index), RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(0.9), body);
        this.bodies.push({ when, body });
      });
    }
    this.triangles = triangles;
  }

  show(state: State): void {
    this.state = state;
    for (const { when, group, meshes } of this.parts) { group.visible = !when || when === state; for (const one of meshes) one.eye.set(Infinity, 0, 0); }
    for (const { when, body } of this.bodies) body.setEnabled(!when || when === state);
  }

  /** Once per image. What would be smaller than two or three points on the screen is left out. `around`: what the shadows follow. */
  watch(eye: THREE.Vector3, high: number, around: THREE.Vector3): void {
    const { parts } = this;
    for (const { when, group, above, hidden, turn } of parts) group.visible = (!when || when === this.state) && high > above && !hidden?.(turn, eye.x, eye.z, high);
    // One list per image while one moves, each in its turn; all of them at once after a leap.
    let written = false;
    for (let n = 0; n < parts.length; n++) {
      const k = (this.last + 1 + n) % parts.length, { group, meshes } = parts[k];
      if (!group.visible) continue;
      for (const one of meshes) {
        const moved = one.eye.distanceToSquared(eye);
        if (moved < 9 || (written && moved < 900)) continue;
        one.write(eye, high, around);
        if (moved < 900) { written = true; this.last = k; }
      }
    }
  }

  /** The light under the roofs, for what is there in this state. */
  async bake(state: State, cell = 0.35): Promise<void> {
    const position: number[] = [], index: number[] = [], lamps: Lamp[] = [], { x0, x1, z0, z1, top } = this.city.box;
    const inside = (x: number, y: number, z: number) => x > x0 && x < x1 && z > z0 && z < z1 && y < top;
    for (const { builder, when, shade } of this.pieces) {
      if (!shade || (when && when !== state)) continue;
      const own = builder.solid.position, renamed = new Map<number, number>();
      const name = (n: number) => { let to = renamed.get(n); if (to === undefined) { to = position.length / 3; position.push(own[n * 3], own[n * 3 + 1], own[n * 3 + 2]); renamed.set(n, to); } return to; };
      for (let k = 0; k < builder.solid.index.length; k += 3) {
        const [a, b, c] = [builder.solid.index[k], builder.solid.index[k + 1], builder.solid.index[k + 2]];
        if ([a, b, c].every((n) => inside(own[n * 3], own[n * 3 + 1], own[n * 3 + 2]))) index.push(name(a), name(b), name(c));
      }
      lamps.push(...builder.lamps.filter(({ at }) => inside(at.x, at.y, at.z)));
    }
    await this.mood.bake(position, index, lamps, this.ground, cell);
  }
}
