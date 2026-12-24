import { CELLS, SIDE } from './worldgen';

/**
 * The triangles that a sheet of ground needs. Two right triangles cover each quarter, and each is cut in two as long as
 * the middle of its long side would be missed: a plain takes a few of them, a ridge keeps them all. The worker finds how
 * far away each point is missed from (no three.js here), then the game lists the triangles for the place where the truck is.
 * A point brings those it hangs on, so both sides of a cut agree and there is no hole. Where every point is kept, these
 * are the very squares one drives on, cut along the same diagonal.
 */

const CORE = SIDE * SIDE, HALF = CELLS / 2;
/** From this one on, triangles are half a square and cannot be cut. */
const SMALLEST = 2 * CELLS * CELLS;
/** Both ends of the long side of each triangle, then the corner in front. 2 and 3 make the sheet, 2n and 2n + 1 are the halves of n. */
const A = new Uint16Array(2 * SMALLEST), B = new Uint16Array(2 * SMALLEST), C = new Uint16Array(2 * SMALLEST);
/** The eight triangles that make the quarters. */
const FIRST = 8;
/** The points that can be left out, each with both ends of the side it cuts. */
const MIDDLES = new Uint16Array((CORE - 4) * 3);
{
  const put = (n: number, a: number, b: number, c: number) => { [A[n], B[n], C[n]] = [a, b, c]; };
  const known = new Set<number>();
  put(2, 0, CORE - 1, SIDE - 1);
  put(3, CORE - 1, 0, CORE - SIDE);
  for (let n = 2; n < SMALLEST; n++) {
    const middle = (A[n] + B[n]) / 2;
    put(n * 2, C[n], A[n], middle);
    put(n * 2 + 1, B[n], C[n], middle);
    if (!known.has(middle)) MIDDLES.set([middle, A[n], B[n]], known.size * 3);
    known.add(middle);
  }
}
/** Which edge or middle line of the sheet each point is on, one bit each: three along z, then three along x, as in HEM. */
const LINES = Uint8Array.from({ length: CORE }, (_, k) => {
  const u = k % SIDE, v = Math.floor(k / SIDE);
  return (u % HALF ? 0 : 1 << (u / HALF)) | (v % HALF ? 0 : 8 << (v / HALF));
});
/** Room for all the triangles of a sheet, and for those that hang from the edges of its quarters. */
export const ROOM = 3 * (SMALLEST + 4 * 4 * HALF * 2);

/** What the points of a sheet carry, how many numbers each has, and by how much they may be off without showing from 1 m away: twice as much from 2 m. */
export type Carried = readonly [values: { length: number; subarray(from: number, to: number): ArrayLike<number> }, size: number, unseen: number];
const all = new Float32Array(CORE * 8), one = new Float32Array(CORE); // the same kind of array for everything, much faster to read

/** The same number everywhere, or said twice: the coarsest sheets have nothing above them. */
function useless(n: number, size: number): boolean {
  const same = (other: (at: number) => number) => {
    let at = n;
    while (at < CORE * size && all[at] === other(at)) at += size;
    return at >= CORE * size;
  };
  return same(() => all[n]) || (n >= size / 2 && same((at) => all[at - size / 2]));
}

/** For each point, how far away it is still missed from, in m. */
export function sights(carried: readonly Carried[]): Uint16Array {
  const far = new Float32Array(CORE), sight = new Uint16Array(CORE);
  for (const [values, size, unseen] of carried) {
    if (!values.length) continue;
    all.set(values.subarray(0, CORE * size));
    for (let n = 0; n < size; n++) {
      if (useless(n, size)) continue;
      for (let k = 0; k < CORE; k++) one[k] = all[k * size + n];
      const scale = 0.5 / unseen;
      for (let k = 0; k < MIDDLES.length; k += 3) {
        const m = MIDDLES[k], off = Math.abs(one[MIDDLES[k + 1]] + one[MIDDLES[k + 2]] - 2 * one[m]) * scale;
        if (off > far[m]) far[m] = off;
      }
      // Every other square is cut along the wrong diagonal, unless both corners aside are kept.
      for (let v = 0; v < CELLS; v++) for (let k = v * SIDE + (v & 1), end = v * SIDE + CELLS; k < end; k += 2) {
        const off = Math.abs(one[k] + one[k + SIDE + 1] - one[k + 1] - one[k + SIDE]) * scale;
        if (off > far[k + 1]) far[k + 1] = off;
        if (off > far[k + SIDE]) far[k + SIDE] = off;
      }
    }
  }
  for (let k = 0; k < CORE; k++) sight[k] = Math.min(65535, Math.ceil(far[k]));
  return sight;
}

