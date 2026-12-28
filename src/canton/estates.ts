import { cliffLand, cliffSoil, EDGE, roadY, roadZ } from '../cliff/plan';
import { harbourLand, harbourSoil } from '../harbour/plan';
import { homeLand, homeSoil } from '../home/plan';
import { fbm, smoothstep } from '../noise';
import { soil, TOWN, townLand } from '../quarter/plan';
import { postLand } from '../stories/post/plan';
import { PLACES } from './plan';

/**
 * The land of the finished places: each brings its own, a pure function in its own frame. Here is where they are set in
 * the canton, and how far they rule. No three.js: the threads that build the ground read it too.
 */
export interface Estate {
  id: string;
  x: number; y: number; z: number;
  cos: number; sin: number;
  /** m from its middle: up to `whole` the land is its own, at `gone` that of the canton. */
  whole: number; gone: number;
  /** m from its middle, where its soil is lost. */
  tinted: number;
  /** The roads are cut before it, and stop at its edge: it has its own. */
  over?: boolean;
  /** `filled`: for who draws it by coarse squares, without the holes that only its rooms need. */
  land(x: number, z: number, filled?: boolean): number;
  soil(x: number, z: number): [r: number, g: number, b: number, share: number] | null;
}
const place = (id: string) => { const one = PLACES.find((p) => p.id === id)!; return { id, x: one.x, y: one.y!, z: one.z, heading: one.heading }; };
/** Set down without being turned. */
const still = (id: string) => ({ ...place(id), cos: 1, sin: 0 });
const pete = place('garage'), /** Its hall stands a little over the plain: a dune was blown up around it. */
  post = { ...place('poste-engloutie'), y: 24.6 };
/** Deep sand all around the post office, up to its walls: it is what swallowed it. */
export const DRIFTED = { x: post.x, z: post.z, whole: 46, gone: 74 };
const BEHIND = [[3, 0], [-3, 0], [0, 3], [0, -3]] as const;
/** Where the corniche leaves the town nothing is sculpted under it any more: the rock comes up to its edge by itself. */
export function gorge(x: number, z: number): number {
  const off = z - roadZ(x), end = smoothstep(296, 322, Math.abs(x));
  let own = cliffLand(x, z);
  // Its walls are sculpted: the ground keeps a little behind them, or its corners come through.
  if (off < -14 || off > 12) for (const [dx, dz] of BEHIND) own = Math.min(own, cliffLand(x + dx, z + dz));
  if (end <= 0) return own;
  // Its floor of beaten earth is not cut at its end: the land comes over it, along no line.
  const over = 0.41 * smoothstep(300, 317, Math.abs(x) + 9 * fbm(x * 0.12, z * 0.3, 2, 57));
  return Math.max(own, roadY(x) - 0.3 + over - 3.4 * Math.max(0, -EDGE - 1 - off) - 70 * (1 - end));
}
export const ESTATES: readonly Estate[] = [
  { ...still('corolle'), whole: TOWN - 0.01, gone: TOWN, tinted: 1000, over: true, land: townLand, soil },
  { ...still('balcons'), whole: 345, gone: 380, tinted: 430, land: gorge, soil: cliffSoil },
  { ...still('port-a-sec'), whole: 250, gone: 300, tinted: 400, land: harbourLand, soil: harbourSoil },
  { ...pete, cos: Math.cos(pete.heading), sin: Math.sin(pete.heading), whole: 38, gone: 62, tinted: 78, land: homeLand, soil: homeSoil },
  { ...post, cos: Math.cos(post.heading), sin: Math.sin(post.heading), whole: 21, gone: 66, tinted: 0, land: postLand, soil: () => null },
];
/** The one a place belongs to, or is close to. */
export function estateAt(x: number, z: number, most: 'gone' | 'tinted'): Estate | null {
  for (const one of ESTATES) { const reach = one[most]; if ((x - one.x) ** 2 + (z - one.z) ** 2 < reach * reach) return one; }
  return null;
}
/** The height it gives there, melted into `h`. */
export function lay(one: Estate, x: number, z: number, h: number, filled = false): number {
  const dx = x - one.x, dz = z - one.z, share = smoothstep(one.gone, one.whole, Math.hypot(dx, dz));
  return share <= 0 ? h : h + (one.y + one.land(dx * one.cos - dz * one.sin, dx * one.sin + dz * one.cos, filled) - h) * share;
}
/** The rock of the gorge is that of its houses, linear. */
const GORGE_ROCK = [0.5, 0.215, 0.145];
export function petrify(x: number, z: number, target: number[]): void {
  const { x: cx, z: cz } = ESTATES[1], share = 0.8 * smoothstep(560, 380, Math.hypot(x - cx, z - cz));
  if (share > 0) for (let c = 0; c < 3; c++) target[c] += (GORGE_ROCK[c] - target[c]) * share;
}
/** Its colour, laid over that of the canton; linear. */
export function stain(one: Estate, x: number, z: number, out: Float32Array, at: number, rock: number): void {
  const dx = x - one.x, dz = z - one.z, own = one.soil(dx * one.cos - dz * one.sin, dx * one.sin + dz * one.cos);
  if (!own) return;
  const share = Math.min(1, own[3] * smoothstep(one.tinted, one.tinted * 0.6, Math.hypot(dx, dz))) * (1 - rock);
  for (let c = 0; c < 3; c++) out[at + c] += (own[c] - out[at + c]) * share;
}
