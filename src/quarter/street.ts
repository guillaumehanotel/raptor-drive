import * as THREE from 'three';
import { bridge, kerb, STONE, stone, stairs } from '../architecture/clay/masonry';
import { Path } from '../architecture/clay/sdf';
import { Builder, type P3 } from '../architecture/mesh';
import type { Lay } from '../architecture/ground';
import { fbm, smoothstep } from '../noise';
import { climber, HUE, lantern, main, pot, timber, valve } from './fittings';
import { BRANCH, BRIDGE, CANAL, COVERED, FALLS, floorLevel, SEATS, SQUARE, streetLevel, WAY, waterLevel } from './plan';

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
    for (const [s, off, r] of [[41.2, 4.9, 0.3], [41.9, 5.3, 0.2], [62.6, 4.3, 0.26], [100.9, 5.6, 0.3], [43.2, -3.0, 0.24], [64.2, -3.0, 0.28], [64.9, -3.05, 0.2], [82.6, -3.0, 0.3], [122.4, 6.6, 0.34]]) on(b, s, off, () => pot(b, r, r * 1.75, b.pick([HUE.tile, 0x9c5a3a, HUE.water]), b.pick(['agave', 'herb', 'flower'] as const)), b.random() * 6);
  },
  // --- The alley of twenty-two steps between the depot and the post
  alley(b) {
    on(b, 50.6, 6.4, () => stairs(b, 22, 2.6, { rise: 0.17, go: 0.34, wall: 2, foot: { h: 0.35, look: { color: HUE.foot } }, look: { color: HUE.cream } }), -Math.PI / 2);
    on(b, 49.2, 13.5, () => climber(b, [[0, 0.2, 0], [0.2, 1.8, 0.1], [0, 3, 0.2]], { flower: 0.6, r: 0.4 }), -Math.PI / 2);
  },
};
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
  for (let s = -4; s < WAY.length - 4; s += 0.5) lines.push(s);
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
  strip(0.2, 14, 27, (s) => !branch(s));
  strip(CANAL.far, CANAL.near, 6, (s) => !open(s));
  strip(-14, CANAL.far, 14, (s) => { const r = SEATS.get('repose')!; return s < r.s0 || s > r.s1; });
  strip(-SQUARE.deep - 5, -14, 24, (s) => s > SQUARE.s0 - 4 && s < SQUARE.s1 + 4);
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
  const wall = front < 90 ? 1 - smoothstep(0, 1.1, Math.abs(front)) : 0, garage = smoothstep(9, 10.5, s) * (1 - smoothstep(21, 22.5, s)) * smoothstep(4.4, 5.6, off), late = smoothstep(124, 140, s) * smoothstep(4.5, 6, Math.abs(off));
  const damp = Math.max(0, 1 - Math.abs(off - CANAL.near) / 0.9, 1 - Math.abs(off - CANAL.far) / 0.7) * 0.6 * (s > COVERED[1] || s < COVERED[0] ? 1 : 0.2);
  const ruts = 0.35 * Math.max(0, 1 - Math.abs(Math.abs(off + 1) - 0.78) / 0.3);
  return [1 - Math.max(garage, late) * 0.95, Math.max(damp, garage * 0.1), 0.1 + 0.55 * wall * smoothstep(-0.15, 0.35, wander) + 0.25 * Math.max(0, wander), ruts * (1 - garage) + garage * 0.4];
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
