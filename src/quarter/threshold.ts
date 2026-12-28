import { boulder, STONE, stone, tinted } from '../architecture/clay/masonry';
import { ellipsoid, noise, rule } from '../architecture/clay/sdf';
import type { Builder, Look, P3, Tone } from '../architecture/mesh';
import { agave, tuft, tyre } from '../architecture/parts';
import { fbm, smoothstep } from '../noise';
import { HUE, jug, main, valve } from './fittings';
import { APPROACHES, dome, floorLevel, WAY } from './plan';

/** THE WAY IN: the track that turns into a street under the ring, what lies beside it, and the country one sees through the arch. */

const at = (s: number, off: number, up = 0): P3 => { const [x, z] = WAY.beside(s, off); return [x, floorLevel(s, off) + up, z]; };
/** Draws in the frame of the street: x to its left, z along it. */
const on = (b: Builder, s: number, off: number, draw: () => void, turn = 0, up = 0) => b.at(at(s, off, up), WAY.heading(s) + turn, draw);

/** m: how far before the first stone the track is drawn, and how far the sand of the gate goes on each side. */
export const TRACK = { from: -66, wide: 3.4, sand: -24 } as const;
/** 0..1, where the wheels pass, at that distance from the axis: two ruts 1.5 m apart that wander a little. */
export const rut = (s: number, off: number): number => 1 - smoothstep(0.12, 0.3, Math.abs(Math.abs(off - 0.35 - 0.3 * Math.sin(s * 0.11) - 0.05 * Math.sin(s * 0.7)) - 0.76));
/** m over the paving, before the gate and under it: ruts, their shoulders, drifts against the piers; the track sinks into the land at its edges, never along a line. */
export function bed(s: number, off: number): number {
  if (s > 6) return 0;
  const side = Math.abs(off), out = 1 - smoothstep(-6.5, -4, s), fade = 1 - smoothstep(-1.5, 0.8, s), n = fbm(s * 0.16, off * 0.2, 3, 31);
  const drift = 0.46 * smoothstep(7.2, 10.2, side + 1.2 * n) * smoothstep(-15, -5, s + 3 * n) * (1 - smoothstep(1.5, 5.5, s));
  const edge = s < TRACK.sand + 9 ? TRACK.wide - 0.9 + 0.8 * n : 13.4 - (13.4 - TRACK.wide + 0.9) * (1 - smoothstep(TRACK.sand, TRACK.sand + 13, s + 6 * n));
  const wheel = rut(s, off), near = 1 - smoothstep(0.3, 0.62, Math.abs(Math.abs(off - 0.35 - 0.3 * Math.sin(s * 0.11)) - 0.76));
  return drift + out * (0.08 - 0.42 * smoothstep(edge - 0.7, edge + 0.5, side)) + fade * (0.03 * near - 0.105 * wheel + 0.025 * n);
}

