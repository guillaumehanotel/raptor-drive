import { Atlas, type District, distanceSquared, flat, type Kind, type Lane, minor, offset, type Point, POLES, type Rail, type RoadAt, type Segment, type Site, SPACING, square, type Stretch } from './atlas';
import type { Landform } from './biomes';
import type { Feature } from './features';
import { lerp, random, smoothstep } from './noise';
import { Curve, findWay, gradeWay, type Hold, lostStretches, settle, type Taste } from './routes';
import type { Shares } from './themes';

/** Kinds of main road. The bend is how much each one hates to turn. */
const FAMILIES = {
  highway: { width: 12, dirt: false, wear: [0.2, 0.55], bend: 240 }, // two carriageways, straight on
  road: { width: 5.2, dirt: false, wear: [0.24, 0.8], bend: 60 },
  sandy: { width: 5.2, dirt: false, wear: [0.85, 1.15], bend: 45 },
  abandoned: { width: 5.2, dirt: false, wear: [0.8, 1.05], bend: 60 }, // some stretches are gone
  track: { width: 4.6, dirt: true, wear: [0.5, 0.9], bend: 22 }, // a rally stage
} as const;
type Family = keyof typeof FAMILIES;
const FAMILIES_BY_FORM: Record<Landform, [Family, number][]> = {
  plain: [['highway', 0.42], ['road', 0.33], ['abandoned', 0.25]],
  salt: [['highway', 0.45], ['road', 0.55]],
  sand: [['sandy', 0.5], ['road', 0.35], ['abandoned', 0.15]],
  mountain: [['road', 0.62], ['track', 0.38]],
  rocks: [['road', 0.5], ['track', 0.3], ['abandoned', 0.2]],
  plateau: [['road', 0.55], ['track', 0.3], ['abandoned', 0.15]],
};
const ROWS = 20; // places where a road may turn, from one junction to the next
const KNOTS = 48; // heights, from one junction to the next
const GRADE = 0.078;
/** How far a main road strays from its column, and a side road from its row, m. The great shapes stand beyond. */
const MAIN_REACH = 600;
const SIDE_REACH: [number, number] = [-560, 130];

/** The main road of a district, from its junction to the next one north. Distances are from its own junction. */
interface Route {
  width: number; dirt: boolean; wear: number; length: number;
  way: Curve; grade: Curve;
  narrow: [number, number]; // half-widths at both junctions
  stop: number; turnout: number;
  crossing: { kind: Kind; x: number; z: number; offset: number; y: number; skew: number };
  lost: ((d: number) => number) | null;
}
/** A track from one main place to the next: m from the main road, m from the column, m of ground it is laid level across. */
const LINK = { near: 190, far: 900, column: 700, level: 60 };
const CORRIDOR_HOLD = 160;   // m each side of a crossing where the line stays at the crossing's height
const CORRIDOR_GRADE = { rail: 0.026, pipe: 0.13 };
const CORRIDOR_KNOT = 128;   // m between height samples of the line
const BURIED = 13;           // m of ground above the rails from which they run in a tunnel

/**
 * The roads of the worlds shared before generation 3: one north per column of districts, one east per row.
 * Links to these worlds must open the very same place: nothing here changes any more (tools/test-links.mjs).
 */
export class GridAtlas extends Atlas {
  private readonly districts = new Map<string, District>();
  private readonly nodes = new Map<string, Point>();
  private readonly whole = new Map<string, District>();
  private readonly routes = new Map<string, Route>();
  constructor(seed: number, ground: (x: number, z: number) => number, private readonly feature: (i: number, j: number) => Feature | null,
    formAt: (x: number, z: number) => Landform, sharesAt: (x: number, z: number) => Shares) { super(seed, ground, formAt, sharesAt); }

  /** The railway or pipeline running east-west through row j, if any. */
  private corridor(j: number): 'rail' | 'pipe' | null {
    const r = random(j, 7, this.seed * 1000 + 911);
    return r < 0.3 ? 'rail' : r < 0.5 ? 'pipe' : null;
  }

  private family(i: number, j: number): Family {
    if (!i && !j) return 'road';
    let roll = random(i, j, this.seed * 1000 + 300);
    const shares = FAMILIES_BY_FORM[this.formAt(i * SPACING, (j + 0.33) * SPACING)];
    return (shares.find(([, share]) => (roll -= share) < 0) ?? shares[0])[0];
  }

  /** Not every row has a road on its whole length: some districts are only crossed from south to north. */
  private hasSide(i: number, j: number): boolean {
    return (j === 0 && (i === 0 || i === -1)) || random(i, j, this.seed * 1000 + 377) > 0.24;
  }

