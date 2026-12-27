/**
 * THE FINITE WORLD OF THE STORY MODE. One description (`RealmConfig`, plain JSON), read by the map, the 3D view, the
 * workers and the tools. Metres; x to the east, z to the south; (0, 0) in the middle of the realm.
 *
 *   const realm = await loadRealm('first');          // public/realms/first.json, everything already placed: 0.1 s
 *   const realm = createRealm(defaultConfig(7));     // from a seed: finds the towns itself, 3 to 6 s, in a worker please
 *
 *   realm.height(x, z)                  m, roads, levelled towns and limits included
 *   realm.surface(x, z)                 { rock, salt, gravel, heat, asphalt, dirt, mud } 0..1, as `Land` wants it
 *   realm.biomesAt(x, z)                shares of the six deserts, in the order of DESERTS; read it at once
 *   realm.regionAt(x, z)                'mojave'…, the strongest
 *   realm.places, realm.place('city.balcons')         the register, with ids that never change
 *   realm.near(x, z, reach)             places around, the closest first
 *   realm.roads                         graph and polylines of the roads; realm.ways: railways and pipelines too
 *   realm.route(from, to, { offroad, speeds })        { distance m, duration s, points } or null. An id or { x, z }
 *   realm.border(x, z)                  { distance m to the line, limit: 'range' | 'rift' | … }
 *   realm.landAt({ x, z }, radius)      a `Land` for `Stage.open`, centred there: its (0, 0) is your point
 *   realm.world                         the generator behind it, a `World`: what the terrain of the game asks for
 *
 *   new Progress(name)                  the atlas of the player: unknown, discovered, explored, done; by region and in all
 *
 * A world given by `createRealm(freeze(config))` in another thread is the same to the last bit.
 */
import type { Weights } from '../biome-map';
import { strongest } from '../biome-map';
import type { Feature } from '../features';
import type { Land } from '../labs/ground';
import { smoothstep } from '../noise';
import type { Place } from '../worldgen';
import type { Edge } from './border';
import { DESERTS, type Desert, parseConfig, type PlaceSpec, type RealmConfig, type RoadSpec, type ZoneSpec } from './config';
import { RealmWorld } from './ground';
import { collectWays, Roads, type Route, type Speeds, SPEEDS, type Way, wayOf } from './roads';
import { connect, findSites, formationsOf, type Sited } from './siting';
import { Survey } from './survey';

export * from './config';
export { paint, PAPER, LEVELS, LEVEL, type Style } from './paint';
export { CRITERIA, type Criterion, type Marks, marksOf } from './score';
export { Progress, STAGES, type Stage as Known } from './progress';
export { type Canal, type Water, waterOf } from './water';
export { CLOSED, SPEEDS, type Route, type Speeds, type Way, type WayKind } from './roads';

export type Point = { x: number; z: number };
type Where = string | Point;
const KNOWN = 4093; // points kept: a square of ground and what the wheels ask for

export class Realm {
  readonly world: RealmWorld;
  readonly places: readonly PlaceSpec[];
  readonly zones: readonly ZoneSpec[];
  private readonly byId: Map<string, PlaceSpec>;
  private knownWays?: Way[];
  private knownRoads?: Roads;
  private knownSurvey?: Survey;
  private knownShapes?: Feature[];
  private readonly known: (Place | undefined)[] = new Array(KNOWN);
  private readonly knownAt = new Float64Array(2 * KNOWN).fill(NaN);

  /** `config` is closed: its places, its roads and its zones are all there. */
  constructor(readonly config: RealmConfig) {
    this.world = new RealmWorld(config);
    this.places = config.places ?? [];
    this.zones = config.zones ?? [];
    this.byId = new Map(this.places.map((p) => [p.id, p]));
  }

  /** All that is known of a point of the ground. (Heights, surfaces and colours of a square are asked for in turn: the last points are kept.) */
  at(x: number, z: number): Place {
    const { known, knownAt, world } = this, slot = ((Math.imul(Math.floor(x * 4), 73856093) ^ Math.imul(Math.floor(z * 4), 19349663)) >>> 0) % KNOWN;
    if (knownAt[2 * slot] !== x || knownAt[2 * slot + 1] !== z) { known[slot] = world.place(x - world.origin.x, z - world.origin.z); knownAt[2 * slot] = x; knownAt[2 * slot + 1] = z; }
    return known[slot]!;
  }
  height(x: number, z: number): number { return this.at(x, z).height; }
  surface(x: number, z: number): Required<NonNullable<ReturnType<NonNullable<Land['surface']>>>> {
    const p = this.at(x, z), dirt = p.width < 0 ? p.road : 0;
    return { rock: p.rock, salt: p.salt, gravel: p.gravel, heat: p.heat, asphalt: p.width > 0 ? p.road : 0, dirt, mud: Math.max(0, p.mud) };
  }
  biomesAt(x: number, z: number): Weights { return this.world.biomesAt(x - this.world.origin.x, z - this.world.origin.z); }
  regionAt(x: number, z: number): Desert { return DESERTS[strongest(this.biomesAt(x, z))]; }
  corruption(x: number, z: number): number { return this.world.overlay.corruption(x, z); }
  border(x: number, z: number): Edge { return this.world.border.at(x, z); }