const RED: Look = { color: 0xb8674a, kind: 'rock' };
/** A prickly pear: pads that grow from the edge of one another. */
function pear(b: Builder, tall: number): void {
  const pads: { p: P3; r: number; turn: number; lean: number }[] = [];
  const grow = (p: P3, r: number, turn: number, lean: number, left: number) => {
    pads.push({ p, r, turn, lean });
    if (!left) return;
    for (let k = 0, n = 1 + Math.floor(b.random() * 2.3); k < n; k++) { const tilt = lean + b.between(-0.75, 0.75), way = turn + b.between(-0.7, 0.7), up = r * 1.75; grow([p[0] + Math.sin(tilt) * Math.cos(way) * up, p[1] + Math.cos(tilt) * up, p[2] - Math.sin(tilt) * Math.sin(way) * up], r * b.between(0.72, 0.92), way, tilt, left - 1); }
  };
  for (let k = 0; k < 4; k++) grow([b.between(-0.4, 0.4), 0.05, b.between(-0.3, 0.3)], tall * b.between(0.15, 0.19), b.random() * 3, b.between(-0.5, 0.5), 3);
  for (const { p, r, turn, lean } of pads) b.at(p, turn, () => {
    b.clay(ellipsoid(r * 0.78, r, r * 0.2).at(0, r * 0.92, 0).uneven(r * 0.02, r * 0.4, 3), { color: tinted(b, 0x6f8f4a, 0.12), kind: 'plain', wear: 0.1, ghost: true }, { cell: r * 0.24, error: 0.012, care: 0.3 });
    if (b.random() < 0.5) for (let k = 0; k < 3; k++) { const a = b.between(-0.9, 0.9); b.bud([Math.sin(a) * r * 0.74, r * 0.92 + Math.cos(a) * r * 0.98, 0], r * 0.13, r * 0.3, k % 2 ? 0xc22f62 : 0xe0862f); }
  }, 0, -lean);
}
/** Slabs that went their own way before the paving starts; what one passes on the left; the water of the plain that comes in on the right. */
export function threshold(b: Builder): void {
  for (let k = 0; k < 52; k++) {
    const s = -14.5 + 15 * Math.sqrt(b.random()), off = b.between(-7.6, 7.4), size = b.between(0.45, 0.95);
    if (rut(s, off) > 0.05 || rut(s, off + size * 0.4) > 0.05 || rut(s, off - size * 0.4) > 0.05) continue;
    b.at(at(s, off, bed(s, off) - 0.13 + b.between(0.0, 0.06)), b.random() * 6, () => stone(b, size, 0.2, size * b.between(0.6, 0.9), { ...STONE, color: tinted(b, 0xb98a72, 0.1), wear: 0.3, ghost: true }, { bites: 4, deep: 0.05 }, { error: 0.016 }), b.between(-0.07, 0.07), b.between(-0.07, 0.07));
  }
  // Gravel in handfuls, thicker where the wind bares the ground and at the edge of the ruts, never under the wheels.
  for (let k = 0; k < 210; k++) {
    const s = -30 + 30 * b.random() ** 0.8, off = b.between(-1, 1) * (s < TRACK.sand + 9 ? 3.2 : 7.4), many = 2 + Math.floor(b.random() * 6);
    for (let i = 0; i < many; i++) {
      const t = s + b.between(-0.5, 0.5), o = off + b.between(-0.5, 0.5), r = 0.02 + 0.06 * b.random() ** 5;
      if (rut(t, o) > 0.05 || (Math.abs(o - 0.35) < 1.3 && i % 3)) continue;
      b.at(at(t, o, bed(t, o) + r * 0.15), b.random() * 6, () => b.stamp(`gravel ${Math.floor(b.random() * 6)} ${r > 0.05}`, (one) => { const big = r > 0.05 ? 0.06 : 0.03; one.clay(ellipsoid(big * 1.25, big * 0.72, big).uneven(big * 0.18, big * 1.4, one.random() * 9), { color: tinted(one, one.pick([0xb8674a, 0xa9805c, 0x8f6d58]), 0.14), kind: 'rock', wear: 0.2, ghost: true }, { cell: big * 0.7, error: 0.012 }); }));
    }
  }
  // Dry grass keeps the middle of the track, between the two wheels.
  for (let k = 0; k < 26; k++) { const s = -40 + 37 * b.random(), o = 0.35 + 0.3 * Math.sin(s * 0.11) + b.between(-0.35, 0.35); tuft(b, at(s, o, bed(s, o)), b.between(0.13, 0.24), b.pick([0xb59a52, 0xa8a05a, 0xc2a868])); }
  // Left: red boulders the frost brought down, a prickly pear, a tyre the sand has half taken.
  const rocks: [s: number, off: number, r: number, up: number][] = [[-10.2, 5.2, 1.25, 0], [-11.9, 4.5, 0.62, 0], [-8.7, 4.7, 0.5, 0], [-9.2, 6.9, 0.9, 0.05], [-13.2, 5.9, 0.45, 0], [-7.7, 5.9, 0.3, 0], [-12.6, 3.7, 0.24, 0], [-20.5, 5.4, 0.8, 0], [-21.6, 4.6, 0.4, 0], [-34, -5.6, 0.7, 0], [-33, -4.9, 0.34, 0], [-44, 5.2, 0.9, 0], [-45.2, 4.4, 0.36, 0], [-57, 5.6, 0.7, 0]];
  for (const [s, off, r, up] of rocks) b.at(at(s, off, up - r * 0.12), b.random() * 6, () => boulder(b, r, RED));
  on(b, -8.4, 5.9, () => pear(b, 1.75), 0.4);
  on(b, -21.4, 6.1, () => pear(b, 1.35), 1.4);
  on(b, -43.4, 6.3, () => pear(b, 1.5), 2.2);
  on(b, -7.5, 4.5, () => b.at([0, -0.16, 0], 0, () => tyre(b, 0.5), 1.15, 0.2), 0.7);
  for (const [s, off, size] of [[-11.9, 6, 0.4], [-8, 5.4, 0.3], [-13.6, 4.2, 0.32], [-16.4, 3.9, 0.3], [-15.2, -4.4, 0.36], [-18.6, -5, 0.3], [-25, 3.8, 0.34], [-28, -4, 0.4], [-31, 4.2, 0.3], [-38, -4.3, 0.36], [-39.5, 4, 0.3], [-49, -4.4, 0.4], [-52, 4.3, 0.36]] as const) tuft(b, at(s, off, 0), size, 0xa8a05a);
  agave(b, at(-12.8, 8.2, 0), 1.1); agave(b, at(-17.6, -6.4, 0), 0.9); agave(b, at(-30, 6.4, 0), 1);
  // Right: the main of the plain, on its blocks, that climbs the pier and joins the channel of the ring.
  const line: P3[] = [at(-66, -13.5, 0.62), at(-44, -11, 0.62), at(-24, -9.1, 0.64), at(-11, -8.6, 0.66), at(-5.4, -10.4, 0.7), at(-5.2, -10.6, 14.4), at(-3.4, -10.6, 14.9)];
  main(b, line, 0.27, { every: 5.5, mended: 9 });
  for (const s of [-63, -56, -49, -42, -35, -28.5, -22, -16.6, -11.6, -7.6]) {
    const t = s < -44 ? -13.5 + ((s + 66) / 22) * 2.5 : s < -24 ? -11 + ((s + 44) / 20) * 1.9 : s < -11 ? -9.1 + ((s + 24) / 13) * 0.5 : -8.6 - ((s + 11) / 5.6) * 1.8;
    on(b, s, t, () => { stone(b, 0.95, 0.42, 0.62, { ...STONE, color: tinted(b, 0xc9a273, 0.08) }, { bites: 5 }); b.at([0, 0.34, 0], b.between(-0.1, 0.1), () => stone(b, 0.62, 0.18, 0.5, { ...STONE, color: tinted(b, 0xb98a62, 0.08), ghost: true }, { bites: 3 })); }, b.between(-0.1, 0.1), -0.22);
  }
  on(b, -13.4, -8.05, () => b.at([0, 0.66, 0], Math.PI / 2, () => valve(b, 0.32, 0.34)));
  on(b, -12.4, -7.3, () => jug(b, 0.4, 0xb8623c), 0, 0.02);
}

