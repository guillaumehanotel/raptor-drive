import * as THREE from 'three';
import type { Gene, Genome } from './genome';
import { Rng } from './rng';
import { rgb, shade, type Rgb, type Sculpt, type Skin, type Station, type Tile } from './sculpt';
import type { Bulb } from './species/common';

/**
 * What the Chiendent picks up: hard hats, buckets, tyres, road signs, boots that do not match. The plant has seen people
 * wear things and carry things, and it copies that too, with what it finds along the roads.
 *
 * Everything here is modelled into the mesh of the creature, with its colours and on its painted sheet: a thing worn costs
 * no draw of its own. Things keep the size they have in the world, whoever wears them: a hard hat is small on a beet.
 */

const V = THREE.Vector3, TAU = Math.PI * 2;
const A = new V(), B = new V();

/** How finely a thing is modelled: what `quality` gives (see species/common.ts). */
export interface Detail { fine: boolean; mid: boolean }

/** What a genome wears in a slot: 0 for nothing, and for a genome written before there was anything to wear. */
export const wears = (genome: Genome, slot: string): number => genome.gear?.[slot] ?? 0;

/** How often a slot is filled at birth, and which of its things are found less often than the others (1 = as often). */
export interface Habit { odds: number; rare?: Record<number, number> }

/**
 * What a newborn has picked up: most slots stay empty, and few creatures have more than two things. For genes freshly
 * drawn, once: the Chiendent copies what it has seen, it does not pile up everything it finds.
 */
export function thin(genome: Genome, habits: Record<string, Habit>, genes: Record<string, Gene>): void {
  const rng = new Rng(genome.seed).fork(`${genome.plan}/gear`), worn: string[] = [];
  for (const [slot, habit] of Object.entries(habits)) {
    // The same draws whatever comes out, so that one more thing to wear changes nobody else.
    const filled = rng.chance(habit.odds), which = rng.next(), most = genes[slot].max;
    genome.gear[slot] = 0;
    if (!filled) continue;
    let total = 0;
    for (let k = 1; k <= most; k++) total += habit.rare?.[k] ?? 1;
    let left = which * total;
    for (let k = 1; k <= most && !genome.gear[slot]; k++) if ((left -= habit.rare?.[k] ?? 1) <= 0 || k === most) genome.gear[slot] = k;
    worn.push(slot);
  }
  const most = rng.chance(0.15) ? 3 : 2;
  while (worn.length > most) genome.gear[worn.splice(rng.int(0, worn.length - 1), 1)[0]] = 0;
}

/** Never more than `most` things at once: the slots named last give way first. A second time it changes nothing. */
export function limit(genome: Genome, slots: readonly string[], most = 3): void {
  if (!genome.gear) return;
  let worn = 0;
  for (const slot of slots) if (genome.gear[slot] && ++worn > most) genome.gear[slot] = 0;
}

// ---------------------------------------------------------------------------------------------------------------------
// Where things sit, and the few shapes they are all made of
// ---------------------------------------------------------------------------------------------------------------------

/** Where a thing sits on a creature: a point, and its own side, up and front there. A thing is described in that frame, in m. */
export interface Seat { at: THREE.Vector3; x: THREE.Vector3; y: THREE.Vector3; z: THREE.Vector3; skin: Skin }

export function seat(at: THREE.Vector3, up: THREE.Vector3, front: THREE.Vector3, skin: Skin): Seat {
  const y = up.clone().normalize(), z = front.clone().addScaledVector(y, -front.dot(y));
  if (z.lengthSq() < 1e-8) z.set(y.y, y.z, y.x).addScaledVector(y, -(y.y * y.x + y.z * y.y + y.x * y.z));
  z.normalize();
  return { at: at.clone(), x: new V().crossVectors(y, z), y, z, skin };
}

/** A point of a thing, in the frame of the creature. */
export const spot = (f: Seat, x: number, y: number, z: number, out = new V()): THREE.Vector3 => out.copy(f.at).addScaledVector(f.x, x).addScaledVector(f.y, y).addScaledVector(f.z, z);
/** A direction of a thing, in the frame of the creature. */
export const aim = (f: Seat, x: number, y: number, z: number, out = new V()): THREE.Vector3 => out.set(0, 0, 0).addScaledVector(f.x, x).addScaledVector(f.y, y).addScaledVector(f.z, z).normalize();
/** Another seat on the same thing: moved to a point of it, its up and front given in the frame of the first. */
export const rest = (f: Seat, at: [number, number, number], up: [number, number, number] = [0, 1, 0], front: [number, number, number] = [0, 0, 1]): Seat =>
  seat(spot(f, ...at), aim(f, ...up), aim(f, ...front), f.skin);

