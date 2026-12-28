import * as THREE from 'three';
import { box, archway, carve, prism, type Shape } from '../architecture/clay/sdf';
import { bridge, fountain, kerb, STONE, stone, stairs } from '../architecture/clay/masonry';
import { Path } from '../architecture/clay/sdf';
import { Builder, type P3 } from '../architecture/mesh';
import type { Lay } from '../architecture/ground';
import { fbm, smoothstep } from '../noise';
import { banner, climber, foliage, HUE, sail, lantern, main, pot, timber, valve } from './fittings';
import { BRANCH, BRIDGE, CANAL, CLIMB, climbWall, COVERED, FALLS, floorLevel, SEATS, SQUARE, streetLevel, WAY, waterLevel } from './plan';
import { wares } from './wares';

/** From the street to the town. */
export const spot = (s: number, off: number, y = floorLevel(s, off)): P3 => { const [x, z] = WAY.beside(s, off); return [x, y, z]; };
/** Draws in the frame of the street: x to its left, z along it. */
export const on = (b: Builder, s: number, off: number, draw: () => void, turn = 0, up = 0): void => b.at(spot(s, off, floorLevel(s, off) + up), WAY.heading(s) + turn, draw);
const run = (s0: number, s1: number, off: number, y: (s: number) => number = streetLevel): Path => { const n = Math.max(2, Math.ceil((s1 - s0) / 0.5)); return new Path(Array.from({ length: n + 1 }, (_, k) => { const s = s0 + ((s1 - s0) * k) / n; return spot(s, off, y(s)); })); };
const END = 122;

