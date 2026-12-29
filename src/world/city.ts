import { lerp, smoothstep } from '../noise';
import { type Block, blocksOf } from './blocks';
import { Lines, bend, carried, clamp, inside } from './geometry';
import { Land, type Site } from './site';
import type { Road, WorldSpec } from './spec';
import type { Patch, Sample, World } from './terrain';

/**
 * A TOWN AS A PLAN. Not a picture of a town: its ground cut in the rock (pads: terraces, ledges, ramps, stairs), what is
 * built in the air (spans), what carries people up and down (lifts), the ways one takes (a line each, and who may take
 * it), and the houses, each with a door on one of those ways. From that the town is drawn, built in grey to be walked,
 * and checked: a house nobody could reach on foot is a fault, and the plan says so.
 *
 * Everything is in metres of the world (x east, z south, y up): a town lies where it is on the sheet.
 */

/** Who may take a way. `car` is also walked; `staff` is the service side of the town; `pete` asks for his hook, his poncho or his hands. */
export type Who = 'car' | 'foot' | 'staff' | 'pete';
export const WHO: Who[] = ['car', 'foot', 'staff', 'pete'];
export const WAY_KINDS = ['road', 'street', 'lane', 'ramp', 'stair', 'bridge', 'footbridge', 'gallery', 'tunnel', 'catwalk', 'ladder', 'grapple', 'glide', 'climb', 'jump'] as const;
export type WayKind = (typeof WAY_KINDS)[number];
export const LIFT_KINDS = ['lift', 'incline', 'spiral', 'hoist'] as const;
export type LiftKind = (typeof LIFT_KINDS)[number];
/** What takes one from a level to another. */
export const VERTICAL = new Set<string>(['stair', 'ramp', 'ladder', 'lift', 'incline', 'spiral', 'hoist']);

export interface Storey { id: string; name: string; /** m. */ y: number; about?: string }
export interface District {
  id: string; name: string; points: [number, number][];
  /** What it is for, in a line. */
  role: string;
  /** How its blocks are cut and built (the names of the drawing tool), and the age it dates from. */
  tissue?: string; pattern?: string; age?: number;
  /** What one knows it by with no colour at all. */
  mark?: string;
  /** How it came to be, its shape, how dense, who lived there, what it is built of, what serves it, how one gets in, what there is to find, what makes it itself. */
  story?: string; shape?: string; density?: string; people?: string; built?: string; works?: string; access?: string; finds?: string; soul?: string;
}
/** Ground of the town: a band along a line, at the heights the line carries. The rock is cut behind it and walled under it. */
export interface Pad {
  id: string; name?: string;
  kind: 'terrace' | 'ledge' | 'ramp' | 'stair' | 'plaza' | 'floor' | 'bench' | 'quay' | 'yard';
  points: [x: number, z: number, y: number][];
  /** m from its middle to its edge. */
  half: number;
  /** m up per m away, behind it; m down per m away, in front. 2.2 and 2.2 by default: a battered wall. 8: a sheer one. */
  cut?: number; fill?: number;
  /** The side of the void (1: to the right of its line, -1: to the left): nothing stands above it there. */
  open?: 1 | -1;
  level?: string;
}
export interface Way {
  id: string; name?: string; kind: WayKind; who: Who;
  /** x, z, and the height where it is not on the ground. */
  points: number[][];
  /** m, half its width: 1.6 by default. */
  half?: number;
  /** Ends on purpose: a viewpoint, a door, a quay. */
  end?: boolean;
  /** Drawn straight from point to point, in a town whose ways are bent. */
  straight?: boolean;
  /** When it was laid: an age of the town (see CityPlan.ages). */
  age?: number;
  about?: string;
  /** Not drawn by hand: cut through a block when the town was grown. */
  grown?: boolean;
  /** Goes into the heart of a block: a court, a passage under a porch. */
  yard?: boolean;
}
/** Ways that lie on the ground and take its height. */
export const GROUNDED = new Set<string>(['road', 'street', 'lane', 'ramp', 'stair']);
/** Built in the air: a slab along a line, with what holds it. */
export interface Deck {
  id: string; name?: string; kind: 'bridge' | 'footbridge' | 'platform' | 'roof' | 'rock';
  points: [x: number, z: number, y: number][];
  half: number;
  /** m. 1 by default. */
  thick?: number;
  /** m between two piers; none without it. `stand`: m they go down, to the ground without it. */
  piers?: number; stand?: number;
  rails?: boolean;
  /** Wheels may go on it. */
  drive?: boolean;
}
export interface Lift {
  id: string; name: string; kind: LiftKind; who: Who;
  stops: [x: number, z: number, y: number, name?: string][];
  /** A vehicle fits. */
  cars?: boolean;
  about?: string;
}
/** Houses in a row along a way: drawn one by one from the seed of the town, each with its door on that way. */
export interface Row {
  along: string;
  /** m along the way; its whole length without them. */
  from?: number; to?: number;
  /** Which side of the way, walking from its first point: 1 its right, -1 its left. */
  side: 1 | -1;
  /** m from the middle of the way to the fronts. */
  setback: number;
  depth: number;
  front: [number, number];
  floors: [number, number];
  kind: string;
  district?: string;
  /** Share of lots left empty, and of houses still lived in. */
  gaps?: number; lived?: number;
  /** When it was built: an age of the town. */
  age?: number;
  /** Fronts of dwellings dug in the rock: the back of the house is in the cliff. */
  dug?: boolean;
  /** All of them in that state, and why: a street the slide took away. */
  state?: State; why?: string;
}
export type State = 'lived' | 'empty' | 'ruin' | 'sealed' | 'works';
export interface Building {
  id?: string; name?: string; kind: string;
  x: number; z: number; w: number; d: number; h: number;
  /** rad: where its front looks, 0 = south (+z). */
  turn: number;
  /** m. How wide it spreads above its foot, when that is not its footprint: the crown of the Collector. */
  span?: number;
  /** m, its foot. The ground without it. */
  y?: number;
  /** Where its door is, if not in the middle of its front; and its height, when the house hangs under its street. */
  door?: [x: number, z: number, y?: number];
  state?: State;
  /** Why nobody can get in, for those sealed on purpose. */
  why?: string;
  district?: string;
  about?: string;
  age?: number;
}
/** A wall one does not walk through: round a garden, a yard, along a drop. Open where its line stops. */
/** What closes or lines a piece of ground. A pipe lies on it: `h` is then how thick it is. */
export interface Fence { kind: 'wall' | 'fence' | 'hedge' | 'parapet' | 'pipe'; points: [number, number][]; /** m. */ h: number; name?: string }
/** An age of the town: what was built then, in a line. Ways, buildings and quarters say which one they are of. */
export interface Age { id: number; name: string; about: string; /** Years before today, roughly. */ ago?: string }
/** Houses that stand across a way on purpose: one walks under them. */
export const SPANNING = new Set<string>(['porch', 'gatehouse']);
/** What furnishes a street or a square and has no door: nobody asks how one gets in. */
export const FURNITURE = new Set<string>(['stall', 'well', 'pier', 'basin']);
/** Kinds that are round on the ground: a tank, a tower, a stump. */
export const ROUND = new Set<string>(['tank', 'chimney', 'watertower', 'mill', 'stump', 'collector', 'well', 'basin']);
export interface Gate { id: string; name: string; x: number; z: number; who: 'car' | 'foot'; about?: string }
export interface Sight { id: string; name: string; kind: 'view' | 'landmark' | 'secret' | 'sealed' | 'works' | 'water'; x: number; z: number; y?: number; about: string }

