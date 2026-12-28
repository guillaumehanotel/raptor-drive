import { boulder } from '../architecture/clay/masonry';
import { noise, rule } from '../architecture/clay/sdf';
import type { Builder, Look, P3, Tone } from '../architecture/mesh';
import { BED, cliffLand, ease, EDGE, northZ, QUAY, riverHalf, riverZ, roadZ } from './plan';
import { DARK, timber, TONE } from './kit';
import { gorge, SPURS, strataAt } from './rock';

/** The bottom of the gorge: gravel, its bars, the river that shines between them. */
export function floor(b: Builder): void {
  const X0 = -640, X1 = 320, nx = 380, xAt = (t: number) => X0 + (X1 - X0) * t, level = (x: number, z: number) => { const bank = ease(0.75, 1.9, Math.abs(z - riverZ(x)) / riverHalf(x)); const flat = ease(24, 14, Math.hypot(x - QUAY[0], z - QUAY[2])); return BED + 0.4 + bank * (1 - flat) * (2.4 + 0.8 * noise(x * 0.09, 1, z * 0.09) + 1.2 * noise(x * 0.03, 4, z * 0.05)) + bank * flat * 2.85; };
  const land = (from: (x: number) => number, to: (x: number) => number, n: number, spread: (v: number) => number) => b.sheet((u, w): P3 => { const x = xAt(u), v = spread(w), z = from(x) + (to(x) - from(x)) * v; return [x, Math.max(level(x, z), cliffLand(x, z) + 0.15), z]; }, nx, n, 0.2, { color: 0xa8674c, kind: 'sand', ghost: true }, undefined, (u, w) => { const x = xAt(u), v = spread(w), z = from(x) + (to(x) - from(x)) * v, damp = 1 - ease(1, 2.2, Math.abs(z - riverZ(x)) / riverHalf(x)), green = noise(x * 0.05, 9, z * 0.08); return damp > 0.55 ? 0x54392e : damp > 0.2 ? 0x74503f : green > 0.2 ? 0x5f7034 : green > 0.05 ? 0x7d6038 : 0x8a5040; });
  land((x) => roadZ(x) - EDGE + 4, riverZ, 16, (v) => 1 - (1 - v) ** 2.2); land(riverZ, (x) => northZ(x) - 6, 16, (v) => v ** 2.2);
  for (let k = 0; k < 46; k++) { const x = b.between(-230, 120), side = b.random() < 0.5 ? -1 : 1, z = riverZ(x) + side * riverHalf(x) * b.between(0.8, 3.2), r = b.between(0.7, 2.6); b.at([x, level(x, z) - 0.2 * r, z], b.random() * 6, () => boulder(b, r, { color: 0x9a5540, kind: 'rock' })); }
}
/** What gives its size to the far rock: homes dug in the spurs, a mule path that goes round them, scrub on the ledges. */
export function farLife(b: Builder): void {
  const PATH: Look = { color: 0xcc9c78, kind: 'plain', wear: 0 }, HOLE: Look = { color: 0x2c1a18, kind: 'plain', ghost: true }, SCRUB = [0x5f6b38, 0x74793f, 0x4f5c36];
  // The first rock met from (x, z) toward the middle of a spur.
  const met = (x: number, y: number, z: number, dx: number, dz: number, side: 'south' | 'north', far = 90): [number, number] | null => { for (let s = 0; s < far; ) { const e = gorge(x + dx * s, y, z + dz * s, side); if (e < 0.08) return [x + dx * s, z + dz * s]; s += Math.max(0.12, e * 0.5); } return null; };
  SPURS.slice(0, 3).forEach(({ x: sx, z: sz, a, b: long, top, from }, k) => {
    // Its nose in the river, the side seen from the town: from the east round to the middle of the gorge.
    const turn = from === 'north' ? 1 : -1, around = (t: number, y: number): { at: P3; yaw: number } | null => { const g = turn * (0.05 + 1.45 * t), dx = -Math.cos(g), dz = -Math.sin(g), out = 1.25 * Math.max(a, long) + 26, hit = met(sx - dx * out, y, sz - dz * out, dx, dz, from, out); return hit && { at: [hit[0], y, hit[1]], yaw: Math.atan2(-dx, -dz) }; };
    // Two legs of a path, one going up and one coming back over it.
    for (const [y0, y1, w] of [[top - 38, top - 22, 1.5], [top - 8, top - 22, 1.3]]) {
      let before: P3 | null = null;
      for (let i = 0; i <= 26; i++) { const own = around(i / 26, y0 + ((y1 - y0) * i) / 26); if (own && before && Math.hypot(own.at[0] - before[0], own.at[2] - before[2]) < 7) { timber(b, before, own.at, w * 1.7, 0.55, PATH); if (i % 2) timber(b, [own.at[0], own.at[1], own.at[2]], [own.at[0], own.at[1] + 1.3, own.at[2]], 0.35, 0.35, DARK); } before = own?.at ?? null; }
    }
    // Homes: a front of lime in a cave, a door, two windows of which one is lit.
    for (let n = 0; n < 9 - k * 2; n++) {
      const own = around(b.between(0.05, 0.95), top - b.between(9, 36)); if (!own) continue;
      const w = b.between(2.6, 4.4), h = b.between(2.8, 5), wall: Look = { color: b.pick([TONE.lime, 0xf0d5b0, 0xe8b898]), kind: 'plaster', wear: 0.1 };
      b.at([own.at[0], own.at[1], own.at[2]], own.yaw, () => {
        b.at([0, -0.6, -0.7], 0, () => b.box(w, h + 0.6, 2.4, wall)); b.at([0, -0.4, 0.4], 0, () => b.box(w + 1.6, 0.4, 1.6, PATH));
        b.at([-w * 0.22, 0, 0.52], 0, () => b.box(0.85, 1.9, 0.06, HOLE)); b.at([w * 0.24, h * 0.32, 0.52], 0, () => b.box(0.7, 0.9, 0.06, b.random() < 0.6 ? { color: 0xe8b060, kind: 'glass', glow: 0.9, ghost: true } : HOLE)); if (h > 3.8) b.at([-w * 0.2, h * 0.68, 0.52], 0, () => b.box(0.6, 0.8, 0.06, HOLE));
        if (n % 3 === 0) b.at([0, h * 0.62, 1.1], 0, () => b.box(w * 0.7, 0.12, 1.3, { color: b.pick([TONE.green, 0xb8442f, 0x3b5a9a]), kind: 'cloth', ghost: true }), 0.35);
      });
    }
    // Scrub, wherever the rock is flat enough to have kept some earth.
    for (let n = 0; n < 90; n++) {
      const x = sx + b.between(-1.7, 1.9) * a, z = sz + b.between(-1.5, 1.5) * long; let y = top + 8; if (gorge(x, y, z, from) < 0) continue;
      for (; y > BED + 3; ) { const e = gorge(x, y, z, from); if (e < 0.08) break; y -= Math.max(0.12, e * 0.5); }
      if (y < BED + 6 || gorge(x + 1, y + 0.9, z, from) < 0 || gorge(x - 1, y + 0.9, z, from) < 0) continue;
      const r = b.between(0.6, 1.7); b.at([x, y - 0.25 * r, z], b.random() * 6, () => b.lathe([[0, 0], [r * 0.9, r * 0.2], [r, r * 0.55], [r * 0.6, r * 1.05], [0, r * 1.25]], 6, { color: b.pick(SCRUB), kind: 'plain', wear: 0, ghost: true }));
    }
  });
}
/** Tables of rock on the plateau, toward the evening: [x, z, half length, half width, height over the plateau, turn]. */
const TABLES: readonly [number, number, number, number, number, number][] = [
  [-760, -330, 120, 60, 62, 0.4], [-930, -150, 90, 70, 84, 0.1], [-1180, -420, 190, 90, 96, 0.3], [-1240, 60, 160, 80, 74, -0.2], [-820, 190, 80, 50, 48, 0.2], [-560, -520, 120, 70, 70, 0.7], [-250, -640, 150, 80, 78, 0.1], [240, -560, 130, 70, 60, -0.3], [640, -260, 110, 70, 72, 0.5], [700, 220, 150, 80, 64, 0], [180, 560, 160, 70, 58, 0.2], [-420, 560, 140, 70, 66, -0.3],
];
export function horizon(b: Builder): void {
  const raw = b as unknown as { far: boolean }, far = raw.far, tone: Tone = (x, y, z) => { const c = strataAt(x * 0.4, y * 0.8 - 8, z * 0.4); let own = TONES.get(c); if (!own) TONES.set(c, (own = { color: c, kind: 'rock', wear: 0 })); return own; };
  raw.far = false;
  for (const [x, z, a, c, h, turn] of TABLES) b.at([x, 0, z], turn, () => b.clay(rule((px, y, pz) => {
    const wx = px + x, wz = pz + z, up = (y - 30) / h, slope = up < 0.42 ? (0.42 - up) * 62 : up < 0.6 ? 4 * (0.6 - up) : 0, out = 11 * noise(wx * 0.022, y * 0.006, wz * 0.022) + 5 * noise(wx * 0.06, y * 0.02, wz * 0.06) + 3 * noise(2, y * 0.11, 3);
    return Math.max((Math.hypot(px / a, pz / c) - 1) * Math.min(a, c) * 0.9 - slope - out, y - 30 - h - 3 * noise(wx * 0.03, 5, wz * 0.03), 20 - y);
  }, [-a - 60, 18, -c - 60, a + 60, 40 + h, c + 60], 2.4), tone, { cell: 5, error: 0.9, care: 0.2, bump: 0 }));
  raw.far = far;
}
const TONES = new Map<number, Look>();
