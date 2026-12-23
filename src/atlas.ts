import type { Landform } from './biomes';
import type { Feature } from './features';
import { lerp, perlin, random, smoothstep } from './noise';
import { Curve, findWay, gradeWay, type Hold, lostStretches, settle, type Taste } from './routes';
import { type Programme, programmeOf, type Shares } from './themes';
import type { Place } from './worldgen';

// Neighbouring districts share the exact same road junction, even across worker boundaries.
export const SPACING = 3072;
const TILE = 128;
/** Slopes on both sides of a road, m: as wide as the cut or the fill needs. */
const BANK = { least: 57, most: 118, reach: 136 };
export const CLIMATES = ['Sahara', 'Mojave', 'Outback', 'Atacama', 'Namib', 'Arizona'] as const;
export const SITE_NAMES = {
  fuel: 'Station-service', truckstop: 'Relais routier', roadblock: 'Barrage routier',
  ruins: 'Ville en ruine', scrapyard: 'Casse automobile', camp: 'Camp de survivants',
  pump: 'Champ pétrolier', depot: 'Dépôt de carburant', plant: 'Usine de minerai', railyard: 'Gare de fret', wind: 'Parc éolien', pipes: 'Chantier de buses',
  base: 'Base militaire', silo: 'Silo à missiles', radar: 'Station radar', airfield: 'Aérodrome', boneyard: 'Cimetière d’avions',
  ships: 'Bateaux échoués', oasis: 'Oasis', fossil: 'Ossements géants', crash: 'Avion écrasé',
  bridge: 'Viaduc', broken: 'Pont effondré', tunnel: 'Tunnel', pipe: 'Oléoduc', rail: 'Train abandonné',
  aqueduct: 'Aqueduc', interchange: 'Échangeur', wreck: 'Épave',
  power: 'Ligne électrique', sign: 'Borne', barrier: 'Glissière',
  track: 'Voie ferrée', pipeline: 'Oléoduc', portal: 'Tunnel ferroviaire',
};
export type Kind = keyof typeof SITE_NAMES;
export interface Site {
  kind: Kind;
  x: number;
  z: number;
  y: number;
  seed: number;
  radius: number;
  yaw: number; // radians around +Y, local +Z turns towards +X
  pitch?: number; // radians around local Z after the yaw: local +X climbs (corridor pieces)
  length?: number; // m along local X (corridor pieces)
  next?: Omit<Site, 'kind' | 'radius' | 'next'>; // the pole that holds the other end of the cables
}
interface Point { x: number; z: number; y: number }
interface Segment extends Point {
  way: string; // the road it belongs to, the same from one district to the next
  profile?: (z: number) => number;
  lost?: ((z: number) => number) | null; // share of the paving gone under the sand
  dx: number; dz: number; dy: number; inverse: number; width: number; dirt: boolean; wear: number;
}
interface District { segments: Segment[]; sites: Site[]; hub: Site | null }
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
/** A point in the middle of a road or a railway. Yaw and pitch of what moves north, or east. */
export interface Lane {
  x: number; y: number; z: number; yaw: number; pitch: number;
  width: number; // half, m
  dirt: boolean;
  crossing: { kind: Kind; away: number; x?: number };
  lost: number;
}
/** Utility poles along the main road: m between two of them, and the fewest in a row. */
const POLES = { step: 46, least: 6 };
/** A track from one main place to the next: m from the main road, m from the column, m of ground it is laid level across. */
const LINK = { near: 190, far: 900, column: 700, level: 60 };
const CORRIDOR_HOLD = 160;   // m each side of a crossing where the line stays at the crossing's height
const CORRIDOR_GRADE = { rail: 0.026, pipe: 0.13 };
const CORRIDOR_KNOT = 128;   // m between height samples of the line
const BURIED = 13;           // m of ground above the rails from which they run in a tunnel
export const minor = (s: Site) => s.radius < 20;
const square = (x: number) => x * x;
const flat = (p: { x: number; z: number }): [number, number] => [p.x, p.z];
const ease = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);

// All footprints, including runways, are evaluated in the same frame as the site mesh.
function offset(origin: Point, yaw: number, x: number, z: number): Point {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return { x: origin.x + c * x + s * z, y: origin.y, z: origin.z - s * x + c * z };
}

function distanceSquared(p: Point, segment: Segment): number {
  const u = p.x - segment.x, v = p.z - segment.z;
  const t = Math.min(1, Math.max(0, (u * segment.dx + v * segment.dz) * segment.inverse));
  return square(u - t * segment.dx) + square(v - t * segment.dz);
}