export interface CityPlan {
  version: 1;
  id: string; name: string; about: string;
  x: number; z: number; radius: number;
  /** rad. Turns the plan on a sheet of its own so that its long side lies flat. */
  turn?: number;
  seed: number;
  /** The frame it was drawn in: its origin, the way along (the canyon, the shore), the way across. */
  frame?: { origin: [number, number]; along: [number, number]; across: [number, number] };
  /** The land as it was before the town. With it the ways are bent through their points and lie on that land, each on a band cut level across. */
  site?: Site;
  levels: Storey[];
  districts: District[];
  pads: Pad[];
  ways: Way[];
  spans: Deck[];
  lifts: Lift[];
  rows: Row[];
  buildings: Building[];
  gates: Gate[];
  sights: Sight[];
  fences?: Fence[];
  /** Ground that is tilled: beds, orchards. Outlines. */
  plots?: [number, number][][];
  ages?: Age[];
  /** What it asks of the map round it. */
  asks?: Asks;
}

/**
 * What a town asks of the map of the world round it: a road retraced to pass its hills, a dry bed moved into its gully.
 * The map is left as it is drawn; the changes are laid over it for whoever opens the world with that plan.
 */
export interface Asks {
  roads?: (Partial<Road> & { id: string })[];
  rivers?: { id: string; points: [number, number][] }[];
}

/** The map of the world as a town asks it to be. */
export function suit(spec: WorldSpec, plan: CityPlan): WorldSpec {
  const { asks } = plan;
  if (!asks) return spec;
  const roads = spec.roads.map((road) => { const ask = asks.roads?.find((one) => one.id === road.id); return ask ? { ...road, ...ask, level: [...(road.level ?? []), ...(ask.level ?? [])] } : road; });
  const rivers = spec.water.rivers.map((river) => { const ask = asks.rivers?.find((one) => one.id === river.id); return ask ? { ...river, points: ask.points } : river; });
  return { ...spec, roads, water: { ...spec.water, rivers }, places: spec.places.map((place) => (place.plan && place.x === plan.x && place.z === plan.z ? { ...place, plan: plan.id } : place)) };
}

export interface Node { id: number; x: number; z: number; y: number; gate?: Gate; stop?: Lift; degree: number }
export interface Edge {
  id: number; a: number; b: number;
  /** The way or the lift it is a piece of. */
  way?: Way; lift?: Lift;
  kind: WayKind | LiftKind; who: Who;
  /** m, along it. */
  length: number;
  /** Its line: x, z, y. */
  line: number[][];
  /** Steepest it gets, m per m. */
  grade: number;
}
export interface Built extends Building {
  y: number; state: State; row?: Row;
  /** Its door, and the piece of way it opens on. */
  doorAt: [x: number, z: number, y: number];
  edge: number;
  /** m from the first end of that piece. */
  at: number;
  /** The least one needs to reach it: by car, on foot, by the service ways, as Pete, or not at all. */
  reach: Who | 'none';
  /** How one gets to its door, said for someone who lives there (see ACCESS). */
  access: Access;
  /** m on foot from the nearest place a vehicle can stop: 0 when the door is on a street one drives. */
  park: number;
  /** m from the middle of its way to its doorstep, and how much higher (or lower) the step is. */
  gap: number; step: number;
  /** m on foot from the nearest gate, and from the nearest way up or down. */
  far: number; climb: number;
}
export interface Fault { kind: 'door' | 'stop' | 'gate' | 'end' | 'steep' | 'island' | 'row' | 'block' | 'step' | 'supply'; text: string; x: number; z: number }
/**
 * How a door is reached. `drive`: it opens on a street one drives. `park`: one leaves the vehicle less than PARK metres
 * away and walks. `walk`: farther than that, on foot only. `service`: by the service ways. `pete`: with his hook, his
 * poncho or his hands. `sealed`: shut on purpose, and the plan says why. `none`: no way at all.
 */
export type Access = 'drive' | 'park' | 'walk' | 'service' | 'pete' | 'sealed' | 'none';
export const ACCESS: Access[] = ['drive', 'park', 'walk', 'service', 'pete', 'sealed', 'none'];
/** m one accepts to walk from where the vehicle is left; and m at most for what is delivered by the crate. */
export const PARK = 80, SUPPLY = 45;
/** Kinds of buildings that live on what a vehicle brings. */
export const SUPPLIED = new Set(['shop', 'hall', 'market', 'workshop', 'depot', 'inn', 'garage', 'factory', 'station', 'warehouse', 'bakery', 'farm', 'greenhouse']);
export interface Report {
  nodes: number; edges: number; loops: number;
  /** m of ways, by kind. */
  lengths: Record<string, number>;
  buildings: number; lived: number;
  /** How many buildings each kind of person reaches. */
  reach: Record<string, number>;
  /** How many doors by the way one gets to them; and the same for the lived ones only. */
  access: Record<Access, number>; accessLived: Record<Access, number>;
  /** m on foot from a gate to the farthest door, to the median one; from a door to the nearest way up or down. */
  farthest: number; median: number; climbMax: number; climbMedian: number;
  /** Ways up and down that touch each level. */
  levels: { id: string; name: string; y: number; ups: number; doors: number }[];
  faults: Fault[];
}

const rnd = (n: number, salt: number): number => { const v = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453; return v - Math.floor(v); };
const TOL_Y = 1.8; // m: two ways meet if their heights do
const STEP = 2.5; // m between two points of a way, once traced