  private route(i: number, j: number): Route {
    const key = i + ',' + j;
    const known = this.routes.get(key);
    if (known) return known;
    const roll = (n: number) => random(i, j, this.seed * 1000 + 300 + n);
    const start = this.node(i, j), north = this.node(i, j + 1), origin = !i && !j;
    const length = north.z - start.z, family = FAMILIES[this.family(i, j)];
    const step = length / ROWS, rise = length / KNOTS;
    const taste: Taste = { bend: family.bend, grade: GRADE };
    // Clear of the great shape beside the start, the only one that stands near a road.
    const shape = origin ? this.feature(0, 0) : null;
    const ground = (d: number, x: number) => {
      const near = shape ? Math.max(0, shape.radius + 150 - Math.hypot(x - shape.x, start.z + d - shape.z)) : 0;
      return this.ground(x, start.z + d) + near;
    };
    const ends: Hold[] = [{ from: 0, to: 1, value: start.x }, { from: ROWS - 1, to: ROWS, value: north.x }];
    if (origin) ends.push({ from: Math.floor((512 - 150) / step), to: Math.ceil((512 + 190) / step), value: 0 });
    const heights = new Map<number, number>();
    const column = i * SPACING;
    const search = (holds: Hold[]) => {
      const way = findWay(ground, length, ROWS, column - MAIN_REACH, column + MAIN_REACH, holds, taste, heights);
      settle(way, ground, holds, taste, 46);
      return way;
    };
    // An overpass needs level ground well before the junction.
    const level = (row: number, wide: boolean) => wide && (this.hasSide(i, row) || this.hasSide(i - 1, row)) ? 4 : 2;
    const wideStart = family.width > 10, wideNorth = FAMILIES[this.family(i, j + 1)].width > 10;
    const slab = (d: number, half: number, value?: number): Hold => (
      { from: Math.floor((d - half) / rise), to: Math.ceil((d + half) / rise), value });
    const levels: Hold[] = [
      { from: 0, to: level(j, wideStart), value: start.y }, { from: KNOTS - level(j + 1, wideNorth), to: KNOTS, value: north.y },
    ];
    if (origin) levels.push(slab(512, 150, this.ground(0, 0)));
    const stop = origin ? 940 : 470 + roll(15) * 330;
    const turnout = Math.round((Math.max(stop + 250, 1000) + roll(19) * 250) / 16) * 16;
    const stopLevel = slab(stop, 62);
    const along = (way: Curve) => Array.from({ length: KNOTS + 1 }, (_, k) => ground(k * rise, way.at(k * rise)));

    // A first way tells where the relief asks for a tunnel or a bridge.
    let way = search(ends);
    const corridor = this.corridor(j), base = start.z - (j * SPACING - 512);
    let below = along(way), grade = gradeWay(below, rise, GRADE, [...levels, stopLevel]);
    let kind = corridor ?? this.programme(i, j).crossing, row = 0, best = -Infinity;
    for (let k = 1; k < ROWS; k++) {
      const d = k * step, z = d + base;
      if (z < 1630 || z > 2330 || d < turnout + 260 || k > ROWS - 4) continue;
      let cut = 0;
      for (const o of [-1, 0, 1]) cut += (ground(d + o * 55, way.at(d + o * 55)) - grade.at(d + o * 55)) / 3;
      const tunnel = cut - 11, bridge = -cut - 6, wins = Math.max(tunnel, bridge);
      const score = (wins > 0 && !corridor ? 50 + wins : -Math.abs(cut)) + roll(700 + k) * 7;
      if (score <= best) continue;
      best = score;
      row = k;
      if (!corridor) kind = wins <= 0 ? this.programme(i, j).crossing : tunnel > bridge ? 'tunnel' : 'bridge';
    }
    // Then the way is found again, straight across the structure.
    way = search([...ends, { from: row - 2, to: row + 2 }]);
    below = along(way);
    const offset = Math.round(row * step / 16) * 16;
    const deck = slab(offset, 180);
    grade = gradeWay(below, rise, GRADE, [...levels, { ...stopLevel }, deck]);

    const stretches: [number, number][] = [];
    if (this.family(i, j) === 'abandoned') for (let n = 0; n < 5; n++) {
      const middle = 260 + roll(720 + n) * (length - 520), half = 16 + roll(730 + n) * 42;
      if (Math.abs(middle - stop) > 130 + half && Math.abs(middle - offset) > 190 + half && Math.abs(middle - turnout) > 40 + half) stretches.push([middle, half]);
    }
    const { width, dirt, wear } = family;
    const route: Route = {
      width, dirt, wear: lerp(wear[0], wear[1], roll(1)), length, way, grade, stop, turnout,
      narrow: [Math.min(width, FAMILIES[this.family(i, j - 1)].width), Math.min(width, FAMILIES[this.family(i, j + 1)].width)],
      crossing: { kind, x: way.at(offset), z: start.z + offset, offset, y: grade.at(offset), skew: kind === 'aqueduct' ? (roll(44) - 0.5) * 0.82 : 0 },
      lost: stretches.length ? lostStretches(stretches) : null,
    };
    if (this.routes.size >= 60) this.routes.delete(this.routes.keys().next().value!);
    this.routes.set(key, route);
    return route;
  }

  /** The road from the junction of district (i, j) to the next one east. */
  private sideway(i: number, j: number): { way: Curve; grade: Curve; length: number } {
    const start = this.node(i, j), east = this.node(i + 1, j), length = east.x - start.x, row = j * SPACING - 512;
    const ground = (d: number, z: number) => this.ground(start.x + d, z);
    const taste: Taste = { bend: 40, grade: GRADE };
    const holds: Hold[] = [{ from: 0, to: 2, value: start.z }, { from: ROWS - 2, to: ROWS, value: east.z }];
    const way = findWay(ground, length, ROWS, row + SIDE_REACH[0], row + SIDE_REACH[1], holds, taste, new Map());
    settle(way, ground, holds, taste, 26);
    const rise = length / KNOTS;
    const grade = gradeWay(Array.from({ length: KNOTS + 1 }, (_, k) => ground(k * rise, way.at(k * rise))), rise, GRADE,
      [{ from: 0, to: 4, value: start.y }, { from: KNOTS - 4, to: KNOTS, value: east.y }]);
    return { way, grade, length };
  }