/** Everything of the street that is not a house, in a few parts that are drawn apart. */
export const STREET: Record<string, (b: Builder) => void> = {
  // --- The canal: its walls, its kerbs, its falls
  canal(b) {
    const open: [number, number][] = [[-1, COVERED[0]], [COVERED[1], END + 26]];
    for (const [s0, s1] of open) {
      for (const off of [CANAL.near, CANAL.far]) {
        // On the side of the elders, steps go down into the water instead.
        const parts: [number, number][] = off === CANAL.far && s0 > 20 ? [[s0, SEATS.get('repose')!.s0], [SEATS.get('repose')!.s1, s1]] : off === CANAL.near && s0 > 20 ? [[s0, BRANCH.s0], [BRANCH.s1, s1]] : [[s0, s1]];
        for (const [a, c] of parts) {
          kerb(b, run(a, c, off + (off === CANAL.near ? 0.12 : -0.12), (s) => streetLevel(s) + 0.0), { wide: 0.42, h: 0.13, each: 0.78 });
          const side = off === CANAL.near ? -1 : 1;
          for (let s = a; s < c - 0.2; s += 0.84) for (let row = 0; row < 2; row++) { const at = Math.min(c - 0.42, s + 0.42 + (row % 2) * 0.3), y = streetLevel(at) - 0.42 - row * 0.44; b.at(spot(at, off + side * -0.06, y), WAY.heading(at) + Math.PI / 2, () => b.stamp(`canal stone ${Math.floor(b.random() * 5)}`, (one) => stone(one, 0.82, 0.42, 0.34, { ...STONE, color: 0xb99a72, wear: 0.2 }, { bites: 1, deep: 0.05, cell: 0.13 }, { error: 0.016 }))); }
        }
      }
    }
    for (const s of FALLS) if (s < END + 20) {
      const y = waterLevel(s + 0.5), low = waterLevel(s - 0.5);
      for (let k = 0; k < 4; k++) b.at(spot(s, CANAL.near - 0.42 - k * 0.83, y - 0.2), WAY.heading(s), () => stone(b, 0.8, 0.34, 0.6, { ...STONE, color: 0xc7a677, wear: 0.15 }, { round: 0.09, bites: 5 }));
      b.sheet((u, v) => { const off = CANAL.near - 0.12 - u * (CANAL.near - CANAL.far - 0.24), t = v * 1.2, p = spot(s - 0.3 - 0.36 * Math.sqrt(Math.max(0, t)) + 0.03 * Math.sin(u * 40), off, 0); return [p[0], y + 0.02 - (y - low + 0.05) * Math.min(1, t) ** 1.8, p[2]]; }, 18, 7, 0.03, { color: 0xbfe9ea, kind: 'water', ghost: true });
    }
  },
  // --- The branch and its bridge, before the bakery
  bridge(b) {
    b.at(spot(BRIDGE.s, BRIDGE.off, streetLevel(BRIDGE.s) - 0.02), WAY.heading(BRIDGE.s) - Math.PI / 2, () => bridge(b, BRIDGE.long, BRIDGE.wide, { rise: BRIDGE.rise, turn: 0.32, span: 2.1, deep: 1.3 }));
    for (const s of [BRANCH.s0, BRANCH.s1]) for (const [from, to] of [[1.0, 0.2], [3.8, BRANCH.to]]) {
      if (from < to) { const n = 12, line = Array.from({ length: n + 1 }, (_, k) => spot(s + (s === BRANCH.s0 ? -0.1 : 0.1), from + ((to - from) * k) / n, streetLevel(s))); kerb(b, new Path(line), { wide: 0.36, h: 0.12 }); }
      for (let off = 0.2; off < BRANCH.to; off += 0.84) for (let row = 0; row < 2; row++) b.at(spot(s, off + 0.4 + (row % 2) * 0.3, streetLevel(s) - 0.44 - row * 0.44), WAY.heading(s), () => b.stamp(`canal stone ${Math.floor(b.random() * 5)}`, (one) => stone(one, 0.82, 0.42, 0.34, { ...STONE, color: 0xb99a72, wear: 0.2 }, { bites: 1, deep: 0.05, cell: 0.13 }, { error: 0.016 })));
    }
    // The road goes over it on four long slabs.
    for (let k = 0; k < 6; k++) b.at(spot((BRANCH.s0 + BRANCH.s1) / 2, 0.55 - k * 0.8, streetLevel(BRIDGE.s) - 0.24), WAY.heading(BRIDGE.s), () => stone(b, 0.78, 0.26, 2.5, { color: 0xb58e78, kind: 'stone', wear: 0.12 }, { round: 0.04, bites: 5, deep: 0.05 }));
  },
  // --- Plates over the canal: they go « toc-toc » under the wheels
  plates(b) {
    for (let s = COVERED[0]; s < COVERED[1] - 0.3; s += 1.02) b.at(spot(s + 0.5, CANAL.near + 0.75, streetLevel(s + 0.5) + 0.012), WAY.heading(s), () => {
      b.box(1.7, 0.035, 0.98, { color: 0x6d5a50, kind: 'metal', wear: b.between(0.2, 0.6), bevel: 0.01 });
      for (const x of [-0.7, 0.7]) for (const z of [-0.36, 0.36]) b.at([x, 0.018, z], 0, () => b.lathe([[0.035, 0], [0.028, 0.014], [0, 0.018]], 7, { color: HUE.iron, kind: 'metal', ghost: true, fine: true }));
      for (let k = 0; k < 5; k++) b.at([-0.5 + k * 0.25, 0.02, 0], 0, () => b.box(0.05, 0.012, 0.6, { color: 0x7d685a, kind: 'metal', ghost: true, fine: true }));
    }, b.between(-0.006, 0.006), b.between(-0.012, 0.012));
  },
  // --- What the feet and the wheels meet
  things(b) {
    // The great main of the street: out of the gate, over the passage, from bracket to bracket.
    const line = (s: number, off: number, y: number): P3 => spot(s, off, streetLevel(s) + y);
    main(b, [line(22.8, 5.1, 3.7), line(29.6, 4.75, 3.7), line(29.6, 4.75, 2.9), line(31.4, 4.6, 2.9)], 0.17, { every: 3 });
    b.at(line(27.4, 4.9, 3.7), WAY.heading(27.4) - Math.PI / 2, () => valve(b, 0.3, 0.3));
    for (const [s, off] of [[45.6, 3.9], [57, 3.5], [86.5, 6.6], [106, 3.8], [120.5, 5.2]]) on(b, s, off, () => post(b));
    // Foot bridges to the doors of the right side: two planks, or one stone.
    for (const [s, wide] of [[46.6, 1.1], [54, 1.0], [60.6, 0.9], [68, 2.2], [79, 2.2], [88, 1.6], [98, 1.6], [109.6, 1.2]]) on(b, s, CANAL.axis, () => { for (let k = 0; k < Math.round(wide / 0.3); k++) b.at([0, 0.09, (k + 0.5) * 0.3 - wide / 2], 0, () => timber(b, [-1.95, 0, 0], [1.95, 0, 0], 0.27, 0.1, { color: 0x8b6a4a, kind: 'wood', wear: 0.3 })); for (const z of [-wide / 2 - 0.05, wide / 2 + 0.05]) timber(b, [-1.9, -0.06, z], [1.9, -0.06, z], 0.12, 0.16, { color: HUE.dark, kind: 'wood', ghost: true }); });
    // From the square up to the market.
    on(b, 82.05, -10.4, () => stairs(b, 4, 2.6, { rise: 0.24, go: 0.34, wall: 0 }), Math.PI);
    for (const [s, off, r] of [[41.2, 4.9, 0.3], [41.9, 5.3, 0.2], [62.6, 4.3, 0.26], [100.9, 5.6, 0.3], [43.2, -3.0, 0.24], [64.2, -3.0, 0.28], [64.9, -3.05, 0.2], [82.6, -3.0, 0.3], [122.4, 6.6, 0.34]]) on(b, s, off, () => pot(b, r, r * 1.75, b.pick([HUE.tile, 0x9c5a3a, HUE.water]), b.pick(['agave', 'herb', 'flower'] as const)), b.random() * 6);
  },
  // --- The alley of twenty-two steps between the depot and the post
  alley(b) {
    on(b, 50.6, 6.4, () => stairs(b, 22, 2.6, { rise: 0.17, go: 0.34, wall: 2, foot: { h: 0.35, look: { color: HUE.foot } }, look: { color: HUE.cream } }), -Math.PI / 2);
    on(b, 49.2, 13.5, () => climber(b, [[0, 0.2, 0], [0.2, 1.8, 0.1], [0, 3, 0.2]], { flower: 0.6, r: 0.4 }), -Math.PI / 2);
  },
};
Object.assign(STREET, {
  // --- What the shops and the people put out
  wares,
  // --- What is stretched and what grows over the street: its shade falls on the paving all day
  shade(b: Builder) {
    const up = (s: number, off: number, y: number): P3 => spot(s, off, streetLevel(s) + y), rope = (a: P3, c: P3, sag: number) => Array.from({ length: 17 }, (_, k): P3 => { const t = k / 16; return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t]; });
    const hemp = { color: 0x8f7350, kind: 'cloth', ghost: true } as const;
    // Over the covered passage: three cloths, none of them level, a gap of sky between them.
    for (const [corners, color, sag] of [
      [[[10.6, 6.3, 5.3], [14.4, 6.2, 4.7], [14.0, -4.5, 3.9], [10.9, -4.5, 4.4]], HUE.ivory, 0.55], [[[15.3, 6.3, 5.6], [19.3, 6.4, 5.0], [18.6, -4.7, 3.7], [15.7, -4.5, 4.2]], HUE.red, 0.7], [[[20.2, 6.2, 4.8], [23.4, 4.9, 5.7], [24.3, -4.8, 4.1], [20.7, -4.8, 3.7]], 0xd9a24a, 0.5],
    ] as const) {
      const four = corners.map(([s, off, y]) => up(s, off, y)) as [P3, P3, P3, P3];
      sail(b, four, color, sag);
      for (const [a, c] of [[0, 3], [1, 2]]) b.tube(rope(four[a], four[c], 0.02), 0.022, 5, hemp);
    }
    // Strings of petals and lanterns, from house to house.
    for (const [s, left, high, right, low] of [[42.6, 5.6, 5.2, -8.4, 4.2], [58.4, 4.9, 6.2, -8.6, 3.9], [101.4, 5.6, 5.6, -8.4, 4.8], [114, 6.8, 5.2, -8.2, 5]] as const) {
      const line = rope(up(s, left, high), up(s + 1.4, right, low), 0.8);
      b.tube(line, 0.016, 5, hemp);
      for (let k = 1; k < 16; k++) {
        const [x, y, z] = line[k];
        if (k % 5 === 3) { b.at([x, y, z], b.random() * 3, () => lantern(b, 0.12, 0.9, 1, 6)); continue; }
        const color = [HUE.red, HUE.ivory, 0xd9a24a, HUE.water][k % 4], lean = b.between(-0.25, 0.25);
        b.at([x, y, z], WAY.heading(s), () => b.sheet((u, v) => { const w = 0.17 * Math.sin(Math.PI * Math.min(1, 0.35 + v * 0.65)) ** 0.7; return [(u - 0.5) * 2 * w, -0.4 * v, lean * v * v * 0.5 + 0.03 * Math.sin(u * 5)]; }, 3, 5, 0.012, { color, kind: 'cloth', ghost: true }));
      }
    }
    for (const [s, off, h, r] of [[56.2, -2.75, 4.7, 1.5], [93, -2.8, 4.9, 1.7], [111.5, -2.7, 4.5, 1.45]]) on(b, s, off, () => plane(b, h, r), b.random() * 6);
  },
  // --- A house stands flat in a street that climbs: the stone that holds its threshold
  sills(b: Builder) {
    const look = { color: 0xc9a47c, kind: 'stone', wear: 0.2 } as const;
    for (const [id, { side, off, s0, s1, y }] of SEATS) {
      if (['repose', 'cistern-house', 'barber', 'soils', 'baths'].includes(id)) continue;
      const edge = off - 1.02, flat = () => y - 0.92, deep = id === 'market' ? off + 9 : off + 0.6;
      if (side > 0 || off > 7.8) kerb(b, run(s0 - 0.1, s1 + 0.1, side * edge, flat), { wide: 0.5, h: 0.94, each: 0.9, look });
      for (const s of [s0, s1]) if (Math.abs(streetLevel(s) - y) > 0.12) kerb(b, new Path(Array.from({ length: 9 }, (_, k) => { const [x, , z] = spot(s, side * (edge + ((deep - edge) * k) / 8)); return [x, y - 0.92, z] as P3; })), { wide: 0.5, h: 0.94, each: 0.8, look });
    }
  },
  // --- The square: its fountain, the elder who took root there, his bench and his cup
  square(b: Builder) {
    const middle = (SQUARE.s0 + SQUARE.s1) / 2;
    on(b, middle + 3.6, -15.5, () => { fountain(b, 2.1); b.lamp([0, 1.6, 0], 5, 0.4); });
    on(b, middle - 4.4, -13.6, () => elder(b), Math.PI / 2 + 0.3);
    for (const s of [SQUARE.s0 - 1.2, SQUARE.s1 + 1.2]) {
      const inner = Math.min(SQUARE.s1, Math.max(SQUARE.s0, s)), line = new Path(Array.from({ length: 25 }, (_, k) => spot(s, -13.8 - k * 0.55, floorLevel(inner, -13.8 - k * 0.55)))), long = line.long;
      for (let k = 0; k < Math.round(long / 2.6); k++) b.clay(carve(0.05, box(2.62, 1.7, 0.42, 0.07).at((k + 0.5) * 2.6, -0.4, 0), prism(archway(0.62, 0.72), -1, 1).at((k + 0.5) * 2.6, 0.22, 0)).wobble(0.05, 1.7, k).uneven(0.012, 0.4, k, 2).bend(line), { color: HUE.pale, wear: 0.2 }, { cell: 0.085, error: 0.01, zones: [{ in: box(60, 0.5, 60).at(0, -0.6, 0), look: { color: HUE.foot } }] });
      kerb(b, new Path(Array.from({ length: 25 }, (_, k) => { const off = -13.8 - k * 0.55, [x, y, z] = spot(s, off, floorLevel(inner, off)); return [x, y + 1.24, z] as P3; })), { wide: 0.56, h: 0.13, each: 0.7, look: { color: HUE.foot, kind: 'terracotta', wear: 0.12 } });
      on(b, s, -15, () => foliage(b, [{ at: [0, 1.5, 0], r: 0.5 }, { at: [0.5, 1.4, 0.1], r: 0.4 }, { at: [-0.6, 1.3, 0.1], r: 0.42 }], { flower: 0.5 }));
    }
    for (const [ds, off, r] of [[-7.4, -9.2, 0.34], [-7.9, -9.9, 0.22], [7.6, -10.4, 0.36], [-7.2, -20.4, 0.4], [7.2, -21, 0.32]]) on(b, middle + ds, off, () => pot(b, r, r * 1.7, b.pick([HUE.tile, HUE.water, 0x9c5a3a]), b.pick(['agave', 'flower', 'herb'] as const)), b.random() * 6);
    for (const [ds, off] of [[-8.2, -8.4], [8.4, -9]]) on(b, middle + ds, off, () => post(b), Math.PI);
  },
  // --- The climb: walls with niches, three gardens, and the water that comes down by steps
  climb(b: Builder) {
    const { s0, s1, wall: h } = CLIMB, niche = archway(1.5, 1.9);
    for (const side of [1, -1]) {
      const out = climbWall(side), line = run(s0, s1, side * out), count = Math.round(line.long / 5.4), each = line.long / count;
      for (let k = 0; k < count; k++) {
        const stair = k === (side > 0 ? 3 : 6);
        const holes: Shape[] = stair ? [box(2.5, h + 1, 3).at((k + 0.5) * each, 0.02, 0)] : [prism(niche, -0.4, 0.4).at((k + 0.5) * each, 0.35, side > 0 ? 0.55 : -0.55, side > 0 ? 0 : Math.PI)];
        b.clay(carve(0.08, box(each + 0.06, h + 1.3, 1, 0.09).at((k + 0.5) * each, -1, 0), ...holes).wobble(0.07, 2.2, 3).uneven(0.018, 0.5, k, 2).bend(line), { color: side > 0 ? 0xdcb883 : 0xe3c79a, wear: 0.16 }, { cell: 0.12, error: 0.012, bump: 0.1 });
        const at = s0 + ((s1 - s0) * (k + 0.5)) / count, face = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        if (stair) { on(b, at, side * (out - 0.4), () => stairs(b, 17, 2.1, { rise: 0.182, go: 0.31, wall: 2, foot: { h: 0.35, look: { color: HUE.foot } } }), face); continue; }
        on(b, at, side * (out - 0.35), () => {
          if (k % 4 === 1) { b.at([0, 1.15, -0.2], 0, () => lantern(b, 0.1, 1, 1, 6)); }
          else if (k % 4 === 3) b.at([0, 0.36, -0.1], 0, () => pot(b, 0.36, 0.55, HUE.tile, 'agave'));
          if (k % 3 === 0) climber(b, [[-1.6, h + 0.25, -0.1], [-0.9, h - 0.2, 0.12], [-1.1, 1.7, 0.14]], { flower: 0.6, r: 0.42 });
          if (k % 5 === 2) b.at([2.1, h - 0.1, 0.12], 0, () => banner(b, 0.8, 2.2));
        }, face);
      }
      // The gardens lean over the wall, by masses, with bare lengths between them.
      for (const [from, to] of side > 0 ? [[1, 13], [27, 39], [47, 57]] : [[5, 17], [24, 31], [43, 56]]) {
        const lumps: { at: P3; r: number }[] = [];
        for (let s = s0 + from; s < s0 + to; s += 1.15) lumps.push({ at: spot(s, side * (out + b.between(0.1, 1.1)), streetLevel(s) + h + b.between(0.5, 1)), r: b.between(0.55, 0.95) });
        foliage(b, lumps, { flower: from < 20 ? 0.45 : 0.1, leaf: 0.17 });
      }
      kerb(b, run(s0, s1, side * out, (s) => streetLevel(s) + h + 0.28), { wide: 1.12, h: 0.14, each: 0.86, look: { color: HUE.foot, kind: 'terracotta', wear: 0.14 } });
    }
    // Nine basins, one above the other.
    for (let k = 0; k < 9; k++) {
      const s = 152 + k * 3.7, y = streetLevel(s) + 0.12 + k * 0.05;
      b.at(spot(s, -7.4, y), WAY.heading(s), () => {
        b.clay(carve(0.05, box(2.9, 1.5, 3.72, 0.08).at(0, -1.02, 0), box(2.2, 1, 3.0, 0.12).at(0, 0.16, 0), box(1.2, 0.5, 1.2, 0.1).at(0, 0.3, -1.7)).uneven(0.014, 0.4, k, 2), { ...STONE, color: 0xd9bd90 }, { cell: 0.08, error: 0.008 });
        b.sheet((u, v) => [(0.5 - u) * 2.24, 0.36, (v - 0.5) * 3.1], 3, 3, 0.02, { color: 0x2f9fa3, kind: 'water', ghost: true });
        b.sheet((u, v) => [(0.5 - u) * 1.14, 0.38 - 0.42 * Math.max(0, v) ** 1.7, -1.62 - v * 0.42], 5, 6, 0.03, { color: 0xbfe9ea, kind: 'water', ghost: true });
      });
    }
    for (const [s, off] of [[128, 5.6], [139, -8.2], [157, 5.6], [172, 5.6], [187, -9]]) on(b, s, off, () => post(b), off < 0 ? Math.PI : 0);
    for (const [s, off, r] of [[131, -8.1, 0.42], [131.9, -8.2, 0.28], [146.5, 5.8, 0.44], [163, 5.8, 0.36], [180, 5.7, 0.46], [186, 6.6, 0.34]]) on(b, s, off, () => pot(b, r, r * 1.6, b.pick([HUE.tile, HUE.water]), b.pick(['agave', 'flower'] as const)), b.random() * 6);
  },
} satisfies Record<string, (b: Builder) => void>);
/** An old tree who sat down at the crossroads: a shawl about the trunk, a round bench, a cup within reach. */
function elder(b: Builder): void {
  b.tube([[0, -0.3, 0], [0.12, 0.9, 0.05], [-0.1, 2, 0], [0.15, 3.1, 0.1], [0.1, 3.9, 0]], (t) => 0.52 - 0.3 * t + 0.03 * Math.sin(t * 23), 16, { color: 0x6d4c36, kind: 'wood', wear: 0.2 });
  for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.28 + 0.2, r = 1.15 + 0.35 * (k % 2); b.tube([[Math.sin(a) * 0.35, 0.35, Math.cos(a) * 0.35], [Math.sin(a) * 0.8, 0.06, Math.cos(a) * 0.8], [Math.sin(a + 0.2) * r, -0.1, Math.cos(a + 0.2) * r]], (t) => 0.17 - 0.11 * t, 8, { color: 0x6d4c36, kind: 'wood', ghost: true }); }
  const crownAt: { at: P3; r: number }[] = [];
  for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.28 + 0.5, out = 1.5 + 0.7 * (k % 2), up = 4.4 + 0.5 * (k % 3); b.tube([[0.1, 3 + 0.12 * k, 0], [Math.sin(a) * out * 0.5, 3.9, Math.cos(a) * out * 0.5], [Math.sin(a) * out, up, Math.cos(a) * out]], (t) => 0.17 - 0.12 * t, 7, { color: 0x6d4c36, kind: 'wood', ghost: true }); crownAt.push({ at: [Math.sin(a) * out, up + 0.2, Math.cos(a) * out], r: 1.05 }, { at: [Math.sin(a + 0.5) * out * 0.5, up + 0.8, Math.cos(a + 0.5) * out * 0.5], r: 0.95 }); }
  foliage(b, crownAt, { leaf: 0.24, thick: 0.62 });
  b.sheet((u, v) => { const a = u * Math.PI * 2, r = 0.56 + 0.05 * Math.sin(a * 9) * v + 0.1 * v; return [0.03 + Math.sin(a) * r, 2.05 - 0.95 * v - 0.12 * Math.sin(a * 2 + 1) * v, Math.cos(a) * r]; }, 40, 8, 0.03, { color: HUE.water, kind: 'cloth' });
  for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.28; b.at([Math.sin(a) * 1.75, 0, Math.cos(a) * 1.75], a, () => { b.box(1.16, 0.09, 0.46, { color: 0x8b5e3a, kind: 'wood', wear: 0.25, loose: 0.02 }, 0.44); b.box(0.12, 0.42, 0.36, { color: HUE.dark, kind: 'wood' }); }); }
  b.at([1.4, 0.54, 1.0], 0, () => b.lathe([[0.04, 0], [0.055, 0.02], [0.06, 0.09], [0.05, 0.09], [0.045, 0.03], [0, 0.025]], 12, { color: HUE.ivory, kind: 'terracotta', fine: true }));
}
/** A tree of the street: a high crown one passes under, a ring of stones at its foot, polished by those who sit there. */
function plane(b: Builder, h: number, r: number): void {
  const bark = { color: 0x8a6c50, kind: 'wood', wear: 0.25 } as const, clumps: { at: P3; r: number }[] = [];
  b.tube([[0, -0.3, 0], [0.06, h * 0.3, 0.03], [-0.05, h * 0.62, 0], [0, h * 0.8, 0.04]], (t) => 0.2 - 0.09 * t + 0.012 * Math.sin(t * 31), 12, bark);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * 6.283 + b.between(-0.3, 0.3), out = r * b.between(0.7, 1.15), top = h + b.between(-0.1, 0.8), end: P3 = [Math.sin(a) * out, top, Math.cos(a) * out];
    b.tube([[0, h * (0.62 + 0.03 * k), 0], [end[0] * 0.45, h * 0.86, end[2] * 0.45], end], (t) => 0.085 - 0.06 * t, 6, { ...bark, ghost: true });
    clumps.push({ at: end, r: r * b.between(0.42, 0.6) }, { at: [end[0] * 0.5, top + r * 0.35, end[2] * 0.5], r: r * 0.5 });
  }
  foliage(b, clumps, { leaf: 0.2, thick: 0.6 });
  for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.283; b.at([Math.sin(a) * 0.52, -0.05, Math.cos(a) * 0.52], a, () => stone(b, 0.35, 0.26, 0.2, STONE)); }
}
/** A lamp of the street: a stake wound with cloth, on which the old ones lean. */
function post(b: Builder): void {
  timber(b, [0, 0, 0], [0.03, 3.1, 0], 0.13, 0.13);
  b.tube([[0.005, 0.85, 0], [0.01, 1.35, 0]], (t) => 0.105 + 0.012 * Math.sin(t * 40), 9, { color: HUE.red, kind: 'cloth', wear: 0.2, ghost: true });
  timber(b, [0, 2.9, 0], [-0.75, 2.98, 0], 0.08, 0.09); timber(b, [0, 2.45, 0], [-0.4, 2.9, 0], 0.05, 0.06);
  b.at([-0.68, 2.92, 0], 0, () => lantern(b, 0.2, 1.1, 1.1, 8));
}

