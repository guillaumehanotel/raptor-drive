import * as THREE from 'three';
import type { Mood } from '../../architecture/material';
import { Builder, type P3 } from '../../architecture/mesh';
import { Model } from '../../architecture/model';
import { PORTAL } from './plan';

const X = [21, 101], Z = [-46, 58], N = 40; // m of the bed it may cover, in the frame of the dam, and its cells
const smooth = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** What was behind the great gate: for some seconds the whole foot of the wall is under water, then it finds its bed. */
export class Surge {
  readonly model: Model;
  /** Where it is tearing the ground up now. */
  readonly edge: P3[] = [];
  private readonly mesh: THREE.Mesh;
  private readonly points: { i: number; x: number; z: number; ground: number; far: number; rim: number; seed: number }[] = [];

  constructor(ground: (x: number, z: number) => number, mood: Mood, paints: { wall: THREE.Material; plant: THREE.Material }) {
    const b = new Builder();
    b.sheet((u, v) => [X[0] + (X[1] - X[0]) * v, 0, Z[0] + (Z[1] - Z[0]) * u], N, N, 0.01, { color: 0x3fb8bd, kind: 'water', ghost: true, front: true });
    this.model = new Model(b, mood, paints);
    this.mesh = this.model.group.children[0] as THREE.Mesh;
    this.mesh.castShadow = false; this.mesh.visible = false; this.mesh.frustumCulled = false;
    const { position } = this.mesh.geometry.attributes, known = new Map<string, number>();
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), z = position.getZ(i), key = `${x.toFixed(1)} ${z.toFixed(1)}`;
      if (!known.has(key)) known.set(key, ground(x, z));
      // It leaves by the canyon, faster than by the sides.
      const dx = x - PORTAL.x - 2, dz = z - 3, seed = Math.sin(x * 0.31 + z * 0.17) + Math.sin(z * 0.43 - x * 0.11 + 2) + 0.5 * Math.sin(x * 0.9 + z * 1.1);
      this.points.push({ i, x, z, ground: known.get(key)!, far: Math.hypot(dx * 0.92, dz * (dz > 0 ? 1.05 : 1.35)) + 1.7 * seed, rim: Math.min(x - X[0] + 6, X[1] - x, z - Z[0], Z[1] - z), seed });
    }
  }
  /** `t` s since the gate fell; less than 0: gone. */
  set(t: number): void {
    const { mesh, points, edge } = this, on = t > 0.5 && t < 12.5;
    mesh.visible = on; edge.length = 0;
    if (!on) return;
    const { position } = mesh.geometry.attributes, front = 26 * (1 - Math.exp(-(t - 0.5) / 0.8)) + 9.5 * Math.min(t - 0.5, 5), left = 1.5 * smooth(4.2, 12, t);
    for (const { i, x, z, ground, far, rim, seed } of points) {
      const behind = front - far, tired = Math.max(0, 1 - far / 82);
      let up = -0.6;
      if (behind > -2) up = -0.6 * (1 - smooth(-2, 1, behind)) + smooth(-1.5, 1.5, behind) * tired * (0.55 + 1.5 * Math.exp(-(((behind - 3) / 4.2) ** 2)) + 0.1 * Math.sin(x * 0.7 - t * 5) + 0.07 * seed);
      up -= left + 0.8 * (1 - smooth(0, 10, rim));
      const y = ground + Math.max(-0.7, up);
      position.setY(i, y);
      if (behind > -1 && behind < 4 && up > 0.15 && t < 6) edge.push([x, y, z]);
    }
    position.needsUpdate = true;
  }
}