  /** Where the main road of district (i, j) meets its crossing: the row's corridor, or a structure of its own. */
  private crossing(i: number, j: number) {
    return this.route(i, j).crossing;
  }

  /** Centre line of the corridor from the crossing of district (i, j) to the one of (i + 1, j). */
  private span(i: number, j: number) {
    const a = this.crossing(i, j), b = this.crossing(i + 1, j);
    const x0 = a.x + CORRIDOR_HOLD, x1 = b.x - CORRIDOR_HOLD;
    const zAt = (x: number) => lerp(a.z, b.z, smoothstep(x0, x1, x));
    // Follow the ground at a gentle grade, pinned to both crossings.
    const n = Math.max(6, Math.round((x1 - x0) / CORRIDOR_KNOT)), gap = (x1 - x0) / n;
    const grade = Math.max(CORRIDOR_GRADE[this.corridor(j) ?? 'rail'], 1.1 * Math.abs(b.y - a.y) / (gap * (n - 2)));
    const line = gradeWay(Array.from({ length: n + 1 }, (_, k) => this.ground(x0 + gap * k, zAt(x0 + gap * k))), gap, grade,
      [{ from: 0, to: 1, value: a.y }, { from: n - 1, to: n, value: b.y }]);
    const yAt = (x: number) => line.at(x - x0);
    return { a, b, zAt, yAt };
  }

  /** The middle of main road `i`, however far: every road that runs north is one line as a function of z. */
  main(i: number, z: number): Lane {
    let j = Math.floor((z + 512) / SPACING);
    if (z < this.node(i, j).z) j--;
    else if (z >= this.node(i, j + 1).z) j++;
    const route = this.route(i, j), d = z - this.node(i, j).z, { crossing } = route;
    const yaw = Math.atan(route.way.slope(d));
    return {
      x: route.way.at(d), y: route.grade.at(d), z, yaw, stride: Math.cos(yaw), pitch: -Math.atan(route.grade.slope(d)),
      width: route.width, dirt: route.dirt, crossing: { kind: crossing.kind, away: Math.abs(z - crossing.z) }, lost: route.lost ? route.lost(d) : 0,
    };
  }

  /** The side road of row `j` as a function of x, where there is one. */
  side(j: number, x: number): Lane | null {
    let i = Math.floor(x / SPACING);
    if (x < this.node(i, j).x) i--;
    else if (x >= this.node(i + 1, j).x) i++;
    if (!this.hasSide(i, j)) return null;
    const { way, grade } = this.sidewayOf(i, j), d = x - this.node(i, j).x, yaw = Math.PI / 2 - Math.atan(way.slope(d));
    return { x, y: grade.at(d), z: way.at(d), yaw, stride: Math.sin(yaw), pitch: -Math.atan(grade.slope(d)), width: 4, dirt: true, crossing: { kind: 'sign', away: Infinity }, lost: 0 };
  }

  /** The railway of row `j` as a function of x, where there is one. */
  rails(j: number, x: number): Lane | null {
    if (this.corridor(j) !== 'rail') return null;
    let i = Math.floor(x / SPACING);
    if (x < this.crossing(i, j).x) i--;
    else if (x >= this.crossing(i + 1, j).x) i++;
    const key = `${i},${j}`;
    let span = this.spans.get(key);
    if (!span) {
      if (this.spans.size >= 24) this.spans.delete(this.spans.keys().next().value!);
      this.spans.set(key, span = this.span(i, j));
    }
    const e = 2, held = (at: number) => at < span!.a.x + CORRIDOR_HOLD ? span!.a.y : at > span!.b.x - CORRIDOR_HOLD ? span!.b.y : span!.yAt(at);
    const slope = (span.zAt(x + e) - span.zAt(x - e)) / (2 * e), climb = (held(x + e) - held(x - e)) / (2 * e);
    const near = x - span.a.x < span.b.x - x ? span.a : span.b, yaw = Math.PI / 2 - Math.atan(slope);
    return { x, y: held(x), z: span.zAt(x), yaw, stride: Math.sin(yaw), pitch: -Math.atan(climb), width: 2, dirt: true, crossing: { kind: 'rail', away: Math.abs(x - near.x) }, lost: 0 };
  }

  nearest(x: number, z: number, reach: number): RoadAt | null {
    let best: RoadAt | null = null, least = reach;
    for (let i = Math.floor(x / SPACING); i <= Math.floor(x / SPACING) + 1; i++) {
      const lane = this.main(i, z), away = Math.abs(lane.x - x);
      if (away < least) { least = away; best = { lane, kind: 'main', index: i, at: z }; }
    }
    const row = Math.floor((z + 512) / SPACING);
    for (let j = row; j <= row + 1; j++) {
      const lane = this.side(j, x);
      if (lane && Math.abs(lane.z - z) < least) { least = Math.abs(lane.z - z); best = { lane, kind: 'side', index: j, at: x }; }
    }
    return best;
  }

  follow(kind: RoadAt['kind'], index: number, at: number): Lane | null {
    return kind === 'main' ? this.main(index, at) : this.side(index, at);
  }

