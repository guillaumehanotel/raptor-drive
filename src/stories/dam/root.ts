import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { curve, type P3 } from '../../architecture/mesh';
import type { Model } from '../../architecture/model';

const PARTS = 96, NEAR = 34, LEAVE = 40; // points of its line; m from the eye, for the skin with everything
const UP = new THREE.Vector3(0, 1, 0), DRY = [0.8, 0.77, 0.76], FRESH = [0.86, 1.04, 0.72];

/** The skin of a root, laid on its line once: each point knows its place on it, and what is beside it. */
class Skin {
  private readonly position: THREE.BufferAttribute; private readonly normal: THREE.BufferAttribute; private readonly tint: THREE.BufferAttribute;
  private readonly along: Uint8Array; private readonly rest: Float32Array; private readonly lie: Float32Array; private readonly paint: Float32Array;
  shown = -1; painted = -1;
  constructor(readonly model: Model, private readonly root: Root) {
    const { position, normal, tint } = (model.group.children[0] as THREE.Mesh).geometry.attributes as Record<string, THREE.BufferAttribute>, count = position.count, p = new THREE.Vector3(), n = new THREE.Vector3();
    this.position = position; this.normal = normal; this.tint = tint;
    this.along = new Uint8Array(count); this.rest = new Float32Array(count * 3); this.lie = new Float32Array(count * 3); this.paint = new Float32Array(count * 3);
    for (let k = 0; k < count; k++) {
      p.fromBufferAttribute(position, k); n.fromBufferAttribute(normal, k);
      let best = Infinity, at = 0;
      for (let i = 0; i <= PARTS; i++) { const d = root.line[i].distanceToSquared(p); if (d < best) { best = d; at = i; } }
      this.along[k] = at;
      p.sub(root.line[at]);
      for (const [i, axis] of root.frames[at].entries()) { this.rest[k * 3 + i] = p.dot(axis); this.lie[k * 3 + i] = n.dot(axis); }
      this.paint[k * 3] = tint.getX(k); this.paint[k * 3 + 1] = tint.getY(k); this.paint[k * 3 + 2] = tint.getZ(k);
    }
    for (const mesh of model.group.children as THREE.Mesh[]) mesh.frustumCulled = false; // its bounds move; it is one mesh, and long
  }
  /** Where every point is now. */
  lay(slide: number): void {
    const { along, rest, lie, position, normal, root: { now, frames, swell } } = this, to = position.array as Float32Array;
    for (let k = 0; k < along.length; k++) {
      const n = along[k] - slide, q = n < 0 ? 0 : n, i = Math.min(PARTS - 1, q | 0), f = q - i, a = i * 3, o = k * 3, [t, u, v] = frames[i];
      // What went back into the wall closes on itself, over a few hands.
      const thin = (n < 0 ? Math.max(0, 1 + n / 4) : 1), s = (swell[i] + (swell[i + 1] - swell[i]) * f) * thin, x = rest[o] * thin, y = rest[o + 1] * s, z = rest[o + 2] * s;
      to[o] = now[a] + (now[a + 3] - now[a]) * f + t.x * x + u.x * y + v.x * z;
      to[o + 1] = now[a + 1] + (now[a + 4] - now[a + 1]) * f + t.y * x + u.y * y + v.y * z;
      to[o + 2] = now[a + 2] + (now[a + 5] - now[a + 2]) * f + t.z * x + u.z * y + v.z * z;
      if (slide) { const [lx, ly, lz] = [lie[o], lie[o + 1], lie[o + 2]]; normal.setXYZ(k, t.x * lx + u.x * ly + v.x * lz, t.y * lx + u.y * ly + v.y * lz, t.z * lx + u.z * ly + v.z * lz); }
    }
    position.needsUpdate = true;
    if (slide) normal.needsUpdate = true;
  }
  /** `fresh`: 0 = dust and thirst, 1 = green under the bark. */
  dye(fresh: number): void {
    const { tint, paint } = this;
    for (let k = 0; k < tint.count; k++) tint.setXYZ(k, Math.min(1, paint[k * 3] * (DRY[0] + (FRESH[0] - DRY[0]) * fresh)), Math.min(1, paint[k * 3 + 1] * (DRY[1] + (FRESH[1] - DRY[1]) * fresh)), Math.min(1, paint[k * 3 + 2] * (DRY[2] + (FRESH[2] - DRY[2]) * fresh)));
    tint.needsUpdate = true;
  }
}

/**
 * A root that is pulled, that drinks, that lets go. In the frame of the dam. What decides how it lies: `push`, where its ring was
 * pulled to; `drink`, what goes through it like a mouthful; `gone`, how much of it went back where it came from.
 */
