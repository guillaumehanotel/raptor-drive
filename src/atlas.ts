import type { Landform } from './biomes';
import { lerp, perlin, random, smoothstep } from './noise';
import { type Programme, programmeOf, type Shares } from './themes';
import type { Place } from './worldgen';

// Neighbouring districts share the exact same road junction, even across worker boundaries.
export const SPACING = 3072;
const TILE = 128;
/** Slopes on both sides of a road, m: as wide as the cut or the fill needs. */
export const BANK = { least: 57, most: 118, reach: 136 };
export const CLIMATES = ['Sahara', 'Mojave', 'Outback', 'Atacama', 'Namib', 'Arizona'] as const;
export const SITE_NAMES = {
  fuel: 'Station-service', truckstop: 'Relais routier', roadblock: 'Barrage routier',
  ruins: 'Ville en ruine', scrapyard: 'Casse automobile', camp: 'Camp de survivants',
  pump: 'Champ pétrolier', depot: 'Dépôt de carburant', plant: 'Usine de minerai', railyard: 'Gare de fret', wind: 'Parc éolien', pipes: 'Chantier de buses',
  base: 'Base militaire', silo: 'Silo à missiles', radar: 'Station radar', airfield: 'Aérodrome', boneyard: 'Cimetière d’avions',
  ships: 'Bateaux échoués', oasis: 'Oasis', fossil: 'Ossements géants', crash: 'Avion écrasé', pyramid: 'Pyramide',
  bridge: 'Viaduc', broken: 'Pont effondré', tunnel: 'Tunnel', pipe: 'Oléoduc', rail: 'Train abandonné',
  aqueduct: 'Aqueduc', interchange: 'Échangeur', wreck: 'Épave',
  power: 'Ligne électrique', sign: 'Borne', barrier: 'Glissière',
  track: 'Voie ferrée', pipeline: 'Oléoduc', portal: 'Tunnel ferroviaire',
  viewpoint: 'Belvédère', stunts: 'Terrain de cascades', bivouac: 'Bivouac', scene: 'Traces', jump: 'Tremplin',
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
  variant?: string; // which story it tells: see place-variants.ts
  skirt?: number; // m of ground levelled around it, when it is not the usual distance
  next?: Omit<Site, 'kind' | 'radius' | 'next'>; // the pole that holds the other end of the cables
}
export interface Point { x: number; z: number; y: number }
export interface Segment extends Point {
  way: string; // the road it belongs to, the same from one district to the next
  profile?: (x: number, z: number) => number;
  lost?: ((x: number, z: number) => number) | null; // share of the paving gone under the sand
  rank?: number; // whose paint wins where two roads meet, when it is not the usual order
  taper?: number; // m added to the width from one end to the other
  tight?: ((x: number, z: number) => number) | null; // 1 where rock stands right beside the road, which leaves it alone
  dx: number; dz: number; dy: number; inverse: number; width: number; dirt: boolean; wear: number;
}
export interface District { segments: Segment[]; sites: Site[]; hub: Site | null }
/** A point in the middle of a road or a railway. Yaw and pitch of what moves north, or east. */
export interface Lane {
  x: number; y: number; z: number; yaw: number; pitch: number;
  width: number; // half, m
  dirt: boolean;
  crossing: { kind: Kind; away: number };
  lost: number;
  /** What `at` grows by for each metre along the way: roads are measured along their axis, not along their bends. */
  stride: number;
}
/** A place on a road, and how to come back to it: see `follow`. */
export interface RoadAt { lane: Lane; kind: 'main' | 'side'; index: number; at: number }
export interface Rail { lane: Lane; row: number; at: number }
export interface Stretch { key: string; kind: 'main' | 'side'; lane: () => Lane | null }
/** Utility poles along the main road: m between two of them, and the fewest in a row. */
export const POLES = { step: 46, least: 6 };
export const minor = (s: Site) => s.radius < 20;
export const square = (x: number) => x * x;
export const flat = (p: { x: number; z: number }): [number, number] => [p.x, p.z];