  *stretches(x: number, z: number, reach: number, size: number): Iterable<Stretch> {
    for (let i = Math.floor((x - 700) / SPACING); i <= Math.floor((x + 700) / SPACING) + 1; i++) {
      if (Math.abs(i * SPACING - x) > reach + 600) continue;
      for (let k = Math.floor((z - reach) / size); k <= Math.floor((z + reach) / size); k++) yield { key: `n${i},${k}`, kind: 'main', lane: () => this.main(i, (k + 0.5) * size) };
    }
    const row = Math.floor((z + 512) / SPACING);
    for (let j = row; j <= row + 1; j++) {
      if (Math.abs(j * SPACING - 512 - z) > reach + 600) continue;
      for (let k = Math.floor((x - reach) / size); k <= Math.floor((x + reach) / size); k++) yield { key: `e${j},${k}`, kind: 'side', lane: () => this.side(j, (k + 0.5) * size) };
    }
  }

  railways(x: number, z: number, reach: number): Rail[] {
    const found: Rail[] = [], row = Math.floor((z + 512) / SPACING);
    for (let j = row - 1; j <= row + 1; j++) {
      const lane = this.rails(j, x);
      if (lane && Math.abs(lane.z - z) < reach) found.push({ row: j, at: x, lane });
    }
    return found;
  }

  crossings(x: number, z: number, reach: number): Lane[] {
    const found: Lane[] = [];
    for (const { row } of this.railways(x, z, reach)) for (let i = Math.floor((x - reach) / SPACING); i <= Math.ceil((x + reach) / SPACING); i++) {
      const at = this.crossing(i, row);
      if (Math.abs(at.x - x) <= reach) found.push({ ...this.main(i, at.z), y: at.y });
    }
    return found;
  }
  private readonly spans = new Map<string, ReturnType<GridAtlas['span']>>();
  private readonly sideways = new Map<string, ReturnType<GridAtlas['sideway']>>();
  private sidewayOf(i: number, j: number) {
    const key = `${i},${j}`;
    let known = this.sideways.get(key);
    if (!known) {
      if (this.sideways.size >= 24) this.sideways.delete(this.sideways.keys().next().value!);
      this.sideways.set(key, known = this.sideway(i, j));
    }
    return known;
  }

  private node(i: number, j: number): Point {
    const key = i + ',' + j;
    const known = this.nodes.get(key);
    if (known) return known;
    // Junctions look for low and level ground around their place in the grid, which soon stops looking like one.
    let x = 0, z = -512, y = this.ground(0, 0);
    if (i || j) {
      const [cols, rows, gap] = [7, 6, 80];
      const at = (a: number, b: number): [number, number] => [i * SPACING + (a - 3) * gap, j * SPACING - 512 + (b - 4) * 96];
      const h: number[] = [];
      for (let b = 0; b < rows; b++) for (let a = 0; a < cols; a++) h.push(this.ground(...at(a, b)));
      const middle = h.slice().sort((p, q) => p - q)[cols * rows >> 1];
      let best = Infinity;
      for (let b = 0; b < rows; b++) for (let a = 0; a < cols; a++) {
        const k = b * cols + a;
        let around = 0, uneven = 0, count = 0;
        for (const [da, db] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (a + da < 0 || a + da >= cols || b + db < 0 || b + db >= rows) continue;
          around += h[k + db * cols + da];
          uneven += Math.abs(h[k + db * cols + da] - h[k]);
          count++;
        }
        const score = 1.4 * uneven / count + 0.35 * Math.max(0, h[k] - middle) + 9 * random(i * 8 + a, j * 8 + b, this.seed + 22);
        if (score < best) { best = score; [x, z] = at(a, b); y = Math.max(-16, Math.min(112, around / count)); }
      }
    }
    if (this.nodes.size >= 900) this.nodes.clear();
    const node = { x, z, y };
    this.nodes.set(key, node);
    return node;
  }

  /** The roads and places of a district, with the track that leads to the next place of the same story. */
  district(i: number, j: number): District {
    const key = i + ',' + j;
    let known = this.whole.get(key);
    if (!known) {
      known = this.link(i, j) ?? this.build(i, j);
      if (this.whole.size >= 48) this.whole.delete(this.whole.keys().next().value!);
      this.whole.set(key, known);
    }
    return known;
  }

  /** Where one can go in a district, without the track to the next one. */
  places(i: number, j: number): Site[] {
    return this.build(i, j).sites.filter((s) => !minor(s));
  }

