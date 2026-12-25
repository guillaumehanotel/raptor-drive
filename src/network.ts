import { SPACING } from './atlas';
import type { Landform } from './biomes';
import { fbm, random } from './noise';

/**
 * Which junctions exist and which roads join them, from generation 3 on. No path here: only who is linked to whom.
 *
 * One junction per cell, anywhere in it. Their Delaunay triangulation gives the possible roads, of which few are kept.
 * Everything is a pure function of the seed and of a few neighbours: any place can be asked first, in any worker.
 *
 * A road stays in the diamond made by its two junctions and the centres of the triangles on both sides. The diamonds
 * never overlap, so two roads only meet at a junction.
 */
export interface Node { key: number; i: number; j: number; x: number; z: number }
/** Two neighbouring junctions, always named in the same order. Along runs from `a` to `b`, across to the right of it. */
export interface Link {
  key: number; a: Node; b: Node; length: number;
  ux: number; uz: number;
  right: Node; left: Node; // third corner of the triangles on both sides
}
export interface Triangle { key: string; corners: [Node, Node, Node]; x: number; z: number; radius: number } // its inner circle

const HALF = 2 ** 20;
const REACH = 3; // cells: no neighbour is further, the widest empty circle between scattered points is known
const SIGHT = 5; // cells: how far one must know the junctions to say whether a road leaves one of them
const MARGIN = 0.14; // of a cell, kept free on each side: junctions are never too close
const nodeKey = (i: number, j: number) => (i + HALF) * 2 * HALF + j + HALF;
export const turn = (angle: number) => angle - Math.PI * 2 * Math.round(angle / (Math.PI * 2));

/** Points scattered one per cell, and their triangulation. Cell (i, j) is centred on (i, j) × spacing + (0, shift). */
export class Mesh {
  private readonly nodes = new Map<number, Node>();
  private readonly links = new Map<number, Link>();
  private readonly rings = new Map<number, Node[]>();
  private readonly close = new Map<number, Link[]>();

  constructor(readonly spacing: number, readonly shift: number, private readonly put: (i: number, j: number) => [number, number]) {}

  node(i: number, j: number): Node {
    const key = nodeKey(i, j);
    let node = this.nodes.get(key);
    if (!node) {
      const [u, v] = this.put(i, j);
      node = { key, i, j, x: (i - 0.5 + MARGIN + (1 - 2 * MARGIN) * u) * this.spacing, z: (j - 0.5 + MARGIN + (1 - 2 * MARGIN) * v) * this.spacing + this.shift };
      if (this.nodes.size >= 6000) this.nodes.clear();
      this.nodes.set(key, node);
    }
    return node;
  }

  cellOf(x: number, z: number): [number, number] {
    return [Math.round(x / this.spacing), Math.round((z - this.shift) / this.spacing)];
  }

  /** The link between two neighbours, whichever comes first. */
  link(p: Node, q: Node): Link {
    const [a, b] = p.i < q.i || (p.i === q.i && p.j < q.j) ? [p, q] : [q, p];
    const key = a.key * 64 + (b.i - a.i) * 7 + b.j - a.j + REACH;
    let link = this.links.get(key);
    if (!link) {
      const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
      let right = a, left = a, widest = Infinity, wide = Infinity;
      for (let i = a.i - REACH; i <= a.i + REACH; i++) for (let j = a.j - REACH; j <= a.j + REACH; j++) {
        const c = this.node(i, j);
        if (c.key === a.key || c.key === b.key) continue;
        // The corner of the triangle is the point which sees the link under the widest angle.
        const px = a.x - c.x, pz = a.z - c.z, qx = b.x - c.x, qz = b.z - c.z;
        const side = (c.x - a.x) * dz - (c.z - a.z) * dx, sight = (px * qx + pz * qz) / Math.abs(px * qz - pz * qx);
        if (side > 0 ? sight < widest : sight < wide) {
          if (side > 0) { widest = sight; right = c; } else { wide = sight; left = c; }
        }
      }
      link = { key, a, b, length, ux: dx / length, uz: dz / length, right, left };
      if (this.links.size >= 12000) this.links.clear();
      this.links.set(key, link);
    }
    return link;
  }

