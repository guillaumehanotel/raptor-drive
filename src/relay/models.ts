import type { Builder } from '../architecture/mesh';
import type { Source } from '../quarter/models';
import { bakehouse, bakery, boarded, stale, storeAwning } from './bakery';
import { depot, josette, lowHouse, spare, stairHouse, tallHouse } from './hamlet';
import { green, STAGES } from './life';
import { PLACE } from './site';
import { butte, leafage, mile, snag } from './road';
import { canopy, garage, pumps, sign, workshop } from './station';
import { body, carrying, leg } from './straw';
import { beacon, burst, canal, coupling, fallen, footbridge, greatRoots, grip, hook, jar, pipes, pump, towers, wheel } from './works';
import { frozen, lanes, PICKUP, pickup, rocks, sands, square } from './yard';

/** What tools/build-quarter.mjs sculpts for Les Trois-Gouttes: `node tools/build-quarter.mjs 'relay.*'`. In the frame of the relay, but for what moves. */
type Draw = Source['draw'];
const both = (draw: Draw) => () => Promise.resolve<Source>({ draw, near: true, far: true }), one = (draw: Draw) => () => Promise.resolve<Source>({ draw, near: true });
const shop = (draw: Draw): Draw => (b: Builder) => b.at([PLACE.bakery[0], 0, PLACE.bakery[1]], -0.14, () => draw(b));
const car = (way: keyof typeof PICKUP): Draw => (b) => { const [x, z, yaw] = PICKUP[way]; b.at([x, way === 'buried' ? -0.28 : 0, z], yaw, () => pickup(b, way === 'buried'), 0, way === 'buried' ? 0.07 : 0); };
export const MODELS: Record<string, () => Promise<Source>> = {
  'relay.leaf': both((b) => { canopy(b); b.at([45, -0.2, 12.2], 0.12, () => sign(b), 0, 0, 1.4); beacon(b); }), 'relay.garage': both(garage), 'relay.workshop': both(workshop), 'relay.pumps': both(pumps), 'relay.bakery': both(shop(bakery)), 'relay.bakehouse': both(shop(bakehouse)),
  'relay.josette': both(josette), 'relay.depot': both(depot), 'relay.stairs': both(stairHouse), 'relay.tall': both(tallHouse), 'relay.low': both(lowHouse), 'relay.square': both(square), 'relay.lanes': both(lanes), 'relay.rocks': both(rocks),
  'relay.canal': one(canal), 'relay.bridge': both(footbridge), 'relay.towers': both(towers), 'relay.pipes': both((b) => { pipes(b); hook(b); }), 'relay.pump': both(pump), 'relay.roots': both(greatRoots),
  'relay.sands': one(sands), 'relay.frozen': both((b) => { frozen(b); shop((s) => { stale(s); boarded(s); storeAwning(s, true); })(b); }), 'relay.buried': both(car('buried')), 'relay.clean': both(car('clean')), 'relay.green': both(green),
  ...Object.fromEntries(STAGES.map(({ draw }, k) => [`relay.life-${k}`, both(draw)])), ...Object.fromEntries([0, 1, 2].map((k) => [`relay.grip-${k}`, one((b) => grip(b, k))])),
  'relay.snag': one(snag), 'relay.leafage': one(leafage), 'relay.butte': one(butte), ...Object.fromEntries([1, 2, 3].map((n) => [`relay.mile-${n}`, one((b) => mile(b, n))])),
  'relay.wilted': one(body), 'relay.wilted-leg': one(leg), 'relay.wilted-arm': one(carrying),
  'relay.burst': one(burst), 'relay.spare': one(spare), 'relay.mend': one((b) => b.at([PLACE.break[0], 0.42, PLACE.break[1]], 0, () => coupling(b))), 'relay.tank': one(fallen), 'relay.wheel': one(wheel), 'relay.jar': one(jar),
};