/** A line in space with its lengths, to walk along. */
class Trace {
  readonly at: number[] = [0];
  constructor(readonly points: number[][]) { for (let k = 1; k < points.length; k++) this.at.push(this.at[k - 1] + Math.hypot(points[k][0] - points[k - 1][0], points[k][1] - points[k - 1][1])); }
  get length(): number { return this.at[this.at.length - 1]; }
  /** x, z, y, and the heading (x, z) at `s` metres. */
  point(s: number): [number, number, number, number, number] {
    const { at, points } = this;
    let k = 0;
    while (k < at.length - 2 && at[k + 1] < s) k++;
    const a = points[k], b = points[Math.min(points.length - 1, k + 1)], span = at[k + 1] - at[k] || 1, t = Math.max(0, Math.min(1, (s - at[k]) / span)), dx = (b[0] - a[0]) / span, dz = (b[1] - a[1]) / span;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, dx, dz];
  }
  /** The closest place of the line to a point: where along it, how far on the flat, and how much higher the line is. */
  nearest(x: number, z: number, y: number): { s: number; gap: number; rise: number } {
    const { at, points } = this;
    let best = { s: 0, gap: Infinity, rise: 0 };
    for (let k = 0; k + 1 < points.length; k++) {
      const a = points[k], b = points[k + 1], bx = b[0] - a[0], bz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * bx + (z - a[1]) * bz) / (bx * bx + bz * bz || 1))), gap = Math.hypot(x - a[0] - t * bx, z - a[1] - t * bz), rise = a[2] + (b[2] - a[2]) * t - y;
      // Of two places as close on the flat, the one at the right height: terraces are stacked.
      if (Math.abs(rise) <= TOL_Y ? gap < best.gap || Math.abs(best.rise) > TOL_Y : gap < best.gap && Math.abs(best.rise) > TOL_Y) best = { s: at[k] + t * (at[k + 1] - at[k]), gap, rise };
    }
    return best;
  }
  /** m along the line of the place closest to a point, looking from `from` on: the points of a bent way are on it, in order. */
  along(x: number, z: number, from = 0): number {
    const { at, points } = this;
    let best = from, least = Infinity;
    for (let k = 0; k + 1 < points.length; k++) {
      if (at[k + 1] < from) continue;
      const a = points[k], b = points[k + 1], bx = b[0] - a[0], bz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * bx + (z - a[1]) * bz) / (bx * bx + bz * bz || 1))), gap = Math.hypot(x - a[0] - t * bx, z - a[1] - t * bz);
      if (gap < least - 1e-6) { least = gap; best = at[k] + t * (at[k + 1] - at[k]); }
      if (least < 0.05 && at[k] > best + 20) break;
    }
    return Math.max(from, best);
  }
  /** Whether the line passes within `reach` metres of a point, between two heights. */
  passes(x: number, z: number, low: number, high: number, reach: number): boolean {
    const { points } = this;
    for (let k = 0; k + 1 < points.length; k++) {
      const a = points[k], b = points[k + 1];
      if (Math.max(a[2], b[2]) < low || Math.min(a[2], b[2]) > high) continue;
      const bx = b[0] - a[0], bz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * bx + (z - a[1]) * bz) / (bx * bx + bz * bz || 1)));
      if (Math.hypot(x - a[0] - t * bx, z - a[1] - t * bz) < reach) return true;
    }
    return false;
  }
  slice(from: number, to: number): number[][] {
    const out = [this.point(from).slice(0, 3)];
    for (let k = 0; k < this.at.length; k++) if (this.at[k] > from + 0.05 && this.at[k] < to - 0.05) out.push(this.points[k].slice(0, 3));
    out.push(this.point(to).slice(0, 3));
    return out;
  }
}

/** The most a way climbs along itself. Beyond it the ground is cut above and filled below, as a road is made. */
/** The same line with a point every so many metres at most: a straight street still follows its ground. */
const dense = (points: readonly number[][], every: number): number[][] => { const out: number[][] = [points[0]]; for (let k = 1; k < points.length; k++) { const a = points[k - 1], b = points[k], parts = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / every)); for (let n = 1; n <= parts; n++) out.push([a[0] + ((b[0] - a[0]) * n) / parts, a[1] + ((b[1] - a[1]) * n) / parts]); } return out; };
const climbOf = (way: Way): number => (way.kind === 'stair' ? 0.7 : way.kind === 'ramp' ? 0.2 : way.who === 'foot' || way.who === 'staff' ? 0.2 : way.kind === 'road' ? 0.075 : way.kind === 'street' ? 0.1 : 0.125);

/**
 * Gives the streets of a town their long profile. The widest decide: each is eased where the land climbs faster
 * than a way may, then the narrower ones take the height of any wider roadway they stand on and are eased between.
 * `laid` is in the order the ground takes them (the last one wins); `held` are heights given by hand (the ends of a bridge).
 */
function ease(laid: { way: Way; line: number[][] }[], at: (x: number, z: number) => number, held: number[][] = []): void {
  const SIDE = 4, cells = new Map<number, [number, number][]>(), key = (x: number, z: number) => (Math.floor(z / SIDE) + 32768) * 65536 + Math.floor(x / SIDE) + 32768;
  for (let w = laid.length - 1; w >= 0; w--) {
    const { way } = laid[w], climb = climbOf(way), coarse = laid[w].line, line: number[][] = [coarse[0]];
    // Finer where it comes to a wider roadway: the height changes there within a couple of metres.
    const close = (x: number, z: number): boolean => { for (let dz = -2 * SIDE; dz <= 2 * SIDE; dz += SIDE) for (let dx = -2 * SIDE; dx <= 2 * SIDE; dx += SIDE) if (cells.has(key(x + dx, z + dz))) return true; return false; };
    for (let i = 0; i + 1 < coarse.length; i++) {
      const p = coarse[i], q = coarse[i + 1], parts = close(p[0], p[1]) || close(q[0], q[1]) ? Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.25)) : 1;
      for (let k = 1; k < parts; k++) { const t = k / parts, x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t; line.push([x, z, at(x, z)]); }
      line.push(q);
    }
    laid[w].line = line;
    const n = line.length, fixed = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const [x, z] = line[i];
      for (const [hx, hz, hy] of held) if (Math.hypot(hx - x, hz - z) < 5) { line[i][2] = hy; fixed[i] = 1; }
      if (fixed[i]) continue;
      // The roadway it stands on or comes up to, if any: of those, the one the ground gives the last word to.
      // Its bank is held too: a crossing is a landing, and the slope starts past it.
      let master = -1, level = 0;
      for (let dz = -3 * SIDE; dz <= 3 * SIDE; dz += SIDE) for (let dx = -3 * SIDE; dx <= 3 * SIDE; dx += SIDE) for (const [o, m] of cells.get(key(x + dx, z + dz)) ?? []) {
        if (o <= master) continue;
        const other = laid[o].line, reach = (laid[o].way.half ?? 1.6) + 3;
        for (const k of [m - 1, m]) {
          if (k < 0 || k + 1 >= other.length) continue;
          const p = other[k], q = other[k + 1], ex = q[0] - p[0], ez = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * ex + (z - p[1]) * ez) / (ex * ex + ez * ez || 1)));
          if (Math.hypot(x - p[0] - t * ex, z - p[1] - t * ez) < reach) { master = o; level = p[2] + (q[2] - p[2]) * t; }
        }
      }
      if (master >= 0) { line[i][2] = level; fixed[i] = 1; }
    }
    const most = Array.from({ length: n - 1 }, (_, i) => climb * Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]));
    for (let sweep = 0; sweep < 300; sweep++) {
      let worst = 0;
      for (let step = 0; step < n - 1; step++) {
        const i = sweep % 2 ? n - 2 - step : step, rise = line[i + 1][2] - line[i][2], over = Math.abs(rise) - most[i];
        if (over <= 0 || (fixed[i] && fixed[i + 1])) continue;
        worst = Math.max(worst, over);
        const move = Math.sign(rise) * over, share = fixed[i] ? 0 : fixed[i + 1] ? 1 : 0.5;
        line[i][2] += move * share; line[i + 1][2] -= move * (1 - share);
      }
      if (worst < 0.01) break;
    }
    line.forEach(([x, z], m) => { const k = key(x, z), cell = cells.get(k); if (cell) cell.push([w, m]); else cells.set(k, [[w, m]]); });
  }
}