  /** Gives their place to the junctions around one, one at a time. */
  *settle(n: Node, reach: number): Generator<void> {
    for (let i = n.i - reach; i <= n.i + reach; i++) for (let j = n.j - reach; j <= n.j + reach; j++) if (!this.nodes.has(nodeKey(i, j))) { this.node(i, j); yield; }
  }

  /** Third corner of the triangle to the right of the way from `p` to `q`. */
  rightOf(p: Node, q: Node): Node {
    const link = this.link(p, q);
    return link.a.key === p.key ? link.right : link.left;
  }

  /** Neighbours of a junction, turning around it. */
  ring(n: Node): Node[] {
    let ring = this.rings.get(n.key);
    if (!ring) {
      let first = n, least = Infinity;
      for (let i = n.i - 1; i <= n.i + 1; i++) for (let j = n.j - 1; j <= n.j + 1; j++) {
        const c = this.node(i, j), d = Math.hypot(c.x - n.x, c.z - n.z);
        if (c.key !== n.key && d < least) { least = d; first = c; } // the nearest point is always a neighbour
      }
      ring = [first];
      for (let next = this.rightOf(n, first); next.key !== first.key && ring.length < 24; next = this.rightOf(n, next)) ring.push(next);
      if (this.rings.size >= 6000) this.rings.clear();
      this.rings.set(n.key, ring);
    }
    return ring;
  }

  /** Links without any other junction in the circle around them: those a road would follow. */
  direct(n: Node): Link[] {
    let close = this.close.get(n.key);
    if (!close) {
      close = this.ring(n).map((o) => this.link(n, o)).filter(({ a, b, right, left }) => [right, left].every((c) => (a.x - c.x) * (b.x - c.x) + (a.z - c.z) * (b.z - c.z) > 0));
      if (this.close.size >= 6000) this.close.clear();
      this.close.set(n.key, close);
    }
    return close;
  }
}

export const other = (link: Link, n: Node): Node => (link.a.key === n.key ? link.b : link.a);

export function triangleOf(p: Node, q: Node, r: Node): Triangle {
  const corners = [p, q, r].sort((a, b) => a.key - b.key) as [Node, Node, Node], [a, b, c] = corners;
  const la = Math.hypot(b.x - c.x, b.z - c.z), lb = Math.hypot(a.x - c.x, a.z - c.z), lc = Math.hypot(a.x - b.x, a.z - b.z), around = la + lb + lc;
  return {
    key: `${a.key},${b.key},${c.key}`, corners, x: (la * a.x + lb * b.x + lc * c.x) / around, z: (la * a.z + lb * b.z + lc * c.z) / around,
    radius: Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)) / around,
  };
}

/** Kinds of road. The bend is how much each one hates to turn. */
export const FAMILIES = {
  highway: { width: 12, dirt: false, wear: [0.2, 0.55], bend: 240 }, // two carriageways, straight on
  road: { width: 5.2, dirt: false, wear: [0.24, 0.8], bend: 60 },
  sandy: { width: 5.2, dirt: false, wear: [0.85, 1.15], bend: 45 },
  abandoned: { width: 5.2, dirt: false, wear: [0.8, 1.05], bend: 60 }, // some stretches are gone
  lane: { width: 5, dirt: false, wear: [0.8, 0.95], bend: 40 },
  track: { width: 4.6, dirt: true, wear: [0.5, 0.9], bend: 22 }, // a rally stage
  dirt: { width: 4, dirt: true, wear: [0.8, 0.95], bend: 40 },
  link: { width: 4, dirt: true, wear: [0.6, 0.8], bend: 30 }, // from a place to the next one of the same story
} as const;
export type Family = keyof typeof FAMILIES;
const FAMILIES_BY_FORM: Record<Landform, [Family, number][]> = {
  plain: [['road', 0.42], ['abandoned', 0.2], ['lane', 0.14], ['dirt', 0.24]],
  salt: [['road', 0.62], ['lane', 0.13], ['dirt', 0.25]],
  sand: [['sandy', 0.36], ['road', 0.24], ['abandoned', 0.12], ['dirt', 0.28]],
  mountain: [['road', 0.45], ['track', 0.3], ['dirt', 0.25]],
  rocks: [['road', 0.36], ['track', 0.24], ['abandoned', 0.14], ['dirt', 0.26]],
  plateau: [['road', 0.4], ['track', 0.24], ['abandoned', 0.1], ['dirt', 0.26]],
};

