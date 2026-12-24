import { MeshoptSimplifier, type SimplifierFlags } from 'meshoptimizer/simplifier';

/** An attribute as the model file lays it out. */
export interface Raw {
  array: ArrayLike<number>;
  stride: number;
  offset: number;
  /** What an integer is worth. */
  unit: number;
}

/** A part of a vehicle. */
export interface Part {
  index: Uint32Array;
  count: number;
  points: Raw;
  normals: Raw | null;
  /** Places on its textures, when it has some. */
  places: Raw | null;
  /** m for one unit of the part. */
  size: number;
}

/** Lists of triangles on the same points, lighter and lighter, then the one for shadows. */
export type Lighter = Uint32Array[];

const CAST = 0.015; // m, how far the surface that casts the shadow may be: the points of a shadow are 6 cm wide
// An area which looks wrong counts for a share of its width: for a normal off by one unit, for a texture off by one meter.
const TURN = 0.5;
const SLIDE = 10;
const FLAGS: SimplifierFlags[] = ['ErrorAbsolute', 'Prune', 'Sparse', 'Permissive']; // the seams between surfaces may move too

const read = ({ array, stride, offset, unit }: Raw, count: number, width: number): Float32Array => {
  const out = new Float32Array(count * width);
  for (let i = 0; i < count; i++) for (let k = 0; k < width; k++) out[i * width + k] = array[i * stride + offset + k] * unit;
  return out;
};

/** How many units of the part a texture covers over its own width. */
function spread(index: Uint32Array, points: Float32Array, places: Float32Array): number {
  let surface = 0, picture = 0;
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3], [i, j, k] = [index[t] * 2, index[t + 1] * 2, index[t + 2] * 2];
    const ux = points[b] - points[a], uy = points[b + 1] - points[a + 1], uz = points[b + 2] - points[a + 2];
    const vx = points[c] - points[a], vy = points[c + 1] - points[a + 1], vz = points[c + 2] - points[a + 2];
    surface += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
    picture += Math.abs((places[j] - places[i]) * (places[k + 1] - places[i + 1]) - (places[k] - places[i]) * (places[j + 1] - places[i + 1]));
  }
  return picture > 0 ? Math.sqrt(surface / picture) : 0;
}

function lighten({ index, count, points: raw, normals, places, size }: Part, levels: number[]): Lighter {
  const points = read(raw, count, 3), looks = new Float32Array(count * 5), weights = [0, 0, 0, 0, 0];
  const add = (values: Float32Array, width: number, first: number, weight: number) => {
    for (let i = 0; i < count; i++) for (let k = 0; k < width; k++) looks[i * 5 + first + k] = values[i * width + k];
    weights.fill(weight, first, first + width);
  };
  if (normals) add(read(normals, count, 3), 3, 0, TURN);
  if (places) {
    const values = read(places, count, 2);
    add(values, 2, 3, SLIDE * size * spread(index, points, values));
  }
  // Each list starts from the one before, much shorter than the whole, and adds its own error to it.
  const lighter: Lighter = [];
  let from = index, moved = 0;
  for (const error of [...levels, CAST]) {
    const left = Math.sqrt(error ** 2 - moved ** 2) / size;
    [from] = error === CAST ? MeshoptSimplifier.simplify(from, points, 3, 0, left, FLAGS)
      : MeshoptSimplifier.simplifyWithAttributes(from, points, 3, looks, 5, weights, null, 0, left, FLAGS);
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
