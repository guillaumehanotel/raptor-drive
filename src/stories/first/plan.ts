/** Where one is in the first delivery: the call, the road, the relay, the batch to take, the bread to bring, then whatever one likes. */
export const STEPS = ['call', 'road', 'relay', 'after', 'round', 'free'] as const;
export type Step = (typeof STEPS)[number];

export const ROAD = 'grande-route';
/** What stands beside it, for whoever stops: a point of the road, and `off`, m to the right of who comes from the garage. */
export const SIGHTS = {
  /** The booth from which somebody used to call for nothing, on the salt of Le Miroir. */
  booth: { x: 5823, z: -2542, off: -9.5 },
  /** The only rise from which the collector of La Corolle passes over the Crest. */
  view: { x: 5506, z: -329, off: -36 },
} as const;
/** Points of the road where one wakes up: in sight of the relay, then in front of it. */
export const STARTS = { relay: { x: 5163, z: -210 }, after: { x: 5034, z: -193 } } as const;
/** The great flower as seen from the east: the middle of its corolla, m, and half its height over the horizon there. */
export const FLOWER = { x: 0, y: 118, z: 0, half: 15 } as const;

/** Whether something as tall as a saguaro would stand there before the flower, for an eye in the telescope. */
export function hides(x: number, z: number): boolean {
  const dx = x - EYE.x, dz = z - EYE.z, far = -(dx * EYE.x + dz * EYE.z) / EYE.away; // the flower is at 0, 0
  return far > -4 && far < 1400 && Math.abs(dx * EYE.z - dz * EYE.x) / EYE.away < 4 + 0.05 * far;
}
const EYE = { x: 5524.8, z: -299.1, away: Math.hypot(5524.8, 299.1) };

/** Who waits for bread. `x`, `z`: where the loaf is given, in the frame of the place; `reach`: m, how close the truck must be for a loaf to be in his arms when he steps out. */
export interface Stop { id: 'port-a-sec' | 'pneu-creve' | 'garage'; goal: string; reach: number }
export const STOPS: readonly Stop[] = [
  { id: 'port-a-sec', goal: 'Du pain pour Port-à-Sec', reach: 240 },
  { id: 'pneu-creve', goal: 'Du pain pour Pneu-Crevé', reach: 90 },
  { id: 'garage', goal: 'Le dernier pain, au garage', reach: 70 },
];
/** At the workshop of Pneu-Crevé, in its frame: the curtain across the bay, and whoever is behind. */
export const CURTAIN = { x: -5.35, z: -2.62, w: 2.8, h: 3.15 } as const;
