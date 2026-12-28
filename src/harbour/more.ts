import type { Builder } from '../architecture/mesh';
import { crate, parcel } from '../quarter/fittings';
/** What the houses of the other towns lend: doors, windows, pipes. */
export { basket, boards, bracket, crate, door, flange, heap, jug, main, plaque, pot, sack, sash, shelf, shutters, sill, valve } from '../quarter/fittings';
export function stackOf(b: Builder): void { crate(b, 0.7, 0.5, 0.36); b.at([0.05, 0.36, 0], 0.2, () => parcel(b, 0.5, 0.3, 0.36)); b.at([0.7, 0, 0.1], -0.3, () => crate(b, 0.6, 0.44, 0.32)); }
