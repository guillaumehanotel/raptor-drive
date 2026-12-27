import { Atlas, CLIMATES, type District, distanceSquared, flat, type Kind, type Lane, minor, offset, type Point, POLES, type Rail, type RoadAt, type Segment, type Site, SPACING, square, type Stretch } from './atlas';
import type { Landform } from './biomes';
import { COMPOSITIONS, glance, lieCost, lieOf, type Lie, revealCost, revealed } from './composition';
import { type Role, STORIES, wishes } from './experience';
import type { Feature } from './features';
import { type Visit, visitOf } from './formations';
import { type Crossing, FAMILIES, type Family, type Gate, type Link, type Network, type Node, other, type Triangle, triangleOf, turn } from './network';
import { lerp, random, smoothstep } from './noise';
import { Curve, findWay, gradeWay, type Hold, lostStretches, type Room, settle, type Taste } from './routes';
import { variantOf } from './place-variants';
import type { Opening } from './start-scenarios';
import { piped, type Shares, THEMES } from './themes';

const GRADE = 0.078;
const PYRAMIDS = 0.09; // share of the main places of the Sahara
const TURN = 150; // m between two places where a road may turn
const KNOT = 64; // m between two heights of a road
const PIECE = 16; // m, length of a segment
/** Climb from a junction to any other, over the straight line: every road finds room for a gentle slope. */
const EVEN = 0.036;
const HOME = 512; // m between the first junction and the truck
const DECK = 180; // m each side of a structure where the road is level
/** m between the middle of a road and what stands beside it: a line, a great shape, a loop. */
const CLEAR = { line: 115, shape: 90 };
const LEAD = 112; // m of line straight across a road
const LINE = { rail: { grade: 0.026, width: 2.6, piece: 64 }, pipe: { grade: 0.13, width: 3.4, piece: 58 }, knot: 128, hold: 160, step: 18 };
const FAR = { from: 8500, to: 15500 }; // m, where the next destination is drawn
const NEAR = 2; // districts on each side of the junction the truck is around: all that is less than 4600 m from it, each way
const SPOTS = 28; // looked at for each main place
/** How steep the way to a place may be, over its whole length: what stands on a summit has to be climbed to. */
const climbTo = (big: Kind) => ((COMPOSITIONS[big]?.height ?? 0) > 0.5 ? 0.08 : 0.058);
const TRAIL = { grade: 0.115, steep: 0.135, width: 3.6, row: 62, knot: 26, piece: 13 }; // tracks across the land, m
const BURIED = 13; // m of ground above the rails from which they run in a tunnel

type Spot = { x: number; z: number };
interface Mark { s: number; kind: Kind }
/** A road between two junctions: `s` m along the straight line, `across` to its right. */
interface Path {
  link: Link; family: Family; width: number; dirt: boolean; wear: number; length: number; yaw: number;
  way: Curve; grade: Curve; marks: Mark[]; narrow: [number, number];
  lost: ((s: number) => number) | null;
}
interface Group { segments: Segment[]; sites: Site[] }
interface Loop { triangle: Triangle; link: Link; s: number; size: number; outer: number; turn: number }
/** What the land between three junctions is used for, where it is entered, and the circle no road may touch. */
interface Use { role: Role; gates: { link: Link; s: number }[]; round: { x: number; z: number; radius: number } | null; goal?: Spot; visit?: Visit }
/** What a junction gives to the roads around it: `d` m from it. */
interface Plan { stop: { link: Link; d: number } | null; place: { link: Link; d: number } | null }
/** A line from a triangle to the next. */
interface Hop { from: Crossing; next: Crossing; triangle: Triangle; points: Spot[] }
/** A line from a road to the next one: `at` m from the first. */
interface Span { from: Crossing; to: Crossing; points: Spot[]; at: number[]; length: number; kind: 'rail' | 'pipe'; y: (at: number) => number }
interface Around { links: Link[]; triangles: Triangle[]; nodes: Node[]; spans: Span[] }

function kept<K, T>(map: Map<K, T>, key: K, most: number, make: () => T): T {
  let known = map.get(key);
  if (known === undefined) {
    known = make();
    if (map.size >= most) map.delete(map.keys().next().value!);
    map.set(key, known);
  }
  return known;
}

const between = (roll: number, [low, high]: readonly [number, number]) => low + (high - low) * roll;

/** The roads from generation 3 on: see network.ts for who is linked to whom. Here they get a way, a slope and places along them. */
export class NetworkAtlas extends Atlas {
  private readonly heights = new Map<number, number>();
  private readonly levels = new Map<number, number>();
  private readonly plans = new Map<number, Plan>();
  private readonly paths = new Map<number, Path>();
  private readonly roads = new Map<number, Group>();
  private readonly loops = new Map<string, Loop | null>();
  private readonly uses = new Map<string, Use | null>();
  private readonly lands = new Map<string, { wishes: [Role, Role]; roll: number; gates: Gate[]; summit: Spot | null }>();
  private readonly drives = new Map<string, Group>();
  private readonly hops = new Map<number, Hop>();
  private readonly spans = new Map<number, Span>();
  private readonly tracks = new Map<number, Group>();
  private readonly compounds = new Map<number, Group>();
  private readonly dressed = new Map<number, Group>();
  private readonly surroundings = new Map<string, Around>();
  private readonly districts = new Map<string, District>();

  constructor(seed: number, ground: (x: number, z: number) => number, private readonly bare: (x: number, z: number) => number, readonly network: Network, private readonly feature: (t: Triangle) => Feature | null,
    formAt: (x: number, z: number) => Landform, sharesAt: (x: number, z: number) => Shares, private readonly desertAt: (x: number, z: number) => number,
    /** From generation 4 on. */
    private readonly opening: Opening | null = null, scenic = false) { super(seed, ground, formAt, sharesAt, scenic); }

  /** Pyramids are only in the Sahara. Drawn apart: nothing else moves. */
  protected override local(place: Kind | null, i: number, j: number): Kind | null {
    if (this.opening?.kind && !i && !j) return this.opening.kind;
    if (!place || random(i, j, this.seed * 1000 + 3990) > PYRAMIDS) return place;
    const { x, z } = this.network.mesh.node(i, j);
    return CLIMATES[this.desertAt(x, z)] === 'Sahara' ? 'pyramid' : place;
  }

  private rollOf(n: Node, k: number): number { return random(n.i, n.j, this.seed * 1000 + 3300 + k); }
  private rollIn(t: Triangle, k: number): number { return random(Math.round(t.x), Math.round(t.z), this.seed * 1000 + 3600 + k); }
  private isOrigin(n: Node): boolean { return !n.i && !n.j; }

  protected readonly margin = 512; // no site reaches further
  readonly strays = 0;

  // ---- Heights of the junctions

  /** The ground around a junction, without the depths and summits no road should reach. */
  private near(n: Node): number {
    return kept(this.heights, n.key, 4000, () => {
      if (this.isOrigin(n)) return this.ground(0, 0);
      // No great shape comes near a junction. Not asking for them saves placing those of far away districts.
      const ground = this.opening ? this.bare : this.ground;
      let sum = 0;
      for (const [dx, dz] of [[0, 0], [60, 0], [-60, 0], [0, 60], [0, -60]]) sum += ground(n.x + dx, n.z + dz) / 5;
      return Math.max(-16, Math.min(112, sum));
    });
  }

  /** Height of a junction. Never too far above its neighbours for the roads between them. */
  private level(n: Node): number {
    return kept(this.levels, n.key, 4000, () => {
      const { mesh } = this.network, start = mesh.node(0, 0), high = this.near(start), away = EVEN * Math.hypot(n.x - start.x, n.z - start.z);
      let level = this.near(n);
      for (let i = n.i - 2; i <= n.i + 2; i++) for (let j = n.j - 2; j <= n.j + 2; j++) {
        const o = mesh.node(i, j);
        level = Math.min(level, this.near(o) + EVEN * Math.hypot(o.x - n.x, o.z - n.z));
      }
      return Math.max(high - away, Math.min(high + away, level));
    });
  }

  // ---- What stands where, before any road is drawn

  /** A drive that leaves a road, goes round a hidden place and comes back. */
  private loop(t: Triangle): Loop | null {
    return kept(this.loops, t.key, 800, () => {
      const outer = Math.min(640, t.radius - 150), { network } = this;
      if (outer < 330 || (this.opening ? this.role(t) !== 'secret' : this.rollIn(t, 0) > 0.4) || network.crossed(t) || this.feature(t)) return null;
      const [a, b, c] = t.corners;
      const gates = [network.mesh.link(a, b), network.mesh.link(b, c), network.mesh.link(a, c)].filter((l) => {
        const family = network.family(l), s = (t.x - l.a.x) * l.ux + (t.z - l.a.z) * l.uz;
        return family && family !== 'highway' && !network.isStart(l) && s > 420 && s < l.length - 420;
      });
      if (!gates.length) return null;
      const link = gates[Math.floor(this.rollIn(t, 1) * gates.length)];
      return { triangle: t, link, s: (t.x - link.a.x) * link.ux + (t.z - link.a.z) * link.uz, size: outer / 1.24, outer, turn: this.rollIn(t, 2) * Math.PI * 2 };
    });
  }

  /** From generation 4 on: what a triangle without a great shape is good for. */
  private land(t: Triangle) {
    return kept(this.lands, t.key, 1200, () => {
      const { network } = this, gates = network.crossed(t) || this.feature(t) ? [] : network.gates(t), roll = (n: number) => this.rollIn(t, 60 + n);
      if (!gates.length) return { wishes: wishes({ radius: t.radius, gates: 0, rise: 0, relief: 0 }, roll), roll: roll(20), gates, summit: null };
      // Leave the road where the ground is the easiest, and only where a track can follow it.
      const eased = gates.map((gate) => ({ gate, strain: this.strain(gate.foot, t) })).filter(({ strain }) => strain < 7).sort((p, q) => p.strain - q.strain).map(({ gate }) => gate);
      const reach = Math.min(400, t.radius * 0.5), { foot } = gates[0], from = this.ground(...flat(foot)), COUNT = 44, tops: { x: number; z: number; h: number }[] = [];
      let low = Infinity, high = -Infinity, sum = 0;
      for (let k = 0; k < COUNT; k++) {
        const r = reach * Math.sqrt((k + 0.5) / COUNT), angle = k * 2.39996, x = t.x + r * Math.cos(angle), z = t.z + r * Math.sin(angle), h = this.ground(x, z);
        [low, high, sum] = [Math.min(low, h), Math.max(high, h), sum + h];
        if (h - from < 0.082 * Math.hypot(x - foot.x, z - foot.z)) tops.push({ x, z, h });
      }
      const summit = tops.sort((p, q) => q.h - p.h).slice(0, 3).find((p) => p.h - sum / COUNT > 9 && this.strain(foot, p) < 4.5) ?? null;
      return { wishes: wishes({ radius: t.radius, gates: eased.length, rise: summit ? summit.h - sum / COUNT : 0, relief: high - low }, roll), roll: roll(20), gates: eased, summit };
    });
  }

