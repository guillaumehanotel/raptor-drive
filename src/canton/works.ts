import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { Mood } from '../architecture/material';
import { Builder, type Look, type P2, type P3 } from '../architecture/mesh';
import { Model } from '../architecture/model';
import { greatRoot } from '../architecture/street';
import type { Stage } from '../labs/stage';
import type { CantonGround } from './ground';
import type { CantonLand } from './land';
import type { Line } from './roads';

const STONE: Look = { color: 0xdcc39c, kind: 'stone', wear: 0.05, bevel: 0.12 }, CUT: Look = { color: 0xcbb08c, kind: 'stone', wear: 0.1, bevel: 0.08 }, BRICK: Look = { color: 0xb56a48, kind: 'terracotta', bevel: 0.06 }, CONCRETE: Look = { color: 0xc4b195, kind: 'plaster', wear: 0.25, bevel: 0.15 }, IRON: Look = { color: 0x8d4b32, kind: 'metal', wear: 0.5, bevel: 0.02 }, PLANK: Look = { color: 0x8a6748, kind: 'wood', wear: 0.2, bevel: 0.03 };

/** Bridges, tunnel and dam: what carries the roads where the ground does not. They stand from the start: a road is seen from far. */
export class Works {
  readonly group = new THREE.Group();
  private readonly mood = new Mood().set({ uSandy: 0.35, uGrime: 0.4, uMoss: 0, uPower: 1 });

  constructor(private readonly stage: Stage, private readonly land: CantonLand) {
    for (const road of land.roads.lines) for (const [n, [first, last]] of road.spans.entries()) {
      const { kind } = road.plan.spans![n], b = new Builder(), middle = road.at((road.s[first] + road.s[last]) / 2), home: P3 = [middle.x, kind === 'tunnel' ? road.y[first] : middle.y, middle.z];
      b.reseed(n + first);
      b.at([-home[0], -home[1], -home[2]], 0, () => { if (kind === 'arch') this.viaduct(b, road, first, last); else if (kind === 'dam') this.dam(b, road, first, last); else if (kind === 'truss') this.truss(b, road, first, last); else this.tunnel(b, road, first, last); });
      const model = new Model(b, this.mood);
      model.group.position.set(...home);
      this.group.add(model.group);
      model.solidify(stage.world);
      if (kind === 'tunnel') this.roof(road, first, last); else this.deck(road, first - 1, last + 1);
    }
    stage.scene.add(this.group);
    // Which level a wheel is on: the bridge, or the ground under it.
    stage.ground.decks.push((x, z, y) => { for (const o of land.roads.around(x, z)) if (o.span === 1 && o.gap < o.road.half + 1.2 && y > o.y - 2.5) return o.y; return undefined; });
  }

