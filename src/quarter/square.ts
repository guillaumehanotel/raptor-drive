import { box, archway, carve, Path, prism } from '../architecture/clay/sdf';
import { fountain, kerb } from '../architecture/clay/masonry';
import type { Builder, P3 } from '../architecture/mesh';
import { foliage, HUE, lantern, pot, timber } from './fittings';
import { floorLevel, SQUARE } from './plan';
import { on, spot } from './street';

/** The square: its fountain, the elder who took root there, his bench and his cup. */
export function square(b: Builder): void {
  const middle = (SQUARE.s0 + SQUARE.s1) / 2;
  on(b, middle + 3.6, -15.5, () => { fountain(b, 2.1); b.lamp([0, 1.9, 0], 6, 0.75); });
  on(b, middle - 4.4, -13.6, () => elder(b), Math.PI / 2 + 0.3);
  for (const s of [SQUARE.s0 - 1.2, SQUARE.s1 + 1.2]) {
    const inner = Math.min(SQUARE.s1, Math.max(SQUARE.s0, s)), line = new Path(Array.from({ length: 25 }, (_, k) => spot(s, -13.8 - k * 0.55, floorLevel(inner, -13.8 - k * 0.55)))), long = line.long;
    for (let k = 0; k < Math.round(long / 2.6); k++) b.clay(carve(0.05, box(2.62, 1.7, 0.42, 0.07).at((k + 0.5) * 2.6, -0.4, 0), prism(archway(0.62, 0.72), -1, 1).at((k + 0.5) * 2.6, 0.22, 0)).wobble(0.05, 1.7, k).uneven(0.012, 0.4, k, 2).bend(line), { color: HUE.pale, wear: 0.2 }, { cell: 0.085, error: 0.01, zones: [{ in: box(60, 0.5, 60).at(0, -0.6, 0), look: { color: HUE.foot } }] });
    kerb(b, new Path(Array.from({ length: 25 }, (_, k) => { const off = -13.8 - k * 0.55, [x, y, z] = spot(s, off, floorLevel(inner, off)); return [x, y + 1.24, z] as P3; })), { wide: 0.56, h: 0.13, each: 0.7, look: { color: HUE.foot, kind: 'terracotta', wear: 0.12 } });
    on(b, s, -15, () => foliage(b, [{ at: [0, 1.5, 0], r: 0.5 }, { at: [0.5, 1.4, 0.1], r: 0.4 }, { at: [-0.6, 1.3, 0.1], r: 0.42 }], { flower: 0.5 }));
  }
  for (const [ds, off, r] of [[-7.4, -9.2, 0.34], [-7.9, -9.9, 0.22], [7.6, -10.4, 0.36], [-7.2, -20.4, 0.4], [7.2, -21, 0.32]]) on(b, middle + ds, off, () => pot(b, r, r * 1.7, b.pick([HUE.tile, HUE.water, 0x9c5a3a]), b.pick(['agave', 'flower', 'herb'] as const)), b.random() * 6);
  for (const [ds, off] of [[-8.2, -8.4], [8.4, -9], [8.2, -20.6]]) on(b, middle + ds, off, () => post(b), Math.PI);
}
/** An old tree who sat down at the crossroads: a shawl about the trunk, a round bench, a cup within reach. */
function elder(b: Builder): void {
  b.tube([[0, -0.3, 0], [0.12, 0.9, 0.05], [-0.1, 2, 0], [0.15, 3.1, 0.1], [0.1, 3.9, 0]], (t) => 0.52 - 0.3 * t + 0.03 * Math.sin(t * 23), 16, { color: 0x6d4c36, kind: 'wood', wear: 0.2 });
  for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.28 + 0.2, r = 1.15 + 0.35 * (k % 2); b.tube([[Math.sin(a) * 0.35, 0.35, Math.cos(a) * 0.35], [Math.sin(a) * 0.8, 0.06, Math.cos(a) * 0.8], [Math.sin(a + 0.2) * r, -0.1, Math.cos(a + 0.2) * r]], (t) => 0.17 - 0.11 * t, 8, { color: 0x6d4c36, kind: 'wood', ghost: true }); }
  const crownAt: { at: P3; r: number }[] = [];
  for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.28 + 0.5, out = 1.5 + 0.7 * (k % 2), up = 4.4 + 0.5 * (k % 3); b.tube([[0.1, 3 + 0.12 * k, 0], [Math.sin(a) * out * 0.5, 3.9, Math.cos(a) * out * 0.5], [Math.sin(a) * out, up, Math.cos(a) * out]], (t) => 0.17 - 0.12 * t, 7, { color: 0x6d4c36, kind: 'wood', ghost: true }); crownAt.push({ at: [Math.sin(a) * out, up + 0.2, Math.cos(a) * out], r: 1.05 }, { at: [Math.sin(a + 0.5) * out * 0.5, up + 0.8, Math.cos(a + 0.5) * out * 0.5], r: 0.95 }); }
  foliage(b, crownAt, { leaf: 0.24, thick: 0.62 });
  // Somebody hangs three lanterns on him every evening. He never asked.
  for (const [k, drop] of [[0, 1.5], [2, 1.05], [4, 1.35]]) { const a = (k / 6) * 6.28 + 0.5; b.at([Math.sin(a) * 1.35, 4.25, Math.cos(a) * 1.35], a, () => lantern(b, drop, 1.05, 1, 7)); }
  b.sheet((u, v) => { const a = u * Math.PI * 2, r = 0.56 + 0.05 * Math.sin(a * 9) * v + 0.1 * v; return [0.03 + Math.sin(a) * r, 2.05 - 0.95 * v - 0.12 * Math.sin(a * 2 + 1) * v, Math.cos(a) * r]; }, 40, 8, 0.03, { color: 0x56697f, kind: 'cloth' });
  for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.28; b.at([Math.sin(a) * 1.75, 0, Math.cos(a) * 1.75], a, () => { b.box(1.16, 0.09, 0.46, { color: 0x8b5e3a, kind: 'wood', wear: 0.25, loose: 0.02 }, 0.44); b.box(0.12, 0.42, 0.36, { color: HUE.dark, kind: 'wood' }); }); }
  b.at([1.4, 0.54, 1.0], 0, () => b.lathe([[0.04, 0], [0.055, 0.02], [0.06, 0.09], [0.05, 0.09], [0.045, 0.03], [0, 0.025]], 12, { color: HUE.ivory, kind: 'terracotta', fine: true }));
}
/** A lamp of the street: a stake wound with cloth, on which the old ones lean. */
export function post(b: Builder): void {
  timber(b, [0, 0, 0], [0.03, 3.1, 0], 0.13, 0.13);
  b.tube([[0.005, 0.85, 0], [0.01, 1.35, 0]], (t) => 0.105 + 0.012 * Math.sin(t * 40), 9, { color: HUE.red, kind: 'cloth', wear: 0.2, ghost: true });
  timber(b, [0, 2.9, 0], [-0.75, 2.98, 0], 0.08, 0.09); timber(b, [0, 2.45, 0], [-0.4, 2.9, 0], 0.05, 0.06);
  b.at([-0.68, 2.92, 0], 0, () => lantern(b, 0.2, 1.1, 1.1, 8));
}

