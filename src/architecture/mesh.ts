import * as THREE from 'three';
import { hull, skin } from './clay/mesher';
import type { Built, Drawn } from './clay/pack';
import type { Bounds, Shape } from './clay/sdf';

/** What a surface is made of: the shader (material.ts) wears each one in its own way. */
export const KIND = { plaster: 0, metal: 1, wood: 2, glass: 3, stone: 4, cloth: 5, lamp: 6, plain: 7, water: 8, brick: 9, paving: 10, copper: 11, terracotta: 12, rock: 13, sand: 14, straw: 15, fire: 16 } as const;
export type Kind = keyof typeof KIND;

export interface Look {
  color: number;
  kind?: Kind;
  /** 0 = new, 1 = ruined. Added to the wear of the whole model. */
  wear?: number;
  /** Light it gives off, 0..1: at night for the windows, always for a fire. */
  glow?: number;
  /** m, softened edge. */
  bevel?: number;
  /** Only close by: left out of the far model. */
  fine?: boolean;
  /** Not in the way of anybody. */
  ghost?: boolean;
  /** Only one side is ever seen. */
  front?: boolean;
  /** Its edges are round, not cut: `bevel` is then their radius, seen from every side. */
  soft?: boolean;
  /** m: set by hand, never quite where the next one is. */
  loose?: number;
}
/** How `Builder.clay` finds a shape and paints it. */
export interface Clay {
  /** m, side of the cubes it is felt with: half of the thinnest part, at the most. */
  cell?: number;
  /** m, how far the surface may lie from the true one. */
  error?: number;
  /** How much the light counts next to the shape, 1 by default: less for a stone among a hundred. */
  care?: number;
  /** Other paint inside of these shapes, with a clean line. The first one that holds a point wins. */
  zones?: { in: Shape; look: Look | Tone }[];
  /** What stands around, in the same frame: it takes light away and is not drawn. */
  among?: Shape;
  /** Nothing is drawn under this height. */
  floor?: number;
  /** Only this box is drawn, open where the shape leaves it. */
  within?: Bounds;
  /** m, how rough the shape that stops people is. */
  bump?: number;
}
/** Paint that changes from place to place, in the frame of the shape. */
export type Tone = (x: number, y: number, z: number) => Look;
export type P2 = [x: number, y: number];
export type P3 = [x: number, y: number, z: number];
export interface Lamp { at: THREE.Vector3; reach: number; level: number }

const color = new THREE.Color(), point = new THREE.Vector3(), way = new THREE.Vector3();
const CREASE = Math.cos(0.62);
const area = (ring: P2[]) => ring.reduce((sum, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return sum + x * b - a * y; }, 0) / 2;

/** One channel of triangles, all drawn at once. */
class Channel {
  readonly position: number[] = [];
  readonly normal: number[] = [];
  readonly tint: number[] = [];
  readonly traits: number[] = [];
  /** 1 = in the open, 0 = at the bottom of a crack: what the small shapes hide from the light. */
  readonly cavity: number[] = [];
  readonly index: number[] = [];
  /** Where each piece starts in `index`: a town leaves out the small ones when they are far. */
  readonly marks: number[] = [];
  /** Plants only: where each leaf is held, and how far it bends. */
  readonly root: number[] = [];
  get count(): number { return this.position.length / 3; }
}

/**
 * Draws buildings: a few shapes, softened at every edge, all in one mesh. Metres, y up. Shapes are drawn in the current
 * frame, moved by `at`. A second channel holds the plants, which grow and sway; a third the triangles that stop people.
 */
export class Builder {
  readonly solid = new Channel();
  readonly plants = new Channel();
  readonly hull = { position: [] as number[], index: [] as number[] };
  readonly lamps: Lamp[] = [];
  /** The far model: no fine part, no soft edge. */
  constructor(readonly far = false, public wear = 0.35) {}
  private matrix = new THREE.Matrix4();
  private turn = new THREE.Matrix3();
  private seed = 1;

