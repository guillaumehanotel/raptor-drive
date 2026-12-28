import { type Kind, minor, type Site, SPACING } from '../atlas';
import { nounsOf, type Feature } from '../features';
import type { NetworkAtlas } from '../network-atlas';
import { infestation } from '../tableaux';
import { type Category, type Content, DESERTS, type Desert, type PlaceSpec, type RealmConfig, type RoadSpec, type ZoneSpec } from './config';
import type { RealmWorld } from './ground';
import { of, RELAYS, SCENERY, slug, TOWNS, VILLAGES, ZONES } from './names';
import { Heap, type Roads } from './roads';
import type { Survey } from './survey';

/** How many of each. The first five are the hypothesis of the analysis, the others are at most: a place needs a real spot. */
export const COUNTS: Record<Category, number> = {
  capital: 1, city: 2, town: 6, village: 12, relay: 40, works: 26, wreck: 18, ruin: 16, challenge: 14, climb: 12, view: 16, secret: 10, anomaly: 12, story: 8,
};
export const RADII: Record<Category, number> = { capital: 1250, city: 650, town: 300, village: 130, relay: 45, works: 90, wreck: 80, ruin: 90, challenge: 80, climb: 120, view: 25, secret: 25, anomaly: 80, story: 60 };

interface Spot { x: number; z: number }
interface Junction extends Spot { degree: number; highway: boolean }
export interface Sited { places: PlaceSpec[]; roads: RoadSpec[]; zones: ZoneSpec[] }

const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const nearest = (p: Spot, all: Spot[]) => all.reduce((least, q) => Math.min(least, far(p, q)), Infinity);

/** Every place the generator built in the realm, in its coordinates. */
export function sceneryOf(world: RealmWorld, survey: Survey): Site[] {
  const { atlas, origin } = world, found: Site[] = [], cell = (v: number) => Math.floor(v / SPACING);
  for (let j = cell(survey.z0 - origin.z + 512); j <= cell(-survey.z0 - origin.z + 512); j++) for (let i = cell(survey.x0 - origin.x); i <= cell(-survey.x0 - origin.x); i++) {
    for (const s of atlas.district(i, j).sites) if (s.kind in SCENERY || s.kind === 'fuel' || s.kind === 'truckstop') found.push({ ...s, x: s.x + origin.x, z: s.z + origin.z });
  }
  return found.filter((s) => world.border.distance(s.x, s.z) > 350);
}

/** The great shapes of the relief, in the coordinates of the realm. */
export function formationsOf(world: RealmWorld, survey: Survey): Feature[] {
  const { origin } = world, found = new Map<string, Feature>(), cell = (v: number) => Math.floor(v / SPACING);
  for (let j = cell(survey.z0 - origin.z + 512); j <= cell(-survey.z0 - origin.z + 512); j++) for (let i = cell(survey.x0 - origin.x); i <= cell(-survey.x0 - origin.x); i++) {
    for (const f of world.featuresOf(i, j)) found.set(`${Math.round(f.x)},${Math.round(f.z)}`, { ...f, x: f.x + origin.x, z: f.z + origin.z });
  }
  return [...found.values()].filter((f) => world.border.distance(f.x, f.z) > 300);
}