  private build(i: number, j: number): District {
    const key = i + ',' + j;
    const known = this.districts.get(key);
    if (known) return known;
    const roll = (n: number) => random(i, j, this.seed * 1000 + 300 + n);
    const segments: Segment[] = [], sites: Site[] = [];
    const site = (kind: Kind, x: number, y: number, z: number, radius: number, yaw = 0) => {
      sites.push({ kind, x, y, z, radius, yaw, seed: Math.floor(roll(100 + sites.length) * 1e7) });
    };
    let way = '';
    const road = (a: Point, b: Point, width: number, dirt = false, wear = 0.5, profile?: Segment['profile'], lost?: Segment['lost']) => {
      const dx = b.x - a.x, dz = b.z - a.z;
      segments.push({ ...a, way, dx, dz, dy: b.y - a.y, inverse: 1 / (dx * dx + dz * dz), width, dirt, wear, profile, lost });
    };
    // A cubic driveway leaves the road obliquely and turns into the local entrance.
    const access = (a: Point, b: Point, c: Point, end: Point, width: number) => {
      const steps = Math.max(5, Math.ceil(Math.hypot(end.x - a.x, end.z - a.z) / 13));
      way = `${key} access ${segments.length}`;
      let prev = a;
      for (let k = 1; k <= steps; k++) {
        const t = k / steps, u = 1 - t;
        const next = {
          x: u ** 3 * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t ** 3 * end.x,
          z: u ** 3 * a.z + 3 * u * u * t * b.z + 3 * u * t * t * c.z + t ** 3 * end.z,
          y: lerp(a.y, end.y, smoothstep(0.18, 0.78, t)),
        };
        road(prev, next, width, true);
        prev = next;
      }
    };
    const start = this.node(i, j), north = this.node(i, j + 1), east = this.node(i + 1, j);
    const { z } = start;
    const route = this.route(i, j), { width, dirt: unpaved, wear, length, turnout } = route;
    const origin = i === 0 && j === 0, column = i * SPACING;
    /** On the road at a distance from the junction. */
    const on = (d: number): Point => ({ x: route.way.at(d), y: route.grade.at(d), z: z + d });
    const beside = (d: number, distance: number): Point => offset(on(d), Math.atan(route.way.slope(d)), distance, 0);
    const y = route.grade.at(turnout);
    // A stop on the way, where the road is level.
    const programme = this.programme(i, j), { stop, place: big } = programme;
    if (stop) {
      const bank = roll(27) < 0.5 ? -1 : 1, road = on(route.stop), lean = Math.atan(route.way.slope(route.stop));
      // The apron reaches 20 m toward the road: its edge stays 4 to 15 m from the shoulder, like a real stop.
      const setback = width + 27 + roll(28) ** 2 * 10;
      const yaw = (bank < 0 ? Math.PI : 0) + lean + (roll(29) - 0.5) * 0.3;
      const stopAt = beside(route.stop, bank * setback);
      site(stop, stopAt.x, road.y, stopAt.z, 29, yaw);
      // The parking apron is on the local -X side. Connect its ends, clear of the totem.
      for (const dir of [-1, 1]) {
        const throat = offset(stopAt, yaw, -15, bank * dir * 17);
        const reach = 28 + setback * (0.32 + roll(31 + dir) * 0.46);
        const from = on(throat.z - z + dir * reach), toward = on(throat.z - z + dir * reach * 0.5);
        access(from, { ...toward, x: toward.x + bank * setback * 0.22 }, offset(stopAt, yaw, -15, bank * dir * 29), throat, 3.2);
      }
      const small = (kind: Kind, d: number, distance: number, radius: number, turn: number) => {
        const p = beside(d, distance);
        site(kind, p.x, p.y, p.z, radius, turn + Math.atan(route.way.slope(d)));
      };
      small('sign', route.stop - 36 - roll(34) * 42, -bank * (width + 2.6 + roll(33) * 2), 3, bank * 0.15);
      small('wreck', route.stop + roll(36) * 97 - 42, -bank * (width + 6 + roll(35) * 24), 8, roll(37) * Math.PI * 2);
    }
    const radius = big === 'airfield' ? 350 : big === 'oasis' ? 62 : 95;
    const junction = on(turnout);
    const { kind: crossing, x: crossingX, offset: crossingZ, y: deck, z: crossingAt, skew } = route.crossing;
    site(crossing, crossingX, deck, crossingAt, 112, skew);
    // The row's railway or pipeline: from the west neighbour's crossing to ours, then on to the east one.
    const corridor = this.corridor(j);
    const spans = corridor ? [this.span(i - 1, j), this.span(i, j)] : [];
    const onLine = (p: { x: number; z: number }, gap: number) =>
      spans.some(l => p.x > l.a.x - gap && p.x < l.b.x + gap && Math.abs(p.z - l.zAt(p.x)) < gap);
    if (width > 10 && (this.hasSide(i, j) || this.hasSide(i - 1, j))) site('interchange', start.x, start.y, z, 165);
    // One continuous vertical alignment, independent of the closest polyline segment.
    // Even in a hairpin, both wheels sample the same gradual change in elevation.
    const profile = (_x: number, worldZ: number) => route.grade.at(worldZ - z);
    const lost = route.lost && ((_x: number, worldZ: number) => route.lost!(worldZ - z));
    const mainStart = segments.length;
    way = `main ${i}`;
    let prev = start;
    const rails = [0, 1].map((n) => 16 * Math.round((length * (0.2 + 0.6 * roll(45 + n))) / 16));
    for (let d = 16; d <= length; d += 16) {
      const next = d === length ? north : on(d);
      if (rails.includes(d) && !unpaved && Math.abs(d - crossingZ) > 130 && Math.abs(d - route.stop) > 90) {
        // On the outside of the bend, or where the ground falls away.
        const side = this.ground(...flat(beside(d, 26))) < this.ground(...flat(beside(d, -26))) ? 1 : -1;
        const p = beside(d, side * (width + 4));
        site('barrier', p.x, p.y, p.z, 7, Math.atan(route.way.slope(d)));
      }
      // Merge the two carriageways gently before a narrow deck or portal, or a smaller road.
      const narrow = crossing === 'bridge' || crossing === 'broken' || crossing === 'tunnel';
      let span: number = narrow ? lerp(5.2, width, smoothstep(90, 248, Math.abs(d - 8 - crossingZ))) : width;
      span = Math.min(span, lerp(route.narrow[0], width, smoothstep(20, 180, d - 8)), lerp(route.narrow[1], width, smoothstep(20, 180, length - d + 8)));
      road(prev, next, span, unpaved, wear, profile, lost);
      prev = next;
    }
    let hubSite: Site | null = null;
    const feature = this.feature(i, j);
    if (big) {
      // Choose a clearing with a plausible grade and enough space around the whole
      // footprint. Large facilities sit further inland. Valleys favour water and ports.
      const airstrip = big === 'airfield';
      const extent = airstrip ? 365 : radius;
      const low = big === 'oasis' || big === 'ships';
      const away = feature ? -Math.sign(feature.x - junction.x) : programme.bank; // the last resort is on the other side
      const candidates = [];
      for (let n = 0; n < 8; n++) {
        const index = 200 + n * 4;
        const sign = n === 7 ? away : roll(index) < 0.8 ? programme.bank : -programme.bank;
        const setback = n === 7 ? extent + 257 : extent + 58 + roll(index + 1) ** 1.6 * (airstrip ? 205 : 365);
        const drift = (roll(index + 2) < 0.5 ? -1 : 1) * (65 + roll(index + 3) * Math.min(setback * 0.85, 285));
        const p = { x: junction.x + sign * setback, y, z: junction.z + drift };
        if (feature && Math.hypot(p.x - feature.x, p.z - feature.z) < extent + feature.radius && (n < 7 || candidates.length)) continue;
        if (n < 7 && (Math.abs(p.x - column) > 760 || onLine(p, extent + 40) ||
          sites.some(s => Math.hypot(p.x - s.x, p.z - s.z) < extent + s.radius + 32) ||
          segments.slice(mainStart).some(s => distanceSquared(p, s) < square(extent + width + 32)))) continue;
        const ground = this.height(p.x, p.z);
        const roughness = Math.abs(this.height(p.x + radius * 0.65, p.z) - ground)
          + Math.abs(this.height(p.x, p.z - radius * 0.65) - ground);
        const score = roughness * 0.55 + Math.abs(ground - y) * 0.38 + roll(240 + n) * 11
          + (low ? ground * 0.5 : big === 'radar' ? -ground * 0.66 : 0);
        candidates.push({ p, ground, score, sign, drift, setback });
      }
      const { p: hub, ground, sign, drift, setback } = candidates.reduce((a, b) => a.score < b.score ? a : b);
      const heading = Math.atan2(hub.x - junction.x, drift) + (roll(250) - 0.5) * 0.7;
      // They open on -X.
      const yaw = heading - Math.PI / 2;
      const apron = airstrip ? 57 : radius * 0.65;
      const reach = Math.hypot(setback, drift) - (airstrip ? 80 : radius);
      const riseLimit = Math.max(0, reach - 45) * 0.055;
      hub.y += Math.max(-riseLimit, Math.min(riseLimit, ground - y));
      site(big, hub.x, hub.y, hub.z, radius, yaw);
      hubSite = sites[sites.length - 1];
      const approachPoint = (distance: number) => offset(hub, heading, 0, -distance);
      const turn = Math.min(115, 0.4 * reach);
      access(junction, { x: junction.x + sign * turn * (0.34 + roll(251) * 0.46), y,
        z: junction.z + Math.sign(drift) * turn }, approachPoint(apron + turn * 0.8), approachPoint(apron), 4);
    }

    // Side roads connect neighbouring junctions. Their crowns are flat where the roads meet.
    const byway = this.hasSide(i, j) ? this.sideway(i, j) : null;
    if (byway) {
      prev = start;
      way = `side ${j}`;
      const dirt = roll(13) < 0.64, steps = 128, run = byway.length / steps;
      for (let k = 1; k <= steps; k++) {
        const next = k === steps ? east : { x: start.x + k * run, z: byway.way.at(k * run), y: byway.grade.at(k * run) };
        road(prev, next, dirt ? 4 : 5, dirt, 0.88);
        // Scatter roadside objects along the tangent, leaving the central junction clear.
        if (k > 8 && k < 120 && Math.abs(k - 64) > 5 && roll(300 + k) < 0.055) {
          const wreck = roll(500 + k) < 0.53;
          const heading = Math.atan2(next.x - prev.x, next.z - prev.z);
          const gap = (roll(700 + k) < 0.5 ? -1 : 1) * (9 + roll(900 + k) * (wreck ? 24 : 4));
          const pos = offset(next, heading, gap, 0);
          site(wreck ? 'wreck' : 'sign', pos.x, pos.y, pos.z, 6, heading + (roll(1100 + k) - 0.5) * (wreck ? 4 : 0.5));
        }
        prev = next;
      }
    }
    // A longer optional drive in the interior, connected to the east-west road at its midpoint.
    // Not in a row with a railway or pipeline: the loop always cuts across the line, at another height.
    if (byway && !corridor && !feature && roll(22) < 0.42) {
      const middle = byway.length / 2;
      const gate = { x: start.x + middle, z: byway.way.at(middle), y: byway.grade.at(middle) };
      const centre = { x: gate.x, z: j * SPACING - 512 + 1440 };
      const rx = 320 + roll(23) * 240, rz = 450 + roll(24) * 240;
      const rally = roll(25) < 0.45;
      const point = (angle: number) => ({
        x: centre.x + rx * Math.sin(angle) * (1 + 0.24 * Math.sin(3 * angle)),
        z: centre.z - rz * Math.cos(angle) + 60 * Math.sin(4 * angle),
      });
      // The loop follows the ground like the other roads, and comes back to its own level.
      const knots = 60, sides = 240, travelled = [0];
      const around = Array.from({ length: sides + 1 }, (_, k) => point(k / sides * Math.PI * 2));
      for (let k = 1; k <= sides; k++) travelled.push(travelled[k - 1] + Math.hypot(around[k].x - around[k - 1].x, around[k].z - around[k - 1].z));
      const gap = travelled[sides] / knots;
      const ground = Array.from({ length: knots + 1 }, (_, n) => this.ground(...flat(around[travelled.findIndex((d) => d >= n * gap - 1e-6)])));
      const entrance = point(0), drive = Math.hypot(entrance.z - gate.z, entrance.x - gate.x), limit = drive * 0.055;
      const base = Math.max(gate.y - limit, Math.min(gate.y + limit, (ground[0] + ground[1] + ground[knots - 1]) / 3));
      const loop = gradeWay(ground, gap, GRADE, [{ from: 0, to: 2, value: base }, { from: knots - 2, to: knots, value: base }]);
      const entry = { ...entrance, y: base };
      const approach = (f: number) => ({ x: gate.x + 82 * Math.sin(f * Math.PI) ** 2, z: lerp(gate.z, entry.z, f) });
      const climb = gradeWay(Array.from({ length: 17 }, (_, k) => this.ground(...flat(approach(k / 16)))), drive / 16, GRADE,
        [{ from: 0, to: 2, value: gate.y }, { from: 14, to: 16, value: base }]);
      prev = gate;
      way = `${key} drive`;
      for (let k = 1; k <= 48; k++) {
        const f = k / 48;
        const next = k === 48 ? entry : { ...approach(f), y: climb.at(f * drive) };
        road(prev, next, 4, true);
        prev = next;
      }
      way = `${key} loop`;
      for (let k = 1; k <= sides; k++) {
        const next = k === sides ? entry : { ...around[k], y: loop.at(travelled[k]) };
        road(prev, next, rally ? 4 : 6, rally, 0.94);
        prev = next;
      }
      const { hidden } = programme;
      const runway = hidden === 'airfield';
      const inner = offset({ ...centre, y: 0 }, 0, (roll(61) - 0.5) * rx * (runway ? 0.12 : 0.52),
        (roll(62) - 0.5) * rz * (runway ? 0.08 : 0.56));
      site(hidden, inner.x, this.height(inner.x, inner.z), inner.z, runway ? 350 : 95, (roll(63) - 0.5) * (runway ? 0.24 : Math.PI * 2));
    }
    if (corridor) {
      // Pieces short enough to follow the line's curves, each on a gravel bed the truck can follow.
      const line = spans[1], rail = corridor === 'rail';
      const from = line.a.x + (rail ? 105 : 90), to = line.b.x - (rail ? 105 : 90);
      const count = Math.max(1, Math.round((to - from) / (rail ? 64 : 58)));
      const others = sites.filter(o => !minor(o) && o.kind !== corridor);
      const at = (px: number) => ({ x: px, z: line.zAt(px), y: line.yAt(px) });
      way = `line ${j}`;
      const pieces = Array.from({ length: count }, (_, k) => {
        const p0 = at(from + (to - from) * k / count), p1 = at(from + (to - from) * (k + 1) / count);
        return { p0, p1, mid: { x: (p0.x + p1.x) / 2, z: (p0.z + p1.z) / 2, y: (p0.y + p1.y) / 2 } };
      });
      // A train goes through the mountains, not over them. Never for a single piece.
      const deep = pieces.map(({ mid }) => rail && this.ground(mid.x, mid.z) - mid.y > BURIED);
      const buried = deep.map((d, k) => d && (deep[k - 1] === true || deep[k + 1] === true));
      for (let k = 0; k < count; k++) {
        const { p0, p1, mid } = pieces[k];
        if (buried[k]) {
          for (const [open, end, turn] of [[k > 0 && !buried[k - 1], p0, 0], [k < count - 1 && !buried[k + 1], p1, Math.PI]] as const) {
            if (open) sites.push({ kind: 'portal', ...end, radius: 6, yaw: Math.atan2(p0.z - p1.z, p1.x - p0.x) + turn, seed: k });
          }
          continue;
        }
        if (others.some(o => Math.hypot(mid.x - o.x, mid.z - o.z) < o.radius + 40)) continue;
        road(p0, p1, rail ? 2.6 : 3.4, true, 0.9);
        const run = Math.hypot(p1.x - p0.x, p1.z - p0.z);
        sites.push({
          kind: rail ? 'track' : 'pipeline', ...mid, radius: 6, yaw: Math.atan2(p0.z - p1.z, p1.x - p0.x),
          pitch: Math.atan2(p1.y - p0.y, run), length: Math.hypot(run, p1.y - p0.y),
          seed: Math.floor(roll(1300 + k) * 1e7),
        });
      }
    }
    if (!unpaved) {
      const main = segments.slice(mainStart).filter((s) => s.profile);
      for (const [part, from, to, share] of [[0, 208, crossingZ - 150, 0.75], [1, crossingZ + 180, length - 200, 0.6]] as const) {
        if (roll(1500 + part) > share) continue;
        const gap = (roll(1502 + part) < 0.5 ? -1 : 1) * (width + 9 + roll(1504 + part) * 5);
        this.poles(main.slice(Math.ceil(from / 16), Math.floor(to / 16) + 2), gap, POLES.least, segments, sites, (n) => roll(1600 + part * 200 + n));
      }
    }
    if (this.districts.size >= 60) this.districts.delete(this.districts.keys().next().value!);
    const result = { segments, sites, hub: hubSite };
    this.districts.set(key, result);
    return result;
  }

