import { type Category, DESERTS, type Desert, type PlaceSpec, SETTLED } from './config';
import type { Realm } from './index';
import { SPEEDS } from './roads';

/** What makes a good map. Each mark goes from 0 to 1, `about` says it with figures. */
export const CRITERIA = {
  deserts: 'Six déserts équilibrés', network: 'Routes d’un seul tenant', sites: 'Sites des villes', spacing: 'Distances entre villes', relief: 'Variété du relief', views: 'Panoramas',
  detours: 'Itinéraires de rechange', cliffs: 'Site vertical des Balcons', basin: 'Grand bassin sec', resources: 'Ressources par région', spread: 'Lieux bien répartis', access: 'Tout est accessible',
} as const;
export type Criterion = keyof typeof CRITERIA;
const WEIGHTS: Record<Criterion, number> = { deserts: 1.2, network: 1.3, sites: 1.2, spacing: 1.2, relief: 0.9, views: 0.8, detours: 1, cliffs: 1.4, basin: 1.2, resources: 0.8, spread: 1, access: 1.5 };
export interface Marks { total: number; marks: Record<Criterion, { mark: number; about: string }>; figures: Record<string, number> }

const between = (v: number, from: number, to: number) => Math.max(0, Math.min(1, (v - from) / (to - from)));
/** 1 inside the range, less and less outside of it. */
const within = (v: number, [low, high]: [number, number], out: number) => (v < low ? Math.max(0, 1 - (low - v) / out) : v > high ? Math.max(0, 1 - (v - high) / out) : 1);
const km = (m: number, digits = 1) => (m / 1000).toFixed(digits).replace('.', ',');