/** What a kilometre costs in each relief. */
const HARD: Record<Landform, number> = { plain: 1, salt: 0.95, sand: 1.12, plateau: 1.35, rocks: 1.25, mountain: 1.75 };

/** How a road leaves a junction. */
export interface Exit {
  link: Link;
  slope: number; // sideways over forward, in the frame of the link
  through: Link | null; // the road that carries on from this one
  rank: number; // whose paint wins on the junction
}
export interface Joint { exits: Exit[]; interchange: number | null } // yaw of the highway under the interchange

/** Where a railway or a pipeline goes between two junctions, `s` m from the first one. */
export interface Crossing { link: Link; level: number; s: number; x: number; z: number }

const BIG = 6; // cells between two towns: the ends of the highways
/** By name: the caches forget, and the same link may be made twice. */
const among = (links: Link[], link: Link) => links.some((l) => l.key === link.key);

const HAIRPIN = 1.35; // rad: two roads alone at a junction which turn more than this get a third one
const STRAIGHTEST = 1.3; // rad: a road that turns more than this at a junction starts another one, unless there is no other
const LINE = { spacing: 9200, bend: 9500, size: 26000, ripple: 1500, wave: 11000 }; // m

/** The largest share of the neighbours without a road that a track joins, see `ties`. */
const MOST_TIED = 0.55;

/** A way off a road: `s` m along it, and the point of its axis there. */
export interface Gate { link: Link; s: number; foot: { x: number; z: number } }

export class Network {
  readonly mesh: Mesh;
  private readonly towns: Mesh;
  private readonly weights = new Map<number, number>();
  private readonly kept = new Map<number, boolean>();
  private readonly ways = new Map<number, Set<number>>();
  private readonly families = new Map<number, Family | null>();
  private readonly joints = new Map<number, Joint>();
  private readonly fields = new Map<number, number>();
  private readonly cos: number;
  private readonly sin: number;

  /** `ground` is the relief without the great shapes, which find their place among the roads. */
  constructor(private readonly seed: number, private readonly ground: (x: number, z: number) => number,
    private readonly formAt: (x: number, z: number) => Landform, private readonly ties: (a: Node, b: Node) => number, private readonly mirror = false) {
    const s = seed * 1000 + 3000;
    // The start is in the middle of a straight road to the north. Elsewhere, the most level of a few places.
    this.mesh = new Mesh(SPACING, -512, (i, j) => (i === 0 && (j === 0 || j === 1) ? [0.5, 0.5] : this.settle(i, j)));
    this.towns = new Mesh(SPACING * BIG, 0, (i, j) => [random(i, j, s + 1), random(i, j, s + 2)]);
    const angle = random(0, 0, s + 3) * Math.PI * 2;
    [this.cos, this.sin] = [Math.cos(angle), Math.sin(angle)];
  }

  private settle(i: number, j: number): [number, number] {
    let best = Infinity, found: [number, number] = [0.5, 0.5];
    for (let n = 0; n < 4; n++) {
      const u = random(i * 4 + n, j, this.seed * 1000 + 3010), v = random(i * 4 + n, j, this.seed * 1000 + 3011);
      const x = (i - 0.5 + MARGIN + (1 - 2 * MARGIN) * u) * SPACING, z = (j - 0.5 + MARGIN + (1 - 2 * MARGIN) * v) * SPACING - 512;
      const h = [[0, 0], [90, 50], [-90, 50], [0, -100]].map(([dx, dz]) => this.ground(x + dx, z + dz));
      const uneven = Math.max(...h) - Math.min(...h), score = uneven + 0.2 * Math.abs(h[0]);
      if (score < best) { best = score; found = [u, v]; }
    }
    return found;
  }

  roll(link: Link, n: number): number {
    return random(link.a.i * 4 + link.b.i - link.a.i, link.a.j * 7 + link.b.j - link.a.j + REACH, this.seed * 1000 + 3100 + n);
  }
  isStart(link: Link): boolean { return link.a.i === 0 && link.a.j === 0 && link.b.i === 0 && link.b.j === 1; }