/** A seat for something laid flat on a skin: its front out of the skin, its up along `along` as far as the skin lets it. */
export const laid = (at: THREE.Vector3, normal: THREE.Vector3, along: THREE.Vector3, skin: Skin): Seat => seat(at, along.clone().addScaledVector(normal, -along.dot(normal)), normal, skin);

/** One triangle, wound so that it is seen from where its corners face. */
function face(s: Sculpt, a: number, b: number, c: number): void {
  const p = s.position, n = s.normal, i = a * 3, j = b * 3, k = c * 3;
  const ux = p[j] - p[i], uy = p[j + 1] - p[i + 1], uz = p[j + 2] - p[i + 2], vx = p[k] - p[i], vy = p[k + 1] - p[i + 1], vz = p[k + 2] - p[i + 2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  if (nx * nx + ny * ny + nz * nz < 1e-16) return;
  if (nx * (n[i] + n[j] + n[k]) + ny * (n[i + 1] + n[j + 1] + n[k + 1]) + nz * (n[i + 2] + n[j + 2] + n[k + 2]) >= 0) s.index.push(a, b, c); else s.index.push(a, c, b);
}

/** One ring of something turned: how far from the axis, how far along it, its colour. */
export type Ring = [r: number, h: number, color: Rgb];

export interface Turned {
  sides: number;
  tile?: Tile;
  /** rad around the axis, from the side of the seat towards its front: a part of a turn leaves the thing open. */
  from?: number;
  to?: number;
  /** Depth over width. */
  squash?: number;
  /** The rings come back to where they started: a tyre. */
  loop?: boolean;
  around?: number;
  along?: number;
  /** The height nothing goes above, around the axis: a broken edge. */
  cut?: (theta: number) => number;
}

/**
 * A shape turned around the up of its seat: hats, buckets, pots, tyres, the plates of signs. Going along the rings with
 * the axis on the left, the surface faces right: up the outside, down the inside. Two rings at the same place make an edge.
 */
export function lathe(s: Sculpt, f: Seat, rings: Ring[], o: Turned): void {
  const n = rings.length, from = o.from ?? 0, to = o.to ?? from + TAU, squash = o.squash ?? 1, tile = o.tile ?? 'plain', lengths = [0];
  for (let k = 1; k < n; k++) lengths.push(lengths[k - 1] + Math.hypot(rings[k][0] - rings[k - 1][0], rings[k][1] - rings[k - 1][1]));
  const total = lengths[n - 1] || 1, first = s.vertices, row = o.sides + 1;
  for (let k = 0; k < n; k++) {
    const [r, h, color] = rings[k];
    const before = rings[o.loop ? (k + n - 2) % (n - 1) : Math.max(0, k - 1)], after = rings[o.loop ? (k + 1) % (n - 1) : Math.min(n - 1, k + 1)];
    const tr = after[0] - before[0], th = after[1] - before[1], l = Math.hypot(tr, th) || 1, nr = th / l, nh = -tr / l;
    for (let j = 0; j <= o.sides; j++) {
      const theta = from + ((to - from) * j) / o.sides, c = Math.cos(theta), sn = Math.sin(theta);
      spot(f, r * c, o.cut ? Math.min(h, o.cut(theta)) : h, r * sn * squash, A);
      B.set(0, 0, 0).addScaledVector(f.x, nr * c).addScaledVector(f.z, (nr * sn) / squash).addScaledVector(f.y, nh).normalize();
      s.vertex(A, B, color, (j / o.sides) * (o.around ?? 2), (lengths[k] / total) * (o.along ?? 1), tile, f.skin);
    }
  }
  for (let k = 0; k < n - 1; k++) for (let j = 0; j < o.sides; j++) {
    const a = first + k * row + j, b = a + 1, c = a + row, d = c + 1;
    face(s, a, c, b);
    face(s, b, c, d);
  }
}

/** A box with flat faces, around a point of its seat: `skip` names the faces left out (`y-` is the one underneath). */
export function slab(s: Sculpt, f: Seat, at: [number, number, number], half: [number, number, number], color: Rgb, tile: Tile = 'plain', skip = ''): void {
  for (let axis = 0; axis < 3; axis++) for (const sign of [1, -1]) {
    if (skip.includes('xyz'[axis] + (sign > 0 ? '+' : '-'))) continue;
    const u = (axis + 1) % 3, v = (axis + 2) % 3, way: [number, number, number] = [0, 0, 0], first = s.vertices;
    way[axis] = sign;
    aim(f, ...way, B);
    // What faces the ground is in the shade, what faces the sky is not.
    const lit = axis === 1 ? (sign > 0 ? 1.08 : 0.6) : 1;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const p: [number, number, number] = [at[0], at[1], at[2]];
      p[axis] += sign * half[axis]; p[u] += a * half[u]; p[v] += b * half[v];
      s.vertex(spot(f, ...p, A), B, lit === 1 ? color : shade(color, lit), 0.5 + 0.42 * a, 0.5 + 0.42 * b, tile, f.skin);
    }
    face(s, first, first + 1, first + 2);
    face(s, first, first + 2, first + 3);
  }
}