/** A sparse spatial index over the road network. No mutable generation order or neighbouring chunks required. */
export class Atlas {
  readonly climate: number;
  private readonly districts = new Map<string, District>();
  private readonly nodes = new Map<string, Point>();
  private readonly whole = new Map<string, District>();
  private readonly programmes = new Map<string, Programme>();
  private readonly routes = new Map<string, Route>();
  private readonly tiles = new Map<string, District>();
  private lastX = Infinity;
  private lastZ = Infinity;
  private last!: District;
  constructor(readonly seed: number, private readonly ground: (x: number, z: number) => number,
    private readonly feature: (i: number, j: number) => Feature | null, private readonly formAt: (x: number, z: number) => Landform,
    private readonly shares: Shares) {
    this.climate = ((seed % CLIMATES.length) + CLIMATES.length) % CLIMATES.length;
  }

  /** What stands in a district, and why. */
  programme(i: number, j: number): Programme {
    const key = i + ',' + j;
    let known = this.programmes.get(key);
    if (!known) {
      known = programmeOf(i, j, this.seed * 1000 + 2300, this.shares, (a, b) => this.formAt(a * SPACING, (b + 0.33) * SPACING));
      if (this.programmes.size >= 400) this.programmes.clear();
      this.programmes.set(key, known);
    }
    return known;
  }

  /** The railway or pipeline running east-west through row j, if any. */
  private corridor(j: number): 'rail' | 'pipe' | null {
    const r = random(j, 7, this.seed * 1000 + 911);
    return r < 0.3 ? 'rail' : r < 0.5 ? 'pipe' : null;
  }

  /** The ground, without the depths and summits no building should follow. */
  private height(x: number, z: number): number {
    return Math.max(-18, Math.min(130, this.ground(x, z)));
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
    return {
      x: route.way.at(d), y: route.grade.at(d), z, yaw: Math.atan(route.way.slope(d)), pitch: -Math.atan(route.grade.slope(d)),
      width: route.width, dirt: route.dirt, crossing: { kind: crossing.kind, away: Math.abs(z - crossing.z) }, lost: route.lost ? route.lost(d) : 0,
    };
  }

  /** The side road of row `j` as a function of x, where there is one. */
  side(j: number, x: number): Lane | null {
    let i = Math.floor(x / SPACING);
    if (x < this.node(i, j).x) i--;
    else if (x >= this.node(i + 1, j).x) i++;
    if (!this.hasSide(i, j)) return null;
    const { way, grade } = this.sidewayOf(i, j), d = x - this.node(i, j).x;
    return { x, y: grade.at(d), z: way.at(d), yaw: Math.PI / 2 - Math.atan(way.slope(d)), pitch: -Math.atan(grade.slope(d)), width: 4, dirt: true, crossing: { kind: 'sign', away: Infinity }, lost: 0 };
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
    const near = x - span.a.x < span.b.x - x ? span.a : span.b;
    return { x, y: held(x), z: span.zAt(x), yaw: Math.PI / 2 - Math.atan(slope), pitch: -Math.atan(climb), width: 2, dirt: true, crossing: { kind: 'rail', away: Math.abs(x - near.x), x: near.x }, lost: 0 };
  }
  private readonly spans = new Map<string, ReturnType<Atlas['span']>>();
  private readonly sideways = new Map<string, ReturnType<Atlas['sideway']>>();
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
    const profile = (worldZ: number) => route.grade.at(worldZ - z);
    const lost = route.lost && ((worldZ: number) => route.lost!(worldZ - z));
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

  /** A line of utility poles beside a road. It never stops at a pair: it is long, or it is not there. */
  private poles(path: Segment[], gap: number, least: number, segments: Segment[], sites: Site[], roll: (n: number) => number, others: Site[] = []): void {
    const runs: Site[][] = [[]];
    // Along the road itself: in the hills it winds, and 16 m further north can be 40 m further on.
    let travelled = POLES.step;
    for (let n = 0; n < path.length - 1; n++) {
      travelled += 1 / Math.sqrt(path[n].inverse);
      if (travelled < POLES.step) continue;
      travelled = 0;
      // Something in the way: a little further, or a little sooner.
      const pole = [0, 1, -1].map((shift) => {
        const s = path[n + shift];
        if (!s) return;
        const heading = Math.atan2(s.dx, s.dz), at = offset(s, heading, gap, 0);
        if (segments.some((o) => distanceSquared(at, o) < square(o.width + 4))) return;
        const taken = (o: Site) => square(o.x - at.x) + square(o.z - at.z) < square(minor(o) ? 0 : o.radius + 8);
        if (sites.some(taken) || others.some(taken)) return;
        return { kind: 'power' as const, ...at, y: s.profile ? s.profile(at.z) : s.y, radius: 3, yaw: heading, seed: Math.floor(roll(n) * 1e7) };
      }).find((p) => p);
      if (pole) runs[runs.length - 1].push(pole);
      else runs.push([]);
    }
    for (const run of runs) {
      if (run.length < least) continue;
      // The small things already there make room.
      for (let k = sites.length - 1; k >= 0; k--) {
        const o = sites[k];
        if (minor(o) && o.kind !== 'power' && run.some((p) => square(o.x - p.x) + square(o.z - p.z) < square(Math.min(o.radius, 6) + 1))) sites.splice(k, 1);
      }
      run.forEach((pole, k) => {
        const next = run[k + 1];
        if (next) pole.next = { x: next.x, y: next.y, z: next.z, yaw: next.yaw, seed: next.seed };
        sites.push(pole);
      });
    }
  }

