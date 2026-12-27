import { type Canal, CLOSED, createRealm, freeze, type LIMITS, type Marks, marksOf, paint, type Point, type Realm, type RealmConfig, type Route, type Speeds, type Style, type Water, waterOf, type Way } from '../../realm';
import type { Feature } from '../../features';

/** What the pages of the lab and the threads that know the realm say to each other. */
export type Order =
  | { do: 'open'; id: number; config: RealmConfig; survey: boolean }
  | { do: 'tile'; id: number; key: string; x: number; z: number; step: number; size: number; style: Style }
  | { do: 'route'; id: number; ask: number; from: Point; to: Point; speeds: Speeds }
  | { do: 'inspect'; id: number; ask: number; at: Point };
export interface Facts {
  height: number; region: string; rock: number; salt: number; gravel: number; mud: number; slope: number; corruption: number; edge: number; limit: (typeof LIMITS)[number];
}
export interface Sheet {
  config: RealmConfig;
  ways: Way[];
  /** For each point of each way: 1 where one can drive. */
  open: Uint8Array[];
  formations: Feature[];
  water: Water;
  /** The dry river beds: 0..255 for each point of the survey. */
  beds: { wide: number; deep: number; step: number; x: number; z: number; values: Uint8Array };
  outline: { points: [number, number][]; sides: number[] };
  marks: Marks;
}
export type Reply =
  | { do: 'closed'; id: number; config: RealmConfig }
  | { do: 'sheet'; id: number; sheet: Sheet }
  | { do: 'tile'; id: number; key: string; size: number; image: Uint8ClampedArray<ArrayBuffer> }
  | { do: 'route'; id: number; ask: number; road: Route | null; land: Route | null }
  | { do: 'inspect'; id: number; ask: number; facts: Facts }
  | { do: 'failed'; id: number; why: string };

const scope = self as unknown as { onmessage: (event: MessageEvent<Order>) => void; postMessage(message: Reply, transfer?: Transferable[]): void };
let realm: Realm | null = null, current = -1;

scope.onmessage = ({ data }) => {
  const { id } = data;
  try {
    if (data.do === 'open') {
      const config = freeze(data.config);
      realm = createRealm(config);
      current = id;
      if (!data.survey) return;
      scope.postMessage({ do: 'closed', id, config });
      return scope.postMessage({ do: 'sheet', id, sheet: sheetOf(realm) });
    }
    if (!realm || id !== current) return;
    if (data.do === 'tile') {
      const image = paint(realm, data.x, data.z, data.step, data.size, data.style) as Uint8ClampedArray<ArrayBuffer>;
      scope.postMessage({ do: 'tile', id, key: data.key, size: data.size, image }, [image.buffer]);
    } else if (data.do === 'route') scope.postMessage({ do: 'route', id, ask: data.ask, road: realm.route(data.from, data.to, { speeds: data.speeds }), land: realm.route(data.from, data.to, { speeds: data.speeds, offroad: true }) });
    else {
      const { x, z } = data.at, p = realm.at(x, z), { distance, limit } = realm.border(x, z), h = (a: number, b: number) => realm!.height(x + a, z + b);
      scope.postMessage({ do: 'inspect', id, ask: data.ask, facts: {
        height: p.height, region: realm.regionAt(x, z), rock: p.rock, salt: p.salt, gravel: p.gravel, mud: Math.max(0, p.mud), slope: Math.hypot(h(4, 0) - h(-4, 0), h(0, 4) - h(0, -4)) / 8, corruption: realm.corruption(x, z), edge: distance, limit,
      } });
    }
  } catch (error) { scope.postMessage({ do: 'failed', id, why: error instanceof Error ? error.message : String(error) }); }
};

function sheetOf(realm: Realm): Sheet {
  const { survey, ways, config } = realm, border = realm.world.border;
  const open = ways.map(({ points }) => Uint8Array.from({ length: points.length / 3 }, (_, k) => { const { distance, limit } = border.at(points[k * 3], points[k * 3 + 1]); return distance > CLOSED[limit] ? 1 : distance > -500 ? 2 : 0; }));
  const outline: Sheet['outline'] = { points: [], sides: [] };
  for (let n = 0; n < 900; n++) {
    // The line seen from the middle: the last place inside, along each direction.
    const angle = n / 900 * Math.PI * 2, [u, v] = [Math.sin(angle), -Math.cos(angle)];
    let out = Math.hypot(config.width, config.height) / 2 + 3000, at = out;
    for (let r = out; r > 0; r -= 300) if (border.distance(u * r, v * r) > 0) { at = r; out = r + 300; break; }
    for (let k = 0; k < 8; k++) { const mid = (at + out) / 2; if (border.distance(u * mid, v * mid) > 0) at = mid; else out = mid; }
    outline.points.push([u * at, v * at]);
    outline.sides.push(border.sector(u * at, v * at));
  }
  const water: Water = waterOf(realm);
  water.canals.sort((a: Canal, b: Canal) => a.flow - b.flow);
  return {
    config, ways, open, formations: realm.formations, water, outline, marks: marksOf(realm),
    beds: { wide: survey.wide, deep: survey.deep, step: survey.step, x: survey.x0, z: survey.z0, values: Uint8Array.from(survey.trail, (t, k) => (survey.edge[k] > 0 ? Math.min(255, t * 380) : 0)) },
  };
}