/** A thin sheet between four corners, seen from both sides: a flap, a cross pressed into a can. */
export function panel(s: Sculpt, corners: THREE.Vector3[], color: Rgb, skin: Skin, tile: Tile = 'plain', back = shade(color, 0.72)): void {
  const normal = new V().crossVectors(A.subVectors(corners[1], corners[0]), B.subVectors(corners[3], corners[0])).normalize();
  for (const side of [1, -1]) {
    const first = s.vertices;
    B.copy(normal).multiplyScalar(side);
    corners.forEach((p, k) => s.vertex(p, B, side > 0 ? color : back, k === 1 || k === 2 ? 0.92 : 0.08, k > 1 ? 0.92 : 0.08, tile, skin));
    face(s, first, first + 1, first + 2);
    face(s, first, first + 2, first + 3);
  }
}

/** A thin bar through points: a pole, a handle, a strap, the bridge of a pair of glasses. */
export function rod(s: Sculpt, points: THREE.Vector3[], r: number, color: Rgb, skin: Skin, sides = 3, tile: Tile = 'plain'): void {
  s.tube(points.map((at): Station => ({ at, r, skin, color })), { sides, tile, start: 'flat', end: 'flat', rooted: 0 });
}

/** One row of something worn against a body: where along it, how far off the skin (share of its radius), its colour. */
export interface Hem { s: number; lift: number; color: Rgb; /** The row closes the cloth onto the skin, facing down (-1) or up (1). */ shut?: number }

/**
 * Cloth around a body: a vest, a sack worn as a tunic, a strap. It follows the skin, so it fits whatever the body is.
 * `from` and `to`: rad around the body, 0 in front. `ragged`: how much the first row goes up and down.
 */
export function wrap(s: Sculpt, bulb: Bulb, rows: Hem[], o: { from?: number; to?: number; cols: number; skin: (s: number) => Skin; tile?: Tile; ragged?: (theta: number) => number; around?: number; paint?: (theta: number, row: number) => Rgb | undefined }): void {
  const from = o.from ?? 0, to = o.to ?? from + TAU, first = s.vertices, row = o.cols + 1, tile = o.tile ?? 'plain';
  rows.forEach((hem, k) => {
    for (let j = 0; j <= o.cols; j++) {
      const theta = from + ((to - from) * j) / o.cols, along = Math.min(0.99, Math.max(0.01, hem.s + (k < 2 && o.ragged ? o.ragged(theta) : 0)));
      bulb.surface(along, theta, A, hem.lift);
      if (hem.shut) bulb.tangent(along, B).multiplyScalar(hem.shut); else bulb.normal(along, theta, B);
      s.vertex(A, B, o.paint?.(theta, k) ?? hem.color, (j / o.cols) * (o.around ?? 4), k / (rows.length - 1), tile, o.skin(along));
    }
  });
  for (let k = 0; k < rows.length - 1; k++) for (let j = 0; j < o.cols; j++) {
    const a = first + k * row + j, b = a + 1, c = a + row, d = c + 1;
    face(s, a, c, b);
    face(s, b, c, d);
  }
}

/** How far along a body something of that radius comes to rest when it is put on from `top`: where the body is as wide as it. */
export function fits(bulb: Bulb, radius: number, least: number, top = 0.995): number {
  let s = top;
  while (s > least && bulb.radius(s) < radius) s -= 0.005;
  return s;
}

// ---------------------------------------------------------------------------------------------------------------------
// The things themselves, at the size they have in the world
// ---------------------------------------------------------------------------------------------------------------------

