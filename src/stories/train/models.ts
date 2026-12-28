import type { Source } from '../../quarter/models';
import { arm, beam, boulder, cord, crate, engine, fall, mould, nest, pool, puff, rod, shade, splash, tender, tower } from './engine';
import { bag, carriage, wheels } from './cars';
import { BAGS, ROCKS } from './plan';

/** What tools/build-quarter.mjs sculpts for the last noon train: `node tools/build-quarter.mjs 'stories.train.*'`. Each car in its own frame, the rail at the origin. */
const both = (draw: Source['draw']) => () => Promise.resolve<Source>({ draw, near: true, far: true }), one = (draw: Source['draw']) => () => Promise.resolve<Source>({ draw, near: true });
export const MODELS: Record<string, () => Promise<Source>> = {
  'stories.train.car0': both(engine), 'stories.train.car1': both(tender),
  ...Object.fromEntries([2, 3, 4, 5, 6].map((k) => [`stories.train.car${k}`, both((b) => carriage(b, k))])),
  'stories.train.wheel': one((b) => wheels(b, 0.44)), 'stories.train.driver': one((b) => wheels(b, 0.78)),
  ...Object.fromEntries(BAGS.map((_, k) => [`stories.train.bag${k}`, one((b) => bag(b, k))])), 'stories.train.crate': one((b) => crate(b)), 'stories.train.crate-open': one((b) => crate(b, true)), 'stories.train.rod': one(rod), 'stories.train.nest': one(nest),
  ...Object.fromEntries(ROCKS.map((_, k) => [`stories.train.rock${k}`, one((b) => boulder(b, k))])), 'stories.train.beam': one(beam),
  'stories.train.tower': both(tower), 'stories.train.arm': one(arm), 'stories.train.cord': one(cord), 'stories.train.puff': one(puff),
  'stories.train.fall': one(fall), 'stories.train.splash': one(splash), 'stories.train.pool': one(pool), 'stories.train.mould': one(mould), 'stories.train.shade': one(shade),
};