/** The paving of the street and of its square, in strips that follow it: positions, light, and what lies on it. */
export function streetFloor(): THREE.BufferGeometry {
  const position: number[] = [], normal: number[] = [], lay: number[] = [], index: number[] = [];
  const lines: number[] = [];
  for (let s = -8.5; s < CLIMB.end; s += 0.5) lines.push(s);
  lines.push(BRANCH.s0, BRANCH.s1, SQUARE.s0, SQUARE.s1, COVERED[0], COVERED[1]);
  lines.sort((a, c) => a - c);
  const rows = lines.filter((s, k) => !k || s - lines[k - 1] > 0.02), n = new THREE.Vector3();
  const strip = (from: number, to: number, cells: number, inside: (s: number, off: number) => boolean) => {
    const first = position.length / 3, wide = cells + 1;
    for (const s of rows) for (let k = 0; k <= cells; k++) {
      const off = from + ((to - from) * k) / cells, [x, y, z] = spot(s, off), e = 0.3, a = (floorLevel(s, off - e) - floorLevel(s, off + e)) / (2 * e), c = (floorLevel(s - e, off) - floorLevel(s + e, off)) / (2 * e), { dx, dz } = WAY.at(s);
      n.set(dz * a + dx * c, 1, -dx * a + dz * c).normalize();
      position.push(x, y, z); normal.push(n.x, n.y, n.z);
      lay.push(...laid(s, off).map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255)));
    }
    rows.forEach((s, r) => { if (r + 1 === rows.length) return; for (let k = 0; k < cells; k++) { const m = (s + rows[r + 1]) / 2, off = from + ((to - from) * (k + 0.5)) / cells; if (!inside(m, off)) continue; const p = first + r * wide + k; index.push(p, p + wide, p + 1, p + 1, p + wide, p + wide + 1); } });
  };
  const branch = (s: number) => s > BRANCH.s0 && s < BRANCH.s1, open = (s: number) => s < COVERED[0] || s > COVERED[1];
  strip(CANAL.near, 0.2, 7, (s) => !branch(s) || false);
  const beyond = (s: number, off: number) => s > CLIMB.s0 + 1 && s < CLIMB.s1 - 1 && Math.abs(off) > climbWall(off);
  strip(0.2, 14, 27, (s, off) => !branch(s) && !beyond(s, off));
  strip(CANAL.far, CANAL.near, 6, (s) => !open(s) || s > END + 26 || s < -1);
  strip(-14, CANAL.far, 14, (s, off) => { if (beyond(s, off)) return false; const r = SEATS.get('repose')!; return s < r.s0 || s > r.s1; });
  strip(-SQUARE.deep - 5, -14, 24, (s) => s > SQUARE.s0 - 1.2 && s < SQUARE.s1 + 1.2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('lay', new THREE.BufferAttribute(Uint8Array.from(lay), 4, true));
  g.setIndex(index);
  g.computeBoundingSphere();
  return g;
}
/** Stones in the middle, earth in the yards, damp by the water, sand where the wind leaves it, two ruts. */
function laid(s: number, off: number): Lay {
  const [x, z] = WAY.beside(s, off), wander = fbm(x * 0.12, z * 0.12, 3, 9);
  let front = 99;
  for (const one of SEATS.values()) if (Math.sign(off) === one.side && s > one.s0 - 0.6 && s < one.s1 + 0.6) front = one.off - Math.abs(off);
  const wall = front < 90 ? 1 - smoothstep(0, 1.1, Math.abs(front)) : 0, garage = smoothstep(9, 10.5, s) * (1 - smoothstep(21, 22.5, s)) * smoothstep(4.4, 5.6, off);
  const damp = (s < -1 ? 0 : 1) * Math.max(0, 1 - Math.abs(off - CANAL.near) / 0.9, 1 - Math.abs(off - CANAL.far) / 0.7) * 0.6 * (s > COVERED[1] || s < COVERED[0] ? 1 : 0.2);
  const ruts = 0.75 * Math.max(0, 1 - Math.abs(Math.abs(off + 0.4) - 0.82) / 0.36);
  // Here and there the stones have gone, and nobody put them back.
  const dry = s > 32 && s < 122 ? 1 - smoothstep(0.1, 0.2, Math.abs(off - 1.55 - 0.18 * Math.sin(s * 0.17))) : 0;
  const gone = Math.max(dry, 1 - smoothstep(-6.5, -0.5, s + 2.5 * wander), smoothstep(0.42, 0.62, fbm(x * 0.33 + 40, z * 0.33, 2, 21)) * smoothstep(2.4, 3.2, Math.abs(off)));
  return [1 - Math.max(garage * 0.95, gone * 0.9), Math.max(damp, garage * 0.1), 0.17 + 0.6 * dry + 0.6 * wall * smoothstep(-0.15, 0.35, wander) + 0.45 * Math.max(0, wander), ruts * (1 - garage) + garage * 0.4];
}
/** The water of the canal and of its branch, flat between two falls. */
export function streetWater(b: Builder): void {
  const look = { color: 0x2f9fa3, kind: 'water', ghost: true } as const, edges = [-1, ...FALLS, END + 26];
  for (let k = 0; k + 1 < edges.length; k++) for (let s = edges[k]; s < edges[k + 1]; s += 6) {
    const end = Math.min(edges[k + 1], s + 6);
    if (s >= COVERED[0] && end <= COVERED[1]) continue;
    const far = (t: number) => { const r = SEATS.get('repose')!; return t > r.s0 && t < r.s1 ? CANAL.far - 1.0 : CANAL.far; };
    b.sheet((u, v) => { const t = s + (end - s) * v, p = spot(t, CANAL.near + (far(t) - CANAL.near) * (1 - u), waterLevel(Math.min(t, edges[k + 1] - 0.01))); return p; }, 4, 6, 0.02, look);
  }
  b.sheet((u, v) => spot(BRANCH.s0 + (BRANCH.s1 - BRANCH.s0) * v, CANAL.near + (BRANCH.to - CANAL.near) * u, waterLevel(BRANCH.s0) - 0.01), 10, 2, 0.02, look);
}

