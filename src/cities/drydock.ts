import { giantAgave, sail, tunnel } from '../architecture/afar';
import { greenhouse, market, townhouse, type Ground, type Plan } from '../architecture/buildings';
import { board, folk, table } from '../architecture/folk';
import { arch, Builder, rectangle, type P3 } from '../architecture/mesh';
import * as parts from '../architecture/parts';
import { parasol, stack } from '../architecture/rock';
import { anchor, breach, buoy, container, crane, halfBeam, hull, lighthouse, mast, type Hull } from '../architecture/ship';
import { band, conduit, drift, greatRoot, TOWN, Way } from '../architecture/street';
import { fbm, smoothstep } from '../noise';
import type { City, Piece } from './city';

const P = parts.PAINT, PALE = [0xe4d1ab, 0xeadec4, 0xd9c49e, 0xe2c9a4, 0xdcb898];
/** m: the planks everybody lives on, over a sea that left. The town looks north, where the road comes from. */
const DECK = 12, X0 = -152, X1 = 36, Z0 = 0, Z1 = 46, LANE = [15, 29];
/** On the bed of the sea, under the town, then up behind it and into its street. */
const ROAD = new Way([[0, -640], [0, -420], [0, -200], [0, 0], [0, 58], [-9, 88], [-34, 106], [-76, 108], [-124, 100], [-162, 80], [-179, 52], [-174, 28], [-156, 22], [-138, 22], [-80, 22], [-14, 22]], 2);
const RISES = ROAD.locate(-30, 104, 12)!.s, TOP = ROAD.locate(-174, 28, 12)!.s;
const roadLevel = (s: number) => 0.32 + (DECK - 0.3) * smoothstep(RISES, TOP, s);
const GREAT: Hull = { long: 84, beam: 22, tall: 15 }, SMALL: Hull = { long: 58, beam: 14, tall: 9.5, paint: P.chalk }, LOST: Hull = { long: 46, beam: 12, tall: 9, paint: P.blue };
const GREAT_AT: P3 = [84, 7.5, 13], SMALL_AT: P3 = [-196, 10, 8], LOST_AT: P3 = [-58, -2.4, -92], LOST_TURN = 0.62;

function land(x: number, z: number): number {
  const far = Math.hypot(x, z), rough = fbm(x * 0.012, z * 0.012, 3, 21);
  let y = 0.55 * rough + 22 * smoothstep(520, 1500, far) * rough;
  const near = Math.abs(x) < 210 && z < 125 && z > -660 ? ROAD.locate(x, z, 16) : null;
  if (near && near.s < RISES + 50) y += (0.02 - y) * (1 - smoothstep(7, 16, Math.abs(near.off)));
  return y;
}

