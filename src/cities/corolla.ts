import { greatCorolla, longHouse, giantAgave, mesa, ringBand, sail, tree, tunnel, viaductBay } from '../architecture/afar';
import { burrow, fountain, market, townhouse, waterTower, type Ground, type Plan } from '../architecture/buildings';
import { board, folk, table } from '../architecture/folk';
import { curve, rectangle, type Builder as Hand, type P3 } from '../architecture/mesh';
import { Builder } from '../architecture/mesh';
import * as parts from '../architecture/parts';
import { band, carriageway, conduit, drift, gallery, greatRoot, rubble, mural, underArches, STREET, TOWN, Way } from '../architecture/street';
import { fbm, smoothstep } from '../noise';
import type { City, Piece } from './city';

const P = parts.PAINT;
/** Pale and dusty, as on the illustrations. */
const WALLS = [0xe4d1ab, 0xeadec4, 0xd9c49e, 0xe2c9a4, 0xdcb898, 0xd6b27c];
/** m from the tower: the ring roads, from the Margelle out to the Trop-Pleins. */
const RINGS = [98, 148, 198, 246, 345, 450, 570, 700, 850, 1010], WALL = 1130, EDGE = 1210;
const STEP = Math.PI / 4;

/** The dome the town is built on: water has to flow outwards. */
const dome = (r: number) => 13 * (1 - smoothstep(30, 760, r));
/** The avenue of the Clock, from the ring road to the tower. It bends, as nothing else does here. */
const STREET_WAY = new Way([[-4, -250], [13, -216], [25, -178], [28, -140], [22, -102], [10, -66], [0, -33]]);
const level = (x: number, z: number) => dome(Math.hypot(x, z));
/** The road that comes down from the bluff in the north. */
const ARRIVAL = new Way([[480, -2060], [440, -1930], [395, -1800], [220, -1705], [-60, -1675], [-300, -1590], [-320, -1470], [-150, -1385], [-12, -1290], [0, -1120], [0, -700], [0, -420], [-4, -262]], 4), FOOT = ARRIVAL.locate(-12, -1290, 20)!.s;
const bluff = (x: number, z: number) => 128 * smoothstep(1400, 1760, -z + 0.1 * x);

function land(x: number, z: number): number {
  const r = Math.hypot(x, z);
  let y = dome(r);
  if (r > 1180) {
    const out = smoothstep(1180, 1700, r);
    y += out * (4 * fbm(x * 0.004, z * 0.004, 3, 5) + 2);
    if (z < -1200) y += bluff(x, z) * smoothstep(1900, 900, Math.abs(x)) * (0.86 + 0.28 * fbm(x * 0.006, z * 0.006, 3, 8));
    const road = z < -1100 && z > -2100 && Math.abs(x) < 900 ? ARRIVAL.locate(x, z, 260) : null;
    // Nothing between the road and the town below.
    if (road && road.off > 0) { const most = arrivalLevel(road.s) - 0.07 * road.off, t = smoothstep(260, 150, road.off); if (y > most) y += (most - y) * t; }
    if (road && Math.abs(road.off) < 62) y += (arrivalLevel(road.s) - 0.25 - y) * (1 - smoothstep(9, 60, Math.abs(road.off)));
  }
  // The channel is dug under the street, which covers the rest of the trench.
  if (r < 262 && z < -28 && Math.abs(x) < 60) { const near = STREET_WAY.locate(x, z, 9); if (near) y -= 0.14 + 1.3 * (1 - smoothstep(3.4, 6.2, Math.abs(near.off))); }
  else if (r < EDGE && r > 262 && z < 0 && Math.abs(x) < 9) y -= 0.3;
  return y;
}
const arrivalLevel = (s: number) => { const t = Math.max(0, Math.min(1, s / FOOT)); return 2.2 + 128 * (1 - smoothstep(-0.55, 1, t)) / (1 - smoothstep(-0.55, 1, 0)); };

interface House { w: number; on: Ground | 'gallery' | 'gap'; floors?: number; d?: number; hue?: number; accent?: number; step?: number }
const [CREAM, CHALK, SAND, WHEAT, ROSE, OCHRE] = WALLS;
const LEFT: House[] = [
  { w: 8, on: 'home', floors: 4, hue: CHALK, accent: P.red }, { w: 12.5, on: 'arcade', floors: 4, hue: CREAM, accent: P.red }, { w: 8, on: 'home', floors: 3, hue: OCHRE, accent: P.turquoise }, { w: 12, on: 'arcade', floors: 5, hue: CREAM, accent: P.red },
  { w: 10, on: 'bakery', floors: 4, hue: CREAM, accent: P.red }, { w: 10.5, on: 'garage', floors: 3, hue: CHALK, accent: P.red }, { w: 12.5, on: 'arcade', floors: 4, hue: SAND, accent: P.red }, { w: 8.5, on: 'post', floors: 3, hue: CHALK, accent: P.blue }, { w: 7, on: 'home', floors: 5, hue: ROSE, accent: P.red }, { w: 9, on: 'cafe', floors: 3, hue: CREAM, accent: P.turquoise },
  { w: 12.5, on: 'arcade', floors: 4, hue: WHEAT, accent: P.red }, { w: 8.5, on: 'shop', floors: 3, hue: CHALK, accent: P.red }, { w: 7.5, on: 'home', floors: 4, hue: CREAM, accent: P.blue }, { w: 9, on: 'garage', floors: 3, hue: OCHRE, accent: P.turquoise }, { w: 12, on: 'arcade', floors: 5, hue: CHALK, accent: P.red }, { w: 8, on: 'home', floors: 4, accent: P.red }, { w: 9, on: 'cafe', floors: 3, hue: CREAM, accent: P.red }, { w: 9, on: 'home', floors: 4 }, { w: 10, on: 'arcade', floors: 3 },
];
const RIGHT: House[] = [
  { w: 8.5, on: 'home', floors: 3, hue: CREAM, accent: P.turquoise }, { w: 9, on: 'cafe', floors: 2, hue: ROSE, accent: P.red }, { w: 13, on: 'gallery', hue: CHALK, accent: P.red }, { w: 8, on: 'shop', floors: 2, hue: WHEAT, accent: P.red }, { w: 13.2, on: 'gallery', hue: CREAM, accent: P.red }, { w: 13.2, on: 'gallery', hue: CREAM, accent: P.red },
  { w: 32, on: 'gap' },
  { w: 9, on: 'cafe', floors: 2, hue: CHALK, accent: P.red }, { w: 13, on: 'gallery', hue: CREAM, accent: P.red }, { w: 8, on: 'home', floors: 2, hue: CREAM, accent: P.red }, { w: 9, on: 'garage', floors: 2, hue: SAND, accent: P.red }, { w: 13.5, on: 'gallery', hue: CHALK, accent: P.red }, { w: 8, on: 'home', floors: 3, hue: OCHRE, accent: P.blue }, { w: 9, on: 'shop', floors: 3 }, { w: 12, on: 'arcade', floors: 3 },
];