// All footprints, including runways, are evaluated in the same frame as the site mesh.
export function offset(origin: Point, yaw: number, x: number, z: number): Point {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return { x: origin.x + c * x + s * z, y: origin.y, z: origin.z - s * x + c * z };
}

/**
 * m from a place to the yard of a site. A tile only knows the sites whose yard is within 91 m of its ground: past 65 m
 * the count runs faster, to be further than anything asks (118 m) where a site is forgotten. A plain distance that
 * stopped there left a step in whatever fades with it.
 */
function roomAround(site: Site, dx: number, dz: number): number {
  let d = dx * dx + dz * dz;
  if (site.kind === 'airfield') {
    const c = Math.cos(site.yaw), s = Math.sin(site.yaw);
    d = Math.max(Math.abs(dx * c - dz * s) + 270, Math.abs(dx * s + dz * c));
  } else if (d > square(site.radius + 91)) return Infinity;
  else d = Math.sqrt(d);
  const room = d - site.radius;
  return room > 91 ? Infinity : room > 65 ? 65 + 2.3 * (room - 65) : room;
}

export function distanceSquared(p: Point, segment: Segment): number {
  const u = p.x - segment.x, v = p.z - segment.z;
  const t = Math.min(1, Math.max(0, (u * segment.dx + v * segment.dz) * segment.inverse));
  return square(u - t * segment.dx) + square(v - t * segment.dz);
}

/** What the ground, the places and the events ask of the roads, however they are laid out. */
export abstract class Atlas {
  private readonly programmes = new Map<string, Programme>();
  private readonly tiles = new Map<string, District>();
  /** Shared by roadside groves and the large arches. Dies with the district, including after a long drive. */
  private readonly paving = new WeakMap<District, Map<number, { order: number; segment: Segment }[]>>();
  private lastX = Infinity;
  private lastZ = Infinity;
  private last!: District;
  constructor(readonly seed: number, protected readonly ground: (x: number, z: number) => number,
    protected readonly formAt: (x: number, z: number) => Landform, protected readonly sharesAt: (x: number, z: number) => Shares,
    protected readonly scenic = false) {}

  /** The roads and places of a district. */
  abstract district(i: number, j: number): District;
  /** Where one can go in a district. */
  abstract places(i: number, j: number): Site[];
  /** The nearest road that goes on for long, within `reach` m. */
  abstract nearest(x: number, z: number, reach: number): RoadAt | null;
  /** A road further on or further back. `at` grows by `lane.stride` per metre driven. */
  abstract follow(kind: RoadAt['kind'], index: number, at: number): Lane | null;
  /** Pieces of road around a place, `size` m long, each with a name of its own. */
  abstract stretches(x: number, z: number, reach: number, size: number): Iterable<Stretch>;
  /** Railways within `reach` m. */
  abstract railways(x: number, z: number, reach: number): Rail[];
  /** A railway further on. Same rule as for `follow`. */
  abstract rails(row: number, at: number): Lane | null;
  /** Where roads cross a railway, at the height of the rails. */
  abstract crossings(x: number, z: number, reach: number): Lane[];

  /** From generation 4 on, neighbouring places follow each other like the steps of a story. */
  protected get told(): boolean { return false; }

  /** What stands in a district, and why. */
  programme(i: number, j: number): Programme {
    const key = i + ',' + j;
    let known = this.programmes.get(key);
    if (!known) {
      known = programmeOf(i, j, this.seed * 1000 + 2300, (a, b) => this.sharesAt((a + 0.5) * SPACING, b * SPACING),
        (a, b) => this.formAt(a * SPACING, (b + 0.33) * SPACING), this.told);
      known.place = this.local(known.place, i, j);
      if (this.programmes.size >= 400) this.programmes.clear();
      this.programmes.set(key, known);
    }
    return known;
  }

  /** A main place that only one desert has, instead of the one drawn. */
  protected local(place: Kind | null, _i: number, _j: number): Kind | null { return place; }

  /** The ground, without the depths and summits no building should follow. */
  protected height(x: number, z: number): number {
    return Math.max(-18, Math.min(130, this.ground(x, z)));
  }

