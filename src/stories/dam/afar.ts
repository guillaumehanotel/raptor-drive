import * as THREE from 'three';
import type { Mood } from '../../architecture/material';
import { Builder, curve, type Look, type P3 } from '../../architecture/mesh';
import { Model } from '../../architecture/model';
import { save } from '../../atlas/save';
import type { CantonLand } from '../../canton/land';
import { fetchModel } from '../../quarter/ensemble';
import { Frame, LAKE_LEVEL, MOUTHS, PORTAL, RIVER } from './plan';

const WATER: Look = { color: 0x3fb8bd, kind: 'water', ghost: true }, FALL: Look = { color: 0, kind: 'water', wear: 1.2, ghost: true };
export const REACH = 14; // m, of what a mouth throws

/** Water that falls: `line` its middle, `wide` m. How far it is and how near its edge are in its paint (src/architecture/material.ts). */
export function falling(b: Builder, line: readonly P3[], wide: (t: number) => number, side: P3 = [0, 0, 1]): void {
  const way = curve([...line], 16);
  b.sheet((u, v) => { const q = v * (way.length - 1), i = Math.min(way.length - 2, q | 0), f = q - i, w = (u - 0.5) * wide(v), belly = 0.16 * wide(v) * Math.cos((u - 0.5) * Math.PI); return [way[i][0] + (way[i + 1][0] - way[i][0]) * f + side[0] * w + side[2] * belly, way[i][1] + (way[i + 1][1] - way[i][1]) * f, way[i][2] + (way[i + 1][2] - way[i][2]) * f + side[2] * w + side[0] * belly]; }, 10, 18, 0.03, FALL, FALL, (u, v) => (Math.round(v * 255) << 16) | (Math.round(Math.abs(u - 0.5) * 2 * 255) << 8));
}

/** The dam as the whole canton sees it, and its water once it is back: for src/canton/works.ts, from the start. */
export class Afar {
  readonly group = new THREE.Group();
  readonly frame: Frame;
  /** m along the river, and its level: for what grows on its banks. In the frame of the dam. */
  readonly banks: { at: THREE.Vector3; wide: number; side: THREE.Vector3 }[] = [];
  private readonly wall: Model[] = [];
  private readonly thirst: Model[] = [];
  private readonly water: { lake: THREE.Object3D; river: THREE.Mesh; whole: number; falls: THREE.Object3D };
  private hidden = false;
  private risen = 0;

  constructor(at: { x: number; y: number; z: number; heading: number }, private readonly land: CantonLand, mood: Mood, paints: { wall: THREE.Material; plant: THREE.Material }) {
    this.frame = new Frame(new THREE.Vector3(at.x, at.y, at.z), at.heading);
    this.group.position.copy(this.frame.at); this.group.quaternion.copy(this.frame.quaternion);
    const model = (draw: (b: Builder) => void) => { const b = new Builder(); draw(b.reseed(4)); const one = new Model(b, mood, paints); for (const mesh of one.group.children) mesh.castShadow = false; this.group.add(one.group); return one; };
    const lake = model((b) => b.sheet((u, v) => [-6 - v * 330, 0, -210 + u * 380], 12, 12, 0.05, WATER)), river = model((b) => this.river(b)), falls = model((b) => {
      falling(b, [[PORTAL.x - 3, PORTAL.y + 4.6, 0], [PORTAL.x + 0.6, PORTAL.y + 4.3, 0], [PORTAL.x + 4.4, PORTAL.y + 2.2, 0.4], [PORTAL.x + 6.4, PORTAL.y - 0.4, 0.8]], () => 6.4);
      for (const [x, y, z] of MOUTHS) falling(b, [[x - 0.4, y - 0.4, z], [x + 3.2, y - 0.7, z], [x + REACH * 0.55, y - 4.6, z], [x + REACH * 0.85, y - 10, z], [x + REACH, y - 17, z]], (t) => 1.9 + 1.6 * t);
    });
    const mesh = river.group.children[0] as THREE.Mesh;
    this.water = { lake: lake.group, river: mesh, whole: 150 * 5 * 6, falls: falls.group };
    this.flood(save.job('dam-root') === 'done' ? 1 : 0);
    void this.fetch(mood, paints);
  }
  private async fetch(mood: Mood, paints: { wall: THREE.Material; plant: THREE.Material }): Promise<void> {
    for (const [name, list] of [['afar', this.wall], ['thirst', this.thirst]] as const) try { const one = new Model(await fetchModel(`stories.dam.${name}.low`), mood, paints); list.push(one); this.group.add(one.group); } catch (error) { console.warn(String(error)); }
    this.show();
  }
  private show(): void { for (const one of this.wall) one.group.visible = !this.hidden; for (const one of this.thirst) one.group.visible = !this.hidden && this.risen < 1; }
  /** The story draws all of it itself while one is close. */
  hide(on: boolean): void { this.hidden = on; this.show(); }
  /** 0 = nothing, 1 = the lake is up and the river goes to the end of the canyon. */
  flood(t: number): void {
    this.risen = t;
    const { lake, river, whole, falls } = this.water;
    lake.visible = river.visible = falls.visible = t > 0;
    lake.position.y = LAKE_LEVEL.dry + (LAKE_LEVEL.full - LAKE_LEVEL.dry) * Math.min(1, t * 1.4) ** 0.6;
    river.geometry.setDrawRange(0, Math.max(6, Math.floor((whole * Math.min(1, t)) / 30) * 30));
    this.show();
  }
  /** On the ground of the canyon, always going down. */
  private river(b: Builder): void {
    const way = curve(RIVER.map(([x, z]) => [x, 0, z] as P3), 150), p = new THREE.Vector3(), side = new THREE.Vector3(), { frame, land } = this, ground = (x: number, z: number) => { frame.out(x, 0, z, p); return land.height(p.x, p.z) - frame.at.y; };
    let level = Infinity;
    const rows = way.map(([x, , z], k) => {
      const a = way[Math.max(0, k - 1)], c = way[Math.min(way.length - 1, k + 1)];
      side.set(-(c[2] - a[2]), 0, c[0] - a[0]).normalize();
      const wide = 3.6 + 1.2 * Math.sin(k * 0.23) + 0.9 * Math.sin(k * 0.61 + 1) + (k < 14 ? 2.4 * (1 - k / 14) : 0), heights = [-0.9, -0.45, 0, 0.45, 0.9].map((s) => ground(x + side.x * s * wide, z + side.z * s * wide)).sort((m, n) => m - n);
      level = Math.min(level, heights[3] + 0.2);
      this.banks.push({ at: new THREE.Vector3(x, level, z), wide, side: side.clone() });
      return { x, z, wide, level, sx: side.x, sz: side.z };
    });
    b.sheet((u, v) => { const q = v * (rows.length - 1), i = Math.min(rows.length - 2, q | 0), f = q - i, r = rows[i], n = rows[i + 1], mix = (a: number, c: number) => a + (c - a) * f, w = (0.5 - u) * 2 * mix(r.wide, n.wide); return [mix(r.x, n.x) + mix(r.sx, n.sx) * w, mix(r.level, n.level), mix(r.z, n.z) + mix(r.sz, n.sz) * w]; }, 5, 150, 0.04, WATER);
  }
}
