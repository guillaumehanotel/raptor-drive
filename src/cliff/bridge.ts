import { archway, noise, rule, type Bounds } from '../architecture/clay/sdf';
import type { Builder, Look, Tone } from '../architecture/mesh';
import { BED, BRIDGE } from './plan';

const step = (a: number, b: number, v: number): number => { const s = (v - a) / (b - a), t = s < 0 ? 0 : s > 1 ? 1 : s; return t * t * (3 - 2 * t); };
// One matter for all of it: the card slides from one kind to the next across a triangle, through all those between.
const GOLD: Look = { color: 0xd99a48, kind: 'stone', wear: 0.16 }, PALE: Look = { color: 0xe3b066, kind: 'stone', wear: 0.12 }, DARK: Look = { color: 0xc4813a, kind: 'stone', wear: 0.14 }, MID: Look = { color: 0xd49a50, kind: 'stone', wear: 0.12 }, COURSE: Look = { color: 0xdcae6c, kind: 'stone', wear: 0.1 }, BARE: Look = { color: 0xb8793c, kind: 'stone', wear: 0.3 };
export const DECK = { crown: -2.5, spring: -9.9, mouth: 14.6, half: BRIDGE.wide / 2 };

/** m from its axis to the face of a pier, along the bridge and across it: thin at the waist, as if it stood on tiptoe. */
const pierWide = (y: number): number => 1.3 + 1.05 * step(-46, -12, y) + 1.5 * step(-66, -96, y), pierDeep = (y: number): number => 2.5 + 1.7 * step(-48, -12, y) + 1.3 * step(-66, -96, y);
const stones = 23, ringOf = (x: number, y: number): { r: number; k: number; joint: number } | null => {
  for (let n = 0; n + 1 < BRIDGE.piers.length; n++) {
    const u = x - (BRIDGE.piers[n] + BRIDGE.span / 2); if (Math.abs(u) > 9.4) continue;
    const v = y - (DECK.crown - DECK.mouth / 2), r = Math.hypot(u, Math.max(0, v)) - DECK.mouth / 2, a = Math.atan2(Math.max(0, v), u) / Math.PI, t = a * stones, k = Math.floor(t);
    return v < -0.6 ? null : { r, k: k + n * 40, joint: Math.min(t - k, k + 1 - t) * (Math.PI * 7.6) / stones };
  }
  return null;
};
const MOUTH = archway(DECK.mouth, 9);
function shape(x: number, y: number, z: number): number {
  const az = Math.abs(z), { half } = DECK;
  let near = 1e9; for (const p of BRIDGE.piers) near = Math.min(near, Math.abs(x - p));
  // Piers, their caps, then what they carry.
  const pier = Math.max(near - pierWide(y), az - pierDeep(y), y - DECK.spring), cap = Math.max(near - 2.75, az - 4.75, Math.abs(y - DECK.spring + 0.55) - 0.6), cap2 = Math.max(near - 2.55, az - 4.5, Math.abs(y - DECK.spring + 1.5) - 0.35);
  const u = BRIDGE.piers[0] + BRIDGE.span / 2, own = ((((x - u) / BRIDGE.span) % 1) + 1.5) % 1 - 0.5, hole = MOUTH.d(own * BRIDGE.span, y - DECK.crown + 9);
  let wall = Math.max(az - half + 1.25, y + 0.9, DECK.spring - y, -hole);
  // The arch: a ring of stones that stand out, each a little more or a little less.
  const ring = az > 3.4 && y > DECK.spring - 0.4 ? ringOf(x, y) : null;
  if (ring) wall = Math.min(wall, Math.max(ring.r - 1.15 - 0.12 * noise(ring.k * 1.7, 2, 3), -ring.r, az - half + 1.02 - 0.09 * noise(ring.k * 3.1, 5, 1) + 0.16 * (1 - step(0, 0.13, ring.joint)), y + 0.9, DECK.spring - y));
  const course = Math.max(az - half + 0.75, Math.abs(y + 0.86) - 0.24), slab = Math.max(az - half, Math.abs(y + 0.31) - 0.31), teeth = Math.max(az - half + 0.15, Math.abs(y + 0.95) - 0.35, Math.abs(((x % 1.55) + 1.55) % 1.55 - 0.775) - 0.27);
  return Math.max(Math.min(pier, cap, cap2, wall, course, slab, teeth), -x - 20, x - 122) + 0.09 * noise(x * 0.3, y * 0.3, z * 0.3) + 0.035 * noise(x * 1.1, y * 1.1, z * 1.1);
}
const tone: Tone = (x, y, z) => {
  const az = Math.abs(z), { half } = DECK, n = noise(x * 0.23, y * 0.2, z * 0.3) + 0.5 * noise(x * 0.7, y * 0.7, z * 0.6);
  if (y > -1.2) return COURSE;
  const ring = az > half - 1.3 && y > DECK.spring - 0.4 ? ringOf(x, y) : null;
  if (ring && ring.r < 1.2) return [PALE, MID, DARK, MID, PALE][(ring.k * 7) % 5];
  if (Math.abs(y - DECK.spring + 0.9) < 1.1) return MID;
  return n > 0.72 ? BARE : n < -0.7 ? { ...GOLD, color: 0xcf8d42 } : GOLD;
};
/** The aqueduct, bare: what stands on it is in `deck.ts`. */
export function aqueduct(b: Builder): void {
  const raw = b as unknown as { far: boolean }, far = raw.far, box: Bounds = [-20, BED - BRIDGE.y - 2, -DECK.half - 0.2, 122, 0.2, DECK.half + 0.2];
  raw.far = false;
  b.clay(rule(shape, box, 1.25), tone, { cell: far ? 0.62 : 0.26, error: far ? 0.07 : 0.03, care: far ? 0.25 : 0.4, within: box, bump: 0.12 });
  raw.far = far;
}