// --- What stands on the horizon -----------------------------------------------------------------------------------
type Table = readonly [x: number, z: number, long: number, deep: number, high: number, turn: number];
/** Near: the butte the gate frames, the two masses each side of the tower, and the rest of the round. */
const NEAR: readonly Table[] = [
  [-452, -1090, 92, 74, 150, 0.4], [-820, -900, 190, 110, 92, 0.7], [330, -1300, 230, 120, 112, 0.1], [700, -960, 120, 90, 96, -0.5],
  [450, 960, 340, 170, 285, -0.35], [-430, 1010, 280, 140, 182, 0.4], [1190, 90, 150, 270, 170, 0.1], [1050, -480, 110, 90, 88, 0], [-1210, -60, 160, 290, 165, -0.1], [-1010, 560, 170, 120, 120, 0.6], [980, 590, 130, 150, 150, 0.3],
];
const FAR: readonly Table[] = [[-1300, -1650, 420, 170, 190, 0.6], [-120, -2080, 520, 160, 170, 0], [1230, -1700, 420, 170, 215, -0.6], [1960, 300, 170, 520, 230, 0], [1350, 1500, 420, 190, 330, 0.7], [-130, 1960, 460, 180, 330, 0], [-1450, 1420, 430, 190, 260, -0.7], [-1980, 200, 180, 520, 240, 0]];
const BEDS = [0xc07a66, 0xc98a78, 0xb56a58, 0xd39a83, 0xa85c4c, 0xcb8872] as const, PALE = [0xc9a3ac, 0xcfaaae, 0xbf98a5, 0xd3b0b0] as const;
function table(b: Builder, [x, z, a, c, h, turn]: Table, far: boolean, seed: number): void {
  const beds = far ? PALE : BEDS, looks = beds.map((color): Look => ({ color, kind: 'rock', wear: 0, ghost: true })), dust: Look = { color: far ? 0xcba7a6 : 0xc48b6c, kind: 'rock', wear: 0, ghost: true };
  const small = Math.min(a, c), skirt = 0.4 * h;
  const tone: Tone = (px, y, pz) => { const lay = (y + 5 * noise(px * 0.012 + seed, 2, pz * 0.012)) / (h * 0.085); return y < skirt * 0.86 ? dust : looks[((Math.floor(lay) * 7 + seed) % looks.length + looks.length) % looks.length]; };
  // Long columns down the cliffs, a ledge where a hard bed sticks out, rubble at the foot.
  const flutes = (px: number, y: number, pz: number) => small * (0.24 * noise(px * 1.3 / small + seed, y * 0.0012, pz * 1.3 / small) + 0.15 * noise(px * 3.4 / small, y * 0.002 + seed, pz * 3.4 / small) + 0.05 * noise(px * 8 / small, y * 0.004, pz * 8 / small + seed));
  b.at([x, dome(Math.hypot(x, z)) - 4, z], turn, () => b.clay(rule((px, y, pz) => {
    const t = y / h, fall = y < skirt ? 1.05 * (skirt - y) * (1 + 0.25 * noise(px * 0.02, 1, pz * 0.02)) : 0, step = t > 0.72 ? small * 0.07 : 0, bed = 0.018 * h * Math.sin(y * 0.16 + seed) * (y > skirt ? 1 : 0);
    return Math.max((Math.hypot(px / a, pz / c) - 1) * small * 0.92 - fall - flutes(px, y, pz) + step - bed, y - h - 0.05 * h * noise(px * 0.011, seed, pz * 0.011), -3 - y);
  }, [-a * 1.45 - skirt, -6, -c * 1.45 - skirt, a * 1.45 + skirt, h * 1.1, c * 1.45 + skirt], 2.6), tone, { cell: Math.max(5, small / (far ? 13 : 19)), error: far ? 2.6 : 1.3, care: 0.25, bump: 0 }));
}
const along = (list: readonly (readonly [number, number])[], from: number, to: number, beside: number): P3[] => {
  const line: P3[] = [];
  for (let k = 1; k < list.length; k++) { const [ax, az] = list[k - 1], [cx, cz] = list[k], long = Math.hypot(cx - ax, cz - az), n = Math.ceil(long / 14); for (let i = 0; i < n; i++) { const t = i / n, x = ax + (cx - ax) * t + ((cz - az) / long) * beside, z = az + (cz - az) * t - ((cx - ax) / long) * beside, r = Math.hypot(x, z); if (r > from && r < to) line.push([x, dome(r), z]); } }
  return line;
};
/** For who has no canton around: mesas, the road that winds down from the north, hedges, the tanks of the water company. */
export function country(b: Builder): void {
  const raw = b as unknown as { far: boolean }, was = raw.far;
  raw.far = false;
  NEAR.forEach((one, k) => b.apart(() => table(b, one, false, k * 3 + 1)));
  FAR.forEach((one, k) => b.apart(() => table(b, one, true, k * 5 + 2)));
  const road = along(APPROACHES.north, 312, 1400, 0), n = road.length - 1;
  b.sheet((u, v) => { const k = Math.min(n - 1, Math.floor(v * n)), t = v * n - k, [ax, ay, az] = road[k], [cx, cy, cz] = road[k + 1], long = Math.hypot(cx - ax, cz - az), w = (0.5 - u) * 6.4 * (1 + 0.1 * Math.sin(v * 90)); return [ax + (cx - ax) * t + ((cz - az) / long) * w, ay + (cy - ay) * t + 0.22 - 0.3 * Math.abs(u * 2 - 1) ** 3, az + (cz - az) * t - ((cx - ax) / long) * w]; }, 4, n * 2, 0.02, { color: 0xd8a872, kind: 'sand', ghost: true });
  for (const [side, from, to] of [[13, 330, 470], [-15, 350, 560], [22, 520, 700], [-12, 640, 830]] as const) {
    const line = along(APPROACHES.north, from, to, side);
    if (line.length > 2) b.tube(line.map(([x, y, z], k): P3 => [x + 1.5 * noise(k, 1, 2), y + 0.7, z]), (t) => 1.5 + 0.5 * Math.sin(t * 61) + 0.35 * Math.sin(t * 137), 7, { color: side > 0 ? 0x66803a : 0x7c8a40, kind: 'plain', wear: 0.2, ghost: true });
  }
  for (const [x, z, r, h, red] of [[-128, -392, 4.2, 7, 1], [-119, -399, 3.1, 5.4, 0], [52, -452, 3.8, 6.4, 0], [-176, -560, 4.6, 8, 1], [96, -610, 4.4, 7.6, 1], [-20, -735, 4.4, 8, 0], [330, 420, 4.4, 8, 1], [-310, 380, 4.2, 7, 0]] as const) b.at([x, dome(Math.hypot(x, z)) - 0.2, z], 0, () => {
    const a = red ? HUE.red : HUE.cream, c = red ? HUE.cream : HUE.red;
    b.lathe([[r * 1.06, 0], [r * 1.06, 0.6], [r, 0.7], [r, h * 0.42]], 18, { color: a, kind: 'metal', wear: 0.25, ghost: true });
    b.lathe([[r, h * 0.42], [r, h * 0.66]], 18, { color: c, kind: 'metal', wear: 0.2, ghost: true });
    b.lathe([[r, h * 0.66], [r, h], [r * 1.05, h + 0.1], [r * 0.6, h + 1.1], [0, h + 1.5]], 18, { color: a, kind: 'metal', wear: 0.25, ghost: true });
    b.tube([[r + 0.3, 0.2, 0], [r + 0.3, h + 0.6, 0], [r * 0.4, h + 1.4, 0]], 0.18, 6, { color: HUE.water, kind: 'metal', ghost: true });
  });
  raw.far = was;
}