const STEEL = rgb(0x8c8f8a), RUBBER = rgb(0x24211f), CLAY = rgb(0xb5653a), SOIL = rgb(0x3b2a1e), BLACK = rgb(0x191614), WHITE = rgb(0xe6e0d0);
export const HAT_COLORS = [0xd9a520, 0xdcd6c2, 0xc8642a].map(rgb);
export const BUCKET_COLORS = [0x8f969a, 0xa23b2c, 0x3f6a86].map(rgb);
export const CAN_COLORS = [0x5d6a3a, 0xa5382a, 0x6f7477].map(rgb);
export const BOOT_COLORS = [0xc9a228, 0x3f5a3a, 0x9a3028, 0x2a2623, 0x6a4428].map(rgb);
export const VEST_COLORS = [0xd9682a, 0xc6cc3c].map(rgb);
export const CARDBOARD = rgb(0xb48a58), BURLAP = rgb(0xcdbb92), RUST = rgb(0x8a5a3c), ROPE = rgb(0x8a6f48), BAND = rgb(0xcfcfc4);

/** A hard hat. Seat: the middle of its opening, up through its top, front towards its peak. It is 12 cm deep inside. */
export const HARDHAT = { radius: 0.15, room: 0.125 };
export function hardhat(s: Sculpt, f: Seat, q: Detail, color: Rgb): void {
  const R = 0.155, H = 0.142, c = color, sides = q.fine ? 10 : q.mid ? 7 : 5, squash = 1.16;
  lathe(s, f, q.fine ? [[R, 0, c], [R, 0.19 * H, c], [R * 0.95, 0.47 * H, c], [R * 0.78, 0.76 * H, c], [R * 0.45, 0.95 * H, c], [0, H, c]]
    : q.mid ? [[R, 0, c], [R * 0.95, 0.47 * H, c], [R * 0.6, 0.89 * H, c], [0, H, c]] : [[R * 1.1, 0, c], [R * 0.82, 0.72 * H, c], [0, H, c]], { sides, squash });
  if (!q.mid) return;
  const dark = shade(c, 0.4), lip = shade(c, 0.9);
  // The brim all around, the peak in front.
  lathe(s, f, [[R * 1.17, 0, lip], [R * 0.99, 0.014, lip]], { sides, squash });
  lathe(s, f, [[R * 1.52, -0.016, lip], [R * 0.99, 0.014, lip]], { sides: q.fine ? 4 : 2, squash, from: Math.PI / 2 - 0.8, to: Math.PI / 2 + 0.8 });
  if (!q.fine) return;
  lathe(s, f, [[0, 0.001, dark], [R * 1.17, 0, dark]], { sides, squash });
  lathe(s, f, [[R * 0.99, 0.012, dark], [R * 1.52, -0.018, dark]], { sides: 4, squash, from: Math.PI / 2 - 0.8, to: Math.PI / 2 + 0.8 });
  // The rib over its top, and what is left of a badge.
  slab(s, f, [0, 0.957 * H, 0], [0.018, 0.009, 0.08], lip);
  slab(s, f, [0, 0.42 * H, R * squash * 0.985], [0.03, 0.019, 0.004], WHITE);
}

/** A bucket. Seat: the middle of its opening, up towards its bottom: upside down it is a hat. */
export const BUCKET = { radius: 0.146, room: 0.22 };
export function bucket(s: Sculpt, f: Seat, q: Detail, color: Rgb): void {
  const c = color, rim = shade(c, 1.18), end = shade(c, 0.8), sides = q.fine ? 10 : q.mid ? 7 : 5;
  lathe(s, f, q.mid ? [[0.16, 0, rim], [0.16, 0.02, rim], [0.149, 0.024, c], [0.116, 0.25, c], [0.116, 0.25, end], [0, 0.25, end]] : [[0.158, 0, c], [0.116, 0.25, c], [0.116, 0.25, end], [0, 0.25, end]], { sides, tile: 'rust', around: 2 });
  if (!q.fine) return;
  // Its handle, fallen behind.
  const arc: THREE.Vector3[] = [];
  for (let k = 0; k <= 6; k++) { const a = (k / 6) * Math.PI; arc.push(spot(f, 0.168 * Math.cos(a), 0.03 - 0.035 * Math.sin(a), -0.175 * Math.sin(a))); }
  rod(s, arc, 0.006, STEEL, f.skin, 3);
}

