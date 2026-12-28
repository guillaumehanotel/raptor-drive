/** Where one is in the first delivery: the call, the road, the relay, the batch to take, the bread to bring, then whatever one likes. */
export const STEPS = ['call', 'road', 'relay', 'after', 'round', 'free'] as const;
export type Step = (typeof STEPS)[number];

/** m along the main road, from the north. */
export const ROAD = 'grande-route';
/** What stands beside it, for whoever stops. `s`: along the road; `off`: m to the right of who comes from the garage. */
export const SIGHTS = {
  /** The booth from which somebody used to call for nothing, on the salt of Le Miroir. */
  booth: { s: 7486, off: -9.5, turn: Math.PI / 2 },
  /** The only rise from which the collector of La Corolle passes over the Crest. */
  view: { s: 9945, off: -36 },
} as const;
/** The great flower as seen from the east: the middle of its corolla, m, and half its height over the horizon there. */
export const FLOWER = { x: 0, y: 118, z: 0, half: 15 } as const;

/** Who waits for bread. `x`, `z`: where the loaf is given, in the frame of the place; `reach`: m, how close the truck must be for a loaf to be in his arms when he steps out. */
export interface Stop { id: 'port-a-sec' | 'pneu-creve' | 'garage'; goal: string; reach: number }
export const STOPS: readonly Stop[] = [
  { id: 'port-a-sec', goal: 'Du pain pour Port-à-Sec', reach: 60 },
  { id: 'pneu-creve', goal: 'Du pain pour Pneu-Crevé', reach: 60 },
  { id: 'garage', goal: 'Le dernier pain, au garage', reach: 45 },
];
/** At the workshop of Pneu-Crevé, in its frame: the curtain across the bay, and whoever is behind. */
export const CURTAIN = { x: -5.35, z: -2.62, w: 2.8, h: 3.15 } as const;
