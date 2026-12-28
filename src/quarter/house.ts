import type { Builder, P3 } from '../architecture/mesh';
import type { Act } from '../folk/acts';
import type { Thing, Who } from '../folk/species';

/** Somebody of a house, in its frame: x along the street, z toward it. */
export interface Dweller { who: Who; at: P3; /** Rad from the way out of the house. */ face?: number; act?: Act; holds?: Thing; size?: number; hours?: [number, number] }
/** A house of the street. Its front is at z = 0 and looks toward +z; x goes from -w/2 to w/2; its threshold is at y = 0 and its walls go down to -1.5. */
export interface House {
  name: string;
  /** m along the street, m behind the front. */
  w: number; deep: number;
  draw(b: Builder): void;
  folk?: Dweller[];
}
