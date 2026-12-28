import * as THREE from 'three';
import type { Mood } from '../architecture/material';
import { Builder, curve, disc, stroke, type P3 } from '../architecture/mesh';
import { Model } from '../architecture/model';
import * as parts from '../architecture/parts';

const P = parts.PAINT;
export type Materials = { wall: THREE.Material; plant: THREE.Material };
export type Who = 'mushroom' | 'leek' | 'bucket' | 'onion';

/** People of the relay, until real models take their place: a body, two arms that move, two legs that swing. */
export class Folk {
  readonly group = new THREE.Group();
  private readonly models: Model[] = [];
  private readonly arms: THREE.Group[] = [];
  private readonly legs: THREE.Group[] = [];
  private readonly body = new THREE.Group();
  private clock = Math.random() * 9;
  private stride = 0;
  /** Arms: 0 along the body, 1 straight in front. `busy`: they work. */
  reach = 0;
  busy = 0;
  asleep = false;
  private hail = 0;
  private readonly before = new THREE.Vector3();

  constructor(who: Who, mood: Mood, materials: Materials, private readonly tall = 1.25) {
    const make = (into: THREE.Object3D, draw: (b: Builder) => void) => { const b = new Builder(false, 0); draw(b.reseed(7)); const model = new Model(b, mood, materials); into.add(model.group); this.models.push(model); };
    this.group.add(this.body);
    make(this.body, (b) => BODY[who](b));
    const { shoulder, hip, limb, tint } = FRAME[who];
    for (const s of [-1, 1]) {
      const arm = new THREE.Group(), leg = new THREE.Group();
      arm.position.set(s * shoulder[0], shoulder[1], shoulder[2]);
      leg.position.set(s * hip[0], hip[1], 0);
      make(arm, (b) => { b.tube(curve([[0, 0, 0], [s * 0.05, -0.16, 0.02], [s * 0.02, -0.36, 0.05]], 8), limb, 7, { color: tint, kind: 'plain', ghost: true }); b.at([s * 0.02, -0.41, 0.05], 0, () => parts.ball(b, limb * 1.5, tint, limb * 2.6)); });
      make(leg, (b) => { b.tube([[0, 0.05, 0], [0, -hip[1] + 0.06, 0]], limb * 1.15, 7, { color: tint, kind: 'plain', ghost: true }); b.at([0, -hip[1], 0.04], 0, () => b.lathe([[0, 0], [0.1, 0], [0.11, 0.05], [0.06, 0.11], [0, 0.12]], 9, { color: who === 'bucket' ? tint : P.bark, kind: 'plain', ghost: true })); });
      this.arms.push(arm); this.legs.push(leg);
      this.body.add(arm); this.group.add(leg);
    }
    if (who === 'bucket') make(this.arms[1], (b) => { b.at([0.02, -0.78, 0.07], 0, () => { b.lathe([[0.12, 0], [0.17, 0.26], [0.18, 0.27], [0.155, 0.26], [0.11, 0.02], [0, 0.02]], 12, { color: 0x8d9aa0, kind: 'metal', wear: 0.2, ghost: true }); b.tube(curve([[-0.17, 0.26, 0], [0, 0.42, 0], [0.17, 0.26, 0]], 8), 0.01, 4, { color: P.iron, kind: 'metal', ghost: true }); }); });
    this.group.scale.setScalar(tall / FRAME[who].tall);
  }

  /** An arm in the air, for a moment. */
  wave(): void { this.hail = 1.6; }
  put(at: THREE.Vector3, heading: number): this { this.group.position.copy(at); this.group.rotation.y = heading; this.before.copy(at); return this; }