  /** What it costs to build and to drive: long, or through the mountains. */
  weight(link: Link): number {
    let weight = this.weights.get(link.key);
    if (weight === undefined) {
      const { a, b, length } = link, hard = (t: number) => HARD[this.formAt(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)];
      weight = this.isStart(link) ? 0 : length * (0.9 + 0.2 * this.roll(link, 0)) * (hard(0.25) + hard(0.5) + hard(0.75)) / 3;
      if (this.weights.size >= 12000) this.weights.clear();
      this.weights.set(link.key, weight);
    }
    return weight;
  }

  /**
   * A link goes when lighter ones lead to the same place in two or three steps. The heaviest link of a loop can always go:
   * whatever the others decide, everything stays joined.
   */
  private needed(link: Link): boolean {
    let needed = this.kept.get(link.key);
    if (needed === undefined) {
      const { mesh } = this, { a, b } = link, most = this.weight(link), long = this.roll(link, 1) < 0.62;
      const light = (n: Node) => mesh.direct(n).filter((l) => l.key !== link.key && this.weight(l) < most);
      const ends = light(b).map((l) => other(l, b));
      needed = !light(a).some((l) => {
        const p = other(l, a);
        return ends.some((q) => q.key === p.key) || (long && light(p).some((m) => ends.some((q) => q.key === other(m, p).key)));
      });
      if (this.kept.size >= 12000) this.kept.clear();
      this.kept.set(link.key, needed);
    }
    return needed;
  }

  /** One more way out of a junction that would have only one, or two forming a hairpin: the one that best carries on from them. */
  private escape(n: Node): number {
    const direct = this.mesh.direct(n), kept = direct.filter((l) => this.needed(l)), heading = (l: Link) => { const o = other(l, n); return Math.atan2(o.x - n.x, o.z - n.z); };
    if (kept.length > 2) return -1;
    const ways = kept.map(heading), bend = (yaw: number, from: number) => Math.abs(turn(yaw - from - Math.PI));
    if (ways.length === 2 && bend(ways[0], ways[1]) < HAIRPIN) return -1;
    const all = this.mesh.ring(n).map((o) => this.mesh.link(n, o)).filter((l) => !among(kept, l));
    if (!all.length) return -1;
    const cost = (l: Link) => {
      const yaw = heading(l), bends = ways.map((w) => bend(yaw, w));
      return (bends.length ? Math.min(...bends) + 2 * Math.max(0, Math.max(...bends) - 2.4) : 0) + (among(direct, l) ? 0 : 0.35) + this.weight(l) / (4 * this.mesh.spacing);
    };
    return all.map((l) => ({ l, c: cost(l) })).reduce((x, y) => (x.c < y.c ? x : y)).l.key;
  }

  private isRoad(link: Link): boolean {
    return (among(this.mesh.direct(link.a), link) && this.needed(link)) || this.escape(link.a) === link.key || this.escape(link.b) === link.key;
  }

  /** What joins two neighbouring junctions, if anything does. */
  family(link: Link): Family | null {
    let family = this.families.get(link.key);
    if (family === undefined) {
      family = null;
      const { a, b } = link;
      if (this.isStart(link)) family = 'road';
      else if (this.isRoad(link)) {
        let roll = this.roll(link, 2);
        const shares = FAMILIES_BY_FORM[this.formAt((a.x + b.x) / 2, (a.z + b.z) / 2)];
        family = this.onHighway(link) ? 'highway' : (shares.find(([, share]) => (roll -= share) < 0) ?? shares[0])[0];
      } else if (this.roll(link, 3) < MOST_TIED && link.length < 4300 && among(this.mesh.direct(a), link) && !this.crossings(link).length && this.roll(link, 3) < this.ties(a, b)) family = 'link';
      if (this.families.size >= 12000) this.families.clear();
      this.families.set(link.key, family);
    }
    return family;
  }

  /** Roads of a junction, turning around it. */
  roads(n: Node): Link[] {
    return this.mesh.ring(n).map((o) => this.mesh.link(n, o)).filter((l) => this.family(l));
  }

  /** The same as `family`, a little at a time: looking for a highway would hold an image back. */
  *discover(link: Link): Generator<void> {
    if (this.families.has(link.key)) return;
    if (!this.isStart(link) && this.isRoad(link)) for (const pair of this.pairs(link)) {
      const way = this.ways.get(pair.key) ?? (yield* this.search(pair));
      if (way.has(link.key)) break;
    }
    this.family(link);
  }