  /** m between the ground and a track that goes straight from a road to a spot, on average. */
  private strain(from: Spot, to: Spot): number {
    const COUNT = 15, climb = TRAIL.grade * 0.9 * Math.hypot(to.x - from.x, to.z - from.z) / COUNT;
    let y = this.ground(from.x, from.z), sum = 0;
    for (let k = 1; k <= COUNT; k++) {
      const h = this.ground(lerp(from.x, to.x, k / COUNT), lerp(from.z, to.z, k / COUNT));
      y = Math.max(y - climb, Math.min(y + climb, h));
      sum += Math.abs(h - y);
    }
    return sum / COUNT;
  }

  /** Its first wish, unless a neighbour has the same one and better dice. */
  role(t: Triangle): Role {
    if (this.feature(t)) return 'landmark';
    const { mesh } = this.network, own = this.land(t), [a, b, c] = t.corners;
    if (own.wishes[0] === 'empty') return 'empty';
    for (const l of [mesh.link(a, b), mesh.link(b, c), mesh.link(a, c)]) for (const o of this.triangles(l)) {
      if (o.key === t.key) continue;
      const near = this.land(o);
      if (near.wishes[0] === own.wishes[0] && near.roll > own.roll) return own.wishes[1];
    }
    return own.wishes[0];
  }

  /** What leaves the roads to go through a triangle. */
  private use(t: Triangle): Use | null {
    return kept(this.uses, t.key, 1200, (): Use | null => {
      const loop = this.loop(t);
      if (loop) return { role: 'secret', gates: [loop], round: { x: t.x, z: t.z, radius: loop.outer } };
      if (!this.opening) return null;
      const role = this.role(t);
      if (role === 'landmark') {
        const gates = this.network.crossed(t) ? [] : this.network.gates(t);
        const f = this.feature(t)!, visit = f.x === t.x && f.z === t.z ? visitOf(f) : null, gate = gates[this.aim(t, gates)];
        return visit && gate ? { role, gates: [gate], round: null, visit } : null;
      }
      const { gates, summit } = this.land(t), gate = gates[0];
      if (!gate || role === 'wilderness' || role === 'empty' || role === 'secret') return null;
      const round = (goal: Spot, around: number) => ({ x: t.x, z: t.z, radius: Math.min(t.radius - 150, Math.hypot(goal.x - t.x, goal.z - t.z) + around) });
      if (role === 'vista') {
        return summit && { role, gates: [this.network.gates(t)[0]], goal: summit, round: round(summit, 60) };
      }
      if (role === 'shortcut') return { role, gates: gates.slice(0, 2), goal: t, round: round(t, 70) };
      return { role, gates: [gate], goal: t, round: round(t, role === 'story' ? 70 : 150) };
    });
  }

  protected override get told(): boolean { return this.opening !== null; }

  /** The road the way in of a great shape looks at: the same dice as in `shapeIn`. */
  private aim(t: Triangle, gates: Gate[]): number { return Math.floor(random(Math.round(t.x), Math.round(t.z), this.seed * 1000 + 609) * gates.length); }

  private triangles(link: Link): [Triangle, Triangle] {
    return [triangleOf(link.a, link.b, link.right), triangleOf(link.a, link.b, link.left)];
  }

  /** Crossings and gates along a road, known before its way. */
  private fixed(link: Link): { s: number; line: boolean }[] {
    return [...this.network.crossings(link).map(({ s }) => ({ s, line: true })),
      ...this.triangles(link).flatMap((t) => this.use(t)?.gates ?? []).filter((g) => g.link.key === link.key).map(({ s }) => ({ s, line: false }))].sort((p, q) => p.s - q.s);
  }

  /** Metres from a junction along a road where nothing else is. */
  private free(link: Link, n: Node): number {
    const fixed = this.fixed(link), start = this.network.isStart(link), first = n.key === link.a.key;
    if (start) return first ? 1500 : 900;
    return Math.min(link.length / 2 - 40, ...fixed.map(({ s, line }) => (first ? s : link.length - s) - (line ? 190 : 110)));
  }

  /** On which roads a junction has its stop and its main place. */
  private plan(n: Node): Plan {
    return kept(this.plans, n.key, 2000, () => {
      const { network } = this, { stop: wanted, place: big } = this.programme(n.i, n.j);
      if (this.isOrigin(n)) {
        const link = network.mesh.link(n, network.mesh.node(0, 1)), { opening } = this;
        if (opening) return { stop: wanted && { link, d: HOME + opening.stop }, place: big && { link, d: HOME + opening.place } };
        return { stop: wanted && { link, d: 940 }, place: big && { link, d: 1200 + this.rollOf(n, 19) * 240 } };
      }
      const roads = network.roads(n).map((link, k) => ({ link, free: this.free(link, n), dirt: FAMILIES[network.family(link)!].dirt, roll: this.rollOf(n, 60 + k) }));
      let stop: Plan['stop'] = null, place: Plan['place'] = null;
      const pick = (least: number, cost: (r: (typeof roads)[number]) => number) => roads.filter((r) => r.free >= least).sort((p, q) => cost(p) - cost(q))[0];
      if (wanted) {
        const road = pick(460, (r) => r.roll + (r.dirt ? 1 : 0));
        if (road) stop = { link: road.link, d: between(this.rollOf(n, 15), [400, Math.min(800, road.free - 20)]) };
      }
      if (big) {
        const from = (link: Link) => (link === stop?.link ? stop.d + 260 : 430);
        const road = pick(450, (r) => r.roll + (r.link === stop?.link ? 0.8 : 0) + (r.free < from(r.link) + 20 ? 9 : 0));
        if (road && road.free >= from(road.link)) place = { link: road.link, d: between(this.rollOf(n, 19), [from(road.link), Math.min(1250, Math.max(from(road.link), road.free))]) };
      }
      return { stop, place };
    });
  }

  // ---- Ways

  /** How far from the straight line a road may go: inside its diamond, clear of what is already there. */
  private room(link: Link, rows: number): Room {
    const gap = link.length / rows, low = new Float64Array(rows + 1), high = new Float64Array(rows + 1), crossings = this.network.crossings(link);
    this.triangles(link).forEach((t, n) => {
      const side = n ? -1 : 1, limit = n ? low : high, foot = (t.x - link.a.x) * link.ux + (t.z - link.a.z) * link.uz;
      for (let k = 0; k <= rows; k++) limit[k] = 0.85 * t.radius * Math.max(0, Math.min(k * gap / foot, (rows - k) * gap / (link.length - foot)));
      const clear = (p: Spot, by: number) => {
        const u = p.x - link.a.x, v = p.z - link.a.z, s = u * link.ux + v * link.uz, across = side * (u * link.uz - v * link.ux);
        for (let k = Math.max(0, Math.ceil((s - by) / gap - 0.6)); k <= Math.min(rows, (s + by) / gap + 0.6); k++) limit[k] = Math.min(limit[k], Math.max(0, across - by));
      };
      for (const hop of this.through(t)) for (const p of hop.points) {
        if (crossings.every((c) => Math.hypot(p.x - c.x, p.z - c.z) > LEAD + 30)) clear(p, CLEAR.line);
      }
      const own = this.feature(t) ?? this.use(t)?.round, first = this.network.isStart(link) ? null : this.opening?.shape;
      for (const round of [own, first]) if (round) for (let k = 0; k < 48; k++) clear({ x: round.x + round.radius * Math.cos(k * Math.PI / 24), z: round.z + round.radius * Math.sin(k * Math.PI / 24) }, CLEAR.shape);
      if (side < 0) for (let k = 0; k <= rows; k++) low[k] = -low[k];
    });
    return { low, high };
  }

