import type { Kit, Near, Site } from '../canton/sites';

/** What a place of src/canton/plan.ts becomes when one is there. */
export interface Story {
  load(kit: Kit): Promise<Near>;
  /** It adds to the `body` drawn by src/canton/places instead of taking its place. */
  beside?: boolean;
  reach?: Partial<Site['reach']>;
}
/** src/stories/<id>/index.ts exports STORY, a `Story`; src/stories/<id>/place.ts exports PLACE, the id in src/canton/plan.ts, and what is known of it before it is loaded. */
export type Announced = Pick<Story, 'beside' | 'reach'> & { id: string };
const PLACES = import.meta.glob<{ PLACE: Announced }>('./*/place.ts', { eager: true }), LOADS = import.meta.glob<{ STORY: Story['load'] }>('./*/index.ts');

export const STORIES: Readonly<Record<string, Story>> = Object.fromEntries(Object.entries(PLACES).map(([file, { PLACE: { id, beside, reach } }]) => {
  const load = LOADS[file.replace('place.ts', 'index.ts')];
  return [id, { beside, reach, load: async (kit: Kit) => (await load()).STORY(kit) }];
}));
