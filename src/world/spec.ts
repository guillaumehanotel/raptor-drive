/**
 * THE CANONICAL WORLD OF THE STORY MODE, AS IT IS DRAWN BY HAND. One description, plain JSON (public/world/*.json), read by
 * the workshop (the 2D atlas), the 3D visit, the tools and the documents. Nothing here is drawn by chance: a seed only
 * roughens the ground between what is set by hand.
 *
 * Metres; x to the east, z to the south, (0, 0) in the middle of the sheet; y up, 0 at the lowest of the old sea floor.
 * A heading is `Math.atan2(x, z)`: 0 looks south, as everywhere in the game.
 */
export type P2 = [x: number, z: number];

/** A broad height set by hand: the land melts from one to the next. `reach`: m over which it is felt, 2500 by default. */
export type Level = [x: number, z: number, y: number, reach?: number];

/** A table of rock (or a hollow, with a negative `rise`), walked along its edge: the inside is on the left… or the right, the sign is worked out. */
export interface Plateau {
  id: string; name: string;
  /** m added inside, on top of the broad heights. */
  rise: number;
  points: P2[];
  /** Share of the drop that is a wall of rock, 0..1, and m of rubble at its foot. */
  wall?: number; talus?: number;
  /** m by which its edge wanders: bays and spurs. 0 for something built. */
  jag?: number;
}

/** A crest standing on the land. Points carry their own height over what is around. */
export interface Ridge { id: string; name: string; points: [x: number, z: number, rise: number][]; /** m from the crest to its foot. */ half: number }

/** A canyon, from upstream to downstream: floor and half width of that floor at each point. Its walls climb until they meet the land. */
export interface Canyon { id: string; name: string; points: [x: number, z: number, floor: number, half: number][]; /** How its walls stand: 1 = two tall walls and a ledge, 0 = a V of rubble. */ sheer?: number }

/** A rock that stands alone. `h`: m over what is around. */
export interface Mesa { id: string; name?: string; x: number; z: number; r: number; h: number; long?: number; turn?: number; tiers?: number; talus?: number; cut?: number }

/** Sand deep enough for dunes. `rise`: m of the tallest; `lane`: m between two crests. */
export interface DuneField { id: string; x: number; z: number; r: number; rise: number; lane?: number; /** Rad, where the wind goes. */ wind?: number }

/** Ground dead flat: an old lake, or the old sea. `shore`: m of beach between the old water line and the flat floor. `terraces`: heights of the lines the water left as it went down. */
export interface Basin { id: string; name: string; kind: 'sea' | 'lake' | 'pan'; level: number; floor: number; points: P2[]; shore?: number; terraces?: number[]; salt?: number }

export const DESERTS = ['sahara', 'mojave', 'outback', 'atacama', 'namib', 'arizona'] as const;
export type Desert = (typeof DESERTS)[number];
export interface Region { id: string; name: string; desert: Desert; points: P2[]; about?: string; /** m of roughness of its open ground. */ rough?: number }

/** Water as it ran before the Cut, and what is left of it. */
export interface River { id: string; name: string; points: [x: number, z: number, half?: number][]; /** m its bed is dug. */ deep?: number; state: 'dry' | 'trickle' | 'running'; about?: string }
export interface Spring { id: string; name: string; x: number; z: number; state: 'dry' | 'trickle' | 'running'; about?: string }
export interface Zone { id: string; name: string; points: P2[]; about?: string; strength?: number }

/** What the Company built to carry water. */
export interface Conduit { id: string; name: string; kind: 'root' | 'aqueduct' | 'pipe' | 'canal'; points: P2[]; state: 'dry' | 'trickle' | 'running' | 'broken'; about?: string }
export interface Work { id: string; name: string; kind: 'collector' | 'dam' | 'pump' | 'tower' | 'gate' | 'wheel' | 'well' | 'depot'; x: number; z: number; about?: string }

export const PLACE_KINDS = ['capital', 'city', 'town', 'village', 'relay', 'home', 'works', 'ruin', 'wreck', 'story', 'view', 'secret', 'landmark'] as const;
export type PlaceKind = (typeof PLACE_KINDS)[number];
export interface Place {
  id: string; name: string; kind: PlaceKind; x: number; z: number;
  /** m it holds. */ radius: number;
  /** m around which the ground is levelled, and at which height (its own without it). */ flat?: number; y?: number;
  /** One line: what one sees. */ about: string;
  /** Why it is there: what it did before the Cut. */ role?: string;
  /** How far it is made: only on the map, a blockout to walk, or a finished place of the game. */ state?: 'reserved' | 'blockout' | 'built';
  /** For a view: ids of what must show from there. */ sees?: string[];
  /** Its own plan: public/world/cities/<plan>.json. */ plan?: string;
}

