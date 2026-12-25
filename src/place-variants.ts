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
  // Chosen by the role of the land around them: see experience.ts.
  viewpoint: [{ name: 'tower', share: 1 }, { name: 'cairn', share: 1 }, { name: 'camp', share: 1 }],
  stunts: [{ name: 'loops', share: 1 }, { name: 'gauntlet', share: 1 }, { name: 'bigair', share: 1 }],
  bivouac: [{ name: 'lonely', share: 1 }, { name: 'dig', share: 1 }, { name: 'cargo', share: 1 }, { name: 'pilot', share: 1 }, { name: 'runway', share: 1 }],
  scene: ['stalled', 'dropped', 'markers', 'bones', 'skid', 'spill', 'chute', 'wing', 'lookout', 'cache'].map((name) => ({ name, share: 1 })),
  jump: [{ name: 'kickers', share: 1 }, { name: 'mounds', share: 1 }, { name: 'planks', share: 1 }],
};
/** These have no usual layout. */
export const ALWAYS = { viewpoint: 'cairn', stunts: 'loops', bivouac: 'lonely', scene: 'stalled', jump: 'kickers' } as const;
/** What one does there, for the test of the worlds: standing still in front of it is not in the list. */
export const VERBS: Record<string, string> = {
  'crash jump': 'sauter', 'crash road': 'slalomer', 'crash trail': 'suivre', 'crash ridge': 'grimper', 'crash cliff': 'descendre',
  'scrapyard crush': 'écraser', 'scrapyard maze': 'se faufiler', 'airfield plain': 'accélérer', 'airfield takeoff': 'sauter', 'airfield slalom': 'slalomer',
  'depot plain': 'renverser', 'depot stock': 'détruire', 'boneyard avenue': 'passer dessous', 'fossil spine': 'traverser', 'pipes tunnel': 'traverser',
  'ships dock': 'sauter', 'railyard leap': 'sauter', 'wind zigzag': 'slalomer', 'base course': 'franchir', 'camp arena': 'tourner', radar: 'grimper', ruins: 'slalomer',
  'stunts loops': 'sauter', 'stunts gauntlet': 'détruire', 'stunts bigair': 'sauter', viewpoint: 'grimper', bivouac: 'suivre',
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

    // ---- The land between the roads

    // One sees it from the road: that is where the track goes.
    case 'viewpoint tower':
      put('guardtower', 8, 5, 2.2);
      wall(18, -11, 18, 11, 2.15, 0.2);
      put('log', 13, -5, 1.4);
      put('stove', 10, -4);
      litter(['tire', 'pallet', 'trashbag'], 4, -8, 4, 4);
      return true;
    case 'viewpoint cairn':
      put('stones', 9, 0, 0.4, { scale: 2.6, y: -0.3 });
      put('stones', 9.2, 0.1, 1.7, { scale: 1.7, y: 1.5 });
      put('stones', 9, 0.2, 2.9, { scale: 1, y: 2.9 });
      for (const [x, z, s] of [[16, -9, 1.5], [18, 7, 1.2], [4, 14, 1.7]]) put('slab', x, z, roll() * 6.28, { scale: s, y: -0.2 });
      return true;
    case 'viewpoint camp':
      put('tent', 9, 8, 2.6);
      put('stove', 12, -1);
      put('log', 14, -3, 1.2);
      put('pickup50', 1, -13, 0.7);
      wall(18, -9, 18, 9, 2.15, 0.4);
      put('radiotower', 16, 14, 0, { scale: 0.42 });
      litter(['trashbag', 'gas', 'pallet'], 8, -6, 4, 4);
      return true;

    // Two jumps in a row, and a way back on each side with another one.
    case 'stunts loops':
      put('kicker', -26, 0, 0);
      crushed(tools, -22.6, 0, 2, 2.6);
      put('mound', 34, 0, 0);
      put('ramp', 6, 46, Math.PI);
      put('bus', 1.4, 46, 0.03, { y: -1.3 });
      put('kicker', 26, -46, Math.PI);
      put('kicker', 14, -46, 0);
      for (const [x, z] of [[-52, -20], [-52, 20], [58, -30], [58, 30], [-34, -58], [-34, 58]]) { put('tire_big', x, z, 0, { y: -0.35 }); for (let k = 0; k < 2; k++) drop('tire_big', x + 3, z, 0.02 + 0.86 * k); }
      for (let k = 0; k < 8; k++) drop('cone', -72 + 5 * k, k % 2 ? 6 : -6);
      put('covered_car', -58, 40, 0.8);
      shack(-46, -46, 0.4);
      litter(['tire', 'tire', 'sheet_torn', 'drum'], -44, -38, 9, 8);
      return true;
    // Everything here is meant to be run over.
    case 'stunts gauntlet':
      heap(tools, -34, 0, 4, 7);
      heap(tools, -8, -13, 3, 6);
      heap(tools, -8, 13, 3, 6);
      heap(tools, 18, 0, 4, 7);
      heap(tools, 46, -10, 3, 6);
      for (const [x, z] of [[4, 0], [32, -18], [32, 18]]) for (let k = 0; k < 6; k++) drop('pallet', x, z, 0.02 + 0.16 * k);
      put('watertower', 62, 10);
      put('guardtower', 30, 34, 1);
      put('guardtower', 30, -36, 2);
      for (const z of [-3, 0, 3]) put('cistern', 70, z);
      put('silo_torn', 6, 44, 1, { scale: 1.3 });
      put('silo_torn', -14, -46, 3, { scale: 1.3 });
      put('kicker', 58, -28, Math.PI);
      return true;
    // A row of buses, and a run-up.
    case 'stunts bigair':
      put('mound', -14, 0, 0, { scale: 1.22 });
      for (let n = 0; n < 5; n++) put('bus', -10 + n * 3.5, spread(0.3), spread(0.04), { y: -0.55 });
      put('mound', 9.5, 0, Math.PI, { scale: 1.22, y: -0.5 });
      for (let x = -78; x < -36; x += 7) for (const z of [-7, 7]) drop('cone', x, z);
      put('trailer', -30, 34, 0.4);
      put('tent_big', -44, 42, 0.2);
      put('covered_car', -16, 38, 1.2);
      litter(['tire', 'tire', 'drum', 'trashbag'], -34, 28, 10, 9);
      return true;

    case 'jump kickers':
      put('kicker', -5.5, 0, 0);
      crushed(tools, -1.3, 0, 2, 2.6);
      put('kicker', 5.5, 0, Math.PI);
      return true;
    case 'jump mounds':
      put('mound', -6.5, 0, 0);
      put('stones', 0, 1, 1, { scale: 1.6, y: -0.6 });
      put('mound', 6.5, 0, Math.PI);
      return true;
    case 'jump planks':
      put('ramp', -5, 0, 0);
      for (const x of [-2.4, 0, 2.4]) put('log', x, 0, 0, { y: -0.05 });
      put('ramp', 5, 0, Math.PI);
      litter(['tire', 'pallet'], 0, 6, 4, 3);
      return true;

    // The engine first, then what could not be carried further.
    case 'scene stalled':
      put('pickup90', 0, 0, 0.5);
      for (const [x, z] of [[-3, 5], [-4, 7], [-3.4, -5]]) drop('cone', x, z);
      litter(['gas', 'tire', 'barrel'], 1, 5, 5, 3);
      return true;
    case 'scene dropped':
      litter(['barrel', 'trashbag', 'tire', 'pallet', 'gas', 'trashbag'], 0, 0, 11, 7);
      put('tarp', 1, -2, 0.7);
      return true;
    case 'bivouac lonely':
      put('tent', 6, 4, 2.4);
      put('stove', 4, -2);
      put('log', 6, -4, 0.8);
      shack(12, -9, 0.6);
      put('cistern', 14, 5);
      litter(['trashbag', 'barrel', 'gas', 'sheet_torn'], 8, -2, 9, 7);
      return true;

    case 'scene markers':
      for (let n = 0; n < 7; n++) drop('cone', -4 + n * 1.6, -8 + n * 2.6);
      put('generator', 4, 0, 0.4);
      litter(['pallet', 'cone'], 3, 5, 4, 3);
      return true;
    case 'scene bones':
      put('ribs', 1, 0, 0.6, { scale: 0.36, y: -0.5 });
      litter(['cone', 'cone', 'pallet'], 0, 0, 6, 7);
      return true;
    case 'bivouac dig':
      put('ribs', 10, -4, 0.4, { scale: 0.62, y: -1.2 });
      put('tent_big', 2, 13, 0.3);
      put('compressor', -4, -9, 1);
      put('tipper', -9, 6, 2.2);
      litter(['cone', 'cone', 'pallet', 'drum'], 8, -4, 12, 10);
      return true;

    case 'scene skid':
      put('hauler', 2, 0, 0.9, { roll: HALF, y: 1.3 });
      litter(['tire_big', 'sheet_torn', 'tire', 'pallet'], 0, 5, 7, 5);
      return true;
    case 'scene spill':
      put('container', 2, -1, 0.5, { y: -0.9, roll: 0.24 });
      litter(['drum', 'drum', 'pallet', 'drum_red', 'barrel'], -1, 3, 10, 6);
      return true;
    case 'bivouac cargo':
      put('armored', 3, -9, 1.9);
      stack(10, 0, 1.4);
      put('container', 6, 10, 0.4, { y: -0.4, roll: 0.1 });
      wall(-6, 13, 14, 17, 2.15, 0.35);
      wall(-6, -15, 14, -17, 2.15, 0.35);
      litter(['drum', 'pallet', 'gas', 'trashbag'], 3, 2, 10, 7);
      return true;

    case 'scene chute':
      put('tarp', 0, 0, 0.3, { scale: 1.9 });
      put('pallet', 2, 1, 0.4);
      litter(['pallet', 'gas', 'trashbag'], 2, 3, 6, 4);
      return true;
    case 'scene wing':
      put('wreck_wing', 2, 0, 0.7, { scale: 0.45, y: -0.4 });
      litter(['sheet_torn', 'sheet_torn', 'tire'], 0, 3, 6, 5);
      return true;
    case 'bivouac pilot':
      put('bushplane', 10, 1, 2.3, { y: -0.35, tilt: 0.12, roll: 0.08 });
      put('tent', 1, 10, 2.8);
      put('stove', 0, 5);
      // Three letters for whoever flies over.
      for (const [x, z] of [[-2, -7], [-2, -8.4], [-3.4, -7], [-4.8, -8.4], [-4.8, -7], [-2.6, -11], [-4.2, -11], [-2, -11.8], [-4.8, -11.8], [-2.6, -12.6], [-4.2, -12.6], [-2, -15], [-2, -16.4], [-3.4, -15.7], [-4.8, -15], [-4.8, -16.4]]) put('stones', x, z, roll() * 6, { scale: 0.42, solid: false });
      litter(['trashbag', 'gas', 'sheet_torn'], 6, 7, 6, 5);
      return true;

    case 'scene lookout':
      put('guardtower', 3, 0, 1.6);
      litter(['tire', 'trashbag'], 0, 4, 4, 3);
      return true;
    case 'scene cache':
      put('covered_car', 0, 0, 0.8);
      put('tarp', 4, 3, 1);
      litter(['drum', 'pallet', 'gas'], 3, -3, 6, 3);
      return true;
    case 'bivouac runway':
      put('helicopter', 10, 3, 2.6);
      put('container', 1, -12, 0.2);
      put('covered_car', 0, 12, 0.5);
      for (const [x, z] of [[-2, -4], [-2, 4], [18, -8], [18, 12]]) drop('drum_red', x, z);
      litter(['drum', 'gas', 'pallet'], 4, -7, 9, 4);
      return true;
    default: return false;
  }
}