  /** 0..1, always the same series for the same model. */
  random(): number {
    this.seed = (Math.imul(this.seed ^ (this.seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9) | 0;
    return ((this.seed ^ (this.seed >>> 13)) >>> 0) / 4294967296;
  }
  reseed(seed: number): this { this.seed = Math.imul(seed + 1, 0x5bd1e995) | 0; return this; }
  /** Drawn with dice of its own, whatever its far model leaves out: what comes after keeps its shape at any distance. */
  apart(draw: () => void): void { const own = (this.random() * 4294967296) | 0, after = this.seed; this.seed = own; draw(); this.seed = after; }
  between(a: number, b: number): number { return a + (b - a) * this.random(); }
  pick<T>(list: readonly T[]): T { return list[Math.floor(this.random() * list.length)]; }

  /** What `draw` adds is moved there: turned by `yaw` about y, then by `pitch` about x and `roll` about z. */
  at([x, y, z]: P3, yaw: number, draw: () => void, pitch = 0, roll = 0, scale: number | P3 = 1): void {
    const before = this.matrix.clone(), size = typeof scale === 'number' ? new THREE.Vector3(scale, scale, scale) : new THREE.Vector3(...scale);
    this.matrix.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')), size));
    this.turn.getNormalMatrix(this.matrix);
    draw();
    this.matrix.copy(before);
    this.turn.getNormalMatrix(this.matrix);
  }
  place([x, y, z]: P3, target = new THREE.Vector3()): THREE.Vector3 { return target.set(x, y, z).applyMatrix4(this.matrix); }

  lamp(at: P3, reach = 7, level = 1): void { this.lamps.push({ at: this.place(at), reach, level }); }

  private vertex(to: Channel, x: number, y: number, z: number, nx: number, ny: number, nz: number, look: Look, edge = 0, shade = 1, cavity = 1): number {
    point.set(x, y, z).applyMatrix4(this.matrix);
    way.set(nx, ny, nz).applyMatrix3(this.turn).normalize();
    to.position.push(point.x, point.y, point.z);
    to.normal.push(way.x, way.y, way.z);
    color.setHex(look.color).convertLinearToSRGB();
    to.tint.push(color.r * shade, color.g * shade, color.b * shade, Math.min(1, Math.max(0, this.wear + (look.wear ?? 0))));
    to.traits.push(KIND[look.kind ?? 'plaster'] / 16, look.glow ?? 0, edge, this.piece);
    to.cavity.push(cavity);
    return to.count - 1;
  }
  private piece = 0;
  private begin(look: Look): boolean {
    if (this.far && look.fine) return false;
    this.solid.marks.push(this.solid.index.length);
    this.piece = this.random();
    return true;
  }
  private quad(to: Channel, a: number, b: number, c: number, d: number): void { to.index.push(a, b, c, a, c, d); }

  private stop(points: P3[], faces: number[]): void {
    const first = this.hull.position.length / 3;
    for (const [x, y, z] of points) { point.set(x, y, z).applyMatrix4(this.matrix); this.hull.position.push(point.x, point.y, point.z); }
    for (const k of faces) this.hull.index.push(first + k);
  }

  /** A shape modelled as clay (clay/sdf.ts): soft where it says so, thick everywhere, with few triangles. */
  clay(shape: Shape, look: Look | Tone, { cell = 0.08, error, care = 1, zones = [], among, floor, within, bump = 0.06 }: Clay = {}): void {
    const plain = typeof look === 'function' ? null : look;
    this.piece = this.random();
    if (plain && this.far && plain.fine) return;
    const { far, solid: to } = this, [body] = skin(shape, far ? { cell: cell * 2.2, error: 0.035, care: care * 0.5, zones: zones.map((zone) => zone.in), among, floor, within } : { cell, error, care, zones: zones.map((zone) => zone.in), among, floor, within });
    const { position: p, normal: n, index } = body, first = to.count, ghost = plain?.ghost;
    if (!index.length) return;
    to.marks.push(to.index.length);
    const paints = [look, ...zones.map((zone) => zone.look)];
    for (let k = 0; k < body.cavity.length; k++) {
      const x = p[k * 3], y = p[k * 3 + 1], z = p[k * 3 + 2], own = paints[body.zone[k]];
      this.vertex(to, x, y, z, n[k * 3], n[k * 3 + 1], n[k * 3 + 2], typeof own === 'function' ? own(x, y, z) : own, body.edge[k], 1, body.cavity[k]);
    }
    for (let k = 0; k < index.length; k++) to.index.push(first + index[k]);
    if (ghost) return;
    const rough = hull(body, bump), base = this.hull.position.length / 3;
    for (let k = 0; k < rough.position.length; k += 3) { point.set(rough.position[k], rough.position[k + 1], rough.position[k + 2]).applyMatrix4(this.matrix); this.hull.position.push(point.x, point.y, point.z); }
    for (const k of rough.index) this.hull.index.push(base + k);
  }

  /** What another builder drew, or what came out of a file, set in the current frame. */
  paste(built: Built): void {
    const { matrix, turn } = this;
    const add = (to: Channel, from: Drawn) => {
      const first = to.count, start = to.index.length, light = from.tint instanceof Uint8Array ? 1 / 255 : 1;
      for (let k = 0; k < from.count; k++) {
        point.set(from.position[k * 3], from.position[k * 3 + 1], from.position[k * 3 + 2]).applyMatrix4(matrix);
        way.set(from.normal[k * 3], from.normal[k * 3 + 1], from.normal[k * 3 + 2]).applyMatrix3(turn).normalize();
        to.position.push(point.x, point.y, point.z);
        to.normal.push(way.x, way.y, way.z);
        for (let c = 0; c < 4; c++) { to.tint.push(from.tint[k * 4 + c] * light); to.traits.push(from.traits[k * 4 + c] * light); }
        to.cavity.push(from.cavity[k] * light);
        if (from.root.length) { point.set(from.root[k * 4], from.root[k * 4 + 1], from.root[k * 4 + 2]).applyMatrix4(matrix); to.root.push(point.x, point.y, point.z, from.root[k * 4 + 3]); }
      }
      for (let k = 0; k < from.index.length; k++) to.index.push(first + from.index[k]);
      for (let k = 0; k < from.marks.length; k++) to.marks.push(start + from.marks[k]);
    };
    add(this.solid, built.solid);
    add(this.plants, built.plants);
    const { position, index } = built.hull, first = this.hull.position.length / 3;
    for (let k = 0; k < position.length; k += 3) { point.set(position[k], position[k + 1], position[k + 2]).applyMatrix4(matrix); this.hull.position.push(point.x, point.y, point.z); }
    for (let k = 0; k < index.length; k++) this.hull.index.push(first + index[k]);
    for (const { at, reach, level } of built.lamps) this.lamps.push({ at: at.clone().applyMatrix4(matrix), reach, level });
  }
  /** Drawn once under this name, then copied: for what a street repeats. Its own dice, so that it is the same everywhere: name three or four of them. */
  stamp(name: string, draw: (b: Builder) => void): void {
    const key = `${name}|${this.far ? 1 : 0}|${this.wear}`;
    let one = this.stamps.get(key);
    if (!one) { one = new Builder(this.far, this.wear); let seed = 7; for (const c of name) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) | 0; draw(one.reseed(seed)); this.stamps.set(key, one); }
    this.paste(one);
  }
  private readonly stamps = new Map<string, Builder>();

  /** A plate cut out of the xy plane, with holes, `depth` thick toward +z. Every edge is softened. */
  slab(outline: P2[], depth: number, look: Look, holes: P2[][] = []): void {
    if (look.loose) {
      const l = look.loose, r = (k: number) => this.between(-k, k), size = Math.max(0.2, ...outline.map(([x, y]) => Math.hypot(x, y)));
      this.at([r(l), r(l), r(l)], r(l / size), () => this.slab(outline.map(([x, y]) => [x + r(l * 0.6), y + r(l * 0.6)]), depth * (1 + r(l * 0.3)), { ...look, loose: 0 }, holes), r(l / size), r(l / size));
      return;
    }
    if (look.soft && !this.far) { this.pebble(outline, depth, look, holes); return; }
    if (!this.begin(look)) return;
    const rings = [area(outline) < 0 ? [...outline].reverse() : outline, ...holes.map((hole) => (area(hole) > 0 ? [...hole].reverse() : hole))];
    const bevel = this.far ? 0 : Math.min(look.bevel ?? 0.03, depth * 0.45), to = this.solid;
    const flat = rings.flat().map(([x, y]) => new THREE.Vector2(x, y));
    const faces = THREE.ShapeUtils.triangulateShape(flat.slice(0, rings[0].length), rings.slice(1).map((ring) => ring.map(([x, y]) => new THREE.Vector2(x, y))));
    const caps: { front: number[]; back: number[] } = { front: [], back: [] }, solid: P3[] = [], walls: number[] = [];
    for (const ring of rings) {
      const n = ring.length, normals = ring.map(([x, y], i) => { const [a, b] = ring[(i + 1) % n], long = Math.hypot(a - x, b - y) || 1; return [(b - y) / long, (x - a) / long] as P2; });
      const start = solid.length / 2;
      ring.forEach(([x, y], i) => {
        const [ax, ay] = normals[(i + n - 1) % n], [bx, by] = normals[i], together = Math.max(0.35, 1 + ax * bx + ay * by);
        const ix = x - (bevel * (ax + bx)) / together, iy = y - (bevel * (ay + by)) / together;
        caps.front.push(this.vertex(to, ix, iy, depth, 0, 0, 1, look));
        if (!look.front) caps.back.push(this.vertex(to, ix, iy, 0, 0, 0, -1, look));
        solid.push([x, y, depth], [x, y, 0]);
        const j = (i + 1) % n;
        walls.push((start + i) * 2, (start + i) * 2 + 1, (start + j) * 2, (start + j) * 2, (start + i) * 2 + 1, (start + j) * 2 + 1);
      });
      // The rim: from the front, round the edge, along the side, round the other edge.
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, own = normals[i], smooth = (a: P2) => { const dot = own[0] * a[0] + own[1] * a[1]; return dot > CREASE && dot < 0.99999 ? ([own[0] + a[0], own[1] + a[1]] as P2) : own; };
        const na = smooth(normals[(i + n - 1) % n]), nb = smooth(normals[j]), [x, y] = ring[i], [a, b] = ring[j];
        const inset = ([px, py]: P2, q: P2, r: P2): P2 => { const t = Math.max(0.35, 1 + q[0] * r[0] + q[1] * r[1]); return [px - (bevel * (q[0] + r[0])) / t, py - (bevel * (q[1] + r[1])) / t]; };
        const s0 = this.vertex(to, x, y, depth - bevel, na[0], na[1], 0, look, bevel ? 0.6 : 0), s1 = this.vertex(to, a, b, depth - bevel, nb[0], nb[1], 0, look, bevel ? 0.6 : 0);
        const e0 = this.vertex(to, x, y, look.front ? 0 : bevel, na[0], na[1], 0, look, bevel ? 0.6 : 0), e1 = this.vertex(to, a, b, look.front ? 0 : bevel, nb[0], nb[1], 0, look, bevel ? 0.6 : 0);
        this.quad(to, s0, e0, e1, s1);
        if (!bevel) continue;
        const p = inset(ring[i], normals[(i + n - 1) % n], normals[i]), q = inset(ring[j], normals[i], normals[j]);
        const f0 = this.vertex(to, p[0], p[1], depth, 0, 0, 1, look, 1), f1 = this.vertex(to, q[0], q[1], depth, 0, 0, 1, look, 1);
        this.quad(to, f0, s0, s1, f1);
        if (look.front) continue;
        const b0 = this.vertex(to, p[0], p[1], 0, 0, 0, -1, look, 1), b1 = this.vertex(to, q[0], q[1], 0, 0, 0, -1, look, 1);
        this.quad(to, e0, b0, b1, e1);
      }
    }
    for (const [a, b, c] of faces) {
      to.index.push(caps.front[a], caps.front[b], caps.front[c]);
      if (!look.front) to.index.push(caps.back[c], caps.back[b], caps.back[a]);
      walls.push(a * 2, b * 2, c * 2, c * 2 + 1, b * 2 + 1, a * 2 + 1);
    }
    if (!look.ghost) this.stop(solid, walls);
  }

