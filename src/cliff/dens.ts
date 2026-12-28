import type { Builder, P3 } from '../architecture/mesh';
import { foliage, lantern, pot, towel } from '../quarter/fittings';
import { home, lowWall, type Eye, type Home } from './homes';
import { barrel, DARK, decking, IRON, railing, shade, strut, timber, TONE, tresses } from './kit';
import { NOOKS, onTerrace, onWay, type Nook } from './plan';
import { nookAt } from './rock';

/**
 * Those who live in the wall itself: vaults with a house front at the back of them, fronts of lime that come out of the
 * rock by a metre, each with its ledge, its cloth, its green. No two alike: the size, the openings and the top follow a draw.
 */
const TINTS = [TONE.lime, 0xf0d5b0, 0xe8b898, 0xf2dcbc, 0xe9bfa2], DOORS = [TONE.green, TONE.indigo, 0x8a5a34, TONE.pale];
function ledge(b: Builder, w: number, out: number): void {
  b.at([0, 0, out / 2 - 0.3], 0, () => decking(b, w, out + 0.6, { each: 0.3, joists: 2 }));
  railing(b, [[-w / 2 + 0.08, 0, 0.1], [-w / 2 + 0.08, 0, out - 0.08], [w / 2 - 0.08, 0, out - 0.08], [w / 2 - 0.08, 0, 0.1]], 0.85, 0.34, { solid: true });
  for (const s of [-0.4, 0.4]) b.at([0, -0.15, -0.3], 0, () => strut(b, s * w, 1.7, out + 0.2, 0.17));
}
function nook(b: Builder, { w, h, kind }: Nook, k: number): void {
  const color = TINTS[k % TINTS.length], tone = DOORS[(k * 3) % DOORS.length], side = k % 2 ? 1 : -1, vault = kind === 'vault', out = vault ? 0 : 1.0, tall = vault ? h + 0.8 : h, wide = vault ? w + 1.2 : w;
  const eyes: Eye[] = [{ x: side * w * 0.22, y: 0, kind: 'door', color: tone, w: 0.85 + 0.15 * (k % 3) }, { x: -side * w * 0.2, y: 0.95, kind: k % 3 ? 'shut' : 'big', color: tone, lit: 0.9 }];
  if (tall > 4.2) eyes.push({ x: -side * w * 0.14, y: 2.9, kind: k % 2 ? 'shut' : 'slit', color: tone, lit: 0.9 }, { x: side * w * 0.2, y: 3.05, kind: 'slit' });
  const how: Home = { w: wide, h: tall, d: vault ? 1 : 4.6, color, eyes, top: vault ? 'bare' : (['garden', 'pergola', 'garden', 'line'] as const)[k % 4], scars: 1, cell: 0.12, beams: !vault && k % 2 ? 4 : 0 };
  b.at([0, 0, vault ? -2.1 : out], 0, () => home(b, how));
  if (vault) lowWall(b, [[-w / 2 + 0.2, 0, 0.1], [w / 2 - 0.2, 0, 0.1]], { h: 0.8, gaps: 0.2 });
  else b.at([0, 0, out], 0, () => ledge(b, w + 0.8, 1.6));
  const z = vault ? 0.2 : out + 1.5;
  b.at([-side * w * 0.2, vault ? 0.7 : 0.05, z], 0, () => tresses(b, w * 0.5, 1.6 + (k % 3) * 0.7, { flower: k % 3 ? 0.12 : 0.5 }));
  b.at([side * w * 0.36, 0, vault ? -0.8 : out + 0.7], k, () => (k % 2 ? barrel(b) : pot(b, 0.28, 0.46, 0x9a6a48, 'agave')));
  if (!vault && k % 2) b.at([side * w * 0.2, 2.35, out + 0.02], 0, () => shade(b, 1.7));
  if (vault && k % 2 === 0) b.at([0, Math.min(3.4, h - 1.1), 0.25], 0, () => { timber(b, [-w * 0.46, 0, 0], [w * 0.46, 0.05, 0], 0.09, 0.09, DARK); for (let j = 0; j < 3; j++) b.at([-w * 0.28 + j * w * 0.26, 0.02, 0], 0, () => towel(b, 0.6, b.between(0.7, 1.1), b.pick([TONE.linen, 0xdfe3e6, 0xe7c9b4]), b.pick([TONE.indigo, TONE.pale]))); });
  b.at([side * w * 0.02, 2.3, vault ? -1.7 : out + 0.35], 0, () => { timber(b, [0, 0.05, -0.4], [0, 0.05, 0.05], 0.06, 0.06, IRON); lantern(b, 0.2, 1.05, 1.6, 9); });
}
export const dens = (from: number, to: number) => (b: Builder): void => { for (let k = from; k < to; k++) { const { at, yaw } = nookAt(NOOKS[k]); b.at(at, yaw, () => nook(b, NOOKS[k], k)); } };

/** The gardens of the ledges: what each neighbour grows against the low walls, seen from the road as so many green lines. */
export function gardens(b: Builder): void {
  const green = (k: number, a: number, r: number, n = 3, flower = 0.12): void => {
    const c = Math.cos(a), s = Math.sin(a), far = 0.8 / (Math.abs(c) ** 3.4 + Math.abs(s) ** 3.4) ** (1 / 3.4), [x, y, z] = onTerrace(k, c * far, s * far);
    if (onWay([x, y, z], 2.1)) return;
    foliage(b, Array.from({ length: n }, (_, i) => ({ at: [x + b.between(-0.9, 0.9) * r, y + r * b.between(0.25, 0.8), z + b.between(-0.7, 0.7) * r] as P3, r: r * b.between(0.5, 0.75) + 0 * i })), { low: 0x55782c, high: 0xa9c548, leaf: 0.26, thick: 0.9, flower, tints: [0xe58a2e, 0xd8379a, 0xf0cf5a, 0xd8452c] });
  };
  for (const [k, ...list] of [[0, 0.2, 0.75, 1.9], [1, -0.05, 0.5, 1.75], [2, 0.15, 1.3, 1.75], [3, 0.1, 0.62, 1.1, 1.7], [4, 0.3, 0.9, 1.5, 2.1], [5, -0.2, 0.35, 0.85, 1.4], [6, 0.5, 1.2, 1.9], [7, 0.1, 0.7, 1.35, 1.8]]) for (const a of list) green(k, a, b.between(0.75, 1.25), 4, b.random() < 0.3 ? 0.4 : 0.1);
}