  private path(link: Link): Path {
    return kept(this.paths, link.key, 700, () => {
      const { network } = this, { a, b, length, ux, uz } = link, family = network.family(link)!, kind = FAMILIES[family], start = network.isStart(link);
      const roll = (n: number) => network.roll(link, 20 + n);
      const rows = Math.max(6, Math.round(length / TURN)), knots = Math.max(12, Math.round(length / KNOT)), gap = length / rows, rise = length / knots;
      const ground = (s: number, across: number) => this.ground(a.x + ux * s + uz * across, a.z + uz * s - ux * across);
      const room = this.room(link, rows), taste: Taste = { bend: kind.bend, grade: GRADE }, heights = new Map<number, number>();
      if (this.scenic && !start && !kind.dirt && length > 1850) {
        // room() has already placed both of these. Keep its limits and every crossing, grade and bend constraint.
        let best = 0;
        for (const t of this.triangles(link)) {
          const f = this.feature(t);
          if (!f || f.height < 38) continue;
          const dx = f.x - a.x, dz = f.z - a.z, along = dx * ux + dz * uz, side = dx * uz - dz * ux;
          const across = side - Math.sign(side) * f.radius * 0.55;
          const worth = f.height / (400 + Math.abs(across));
          if (along < 520 || along > length - 520 || Math.abs(across) > 1020 || worth <= best) continue;
          taste.vista = { along, across };
          best = worth;
        }
      }
      const [first, last] = [network.exit(link, a), network.exit(link, b)], bridges = [network.joint(a).interchange, network.joint(b).interchange].map((yaw) => yaw !== null);
      const ends: Hold[] = [];
      const hold = (k: number, value: number) => ends.push({ from: k, to: k, value });
      for (let k = 0; k <= (bridges[0] ? 3 : 1); k++) hold(k, first.slope * k * gap);
      for (let k = 0; k <= (bridges[1] ? 3 : 1); k++) hold(rows - k, -last.slope * k * gap);
      if (start) ends.push({ from: 1, to: Math.ceil((512 + 190) / gap) + 1, value: 0 });
      const lines = network.crossings(link);
      for (const { s } of lines) ends.push({ from: Math.max(2, Math.floor((s - LEAD) / gap)), to: Math.min(rows - 2, Math.ceil((s + LEAD) / gap)), value: 0 });
      const search = (holds: Hold[]) => {
        const way = findWay(ground, length, rows, 0, 0, holds, taste, heights, room);
        settle(way, ground, holds, taste, 40, room);
        return way;
      };
      const flatEnd = (wide: boolean) => Math.max(1, Math.min(wide ? 4 : 2, Math.floor(knots * 0.12)));
      // Level stretches: `half` m each side, `least` where the road has a lot to climb.
      const slabs: { s: number; half: number; least: number; value?: number }[] = [];
      const flats: Hold[] = [{ from: 0, to: flatEnd(bridges[0]), value: this.level(a) }, { from: knots - flatEnd(bridges[1]), to: knots, value: this.level(b) }];
      const opening = start ? this.opening : null, level = opening?.level ?? 150;
      if (start) slabs.push({ s: HOME, half: level, least: level, value: this.ground(0, 0) });
      const own = [a, b].map((n, end) => {
        const { stop, place } = this.plan(n), at = (d: number) => (end ? length - d : d);
        return { stop: stop?.link.key === link.key ? at(stop.d) : null, place: place?.link.key === link.key ? at(place.d) : null };
      });
      for (const { stop } of own) if (stop !== null) slabs.push({ s: stop, half: 100, least: 62 });
      if (opening?.through) slabs.push({ s: HOME + opening.place, half: 110, least: 110 });
      for (const { s } of lines) slabs.push({ s, half: DECK, least: 80 });
      // Two stretches held level may touch on a short road: they become one. And they leave enough road to climb.
      const levels = (): Hold[] => {
        let holds: Hold[] = [];
        for (const share of [1, 0.8, 0.62, 0.48, 0.36]) {
          holds = [];
          for (const h of [...flats, ...slabs.map(({ s, half, least, value }) => ({ from: Math.max(1, Math.floor((s - Math.max(least, half * share)) / rise)), to: Math.min(knots - 1, Math.ceil((s + Math.max(least, half * share)) / rise)), value }))].sort((p, q) => p.from - q.from)) {
            const before = holds.at(-1);
            if (before && h.from <= before.to + 1) { before.to = Math.max(before.to, h.to); before.value ??= h.value; }
            else holds.push({ ...h });
          }
          let steps = 0, from = holds[0].value!, gentle = true;
          for (let k = 1; k < holds.length; k++) {
            steps += holds[k].from - holds[k - 1].to;
            const { value } = holds[k];
            if (value === undefined) continue;
            if (Math.abs(value - from) > steps * rise * GRADE) gentle = false;
            [steps, from] = [0, value];
          }
          if (gentle) break;
        }
        return holds;
      };
      const grades = (way: Curve) => gradeWay(Array.from({ length: knots + 1 }, (_, k) => ground(k * rise, way.at(k * rise))), rise, GRADE, levels());

      let way = search(ends), grade: Curve | null = null, kindOf: Kind | null = null, middle = 0;
      // A structure of its own, where the relief asks for a tunnel or a bridge.
      const busy = [...own.flatMap(({ stop, place }) => [stop, place]).filter((s) => s !== null), ...this.fixed(link).map(({ s }) => s)];
      if (opening?.arch) busy.push(HOME + opening.arch.z);
      if (opening?.shape) busy.push(HOME + opening.shape.z - 200, HOME + opening.shape.z, HOME + opening.shape.z + 200);
      if (!lines.length && length > 1750 && (start || roll(0) < 0.66) && family !== 'link') {
        grade = grades(way);
        let best = -Infinity;
        for (let k = 4; k <= rows - 4; k++) {
          const s = k * gap;
          if (s < 520 || s > length - 520 || busy.some((o) => Math.abs(o - s) < 270)) continue;
          let cut = 0;
          for (const o of [-55, 0, 55]) cut += (ground(s + o, way.at(s + o)) - grade.at(s + o)) / 3;
          const tunnel = cut - 11, bridge = -cut - 6, wins = Math.max(tunnel, bridge), score = (wins > 0 ? 50 + wins : -Math.abs(cut)) + roll(30 + k) * 7;
          if (score <= best) continue;
          best = score;
          middle = s;
          kindOf = wins <= 0 ? this.programme(a.i, a.j).crossing : tunnel > bridge ? 'tunnel' : 'bridge';
        }
        if (kindOf) {
          const row = Math.round(middle / gap);
          way = search([...ends, { from: row - 2, to: row + 2, value: Math.max(room.low[row], Math.min(room.high[row], way.at(middle))) }]);
          slabs.push({ s: middle, half: DECK, least: 100 });
          grade = null;
        }
      }
      const marks: Mark[] = [...lines.map(({ s, level: l }) => ({ s, kind: network.lineKind(l) as Kind })), ...(kindOf ? [{ s: middle, kind: kindOf }] : [])];
      const stretches: [number, number][] = [];
      if (family === 'abandoned') for (let n = 0; n < 5; n++) {
        const s = 260 + roll(720 + n) * (length - 520), half = 16 + roll(730 + n) * 42;
        if ([...busy, ...marks.map((m) => m.s)].every((o) => Math.abs(o - s) > 190 + half)) stretches.push([s, half]);
      }
      for (const [middle, half] of opening?.buried ?? []) stretches.push([HOME + middle, half]);
      const width = kind.width, narrow = [first, last].map(({ through }) => (through ? Math.min(width, FAMILIES[network.family(through)!].width) : width)) as [number, number];
      return {
        link, family, width, dirt: kind.dirt, wear: opening?.buried.length ? 1.1 : between(roll(1), kind.wear), length, yaw: Math.atan2(ux, uz), way, grade: grade ?? grades(way), marks, narrow,
        lost: stretches.length ? lostStretches(stretches) : null,
      };
    });
  }

  private on(p: Path, s: number): Point {
    const { a, ux, uz } = p.link, across = p.way.at(s);
    return { x: a.x + ux * s + uz * across, y: p.grade.at(s), z: a.z + uz * s - ux * across };
  }
  private heading(p: Path, s: number): number { return p.yaw + Math.atan(p.way.slope(s)); }
  private beside(p: Path, s: number, distance: number): Point { return offset(this.on(p, s), this.heading(p, s), distance, 0); }
  private along(p: Path, at: Spot): number { return (at.x - p.link.a.x) * p.link.ux + (at.z - p.link.a.z) * p.link.uz; }

  /** Half-width of a road: narrower on a deck, in a tunnel and where it becomes a smaller road. */
  private widthAt(p: Path, s: number): number {
    let { width } = p;
    for (const m of p.marks) if (m.kind === 'bridge' || m.kind === 'broken' || m.kind === 'tunnel') width = Math.min(width, lerp(5.2, p.width, smoothstep(90, 248, Math.abs(s - m.s))));
    return Math.min(width, lerp(p.narrow[0], p.width, smoothstep(20, 180, s)), lerp(p.narrow[1], p.width, smoothstep(20, 180, p.length - s)));
  }

  // ---- Building blocks: each road, line and place is built once and whole, from its own name

  private group(roll: (n: number) => number) {
    const segments: Segment[] = [], sites: Site[] = [];
    return {
      segments, sites,
      site: (kind: Kind, p: Point, radius: number, yaw = 0): Site => {
        const site = { kind, x: p.x, y: p.y, z: p.z, radius, yaw, seed: Math.floor(roll(sites.length) * 1e7) };
        sites.push(site);
        return site;
      },
      road: (way: string, a: Point, b: Point, width: number, dirt = false, wear = 0.5, more: Partial<Segment> = {}) => {
        const dx = b.x - a.x, dz = b.z - a.z;
        segments.push({ x: a.x, y: a.y, z: a.z, way, dx, dz, dy: b.y - a.y, inverse: 1 / (dx * dx + dz * dz), width, dirt, wear, ...more });
      },
    };
  }

  /** A cubic driveway leaves the road obliquely and turns into the local entrance. */
  private driveway(a: Point, b: Spot, c: Spot, end: Point): Point[] {
    const steps = Math.max(5, Math.ceil(Math.hypot(end.x - a.x, end.z - a.z) / 13));
    return Array.from({ length: steps + 1 }, (_, k) => {
      const t = k / steps, u = 1 - t;
      return {
        x: u ** 3 * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t ** 3 * end.x, z: u ** 3 * a.z + 3 * u * u * t * b.z + 3 * u * t * t * c.z + t ** 3 * end.z,
        y: lerp(a.y, end.y, smoothstep(0.18, 0.78, t)),
      };
    });
  }

  /** A road, its structure and the stops beside it. */
  private road(link: Link): Group {
    return kept(this.roads, link.key, 700, () => {
      const { network } = this, p = this.path(link), { length } = p, name = `road ${link.key}`, built = this.group((n) => network.roll(link, 100 + n));
      const count = Math.round(length / PIECE), step = length / count;
      const profile = (x: number, z: number) => p.grade.at(this.along(p, { x, z })), lost = p.lost && ((x: number, z: number) => p.lost!(this.along(p, { x, z })));
      const shape = network.isStart(link) ? this.opening?.shape : null;
      const tight = shape && ((_: number, z: number) => smoothstep(shape.radius * 0.75, shape.radius * 0.5, Math.abs(z - shape.z)));
      const ranks = [network.exit(link, link.a).rank, network.exit(link, link.b).rank];
      let before = this.on(p, 0);
      for (let k = 1; k <= count; k++) {
        const s = k * step, next = this.on(p, s), rank = s < 50 ? ranks[0] : length - s < 35 ? ranks[1] : 2;
        const width = this.widthAt(p, s - step), taper = this.widthAt(p, s) - width;
        built.road(name, before, next, width, p.dirt, p.wear, { profile, lost, rank, taper, ...(tight ? { tight } : {}) });
        before = next;
      }
      for (const { s, kind } of p.marks) built.site(kind, this.on(p, s), 112, this.heading(p, s) + (kind === 'aqueduct' ? (network.roll(link, 44) - 0.5) * 0.82 : 0));
      for (const n of [link.a, link.b]) this.stop(n, p, built);
      return { segments: built.segments, sites: built.sites };
    });
  }