  /** `slab` with round edges, corners included: three rings of points from the side to the front, lit as one curve. */
  private pebble(outline: P2[], depth: number, look: Look, holes: P2[][]): void {
    if (!this.begin(look)) return;
    const to = this.solid, r = Math.min(look.bevel ?? 0.05, depth * 0.48), steps = r > 0.045 ? 3 : 2, solid: P3[] = [], walls: number[] = [];
    const rings = [area(outline) < 0 ? [...outline].reverse() : outline, ...holes.map((hole) => (area(hole) > 0 ? [...hole].reverse() : hole))].map((ring) => filleted(ring, r, steps));
    const flat = rings.map((ring) => ring.map(({ p, n }) => new THREE.Vector2(p[0] - n[0] * r, p[1] - n[1] * r))), faces = THREE.ShapeUtils.triangulateShape(flat[0], flat.slice(1)), all = flat.flat();
    for (const side of look.front ? [1] : [1, -1]) {
      const first = to.count, z = side > 0 ? depth : 0;
      for (const { x, y } of all) this.vertex(to, x, y, z, 0, 0, side, look, 0.25);
      for (const [a, b, c] of faces) if (side > 0) to.index.push(first + a, first + b, first + c); else to.index.push(first + c, first + b, first + a);
    }
    for (const ring of rings) {
      const n = ring.length, first = to.count, base = solid.length / 2, rows: [out: number, z: number, side: number, up: number][] = [];
      for (let k = 0; k <= steps; k++) { const a = (k / steps) * (Math.PI / 2), sin = Math.sin(a), cos = Math.cos(a); rows.push([r * sin, depth - r * (1 - cos), sin, cos]); }
      if (look.front) rows.push([r, 0, 1, 0]); else for (let k = steps; k >= 0; k--) { const a = (k / steps) * (Math.PI / 2), sin = Math.sin(a), cos = Math.cos(a); rows.push([r * sin, r * (1 - cos), sin, -cos]); }
      for (const { p, n: [nx, ny] } of ring) {
        for (const [out, z, side, up] of rows) this.vertex(to, p[0] + nx * (out - r), p[1] + ny * (out - r), z, nx * side, ny * side, up, look, up && side ? 1 : 0.25);
        solid.push([p[0], p[1], depth], [p[0], p[1], 0]);
      }
      const m = rows.length;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        for (let k = 0; k + 1 < m; k++) this.quad(to, first + i * m + k, first + i * m + k + 1, first + j * m + k + 1, first + j * m + k);
        walls.push((base + i) * 2, (base + i) * 2 + 1, (base + j) * 2, (base + j) * 2, (base + i) * 2 + 1, (base + j) * 2 + 1);
      }
    }
    if (look.ghost) return;
    for (const [a, b, c] of faces) walls.push(a * 2, b * 2, c * 2, c * 2 + 1, b * 2 + 1, a * 2 + 1);
    this.stop(solid, walls);
  }

  /** A block standing on y = 0, centred on x and z. `round`: m, the corners seen from above. */
  box(w: number, h: number, d: number, look: Look, round = 0): void {
    this.at([0, 0, 0], 0, () => this.slab(rectangle(w, d, round), h, look), -Math.PI / 2);
  }

  /** A thin plate lying flat, its upper side at y = 0. */
  slabFlat(w: number, d: number, look: Look): void { this.at([0, -0.02, 0], 0, () => this.slab(rectangle(w, d), 0.02, look), -Math.PI / 2); }
  slabRound(r: number, look: Look): void { this.at([0, -0.02, 0], 0, () => this.slab(disc(r, 0, 0, 28), 0.02, look), -Math.PI / 2); }
  /** A vault that stops people, along z. */
  stopTunnel(half: (t: number) => P2, long: number): void {
    const points: P3[] = [], faces: number[] = [];
    for (let k = 0; k <= 8; k++) { const [x, y] = half(k / 8); points.push([x, y, -long / 2], [x, y, long / 2]); if (k) faces.push(k * 2 - 2, k * 2, k * 2 + 1, k * 2 - 2, k * 2 + 1, k * 2 - 1); }
    this.stop(points, faces);
  }
  /** Stops people and shows nothing, in the xy plane around the origin. */
  stopPlate(w: number, h: number): void { this.stop([[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]], [0, 1, 2, 0, 2, 3]); }

  /** Turned on a lathe about y. `profile`: from bottom to top, [radius, height]. `arc`: rad, a full turn if missing. */
  lathe(profile: P2[], sides: number, look: Look, arc = Math.PI * 2, shade?: (turn: number, along: number) => number): void {
    if (!this.begin(look)) return;
    if (this.far) sides = Math.max(6, Math.round(sides * 0.5));
    const to = this.solid, solid: P3[] = [], faces: number[] = [], coarse = Math.min(sides, 12);
    for (let k = 0; k + 1 < profile.length; k++) {
      const [r0, y0] = profile[k], [r1, y1] = profile[k + 1], long = Math.hypot(r1 - r0, y1 - y0);
      if (long < 1e-5) continue;
      const slope = (i: number): P2 => { const [a, b] = profile[i], [c, d] = profile[i + 1], l = Math.hypot(c - a, d - b) || 1; return [(d - b) / l, (a - c) / l]; }, own = slope(k);
      const smooth = (i: number): P2 => { if (i < 0 || i > profile.length - 2) return own; const other = slope(i); return own[0] * other[0] + own[1] * other[1] > CREASE ? [own[0] + other[0], own[1] + other[1]] : own; };
      const n0 = smooth(k - 1), n1 = smooth(k + 1), first = to.count;
      for (let s = 0; s <= sides; s++) {
        const a = (s / sides) * arc, sin = Math.sin(a), cos = Math.cos(a);
        this.vertex(to, sin * r0, y0, cos * r0, sin * n0[0], n0[1], cos * n0[0], look, 0, shade?.(s / sides, k / (profile.length - 1)));
        this.vertex(to, sin * r1, y1, cos * r1, sin * n1[0], n1[1], cos * n1[0], look, 0, shade?.(s / sides, (k + 1) / (profile.length - 1)));
        if (s) this.quad(to, first + s * 2 - 2, first + s * 2, first + s * 2 + 1, first + s * 2 - 1);
      }
      if (look.ghost) continue;
      const base = solid.length;
      for (let s = 0; s <= coarse; s++) {
        const a = (s / coarse) * arc;
        solid.push([Math.sin(a) * r0, y0, Math.cos(a) * r0], [Math.sin(a) * r1, y1, Math.cos(a) * r1]);
        if (s) faces.push(base + s * 2 - 2, base + s * 2, base + s * 2 + 1, base + s * 2 - 2, base + s * 2 + 1, base + s * 2 - 1);
      }
    }
    if (!look.ghost) this.stop(solid, faces);
  }

  /** Along a path. `radius` may change along it, 0..1. */
  tube(path: P3[], radius: number | ((t: number) => number), sides: number, look: Look, caps = true): void {
    if (!this.begin(look) || path.length < 2) return;
    if (this.far) sides = Math.max(4, Math.round(sides * 0.6));
    const to = this.solid, points = path.map((p) => new THREE.Vector3(...p)), size = typeof radius === 'number' ? () => radius : radius, last = points.length - 1;
    const along = new THREE.Vector3(), before = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), spin = new THREE.Quaternion();
    const solid: P3[] = [], faces: number[] = [];
    let ring = -1;
    for (let k = 0; k <= last; k++) {
      along.subVectors(points[Math.min(last, k + 1)], points[Math.max(0, k - 1)]).normalize();
      if (!k) { side.set(Math.abs(along.y) > 0.9 ? 1 : 0, Math.abs(along.y) > 0.9 ? 0 : 1, 0).cross(along).normalize(); } else side.applyQuaternion(spin.setFromUnitVectors(before, along)).normalize();
      before.copy(along);
      up.crossVectors(along, side);
      const r = size(k / last), first = to.count;
      for (let s = 0; s <= sides; s++) {
        const a = (s / sides) * Math.PI * 2, x = side.x * Math.cos(a) + up.x * Math.sin(a), y = side.y * Math.cos(a) + up.y * Math.sin(a), z = side.z * Math.cos(a) + up.z * Math.sin(a);
        this.vertex(to, points[k].x + x * r, points[k].y + y * r, points[k].z + z * r, x, y, z, look);
        if (k && s) this.quad(to, ring + s - 1, ring + s, first + s, first + s - 1);
      }
      if (!look.ghost && r > 0.07) {
        const base = solid.length;
        for (let s = 0; s < 6; s++) { const a = (s / 6) * Math.PI * 2; solid.push([points[k].x + (side.x * Math.cos(a) + up.x * Math.sin(a)) * r, points[k].y + (side.y * Math.cos(a) + up.y * Math.sin(a)) * r, points[k].z + (side.z * Math.cos(a) + up.z * Math.sin(a)) * r]); }
        if (base >= 6) for (let s = 0; s < 6; s++) { const t = (s + 1) % 6; faces.push(base - 6 + s, base - 6 + t, base + t, base - 6 + s, base + t, base + s); }
      }
      if (caps && (k === 0 || k === last)) {
        const sign = k ? 1 : -1, middle = this.vertex(to, points[k].x, points[k].y, points[k].z, along.x * sign, along.y * sign, along.z * sign, look), rim = to.count;
        for (let s = 0; s <= sides; s++) {
          const a = (s / sides) * Math.PI * 2, x = side.x * Math.cos(a) + up.x * Math.sin(a), y = side.y * Math.cos(a) + up.y * Math.sin(a), z = side.z * Math.cos(a) + up.z * Math.sin(a);
          this.vertex(to, points[k].x + x * r, points[k].y + y * r, points[k].z + z * r, along.x * sign, along.y * sign, along.z * sign, look);
          if (s) to.index.push(middle, ...(k ? [rim + s - 1, rim + s] : [rim + s, rim + s - 1]));
        }
      }
      ring = first;
    }
    if (solid.length) this.stop(solid, faces);
  }

  /** A curved plate: `form` gives a point for u and v in 0..1. The upper side is where du × dv points. */
  sheet(form: (u: number, v: number) => P3, nu: number, nv: number, thick: number, look: Look, under: Look = look, paint?: (u: number, v: number) => number): void {
    if (!this.begin(look)) return;
    if (this.far) { nu = Math.max(2, Math.ceil(nu / 2)); nv = Math.max(2, Math.ceil(nv / 2)); }
    const to = this.solid, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), solid: P3[] = [], faces: number[] = [];
    const normal = (u: number, v: number): THREE.Vector3 => {
      const e = 1e-3;
      a.set(...form(Math.min(1, u + e), v)); b.set(...form(Math.max(0, u - e), v)); c.set(...form(u, Math.min(1, v + e))); d.set(...form(u, Math.max(0, v - e)));
      const n = a.sub(b).cross(c.sub(d));
      return n.lengthSq() < 1e-18 ? n.set(0, 1, 0) : n.normalize();
    };
    const rows: { p: P3; n: P3 }[] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = Math.min(0.9995, Math.max(0.0005, i / nu)), v = Math.min(0.9995, Math.max(0.0005, j / nv)), n = normal(u, v);
      rows.push({ p: form(i / nu, j / nv), n: [n.x, n.y, n.z] });
    }
    const face = (up: boolean, skin: Look) => {
      const first = to.count, s = up ? 1 : -1;
      rows.forEach(({ p, n }, k) => {
        const i = k % (nu + 1), j = Math.floor(k / (nu + 1)), own = up && paint ? { ...skin, color: paint(i / nu, j / nv) } : skin;
        this.vertex(to, p[0] - (up ? 0 : n[0] * thick), p[1] - (up ? 0 : n[1] * thick), p[2] - (up ? 0 : n[2] * thick), n[0] * s, n[1] * s, n[2] * s, own);
      });
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const k = first + j * (nu + 1) + i;
        if (up) this.quad(to, k, k + 1, k + nu + 2, k + nu + 1); else this.quad(to, k, k + nu + 1, k + nu + 2, k + 1);
      }
    };
    face(true, look);
    face(false, under);
    const rim: number[] = [];
    for (let i = 0; i < nu; i++) rim.push(i);
    for (let j = 0; j < nv; j++) rim.push(j * (nu + 1) + nu);
    for (let i = nu; i > 0; i--) rim.push(nv * (nu + 1) + i);
    for (let j = nv; j > 0; j--) rim.push(j * (nu + 1));
    for (let k = 0; k < rim.length; k++) {
      const { p, n } = rows[rim[k]], next = rows[rim[(k + 1) % rim.length]], q = next.p, m = next.n;
      const out = a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]).cross(b.set(...n)).normalize();
      if (!Number.isFinite(out.x) || out.lengthSq() < 0.5) continue;
      const { x, y, z } = out;
      const v0 = this.vertex(to, ...p, x, y, z, look, 1), v1 = this.vertex(to, ...q, x, y, z, look, 1);
      const v2 = this.vertex(to, q[0] - m[0] * thick, q[1] - m[1] * thick, q[2] - m[2] * thick, x, y, z, look, 1), v3 = this.vertex(to, p[0] - n[0] * thick, p[1] - n[1] * thick, p[2] - n[2] * thick, x, y, z, look, 1);
      this.quad(to, v0, v3, v2, v1);
    }
    if (look.ghost) return;
    for (const { p } of rows) solid.push(p);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i; faces.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1); }
    this.stop(solid, faces);
  }

  /**
   * A sheet of fire, which the shader sets moving: `flame` cuts its own tongues, `glow` is the masonry red with heat behind them, `embers` the bed under them.
   * `form`: as for `sheet`, u across and v up; seen from du × dv only. It burns at any hour, as long as the place has any light at all.
   */
  fire(part: 'flame' | 'glow' | 'embers', form: (u: number, v: number) => P3, nu = 4, nv = 2, heat = 1): void {
    const look: Look = { color: 0, kind: 'fire', glow: heat, ghost: true };
    if (!this.begin(look)) return;
    const to = this.solid, first = to.count, own = Math.floor(this.piece * 255), edge = { flame: 0, glow: 0.5, embers: 1 }[part];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) this.vertex(to, ...form(i / nu, j / nv), 0, 0, 1, { ...look, color: (Math.round((i / nu) * 255) << 16) | (Math.round((j / nv) * 255) << 8) | own }, edge, 1, 0);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = first + j * (nu + 1) + i; this.quad(to, k, k + 1, k + nu + 2, k + nu + 1); }
  }

  /** One leaf: folded along its middle, bent by its own weight. `flop`: 0 = straight. */
  blade(from: P3, yaw: number, rise: number, length: number, width: number, flop: number, low: number, high: number, parts = 4): void {
    if (this.far) parts = 2;
    this.piece = this.random();
    this.plants.marks.push(this.plants.index.length);
    const to = this.plants, root = this.place(from), first = to.count, sin = Math.sin(yaw), cos = Math.cos(yaw), a = new THREE.Color(low), b = new THREE.Color(high), tone = new THREE.Color();
    let x = 0, y = 0;
    const shape = (t: number) => Math.sin(Math.PI * Math.min(1, 0.18 + 0.82 * t) ** 0.8) ** 0.8;
    for (let k = 0; k <= parts; k++) {
      const t = k / parts, pitch = rise - flop * t * t, step = length / parts;
      if (k) { x += Math.cos(pitch) * step; y += Math.sin(pitch) * step; }
      const half = k === parts ? 0.001 : (width / 2) * shape(t), nx = -Math.sin(pitch), ny = Math.cos(pitch), fold = half * 0.35, look: Look = { color: tone.copy(a).lerp(b, t).getHex(), kind: 'plain' };
      for (const s of [-1, 0, 1]) {
        const px = from[0] + sin * x + cos * s * half, pz = from[2] + cos * x - sin * s * half;
        this.vertex(to, px + sin * nx * fold * Math.abs(s), from[1] + y + ny * fold * Math.abs(s), pz + cos * nx * fold * Math.abs(s), sin * nx - cos * s * 0.35, ny, cos * nx + sin * s * 0.35, look, Math.abs(s), s ? 1 : 0.8);
        to.root.push(root.x, root.y, root.z, t * t * length * 0.12);
      }
      if (k) { const n = first + k * 3; this.quad(to, n - 3, n, n + 1, n - 2); this.quad(to, n - 2, n + 1, n + 2, n - 1); }
    }
  }
  /** Something round that grows: fruit, flower, cactus rib. */
  bud(at: P3, radius: number, tall: number, tint: number, root: P3 = at): void {
    if (this.far) return;
    this.piece = this.random();
    this.plants.marks.push(this.plants.index.length);
    const to = this.plants, held = this.place(root), first = to.count, rings = 4, sides = 7;
    for (let j = 0; j <= rings; j++) for (let i = 0; i <= sides; i++) {
      const v = (j / rings) * Math.PI, a = (i / sides) * Math.PI * 2, x = Math.sin(v) * Math.sin(a), y = -Math.cos(v), z = Math.sin(v) * Math.cos(a);
      this.vertex(to, at[0] + x * radius, at[1] + (y + 1) * tall * 0.5, at[2] + z * radius, x, y, z, { color: tint, kind: 'plain' });
      to.root.push(held.x, held.y, held.z, 0.01);
      if (i && j) { const k = first + j * (sides + 1) + i; this.quad(to, k - sides - 2, k - sides - 1, k, k - 1); }
    }
  }
}

