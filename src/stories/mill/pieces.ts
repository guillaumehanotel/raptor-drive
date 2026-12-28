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
  /** At each point of the line, which way it goes and what is beside it: carried along without a twist. */
  private readonly frames: THREE.Vector3[][] = [];
  private readonly along: Uint16Array;
  /** Each point of the skin, and its normal, in the frame of its place on the line. */
  private readonly rest: Float32Array;
  private readonly lie: Float32Array;
  private readonly still: { position: Float32Array; normal: Float32Array };
  private shown = -1;
  private cut = false;
  /** 0 = in place, 1 = gone. */
  gone = 0;
  /** `out`: 1 leaves by the end of the line, -1 by its beginning. */
  constructor(private readonly piece: Piece, line: P3[], private readonly out: 1 | -1) {
    this.group = piece.group;
    this.line = curve(line, 14).map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const { position, normal } = piece.skin.geometry.attributes as Record<string, THREE.BufferAttribute>, count = position.count, p = new THREE.Vector3(), n = new THREE.Vector3(), last = this.line.length - 1;
    let side = new THREE.Vector3(0, 0, 1);
    for (let k = 0; k <= last; k++) {
      const way = this.line[Math.min(last, k + 1)].clone().sub(this.line[Math.max(0, k - 1)]).normalize();
      side = side.clone().addScaledVector(way, -side.dot(way)).normalize();
      this.frames.push([way, side, way.clone().cross(side)]);
    }
    this.along = new Uint16Array(count); this.rest = new Float32Array(count * 3); this.lie = new Float32Array(count * 3);
    this.still = { position: new Float32Array(count * 3), normal: new Float32Array(count * 3) };
    for (let k = 0; k < count; k++) {
      p.fromBufferAttribute(position, k).toArray(this.still.position, k * 3); n.fromBufferAttribute(normal, k).toArray(this.still.normal, k * 3);
      let best = Infinity;
      for (let i = 0; i <= last; i++) { const d = this.line[i].distanceToSquared(p); if (d < best) { best = d; this.along[k] = i; } }
      p.sub(this.line[this.along[k]]);
      for (const [i, axis] of this.frames[this.along[k]].entries()) { this.rest[k * 3 + i] = p.dot(axis); this.lie[k * 3 + i] = n.dot(axis); }
    }
  }
  /** Capsules, for a body that stands at the foot of the site. */
  solids(radius: number): RAPIER.ColliderDesc[] {
    const list: RAPIER.ColliderDesc[] = [], way = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), turn = new THREE.Quaternion();
    for (let n = 0; n + 7 < this.line.length; n += 7) { const a = this.line[n], b = this.line[n + 7], long = way.copy(b).sub(a).length(); turn.setFromUnitVectors(up, way.divideScalar(long)); list.push(RAPIER.ColliderDesc.capsule(long / 2, radius).setTranslation((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2).setRotation(turn)); }
    return list;
  }
  /** Where two turns of it touched they were one skin: they part, or they would tear long shreds out of each other. */
  private part(): void {
    this.cut = true;
    const { along } = this, { geometry } = this.piece.skin, { index } = geometry;
    if (!index) return;
    const kept: number[] = [];
    for (let k = 0; k < index.count; k += 3) { const [a, b, c] = [index.getX(k), index.getX(k + 1), index.getX(k + 2)], [i, j, l] = [along[a], along[b], along[c]]; if (Math.max(i, j, l) - Math.min(i, j, l) < 9) kept.push(a, b, c); }
    geometry.setIndex(kept);
  }
  /** `shiver`: m. */
  draw(shiver = 0, clock = 0): void {
    const { gone, line, frames, rest, lie, along, still } = this, state = gone + shiver * Math.sin(clock * 60);
    this.group.visible = gone < 1;
    if (state === this.shown || gone >= 1) return;
    this.shown = state;
    if (gone > 0 && !this.cut) this.part();
    const { position, normal } = this.piece.skin.geometry.attributes as Record<string, THREE.BufferAttribute>, last = line.length - 1, slide = gone * last * this.out;
    for (let k = 0; k < along.length; k++) {
      const n = along[k], s = shiver * Math.sin(clock * 47 + n * 0.35), o = k * 3;
      if (!gone) { position.setXYZ(k, still.position[o] + s, still.position[o + 1], still.position[o + 2] + s); continue; }
      const to = n + slide, q = THREE.MathUtils.clamp(to, 0, last), i = Math.min(last - 1, Math.floor(q)), f = q - i, a = line[i], b = line[i + 1], [t, u, v] = frames[Math.round(q)];
      // Past the end it closes on itself, over a hand's breadth.
      const thin = Math.max(0, 1 - (to < 0 ? -to : to > last ? to - last : 0) / 5), x = rest[o] * thin, y = rest[o + 1] * thin, z = rest[o + 2] * thin;
      position.setXYZ(k, a.x + (b.x - a.x) * f + t.x * x + u.x * y + v.x * z + s, a.y + (b.y - a.y) * f + t.y * x + u.y * y + v.y * z, a.z + (b.z - a.z) * f + t.z * x + u.z * y + v.z * z + s);
      normal.setXYZ(k, t.x * lie[o] + u.x * lie[o + 1] + v.x * lie[o + 2], t.y * lie[o] + u.y * lie[o + 1] + v.y * lie[o + 2], t.z * lie[o] + u.z * lie[o + 1] + v.z * lie[o + 2]);
    }
    position.needsUpdate = true;
    if (gone) normal.needsUpdate = true;
  }
}
