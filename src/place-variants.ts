import type { Kind } from './atlas';
import type { Lie } from './composition';

/**
 * The same kind of place never tells the same story twice, from generation 4 on, and most of them give something to do
 * with a truck: jump over a wreck, drive through a row of pipes, crush cars. Local axes of the site: one comes in from
 * -X, on level ground up to about 90 m from the middle.
 */
interface Variant { name: string; share: number; when?: (lie: Lie) => boolean }
const HIGH = ({ rise }: Lie) => rise > 4, BESIDE = ({ drop }: Lie) => drop > 14;
/** 'plain' is the place as it always was. */
export const VARIANTS: Partial<Record<Kind, Variant[]>> = {
  crash: [
    { name: 'impact', share: 1 }, { name: 'ridge', share: 3, when: HIGH }, { name: 'jump', share: 1.4 }, { name: 'buried', share: 1 },
    { name: 'road', share: 1 }, { name: 'cliff', share: 3, when: BESIDE }, { name: 'trail', share: 1.1 }, { name: 'recovery', share: 1 },
  ],
  scrapyard: [{ name: 'plain', share: 1 }, { name: 'crush', share: 1.4 }, { name: 'maze', share: 1 }],
  airfield: [{ name: 'plain', share: 1 }, { name: 'takeoff', share: 1.2 }, { name: 'slalom', share: 1 }],
  depot: [{ name: 'plain', share: 1 }, { name: 'stock', share: 1.2 }],
  boneyard: [{ name: 'plain', share: 1 }, { name: 'avenue', share: 1.2 }],
  fossil: [{ name: 'plain', share: 1 }, { name: 'spine', share: 1.4 }],
  pipes: [{ name: 'plain', share: 0.8 }, { name: 'tunnel', share: 1.4 }],
  ships: [{ name: 'plain', share: 1 }, { name: 'dock', share: 1.2 }],
  railyard: [{ name: 'plain', share: 1.2 }, { name: 'leap', share: 1 }],
  wind: [{ name: 'plain', share: 0.8 }, { name: 'zigzag', share: 1.2 }],
  base: [{ name: 'plain', share: 1.2 }, { name: 'course', share: 1 }],
  camp: [{ name: 'plain', share: 1 }, { name: 'arena', share: 1 }],
};
/** What one does there, for the test of the worlds: standing still in front of it is not in the list. */
export const VERBS: Record<string, string> = {
  'crash jump': 'sauter', 'crash road': 'slalomer', 'crash trail': 'suivre', 'crash ridge': 'grimper', 'crash cliff': 'descendre',
  'scrapyard crush': 'écraser', 'scrapyard maze': 'se faufiler', 'airfield plain': 'accélérer', 'airfield takeoff': 'sauter', 'airfield slalom': 'slalomer',
  'depot plain': 'renverser', 'depot stock': 'détruire', 'boneyard avenue': 'passer dessous', 'fossil spine': 'traverser', 'pipes tunnel': 'traverser',
  'ships dock': 'sauter', 'railyard leap': 'sauter', 'wind zigzag': 'slalomer', 'base course': 'franchir', 'camp arena': 'tourner', radar: 'grimper', ruins: 'slalomer',
  'stunts loops': 'sauter', 'stunts gauntlet': 'détruire', viewpoint: 'grimper',
};

export function variantOf(kind: Kind, lie: Lie, roll: number): string | undefined {
  const all = VARIANTS[kind]?.filter(({ when }) => !when || when(lie));
  if (!all?.length) return undefined;
  let left = roll * all.reduce((sum, { share }) => sum + share, 0);
  return (all.find(({ share }) => (left -= share) < 0) ?? all[0]).name;
}

interface Options { y?: number; scale?: number; tilt?: number; roll?: number; solid?: boolean; drawn?: boolean }
/** What a place is made with: see `compose` in places.ts. */
export interface Tools {
  put(name: string, x: number, z: number, yaw?: number, options?: Options): unknown;
  drop(name: string, x: number, z: number, y?: number, yaw?: number): void;
  litter(names: string[], x: number, z: number, count: number, r: number): void;
  stack(x: number, z: number, yaw?: number): void;
  wall(x0: number, z0: number, x1: number, z1: number, gap?: number, missing?: number): void;
  shack(x: number, z: number, yaw: number): void;
  spread(r: number): number;
  pick<T>(list: readonly T[]): T;
  roll(): number;
}

const CARS = ['pickup50', 'pickup70', 'pickup90', 'covered_car'], DEBRIS = ['sheet_torn', 'sheet', 'trashbag', 'sheet_torn', 'tire'], HALF = Math.PI / 2;

