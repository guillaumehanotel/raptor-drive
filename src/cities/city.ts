import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { plantMaterial, wallMaterial, type Mood } from '../architecture/material';
import type { Builder, Lamp } from '../architecture/mesh';
import { Model } from '../architecture/model';
import type { Way } from '../architecture/street';
import type { Land } from '../labs/ground';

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

const SMALLEST = 0.0042, near = new THREE.Vector3(); // share of its distance
interface Order { box: THREE.Box3; sizes: Float32Array; ends: Uint32Array }
interface Sorted extends Order { geometry: THREE.BufferGeometry; turn: number }
/** The largest pieces first in the list of triangles: a shorter list is then the same thing without its details. */
function bySize(geometry: THREE.BufferGeometry, marks: number[]): Order {
  const index = geometry.index!.array as Uint32Array | Uint16Array, position = geometry.attributes.position.array, count = marks.length, size = new Float32Array(count), box = new THREE.Box3();
  for (let m = 0; m < count; m++) {
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let k = marks[m], end = marks[m + 1] ?? index.length; k < end; k++) { const v = index[k] * 3, x = position[v], y = position[v + 1], z = position[v + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    // The middle one of its three sides: a wire is long, and thin all the same.
    const sides = [x1 - x0, y1 - y0, z1 - z0].sort((a, b) => a - b);
    // A wall counts by its area: without it a house has no body left.
    size[m] = x1 < x0 ? 0 : sides[1] > 2.4 ? Math.sqrt(sides[1] * sides[2]) : Math.max(sides[1], sides[2] * 0.12);
  }
  const order = Array.from({ length: count }, (_, m) => m).sort((a, b) => size[b] - size[a]), next = new (index.constructor as Uint32ArrayConstructor)(index.length), sizes = new Float32Array(count), ends = new Uint32Array(count);
  let at = 0;
  order.forEach((m, k) => { const part = index.subarray(marks[m], marks[m + 1] ?? index.length); next.set(part, at); at += part.length; sizes[k] = size[m]; ends[k] = at; });
  geometry.setIndex(new THREE.BufferAttribute(next, 1));
  geometry.computeBoundingBox();
  return { box: box.copy(geometry.boundingBox!), sizes, ends };
}

/** Stands a town up in the scene, and changes it from one state to the other. */
export class Standing {
  readonly group = new THREE.Group();
  readonly triangles: number;
  private readonly bodies: { when?: State; body: RAPIER.RigidBody }[] = [];
  private readonly parts: { when?: State; group: THREE.Group; above: number; far?: boolean; hidden?: Piece['hidden']; turn: number; meshes: Sorted[] }[] = [];
  private state: State = 'alive';
  private readonly eye = new THREE.Vector3(Infinity, 0, 0);

  constructor(private readonly city: City, private readonly mood: Mood, world: RAPIER.World, private readonly ground: (x: number, z: number) => number, private readonly pieces = city.pieces()) {
    const materials = { wall: wallMaterial(mood), plant: plantMaterial(mood) };
    let triangles = 0;
    for (const { builder, when, solid = true, turns = [0], far, above = -Infinity, hidden } of pieces) {
      const model = new Model(builder, mood, materials), { position, index } = builder.hull, [walls, leaves] = model.group.children as THREE.Mesh[], sorted = [bySize(walls.geometry, builder.solid.marks), ...(leaves ? [bySize(leaves.geometry, builder.plants.marks)] : [])];
      triangles += model.triangles * turns.length;
      turns.forEach((turn, k) => {
        const group = k ? model.group.clone() : model.group;
        group.rotation.y = turn;
        group.matrixAutoUpdate = true;
        group.updateMatrixWorld(true);
        group.traverse((one) => { one.matrixAutoUpdate = false; if (far) one.castShadow = false; });
        this.group.add(group);
        this.parts.push({ when, group, above, far, hidden, turn, meshes: group.children.map((mesh, n) => {
          // Its own count of triangles, over the same buffers.
          if (k) { const shared = (mesh as THREE.Mesh).geometry, own = new THREE.BufferGeometry(); for (const [name, attribute] of Object.entries(shared.attributes)) own.setAttribute(name, attribute); own.setIndex(shared.index); own.boundingSphere = shared.boundingSphere; (mesh as THREE.Mesh).geometry = own; }
          return { geometry: (mesh as THREE.Mesh).geometry, turn, ...sorted[n] };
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
    this.eye.set(Infinity, 0, 0);
    for (const { when, group } of this.parts) group.visible = !when || when === state;
    for (const { when, body } of this.bodies) body.setEnabled(!when || when === state);
  }

  /** Once per image. What would be smaller than two or three points on the screen is left out. */
  watch(eye: THREE.Vector3, high: number): void {
    if (this.eye.distanceToSquared(eye) < 4) return;
    this.eye.copy(eye);
    for (const { when, group, above, far, hidden, turn: side, meshes } of this.parts) {
      group.visible = (!when || when === this.state) && high > above && !hidden?.(side, eye.x, eye.z, high);
      if (group.visible) for (const { geometry, turn, box, sizes, ends } of meshes) {
        const sin = Math.sin(turn), cos = Math.cos(turn), least = SMALLEST * (far ? (high < 14 ? 3.4 : 1.25) : 1) * Math.sqrt(box.distanceToPoint(near.set(eye.x * cos - eye.z * sin, eye.y, eye.x * sin + eye.z * cos)) ** 2 + 1);
        let low = 0, top = sizes.length;
        while (low < top) { const k = (low + top) >> 1; if (sizes[k] >= least) low = k + 1; else top = k; }
        geometry.setDrawRange(0, low ? ends[low - 1] : 0);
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