/** Finds where everything goes. The same seed and the same settings always give the same answer. */
export function findSites(config: RealmConfig, world: RealmWorld, survey: Survey, roads: Roads): Sited {
  const { origin, border } = world, size = Math.sqrt(config.width * config.height), scale = size / 36700, places: PlaceSpec[] = [], own: RoadSpec[] = [];
  const desertAt = (p: Spot): Desert => DESERTS[survey.desert[survey.index(p.x, p.z)]];
  const settled = () => places.filter((p) => p.radius > 40);
  const add = (id: string, category: Category, name: string, { x, z }: Spot, content: Content, more: Partial<PlaceSpec> = {}) => {
    const place: PlaceSpec = { id, category, name, x: Math.round(x), z: Math.round(z), radius: RADII[category], content, region: desertAt({ x, z }), ...more };
    places.push(place);
    return place;
  };
  const ground = (p: Spot) => Math.round(world.place(p.x - origin.x, p.z - origin.z).height * 10) / 10;

  // ---- Where roads meet
  const { network } = world.atlas as NetworkAtlas, { mesh } = network, junctions: Junction[] = [];
  const [i0, j0] = mesh.cellOf(survey.x0 - origin.x, survey.z0 - origin.z), [i1, j1] = mesh.cellOf(-survey.x0 - origin.x, -survey.z0 - origin.z);
  for (let i = i0 - 1; i <= i1 + 1; i++) for (let j = j0 - 1; j <= j1 + 1; j++) {
    const n = mesh.node(i, j), x = n.x + origin.x, z = n.z + origin.z, v = roads.find(x, z, 60);
    if (border.distance(x, z) < 1200 || v < 0 || !roads.main[v]) continue;
    const all = network.roads(n).map((l) => network.family(l));
    junctions.push({ x, z, degree: all.length, highway: all.includes('highway') });
  }

  // ---- La Corolle: open level ground where many roads meet, near the middle, several deserts around
  const deserts = (p: Spot, reach: number) => { const seen = new Set<number>(); for (let k = 0; k < 12; k++) seen.add(survey.desert[survey.index(p.x + reach * Math.cos(k * 0.5236), p.z + reach * Math.sin(k * 0.5236))]); return seen.size; };
  const best = <T extends Spot>(all: T[], score: (p: T) => number): T | null => { let top: T | null = null, most = -Infinity; for (const p of all) { const s = score(p); if (s > most) { most = s; top = p; } } return top; };
  const heart = best(junctions, (p) => 0.45 * p.degree + (p.highway ? 0.7 : 0) + 0.45 * deserts(p, 4200 * scale) - survey.uneven(p.x, p.z, 1100) / 6 - 3 * survey.mean('rock', p.x, p.z, 1100)
    - 1.2 * survey.mean('salt', p.x, p.z, 1100) - 5 * Math.max(0, Math.hypot(p.x / config.width, p.z / config.height) - 0.06) - (border.distance(p.x, p.z) < 6000 * scale ? 3 : 0) + (desertAt(p) === 'mojave' ? 3 : 0)) ?? { x: 0, z: 0 };
  const capital = add('capital', 'capital', 'La Corolle', heart, 'planned', { level: ground(heart) });

  // ---- Les Balcons: the foot of the highest walls within reach of a road
  const cells: Spot[] = [];
  for (let k = 0; k < survey.edge.length; k++) if (survey.edge[k] > 2600 * Math.min(1, scale)) cells.push(survey.at(k));
  const cliff = best(cells, (p) => {
    const away = far(p, capital);
    if (away < 6500 * scale || away > 21000 * scale) return -Infinity;
    const here = survey.height[survey.index(p.x, p.z)], rock = survey.mean('rock', p.x, p.z, 480);
    if (rock < 0.12) return -Infinity;
    const [low, high] = survey.range(p.x, p.z, 480), rise = high - low;
    if (rise < 45 || here - low > 0.3 * rise) return -Infinity;
    const road = roads.find(p.x, p.z, 1500);
    if (road < 0) return -Infinity;
    return Math.min(170, rise) / 34 - Math.hypot(roads.xs[road] - p.x, roads.zs[road] - p.z) / 900 + 3 * Math.min(0.5, rock) + (desertAt(p) === 'arizona' ? 3.5 : 0) - Math.abs(away - 13000 * scale) / (9000 * scale);
  }) ?? best(cells, (p) => survey.uneven(p.x, p.z, 480))!;
  const cliffs = add('city.balcons', 'city', 'Les Balcons', cliff, 'planned', { radius: 550 });

  // ---- Port-à-Sec: on the shore of the widest dry basin
  const basins = survey.basins(), shore = (b: (typeof basins)[number]) => b.cells.map((k) => survey.at(k)).filter((p) => survey.edge[survey.index(p.x, p.z)] > 2200 * Math.min(1, scale));
  const port = best(basins.slice(0, 6).flatMap((b) => shore(b).map((p) => ({ ...p, area: b.area }))), (p) => {
    if (far(p, capital) < 7000 * scale || far(p, cliffs) < 7000 * scale) return -Infinity;
    const share = survey.mean('salt', p.x, p.z, 1100), road = roads.find(p.x, p.z, 1800);
    return Math.min(12, p.area) / 4 - 5 * Math.abs(share - 0.62) - survey.uneven(p.x, p.z, 800) / 7 - (road < 0 ? 3 : Math.hypot(roads.xs[road] - p.x, roads.zs[road] - p.z) / 1500) + (desertAt(p) === 'atacama' ? 3 : 0);
  }) ?? best(cells.filter((p) => far(p, capital) > 6000 * scale && far(p, cliffs) > 5000 * scale), (p) => survey.mean('salt', p.x, p.z, 640) * 8 - survey.uneven(p.x, p.z, 800))!;
  add('city.port-a-sec', 'city', 'Port-à-Sec', port, 'planned');

  // ---- One town in each desert, at a junction
  const middles = DESERTS.map((_, n) => { let x = 0, z = 0, count = 0; for (let k = 0; k < survey.edge.length; k += 3) if (survey.desert[k] === n && survey.edge[k] > 0) { const p = survey.at(k); x += p.x; z += p.z; count++; } return { x: x / Math.max(1, count), z: z / Math.max(1, count) }; });
  for (const [n, desert] of DESERTS.entries()) {
    const gap = 4300 * scale, spot = best(junctions.filter((p) => desertAt(p) === desert && border.distance(p.x, p.z) > 1900), (p) => 2.4 * Math.min(1, nearest(p, places) / gap) + 0.3 * p.degree
      - survey.uneven(p.x, p.z, 320) / 5 - 2 * survey.mean('rock', p.x, p.z, 320) - far(p, middles[n]) / (7000 * scale) - (nearest(p, places) < 3600 * Math.min(1, scale) ? 9 : 0));
    if (spot) add(`town.${slug(TOWNS[desert])}`, 'town', TOWNS[desert], spot, 'planned', { level: ground(spot) });
  }

  // ---- Along the roads: villages, then relays, each as far as it can from the others
  const along: Spot[] = [];
  for (let v = 0; v < roads.size; v += 2) if (roads.main[v] && border.distance(roads.xs[v], roads.zs[v]) > 900) along.push({ x: roads.xs[v], z: roads.zs[v] });
  const level = along.filter((p) => survey.uneven(p.x, p.z, 160) < 5 && survey.mean('rock', p.x, p.z, 160) < 0.25);
  for (const round of [0, 1]) for (const desert of DESERTS) {
    const spot = best(level.filter((p) => desertAt(p) === desert), (p) => Math.min(5200 * scale, nearest(p, settled())) / 1000 - survey.uneven(p.x, p.z, 160) / 6);
    if (spot && nearest(spot, settled()) > 1500) add(`village.${slug(VILLAGES[desert][round])}`, 'village', VILLAGES[desert][round], spot, VILLAGES[desert][round] === 'Les Pommes' ? 'planned' : 'free', { level: ground(spot) });
  }
  const scenery = sceneryOf(world, survey), stations = scenery.filter((s) => s.kind === 'fuel' || s.kind === 'truckstop').filter((s) => { const v = roads.find(s.x, s.z, 260); return v >= 0 && roads.main[v]; });
  // The relay to bring back to life is the first one met on leaving the capital, in the desert where one begins.
  const first = best([...stations, ...level], (p) => { const d = far(p, capital); return -Math.abs(d - 4200 * scale) / 1000 - (nearest(p, places.slice(1)) < 1800 ? 5 : 0) + (desertAt(p) === 'mojave' ? 2.5 : 0) + ('kind' in p ? 0.8 : 0); });
  const names = Object.fromEntries(DESERTS.map((d) => [d, [...RELAYS[d]]])) as Record<Desert, string[]>;
  if (first) add('relay.trois-gouttes', 'relay', 'Les Trois-Gouttes', first, 'planned', 'kind' in first ? { scenery: (first as Site).kind } : { level: ground(first) });
  while (places.filter((p) => p.category === 'relay').length < COUNTS.relay) {
    const all = settled(), open = (p: Spot) => names[desertAt(p)].length > 0;
    const spot = best([...stations.filter(open), ...level.filter(open)], (p) => nearest(p, all) * ('kind' in p ? 1.7 : 1));
    if (!spot || nearest(spot, all) < 900) break;
    const name = names[desertAt(spot)].shift()!, kind = 'kind' in spot ? (spot as Site).kind : undefined;
    add(`relay.${slug(name)}`, 'relay', name, spot, kind ? 'scenery' : 'free', kind ? { scenery: kind } : { level: ground(spot) });
  }

  // ---- What the generator built, and the great shapes
  const named = [...places], takes = new Map<string, number>(), used = new Set(places.map((p) => p.name));
  const call = (noun: string, p: Spot) => {
    for (const q of [...named].sort((a, b) => far(a, p) - far(b, p))) { const name = `${noun} ${of(q.name)}`; if (!used.has(name)) { used.add(name); return name; } }
    return noun;
  };
  /** The most scattered ones of a list. */
  const spread = (category: Category, all: { x: number; z: number; noun: string; content: Content; scenery?: string; bonus?: number }[], least: number, clear = 380) => {
    const mine: Spot[] = [], busy = settled().filter((p) => p.category !== 'relay' || p.content !== 'scenery');
    const open = all.filter((p) => busy.every((q) => far(p, q) > q.radius + clear));
    while (mine.length < COUNTS[category]) {
      const spot = best(open, (p) => Math.min(6000, nearest(p, mine)) * (1 + (p.bonus ?? 0)));
      if (!spot || nearest(spot, mine) < least) break;
      const region = desertAt(spot), key = `${category}.${region}`, n = (takes.get(key) ?? 0) + 1;
      takes.set(key, n);
      mine.push(spot);
      add(`${key}-${n}`, category, call(spot.noun, spot), spot, spot.content, spot.scenery ? { scenery: spot.scenery } : {});
    }
  };
  const built = (category: Category) => scenery.filter((s) => SCENERY[s.kind as Kind]?.[0] === category).map((s) => ({ x: s.x, z: s.z, noun: SCENERY[s.kind as Kind]![1], content: 'scenery' as const, scenery: s.kind, bonus: minor(s) ? 0 : 0.3 }));
  const formations = formationsOf(world, survey);
  const zones = findZones(config, world, survey, settled());
  spread('works', built('works'), 1300);
  spread('wreck', built('wreck'), 1300);
  spread('ruin', built('ruin'), 1300);
  spread('challenge', built('challenge'), 1100, 150);
  spread('secret', built('secret'), 1300, 150);
  spread('view', [...built('view'), ...panoramas(survey, roads)], 1500, 150);
  spread('climb', formations.filter((f) => ['split', 'gates', 'monolith', 'dryfall', 'cirque', 'amphitheatre', 'forest', 'horseshoe'].includes(f.kind)).map((f) => ({ x: f.x, z: f.z, noun: nounsOf(f.kind)[0], content: 'free' as const, scenery: f.kind, bonus: f.height / 300 })), 2000);
  spread('anomaly', [...built('anomaly'), ...zones.map((z) => ({ x: z.x, z: z.z, noun: 'Fissures', content: 'free' as const, bonus: 1 })), ...formations.filter((f) => f.kind === 'meteor').map((f) => ({ x: f.x, z: f.z, noun: 'Cratère', content: 'free' as const, scenery: f.kind }))], 1600);
  // The roads that used to go further: proof that there is an outside.
  const closed: { x: number; z: number; noun: string; content: Content; bonus: number }[] = [];
  for (const { kind, points } of roads.ways) if (kind === 'highway' || kind === 'road') for (const n of [0, points.length / 3 - 1]) {
    const inward = n ? -3 : 3;
    for (let k = n * 3, steps = 0; k >= 0 && k < points.length && steps < 400; k += inward, steps++) {
      const d = border.distance(points[k], points[k + 1]);
      if (d < 40) continue;
      if (steps && d < 300) closed.push({ x: points[k], z: points[k + 1], noun: 'Route condamnée', content: 'free', bonus: kind === 'highway' ? 1.5 : 0 });
      break;
    }
  }
  spread('story', closed, 5200 * scale, 0);

  for (const place of places) if (place.category === 'capital' || place.category === 'city' || place.category === 'town' || place.category === 'village' || place.category === 'relay') {
    const road = connect(place, world, survey, roads);
    if (road) own.push(road);
  }
  return { places, roads: own, zones };
}