  update(dt: number): void {
    this.clock += dt;
    const { clock, group, body, arms, legs } = this, gone = Math.hypot(group.position.x - this.before.x, group.position.z - this.before.z), walking = dt > 0 ? Math.min(1, gone / dt / 0.5) : 0;
    this.before.copy(group.position);
    this.stride += (gone / this.tall) * 7;
    const swing = Math.sin(this.stride) * 0.6 * walking, breath = this.asleep ? 0 : 1;
    legs[0].rotation.x = swing; legs[1].rotation.x = -swing;
    body.position.y = 0.03 * walking * Math.abs(Math.cos(this.stride)) + 0.008 * breath * Math.sin(clock * 2.1);
    body.rotation.set(this.asleep ? 0.1 : 0.02 * Math.sin(clock * 1.3), 0, breath * 0.035 * Math.sin(clock * 1.7) + 0.05 * swing);
    this.hail = Math.max(0, this.hail - dt);
    const up = Math.min(1, this.hail * 3);
    arms.forEach((arm, k) => { arm.rotation.x = -1.45 * this.reach + (k ? swing : -swing) * 0.7 - this.busy * (0.5 + 0.4 * Math.sin(clock * 7 + k * 1.9)) - (k ? 0 : up * 2.6); arm.rotation.z = (k ? 1 : -1) * 0.16 * (1 - this.reach) + (k ? 0 : up * 0.3 * Math.sin(clock * 11)); });
  }
  dispose(): void { this.group.removeFromParent(); for (const model of this.models) model.group.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); }
}

