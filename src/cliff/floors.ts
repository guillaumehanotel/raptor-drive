import * as THREE from 'three';
import { floorMaterial } from '../architecture/ground';
import type { Mood } from '../architecture/material';
import { noise } from '../architecture/clay/sdf';
import type { P3 } from '../architecture/mesh';
import { CATWALK_2, CLIMBS, ease, flightAt, LANDINGS, onBridge, onTerrace, TERRACES } from './plan';
import { BANK } from './street';

/** What people have laid under their feet: the paving of the bridge, the beaten earth of the terraces. One drawing. */
export function floors(mood: Mood): THREE.Mesh {
  const position: number[] = [], normal: number[] = [], lay: number[] = [], color: number[] = [], index: number[] = [], own = new THREE.Color(), other = new THREE.Color();
  type Point = { at: P3; lay: [paving: number, damp: number, sand: number, ruts: number]; tone: THREE.Color; off?: boolean; /** Nothing of what touches it is laid. */ cut?: boolean };
  const grid = (nx: number, nz: number, point: (i: number, k: number) => Point): void => {
    const first = position.length / 3, off: boolean[] = [], cut: boolean[] = [];
    for (let k = 0; k <= nz; k++) for (let i = 0; i <= nx; i++) { const { at, lay: l, tone, off: gone = false, cut: open = false } = point(i / nx, k / nz); position.push(...at); normal.push(0, 1, 0); lay.push(...l); color.push(tone.r, tone.g, tone.b); off.push(gone); cut.push(open); }
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const a = k * (nx + 1) + i, all = [a, a + nx + 1, a + 1, a + nx + 2]; if (all.every((v) => off[v]) || all.some((v) => cut[v])) continue; const [p, q, r, s] = all.map((v) => first + v); index.push(p, q, r, r, q, s); }
  };
  // The bridge: slabs darker and more violet than the walls, paler where everybody walks, wet beside the channel, sand at the foot of the houses.
  const X0 = -14, X1 = 121, Z0 = BANK - 0.1, Z1 = 5.3;
  grid(480, 25, (u, v) => {
    const x = X0 + (X1 - X0) * u, z = Z0 + (Z1 - Z0) * v, middle = -1.1 + 0.5 * Math.sin(x * 0.11), worn = Math.exp(-(((z - middle) / 1.1) ** 2)), wet = ease(0.75, 0.05, z - BANK + 0.25 * noise(x * 0.8, 1, 3)) + 0.9 * ease(2.8, 1.4, Math.abs(x - 84));
    own.setHex(0x93695e).lerp(other.setHex(0xc79a80), 0.75 * worn).lerp(other.setHex(0x7d5a5c), 0.5 * ease(0.1, 0.6, noise(x * 0.35, 5, z * 0.5)));
    return { at: onBridge(x, 0.035, z), lay: [1, Math.min(1, wet), 0.6 * ease(0.6, 3.4, z + 1.1 * noise(x * 0.3, 2, z * 0.5)), 0.1], tone: own };
  });
  // The terraces: earth beaten by feet, paler along the ways, flat stones where somebody had some, sand that the wind leaves at the edges.
  TERRACES.slice(0, 8).forEach(({ y, a, b }, k) => {
    const doors = WAYS[k], ends = [...CLIMBS.flatMap(([from, to]) => [from, to]), CATWALK_2[1]].filter(([x, h, z]) => Math.abs(h - y) < 0.7 && inside(k, x, z) < 1.35), hub: P3 = onTerrace(k, 0.12, 0.3), ways: [P3, P3][] = [...ends, ...doors.map(([u, v]) => onTerrace(k, u, v))].map((end) => [hub, end]);
    grid(Math.round(a * 4.6), Math.round(b * 4.6), (s, t) => {
      // Its edge is drawn back on the rock, not cut in the squares of the grid.
      const raw = onTerrace(k, s * 2 - 1, t * 2 - 1), reach = inside(k, raw[0], raw[2]), back = Math.min(1, 0.945 / reach), at = onTerrace(k, (s * 2 - 1) * back, (t * 2 - 1) * back, 0.045), far = reach * back, steps = flightAt(at[0], at[2], 0.3);
      let way = 9; for (const [p, q] of ways) { const dx = q[0] - p[0], dz = q[2] - p[2], l = Math.min(1, Math.max(0, ((at[0] - p[0]) * dx + (at[2] - p[2]) * dz) / (dx * dx + dz * dz))); way = Math.min(way, Math.hypot(at[0] - p[0] - dx * l, at[2] - p[2] - dz * l)); }
      way += 0.35 * noise(at[0] * 0.9, 2, at[2] * 0.9);
      const on = ease(1.05, 0.35, way), stones = ease(0.02, 0.3, noise(at[0] * 0.23 + k, 4, at[2] * 0.23)) * ease(0.5, 1.3, way), sand = ease(0.7, 0.96, far + 0.05 * noise(at[0] * 0.5, 7, at[2] * 0.5)) * 0.85;
      own.setHex(EARTH[k % EARTH.length]).lerp(other.setHex(0xe2bb92), 0.8 * on).lerp(other.setHex(0xa98474), 0.6 * stones);
      return { at, lay: [stones, 0, Math.max(sand, 0.3 * on), 0], tone: own, off: reach > 0.945, cut: !!steps && Math.abs(steps.head - y) < 0.7 && steps.y < y - 0.08 };
    });
  });
  // The tongues of rock before the flights: the same earth, a little over the other.
  for (const [[x, y, z], r] of LANDINGS) grid(10, 10, (s, t) => { const u = s * 2 - 1, v = t * 2 - 1, far = Math.max(Math.abs(u), Math.abs(v)), round = far / Math.max(1e-6, Math.hypot(u, v)), wide = r - 0.3 - 0.22 * noise(x + Math.atan2(v, u + 1e-6) * 1.3, 3, z) * far, px = x + u * round * wide, pz = z + v * round * wide, steps = flightAt(px, pz, 0.1); own.setHex(EARTH[0]).lerp(other.setHex(0xe2bb92), 0.35); return { at: [px, y + 0.052, pz], lay: [0, 0, 0.3, 0], tone: own, cut: !!steps && Math.abs(steps.y - y) > 0.12 }; });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('lay', new THREE.Float32BufferAttribute(lay, 4)); g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  g.setIndex(index); g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, floorMaterial(mood, { paving: 'flags', coloured: true }));
  mesh.receiveShadow = true;
  return mesh;
}
const EARTH = [0xb98262, 0xc48f68, 0xae7a5e, 0xbd8a66];
/** 1 on the edge of a terrace, less inside. */
export function inside(k: number, x: number, z: number): number { const { x: tx, z: tz, a, b, turn = 0 } = TERRACES[k], c = Math.cos(turn), s = Math.sin(turn), dx = x - tx, dz = z - tz, u = Math.abs(dx * c - dz * s) / a, v = Math.abs(dx * s + dz * c) / b; return (u ** 3.4 + v ** 3.4) ** (1 / 3.4); }
/** The doors of each terrace, by its two axes: where the ways of the ground lead. */
const WAYS: readonly (readonly [number, number])[][] = [
  [[0.08, 0.05], [-0.45, 0.08], [0.72, -0.1]], [[0.3, 0.5], [-0.32, 0.5]], [[-0.05, 0.05]], [[0.8, 0.6], [0.02, 0.72]], [[0.4, 0.7], [0.02, 0.75]], [[0.5, 0.35], [0.05, 0.72], [-0.4, 0.62]], [[-0.45, 0.6], [-0.15, 0.68]], [[-0.05, 0.5]],
];