  /** The district with a track, and the power line beside it, from its main place to the one of the next district north. */
  private link(i: number, j: number): District | null {
    const here = this.programme(i, j), there = this.programme(i, j + 1);
    if (!here.place || !there.place || here.theme !== there.theme || here.theme === 'open' || this.corridor(j)) return null;
    const own = this.build(i, j), next = this.build(i, j + 1), a = own.hub!, b = next.hub!;
    const route = this.route(i, j), beyond = this.route(i, j + 1), start = this.node(i, j), north = this.node(i, j + 1);
    const main = (z: number) => z < north.z ? route.way.at(z - start.z) : beyond.way.at(z - north.z);
    const bank = Math.sign(a.x - main(a.z));
    if (bank !== Math.sign(b.x - main(b.z)) || a.kind === 'airfield' || b.kind === 'airfield') return null;
    const edge = (s: Site) => s.radius * 0.65;
    const z0 = a.z + edge(a), length = b.z - edge(b) - z0, column = i * SPACING;
    if (length < 1200) return null;

    // Measured from the main road, the track can never run into it. What stands in the way looks like a mountain.
    const obstacles = [...own.sites, ...next.sites].filter((s) => !minor(s) && s !== a && s !== b).map((s) => ({ x: s.x, z: s.z, radius: s.radius + 55 }));
    for (const shape of [this.feature(i, j), this.feature(i, j + 1)]) if (shape) obstacles.push({ x: shape.x, z: shape.z, radius: shape.radius + 30 });
    const blocked = (x: number, z: number) => {
      let most = Math.max(0, Math.abs(x - column) - LINK.column);
      for (const o of obstacles) most = Math.max(most, o.radius - Math.hypot(x - o.x, z - o.z));
      return most;
    };
    const across = (d: number, u: number) => main(z0 + d) + u;
    const ground = (d: number, u: number) => {
      const x = across(d, u), wall = blocked(x, z0 + d);
      return this.ground(x, z0 + d) + (wall > 0 ? 60 + wall : 0);
    };
    const ends: Hold[] = [{ from: 0, to: 1, value: a.x - main(z0) }, { from: ROWS - 1, to: ROWS, value: b.x - main(z0 + length) }];
    const taste: Taste = { bend: 30, grade: GRADE };
    const way = findWay(ground, length, ROWS, Math.min(bank * LINK.near, bank * LINK.far), Math.max(bank * LINK.near, bank * LINK.far), ends, taste, new Map());
    settle(way, ground, ends, taste, 30);

    // It crosses the side road at its own height.
    const rise = length / KNOTS, steps = Math.round(length / 16), k = (d: number) => d / rise;
    const byway = this.hasSide(bank > 0 ? i : i - 1, j + 1) ? this.sideway(bank > 0 ? i : i - 1, j + 1) : null;
    const west = bank > 0 ? north : this.node(i - 1, j + 1);
    const points = Array.from({ length: steps + 1 }, (_, n) => {
      const d = n * length / steps;
      return { x: across(d, way.at(d)), z: z0 + d };
    });
    if (points.some((p, n) => n > 4 && n < steps - 4 && blocked(p.x, p.z) > 0)) return null;
    const holds: Hold[] = [{ from: 0, to: Math.ceil(k(LINK.level + a.radius - edge(a))), value: a.y }];
    if (byway) {
      const gaps = points.map((p) => p.z - byway.way.at(p.x - west.x));
      const met = gaps.findIndex((gap, n) => n > 0 && gap >= 0 && gaps[n - 1] < 0);
      if (met < 0 || gaps.some((gap, n) => gap < 0 !== n < met)) return null;
      const at = Math.round(k(met * length / steps));
      holds.push({ from: at - 1, to: at + 1, value: byway.grade.at(points[met].x - west.x) });
    }
    holds.push({ from: KNOTS - Math.ceil(k(LINK.level + b.radius - edge(b))), to: KNOTS, value: b.y });
    for (let n = 1; n < holds.length; n++) {
      const run = (holds[n].from - holds[n - 1].to) * rise;
      if (run <= 0 || Math.abs(holds[n].value! - holds[n - 1].value!) > GRADE * run) return null;
    }
    const grade = gradeWay(Array.from({ length: KNOTS + 1 }, (_, n) => this.ground(across(n * rise, way.at(n * rise)), z0 + n * rise)), rise, GRADE, holds);

    const track: Segment[] = [];
    for (let n = 1; n <= steps; n++) {
      const p = points[n - 1], q = points[n], y = grade.at((n - 1) * length / steps), dx = q.x - p.x, dz = q.z - p.z;
      track.push({ ...p, y, way: `link ${i},${j}`, dx, dz, dy: grade.at(n * length / steps) - y, inverse: 1 / (dx * dx + dz * dz), width: 4, dirt: true, wear: 0.7 });
    }
    const segments = [...own.segments, ...track], sites = [...own.sites];
    if (here.theme !== 'dry') {
      const roll = (n: number) => random(i, j, this.seed * 1000 + 2500 + n);
      this.poles(track.slice(5, -5), (roll(0) < 0.5 ? -1 : 1) * 11, POLES.least, [...segments, ...next.segments], sites, (n) => roll(1 + n), next.sites);
    }
    return { segments, sites, hub: a };
  }
}
