import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { lightener, type Part } from './lighter';

/** Lists of triangles on the same points, lighter and lighter, then the one for shadows. */
export type Lighter = Uint32Array[];

const CAST = 0.015; // m, how far the surface that casts the shadow may be: the points of a shadow are 6 cm wide

function lighten(part: Part, levels: number[]): Lighter {
  const { look, shape } = lightener(part);
  // Each list starts from the one before, much shorter than the whole, and adds its own error to it.
  const lighter: Lighter = [];
  let from = part.index, moved = 0;
  for (const error of [...levels, CAST]) {
    const left = Math.sqrt(error ** 2 - moved ** 2);
    from = error === CAST ? shape(from, left) : look(from, left);
    moved = error;
    lighter.push(from);
  }
  return lighter;
}

self.onmessage = async ({ data: { parts, levels } }: MessageEvent<{ parts: Part[]; levels: number[] }>) => {
  await MeshoptSimplifier.ready;
  parts.forEach((it, part) => {
    const lighter = lighten(it, levels);
    self.postMessage({ part, lighter }, { transfer: lighter.map(({ buffer }) => buffer) });
  });
};
