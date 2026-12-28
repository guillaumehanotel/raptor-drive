import type { Source } from '../quarter/models';
import { bow, cradle, decks, stern, waist } from './cargo';
import { bank, edges, quayWall } from './causeway';
import { crane } from './crane';
import { flank, waterHouse } from './flank';
import { rowA, rowB } from './lane';
import { lighthouse, lightShip } from './lightship';
import { aboard, bedLevel, CARGO } from './plan';
import { hut, lowHouse, pier, root, school, vases, wreck } from './outskirts';
import { bridge, nets, posts, ribs, tug } from './south';
import { freight, market, office, planted, winch } from './quay';

/** What tools/build-quarter.mjs sculpts for Port-à-Sec: `node tools/build-quarter.mjs 'harbour.*'`. */
const now = (one: Source) => () => Promise.resolve(one);
const crowd = (draw: Source['draw']) => now({ draw, near: true, far: true, low: true });
const both = (draw: Source['draw']) => now({ draw, near: true, far: true });
export const MODELS: Record<string, () => Promise<Source>> = {
  'harbour.bow': both(bow), 'harbour.waist': both(waist), 'harbour.stern': both(stern), 'harbour.decks': both(decks),
  'harbour.cradle-0': both((b) => cradle(b, 0, 2)), 'harbour.cradle-1': both((b) => cradle(b, 2, 4)), 'harbour.cradle-2': both((b) => cradle(b, 4, 8)),
  'harbour.flank': both(flank), 'harbour.water': both(waterHouse), 'harbour.winch': both(winch), 'harbour.freight': now({ draw: freight, near: true }), 'harbour.office': both(office), 'harbour.planted': both(planted),
  'harbour.market-front': both((b) => market(b, ['jars', 'roots', 'salt', 'bread', 'lamps', 'rope'], false)), 'harbour.market-back': both((b) => market(b, ['rope', 'salt', 'jars', 'roots'], true)),
  'harbour.edges-0': both((b) => edges(b, 0)), 'harbour.edges-1': both((b) => edges(b, 1)), 'harbour.quay': now({ draw: (b) => quayWall(b, 12), near: true, far: true, low: true }),
  'harbour.bank-0': both((b) => bank(b, 0)), 'harbour.bank-1': both((b) => bank(b, 1)),
  'harbour.crane': both((b) => crane(b)), 'harbour.light-ship': both(lightShip), 'harbour.lighthouse': both(lighthouse),
  'harbour.school': both(school), 'harbour.vases': both(vases), 'harbour.lane-a': both(rowA), 'harbour.lane-b': both(rowB),
  'harbour.tug': both(tug), 'harbour.bridge': both(bridge), 'harbour.nets': both(nets), 'harbour.ribs': both(ribs), 'harbour.posts': both(posts), 'harbour.root': both((b) => root(b, bedLevel(...aboard(93, 26)) - CARGO.keel, bedLevel(...aboard(97.6, 35)) - CARGO.keel)),
  ...Object.fromEntries([0, 1, 2, 3].map((k) => [`harbour.wreck-${k}`, crowd((b) => wreck(b, k))])), ...Object.fromEntries([0, 1, 2].map((k) => [`harbour.low-${k}`, crowd((b) => lowHouse(b, k))])),
  'harbour.pier': crowd((b) => pier(b)), 'harbour.hut-0': crowd((b) => hut(b, 0)), 'harbour.hut-1': crowd((b) => hut(b, 1)),
};