  private onHighway(link: Link): boolean {
    for (const pair of this.pairs(link)) if (this.highway(pair).has(link.key)) return true;
    return false;
  }

  /** Neighbouring towns whose highway may follow a link. */
  private *pairs(link: Link): Iterable<Link> {
    const [i, j] = this.towns.cellOf((link.a.x + link.b.x) / 2, (link.a.z + link.b.z) / 2);
    for (let p = i - 2; p <= i + 2; p++) for (let q = j - 2; q <= j + 2; q++) {
      const town = this.towns.node(p, q);
      for (const pair of this.towns.direct(town)) {
        if (pair.a.key !== town.key) continue;
        const box = this.windowOf(pair);
        if ([link.a, link.b].every((n) => n.i >= box[0] && n.i <= box[1] && n.j >= box[2] && n.j <= box[3])) yield pair;
      }
    }
  }

  private windowOf({ a, b }: Link): [number, number, number, number] {
    const [i, j] = this.mesh.cellOf(a.x, a.z), [p, q] = this.mesh.cellOf(b.x, b.z);
    return [Math.min(i, p) - 2, Math.max(i, p) + 2, Math.min(j, q) - 2, Math.max(j, q) + 2];
  }

  private highway(pair: Link): Set<number> {
    const known = this.ways.get(pair.key);
    if (known) return known;
    for (const search = this.search(pair); ;) {
      const { done, value } = search.next();
      if (done) return value;
    }
  }

  /** Links followed by the highway between two towns: the easiest way, looked for in a window that depends on them alone. One junction at a time. */
  private *search(pair: Link): Generator<void, Set<number>> {
    const found = new Set<number>();
    for (const link of yield* this.easiest(pair)) found.add(link.key);
    if (this.ways.size >= 200) this.ways.clear();
    this.ways.set(pair.key, found);
    return found;
  }

  private *easiest(pair: Link): Generator<void, Link[]> {
    // Not every town is worth one, and the long way round is for the small roads.
    const { towns, mesh } = this, triangle = (c: Node) => among(towns.direct(pair.a), towns.link(pair.a, c)) && among(towns.direct(pair.b), towns.link(pair.b, c))
      && pair.length > Math.max(towns.link(pair.a, c).length, towns.link(pair.b, c).length);
    if (triangle(pair.right) || triangle(pair.left)) return [];
    const [i0, i1, j0, j1] = this.windowOf(pair), start = mesh.node(...mesh.cellOf(pair.a.x, pair.a.z)), goal = mesh.node(...mesh.cellOf(pair.b.x, pair.b.z));
    const guess = (n: Node) => 0.8 * Math.hypot(goal.x - n.x, goal.z - n.z);
    // One state per way of arriving: a highway hates to turn.
    interface Step { n: Node; link: Link | null; before: Step | null; cost: number; total: number }
    const open: Step[] = [{ n: start, link: null, before: null, cost: 0, total: guess(start) }], done = new Set<string>();
    while (open.length) {
      let k = 0;
      for (let m = 1; m < open.length; m++) if (open[m].total < open[k].total) k = m;
      const [here] = open.splice(k, 1), { n, link: came } = here, name = `${n.key},${came?.key}`;
      if (done.has(name)) continue;
      done.add(name);
      if (n.key === goal.key) {
        const way: Link[] = [];
        for (let step: Step = here; step.link; step = step.before!) way.push(step.link);
        return way;
      }
      yield* mesh.settle(n, SIGHT);
      for (const link of mesh.ring(n).map((o) => mesh.link(n, o))) {
        const to = other(link, n);
        yield;
        if (link.key === came?.key || to.i < i0 || to.i > i1 || to.j < j0 || to.j > j1 || done.has(`${to.key},${link.key}`) || !this.isRoad(link)) continue;
        const from = came && other(came, n), bend = from ? Math.abs(turn(Math.atan2(to.x - n.x, to.z - n.z) - Math.atan2(n.x - from.x, n.z - from.z))) : 0;
        const cost = here.cost + this.weight(link) + 900 * bend + (bend > 0.9 ? 6000 * (bend - 0.9) : 0);
        open.push({ n: to, link, before: here, cost, total: cost + guess(to) });
      }
    }
    return [];
  }

