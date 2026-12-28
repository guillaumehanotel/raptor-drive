import type { Source } from '../quarter/models';
import { bow, cradle, decks, stern, waist } from './cargo';
import { bank, edges, head, quayWall } from './causeway';
import { crane } from './crane';
import { flank, waterHouse } from './flank';
import { lighthouse, lightShip } from './lightship';
import { BANKS } from './plan';
import { market, office, planted, winch } from './quay';

/** What tools/build-quarter.mjs sculpts for Port-à-Sec: `node tools/build-quarter.mjs 'harbour.*'`. */
const now = (one: Source) => () => Promise.resolve(one);
const both = (draw: Source['draw']) => now({ draw, near: true, far: true });
export const MODELS: Record<string, () => Promise<Source>> = {
  'harbour.bow': both(bow), 'harbour.waist': both(waist), 'harbour.stern': both(stern), 'harbour.decks': both(decks),
  'harbour.cradle-0': both((b) => cradle(b, 0, 2)), 'harbour.cradle-1': both((b) => cradle(b, 2, 4)), 'harbour.cradle-2': both((b) => cradle(b, 4, 8)),
  'harbour.flank': both(flank), 'harbour.water': both(waterHouse), 'harbour.winch': both(winch), 'harbour.office': both(office), 'harbour.planted': both(planted),
  'harbour.market-front': both((b) => market(b, ['jars', 'roots', 'salt', 'bread', 'lamps'], false)), 'harbour.market-back': both((b) => market(b, ['rope', 'salt', 'jars', 'roots'], true)),
  'harbour.edges-0': both((b) => edges(b, 0)), 'harbour.edges-1': both((b) => edges(b, 1)), 'harbour.head': both(head), 'harbour.quay': now({ draw: (b) => quayWall(b, 12), near: true, far: true, low: true }),
  ...Object.fromEntries(Array.from({ length: Math.ceil(BANKS.length / 3) }, (_, k) => [`harbour.bank-${k}`, both((b) => { for (const [from, to, side] of BANKS.slice(k * 3, k * 3 + 3)) bank(b, from, to, side); })])),
  'harbour.crane': both((b) => crane(b)), 'harbour.light-ship': both(lightShip), 'harbour.lighthouse': both(lighthouse),
};
