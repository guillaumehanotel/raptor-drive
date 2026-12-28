import type { Announced } from '../index';

/** The last noon train, and the 650 m it runs in the end: src/stories/train/plan.ts says where everything is. */
export const PLACE: Announced = { id: 'train', beside: false, reach: { near: 600, body: 330 } };
