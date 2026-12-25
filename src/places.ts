import * as THREE from 'three';
import type { Kind } from './atlas';
import { kitExtras, kitParts, type Placed } from './kit';
import { ALWAYS, arrange } from './place-variants';

// What stands in each place, from the models of the kit. Local axes of the site: the way in is on the -X side, metres.
export type Place = 'depot' | 'scrapyard' | 'truckstop' | 'roadblock' | 'camp' | 'base' | 'silo' | 'radar' | 'airfield' | 'boneyard'
  | 'crash' | 'railyard' | 'pump' | 'wind' | 'ships' | 'fossil' | 'pipes' | 'oasis' | 'plant'
  | 'viewpoint' | 'stunts' | 'bivouac' | 'scene' | 'jump';

export interface Composition {
  placed: Placed[];
  /** Light things that the truck pushes away: they get a body when it comes near. */
  loose: Placed[];
  solids: { geometry: THREE.BufferGeometry; matrix: THREE.Matrix4 }[];
  /** What moves by itself, around its own origin. */
  rotors: { name: string; at: THREE.Vector3; yaw: number; way: Way; scale?: number }[];
  /** May be knocked down: these have a box of their own instead of being part of the solid of the place. */
  frail: Placed[];
  rails: { x: number; length: number }[];
}

/** Blades in the wind, the three moving pieces of an oil pump, an antenna that follows the sky. */
export type Way = 'wind' | 'beam' | 'crank' | 'pitman' | 'track';
const FRAIL = new Set(['watertower', 'silo', 'silo_torn', 'guardtower', 'radiotower', 'generator', 'cistern']);

interface Options { y?: number; scale?: number; tilt?: number; roll?: number; solid?: boolean; drawn?: boolean }
const cube = new THREE.BoxGeometry();
/** Their shape matters: one drives under or between their parts. */
const HOLLOW: Record<string, 'mid' | 'far'> = {
  hangar: 'mid', ribs: 'mid', hulk: 'far', plant: 'mid', guardtower: 'mid', watertower: 'far', radiotower: 'far', pylon: 'far', dish: 'far',
  sewer: 'mid', wreck_middle: 'mid', wreck_nose: 'mid', wreck_tail: 'mid', wreck_wing: 'mid', airliner: 'mid', freighter: 'mid', bizjet: 'mid',
  bushplane: 'mid', warbird: 'mid', helicopter: 'mid', chinook: 'mid', silohead: 'mid', erector: 'mid', kicker: 'mid', mound: 'mid', ramp: 'mid',
};
const at = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), angles = new THREE.Euler();
const CARS = ['pickup50', 'pickup70', 'pickup90', 'pickup70', 'pickup50', 'covered_car'];
const CONTAINERS = ['container', 'container_red', 'container_grey', 'container_red'];
const WAGONS = ['flatwagon', 'boxwagon', 'wellwagon', 'goodswagon', 'boxwagon'];

