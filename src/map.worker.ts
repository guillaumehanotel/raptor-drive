import { minor, type Site } from './atlas';
import { plan } from './journeys';
import { cornerOf, type MapOrder, type MapReply, pointsOf, type TripOrder, type TripReply, type Way } from './map-tiles';
import { INK, paper, relief, tintOf } from './paper';
import { World } from './worldgen';

const scope = self as unknown as { onmessage: (event: MessageEvent<MapOrder | TripOrder>) => void; postMessage: (message: MapReply | TripReply, transfer: Transferable[]) => void };
const CONTOUR = 28; // m of height between two lines
const STEEP = 0.72; // as on the corner map
let world: World | null = null;

scope.onmessage = ({ data }) => {
  const { seed, gen } = data;
  if (!world?.is(seed, gen)) world = new World(seed, gen);
  if ('wish' in data) {
    let stops: Site[] = [];
    try { stops = plan(world, data.wish); } catch (e) { console.error('No trip found', e); }
    return scope.postMessage({ ...data, stops }, []);
  }
  const { i, j, step } = data;
  const image = step ? ground(world, i, j, step) : null;
  scope.postMessage({ ...data, ...(step ? { sites: [], ways: [] } : network(world, i, j)), image }, image ? [image.buffer] : []);
};

function network(world: World, i: number, j: number): { sites: Site[]; ways: Way[] } {
  const { segments, sites } = world.atlas.district(i, j), [x0, z0] = cornerOf(i, j), ways: Way[] = [];
  let name = '', width = 0, end = { x: NaN, z: NaN };
  for (const s of segments) {
    if (s.way !== name || (s.width > 9) !== (width > 9) || Math.abs(s.x - end.x) + Math.abs(s.z - end.z) > 0.5) {
      const kind = s.way.startsWith('line') ? (s.width < 3 ? 'rail' : 'pipe') : /access|drive|loop/.test(s.way) ? 'lane' : s.dirt ? 'track' : 'road';
      ways.push({ kind, wide: s.width > 9, points: [Math.round(s.x - x0), Math.round(s.z - z0)] });
    }
    [name, width, end] = [s.way, s.width, { x: s.x + s.dx, z: s.z + s.dz }];
    ways.at(-1)!.points.push(Math.round(end.x - x0), Math.round(end.z - z0));
  }
  return { sites: sites.filter((s) => !minor(s)), ways };
}

function ground(world: World, i: number, j: number, step: number): Uint8ClampedArray<ArrayBuffer> {
  const [x0, z0] = cornerOf(i, j), size = pointsOf(step), side = size + 1;
  const places = Array.from({ length: side * side }, (_, k) => world.place(x0 + (k % side) * step, z0 + Math.floor(k / side) * step));
  const image = new Uint8ClampedArray(size * size * 4), color = [0, 0, 0], lines = step < 16;
  let tint = tintOf(world.biomesAt(x0, z0));
  for (let v = 0; v < size; v++) for (let u = 0; u < size; u++) {
    const k = v * side + u, p = places[k], east = places[k + 1].height, south = places[k + side].height;
    const nx = p.height - east, nz = p.height - south, length = Math.hypot(nx, step, nz);
    if (u % 4 === 0) tint = tintOf(world.biomesAt(x0 + u * step, z0 + v * step)); // the deserts blend over a kilometre
    const rock = p.rock > 0.4 || step / length < STEEP, light = relief(nx / length, nz / length), at = (v * size + u) * 4;
    const level = Math.floor(p.height / CONTOUR), line = lines && (level !== Math.floor(east / CONTOUR) || level !== Math.floor(south / CONTOUR));
    paper(color, { rock, salt: p.salt, gravel: p.gravel, trail: p.trail, mud: p.mud }, tint);
    for (let n = 0; n < 3; n++) {
      const v = color[n] * light;
      image[at + n] = line ? v + (INK[n] - v) * 0.3 : v;
    }
    image[at + 3] = 255;
  }
  return image;
}