  /** A stop on the way, where the road is level. */
  private stop(n: Node, p: Path, built: ReturnType<NetworkAtlas['group']>): void {
    const plan = this.plan(n).stop, { stop: kind } = this.programme(n.i, n.j);
    if (!plan || !kind || plan.link.key !== p.link.key) return;
    const s = n.key === p.link.a.key ? plan.d : p.length - plan.d, roll = (k: number) => this.rollOf(n, k), bank = roll(27) < 0.5 ? -1 : 1, { width } = p;
    // The apron reaches 20 m toward the road: its edge stays 4 to 15 m from the shoulder, like a real stop.
    const setback = width + 27 + roll(28) ** 2 * 10, yaw = (bank < 0 ? Math.PI : 0) + this.heading(p, s) + (roll(29) - 0.5) * 0.3, at = { ...this.beside(p, s, bank * setback), y: p.grade.at(s) };
    built.site(kind, at, 29, yaw);
    // The parking apron is on the local -X side. Connect its ends, clear of the totem.
    for (const dir of [-1, 1]) {
      const throat = offset(at, yaw, -15, bank * dir * 17), reach = 28 + setback * (0.32 + roll(31 + dir) * 0.46), t = this.along(p, throat);
      const points = this.driveway(this.on(p, t + dir * reach), this.beside(p, t + dir * reach * 0.5, bank * setback * 0.22), offset(at, yaw, -15, bank * dir * 29), throat);
      for (let k = 1; k < points.length; k++) built.road(`${n.key} access ${dir}`, points[k - 1], points[k], 3.2, true);
    }
    const small = (what: Kind, d: number, distance: number, radius: number, turned: number) => built.site(what, this.beside(p, d, distance), radius, turned + this.heading(p, d));
    small('sign', s - 36 - roll(34) * 42, -bank * (width + 2.6 + roll(33) * 2), 3, bank * 0.15);
    small('wreck', s + roll(36) * 97 - 42, -bank * (width + 6 + roll(35) * 24), 8, roll(37) * Math.PI * 2);
  }

  /** The drive to a loop, the loop, and what it hides. */
  private drive(t: Triangle): Group {
    return kept(this.drives, t.key, 260, () => {
      const loop = this.loop(t), roll = (n: number) => this.rollIn(t, 20 + n), built = this.group((n) => roll(200 + n));
      if (!loop) { this.explore(t, built, roll); return built; }
      const p = this.path(loop.link), gate = this.on(p, loop.s), toward = Math.atan2(gate.x - t.x, gate.z - t.z), rally = roll(5) < 0.45;
      const point = (angle: number): Spot => {
        const r = loop.size * (1 + 0.15 * Math.sin(3 * angle + loop.turn) + 0.09 * Math.sin(4 * angle - loop.turn * 2));
        return { x: t.x + r * Math.sin(toward + angle), z: t.z + r * Math.cos(toward + angle) };
      };
      // The loop follows the ground like the other roads, and comes back to its own level.
      const sides = 200, knots = 50, around = Array.from({ length: sides + 1 }, (_, k) => point(k / sides * Math.PI * 2)), travelled = [0];
      for (let k = 1; k <= sides; k++) travelled.push(travelled[k - 1] + Math.hypot(around[k].x - around[k - 1].x, around[k].z - around[k - 1].z));
      const gap = travelled[sides] / knots, ground = Array.from({ length: knots + 1 }, (_, n) => this.ground(...flat(around[travelled.findIndex((d) => d >= n * gap - 1e-6)])));
      const entrance = point(0), long = Math.hypot(entrance.z - gate.z, entrance.x - gate.x), limit = long * 0.05;
      const base = Math.max(gate.y - limit, Math.min(gate.y + limit, (ground[0] + ground[1] + ground[knots - 1]) / 3));
      const heights = gradeWay(ground, gap, GRADE, [{ from: 0, to: 2, value: base }, { from: knots - 2, to: knots, value: base }]);
      const bow = Math.min(40, long * 0.1) * (roll(6) < 0.5 ? -1 : 1), count = Math.max(8, Math.round(long / 12));
      const approach = (f: number): Spot => {
        const aside = bow * Math.sin(f * Math.PI) ** 2;
        return { x: lerp(gate.x, entrance.x, f) + Math.cos(toward) * aside, z: lerp(gate.z, entrance.z, f) - Math.sin(toward) * aside };
      };
      const climb = gradeWay(Array.from({ length: 17 }, (_, k) => this.ground(...flat(approach(k / 16)))), long / 16, GRADE, [{ from: 0, to: 2, value: gate.y }, { from: 14, to: 16, value: base }]);
      let before: Point = gate;
      for (let k = 1; k <= count; k++) {
        const next = { ...approach(k / count), y: climb.at(k / count * long) };
        built.road(`${t.key} drive`, before, next, 4, true);
        before = next;
      }
      before = { ...entrance, y: base };
      for (let k = 1; k <= sides; k++) {
        const next = { ...around[k], y: heights.at(travelled[k]) };
        built.road(`${t.key} loop`, before, next, rally ? 4 : 5.5, rally, 0.94);
        before = next;
      }
      const nearest = t.corners.reduce((p1, p2) => (Math.hypot(p1.x - t.x, p1.z - t.z) < Math.hypot(p2.x - t.x, p2.z - t.z) ? p1 : p2));
      let { hidden } = this.programme(nearest.i, nearest.j);
      if (hidden === 'airfield') hidden = 'radar'; // no room for a runway
      const free = loop.size * 0.72 - 150, a = roll(7) * Math.PI * 2, r = Math.max(0, free) * Math.sqrt(roll(8)), x = t.x + r * Math.cos(a), z = t.z + r * Math.sin(a);
      built.site(hidden, { x, y: this.height(x, z), z }, 95, roll(9) * Math.PI * 2);
      return built;
    });
  }

  /** The way from a road to a spot, through the easiest ground. Never nearer to the other roads than the straight line. */
  private wander(from: Spot, to: Spot): Spot[] {
    const long = Math.hypot(to.x - from.x, to.z - from.z), ux = (to.x - from.x) / long, uz = (to.z - from.z) / long, rows = Math.max(4, Math.round(long / TRAIL.row)), gap = long / rows;
    const spot = (s: number, across: number): Spot => ({ x: from.x + ux * s + uz * across, z: from.z + uz * s - ux * across });
    const wide = Array.from({ length: rows + 1 }, (_, k) => Math.min(85, 0.34 * Math.max(0, k * gap - 40), 0.5 * (rows - k) * gap));
    const ground = (s: number, across: number) => this.ground(...flat(spot(s, across))), room: Room = { low: wide.map((w) => -w), high: wide }, taste: Taste = { bend: FAMILIES.dirt.bend, grade: TRAIL.grade };
    const holds: Hold[] = [{ from: 0, to: 1, value: 0 }, { from: rows, to: rows, value: 0 }], way = findWay(ground, long, rows, 0, 0, holds, taste, new Map(), room);
    return Array.from({ length: rows * 2 + 1 }, (_, k) => spot(k * gap / 2, way.at(k * gap / 2)));
  }

  /** A track through given points, laid along the ground: its heights every `piece` m. `level`: stretches held level, m from its beginning. */
  private trail(built: ReturnType<NetworkAtlas['group']>, name: string, points: Spot[], begin: number, end: number | null, grade: number, level: (long: number) => [number, number][] = () => [], more: Partial<Segment> = {}): Point[] {
    // Round off the corners, then measure.
    const fine: Spot[] = [];
    const at = (k: number) => points[Math.max(0, Math.min(points.length - 1, k))];
    for (let k = 0; k < points.length - 1; k++) {
      const [p, q, r, s] = [at(k - 1), at(k), at(k + 1), at(k + 2)], steps = Math.max(1, Math.ceil(Math.hypot(r.x - q.x, r.z - q.z) / TRAIL.piece));
      const mix = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
      for (let n = 0; n < steps; n++) fine.push({ x: mix(p.x, q.x, r.x, s.x, n / steps), z: mix(p.z, q.z, r.z, s.z, n / steps) });
    }
    fine.push(at(points.length));
    const travelled = [0];
    for (let k = 1; k < fine.length; k++) travelled.push(travelled[k - 1] + Math.hypot(fine[k].x - fine[k - 1].x, fine[k].z - fine[k - 1].z));
    const long = travelled.at(-1)!, knots = Math.max(6, Math.round(long / TRAIL.knot)), gap = long / knots;
    const ground = Array.from({ length: knots + 1 }, (_, k) => this.ground(...flat(this.pointAt(fine, travelled, k * gap)))), most = Math.max(0, long - 3 * gap) * grade * 0.94;
    const last = Math.max(begin - most, Math.min(begin + most, end ?? ground[knots]));
    const flats = level(long).map(([s, half]) => ({ from: Math.max(2, Math.floor((s - half) / gap)), to: Math.min(knots - 2, Math.ceil((s + half) / gap)) })).filter((h) => h.to > h.from);
    const climb = gradeWay(ground, gap, grade, [{ from: 0, to: 1, value: begin }, ...flats, { from: knots - 1, to: knots, value: last }]);
    const way = fine.map((p, k) => ({ ...p, y: climb.at(travelled[k]) }));
    for (let k = 1; k < way.length; k++) built.road(name, way[k - 1], way[k], TRAIL.width, true, 0.9, more);
    return way;
  }

