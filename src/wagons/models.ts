import type { Source } from '../quarter/models';
import type { Builder } from '../architecture/mesh';
import { wheel } from './parts';
import { wagon, WAGONS } from './plan';

/** The wagons of the inhabitants: `wagons.<id>`, standing. */
const one = (load: () => Promise<(b: Builder, rolling?: boolean) => void>) => async (): Promise<Source> => { const draw = await load(); return { draw: (b: Builder) => draw(b), near: true, far: true }; };
const DRAWN: Record<string, () => Promise<(b: Builder, rolling?: boolean) => void>> = {
  jug: () => import('./jug').then((m) => m.jug), oven: () => import('./oven').then((m) => m.oven), barge: () => import('./barge').then((m) => m.barge),
  stairs: () => import('./stairs').then((m) => m.stairs), pod: () => import('./pod').then((m) => m.pod), grove: () => import('./grove').then((m) => m.grove),
};
export const MODELS: Record<string, () => Promise<Source>> = {
  ...Object.fromEntries(WAGONS.map(({ id }) => [`wagons.${id}`, one(DRAWN[id])])),
  // The one that rolls (coach.ts): its wheels turn.
  'wagons.pod-body': async () => { const draw = await DRAWN.pod(); return { draw: (b) => draw(b, true), near: true }; },
  ...Object.fromEntries(wagon('pod').axles.map((axle, k) => [`wagons.pod-wheel${k ? '-hind' : ''}`, () => Promise.resolve<Source>({ draw: (b) => wheel(b, axle), near: true })])),
};