/** Things that burst when one drives into them: a pyramid of drums, seen from the way in. */
function heap({ drop, roll }: Tools, x: number, z: number, rows: number, wide: number): void {
  for (let level = 0; level < rows; level++) for (let n = 0; n < wide - level; n++) drop(roll() < 0.3 ? 'drum_red' : roll() < 0.5 ? 'drum' : 'barrel', x, z + (n - (wide - level - 1) / 2) * 0.72, 0.02 + level * 0.92);
}
/** Cars flat on their belly, side by side: one drives over them. */
function crushed({ put, pick, spread }: Tools, x: number, z: number, count: number, step: number): void {
  for (let n = 0; n < count; n++) put(pick(CARS), x + n * step, z + spread(0.25), spread(0.06), { y: -0.75 - 0.2 * Math.abs(spread(1)) });
}

/** Lays out a variant. True: nothing of the usual place is left. */
export function arrange(kind: Kind, variant: string, tools: Tools): boolean {
  const { put, drop, litter, stack, wall, shack, spread, pick, roll } = tools;
  switch (`${kind} ${variant}`) {
    // It broke its back on the crest: the nose looks over the edge.
    case 'crash ridge':
      put('wreck_tail', -18, 16, -1.2, { y: -0.7, roll: 0.24 });
      put('wreck_middle', 4, 2, HALF + 0.12, { y: -1.3, tilt: 0.12 });
      put('wreck_nose', 21, -4, HALF + 0.3, { y: -1.5, tilt: -0.22 });
      put('wreck_wing', 2, -24, 0.4, { y: -0.6 });
      put('slab', 13, 4, 0.7, { scale: 1.8, y: -0.4 });
      litter(DEBRIS, -14, 4, 18, 16);
      litter(['pallet', 'sheet_torn', 'barrel'], 10, -14, 10, 10);
      return true;
    // Sand has climbed on the wing: it makes a ramp over what is left of the cabin.
    case 'crash jump':
      put('mound', 2, 0, 0);
      put('wreck_wing', 3, 9, 0.12, { y: -1.2, roll: 0.1 });
      put('wreck_middle', 14, -1, spread(0.1), { y: -3.5 });
      crushed(tools, 22, 0, 1, 1);
      put('wreck_tail', -16, -22, 0.8, { y: -0.8, roll: 0.2 });
      put('wreck_nose', 34, 21, 2, { y: -1.6, roll: 0.3 });
      litter(DEBRIS, 4, -16, 14, 13);
      litter(DEBRIS, 30, 10, 9, 10);
      return true;
    // Years of wind: only what stood high is still out of the sand.
    case 'crash buried':
      put('wreck_tail', -4, -18, 0.6, { y: -4.2, roll: 0.16 });
      put('wreck_middle', 6, 0, 0.45, { y: -4.5 });
      put('wreck_nose', 14, 19, 0.5, { y: -3.7, tilt: -0.06 });
      put('wreck_wing', -20, 10, 1.9, { y: -3.1 });
      put('stones', 26, 6, 1, { scale: 1.6, y: -0.3 });
      litter(['sheet_torn', 'trashbag'], 0, 0, 7, 22);
      return true;
    // All over the way in: one weaves between the pieces.
    case 'crash road':
      put('wreck_tail', -50, 11, 1.1, { y: -0.9, roll: 0.15 });
      put('wreck_wing', -36, -9, 0.3, { y: -0.6 });
      put('wreck_middle', -20, 8, 0.7, { y: -1.8, roll: -0.1 });
      put('wreck_nose', 2, -4, 1.9, { y: -2, tilt: 0.1, roll: 0.2 });
      for (const [x, z] of [[-58, -6], [-43, 1], [-28, -2], [-9, 3]]) litter(DEBRIS, x, z, 6, 4);
      for (const [x, z] of [[-64, 5], [-64, -5], [-12, 14]]) drop('cone', x, z);
      put(pick(CARS), -57, 13, 1.3);
      return true;
    // It stopped just before the void, or nearly.
    case 'crash cliff':
      put('wreck_wing', -12, -14, 1.2, { y: -0.5 });
      put('wreck_tail', 22, 8, -1.3, { y: -1, roll: 0.18 });
      put('wreck_middle', 44, 2, HALF + 0.1, { y: -1.5, roll: 0.06 });
      put('wreck_nose', 62, -3, HALF, { y: -1.2, tilt: 0.14 });
      put('blockade', 34, 16, 0.4);
      for (let x = -10; x < 40; x += 7) litter(DEBRIS, x, 2, 4, 3.5);
      return true;
    // A furrow of 150 m, and pieces all along it.
    case 'crash trail': {
      const at = (t: number): [number, number] => [-10 + 26 * t + 8 * Math.sin(t * 4), -78 + 150 * t];
      for (let k = 0; k < 15; k++) { const [x, z] = at(k / 15); litter(DEBRIS, x, z, 4, 3 + 3 * k / 15); }
      put('wreck_wing', ...at(0.16), 2.2, { y: -0.7 });
      put('wreck_tail', ...at(0.42), 0.25, { y: -0.9, roll: 0.22 });
      put('wreck_middle', ...at(0.72), 0.1, { y: -1.7, roll: -0.12 });
      put('wreck_nose', ...at(0.97), 0.2, { y: -2.1, tilt: 0.1 });
      put('slab', at(1)[0] + 3, at(1)[1] + 9, 0.8, { scale: 2.1 });
      return true;
    }
    // Somebody is taking it away, piece by piece.
    case 'crash recovery':
      put('wreck_middle', 8, 4, 0.2, { y: -0.6 });
      put('wreck_nose', 10, 24, 0.2, { y: -0.3 });
      put('wreck_tail', 28, -14, 1.7, { y: -0.4 });
      put('trailer', -8, 12, 0.2);
      put('erector', -9, -12, 0.5);
      put('hauler', -6, 27, 2.9);
      put('armored', -26, -16, 1.4);
      put('tent_big', 34, 26, 0.3);
      put('tent', 42, 14, 0.1);
      put('generator', 30, 14, 1);
      put('container', 44, -4, 1.5);
      put('guardtower', -30, 22, 0.4);
      wall(-34, -30, 24, -32, 2.15, 0.35);
      litter(['cone', 'cone', 'pallet', 'drum'], -4, 0, 14, 12);
      return true;

    // The usual yard, but its middle lane goes up, over a row of cars.
    case 'scrapyard crush':
      put('ramp', -18, 0, 0);
      crushed(tools, -14.6, 0, 5, 2.5);
      put('ramp', -3.2, 0, Math.PI, { y: -0.55 });
      crushed(tools, 26, 0, 4, 2.6);
      return false;
    case 'scrapyard maze': {
      // Walls of cars two high, a way in and a way out.
      const car = (x: number, z: number, yaw: number) => { put(pick(CARS), x, z, yaw + spread(0.12)); put(pick(CARS), x + spread(0.4), z + spread(0.4), yaw + spread(0.2), { y: 1.65, roll: spread(0.05) }); };
      [[-34, 13], [-14, -13], [6, 13], [26, -13], [46, 13]].forEach(([x, open]) => { for (let z = -48; z <= 48; z += 5.6) if (Math.abs(z - open) > 7) car(x, z, 0); });
      for (let x = -31; x <= 46; x += 5.8) for (const z of [-52, 52]) if (roll() > 0.1) put(pick(CARS), x, z, HALF + spread(0.2));
      put('bus', 62, 0, 0.1);
      litter(['tire', 'tire', 'drum', 'sheet_torn'], 0, 0, 18, 40);
      return true;
    }

    // The runway is clear for once: all of it, to a ramp at the end.
    case 'airfield takeoff':
      put('mound', 0, 196, -HALF, { scale: 1.15 });
      for (const z of [212, 219, 226]) put('bus', 0, z, HALF, { y: -0.7 });
      for (let z = -290; z < 160; z += 30) for (const x of [-15, 15]) drop('cone', x, z);
      return false;
    case 'airfield slalom':
      [-250, -196, -142, -88, -34, 20, 74, 128, 182, 236].forEach((z, k) => {
        const x = k % 2 ? 7 : -7;
        if (k % 3 === 2) put(pick(['bus', 'tanker', 'hauler']), x, z, HALF + spread(0.3));
        else { heap(tools, x, z, 3, 6); drop('cone', x - 4, z); drop('cone', x + 4, z); }
      });
      return false;

    // Drums piled up across the yard, and nobody to forbid it.
    case 'depot stock':
      [[-22, -6], [-14, 6], [-4, -8], [6, 8], [12, -4]].forEach(([x, z], k) => heap(tools, x, z, k % 2 ? 4 : 3, 7));
      for (const z of [-18, 18]) for (let k = 0; k < 4; k++) drop('pallet', -10, z, 0.02 + k * 0.16);
      return false;

    // Wing to wing on both sides: one drives under them.
    case 'boneyard avenue':
      put('airliner', -14, 27, HALF, { y: -0.3 });
      put('freighter', 26, -26, -HALF, { y: -0.3 });
      put('airliner', 58, 28, HALF + 0.05, { y: -0.4 });
      put('warbird', -44, -15, 0.3);
      put('bizjet', -8, -17, -1.4);
      put('bizjet', 66, -18, -1.7);
      put('helicopter', -50, 14, 0.7);
      put('wreck_tail', 82, 2, HALF, { y: -1, roll: 0.15 });
      litter(['tire', 'sheet', 'sheet_torn', 'tire_big'], 8, 0, 12, 30);
      return true;

    // One very long animal: the way goes along its ribs.
    case 'fossil spine':
      for (const [k, x] of [-34, -8, 18, 43].entries()) put('ribs', x, 6 * Math.sin(k * 1.3), HALF - 0.12 * Math.cos(k * 1.3), { y: -0.6 - 0.3 * k, scale: 1.25 - 0.13 * k });
      for (let n = 0; n < 8; n++) put(roll() < 0.6 ? 'stones' : 'slab', spread(56), (roll() < 0.5 ? -1 : 1) * (22 + 22 * roll()), roll() * 6.28, { scale: 1 + 1.6 * roll(), y: -0.3 });
      put('tent', -46, 26, 0.6);
      put('tent', -36, 32, 0.9);
      put('pickup90', -50, 14, 2.6);
      litter(['cone', 'cone', 'barrel', 'pallet'], -44, 20, 9, 8);
      return true;

    // The largest ones in line: a tunnel one can drive through.
    case 'pipes tunnel':
      for (const [z, from, count] of [[0, -30, 9], [26, -4, 6]]) for (let n = 0; n < count; n++) if (n !== 5) put('sewer', from + n * 6.6, z + spread(0.12), spread(0.03), { scale: 3.6, y: -0.55 });
      for (const [x, z] of [[34, -34], [50, -34], [44, 50]]) for (let level = 0; level < 3; level++) for (let n = 0; n < 4 - level; n++) put('sewer', x, z + (n - (3 - level) / 2) * 2.5, 0, { scale: 1.78, y: level * 2.16 });
      put('tipper', -20, 34, 1.2);
      put('hauler', -30, -24, 0.7);
      put('container', -40, 30, 1.5);
      litter(['cone', 'cone', 'pallet', 'drum'], -38, 0, 14, 12);
      return true;

    // The quay still stands, two metres above the dry bottom.
    case 'ships dock':
      put('hulk', 42, -26, 0.15, { y: -0.6, roll: 0.05 });
      put('hulk', 52, 30, 2.9, { y: -1.2, roll: -0.12, scale: 0.85 });
      for (let n = 0; n < 7; n++) put('container', -10 + n * 6.3, 2 + spread(0.1), 0, { y: -0.75 });
      put('ramp', -13, 2, 0, { scale: 1.1 });
      for (const [x, z] of [[-34, -26], [-22, -30], [-28, 30]]) stack(x, z, spread(0.4));
      put('pylon', 14, -44, 0.2);
      put('log', 0, 20, 1.2);
      litter(['barrel', 'pallet', 'tire', 'trashbag'], -24, 10, 18, 16);
      return true;

    // Two mounds, and two empty wagons in between: the other tracks are under the earth.
    case 'railyard leap':
      put('mound', 1, 34, 0);
      for (const x of [6, 14]) put('flatwagon', x, 34, 0, { y: 0.1 });
      put('mound', 20, 34, Math.PI, { y: -0.5 });
      return false;

    // They stand on both sides of the way in, close enough to weave around.
    case 'wind zigzag':
      return false;

    // The gate is half shut: one goes around, or over. Then the tyres.
    case 'base course':
      put('kicker', -50, -5.6, 0);
      crushed(tools, -46.8, -5.6, 2, 2.6);
      for (const [k, x] of [-26, -17, -8, 1].entries()) for (const z of [-13, -4.5, 4.5, 13]) put('tire_big', x, z + (k % 2 ? 4.2 : 0), 0, { y: -0.35 });
      litter(['cone', 'cone', 'drum_red'], -24, 0, 12, 14);
      return false;

    // A ring of tyres, and a jump on each side.
    case 'camp arena':
      for (let n = 0; n < 40; n++) {
        const a = n * Math.PI / 20, x = Math.cos(a) * 46, z = Math.sin(a) * 46;
        if (Math.abs(z) < 7 && x < 0) continue;
        for (let k = 0; k < (n % 3 ? 1 : 2); k++) drop('tire_big', x, z, 0.02 + 0.86 * k);
      }
      put('kicker', 0, -26, 0);
      put('kicker', 0, 26, Math.PI);
      crushed(tools, 3.2, -26, 2, 2.6);
      crushed(tools, -5.8, 26, 2, 2.6);
      for (const [x, z, yaw] of [[58, 14, 1.4], [60, -16, 1.7], [-8, 60, 0], [14, -61, 0.1]]) put(roll() < 0.5 ? 'bus' : 'trailer', x, z, yaw);
      for (const [x, z] of [[30, 58], [-34, -54], [44, -48]]) shack(x, z, roll() * 6.28);
      put('guardtower', 62, 40, 0.7);
      put('stove', 3, 3);
      litter(['tire', 'drum', 'trashbag'], 0, 0, 12, 30);
      return true;
    default: return false;
  }
}
