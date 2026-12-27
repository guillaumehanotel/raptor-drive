import { arch, disc, rectangle, stroke, type P2 } from './mesh';

/** Cut out of sheet metal: read from a truck, by people who may not know how to read. In a square of 1 around 0. */
export interface Cut { outline: P2[]; holes?: P2[][]; color?: number }
const GOLD = 0xe3a646, IRON = 0xdcd3bd;
const wave = (x: number): P2[] => stroke([[x, 0.16], [x + 0.05, 0.24], [x - 0.04, 0.33], [x + 0.03, 0.44]], (t) => 0.055 * (1 - 0.6 * t));
const petal = (turn: number, long: number, wide: number, from = 0.08): P2[] => {
  const ring: P2[] = [], sin = Math.sin(turn), cos = Math.cos(turn), n = 9;
  for (const side of [1, -1]) for (let k = 0; k < n; k++) { const t = side > 0 ? k / n : 1 - k / n, w = side * wide * Math.sin(Math.PI * t ** 0.7) * 0.5, r = from + t * long; ring.push([cos * w + sin * r, -sin * w + cos * r]); }
  return ring;
};
const loaf: P2[] = Array.from({ length: 26 }, (_, k) => { const a = (k / 26) * Math.PI * 2; return [0.44 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.75, -0.1 + 0.17 * Math.sin(a) + 0.02 * Math.sin(3 * a)]; });
const cuts = [-0.22, -0.02, 0.18].map((x) => stroke([[x - 0.05, -0.14], [x + 0.06, -0.01]], () => 0.035));

export const ICONS = {
  bread: [{ outline: loaf, holes: cuts, color: GOLD }, { outline: wave(-0.17), color: IRON }, { outline: wave(0), color: IRON }, { outline: wave(0.17), color: IRON }],
  wrench: [{ outline: wrench(), color: IRON }],
  drop: [{ outline: Array.from({ length: 24 }, (_, k) => { const a = (k / 24) * Math.PI * 2, up = Math.max(0, Math.sin(a)); return [0.27 * Math.cos(a) * (1 - up ** 3 * 0.95), -0.12 + 0.27 * Math.sin(a) + 0.28 * up ** 4]; }), color: 0x64b7c9 }],
  leaf: [-1.05, -0.35, 0.35, 1.05].map((a) => ({ outline: petal(a, 0.42, 0.17), color: 0x7f9a4a })),
  flower: [...Array.from({ length: 7 }, (_, k) => ({ outline: petal((k / 7) * Math.PI * 2, 0.36, 0.22), color: 0xe58a74 })), { outline: disc(0.1), color: GOLD }],
  wheel: [{ outline: disc(0.42, 0, 0, 26), holes: [0, 1, 2, 3, 4].map((k) => disc(0.09, 0.23 * Math.cos(k * 1.2566), 0.23 * Math.sin(k * 1.2566), 10)), color: IRON }],
  parcel: [{ outline: rectangle(0.72, 0.56, 0.03), holes: [stroke([[-0.36, 0.06], [-0.05, 0.06]], () => 0.03), stroke([[0.05, 0.06], [0.33, 0.06]], () => 0.03)], color: 0xcf9558 }, { outline: rectangle(0.09, 0.6), color: 0xb0452f }],
  cup: [{ outline: arch(0.5, 0.42, -0.04, -0.3, 0.02), color: IRON }, { outline: disc(0.13, 0.25, -0.08, 14), holes: [disc(0.07, 0.25, -0.08, 12)], color: IRON }, { outline: wave(-0.12), color: IRON }, { outline: wave(0.06), color: IRON }],
  sun: [{ outline: disc(0.17), color: GOLD }, ...Array.from({ length: 9 }, (_, k) => ({ outline: petal((k / 9) * Math.PI * 2, 0.2, 0.09, 0.23), color: GOLD }))],
} satisfies Record<string, Cut[]>;
export type Icon = keyof typeof ICONS;

/** Two open jaws and a handle, in one line. */
function wrench(): P2[] {
  const half: P2[] = [[0, 0.055], [0.2, 0.055]];
  for (let k = 0; k <= 7; k++) { const a = 2.75 - (k / 7) * 2.35; half.push([0.33 + 0.145 * Math.cos(a), 0.145 * Math.sin(a)]); }
  half.push([0.36, 0.05], [0.3, 0.035], [0.3, -0.035], [0.36, -0.05]);
  for (let k = 0; k <= 7; k++) { const a = -0.4 - (k / 7) * 2.35; half.push([0.33 + 0.145 * Math.cos(a), 0.145 * Math.sin(a)]); }
  half.push([0.2, -0.055], [0, -0.055]);
  return [...half, ...half.slice(1, -1).map(([x, y]) => [-x, -y] as P2)];
}

/** Painted on a wall: the red fan of the Balcony people, half a flower. */
export const FAN: P2[][] = Array.from({ length: 7 }, (_, k) => petal(-Math.PI / 2 + ((k + 0.5) / 7) * Math.PI, 0.86, 0.24, 0.16));
export const LEAF_MARK: P2[][] = [petal(0.9, 0.7, 0.24, 0), petal(0.25, 0.5, 0.2, 0.05), petal(1.55, 0.5, 0.2, 0.05)];
