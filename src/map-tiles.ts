import { type Site, SPACING } from './atlas';
import type { Generation } from './biome-map';
import type { Wish } from './journeys';

// What the large map and its workers say to each other.

/** A district of the map: its places and roads when `step` is 0, else its ground with a point every `step` metres. */
export interface MapOrder { seed: number; gen: Generation; i: number; j: number; step: number }
/** A road, a track or a railway, as x, z pairs from the corner of the district. */
export interface Way { kind: 'road' | 'track' | 'lane' | 'rail' | 'pipe'; wide: boolean; points: number[] }
export interface MapReply extends MapOrder { sites: Site[]; ways: Way[]; image: Uint8ClampedArray<ArrayBuffer> | null }
/** Places to go to, one after the other. */
export interface TripOrder { seed: number; gen: Generation; wish: Wish }
export interface TripReply extends TripOrder { stops: Site[] }

/** Corner of a district: the grid of the roads is shifted from the one of the ground. */
export const cornerOf = (i: number, j: number): [number, number] => [i * SPACING, j * SPACING - 512];
/** Points along the side of a district: one more than needed, so that neighbours overlap without a seam. */
export const pointsOf = (step: number): number => SPACING / step + 1;
