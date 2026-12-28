import * as garage from '../../architecture/garage-parts';
import type { Builder } from '../../architecture/mesh';
import * as relay from '../../relay/draw';
import { noonTrain, sunkenPost, upsideDownMill, waterYourself } from './stories';
import { outskirts } from './outskirts';
import { flatTyre, rootsBistro, shadeForSale } from './stops';
import { townFar } from './town-far';

/** What a place needs to know of the land to be drawn. */
export type Poses = readonly number[][];
/**
 * Every place that is drawn whole by one function, in its own frame: its foot at the origin, its front along +z. They
 * run in a thread of their own (mason.worker.ts): nothing here may touch the page. `Builder.far` asks for the light model.
 */
export const DRAWINGS: Record<string, (b: Builder, poses: Poses) => void> = {
  garage: (b) => garage.building(b),
  relay: (b) => relay.bones(b),
  town: (b) => townFar(b),
  'flat-tyre': (b) => flatTyre(b),
  shade: (b) => shadeForSale(b),
  bistro: (b) => rootsBistro(b),
  village: (b) => waterYourself(b),
  train: noonTrain,
  post: (b) => b.at([0, 0, 0], 0, () => sunkenPost(b), 0, 0, 1.2),
  outskirts,
  mill: (b) => b.at([0, 0, 0], 0, () => upsideDownMill(b), 0, 0, 1.55),
};