export class Root {
  readonly group = new THREE.Group();
  readonly line: THREE.Vector3[];
  /** At each point: which way it goes and what is beside it, carried along without a twist. */
  readonly frames: THREE.Vector3[][] = [];
  readonly now = new Float32Array((PARTS + 1) * 3);
  readonly swell = new Float32Array(PARTS + 1).fill(1);
  readonly push = new THREE.Vector3();
  /** m of the bend round its ring. */
  bell = 0.2;
  gone = 0; plump = 0; fresh = 0;
  /** A mouthful: where it is, 0..1 along the line, and how large. */
  drink = -1; gulp = 0.35;
  /** m, of a shiver. */
  shiver = 0;
  private clock = 0;
  private readonly near: Skin; private readonly far: Skin | null;
  private close = true;
  private last = '';

  constructor(near: Model, far: Model | null, line: readonly P3[], readonly grip: number) {
    this.line = curve([...line], PARTS).map(([x, y, z]) => new THREE.Vector3(x, y, z));
    let side = new THREE.Vector3(0, 0, 1);
    for (let k = 0; k <= PARTS; k++) {
      const way = this.line[Math.min(PARTS, k + 1)].clone().sub(this.line[Math.max(0, k - 1)]).normalize();
      side = side.clone().addScaledVector(way, -side.dot(way)).normalize();
      this.frames.push([way, side, way.clone().cross(side)]);
    }
    this.near = new Skin(near, this); this.far = far && new Skin(far, this);
    this.group.add(near.group); if (far) { this.group.add(far.group); near.group.visible = false; this.close = false; }
  }
  /** A point of it, as it lies now: `t` 0..1 along its line, whatever went back. */
  at(t: number, to = new THREE.Vector3()): THREE.Vector3 { const q = Math.min(PARTS - 0.001, Math.max(0, t * PARTS)), i = q | 0, f = q - i, { now } = this; return to.set(now[i * 3] + (now[i * 3 + 3] - now[i * 3]) * f, now[i * 3 + 1] + (now[i * 3 + 4] - now[i * 3 + 1]) * f, now[i * 3 + 2] + (now[i * 3 + 5] - now[i * 3 + 2]) * f); }
  way(t: number): THREE.Vector3 { return this.frames[Math.round(Math.min(1, Math.max(0, t)) * PARTS)][0]; }

  /** `eye`: in the frame of the dam. */
  draw(dt: number, eye: THREE.Vector3): void {
    this.clock += dt;
    const { now, line, push, grip, bell, swell, drink, gulp, plump, gone, shiver, clock } = this, count = PARTS + 1;
    let gap = Infinity;
    for (let i = 0; i < count; i += 6) gap = Math.min(gap, line[i].distanceToSquared(eye));
    const close = !this.far || gap < (this.close ? LEAVE : NEAR) ** 2;
    if (close !== this.close) { this.close = close; this.near.model.group.visible = close; this.far!.model.group.visible = !close; }
    const skin = close ? this.near : this.far!, state = `${push.x.toFixed(3)} ${push.y.toFixed(3)} ${push.z.toFixed(3)} ${gone.toFixed(4)} ${plump.toFixed(3)} ${drink.toFixed(3)} ${shiver ? clock : 0}`;
    if (state !== this.last) {
      this.last = state;
      for (let i = 0; i < count; i++) {
        const t = i / PARTS, w = Math.exp(-(((t - grip) / bell) ** 2)) * Math.min(1, t * 9) * Math.min(1, (1 - t) * 14 + 0.15), p = line[i], s = shiver ? shiver * Math.sin(clock * 55 + i * 0.7) * Math.min(1, t * 6) : 0;
        now[i * 3] = p.x + push.x * w + s; now[i * 3 + 1] = p.y + push.y * w + s * 0.6; now[i * 3 + 2] = p.z + push.z * w - s;
        swell[i] = 1 + plump * (0.6 + 0.4 * Math.sin(t * 21)) + (drink >= 0 ? gulp * Math.exp(-(((t - drink) / 0.045) ** 2)) : 0);
      }
      this.near.shown = this.far ? (this.far.shown = -1) : -1;
    }
    if (skin.shown < 0) { skin.shown = 1; skin.lay(gone * PARTS); }
    const fresh = Math.round(this.fresh * 24) / 24;
    if (skin.painted !== fresh) { skin.painted = fresh; skin.dye(fresh); }
  }
  /** What stops people and wheels, for as much of it as is left: capsules, in the frame of the dam. */
  solids(radius: (t: number) => number, left = 1): RAPIER.ColliderDesc[] {
    const list: RAPIER.ColliderDesc[] = [], way = new THREE.Vector3(), turn = new THREE.Quaternion(), step = 5, end = Math.floor(PARTS * left);
    for (let n = 0; n + step <= end; n += step) { const a = this.line[n], b = this.line[n + step], long = way.copy(b).sub(a).length(); turn.setFromUnitVectors(UP, way.divideScalar(long)); list.push(RAPIER.ColliderDesc.capsule(long / 2, radius(n / PARTS)).setTranslation((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2).setRotation(turn).setFriction(0.9)); }
    return list;
  }
  get triangles(): number { return (this.close ? this.near : this.far!).model.triangles; }
}
