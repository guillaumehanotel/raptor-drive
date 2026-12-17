import { World } from './worldgen';

// Minimal typing: the project compiles against the DOM library, not the worker one.
const scope = self as unknown as {
  onmessage: (event: MessageEvent<{ seed: number; cx: number; cz: number }>) => void;
  postMessage: (message: unknown, transfer: Transferable[]) => void;
};

let world: World | null = null;

scope.onmessage = ({ data: { seed, cx, cz } }) => {
  if (world?.seed !== seed) world = new World(seed);
  const chunk = world.generate(cx, cz);
  const arrays = [chunk.heights, chunk.normals, chunk.light, chunk.surface, chunk.trail, chunk.routes, chunk.reserved];
  if (chunk.landmark) arrays.push(chunk.landmark.position, chunk.landmark.normal);
  scope.postMessage({ seed, chunk }, arrays.map((a) => a.buffer as ArrayBuffer));
};
