import * as THREE from 'three';
import { Model } from '../../architecture/model';
import { fetchModel } from '../../quarter/ensemble';
import type { Tale } from '../tale';

/** A sculpted thing that moves, in the frame of the site. `twin`: the same again, on the same points. */
export class Prop {
  readonly group = new THREE.Group();
  private constructor(private readonly model: Model) { this.group.add(model.group); }
  static async load(tale: Tale, name: string): Promise<Prop> { return new Prop(new Model(await fetchModel(`stories.post.${name}`), tale.mood, tale.materials)); }
  twin(): THREE.Object3D { return this.model.group.clone(); }
  get triangles(): number { return this.group.visible ? this.model.triangles : 0; }
}
