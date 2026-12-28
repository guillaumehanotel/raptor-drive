import * as THREE from 'three';
import { unpack } from '../architecture/clay/pack';
import { geometry } from '../architecture/geometry';

/** A finished place as one sees it from kilometres away: one light mesh, made beforehand from the place itself by tools/build-skylines.mjs. */
export class Skyline {
  readonly group = new THREE.Group();
  private constructor(readonly triangles: number, mesh: THREE.Mesh) { this.group.add(mesh); }
  static async fetch(name: string, wall: THREE.Material, at: { x: number; y: number; z: number }, heading: number): Promise<Skyline> {
    const answer = await fetch(`${import.meta.env.BASE_URL}models/canton/${name}.bin`);
    if (!answer.ok) throw new Error(`Silhouette absente : ${name}`);
    const { solid } = unpack(new Uint8Array(await answer.arrayBuffer())), mesh = new THREE.Mesh(geometry(solid), wall), self = new Skyline(solid.index.length / 3, mesh);
    self.group.position.set(at.x, at.y, at.z); self.group.rotation.y = heading;
    self.group.updateMatrixWorld(true);
    self.group.traverse((o) => { o.matrixAutoUpdate = false; });
    return self;
  }
  dispose(): void { this.group.removeFromParent(); this.group.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); }
}