/** The profile of something thrown on a wheel: one curve through all its points, `parts` pieces between two of them. */
export function thrown(points: P2[], parts = 3): P2[] {
  const at = (k: number) => points[Math.min(points.length - 1, Math.max(0, k))], out: P2[] = [];
  for (let k = 0; k + 1 < points.length; k++) for (let j = 0; j < parts; j++) {
    const t = j / parts, [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
    out.push([0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3)) as P2);
  }
  return [...out, points[points.length - 1]];
}

/** An outline whose corners are round, with the way out at each point: one curve where it turns a little, a round where it turns more. */
function filleted(ring: P2[], r: number, steps: number): { p: P2; n: P2 }[] {
  const n = ring.length, out: { p: P2; n: P2 }[] = [], way = ring.map(([x, y], i) => { const [a, b] = ring[(i + 1) % n], l = Math.hypot(a - x, b - y) || 1; return [(a - x) / l, (b - y) / l, l]; });
  for (let i = 0; i < n; i++) {
    const [ax, ay, al] = way[(i + n - 1) % n], [bx, by, bl] = way[i], [x, y] = ring[i], turn = Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
    if (Math.abs(turn) < 0.62) { const u = ay + by, v = -ax - bx, l = Math.hypot(u, v) || 1; out.push({ p: [x, y], n: [u / l, v / l] }); continue; }
    const half = Math.tan(Math.abs(turn) / 2), own = Math.min(r, (Math.min(al, bl) * 0.45) / half), back = own * half, s = Math.sign(turn), cx = x - ax * back - ay * own * s, cy = y - ay * back + ax * own * s;
    for (let k = 0; k <= steps; k++) { const a = (k / steps) * turn, cos = Math.cos(a), sin = Math.sin(a), u = ay * cos + ax * sin, v = -ax * cos + ay * sin; out.push({ p: [cx + u * own * s, cy + v * own * s], n: [u, v] }); }
  }
  return out;
}
export function rectangle(w: number, h: number, round = 0, x = 0, y = 0): P2[] {
  const a = w / 2, b = h / 2, r = Math.min(round, a, b);
  if (r < 0.01) return [[x - a, y - b], [x + a, y - b], [x + a, y + b], [x - a, y + b]];
  const steps = Math.max(2, Math.round(2 + r * 3)), ring: P2[] = [];
  for (const [cx, cy, from] of [[a - r, b - r, 0], [-a + r, b - r, 1], [-a + r, -b + r, 2], [a - r, -b + r, 3]]) for (let k = 0; k <= steps; k++) { const t = ((from + k / steps) * Math.PI) / 2; ring.push([x + cx + Math.cos(t) * r, y + cy + Math.sin(t) * r]); }
  return ring;
}
/** Stands on y = `y`, centred on x. `rise`: height of the curve over the sides, half the width for a round arch. */
export function arch(w: number, h: number, x = 0, y = 0, rise = w / 2, parts = 12): P2[] {
  const spring = y + h - rise, ring: P2[] = [[x - w / 2, y], [x + w / 2, y]];
  for (let k = 0; k <= parts; k++) { const a = (k / parts) * Math.PI; ring.push([x + (Math.cos(a) * w) / 2, spring + Math.sin(a) * rise]); }
  return ring;
}
export function disc(r: number, x = 0, y = 0, parts = 18): P2[] { return Array.from({ length: parts }, (_, k) => { const a = (k / parts) * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r] as P2; }); }
/** An open line made thick, for a drawn mark: a stroke. */
export function stroke(line: P2[], width: (t: number) => number): P2[] {
  const left: P2[] = [], right: P2[] = [];
  line.forEach(([x, y], k) => {
    const [a, b] = line[Math.max(0, k - 1)], [c, d] = line[Math.min(line.length - 1, k + 1)], long = Math.hypot(c - a, d - b) || 1, w = width(k / (line.length - 1)) / 2;
    left.push([x - ((d - b) / long) * w, y + ((c - a) / long) * w]);
    right.push([x + ((d - b) / long) * w, y - ((c - a) / long) * w]);
  });
  return [...right, ...left.reverse()];
}
/** Smooth through every point. */
export function curve(points: P3[], parts: number): P3[] { return new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal').getSpacedPoints(parts).map(({ x, y, z }) => [x, y, z]); }
/** The same turns, rounded: a pipe. */
export function bent(points: P3[], round: number): P3[] {
  const path: P3[] = [points[0]], a = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3();
  for (let k = 1; k + 1 < points.length; k++) {
    p.set(...points[k]);
    a.set(...points[k - 1]).sub(p); b.set(...points[k + 1]).sub(p);
    const r = Math.min(round, a.length() * 0.49, b.length() * 0.49);
    a.setLength(r); b.setLength(r);
    for (let s = 0; s <= 5; s++) { const t = s / 5, u = (1 - t) * (1 - t), v = t * t; path.push([p.x + a.x * u + b.x * v, p.y + a.y * u + b.y * v, p.z + a.z * u + b.z * v]); }
  }
  path.push(points[points.length - 1]);
  return path;
}