/** A flower pot with a piece missing. Seat: the middle of its bottom, up towards its opening. */
export const POT = { radius: 0.085, room: 0.06, height: 0.19 };
export function pot(s: Sculpt, f: Seat, q: Detail, seed: number, scale = 1): void {
  const rng = new Rng(seed).fork('pot'), H = 0.19 * scale, k = scale, dark = shade(CLAY, 0.55), pale = shade(CLAY, 1.12);
  const notch = rng.range(0, TAU), wide = rng.range(0.55, 0.95), deep = rng.range(0.35, 0.62), jag = rng.range(0, 6);
  const cut = (theta: number) => {
    const off = Math.abs(((theta - notch) % TAU + TAU + Math.PI) % TAU - Math.PI), t = Math.max(0, 1 - off / wide);
    return H * (1 - deep * t * t * (3 - 2 * t) * (1 + 0.25 * Math.sin(theta * 9 + jag)));
  };
  const sides = q.fine ? 11 : q.mid ? 7 : 5;
  lathe(s, f, q.mid
    ? [[0, 0, dark], [0.085 * k, 0, dark], [0.085 * k, 0, CLAY], [0.118 * k, 0.79 * H, CLAY], [0.134 * k, 0.8 * H, CLAY], [0.136 * k, H, pale], [0.136 * k, H, pale], [0.117 * k, H, pale], [0.117 * k, H, dark], [0.094 * k, 0.37 * H, dark], [0.094 * k, 0.37 * H, SOIL], [0, 0.37 * H, SOIL]]
    : [[0.085 * k, 0, CLAY], [0.13 * k, H, CLAY], [0.13 * k, H, SOIL], [0, 0.8 * H, SOIL]], { sides, cut, around: 2 });
}

/** A tyre. Seat: its middle, up along its axle. `scale` 1 is the tyre of a car: 62 cm across, a hole of 38. */
export const TIRE = { hole: 0.19, outer: 0.31, half: 0.095 };
export function tire(s: Sculpt, f: Seat, q: Detail, scale = 1): void {
  const ro = 0.31 * scale, ri = 0.19 * scale, w = 0.095 * scale, rm = ri + 0.045 * scale, tread = RUBBER, wall = rgb(0x39352f), bead = rgb(0x171514);
  const loop: Ring[] = q.fine
    ? [[ro, -0.6 * w, tread], [ro, 0.6 * w, tread], [ro * 0.95, w, wall], [rm, 0.92 * w, wall], [ri, 0.5 * w, bead], [ri, -0.5 * w, bead], [rm, -0.92 * w, wall], [ro * 0.95, -w, wall], [ro, -0.6 * w, tread]]
    : q.mid ? [[ro, -0.6 * w, tread], [ro, 0.6 * w, tread], [rm, w, wall], [ri, 0, bead], [rm, -w, wall], [ro, -0.6 * w, tread]]
      : [[ro, -0.7 * w, tread], [ro, 0.7 * w, tread], [ri + 0.02 * scale, 0, wall], [ro, -0.7 * w, tread]];
  lathe(s, f, loop, { sides: q.fine ? 12 : q.mid ? 8 : 6, loop: true, tile: 'bark', around: 8, along: 2 });
}

/** A road cone. Seat: the middle of its base, up towards its point. */
export const CONE = { radius: 0.125, room: 0.26 };
export function cone(s: Sculpt, f: Seat, q: Detail): void {
  const o = rgb(0xd4581c), w = WHITE, top = shade(o, 0.7);
  if (q.mid) slab(s, f, [0, 0.012, 0], [0.18, 0.012, 0.18], shade(o, 0.88));
  lathe(s, f, q.mid ? [[0.138, 0.024, o], [0.1, 0.2, o], [0.1, 0.2, w], [0.073, 0.34, w], [0.073, 0.34, o], [0.036, 0.52, o], [0.036, 0.52, top], [0, 0.52, top]]
    : [[0.17, 0, o], [0.1, 0.2, o], [0.073, 0.34, w], [0.036, 0.52, o], [0, 0.52, top]], { sides: q.fine ? 9 : q.mid ? 6 : 4 });
}

