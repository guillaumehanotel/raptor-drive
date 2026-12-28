import type { Source } from '../quarter/models';
import type { Builder } from '../architecture/mesh';
import { WAGONS } from './plan';

/** The wagons of the inhabitants: `wagons.<id>`, standing. `-body`: without its wheels. */
const one = (load: () => Promise<(b: Builder, rolling?: boolean) => void>, rolling = false) => async (): Promise<Source> => { const draw = await load(); return { draw: (b: Builder) => draw(b, rolling), near: true, far: true }; };
const DRAWN: Record<string, () => Promise<(b: Builder, rolling?: boolean) => void>> = {
  jug: () => import('./jug').then((m) => m.jug), oven: () => import('./oven').then((m) => m.oven), barge: () => import('./barge').then((m) => m.barge),
  stairs: () => import('./stairs').then((m) => m.stairs), pod: () => import('./pod').then((m) => m.pod), grove: () => import('./grove').then((m) => m.grove),
};
export const MODELS: Record<string, () => Promise<Source>> = Object.fromEntries(WAGONS.flatMap(({ id }) => [[`wagons.${id}`, one(DRAWN[id])]]));
