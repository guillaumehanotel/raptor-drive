import type { P3 } from '../architecture/mesh';
import { beside } from './corniche';
import { along, CAFE, EDGE, GLASS, HANG, LIFT, onBridge, onTerrace, POST } from './plan';

/** Yellow rings and hooks: what Pete's grapple takes. In the frame of the town, each at the middle of its ring. */
export interface Hook { name: string; at: P3 }
const from = ([x, y, z]: readonly number[], yaw: number, [a, b, c]: P3): P3 => [x + a * Math.cos(yaw) + c * Math.sin(yaw), y + b, z - a * Math.sin(yaw) + c * Math.cos(yaw)];
export const HOOKS: readonly Hook[] = [
  { name: 'the hoist of the café', at: from([CAFE.x, CAFE.y, CAFE.z], CAFE.yaw, [1.65, 5.45, 2.7]) },
  { name: 'the beam over the lift', at: [LIFT.x + 0.1, LIFT.beam - 1.4, LIFT.z - 0.75] },
  { name: 'the hoist of the post', at: from(POST.at, POST.yaw, [1.7, 2.0, 2.3]) },
  { name: 'the beam of the glasshouse', at: from(GLASS.at, GLASS.yaw, [3.6, 5.0, 4.7]) },
  { name: 'the hoist of the hanging houses', at: from(HANG.at, HANG.yaw, [-13.2, 5.4, 5.75]) },
  { name: 'the first crane of the bridge', at: onBridge(21.5, 3.4, 7.6) },
  { name: 'the high crane of the bridge', at: onBridge(62, 4.0, 7.9) },
  { name: 'under the arch, by the washing', at: onBridge(39.2, -10.3, 7.1) },
];
/** Columns of warm air for the poncho: a foot, a radius, a height, m/s upward. The rock gives back in the evening what it took all day. */
export interface Updraft { at: P3; r: number; h: number; lift: number }
export const UPDRAFTS: readonly Updraft[] = [
  { at: [-16, -58, -4], r: 4.5, h: 74, lift: 7 },
  { at: onTerrace(7, 1.25, 0.6), r: 4, h: 34, lift: 6 },
  { at: [-76, -58, -14], r: 6, h: 88, lift: 8 },
  { at: [-52, -20, 0], r: 5, h: 32, lift: 6 },
];
/** Ledges wide enough to come down on: middle, radius. */
export interface Ledge { name: string; at: P3; r: number }
export const LEDGES: readonly Ledge[] = [
  { name: 'the corniche', at: beside(along(-15), -EDGE + 2).at, r: 2.5 }, { name: 'the café', at: from([CAFE.x, CAFE.y, CAFE.z], CAFE.yaw, [-1.2, 0, 1.4]), r: 1.4 }, { name: 'the quay of the lift', at: beside(along(LIFT.x), -3.9, 0.05).at, r: 1.4 },
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => ({ name: `ledge ${k + 1} of the morning`, at: k === 1 ? onTerrace(1, 0.6, 0.55) : k === 6 ? [-46.8, -18.4, -10.7] as P3 : onTerrace(k, 0.25, 0.68), r: k === 1 ? 1.2 : k === 6 ? 0.9 : 1.8 })),
  { name: 'the balcony of the tavern', at: onBridge(52.9, 0, 6.2), r: 0.9 }, { name: 'the street of the bridge', at: onBridge(40, 0, -0.6), r: 2.4 },
];