export class City {
  readonly patch: Patch;
  nodes: Node[] = [];
  edges: Edge[] = [];
  buildings: Built[] = [];
  /** What the streets leave between them. */
  blocks: Block[] = [];
  /** The ways as they lie on the ground, in the order of the plan. */
  traces: Trace[] = [];
  faults: Fault[] = [];
  private readonly lines = new Lines(32);
  private readonly along: number[][] = [];
  /** The last place asked, and the pad it stands on: the colour is asked right after the height. */
  private last = { x: NaN, z: NaN, pad: -1, k: 0 };
  /** Squares of 64 m its cut ground reaches: where the land is to stay fine however far one looks from. */
  private readonly cut = new Set<number>();
  private order: { line: number; gap: number; k: number }[] = [];
  /** The land before the town, when the plan has one; and its streets as they lie on it, the narrow ones first. */
  readonly land: Land | null;
  private readonly streets = new Lines(32);
  private readonly streetHalf: number[] = [];
  private readonly streetKind: string[] = [];
  /** The lots: the ground each house of a town on a slope levels for itself, at the height its plan gives it. By squares of 16 m. */
  private readonly lots = new Map<number, { x: number; z: number; fx: number; fz: number; hw: number; hd: number; front: number; y: number; round: boolean }[]>();