  /** How far a road may lean at a junction, to its left and to its right: half of the way to the next road, or almost all of it to an empty side. */
  private lean(link: Link, n: Node): [number, number] {
    const to = other(link, n), yaw = Math.atan2(to.x - n.x, to.z - n.z);
    return [this.mesh.rightOf(to, n), this.mesh.rightOf(n, to)].map((c) => {
      const wide = Math.abs(turn(Math.atan2(c.x - n.x, c.z - n.z) - yaw));
      return Math.min(0.85, (this.family(this.mesh.link(n, c)) ? 0.45 : 0.85) * wide);
    }) as [number, number];
  }

  joint(n: Node): Joint {
    const known = this.joints.get(n.key);
    if (known) return known;
    const roads = this.roads(n).map((link) => {
      const to = other(link, n);
      return { link, yaw: Math.atan2(to.x - n.x, to.z - n.z), lean: this.lean(link, n), width: FAMILIES[this.family(link)!].width, dirt: FAMILIES[this.family(link)!].dirt };
    });
    const exits: Exit[] = roads.map(({ link }) => ({ link, slope: 0, through: null, rank: 1 }));
    let interchange: number | null = null;
    // The start stays straight.
    const fixed = roads.findIndex(({ link }) => this.isStart(link)), free = roads.map((_, k) => k);
    for (let rank = 3; rank > 1 && free.length > 1; rank -= 0.5) {
      let best = Infinity, pair: [number, number, number, number] | null = null;
      for (const p of free) for (const q of free) {
        if (p >= q) continue;
        const e = roads[p], f = roads[q], off = turn(f.yaw - e.yaw - Math.PI);
        const limit = (k: number, at: number) => (k === fixed ? 0 : Math.max(-roads[k].lean[0], Math.min(roads[k].lean[1], at)));
        // Each gives half of the turn, or what the other cannot.
        let u = limit(p, off / 2);
        const v = limit(q, u - off);
        u = limit(p, v + off);
        if (Math.abs(off) > (roads.length > 2 ? STRAIGHTEST : 2) || Math.abs(u - v - off) > 1e-6) continue;
        const score = Math.abs(off) + 0.25 * Math.abs(e.width - f.width) + (e.dirt === f.dirt ? 0 : 0.6) - (Math.min(e.width, f.width) > 10 ? 3 : 0);
        if (score < best) { best = score; pair = [p, q, u, v]; }
      }
      if (!pair) break;
      const [p, q, u, v] = pair;
      Object.assign(exits[p], { slope: Math.tan(u), through: roads[q].link, rank });
      Object.assign(exits[q], { slope: Math.tan(v), through: roads[p].link, rank });
      for (const k of [p, q]) free.splice(free.indexOf(k), 1);
      // The bridge of an interchange lies square to the highway: only where the other roads can come that way.
      const highway = roads[p].yaw + u;
      if (rank === 3 && Math.min(roads[p].width, roads[q].width) > 10 && free.length && free.length < 3) {
        const square = free.map((k) => { const off = turn(roads[k].yaw - highway), side = Math.sign(off); return { k, side, turn: turn(highway + side * Math.PI / 2 - roads[k].yaw) }; });
        if (!free.includes(fixed) && square.every(({ k, turn: t }) => t > -roads[k].lean[0] && t < roads[k].lean[1]) && (square.length < 2 || square[0].side !== square[1].side)) {
          interchange = turn(highway);
          for (const { k, turn: t } of square) exits[k].slope = Math.tan(t);
          if (square.length > 1) square.forEach(({ k }, m) => Object.assign(exits[k], { through: roads[square[1 - m].k].link, rank: 2 }));
          break;
        }
      }
    }
    if (this.joints.size >= 4000) this.joints.clear();
    const joint = { exits, interchange };
    this.joints.set(n.key, joint);
    return joint;
  }

  exit(link: Link, n: Node): Exit { return this.joint(n).exits.find((e) => e.link.key === link.key)!; }