/** One glass of a pair. Seat: just off the skin in front of the eye, up away from the face. Without `glass`, a frame alone: the eye shows through. */
export function lens(s: Sculpt, f: Seat, q: Detail, radius: number, deep: number, frame: Rgb, glass?: Rgb): void {
  const edge = shade(frame, 1.3), sides = q.fine ? 12 : 7;
  if (glass) lathe(s, f, [[radius, -deep * 0.5, frame], [radius, deep, frame], [radius, deep, edge], [radius * 0.82, deep, edge], [radius * 0.82, deep, glass], [0, deep + radius * 0.14, shade(glass, 1.25)]], { sides });
  else lathe(s, f, [[radius, -deep, frame], [radius, deep, frame], [radius, deep, edge], [radius * 0.84, deep, edge], [radius * 0.84, deep, frame], [radius * 0.84, -deep, frame]], { sides });
}

/** The plates road signs come with. `turn` puts a corner or a side up. */
const SIGNS: { sides: number; turn: number; fill: number; edge: number; mark: 'bang' | 'bar' | 'none'; ink: number }[] = [
  { sides: 4, turn: 0, fill: 0xdeab1c, edge: 0x1c1a18, mark: 'bang', ink: 0x1c1a18 },          // the yellow diamond of desert roads
  { sides: 8, turn: Math.PI / 8, fill: 0xa93226, edge: 0xe6e0d0, mark: 'bar', ink: 0xe6e0d0 }, // stop
  { sides: 10, turn: 0, fill: 0xe6e0d0, edge: 0xa93226, mark: 'bar', ink: 0x1c1a18 },          // a round one
  { sides: 3, turn: Math.PI / 2, fill: 0xe6e0d0, edge: 0xa93226, mark: 'bang', ink: 0x1c1a18 }, // a warning triangle
  { sides: 4, turn: 0, fill: 0xd9742a, edge: 0x1c1a18, mark: 'none', ink: 0x1c1a18 },          // roadworks
];
export const SIGN_KINDS = SIGNS.length + 1;

/** A road sign on its pole. Seat: the foot of the pole, up along it, front where the plate faces. `kind`: the last one is a striped board. */
export function sign(s: Sculpt, f: Seat, q: Detail, kind: number, length: number, seed: number): void {
  const rng = new Rng(seed).fork('sign'), R = 0.23, t = 0.012, lean = rng.range(-0.22, 0.22);
  rod(s, [spot(f, 0, 0, 0), spot(f, 0, length + (kind < SIGNS.length ? R * 0.5 : 0.05), 0)], 0.017, STEEL, f.skin, q.fine ? 5 : 3, 'rust');
  // The plate: its own seat, up out of its face, front up along the pole, a little askew as bolts work loose.
  const plate = rest(f, [0, length, 0.02], [0, 0, 1], [Math.sin(lean), Math.cos(lean), 0]);
  if (kind >= SIGNS.length) {
    slab(s, plate, [0, t / 2, 0], [0.3, t / 2, 0.085], rgb(0xd9a02a), 'stripes');
    return;
  }
  const look = SIGNS[kind], fill = rgb(look.fill), edge = rgb(look.edge), back = STEEL, sides = q.mid ? look.sides : Math.min(look.sides, 6);
  const turned = { sides, from: look.turn, to: look.turn + TAU, around: 1 };
  lathe(s, plate, q.mid ? [[0, 0, back], [R, 0, back], [R, 0, edge], [R, t, edge], [R, t, edge], [R * 0.84, t, edge], [R * 0.84, t, fill], [0, t, fill]] : [[0, 0, back], [R, 0, back], [R, t, fill], [0, t, fill]], turned);
  if (!q.mid) return;
  const ink = rgb(look.ink);
  if (look.mark === 'bang') {
    slab(s, plate, [0, t + 0.002, 0.035], [0.02, 0.002, 0.065], ink, 'plain', 'y-');
    slab(s, plate, [0, t + 0.002, -0.075], [0.021, 0.002, 0.021], ink, 'plain', 'y-');
  } else if (look.mark === 'bar') slab(s, plate, [0, t + 0.002, 0], [R * 0.56, 0.002, R * 0.15], ink, 'plain', 'y-');
  // Someone has shot at it.
  if (q.fine) for (let k = 0; k < 2; k++) lathe(s, rest(plate, [rng.range(-0.11, 0.11), t + 0.003, rng.range(-0.11, 0.11)]), [[0.013, 0, BLACK], [0, 0, BLACK]], { sides: 5 });
}

