import * as THREE from 'three';
import { smoothstep } from '../noise';
import type { Point, Realm } from '../realm';
import { along, type Site } from '../relay/site';

/** Where the first delivery takes place on the finite map: its two ends, and the road between them. Metres around the relay. */
export interface Way {
  /** The relay on the map: the (0, 0) of the scene. */
  center: Point;
  relay: Site;
  garage: { at: { x: number; y: number; z: number }; heading: number };
  /** From the garage to the relay, a point every 10 m. */
  road: [number, number][];
  /** The end of it, and where it goes on past the relay. */
  through: [number, number][];
  long: number;
  /** Toward the capital, from the relay. */
  city: number;
}
const FROM = 2300, TO = 3300, ASIDE = 27, COURT = 26; // m: of road between the two, from the road to the door, to the middle of the relay

const turnTo = (x: number, z: number) => Math.atan2(x, z);

export function layOut(realm: Realm): Way {
  const spot = realm.place('relay.trois-gouttes'), capital = realm.places.find((p) => p.category === 'capital');
  if (!spot || !capital) throw new Error('This map has no Trois-Gouttes');
  // The tar that passes by: the relay turns its front to it.
  const tar = nearest(realm, spot);
  if (!tar) throw new Error('No road by the Trois-Gouttes');
  // Every road that leaves the relay, seen through the towns it leads to: the one that turns its back on the capital.
  let best: { score: number; way: Way } | null = null;
  for (const to of realm.near(spot.x, spot.z, 14000)) {
    if (to.id === spot.id || Math.hypot(to.x - spot.x, to.z - spot.z) < FROM) continue;
    const found = realm.route(spot.id, to.id);
    if (!found) continue;
    // The first steps go from the place to its road.
    const all = flat(found.points), first = { x: spot.x, z: spot.z }, from = all.findIndex((p, k) => k > 0 && along(tar.path, p.x, p.z)[0] < 2), road: [number, number][] = [[tar.x - first.x, tar.z - first.z]], lengths = [0];
    if (from < 0) continue;
    for (const p of all.slice(from)) {
      const x = p.x - first.x, z = p.z - first.z, [a, b] = road[road.length - 1], step = Math.hypot(x - a, z - b);
      if (step < 1) continue;
      road.push([x, z]); lengths.push(lengths[lengths.length - 1] + step);
      if (lengths[lengths.length - 1] > TO + 60) break;
    }
    if (lengths[lengths.length - 1] < TO) continue;
    const center = { x: first.x, z: first.z }, height = (x: number, z: number) => realm.height(x + center.x, z + center.z), city = turnTo(capital.x - center.x, capital.z - center.z);
    for (let k = 3; k < road.length - 2; k++) if (lengths[k] > FROM && lengths[k] < TO) for (const side of [-1, 1]) {
      const [x, z] = road[k], dx = road[k + 1][0] - road[k - 1][0], dz = road[k + 1][1] - road[k - 1][1], long = Math.hypot(dx, dz) || 1, nx = (-dz / long) * side, nz = (dx / long) * side, gx = x + nx * ASIDE, gz = z + nz * ASIDE, y = height(x, z);
      let rough = 0;
      for (let a = 0; a < 12; a++) rough = Math.max(rough, Math.abs(height(gx + 26 * Math.sin(a * 0.5236), gz + 26 * Math.cos(a * 0.5236)) - y));
      const clear = Math.min(...road.map(([a, b], n) => (Math.abs(n - k) < 6 ? 99 : Math.hypot(a - gx, b - gz)))), away = turnTo(x, z), back = Math.cos(away - city);
      const score = -rough * 0.35 - back * 2.2 - (clear < 45 ? 9 : 0) - 0.4 * nz; // its door to the sun of the afternoon
      if (best && score <= best.score) continue;
      // The relay: beside the road, its front to it.
      const [rx, rz] = road[0], s = Math.hypot(rx, rz) > 3 ? (tar.dz * rx - tar.dx * rz > 0 ? 1 : -1) : tar.dx < 0 ? 1 : -1, px = tar.dz * s, pz = -tar.dx * s;
      const relay: Site = { heading: turnTo(px, pz), at: new THREE.Vector3(rx - px * COURT, height(0, 0), rz - pz * COURT) };
      best = { score, way: { center, relay, garage: { at: { x: gx, y: y + 0.05, z: gz }, heading: turnTo(-nx, -nz) }, road: road.slice(0, k + 1).reverse(), through: [], long: lengths[k], city } };
    }
  }
  if (!best) throw new Error('No road to the Trois-Gouttes');
  const { way } = best;
  way.road = evenly(way.road);
  way.through = tar.path.map(([x, z]): [number, number] => [x - way.center.x, z - way.center.z]);
  return way;
}
/** The closest point of the closest tarred road, its direction, and 200 m of it on both sides. */
function nearest(realm: Realm, { x, z }: Point): { x: number; z: number; dx: number; dz: number; path: [number, number][] } | null {
  let least = 220, found: ReturnType<typeof nearest> = null;
  for (const { kind, points } of realm.ways) if (kind === 'highway' || kind === 'road') for (let k = 0; k + 5 < points.length; k += 3) {
    const ax = points[k], az = points[k + 1], bx = points[k + 3] - ax, bz = points[k + 4] - az, t = Math.min(1, Math.max(0, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1))), gap = Math.hypot(ax + bx * t - x, az + bz * t - z);
    if (gap >= least) continue;
    least = gap;
    const long = Math.hypot(bx, bz) || 1, path: [number, number][] = [];
    for (let n = 0; n + 2 < points.length; n += 3) if (Math.hypot(points[n] - x, points[n + 1] - z) < 320) path.push([points[n], points[n + 1]]);
    found = { x: ax + bx * t, z: az + bz * t, dx: bx / long, dz: bz / long, path };
  }
  return found;
}
function evenly(path: [number, number][], step = 10): [number, number][] {
  const out: [number, number][] = [path[0]];
  let left = step;
  for (let k = 0; k + 1 < path.length; k++) {
    const [ax, az] = path[k], [bx, bz] = path[k + 1], long = Math.hypot(bx - ax, bz - az);
    for (; left < long; left += step) out.push([ax + ((bx - ax) * left) / long, az + ((bz - az) * left) / long]);
    left -= long;
  }
  out.push(path[path.length - 1]);
  return out;
}
function flat(points: unknown): Point[] {
  const list = points as (Point | [number, number])[];
  if (typeof (points as ArrayLike<number>)[0] === 'number') { const raw = points as ArrayLike<number>, stride = raw.length % 3 === 0 && raw.length % 2 ? 3 : 2; return Array.from({ length: raw.length / stride }, (_, k) => ({ x: raw[k * stride], z: raw[k * stride + 1] })); }
  return Array.from(list, (p) => (Array.isArray(p) ? { x: p[0], z: p[1] } : p));
}

/** Around the garage, a flat yard. `road` keeps the height it has. */
export function yard({ garage: { at }, road }: Way, x: number, z: number, base: number): number {
  const far = Math.hypot(x - at.x, z - at.z);
  if (far > 52) return base;
  const [gap] = along(road.slice(0, 12), x, z), own = (1 - smoothstep(24, 52, far)) * smoothstep(4.5, 11, gap);
  return base + (at.y - base) * own;
}
/** 1 = the real road, whose height is not to be touched, by the relay. */
export function onRoad(way: Way, x: number, z: number): number { return smoothstep(9.5, 5, along(way.through, x, z)[0]); }
/** Trodden earth from the door of the garage to the road. */
export function drive({ garage: { at, heading } }: Way, x: number, z: number): number {
  const dx = x - at.x, dz = z - at.z, ahead = dx * Math.sin(heading) + dz * Math.cos(heading), side = Math.abs(dx * Math.cos(heading) - dz * Math.sin(heading));
  return ahead < -1 || ahead > ASIDE + 1 ? 0 : smoothstep(5.4, 3, side);
}