  constructor(readonly plan: CityPlan) {
    this.land = plan.site ? new Land(plan.site, plan.x, plan.z) : null;
    if (this.land) {
      const laid = [...plan.ways].filter((way) => GROUNDED.has(way.kind) && !way.points.some((p) => p.length > 2)).sort((a, b) => (a.half ?? 1.6) - (b.half ?? 1.6)).map((way) => ({ way, line: (way.straight ? dense(way.points, 5) : bend(way.points, 5)).map(([x, z]) => [x, z, this.land!.at(x, z)]) }));
      ease(laid, (x, z) => this.land!.at(x, z), plan.ways.filter((way) => way.points.some((p) => p.length > 2)).flatMap((way) => [way.points[0], way.points[way.points.length - 1]]).filter((p) => p.length > 2));
      for (const { way, line } of laid) { const half = way.half ?? 1.6; this.streets.add(line, half + 14); this.streetHalf.push(half); this.streetKind.push(way.kind); }
    }
    if (this.land) for (const b of plan.buildings) {
      // Not what the sand covers, nor what stands on legs: those leave the ground as it is.
      if (b.y === undefined || b.kind === 'buried' || b.kind === 'pier' || SPANNING.has(b.kind)) continue;
      const fx = Math.sin(b.turn), fz = Math.cos(b.turn), front = b.door ? clamp((b.door[0] - b.x) * fx + (b.door[1] - b.z) * fz - b.d / 2, 0, 9) + 0.6 : 0.6, lot = { x: b.x, z: b.z, fx, fz, hw: b.w / 2, hd: b.d / 2, front, y: b.y, round: ROUND.has(b.kind) }, reach = Math.hypot(lot.hw, lot.hd + front) + 6.5;
      for (let j = Math.floor((b.z - reach) / 16); j <= Math.floor((b.z + reach) / 16); j++) for (let i = Math.floor((b.x - reach) / 16); i <= Math.floor((b.x + reach) / 16); i++) { const key = (j + 4096) * 8192 + i + 4096, cell = this.lots.get(key); if (cell) cell.push(lot); else this.lots.set(key, [lot]); }
    }
    for (const pad of plan.pads) {
      const cut = Math.min(pad.cut ?? 2.2, pad.fill ?? 2.2);
      this.lines.add(pad.points, pad.half + Math.min(70, 190 / cut));
      const at = [0];
      for (let k = 1; k < pad.points.length; k++) at.push(at[k - 1] + Math.hypot(pad.points[k][0] - pad.points[k - 1][0], pad.points[k][1] - pad.points[k - 1][1]));
      this.along.push(at);
      const reach = pad.half + 22;
      for (let k = 0; k + 1 < pad.points.length; k++) {
        const [ax, az] = pad.points[k], [bx, bz] = pad.points[k + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 24));
        for (let s = 0; s <= n; s++) { const x = ax + ((bx - ax) * s) / n, z = az + ((bz - az) * s) / n; for (let j = Math.floor((z - reach) / 64); j <= Math.floor((z + reach) / 64); j++) for (let i = Math.floor((x - reach) / 64); i <= Math.floor((x + reach) / 64); i++) this.cut.add((j + 4096) * 8192 + i + 4096); }
      }
    }
    const probe = { y: 0, rock: 0, salt: 0, gravel: 0, heat: 0, asphalt: 0, dirt: 0 };
    this.patch = { x: plan.x, z: plan.z, r: plan.radius, lay: (x, z, s) => this.lay(x, z, s), held: (x, z) => { probe.y = 0; this.lay(x, z, probe); return this.last.pad !== -1 ? probe.y : NaN; } };
  }

  /** The pads, one after the other in the order of the plan: each cuts the rock above it and walls the drop under it. */
  private lay(x: number, z: number, s: Sample): void {
    const { order, land } = this, { pads } = this.plan;
    let paved = false;
    if (land) {
      const m = land.share(x, z, this.plan.radius);
      if (m > 0) {
        const steep = land.steep(x, z), rock = smoothstep(0.5, 1.1, steep);
        s.y = lerp(s.y, land.at(x, z), m); s.rock = lerp(s.rock, rock, m); s.gravel = lerp(s.gravel, 0.35 * (1 - rock), m); s.salt *= 1 - m;
      }
      // Each house levels its lot: cut into the hill behind, built up in front. The streets, laid after, keep the last word.
      const lots = this.lots.get((Math.floor(z / 16) + 4096) * 8192 + Math.floor(x / 16) + 4096);
      if (lots) for (const lot of lots) {
        const dx = x - lot.x, dz = z - lot.z, u = dx * lot.fz - dz * lot.fx, v = dx * lot.fx + dz * lot.fz, d = lot.round ? Math.max(0, Math.hypot(u, v) - lot.hw) : Math.hypot(Math.max(0, Math.abs(u) - lot.hw), Math.max(0, v > 0 ? v - lot.hd - lot.front : -v - lot.hd));
        if (d >= 6.3) continue;
        s.y = lerp(lot.y, s.y, smoothstep(0.3, 0.3 + clamp(1.6 * Math.abs(lot.y - s.y), 1.2, 6), d));
      }
      order.length = 0;
      for (const near of this.streets.near(x, z)) { let i = order.length; order.push({ line: near.line, gap: near.gap, k: near.k }); while (i > 0 && order[i - 1].line > order[i].line) { const swap = order[i]; order[i] = order[i - 1]; order[i - 1] = swap; i--; } }
      for (const near of order) {
        const half = this.streetHalf[near.line], level = carried(this.streets.lines[near.line], near.k, 2), gap = Math.abs(near.gap), bank = clamp(2 * Math.abs(level - s.y), 2.5, 12), t = smoothstep(half + 0.4, half + 0.4 + bank, gap);
        s.y = lerp(level, s.y, t);
        if (gap < half) { paved = true; const kind = this.streetKind[near.line]; s.rock = 0.1; s.gravel = kind === 'road' ? 0.2 : 0.6; s.asphalt = kind === 'road' ? 1 : 0; s.dirt = kind === 'road' ? 0 : 0.35; }
      }
    }
    order.length = 0;
    for (const near of this.lines.near(x, z)) { let i = order.length; order.push({ line: near.line, gap: near.gap, k: near.k }); while (i > 0 && order[i - 1].line > order[i].line) { const swap = order[i]; order[i] = order[i - 1]; order[i - 1] = swap; i--; } }
    let on = -1, k = 0;
    for (const near of order) {
      const pad = pads[near.line], d = Math.abs(near.gap) - pad.half, y = carried(pad.points, near.k, 2);
      if (d <= 0) { s.y = y; on = near.line; k = near.k; s.rock = 0.15; s.gravel = 0.7; s.asphalt = 0; s.dirt = pad.kind === 'floor' || pad.kind === 'yard' ? 0.5 : 0.1; continue; }
      const high = pad.open && (near.gap < 0 ? -1 : 1) === pad.open ? y : y + (pad.cut ?? 2.2) * d, low = y - (pad.fill ?? 2.2) * d;
      if (s.y > high) { s.y = high; s.rock = 1; s.gravel = 0; on = -1; } else if (s.y < low) { s.y = low; s.rock = 0.85; s.gravel = 0.1; on = -1; }
    }
    this.last.x = x; this.last.z = z; this.last.pad = on >= 0 ? on : paved ? -2 : -1; this.last.k = k;
  }

  /** Whether a square of the land (its middle, its side) holds ground cut for the town. */
  covers(x: number, z: number, side: number): boolean {
    const half = side / 2, { plan } = this;
    if (Math.abs(x - plan.x) > plan.radius + half || Math.abs(z - plan.z) > plan.radius + half) return false;
    if (side > 600) return true;
    if (this.land) return Math.hypot(x - plan.x, z - plan.z) < plan.radius - (plan.site!.blend ?? 300) * 0.5 + half;
    for (let j = Math.floor((z - half) / 64); j <= Math.floor((z + half - 0.01) / 64); j++) for (let i = Math.floor((x - half) / 64); i <= Math.floor((x + half - 0.01) / 64); i++) if (this.cut.has((j + 4096) * 8192 + i + 4096)) return true;
    return false;
  }

  /** Which pad one stands on, and how far along it: -1 on bare ground. */
  padAt(x: number, z: number): { pad: number; along: number } {
    if (x !== this.last.x || z !== this.last.z) this.lay(x, z, { y: 0, rock: 0, salt: 0, gravel: 0, heat: 0, asphalt: 0, dirt: 0 });
    const { pad, k } = this.last;
    if (pad < 0) return { pad, along: 0 };
    const at = this.along[pad], i = Math.min(at.length - 2, Math.floor(k));
    return { pad, along: at[i] + (k - i) * (at[i + 1] - at[i]) };
  }

  /** The ways laid on the ground, joined where they meet, the houses drawn and their doors put on a way. */
  settle(world: World): this {
    const { plan } = this, ground = (x: number, z: number) => world.height(x, z);
    this.faults = [];
    const bent = (way: Way): number[][] => (this.land && !way.straight && GROUNDED.has(way.kind) && way.points.every((p) => p.length < 3) ? bend(way.points, 5) : way.points);
    this.traces = plan.ways.map((way) => {
      const out: number[][] = [], points = bent(way);
      for (let k = 0; k + 1 < points.length; k++) {
        const a = points[k], b = points[k + 1], parts = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP)), held = a.length > 2 && b.length > 2;
        for (let n = k ? 1 : 0; n <= parts; n++) { const t = n / parts, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; out.push([x, z, held ? a[2] + (b[2] - a[2]) * t : n === 0 && a.length > 2 ? a[2] : n === parts && b.length > 2 ? b[2] : ground(x, z)]); }
      }
      return new Trace(out);
    });

    // Which ways pass near a place: a town of a thousand lanes cannot read them all for every door.
    const CELL = 48, cells = new Map<number, number[]>(), cellOf = (i: number, j: number) => (i + 4096) * 8192 + (j + 4096);
    this.traces.forEach((trace, w) => {
      let last = -1;
      for (const p of trace.points) { const key = cellOf(Math.floor(p[0] / CELL), Math.floor(p[1] / CELL)); if (key === last) continue; last = key; const list = cells.get(key); if (!list) cells.set(key, [w]); else if (list[list.length - 1] !== w) list.push(w); }
    });
    const waysNear = (x: number, z: number, reach: number): number[] => {
      const out: number[] = [], i0 = Math.floor((x - reach) / CELL), i1 = Math.floor((x + reach) / CELL), j0 = Math.floor((z - reach) / CELL), j1 = Math.floor((z + reach) / CELL);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const list = cells.get(cellOf(i, j)); if (list) for (const w of list) if (!out.includes(w)) out.push(w); }
      return out.sort((a, b) => a - b);
    };

    // Where the ways meet: at the points they were drawn with, when another way passes there at the same height.
    interface Cut { way: number; s: number; x: number; z: number; y: number; root: number }
    const cuts: Cut[] = [], root = (i: number): number => { while (cuts[i].root !== i) i = cuts[i].root = cuts[cuts[i].root].root; return i; }, join = (a: number, b: number) => { cuts[root(a)].root = root(b); };
    const cut = (way: number, s: number): number => { const [x, z, y] = way < 0 ? [0, 0, 0] : this.traces[way].point(s); return cuts.push({ way, s, x, z, y, root: cuts.length }) - 1; };
    const meet = (own: number, x: number, z: number, y: number, skip: number, reach = 0): number => {
      let found = 0;
      for (const w of waysNear(x, z, 12 + reach)) {
        if (w === skip) continue;
        const other = plan.ways[w], near = this.traces[w].nearest(x, z, y);
        if (near.gap > (other.half ?? 1.6) + 1.5 + reach || Math.abs(near.rise) > TOL_Y) continue;
        join(own, cut(w, near.s)); found++;
      }
      return found;
    };
    plan.ways.forEach((way, w) => {
      const trace = this.traces[w], curved = bent(way) !== way.points;
      let s = 0;
      way.points.forEach((p, k) => {
        if (curved) s = k === way.points.length - 1 ? trace.length : k ? trace.along(p[0], p[1], s) : 0;
        else if (k) s += Math.hypot(p[0] - way.points[k - 1][0], p[1] - way.points[k - 1][1]);
        const [x, z, y] = trace.point(s), own = cut(w, s);
        meet(own, x, z, y, w);
      });
    });
    const stops = new Map<number, [Lift, number]>();
    for (const lift of plan.lifts) lift.stops.forEach(([x, z, y], k) => {
      const own = cuts.push({ way: -1, s: 0, x, z, y, root: cuts.length }) - 1;
      stops.set(own, [lift, k]);
      if (!meet(own, x, z, y, -1, 2.5)) this.faults.push({ kind: 'stop', text: `${lift.name} : l’arrêt ${lift.stops[k][3] ?? k + 1} ne donne sur aucun chemin`, x, z });
    });
    // Two cuts of a way less than a metre apart are the same place.
    const byWay = plan.ways.map((_, w) => cuts.map((c, i) => [c, i] as const).filter(([c]) => c.way === w).sort((a, b) => a[0].s - b[0].s));
    for (const list of byWay) for (let k = 1; k < list.length; k++) if (list[k][0].s - list[k - 1][0].s < 1) join(list[k][1], list[k - 1][1]);
    const ids = new Map<number, number>();
    this.nodes = [];
    const nodeOf = (i: number): number => {
      const r = root(i);
      let id = ids.get(r);
      if (id === undefined) { ids.set(r, id = this.nodes.length); const all = cuts.filter((_, j) => root(j) === r); this.nodes.push({ id, x: all.reduce((sum, c) => sum + c.x, 0) / all.length, z: all.reduce((sum, c) => sum + c.z, 0) / all.length, y: all.reduce((sum, c) => sum + c.y, 0) / all.length, degree: 0 }); }
      return id;
    };
    this.edges = [];
    const add = (edge: Omit<Edge, 'id'>) => { this.edges.push({ ...edge, id: this.edges.length }); this.nodes[edge.a].degree++; this.nodes[edge.b].degree++; };
    /** Where each way is cut, and the piece that starts there. */
    const pieces: { s: number; edge: number }[][] = plan.ways.map(() => []);
    byWay.forEach((list, w) => {
      const way = plan.ways[w], trace = this.traces[w];
      for (let k = 0; k + 1 < list.length; k++) {
        const a = nodeOf(list[k][1]), b = nodeOf(list[k + 1][1]), from = list[k][0].s, to = list[k + 1][0].s;
        if (a === b) continue;
        const line = trace.slice(from, to);
        let length = 0, grade = 0;
        for (let n = 1; n < line.length; n++) { const run = Math.hypot(line[n][0] - line[n - 1][0], line[n][1] - line[n - 1][1]), rise = line[n][2] - line[n - 1][2]; length += Math.hypot(run, rise); if (run > 0.5) grade = Math.max(grade, Math.abs(rise) / run); }
        pieces[w].push({ s: from, edge: this.edges.length });
        add({ a, b, way, kind: way.kind, who: way.who, length, line, grade });
      }
    });
    for (const [own, [lift, k]] of stops) {
      this.nodes[nodeOf(own)].stop = lift;
      if (!k) continue;
      const before = [...stops].find(([, [l, n]]) => l === lift && n === k - 1)![0], a = lift.stops[k - 1], b = lift.stops[k];
      add({ a: nodeOf(before), b: nodeOf(own), lift, kind: lift.kind, who: lift.who, length: Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), line: [a.slice(0, 3) as number[], b.slice(0, 3) as number[]], grade: 0 });
    }
    for (const gate of plan.gates) {
      let best = -1, least = 25;
      for (const node of this.nodes) { const gap = Math.hypot(node.x - gate.x, node.z - gate.z); if (gap < least) { least = gap; best = node.id; } }
      if (best < 0) this.faults.push({ kind: 'gate', text: `${gate.name} : aucun chemin n’y arrive`, x: gate.x, z: gate.z }); else this.nodes[best].gate = gate;
    }

    this.blocks = blocksOf(this.nodes, this.edges.filter((edge) => edge.way && GROUNDED.has(edge.kind) && edge.who !== 'pete' && edge.who !== 'staff'));
    // Its quarter: the one most of its outline says, read a few metres inside it (a long bent block has its middle outside itself).
    for (const block of this.blocks) {
      const pts = block.points, n = pts.length, votes = new Map<string, number>();
      let turn = 0;
      for (let i = 0, j = n - 1; i < n; j = i++) turn += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
      const side = turn > 0 ? 1 : -1;
      for (let i = 0; i < n; i += Math.max(1, Math.floor(n / 28))) {
        const a = pts[i], b = pts[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (a[0] + b[0]) / 2 - side * ((b[1] - a[1]) / l) * 7, z = (a[1] + b[1]) / 2 + side * ((b[0] - a[0]) / l) * 7;
        const d = plan.districts.find((d) => inside(d.points, x, z))?.id;
        if (d) votes.set(d, (votes.get(d) ?? 0) + 1);
      }
      let most = 0;
      for (const [d, v] of votes) if (v > most) { most = v; block.district = d; }
    }

    // The houses: those of the rows, drawn from the seed, then those placed by hand.
    const rails = plan.lifts.map((lift) => new Trace(lift.stops.map(([x, z, y]) => [x, z, y])));
    const drawn: (Building & { row?: Row; way: number; s: number })[] = [];
    plan.rows.forEach((row, r) => {
      const w = plan.ways.findIndex((way) => way.id === row.along);
      if (w < 0) { this.faults.push({ kind: 'row', text: `Rangée ${r} : le chemin ${row.along} n’existe pas`, x: plan.x, z: plan.z }); return; }
      const trace = this.traces[w], to = Math.min(trace.length, row.to ?? trace.length);
      for (let s = Math.max(0, row.from ?? 0), n = 0; ; n++) {
        const key = plan.seed + r * 977 + n * 13, front = row.front[0] + (row.front[1] - row.front[0]) * rnd(key, 1);
        if (s + front > to) break;
        const mid = s + front / 2, [x, z, y, dx, dz] = trace.point(mid), nx = -dz * row.side, nz = dx * row.side, depth = row.depth, cx = x + nx * (row.setback + depth / 2), cz = z + nz * (row.setback + depth / 2);
        s += front + (rnd(key, 5) < 0.12 ? 2.4 : 0);
        if (rnd(key, 2) < (row.gaps ?? 0.06)) continue;
        // On the level of its street, and nothing but rock behind: a house does not hang over the drop, nor block another way.
        const back = ground(x + nx * (row.setback + depth - 0.5), z + nz * (row.setback + depth - 0.5)), ahead = ground(x + nx * (row.setback + 0.6), z + nz * (row.setback + 0.6));
        if (Math.abs(ahead - y) > 1.2 || (row.dug ? back < y - 1.2 : Math.abs(back - y) > 1.2)) continue;
        const reachOf = Math.hypot(front, depth) / 2 + 1;
        if (waysNear(cx, cz, reachOf + 8).some((o) => o !== w && this.traces[o].passes(cx, cz, y - 2.5, y + 7, reachOf - 1 + (plan.ways[o].half ?? 1.6)))) continue;
        if (rails.some((rail) => rail.passes(cx, cz, y - 6, y + 12, reachOf + 2))) continue;
        // Clear of what was put down by hand: by its true footprint, a ship is long and thin.
        if (plan.buildings.some((b) => { const fx = Math.sin(b.turn), fz = Math.cos(b.turn), dx = cx - b.x, dz = cz - b.z; return Math.hypot(Math.max(0, Math.abs(dx * fz - dz * fx) - b.w / 2), Math.max(0, Math.abs(dx * fx + dz * fz) - b.d / 2)) < reachOf; })) continue;
        const floors = row.floors[0] + Math.floor(rnd(key, 3) * (row.floors[1] - row.floors[0] + 1));
        drawn.push({ kind: row.kind, x: cx, z: cz, w: front - 0.3, d: depth, h: floors * 3.1 + 0.8, turn: Math.atan2(-nx, -nz), y, door: [x + nx * row.setback, z + nz * row.setback], state: row.state ?? (rnd(key, 4) < (row.lived ?? 0.3) ? 'lived' : 'empty'), why: row.why, district: row.district, age: row.age, row, way: w, s: mid });
      }
    });
    for (const b of plan.buildings) {
      const fx = Math.sin(b.turn), fz = Math.cos(b.turn), door = b.door ?? [b.x + fx * (b.d / 2), b.z + fz * (b.d / 2)], lie = b.y ?? ground(b.x, b.z);
      let way = -1, s = 0, least = 14;
      // On a slope a street is banked up or cut in: a house not yet given its height takes the street's, a floor higher or lower.
      const most = this.land && b.y === undefined ? 4.5 : TOL_Y;
      for (const w of waysNear(door[0], door[1], 14)) { const near = this.traces[w].nearest(door[0], door[1], door[2] ?? (this.land ? ground(door[0], door[1]) : lie)); if (near.gap < least && Math.abs(near.rise) <= most) { least = near.gap; way = w; s = near.s; } }
      // On a slope a house stands at the level of its street: it is cut into the hill behind and built up in front.
      const y = b.y ?? (this.land && way >= 0 ? this.traces[way].point(s)[2] : lie);
      drawn.push({ ...b, y, door, way, s });
      // Put down by hand, it may stand across a street: the rows look before they build, a hand does not.
      const short = Math.min(b.w, b.d) / 2, long = Math.max(b.w, b.d) / 2 - short, ax = b.w > b.d ? fz : fx, az = b.w > b.d ? -fx : fz;
      const steps = Math.max(1, Math.ceil(long / short)), spots = Array.from({ length: 2 * steps + 1 }, (_, k) => ((k - steps) / steps) * long);
      const hit = waysNear(b.x, b.z, long + short + 4).find((o) => GROUNDED.has(plan.ways[o].kind) && spots.some((t) => this.traces[o].passes(b.x + ax * t, b.z + az * t, y - 1.5, y + b.h, short - 0.4))), under = hit === undefined ? undefined : plan.ways[hit];
      if (under && !SPANNING.has(b.kind)) this.faults.push({ kind: 'block', text: `${b.name ?? b.kind} : posé en travers de ${under.name ?? under.id}`, x: b.x, z: b.z });
    }

    // Who gets where, from the gates.
    const sets: Who[][] = [['car'], ['car', 'foot'], ['car', 'foot', 'staff'], ['car', 'foot', 'staff', 'pete']], reached = sets.map((set) => this.flood(set, this.nodes.filter((node) => node.gate && (set.length > 1 || node.gate.who === 'car')).map((node) => node.id)));
    // Where a vehicle can be left: any crossing it gets to. From there one walks.
    const parked = this.walk(this.nodes.filter((node) => reached[0][node.id]).map((node) => node.id));
    const far = this.walk(this.nodes.filter((node) => node.gate).map((node) => node.id)), climb = this.walk(this.edges.filter((edge) => VERTICAL.has(edge.kind) && (edge.who === 'foot' || edge.who === 'car')).flatMap((edge) => [edge.a, edge.b]));
    this.buildings = drawn.map(({ way, s, row, ...b }) => {
      const list = way < 0 ? [] : pieces[way];
      let piece = -1;
      for (const one of list) if (one.s <= s + 0.01) piece = one.edge;
      if (piece < 0 && list.length) piece = list[0].edge;
      const edge = this.edges[piece], door = b.door!, doorY = way < 0 ? door[2] ?? b.y! : this.traces[way].point(s)[2];
      const at = edge ? Math.max(0, Math.min(edge.length, s - list.find((one) => one.edge === piece)!.s)) : 0, by = (dist: Float64Array) => (edge ? Math.min(dist[edge.a] + at, dist[edge.b] + edge.length - at) : Infinity);
      // A door is reached by those who may take ITS piece of way, not by those who only get to one end of it:
      // a lane fifty metres long that starts on a boulevard is still a lane.
      const level = edge ? reached.findIndex((set, k) => sets[k].includes(edge.who) && (set[edge.a] || set[edge.b])) : -1, reach: Built['reach'] = level < 0 ? 'none' : WHO[level];
      const state = b.state ?? 'empty', park = reach === 'car' ? 0 : reach === 'foot' ? by(parked) : Infinity;
      const access: Access = state === 'sealed' || state === 'ruin' || FURNITURE.has(b.kind) ? 'sealed' : reach === 'car' ? 'drive' : reach === 'foot' ? (park <= PARK ? 'park' : 'walk') : reach === 'staff' ? 'service' : reach;
      const gap = way < 0 ? 0 : Math.hypot(door[0] - this.traces[way].point(s)[0], door[1] - this.traces[way].point(s)[1]);
      return { ...b, y: b.y!, state, row, doorAt: [door[0], door[1], doorY], edge: piece, at, reach, access, park, gap, step: ground(door[0], door[1]) - doorY, far: by(far), climb: by(climb) };
    });
    for (const b of this.buildings) {
      if (FURNITURE.has(b.kind)) continue;
      if (b.state === 'sealed' || b.state === 'ruin') { if (b.reach === 'none' && !b.why && b.state === 'sealed') this.faults.push({ kind: 'door', text: `${b.name ?? b.kind} : condamné sans raison donnée`, x: b.x, z: b.z }); continue; }
      if (b.reach !== 'car' && b.reach !== 'foot') this.faults.push({ kind: 'door', text: `${b.name ?? b.kind}${b.district ? ` (${b.district})` : ''} : ${b.reach === 'none' ? 'aucun chemin jusqu’à sa porte' : b.reach === 'staff' ? 'seulement par les accès de service' : 'seulement avec les outils de Pete'}`, x: b.x, z: b.z });
    }
    // The last metres, and what must be supplied. Said as remarks: a town may choose a market one only walks to.
    for (const b of this.buildings) {
      if (b.access !== 'drive' && b.access !== 'park' && b.access !== 'walk') continue;
      if (Math.abs(b.step) > 0.6) this.faults.push({ kind: 'step', text: `${b.name ?? b.kind}${b.district ? ` (${b.district})` : ''} : seuil ${b.step > 0 ? 'plus haut' : 'plus bas'} que sa rue de ${Math.abs(b.step).toFixed(1)} m`, x: b.x, z: b.z });
      if (b.state !== 'empty' && SUPPLIED.has(b.kind) && b.park > SUPPLY) this.faults.push({ kind: 'supply', text: `${b.name ?? b.kind}${b.district ? ` (${b.district})` : ''} : à ${Math.round(b.park)} m du premier endroit où un véhicule s’arrête`, x: b.x, z: b.z });
    }
    // What leads nowhere, what is too steep, what no gate reaches.
    const used = new Set(this.buildings.map((b) => b.edge));
    for (const edge of this.edges) {
      const steep = edge.kind === 'stair' ? 0.9 : edge.kind === 'ladder' || edge.who === 'pete' || edge.lift ? Infinity : edge.who === 'car' ? 0.17 : 0.3;
      if (edge.grade > steep) this.faults.push({ kind: 'steep', text: `${edge.way?.name ?? edge.way?.id} : ${Math.round(edge.grade * 100)} % au plus raide (${edge.kind})`, x: edge.line[0][0], z: edge.line[0][1] });
      if (edge.who !== 'pete' && !reached[2][edge.a] && !reached[2][edge.b]) this.faults.push({ kind: 'island', text: `${edge.way?.name ?? edge.way?.id ?? edge.lift?.name} : relié à aucune porte de la ville`, x: edge.line[0][0], z: edge.line[0][1] });
      for (const end of [edge.a, edge.b]) { const node = this.nodes[end]; if (node.degree === 1 && !node.gate && !node.stop && !edge.way?.end && !used.has(edge.id) && edge.who !== 'pete' && edge.length > 50) this.faults.push({ kind: 'end', text: `${edge.way?.name ?? edge.way?.id} : impasse de ${Math.round(edge.length)} m qui ne mène à rien`, x: node.x, z: node.z }); }
    }
    return this;
  }

  /** The nodes one reaches from some of them, by the ways of those people. */
  flood(who: Who[], from: number[]): Uint8Array {
    const seen = new Uint8Array(this.nodes.length), next = this.neighbours(who), queue = [...from];
    for (const id of from) seen[id] = 1;
    while (queue.length) { const id = queue.pop()!; for (const [other] of next[id]) if (!seen[other]) { seen[other] = 1; queue.push(other); } }
    return seen;
  }

  private neighbours(who: Who[]): [node: number, length: number, edge: number][][] {
    const next: [number, number, number][][] = this.nodes.map(() => []);
    for (const edge of this.edges) if (who.includes(edge.who)) { next[edge.a].push([edge.b, edge.length, edge.id]); next[edge.b].push([edge.a, edge.length, edge.id]); }
    return next;
  }

  /** m on foot from the nearest of some nodes to every node, as someone who lives there walks. */
  walk(from: number[], who: Who[] = ['car', 'foot']): Float64Array {
    const dist = new Float64Array(this.nodes.length).fill(Infinity), next = this.neighbours(who), open = [...new Set(from)];
    for (const id of open) dist[id] = 0;
    while (open.length) {
      let best = 0;
      for (let k = 1; k < open.length; k++) if (dist[open[k]] < dist[open[best]]) best = k;
      const id = open.splice(best, 1)[0];
      for (const [other, length] of next[id]) if (dist[id] + length < dist[other]) { if (dist[other] === Infinity) open.push(other); dist[other] = dist[id] + length; }
    }
    return dist;
  }

  /** The way on foot between two nodes: the pieces to take, in order. Null when there is none. */
  route(from: number, to: number, who: Who[] = ['car', 'foot']): { edges: number[]; length: number } | null {
    const dist = new Float64Array(this.nodes.length).fill(Infinity), by = new Int32Array(this.nodes.length).fill(-1), next = this.neighbours(who), open = [from];
    dist[from] = 0;
    while (open.length) {
      let best = 0;
      for (let k = 1; k < open.length; k++) if (dist[open[k]] < dist[open[best]]) best = k;
      const id = open.splice(best, 1)[0];
      if (id === to) break;
      for (const [other, length, edge] of next[id]) if (dist[id] + length < dist[other]) { if (dist[other] === Infinity) open.push(other); dist[other] = dist[id] + length; by[other] = edge; }
    }
    if (dist[to] === Infinity) return null;
    const edges: number[] = [];
    for (let id = to; id !== from;) { const edge = this.edges[by[id]]; edges.unshift(edge.id); id = edge.a === id ? edge.b : edge.a; }
    return { edges, length: dist[to] };
  }

  report(): Report {
    const { plan, buildings, edges, nodes } = this, lengths: Record<string, number> = {}, reach: Record<string, number> = { car: 0, foot: 0, staff: 0, pete: 0, none: 0 };
    for (const edge of edges) lengths[edge.kind] = (lengths[edge.kind] ?? 0) + edge.length;
    const count = (): Record<Access, number> => ({ drive: 0, park: 0, walk: 0, service: 0, pete: 0, sealed: 0, none: 0 }), access = count(), accessLived = count();
    for (const b of buildings) { reach[b.reach]++; access[b.access]++; if (b.state === 'lived') accessLived[b.access]++; }
    const open = buildings.filter((b) => b.reach === 'car' || b.reach === 'foot'), fars = open.map((b) => b.far).filter(Number.isFinite).sort((a, b) => a - b), climbs = open.map((b) => b.climb).filter(Number.isFinite).sort((a, b) => a - b);
    // Islands of the walked town: one when all holds together.
    const seen = new Uint8Array(nodes.length);
    let parts = 0;
    const walked = edges.filter((edge) => edge.who === 'car' || edge.who === 'foot');
    for (const edge of walked) if (!seen[edge.a]) { parts++; const all = this.flood(['car', 'foot'], [edge.a]); for (let k = 0; k < all.length; k++) if (all[k]) seen[k] = 1; }
    const touched = seen.reduce((sum, v) => sum + v, 0);
    const levels = plan.levels.map((level) => {
      const near = (y: number) => Math.abs(y - level.y) < 4;
      return { id: level.id, name: level.name, y: level.y, ups: walked.filter((edge) => VERTICAL.has(edge.kind) && (near(nodes[edge.a].y) || near(nodes[edge.b].y))).length, doors: buildings.filter((b) => near(b.doorAt[2])).length };
    });
    return { nodes: nodes.length, edges: edges.length, loops: walked.length - touched + parts, lengths, buildings: buildings.length, lived: buildings.filter((b) => b.state === 'lived').length, reach, access, accessLived, farthest: fars[fars.length - 1] ?? 0, median: fars[fars.length >> 1] ?? 0, climbMax: climbs[climbs.length - 1] ?? 0, climbMedian: climbs[climbs.length >> 1] ?? 0, levels, faults: this.faults };
  }
}

