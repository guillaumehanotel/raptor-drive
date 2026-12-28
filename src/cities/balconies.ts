import { giantAgave, tree, tunnel } from '../architecture/afar';
import { greenhouse, townhouse, type Ground, type Plan } from '../architecture/buildings';
import { board, folk, table } from '../architecture/folk';
import { Builder, rectangle, type P3 } from '../architecture/mesh';
import * as parts from '../architecture/parts';
import { arches, bastion, caveHome, cliff, liftShaft, parasol, stack } from '../architecture/rock';
import { band, conduit, drift, gallery, greatRoot, rubble, TOWN, Way } from '../architecture/street';
import { fbm, smoothstep } from '../noise';
import type { City, Piece } from './city';

const P = parts.PAINT, PALE = [0xe4d1ab, 0xeadec4, 0xd9c49e, 0xe2c9a4, 0xdcb898];
/** m: the street and the bridge, the terraces above, the plateau. The bed of the river is at 0. */
const STREET = 60, UP = [74, 88], TOP = 118, HALF = 12.5;
/** The gorge runs along z and turns away at both ends: one never sees it stop. `d` is measured from its middle. */
const middle = (z: number) => -0.0009 * Math.max(0, z - 190) ** 2 / (1 + Math.max(0, z - 190) / 420) + 0.0011 * Math.max(0, -z - 470) ** 2 / (1 + Math.max(0, -z - 470) / 300);
const between = (v: number, a: number, c: number, soft = 12) => smoothstep(a - soft, a, v) * smoothstep(c + soft, c, v);

/** Down from the plateau by two hairpins, along the street, over the bridge. */
const ROAD = new Way([[156, -620], [150, -480], [146, -330], [143, -250], [128, -222], [113, -250], [110, -330], [108, -400], [95, -428], [82, -402], [76, -350], [64, -290], [66, -230], [79, -180], [80.4, -120], [81, -60], [81.8, -20], [78, -2], [66, 4.4], [50, 4.6], [30, 4.6], [-56, 4.6], [-74, 4.6], [-86, 4.6]], 2);
const LANDED = ROAD.locate(79, -180, 12)!.s, START = 90;
const roadLevel = (s: number) => STREET + (TOP - 1 - STREET) * (1 - smoothstep(-0.25, 1.05, (s - START) / (LANDED - START))) / (1 - smoothstep(-0.25, 1.05, 0));

function land(x: number, z: number): number {
  const d = x - middle(z), side = d > 0 ? 1 : -1, out = Math.abs(d), rough = fbm(x * 0.02, z * 0.02, 3, 9);
  if (out < 74) return 1.6 * rough + 0.0016 * Math.min(out, 50) ** 2 - 1.6 * smoothstep(7, 3, Math.abs(d - 9 * Math.sin(z * 0.022)));
  const foot = (STREET - 0.4) * smoothstep(75, 81, out), plateau = TOP - 0.3 + 5 * (rough - 0.5) * smoothstep(150, 260, out);
  // The town itself: steps cut in the eastern side, a ledge in the western one.
  const town = side > 0 ? between(z, -168, 146) : 0, zig = side > 0 ? smoothstep(-168, -184, z) * smoothstep(-640, -560, z) : 0;
  const ledge = side > 0 ? 3 : 3 + 26 * between(z, -84, 92, 8), sheer = foot + (TOP - STREET) * smoothstep(74 + ledge + 7, 74 + ledge + 17, out);
  const steps = foot + (UP[0] - STREET) * smoothstep(102.5, 104, out) + (UP[1] - UP[0]) * smoothstep(120.5, 122, out) + (TOP - UP[1]) * smoothstep(140, 150, out);
  const slope = foot + (TOP - STREET) * Math.min(1, Math.max(0, (out - 78) / 70)) + 3 * (rough - 0.5);
  let y = sheer + (steps - sheer) * town + (slope - sheer) * zig;
  y += (plateau - y) * smoothstep(152, 175, out);
  if (z < -170 && x > 70 && x < 190) { const near = ROAD.locate(x, z, 20); if (near && near.s > 4) y += (roadLevel(near.s) - 0.3 - y) * (1 - smoothstep(7.5, 13.5, Math.abs(near.off))); }
  return y;
}

interface Spot { w: number; on: Ground | 'gallery' | 'gap'; floors?: number; hue?: number; accent?: number }
const ROW: Spot[] = [
  { w: 9, on: 'home', floors: 3, accent: P.red }, { w: 12, on: 'arcade', floors: 4, accent: P.turquoise }, { w: 9, on: 'garage', floors: 3, accent: P.red }, { w: 26, on: 'gap' }, { w: 10, on: 'bakery', floors: 3, accent: P.red }, { w: 12, on: 'arcade', floors: 4, accent: P.red }, { w: 9, on: 'cafe', floors: 3, accent: P.turquoise }, { w: 8, on: 'home', floors: 4, accent: P.blue }, { w: 9, on: 'post', floors: 3, accent: P.blue }, { w: 30, on: 'gap' },
  { w: 9, on: 'cafe', floors: 3, accent: P.red }, { w: 12, on: 'arcade', floors: 4, accent: P.red }, { w: 9, on: 'shop', floors: 3, accent: P.turquoise }, { w: 8, on: 'home', floors: 4, accent: P.red }, { w: 26, on: 'gap' }, { w: 12, on: 'arcade', floors: 3, accent: P.red }, { w: 9, on: 'home', floors: 3, accent: P.turquoise }, { w: 10, on: 'home', floors: 4, accent: P.red }, { w: 12, on: 'arcade', floors: 4, accent: P.red }, { w: 9, on: 'garage', floors: 3, accent: P.turquoise }, { w: 9, on: 'home', floors: 4, accent: P.red }, { w: 11, on: 'arcade', floors: 3, accent: P.red },
];
const FROM = -150;

