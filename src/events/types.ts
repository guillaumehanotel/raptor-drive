import type { Climate, Landform } from './climate';
import type { Field } from './field';
import type { Land } from './land';
import type { Kind as SiteKind } from '../atlas';

export type Scale = 'micro' | 'local' | 'encounter' | 'regional' | 'exceptional';

/** An event is only data: anywhere, at any time, it can be shown again from these numbers. */
export interface Happening {
  id: string;
  type: string;
  seed: number;
  start: number; // s of driving
  duration: number; // s
  x: number; y: number; z: number; yaw: number;
  /** Where it has got to, for what moves. */
  at: { x: number; z: number };
  data: Record<string, number>;
  done: boolean;
}

export interface Spot { x: number; y: number; z: number; yaw: number; data?: Record<string, number> }

/** What is known of a place and a moment when an event is chosen. Everything comes from the seed, the clock and the truck. */
export interface Context {
  climate: Climate;
  form: Landform;
  hour: number;
  night: number; // 0..1
  steep: number; // 0 = level, 1 = 45°
  /** On a road, as a function of one axis: main roads run along z, side roads along x. */
  road: { kind: 'main' | 'side'; index: number; at: number; dirt: boolean; width: number } | null;
  /** The closest place, and how far. */
  near: { kind: SiteKind; x: number; y: number; z: number; yaw: number; radius: number; seed: number; away: number } | null;
  wind: number; sand: number; rain: number;
  speed: number; // m/s
  clock: number;
  zombies: boolean;
  /** The truck, and where it goes. */
  truck: { x: number; z: number; heading: number };
}

export interface Actor {
  /** False: finished, whatever its duration. */
  update(age: number, dt: number): boolean | void;
  /** Out of reach, or finished: gives back what it borrowed. */
  end?(): void;
}

export interface EventKind {
  type: string;
  family: string;
  scale: Scale;
  /** 0 = never here and now. 1 = usual. */
  weight(c: Context): number;
  duration: number | ((roll: (n: number) => number) => number);
  /** s before the same comes again. */
  every?: number;
  /** m from the truck within which it is shown. */
  range?: number;
  /** Leaves traces: stays in place for the rest of the drive. */
  lasting?: boolean;
  /** Vehicles, animals and bodies it takes from the budget. */
  cost?: { cars?: number; animals?: number; bodies?: number };
  /** Needs the setting of the zombies. */
  undead?: boolean;
  /** Where, from the place first thought of. Null: not here. Must only read the ground, the seed and the context. */
  place?(c: Context, spot: Spot, roll: (n: number) => number, land: Land): Spot | null;
  act(h: Happening, field: Field): Actor;
}