export const ROAD_KINDS = ['main', 'road', 'track', 'trail', 'rail'] as const;
export type RoadKind = (typeof ROAD_KINDS)[number];
/** Part of a road that does not lie on the ground. */
export interface Span { kind: 'bridge' | 'tunnel' | 'causeway' | 'broken'; name?: string; from: P2; to: P2 }
export interface Road {
  id: string; name: string; kind: RoadKind; points: P2[];
  /** Heights it must have near these places. */ level?: [x: number, z: number, y: number][];
  spans?: Span[];
  /** A street of a town: it takes the height of the ground the town built under it, and banks nothing of its own there. */ held?: boolean;
  /** What it is today: a road nobody keeps is still there, half under the sand. */ state?: 'kept' | 'worn' | 'buried' | 'cut';
  /** The stretch as it was meant: what one sees, in order, driving from its first point. */ beats?: string[];
  about?: string;
}

export type LimitKind = 'rampart' | 'sink' | 'storm' | 'customs' | 'roots' | 'sandsea';
/** An edge of the world: one cannot go past, and one sees why. */
export interface Limit { id: string; name: string; kind: LimitKind; points: P2[]; about?: string }

export interface WorldSpec {
  version: 1;
  id: string; name: string; about: string;
  /** When the workshop last wrote it into the repository. */
  edited?: string;
  /** m. The sheet; what is played is inside the limits. */
  size: { width: number; height: number };
  seed: number;
  relief: { levels: Level[]; plateaus: Plateau[]; ridges: Ridge[]; canyons: Canyon[]; mesas: Mesa[]; dunes: DuneField[]; basins: Basin[]; /** m of roughness of the open ground, where a region does not say. */ rough: number };
  regions: Region[];
  water: { rivers: River[]; springs: Spring[]; aquifers: Zone[] };
  network: { conduits: Conduit[]; works: Work[] };
  blight: Zone[];
  places: Place[];
  roads: Road[];
  limits: Limit[];
}

export const emptyWorld = (id: string, name: string): WorldSpec => ({
  version: 1, id, name, about: '', size: { width: 36000, height: 36000 }, seed: 19,
  relief: { levels: [], plateaus: [], ridges: [], canyons: [], mesas: [], dunes: [], basins: [], rough: 4 },
  regions: [], water: { rivers: [], springs: [], aquifers: [] }, network: { conduits: [], works: [] }, blight: [], places: [], roads: [], limits: [],
});

/** Reads a sheet, and says what is wrong with it rather than drawing half of it. */
export function parseWorld(text: string | object): WorldSpec {
  const raw = (typeof text === 'string' ? JSON.parse(text) : text) as Partial<WorldSpec>, base = emptyWorld(String(raw.id ?? 'world'), String(raw.name ?? 'Monde'));
  if (raw.version !== 1) throw new Error('Carte du monde : version inconnue');
  const spec: WorldSpec = { ...base, ...raw, relief: { ...base.relief, ...raw.relief }, water: { ...base.water, ...raw.water }, network: { ...base.network, ...raw.network } } as WorldSpec;
  const ids = new Set<string>(), once = (kind: string, list: { id: string }[]) => { for (const { id } of list) { const key = `${kind}:${id}`; if (!id || ids.has(key)) throw new Error(`Carte du monde : identifiant ${id ? 'en double' : 'manquant'} (${key})`); ids.add(key); } };
  once('plateau', spec.relief.plateaus); once('canyon', spec.relief.canyons); once('basin', spec.relief.basins); once('region', spec.regions); once('place', spec.places); once('road', spec.roads); once('river', spec.water.rivers); once('limit', spec.limits);
  for (const road of spec.roads) if (road.points.length < 2) throw new Error(`Carte du monde : la route ${road.id} n’a pas deux points`);
  return spec;
}

/** The same sheet as text: one line per thing, so that a change reads well in a commit. */
export function writeWorld(spec: WorldSpec): string {
  const line = (value: unknown) => JSON.stringify(value).replace(/,"/g, ', "').replace(/":/g, '": '), rows = (list: unknown[]) => (list.length ? `[\n    ${list.map(line).join(',\n    ')}\n  ]` : '[]');
  const group = (value: Record<string, unknown>) => `{\n  ${Object.entries(value).map(([key, part]) => `"${key}": ${Array.isArray(part) ? rows(part).replace(/\n {2}/g, '\n    ').replace(/\n {4}\]$/, '\n  ]') : line(part)}`).join(',\n  ')}\n }`;
  const { relief, water, network, regions, blight, places, roads, limits, ...head } = spec;
  return `{\n ${Object.entries(head).map(([key, value]) => `"${key}": ${line(value)}`).join(',\n ')},\n "relief": ${group(relief as unknown as Record<string, unknown>)},\n "regions": ${rows(regions)},\n "water": ${group(water as unknown as Record<string, unknown>)},\n "network": ${group(network as unknown as Record<string, unknown>)},\n "blight": ${rows(blight)},\n "places": ${rows(places)},\n "roads": ${rows(roads)},\n "limits": ${rows(limits)}\n}\n`;
}