  /** A line of utility poles beside a road. It never stops at a pair: it is long, or it is not there. */
  protected poles(path: Segment[], gap: number, least: number, segments: Segment[], sites: Site[], roll: (n: number) => number, others: Site[] = []): void {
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
        return { kind: 'power' as const, ...at, y: s.profile ? s.profile(at.x, at.z) : s.y, radius: 3, yaw: heading, seed: Math.floor(roll(n) * 1e7) };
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

  /** Works ahead around a place for `most` ms, so that no single frame has to. */
  prepare(_x: number, _z: number, _most: number): void {}

  /** How far around a tile the districts may send something into it. */
  protected readonly margin: number = SPACING;
  /** How many districts away from its own a place may stand, to the west or to the south. */
  readonly strays: number = 1;

  private tile(cx: number, cz: number): District {
    if (cx === this.lastX && cz === this.lastZ) return this.last;
    this.lastX = cx; this.lastZ = cz;
    const key = cx + ',' + cz;
    const known = this.tiles.get(key);
    if (known) return this.last = known;
    const x = (cx + 0.5) * TILE, z = (cz + 0.5) * TILE;
    const segments: Segment[] = [], sites: Site[] = [];
    const { margin } = this, cell = (v: number) => Math.floor(v / SPACING);
    for (let j = cell(z + 512 - margin); j <= cell(z + 512 + margin); j++) for (let i = cell(x - margin); i <= cell(x + margin); i++) {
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

  /** The pieces of paved road that start inside a box. */
  paved(x0: number, z0: number, x1: number, z1: number): Segment[] {
    const found: Segment[] = [], cell = 384;
    for (let j = Math.floor((z0 + 512) / SPACING); j <= Math.floor((z1 + 512) / SPACING); j++) for (let i = Math.floor(x0 / SPACING); i <= Math.floor(x1 / SPACING); i++) {
      const district = this.district(i, j);
      let index = this.paving.get(district);
      if (!index) {
        this.paving.set(district, index = new Map());
        for (const [order, segment] of district.segments.entries()) {
          if (segment.dirt || segment.width < 4) continue;
          const key = Math.floor(segment.x / cell) * 0x400000 + Math.floor(segment.z / cell);
          let list = index.get(key);
          if (!list) index.set(key, list = []);
          list.push({ order, segment });
        }
      }
      const matches = [];
      for (let b = Math.floor(z0 / cell); b <= Math.floor(z1 / cell); b++) for (let a = Math.floor(x0 / cell); a <= Math.floor(x1 / cell); a++) {
        const bucket = index.get(a * 0x400000 + b);
        if (bucket) for (const entry of bucket) {
          const s = entry.segment;
          if (s.x >= x0 && s.x <= x1 && s.z >= z0 && s.z <= z1) matches.push(entry);
        }
      }
      // The order of the original walk is part of the seeded draw.
      for (const entry of matches.sort((a, b) => a.order - b.order)) found.push(entry.segment);
    }
    return found;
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
    let best = limit, priority = 0, axis = 0, lane: Segment | undefined, laneWidth = 0;
    // The paint follows a single road, but the ground answers to all of them: exact on each carriageway, blended between.
    let total = 0, level = 0, cover = 0, own = 0, away = Infinity; // away: m to the closest road or building
    for (let k = 0; k < segments.length;) {
      const { way } = segments[k];
      let near = limit, closest: Segment | undefined, along = 0, painted = false, pull = 0, heights = 0;
      for (; k < segments.length && segments[k].way === way; k++) {
        const s = segments[k];
        const u = x - s.x, v = z - s.z;
        const t = Math.min(1, Math.max(0, (u * s.dx + v * s.dz) * s.inverse));
        const d = square(u - t * s.dx) + square(v - t * s.dz);
        if (d < near) { near = d; closest = s; along = t; }
        // Inside a bend, two parts of the same road are equally close: they share the slope between them.
        if (d < limit && !s.profile) {
          const share = square(square(1 / (d + 9)) * (1 - d / limit));
          pull += share;
          heights += share * (s.y + t * s.dy);
        }
        // A dirt access track must not cut its ruts through the paved carriageway.
        const rank = d <= square(s.width + 2) && !s.dirt ? s.rank ?? (s.profile ? 2 : 1) : 0;
        if (rank > priority || (rank === priority && d < best)) {
          priority = rank;
          best = d; lane = s; laneWidth = s.taper ? s.width + t * s.taper : s.width; painted = true;
          axis = (u * s.dz - v * s.dx) * Math.sqrt(s.inverse);
        }
      }
      if (!closest) continue;
      const d = Math.sqrt(near), w = closest.taper ? closest.width + along * closest.taper : closest.width;
      away = Math.min(away, d - w);
      const grade = closest.profile ? closest.profile(x, z) : heights / pull;
      // The pavement, five metres of verge and high embankments are unchanged. In a cutting let the rock
      // come right up to the verge, then open out into a wide plain again on leaving the pass.
      const cutting = this.scenic && !closest.dirt && !closest.profile
        ? smoothstep(1, 13, natural - grade) * smoothstep(170, 400, Math.abs(x) + Math.abs(z)) : 0;
      let bank = Math.min(BANK.most, Math.max(BANK.least - 31 * cutting, Math.abs(p.height - grade) * 1.9));
      if (closest.tight) bank = lerp(bank, 13, closest.tight(x, z));
      const mix = smoothstep(w + 5 + bank, w + 5, d);
      if (painted) own = mix;
      if (mix === 0) continue;
      const weight = mix * (closest.profile ? 40 : closest.dirt ? 1 : 10) / (1 + (Math.max(0, d - w - 2) / 3) ** 4);
      total += weight;
      level += weight * grade;
      cover = Math.max(cover, mix);
    }
    if (total > 0) p.height = lerp(p.height, level / total, cover);
    let bank = 0;
    if (lane) {
      const d = Math.sqrt(best), w = laneWidth;
      bank = own;
      if (own > 0) {
        const a = perlin(x / 8, z / 8, this.seed + 44);
        const patch = smoothstep(0.12, 0.46, perlin(x / 32, z / 39, this.seed + 49) + 0.13 * a);
        const damage = smoothstep(18, 70, Math.abs(x) + Math.abs(z));
        const sand = patch * (0.32 + lane.wear) * damage;
        const hole = lane.wear * damage * smoothstep(0.34, 0.56, perlin(x / 5, z / 5, this.seed + 42));
        const median = w > 10 ? smoothstep(1.7, 0.8, d) : 0;
        // (From generation 5 on the strip in the middle is drawn by the ground shader: narrower than the grid, it came out in teeth.)
        const mask = smoothstep(w + 1, w - 1, d + a * 0.55) * (this.scenic ? 1 : 1 - median);
        const lost = lane.lost ? lane.lost(x, z) : 0;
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
      if (this.scenic) away = Math.min(away, roomAround(site, dx, dz));
      if (kind !== 'airfield' && dx * dx + dz * dz > square(site.radius + 65)) continue;
      const c = Math.cos(site.yaw), s = Math.sin(site.yaw);
      const u = dx * c - dz * s, v = dx * s + dz * c;
      let d = Math.sqrt(u * u + v * v);
      if (kind === 'airfield') d = Math.max(Math.abs(u) + 270, Math.abs(v));
      if (d > site.radius + 65) continue;
      const flat = smoothstep(site.radius + (site.skirt ?? (minor(site) ? 7 : 52)), site.radius, d);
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
      const own = lane && (lane.profile || !lane.dirt) ? smoothstep(laneWidth + 6, laneWidth + 3, Math.sqrt(best)) : 0;
      const keep = kind === 'airfield' ? 0
        : cross || kind === 'tunnel' ? own * smoothstep(site.radius - 14, site.radius, d) : own;
      p.height = lerp(p.height, h, flat * (1 - keep));
      if (kind === 'ships') p.salt = Math.max(p.salt, 0.88 * flat);
      else p.salt *= 1 - flat;
      p.rock *= 1 - flat;
      p.reserve = Math.max(p.reserve, flat);
    }
    if (this.scenic) {
      p.away = away;
      p.bank = bank;
    }
  }
}
