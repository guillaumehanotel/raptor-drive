import * as THREE from 'three';
import type { Mood } from '../../architecture/material';
import { Builder, curve, type Look, type P3 } from '../../architecture/mesh';
import { Model } from '../../architecture/model';
import { save } from '../../atlas/save';
import type { CantonLand } from '../../canton/land';
import { fetchModel } from '../../quarter/ensemble';
import { BROOKS, Frame, LAKE_LEVEL, MOUTHS, PORTAL, RIVER } from './plan';

const WATER: Look = { color: 0x3fb8bd, kind: 'water', ghost: true }, FALL: Look = { color: 0, kind: 'water', wear: 1.2, ghost: true }, BACK: Look = { ...FALL, color: 0x605000 }, MUD: Look = { color: 0x94502f, kind: 'sand', wear: 0.1, ghost: true };
/** x, z, m, how much longer than wide, rad: puddles. */
const POOLS: readonly (readonly [number, number, number, number, number])[] = [[46, -9, 2.6, 1.7, 0.4], [39, -22, 1.7, 1.5, 1.1], [58, -17, 1.9, 1.8, -0.3], [74, 12, 2.1, 1.6, 0.8], [70, -20, 1.4, 1.4, 0.2], [86, -2, 1.8, 1.9, 1.3], [52, -31, 1.5, 1.6, 0.7], [84, 20, 1.3, 1.5, 0.5]];
const TORN = 11, STEP = 7.5; // steps of white water below the great gate, m each
export const REACH = 14; // m, of what a mouth throws

/** Water that falls: `line` its middle, `wide` m. How far it is and how near its edge are in its paint (src/architecture/material.ts). */
export function falling(b: Builder, line: readonly P3[], wide: (t: number) => number, side: P3 = [0, 0, 1]): void {
  const way = curve([...line], 16);
  b.sheet((u, v) => { const q = v * (way.length - 1), i = Math.min(way.length - 2, q | 0), f = q - i, w = (u - 0.5) * wide(v), belly = 0.16 * wide(v) * Math.cos((u - 0.5) * Math.PI); return [way[i][0] + (way[i + 1][0] - way[i][0]) * f + side[0] * w + side[2] * belly, way[i][1] + (way[i + 1][1] - way[i][1]) * f, way[i][2] + (way[i + 1][2] - way[i][2]) * f + side[2] * w + side[0] * belly]; }, 10, 18, 0.005, FALL, BACK, (u, v) => (Math.round(v * 255) << 16) | (Math.round(Math.abs(u - 0.5) * 2 * 255) << 8) | Math.round(6 + u * 249));
}

/** White water that runs almost flat: strands drawn out, whiter where it stumbles. `form` as Builder.sheet. */
export function running(b: Builder, form: (u: number, v: number) => P3, nu: number, nv: number, from = 0.18, to = 0.86): void { b.sheet(form, nu, nv, 0.005, FALL, BACK, (u, v) => (Math.round((from + (to - from) * v) * 255) << 16) | (Math.round(Math.max(Math.abs(u - 0.5) * 1.6, Math.abs(v - 0.45) * 1.8) * 255) << 8) | Math.round(6 + u * 249)); }

/** The dam as the whole canton sees it, and its water once it is back: for src/canton/works.ts, from the start. */
export class Afar {
  readonly group = new THREE.Group();
  readonly frame: Frame;
  /** m along the river, and its level: for what grows on its banks. In the frame of the dam. */
  readonly banks: { at: THREE.Vector3; wide: number; side: THREE.Vector3 }[] = [];
  private readonly wall: Model[] = [];
  private readonly thirst: Model[] = [];
  private readonly water: { lake: THREE.Object3D; river: THREE.Mesh; shore: THREE.Mesh; torn: THREE.Mesh; left: THREE.Object3D; brooks: THREE.Mesh[]; whole: number; falls: THREE.Object3D };
  /** Trunks one bumps into, in the frame of the dam. */
  readonly trunks: THREE.Vector3[] = [];
  private readonly green: { mesh: THREE.InstancedMesh; grows: { at: THREE.Vector3; turn: number; size: number; from: number }[] }[] = [];
  private sown = false; private grown = -1;
  private hidden = false;
  private risen = 0;

