import * as THREE from 'three';
import { curve, type P3 } from '../../architecture/mesh';
import { Model } from '../../architecture/model';
import { fetchModel } from '../../quarter/ensemble';
import type { Tale } from '../tale';

/** A sculpted thing that moves, in the frame of the site. */
export class Bit {
  readonly group: THREE.Group;
  constructor(private readonly model: Model) { this.group = model.group; }
  static async load(tale: Tale, name: string): Promise<Bit> { return new Bit(new Model(await fetchModel(`stories.bistro.${name}`), tale.mood, tale.materials)); }
  get triangles(): number { return this.group.visible ? this.model.triangles : 0; }
  get skin(): THREE.Mesh { return this.group.children[0] as THREE.Mesh; }
}

/** The root that lets go: it slides back along its own way, thinner as it leaves, to where it comes from. */
export class Coil {
  private readonly line: THREE.Vector3[];
  private readonly frames: [THREE.Vector3, THREE.Vector3, THREE.Vector3][] = [];
  private readonly along: Float32Array; private readonly lie: Float32Array;
  private shown = -1;
  /** 0 = it holds, 1 = gone. */
  gone = 0;
  constructor(readonly bit: Bit, path: readonly P3[]) {
    const line = this.line = curve([...path], 120).map(([x, y, z]) => new THREE.Vector3(x, y, z)), last = line.length - 1;
    let side = new THREE.Vector3(0, 1, 0);
    for (let k = 0; k <= last; k++) { const way = line[Math.min(last, k + 1)].clone().sub(line[Math.max(0, k - 1)]).normalize(); side = side.clone().addScaledVector(way, -side.dot(way)).normalize(); this.frames.push([way, side, way.clone().cross(side)]); }
    const { position } = bit.skin.geometry.attributes, p = new THREE.Vector3();
    this.along = new Float32Array(position.count); this.lie = new Float32Array(position.count * 3);
    for (let k = 0; k < position.count; k++) {
      p.fromBufferAttribute(position, k);
      let best = Infinity, at = 0;
      for (let i = 0; i <= last; i++) { const d = line[i].distanceToSquared(p); if (d < best) { best = d; at = i; } }
      this.along[k] = at; p.sub(line[at]);
      for (let i = 0; i < 3; i++) this.lie[k * 3 + i] = p.dot(this.frames[at][i]);
    }
    bit.skin.frustumCulled = false;
  }
  draw(shiver: number, clock: number): void {
    const { gone, line, frames, along, lie, bit } = this;
    bit.group.visible = gone < 1;
    if (gone >= 1 || (gone === this.shown && shiver < 1e-3)) return;
    this.shown = gone;
    const { position } = bit.skin.geometry.attributes as Record<string, THREE.BufferAttribute>, last = line.length - 1, thin = 1 - 0.55 * gone + 0.06 * shiver * Math.sin(clock * 40);
    for (let k = 0; k < position.count; k++) {
      const s = along[k] - gone * last * 1.02, i = Math.max(0, Math.min(last, Math.round(s))), fine = s < 0 ? 0 : thin, { x, y, z } = line[i], [way, side, over] = frames[i], a = lie[k * 3] * fine, b = lie[k * 3 + 1] * fine, c = lie[k * 3 + 2] * fine;
      position.setXYZ(k, x + way.x * a + side.x * b + over.x * c, y + way.y * a + side.y * b + over.y * c, z + way.z * a + side.z * b + over.z * c);
    }
    position.needsUpdate = true;
  }
}