/** Where one sees the furthest, close to a road: well above what is all around. */
function panoramas(survey: Survey, roads: Roads): { x: number; z: number; noun: string; content: Content; bonus: number }[] {
  const found: { x: number; z: number; noun: string; content: Content; bonus: number }[] = [];
  for (let k = 0; k < survey.edge.length; k++) if (survey.edge[k] > 1700) {
    const { x, z } = survey.at(k), above = survey.height[k] - survey.mean('height', x, z, 1600);
    if (above < 32) continue;
    const [, high] = survey.range(x, z, 480);
    if (high > survey.height[k] + 1 || roads.find(x, z, 700) < 0) continue;
    found.push({ x, z, noun: 'Panorama', content: 'free', bonus: Math.min(1, above / 90) });
  }
  return found;
}

/** Where the Chiendent is at work under the ground, as the generator has it, far from the towns. */
function findZones(config: RealmConfig, { origin }: RealmWorld, survey: Survey, settled: PlaceSpec[]): ZoneSpec[] {
  const zones: ZoneSpec[] = [], scale = Math.sqrt(config.width * config.height) / 36700, spots: { x: number; z: number; weed: number }[] = [];
  for (let k = 0; k < survey.edge.length; k += 2) if (survey.edge[k] > 1500) {
    const p = survey.at(k), weed = infestation(p.x - origin.x, p.z - origin.z, config.seed);
    if (weed > 0.5) spots.push({ ...p, weed });
  }
  while (zones.length < 6) {
    let top: (typeof spots)[number] | null = null, most = 0;
    for (const p of spots) {
      const room = settled.reduce((least, q) => Math.min(least, far(p, q) - q.radius), Infinity);
      if (room < 700 || nearest(p, zones) < 5200 * scale) continue;
      const worth = p.weed + Math.min(1, room / 2500);
      if (worth > most) { most = worth; top = p; }
    }
    if (!top) break;
    const spot = top, room = settled.reduce((least, q) => Math.min(least, far(spot, q) - q.radius), Infinity), name = ZONES[zones.length];
    zones.push({ id: `zone.${slug(name)}`, kind: 'corrupted', name, x: Math.round(spot.x), z: Math.round(spot.z), radius: Math.round(Math.max(600, Math.min([1600, 1250, 1000, 1350, 800, 900][zones.length] * Math.min(1.2, scale), room * 0.8)) / 10) * 10 });
  }
  return zones;
}

