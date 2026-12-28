import { smoothstep } from '../noise';
import type { CantonLand } from './land';
import { PLACES } from './plan';

/** Cells along a side of a square. */
export const CELLS = 48;
const SIDE = CELLS + 1, WIDE = SIDE + 2, COUNT = SIDE * SIDE + 4 * SIDE;
/** m between two points of the finest squares, those of a place where one walks among small things. Each level doubles it. */
export const FINEST = 0.5;
export const stepOf = (level: number) => FINEST * 2 ** level, sideOf = (level: number) => stepOf(level) * CELLS;

/** One square of ground, ready to be drawn. `solid`: heights in the order the physics wants them. */
export interface SquareMesh { position: Float32Array; normal: Int8Array; loose: Uint8Array; stone: Uint8Array; solid: Float32Array | null; low: number; high: number }

/** Always the same: triangles, then a skirt that hides the cracks between two sizes. */
export function squareIndex(): Uint16Array {
  const index: number[] = [];
  for (let b = 0; b < CELLS; b++) for (let a = 0; a < CELLS; a++) { const k = b * SIDE + a; if ((a + b) & 1) index.push(k, k + SIDE, k + 1, k + 1, k + SIDE, k + SIDE + 1); else index.push(k, k + SIDE, k + SIDE + 1, k, k + SIDE + 1, k + 1); }
  RIMS.forEach((rim, r) => { const first = SIDE * SIDE + r * SIDE; for (let n = 1; n < SIDE; n++) index.push(rim(n - 1), rim(n), first + n - 1, rim(n), first + n, first + n - 1); });
  return new Uint16Array(index);
}
const RIMS: ((n: number) => number)[] = [(n) => n, (n) => CELLS * SIDE + CELLS - n, (n) => (CELLS - n) * SIDE, (n) => n * SIDE + CELLS];

/** Where so many came to eat that no gravel is left on top: smooth sand, m from the middle. Lamps at the height of a man made every pebble of it a glare. */
const YARD = { at: PLACES.find(({ id }) => id === 'bistrot')!, whole: 32, gone: 56 };
const heights = new Float64Array(WIDE * WIDE), rgb = new Float32Array(3), stone = [0, 0, 0];
const byte = (v: number) => Math.round(255 * Math.sqrt(v < 0 ? 0 : v > 1 ? 1 : v)); // the root of a colour: the dark ones keep their steps
export function buildSquare(land: CantonLand, level: number, i: number, j: number, solid: boolean): SquareMesh {
  const step = stepOf(level), side = step * CELLS, x0 = i * side, z0 = j * side;
  for (let b = 0; b < WIDE; b++) for (let a = 0; a < WIDE; a++) heights[b * WIDE + a] = land.height(x0 + (a - 1) * step, z0 + (b - 1) * step, step, step > FINEST);
  const position = new Float32Array(COUNT * 3), normal = new Int8Array(COUNT * 4), loose = new Uint8Array(COUNT * 4), hard = new Uint8Array(COUNT * 4), matrix = solid ? new Float32Array(SIDE * SIDE) : null;
  let low = Infinity, high = -Infinity;
  for (let b = 0; b < SIDE; b++) for (let a = 0; a < SIDE; a++) {
    const k = b * SIDE + a, h = (b + 1) * WIDE + a + 1, x = x0 + a * step, z = z0 + b * step, y = heights[h], nx = heights[h - 1] - heights[h + 1], nz = heights[h - WIDE] - heights[h + WIDE], long = 127 / Math.hypot(nx, 2 * step, nz);
    position[k * 3] = a * step; position[k * 3 + 1] = y; position[k * 3 + 2] = b * step;
    normal[k * 4] = nx * long; normal[k * 4 + 1] = 2 * step * long; normal[k * 4 + 2] = nz * long;
    if (y < low) low = y;
    if (y > high) high = y;
    land.color(x, z, y, 0, rgb, 0);
    land.stone(x, z, stone);
    // What the ground is, besides its colour: salt, gravel, deep sand, trodden earth.
    const wash = land.wash(x, z), salt = land.salt(x, z);
    loose[k * 4] = byte(rgb[0]); loose[k * 4 + 1] = byte(rgb[1]); loose[k * 4 + 2] = byte(rgb[2]); loose[k * 4 + 3] = 255 * smoothstep(0.25, 0.75, salt);
    hard[k * 4] = byte(stone[0]); hard[k * 4 + 1] = byte(stone[1]); hard[k * 4 + 2] = byte(stone[2]); hard[k * 4 + 3] = 255 * Math.min(1, Math.max(0, 0.5 + 0.5 * wash - 0.5 * land.dune(x, z)));
    const out = Math.hypot(x - YARD.at.x, z - YARD.at.z);
    if (out < YARD.gone) hard[k * 4 + 3] *= smoothstep(YARD.whole, YARD.gone, out);
    if (matrix) matrix[a * SIDE + b] = y;
  }
  const drop = 0.4 + step * 1.3;
  RIMS.forEach((rim, r) => {
    const first = SIDE * SIDE + r * SIDE;
    for (let n = 0; n < SIDE; n++) {
      const from = rim(n), to = first + n;
      for (let c = 0; c < 3; c++) position[to * 3 + c] = position[from * 3 + c];
      for (let c = 0; c < 4; c++) { normal[to * 4 + c] = normal[from * 4 + c]; loose[to * 4 + c] = loose[from * 4 + c]; hard[to * 4 + c] = hard[from * 4 + c]; }
      position[to * 3 + 1] -= drop;
    }
  });
  return { position, normal, loose, stone: hard, solid: matrix, low: low - drop, high };
}
