import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { curve, type P3 } from '../../architecture/mesh';
import { Model } from '../../architecture/model';
import { fetchModel } from '../../quarter/ensemble';
import type { Tale } from '../tale';

const NEAR = 26, LEAVE = 31; // m, as in src/quarter/ensemble.ts, for things that never stay where they are

/** A sculpted thing that moves, in the frame of the site: `group` is placed by whoever owns it. */
export class Piece {
  readonly group = new THREE.Group();
  private close = false;
  private constructor(private readonly near: Model, private readonly far: Model | null) { if (far) { this.group.add(far.group); near.group.visible = false; } else this.close = true; this.group.add(near.group); }
  /** `away`: it also has a light drawing. */
  static async load(tale: Tale, name: string, away = false): Promise<Piece> {
    const [near, far] = await Promise.all([fetchModel(`stories.mill.${name}`), away ? fetchModel(`stories.mill.${name}.far`) : null]);
    return new Piece(new Model(near, tale.mood, tale.materials), far && new Model(far, tale.mood, tale.materials));
  }
  /** `gap`: m from the eye. */
  look(gap: number): void { if (!this.far) return; const next = gap < (this.close ? LEAVE : NEAR); if (next === this.close) return; this.close = next; this.near.group.visible = next; this.far.group.visible = !next; }
  /** Itself again, on the same points: for what there are several of. */
  twin(): THREE.Object3D { return this.near.group.clone(); }
  get triangles(): number { return this.group.visible ? (this.close || !this.far ? this.near : this.far).triangles : 0; }
  /** The mesh one may bend. */
  get skin(): THREE.Mesh { return this.near.group.children[0] as THREE.Mesh; }
}

/** A root that lets go: it slides along its own way and out by one end. */
export class Tendril {
  readonly group: THREE.Group;
  private readonly line: THREE.Vector3[];
  private readonly rest: Float32Array;
  private readonly along: Uint16Array;
  private shown = -1;
  /** 0 = in place, 1 = gone. */
  gone = 0;
  /** `out`: 1 leaves by the end of the line, -1 by its beginning. */
  constructor(private readonly piece: Piece, line: P3[], private readonly out: 1 | -1) {
    this.group = piece.group;
    this.line = curve(line, 14).map(([x, y, z]) => new THREE.Vector3(x, y, z));
    this.rest = Float32Array.from(piece.skin.geometry.attributes.position.array);
    this.along = new Uint16Array(this.rest.length / 3);
    for (let k = 0; k < this.along.length; k++) {
      let best = Infinity;
      for (let n = 0; n < this.line.length; n++) { const p = this.line[n], d = (p.x - this.rest[k * 3]) ** 2 + (p.y - this.rest[k * 3 + 1]) ** 2 + (p.z - this.rest[k * 3 + 2]) ** 2; if (d < best) { best = d; this.along[k] = n; } }
    }
  }
  /** Capsules, for a body that stands at the foot of the site. */
  solids(radius: number): RAPIER.ColliderDesc[] {
    const list: RAPIER.ColliderDesc[] = [], way = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), turn = new THREE.Quaternion();
    for (let n = 0; n + 7 < this.line.length; n += 7) { const a = this.line[n], b = this.line[n + 7], long = way.copy(b).sub(a).length(); turn.setFromUnitVectors(up, way.divideScalar(long)); list.push(RAPIER.ColliderDesc.capsule(long / 2, radius).setTranslation((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2).setRotation(turn)); }
    return list;
  }
  /** `shiver`: m. */
  draw(shiver = 0, clock = 0): void {
    const { gone, line, rest, along } = this, state = gone + shiver * Math.sin(clock * 60);
    this.group.visible = gone < 1;
    if (state === this.shown || gone >= 1) return;
    this.shown = state;
    const at = this.piece.skin.geometry.attributes.position as THREE.BufferAttribute, last = line.length - 1, slide = gone * last * this.out;
    for (let k = 0; k < along.length; k++) {
      const n = along[k], to = n + slide, q = THREE.MathUtils.clamp(to, 0, last), i = Math.min(last - 1, Math.floor(q)), f = q - i, p = line[n], a = line[i], b = line[i + 1], thin = to < 0 || to > last ? 0 : Math.min(1, 1.15 - 0.3 * gone), s = shiver * Math.sin(clock * 47 + n * 0.35);
      at.setXYZ(k, a.x + (b.x - a.x) * f + (rest[k * 3] - p.x) * thin + s, a.y + (b.y - a.y) * f + (rest[k * 3 + 1] - p.y) * thin, a.z + (b.z - a.z) * f + (rest[k * 3 + 2] - p.z) * thin + s);
    }
    at.needsUpdate = true;
  }
}