  private tile(cx: number, cz: number): District {
    if (cx === this.lastX && cz === this.lastZ) return this.last;
    this.lastX = cx; this.lastZ = cz;
    const key = cx + ',' + cz;
    const known = this.tiles.get(key);
    if (known) return this.last = known;
    const x = (cx + 0.5) * TILE, z = (cz + 0.5) * TILE;
    const segments: Segment[] = [], sites: Site[] = [];
    const col = Math.floor(x / SPACING), row = Math.floor((z + 512) / SPACING);
    for (let j = row - 1; j <= row + 1; j++) for (let i = col - 1; i <= col + 1; i++) {
      const district = this.district(i, j);
      for (const s of district.segments) {
        if (Math.abs(s.x - x) <= TILE / 2 + BANK.reach + Math.abs(s.dx) && Math.abs(s.z - z) <= TILE / 2 + BANK.reach + Math.abs(s.dz)) segments.push(s);
      }
      for (const s of district.sites) {
        if (Math.abs(s.x - x) <= s.radius + 155 && Math.abs(s.z - z) <= s.radius + 155) sites.push(s);
      }
    }
    if (this.tiles.size >= 900) this.tiles.delete(this.tiles.keys().next().value!);
    // Road by road, in an order that does not depend on the tile: sums must be the same on both sides of a border.
    segments.sort((a, b) => a.way < b.way ? -1 : a.way > b.way ? 1 : 0);
    this.last = { segments, sites, hub: null };
    this.tiles.set(key, this.last);
    return this.last;
  }

  sites(cx: number, cz: number): Site[] {
    return this.tile(cx, cz).sites.filter(s => Math.floor(s.x / TILE) === cx && Math.floor(s.z / TILE) === cz);
  }

  /** Every place whose ground reaches this tile, wherever its centre is. */
  around(cx: number, cz: number): Site[] { return this.tile(cx, cz).sites; }

  nearby(x: number, z: number): Site | undefined {
    return this.tile(Math.floor(x / TILE), Math.floor(z / TILE)).sites.find(s =>
      !minor(s) && square(x - s.x) + square(z - s.z) < square(s.radius + 20));
  }

