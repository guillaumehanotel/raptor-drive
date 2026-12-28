import { SHARP } from './plan';
import type { Builder } from '../architecture/mesh';
import { block, BLOCKS, GROVES } from './blocks';
import { bay, cups, gate, hold, terraces, trunk } from './collector';
import { HOUSES } from './houses';
import { STREET } from './street';
import { country } from './threshold';

/** `near`: drawn with everything. `far`: a second file, light, for whoever is away from it. `low`: a third, for the skyline. */
export interface Source { draw: (b: Builder) => void; near?: boolean; far?: boolean; low?: boolean }
/** Registries of all the towns: a file `models.ts` each, which exports MODELS, its names starting with that of its folder. */
export const REGISTRIES = import.meta.glob<{ MODELS: Record<string, () => Promise<Source>> }>('../{cliff,harbour,home,relay,stories,wagons}/models.ts');
const now = (one: Source) => () => Promise.resolve(one);
/** All that is sculpted beforehand (tools/build-quarter.mjs), by the name of its file. Houses in their own frame, the street in that of the town. */
export const MODELS: Record<string, () => Promise<Source>> = {
  ...Object.fromEntries(Object.entries(HOUSES).map(([id, load]) => [id, () => load().then((house) => ({ draw: (b: Builder) => house.draw(b), near: true, far: true }))])),
  ...Object.fromEntries(Object.entries(STREET).map(([id, draw]) => [`street.${id}`, now({ draw, near: true, far: SHARP.includes(id) })])),
  'country.land': now({ draw: country, near: true }),
  'collector.trunk': now({ draw: trunk, near: true }), 'collector.cups': now({ draw: cups, near: true }), 'collector.terraces': now({ draw: terraces, far: true }),
  'collector.bay': now({ draw: bay, near: true, far: true, low: true }), 'collector.gate': now({ draw: gate, near: true }), 'collector.hold': now({ draw: hold, near: true, far: true, low: true }),
  ...Object.fromEntries(BLOCKS.map((plan, k) => [`blocks.${k}`, now({ draw: (b) => block(plan, b), near: true, far: true, low: true })])),
  ...Object.fromEntries(GROVES.map((draw, k) => [`groves.${k}`, now({ draw, near: true, far: true, low: true })])),
};