  constructor(at: { x: number; y: number; z: number; heading: number }, private readonly land: CantonLand, private readonly mood: Mood, private readonly paints: { wall: THREE.Material; plant: THREE.Material }) {
    this.frame = new Frame(new THREE.Vector3(at.x, at.y, at.z), at.heading);
    this.group.position.copy(this.frame.at); this.group.quaternion.copy(this.frame.quaternion);
    const model = (draw: (b: Builder) => void) => { const b = new Builder(); draw(b.reseed(4)); const one = new Model(b, mood, paints); for (const mesh of one.group.children) mesh.castShadow = false; this.group.add(one.group); return one; };
    const lake = model((b) => b.sheet((u, v) => [-6 - v * 330, 0, 170 - u * 380], 12, 12, 0.05, WATER)), river = model((b) => this.river(b)), shore = model((b) => this.shore(b)), torn = model((b) => this.torn(b)), left = model((b) => this.left(b)), brooks = BROOKS.map((way) => model((b) => this.brook(b, way)).group.children[0] as THREE.Mesh), falls = model((b) => {
      falling(b, [[PORTAL.x - 3, PORTAL.y + 4.6, 0], [PORTAL.x + 0.6, PORTAL.y + 4.3, 0], [PORTAL.x + 4.4, PORTAL.y + 2.2, 0.4], [PORTAL.x + 6.4, PORTAL.y - 0.4, 0.8]], () => 6.4);
      for (const [x, y, z] of MOUTHS) falling(b, [[x - 0.4, y - 0.4, z], [x + 3.2, y - 0.7, z], [x + REACH * 0.55, y - 4.6, z], [x + REACH * 0.85, y - 10, z], [x + REACH, y - 17, z]], (t) => 1.9 + 1.6 * t);
    });
    const mesh = river.group.children[0] as THREE.Mesh;
    this.water = { lake: lake.group, river: mesh, shore: shore.group.children[0] as THREE.Mesh, torn: torn.group.children[0] as THREE.Mesh, left: left.group, brooks, whole: 150 * 5 * 6, falls: falls.group };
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
    const { lake, river, shore, torn, left, brooks, whole, falls } = this.water, part = Math.min(1, t);
    lake.visible = river.visible = shore.visible = torn.visible = falls.visible = t > 0; left.visible = t > 0.4;
    shore.geometry.setDrawRange(0, Math.max(1, Math.floor(149 * part)) * 48); torn.geometry.setDrawRange(0, Math.min(TORN, Math.ceil((430 * part) / STEP)) * 2 * 8 * 5 * 6);
    lake.position.y = LAKE_LEVEL.dry + (LAKE_LEVEL.full - LAKE_LEVEL.dry) * Math.min(1, t * 1.4) ** 0.6;
    river.geometry.setDrawRange(0, Math.max(6, Math.floor((whole * Math.min(1, t)) / 30) * 30));
    for (const one of brooks) { one.visible = t > 0.04; one.geometry.setDrawRange(0, Math.max(1, Math.floor(24 * Math.min(1, (t - 0.04) * 5))) * 30); }
    this.show();
    if (t > 0) void this.sow();
    this.grow(t);
  }
  /** On the ground of the canyon, always going down. */
  private river(b: Builder): void {
    // It ends in a pond, where the floor of the canyon stops going down.
    const wide = (k: number) => (k > 132 ? (3.4 + 6.8 * Math.sin((Math.min(1, (k - 132) / 7) * Math.PI) / 2)) * Math.sqrt(Math.max(0.0004, 1 - (Math.max(0, k - 140) / 10) ** 2)) : 3.6 + 1.2 * Math.sin(k * 0.23) + 0.9 * Math.sin(k * 0.61 + 1) + (k < 14 ? 2.4 * (1 - k / 14) : 0));
    const rows = this.bed(RIVER, 150, wide, 0.2);
    for (const one of rows.slice(131)) one.level = rows[130].level; // the pond is level, and its own banks are its shore
    for (const { x, z, wide: w, level, sx, sz } of rows) this.banks.push({ at: new THREE.Vector3(x, level, z), wide: w, side: new THREE.Vector3(sx, 0, sz) });
    this.lay(b, rows);
  }
  /** The dark earth it soaks, a hand higher than the water: without a bank a river is a ribbon somebody laid there. */
  private shore(b: Builder): void {
    const { banks } = this, last = banks.length - 1;
    b.sheet((u, v) => {
      const q = Math.min(last - 0.001, v * last), i = Math.floor(q), f = q - i, r = banks[i], n = banks[i + 1], s = u * 2 - 1, side = Math.sign(s), far = Math.abs(s), w = r.wide + (n.wide - r.wide) * f, cx = r.at.x + (n.at.x - r.at.x) * f, cz = r.at.z + (n.at.z - r.at.z) * f, level = r.at.y + (n.at.y - r.at.y) * f, sx = r.side.x + (n.side.x - r.side.x) * f, sz = r.side.z + (n.side.z - r.side.z) * f;
      // By quarters: under the water, its edge, the top of the bank, and down to the sand.
      const ragged = 0.35 * Math.sin(q * 1.9 + side) + 0.25 * Math.sin(q * 0.71 + 2 * side), out = far < 0.26 ? 0 : far < 0.51 ? w * 0.93 : far < 0.76 ? w + 0.7 + 0.5 * ragged : w + 3.1 + 1.6 * ragged, x = cx + sx * side * out, z = cz + sz * side * out, ground = this.ground(x, z);
      return [x, far < 0.26 ? level - 0.5 : far < 0.51 ? level - 0.12 : far < 0.76 ? Math.max(ground + 0.07, Math.min(level + 0.16, ground + 0.6)) : ground - 0.05, z];
    }, 8, last, 0.02, MUD);
  }
  /** What the first wave leaves all over the foot of the wall: puddles in their mud, where one drives through. */
  private left(b: Builder): void {
    for (const [x, z, r, long, turn] of POOLS) {
      const own = (a: number, d: number): [number, number] => { const m = Math.sin(a) * d * long, n = Math.cos(a) * d; return [x + m * Math.cos(turn) + n * Math.sin(turn), z - m * Math.sin(turn) + n * Math.cos(turn)]; }, ragged = (a: number) => 1 + 0.16 * Math.sin(a * 2 + x) + 0.1 * Math.sin(a * 5 + z);
      const rim = Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * Math.PI * 2; return this.ground(...own(a, r * ragged(a))); }).sort((m, n) => m - n), level = rim[7] + 0.03;
      b.sheet((u, v) => { const a = u * Math.PI * 2, d = r * ragged(a) * [0, 0.93, 1.13, 1.5][Math.round(v * 3)], [px, pz] = own(a, d), g = this.ground(px, pz), k = Math.round(v * 3); return [px, k === 0 ? level - 0.3 : k === 1 ? level - 0.04 : k === 2 ? Math.max(g + 0.05, level + 0.05) : g - 0.05, pz]; }, 28, 3, 0.02, MUD);
      b.sheet((u, v) => { const a = u * Math.PI * 2, [px, pz] = own(a, r * ragged(a) * 1.08 * v); return [px, level, pz]; }, 24, 1, 0.02, WATER);
    }
  }
  /** Below the great gate it stumbles, step after step. */
  private torn(b: Builder): void {
    const { banks } = this, long: number[] = [0];
    for (let k = 1; k < banks.length; k++) long.push(long[k - 1] + banks[k].at.distanceTo(banks[k - 1].at));
    const on = (d: number, s: number, up: number): P3 => { let k = 0; while (k + 2 < long.length && long[k + 1] < d) k++; const f = (d - long[k]) / (long[k + 1] - long[k]), a = banks[k], c = banks[k + 1], w = (a.wide + (c.wide - a.wide) * f) * 0.94 * s; return [a.at.x + (c.at.x - a.at.x) * f + (a.side.x + (c.side.x - a.side.x) * f) * w, a.at.y + (c.at.y - a.at.y) * f + up, a.at.z + (c.at.z - a.at.z) * f + (a.side.z + (c.side.z - a.side.z) * f) * w]; };
    for (let k = 0; k < TORN; k++) for (const half of [0, 1]) { const from = 3 + k * STEP + half * STEP * 0.45, tall = 0.42 * (1 - k / (TORN + 2)); running(b, (u, v) => on(from + v * STEP * 1.25, half ? u * 0.98 : u * 0.98 - 0.98, 0.05 + tall * Math.sin(Math.min(1, v * 2.2 + 0.12) * Math.PI) ** 2 * (1 - v) * Math.sin(u * Math.PI)), 5, 8); }
  }
  private brook(b: Builder, way: readonly (readonly [number, number])[]): void { this.lay(b, this.bed(way, 24, (k) => 1.0 + 0.3 * Math.sin(k * 0.9) + (k < 5 ? 0.9 * (1 - k / 5) : 0), 0.12)); }
  private bed(line: readonly (readonly [number, number])[], count: number, wide: (k: number) => number, deep: number): { x: number; z: number; wide: number; level: number; sx: number; sz: number }[] {
    const way = curve(line.map(([x, z]) => [x, 0, z] as P3), count), side = new THREE.Vector3();
    let level = Infinity;
    return way.map(([x, , z], k) => {
      const a = way[Math.max(0, k - 1)], c = way[Math.min(way.length - 1, k + 1)], w = wide(k);
      side.set(-(c[2] - a[2]), 0, c[0] - a[0]).normalize();
      const heights = [-0.9, -0.45, 0, 0.45, 0.9].map((s) => this.ground(x + side.x * s * w, z + side.z * s * w)).sort((m, n) => m - n);
      level = Math.min(level, heights[3] + deep);
      return { x, z, wide: w, level, sx: side.x, sz: side.z };
    });
  }
  private ground(x: number, z: number): number { const p = this.frame.out(x, 0, z); return this.land.height(p.x, p.z) - this.frame.at.y; }
  private lay(b: Builder, rows: { x: number; z: number; wide: number; level: number; sx: number; sz: number }[]): void {
    b.sheet((u, v) => { const q = v * (rows.length - 1), i = Math.min(rows.length - 2, q | 0), f = q - i, r = rows[i], n = rows[i + 1], mix = (a: number, c: number) => a + (c - a) * f, w = (u - 0.5) * 2 * mix(r.wide, n.wide); return [mix(r.x, n.x) + mix(r.sx, n.sx) * w, mix(r.level, n.level), mix(r.z, n.z) + mix(r.sz, n.sz) * w]; }, 5, rows.length - 1, 0.04, WATER);
  }

  /** Reeds, bushes, then trees: they stand up behind the wave, and stay. Fetched once somebody is close, or the river is there. */
  async sow(): Promise<void> {
    if (this.sown) return;
    this.sown = true;
    const { banks, group } = this, dice = (n: number) => { const v = Math.sin(n * 127.1 + 9.2) * 43758.5453; return v - Math.floor(v); };
    const lists: Record<'reeds' | 'bush' | 'poplar', { at: THREE.Vector3; turn: number; size: number; from: number }[]> = { reeds: [], bush: [], poplar: [] };
    // Where one drives down, pulls and turns, nothing taller than a reed.
    const free = (x: number, z: number) => (x < 92 && z > -20) || Math.hypot(x - 116, z - 78) < 20;
    const put = (kind: keyof typeof lists, k: number, s: number, off: number, size: number) => {
      const { at, wide, side } = banks[k], x = at.x + side.x * s * (wide + off), z = at.z + side.z * s * (wide + off), y = this.ground(x, z);
      if (Math.hypot(x - 59, z - 9.4) < 6 || Math.hypot(x - 62, z - 3) < 5 || x < 30 || (kind !== 'reeds' && free(x, z))) return;
      // The train passes there.
      const p = this.frame.out(x, 0, z); if (this.land.roads.around(p.x, p.z).some(({ gap }) => gap < (kind === 'poplar' ? 6 : 4.5))) return;
      if (y < at.y - 0.5 || y > at.y + 3.5) return;
      lists[kind].push({ at: new THREE.Vector3(x, y - 0.05, z), turn: dice(k * 3 + s) * 6.28, size, from: k / banks.length });
      if (kind === 'poplar') this.trunks.push(new THREE.Vector3(x, y, z));
    };
    for (let k = 2; k < banks.length; k++) for (const s of [-1, 1]) {
      const n = k * 7 + s * 3, thick = 0.5 + 0.5 * Math.sin(k * 0.33 + s * 1.7);
      for (let m = 0; m < 2; m++) if (dice(n + m * 57) < 0.3 + 0.65 * thick) put('reeds', k, s, 0.1 + (0.8 + m) * dice(n + 400 + m), 0.8 + 0.8 * dice(n + 800 + m));
      for (let m = 0; m < 2; m++) if (dice(n + 1200 + m * 57) < 0.5 * thick + 0.1) put('bush', k, s, 1.4 + (1.6 + 3 * m) * dice(n + 1600 + m), 1.0 + 1.1 * dice(n + 2000 + m) ** 2);
      if (k % 9 === (s > 0 ? 2 : 6) && dice(n + 2400) < 0.85) for (let m = 0; m < 1 + 2 * dice(n + 2800); m++) put('poplar', Math.min(banks.length - 1, k + m), s, 3.6 + 3.5 * dice(n + 3200 + m), 0.9 + 0.6 * dice(n + 3600 + m));
    }
    // Where the wave went, the sand remembers: tufts and low flowers, thick by the puddles, thinner far from the wall. Nothing a wheel would mind.
    for (let n = 0; n < 230; n++) {
      const near = n % 5 < 3, [px, pz, r, long] = POOLS[n % POOLS.length], a = dice(n + 5000) * 6.28, out = near ? r * long * (0.9 + 0.9 * dice(n + 5400)) : 0, x = near ? px + Math.sin(a) * out : 30 + 62 * dice(n + 5400) ** 1.3, z = near ? pz + Math.cos(a) * out : -40 + 72 * dice(n + 5800);
      if (Math.hypot(x - 59, z - 9.4) < 5 || Math.hypot(x - 62, z - 3) < 3.4 || Math.hypot(x - 60, z - 29) < 3.5) continue;
      const kind = n % 4 === 1 ? 'bush' : 'reeds'; lists[kind].push({ at: new THREE.Vector3(x, this.ground(x, z) - 0.04, z), turn: a * 3, size: (kind === 'bush' ? 0.3 : 0.34) + 0.32 * dice(n + 6200), from: 0.3 + 0.004 * x + 0.1 * dice(n + 6600) });
    }
    try {
      for (const kind of ['reeds', 'bush', 'poplar'] as const) {
        const one = new Model(await fetchModel(`stories.dam.bank-${kind}.far`), this.mood, this.paints);
        for (let part = 0; part < 4; part++) {
          const grows = lists[kind].filter(({ from }) => Math.min(3, Math.floor(from * 4)) === part);
          if (grows.length) for (const mesh of one.group.children as THREE.Mesh[]) {
            const own = new THREE.InstancedMesh(mesh.geometry, mesh.material, grows.length);
            own.receiveShadow = true; own.castShadow = kind !== 'reeds'; own.customDepthMaterial = mesh.customDepthMaterial;
            this.green.push({ mesh: own, grows }); group.add(own);
          }
        }
      }
    } catch (error) { console.warn(String(error)); }
    this.grown = -1; this.grow(1); for (const { mesh } of this.green) { mesh.computeBoundingSphere(); mesh.computeBoundingBox(); }
    if (this.risen > 0) { this.grow(this.risen); return; }
    // Drawn twice while they are as small as dust: their shaders are ready before the wave, not in the middle of it.
    this.grow(1e-6); for (const { mesh } of this.green) mesh.frustumCulled = false;
    for (let n = 0; n < 2; n++) await new Promise((done) => requestAnimationFrame(done));
    for (const { mesh } of this.green) { mesh.frustumCulled = true; mesh.visible = this.risen > 0; }
    this.grow(this.risen);
  }
  private grow(t: number): void {
    if (t === this.grown) return;
    this.grown = t;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), size = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (const { mesh, grows } of this.green) {
      mesh.visible = t > 0;
      if (!mesh.visible) continue;
      grows.forEach(({ at, turn, size: s, from }, k) => {
        const f = Math.min(1, Math.max(0, (t - from * 0.78) / 0.2)), rise = f <= 0 ? 0.0001 : 1 + 2.2 * (f - 1) ** 3 + 1.2 * (f - 1) ** 2; // a little too far, then back
        mesh.setMatrixAt(k, m.compose(at, q.setFromAxisAngle(up, turn), size.set(s * Math.min(1, rise), s * rise, s * Math.min(1, rise)).max(size.clone().setScalar(0.0001))));
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  /** Of the river, by the nearest of its middle. */
  level(x: number, z: number): number { let best = Infinity, y = 0; for (const { at } of this.banks) { const far = (at.x - x) ** 2 + (at.z - z) ** 2; if (far < best) [best, y] = [far, at.y]; } return y; }
  /** m from the middle of the river in shares of its width, and its level, where one stands in the frame of the dam; null away from it. */
  over(x: number, y: number, z: number): THREE.Vector3 | null {
    if (this.risen <= 0) return null;
    for (let k = 0; k < this.banks.length * this.risen; k++) { const { at, wide } = this.banks[k]; if ((at.x - x) ** 2 + (at.z - z) ** 2 < wide * wide && Math.abs(y - at.y) < 1.6) return at; }
    return null;
  }
}