  /** Railways and pipelines are the level lines of this slow field: they never stop, never fork, never cross each other. */
  field(n: Node): number {
    // Nothing crosses the road of the start, nor hides the great shape beside it.
    const start = this.mesh.node(0, 0), beyond = this.mesh.node(0, 1);
    if (n.key === beyond.key || (Math.abs(n.i) < 4 && Math.abs(n.j) < 5 && n.key === this.mesh.link(start, beyond)[this.mirror ? 'left' : 'right'].key)) return this.field(start);
    let value = this.fields.get(n.key);
    if (value === undefined) {
      const { x, z } = n, s = this.seed * 1000 + 3050;
      value = (x * this.sin + z * this.cos + 1.8 * LINE.bend * fbm(x / LINE.size, z / LINE.size, 2, s) + 1.8 * LINE.ripple * fbm(x / LINE.wave, z / LINE.wave, 2, s + 5)) / LINE.spacing;
      if (this.fields.size >= 6000) this.fields.clear();
      this.fields.set(n.key, value);
    }
    return value;
  }

  /** What runs along a level line. */
  lineKind(level: number): 'rail' | 'pipe' { return random(level, 7, this.seed * 1000 + 3060) < 0.6 ? 'rail' : 'pipe'; }

  /** Lines between two junctions, from the first one to the second. */
  crossings(link: Link): Crossing[] {
    const { a, b, length } = link, from = this.field(a), to = this.field(b), low = Math.floor(Math.min(from, to)), count = Math.floor(Math.max(from, to)) - low;
    return Array.from({ length: count }, (_, k) => {
      const level = from < to ? low + 1 + k : low + count - k;
      const share = count === 1 ? Math.max(0.4, Math.min(0.6, (level - from) / (to - from))) : 0.5 + (k - (count - 1) / 2) * Math.min(0.3, 0.5 / count), s = share * length;
      return { link, level, s, x: a.x + link.ux * s, z: a.z + link.uz * s };
    });
  }

  /** The next place where a line leaves the triangle it enters here, forwards or back. The high side is on its left. */
  step({ link, level }: Crossing, way: 1 | -1): { next: Crossing; triangle: Triangle } {
    const [low, high] = this.field(link.a) < level ? [link.a, link.b] : [link.b, link.a];
    const corner = way > 0 ? this.mesh.rightOf(low, high) : this.mesh.rightOf(high, low);
    const out = this.field(corner) < level ? this.mesh.link(corner, high) : this.mesh.link(low, corner);
    return { next: this.crossings(out).find((c) => c.level === level)!, triangle: triangleOf(low, high, corner) };
  }

  /** Which way a line goes where it crosses a link, at right angles. */
  square({ link, level }: Crossing): [number, number] {
    const up = this.field(link.a) < level ? 1 : -1;
    return [link.uz * up, -link.ux * up];
  }

  link(key: number): Link {
    const from = Math.floor(key / 64), code = key - from * 64, i = Math.floor(from / (2 * HALF)) - HALF, j = from % (2 * HALF) - HALF, di = Math.floor(code / 7);
    return this.mesh.link(this.mesh.node(i, j), this.mesh.node(i + di, j + (code - di * 7) - REACH));
  }

  /** Whether a line goes through a triangle. */
  crossed({ corners }: Triangle): boolean {
    const levels = corners.map((n) => Math.floor(this.field(n)));
    return levels.some((l) => l !== levels[0]);
  }

  /** Where one may leave the roads around a triangle to enter it: in front of its middle, far from the junctions. Never a highway. */
  gates(t: Triangle): Gate[] {
    const [a, b, c] = t.corners;
    return [this.mesh.link(a, b), this.mesh.link(b, c), this.mesh.link(a, c)].filter((l) => {
      const family = this.family(l);
      return family && family !== 'highway' && !this.isStart(l);
    }).map((link) => {
      const s = (t.x - link.a.x) * link.ux + (t.z - link.a.z) * link.uz;
      return { link, s, foot: { x: link.a.x + link.ux * s, z: link.a.z + link.uz * s } };
    }).filter(({ link, s }) => s > 420 && s < link.length - 420);
  }

  /** The one its way in looks at. */
  gate(t: Triangle, roll: number): Gate | null {
    const all = this.gates(t);
    return all[Math.floor(roll * all.length)] ?? null;
  }
}
