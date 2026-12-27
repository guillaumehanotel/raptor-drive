import type { Generation } from './biome-map';
import type { Outline } from './skyline';
import { FAR, type Sheet, Survey, type Tile, TILES } from './survey';
import { World } from './worldgen';

/** A square to compute, of a level of ground or of what stands on it. x, z: the truck. slow: to behave like a slower machine. */
export interface Order { seed: number; gen: Generation; layer: number; i: number; j: number; x: number; z: number; view: number; slow: number }
export interface Delivery { order: Order; sheet: Sheet | null; tile: Tile | null; outline?: Outline; ms: number }

// Minimal typing: the project compiles against the DOM library, not the worker one.
const scope = self as unknown as {
  onmessage: (event: MessageEvent<Order>) => void;
  postMessage: (message: Delivery, transfer: Transferable[]) => void;
};
const TIDY = 40; // orders between two sweeps of the memory

let survey: Survey | null = null, served = 0;

scope.onmessage = ({ data: order }) => {
  const start = performance.now(), { seed, gen, layer, i, j } = order;
  if (!survey?.world.is(seed, gen)) survey = new Survey(new World(seed, gen));
  const outline = layer === FAR ? survey.panorama(i, j) : undefined, sheet = layer >= TILES ? null : survey.sheet(layer, i, j), tile = layer === TILES ? survey.tile(i, j) : null;
  if (++served % TIDY === 0) survey.forget(order.x, order.z, order.view);
  if (order.slow) for (const end = start + (performance.now() - start) * order.slow; performance.now() < end;);
  const arrays = outline ? [outline.heights, outline.slopes, outline.tones]
    : sheet ? [sheet.heights, sheet.slopes, sheet.light, sheet.surface, sheet.masks, sheet.trail, sheet.routes, sheet.biomes, sheet.sight]
    : tile?.landmark ? [tile.landmark.position, tile.landmark.normal, tile.landmark.index] : [];
  if (tile?.landmark?.color) arrays.push(tile.landmark.color);
  scope.postMessage({ order, sheet, tile, outline, ms: performance.now() - start }, arrays.filter((a) => a.length).map((a) => a.buffer as ArrayBuffer));
};