const TRACE = { cell: 40, reach: 2600, grade: 0.09, piece: 20 };

/** A road from a place to the network, when none passes there: through the easiest ground, in hairpins if it has to. */
export function connect(place: PlaceSpec, world: RealmWorld, survey: Survey, roads: Roads): RoadSpec | null {
  const { origin, border } = world, main = (v: number) => roads.main[v] === 1, close = roads.find(place.x, place.z, 6000, -1, main);
  if (close < 0) return null;
  const gap = Math.hypot(roads.xs[close] - place.x, roads.zs[close] - place.z);
  if (gap < Math.max(70, place.category === 'relay' ? 200 : 70)) return null;
  const { cell, grade, piece } = TRACE, reach = Math.min(TRACE.reach, gap * 1.5 + 500), side = Math.ceil(reach / cell) * 2 + 1, half = (side - 1) / 2;
  const heights = new Float32Array(side * side).fill(NaN), at = (k: number): Spot => ({ x: place.x + (k % side - half) * cell, z: place.z + (Math.floor(k / side) - half) * cell });
  const height = (k: number) => { if (Number.isNaN(heights[k])) { const p = at(k); heights[k] = border.distance(p.x, p.z) < 300 ? 9999 : world.place(p.x - origin.x, p.z - origin.z).height; } return heights[k]; };
  const time = new Float64Array(side * side).fill(Infinity), before = new Int32Array(side * side).fill(-1), heap = new Heap(), start = half * side + half;
  time[start] = 0;
  heap.push(start, 0);
  let end = -1, joint = -1;
  while (heap.size) {
    const k = heap.pop();
    if (heap.last > time[k]) continue;
    const p = at(k), v = roads.find(p.x, p.z, 48, -1, main);
    if (v >= 0) { end = k; joint = v; break; }
    const i = k % side, j = (k - i) / side;
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) {
      if ((!a && !b) || (Math.abs(a) !== 1 && Math.abs(b) !== 1) || i + a < 0 || i + a >= side || j + b < 0 || j + b >= side) continue;
      const to = k + b * side + a, long = Math.hypot(a, b) * cell, slope = Math.abs(height(to) - height(k)) / long;
      const t = time[k] + long * (1 + 260 * Math.max(0, slope - 0.05) ** 1.5);
      if (t < time[to]) { time[to] = t; before[to] = k; heap.push(to, t); }
    }
  }
  if (end < 0) return null;
  let line: Spot[] = [{ x: roads.xs[joint], z: roads.zs[joint] }];
  for (let k = end; k >= 0; k = before[k]) line.push(at(k));
  // Corners cut twice, then a point every 20 m.
  for (let round = 0; round < 3; round++) line = [line[0], ...line.slice(1).flatMap((q, n) => { const p = line[n]; return [{ x: p.x * 0.75 + q.x * 0.25, z: p.z * 0.75 + q.z * 0.25 }, { x: p.x * 0.25 + q.x * 0.75, z: p.z * 0.25 + q.z * 0.75 }]; }), line[line.length - 1]];
  const even: Spot[] = [line[0]];
  for (let n = 1, left = piece; n < line.length; n++) {
    let p = line[n - 1];
    const q = line[n];
    for (let long = far(p, q); long >= left; long = far(p, q)) { const t = left / long; p = { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t }; even.push(p); left = piece; }
    left -= far(p, q);
  }
  even.push(line[line.length - 1]);
  // The ground, planed until no stretch is steeper than what a road may be.
  const y = even.map((p) => world.place(p.x - origin.x, p.z - origin.z).height), last = y.length - 1;
  if (place.level !== undefined) y[last] = place.level;
  for (let round = 0; round < 160; round++) for (let n = 1; n < last; n++) {
    const mean = (y[n - 1] + y[n + 1]) / 2, most = grade * piece;
    y[n] += 0.35 * (mean - y[n]);
    y[n] = Math.max(y[n - 1] - most, y[n + 1] - most, Math.min(y[n - 1] + most, y[n + 1] + most, y[n]));
  }
  const round = (v: number) => Math.round(v * 10) / 10;
  return { id: `road.${place.id}`, name: `Route ${of(place.name)}`, from: place.id, to: '', width: 5.2, dirt: false, points: even.map((p, n): [number, number, number] => [round(p.x), round(p.z), round(y[n])]) };
}