/** A jerrycan. Seat: its middle, up towards its cap, front along its thin side. 34 cm wide, 44 high, 16 thick. */
export function can(s: Sculpt, f: Seat, q: Detail, color: Rgb): void {
  const dark = shade(color, 0.55);
  slab(s, f, [0, 0, 0], [0.17, 0.2, 0.08], color, 'rust', q.mid ? '' : 'y-');
  if (!q.mid) return;
  slab(s, f, [-0.035, 0.222, 0], [0.085, 0.022, 0.02], dark, 'plain', 'y-');
  if (!q.fine) return;
  lathe(s, rest(f, [0.115, 0.2, 0]), [[0.03, 0, dark], [0.03, 0.05, dark], [0.03, 0.05, BLACK], [0, 0.05, BLACK]], { sides: 6 });
  // The cross pressed into both sides.
  for (const side of [1, -1]) for (const way of [1, -1]) {
    const z = side * 0.082, a = spot(f, -0.11, -0.13 * way, z), b = spot(f, 0.11, 0.13 * way, z), across = aim(f, 0.13 * way, -0.11, 0).multiplyScalar(0.013);
    panel(s, [a.clone().sub(across), b.clone().sub(across), b.clone().add(across), a.clone().add(across)], dark, f.skin, 'plain', dark);
  }
}

/** A drum, or a tank: open where the creature comes out of it. Seat: the middle of its opening, up towards its closed end. */
export function drum(s: Sculpt, f: Seat, q: Detail, radius: number, length: number, color: Rgb): void {
  const c = color, rib = shade(c, 1.15), dark = shade(c, 0.35), R = radius, L = length;
  lathe(s, f, q.fine
    ? [[R * 0.9, L * 0.3, dark], [R * 0.95, 0, dark], [R * 1.04, 0, rib], [R * 1.04, 0.035, rib], [R, 0.045, c], [R, 0.31 * L, c], [R * 1.045, 0.335 * L, rib], [R, 0.36 * L, c], [R, 0.64 * L, c], [R * 1.045, 0.665 * L, rib], [R, 0.69 * L, c], [R, L, c], [R, L, rib], [0, L, shade(c, 0.85)]]
    : q.mid ? [[R * 0.95, 0, dark], [R * 1.04, 0, rib], [R, 0.045, c], [R, L, c], [R, L, rib], [0, L, shade(c, 0.85)]]
      : [[R, 0, c], [R, L, c], [R, L, rib], [0, L, rib]], { sides: q.fine ? 10 : q.mid ? 8 : 6, tile: 'rust', around: 4, along: 2 });
}

/**
 * A boot. `ankle`: where the leg ends; `toe` and `shin`: which way the foot points on the ground and the leg goes up;
 * `k`: its size, 1 for a leg 6 cm thick; `shaft`: how far up the leg it goes (m). `foot` and `top`: the bones that carry it.
 */
export function boot(s: Sculpt, q: Detail, o: { ankle: THREE.Vector3; toe: THREE.Vector3; shin: THREE.Vector3; k: number; shaft: number; color: Rgb; cowboy?: boolean; foot: Skin; top: Skin }): void {
  const { k, color } = o, up = new V(0, 1, 0), toe = o.toe.clone().setY(0).normalize(), side = new V().crossVectors(up, toe).normalize(), ground = new V(o.ankle.x, 0, o.ankle.z);
  const at = (ahead: number, high: number) => ground.clone().addScaledVector(toe, ahead * k).addScaledVector(up, high * k);
  const heel = at(-0.02, 0.085), sole = shade(BLACK, 1.3), mid: Skin = { a: o.foot.a, b: o.top.a, w: 0.5 };
  const stations: Station[] = [
    { at: at(o.cowboy ? 0.215 : 0.185, 0.036), r: (o.cowboy ? 0.022 : 0.034) * k, flat: 0.8, skin: o.foot, color },
    { at: at(0.12, 0.046), r: 0.056 * k, flat: 0.72, skin: o.foot, color },
    ...(q.fine ? [{ at: at(0.04, 0.062), r: 0.062 * k, flat: 0.9, skin: o.foot, color }] : []),
    { at: heel, r: 0.066 * k, flat: 1.05, skin: o.foot, color },
    ...(q.fine ? [{ at: heel.clone().addScaledVector(o.shin, o.shaft * 0.5), r: 0.066 * k, skin: mid, color }] : []),
    { at: heel.clone().addScaledVector(o.shin, o.shaft), r: 0.075 * k, skin: o.top, color: o.cowboy ? shade(color, 1.25) : color },
  ];
  s.tube(stations, { sides: q.fine ? 8 : 5, tile: 'plain', up: side, start: 'point', end: 'flat', bulge: 0.6, rooted: 0 });
  // What it stands on: a thick sole, or a thin one and a heel.
  const under: Seat = { at: ground, x: side, y: up, z: toe, skin: o.foot };
  slab(s, under, [0, (o.cowboy ? 0.007 : 0.012) * k, 0.078 * k], [0.064 * k, (o.cowboy ? 0.007 : 0.012) * k, 0.128 * k], sole, 'plain', q.fine ? '' : 'y-');
  if (o.cowboy && q.fine) slab(s, under, [0, 0.02 * k, -0.035 * k], [0.05 * k, 0.02 * k, 0.04 * k], sole, 'plain', 'y+');
}