const FRAME: Record<Who, { shoulder: P3; hip: [number, number]; limb: number; tint: number; tall: number }> = {
  mushroom: { shoulder: [0.24, 0.72, 0.03], hip: [0.11, 0.2], limb: 0.045, tint: 0xead9b8, tall: 1.35 },
  leek: { shoulder: [0.2, 1.05, 0.03], hip: [0.1, 0.34], limb: 0.04, tint: 0xe9ecc9, tall: 1.9 },
  bucket: { shoulder: [0.16, 0.9, 0.02], hip: [0.09, 0.42], limb: 0.03, tint: 0x9b8a55, tall: 1.6 },
  onion: { shoulder: [0.3, 0.6, 0.03], hip: [0.13, 0.2], limb: 0.045, tint: 0xd9a2a8, tall: 1.2 },
};
/** Two beads, a mouth, red cheeks. */
function face(b: Builder, y: number, z: number, wide = 0.1, mouth = 0.05): void {
  for (const s of [-1, 1]) {
    b.at([s * wide, y, z], 0, () => { parts.ball(b, 0.032, 0x1b1614, 0.075); b.at([0.008, 0.048, 0.026], 0, () => parts.ball(b, 0.01, P.white, 0.018)); });
    b.at([s * wide * 1.75, y - 0.035, z - 0.012], s * 0.35, () => b.slab(disc(0.03, 0, 0, 10), 0.01, { color: 0xe08a72, kind: 'plain', ghost: true, front: true, bevel: 0 }));
  }
  b.at([0, y - 0.03, z + 0.022], 0, () => b.slab(stroke([[-mouth, 0.01], [0, -0.016], [mouth, 0.01]], () => 0.014), 0.008, { color: 0x3a1f17, kind: 'plain', ghost: true, front: true, bevel: 0 }));
}
function hat(b: Builder, y: number, r: number, tint: number): void { b.at([0, y, 0], 0, () => b.lathe([[r * 1.9, -0.03], [r * 1.85, 0], [r * 1.05, 0.03], [r, 0.18], [r * 0.7, 0.25], [0, 0.23]], 16, { color: tint, kind: 'cloth', ghost: true })); }
const BODY: Record<Who, (b: Builder) => void> = {
  mushroom(b) {
    b.lathe([[0.02, 0.14], [0.22, 0.17], [0.27, 0.3], [0.25, 0.55], [0.2, 0.85], [0.19, 0.98]], 18, { color: 0xf0e2c4, kind: 'plain', ghost: true });
    b.lathe([[0.18, 0.93], [0.42, 0.88], [0.5, 0.9], [0.5, 0.97], [0.42, 1.14], [0.25, 1.28], [0, 1.34]], 22, { color: 0xa8482f, kind: 'plain', ghost: true });
    for (let k = 0; k < 9; k++) { const a = k * 2.399, t = 0.25 + 0.6 * ((k + 0.5) / 9), r = 0.5 * Math.sin(t * 1.5); b.at([Math.sin(a) * r, 0.9 + 0.44 * Math.cos(t * 1.5) - 0.02, Math.cos(a) * r], a, () => b.slab(disc(0.05 + 0.03 * (k % 3), 0, 0, 10), 0.02, { color: 0xf3e6cb, kind: 'plain', ghost: true, bevel: 0.008 }), -Math.PI / 2 + t * 1.35); }
    // An apron tied behind.
    b.sheet((u, v) => { const a = (0.5 - u) * 2.3, y = 0.62 - v * 0.43, r = 0.268 + 0.02 * v; return [Math.sin(a) * r, y, Math.cos(a) * r]; }, 10, 5, 0.012, { color: P.white, kind: 'cloth', ghost: true });
    face(b, 0.78, 0.2);
    b.at([0, 0.72, 0.225], 0, () => b.slab(stroke([[-0.09, -0.012], [-0.045, 0.012], [0, -0.004], [0.045, 0.012], [0.09, -0.012]], () => 0.034), 0.03, { color: 0x6b3d25, kind: 'plain', ghost: true, front: true, bevel: 0.006 }));
  },
  leek(b) {
    b.lathe([[0.05, 0.28], [0.17, 0.32], [0.2, 0.45], [0.17, 0.75], [0.165, 1.15], [0.17, 1.35]], 16, { color: 0xf1efd6, kind: 'plain', ghost: true });
    b.lathe([[0.171, 1.3], [0.176, 1.4], [0.16, 1.5]], 16, { color: 0xb9cc7f, kind: 'plain', ghost: true });
    for (let k = 0; k < 11; k++) b.blade([0, 1.42, 0], k * 2.399, 1.2 - (k % 4) * 0.12, 0.75 + 0.1 * (k % 3), 0.19, 0.9, 0x8fb053, 0x3f7a3b, 5);
    b.lathe([[0.19, 0.5], [0.205, 0.56], [0.2, 0.6]], 14, { color: P.bark, kind: 'plain', ghost: true });
    for (const x of [-0.13, 0.02, 0.14]) b.at([x, 0.46, 0.17], 0, () => b.box(0.07, 0.12, 0.05, { color: P.wood, kind: 'wood', ghost: true }));
    hat(b, 1.36, 0.175, P.bark);
    face(b, 1.16, 0.155, 0.075, 0.045);
  },
  bucket(b) {
    // Grass that took the shape of somebody: twisted stems, antlers of dry twigs, no face.
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; b.tube(curve([[Math.sin(a) * 0.07, 0.38, Math.cos(a) * 0.05], [Math.sin(a + 1) * 0.14, 0.65, Math.cos(a + 1) * 0.1], [Math.sin(a + 2) * 0.12, 0.92, Math.cos(a + 2) * 0.09], [Math.sin(a + 3) * 0.04, 1.08, Math.cos(a + 3) * 0.04 + 0.05]], 10), 0.035, 6, { color: k % 2 ? 0x9b8a55 : 0x83784a, kind: 'wood', ghost: true }); }
    b.at([0, 1.2, 0.1], 0, () => b.lathe([[0, -0.12], [0.08, -0.06], [0.1, 0.03], [0.06, 0.12], [0, 0.15]], 9, { color: 0xa39a63, kind: 'wood', ghost: true }));
    for (const s of [-1, 1]) { b.tube(curve([[s * 0.05, 1.3, 0.08], [s * 0.16, 1.45, 0.04], [s * 0.24, 1.62, 0.08]], 8), (t) => 0.017 * (1 - 0.6 * t), 5, { color: P.bark, kind: 'wood', ghost: true }); b.tube([[s * 0.15, 1.44, 0.04], [s * 0.1, 1.6, 0.1]], 0.01, 4, { color: P.bark, kind: 'wood', ghost: true }); b.tube([[s * 0.19, 1.51, 0.05], [s * 0.32, 1.54, 0]], 0.01, 4, { color: P.bark, kind: 'wood', ghost: true }); }
    for (let k = 0; k < 14; k++) b.blade([b.between(-0.1, 0.1), b.between(0.45, 1.1), b.between(-0.08, 0.08)], b.random() * 6.28, b.between(-0.3, 0.8), 0.24, 0.035, 0.7, 0xa39a5a, 0xc0b06b, 3);
  },
  onion(b) {
    b.lathe([[0.04, 0.12], [0.24, 0.17], [0.36, 0.36], [0.34, 0.6], [0.2, 0.82], [0.07, 0.95], [0.05, 1.02]], 20, { color: 0xc9677a, kind: 'plain', ghost: true });
    for (let k = 0; k < 7; k++) b.blade([0, 0.98, 0], k * 2.399, 1.3 - (k % 3) * 0.2, 0.42, 0.07, 0.8, P.lime, P.green, 4);
    hat(b, 0.86, 0.15, P.gold);
    face(b, 0.62, 0.32);
  },
};
