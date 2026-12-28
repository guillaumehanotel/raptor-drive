import type { Realm } from './index';

/** The irrigation as it was: `flow` counts the towns a stretch used to feed. A proposal drawn from the relief, nothing of it is on the ground yet. */
export interface Canal { points: [number, number][]; flow: number }
export interface Water { canals: Canal[]; springs: { x: number; z: number; name: string }[]; basins: { x: number; z: number; area: number }[] }

/** From three springs under the highest rocks to La Corolle, and from there to every town: by the low ground, in the old river beds when there is one. */
export function waterOf(realm: Realm): Water {
  const { survey } = realm, capital = realm.place('capital'), basins = survey.basins().map(({ x, z, area }) => ({ x, z, area }));
  if (!capital) return { canals: [], springs: [], basins };
  const { time, before } = survey.spread([survey.index(capital.x, capital.z)], (k, to, long) => {
    if (survey.edge[to] < 200) return Infinity;
    const climb = survey.height[to] - survey.height[k];
    return long * (1 + 14 * Math.abs(climb) / long + 1.2 * survey.rock[to] - 0.55 * Math.min(1, 1.6 * survey.trail[to]));
  });
  const springs: Water['springs'] = [], names = ['Source Haute', 'Source du Milieu', 'Source Basse'];
  const high: { x: number; z: number; worth: number }[] = [];
  for (let k = 0; k < survey.edge.length; k += 3) if (survey.edge[k] > 500 && time[k] < Infinity) { const p = survey.at(k), wide = survey.mean('height', p.x, p.z, 1100); high.push({ ...p, worth: wide }); }
  high.sort((a, b) => b.worth - a.worth);
  for (const p of high) {
    if (springs.length === 3) break;
    if (Math.hypot(p.x - capital.x, p.z - capital.z) > 5000 && springs.every((s) => Math.hypot(s.x - p.x, s.z - p.z) > 9000)) springs.push({ x: p.x, z: p.z, name: names[springs.length] });
  }
  const flow = new Map<number, number>(), ends = [...springs, ...realm.places.filter((p) => p.category === 'city' || p.category === 'town' || p.category === 'village')];
  for (const [n, end] of ends.entries()) for (let k = survey.index(end.x, end.z); k >= 0; k = before[k]) flow.set(k, (flow.get(k) ?? 0) + (n < springs.length ? 6 : 1));
  // Stretches between two forks.
  const fed = new Map<number, number[]>();
  for (const k of flow.keys()) { const to = before[k]; if (to >= 0) { const list = fed.get(to); if (list) list.push(k); else fed.set(to, [k]); } }
  const canals: Canal[] = [];
  for (const [k, list] of fed) if (list.length > 1 || before[k] < 0) for (let up of list) {
    const points: [number, number][] = [k, up].map((c) => { const p = survey.at(c); return [p.x, p.z]; }), amount = flow.get(up)!;
    for (let next = fed.get(up); next?.length === 1; next = fed.get(up)) { up = next[0]; const p = survey.at(up); points.push([p.x, p.z]); }
    canals.push({ points: points.map((p, n) => (n && n < points.length - 1 ? [(points[n - 1][0] + 2 * p[0] + points[n + 1][0]) / 4, (points[n - 1][1] + 2 * p[1] + points[n + 1][1]) / 4] : p)), flow: amount });
  }
  return { canals, springs, basins };
}
