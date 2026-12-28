import * as THREE from 'three';
import { bridge, course, kerb, STONE, stone, stairs } from '../architecture/clay/masonry';
import { Path } from '../architecture/clay/sdf';
import { Builder, type P3 } from '../architecture/mesh';
import type { Lay } from '../architecture/ground';
import { fbm, smoothstep } from '../noise';
import { climber, foliage, HUE, sail, lantern, main, pot, timber, valve } from './fittings';
import { BRANCH, BRIDGE, CANAL, CLIMB, climbWall, COVERED, FALLS, floorLevel, SEATS, SQUARE, streetLevel, WAY, waterLevel } from './plan';
import { deadEnd } from './blocks';
import { climb } from './climb';
import { foam, veil } from './ramparts';
import { post, square } from './square';
import { bed, roadside, rut, threshold, TRACK } from './threshold';
import { plane } from './trees';
import { wares } from './wares';

/** From the street to the town. */
export const spot = (s: number, off: number, y = floorLevel(s, off)): P3 => { const [x, z] = WAY.beside(s, off); return [x, y, z]; };
/** Draws in the frame of the street: x to its left, z along it. */
export const on = (b: Builder, s: number, off: number, draw: () => void, turn = 0, up = 0): void => b.at(spot(s, off, floorLevel(s, off) + up), WAY.heading(s) + turn, draw);
export const run = (s0: number, s1: number, off: number, y: (s: number) => number = streetLevel): Path => { const n = Math.max(2, Math.ceil((s1 - s0) / 0.5)); return new Path(Array.from({ length: n + 1 }, (_, k) => { const s = s0 + ((s1 - s0) * k) / n; return spot(s, off, y(s)); })); };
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
          // As high as the water has ever been, the stone is dark, and green on its edge.
          const stops = [a, ...FALLS.filter((f) => f > a && f < c), c];
          for (let k = 0; k + 1 < stops.length; k++) { const n = Math.max(2, Math.round((stops[k + 1] - stops[k]) / 0.4)); b.sheet((u, v) => { const s = Math.min(stops[k + 1] - 0.02, stops[k] + 0.02 + (stops[k + 1] - stops[k] - 0.04) * (side < 0 ? v : 1 - v)); return spot(s, off + side * (0.135 + 0.02 * u + 0.012 * Math.sin(s * 5)), waterLevel(s) - 0.05 + u * (0.17 + 0.05 * Math.sin(s * 2.3) + 0.035 * Math.sin(s * 7.1 + off))); }, 2, n, 0.02, { color: 0x5c5538, kind: 'stone', wear: 0.1, ghost: true }, undefined, (u, v) => (u > 0.9 ? 0x6d7a3a : (Math.round(v * n) % 5 ? 0x59523a : 0x646b3a))); }
          for (let s = a; s < c - 0.2; s += 0.84) for (let row = 0; row < 2; row++) { const at = Math.min(c - 0.42, s + 0.42 + (row % 2) * 0.3), y = streetLevel(at) - 0.42 - row * 0.44; b.at(spot(at, off + side * -0.06, y), WAY.heading(at) + Math.PI / 2, () => b.stamp(`canal stone ${Math.floor(b.random() * 5)}`, (one) => stone(one, 0.82, 0.42, 0.34, { ...STONE, color: 0xb99a72, wear: 0.2 }, { bites: 1, deep: 0.05, cell: 0.13 }, { error: 0.016 }))); }
        }
      }
    }
    for (const s of FALLS) if (s < END + 20) {
      const y = waterLevel(s + 0.5), low = waterLevel(s - 0.5);
      for (let k = 0; k < 4; k++) b.at(spot(s, CANAL.near - 0.42 - k * 0.83, y - 0.2), WAY.heading(s), () => stone(b, 0.8, 0.34, 0.6, { ...STONE, color: 0xc7a677, wear: 0.15 }, { round: 0.09, bites: 5 }));
      b.sheet((u, v) => { const off = CANAL.near - 0.12 - u * (CANAL.near - CANAL.far - 0.24), t = v * 1.2, p = spot(s - 0.3 - 0.36 * Math.sqrt(Math.max(0, t)) + 0.03 * Math.sin(u * 40), off, 0); return [p[0], y + 0.02 - (y - low + 0.05) * Math.min(1, t) ** 1.8, p[2]]; }, 18, 7, 0.03, { color: 0x808080, kind: 'water', wear: 1, ghost: true }, undefined, (u, v) => (Math.round(255 * v) << 16) | (Math.round(200 * Math.abs(2 * u - 1) ** 3) << 8));
      b.at(spot(s - 0.95, CANAL.axis, low + 0.004), WAY.heading(s), () => foam(b, 3.0, 1.3));
    }
    // What the wind has taken from the terraces stops against the lip of each fall, or turns in a corner.
    for (const s of [...FALLS.filter((f) => f < END + 20).map((f) => f + 0.35), 47.4, 61.3, 80.4, 99.1, 110.5, 140.6]) for (let k = 0, off = b.pick([CANAL.near - 0.45, CANAL.far + 0.6]); k < 15; k++) {
      const at = s + b.between(0, 0.9) ** 2, flower = b.random() < 0.6, size = flower ? 0.045 : 0.07;
      b.at(spot(at, off + b.between(-0.3, 0.3) * (k % 4 ? 1 : 4), waterLevel(at) + 0.012), b.random() * 6, () => b.sheet((u, v) => [(u - 0.5) * size * 2 * Math.sin(Math.PI * (0.15 + 0.7 * v)), 0.012 * (2 * u - 1) ** 2, (0.5 - v) * size * 2.4], 2, 3, 0.004, { color: flower ? b.pick([0xc93a78, 0xe06a9a, 0xb52e63]) : b.pick([0xb8872c, 0x8f9a3a, 0xa85a2a]), kind: 'plain', ghost: true }));
    }
  },
  // --- The branch and its bridge, before the bakery
  bridge(b) {
    b.at(spot(BRIDGE.s, BRIDGE.off, streetLevel(BRIDGE.s) - 0.02), WAY.heading(BRIDGE.s) - Math.PI / 2, () => bridge(b, BRIDGE.long, BRIDGE.wide, { rise: BRIDGE.rise, turn: 0.32, span: 2.1, deep: 1.3 }));
    for (const s of [BRANCH.s0, BRANCH.s1]) for (const [from, to] of [[1.0, 0.2], [3.8, BRANCH.to]]) {
      if (from < to) { const n = 12, line = Array.from({ length: n + 1 }, (_, k) => spot(s + (s === BRANCH.s0 ? -0.1 : 0.1), from + ((to - from) * k) / n, streetLevel(s))); kerb(b, new Path(line), { wide: 0.36, h: 0.12 }); }
      for (let off = 0.2; off < BRANCH.to; off += 0.84) for (let row = 0; row < 2; row++) b.at(spot(s, off + 0.4 + (row % 2) * 0.3, streetLevel(s) - 0.44 - row * 0.44), WAY.heading(s), () => b.stamp(`canal stone ${Math.floor(b.random() * 5)}`, (one) => stone(one, 0.82, 0.42, 0.34, { ...STONE, color: 0xb99a72, wear: 0.2 }, { bites: 1, deep: 0.05, cell: 0.13 }, { error: 0.016 })));
    }
    // Where its water comes from: a head of stone, the main of the ring that runs into it, the wheel that shuts it.
    b.at(spot((BRANCH.s0 + BRANCH.s1) / 2, BRANCH.to - 0.15, streetLevel(BRANCH.s0)), WAY.heading(BRANCH.s0) - Math.PI / 2, () => {
      for (const [y, long, deep] of [[-1.3, 2.4, 0.62], [-0.86, 2.4, 0.6], [-0.42, 2.5, 0.6], [0.02, 2.7, 0.62], [0.46, 2.3, 0.56]] as const) b.at([-long / 2, y, -0.2], 0, () => course(b, long, 0.43, deep, { ...STONE, color: 0xcdaa78, wear: 0.15 }, { each: 0.78 }));
      b.at([-1.25, 0.9, -0.2], 0, () => course(b, 2.5, 0.2, 0.74, { ...STONE, color: 0xb9654a, kind: 'terracotta' }, { each: 0.6 }));
      main(b, [[0, 0.12, 0.42], [0, 0.12, -1.5], [0, 1.6, -1.5], [0, 1.6, -4.2], [0, -0.7, -4.2]], 0.27, { every: 3 });
      b.at([0, 0.12, 0.44], 0, () => veil(b, 0.46, streetLevel(BRANCH.s0) + 0.12 - waterLevel(BRANCH.s0), 0.42));
      b.at([0, 1.6, -2.6], 0, () => b.at([0, 0.26, 0], 0, () => valve(b, 0.3, 0.3), -Math.PI / 2));
      foliage(b, [{ at: [-1.15, 1.1, -0.2], r: 0.34 }, { at: [-0.85, 1.05, -0.3], r: 0.26 }], { flower: 0.4, leaf: 0.16 });
    });
    // The road goes over it on four long slabs.
    for (let k = 0; k < 6; k++) b.at(spot((BRANCH.s0 + BRANCH.s1) / 2, 0.55 - k * 0.8, streetLevel(BRIDGE.s) - 0.24), WAY.heading(BRIDGE.s), () => stone(b, 0.78, 0.26, 2.5, { color: 0xb58e78, kind: 'stone', wear: 0.12 }, { round: 0.04, bites: 5, deep: 0.05 }));
  },
  // --- Plates over the canal: they go « toc-toc » under the wheels
  plates(b) {
    let s = COVERED[0];
    for (let k = 0; s < COVERED[1] - 0.35; k++) {
      const long = Math.min(b.between(0.74, 1.24), COVERED[1] - s), mid = s + long / 2, wide = 1.7 + b.between(-0.08, 0.1);
      b.at(spot(mid, CANAL.near + 0.75 + b.between(-0.04, 0.04), streetLevel(mid) + 0.012), WAY.heading(mid) + b.between(-0.035, 0.035), () => {
        // Two of them went to make a roof. Planks do.
        if (k === 4 || k === 11) { const n = Math.round(long / 0.24); for (let i = 0; i < n; i++) b.at([b.between(-0.05, 0.05), 0.02, ((i + 0.5) / n - 0.5) * long], b.between(-0.02, 0.02), () => b.box(wide + b.between(-0.1, 0.12), 0.05, long / n - 0.016, { color: b.pick([0xb08a5e, 0x9c7650, 0xbf9a6c]), kind: 'wood', wear: 0.25, bevel: 0.012, soft: true })); return; }
        const waves = Math.round(long / 0.1), red = k % 5 === 2, lift = k % 6 === 3 ? 0.07 : 0, base = new THREE.Color(red ? 0xa8573f : b.pick([0x8f7a6c, 0x9a8474, 0x86725f])), rust = new THREE.Color(red ? 0x86402e : 0xa8603f), seed = b.random() * 40;
        b.sheet((u, v) => [(0.5 - u) * wide, 0.014 + 0.014 * Math.cos(v * waves * Math.PI * 2) + lift * Math.max(0, u - 0.7) ** 2 * 11 * (1 - v), (v - 0.5) * (long + 0.05)], 8, waves * 6, 0.008, { color: 0xffffff, kind: 'metal', wear: 0.12 }, undefined,
          (u, v) => { const edge = Math.min(u, 1 - u) * 5, spots = fbm(u * 5 + seed, v * 3 + seed, 3, 71) * 0.9 + 0.35; return base.clone().lerp(rust, smoothstep(0.35, 0.8, spots + 0.45 * Math.max(0, 1 - edge))).getHex(); });
        for (const x of [-wide / 2 + 0.1, wide / 2 - 0.1]) for (const z of [-long / 2 + 0.1, long / 2 - 0.1]) b.at([x, 0.026, z], 0, () => b.lathe([[0.034, 0], [0.026, 0.014], [0, 0.018]], 7, { color: HUE.iron, kind: 'metal', ghost: true, fine: true }));
      }, b.between(-0.006, 0.006), b.between(-0.012, 0.012));
      s += long;
    }
    // A timber on each side holds them down and hides their teeth.
    for (const off of [CANAL.near - 0.16, CANAL.near + 1.66]) for (let from = COVERED[0]; from < COVERED[1] - 0.2;) { const length = Math.min(b.between(1.5, 2.3), COVERED[1] - from), mid = from + length / 2; b.at(spot(mid, off + b.between(-0.015, 0.015), streetLevel(mid) - 0.03), WAY.heading(mid), () => b.box(0.2, 0.1, length - 0.02, { color: b.pick([0x8b6a4a, 0x7a5a40, 0x9c7650]), kind: 'wood', wear: 0.3, bevel: 0.02, ghost: true })); from += length; }
  },
  // --- What the feet and the wheels meet
  things(b) {
    // The great main of the street: out of the gate, over the passage, from bracket to bracket.
    const line = (s: number, off: number, y: number): P3 => spot(s, off, streetLevel(s) + y);
    main(b, [line(22.8, 5.1, 3.7), line(29.6, 4.75, 3.7), line(29.6, 4.75, 2.9), line(31.4, 4.6, 2.9)], 0.17, { every: 3 });
    b.at(line(27.4, 4.9, 3.7), WAY.heading(27.4) - Math.PI / 2, () => valve(b, 0.3, 0.3));
    for (const [s, off] of [[45.6, 3.9], [57, 3.5], [86.5, 6.6], [106, 3.8], [120.5, 5.2], [51.5, -2.95], [63.3, -2.95], [76.6, -2.95], [94, -2.95], [113, -2.95]]) on(b, s, off, () => post(b), off < 0 ? Math.PI : 0);
    // Foot bridges to the doors of the right side: two planks, or one stone.
    for (const [s, wide] of [[46.6, 1.1], [54, 1.0], [60.6, 0.9], [68, 2.2], [79, 2.2], [88, 1.6], [98, 1.6], [109.6, 1.2]]) on(b, s, CANAL.axis, () => { for (let k = 0; k < Math.round(wide / 0.3); k++) b.at([0, 0.09, (k + 0.5) * 0.3 - wide / 2], 0, () => timber(b, [-1.95, 0, 0], [1.95, 0, 0], 0.27, 0.1, { color: 0x8b6a4a, kind: 'wood', wear: 0.3 })); for (const z of [-wide / 2 - 0.05, wide / 2 + 0.05]) timber(b, [-1.9, -0.06, z], [1.9, -0.06, z], 0.12, 0.16, { color: HUE.dark, kind: 'wood', ghost: true }); });
    // From the square up to the market.
    on(b, 81.7, -10.4, () => stairs(b, 5, 2.6, { rise: 0.2, go: 0.34, wall: 0 }), Math.PI);
    for (const [s, off, r] of [[41.2, 4.9, 0.3], [62.6, 4.3, 0.26], [100.9, 5.6, 0.3], [43.2, -3.0, 0.24], [64.2, -3.0, 0.28], [82.6, -3.0, 0.3], [122.4, 6.6, 0.34]]) on(b, s, off, () => pot(b, r, r * 1.75, b.pick([HUE.tile, 0x9c5a3a, HUE.water]), b.pick(['agave', 'herb', 'flower'] as const)), b.random() * 6);
  },
  // --- The alley of twenty-two steps between the depot and the post
  alley(b) {
    on(b, 50.6, 6.4, () => stairs(b, 22, 2.6, { rise: 0.17, go: 0.34, wall: 2, foot: { h: 0.35, look: { color: HUE.foot } }, look: { color: HUE.cream } }), -Math.PI / 2);
    on(b, 50.6, 6.4, () => deadEnd(b), -Math.PI / 2);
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
    for (const [s, left, high, right, low] of [[42.6, 5.6, 5.2, -8.4, 4.2], [114, 6.8, 5.2, -8.2, 5]] as const) {
      const line = rope(up(s, left, high), up(s + 1.4, right, low), 0.8);
      b.tube(line, 0.016, 5, hemp);
      for (let k = 1; k < 16; k++) {
        const [x, y, z] = line[k];
        if (k % 5 === 3) { b.at([x, y, z], b.random() * 3, () => lantern(b, 0.12, 0.9, 1, 6)); continue; }
        const color = [HUE.red, HUE.ivory, 0xd9a24a, HUE.water][k % 4], lean = b.between(-0.25, 0.25);
        b.at([x, y, z], WAY.heading(s), () => b.sheet((u, v) => { const w = 0.17 * Math.sin(Math.PI * Math.min(1, 0.35 + v * 0.65)) ** 0.7; return [(u - 0.5) * 2 * w, -0.4 * v, lean * v * v * 0.5 + 0.03 * Math.sin(u * 5)]; }, 3, 5, 0.012, { color, kind: 'cloth', ghost: true }));
      }
    }
    for (const [s, off, h, r] of [[56.2, -2.85, 5.3, 1.15], [98.4, 5.3, 4.9, 1.6], [122.9, 5.5, 4.4, 1.4]]) on(b, s, off, () => plane(b, h, r), b.random() * 6);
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
  square, climb, threshold, roadside,
} satisfies Record<string, (b: Builder) => void>);
/** The paving of the street and of its square, in strips that follow it: positions, light, and what lies on it. */
export function streetFloor(): THREE.BufferGeometry {
  const position: number[] = [], normal: number[] = [], lay: number[] = [], index: number[] = [];
  const lines: number[] = [];
  for (let s = 0.5; s < CLIMB.end; s += 0.5) lines.push(s);
  lines.push(BRANCH.s0, BRANCH.s1, SQUARE.s0, SQUARE.s1, COVERED[0], COVERED[1]);
  lines.sort((a, c) => a - c);
  const town = lines.filter((s, k) => !k || s - lines[k - 1] > 0.02), n = new THREE.Vector3();
  const level = (s: number, off: number) => floorLevel(s, off) + bed(s, off);
  const strip = (from: number, to: number, cells: number, inside: (s: number, off: number) => boolean, rows = town) => {
    const first = position.length / 3, wide = cells + 1;
    for (const s of rows) for (let k = 0; k <= cells; k++) {
      const off = from + ((to - from) * k) / cells, [x, y, z] = spot(s, off, level(s, off)), e = s < 0.6 ? 0.1 : 0.3, a = (level(s, off - e) - level(s, off + e)) / (2 * e), c = (level(s - e, off) - level(s + e, off)) / (2 * e), { dx, dz } = WAY.at(s);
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
  // The way in: finer, for its ruts and the edge of its sand.
  const track: number[] = [], gate: number[] = [];
  for (let s = TRACK.from; s < TRACK.sand; s += 0.6) track.push(s);
  for (let s = TRACK.sand; s < 0.5; s += 0.35) gate.push(s);
  track.push(TRACK.sand); gate.push(0.5);
  strip(-2.4, 3, 36, () => true, track); strip(-TRACK.wide - 0.8, -2.4, 4, () => true, track); strip(3, TRACK.wide + 0.8, 3, () => true, track);
  strip(-2.4, 3, 36, () => true, gate); strip(3, 14, 22, () => true, gate); strip(CANAL.near, -2.4, 3, () => true, gate); strip(CANAL.far, CANAL.near, 7, (s) => s < -1, gate); strip(-14, CANAL.far, 14, () => true, gate);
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
  const oil = garage * smoothstep(0.5, 0.62, fbm(x * 0.6 + 9, z * 0.6, 2, 5));
  const damp = (s < -1 ? 0 : 1) * Math.min(0.56, 0.95 * Math.max(0, 1 - Math.abs(off - CANAL.near) / (1.9 + 1.6 * wander), 1 - Math.abs(off - CANAL.far) / 1.1)) * (s > COVERED[1] || s < COVERED[0] ? 1 : 0.2);
  // Trodden: the middle of the street, a little more where the wheels pass; on the square, the way to the fountain and to the baths.
  const path = Math.max(1 - smoothstep(1.0, 1.75, Math.abs(off - 0.35 + 0.35 * wander)), s > SQUARE.s0 && s < SQUARE.s1 ? smoothstep(-6.8, -7.6, off) * (1 - smoothstep(0.7, 1.5, Math.abs(s - 73.5 + 1.2 * wander))) : 0);
  const ruts = s < 0.6 ? Math.max(0.85 * rut(s, off), 0.5 * path * smoothstep(-6, 0, s)) : 0.52 * path + 0.3 * Math.max(0, 1 - Math.abs(Math.abs(off + 0.4) - 0.82) / 0.36);
  // Here and there the stones have gone, and nobody put them back.
  const dry = s > 1.5 && s < 121.6 ? 1 - smoothstep(0.1, 0.2, Math.abs(off - 1.55 - 0.18 * Math.sin(s * 0.17))) : 0;
  const gone = Math.max(dry, 1 - smoothstep(-10.5, -2.5, s + 6 * fbm(off * 0.24 + 3, s * 0.07, 2, 14)), smoothstep(0.42, 0.62, fbm(x * 0.33 + 40, z * 0.33, 2, 21)) * smoothstep(2.4, 3.2, Math.abs(off)));
  const blown = s < 6 ? smoothstep(-26, -12, s) * (0.3 * (1 - smoothstep(-8, 1, s + 4 * wander)) + smoothstep(0.1, 0.32, bed(s, off))) : 0, loose = s < 0 ? 1 - 0.9 * (1 - smoothstep(-26, -8, s)) : 1;
  return [1 - Math.max(garage * 0.95, gone * 0.9), Math.max(damp, garage * 0.1, oil * 0.5, dry * 0.3), blown + loose * (0.13 + 0.45 * dry + 0.6 * wall * smoothstep(-0.15, 0.35, wander) + 0.45 * Math.max(0, wander)), ruts * (1 - garage) + garage * 0.4];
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
