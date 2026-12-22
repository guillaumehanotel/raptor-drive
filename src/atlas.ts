import type { Feature } from './features';
import { lerp, perlin, random, smoothstep } from './noise';
import type { Place } from './worldgen';

// Neighbouring districts share the exact same road junction, even across worker boundaries.
export const SPACING = 3072;
const TILE = 128;
/** Slopes on both sides of a road, m: as wide as the cut or the fill needs. */
const BANK = { least: 57, most: 118, reach: 136 };
export const CLIMATES = ['Sahara', 'Mojave', 'Outback', 'Atacama', 'Namib', 'Arizona'] as const;
export const SITE_NAMES = {
  fuel: 'Station-service', motel: 'Motel', checkpoint: 'Poste de contrôle', rest: 'Aire de repos',
  village: 'Village fantôme', ruins: 'Ville en ruine', mine: 'Carrière', refinery: 'Raffinerie', pump: 'Champ pétrolier',
  solar: 'Centrale solaire', wind: 'Parc éolien', airfield: 'Aérodrome', boneyard: 'Cimetière d’avions',
  dam: 'Barrage à sec', base: 'Base militaire', observatory: 'Observatoire', port: 'Port échoué',
  oasis: 'Oasis', race: 'Anneau d’essai', jumps: 'Terrain de motocross', canal: 'Canal de décharge',
  bridge: 'Viaduc', broken: 'Pont effondré', tunnel: 'Tunnel', pipe: 'Oléoduc', rail: 'Train abandonné',
  aqueduct: 'Aqueduc', interchange: 'Échangeur', wreck: 'Épave', billboard: 'Panneau',
  power: 'Ligne électrique', sign: 'Borne', barrier: 'Glissière',
  track: 'Voie ferrée', pipeline: 'Oléoduc',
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
  dx: number; dz: number; dy: number; inverse: number; width: number; dirt: boolean; wear: number;
}
interface District { segments: Segment[]; sites: Site[] }
const stops: Kind[] = ['fuel', 'motel', 'checkpoint', 'rest'];
const local: Kind[] = ['village', 'mine', 'pump', 'solar', 'wind', 'oasis', 'race', 'jumps', 'canal'];
const rare: Kind[] = ['airfield', 'boneyard', 'dam', 'base', 'observatory', 'port', 'refinery'];
// Railways and pipelines are not drawn here: a row of districts carries one for its whole length.
const crossings: Kind[] = ['bridge', 'broken', 'tunnel', 'aqueduct'];
/** Utility poles along the main road: m between two of them, and the fewest in a row. */
const POLES = { step: 46, least: 6 };
const CORRIDOR_HOLD = 160;   // m each side of a crossing where the line stays at the crossing's height
const CORRIDOR_GRADE = 0.015;
const CORRIDOR_KNOT = 512;   // m between height samples of the line
const favoured: Kind[][] = [
  ['oasis', 'village', 'solar'], ['jumps', 'race', 'pump'], ['mine', 'wind', 'pump'],
  ['solar', 'mine', 'wind'], ['village', 'oasis', 'canal'], ['race', 'jumps', 'village'],
];
export const minor = (s: Site) => s.radius < 20;
const square = (x: number) => x * x;
const ease = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);
const pick = (list: Kind[], roll: number) => list[Math.floor(roll * list.length)];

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
  private readonly tiles = new Map<string, District>();
  private lastX = Infinity;
  private lastZ = Infinity;
  private last!: District;
  constructor(readonly seed: number, private readonly height: (x: number, z: number) => number,
    private readonly feature: (i: number, j: number) => Feature | null = () => null) {
    this.climate = ((seed % CLIMATES.length) + CLIMATES.length) % CLIMATES.length;
  }

  /** The railway or pipeline running east-west through row j, if any. */
  private corridor(j: number): 'rail' | 'pipe' | null {
    const r = random(j, 7, this.seed * 1000 + 911);
    return r < 0.3 ? 'rail' : r < 0.5 ? 'pipe' : null;
  }

  /** Where the main road of district (i, j) meets its crossing: the row's corridor, or a structure of its own. */
  private crossing(i: number, j: number) {
    const roll = (n: number) => random(i, j, this.seed * 1000 + 300 + n);
    const start = this.node(i, j), north = this.node(i, j + 1);
    const y = i === 0 && j === 0 ? this.height(0, 0)
      : Math.max(start.y - 14, Math.min(start.y + 14, this.height(start.x, start.z + 840)));
    const big = roll(10) < 0.21 ? pick(rare, roll(3)) : pick(roll(4) < 0.42 ? favoured[this.climate] : local, roll(5));
    const side = roll(6) < 0.5 ? -1 : 1;
    const turnout = 1040 + Math.floor(roll(19) * 18) * 16;
    const kind: Kind = this.corridor(j) ?? pick(crossings, roll(7));
    const x = start.x + (big === 'airfield' ? -side * Math.round(roll(20) * 155) : Math.round(roll(20) * 310 - 155));
    const offset = 1664 + Math.floor(roll(21) * 14) * 16;
    const rise = (offset - 128 - (turnout + 40)) * 0.045;
    const deck = y + Math.max(-rise, Math.min(rise, (north.y - y) * 0.4));
    const skew = kind === 'aqueduct' ? (roll(44) - 0.5) * 0.82 : 0;
    return { kind, x, z: start.z + offset, offset, y: deck, skew };
  }

  /** Centre line of the corridor from the crossing of district (i, j) to the one of (i + 1, j). */
  private span(i: number, j: number) {
    const a = this.crossing(i, j), b = this.crossing(i + 1, j);
    const x0 = a.x + CORRIDOR_HOLD, x1 = b.x - CORRIDOR_HOLD;
    const zAt = (x: number) => lerp(a.z, b.z, smoothstep(x0, x1, x));
    // Follow the ground at a gentle grade, pinned to both crossings.
    const n = Math.max(1, Math.round((x1 - x0) / CORRIDOR_KNOT)), gap = (x1 - x0) / n;
    const knots: number[] = [];
    for (let k = 0; k <= n; k++) {
      const kx = x0 + gap * k, slack = CORRIDOR_GRADE * gap;
      const low = Math.max(a.y - slack * k, b.y - slack * (n - k)), high = Math.min(a.y + slack * k, b.y + slack * (n - k));
      knots.push(k === 0 ? a.y : k === n ? b.y : Math.max(low, Math.min(high, this.height(kx, zAt(kx)))));
    }
    for (let k = 1; k < n; k++) knots[k] = Math.max(knots[k - 1] - CORRIDOR_GRADE * gap, Math.min(knots[k - 1] + CORRIDOR_GRADE * gap, knots[k]));
    for (let k = n - 1; k > 0; k--) knots[k] = Math.max(knots[k + 1] - CORRIDOR_GRADE * gap, Math.min(knots[k + 1] + CORRIDOR_GRADE * gap, knots[k]));
    const yAt = (x: number) => {
      if (x <= x0) return a.y;
      if (x >= x1) return b.y;
      const f = (x - x0) / gap, k = Math.min(n - 1, Math.floor(f));
      return lerp(knots[k], knots[k + 1], smoothstep(0, 1, f - k));
    };
    return { a, b, zAt, yAt };
  }

  private node(i: number, j: number): Point {
    const key = i + ',' + j;
    const known = this.nodes.get(key);
    if (known) return known;
    const x = i * SPACING + (i || j ? Math.round((random(i, j, this.seed + 22) - 0.5) * 400) : 0);
    const z = j * SPACING - 512;
    // The middle of five samples: one dune does not decide the height of a junction.
    const h = [[0, 0], [130, 40], [-130, -40], [40, -130], [-40, 130]].map(([dx, dz]) => this.height(x + dx, z + dz)).sort((a, b) => a - b)[2];
    // Limit the climb into a junction. The approach must be level well before the stop.
    const y = !i && !j ? lerp(this.height(0, 0), h, 0.18) : Math.max(-14, Math.min(45, h));
    if (this.nodes.size >= 900) this.nodes.clear();
    const node = { x, z, y };
    this.nodes.set(key, node);
    return node;
  }

  district(i: number, j: number): District {
    const key = i + ',' + j;
    const known = this.districts.get(key);
    if (known) return known;
    const roll = (n: number) => random(i, j, this.seed * 1000 + 300 + n);
    const segments: Segment[] = [], sites: Site[] = [];
    const site = (kind: Kind, x: number, y: number, z: number, radius: number, yaw = 0) => {
      sites.push({ kind, x, y, z, radius, yaw, seed: Math.floor(roll(100 + sites.length) * 1e7) });
    };
    let way = '';
    const road = (a: Point, b: Point, width: number, dirt = false, wear = 0.5, profile?: Segment['profile']) => {
      const dx = b.x - a.x, dz = b.z - a.z;
      segments.push({ ...a, way, dx, dz, dy: b.y - a.y, inverse: 1 / (dx * dx + dz * dz), width, dirt, wear, profile });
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
    const { x, z } = start;
    const origin = i === 0 && j === 0;
    const y = origin ? this.height(0, 0) : Math.max(start.y - 14, Math.min(start.y + 14, this.height(x, z + 840)));
    const width = !origin && roll(0) < 0.22 ? 12 : 5.2;
    const wear = 0.24 + 0.7 * roll(1);
    // Keep a straight approach through the settlement, then follow a pass in the hills.
    const stop = pick(stops, roll(2));
    const approach = 582 + roll(15) * 216;
    const remote = !origin && roll(16) < 0.27;
    if (!remote) {
      const bank = roll(27) < 0.5 ? -1 : 1;
      // The apron reaches 20 m toward the road: its edge stays 4 to 15 m from the shoulder, like a real stop.
      const setback = width + 27 + roll(28) ** 2 * 10;
      const yaw = (bank < 0 ? Math.PI : 0) + (roll(29) - 0.5) * 0.3;
      const stopAt = { x: x + bank * setback, z: z + approach, y };
      site(stop, stopAt.x, y, stopAt.z, 29, yaw);
      // The parking apron is on the local -X side. Connect its ends, clear of the totem.
      for (const dir of [-1, 1]) {
        const throat = offset(stopAt, yaw, -15, bank * dir * 17);
        const length = 28 + setback * (0.32 + roll(31 + dir) * 0.46);
        const start = { x, y, z: throat.z + dir * length };
        access(start, { x: x + bank * setback * 0.22, y, z: start.z - dir * length * 0.5 },
          offset(stopAt, yaw, -15, bank * dir * 29), throat, 3.2);
      }
      site('sign', x - bank * (width + 2.6 + roll(33) * 2), y, stopAt.z - 36 - roll(34) * 42, 3, bank * 0.15);
      site('wreck', x - bank * (width + 6 + roll(35) * 24), y, stopAt.z + roll(36) * 97 - 42, 8, roll(37) * Math.PI * 2);
      site('billboard', x + bank * (width + 10 + roll(38) * 14), y, stopAt.z + 118 + roll(39) * 38, 9, bank * (0.2 + roll(40) * 0.5));
    }
    const exceptional = roll(10) < 0.21;
    // Ruined towns take over some ordinary districts: the other districts keep their usual site.
    const big: Kind = exceptional ? pick(rare, roll(3)) : roll(64) < 0.4 ? 'ruins'
      : pick(roll(4) < 0.42 ? favoured[this.climate] : local, roll(5));
    const radius = big === 'airfield' ? 350 : big === 'mine' || big === 'race' ? 140 : big === 'oasis' ? 62 : 95;
    const side = roll(6) < 0.5 ? -1 : 1;
    const shiftX = big === 'airfield' ? 0 : -side * Math.round(roll(17) * 155);
    const turnout = 1040 + Math.floor(roll(19) * 18) * 16;
    const junction = { x: x + shiftX, z: z + turnout, y };
    const cross = this.crossing(i, j);
    const crossing = cross.kind, crossingX = cross.x, crossingZ = cross.offset, deck = cross.y;
    site(crossing, crossingX, deck, cross.z, 112, cross.skew);
    // The row's railway or pipeline: from the west neighbour's crossing to ours, then on to the east one.
    const corridor = this.corridor(j);
    const spans = corridor ? [this.span(i - 1, j), this.span(i, j)] : [];
    const onLine = (p: { x: number; z: number }, gap: number) =>
      spans.some(l => p.x > l.a.x - gap && p.x < l.b.x + gap && Math.abs(p.z - l.zAt(p.x)) < gap);
    if (width > 10) site('interchange', x, start.y, z, 165);
    const bend = 115 + roll(8) * 170;
    const dir = this.height(x + bend, z + 2280) < this.height(x - bend, z + 2280) ? 1 : -1;
    const alpine = roll(9) < 0.38;
    // One continuous vertical alignment, independent of the closest polyline segment.
    // Even in a hairpin, both wheels sample the same gradual change in elevation.
    const profile = (worldZ: number) => {
      const d = worldZ - z;
      if (d < 496) return lerp(start.y, y, smoothstep(184, 496, d));
      if (d < crossingZ + 152) return lerp(y, deck, smoothstep(turnout + 40, crossingZ - 128, d));
      const f = smoothstep(crossingZ + 152, SPACING - 100, d);
      const climb = alpine ? Math.max(0, 16 - Math.abs(north.y - deck) * 0.32) : 0;
      return lerp(deck, north.y, f) + climb * Math.sin(Math.PI * f) ** 2;
    };
    const mainStart = segments.length;
    way = `main ${i}`;
    let prev = start;
    for (let d = 16; d <= SPACING; d += 16) {
      const hubX = x + shiftX * smoothstep(908, turnout - 24, d);
      const entryX = lerp(hubX, crossingX, smoothstep(turnout + 32, crossingZ - 152, d));
      const f = smoothstep(crossingZ + 152, SPACING - 100, d);
      const turn = Math.sin(f * Math.PI) * (alpine ? Math.sin(f * Math.PI * 3) : 1);
      const px = lerp(entryX, north.x, f) + dir * bend * turn;
      const next = { x: px, z: z + d, y: profile(z + d) };
      if (d === 2144 + Math.floor(roll(45) * 14) * 16 || d === 2544 + Math.floor(roll(46) * 17) * 16) {
        const clearance = (width + 4) * Math.hypot(1, (px - prev.x) / 16);
        site('barrier', px + clearance, next.y, next.z, 7, Math.atan2(px - prev.x, 16));
      }
      // Merge the two carriageways gently before a narrow deck or portal.
      const narrow = crossing === 'bridge' || crossing === 'broken' || crossing === 'tunnel';
      const span = narrow ? lerp(5.2, width, smoothstep(90, 248, Math.abs(d - 8 - crossingZ))) : width;
      road(prev, next, span, false, wear, profile);
      prev = next;
    }
    // Choose a clearing with a plausible grade and enough space around the whole
    // footprint. Large facilities sit further inland. Valleys favour water and ports.
    const airstrip = big === 'airfield';
    const extent = airstrip ? 365 : radius;
    const low = big === 'oasis' || big === 'port' || big === 'dam';
    const feature = this.feature(i, j);
    const away = feature ? -Math.sign(feature.x - junction.x) : side; // the last resort is on the other side
    const candidates = [];
    for (let n = 0; n < 8; n++) {
      const index = 200 + n * 4;
      const sign = n === 7 ? away : roll(index) < 0.5 ? -1 : 1;
      const setback = n === 7 ? extent + 257 : extent + 58 + roll(index + 1) ** 1.6 * (airstrip ? 205 : 365);
      const drift = (roll(index + 2) < 0.5 ? -1 : 1) * (65 + roll(index + 3) * Math.min(setback * 0.85, 285));
      const p = { x: junction.x + sign * setback, y, z: junction.z + drift };
      if (feature && Math.hypot(p.x - feature.x, p.z - feature.z) < extent + feature.radius && (n < 7 || candidates.length)) continue;
      if (n < 7 && (Math.abs(p.x - x) > 720 || onLine(p, extent + 40) ||
        sites.some(s => Math.hypot(p.x - s.x, p.z - s.z) < extent + s.radius + 32) ||
        segments.slice(mainStart).some(s => distanceSquared(p, s) < square(extent + width + 32)))) continue;
      const ground = this.height(p.x, p.z);
      const roughness = Math.abs(this.height(p.x + radius * 0.65, p.z) - ground)
        + Math.abs(this.height(p.x, p.z - radius * 0.65) - ground);
      const score = roughness * 0.55 + Math.abs(ground - y) * 0.38 + roll(240 + n) * 11
        + (low ? ground * 0.5 : big === 'observatory' ? -ground * 0.66 : 0);
      candidates.push({ p, ground, score, sign, drift, setback });
    }
    const { p: hub, ground, sign, drift, setback } = candidates.reduce((a, b) => a.score < b.score ? a : b);
    const heading = Math.atan2(hub.x - junction.x, drift) + (roll(250) - 0.5) * 0.7;
    // The central aisle of these structures runs along local Z, the others open on -X.
    const axial = big === 'dam' || big === 'base' || big === 'canal' || big === 'port' || big === 'refinery';
    const yaw = axial ? heading : heading - Math.PI / 2;
    const apron = airstrip ? 57 : radius * (big === 'mine' ? 0.91 : big === 'race' ? 0.7 : 0.65);
    const reach = Math.hypot(setback, drift) - (airstrip ? 80 : radius);
    const riseLimit = Math.max(0, reach - 45) * 0.038;
    hub.y += Math.max(-riseLimit, Math.min(riseLimit, ground - y));
    site(big, hub.x, hub.y, hub.z, radius, yaw);
    const approachPoint = (distance: number) => offset(hub, heading, 0, -distance);
    const turn = Math.min(115, 0.4 * reach);
    access(junction, { x: junction.x + sign * turn * (0.34 + roll(251) * 0.46), y,
      z: junction.z + Math.sign(drift) * turn }, approachPoint(apron + turn * 0.8), approachPoint(apron), 4);

    // Side roads connect neighbouring junctions. Their crowns are flat where the roads meet.
    prev = start;
    way = `side ${j}`;
    const dirt = roll(13) < 0.64;
    const shift = (roll(14) - 0.5) * 480;
    for (let k = 1; k <= 128; k++) {
      const t = k / 128, f = smoothstep(0.05, 0.95, t);
      const next = { x: lerp(x, east.x, t), z: z + shift * Math.sin(f * 2 * Math.PI), y: lerp(start.y, east.y, ease(f)) };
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
    // A longer optional drive in the interior, connected to the east-west road at its midpoint.
    // Not in a row with a railway or pipeline: the loop always cuts across the line, at another height.
    if (!corridor && !feature && roll(22) < 0.38) {
      const centre = { x: lerp(x, east.x, 0.5), z: z + 1440 };
      const rx = 320 + roll(23) * 240, rz = 450 + roll(24) * 240;
      const base = Math.min(35, this.height(centre.x, centre.z));
      const rally = roll(25) < 0.45;
      const point = (angle: number): Point => ({
        x: centre.x + rx * Math.sin(angle) * (1 + 0.24 * Math.sin(3 * angle)),
        z: centre.z - rz * Math.cos(angle) + 60 * Math.sin(4 * angle),
        y: base + (rally ? 12 : 5) * Math.sin(angle * 2) + (rally ? 7 : 2) * Math.sin(angle * 3),
      });
      const entrance = point(0);
      prev = { x: centre.x, z, y: (start.y + east.y) / 2 };
      way = `${key} drive`;
      for (let k = 1; k <= 48; k++) {
        const f = k / 48;
        const next = { x: centre.x + 82 * Math.sin(f * Math.PI) ** 2, z: lerp(z, entrance.z, f), y: lerp((start.y + east.y) / 2, base, ease(f)) };
        road(prev, next, 4, true);
        prev = next;
      }
      way = `${key} loop`;
      for (let k = 1; k <= 240; k++) {
        const next = k === 240 ? entrance : point(k * Math.PI / 120);
        road(prev, next, rally ? 4 : 6, rally, 0.94);
        prev = next;
      }
      const hidden = pick(rare, roll(26));
      const runway = hidden === 'airfield';
      const inner = offset({ ...centre, y: base }, 0, (roll(61) - 0.5) * rx * (runway ? 0.12 : 0.52),
        (roll(62) - 0.5) * rz * (runway ? 0.08 : 0.56));
      site(hidden, inner.x, base, inner.z, runway ? 350 : 95, (roll(63) - 0.5) * (runway ? 0.24 : Math.PI * 2));
    }
    if (corridor) {
      // Pieces short enough to follow the line's curves, each on a gravel bed the truck can follow.
      const line = spans[1], rail = corridor === 'rail';
      const from = line.a.x + (rail ? 105 : 90), to = line.b.x - (rail ? 105 : 90);
      const count = Math.max(1, Math.round((to - from) / (rail ? 64 : 58)));
      const others = sites.filter(o => !minor(o) && o.kind !== corridor);
      const at = (px: number) => ({ x: px, z: line.zAt(px), y: line.yAt(px) });
      way = `line ${j}`;
      for (let k = 0; k < count; k++) {
        const p0 = at(from + (to - from) * k / count), p1 = at(from + (to - from) * (k + 1) / count);
        const mid = { x: (p0.x + p1.x) / 2, z: (p0.z + p1.z) / 2, y: (p0.y + p1.y) / 2 };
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
    this.poles(segments, sites, mainStart, crossingZ, width, roll);
    if (this.districts.size >= 36) this.districts.delete(this.districts.keys().next().value!);
    const result = { segments, sites };
    this.districts.set(key, result);
    return result;
  }

  /** Lines of utility poles beside the main road, before and after its crossing. They never stop at a pair: a line is long or is not there. */
  private poles(segments: Segment[], sites: Site[], mainStart: number, crossing: number, width: number, roll: (n: number) => number): void {
    const main = segments.slice(mainStart).filter((s) => s.profile);
    const { step, least } = POLES;
    for (const [part, from, to, share] of [[0, 208, crossing - 150, 0.75], [1, crossing + 180, SPACING - 200, 0.6]] as const) {
      if (roll(1500 + part) > share) continue;
      const side = roll(1502 + part) < 0.5 ? -1 : 1;
      const gap = width + 9 + roll(1504 + part) * 5;
      const runs: Site[][] = [[]];
      // Along the road itself: in the hills it winds, and 16 m further north can be 40 m further on.
      let travelled = step;
      for (let n = Math.ceil(from / 16); n * 16 <= to; n++) {
        travelled += 1 / Math.sqrt(main[n].inverse);
        if (travelled < step) continue;
        travelled = 0;
        // Something in the way: a little further, or a little sooner.
        const pole = [0, 1, -1].map((shift) => {
          const s = main[n + shift];
          if (!s) return;
          const heading = Math.atan2(s.dx, s.dz), at = offset(s, heading, side * gap, 0);
          if (segments.some((o) => distanceSquared(at, o) < square(o.width + 4))) return;
          if (sites.some((o) => square(o.x - at.x) + square(o.z - at.z) < square(minor(o) ? 0 : o.radius + 8))) return;
          return { kind: 'power' as const, ...at, y: s.profile!(at.z), radius: 3, yaw: heading, seed: Math.floor(roll(1600 + n) * 1e7) };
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
    this.last = { segments, sites };
    this.tiles.set(key, this.last);
    return this.last;
  }

  sites(cx: number, cz: number): Site[] {
    return this.tile(cx, cz).sites.filter(s => Math.floor(s.x / TILE) === cx && Math.floor(s.z / TILE) === cz);
  }

  nearby(x: number, z: number): Site | undefined {
    return this.tile(Math.floor(x / TILE), Math.floor(z / TILE)).sites.find(s =>
      !minor(s) && square(x - s.x) + square(z - s.z) < square(s.radius + 20));
  }

  shape(p: Place, x: number, z: number): void {
    const { segments, sites } = this.tile(Math.floor(x / TILE), Math.floor(z / TILE));
    const limit = square(BANK.reach);
    let best = limit, priority = 0, axis = 0, lane: Segment | undefined;
    // The paint follows a single road, but the ground answers to all of them: exact on each carriageway, blended between.
    let total = 0, level = 0, cover = 0, own = 0;
    for (let k = 0; k < segments.length;) {
      const { way } = segments[k];
      let near = limit, along = 0, closest: Segment | undefined, painted = false;
      for (; k < segments.length && segments[k].way === way; k++) {
        const s = segments[k];
        const u = x - s.x, v = z - s.z;
        const t = Math.min(1, Math.max(0, (u * s.dx + v * s.dz) * s.inverse));
        const d = square(u - t * s.dx) + square(v - t * s.dz);
        if (d < near) { near = d; closest = s; along = t; }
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
      const grade = closest.profile ? closest.profile(z) : closest.y + along * closest.dy;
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
        p.road = mask * Math.max(0, 1 - sand - hole * 0.65);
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
      } else if (kind === 'observatory') {
        h += 28 * smoothstep(93, 37, d);
      } else if (kind === 'mine') {
        const r = Math.max(0, 125 - d);
        const spiral = (r / 32 - Math.atan2(v, u) / (Math.PI * 2) + 10) % 1;
        h -= r * 0.32 + smoothstep(0.13, 0.25, spiral) * smoothstep(0.42, 0.3, spiral) * 2.8 * smoothstep(0, 10, r);
        if (spiral < 0.14) p.gravel = 1;
      } else if (kind === 'oasis') {
        d += 8 * perlin(u / 16, v / 16, site.seed);
        p.mud = smoothstep(40, 28, d);
        h -= smoothstep(35, 18, d) * 0.85;
      } else if (kind === 'jumps') {
        h += Math.max(0, Math.sin(v * 0.19)) ** 2 * (1.7 + 1.6 * Math.cos(u * 0.09)) * smoothstep(92, 65, d);
      } else if (kind === 'canal') {
        h -= 6 * smoothstep(25, 10, Math.abs(u)) * smoothstep(94, 70, Math.abs(v));
      } else if (kind === 'race') {
        const ring = Math.abs(d - 89);
        h += smoothstep(84, 105, d) * smoothstep(126, 109, d) * 6;
        p.road = smoothstep(12, 9, ring);
        p.axis = d - 89; p.width = 10;
      } else if (kind === 'airfield' && Math.abs(v) < 332 && Math.abs(u) < 22) {
        p.road = smoothstep(21, 19, Math.abs(u));
        p.axis = u; p.width = 20;
      }
      // Feather the apron into the shoulders without flattening the driving surface.
      const keep = cross || kind === 'tunnel' || kind === 'race' || kind === 'airfield' ? 0
        : lane && !lane.dirt ? smoothstep(lane.width + 6, lane.width + 3, Math.sqrt(best)) : 0;
      p.height = lerp(p.height, h, flat * (1 - keep));
      if (kind === 'port' || kind === 'dam') p.salt = Math.max(p.salt, 0.88 * flat);
      else p.salt *= 1 - flat;
      p.rock *= 1 - flat;
      p.reserve = Math.max(p.reserve, flat);
    }
  }
}