/** `tower`: another collector in its place. `alone`: without its road nor its rocks, for a country that has its own. */
export function corolla(seed: number, { tower = (b: Builder) => greatCorolla(b, 66, 17), alone = false }: { tower?: (b: Builder) => void; alone?: boolean } = {}): City {
  const way = STREET_WAY, dice = new Builder().reseed(seed), covered: [number, number][] = [];
  const street = { from: 12, to: way.length - 6 };
  for (let s = 20; s < way.length - 10; s += dice.between(9.5, 13.5)) covered.push([s, dice.between(2.2, 3.4)]);

  /** A house on the street: its place, and the end of it along the street. */
  const seat = (side: number, s: number, w: number) => {
    const [x0, z0] = way.beside(s, side * STREET.front);
    let to = s + w * 0.7;
    while (to < way.length && Math.hypot(way.beside(to, side * STREET.front)[0] - x0, way.beside(to, side * STREET.front)[1] - z0) < w) to += 0.05;
    const [x1, z1] = way.beside(to, side * STREET.front), x = (x0 + x1) / 2, z = (z0 + z1) / 2, long = Math.hypot(x1 - x0, z1 - z0), fx = (x1 - x0) / long, fz = (z1 - z0) / long;
    return { to, x, z, y: level(x, z) + 0.19, yaw: side > 0 ? Math.atan2(-fz, fx) : Math.atan2(fz, -fx) };
  };
  /** In the frame of the street: x to its left, z along it, y over the road. */
  const on = (b: Hand, s: number, off: number, draw: () => void, turn = 0, up = 0) => { const [x, z] = way.beside(s, off), m = way.at(s); b.at([x, level(m.x, m.z) + up, z], way.heading(s) + turn, draw); };
  const WALK = STREET.walk + 0.02;

  const steps: number[] = [];
  function pieces(): Piece[] {
    const out: Piece[] = [], chunks = 4, near = (when?: Piece['when']) => Array.from({ length: when ? 2 : chunks }, (_, k) => { const builder = new Builder(false, 0.12).reseed(seed * 31 + k + (when ? 77 : 0)); out.push({ builder, when, shade: true }); return builder; }).flatMap((one) => (when ? [one, one] : [one]));
    const base = near(), alive = near('alive'), ruin = near('ruin'), span = (street.to - street.from) / chunks, chunk = (s: number) => Math.max(0, Math.min(chunks - 1, Math.floor((s - street.from) / span)));

    // --- The road
    for (let k = 0; k < chunks; k++) { const from = street.from + k * span; carriageway(base[k], way, level, [from, from + span], covered.filter(([s]) => s >= from && s < from + span)); }
    for (let k = 0; k < chunks; k++) band(alive[k], way, level, [street.from + k * span, street.from + (k + 1) * span], [-STREET.gutter, -0.27], [STREET.gutter, -0.27], { color: TOWN.water, kind: 'water', ghost: true });

    // --- The houses
    let gap = { s: 0, to: 0 };
    const doors: { on: House['on']; side: number; s: number }[] = [], door = (on: House['on'], nth = 0, side = 1) => doors.filter((one) => one.on === on && one.side === side)[nth]?.s ?? 60;
    for (const [side, list] of [[1, LEFT], [-1, RIGHT]] as const) {
      let s = street.from + 4;
      for (const [k, one] of [...list, ...list.slice(1, 3)].entries()) {
        if (s > way.length - 17) break;
        const { to, ...place } = seat(side, s, one.w), n = chunk((s + to) / 2), b = base[n], d = one.d ?? dice.between(9, 11.5), hue = one.hue ?? dice.pick(WALLS), accent = one.accent ?? dice.pick([P.red, P.turquoise, P.blue]);
        if (one.on === 'gap') { gap = { s, to }; s = to; continue; }
        doors.push({ on: one.on, side, s: (s + to) / 2 });
        const plan: Plan = { w: one.w - 0.02, d, floors: one.floors ?? 2, high: dice.between(2.9, 3.25), hue, accent, open: 0.75, step: one.step ?? dice.between(1.3, 2.1), seed: seed * 100 + k * 7 + (side > 0 ? 0 : 50) };
        b.at([place.x, place.y, place.z], place.yaw, () => {
          b.at([0, -1, -d / 2], 0, () => b.box(one.w - 0.1, 1, d - 0.1, { color: P.stone, kind: 'stone', bevel: 0 }));
          if (one.on === 'gallery') {
            // Behind the arcade: a low house, with its shops.
            const inner: Ground = k % 2 ? 'garage' : 'shop';
            townhouse(b, { ...plan, w: one.w * 0.5 - 0.02, floors: 1 }, 'blind');
            b.at([-one.w * 0.25, 0, 0], 0, () => townhouse(b, { ...plan, w: one.w * 0.5 - 0.02, floors: 1, seed: plan.seed + 1 }, inner));
            b.at([one.w * 0.25, 0, 0], 0, () => townhouse(b, { ...plan, w: one.w * 0.5 - 0.02, floors: 1, seed: plan.seed + 2 }, 'home'));
            gallery(b, one.w - 0.1, { hue, accent });
          } else townhouse(b, plan, one.on as Ground);
          if (one.on === 'arcade') underArches(b, plan.w, d, accent);
          // The walls beside the square are seen from it: one paints them.
          const next = list[k + 1]?.on === 'gap' ? 1 : list[k - 1]?.on === 'gap' ? -1 : 0;
          const last = to > way.length - 17 ? 1 : 0;
          if (last) b.at([(side * one.w) / 2 + side * 0.02, 0, -d / 2 - 0.2], (side * Math.PI) / 2, () => mural(b, d - 1.4, plan.high * 2, accent));
          if (next) { const wall = -side * next * -1, h = one.on === 'gallery' ? 4 : plan.high * 2; b.at([(wall * one.w) / 2 + wall * 0.02, 0, -d / 2 - 0.2], (wall * Math.PI) / 2, () => mural(b, d - 1.4, h, accent)); }
        });
        s = to;
      }
    }

    const b0 = new Builder().reseed(seed), F = STREET.front, everywhere = (s: number, when?: 'alive' | 'ruin') => (when === 'alive' ? alive : when === 'ruin' ? ruin : base)[chunk(s)];
    // --- What stands on the pavements
    for (let s = 24, k = 0; s < way.length - 16; s += 21, k++) for (const side of [1, -1]) { const at = s + (side < 0 ? 10 : 0); if (side < 0 && at > gap.s && at < gap.to) continue; on(everywhere(at), at, side * 6.75, () => parts.lantern(everywhere(at), 4.6, 1.35), side > 0 ? -Math.PI / 2 : Math.PI / 2, WALK); }
    // The conduit of the avenue runs over the shops, from cistern to cistern.
    for (const [from, to, y] of [[18, 64, 4.5], [66, 118, 4.42], [122, 176, 4.5], [178, way.length - 24, 4.45]]) for (let s = from; s < to; s += 9) {
      const b = everywhere(s), end = Math.min(to, s + 9), at = (t: number, up = 0): P3 => { const [x, z] = way.beside(t, F - 0.34), m = way.at(t); return [x, level(m.x, m.z) + y + up, z]; };
      b.tube(Array.from({ length: 6 }, (_, k) => at(s + ((end - s) * k) / 5)), 0.15, 12, { color: P.blue, kind: 'metal', wear: 0.08 });
      for (const t of [s + 0.1, s + 3, s + 6]) { const p = at(t), q = at(t + 0.12); b.tube([p, q], 0.2, 12, { color: P.rust, kind: 'metal', wear: 0.3, ghost: true, fine: true }); }
    }
    const spots: [s: number, off: number, turn: number, draw: (b: Hand) => void, when?: 'alive' | 'ruin'][] = [];
    const put = (s: number, off: number, turn: number, draw: (b: Hand) => void, when?: 'alive' | 'ruin') => { spots.push([s, off, turn, draw, when]); };
    const L = -Math.PI / 2, R = Math.PI / 2; // turned toward the road, from the left and from the right
    const bakery = door('bakery'), garage = door('garage'), cafe = door('cafe'), post = door('post'), shop = door('shop');
    put(bakery + 2.6, 7.7, L, (b) => { parts.crate(b, 0.6, P.bread); b.at([0.75, 0, 0.1], 0.3, () => parts.crate(b, 0.55, P.bread)); }, 'alive');
    put(bakery + 4.4, 8.3, L, (b) => parts.pot(b, [0, 0, 0], 0.62)); put(bakery - 4.6, 8.4, L, (b) => parts.pot(b, [0, 0, 0], 0.5, 'tuft')); put(bakery - 3.6, 6.95, 0, (b) => board(b, 'bread'), 'alive');
    put(garage + 4.4, 7.3, L, (b) => parts.pump(b)); put(garage + 2.6, 8.4, L, (b) => parts.tyres(b, 4)); put(garage + 3.3, 8.1, L, (b) => parts.tyres(b, 2)); put(garage - 4.4, 8.4, L, (b) => parts.barrel(b, P.red));
    put(post + 0.4, 8, L, (b) => { b.box(1.1, 0.7, 0.8, { color: 0xc89358, kind: 'plain', ghost: true }); b.at([0.1, 0.7, 0], 0.2, () => b.box(0.7, 0.5, 0.6, { color: 0xb87e46, kind: 'plain', ghost: true })); b.at([1, 0, 0.2], 0.4, () => parts.crate(b, 0.7)); }, 'alive');
    put(cafe - 1.6, 7.7, L, (b) => table(b, P.turquoise), 'alive'); put(cafe + 1.7, 7.6, L, (b) => table(b, P.red), 'alive'); put(cafe + 4.2, 7.1, 0, (b) => board(b, 'cup'), 'alive');
    for (const [k, fruit] of [P.gold, P.red, P.lime, 0x7d3a63].entries()) put(shop - 1.6 + k * 0.62, 8.1, L, (b) => b.at([0, 0.42, 0], 0, () => { parts.crate(b, 0.5, fruit); b.at([0, -0.42, 0], 0, () => b.box(0.56, 0.42, 0.5, { color: P.plank, kind: 'wood' })); }), 'alive');
    for (const { on: kind, side, s } of doors) if (kind === 'home' || kind === 'arcade') put(s + b0.between(1, 2), side * 8.55, 0, (b) => parts.pot(b, [0, 0, 0], b.between(0.45, 0.75), b.pick(['agave', 'tuft', 'cactus'] as const)));
    for (const s of [door('arcade', 3), door('arcade', 4)]) put(s, 7.55, L, (b) => parts.rootBath(b, 3));
    put(40, -8.2, R, (b) => { parts.barrel(b); b.at([0.8, 0, 0.1], 0, () => parts.barrel(b, P.turquoise)); });
    { const s = door('gallery', 2, -1); put(s, -6.95, R, (b) => { parts.tyres(b, 3); b.at([1.2, 0, 0], 0.4, () => b.box(0.7, 0.32, 0.36, { color: P.red, kind: 'metal', bevel: 0.03 })); }); }

    // --- The square: fountain, market, baths
    const middle = (gap.s + gap.to) / 2, sq = base[chunk(middle)], sqAlive = alive[chunk(middle)], sqRuin = ruin[chunk(middle)], half = (gap.to - gap.s) / 2;
    const floor = (s: number, off: number) => { const [x, z] = way.beside(s, off), m = way.at(s), t = smoothstep(F, 30, -off); return level(m.x, m.z) * (1 - t) + level(x, z) * t + 0.19; };
    sq.sheet((u, v) => { const s = gap.s - 1 + (half * 2 + 2) * v, off = -F + 0.4 - u * 32, [x, z] = way.beside(s, off); return [x, floor(s, off), z]; }, 8, 8, 0.8, { color: TOWN.walk, kind: 'stone' });
    const square = (b: Hand, ds: number, off: number, turn: number, draw: () => void) => { const s = middle + ds, [x, z] = way.beside(s, off); b.at([x, floor(s, off), z], way.heading(s) + turn, draw); };
    for (const b of [sq]) for (let k = 1; k < 9; k++) b.tube([0, 1, 2, 3, 4, 5, 6].map((n) => { const s = gap.s + (half * 2 * n) / 6, off = -F - k * 3.4, [x, z] = way.beside(s, off); return [x, floor(s, off) - 0.012, z] as P3; }), 0.02, 4, { color: TOWN.seam, kind: 'plain', ghost: true, fine: true }, false);
    square(sq, -6.5, -17.5, 0, () => { fountain(sq, 3.4); });
    square(sqAlive, 7.5, -19.5, R, () => market(sqAlive, 12, 8));
    square(sqRuin, 7.5, -19.5, R, () => { for (const x of [-6, 0, 6]) for (const z of [-4, 4]) sqRuin.at([x, 0, z], 0, () => { sqRuin.box(0.55, 0.35, 0.55, { color: P.stone, kind: 'stone' }); sqRuin.lathe([[0.13, 0.3], [0.09, 2.1], [0.12, 3.9], [0.34, 4.2]], 10, { color: P.turquoise, kind: 'metal', wear: 0.4 }); }); parts.cloth(sqRuin, [[-6, 4.2, -4], [0, 4.2, -4], [-0.4, 2.2, 3], [-5.6, 0.4, 3.8]], 0.7, P.red); sqRuin.at([2, 0, 1], 0.4, () => parts.crate(sqRuin, 0.8)); sqRuin.at([3.4, 0, -1.4], 0.9, () => sqRuin.box(2.4, 0.75, 1, { color: P.wood, kind: 'wood' }), 0, 0.3); });
    square(sq, -1.5, -11.6, L + Math.PI, () => parts.rootBath(sq, 3.4)); square(sq, -11.5, -12, L + Math.PI, () => parts.rootBath(sq, 3.4));
    square(sq, 1.5, -39.5, R, () => burrow(sq, 13, 5, 9, { hue: P.cream }));
    for (const [ds, off, size] of [[-11, -26, 1.5], [-13, -33, 1.2], [14, -32, 1.4], [14.2, -10.5, 1.1], [-1, -27, 1.3]]) square(sq, ds, off, 0, () => { sq.lathe([[size, 0], [size * 1.05, 0.5], [size * 0.9, 0.52], [size * 0.86, 0.36], [0, 0.36]], 18, { color: P.stone, kind: 'stone' }); if (size > 1.25) parts.cactus(sq, [0, 0.35, 0], 3.6); for (let k = 0; k < 5; k++) { const a = k * 1.3; parts.agave(sq, [Math.sin(a) * size * 0.6, 0.35, Math.cos(a) * size * 0.6], sq.between(0.6, 1.1)); } });
    // A flight of steps up to a terrace, from where one sees the tower.
    { const at = middle - half + 1.35, [x, z] = way.beside(at, -10.9), m = way.at(at); steps.splice(0, 4, x, floor(at, -10.9), z, Math.atan2(-m.dz, m.dx)); }
    square(sq, -half + 1.35, -11.4, R, () => {
      const long = parts.stairs(sq, 1.8, 3.3, { color: P.stone, kind: 'stone' }, 0.18, 0.31);
      sq.at([0, 0, -long - 2.4], 0, () => { sq.box(2.5, 3.3, 4.8, { color: CREAM, bevel: 0.06 }); sq.at([0, 0, 0], 0, () => sq.box(2.54, 0.8, 4.84, { color: P.red, wear: 0.15, ghost: true })); sq.at([-1.16, 3.3, 0], Math.PI / 2, () => parts.railing(sq, 4.8)); sq.at([0, 3.3, -2.3], 0, () => { parts.railing(sq, 2.4); sq.at([0, 0, 0.45], 0, () => parts.bed(sq, 2, 0.5, 0)); }); sq.at([-0.2, 3.3, 0.4], -Math.PI / 2, () => { sq.at([0, 0.4, 0], 0, () => sq.box(1.6, 0.07, 0.4, { color: P.wood, kind: 'wood' })); for (const x of [-0.6, 0.6]) sq.at([x, 0, 0], 0, () => sq.box(0.08, 0.4, 0.34, { color: P.iron, kind: 'metal' })); }); });
      for (const x of [-0.95]) { sq.tube([[x, 0.95, 0], [x, 4.25, -long]], 0.035, 6, { color: P.rust, kind: 'metal', ghost: true }); for (let t = 0; t <= 5; t++) sq.tube([[x, (3.3 * t) / 5, (-long * t) / 5], [x, 0.95 + (3.3 * t) / 5, (-long * t) / 5]], 0.026, 5, { color: P.rust, kind: 'metal', ghost: true }); }
    });
    for (const ds of [-9, 3.5]) square(sq, ds, -14.4, L, () => parts.lantern(sq, 5, 1.6));

    // --- Who lives here
    put(bakery + 1.2, 6.9, L + 0.5, (b) => folk(b, 'baker', { gives: 'loaf' }), 'alive'); put(garage - 0.6, 6.9, L - 0.4, (b) => folk(b, 'mechanic', { gives: 'wrench' }), 'alive');
    put(post - 1, 7, L + 0.8, (b) => folk(b, 'carrot', { gives: 'parcel' }), 'alive'); put(cafe, 8.4, L, (b) => folk(b, 'leek'), 'alive'); put(door('arcade', 3) - 0.6, 7.85, L, (b) => folk(b, 'potato', { sits: true }), 'alive'); put(shop + 2, 7.4, L - 0.7, (b) => folk(b, 'onion', { gives: 'parcel' }), 'alive'); put(door('gallery', 2, -1) + 1.5, -7.2, R + 1, (b) => folk(b, 'mechanic'), 'alive');
    for (const [s, off, turn, who] of [[36, 7.6, 2.8, 'onion'], [38, 7.9, 0.4, 'leek'], [door('home', 2) + 1, 7.3, 0.3, 'baker'], [door('garage', 1) + 1, 7.1, L, 'mechanic'], [door('cafe', 1) - 2, 7.2, 3, 'potato'], [door('home', 0, -1) + 1, -7.3, 0.2, 'carrot'], [door('gallery', 0, -1), -7.6, 2.9, 'leek'], [door('gallery', 3, -1), -7.7, 0.4, 'onion'], [door('gallery', 4, -1), -7.4, R, 'baker']] as const) put(s, off, turn, (b) => folk(b, who), 'alive');
    square(sqAlive, -1.9, -11.75, L + Math.PI, () => folk(sqAlive, 'potato', { sits: true })); square(sqAlive, -11, -12.15, L + Math.PI, () => folk(sqAlive, 'carrot', { sits: true }));
    square(sqAlive, 3.4, -18, 0.6, () => folk(sqAlive, 'leek')); square(sqAlive, 8.6, -13.8, 2.6, () => folk(sqAlive, 'baker', { gives: 'parcel' })); square(sqAlive, 5.6, -13.4, -1.2, () => folk(sqAlive, 'onion')); square(sqAlive, -3.4, -33, R, () => folk(sqAlive, 'baker'));
    for (const [s, off, turn, draw, when] of spots) { const b = everywhere(s, when); on(b, s, off, () => draw(b), turn, WALK); }

    // --- Alive: lights and flags over the street, water in the fountain
    const over = (s: number, side: number, up: number): P3 => { const [x, z] = way.beside(s, side * (F - 0.1)), m = way.at(s); return [x, level(m.x, m.z) + up, z]; };
    for (let s = 40, k = 0; s < way.length - 26; s += 15, k++) { if (s > gap.s - 2 && s < gap.to + 2) continue; const b = everywhere(s, 'alive'); parts.garland(b, over(s, 1, 6.6), over(s + (k % 2 ? 5 : -5), -1, 5.4), 1.1, 0.4); }
    { const [x, z] = way.beside(middle - 6.5, -17.5), y = floor(middle - 6.5, -17.5); for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.283; sqAlive.tube(curve([[x + Math.sin(a) * 1.55, y + 2.05, z + Math.cos(a) * 1.55], [x + Math.sin(a) * 1.85, y + 1.7, z + Math.cos(a) * 1.85], [x + Math.sin(a) * 2, y + 0.5, z + Math.cos(a) * 2]], 6), (t) => 0.05 * (1 + t), 6, { color: 0x9fd4d6, kind: 'water', ghost: true }); } }
    for (let s = 16; s < way.length - 8; s += alive[0].between(1.2, 2.6)) { const b = everywhere(s, 'alive'); on(b, s, b.pick([-1, 1]) * 0.6, () => parts.tuft(b, [0, 0, 0], b.between(0.35, 0.7), b.pick([P.green, P.lime]), b.random() < 0.3 ? P.flower : 0), 0, -0.45); }

    // --- Dry: sand against the walls, in the channel, boards on the doors
    for (let s = 18; s < way.length - 12; s += ruin[0].between(4, 8)) {
      const b = everywhere(s, 'ruin'), side = b.pick([-1, 1]), open = side < 0 && s > gap.s - 3 && s < gap.to + 3;
      if (!open) on(b, s, side * (F - 0.05), () => drift(b, b.between(3, 8), b.between(1.6, 3.6), b.between(0.35, 1.1), true), side > 0 ? L : R, WALK);
      if (b.random() < 0.75) on(b, s + 2, b.between(-5, 5), () => drift(b, b.between(3, 6), b.between(2, 5), b.between(0.12, 0.3)), b.random() * 3, -0.02);
      on(b, s + 1, 0, () => drift(b, 1.25, b.between(4, 9), b.between(0.3, 0.6)), 0, -0.8);
      if (b.random() < 0.5) on(b, s, side * b.between(6.6, 8.4), () => parts.tuft(b, [0, 0, 0], b.between(0.4, 0.8), 0x9a7c4c), 0, WALK);
    }
    // --- The root that broke the avenue
    const RS = 146, rootAt = (s: number, off: number, up: number): P3 => { const [x, z] = way.beside(s, off), m = way.at(s); return [x, level(m.x, m.z) + up, z]; };
    greatRoot(everywhere(RS), [rootAt(RS + 7, 13, 7.5), rootAt(RS + 4, 9.6, 6.6), rootAt(RS + 1, 5.5, 6.9), rootAt(RS - 1, 0.5, 5.6), rootAt(RS - 2.5, -4.4, 2.4), rootAt(RS - 4, -6.6, -0.8)], 1.05, 0.62);
    for (const [ds, off, r] of [[-4, -6.4, 1], [-6.5, -7.5, 0.7]]) on(everywhere(RS), RS + ds, off, () => rubble(everywhere(RS), 2.2 * r, 16), 0, 0);
    {
      const b = everywhere(RS, 'ruin');
      for (const path of [[[RS - 3, -5.4, 0.4], [RS - 6, -3.4, 1.1], [RS - 9, -1.6, 0.5], [RS - 13, -2.2, 0.35], [RS - 17, -4, -0.1]], [[RS - 2, -4.6, 1.2], [RS - 1, -1.4, 0.9], [RS + 3, 0.4, 0.6], [RS + 8, -1, 0.35], [RS + 12, -3.4, -0.1]], [[RS - 3, -5.6, 0.6], [RS - 7, -6.4, 0.9], [RS - 12, -5.4, 0.4], [RS - 16, -7.4, 0]], [[RS - 2.6, -4.4, 1.6], [RS - 5, -1.2, 1.9], [RS - 8, 1, 0.7], [RS - 10, 2.4, -0.1]]] as [number, number, number][][]) greatRoot(b, path.map(([s, off, up]) => rootAt(s, off, up)), 0.5, 0.2, 3);
      conduit(b, [rootAt(RS - 16, -8.4, 0.6), rootAt(RS - 8, -7.4, 0.75), rootAt(RS - 4.6, -5.8, 1.3)], 0.5); conduit(b, [rootAt(RS + 1.5, -6.6, 0.35), rootAt(RS + 8, -8.3, 0.62), rootAt(RS + 14, -8.4, 0.62)], 0.5);
      on(b, RS - 3, -4.5, () => rubble(b, 5, 34), 0, 0);
    }
    { const b = everywhere(RS, 'alive'); conduit(b, [rootAt(RS - 16, -8.4, 0.6), rootAt(RS - 8, -8.4, 0.6), rootAt(RS + 1, -8.4, 0.6), rootAt(RS + 14, -8.4, 0.6)], 0.5); conduit(b, [rootAt(RS - 3.2, -8.4, 0.6), rootAt(RS - 1.2, -8.4, 0.6)], 0.56, P.red); for (let k = 0; k < 9; k++) { const [x, y, z] = rootAt(RS + 3 - k * 0.9, 8 - k * 1.25, 7.4 - 0.02 * k * k * 2); parts.vines(b, [x, y - 0.6, z], 0.8, b.between(0.8, 2.2)); } }

    // --- Behind the two rows, the quarter goes up
    const backs = [new Builder(true, 0.15).reseed(seed + 5), new Builder(true, 0.15).reseed(seed + 6)];
    backs.forEach((b, k) => {
      const side = k ? -1 : 1;
      out.push({ builder: b, shade: true, far: !k });
      for (const [off, floors] of k ? [[27, [2, 2]], [44, [2, 3]], [62, [3, 4]]] as const : [[25.5, [4, 5]], [41, [5, 6]], [57, [5, 7]]] as const) for (let s = 6; s < way.length - 26;) {
        const w = b.between(8, 13), [x, z] = way.beside(s + w / 2, side * off), r = Math.hypot(x, z);
        s += w * (k ? 1.06 : 0.94) + (b.random() < 0.15 ? 3 : 0);
        if (r < 52 || Math.abs(Math.atan2(x, -z)) > STEP / 2 - 3 / r || (k && off < 60 && s > gap.s - 2 && s - w < gap.to + 2)) continue;
        const seedOf = Math.floor(b.random() * 1e6), again = Math.floor(b.random() * 1e6);
        b.at([x, level(x, z) - 0.2, z], way.heading(s) + (side > 0 ? L : R) + b.between(-0.05, 0.05), () => townhouse(b, { w, d: b.between(10, 13), floors: Math.round(b.between(floors[0], floors[1])), high: 3.1, hue: b.pick(WALLS), accent: b.pick([P.red, P.red, P.turquoise]), open: 0.8, step: b.between(1.2, 2.6), seed: seedOf }, 'blind'));
        b.reseed(again);
      }
    });

    // --- The Margelle: the tower in its basin, the round place
    const heart = new Builder(false, 0.12).reseed(seed + 9), wet = new Builder(false, 0.1);
    out.push({ builder: heart }, { builder: wet, when: 'alive', solid: false });
    tower(heart.reseed(4));
    const top = dome(0), rim = dome(20);
    heart.at([0, rim, 0], 0, () => heart.lathe([[21.4, -1], [21.4, 0.55], [21.55, 0.62], [21.55, 0.8], [20.4, 0.8], [20.3, 0.6], [20.3, -0.4], [14, -0.3]], 64, { color: P.stone, kind: 'stone' }));
    wet.at([0, rim + 0.5, 0], 0, () => wet.slabRound(20.4, { color: TOWN.water, kind: 'water', ghost: true, front: true, bevel: 0 }));
    ringBand(heart, 22, 23.6, 0, Math.PI * 2, dome, 0.16, { color: TOWN.walk, kind: 'stone' }); ringBand(heart, 23.6, 33, 0, Math.PI * 2, dome, 0.02, { color: TOWN.road, kind: 'stone', wear: 0.1 }); ringBand(heart, 33, 40, 0, Math.PI * 2, dome, 0.12, { color: TOWN.walk, kind: 'stone' });
    for (let k = 0; k < 16; k++) { const a = (k + 0.5) * (Math.PI / 8); heart.at([Math.sin(a) * 22.8, dome(23) + 0.16, Math.cos(a) * 22.8], a, () => parts.lantern(heart, 4.6, 1)); if (k % 2) heart.at([Math.sin(a) * 34.6, dome(35) + 0.12, Math.cos(a) * 34.6], a + Math.PI, () => parts.pot(heart, [0, 0, 0], 1)); }
    void top;
    const b = new Builder(false, 0.12).reseed(seed + 21);
    for (let k = 0; k < 8; k++) for (const s of [-1, 1]) { const a = k * STEP + s * 0.2 + STEP / 2, w = 14.6, r = 39.5; if (Math.abs(Math.sin(a) * r) < 12 && Math.cos(a) < 0) continue; const plan: Plan = { w, d: 11, floors: 2 + ((k * 3 + s + 1) % 4 > 1 ? 1 : 2), high: 3.2, hue: WALLS[(k + s + 1) % 3], accent: P.red, open: 0.8, step: 1.8, seed: seed * 3 + k * 2 + s }; b.at([Math.sin(a) * r, dome(r) + 0.1, Math.cos(a) * r], a + Math.PI, () => townhouse(b, plan, (['arcade', 'cafe', 'arcade', 'shop'] as const)[(k + (s > 0 ? 1 : 0)) % 4])); }
    out.push({ builder: b });

    // --- The rest of the town
    const others = [0, 1, 2, 3, 5, 6, 7].map((k) => k * STEP), all = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => k * STEP), of = (list: number[], kind: number) => list.filter((_, k) => k % 3 === kind);
    for (const kind of [0, 1]) { const b = new Builder(false, 0.15).reseed(seed * 7 + kind), water = new Builder(false, 0.1); wedge(b, water, 60, 240); const turns = others.filter((_, k) => k % 2 === kind); out.push({ builder: b, turns, far: true }, { builder: water, turns, when: 'alive', solid: false, far: true, above: 14 }); }
    for (const kind of [0, 1, 2]) { const b = new Builder(false, 0.15).reseed(seed * 11 + kind), water = new Builder(false, 0.1); wedge(b, water, 240, 1125); const turns = of(all, kind); out.push({ builder: b, turns, far: true }, { builder: water, turns, when: 'alive', solid: false, far: true, above: 14 }); }
    // In the bend of the street, only what lies at its northern end can be seen.
    const hidden: Piece['hidden'] = (turn, x, z, high) => high < 9 && z < -78 && z > -232 && Math.abs(x - 16) < 22 && Math.abs(turn - Math.PI) > STEP * 1.1;
    // The rings further out lie lower than the first ones: only the one the avenue opens on shows.
    const outer: Piece['hidden'] = (turn, x, z, high) => high < 9 && z < -78 && z > -232 && Math.abs(x - 16) < 22 && Math.abs(turn - Math.PI) > 0.1;
    for (const [k, one] of out.filter((one) => one.turns && one.far).entries()) one.hidden = k < 4 ? hidden : outer;
    const wall = new Builder(false, 0.2).reseed(seed), bays = 45;
    for (let k = 0; k < bays; k++) { const a = ((k + 0.5) / bays - 0.5) * STEP; wall.at([Math.sin(a) * WALL, 0, Math.cos(a) * WALL], a, () => viaductBay(wall, (STEP * WALL) / bays + 0.06, 9, 11)); }
    for (const s of [-1, 0.42]) { const a = (s * STEP) / 2 + 0.02; wall.at([Math.sin(a) * (WALL + 34), 0, Math.cos(a) * (WALL + 34)], 0, () => { const b = wall, far = new Builder(true); void far; waterTower(b, 17, 5.4); }); }
    out.push({ builder: wall, turns: all, far: true });

    if (alone) return out;
    // --- The road from the north, and the rocks it comes down from
    const road = new Builder(false, 0.2).reseed(seed + 3), rocks = new Builder(false, 0).reseed(3);
    const high = (x: number, z: number) => { const near = ARRIVAL.locate(x, z, 30); return near ? (z < -1180 ? arrivalLevel(near.s) : 0.1 + dome(Math.hypot(x, z))) : land(x, z); };
    for (const [from, to] of [[0, FOOT + 170]]) { band(road, ARRIVAL, high, [from, to], [-5.4, 0], [5.4, 0], { color: 0x6d655f, kind: 'stone', wear: 0.15 }, 7); for (const side of [-0.16, 0.16]) band(road, ARRIVAL, high, [from, to], [side - 0.07, 0.025], [side + 0.07, 0.025], { color: P.gold, kind: 'plain', ghost: true }, 7); }
    for (let s = 6; s < FOOT; s += 7) for (const side of [-1, 1]) { const m = ARRIVAL.at(s), [x, z] = ARRIVAL.beside(s, side * 5.8); road.at([x, high(m.x, m.z) - 0.6, z], ARRIVAL.heading(s) + Math.PI / 2, () => road.at([0, 0, -0.2], 0, () => road.slab(rectangle(7.06, 1.5, 0, 0, 0.75), 0.4, { color: P.cream, wear: 0.2 }, [rectangle(1.7, 0.5, 0.2, -1.6, 0.88), rectangle(1.7, 0.5, 0.2, 1.6, 0.88)]))); }
    for (const [x, z, r, h] of [[-520, -2250, 130, 120], [1050, -2150, 150, 170], [-1500, -1500, 260, 210], [1650, -1250, 300, 230], [-1950, 300, 320, 240], [1900, 700, 280, 200], [900, 1850, 330, 230], [-700, 1900, 280, 210], [-1500, 1350, 240, 170], [60, 2250, 260, 260]]) rocks.at([x, land(x, z) - 14, z], 0, () => mesa(rocks, r, h, { sides: 72, rows: 11 }));
    for (const [s, off, r, h] of [[30, -36, 13, 26], [105, -40, 15, 18], [250, -48, 17, 30], [420, -44, 14, 22], [760, -44, 15, 20]]) { const [x, z] = ARRIVAL.beside(s, off); rocks.at([x, land(x, z) - 3, z], 0, () => mesa(rocks, r, h, { sides: 44, rows: 8 })); }
    for (const [s, off, size] of [[128, -21, 17], [520, -22, 13]]) { const [x, z] = ARRIVAL.beside(s, off); road.at([x, land(x, z) - 1, z], 0.7, () => giantAgave(road, size)); }
    out.push({ builder: road, far: true }, { builder: rocks, far: true });
    return out;
  }

  /** One petal of the town, about +z: an avenue, the ring roads it crosses, and the houses between them. */
  function wedge(b: Builder, water: Builder, from: number, to: number): void {
    const half = STEP / 2, lane = { color: TOWN.road, kind: 'stone', wear: 0.15 } as const, pave = { color: TOWN.walk, kind: 'stone' } as const, rings = RINGS.filter((r) => r > from && r < to), n = Math.ceil((to - from) / 30);
    b.sheet((u, v) => { const z = from + (to - from) * v; return [(0.5 - u) * 15, dome(z) + 0.1, z]; }, 1, n, 0.4, lane);
    for (const s of [-1, 1]) b.sheet((u, v) => { const z = from + (to - from) * v; return [s * 9 + (0.5 - u) * 3.4, dome(z) + 0.2, z]; }, 1, n, 0.4, pave);
    water.sheet((u, v) => { const z = from + (to - from) * v; return [(0.5 - u) * 2.2, dome(z) + 0.2, z]; }, 1, n, 0.1, { color: 0x3a9298, kind: 'water' });
    for (const s of [-1, 1]) b.sheet((u, v) => { const z = from + (to - from) * v; return [s * 1.35 + (0.5 - u) * 0.5, dome(z) + 0.32, z]; }, 1, n, 0.3, { ...pave, color: TOWN.curb });
    for (const [k, r] of [...rings, to].entries()) {
      const inner = k ? rings[k - 1] : from - 14, outerRing = r === to;
      if (!outerRing) { ringBand(b, r - 6, r + 6, -half, half, dome, 0.06, lane); if (k % 2) { ringBand(water, r - 1.1, r + 1.1, -half, half, dome, 0.18, { color: 0x3a9298, kind: 'water' }); } }
      const poor = r > 700, floors = r < 260 ? [3, 5] : r < 600 ? [2, 4] : [1, 3], rows: [number, 1 | -1][] = [];
      if (inner > from) rows.push([inner + 9, -1]);
      if (!outerRing) rows.push([r - 9, 1]);
      for (const [front, facing] of rows) for (const side of [-1, 1]) for (let a = 12.5 / front; a < half - 6 / front;) {
        const long = Math.min(half - 1.5 / front - a, (poor ? b.between(11, 24) : b.between(26, 52)) / front), depth = b.between(14, 21), a0 = side > 0 ? a : -a - long;
        if (long * front > 8 && b.random() < (poor ? 0.82 : 0.94)) longHouse(b, front, a0, a0 + long, depth, Math.round(b.between(floors[0], floors[1])), dome(front), facing);
        a += long + (b.random() < 0.3 ? b.between(4, 9) : 0.6) / front;
      }
      const deep = r - inner - 56;
      if (deep > 62) for (const front of [inner + 40, r - 40]) for (const side of [-1, 1]) for (let a = b.between(22, 40) / front; a < half - 20 / front;) { const long = b.between(16, 38) / front, a0 = side > 0 ? a : -a - long; longHouse(b, front, a0, a0 + long, b.between(11, 18), b.random() < 0.5 ? 2 : 3, dome(front), b.pick([1, -1] as const)); a += long + b.between(5, 26) / front; }
      // Between two rows: crops under glass, workshops, gardens.
      const wide = deep > 62 ? deep - 42 : r - inner - 52, mid = (r + inner) / 2;
      if (wide > 18) for (const side of [-1, 1]) for (let a = 24 / mid; a < half - 30 / mid;) {
        const draw = b.random(), long = Math.min(half - 6 / mid - a, b.between(50, 95) / mid), a0 = side > 0 ? a : -a - long, center = a0 + long / 2, at = (t: number, out: number): P3 => [Math.sin(t) * (mid + out), dome(mid), Math.cos(t) * (mid + out)];
        if (draw < 0.42 && long * mid > 34) tunnel(b, mid, a0, a0 + long, Math.min(30, wide * 0.62), b.between(9, 13), dome(mid));
        else if (draw < 0.62) b.at(at(center, 0), center, () => { b.at([0, -1.5, 0], 0, () => b.box(34, 9, 20, { color: P.sand, bevel: 0 })); for (let t = 0; t < 4; t++) b.at([-12.75 + t * 8.5, 7.5, 0], 0, () => b.sheet((u, v) => [(0.5 - u) * 8.5, 0.2 + 4 * u ** 1.2, (v - 0.5) * 21], 4, 1, 0.2, { color: P.red, kind: 'metal' })); for (const x of [-12, 13]) b.at([x, 7, -7], 0, () => b.lathe([[1.1, 0], [0.8, 13], [1.05, 13.4]], 9, { color: P.brick, bevel: 0 })); });
        else {
          ringBand(water, mid - Math.min(20, wide * 0.4), mid + Math.min(20, wide * 0.4), a0, a0 + long, dome, 0.35, { color: b.pick([0x7d9450, 0x8fa05a, 0x6c8a4a, 0xa89a55]), kind: 'plain' });
          for (let t = 0; t < 22; t++) tree(b, at(b.between(a0, a0 + long), b.between(-wide / 2, wide / 2)), b.between(3, 8));
          if (draw > 0.72) b.at(at(center, 0), 0, () => { const tall = b.between(14, 24), size = b.between(5, 9); b.lathe([[size * 0.3, -1], [size * 0.16, tall * 0.3], [size * 0.12, tall * 0.8], [size * 0.25, tall]], 9, { color: P.chalk, bevel: 0 }); b.at([0, tall - 0.3, 0], 0, () => b.lathe([[size * 0.1, 0], [size * 0.6, size * 0.24], [size, size * 0.72], [size * 0.95, size * 0.74], [size * 0.55, size * 0.3], [0, size * 0.1]], 16, { color: P.turquoise, kind: 'metal', wear: 0.1 })); });
          else if (draw > 0.66) b.at(at(center, 0), center, () => sail(b, 16, 17, P.red));
        }
        a += long + 5 / mid;
      }
    }
  }

  const start = way.beside(49, 2.2), car = way.beside(56, 4.5);
  return {
    land: { height: land, tint: (x, z) => { const r = Math.hypot(x, z); return r > 1190 ? null : [0.5, 0.315, 0.17, 0.75 * smoothstep(1190, 1120, r)]; }, biome: 5, sight: 2600, cell: 3, surface: (x, z) => ({ gravel: 0.4, heat: 0.35, rock: Math.hypot(x, z) > 1300 ? 0.15 : 0 }) },
    box: { x0: -46, x1: 66, z0: -262, z1: -20, top: 26 },
    deck: (x, z, y) => {
      if (y < -5) return undefined;
      const r = Math.hypot(x, z);
      if (z < -28 && z > -262 && Math.abs(x) < 60) {
        const near = way.locate(x, z, STREET.front + 0.6);
        if (near) { const side = Math.abs(near.off), m = way.at(near.s); return level(m.x, m.z) + (side > STREET.road ? STREET.walk : side < STREET.gutter ? -0.33 : 0); }
      }
      if (r < 40 && r > 21.6) return dome(r) + (r > 23.6 && r < 33 ? 0.02 : 0.14);
      if (r > 42 && r < 1125 && (RINGS.some((one) => Math.abs(r - one) < 6) || (z < -262 && Math.abs(x) < 7.5))) return dome(r) + 0.1;
      if (z < -1100) { const near = ARRIVAL.locate(x, z, 5.4); if (near) return z < -1180 ? arrivalLevel(near.s) : dome(r) + 0.1; }
      return undefined;
    },
    views: {
      street: { name: 'La rue de l’Horloge', mode: 'walk', at: [...start, way.heading(49) - 0.06], car: [...car, way.heading(56)] },
      drive: { name: 'Au volant', mode: 'drive', at: [...way.beside(14, 3.4), way.heading(14)] },
      square: { name: 'La placette', mode: 'walk', at: [...way.beside(86, -7.4), way.heading(86) - 1.1] },
      root: { name: 'La racine', mode: 'walk', at: [...way.beside(122, 3), way.heading(122)] },
      tower: { name: 'Le grand collecteur', mode: 'walk', at: [...way.beside(way.length - 14, 3.2), way.heading(way.length - 8)] },
      above: { name: 'Vue aérienne', mode: 'orbit', look: [0, 60, 640, Math.PI + 0.3, 0.3] },
      roofs: { name: 'Au-dessus des toits', mode: 'orbit', look: [14, -120, 120, Math.PI - 0.25, 0.42] },
      arrival: { name: 'L’arrivée', mode: 'drive', at: [...ARRIVAL.beside(170, -2.7), ARRIVAL.heading(170)] },
    },
    pieces,
    way, steps,
  };
}