/** What stops the feet in the canal and its branch: a bed, ankle-deep, and two banks one climbs by jumping. Never seen. */
export function canalBed(): { position: Float32Array; index: Uint32Array } {
  const position: number[] = [], index: number[] = [], repose = SEATS.get('repose')!;
  const trough = (rows: { near: P3; far: P3; bed: number }[]) => {
    const first = position.length / 3;
    for (const { near, far, bed } of rows) position.push(near[0], near[1] + 0.02, near[2], near[0], bed, near[2], far[0], bed, far[2], far[0], far[1] + 0.02, far[2]);
    for (let r = 0; r + 1 < rows.length; r++) for (let k = 0; k < 3; k++) { const p = first + r * 4 + k; index.push(p, p + 1, p + 4, p + 1, p + 5, p + 4); }
    // Closed at its two ends.
    for (const e of [first, first + (rows.length - 1) * 4]) index.push(e, e + 1, e + 2, e, e + 2, e + 3);
  };
  for (const [s0, s1] of [[-1, COVERED[0]], [COVERED[1], END + 26]]) {
    const stops = new Set<number>([s0, s1]);
    for (let s = Math.ceil(s0); s < s1; s++) stops.add(s);
    for (const f of FALLS) if (f > s0 && f < s1) { stops.add(f - 0.05); stops.add(f + 0.01); }
    trough([...stops].sort((a, c) => a - c).map((s) => ({ near: spot(s, CANAL.near - 0.05), far: spot(s, s > repose.s0 && s < repose.s1 ? CANAL.far - 1.6 : CANAL.far + 0.05), bed: waterLevel(s) - 0.2 })));
  }
  trough(Array.from({ length: 14 }, (_, k) => { const off = CANAL.near + 0.1 + ((BRANCH.to - CANAL.near - 0.1) * k) / 13; return { near: spot(BRANCH.s0, off), far: spot(BRANCH.s1, off), bed: waterLevel(BRANCH.s0) - 0.2 }; }));
  return { position: Float32Array.from(position), index: Uint32Array.from(index) };
}
