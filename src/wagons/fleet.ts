import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Mood } from '../architecture/material';
import { Model } from '../architecture/model';
import { fetchModel } from '../quarter/ensemble';
import { wagon, type WagonId } from './plan';
import { shade } from './shade';

/** One of them, at rest. `yaw`: where it looks, 0 = +z. `floor`: what it stands on, the land by default. */
export interface Spot { id: WagonId; x: number; z: number; yaw: number; floor?: (x: number, z: number) => number }

/** m: drawn with everything from here, given up a little farther. Asked for from `ASK`, solid from `HARD`, nothing at all past `GONE`. */
const NEAR = 30, LEAVE = 36, ASK = 60, HARD = 70, SOFT = 95, GONE = 420, BACK = 460;
interface Parked { spot: Spot; group: THREE.Group; far: THREE.Group | null; near: THREE.Group | null; body: RAPIER.RigidBody | null; at: THREE.Vector3; close: boolean }

/** The wagons left here and there: two meshes each, whose shapes and paints are shared by all those of a kind. */
export class Fleet {
  readonly group = new THREE.Group();
  readonly parked: Parked[];
  private readonly models = new Map<string, Model>();
  private readonly asked = new Set<string>();
  private gone = false;

  /** `sharp`: never the light ones, for who wants to look at them. */
  constructor(private readonly world: RAPIER.World, private readonly mood: Mood, private readonly paints: { wall: THREE.Material; plant: THREE.Material }, spots: readonly Spot[], land: (x: number, z: number) => number, public sharp = false) {
    this.group.name = 'wagons';
    this.parked = spots.map((spot) => {
      const group = new THREE.Group(), { x, z, yaw } = spot, sin = Math.sin(yaw), cos = Math.cos(yaw), height = spot.floor ?? land;
      // Its wheels feel the slope, each where it stands: along it, and across.
      const under = (side: number, ahead: number) => height(x + sin * ahead + cos * side, z + cos * ahead - sin * side), feet = wagon(spot.id).axles.map((axle) => ({ ...axle, left: under(axle.x, axle.z), right: under(-axle.x, axle.z) }));
      const [front, hind] = feet[0].z > feet[1].z ? feet : [feet[1], feet[0]], rise = (foot: typeof front) => (foot.left + foot.right) / 2, wide = feet.filter((foot) => foot.x > 0);
      const slope = (rise(front) - rise(hind)) / (front.z - hind.z), pitch = Math.atan(slope), roll = Math.atan(wide.reduce((sum, foot) => sum + (foot.left - foot.right) / (2 * foot.x), 0) / wide.length);
      group.position.set(x, rise(hind) - hind.z * slope, z);
      group.rotation.set(-pitch, yaw, roll, 'YXZ');
      group.visible = false;
      group.add(shade(spot.id));
      group.updateMatrixWorld(true);
      group.matrixAutoUpdate = false;
      this.group.add(group);
      return { spot, group, far: null, near: null, body: null, at: group.position, close: false };
    });
  }

  /** Each image: nothing but a few distances, until one of them changes. `eye`: the camera; `foot`: who may bump into them. */
  update(eye: THREE.Vector3, foot: THREE.Vector3): void {
    for (const one of this.parked) {
      const far = one.at.distanceTo(eye);
      if (far > GONE && !this.sharp) { if (one.group.visible && far > BACK) one.group.visible = false; } else {
        one.group.visible = true;
        one.far ??= this.dress(one, '.far');
        if (far < ASK || this.sharp) one.near ??= this.dress(one, '');
        const close = !!one.near && (this.sharp || far < (one.close ? LEAVE : NEAR));
        if (one.near && one.far && close !== one.near.visible) { one.near.visible = close; one.far.visible = !close; }
        one.close = close;
      }
      const reach = one.at.distanceTo(foot);
      if (!one.body && reach < HARD) this.harden(one); else if (one.body && reach > SOFT) { this.world.removeRigidBody(one.body); one.body = null; }
    }
  }

  /** What is drawn of one, once its file is there. */
  private dress({ spot, group }: Parked, away: string): THREE.Group | null {
    const model = this.model(spot.id + away);
    if (!model) return null;
    const own = model.group.clone();
    for (const [k, mesh] of own.children.entries()) (mesh as THREE.Mesh).customDepthMaterial = (model.group.children[k] as THREE.Mesh).customDepthMaterial;
    own.visible = away !== '';
    group.add(own);
    own.updateMatrixWorld(true);
    return own;
  }
  private model(name: string): Model | undefined {
    if (!this.asked.has(name)) {
      this.asked.add(name);
      fetchModel(`wagons.${name}`).then((built) => { if (!this.gone) this.models.set(name, new Model(built, this.mood, this.paints)); }, (error: unknown) => console.warn('wagon', name, error));
    }
    return this.models.get(name);
  }
  private harden(one: Parked): void {
    const hull = this.models.get(`${one.spot.id}.far`)?.builder.hull;
    if (!hull?.index.length) return;
    const { position: p, quaternion: q } = one.group;
    one.body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(p.x, p.y, p.z).setRotation(q));
    this.world.createCollider(RAPIER.ColliderDesc.trimesh(Float32Array.from(hull.position), Uint32Array.from(hull.index), RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(0.9), one.body);
  }

  /** Whether all that is wanted from here has come. */
  get settled(): boolean { return [...this.asked].every((name) => this.models.has(name)); }
  triangles(id: WagonId): { near: number; far: number } { return { near: this.models.get(id)?.triangles ?? 0, far: this.models.get(`${id}.far`)?.triangles ?? 0 }; }

  dispose(): void {
    this.gone = true;
    this.group.removeFromParent();
    for (const one of this.parked) if (one.body) this.world.removeRigidBody(one.body);
    for (const { group } of this.models.values()) for (const mesh of group.children) (mesh as THREE.Mesh).geometry.dispose();
  }
}