  /** What the triangle is for, from generation 4 on, when it is not a loop. */
  private explore(t: Triangle, built: ReturnType<NetworkAtlas['group']>, roll: (n: number) => number): void {
    const use = this.use(t);
    if (!use) return;
    const { role, gates, goal, visit } = use, name = `${t.key} track`, starts = gates.map(({ link, s }) => this.on(this.path(link), s));
    const place = (kind: Kind, at: Point, radius: number, toward: Point, variant: string, skirt?: number) => {
      // They open on -X, where the track arrives.
      const site = built.site(kind, at, radius, Math.atan2(at.x - toward.x, at.z - toward.z) - Math.PI / 2);
      site.variant = variant;
      if (skirt !== undefined) site.skirt = skirt;
      return site;
    };
    const pick = (list: readonly string[], n: number) => list[Math.floor(roll(n) * list.length)];
    if (visit) {
      const { points, goal: end, kind, radius, skirt } = visit, inside = { tight: () => 1 }, first = points[0];
      const way = this.trail(built, name, [starts[0], { x: (starts[0].x + first.x) / 2, z: (starts[0].z + first.z) / 2 }, ...points], starts[0].y, null, TRAIL.steep, undefined, inside), last = way.at(-1)!, at = { ...end, y: last.y };
      if (kind === 'hidden') {
        const nearest = t.corners.reduce((p1, p2) => (Math.hypot(p1.x - t.x, p1.z - t.z) < Math.hypot(p2.x - t.x, p2.z - t.z) ? p1 : p2)), { hidden } = this.programme(nearest.i, nearest.j);
        built.site(hidden === 'airfield' ? 'crash' : hidden, at, radius, Math.atan2(at.x - last.x, at.z - last.z) - Math.PI / 2).skirt = skirt;
      } else place(kind, at, radius, last, kind === 'viewpoint' ? pick(['tower', 'cairn', 'camp'], 40) : kind === 'stunts' ? 'loops' : pick(STORIES.map(({ end: e }) => e), 41), skirt);
      return;
    }
    if (!goal) return;
    // Two roads too far apart in height make no shortcut: it stops half way.
    if (role === 'shortcut' && Math.abs(starts[0].y - starts[1].y) < 0.055 * (Math.hypot(starts[0].x - t.x, starts[0].z - t.z) + Math.hypot(starts[1].x - t.x, starts[1].z - t.z))) {
      const [from, to] = starts, way = [...this.wander(from, goal), ...this.wander(to, goal).reverse().slice(1)], jumps = (long: number): [number, number][] => [[long * 0.3, 52], [long * 0.7, 52]];
      const laid = this.trail(built, name, way, from.y, to.y, TRAIL.grade, jumps), run = [0];
      for (let k = 1; k < laid.length; k++) run.push(run[k - 1] + Math.hypot(laid[k].x - laid[k - 1].x, laid[k].z - laid[k - 1].z));
      jumps(run.at(-1)!).forEach(([s], n) => {
        const k = Math.max(1, Math.min(laid.length - 2, run.findIndex((d) => d >= s)));
        built.site('jump', laid[k], 17, Math.atan2(laid[k + 1].x - laid[k - 1].x, laid[k + 1].z - laid[k - 1].z) - Math.PI / 2).variant = pick(['kickers', 'mounds', 'planks'], 42 + n);
      });
      return;
    }
    const story = role === 'story' || role === 'shortcut' ? STORIES[Math.floor(roll(44) * STORIES.length)] : null, radius = role === 'vista' ? 24 : story ? 24 : 95, apron = radius * (radius > 50 ? 0.65 : 0.8);
    const path = this.wander(starts[0], goal);
    while (path.length > 3 && Math.hypot(path.at(-1)!.x - goal.x, path.at(-1)!.z - goal.z) < apron) path.pop();
    const way = this.trail(built, name, path, starts[0].y, this.ground(goal.x, goal.z), TRAIL.grade), last = way.at(-1)!, at = { x: goal.x, y: last.y, z: goal.z };
    if (story) story.scenes.forEach((scene, n) => {
      const k = Math.max(1, Math.round(way.length * (n ? 0.68 : 0.36))), yaw = Math.atan2(way[k + 1].x - way[k - 1].x, way[k + 1].z - way[k - 1].z), side = roll(46 + n) < 0.5 ? -1 : 1;
      built.site('scene', offset(way[k], yaw, side * 13, 0), 8, yaw + (side > 0 ? 0 : Math.PI)).variant = scene;
    });
    if (role === 'vista') place('viewpoint', at, radius, last, pick(['tower', 'cairn', 'camp'], 40), 26);
    else if (story) place('bivouac', at, radius, last, story.end, 22);
    else place('stunts', at, radius, last, role === 'destruction' ? 'gauntlet' : pick(['loops', 'loops', 'bigair'], 48));
  }

  // ---- Railways and pipelines

  /** A crossing as a number: roads never carry more than a few lines. */
  private nameOf(c: Crossing): number { return c.link.key * 8 + this.network.crossings(c.link).findIndex((o) => o.level === c.level); }
  private crossing(name: number): Crossing { return this.network.crossings(this.network.link(Math.floor(name / 8)))[name % 8]; }
  private onRoad(c: Crossing): boolean { return this.network.family(c.link) !== null; }

  /** Square to a road, along the general direction elsewhere. */
  private direction(c: Crossing): [number, number] {
    if (this.onRoad(c)) return this.network.square(c);
    const after = this.network.step(c, 1).next, before = this.network.step(c, -1).next, dx = after.x - before.x, dz = after.z - before.z, run = Math.hypot(dx, dz);
    const [sx, sz] = this.network.square(c), x = dx / run + sx, z = dz / run + sz, long = Math.hypot(x, z);
    return [x / long, z / long];
  }

  private hop(from: Crossing): Hop {
    return kept(this.hops, this.nameOf(from), 600, () => {
      const { next, triangle } = this.network.step(from, 1), points: Spot[] = [];
      const [ax, az] = this.direction(from), [bx, bz] = this.direction(next), [la, lb] = [from, next].map((c) => (this.onRoad(c) ? LEAD : 0));
      const p = { x: from.x + ax * la, z: from.z + az * la }, q = { x: next.x - bx * lb, z: next.z - bz * lb }, long = Math.hypot(q.x - p.x, q.z - p.z), count = Math.max(4, Math.ceil(long * 1.1 / LINE.step));
      const straight = (o: Spot, x: number, z: number, d0: number) => { for (let k = 0; k < Math.round(LEAD / LINE.step); k++) { const d = d0 + k * LEAD / Math.round(LEAD / LINE.step); points.push({ x: o.x + x * d, z: o.z + z * d }); } };
      if (la) straight(from, ax, az, 0);
      for (let k = 0; k < count + (lb ? 0 : 1); k++) {
        const t = k / count, h0 = 2 * t ** 3 - 3 * t * t + 1, h1 = (t ** 3 - 2 * t * t + t) * long, h2 = 3 * t * t - 2 * t ** 3, h3 = (t ** 3 - t * t) * long;
        points.push({ x: h0 * p.x + h1 * ax + h2 * q.x + h3 * bx, z: h0 * p.z + h1 * az + h2 * q.z + h3 * bz });
      }
      if (lb) { straight(next, bx, bz, -LEAD); points.push({ x: next.x, z: next.z }); }
      return { from, next, triangle, points };
    });
  }

  /** Every line through a triangle. */
  private through(t: Triangle): Hop[] {
    if (!this.network.crossed(t)) return [];
    const [a, b, c] = t.corners, { mesh } = this.network;
    return [mesh.link(a, b), mesh.link(b, c), mesh.link(a, c)].flatMap((l) => this.network.crossings(l)).map((c) => this.hop(c)).filter((h) => h.triangle.key === t.key);
  }

  /** The line from the last road before this crossing, itself included, to the next one. */
  private span(c: Crossing): Span {
    let from = c;
    for (let n = 0; n < 80 && !this.onRoad(from); n++) from = this.network.step(from, -1).next;
    return kept(this.spans, this.nameOf(from), 160, () => {
      const points: Spot[] = [], at = [0];
      let to = from;
      do {
        const hop = this.hop(to);
        points.push(...(points.length ? hop.points.slice(1) : hop.points));
        to = hop.next;
      } while (!this.onRoad(to) && points.length < 9000);
      for (let k = 1; k < points.length; k++) at.push(at[k - 1] + Math.hypot(points[k].x - points[k - 1].x, points[k].z - points[k - 1].z));
      const length = at.at(-1)!, kind = this.network.lineKind(from.level), ends = [from, to].map((e) => this.path(e.link).grade.at(e.s));
      // Follow the ground at a gentle grade, pinned to both roads.
      const run = length - 2 * LINE.hold, n = Math.max(6, Math.round(run / LINE.knot)), gap = run / n, grade = Math.max(LINE[kind].grade, 1.1 * Math.abs(ends[1] - ends[0]) / (gap * (n - 2)));
      const line = gradeWay(Array.from({ length: n + 1 }, (_, k) => this.ground(...flat(this.pointAt(points, at, LINE.hold + gap * k)))), gap, grade, [{ from: 0, to: 1, value: ends[0] }, { from: n - 1, to: n, value: ends[1] }]);
      return { from, to, points, at, length, kind, y: (d) => line.at(d - LINE.hold) };
    });
  }

  private pointAt(points: Spot[], at: number[], d: number): Spot {
    let low = 0, high = at.length - 1;
    while (high - low > 1) { const middle = (low + high) >> 1; if (at[middle] <= d) low = middle; else high = middle; }
    const t = (d - at[low]) / (at[high] - at[low]), a = points[low], b = points[high];
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
  }

  /** Pieces short enough to follow the curves of a line, each on a gravel bed the truck can follow. */
  private track(span: Span): Group {
    return kept(this.tracks, this.nameOf(span.from), 160, () => {
      const rail = span.kind === 'rail', { from: first } = span, roll = (n: number) => random(first.link.a.i * 4 + n, first.link.a.j, this.seed * 1000 + 3900 + first.level), built = this.group(roll);
      const start = rail ? 105 : 90, end = span.length - start, count = Math.max(1, Math.round((end - start) / LINE[span.kind].piece)), name = `line ${this.nameOf(first)}`;
      const at = (k: number): Point => { const d = start + (end - start) * k / count; return { ...this.pointAt(span.points, span.at, d), y: span.y(d) }; };
      const pieces = Array.from({ length: count }, (_, k) => { const p0 = at(k), p1 = at(k + 1); return { p0, p1, mid: { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2, z: (p0.z + p1.z) / 2 } }; });
      // A train goes through the mountains, not over them. Never for a single piece.
      const deep = pieces.map(({ mid }) => rail && this.ground(mid.x, mid.z) - mid.y > BURIED), buried = deep.map((d, k) => d && (deep[k - 1] === true || deep[k + 1] === true));
      pieces.forEach(({ p0, p1, mid }, k) => {
        const yaw = Math.atan2(p0.z - p1.z, p1.x - p0.x);
        if (buried[k]) {
          if (k > 0 && !buried[k - 1]) built.site('portal', p0, 6, yaw);
          if (k < count - 1 && !buried[k + 1]) built.site('portal', p1, 6, yaw + Math.PI);
          return;
        }
        built.road(name, p0, p1, LINE[span.kind].width, true, 0.9);
        const run = Math.hypot(p1.x - p0.x, p1.z - p0.z), site = built.site(rail ? 'track' : 'pipeline', mid, 6, yaw);
        site.pitch = Math.atan2(p1.y - p0.y, run);
        site.length = Math.hypot(run, p1.y - p0.y);
      });
      return built;
    });
  }

  // ---- Places

  /** What stands at a junction and the main place it leads to. */
  private compound(n: Node): Group {
    return kept(this.compounds, n.key, 400, () => {
      const { network } = this, built = this.group((k) => this.rollOf(n, 100 + k)), { interchange } = network.joint(n);
      if (interchange !== null) built.site('interchange', { x: n.x, y: this.level(n), z: n.z }, 165, interchange);
      this.hub(n, built);
      return built;
    });
  }

  /** Where the main place of a junction leaves its road, and the spots it may stand on. */
  private approach(n: Node, big: Kind) {
    const plan = this.plan(n).place!, { bank } = this.programme(n.i, n.j), p = this.path(plan.link), s = n.key === plan.link.a.key ? plan.d : p.length - plan.d, roll = (k: number) => this.rollOf(n, k);
    const airstrip = big === 'airfield', radius = airstrip ? 350 : big === 'oasis' ? 62 : 95, extent = airstrip ? 365 : radius, junction = this.on(p, s), yaw = this.heading(p, s), far = this.opening ? 470 : 365;
    const spot = (k: number) => {
      const index = 400 + k * 4, sign = roll(index) < (k < 12 ? 0.8 : 0.5) ? bank : -bank;
      const setback = extent + 58 + roll(index + 1) ** 1.6 * (airstrip ? 205 : far), drift = (roll(index + 2) < 0.5 ? -1 : 1) * (45 + roll(index + 3) * Math.min(setback * 0.85, 285));
      return { sign, setback, drift, at: offset(junction, yaw, sign * setback, drift) };
    };
    return { p, s, junction, yaw, airstrip, radius, extent, spot };
  }