/**
 * A sheet of rusted metal, bolted on. Seat: its middle, up along its long side, front out of its face. It was hammered
 * around what it covers: folded down its middle by `bend` rad, never flat. `bolts`: a head at each corner, from close.
 */
export function sheet(s: Sculpt, f: Seat, half: number, tall: number, color: Rgb = RUST, bend = 0.3, bolts = false): void {
  for (const side of [1, -1]) {
    const out = A.copy(f.x).multiplyScalar(side * Math.cos(bend)).addScaledVector(f.z, -Math.sin(bend)).clone();
    s.plate(f.at.clone().addScaledVector(out, half / 2), out.clone().multiplyScalar(side * half / 2), f.y.clone().multiplyScalar(tall), 0.014, side > 0 ? color : shade(color, 0.9), f.skin, 'rust');
    if (!bolts) continue;
    const normal = B.copy(f.z).multiplyScalar(Math.cos(bend)).addScaledVector(f.x, side * Math.sin(bend)).clone();
    for (const up of [1, -1]) {
      s.blob(f.at.clone().addScaledVector(out, half * 0.82).addScaledVector(f.y, up * tall * 0.8).addScaledVector(normal, 0.01), normal.clone().multiplyScalar(0.008), 0.017, shade(color, 0.5), f.skin, { sides: 5, rings: 1, tile: 'plain', bulge: 0.2 });
    }
  }
}

/**
 * A cardboard box around something. Seat: its middle, up through its open top. `flaps`: 0..1 each, how far its four flaps
 * have fallen open. `shut`: its bottom is still there.
 */
export function carton(s: Sculpt, f: Seat, q: Detail, half: [number, number, number], flaps: number[], shut = false): void {
  const [hx, hy, hz] = half, c = CARDBOARD, inside = shade(c, 0.62), hole = rgb(0x1d1612);
  slab(s, f, [0, 0, 0], half, c, 'husk', shut ? 'y+' : 'y+y-');
  // Where the body goes in and out: dark.
  slab(s, f, [0, hy - 0.004, 0], [hx * 0.98, 0.003, hz * 0.98], hole, 'hollow', 'y-x+x-z+z-');
  if (q.mid && !shut) slab(s, f, [0, -hy + 0.004, 0], [hx * 0.98, 0.003, hz * 0.98], hole, 'hollow', 'y+x+x-z+z-');
  if (!q.mid) return;
  const edges: [number, number, number, number][] = [[1, 0, hz, hx], [-1, 0, hz, hx], [0, 1, hx, hz], [0, -1, hx, hz]];
  edges.forEach(([x, z, along, reach], k) => {
    const open = 0.35 + 2.1 * flaps[k];
    const a = spot(f, x * hx - z * along, hy, z * hz - x * along), b = spot(f, x * hx + z * along, hy, z * hz + x * along);
    // Hinged on the edge: straight up when shut, flat out and then hanging as it opens.
    const tip = aim(f, x * -Math.cos(open), Math.sin(open), z * -Math.cos(open)).multiplyScalar(reach * 0.85);
    panel(s, [a, b, b.clone().add(tip), a.clone().add(tip)], c, f.skin, 'husk', inside);
  });
  if (!q.fine) return;
  // Tape down its front, and what was stamped on it.
  slab(s, f, [0, 0, hz + 0.002], [0.035, hy * 0.98, 0.002], rgb(0xd9c9a0), 'plain', 'z-y+y-');
  slab(s, f, [hx * 0.5, -hy * 0.35, hz + 0.002], [hx * 0.26, hy * 0.2, 0.002], rgb(0x7a2a22), 'plain', 'z-y+y-');
}

export { STEEL, RUBBER, WHITE, BLACK };