export function parseCity(text: string | object): CityPlan {
  const plan = (typeof text === 'string' ? JSON.parse(text) : text) as CityPlan;
  if (plan.version !== 1) throw new Error(`Plan de ville d’une version inconnue : ${plan.version}`);
  for (const key of ['levels', 'districts', 'pads', 'ways', 'spans', 'lifts', 'rows', 'buildings', 'gates', 'sights'] as const) plan[key] ??= [] as never;
  const ids = new Set<string>();
  for (const way of plan.ways) { if (ids.has(way.id)) throw new Error(`Deux chemins portent le nom ${way.id}`); ids.add(way.id); if (way.points.length < 2) throw new Error(`Le chemin ${way.id} n’a qu’un point`); }
  return plan;
}

/** One thing a line: a plan is read and corrected by hand. */
export function writeCity(plan: CityPlan): string {
  const { levels, districts, pads, ways, spans, lifts, rows, buildings, gates, sights, ...head } = plan, list = (name: string, items: unknown[]) => `  "${name}": [${items.length ? `\n${items.map((item) => `    ${JSON.stringify(item)}`).join(',\n')}\n  ` : ''}]`;
  return `{\n${Object.entries(head).map(([key, value]) => `  "${key}": ${JSON.stringify(value)}`).join(',\n')},\n${[list('levels', levels), list('districts', districts), list('pads', pads), list('ways', ways), list('spans', spans), list('lifts', lifts), list('rows', rows), list('buildings', buildings), list('gates', gates), list('sights', sights)].join(',\n')}\n}\n`;
}