export function compose(kind: Place, roll: () => number, variant?: string): Composition {
  const out: Composition = { placed: [], loose: [], solids: [], rotors: [], rails: [], frail: [] };
  const matrixOf = (x: number, z: number, yaw: number, { y = 0, scale = 1, tilt = 0, roll: lean = 0 }: Options) =>
    new THREE.Matrix4().compose(at.set(x, y, z), turn.setFromEuler(angles.set(tilt, yaw, lean, 'YXZ')), size.setScalar(scale));
  const put = (wanted: string, x: number, z: number, yaw = 0, options: Options = {}) => {
    const name = wanted === 'container' ? pick(CONTAINERS) : wanted;
    const matrix = matrixOf(x, z, yaw, options), { box, wheels = [] } = kitExtras(name), [x0, y0, z0, x1, y1, z1] = box;
    const thing: Placed = { name, matrix };
    if (options.drawn !== false) out.placed.push(thing);
    for (const [wx, wy, wz] of wheels) {
      const wheel = new THREE.Matrix4().makeTranslation(wx, wy, wz);
      if (wx < 0) wheel.multiply(new THREE.Matrix4().makeRotationY(Math.PI));
      out.placed.push({ name: `${name}_wheel`, matrix: wheel.premultiply(matrix) });
    }
    if (options.solid === false || y1 - y0 < 0.25) return matrix;
    if (FRAIL.has(name)) { out.frail.push(thing); return matrix; }
    const level = HOLLOW[name], parts = level ? kitParts(name, level) : [];
    if (parts.length) for (const { geometry } of parts) out.solids.push({ geometry, matrix });
    else {
      const own = new THREE.Matrix4().makeTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).scale(size.set((x1 - x0) * 0.94, y1 - y0, (z1 - z0) * 0.96));
      out.solids.push({ geometry: cube, matrix: own.premultiply(matrix) });
    }
    return matrix;
  };
  const drop = (name: string, x: number, z: number, y = 0, yaw = roll() * 6.28) => { out.loose.push({ name, matrix: matrixOf(x, z, yaw, { y }) }); };
  /** A sheet of iron on its edge: it holds until something runs into it. */
  const leaf = (name: string, x: number, z: number, yaw: number, scale: number) => { out.loose.push({ name, matrix: matrixOf(x, z, yaw, { y: 1.02 * scale, tilt: Math.PI / 2, scale }) }); };
  const spread = (r: number) => (roll() - 0.5) * 2 * r;
  const pick = <T>(list: readonly T[]): T => list[Math.floor(roll() * list.length)];
  /** Things left on the ground around a point. */
  const litter = (names: string[], x: number, z: number, count: number, r: number) => { for (let n = 0; n < count; n++) drop(pick(names), x + spread(r), z + spread(r)); };
  const stack = (x: number, z: number, yaw = 0) => {
    put('container', x, z, yaw);
    if (roll() < 0.5) put('container', x + spread(0.4), z + spread(0.4), yaw + spread(0.09), { y: 2.6 });
  };
  /** A fence of concrete blocks along Z or X, with gaps where some are missing. */
  const wall = (x0: number, z0: number, x1: number, z1: number, gap = 2.15, missing = 0.12) => {
    const length = Math.hypot(x1 - x0, z1 - z0), count = Math.round(length / gap), yaw = Math.atan2(-(z1 - z0), x1 - x0);
    for (let n = 0; n < count; n++) if (roll() > missing) {
      const t = (n + 0.5) / count;
      put('blockade', x0 + (x1 - x0) * t + spread(0.12), z0 + (z1 - z0) * t + spread(0.12), yaw + spread(0.06));
    }
  };
  /** Sheets of iron leaning on each other. */
  const shack = (x: number, z: number, yaw: number) => {
    const c = Math.cos(yaw), s = Math.sin(yaw), local = (u: number, v: number): [number, number] => [x + c * u + s * v, z - s * u + c * v];
    for (const u of [-1.6, -0.2, 1.2]) for (const side of [-1, 1]) if (roll() > 0.12) put(roll() < 0.5 ? 'sheet' : 'sheet_torn', ...local(u + 0.2, side * 1.5), yaw, { y: 1.1, tilt: Math.PI / 2 + side * 0.12, scale: 1.12, solid: false });
    for (const u of [-1.6, -0.2, 1.2]) put('sheet', ...local(u + 0.2, 0), yaw, { y: 2.15 + 0.08 * roll(), scale: 1.7, roll: 0.03, solid: false });
    const own = new THREE.Matrix4().makeScale(4.2, 2.2, 3.2).setPosition(0, 1.1, 0);
    out.solids.push({ geometry: cube, matrix: own.premultiply(matrixOf(x, z, yaw, {})) });
  };
  const hangar = (x: number, z: number, yaw: number, bays: number) => {
    const [, , z0, , , z1] = kitExtras('hangar').box, bay = z1 - z0 - 0.05;
    for (let n = 0; n < bays; n++) {
      const d = (n - (bays - 1) / 2) * bay;
      if (n === bays - 1 && roll() < 0.4) continue; // the last one came down
      put('hangar', x + Math.sin(yaw) * d, z + Math.cos(yaw) * d, yaw);
    }
    // What is left of its doors, across the entrance.
    const front = -(bays / 2) * bay - 0.4;
    for (let u = -9; u <= 9; u += 3.1) if (roll() < 0.62) leaf(roll() < 0.7 ? 'sheet' : 'sheet_torn', x + Math.sin(yaw) * front + Math.cos(yaw) * u, z + Math.cos(yaw) * front - Math.sin(yaw) * u, yaw, 2.1);
  };

  // The small places of generation 4 are nothing but their variants.
  const told = variant ?? (kind in ALWAYS ? ALWAYS[kind as keyof typeof ALWAYS] : undefined);
  if (told && arrange(kind, told, { put, drop, litter, stack, wall, shack, spread, pick, roll })) return out;
  switch (kind) {
    case 'depot':
      for (const x of [26, 40, 54]) for (const z of [-34, -20, 20, 34]) {
        if (roll() < 0.14) put('silo_torn', x, z, roll() * 6.28, { scale: 1.6 });
        else put('silo', x, z, roll() * 6.28, { scale: 1.35 + 0.35 * roll(), tilt: roll() < 0.25 ? spread(0.07) : 0 });
      }
      put('watertower', 62, 2);
      put('tanker', -8, 30, Math.PI / 2 + spread(0.2));
      put('tanker', -14, -36, spread(0.3));
      put('trailer', 6, -52, 1.4);
      put('erector', -30, 54, 1.9);
      stack(34, 56, 0.1);
      stack(44, -58, 1.5);
      put('container', -44, -50, 0.6);
      put('generator', 14, 3, 1);
      for (const z of [-10, -8.6, 8.4, 9.9]) put('cistern', 30, z, spread(0.2));
      put('rubble', 41, -7, 1, { scale: 1.5 });
      litter(['drum', 'drum_red', 'barrel', 'drum'], 8, 14, 14, 9);
      litter(['drum', 'pallet', 'sheet_torn', 'tire_big'], 18, -34, 9, 8);
      wall(74, -58, 74, 58);
      break;
    case 'scrapyard':
      for (let row = 0; row < 5; row++) for (let n = 0; n < 11; n++) {
        const x = -4 + row * 14.5, z = -52 + n * 10.4;
        if (Math.abs(z) < 7 || roll() < 0.12) continue;
        const name = pick(CARS), yaw = Math.PI / 2 + spread(0.35), lean = roll() < 0.12 ? Math.PI : 0;
        put(name, x + spread(1), z + spread(1), yaw, lean ? { roll: lean, y: 1.9 } : { y: -0.22 * roll(), tilt: spread(0.05) });
        if (!lean && roll() < 0.4) put(pick(CARS), x + spread(0.7), z + spread(0.7), yaw + spread(0.4), { y: 1.55, tilt: spread(0.06), roll: spread(0.08) });
      }
      put('bus', -26, 44, 0.5);
      put('bus', 70, -40, spread(0.2), { roll: Math.PI / 2, y: 1.5 });
      put('hauler', -30, -38, 2.4);
      put('tipper', 58, 62, 1.2);
      put('container', -34, 18, Math.PI / 2);
      shack(-36, 7, 0.1);
      for (const [x, z] of [[-24, -14], [-20, -17], [68, 8], [66, 12]]) for (let k = 0; k < 4; k++) drop('tire_big', x + spread(0.12), z + spread(0.12), 0.86 * k);
      litter(['drum', 'sheet', 'sheet_torn', 'tire', 'tire', 'trashbag'], -16, 12, 16, 12);
      litter(['tire', 'tire', 'sheet_torn', 'drum'], 30, 0, 9, 14);
      for (let z = -70; z <= 70; z += 1.9) if (roll() > 0.14) leaf(roll() < 0.6 ? 'sheet' : 'sheet_torn', 80 + spread(0.2), z, Math.PI / 2, 1.25);
      break;
    case 'truckstop': {
      put('canopy', -3, 0, 0, { scale: 1.1 });
      put('canopy', -8.5, 0, 0, { scale: 1.1 });
      put('trailer', 10, -13, spread(0.12));
      put('trailer', 15.5, -12, spread(0.1));
      if (roll() < 0.7) put('hauler', 10.4, 0.5, spread(0.12));
      put(pick(['tanker', 'tipper', 'bus']), 16.5, 6, Math.PI + spread(0.3));
      stack(20, 18, 0.1);
      put('container', 8, 21, Math.PI / 2 + 0.05);
      put('watertower', 23, -3, roll(), { scale: 0.72 });
      put(pick(CARS), -4, 15, 1.2 + spread(0.5));
      if (roll() < 0.6) put(pick(CARS), -1, -17, 0.4 + spread(0.5));
      shack(1, 20, 1.6);
      litter(['tire', 'drum', 'trashbag', 'trashbag', 'pallet', 'cone', 'gas'], 2, 9, 11, 9);
      break;
    }
    case 'roadblock': {
      // A chicane before the apron, then the post itself.
      for (const [z, side] of [[-20, 0], [-7, 1], [7, 0], [20, 1]]) wall(-17 + side * 6, z, -9 + side * 6, z, 2.15, 0.05);
      put('guardtower', 4, 17, 0.2);
      put('armored', 2, -3, 0.5 + spread(0.4));
      put('tent', 13, 6, spread(0.2));
      if (roll() < 0.6) put('tent', 13, -5, spread(0.2));
      stack(19, 16, 1.55);
      put('container', 20, -15, 0.2);
      put(roll() < 0.5 ? 'tank_light' : 'hauler', 6, -17, 2.2 + spread(0.4));
      put('generator', 8, 11, 1);
      put('cistern', 21, 4, 0.1);
      put('stove', -1, 8, 0);
      litter(['cone', 'cone', 'drum_red', 'drum', 'trashbag', 'tire'], -8, 4, 12, 9);
      break;
    }
    case 'camp':
      for (let n = 0; n < 9; n++) {
        const a = -2.2 + n * 0.56, r = 34 + spread(6);
        const [x, z] = [8 + Math.cos(a) * r, Math.sin(a) * r];
        if (n % 3 === 1) shack(x, z, -a);
        else put(n % 3 ? 'tent' : 'tent_big', x, z, -a + Math.PI / 2 + spread(0.2));
      }
      put('bus', 48, -28, 0.5);
      put('container', 52, 12, 1.4);
      put('container', 47, 25, 0.4);
      put('watertower', 58, 36, 1, { scale: 0.8 });
      put('guardtower', -30, 34, 1);
      put('guardtower', -30, -38, 2);
      for (const [x, z] of [[-14, -22], [-20, 18], [26, 46], [20, -44]]) put(pick(CARS), x, z, roll() * 6.28);
      for (const [x, z] of [[4, 3], [22, -12], [20, 15]]) put('stove', x, z);
      put('log', 6.6, 1.5, 0.8);
      put('log', 2, 6, 2.6);
      put('tarp', 14, -6, 1);
      put('generator', 30, 8, 2);
      put('compressor', 32, -3, 1);
      for (const z of [-2, 0.2]) put('cistern', 38, z, 0.1);
      litter(['pallet', 'trashbag', 'barrel', 'gas', 'sheet_torn', 'trashbag', 'drum'], 14, 4, 22, 20);
      break;
    case 'base':
      for (const x of [22, 36, 50]) for (const z of [-52, -38, 38, 52]) if (roll() > 0.12) put(roll() < 0.6 ? 'tent_big' : 'tent', x, z, spread(0.05));
      for (const [z, name] of [[-22, 'tank'], [-14, 'tank'], [14, 'tank_light'], [22, 'tank_light']] as const) if (roll() > 0.1) put(name, 8 + spread(1.5), z, -Math.PI / 2 + spread(0.15));
      put('armored', 36, -16, -1.5);
      put('armored', 36, -11, -1.6);
      put('hauler', 38, 12, 1.5);
      put('erector', 52, 19, 1.55);
      put('chinook', 66, -4, 2.6);
      put('radiotower', 72, 40, 0, { scale: 0.8 });
      for (const [x, z] of [[-40, -20], [-40, 20], [78, -62], [78, 62]]) put('guardtower', x, z, roll() * 6.28);
      wall(-44, -64, -44, -10);
      wall(-44, 10, -44, 64);
      wall(-44, 66, 80, 66);
      wall(-44, -66, 80, -66);
      stack(-10, 50, 0.05);
      stack(-2, 50, 0.05);
      stack(-12, -52, 1.55);
      put('generator', 28, -30, 0.4);
      for (const z of [28, 30]) put('cistern', 20, z);
      litter(['drum', 'drum_red', 'pallet', 'cone', 'gas'], 4, 38, 14, 8);
      break;
    case 'silo':
      for (const [x, z, open] of [[6, -34, 1], [30, 30, 0]]) {
        put('silohead', x, z, 0);
        put('silodoor', x, z - (open ? 13.5 : 1.5), 0, { y: 0.35 });
        put('siloexhaust', x + 21, z + 4, 0.4);
      }
      put('erector', -18, 14, 0.5);
      put('tanker', 34, -6, 1.2);
      put('armored', -14, -20, 2.4);
      put('tent_big', 58, -40, 0.1);
      put('tent', 60, -26, 0.1);
      stack(60, 8, 1.55);
      put('radiotower', 66, 48, 0, { scale: 0.7 });
      put('guardtower', -44, 24, 1);
      put('guardtower', 64, -62, 1);
      wall(-52, -58, -52, -14);
      wall(-52, 14, -52, 58);
      wall(-52, 62, 76, 62);
      wall(-52, -62, 76, -62);
      put('generator', 40, 8);
      litter(['cone', 'cone', 'drum', 'drum_red'], 8, 0, 12, 10);
      break;
    case 'radar':
      for (const [x, z, s] of [[24, -36, 1], [24, 36, 1], [60, 0, 1.25]]) {
        const yaw = -1 + spread(0.7);
        put('dish', x, z, yaw, { scale: s, drawn: false });
        out.rotors.push({ name: 'dish', at: new THREE.Vector3(x, 0, z), yaw, way: 'track', scale: s });
      }
      put('radiotower', 44, -4, 0.4);
      stack(20, 2, 1.55);
      put('container', 14, 8, 0.1);
      put('generator', 14, -3);
      put('compressor', 16, -8, 2);
      put(pick(CARS), 2, -10, 1.8);
      put('hauler', 0, 20, 2.9);
      wall(-30, -50, -30, -12, 2.15, 0.3);
      wall(-30, 12, -30, 50, 2.15, 0.3);
      litter(['drum', 'pallet', 'cone', 'sheet_torn'], 10, 12, 9, 8);
      break;
    case 'airfield':
      put('controltower', -52, 82, 0);
      put('radiotower', -66, 60, 0, { scale: 0.8 });
      for (const z of [-124, -36, 52]) hangar(66, z, Math.PI / 2, 4);
      put('warbird', 64, -124, -1.4);
      put('bushplane', 60, -36, -1.7);
      put('bizjet', 40, 96, -2.2);
      put('freighter', 52, 172, -1.9);
      put('airliner', -50, -150, 1.2);
      put('helicopter', 42, -78, 0.6);
      put('chinook', 44, 8, 2.6);
      put('tanker', 36, 56, 0.2);
      put('hauler', 38, -100, 2);
      put('wreck_tail', -44, 230, 0.7, { roll: 0.14 });
      put('wreck_wing', -36, 214, 2.1);
      for (const z of [70, 77]) stack(-46, z, 0.02);
      litter(['cone', 'drum', 'pallet', 'drum_red', 'tire'], 46, 40, 16, 10);
      litter(['cone', 'cone', 'sheet_torn'], 38, -60, 9, 12);
      break;
    case 'boneyard':
      put('airliner', 22, -44, 1.3, { y: -0.6 });
      put('freighter', 40, 40, 2, { y: -0.4, roll: 0.05 });
      put('warbird', -14, 40, 0.4);
      put('bushplane', -20, -18, 2.6, { roll: 0.16 });
      put('bizjet', 66, -10, -1);
      put('wreck_nose', 0, 4, 0.8, { y: -1.8, tilt: 0.05 });
      put('wreck_tail', 72, -52, 2.7, { roll: 0.3 });
      put('wreck_middle', 6, 66, 1.9, { y: -1.6, roll: 0.2 });
      put('wreck_wing', -24, -56, 0.5);
      put('helicopter', -30, 12, 1);
      put('container', 74, 24, 0.4);
      put('hauler', 54, 6, 0.9);
      litter(['tire', 'drum', 'sheet', 'sheet_torn', 'tire_big', 'pallet'], 16, 6, 18, 24);
      break;
    case 'crash': {
      // It came in from the -Z side, lost a wing, then broke.
      put('wreck_wing', -22, -58, 2.3, { y: -0.4, roll: 0.1 });
      put('wreck_tail', 8, -30, 0.5, { y: -1, roll: 0.2 });
      put('wreck_middle', 4, 8, -0.35, { y: -1.9, roll: -0.12, tilt: 0.04 });
      put('wreck_nose', 18, 42, 0.7, { y: -2.1, tilt: 0.09, roll: 0.24 });
      put('slab', 24, 53, 1, { scale: 2 });
      put('rubble', 26, 47, 0, { scale: 1.6 });
      put('tent', -30, 30, 0.6);
      put('stove', -24, 25);
      litter(['sheet_torn', 'sheet', 'trashbag', 'sheet_torn', 'tire'], 2, -46, 14, 16);
      litter(['sheet_torn', 'trashbag', 'pallet', 'barrel'], 14, 22, 16, 18);
      break;
    }
    case 'railyard': {
      const leap = variant === 'leap', gap = (z: number, half: number) => leap && Math.abs(z - 34) < half + 9; // what one jumps over
      for (const x of [6, 14, 22, 30]) {
        out.rails.push({ x, length: 170 });
        let z = -78 + roll() * 14;
        if (x === 14) { put('loco', x, z + 11.5, 0, { y: 0.1 }); z += 24; }
        while (z < 62) {
          const name = pick(WAGONS), long = kitExtras(name).box[5] - kitExtras(name).box[2] + 1;
          if (roll() < 0.68 && Math.abs(z + long / 2) > 9 && !gap(z + long / 2, long / 2)) put(name, x, z + long / 2, 0, { y: 0.1 });
          z += long + (roll() < 0.25 ? 14 : 0);
        }
      }
      for (const x of [46, 53, 60]) for (const z of [-48, -40, -32, 26, 34, 42]) if (roll() < 0.8 && !gap(z, 3)) stack(x, z, Math.PI / 2 + spread(0.03));
      put('controltower', 44, 4, 0, { scale: 0.7 });
      put('hauler', -14, leap ? 14 : 26, 1);
      put('tipper', -18, -30, 2.4);
      put('trailer', -8, 52, 0.2);
      litter(['pallet', 'pallet', 'drum', 'cone', 'sheet_torn'], -6, 0, 16, 14);
      break;
    }
    case 'pump':
      for (const x of [-6, 28, 62]) for (const z of [-44, 0, 44]) {
        if (roll() < 0.16 || (x < 0 && !z)) continue;
        const yaw = spread(0.3), matrix = put('pumpjack', x, z, yaw), { beam, crank, pitman } = kitExtras('pumpjack') as { beam?: number[]; crank?: number[]; pitman?: number[] };
        for (const [joint, spot] of [['beam', beam], ['crank', crank], ['pitman', pitman]] as const) {
          if (spot) out.rotors.push({ name: `pumpjack_${joint}`, at: new THREE.Vector3(...spot).applyMatrix4(matrix), yaw, way: joint });
        }
      }
      put('silo', 46, 22, 0, { scale: 1.2 });
      put('silo', 46, -22, 2, { scale: 1.2 });
      put('cistern', 42, 17);
      put('tanker', 12, 20, 0.6);
      put('container', 44, 58, 1.2);
      put('generator', 20, -20);
      litter(['drum', 'drum', 'drum_red', 'barrel', 'pallet'], 38, -20, 12, 7);
      break;
    case 'wind': {
      for (const [x, z] of variant === 'zigzag' ? [[-52, -9], [-22, 10], [10, -10], [42, 10], [74, -9]] : [[-4, -52], [40, -46], [66, 0], [36, 48], [-10, 50]]) {
        const yaw = -0.4 + spread(0.12), matrix = put('turbine', x, z, yaw, { solid: false }), { rotor } = kitExtras('turbine') as { rotor?: number[] };
        out.solids.push({ geometry: cube, matrix: new THREE.Matrix4().makeTranslation(x, 20, z).scale(size.set(3.4, 40, 3.4)) });
        if (rotor) out.rotors.push({ name: 'turbine_rotor', at: new THREE.Vector3(...rotor).applyMatrix4(matrix), yaw, way: 'wind' });
      }
      const aside = variant === 'zigzag' ? 26 : 0; // out of the way one weaves through
      stack(26, 2 + aside, 1.5);
      put('generator', 21, 5 + aside);
      put('hauler', 10, -10 + aside * 1.5, 1);
      litter(['cone', 'drum', 'pallet'], 16, 6 + aside, 8, 7);
      break;
    }
    case 'ships':
      put('hulk', 34, -30, 0.5, { y: -0.5, roll: 0.12 });
      put('hulk', 22, 42, 2.4, { y: -1.4, roll: -0.16, scale: 0.8 });
      if (roll() < 0.7) put('hulk', 74, 14, 1.4, { y: -2.2, roll: 0.2, scale: 0.65 });
      stack(2, -6, 0.7);
      put('container', -14, -44, 1.9, { y: -0.7, roll: 0.16 });
      put('container', 50, 64, 0.3, { y: -0.4, tilt: 0.1 });
      put('log', -10, 20, 1);
      put('log', 8, 14, 2);
      litter(['barrel', 'barrel', 'pallet', 'trashbag', 'tire'], 6, 10, 16, 18);
      break;
    case 'fossil':
      put('ribs', 26, 0, 0.35, { y: -1.2 });
      put('ribs', 20, 52, 2, { y: -2.4, scale: 0.62, roll: 0.3 });
      if (roll() < 0.7) put('ribs', 56, -48, 1.2, { y: -3.2, scale: 0.8 });
      for (let n = 0; n < 9; n++) put(roll() < 0.6 ? 'stones' : 'slab', 30 + spread(46), spread(66), roll() * 6.28, { scale: 1 + 1.6 * roll(), y: -0.3 });
      put('tent', -14, -34, 0.4);
      put('tent', -22, -24, 0.8);
      put('pickup90', -10, -20, 2.2);
      put('generator', -16, -40);
      litter(['cone', 'cone', 'barrel', 'pallet'], 2, -14, 9, 9);
      break;
    case 'pipes':
      for (const [x, z] of [[24, -44], [24, 44], [46, -30], [46, 30], [66, 0]]) {
        const yaw = Math.PI / 2 + spread(0.08), gap = 2.5;
        for (let level = 0; level < 3; level++) for (let n = 0; n < 5 - level; n++) {
          if (level && roll() < 0.12) continue;
          for (const along of [-1.8, 1.8]) put('sewer', x + Math.cos(yaw) * along - Math.sin(yaw) * 0, z + (n - (4 - level) / 2) * gap, 0, { scale: 1.78, y: level * 2.16 });
        }
      }
      for (let n = 0; n < 6; n++) put('sewer', 4 + spread(16), spread(46), roll() * 6.28, { scale: 1.78 });
      put('tipper', 10, 18, 2);
      put('hauler', 6, -18, 0.8);
      put('container', -10, -48, 1.5);
      put('container', -10, 46, 1.6);
      put('rubble', 34, 6, 0, { scale: 2 });
      put('rubble', 30, -8, 2, { scale: 1.6 });
      litter(['cone', 'cone', 'pallet', 'drum'], 8, 0, 14, 12);
      break;
    case 'oasis':
      for (let n = 0; n < 12; n++) {
        const a = roll() * 6.28, r = 39 + roll() * 12;
        put(pick(['stones', 'slab', 'stones']), Math.cos(a) * r, Math.sin(a) * r, a, { y: -0.35, scale: 0.8 + roll() });
      }
      put('log', 34, 12, 1);
      put('tent', 48, 6, 0.3);
      put('tent', 46, -10, -0.4);
      put('stove', 42, 0);
      litter(['barrel', 'gas', 'pallet'], 44, 2, 6, 6);
      break;
    case 'plant':
      put('plant', 10, 0, 0);
      put('tipper', -46, -30, 0.3);
      put('tipper', -48, 24, 2.8);
      put('container', -44, 48, 0.8);
      litter(['drum', 'pallet', 'sheet_torn', 'cone', 'tire_big'], -44, 0, 14, 14);
      break;
    // Always one of their variants, see above.
    case 'viewpoint': case 'stunts': case 'bivouac': case 'scene': case 'jump': break;
    default: kind satisfies never;
  }
  return out;
}

const PLACES = new Set<Kind>(['depot', 'scrapyard', 'truckstop', 'roadblock', 'camp', 'base', 'silo', 'radar', 'airfield', 'boneyard', 'crash', 'railyard', 'pump', 'wind', 'ships', 'fossil', 'pipes', 'oasis', 'plant',
  'viewpoint', 'stunts', 'bivouac', 'scene', 'jump']);
export const isPlace = (kind: Kind): kind is Place => PLACES.has(kind);