/** 0 on the seams of the salt, which dried in great tiles, 1 in the middle of one. */
function tile(x: number, z: number): number {
  const size = 13, i = Math.floor(x / size), j = Math.floor(z / size);
  let first = 9, second = 9;
  for (let a = i - 1; a <= i + 1; a++) for (let c = j - 1; c <= j + 1; c++) { const h = Math.sin(a * 127.1 + c * 311.7) * 43758.5453, g = Math.sin(a * 269.5 + c * 183.3) * 43758.5453, d = Math.hypot((a + h - Math.floor(h)) * size - x, (c + g - Math.floor(g)) * size - z) / size; if (d < first) { second = first; first = d; } else if (d < second) second = d; }
  return smoothstep(0.02, 0.2, second - first);
}
export function drydock(seed: number): City {
  const steps: number[] = [];
  function pieces(): Piece[] {
    const out: Piece[] = [], make = (n: number, look: Omit<Piece, 'builder'> = {}, far = false) => { const builder = new Builder(far, 0.16).reseed(seed * 37 + n); out.push({ builder, ...look }); return builder; };
    const base = make(1, { shade: true }), end = make(2, {}), alive = make(3, { when: 'alive', shade: true }), ruin = make(4, { when: 'ruin', shade: true }), half = (x: number) => (x > -72 ? base : end);
    const N = Math.PI, S = 0; // looking to the north (where one comes from), to the south

    // --- The platform and its feet
    for (const [b, x0, x1] of [[base, -72, X1], [end, X0, -72]] as const) {
      const w = x1 - x0, mid = (x0 + x1) / 2;
      b.at([mid, DECK - 1, (Z0 + Z1) / 2], 0, () => b.box(w, 1, Z1 - Z0, { color: P.stone, kind: 'stone', bevel: 0.05 }));
      b.at([mid, DECK - 0.02, (LANE[0] + LANE[1]) / 2], 0, () => b.box(w, 0.04, LANE[1] - LANE[0] - 5, { color: P.plank, kind: 'wood', bevel: 0 }));
      for (let x = x0 + 0.4; x < x1; x += 0.8) b.at([x, DECK + 0.02, (LANE[0] + LANE[1]) / 2], 0, () => b.box(0.05, 0.012, 9, { color: P.iron, kind: 'plain', bevel: 0, ghost: true, fine: true }));
      for (const [z0, z1] of [[Z0, LANE[0] + 2.5], [LANE[1] - 2.5, Z1]]) b.at([mid, DECK - 0.1, (z0 + z1) / 2], 0, () => b.box(w, 0.27, z1 - z0, { color: TOWN.walk, kind: 'stone', bevel: 0.03 }));
      // Beams along it, the first one pale and thick: the line one sees from afar.
      for (const [z, h, tint] of [[Z0 + 0.4, 2.3, P.cream], [Z0 + 15, 1.2, P.wood], [Z0 + 30, 1.2, P.wood], [Z1 - 0.4, 2, P.cream]] as const) b.at([mid, DECK - 0.4 - h, z], 0, () => b.box(w, h, 1.3, { color: tint, kind: tint === P.wood ? 'wood' : 'plaster', bevel: 0.08 }));
    }
    for (let x = X0 + 4; x < X1; x += 12.6) for (const z of [1.2, 15, 30, 44.6]) {
      if (Math.abs(x) < 7.5) continue;
      const b = half(x), wood = z > 2 && z < 40;
      b.at([x, -1, z], 0, () => { b.box(wood ? 1 : 1.7, DECK - 0.6, wood ? 1 : 1.7, { color: wood ? P.wood : b.pick([P.cream, P.sand, P.clay]), kind: wood ? 'wood' : 'plaster', bevel: 0.08, wear: 0.2 }); b.box(2.6, 1.7, 2.6, { color: P.stone, kind: 'stone', wear: 0.3 }); });
      if (z < 40) b.tube([[x, 3, z + 0.6], [x, DECK - 2, z + (z < 2 ? 12.8 : 13.6)]], 0.16, 5, { color: P.wood, kind: 'wood', ghost: true });
      for (const s of [-1, 1]) if (z < 2 || z > 40) b.tube([[x + s * 0.7, DECK - 6, z], [x + s * 4.6, DECK - 2.4, z]], 0.24, 5, { color: P.wood, kind: 'wood', ghost: true });
    }
    // Where the road goes under: a gate, with its lamps.
    for (const z of [Z0 - 0.35, Z1 + 0.05]) base.at([0, 0, z], 0, () => { base.at([0, 0, 0], 0, () => base.slab([[-9.5, -1], [9.5, -1], [9.5, DECK - 0.2], [-9.5, DECK - 0.2]], 0.5, { color: P.cream, bevel: 0.12 }, [arch(14.6, DECK - 2.2, 0, -0.9, 5, 20)])); });
    base.at([0, DECK - 1.35, Z0 - 0.42], N, () => parts.emblem(base, 'drop', 2.2, 1.5, P.red));
    for (const z of [6, 22, 38]) for (const x of [-5, 5]) parts.pendant(base, [x, DECK - 1.2, z], 0.8, 1.5, 13);
    // The parapet to the north, the rail to the south.
    for (let x = X0; x < X1 - 6; x += 7) { const b = half(x); b.at([x + 3.5, DECK + 0.17, Z0 + 0.1], 0, () => b.slab(rectangle(7.02, 1.05, 0, 0, 0.52), 0.35, { color: P.cream, wear: 0.15 }, [rectangle(1.9, 0.42, 0.2, -1.6, 0.6), rectangle(1.9, 0.42, 0.2, 1.6, 0.6)])); }
    end.at([(X0 - 72) / 2, DECK + 0.17, Z1 - 0.3], 0, () => parts.railing(end, -72 - X0, 1, P.sea)); base.at([(X1 - 72) / 2, DECK + 0.17, Z1 - 0.3], 0, () => parts.railing(base, X1 + 72, 1, P.sea));

    // --- The houses: a row between the sea and the street, a taller one behind
    const seaward = make(5, { shade: true }, true), behind = make(6, { shade: true }), kinds: Ground[] = ['cafe', 'shop', 'arcade', 'home', 'garage', 'post', 'arcade', 'bakery', 'home', 'cafe', 'arcade', 'shop'];
    const doors: { on: Ground | 'gap' | 'boxes'; x: number; side: number }[] = [];
    for (let x = X1 - 6, n = 0; x > X0 + 12; n++) {
      const w = base.between(9, 12.6), again = Math.floor(base.random() * 1e6), floors = [2, 3, 1, 2, 3, 2, 2, 1, 3][n % 9], b = half(x), mid = x - w / 2;
      const kind = n === 3 ? 'gap' : n % 5 === 2 ? 'boxes' : kinds[n % kinds.length];
      doors.push({ on: kind, x: mid, side: -1 });
      if (kind === 'gap') { // one looks out over the salt from here
        b.at([mid, DECK + 0.17, 6.4], 0, () => parasol(b, 10, 6, P.gold)); for (const s of [-1, 1]) b.at([mid + s * 3.6, DECK + 0.17, 2.6], N, () => parts.rootBath(b, 3)); x -= w + 2; base.reseed(again); continue;
      }
      if (kind === 'boxes') for (const [bx, by, bz, turn, tint] of [[-1.7, 0, 10.6, 0, P.turquoise], [2.6, 0, 5.6, N, P.rust], [-1.4, 0, 4.3, N, P.blue], [-0.8, 2.66, 9.8, 0.06, P.gold], [0.9, 2.66, 5, N - 0.05, P.red], [0, 5.32, 7.6, N + 0.12, P.chalk]] as const) b.at([mid + bx, DECK + 0.17 + by, bz], turn, () => container(b, tint, by > 0 || bz > 10 || bz < 5));
      else {
        const plan: Plan = { w: w - 0.04, d: 5.8, floors, high: 3, hue: PALE[n % 5], accent: [P.red, P.turquoise, P.red, P.blue][n % 4], open: 0.8, step: 0.7, seed: seed * 60 + n * 7 };
        b.at([mid, DECK + 0.17, 14], S, () => townhouse(b, plan, kind));
        seaward.at([mid, DECK + 0.17, 2.6], N, () => { townhouse(seaward, { ...plan, seed: plan.seed + 3, accent: P.red }, n % 3 ? 'home' : 'arcade'); if (n % 4 === 1) seaward.at([0, 3.96 + 3 * (floors - 1) + 0.4, -3], Math.PI / 2, () => sail(seaward, 9, 8, P.red)); });
      }
      x -= w + 0.05; base.reseed(again);
    }
    for (let x = X1 - 2, n = 0; x > X0 + 14; n++) {
      const w = behind.between(9, 13), again = Math.floor(behind.random() * 1e6), mid = x - w / 2, kind = kinds[(n * 5 + 2) % kinds.length], b = mid > -88 ? behind : end;
      doors.push({ on: n === 5 ? 'gap' : kind, x: mid, side: 1 });
      if (n === 5) { alive.at([mid, DECK + 0.17, 36], 0, () => market(alive, w - 1, 8)); x -= w; behind.reseed(again); continue; }
      b.at([mid, DECK + 0.17, 32], N, () => townhouse(b, { w: w - 0.04, d: 11.4, floors: 2 + ((n * 7 + seed) % 4), high: 3.05, hue: PALE[(n + 2) % 5], accent: [P.red, P.turquoise, P.red][n % 3], open: 0.8, step: 1.8, seed: again }, kind));
      x -= w + (n % 4 === 3 ? 2.4 : 0.05); behind.reseed(again);
    }
    const door = (kind: Ground, side: number, nth = 0) => doors.filter((one) => one.on === kind && one.side === side)[nth]?.x ?? -30;
    for (let x = X1 - 10, k = 0; x > X0 + 6; x -= 17, k++) half(x).at([x, DECK + 0.17, k % 2 ? 16.6 : 27.4], k % 2 ? S : N, () => parts.lantern(half(x), 4.6, 1.4));
    for (let x = X1 - 4; x > X0 + 30; x -= 26) half(x).tube([[x, DECK + 4.5, 31.7], [x - 26, DECK + 4.5, 31.7]], 0.16, 10, { color: P.blue, kind: 'metal', wear: 0.1 });
    // Steps from the bed of the sea, for Pete.
    { const run = 0.32, rise = DECK + 0.2, long = Math.round(rise / 0.2) * run, x = 14, z = Z0 - 1.6; steps.splice(0, 4, x - 1, 0.4, z, Math.PI / 2);
      base.at([x, 0, z], -Math.PI / 2, () => { parts.stairs(base, 2.2, rise, { color: P.plank, kind: 'wood', ghost: true }, 0.2, run); base.at([0, rise / 2 + 0.05, -long / 2], 0, () => base.stopPlate(2.2, Math.hypot(rise, long) + 0.3), Math.atan2(rise, long) - Math.PI / 2); base.at([0, rise - 0.3, -long - 1.2], 0, () => base.box(2.4, 0.3, 2.5, { color: P.plank, kind: 'wood' })); base.at([0, rise, -long - 2.4], 0, () => parts.railing(base, 2.3, 1, P.rust)); base.at([-1.12, rise, -long - 1.2], Math.PI / 2, () => parts.railing(base, 2.4, 1, P.rust)); for (const side of [-1.05, 1.05]) { base.tube([[side, 1, 0], [side, rise + 1, -long]], 0.05, 6, { color: P.rust, kind: 'metal', ghost: true }); for (let k = 0; k <= 10; k++) base.tube([[side, (rise * k) / 10, (-long * k) / 10], [side, 1 + (rise * k) / 10, (-long * k) / 10]], 0.035, 5, { color: P.rust, kind: 'metal', ghost: true }); } }); }

    // --- The great ship: the end of the street, and its best address
    const great = make(10, {}), at = (b: Builder, [x, y, z]: P3, turn: number, draw: () => void, roll = 0) => b.at([x, y, z], turn, draw, 0, roll);
    at(great, GREAT_AT, 0, () => {
      hull(great, GREAT);
      const y = GREAT.tall - 0.75;
      // Terraces of plaster where the bridge was.
      for (const [x, w, floors, z, turn, kind] of [[-31, 15, 4, -9.4, N, 'home'], [-16, 13, 3, -9.2, N, 'arcade'], [-3.4, 11, 2, -8.8, N, 'home'], [-31, 15, 3, 9.2, S, 'home'], [-16, 13, 3, 9.2, S, 'home']] as const) great.at([x, y, z], turn, () => { const hi = 3.05; townhouse(great, { w, d: 9, floors, high: hi, hue: PALE[floors % 3], accent: P.red, open: 0.95, step: 1.3, seed: seed * 7 + x + z }, kind); });
      for (const [x, h] of [[-24, 21], [-10, 17]]) great.at([x, y + 6, 0], 0, () => { great.lathe([[2.1, 0], [1.9, h - 9]], 18, { color: P.red, kind: 'metal', wear: 0.2 }); great.at([0, h - 9, 0], 0, () => great.lathe([[1.95, 0], [1.9, 2.4], [1.6, 2.4], [1.6, 1]], 18, { color: P.iron, kind: 'metal' })); }, 0.07);
      great.at([-38.6, y + 12.6, -3], 0, () => sail(great, 11, 11, P.red)); great.at([-7, y + 7, -4], 0, () => sail(great, 8, 7, P.red));
      great.tube([[14, y, 0], [14, y + 19, 0]], 0.22, 7, { color: P.wood, kind: 'wood' }); for (const p of [[-2, y + 7, 0], [40, y + 4, 0], [14, y, 9], [14, y, -9]] as P3[]) great.tube([[14, y + 18, 0], p], 0.04, 4, { color: P.iron, kind: 'metal', ghost: true });
      great.at([22, y, -2.4], 0, () => greenhouse(great, 12, 6, 4)); great.at([31, y, 0], 0, () => parts.tank(great, 1.9, 3.6, 1.2)); great.at([9, y, -6], 0, () => parasol(great, 8, 5, P.turquoise)); for (let k = 0; k < 6; k++) great.at([8 + k * 4.6, y, 7.4], N, () => parts.bed(great, 3.4, 0.8, 0));
      great.at([1.4, y, 1.5], 0, () => container(great, P.gold, true));
      great.at([-33, 6.4, -halfBeam(GREAT, 0.107, 0.55) - 0.06], N, () => { great.at([0, -0.9, 0], 0, () => great.slab(rectangle(15, 10.4, 0.6, 0, 1.8), 0.2, { color: P.cream, wear: 0.15 })); great.at([0, -1.2, 0.21], 0, () => parts.mark(great, 'fan', 5.2, P.red)); });
      great.at([13, 5, -halfBeam(GREAT, 0.655, 0.67) - 0.22], N, () => breach(great, 15, 8), 0.12);
    });
    // It stands on its feet too, and on what grew through it.
    for (let x = 48; x < 112; x += 12.5) for (const z of [6, 20]) great.at([x, -1, z], 0, () => { great.box(2.2, GREAT_AT[1] + 2, 2.2, { color: great.pick([P.cream, P.clay, P.sand]), wear: 0.25, bevel: 0.1 }); great.box(3.4, 1.8, 3.4, { color: P.stone, kind: 'stone' }); });
    for (const [k, path] of ([[[97, 12, 4], [98, 13, 0], [99, 9, -4.4], [101, 4, -6], [103, 0.4, -9], [110, -0.6, -15]], [[95, 12, 4], [95.4, 12, -1], [95, 8, -5], [94, 3, -6.4], [92, 0.2, -10], [86, -0.6, -16]], [[92, 12, 5], [91, 11.4, -1], [90, 7, -4.6], [90.5, 3, -5], [89, 0.2, -6.8], [80, -0.6, -9]], [[100, 12, 4], [102.4, 11, 0], [105, 7, -2.6], [107, 3, -4], [112, 0.3, -5.6], [120, -0.6, -6]], [[97, 11, 4], [97.4, 11, -2], [97, 6, -6], [98, 2, -7], [97.4, 0, -12], [99, -0.7, -22]]] as P3[][]).entries()) greatRoot(great, path, 1.15 - 0.08 * k, 0.32, 4);
    for (let k = 0; k < 7; k++) parts.vines(alive, [44 + k * 5.2, GREAT_AT[1] + GREAT.tall - 0.1, GREAT_AT[2] - GREAT.beam / 2 - 0.05], alive.between(1.6, 4), alive.between(4, 11), 0.6);
    conduit(great, [[41.6, 0.5, 0.6], [41.6, 14, 0.6], [41.6, 18, 0.6], [41.6, 18, 5]], 0.6, P.sea);
    base.at([39.5, DECK + 0.1, 22], 0, () => base.box(8.4, 0.3, 5, { color: P.brick, kind: 'metal' })); // from the street into its flank
    base.at([GREAT_AT[0] - GREAT.long / 2 - 0.32, DECK + 0.4, 20.4], -Math.PI / 2, () => { base.slab(arch(3.4, 3.8, 0, 0, 1.5, 14), 0.25, { color: P.cream, bevel: 0.06 }, [arch(2.4, 3.2, 0, 0.02, 1.1, 14)]); base.slab(arch(2.4, 3.2, 0, 0.02, 1.1, 14), 0.1, { color: P.red, kind: 'wood', ghost: true }); base.at([0, 4.5, 0.05], 0, () => parts.emblem(base, 'leaf', 2.4, 1.5, P.rust)); });
    for (const [z, w] of [[9.6, 19], [35, 21]]) base.at([X1 - 0.3, DECK + 0.17, z], Math.PI / 2, () => parts.railing(base, w, 1, P.sea));

    // --- The other ones, the cranes, the light
    const others = make(11, {}), high = make(12, {});
    at(others, SMALL_AT, N, () => { hull(others, SMALL); const y = SMALL.tall - 0.75; for (const [x, w, f] of [[-19, 10, 3], [-9, 9, 2]]) for (const s of [-1, 1]) others.at([x, y, s * 5.6], s < 0 ? N : S, () => townhouse(others, { w, d: 5.4, floors: f, high: 2.9, hue: PALE[1], accent: P.red, open: 0.9, step: 0.8, seed: seed + x }, 'home')); others.at([-14, y + 8, 0], 0, () => others.lathe([[1.4, 0], [1.3, 5], [1.05, 5], [1.05, 4]], 14, { color: P.red, kind: 'metal' })); others.tube([[12, y, 0], [12, y + 12, 0]], 0.16, 6, { color: P.wood, kind: 'wood' }); });
    for (let x = -222; x < -170; x += 9) for (const z of [4, 12]) { others.tube([[x, -1, z], [x, SMALL_AT[1] + 1.5, z]], 0.4, 7, { color: P.wood, kind: 'wood' }); others.tube([[x, 1, z], [x + 9, SMALL_AT[1] - 1, z]], 0.12, 4, { color: P.rust, kind: 'metal', ghost: true }); }
    at(others, LOST_AT, LOST_TURN, () => { hull(others, LOST); const y = LOST.tall - 0.75; others.at([-13, y, 0], N, () => townhouse(others, { w: 9, d: 7, floors: 2, high: 2.9, hue: PALE[0], accent: P.turquoise, open: 0.9, step: 1, seed: seed + 9 }, 'home')); others.tube([[6, y, 0], [6, y + 11, 0]], 0.15, 6, { color: P.wood, kind: 'wood' }); }, 0.16);
    for (const [x, z, tall, reach, turn] of [[-28, 41, 34, 24, 2.7], [-100, 5.6, 30, 22, 0.5], [-141, 40, 26, 20, 2.2]]) high.at([x, DECK + (z > 30 ? 0.17 : 0.17), z], turn, () => crane(high, tall, reach, tall > 32 ? undefined : () => container(high, tall > 28 ? P.red : P.gold)));
    high.at([-72, 0, 74], 0, () => { stack(high, 13, 7, { beds: 4, lean: 0.35 }); high.at([0, 5, 0], 0, () => lighthouse(high, 46)); });
    for (const { at: [x, y, z], tall } of MILLS) high.at([x, y - tall, z], N, () => mast(high, tall));
    for (const x of [-60, -118]) high.at([x, DECK + 14.2, 37.6], 0, () => parts.tank(high, 2.2, 4, 2.6));
    void tunnel;

    // --- The bed of the sea: what it left there
    const bed = make(20, { far: false });
    for (let k = 0; k < 46; k++) { const x = bed.between(-230, 190), z = bed.between(-330, -16); if (Math.abs(x) < 10) continue; const r = bed.between(0.35, 0.75), h = bed.between(0.5, 3.4); bed.at([x, land(x, z) - 0.4, z], 0, () => bed.lathe([[r * 1.15, 0], [r, h * 0.5], [r * 0.92, h], [0, h * 0.93]], 9, { color: P.wood, kind: 'wood', wear: 0.4 }), bed.between(-0.09, 0.09), bed.between(-0.09, 0.09)); }
    for (const [x, z, r, tint, lean] of [[16, -46, 1.7, P.red, 0.35], [-17, -70, 1.4, P.gold, -0.5], [28, -118, 2.2, P.turquoise, 0.25], [-24, -178, 1.8, P.red, -0.3], [52, -34, 1.5, P.gold, 0.4]]) bed.at([x, land(x, z) - r * 0.3, z], x, () => buoy(bed, r, tint), lean, lean * 0.6);
    for (const [x, z, h] of [[22, -76, 6], [-34, -34, 4.4]]) bed.at([x, h * 0.42, z], x, () => anchor(bed, h), 1.15, 0.5);
    for (const [x, z, t, tint, up] of [[30, -14, 0.3, P.rust, 0], [37, -12, -0.5, P.blue, 0], [33, -13, 0, P.gold, 2.6], [-16, -13, 1.2, P.red, 0], [46, -64, 0.8, P.turquoise, -0.7]]) bed.at([x, up, z], t, () => container(bed, tint), up < 0 ? 0.2 : 0);
    for (const [x, z, size] of [[62, -58, 9], [-88, -36, 7], [-36, -140, 11]]) bed.at([x, land(x, z) - 0.4, z], x, () => giantAgave(bed, size));
    bed.at([LOST_AT[0], 0.1, LOST_AT[2]], LOST_TURN, () => { for (const [x, z, w, d, h] of [[-8, 6, 34, 10, 1.9], [6, -6.5, 38, 11, 1.7], [22, 1, 14, 12, 1.2]]) bed.at([x, -0.1, z], 0, () => bed.sheet((u, v) => { const r = (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2); return [(0.5 - u) * w, h * r - 0.3, (v - 0.5) * d]; }, 12, 8, 0.05, { color: 0xe6d3bd, kind: 'plain' })); });
    // The market in the shade under the town, beside the road.
    const shade = make(21, { when: 'alive', shade: true });
    shade.at([21.4, 0.45, 22.4], Math.PI / 2, () => { for (let k = 0; k < 6; k++) shade.at([(k % 3 - 1) * 5.4, 0, k < 3 ? -5.4 : -0.6], 0, () => { shade.box(3, 0.8, 1.1, { color: shade.pick([P.sea, P.red, P.gold]), kind: 'wood' }); for (let n = 0; n < 4; n++) shade.at([-1.1 + n * 0.74, 0.82, 0], 0, () => parts.crate(shade, 0.6, shade.pick([P.gold, P.red, P.lime, 0x7d3a63]))); shade.at([0, 3, -0.6], 0, () => parts.awning(shade, 3.4, 2, 0.5, k % 2 ? P.red : P.turquoise)); }); });
    shade.at([22, 0.12, 22], 0, () => shade.box(17, 0.32, 18, { color: P.plank, kind: 'wood' })); for (const [x, z] of [[15, 16], [22, 22], [15, 28], [28, 28], [28, 16]]) parts.pendant(shade, [x, DECK - 1.2, z], 3.4, 1.5, 10);
    for (const [x, z, turn, who, gives] of [[16.6, 19, 1.2, 'leek', undefined], [17.6, 25, 1.9, 'potato', 'parcel'], [24.4, 20, -1.4, 'baker', 'loaf'], [24.8, 26, -1.6, 'onion', undefined], [12.6, 23, 0.4, 'carrot', 'parcel']] as const) shade.at([x, 0.45, z], turn, () => folk(shade, who, { gives }));

    // --- The road
    const road = make(30, {}), level = (x: number, z: number) => { const near = ROAD.locate(x, z, 7); return near ? roadLevel(near.s) : land(x, z); };
    band(road, ROAD, level, [2, TOP], [-5.4, 0], [5.4, 0], { color: 0x7a7069, kind: 'stone', wear: 0.14 }, 5);
    for (const side of [-0.16, 0.16]) band(road, ROAD, level, [2, TOP], [side - 0.07, 0.03], [side + 0.07, 0.03], { color: P.gold, kind: 'plain', ghost: true }, 5);
    road.at([-163, DECK - 1, 22], 0, () => road.box(22, 1.02, 15, { color: P.stone, kind: 'stone' })); for (const x of [-171, -158]) for (const z of [17, 27]) road.at([x, -1, z], 0, () => road.box(1.4, DECK, 1.4, { color: P.cream }));
    for (let s = 300; s < TOP - 4; s += 7) for (const side of [-1, 1]) {
      const { z: rz } = ROAD.at(s); if (rz > -9 && rz < 53 && s < RISES) continue;
      const [x, z] = ROAD.beside(s, side * 5.7), y = roadLevel(s), low = s < RISES - 6, drop = Math.min(10, Math.max(0.8, y - land(x, z) + 1));
      if (low && rz < 0 && side * (Math.floor(s / 7) % 9) === 3) continue;
      road.at([x, y, z], ROAD.heading(s) + Math.PI / 2, () => { if (low) { road.at([0, 0.3, -0.12], 0, () => road.slab(rectangle(7, 0.34, 0.05, 0, 0.3), 0.24, { color: P.cream, wear: 0.25 })); for (const px of [-2.6, 2.6]) road.at([px, -0.6, 0], 0, () => road.box(0.4, 1.2, 0.36, { color: P.sand, wear: 0.3 })); } else road.at([0, 0, -0.2], 0, () => road.slab(rectangle(7.8, 1.05 + drop, 0, 0, (1.05 - drop) / 2), 0.4, { color: P.cream, wear: 0.18 }, [rectangle(1.9, 0.44, 0.2, -1.6, 0.6), rectangle(1.9, 0.44, 0.2, 1.6, 0.6), ...(drop > 5 ? [arch(4.4, drop - 2.6, 0, -drop + 0.02, 2, 12)] : [])])); });
    }

    // --- Those who live here
    const say = (x: number, z: number, turn: number, draw: () => void) => alive.at([x, DECK + 0.17, z], turn, draw), up = 0.3;
    for (const [x, z, turn, who, gives] of [[door('cafe', -1) + 2, 16.4, up, 'baker', 'loaf'], [door('shop', -1), 16.2, -up, 'leek', undefined], [door('garage', 1), 28, N, 'mechanic', 'wrench'], [door('post', -1), 16.4, 0.6, 'carrot', 'parcel'], [door('bakery', 1), 28.2, N + 0.4, 'baker', 'loaf'], [-26, 27.8, 2.4, 'potato', undefined], [-22.6, 27.4, 4.2, 'onion', 'parcel'], [8, 17, 1.4, 'leek', undefined], [door('arcade', 1), 28, N, 'carrot', undefined], [2, 27.6, 2.8, 'onion', undefined]] as const) say(x, z, turn, () => folk(alive, who, { gives }));
    say(door('cafe', -1) - 1.4, 16.6, S, () => table(alive, P.red)); say(door('cafe', 1), 28.4, N, () => table(alive, P.turquoise)); say(door('bakery', 1) + 3, 27.8, Math.PI / 2, () => board(alive, 'bread')); say(door('garage', 1) - 3, 28.6, N, () => parts.pump(alive));
    for (const [k, one] of doors.entries()) if (one.on !== 'gap') half(one.x).at([one.x + 3.7, DECK + 0.17, one.side > 0 ? 31.2 : 14.7], one.side > 0 ? N : S, () => { const b = half(one.x); if (k % 3 === 0) parts.barrel(b, P.turquoise); else parts.pot(b, [0, 0, 0], 0.5 + 0.1 * (k % 3), k % 2 ? 'agave' : 'cactus'); });
    for (let x = X1 - 12, k = 0; x > X0 + 20; x -= 13, k++) parts.garland(alive, [x, DECK + 6, 14], [x - (k % 2 ? 4 : -4), DECK + 6.8, 32], 1.3, 0.4);
    for (let k = 0; k < 16; k++) parts.vines(alive, [alive.between(X0 + 6, -12), DECK + 0.1, Z0 - 0.4], alive.between(1.4, 4), alive.between(2, 6.5), 0.6);
    for (const [x, tint] of [[-46, P.red], [-52, P.gold], [-58, P.turquoise]] as const) parts.cloth(alive, [[x, DECK + 7.4, 14], [x - 5, DECK + 7.4, 14], [x - 5, DECK + 8.2, 32], [x, DECK + 8.2, 32]], 1.3, tint);
    for (let k = 0; k < 20; k++) { const x = X1 - 8 - k * 8.6, north = k % 2; ruin.at([x, DECK + 0.17, north ? 14.1 : 31.9], north ? S : N, () => drift(ruin, ruin.between(4, 8), ruin.between(1.8, 3.4), ruin.between(0.4, 1.1), true)); if (k % 3 === 0) ruin.at([x, DECK, 22], k, () => drift(ruin, ruin.between(5, 9), ruin.between(4, 7), 0.28)); }
    for (const [x, z, w, d, h] of [[20, 20, 16, 14, 2.2], [-18, 14, 14, 18, 2.6], [-46, 6, 20, 14, 3], [60, -4, 26, 12, 2.4]]) ruin.at([x, 0.1, z], x, () => drift(ruin, w, d, h));
    const rocks = make(40, { far: true });
    for (const [x, z, r, h] of [[-520, 700, 110, 80], [180, 900, 150, 110], [620, 520, 120, 95], [-900, 260, 140, 120], [900, -100, 130, 90], [420, 1200, 170, 140], [-260, 1250, 140, 90]]) rocks.at([x, land(x, z) - 6, z], x, () => stack(rocks, r, h, { beds: 9, lean: 0.24, sides: 17 }));
    return out;
  }

  const onto = (x: number, z: number) => (x > X0 && x < X1 && z > Z0 && z < Z1 ? DECK + (z > LANE[0] + 2.5 && z < LANE[1] - 2.5 ? 0.02 : 0.17) : undefined), come = 408, park = ROAD.locate(-120, 22, 10)!.s;
  return {
    land: { height: land, tint: (x, z) => { const far = Math.hypot(x, z), white = Math.min(far < 420 ? 0.25 + 0.75 * tile(x, z) : 0.85, 1 - 0.8 * smoothstep(0.56, 0.7, fbm(x * 0.018, z * 0.018, 3, 4))), salt = 1 - smoothstep(500, 1100, far); return [0.42 + 0.32 * white, 0.24 + 0.41 * white, 0.14 + 0.39 * white, 0.85 * salt]; }, biome: 3, sight: 1900, cell: 2.5, surface: (x, z) => { const salt = 1 - smoothstep(500, 1100, Math.hypot(x, z)); return { salt: 0.85 * salt, gravel: 0.2, heat: 0.3 }; } },
    box: { x0: -96, x1: 44, z0: -8, z1: 48, top: 34 },
    deck: (x, z, y) => {
      if (y > DECK - 2.5) { const planks = onto(x, z); if (planks !== undefined) return planks; if (x > -174 && x <= X0 && z > 14.6 && z < 29.4) return DECK + 0.02; }
      const near = ROAD.locate(x, z, 5.5);
      return near && near.s < TOP + 14 && (y > 9000 || Math.abs(y - roadLevel(near.s)) < 3.5) ? roadLevel(near.s) : undefined;
    },
    mills: MILLS,
    views: {
      arrival: { name: 'L’arrivée', mode: 'drive', at: [...ROAD.beside(come, -2.6), ROAD.heading(come)] },
      street: { name: 'La rue des planches', mode: 'walk', at: [26, 20.4, -Math.PI / 2 + 0.05], car: [12, 24.4, -Math.PI / 2] },
      drive: { name: 'Au volant', mode: 'drive', at: [...ROAD.beside(park, -2), ROAD.heading(park)] },
      under: { name: 'Le marché à l’ombre', mode: 'walk', at: [12.4, 12.4, 0.75, 0.3], car: [12, 24.4, -Math.PI / 2] },
      ship: { name: 'Le grand navire', mode: 'walk', at: [62, -44, 0.5, land(62, -44)], car: [2.6, -52, 0] },
      stairs: { name: 'L’escalier de Pete', mode: 'walk', at: [9, -7, 0.75, 0.2], car: [2.6, -52, 0] },
      above: { name: 'Vue aérienne', mode: 'orbit', look: [-20, 14, 185, Math.PI + 0.28, 0.24, 14] },
    },
    pieces,
    way: ROAD,
    steps,
  };
}
/** Great wheels that bring the water up. `at`: their hub. */
const MILLS: { at: P3; r: number; tall: number }[] = [
  { at: [16, 42, 58], r: 10, tall: 42 }, { at: [-52, 50, 62], r: 12.5, tall: 50 }, { at: [-94, 40, 56], r: 9, tall: 40 }, { at: [-128, 47, 66], r: 11.5, tall: 47 }, { at: [-20, 34, 78], r: 7, tall: 34 }, { at: [-166, 32, 48], r: 7, tall: 32 },
];