  place(id: string): PlaceSpec | undefined { return this.byId.get(id); }
  near(x: number, z: number, reach: number): PlaceSpec[] {
    const gap = (p: Point) => Math.hypot(p.x - x, p.z - z);
    return this.places.filter((p) => gap(p) < reach).sort((a, b) => gap(a) - gap(b));
  }

  get ways(): Way[] { return this.knownWays ??= [...collectWays(this.world, this.config.width, this.config.height), ...(this.config.roads ?? []).map(wayOf)]; }
  get roads(): Roads { return this.knownRoads ??= new Roads(this.ways, this.world); }
  get survey(): Survey { return this.knownSurvey ??= new Survey(this.world, this.config.width, this.config.height); }
  get formations(): Feature[] { return this.knownShapes ??= formationsOf(this.world, this.survey); }

  route(from: Where, to: Where, { offroad = false, speeds = SPEEDS }: { offroad?: boolean; speeds?: Speeds } = {}): Route | null {
    const [a, b] = [from, to].map((w) => (typeof w === 'string' ? this.byId.get(w) : w));
    if (!a || !b) return null;
    return offroad ? this.survey.crossing(a, b, speeds) : this.roads.route(a, b, speeds);
  }

  /** Whether one may stand there. */
  inside(x: number, z: number, margin = 0): boolean { return this.world.border.distance(x, z) > margin; }

  landAt(center: Point, radius = 1600): Land {
    const { x, z } = center;
    return { height: (a, b) => this.height(a + x, b + z), surface: (a, b) => this.surface(a + x, b + z), tint: (a, b) => this.tint(a + x, b + z), biomesAt: (a, b) => this.biomesAt(a + x, b + z), sight: radius, levels: radius > 2000 ? 6 : 4 };
  }

  /** Corrupted ground is grey, and violet at the bottom of its holes. */
  tint(x: number, z: number): [number, number, number, number] | null {
    const sick = Math.max(this.corruption(x, z), this.border(x, z).limit === 'blight' ? smoothstep(900, 150, this.border(x, z).distance) : 0);
    if (!sick) return null;
    const wet = Math.min(1, 2 * Math.max(0, this.at(x, z).mud));
    return [0.2 - 0.11 * wet, 0.155 - 0.11 * wet, 0.175 - 0.055 * wet, 0.62 * sick + 0.3 * wet * sick];
  }
}

/** Everything a config leaves to be found, found: closed, it opens at once and never changes again. */
export function freeze(config: RealmConfig): RealmConfig {
  if (config.closed) return config;
  const bare = new Realm({ ...config, places: [], roads: [], zones: [] }), { world } = bare, found: Sited = findSites(config, world, bare.survey, bare.roads);
  const refused = new Set(config.without), merge = <T extends { id: string }>(all: T[], hand: T[] = []): T[] => {
    const mine = new Map(hand.map((h) => [h.id, h]));
    return [...all.map((f) => mine.get(f.id) ?? f), ...hand.filter((h) => !all.some((f) => f.id === h.id))].filter((one) => !refused.has(one.id));
  };
  const places = merge(found.places, config.places), moved = new Set((config.places ?? []).map((p) => p.id)), roads: RoadSpec[] = [];
  // (Found on a grid of 160 m: near a frontier the grid may say the other side.)
  for (const place of places) place.region = bare.regionAt(place.x, place.z);
  for (const place of places) if (moved.has(place.id)) {
    // Somebody moved it: level it where it is now, and join it again.
    if (place.level !== undefined) place.level = Math.round(bare.height(place.x, place.z) * 10) / 10;
    const road = connect(place, world, bare.survey, bare.roads);
    if (road) roads.push(road);
  }
  return { ...config, closed: true, places, zones: merge(found.zones, config.zones), roads: merge([...found.roads.filter((r) => !moved.has(r.from)), ...roads], config.roads) };
}

export const createRealm = (config: RealmConfig): Realm => new Realm(freeze(config));

/** One of the maps kept in public/realms. `recommended` is the first of the three. */
export async function loadRealm(name = 'recommended'): Promise<Realm> {
  const answer = await fetch(`${import.meta.env.BASE_URL}realms/${name}.json`);
  if (!answer.ok) throw new Error(`Carte introuvable : ${name}`);
  return createRealm(parseConfig(await answer.text()));
}