  private readonly ranks = new Map<number, number[]>();
  /** From generation 4 on, the spots around a junction from the most to the least fit for its place, by their relief. */
  private ranked(n: Node, big: Kind): number[] {
    return kept(this.ranks, n.key, 400, () => {
      const wish = COMPOSITIONS[big], { junction, airstrip, spot } = this.approach(n, big);
      return Array.from({ length: SPOTS }, (_, k) => {
        const { at, setback } = spot(k), ground = this.height(at.x, at.z), lie = glance(this.ground, at.x, at.z, ground);
        const cost = (airstrip ? 0.5 : 0.25) * (lie.walls + lie.drop / 3) + Math.max(0, Math.abs(ground - junction.y) - setback * climbTo(big)) * 0.9 + (wish ? lieCost(wish, lie) : 0) + this.rollOf(n, 240 + k) * 5;
        return { k, cost };
      }).sort((a, b) => a.cost - b.cost).map(({ k }) => k);
    });
  }

  private hub(n: Node, built: ReturnType<NetworkAtlas['group']>): void {
    const { network } = this, plan = this.plan(n).place, programme = this.programme(n.i, n.j);
    if (!plan || !programme.place) return;
    const p = this.path(plan.link), s = n.key === plan.link.a.key ? plan.d : p.length - plan.d, junction = this.on(p, s), yaw = this.heading(p, s), roll = (k: number) => this.rollOf(n, k);
    if (this.isOrigin(n) && this.opening?.through) { built.site(programme.place, junction, 95, yaw); return; }
    const composed = this.opening !== null;
    const { mesh } = network, ring = mesh.ring(n), triangles = ring.map((o) => triangleOf(n, o, mesh.rightOf(n, o))), own = this.road(plan.link), roads = network.roads(n).map((l) => (l.key === plan.link.key ? own : this.road(l)));
    const lines = triangles.flatMap((t) => this.through(t)).flatMap((h) => h.points);
    // Diamonds of the roads on the other side of the triangles: whatever way they take, it stays inside.
    const beyond = ring.map((o) => mesh.link(o, mesh.rightOf(n, o))).filter((l) => network.family(l)).map((l) => this.triangles(l).find((t) => t.corners.some((c) => c.key === n.key))!).map((t) => {
      const [q, r] = t.corners.filter((c) => c.key !== n.key);
      return [q, r, t] as Spot[];
    });
    const rounds = triangles.map((t) => { return this.feature(t) ?? this.use(t)?.round; }).filter((r) => !!r);
    if (this.opening?.shape && this.isOrigin(n)) rounds.push(this.opening.shape);
    const gates = triangles.filter((t) => this.use(t)).flatMap((t) => this.drive(t).segments.filter((_, k) => k % 2 === 0));
    /** Alone on its ground: nearer to this junction than to any other, and clear of all that is built. */
    const fits = (at: Spot, extent: number): boolean => {
      for (const o of ring) {
        const dx = o.x - n.x, dz = o.z - n.z, long = Math.hypot(dx, dz);
        if (((at.x - n.x) * dx + (at.z - n.z) * dz) / long > long / 2 - extent - 12) return false;
      }
      const point = { ...at, y: 0 };
      return rounds.every((r) => Math.hypot(at.x - r.x, at.z - r.z) > r.radius + extent + 10) && lines.every((l) => square(l.x - at.x) + square(l.z - at.z) > square(extent + 40))
        && own.sites.every((o) => minor(o) || Math.hypot(o.x - at.x, o.z - at.z) > o.radius + extent + 32) && beyond.every((d) => apart(at, d) > extent + 20)
        && gates.every((g) => distanceSquared(point, g) > square(extent + 25)) && roads.every((r) => r.segments.every((g) => distanceSquared(point, g) > square(extent + g.width + 30)));
    };
    const reaches = (points: Point[]): boolean => points.every((q, k) => k < 4 || roads.every((r) => r === own || r.segments.every((g) => distanceSquared(q, g) > square(g.width + 12)))
      && lines.every((l) => square(l.x - q.x) + square(l.z - q.z) > square(26)) && rounds.every((r) => Math.hypot(q.x - r.x, q.z - r.z) > r.radius + 8) && gates.every((g) => distanceSquared(q, g) > square(12)));
    const smaller = THEMES[programme.theme].places.filter(([kind]) => kind !== 'airfield');
    const kinds: Kind[] = programme.place === 'airfield' ? ['airfield', smaller[Math.floor(roll(253) * smaller.length)][0]] : [programme.place];
    for (const big of kinds) {
      // Choose a clearing with a plausible grade and enough space around the whole footprint. Valleys favour water and ports.
      const { airstrip, radius, extent, spot } = this.approach(n, big), low = big === 'oasis' || big === 'ships';
      const order = composed && big === programme.place ? this.ranked(n, big) : Array.from({ length: 40 }, (_, k) => k), most = composed ? 3 : 6;
      const wish = composed ? COMPOSITIONS[big] : undefined;
      const candidates: { hub: Point; score: number; points: Point[]; yaw: number; lie: Lie | null }[] = [];
      for (const [rank, k] of order.entries()) {
        if (candidates.length === most) break;
        const { sign, setback, drift, at } = spot(k);
        if (!fits(at, extent)) continue;
        const heading = Math.atan2(at.x - junction.x, at.z - junction.z) + (roll(250) - 0.5) * 0.7, apron = airstrip ? 57 : radius * 0.65, reach = Math.hypot(setback, drift) - (airstrip ? 80 : radius);
        const ground = this.height(at.x, at.z), limit = Math.max(0, reach - 45) * (composed ? climbTo(big) : 0.055), hub = { ...at, y: junction.y + Math.max(-limit, Math.min(limit, ground - junction.y)) };
        const bend = Math.min(115, 0.4 * reach), approach = (d: number) => offset(hub, heading, 0, -d);
        const lay = () => this.driveway(junction, offset(junction, yaw, sign * bend * (0.34 + roll(251) * 0.46), Math.sign(drift) * bend), approach(apron + bend * 0.8), approach(apron));
        let points = lay();
        if (!reaches(points)) continue;
        if (composed) {
          // Half way up, it climbs faster than on average.
          let steepest = 0;
          for (let i = 1; i < points.length; i++) steepest = Math.max(steepest, Math.abs(points[i].y - points[i - 1].y) / Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z));
          if (steepest > 0.124) { hub.y = junction.y + (hub.y - junction.y) * 0.124 / steepest; points = lay(); }
        }
        const rough = Math.abs(this.height(at.x + radius * 0.65, at.z) - ground) + Math.abs(this.height(at.x, at.z - radius * 0.65) - ground);
        const lie = composed ? lieOf(this.ground, at.x, at.z) : null;
        const score = lie ? rough * 0.35 + Math.abs(ground - hub.y) * 0.9 + rank * 0.4 + (wish ? lieCost(wish, lie) : 0)
          : rough * 0.55 + Math.abs(ground - junction.y) * 0.38 + roll(240 + k) * 11 + (low ? ground * 0.5 : big === 'radar' ? -ground * 0.66 : 0);
        candidates.push({ hub, score, points, yaw: heading - Math.PI / 2, lie }); // they open on -X
      }
      if (!candidates.length) continue;
      let best = candidates.reduce((q, r) => (q.score <= r.score ? q : r));
      if (wish && candidates.length > 1) {
        // Then the one that shows itself when it should, whichever way one comes.
        const spots = [-1, 1].map((way) => [1300, 1050, 800, 600, 420, 260, 120].map((d) => s + way * d).filter((d) => d > 0 && d < p.length).map((d) => this.on(p, d)));
        const prices = candidates.map(({ hub, score }) => score + spots.reduce((sum, seen) => sum + (seen.length ? revealCost(wish, revealed(this.ground, seen, { ...hub, y: hub.y + wish.top })) : 0), 0) / 2);
        best = candidates[prices.indexOf(Math.min(...prices))];
      }
      for (let k = 1; k < best.points.length; k++) built.road(`${n.key} access`, best.points[k - 1], best.points[k], 4, true);
      const site = built.site(big, best.hub, radius, best.yaw), variant = best.lie && variantOf(big, best.lie, roll(260));
      if (variant) site.variant = variant;
      return;
    }
  }

  /** Small things along a road: barriers, wrecks, signs and power lines. They come last and make way for the rest. */
  private dress(link: Link): Group {
    return kept(this.dressed, link.key, 260, () => {
      const { network } = this, p = this.path(link), { length, width } = p, roll = (n: number) => network.roll(link, 300 + n), built = this.group((n) => roll(n)), own = this.road(link);
      const places = [link.a, link.b].map((n) => this.compound(n)), loops = this.triangles(link).map((t) => this.drive(t));
      const others = [own, ...places, ...loops], segments = others.flatMap((o) => o.segments), sites = others.flatMap((o) => o.sites);
      const clear = (at: Point, r: number) => sites.every((o) => Math.hypot(o.x - at.x, o.z - at.z) > o.radius + r) && segments.every((g) => distanceSquared(at, g) > square(g.width + r * 0.4));
      if (!p.dirt) for (const n of [0, 1]) {
        const s = length * (0.2 + 0.6 * roll(45 + n));
        // On the outside of the bend, or where the ground falls away.
        const side = this.ground(...flat(this.beside(p, s, 26))) < this.ground(...flat(this.beside(p, s, -26))) ? 1 : -1, at = this.beside(p, s, side * (width + 4));
        if (clear(at, 7)) built.site('barrier', at, 7, this.heading(p, s));
      }
      // Scatter roadside objects along the way, leaving the junctions clear.
      if (p.family === 'dirt' || p.family === 'lane' || p.family === 'link') for (let k = 0; k * 24 < length - 400; k++) if (roll(400 + k) < 0.05) {
        const wreck = roll(500 + k) < 0.53, s = 200 + k * 24, at = this.beside(p, s, (roll(700 + k) < 0.5 ? -1 : 1) * (9 + roll(900 + k) * (wreck ? 24 : 4)));
        if (clear(at, 6)) built.site(wreck ? 'wreck' : 'sign', at, 6, this.heading(p, s) + (roll(1100 + k) - 0.5) * (wreck ? 4 : 0.5));
      }
      // Whoever follows the pipe finds what it feeds.
      if (this.opening && !network.isStart(link) && p.family !== 'highway' && piped(this.programme(link.a.i, link.a.j), this.programme(link.b.i, link.b.j))) {
        const from = 230, count = Math.round((length - 2 * from) / LINE.pipe.piece), gap = (length - 2 * from) / count, across = (roll(1502) < 0.5 ? -1 : 1) * (width + 13);
        const foreign = others.slice(1).flatMap((o) => o.segments);
        for (let k = 0; k < count; k++) {
          const s = from + (k + 0.5) * gap, [p0, mid, p1] = [-0.5, 0, 0.5].map((t) => this.beside(p, s + t * gap, across)), rise = p1.y - p0.y, run = Math.hypot(p1.x - p0.x, p1.z - p0.z);
          if (p.marks.some((m) => Math.abs(m.s - s) < 170) || sites.some((o) => Math.hypot(o.x - mid.x, o.z - mid.z) < o.radius + 34)) continue;
          // Not a leg in the way of another track.
          if ([-0.25, 0.25].some((t) => { const leg = this.beside(p, s + t * gap, across); return foreign.some((g) => distanceSquared(leg, g) < square(g.width + 5)); })) continue;
          Object.assign(built.site('pipeline', { ...mid, y: (p0.y + p1.y) / 2 }, 6, Math.atan2(p0.z - p1.z, p1.x - p0.x)), { pitch: Math.atan2(rise, run), length: Math.hypot(run, rise) });
        }
        return built;
      }
      const middle = p.marks[0]?.s ?? length / 2, piece = length / own.segments.filter((g) => g.profile).length, main = own.segments.filter((g) => g.profile);
      const track = p.family === 'link' && this.programme(link.a.i, link.a.j).theme !== 'dry';
      if (track || !p.dirt) for (const [part, from, to, share] of [[0, 208, middle - 150, track ? 1 : 0.75], [1, middle + 180, length - 200, track ? 1 : 0.6]] as const) {
        if (roll(1500 + part) > share && !(this.opening?.buried.length && network.isStart(link))) continue; // the poles show where the road was
        const gap = (roll(1502 + (track ? 0 : part)) < 0.5 ? -1 : 1) * (width + 9 + roll(1504 + part) * 5);
        this.poles(main.slice(Math.ceil(from / piece), Math.max(0, Math.floor(to / piece) + 2)), gap, POLES.least, segments, built.sites, (n) => roll(1600 + part * 200 + n), sites);
      }
      return built;
    });
  }

  // ---- Districts

  /** What may reach a district, by name only: nothing is built yet. */
  private reach(i: number, j: number): Around {
    return kept(this.surroundings, `${i},${j}`, 120, () => {
      const { mesh } = this.network, network = this.network, [x0, z0] = [i * SPACING, j * SPACING - 512], [x1, z1] = [x0 + SPACING, z0 + SPACING];
      const reached = (spots: Spot[], more: number) => Math.min(...spots.map((p) => p.x)) < x1 + more && Math.max(...spots.map((p) => p.x)) > x0 - more
        && Math.min(...spots.map((p) => p.z)) < z1 + more && Math.max(...spots.map((p) => p.z)) > z0 - more;
      const links = new Map<number, Link>(), triangles = new Map<string, Triangle>(), nodes: Node[] = [];
      for (let p = i - 1; p <= i + 2; p++) for (let q = j - 1; q <= j + 2; q++) {
        const n = mesh.node(p, q), ring = mesh.ring(n);
        for (const o of ring) {
          const link = mesh.link(n, o), t = triangleOf(n, o, mesh.rightOf(n, o));
          if (!links.has(link.key) && reached([link.a, link.b, ...this.triangles(link)], 80) && network.family(link)) links.set(link.key, link);
          if (!triangles.has(t.key) && reached(t.corners, 0)) triangles.set(t.key, t);
        }
        const { place } = this.plan(n);
        if (reached([n], 170)) nodes.push(n);
        else if (place) {
          const { a, ux, uz, length } = place.link, s = n.key === a.key ? place.d : length - place.d;
          if (reached([{ x: a.x + ux * s, z: a.z + uz * s }], 1500)) nodes.push(n);
        }
      }
      const spans = new Map([...triangles.values()].flatMap((t) => this.through(t)).map((h) => this.span(h.from)).map((s) => [this.nameOf(s.from), s]));
      return { links: [...links.values()], triangles: [...triangles.values()], nodes, spans: [...spans.values()] };
    });
  }

  district(i: number, j: number): District {
    return kept(this.districts, `${i},${j}`, 60, () => {
      const { links, triangles, nodes, spans } = this.reach(i, j), segments: Segment[] = [], sites: Site[] = [];
      const inside = (p: Spot) => Math.floor(p.x / SPACING) === i && Math.floor((p.z + 512) / SPACING) === j;
      const add = (group: Group) => {
        for (const s of group.segments) if (inside(s)) segments.push(s);
        for (const s of group.sites) if (inside(s)) sites.push(s);
      };
      for (const l of links) add(this.road(l));
      for (const n of nodes) add(this.compound(n));
      for (const t of triangles) if (this.use(t)) add(this.drive(t));
      for (const s of spans) add(this.track(s));
      for (const l of links) add(this.dress(l));
      return { segments, sites, hub: null };
    });
  }

  /** The same as in the district, without waiting for all that is small. */
  places(i: number, j: number): Site[] {
    const { links, triangles, nodes } = this.reach(i, j);
    return [...links.map((l) => this.road(l)), ...nodes.map((n) => this.compound(n)), ...triangles.filter((t) => this.use(t)).map((t) => this.drive(t))].flatMap((g) => g.sites)
      .filter((s) => !minor(s) && Math.floor(s.x / SPACING) === i && Math.floor((s.z + 512) / SPACING) === j);
  }

  // ---- Working ahead

  private work: Iterator<void> | null = null;
  private workI = NaN;
  private workJ = NaN;

  prepare(x: number, z: number, most: number): void {
    const [i, j] = this.network.mesh.cellOf(x, z);
    if (i !== this.workI || j !== this.workJ) [this.workI, this.workJ, this.work] = [i, j, this.ahead(i, j)];
    const until = performance.now() + most;
    while (this.work && performance.now() < until) if (this.work.next().done) this.work = null;
  }

  /** Junctions and lines whose surroundings are known, since the last change of district. */
  private known = { junctions: new Set<number>(), lines: new Set<number>(), shapes: new Set<string>() };

  /** From what everything needs to what only the surroundings do. The far ring is where the next destinations are drawn. */
  private *ahead(i: number, j: number): Generator<void> {
    const { network } = this, { mesh } = network;
    this.known = { junctions: new Set(), lines: new Set(), shapes: new Set() };
    const cells = [...Array(23 * 23).keys()].map((k) => [k % 23 - 11, Math.floor(k / 23) - 11]).sort((p, q) => Math.hypot(...p) - Math.hypot(...q)).map(([a, b]) => ({ n: [i + a, j + b] as const, far: Math.hypot(a, b) }));
    for (const { n } of cells) { mesh.node(...n); yield; }
    const within = (most: number) => cells.filter((c) => c.far <= most).map((c) => mesh.node(...c.n));
    for (const n of within(7.5)) for (const o of mesh.ring(n)) { yield* network.discover(mesh.link(n, o)); yield; }
    for (const n of within(6.6)) { network.joint(n); yield; this.level(n); yield; yield* this.survey(n); }
    for (const n of within(2.3)) for (const l of network.roads(n)) yield* this.lay(l);
    for (const n of within(1.5)) yield* this.settle(n);
    // A junction is where four districts meet.
    const districts = [...Array(4 * NEAR * NEAR).keys()].map((k) => [k % (2 * NEAR) - NEAR, Math.floor(k / (2 * NEAR)) - NEAR]).sort((p, q) => Math.hypot(p[0] + 0.5, p[1] + 0.5) - Math.hypot(q[0] + 0.5, q[1] + 0.5));
    for (const [a, b] of districts) {
      const n = [i + a, j + b] as const;
      yield* this.pieces(...n);
      const { links, spans } = this.reach(...n);
      for (const s of spans) { this.track(s); yield; }
      for (const l of links) { yield* this.settle(l.a); yield* this.settle(l.b); this.dress(l); yield; }
      this.district(...n);
      yield;
    }
    for (const { n, far } of cells) if (far * SPACING >= FAR.from && far * SPACING <= FAR.to) yield* this.pieces(...n);
  }

  // What follows does nothing new: it asks for the same things as the functions above, in an order where none of them
  // finds everything left to do. Otherwise a single road could hold an image back.

  /** Who is linked to whom around a junction, across its triangles too: what the shape of its roads depends on. */
  private *survey(n: Node): Generator<void> {
    if (this.known.junctions.has(n.key)) return;
    const { network } = this, { mesh } = network;
    for (const o of mesh.ring(n)) for (const link of [mesh.link(n, o), mesh.link(o, mesh.rightOf(n, o))]) {
      yield* network.discover(link);
      yield;
      for (const c of network.crossings(link)) yield* network.discover(network.step(c, 1).next.link);
    }
    if (this.opening) {
      yield* this.shapes(n, 700);
      for (const o of mesh.ring(n)) yield* this.settleUse(triangleOf(n, o, mesh.rightOf(n, o)));
    }
    this.plan(n);
    yield;
    this.known.junctions.add(n.key);
  }

  /** What a triangle is for depends on those beside it. */
  private *settleUse(t: Triangle): Generator<void> {
    if (this.uses.has(t.key)) return;
    const { network } = this, { mesh } = network, sides = ([a, b, c]: Node[]) => [mesh.link(a, b), mesh.link(b, c), mesh.link(a, c)];
    for (const o of [t, ...sides(t.corners).flatMap((l) => this.triangles(l))]) {
      if (this.lands.has(o.key)) continue;
      for (const l of sides(o.corners)) { yield* network.discover(l); network.family(l); yield; }
      yield* this.shapes(o, o.radius);
      this.land(o);
      yield;
    }
    this.use(t);
    yield;
  }

  /** The great shapes of the districts around a place: each looks at a road, and the ground there needs them all. */
  private *shapes({ x, z }: Spot, reach: number): Generator<void> {
    const { network } = this, { mesh } = network, cells = (from: number) => [Math.floor((from - reach) / SPACING), Math.floor((from + reach) / SPACING)], [i0, i1] = cells(x), [j0, j1] = cells(z + 512);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const key = `${i},${j}`, [x0, z0] = [i * SPACING, j * SPACING - 512];
      if (this.known.shapes.has(key)) continue;
      for (let p = i - 1; p <= i + 2; p++) for (let q = j - 1; q <= j + 2; q++) {
        const m = mesh.node(p, q);
        for (const o of mesh.ring(m)) {
          const t = triangleOf(m, o, mesh.rightOf(m, o)), [a, b, c] = t.corners;
          if (t.x < x0 - t.radius || t.x > x0 + SPACING + t.radius || t.z < z0 - t.radius || t.z > z0 + SPACING + t.radius) continue;
          for (const link of [mesh.link(a, b), mesh.link(b, c), mesh.link(a, c)]) yield* network.discover(link);
          this.feature(t);
          yield;
        }
      }
      this.known.shapes.add(key);
    }
  }

  private *lay(link: Link): Generator<void> {
    yield* this.survey(link.a);
    yield* this.survey(link.b);
    this.path(link);
    yield;
    this.road(link);
    yield;
  }

  /** A line is held by the roads at its two ends, which may be far away. */
  private *line(c: Crossing): Generator<void> {
    const { network } = this, name = this.nameOf(c);
    if (this.known.lines.has(name)) return;
    for (const way of [-1, 1] as const) {
      let end = way < 0 ? c : network.step(c, way).next;
      for (let n = 0; n < 80; n++, end = network.step(end, way).next) {
        yield* network.discover(end.link);
        yield;
        if (this.onRoad(end)) { yield* this.lay(end.link); break; }
      }
    }
    this.span(c);
    yield;
    this.known.lines.add(name);
  }

  /** What stands at a junction needs all that leads there. */
  private *settle(n: Node): Generator<void> {
    const { network } = this, { mesh } = network;
    yield* this.survey(n);
    for (const l of network.roads(n)) yield* this.lay(l);
    for (const o of mesh.ring(n)) {
      const t = triangleOf(n, o, mesh.rightOf(n, o));
      if (this.use(t)) { this.drive(t); yield; }
    }
    const { place } = this.programme(n.i, n.j);
    if (this.opening && place && this.plan(n).place) { this.ranked(n, place); yield; }
    this.compound(n);
    yield;
  }

  /** The roads and places of a district. */
  private *pieces(i: number, j: number): Generator<void> {
    const { mesh } = this.network;
    for (let p = i - 1; p <= i + 2; p++) for (let q = j - 1; q <= j + 2; q++) {
      const n = mesh.node(p, q);
      yield* this.survey(n);
      for (const o of mesh.ring(n)) for (const { from } of this.through(triangleOf(n, o, mesh.rightOf(n, o)))) yield* this.line(from);
    }
    const { links, nodes, triangles } = this.reach(i, j);
    yield;
    for (const l of links) yield* this.lay(l);
    for (const t of triangles) if (this.use(t)) { this.drive(t); yield; }
    for (const n of nodes) yield* this.settle(n);
  }

  // ---- Following a road

  private *within(x: number, z: number, reach: number): Iterable<Around> {
    for (let j = Math.floor((z - reach + 512) / SPACING); j <= Math.floor((z + reach + 512) / SPACING); j++) for (let i = Math.floor((x - reach) / SPACING); i <= Math.floor((x + reach) / SPACING); i++) yield this.reach(i, j);
  }

  private lane(p: Path, s: number, back = false): Lane {
    const at = this.on(p, s), lean = Math.atan(p.way.slope(s)), stride = Math.cos(lean), climb = Math.atan(p.grade.slope(s) * stride);
    const near = p.marks.length ? p.marks.reduce((a, b) => (Math.abs(a.s - s) < Math.abs(b.s - s) ? a : b)) : null;
    return {
      ...at, yaw: turn(p.yaw + lean + (back ? Math.PI : 0)), pitch: back ? climb : -climb, width: this.widthAt(p, s), dirt: p.dirt, stride, lost: p.lost ? p.lost(s) : 0,
      crossing: near ? { kind: near.kind, away: Math.abs(near.s - s) } : { kind: 'sign', away: Infinity },
    };
  }

  nearest(x: number, z: number, reach: number): RoadAt | null {
    let best: { p: Path; s: number } | null = null, least = reach;
    const seen = new Set<number>();
    for (const { links } of this.within(x, z, reach)) for (const link of links) {
      if (seen.has(link.key)) continue;
      seen.add(link.key);
      const u = x - link.a.x, v = z - link.a.z, along = u * link.ux + v * link.uz, across = u * link.uz - v * link.ux;
      if (along < -least || along > link.length + least || across > 0.85 * this.triangles(link)[0].radius + 130 + least || across < -0.85 * this.triangles(link)[1].radius - 130 - least) continue;
      const p = this.path(link), clamp = (s: number) => Math.max(0, Math.min(p.length, s));
      let s = clamp(along);
      // Slide along the road to where it is square to us.
      for (let n = 0; n < 3; n++) { const slope = p.way.slope(s); s = clamp(s + ((along - s) + (across - p.way.at(s)) * slope) / (1 + slope * slope)); }
      const d = Math.hypot(along - s, across - p.way.at(s));
      if (d < least) { least = d; best = { p, s }; }
    }
    return best && { lane: this.lane(best.p, best.s), kind: best.p.dirt ? 'side' : 'main', index: best.p.link.key, at: best.s };
  }

  /** Straight on at each junction. A road that ends there gives way to the one that turns the least. */
  follow(_kind: RoadAt['kind'], index: number, at: number): Lane | null {
    const { network } = this;
    let link = network.link(index), back = false;
    if (!network.family(link)) return null;
    for (let n = 0; n < 60; n++) {
      if (at >= 0 && at <= link.length) return this.lane(this.path(link), back ? link.length - at : at, back);
      const beyond = at > link.length, node: Node = beyond === back ? link.a : link.b, came = Math.atan2(node.x - other(link, node).x, node.z - other(link, node).z);
      const exits = network.joint(node).exits.filter((e) => e.link.key !== link.key), away = (l: Link) => { const o = other(l, node); return Math.abs(turn(Math.atan2(o.x - node.x, o.z - node.z) - came)); };
      const next: Link = network.exit(link, node).through ?? exits.map((e) => e.link).reduce((p, q) => (away(p) <= away(q) ? p : q));
      // `at` keeps growing the same way, whatever the order of the junctions of each road.
      at = beyond ? at - link.length : at + next.length;
      back = beyond ? next.a.key !== node.key : next.b.key !== node.key;
      link = next;
    }
    return null;
  }

  *stretches(x: number, z: number, reach: number, size: number): Iterable<Stretch> {
    const seen = new Set<number>();
    for (const { links } of this.within(x, z, reach)) for (const link of links) {
      if (seen.has(link.key)) continue;
      seen.add(link.key);
      const [right, left] = this.triangles(link), kind = FAMILIES[this.network.family(link)!].dirt ? 'side' as const : 'main' as const;
      for (let k = 0; (k + 0.5) * size < link.length; k++) {
        const s = (k + 0.5) * size, px = link.a.x + link.ux * s - x, pz = link.a.z + link.uz * s - z;
        if (Math.hypot(px, pz) < reach + Math.max(right.radius, left.radius)) yield { key: `r${link.key},${k}`, kind, lane: () => this.lane(this.path(link), s) };
      }
    }
  }

  private railAt(span: Span, at: number): Lane {
    const p = this.pointAt(span.points, span.at, at), e = 4, q = this.pointAt(span.points, span.at, Math.max(0, at - e)), r = this.pointAt(span.points, span.at, Math.min(span.length, at + e));
    const y = span.y(at), climb = (span.y(at + e) - span.y(at - e)) / (2 * e);
    return { ...p, y, yaw: Math.atan2(r.x - q.x, r.z - q.z), pitch: -Math.atan(climb), stride: 1, width: 2, dirt: true, crossing: { kind: 'rail', away: Math.min(at, span.length - at) }, lost: 0 };
  }

  rails(row: number, at: number): Lane | null {
    let span = this.span(this.crossing(row));
    if (span.kind !== 'rail') return null;
    for (let n = 0; n < 60; n++) {
      if (at > span.length) { at -= span.length; span = this.span(span.to); }
      else if (at < 0) { span = this.span(this.network.step(span.from, -1).next); at += span.length; }
      else return this.railAt(span, at);
    }
    return null;
  }

  railways(x: number, z: number, reach: number): Rail[] {
    const found: (Rail & { d: number })[] = [], seen = new Set<number>();
    for (const { spans } of this.within(x, z, reach)) for (const span of spans) {
      const name = this.nameOf(span.from);
      if (seen.has(name) || span.kind !== 'rail') continue;
      seen.add(name);
      let least = reach + 20, at = -1;
      span.points.forEach((p, k) => { const d = Math.hypot(p.x - x, p.z - z); if (d < least) { least = d; at = span.at[k]; } });
      if (at < 0) continue;
      for (const step of [8, 4, 2, 1]) for (const way of [-step, step]) {
        const s = Math.max(0, Math.min(span.length, at + way)), p = this.pointAt(span.points, span.at, s), d = Math.hypot(p.x - x, p.z - z);
        if (d < least) { least = d; at = s; }
      }
      if (least < reach) found.push({ row: name, at, lane: this.railAt(span, at), d: least });
    }
    // One line, one answer: its nearest stretch.
    found.sort((a, b) => a.d - b.d);
    const levels = new Set<number>();
    return found.filter(({ row }) => { const { level } = this.crossing(row); return !levels.has(level) && levels.add(level); }).map(({ row, at, lane }) => ({ row, at, lane }));
  }

  crossings(x: number, z: number, reach: number): Lane[] {
    const found: Lane[] = [], seen = new Set<number>();
    for (const { links } of this.within(x, z, reach)) for (const link of links) {
      if (seen.has(link.key)) continue;
      seen.add(link.key);
      for (const c of this.network.crossings(link)) if (this.network.lineKind(c.level) === 'rail' && Math.hypot(c.x - x, c.z - z) <= reach) found.push(this.lane(this.path(link), c.s));
    }
    return found;
  }
}

/** Distance from a point to a triangle, 0 inside. */
function apart(p: Spot, corners: Spot[]): number {
  let least = Infinity, side = 0;
  corners.forEach((a, k) => {
    const b = corners[(k + 1) % 3], dx = b.x - a.x, dz = b.z - a.z, u = p.x - a.x, v = p.z - a.z, t = Math.max(0, Math.min(1, (u * dx + v * dz) / (dx * dx + dz * dz)));
    least = Math.min(least, Math.hypot(u - t * dx, v - t * dz));
    side += Math.sign(u * dz - v * dx);
  });
  return Math.abs(side) === 3 ? 0 : least;
}