  shape(p: Place, x: number, z: number): void {
    const { segments, sites } = this.tile(Math.floor(x / TILE), Math.floor(z / TILE));
    const limit = square(BANK.reach);
    const natural = p.height;
    let best = limit, priority = 0, axis = 0, lane: Segment | undefined;
    // The paint follows a single road, but the ground answers to all of them: exact on each carriageway, blended between.
    let total = 0, level = 0, cover = 0, own = 0;
    for (let k = 0; k < segments.length;) {
      const { way } = segments[k];
      let near = limit, closest: Segment | undefined, painted = false, pull = 0, heights = 0;
      for (; k < segments.length && segments[k].way === way; k++) {
        const s = segments[k];
        const u = x - s.x, v = z - s.z;
        const t = Math.min(1, Math.max(0, (u * s.dx + v * s.dz) * s.inverse));
        const d = square(u - t * s.dx) + square(v - t * s.dz);
        if (d < near) { near = d; closest = s; }
        // Inside a bend, two parts of the same road are equally close: they share the slope between them.
        if (d < limit && !s.profile) {
          const share = square(square(1 / (d + 9)) * (1 - d / limit));
          pull += share;
          heights += share * (s.y + t * s.dy);
        }
        // A dirt access track must not cut its ruts through the paved carriageway.
        const rank = d <= square(s.width + 2) && !s.dirt ? (s.profile ? 2 : 1) : 0;
        if (rank > priority || (rank === priority && d < best)) {
          priority = rank;
          best = d; lane = s; painted = true;
          axis = (u * s.dz - v * s.dx) * Math.sqrt(s.inverse);
        }
      }
      if (!closest) continue;
      const d = Math.sqrt(near), w = closest.width;
      const grade = closest.profile ? closest.profile(z) : heights / pull;
      const bank = Math.min(BANK.most, Math.max(BANK.least, Math.abs(p.height - grade) * 1.9));
      const mix = smoothstep(w + 5 + bank, w + 5, d);
      if (painted) own = mix;
      if (mix === 0) continue;
      const weight = mix * (closest.profile ? 40 : closest.dirt ? 1 : 10) / (1 + (Math.max(0, d - w - 2) / 3) ** 4);
      total += weight;
      level += weight * grade;
      cover = Math.max(cover, mix);
    }
    if (total > 0) p.height = lerp(p.height, level / total, cover);
    if (lane) {
      const d = Math.sqrt(best), w = lane.width;
      if (own > 0) {
        const a = perlin(x / 8, z / 8, this.seed + 44);
        const patch = smoothstep(0.12, 0.46, perlin(x / 32, z / 39, this.seed + 49) + 0.13 * a);
        const damage = smoothstep(18, 70, Math.abs(x) + Math.abs(z));
        const sand = patch * (0.32 + lane.wear) * damage;
        const hole = lane.wear * damage * smoothstep(0.34, 0.56, perlin(x / 5, z / 5, this.seed + 42));
        const median = w > 10 ? smoothstep(1.7, 0.8, d) : 0;
        const mask = smoothstep(w + 1, w - 1, d + a * 0.55) * (1 - median);
        const lost = lane.lost ? lane.lost(z) : 0;
        p.road = mask * Math.max(0, 1 - sand - hole * 0.65) * (1 - lost);
        p.width = lane.dirt ? -w : w;
        p.axis = axis;
        // Sand changes grip and paint coverage. Only a thin layer accumulates on pavement.
        // Crown the road gently for drainage and leave small isolated depressions.
        const crown = -0.035 * Math.min(1, square(d / w));
        const surface = lane.dirt
          ? 0.12 * a - 0.04 * Math.cos(axis * 3) + sand * 0.22
          : crown + 0.018 * Math.min(1, sand) - 0.045 * hole + 0.04 * median;
        p.reserve = smoothstep(w + 6, w + 3, d);
        p.height += surface * p.reserve;
        // The ground keeps its nature a few steps away: rock shows in the cuttings, salt comes up to the shoulder.
        const verge = smoothstep(w + 24, w + 5, d);
        p.gravel = lerp(p.gravel, lane.dirt ? 0.85 : 0.12, verge);
        p.rock *= 1 - verge;
        p.salt *= 1 - verge;
      }
    }
    for (const site of sites) {
      const dx = x - site.x, dz = z - site.z, kind = site.kind;
      if (kind !== 'airfield' && dx * dx + dz * dz > square(site.radius + 65)) continue;
      const c = Math.cos(site.yaw), s = Math.sin(site.yaw);
      const u = dx * c - dz * s, v = dx * s + dz * c;
      let d = Math.sqrt(u * u + v * v);
      if (kind === 'airfield') d = Math.max(Math.abs(u) + 270, Math.abs(v));
      if (d > site.radius + 65) continue;
      const flat = smoothstep(site.radius + (minor(site) ? 7 : 52), site.radius, d);
      if (flat === 0) continue;
      let h = site.y;
      const cross = kind === 'bridge' || kind === 'broken';
      if (cross) {
        const trench = smoothstep(40, 26, Math.abs(v));
        h -= trench * (kind === 'broken' ? 7 : 12);
        p.road *= 1 - trench;
      } else if (kind === 'tunnel') {
        h += smoothstep(86, 46, Math.abs(v)) * smoothstep(8, 21, Math.abs(u)) * 19;
        // The hill it goes under: the ground comes down to the portals and to the roof.
        h += Math.max(0, natural - site.y - 19) * smoothstep(21, 90, Math.abs(u));
      } else if (kind === 'oasis') {
        d += 8 * perlin(u / 16, v / 16, site.seed);
        p.mud = smoothstep(40, 28, d);
        h -= smoothstep(35, 18, d) * 0.85;
      } else if (kind === 'airfield' && Math.abs(v) < 332 && Math.abs(u) < 22) {
        p.road = smoothstep(21, 19, Math.abs(u));
        p.axis = u; p.width = 20;
      }
      // Feather the apron into the shoulders without flattening the driving surface.
      // A structure rules the road inside its own radius, the road rules everywhere else.
      const own = lane && (lane.profile || !lane.dirt) ? smoothstep(lane.width + 6, lane.width + 3, Math.sqrt(best)) : 0;
      const keep = kind === 'airfield' ? 0
        : cross || kind === 'tunnel' ? own * smoothstep(site.radius - 14, site.radius, d) : own;
      p.height = lerp(p.height, h, flat * (1 - keep));
      if (kind === 'ships') p.salt = Math.max(p.salt, 0.88 * flat);
      else p.salt *= 1 - flat;
      p.rock *= 1 - flat;
      p.reserve = Math.max(p.reserve, flat);
    }
  }
}