export function marksOf(realm: Realm): Marks {
  const { survey, roads, places, config, world } = realm, marks = {} as Marks['marks'], put = (name: Criterion, mark: number, about: string) => { marks[name] = { mark: Math.max(0, Math.min(1, mark)), about }; };
  let land = 0;
  const share = new Float64Array(6), forms = new Map<string, number>();
  for (let k = 0; k < survey.edge.length; k++) if (survey.edge[k] > 0) {
    land++;
    share[survey.desert[k]]++;
    if (k % 7 === 0) { const p = survey.at(k), f = world.region(p.x - world.origin.x, p.z - world.origin.z).kind.form; forms.set(f, (forms.get(f) ?? 0) + 1); }
  }
  const wanted = DESERTS.reduce((sum, d) => sum + config.shares[d], 0), off = DESERTS.reduce((worst, d, n) => Math.max(worst, Math.abs(share[n] / land - config.shares[d] / wanted)), 0), least = Math.min(...share) / land;
  put('deserts', least ? 1 - between(off, 0.01, 0.1) : 0, `le plus petit couvre ${Math.round(100 * least)} % de la carte`);
  put('network', between(roads.joined, 0.8, 0.98), `${Math.round(100 * roads.joined)} % des ${Math.round(roads.total / 1000)} km de routes sont reliés`);

  const by = (c: Category) => places.filter((p) => p.category === c), capital = realm.place('capital')!, balcons = realm.place('city.balcons')!, port = realm.place('city.port-a-sec')!, towns = by('town');
  const flat = survey.uneven(capital.x, capital.z, 1200), bumps = towns.map((t) => survey.uneven(t.x, t.z, 320)), rough = bumps.reduce((a, b) => a + b, 0) / Math.max(1, towns.length);
  const home = +(capital.region === 'mojave') + +(balcons.region === 'arizona') + +(port.region === 'atacama');
  put('sites', 0.45 * (1 - between(flat, 5, 20)) + 0.25 * home / 3 + 0.3 * (1 - between(rough, 3, 12)) * (towns.length / 6), `La Corolle sur un terrain ondulant de ${Math.round(flat)} m, ${home} grandes villes sur 3 dans leur région`);

  const speeds = SPEEDS, major = [capital, balcons, port, ...towns], from = new Map(major.map((p) => [p.id, roads.find(p.x, p.z, 3000, -1, (v) => roads.main[v] === 1)]));
  const reach = (a: PlaceSpec) => roads.search(from.get(a.id)!, -1, speeds).time, times = reach(capital), minutes = (p: PlaceSpec) => times[from.get(p.id)!] / 60;
  const cities = [minutes(balcons), minutes(port), reach(balcons)[from.get(port.id)!] / 60], trips = towns.map(minutes).filter(Number.isFinite), mean = trips.reduce((a, b) => a + b, 0) / Math.max(1, trips.length);
  put('spacing', (cities.reduce((s, m) => s + within(m, [4, 9.5], 4), 0) / 3) * 0.65 + within(mean, [2.7, 6], 3.4) * 0.35, `La Corolle à ${Math.round(cities[0])} min des Balcons et ${Math.round(cities[1])} min de Port-à-Sec ; ${Math.round(cities[2])} min entre elles`);

  const heights = [...survey.height].filter((_, k) => survey.edge[k] > 1500).sort((a, b) => a - b), low = heights[Math.floor(heights.length * 0.02)], high = heights[Math.floor(heights.length * 0.98)];
  const count = [...forms.values()].reduce((a, b) => a + b, 0), kinds = [...forms.values()].map((n) => n / count), mix = -kinds.reduce((s, p) => s + p * Math.log(p), 0) / Math.log(6);
  put('relief', 0.6 * between(mix, 0.6, 0.97) + 0.4 * between(high - low, 60, 170), `${forms.size} familles de relief, ${Math.round(high - low)} m entre les creux et les hauteurs`);

  const views = by('view').length;
  put('views', between(views, 6, 16), `${views} points de vue près d’une route`);

  // A second way is one that shares little with the first, and is not twice as long.
  let detours = 0;
  const pairs: [PlaceSpec, PlaceSpec][] = [[capital, balcons], [capital, port], [balcons, port], ...towns.map((t): [PlaceSpec, PlaceSpec] => [capital, t])];
  for (const [a, b] of pairs) {
    const [s, t] = [from.get(a.id)!, from.get(b.id)!];
    if (s < 0 || t < 0) continue;
    const first = roads.trace(roads.search(s, t, speeds), t, speeds), second = roads.trace(roads.search(s, t, speeds, new Map([...first.ways.keys()].map((w) => [w, 4]))), t, speeds);
    let shared = 0;
    for (const [w, long] of second.ways) if (first.ways.has(w)) shared += long;
    if (second.distance && second.duration < 1.7 * first.duration && shared < 0.45 * second.distance) detours++;
  }
  put('detours', detours / pairs.length, `${detours} liaisons sur ${pairs.length} ont une seconde route`);

  const [foot, top] = survey.range(balcons.x, balcons.z, 640), stone = survey.mean('rock', balcons.x, balcons.z, 640);
  put('cliffs', 0.7 * between(top - foot, 40, 130) + 0.3 * between(stone, 0.12, 0.45), `${Math.round(top - foot)} m de dénivelé dans un rayon de 600 m, roche ${Math.round(stone * 100)} %`);
  const basins = survey.basins(), near = basins.find((b) => Math.min(...b.cells.map((k) => { const p = survey.at(k); return Math.hypot(p.x - port.x, p.z - port.z); })) < 900);
  put('basin', near ? 0.75 * between(near.area, 2, 14) + 0.25 * (1 - between(survey.uneven(port.x, port.z, 800), 4, 14)) : 0, near ? `Port-à-Sec au bord d’un bassin de ${Math.round(near.area)} km²` : 'Port-à-Sec sans bassin');

  // What each region gives: wells, pumps, quarries to put back to work, wrecks to strip, relays to stop at.
  const stock = DESERTS.map((d) => places.filter((p) => p.region === d && (p.category === 'works' || p.category === 'wreck' || p.category === 'relay'))), poorest = Math.min(...stock.map((list) => Math.min(list.filter((p) => p.category === 'works').length, 4) + Math.min(list.filter((p) => p.category === 'wreck').length, 3) + Math.min(list.filter((p) => p.category === 'relay').length, 5)));
  put('resources', between(poorest, 4, 11), `au moins ${Math.min(...stock.map((list) => list.length))} installations, épaves ou relais par région`);

  // From anywhere, how far the closest place is.
  let sum = 0, lost = 0, seen = 0;
  for (let k = 0; k < survey.edge.length; k += 11) if (survey.edge[k] > 1200) {
    const p = survey.at(k);
    let gap = Infinity;
    for (const q of places) gap = Math.min(gap, Math.hypot(p.x - q.x, p.z - q.z));
    sum += gap; seen++;
    if (gap > 3200) lost++;
  }
  const gap = sum / Math.max(1, seen), content = DESERTS.map((d: Desert) => places.filter((p) => p.region === d).length), even = Math.min(...content) / Math.max(1, Math.max(...content));
  put('spread', 0.5 * (1 - between(gap, 1000, 2200)) + 0.25 * (1 - between(lost / seen, 0, 0.08)) + 0.25 * between(even, 0.25, 0.75), `un lieu à ${km(gap)} km en moyenne, de ${Math.min(...content)} à ${Math.max(...content)} lieux par région`);

  const cut = places.filter((p) => { const v = roads.find(p.x, p.z, SETTLED.includes(p.category) ? 400 : 2200, -1, (n) => roads.main[n] === 1); return v < 0; }), hard = cut.filter((p) => SETTLED.includes(p.category));
  put('access', hard.length ? 0 : 1 - between(cut.length, 0, 10), cut.length ? `${cut.length} ${cut.length > 1 ? "lieux" : "lieu"} loin de toute route${hard.length ? `, dont ${hard.map((p) => p.name).join(', ')}` : ''}` : 'aucun lieu coupé des routes');

  let total = 0, weight = 0;
  for (const name of Object.keys(CRITERIA) as Criterion[]) { total += WEIGHTS[name] * marks[name].mark; weight += WEIGHTS[name]; }
  return {
    total: Math.round(1000 * total / weight) / 10, marks,
    figures: { area: Math.round(land * survey.step ** 2 / 1e6), roads: Math.round(roads.total / 1000), joined: roads.joined, places: places.length, cityMinutes: cities[0], portMinutes: cities[1], low, high },
  };
}