export function balconies(seed: number): City {
  /** The rise to the second level runs along its wall: only Pete gets there. */
  const flights: { z: number; y: number; d: number; up: number }[] = [{ z: -118.4, y: STREET, d: 100.4, up: UP[0] - STREET }, { z: 23.6, y: STREET, d: 100.4, up: UP[0] - STREET }, { z: -30, y: UP[0], d: 119, up: UP[1] - UP[0] }];
  const RISE = 0.2, RUN = 0.32, longOf = (up: number) => Math.round(up / RISE) * RUN;

  function pieces(): Piece[] {
    const out: Piece[] = [], make = (n: number, look: Omit<Piece, 'builder'> = {}, far = false) => { const builder = new Builder(far, 0.12).reseed(seed * 31 + n); out.push({ builder, ...look }); return builder; };
    const facing = { east: -Math.PI / 2, west: Math.PI / 2 };

    // --- The rock
    const rocks = [make(1, { far: true }), make(2, {}), make(3, {}), make(4, { far: true })], pick = (z: number) => rocks[z < -190 ? 0 : z < -10 ? 1 : z < 160 ? 2 : 3];
    for (let z = -760; z < 1000; z += 42.5) {
      const b = pick(z + 20).reseed(1000 + z), span: [number, number] = [z, z + 43], mid = z + 21;
      const town = (side: 1 | -1) => (side > 0 ? mid > -170 && mid < 150 : mid > -84 && mid < 92);
      // Under a street the rock stops lower, and masonry takes over.
      const lower = (side: 1 | -1) => (at: number, t: number) => middle(at) + side * ((town(side) ? (t > 0.77 ? 77 : 45 + 26 * (t / 0.77) ** 1.3) : 45 + 29 * t ** 1.3) + 3 * Math.sin(at * 0.05 + side) * (1 - t));
      for (const side of [-1, 1] as const) {
        cliff(b, side, span, [-3, STREET - 0.45], lower(side), { beds: 10, deep: 12 });
        const ledge = side > 0 ? 3 : mid > -84 && mid < 92 ? 29 : 3;
        if (side < 0 || mid > 150 || mid < -640) cliff(b, side, span, [STREET - 0.6, TOP], (at, t) => middle(at) + side * (74 + ledge + 15 * t ** 1.2), { beds: 9, deep: 14 });
        else if (mid > -190) cliff(b, side, span, [UP[1] - 1, TOP + 6], (at, t) => 137 + 9 * t, { beds: 6, deep: 14 });
      }
    }
    // Buttresses where one kind of slope meets the other.
    for (const [x, z, r, y, h] of [[118, 158, 24, 56, 72], [122, -182, 13, 58, 50], [-92, -96, 17, 56, 66], [-92, 104, 17, 56, 66], [205, -90, 34, TOP - 4, 46], [250, 60, 46, TOP - 4, 70], [-190, 40, 40, TOP - 4, 56], [-230, -190, 60, TOP - 4, 84], [-170, 330, 50, TOP - 4, 60], [230, -420, 40, TOP - 4, 50], [-260, 700, 90, TOP - 4, 90], [-60, 760, 60, TOP - 6, 70]]) { const b = pick(z).reseed(x * 7 + z); b.at([x, y, z], 0, () => stack(b, r, h, { beds: Math.round(h / 8), lean: 0.26 })); }

    // --- The bridge
    const bridge = make(10, { shade: true }), bridgeFar = make(11, { shade: true }, true), alive = make(12, { when: 'alive', shade: true }), ruin = make(13, { when: 'ruin', shade: true });
    bridge.at([0, STREET, 0], 0, () => arches(bridge, 154, HALF * 2, 3, STREET + 3, { pier: 12, crown: 7 }));
    const deck = (x0: number, x1: number, z0: number, z1: number, up: number, color: number, wear = 0.05) => bridge.at([(x0 + x1) / 2, STREET - 0.3, (z0 + z1) / 2], 0, () => bridge.box(x1 - x0, 0.3 + up, z1 - z0, { color, kind: 'stone', bevel: 0.03, wear }));
    deck(-77, 77, 0.6, 8.6, 0.02, TOWN.road, 0.1); deck(-77, 77, 8.6, HALF - 0.4, 0.17, TOWN.walk); deck(-77, 73.4, -HALF + 0.4, 0.6, 0.17, TOWN.walk);
    for (const z of [8.6, 0.6]) bridge.at([0, STREET, z], 0, () => bridge.box(154, 0.19, 0.24, { color: TOWN.curb, kind: 'stone', bevel: 0.03, ghost: true }));
    for (let x = -70; x < 70; x += 5) bridge.at([x, STREET + 0.02, 4.6], 0, () => bridge.box(0.05, 0.012, 7.9, { color: TOWN.seam, kind: 'plain', ghost: true, fine: true, bevel: 0 }));
    // Parapets, pierced, and lower where one looks out.
    const guard = (b: Builder, x0: number, x1: number, z: number) => { const n = Math.max(1, Math.round((x1 - x0) / 7)), w = (x1 - x0) / n; for (let k = 0; k < n; k++) b.at([x0 + (k + 0.5) * w, STREET, z - 0.2], 0, () => b.slab(rectangle(w + 0.02, 1.15, 0, 0, 0.58), 0.4, { color: P.cream, wear: 0.15 }, [rectangle(w * 0.27, 0.46, 0.2, -w * 0.23, 0.66), rectangle(w * 0.27, 0.46, 0.2, w * 0.23, 0.66)])); };
    guard(bridge, -76, -44, HALF - 0.2); guard(bridge, -36, 76, HALF - 0.2); guard(bridge, -76, 74, -HALF + 0.2);
    const kinds: Ground[] = ['cafe', 'arcade', 'shop', 'home', 'bakery', 'arcade', 'garage', 'home', 'cafe', 'arcade'];
    let x = -66, n = 0;
    while (x < 58) {
      const w = bridge.between(8.6, 12.4), hue = PALE[n % 5], accent = [P.red, P.red, P.turquoise, P.red, P.blue][(n * 2) % 5], floors = [2, 3, 2, 4, 2, 3, 2, 3, 2][n % 9], again = Math.floor(bridge.random() * 1e6), plan = (seedOf: number): Plan => ({ w: w - 0.04, d: 4.4, floors, high: 3, hue, accent, open: 0.8, step: 0.5, seed: seed * 50 + seedOf + n * 9 });
      if (n === 3 || n === 7) { // a gap to look through, under a parasol
        bridge.at([x + 4, STREET + 0.17, -6.4], 0, () => parasol(bridge, n === 3 ? 11 : 8.5, n === 3 ? 6.4 : 5, n === 3 ? P.gold : P.turquoise)); bridge.at([x + 4, STREET + 0.17, -9.4], Math.PI, () => parts.rootBath(bridge, 3.2));
        x += 8; n++; bridge.reseed(again); continue;
      }
      bridge.at([x + w / 2, STREET + 0.17, -1.4], 0, () => townhouse(bridge, plan(0), kinds[n % kinds.length]));
      bridgeFar.at([x + w / 2, STREET + 0.17, -10.2], Math.PI, () => { townhouse(bridgeFar, { ...plan(4), accent: P.red }, 'home'); if (n % 3 === 1) bridgeFar.at([0, 3 * 1.32 + 3 * (floors - 1) + 0.3, -1.4], 0, () => parts.wing(bridgeFar, w * 0.8, 3.6, 1.5, P.red)); });
      if (n % 3 === 2) bridge.at([x + w / 2, STREET + 4.5, -10.24], Math.PI, () => parts.mark(bridge, 'fan', 1.5, P.red));
      x += w; n++; bridge.reseed(again);
    }
    for (let k = 0; k < 7; k++) bridge.at([-63 + k * 21, STREET + 0.17, 11.6], Math.PI, () => parts.lantern(bridge, 4.6, 1.35));
    for (let k = 0; k < 6; k++) bridge.at([-52 + k * 21, STREET + 0.17, 11.4], Math.PI, () => { if (k % 2) parts.rootBath(bridge, 3); else parts.bed(bridge, 4, 0.6, 0); });
    for (let k = 0; k < 16; k++) { const s = k % 2 ? 1 : -1; parts.vines(alive, [alive.between(-60, 58), STREET - 0.2, s * (HALF + 0.05)], alive.between(1.6, 4.5), alive.between(4, 15), 0.6); }
    for (let k = 0; k < 6; k++) parts.garland(alive, [-60 + k * 21, STREET + 4.6, 11.2], [-54 + k * 21, STREET + 4.2, -1.3], 0.9, 0.4);
    bridge.tube([[-75, STREET - 4.8, HALF + 0.9], [75, STREET - 4.8, HALF + 0.9]], 0.55, 12, { color: P.blue, kind: 'metal', wear: 0.15 });
    for (let k = 0; k < 26; k++) bridge.tube([[-74 + k * 5.9, STREET - 4.8, HALF + 0.9], [-73.7 + k * 5.9, STREET - 4.8, HALF + 0.9]], 0.68, 12, { color: P.rust, kind: 'metal', ghost: true });

    // --- The street on the eastern ledge
    const east = make(20, { shade: true }), eastSouth = make(21, { shade: true }), half = (z: number) => (z < 0 ? east : eastSouth), eastAlive = make(22, { when: 'alive', shade: true }), eastRuin = make(23, { when: 'ruin', shade: true });
    const floor = (b: Builder, d0: number, d1: number, z0: number, z1: number, y: number, color: number, wear = 0.05) => b.at([(d0 + d1) / 2, y - 0.7, (z0 + z1) / 2], 0, () => b.box(d1 - d0, 0.7, z1 - z0, { color, kind: 'stone', bevel: 0.03, wear }));
    for (const [b, z0, z1] of [[east, -176, 0], [eastSouth, 0, 148]] as const) { floor(b, 73.6, 84.4, z0, z1, STREET + 0.02, TOWN.road, 0.1); floor(b, 84.4, 103, z0, z1, STREET + 0.17, TOWN.walk); for (let z = z0 + 2; z < z1; z += 2.4) b.at([87, STREET + 0.17, z], 0, () => b.box(5, 0.012, 0.045, { color: TOWN.seam, kind: 'plain', ghost: true, fine: true, bevel: 0 })); }
    // Its front over the void: a rampart with niches, one of them painted.
    for (let z = -172, k = 0; z < 144; z += 26, k++) if (Math.abs(z + 13) > 22) { const b = half(z), h = k % 3 === 1 ? 17 : 12.5; b.at([73.4, STREET - h + 0.1, z + 13], facing.east, () => bastion(b, 26, h, { fan: k % 3 === 1, hue: PALE[k % 2] })); }
    for (let z = -174; z < 144; z += 7) if (z + 7 < -HALF + 1 || z > HALF - 1) { const b = half(z); b.at([73.7, STREET, z + 3.5], Math.PI / 2, () => b.slab(rectangle(7.02, 1.15, 0, 0, 0.58), 0.4, { color: P.cream, wear: 0.15 }, [rectangle(1.9, 0.46, 0.2, -1.6, 0.66), rectangle(1.9, 0.46, 0.2, 1.6, 0.66)])); }
    let z = FROM, squares = 0;
    const doors: { on: Spot['on']; z: number }[] = [], door = (kind: Spot['on'], nth = 0) => doors.filter(({ on }) => on === kind)[nth]?.z ?? 40;
    for (const [k, one] of ROW.entries()) {
      const b = half(z), mid = z + one.w / 2;
      z += one.w;
      doors.push({ on: one.on, z: mid });
      if (one.on === 'gap') {
        if (squares === 0) b.at([92.6, STREET + 0.17, mid + 5], 0, () => parasol(b, 11, 5.6, P.gold));
        if (squares === 1) { b.at([96, STREET + 0.17, mid], 0, () => parasol(b, 13, 8.5, P.turquoise)); for (const s of [-1, 1]) b.at([89.4, STREET + 0.17, mid + s * 9], facing.east, () => parts.rootBath(b, 3.2)); }
        squares++;
        b.at([102.2, STREET, mid], facing.east, () => bastion(b, one.w + 1, UP[0] - STREET, { niches: 1 + Math.round(one.w / 14), hue: PALE[1] }));
        continue;
      }
      b.at([90, STREET + 0.17, mid], facing.east, () => townhouse(b, { w: one.w - 0.04, d: 11.6, floors: one.floors ?? 3, high: 3.05, hue: one.hue ?? PALE[k % 5], accent: one.accent ?? P.red, open: 0.8, step: 1.7, seed: seed * 90 + k * 5 }, one.on as Ground));
    }
    for (let at = -160; at < 140; at += 19) if (Math.abs(at) > 18) half(at).at([85.2, STREET + 0.17, at], facing.east, () => parts.lantern(half(at), 4.6, 1.35));
    for (let at = -150; at < 136; at += 26) { const b = half(at); b.tube([[89.7, STREET + 4.35, at], [89.7, STREET + 4.35, Math.min(136, at + 26)]], 0.15, 10, { color: P.blue, kind: 'metal', wear: 0.08 }); }

    // --- The two terraces over it, for those who walk
    const upper = make(30, { shade: true }, true), upperEnd = make(31, {}, true);
    for (const [level, d0, d1, front, back] of [[0, 102.2, 122, 108.5, UP[0]], [1, 120.2, 141, 126.5, UP[1]]] as const) {
      for (let at = -166; at < 144; at += 31) { const b = at < 0 ? upper : upperEnd; floor(b, d0, d1, at, at + 31, back + 0.12, TOWN.walk); for (let t = at; t < at + 30; t += 3.1) if (!flights.some((one) => one.y + one.up === back && Math.abs(one.z + longOf(one.up) + 1 - t - 1.55) < 2.6)) b.at([d0 + 0.3, back + 0.12, t + 1.55], Math.PI / 2, () => parts.railing(b, 3.1, 1, P.sea)); if (level) b.at([d0, UP[0], at + 15.5], facing.east, () => bastion(b, 31.1, UP[1] - UP[0], { niches: 4, hue: PALE[(at + 170) % 2 ? 0 : 2] })); }
      for (let at = -158 + level * 9; at < 134;) {
        if (!level && at > -44 && at < -5) { at = -5; continue; }
        const b = at < 0 ? upper : upperEnd, w = b.between(8, 13), again = Math.floor(b.random() * 1e6), what = b.random(), center = at + w / 2;
        if (what < 0.13) b.at([front + 5, back + 0.12, at + 6], 0, () => parasol(b, b.between(8, 12), b.between(4.6, 6.6), b.pick([P.turquoise, P.gold, P.turquoise])));
        else if (what < 0.21) { b.at([front + 5, back + 0.12, at + 8], 0, () => greenhouse(b, 15, 7, 4.6)); at += 6; }
        else if (what < 0.28) for (const s of [0, 1]) b.at([front + 4, back + 0.12, at + 3 + s * 5.4], 0, () => parts.tank(b, 2.1, 5.2, 2.6));
        else b.at([front, back + 0.12, center], facing.east, () => { const high = Math.round(b.between(2, 4)), plan: Plan = { w: w - 0.04, d: b.between(9, 11), floors: high, high: 3.05, hue: b.pick(PALE), accent: b.pick([P.red, P.red, P.turquoise]), open: 0.8, step: b.between(1.4, 2.4), seed: again }; townhouse(b, plan, 'home'); if (again % 3 === 0) b.at([0, 3.05 * 1.32 + 3.05 * (high - 1) - 0.4, -2.5], 0, () => parts.wing(b, w * 0.8, 4, 1.7, P.red)); });
        at += w + (what > 0.8 ? 3 : 0.1);
        b.reseed(again);
      }
    }
    for (const { z: at, y, d, up } of flights) { const b = half(at); b.at([d, y + 0.15, at], Math.PI, () => { parts.stairs(b, 2, up, { color: P.stone, kind: 'stone', ghost: true }, RISE, RUN); const long = longOf(up), slope = Math.atan2(up, long); /* one climbs a ramp: a step at a time would take an age */ b.at([0, up / 2 + 0.06, -long / 2], 0, () => b.stopPlate(2.1, Math.hypot(up, long) + 0.3), slope - Math.PI / 2); b.at([0, up - 0.24, -long - 1], 0, () => b.box(3, 0.3, 2, { color: P.stone, kind: 'stone' })); }); const long = longOf(up); for (const t of [0.9]) b.tube([[d - t, y + 1.1, at], [d - t, y + up + 1.1, at + long]], 0.04, 6, { color: P.rust, kind: 'metal', ghost: true }); for (let k = 0; k <= 12; k++) b.tube([[d - 0.9, y + 0.15 + (up * k) / 12, at + (long * k) / 12], [d - 0.9, y + 1.1 + (up * k) / 12, at + (long * k) / 12]], 0.028, 5, { color: P.rust, kind: 'metal', ghost: true }); }
    // Homes dug in the great wall at the back, and under the street.
    for (const [d, y, at, w] of [[137.4, UP[1] + 11, -120, 9], [138, UP[1] + 11, -84, 7], [138, UP[1] + 13, -40, 10], [137.8, UP[1] + 11, 6, 8], [138, UP[1] + 13, 44, 10], [138, UP[1] + 11, 90, 8]] as const) { const b = at < 0 ? upper : upperEnd; b.at([d, y, at], facing.east, () => caveHome(b, w)); }

    // --- The western ledge, in the shade of its cliff
    const west = make(40, { shade: true }), westFar = make(41, {}, true);
    floor(west, -84.4, -74.4, -80, 88, STREET + 0.02, TOWN.road, 0.1); floor(west, -103, -84.4, -80, 88, STREET + 0.17, TOWN.walk);
    for (let at = -80, k = 0; at < 80; at += 24, k++) if (Math.abs(at + 12) > 18) west.at([-73.4, STREET - 13, at + 12], facing.west, () => bastion(west, 24, 13.1, { fan: k === 1 || k === 5, hue: PALE[k % 2] }));
    for (let at = -80; at < 84; at += 7) if (at + 7 < -HALF + 1 || at > HALF - 1) west.at([-74.6, STREET, at + 3.5], Math.PI / 2, () => west.slab(rectangle(7.02, 1.15, 0, 0, 0.58), 0.4, { color: P.cream, wear: 0.15 }, [rectangle(1.9, 0.46, 0.2, -1.6, 0.66), rectangle(1.9, 0.46, 0.2, 1.6, 0.66)]));
    for (let at = -76, k = 0; at < 76; k++) { const w = west.between(9, 12.5), b = Math.abs(at + 6) < 40 ? west : westFar, again = Math.floor(west.random() * 1e6); if (k !== 6) b.at([-91, STREET + 0.17, at + w / 2], facing.west, () => townhouse(b, { w: w - 0.04, d: 11, floors: 2 + (k % 3), high: 3.05, hue: PALE[(k + 1) % 5], accent: k % 3 ? P.red : P.turquoise, open: 0.8, step: 1.8, seed: again }, (['arcade', 'home', 'cafe', 'garage', 'arcade', 'shop'] as const)[k % 6])); else west.at([-94, STREET + 0.17, at + w / 2], 0, () => parasol(west, 12, 7, P.gold)); at += w; west.reseed(again); }
    for (const [y, at, w] of [[80, -60, 9], [80, -36, 7], [84, -8, 11], [80, 22, 8], [84, 46, 9], [92, -30, 7], [94, 12, 8], [96, 40, 6]] as const) westFar.at([-(103 + 15 * ((y - 60) / 58) ** 1.2 - 1.2), y, at], facing.west, () => caveHome(westFar, w));
    for (const [y, at, w, s] of [[34, -48, 8, 1], [22, -62, 7, 1], [40, -76, 9, 1], [30, 44, 8, 1], [18, 58, 9, 1], [36, 74, 7, 1], [32, -52, 9, -1], [20, -36, 7, -1], [36, -70, 7, -1], [28, 40, 9, -1], [38, 62, 7, -1]] as const) { const d = 45 + 29 * ((y + 3) / 63) ** 1.3 - 1.5; westFar.at([s * d, y, at], s > 0 ? facing.east : facing.west, () => caveHome(westFar, w)); }

    // --- The lift, from the garden of the river up to the bridge
    const lift = make(50, { shade: false });
    lift.at([LIFT[0], 0, LIFT[1]], 0, () => liftShaft(lift, STREET, 3.6));
    lift.at([LIFT[0], STREET - 0.25, HALF + 0.7], 0, () => lift.box(4, 0.42, 3, { color: P.brick, kind: 'metal' }));
    for (const s of [-1, 1]) lift.at([LIFT[0] + s * 1.9, STREET + 0.17, HALF + 0.8], Math.PI / 2, () => parts.railing(lift, 2.4));
    const ground = land(...LIFT);
    lift.at([LIFT[0], ground - 0.6, LIFT[1]], 0, () => lift.box(7, 0.85, 7, { color: P.stone, kind: 'stone', bevel: 0.05 }));

    // --- The aqueduct behind, higher and thinner
    const aqueduct = make(60, {}), wet = make(61, { when: 'alive', solid: false }), AZ = 172, AY = 92;
    aqueduct.at([middle(AZ), AY, AZ], 0, () => { arches(aqueduct, 186, 5, 6, AY + 3, { pier: 5.4, crown: 5, hue: 0xdcc4a0 }); for (const s of [-1, 1]) aqueduct.at([0, 0, s * 2.1], 0, () => aqueduct.box(186, 1.5, 0.6, { color: P.cream, bevel: 0.05 })); });
    wet.at([middle(AZ), AY + 0.9, AZ], 0, () => wet.slabFlat(186, 3.6, { color: TOWN.water, kind: 'water', ghost: true }));
    for (let k = 0; k < 12; k++) parts.vines(wet, [middle(AZ) - 80 + k * 14, AY + 1.4, AZ - 2.5], wet.between(1.4, 4), wet.between(3, 12), 0.5);
    // It overflows in the middle, down to the river.
    wet.sheet((u, v) => [middle(AZ) + (0.5 - u) * (3 + 2 * v), AY + 1 - v * (AY + 0.4), AZ - 2.6 - 7 * Math.sqrt(v)], 6, 18, 0.1, { color: 0xa8dada, kind: 'water', ghost: true });
    wet.sheet((u, v) => { const at = -420 + v * 700, c = middle(at) + 9 * Math.sin(at * 0.022); return [c + (0.5 - u) * 9, 0.0016 * 81 + 0.05, at]; }, 2, 120, 0.05, { color: TOWN.water, kind: 'water', ghost: true });
    const garden = make(62, { when: 'alive', far: true, solid: false });
    for (let k = 0; k < 90; k++) { const at = garden.between(-190, 165), off = garden.pick([-1, 1]) * garden.between(9, 34), c = middle(at) + 9 * Math.sin(at * 0.022) * 0.5 + off; tree(garden, [c, land(c, at), at], garden.between(3, 8)); }
    for (const [px, pz, w, d] of [[-26, -40, 16, 30], [26, -70, 14, 34], [-28, 40, 14, 26], [28, 60, 16, 30], [-24, -110, 18, 34], [28, -140, 14, 30]]) garden.sheet((u, v) => { const gx = px + (0.5 - u) * w, gz = pz + (v - 0.5) * d; return [gx, land(gx, gz) + 0.14, gz]; }, 24, 9, 0.05, { color: 0x7d9450, kind: 'plain', ghost: true }, undefined, (u) => (Math.floor(u * 12) % 2 ? 0x5f7f42 : Math.floor(u * 12) % 4 ? 0x94a058 : 0x8a5f40));
    const river = make(63, { shade: false });
    river.at([24, land(24, 2), 24], 0.2, () => greenhouse(river, 20, 8, 5)); river.at([-22, land(-22, -22), -22], -0.15, () => greenhouse(river, 20, 8, 5));
    for (const [px, pz, size] of [[-16, 62, 9], [20, -34, 7], [-30, -78, 12]]) river.at([px, land(px, pz) - 0.4, pz], px, () => giantAgave(river, size));

    // --- The road down
    const road = make(70), high = (px: number, pz: number) => { const near = ROAD.locate(px, pz, 6); return near ? roadLevel(near.s) : land(px, pz); };
    band(road, ROAD, high, [2, LANDED + 6], [-5.4, 0], [5.4, 0], { color: 0x7a7069, kind: 'stone', wear: 0.12 }, 4);
    for (const side of [-0.16, 0.16]) band(road, ROAD, high, [2, LANDED], [side - 0.07, 0.03], [side + 0.07, 0.03], { color: P.gold, kind: 'plain', ghost: true }, 4);
    for (let s = START; s < LANDED + 4; s += 7) for (const side of [-1, 1]) {
      const m = ROAD.at(s), [px, pz] = ROAD.beside(s, side * 5.7), y = roadLevel(s), under = land(...ROAD.beside(s, side * 9)), drop = Math.min(16, Math.max(1.4, y - under + 1));
      const bend = Math.abs(Math.sin(ROAD.heading(s + 3) - ROAD.heading(s - 3))) * 5.9 / 6 * 7;
      road.at([px, y, pz], ROAD.heading(s) + Math.PI / 2, () => { road.at([0, 0, -0.2], 0, () => road.slab(rectangle(7.06 + bend * 0.8, 1.05 + drop, 0, 0, (1.05 - drop) / 2), 0.4, { color: P.cream, wear: 0.18 }, [rectangle(1.9, 0.44, 0.2, -1.6, 0.6), rectangle(1.9, 0.44, 0.2, 1.6, 0.6), ...(drop > 5 ? [rectangle(4, Math.min(5, drop - 3.2), 1.2, 0, -1.4 - Math.min(5, drop - 3.2) / 2)] : [])])); });
      void m;
    }
    // Where it leaves the rock, it stands on its own feet.
    for (let s = START; s < LANDED; s += 17) { const { x: px, z: pz } = ROAD.at(s), y = roadLevel(s), under = land(px, pz); if (y - under > 6 && px < 74) road.at([px, under - 2, pz], ROAD.heading(s), () => { const tall = y - under + 1; road.box(9, tall, 2.6, { color: P.cream, bevel: 0.12 }); road.box(11, 3.4, 4.4, { color: P.stone, kind: 'stone' }); road.at([0, tall - 2.6, 0], 0, () => road.box(10.8, 1.2, 3.6, { color: P.chalk, bevel: 0.1 })); }); }
    for (const [s, off, size] of [[START + 60, -17, 10], [ROAD.locate(82, -402, 9)!.s + 6, 15, 12]]) { const [px, pz] = ROAD.beside(s, off); road.at([px, land(px, pz) - 0.6, pz], 0.6, () => giantAgave(road, size)); }

    // --- Those who live here
    const say = (d: number, at: number, turn: number, draw: (b: Builder) => void) => { const b = eastAlive; b.at([d, STREET + 0.17, at], turn, () => draw(b)); }, L = facing.east;
    say(87.6, door('bakery') + 1, L + 0.4, (b) => folk(b, 'baker', { gives: 'loaf' })); say(87.4, door('garage') - 1, L - 0.4, (b) => folk(b, 'mechanic', { gives: 'wrench' })); say(87.5, door('cafe') - 1.5, L, (b) => table(b, P.red)); say(87.5, door('cafe') + 1.8, L, (b) => table(b, P.turquoise)); say(88.9, door('cafe'), L, (b) => folk(b, 'leek')); say(86.6, door('bakery') - 3.6, 0, (b) => board(b, 'bread')); say(87.2, door('post'), L + 0.6, (b) => folk(b, 'carrot', { gives: 'parcel' })); say(88.6, door('gap', 1) + 8.4, L, (b) => folk(b, 'potato', { sits: true })); say(86.4, door('gap', 1) - 1, L - 1, (b) => folk(b, 'onion')); say(87.4, door('cafe', 1) + 1, L, (b) => table(b, P.gold)); say(87.2, door('shop') + 1, L + 0.5, (b) => folk(b, 'leek', { gives: 'parcel' }));
    for (const [px, pz, turn, who] of [[-20, 10.6, Math.PI, 'potato'], [-14, 0.1, 0.3, 'baker'], [12, -0.2, -0.4, 'carrot'], [26, 10.4, 2.6, 'onion'], [44, 0, 0.8, 'leek']] as const) alive.at([px, STREET + 0.17, pz], turn, () => folk(alive, who));
    for (const [k, on] of doors.entries()) if (on.on !== 'gap') half(on.z).at([89.3, STREET + 0.17, on.z + 3.6], L, () => parts.pot(half(on.z), [0, 0, 0], 0.5 + 0.1 * (k % 3), k % 2 ? 'agave' : 'cactus'));
    for (const at of [-122, -72, 44, 92]) { parts.garland(eastAlive, [89.8, STREET + 5.6, at], [85.2, STREET + 4.7, at + 9], 0.6, 0.35); parts.vines(eastAlive, [73.2, STREET, at], 0.1, 0.1, 0.1); }
    for (let k = 0; k < 14; k++) eastAlive.at([73.3, STREET + 0.9, eastAlive.between(-165, 138)], L, () => parts.vines(eastAlive, [0, 0, 0], eastAlive.between(1.5, 4), eastAlive.between(3, 11), 0.6));
    // Dry: sand on the ledges, a root that came down from the plateau and holds the bridge.
    for (let k = 0; k < 24; k++) { const at = -160 + k * 12.4; eastRuin.at([89.8, STREET + 0.17, at], L, () => drift(eastRuin, eastRuin.between(4, 9), eastRuin.between(2, 4), eastRuin.between(0.4, 1.2), true)); if (k % 3 === 0) eastRuin.at([80, STREET, at + 5], k, () => drift(eastRuin, eastRuin.between(4, 7), eastRuin.between(3, 6), 0.26)); }
    for (let k = 0; k < 9; k++) ruin.at([-60 + k * 14.6, STREET + 0.16, -1.2], 0, () => drift(ruin, ruin.between(4, 8), ruin.between(1.4, 2.4), ruin.between(0.3, 0.9), true));
    const holds = make(80);
    greatRoot(holds, [[107, UP[0] - 5, -21], [101, UP[0] - 2, -21], [92, STREET + 11, -20], [82, STREET + 8.6, -17], [73, STREET + 2, -14.6], [66, STREET - 12, -14.4], [54, STREET - 26, -13.8], [44, STREET - 44, -14.6], [40, -2, -17]], 1.7, 0.75);
    greatRoot(holds, [[66, STREET - 12, -14.4], [50, STREET - 14, -14.6], [34, STREET - 9, -14], [20, STREET - 5, -13.6], [6, STREET - 7, -13.2]], 0.8, 0.2, 3);
    greatRoot(holds, [[54, STREET - 26, -13.8], [46, STREET - 24, -13.4], [30, STREET - 30, -13.6], [26, STREET - 48, -14.6], [22, -2, -18]], 0.9, 0.6, 3);
    ruin.at([70, STREET, -9], 0.4, () => rubble(ruin, 4, 26)); void conduit; void gallery; void tunnel;
    return out;
  }

  const across = (px: number, pz: number) => Math.abs(pz) < HALF - 0.4 && Math.abs(px) < 77 ? STREET + ((pz > 0.6 && pz < 8.6) || px > 73.4 ? 0.02 : 0.17) : undefined;
  const park = ROAD.locate(80, -96, 10)!.s, come = ROAD.locate(66, -300, 12)!.s;
  return {
    land: { height: land, tint: (px, pz) => { const d = Math.abs(px - middle(pz)); return d < 62 ? [0.42, 0.2, 0.1, 0.5] : [0.3, 0.1, 0.045, 0.55]; }, biome: 5, sight: 1500, cell: 2, surface: (px, pz) => ({ gravel: 0.45, heat: 0.4, rock: Math.abs(px - middle(pz)) > 62 && Math.abs(px - middle(pz)) < 150 ? 0.8 : 0.1 }) },
    box: { x0: -30, x1: 112, z0: -122, z1: 40, top: 92 },
    deck: (px, pz, y) => {
      if (y < STREET - 4) return undefined;
      const bridge = across(px, pz);
      if (bridge !== undefined) return bridge;
      const near = pz < -176 ? ROAD.locate(px, pz, 5.5) : null;
      if (near && near.s < LANDED + 6 && Math.abs(y - roadLevel(near.s)) < (y > 9000 ? Infinity : 4)) return roadLevel(near.s);
      if (px > 74 && px < 101.5 && pz > -177 && pz < 148 && (y < STREET + 2.4 || y > 9000)) return STREET + (px < 84.4 ? 0.02 : 0.17);
      if (px < -74 && px > -102 && pz > -80 && pz < 88 && (y < STREET + 2.4 || y > 9000)) return STREET + (px > -84.4 ? 0.02 : 0.17);
      return undefined;
    },
    lifts: [{ at: LIFT, low: land(...LIFT) + 0.3, high: STREET + 0.17, out: [[LIFT[0] + 3.2, LIFT[1]], [LIFT[0], HALF - 1.6]] }],
    views: {
      arrival: { name: 'L’arrivée', mode: 'drive', at: [...ROAD.beside(come, -2.6), ROAD.heading(come)] },
      street: { name: 'La corniche', mode: 'walk', at: [81, -112, 0.12], car: [81.8, -96, 0] },
      bridge: { name: 'Le pont habité', mode: 'walk', at: [46, 3.6, -Math.PI / 2 - 0.1], car: [81.8, -96, 0] },
      drive: { name: 'Au volant', mode: 'drive', at: [...ROAD.beside(park, -2), ROAD.heading(park)] },
      stairs: { name: 'L’escalier de Pete', mode: 'walk', at: [96, -115.6, 0.9], car: [81.8, -96, 0] },
      terrace: { name: 'La terrasse', mode: 'walk', at: [105.5, -64, 0.3 - Math.PI / 2 + 1.2, UP[0] + 0.12], car: [81.8, -96, 0] },
      river: { name: 'Le jardin du bas', mode: 'walk', at: [-9, -74, 0.02, land(-9, -74)], car: [81.8, -96, 0] },
      above: { name: 'Vue aérienne', mode: 'orbit', look: [6, 0, 215, Math.PI + 0.1, 0.2, STREET - 6] },
    },
    pieces,
    way: ROAD,
    steps: [flights[0].d, STREET + 0.17, flights[0].z - 0.8, 0],
  };
}
const LIFT: [number, number] = [-40, HALF + 4.1];
