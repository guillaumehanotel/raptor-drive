import type { Generation } from './biome-map';
import { World } from './worldgen';

// Minimal typing: the project compiles against the DOM library, not the worker one.
const scope = self as unknown as {
  onmessage: (event: MessageEvent<{ seed: number; gen: Generation; cx: number; cz: number }>) => void;
  postMessage: (message: unknown, transfer: Transferable[]) => void;
};

let world: World | null = null;

scope.onmessage = ({ data: { seed, gen, cx, cz } }) => {
  if (!world?.is(seed, gen)) world = new World(seed, gen);
  const chunk = world.generate(cx, cz);
  const arrays: ArrayBufferView[] = [chunk.heights, chunk.normals, chunk.light, chunk.surface, chunk.trail, chunk.routes, chunk.reserved];
  if (chunk.biomes.length) arrays.push(chunk.biomes);
  if (chunk.landmark) arrays.push(chunk.landmark.position, chunk.landmark.normal);
  scope.postMessage({ seed, gen, chunk }, arrays.map((a) => a.buffer as ArrayBuffer));
};