  /** The surface one drives on, in one piece. */
  private deck(road: Line, first: number, last: number): void {
    const points: number[] = [], index: number[] = [], wide = road.half + 1.6;
    for (let k = Math.max(0, first); k <= Math.min(road.count - 1, last); k++) { const p = road.at(road.s[k]), v = points.length / 3; for (const side of [-1, 1]) points.push(p.x - Math.cos(p.heading) * wide * side, road.y[k] - 0.02, p.z + Math.sin(p.heading) * wide * side); if (v) index.push(v - 2, v, v - 1, v - 1, v, v + 1); }
    this.stage.world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(points), new Uint32Array(index), RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(0.9));
  }

  /** Tall round arches of pale stone, from one rim to the other. The river had one for each hour of the morning. */
  private viaduct(b: Builder, road: Line, first: number, last: number): void {
    const s0 = road.s[first] + 14, s1 = road.s[last] - 40, bays = Math.round((s1 - s0) / 40), long = (s1 - s0) / bays, wide = road.half * 2 + 3, { land } = this;
    const foot = (s: number) => { let low = Infinity; for (const off of [-wide / 2, 0, wide / 2]) { const p = road.beside(s, off); low = Math.min(low, land.height(p.x, p.z)); } return low; };
    for (let k = 0; k < bays; k++) {
      const s = s0 + (k + 0.5) * long, p = road.at(s), pa = road.at(s - long / 2), pb = road.at(s + long / 2), y = (pa.y + pb.y) / 2, half = long / 2, from = foot(s - half) - y - 5, to = foot(s + half) - y - 5, heading = Math.atan2(pb.x - pa.x, pb.z - pa.z), lean = -Math.atan2(pb.y - pa.y, long);
      // In its own plane: x along the road, y up, as thick as the road is wide.
      b.at([p.x, y - 0.3, p.z], heading - Math.PI / 2, () => {
        const pier = 5.2, r = half - pier, spring = -(r + 4.2), low = Math.min(from, to), flare = (d: number) => pier + Math.max(0, -d + spring) * 0.02, arch: P2[] = [];
        if (low > spring - 1) { // near the rim, where the ground is close: a plain wall with a low arch
          b.at([0, 0, -wide / 2], 0, () => b.slab([[-half, from], [half, to], [half, -0.1], [-half, -0.1]], wide, STONE));
        } else {
          for (let n = 0; n <= 18; n++) { const a = (n / 18) * Math.PI; arch.push([-Math.cos(a) * r, spring + Math.sin(a) * r]); }
          b.at([0, 0, -wide / 2], 0, () => b.slab([[-half, from], [-half + flare(from), from], ...arch, [half - flare(to), to], [half, to], [half, -0.1], [-half, -0.1]], wide, STONE));
          for (const side of [-1, 1]) {
            // The ring of the arch, and what carries it.
            b.at([0, 0, side * wide / 2 - (side < 0 ? 0.35 : 0)], 0, () => { const out = arch.map(([x, h]) => [x * (1 + 1.5 / r), spring + (h - spring) * (1 + 1.5 / r)] as P2); for (let n = 0; n < 18; n += 1) b.slab([arch[n], arch[n + 1], out[n + 1], out[n]], n === 9 ? 0.5 : 0.35, n % 2 ? BRICK : CUT); });
          }
          for (const x of [-1, 1]) b.at([x * (half - pier / 2), spring - 0.4, 0], 0, () => b.box(pier + 0.9, 0.9, wide + 0.9, CUT));
          for (let h = spring - 18; h > Math.max(from, to) + 6; h -= 18) for (const x of [-1, 1]) b.at([x * (half - pier / 2 - 0.1), h, 0], 0, () => b.box(pier + 1.1, 0.7, wide + 0.7, CUT));
        }
        // A buttress on each pier, up to a small tower at the level of the road.
        for (const side of [-1, 1]) b.at([-half, 0, side * (wide / 2 + 0.7)], 0, () => {
          b.at([0, from, 0], 0, () => b.box(4.2, -from - 1.6, 1.6, STONE));
          b.at([0, -1.7, 0], 0, () => b.box(5, 0.6, 2.3, CUT));
          b.at([0, -1.1, 0], 0, () => b.box(4.4, 2.5, 1.9, STONE));
          b.at([0, 1.4, 0], 0, () => b.box(4.8, 0.3, 2.3, BRICK));
          if (k % 2) { b.at([0, 1.7, 0], 0, () => { b.lathe([[0.2, 0], [0.16, 0.3], [0.09, 0.5], [0.08, 3.4], [0.16, 3.6]], 8, IRON); b.at([0, 3.6, 0], 0, () => b.lathe([[0.16, 0], [0.32, 0.22], [0.3, 0.5], [0.05, 0.72]], 8, { color: 0xffd9a0, kind: 'lamp', glow: 1 })); }); }
        });
        for (const side of [-1, 1]) {
          b.at([0, -0.75, side * (wide / 2 + 0.1)], 0, () => b.box(long, 0.55, 1, CUT));
          b.at([0, -0.2, side * (wide / 2 - 0.25)], 0, () => b.box(long, 1.25, 0.5, STONE));
          b.at([0, 1.05, side * (wide / 2 - 0.25)], 0, () => b.box(long, 0.22, 0.75, BRICK));
        }
      }, 0, -lean);
    }
    // What is left on both sides is a wall on the rock.
    for (const [a, z] of [[road.s[first] - 12, s0], [s1, road.s[last] + 6]] as const) for (let s = a; s < z - 1; s += 9) this.banks(b, road, s, Math.min(9, z - s), wide);
  }
  private banks(b: Builder, road: Line, s: number, long: number, wide: number): void {
    const p = road.at(s + long / 2), low = this.land.height(p.x, p.z) - p.y - 6;
    b.at([p.x, p.y, p.z], p.heading, () => {
      b.at([0, Math.min(-3, low), 0], 0, () => b.box(wide, -Math.min(-3, low) - 0.35, long + 0.05, STONE));
      for (const side of [-1, 1]) { b.at([side * (wide / 2 - 0.25), -0.5, 0], 0, () => b.box(0.5, 1.25, long, STONE)); b.at([side * (wide / 2 - 0.25), 0.75, 0], 0, () => b.box(0.75, 0.22, long, BRICK)); }
    });
  }

  /** A mouth of cut stone at each end, a vault between them, and a lamp now and then. */
  private tunnel(b: Builder, road: Line, first: number, last: number): void {
    const wide = road.half + 1.15, wall = 2.4, ring: P2[] = [[-wide, -0.6], [-wide, wall]];
    for (let n = 1; n < 12; n++) { const a = Math.PI * (1 - n / 12); ring.push([Math.cos(a) * wide, wall + Math.sin(a) * wide * 0.92]); }
    ring.push([wide, wall], [wide, -0.6]);
    const s0 = road.s[first] - 5, s1 = road.s[last] + 5, steps = Math.round((s1 - s0) / 6);
    const at = (s: number, [x, y]: P2): P3 => { const p = road.beside(s, -x); return [p.x, p.y + y, p.z]; };
    for (let part = 0; part < ring.length - 1; part++) b.sheet((u, v) => at(s0 + (s1 - s0) * v, [ring[part][0] + (ring[part + 1][0] - ring[part][0]) * (1 - u), ring[part][1] + (ring[part + 1][1] - ring[part][1]) * (1 - u)]), 1, steps, 0.4, { color: part % 3 === 1 ? 0xa06a4c : 0xb07a58, kind: 'rock', wear: 0.1, bevel: 0 });
    for (let s = s0 + 16; s < s1 - 8; s += 22) {
      const p = road.at(s);
      b.at([p.x, p.y, p.z], p.heading, () => {
        for (let n = 0; n + 1 < ring.length; n++) { const [x0, y0] = ring[n], [x1, y1] = ring[n + 1], long = Math.hypot(x1 - x0, y1 - y0); b.at([(x0 + x1) / 2 * 0.98, (y0 + y1) / 2 - 0.05, 0], 0, () => b.at([0, 0, 0], 0, () => b.at([0, -long / 2, 0], 0, () => b.box(0.35, long + 0.1, 0.7, CUT)), 0, -Math.atan2(x1 - x0, y1 - y0))); }
        b.at([0, wall + wide * 0.92 - 0.75, 0], 0, () => { b.box(0.5, 0.18, 1.3, IRON); b.at([0, -0.16, 0], 0, () => b.box(0.34, 0.16, 1.1, { color: 0xffc877, kind: 'lamp', glow: 1 })); });
      });
    }
    for (const end of [0, 1]) {
      const p = road.at(end ? s1 : s0), heading = p.heading + (end ? 0 : Math.PI), outer = 10.2, tall = 12.4;
      b.at([p.x, p.y, p.z], heading, () => {
        const arch = ring.slice(1, -1), ringOut = arch.map(([x, y]) => [x * 1.17, wall + (y - wall) * 1.19] as P2);
        b.at([0, 0, -0.9], 0, () => b.slab([[-outer, -4], [-wide, -4], ...arch, [wide, -4], [outer, -4], [outer + 0.5, tall - 2.2], [outer - 2.6, tall - 2], [outer - 3.4, tall], [-outer + 3.4, tall], [-outer + 2.6, tall - 2], [-outer - 0.5, tall - 2.2]], 1.5, STONE));
        b.at([0, 0, 0.6], 0, () => { for (let n = 0; n + 1 < arch.length; n++) b.slab([arch[n], arch[n + 1], ringOut[n + 1], ringOut[n]], n === 5 ? 0.55 : 0.32, n % 2 ? CUT : BRICK); });
        b.at([0, tall - 0.2, -0.15], 0, () => b.box(2 * (outer - 3.2), 0.5, 2, BRICK));
        for (const side of [-1, 1]) {
          b.at([side * (wide + 0.55), 0, 0.75], 0, () => { b.at([0, -2, 0], 0, () => b.box(1.3, wall + 2, 0.9, CUT)); b.at([0, wall, 0], 0, () => b.box(1.6, 0.35, 1.2, BRICK)); });
          b.at([side * (outer - 1.4), tall - 2, 0], 0, () => b.lathe([[0.9, 0], [0.7, 0.3], [0.75, 1.1], [0.95, 1.3], [0.4, 1.9], [0.05, 2.2]], 10, BRICK));
          // The walls which hold the cutting back, stepping down away from the mouth.
          for (let k = 0; k < 4; k++) b.at([side * (outer - 0.6 + k * 0.7), -3, 2.6 + k * 4], side * 0.12, () => { b.box(1.2, 11.6 - k * 2.3, 4.2, STONE); b.at([0, 11.6 - k * 2.3, 0], 0, () => b.box(1.6, 0.3, 4.3, BRICK)); });
        }
        // The Corolla and its drop, over the way.
        b.at([0, wall + wide * 1.12 + 0.9, 0.62], 0, () => { for (const [x, y, r] of [[0, 0.5, 1.1], [-1.2, 0.05, 0.75], [1.2, 0.05, 0.75]]) b.at([x, y, 0], 0, () => b.lathe([[0.02, 0], [r * 0.7, 0.1], [r, 0.3], [r * 1.04, 0.36]], 12, { color: 0x4d9488, kind: 'copper', wear: 0.4 }), 0.35); });
      });
    }
  }
  /** The ground over the tunnel, which was dug away under it: the same land, laid back on top. */
  private roof(road: Line, first: number, last: number): void {
    const { land } = this, material = (this.stage.ground as CantonGround).material, s0 = road.s[first] - 4.5, s1 = road.s[last] + 4.5, rows = Math.ceil((s1 - s0) / 3), across = 14, wide = 12.5, count = (rows + 1) * (across + 1);
    const position = new Float32Array(count * 3), normal = new Int8Array(count * 4), loose = new Uint8Array(count * 4), stone = new Uint8Array(count * 4), rgb = new Float32Array(3), index: number[] = [], byte = (v: number) => 255 * Math.sqrt(Math.min(1, Math.max(0, v)));
    const top = (x: number, z: number, s: number) => Math.max(land.bare(x, z), road.at(s).y + 11.5);
    for (let r = 0; r <= rows; r++) for (let a = 0; a <= across; a++) {
      const s = s0 + ((s1 - s0) * r) / rows, p = road.beside(s, (a / across - 0.5) * 2 * wide), k = r * (across + 1) + a, nx = land.bare(p.x - 2, p.z) - land.bare(p.x + 2, p.z), nz = land.bare(p.x, p.z - 2) - land.bare(p.x, p.z + 2), long = 127 / Math.hypot(nx, 4, nz), y = top(p.x, p.z, s), rock = land.stone(p.x, p.z);
      position.set([p.x, y + 0.05, p.z], k * 3); normal.set([nx * long, 4 * long, nz * long, 0], k * 4);
      land.color(p.x, p.z, y, 0, rgb, 0);
      loose.set([byte(rgb[0]), byte(rgb[1]), byte(rgb[2]), 0], k * 4); stone.set([byte(rock[0]), byte(rock[1]), byte(rock[2]), 110], k * 4);
      if (r && a) index.push(k - across - 2, k - across - 1, k - 1, k - 1, k - across - 1, k);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 4, true));
    geometry.setAttribute('loose', new THREE.BufferAttribute(loose, 4, true));
    geometry.setAttribute('stone', new THREE.BufferAttribute(stone, 4, true));
    geometry.setIndex(index);
    const mesh = new THREE.Mesh(geometry, material.clone());
    (mesh.material as THREE.Material).side = THREE.DoubleSide;
    (mesh.material as THREE.Material).onBeforeCompile = material.onBeforeCompile;
    mesh.castShadow = mesh.receiveShadow = true;
    this.group.add(mesh);
    this.stage.world.createCollider(RAPIER.ColliderDesc.trimesh(position, new Uint32Array(index), RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(0.9));
    this.stage.ground.decks.push((x, z, y) => { for (const o of land.roads.around(x, z)) if (o.span === 2 && o.gap < 9 && y > o.y + 9) return Math.max(land.bare(x, z), o.y + 11.5); return undefined; });
  }

  /** Across the canyon, with nothing behind it: a root came through to look for the water. */
  private dam(b: Builder, road: Line, first: number, last: number): void {
    const s0 = road.s[first] - 6, s1 = road.s[last] + 6, count = Math.round((s1 - s0) / 17), long = (s1 - s0) / count, wide = road.half + 1.5, { land } = this;
    for (let k = 0; k < count; k++) {
      const s = s0 + (k + 0.5) * long, p = road.at(s), under = [-30, -14, 0, 9].map((off) => { const q = road.beside(s, off); return land.height(q.x, q.z); }), low = Math.min(...under) - p.y - 5, deep = -low, tall = deep > 14;
      b.at([p.x, p.y, p.z], p.heading, () => {
        // Its section, across the road: steep toward the lake, sloping toward the canyon (to the left of who comes from the east).
        const drop = Math.max(0, deep - 6), section: P2[] = [[-wide, -0.35], [wide, -0.35], [wide, -6], [wide + drop * 0.42, low], [-wide - 1.5, low], [-wide, -6]];
        b.at([0, 0, -long / 2 - 0.02], 0, () => b.slab(section, long + 0.04, { ...CONCRETE, color: k % 3 === 1 ? 0xbca98d : 0xc4b195, bevel: 0.03 }));
        for (const side of [-1, 1]) { b.at([side * (wide - 0.2), -0.5, 0], 0, () => b.box(0.55, 1.45, long, CONCRETE)); b.at([side * (wide - 0.2), 0.95, 0], 0, () => b.box(0.85, 0.2, long, BRICK)); }
        b.at([wide + 0.1, -1.6, 0], 0, () => b.box(0.7, 0.8, long, CUT));
        if (tall && k % 2) { // A rib down the face, and the dead stain of a spillway beside it.
          const rib: P2[] = [[wide - 0.4, -2], [wide + 2.1, -2.6], [wide + drop * 0.42 + 4, low], [wide + drop * 0.42 - 2, low]];
          b.at([0, 0, -1.5], 0, () => b.slab(rib, 3, CUT));
        } else if (tall && k > 5 && k < count - 5) for (const z of [-3.6, 3.6]) b.at([wide + 1.6, -7.4, z], 0, () => { b.box(2.6, 4.4, 4.2, CUT); b.at([1.15, 0.5, 0], 0, () => b.box(0.6, 3, 3, { color: 0x2e2622, kind: 'metal' })); b.at([0.6, -9, 0], 0, () => b.box(1.4, 9, 2.4, { color: 0x86705a, kind: 'plaster', wear: 0.6 }), 0, 0.4); });
      });
    }
    // Two houses for the wheels that nobody turns any more.
    for (const t of [0.34, 0.62]) {
      const p = road.at(s0 + (s1 - s0) * t);
      b.at([p.x, p.y, p.z], p.heading, () => b.at([-wide - 2.6, 0, 0], 0, () => {
        b.at([0, -9, 0], 0, () => b.box(5.6, 9, 7.6, CONCRETE)); b.box(5, 5.4, 7, { color: 0xdcc39c, kind: 'plaster', wear: 0.3, bevel: 0.1 }, 0.4); b.at([0, 5.4, 0], 0, () => b.box(5.7, 0.4, 7.7, BRICK));
        b.at([0, 5.8, 0], 0, () => b.lathe([[2.4, 0], [2.2, 0.9], [1.3, 1.9], [0.1, 2.4]], 14, { color: 0x4d9488, kind: 'copper', wear: 0.4 }));
        for (const z of [-2, 0, 2]) b.at([2.45, 1.5, z], 0, () => b.box(0.2, 2.2, 1.1, { color: 0x33464a, kind: 'glass' }));
        b.at([0.2, 0, 3.4], 0, () => b.box(1.2, 2.3, 0.3, { color: 0x4f8178, kind: 'wood' }));
      }));
    }
    const p = road.at(s0 + (s1 - s0) * 0.5);
    b.at([p.x, p.y, p.z], p.heading, () => {
      greatRoot(b, [[-46, -36, -14], [-26, -30, -9], [-7, -22, -2], [12, -19, 2], [26, -26, 5], [34, -48, 2], [50, -66, -9], [80, -74, -16]], 5.2, 0.4, 7);
      greatRoot(b, [[10, -20, 1], [20, -13, 9], [27, -22, 18], [36, -46, 24], [56, -70, 30]], 2.2, 0.3, 5);
      greatRoot(b, [[8, -20, 1], [16, -11, -10], [24, -28, -20], [34, -58, -26], [44, -71, -36]], 1.7, 0.3, 4);
    });
  }

  /** A narrow bridge of iron and planks over the ford. */
  private truss(b: Builder, road: Line, first: number, last: number): void {
    const s0 = road.s[first] - 3, s1 = road.s[last] + 3, bay = 6, count = Math.round((s1 - s0) / bay), long = (s1 - s0) / count, wide = road.half + 0.55, tall = 3.1, { land } = this;
    for (let k = 0; k < count; k++) {
      const p = road.at(s0 + (k + 0.5) * long), a = road.at(s0 + k * long), z = road.at(s0 + (k + 1) * long), lean = -Math.atan2(z.y - a.y, long);
      b.at([p.x, (a.y + z.y) / 2, p.z], p.heading, () => {
        for (let n = 0; n < 7; n++) b.at([b.between(-0.05, 0.05), -0.16, (n - 3) * (long / 7)], 0, () => b.box(wide * 2, 0.12, long / 7 - 0.05, PLANK));
        for (const side of [-1, 1]) {
          const x = side * wide, bar = (from: P3, to: P3, r: number) => b.tube([from, to], r, 5, IRON);
          b.at([x, -0.5, 0], 0, () => b.box(0.22, 0.42, long, IRON)); b.at([x, tall, 0], 0, () => b.box(0.26, 0.24, long, IRON));
          bar([x, -0.2, -long / 2], [x, tall, -long / 2], 0.1);
          if (k % 2) bar([x, -0.2, -long / 2], [x, tall, long / 2], 0.075); else bar([x, tall, -long / 2], [x, -0.2, long / 2], 0.075);
          b.at([x - side * 0.15, 0.75, 0], 0, () => b.box(0.08, 0.14, long, PLANK));
        }
        b.at([0, -0.75, -long / 2], 0, () => b.box(wide * 2 + 0.3, 0.3, 0.24, IRON));
      }, lean);
      if (k % 5 === 2) { const q = road.at(s0 + (k + 0.5) * long), low = land.height(q.x, q.z) - q.y - 3; b.at([q.x, q.y, q.z], q.heading, () => { b.at([0, low, 0], 0, () => b.box(wide * 2 + 0.6, -low - 0.8, 1.6, STONE)); b.at([0, -1.1, 0], 0, () => b.box(wide * 2 + 1.1, 0.3, 2, BRICK)); }); }
    }
  }
}