/** Where a sheet is seen from. */
export interface Eye {
  /** In cells, from the corner of the sheet. */
  x: number;
  z: number;
  /** Size of a cell, m. */
  cell: number;
  /** m, how much closer it may come before the triangles are listed again. */
  slack: number;
  /** m, up to where every point is kept. */
  near: number;
  /** How many times more than usual may be missed. */
  blur: number;
}
const kept = new Uint8Array(CORE), left = new Uint16Array(32);

/**
 * Lists the triangles of a sheet, and those that hang from its edges and from its quarters left to another one.
 * @param mask the quarters to draw, one bit each
 * @returns how many points were written
 */
export function facets(sight: Uint16Array, mask: number, { x, z, cell, slack, near, blur }: Eye, into: Uint16Array): number {
  for (let v = 0, k = 0; v < SIDE; v++) for (let u = 0; u < SIDE; u++, k++) {
    const away = Math.sqrt((u - x) * (u - x) + (v - z) * (v - z)) * cell - slack;
    kept[k] = away < near || sight[k] > away * blur ? 1 : 0;
  }
  for (let n = SMALLEST - 1; n >= FIRST; n--) if (kept[(A[n] + B[n]) >> 1]) kept[C[n]] = 1;

  let count = 0;
  const drawn = (i: number, j: number) => i >= 0 && j >= 0 && i < 2 && j < 2 && (mask >> (j * 2 + i)) & 1;
  for (let first = FIRST; first < 2 * FIRST; first++) {
    // The corner in front is in the middle of an edge of the sheet, the long side goes to the middle of the sheet.
    const u = (A[first] % SIDE) + (B[first] % SIDE), v = Math.floor(A[first] / SIDE) + Math.floor(B[first] / SIDE), i = Number(u > CELLS), j = Number(v > CELLS);
    if (!drawn(i, j)) continue;
    /** The lines around this quarter that end the ground. */
    const ends = (drawn(i - 1, j) ? 0 : 1 << i) | (drawn(i + 1, j) ? 0 : 2 << i) | (drawn(i, j - 1) ? 0 : 8 << j) | (drawn(i, j + 1) ? 0 : 16 << j);
    let waiting = 0;
    left[waiting++] = first;
    while (waiting) {
      const n = left[--waiting], a = A[n], c = C[n];
      let b = B[n];
      if (n < SMALLEST) {
        if (kept[(a + b) >> 1]) {
          left[waiting++] = n * 2 + 1;
          left[waiting++] = n * 2;
          continue;
        }
      } else if (Math.abs(a - b) === SIDE + 1 && kept[a + b - c]) b = a + b - c; // the other half of the square is there: along the diagonal one drives on
      into[count++] = a; into[count++] = b; into[count++] = c;
      if (!((LINES[a] | LINES[b] | LINES[c]) & ends)) continue;
      // Two more triangles go down from an edge, seen from the left of it.
      for (let e = 0, p = a, q = b; e < 3; e++, p = q, q = e === 1 ? c : a) {
        const on = LINES[p] & LINES[q] & ends;
        if (!on) continue;
        const line = 31 - Math.clz32(on), at = (k: number) => CORE + line * SIDE + (line < 3 ? Math.floor(k / SIDE) : k % SIDE);
        into[count++] = p; into[count++] = at(p); into[count++] = at(q);
        into[count++] = p; into[count++] = at(q); into[count++] = q;
      }
    }
  }
  return count;
}
