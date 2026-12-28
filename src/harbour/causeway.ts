import type { Builder, Look, P3 } from '../architecture/mesh';
import { balk, box, capsule, drift, fence, fuse, H, lampPost, mixed, noise, relief, rope, small, SNOW, tinted, bollard, coil, smoothClay } from './kit';
import { smooth } from './hull';
import { bedLevel, BEND, LANDING, paved, QUAY, ROAD, roadLevel, WAY } from './plan';

/** All that goes along the road, in the frame of the town: its edges, its rails, its lanterns, the rock it climbs on. */
const spot = (s: number, off: number, up = 0): P3 => { const [x, z] = WAY.beside(s, off); return [x, roadLevel(s) + up, z]; };
const WOOD: Look = { color: 0x74462c, kind: 'wood', wear: 0.3 };
export const LONG = WAY.length;
const S = { bend: BEND, quay: WAY.locate(4.5, 60, 12)!.s };

/** A low wall of great stones along an edge, each set by hand, some gone. */
function border(b: Builder, from: number, to: number, side: 1 | -1, h = 0.34): void {
  for (let s = from; s < to; ) {
    const long = b.between(0.7, 1.35), m = s + long / 2, edge = side > 0 ? paved(m)[0] : paved(m)[1], tall = h * b.between(0.8, 1.15);
    s += long;
    if (b.random() < 0.05) continue;
    const [x, y, z] = spot(m, side * (edge + 0.22)); b.at([x, y - 0.35, z], WAY.heading(m) + Math.PI / 2 + b.between(-0.03, 0.03), () => small(b, box(long - 0.03, tall + 0.35, 0.44, 0.07).uneven(0.03, 0.5, Math.floor(m * 7)), { color: tinted(b, 0xc7a491, 0.08), kind: 'stone', wear: 0.16 }, 0.075));
  }
}
function rail(b: Builder, from: number, to: number, side: 1 | -1): void {
  const n = Math.max(1, Math.round((to - from) / 1.75)), line: P3[] = []; for (let k = 0; k <= n; k++) { const s = from + ((to - from) * k) / n; line.push(spot(s, side * ((side > 0 ? paved(s)[0] : paved(s)[1]) + 0.22), 0.1)); }
  fence(b, line, 0.92, WOOD);
}
/** Light that comes from everything at once, under the hull and against the walls: x, y over the quay, z, how far, how much. No lamp is seen there. */
const GLOW: [x: number, y: number, z: number, reach: number, level: number][] = [
  [-8.5, 7, -9, 13, 0.7], [-8, 8, -16, 14, 0.75], [-7, 8, -23, 14, 0.75], [-13, 12, -7, 15, 0.95], [-20, 13, -8, 15, 0.9], [-6, 13.5, -15, 15, 0.9], [-2, 13.5, -23, 14, 0.7], [-17, 6, -8, 12, 0.6], [-3.5, 6, -30, 13, 0.5], [-15, 5, -16, 12, 0.4], [-16, 5, -24, 12, 0.4], [-4, 8.5, -21, 14, 0.4], [-9, 8.5, -11, 13, 0.4], [-2, 11, -31, 13, 0.5], [2, 13, -41, 13, 0.5], [-4, 17, -6, 14, 0.8], [2, 16.5, -17, 13, 0.6],
  // Along the side of the cargo, a boat's length from its plates: it is the great red mass of the picture.
  [-19.9, 12, -16.2, 12, 1.5], [-19.9, 18, -16.2, 11, 1.2], [-12.0, 10, -20.4, 13, 1.5], [-11.2, 17, -19.9, 12, 1.35], [-3.5, 9.5, -25.5, 13, 1.5], [-2.7, 17, -25.0, 12, 1.35], [3.8, 11, -32.6, 13, 1.35], [4.2, 18, -32.3, 12, 1.2], [10.5, 13, -41.3, 13, 1.2], [11.0, 19, -41.0, 11, 0.9],
  [0.5, 2.6, 3, 7, 0.3], [0.5, 3, -4, 8, 0.35], [-9.5, 5.5, 0.5, 9, 0.6], [-6.5, 3.6, -1, 8, 0.6], [-12.5, 4.5, -2.5, 9, 0.55], [-3, 3, 1.5, 7, 0.3], [2, 5, -42, 12, 0.5], [-9, 5, -36, 13, 0.35], [2, 5, -55, 14, 0.35], [15.5, 13, -62, 13, 0.6],
];
/** `part` 0: along the quay; 1: the climb. */
export function edges(b: Builder, part: number): void {
  if (part === 0) {
    for (const [x, y, z, reach, level] of GLOW) b.lamp([x, QUAY + y, z], reach, level * 0.55);
    border(b, S.bend - 8.4, S.bend + 8, -1);
    rail(b, S.bend - 7.4, S.bend - 1.5, -1); rail(b, S.bend, S.bend + 8, -1);
    for (const s of [S.bend - 8.2, S.bend - 0.8, S.bend + 8.6]) { const [x, y, z] = spot(s, -paved(s)[1] - 0.25); b.at([x, y, z], WAY.heading(s), () => lampPost(b, 1.5, 1.25)); }
    for (const s of [S.bend + 12, S.bend + 20]) { const [x, y, z] = spot(s, paved(s)[0] + 0.35); b.at([x, y, z], WAY.heading(s), () => lampPost(b, 1.6, 1.15)); }
    // The quay toward the south: bollards, a rope between them, stones.
    for (let s = S.quay; s < S.bend - 27; s += 7.4) { const [x, y, z] = spot(s, -paved(s)[1] - 0.5); b.at([x, y, z], b.random(), () => bollard(b)); if (Math.round(s) % 3 === 0) b.at([x - 0.7, y, z + 0.5], 0, () => coil(b, 0.36, 5, 0.04)); }
    return;
  }
  const end = LONG - 8;
  border(b, S.bend + 8, end, -1); border(b, S.bend + 27, end, 1);
  rail(b, S.bend + 9.4, end, -1); rail(b, S.bend + 27, end, 1);
  for (let s = S.bend + 17, k = 0; s < end; s += 8.5, k++) { const side = k % 2 ? 1 : -1, [x, y, z] = spot(s, side * ((side > 0 ? paved(s)[0] : paved(s)[1]) + 0.3)); if (side > 0 && s < S.bend + 28) continue; b.at([x, y, z], WAY.heading(s), () => lampPost(b, 1.55, 1.2)); }
  // The landing: a ring of posts, two great lamps at the door.
  const toDoor = Math.atan2(-Math.sin(0.96), -Math.cos(0.96)), line: P3[] = [];
  for (let k = 0; k <= 9; k++) { const a = toDoor + 1.9 - (k / 9) * 2.35 + Math.PI * 1.02 + 0.28; line.push([LANDING.x + Math.sin(a) * (LANDING.half - 0.25), LANDING.y - 0.02, LANDING.z + Math.cos(a) * (LANDING.half - 0.25)]); }
  fence(b, line, 0.95, WOOD);
  for (const k of [2, 6]) b.at(line[k], 0.3, () => lampPost(b, 1.7, 1.25));
}

/** What the road climbs on, seen from above: the line of its edge with the way out, from the quay round the landing and back. `part` 0: the side of the sea, and the head; 1: the side of the ship. */
function outline(part: 0 | 1): { x: number; z: number; top: number; nx: number; nz: number }[] {
  const raw: { x: number; z: number; top: number; nx: number; nz: number }[] = [], end = LANDING.half + 0.05;
  const along = (s: number, side: 1 | -1) => { const edge = (side > 0 ? paved(s)[0] : paved(s)[1]) + 0.42, [x, z] = WAY.beside(s, side * edge), { dx, dz } = WAY.at(s); return Math.hypot(x - LANDING.x, z - LANDING.z) > end ? { x, z, top: roadLevel(s), nx: dz * side, nz: -dx * side } : null; };
  const round = (a: number) => ({ x: LANDING.x + Math.sin(a) * end, z: LANDING.z + Math.cos(a) * end, top: LANDING.y, nx: Math.sin(a), nz: Math.cos(a) });
  if (!part) { for (let s = BEND - 5; s < WAY.length; s += 0.1) { const p = along(s, -1); if (p) raw.push(p); else break; } const q = raw[raw.length - 1]; for (let a = Math.atan2(q.x - LANDING.x, q.z - LANDING.z); a < 3.7; a += 0.013) raw.push(round(a)); }
  else { const back: typeof raw = []; for (let s = BEND + 3; s < WAY.length; s += 0.1) { const p = along(s, 1); if (p) back.push(p); else break; } const q = back[back.length - 1]; for (let a = -2.5, to = Math.atan2(q.x - LANDING.x, q.z - LANDING.z); a < to; a += 0.013) raw.push(round(a)); raw.push(...back.reverse()); }
  // The way out turns slowly where the road meets the head.
  return raw.map((p, k) => { let nx = 0, nz = 0; for (let d = -14; d <= 14; d++) { const o = raw[Math.max(0, Math.min(raw.length - 1, k + d))]; nx += o.nx; nz += o.nz; } const l = Math.hypot(nx, nz) || 1; return { ...p, nx: nx / l, nz: nz / l }; }).reverse();
}
/** Its hard beds, m over the bed of the sea: thin, they stick out and carry salt; between them the soft red earth has gone back. */
const HARD: readonly [low: number, high: number][] = [[1.5, 2.15], [4.3, 5.1], [7.6, 8.6]];
const REDS = [0x8a4434, 0xa25a43, 0x7d3a2f, 0xb06a4e, 0x8f4a3a, 0x9c5540, 0x82403a];
/** The old bank, in one piece, as the sea and the rain have cut it: spurs and gullies from top to foot, hard beds broken in slabs, a thick crust of salt on its lip that has run down. */
export function bank(b: Builder, part: 0 | 1): void {
  const line = outline(part), way = [0]; for (let k = 1; k < line.length; k++) way.push(way[k - 1] + Math.hypot(line[k].x - line[k - 1].x, line[k].z - line[k - 1].z));
  const long = way[way.length - 1], seed = part * 40 + 3;
  const point = (m: number) => { let lo = 0, hi = line.length - 1; while (hi - lo > 1) { const k = (lo + hi) >> 1; if (way[k] <= m) lo = k; else hi = k; } const f = (m - way[lo]) / (way[hi] - way[lo] || 1), p = line[lo], q = line[hi], mix = (a: number, c: number) => a + (c - a) * f; return { x: mix(p.x, q.x), z: mix(p.z, q.z), top: mix(p.top, q.top), nx: mix(p.nx, q.nx), nz: mix(p.nz, q.nz) }; };
  // Gullies: where, half their width, how deep. Sharp at the bottom, they open toward the foot.
  const cuts: [number, number, number][] = []; for (let m = b.between(0.6, 2); m < long; m += b.between(1.5, 4.4)) cuts.push([m, b.between(0.45, 1.15), b.between(0.4, 1.35)]);
  const gully = (m: number, y: number, h: number) => { let deep = 0; for (const [at, wide, d] of cuts) { const off = Math.abs(m - at - 0.5 * noise(y * 0.35, at, 3)) / (wide * (0.75 + 0.6 * (1 - Math.min(1, y / Math.max(1, h))))); if (off < 1) deep = Math.max(deep, d * (1 - off) ** 1.35); } return deep; };
  const dice = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7 + seed) * 43758.5453; return v - Math.floor(v); };
  // Slabs of each hard bed: their length, how far each still sticks out; one in five has fallen.
  const slabs = HARD.map((_, k) => { const list: [end: number, out: number, tilt: number][] = []; for (let m = 0, n = 0; m < long + 3; n++) { m += 0.7 + 4.2 * dice(n, k) ** 2; list.push([m, dice(n, k + 30) < 0.25 ? -0.1 : 0.1 + 0.6 * dice(n, k + 60), (dice(n, k + 90) - 0.5) * 0.16]); } return list; });
  /** 0..1: a bed thins out and comes back further on. */
  const there = (k: number, m: number) => smooth(-0.22, 0.2, noise(m * 0.11, k * 5.3, seed + 4));
  const slab = (k: number, m: number) => { const list = slabs[k]; let i = 0; while (i < list.length - 1 && list[i][0] < m) i++; const start = i ? list[i - 1][0] : 0, near = Math.min(m - start, list[i][0] - m); return { out: list[i][1] * (near < 0.11 ? 0.2 : 1) * there(k, m), tilt: list[i][2] * (m - start) }; };
  // Rows: at each edge of a hard bed, and between them every 28 cm.
  const rows: { y: number; bed: number; at: number }[] = []; let high = 13;
  for (let k = HARD.length - 1; k >= -1; k--) { const top = k < 0 ? -1.4 : HARD[k][1], n = Math.max(2, Math.round((high - top) / 0.28)); for (let i = 0; i < n; i++) rows.push({ y: high - ((high - top) * i) / n - (i ? 0 : 0.01), bed: -1, at: i / n }); if (k < 0) break; rows.push({ y: top + 0.02, bed: -1, at: 1 }, { y: top, bed: k, at: 0 }, { y: HARD[k][0], bed: k, at: 1 }); high = HARD[k][0] - 0.02; }
  const du = 0.2, columns = Math.round(long / du);
  relief(b, columns, rows.length + 1, (i, j) => {
    const m = (i / columns) * long, p = point(m), top = p.top - 0.06, foot = Math.min(bedLevel(p.x + p.nx * 3.6, p.z + p.nz * 3.6), p.top - 0.3) - 0.35, h = top - foot, thin = Math.min(1, h / 2.4), row = rows[Math.max(0, j - 2)], lift = 1.1 * noise(m * 0.055, 2, seed) + 0.16 * noise(m * 0.4, 5, seed);
    if (j < 1) return { p: [p.x - p.nx * 0.6, top + 0.02, p.z - p.nz * 0.6], color: 0xe9e2de };
    const own = row.bed >= 0 ? slab(row.bed, m) : null, y = Math.max(foot, Math.min(top, row.y + lift + (own?.tilt ?? 0))), down = top - y, cut = gully(m, y - foot, h) * Math.min(1, down / 0.9);
    // Each bed that is still there has kept what is under it further out.
    let step = 0, over = 9; for (let k = 0; k < HARD.length; k++) { const edge = HARD[k][1] + lift; if (edge < top - 0.5 && edge > y + 0.02) { const is = there(k, m); step += (0.4 + 0.8 * Math.max(-0.3, noise(m * 0.17, k * 1.7, seed))) * is; if (is > 0.3) over = Math.min(over, HARD[k][0] + lift - y); } }
    const fine = noise(m * 1.9, y * 2.3, seed), spur = 0.55 * noise(m * 0.23, 4 + y * 0.05, seed) * Math.min(1, down / 1.4), under = -0.34 * smooth(1.3, 0, over) * (over < 9 ? 1 : 0), talus = 1.9 * smooth(foot + Math.min(2.1, h * 0.4), foot, y) ** 1.4 * (0.6 + 0.7 * noise(m * 0.33, 9, seed)), lip = 0.2 * Math.exp(-(((down - 0.22) / 0.3) ** 2)) * (0.6 + 0.8 * noise(m * 0.8, 6, seed));
    const flutes = 0.07 * Math.abs(noise(m * 2.6, y * 0.35, seed + 2)) * (row.bed < 0 ? 1 : 0.2), out = lip + thin * (0.17 * down + step + spur + under + (own ? own.out * Math.min(1, down / 0.8) : 0) - cut * (own ? 0.72 : 1) + talus - flutes) + 0.05 * fine + 0.03 * noise(m * 4.3, y * 4.7, seed);
    // Salt: a crust as thick as an arm on the lip, that has run down the gullies; on what sticks out; blown against the foot.
    const drip = 0.95 + 0.55 * noise(m * 0.7, 1, seed) + 1.6 * Math.max(0, noise(m * 2.1, 4, seed)) ** 1.4 + 0.9 * cut, crust = smooth(drip + 0.14, drip - 0.1, down), shelf = own ? row.bed : row.at === 1 ? HARD.findIndex(([, edge]) => Math.abs(edge + 0.02 - row.y) < 0.03) : -1, ledge = shelf >= 0 && row.at !== (own ? 1 : 9) && down > 0.4 ? 0.95 * there(shelf, m) : 0, low = smooth(foot + 1.1 + 0.6 * fine + 0.5 * noise(m * 0.5, 3, seed), foot + 0.35, y);
    const bandAt = y * 1.35 + 0.35 * noise(m * 0.2, y * 0.4, seed) + 40, band = Math.floor(bandAt), blend = smooth(0.72, 1, bandAt - band);
    let c = own ? mixed(0xa86a50, 0x8a4c3c, dice(Math.floor(m), row.bed)) : mixed(REDS[band % REDS.length], REDS[(band + 1) % REDS.length], blend); c = mixed(c, 0x5e2a24, Math.min(0.55, cut * 0.5)); c = mixed(c, fine > 0 ? 0xb87a5e : 0x6a3328, Math.abs(fine) * 0.38); c = mixed(c, 0xd9c3b8, 0.35 * smooth(0.25, 0.6, noise(m * 1.1, y * 0.18, seed + 7)));
    return { p: [p.x + p.nx * out, y, p.z + p.nz * out], color: mixed(c, 0xefe8e2, Math.max(0.04, Math.min(0.97, Math.max(crust * 0.97, ledge, low * 0.94)))), open: Math.max(0.3, 1 - 0.5 * Math.min(1, cut) - (over < 0.55 && row.bed < 0 ? 0.38 * (1 - over / 0.55) : 0) - (own && row.at > 0.5 ? 0.2 : 0)) };
  }, { crease: 0.86 });
  // What has fallen: blocks of the hard beds, a few great ones, many small, most of them under a gully.
  for (const [m, , deep] of cuts) for (let k = 0, n = 1 + Math.floor(deep * 3); k < n; k++) {
    const p = point(Math.max(0, Math.min(long, m + b.between(-1, 1)))), h = p.top - bedLevel(p.x + p.nx * 4, p.z + p.nz * 4); if (h < 1.6) { b.random(); continue; }
    const r = b.between(0.16, 0.36) * (b.random() < 0.18 ? 2.3 : 1), far = 0.12 * h + 1.9 + b.between(0, 2) + r, x = p.x + p.nx * far, z = p.z + p.nz * far, y = bedLevel(x, z), hue = b.pick([0x8a4a3a, 0x9c5b47, 0x7a3d31, 0xa8705c]);
    b.at([x, y - r * 0.3, z], b.random() * 6, () => b.clay(box(r * 2.1, r * 1.3, r * 1.6, r * 0.16).uneven(r * 0.2, r * 0.8, Math.floor(b.random() * 99), 2), (px, py) => ({ color: mixed(hue, 0xe9e2de, Math.max(smooth(r * 0.75, r * 1.15, py + r * 0.2 * noise(px * 4, py, 2)), smooth(r * 0.55, r * 0.3, py)) * 0.85), kind: 'rock', wear: 0 }), { cell: Math.max(0.05, r / 6), error: r * 0.02, floor: -0.1, bump: r * 0.1 }), b.between(-0.25, 0.25), b.between(-0.25, 0.25));
  }
}
/** The face of the quay toward the sea: great blocks, rings, the ladder of the pilots, the green line that is now a white one. */
export function quayWall(b: Builder, long: number, h = QUAY): void {
  for (let r = 0; r < 4; r++) for (let x = -long / 2, k = 0; x < long / 2 - 0.3; k++) { const w = Math.min(long / 2 - x, b.between(1.1, 2.1)); b.at([x + w / 2, (r * h) / 4 - 0.1, 0.18 - 0.05 * r], 0, () => small(b, box(w - 0.025, h / 4 + 0.02 + (r ? 0 : 0.1), 0.9, 0.06).at(0, 0, -0.42).uneven(0.035, 0.7, k * 5 + r), { color: mixed(tinted(b, 0xc09c8c, 0.08), 0xf0e6e4, r > 1 ? 0.25 : 0.05), kind: 'stone', wear: 0.2 }, 0.1)); x += w; }
  b.at([long * 0.2, 0, 0.42], 0, () => { for (const s of [-0.24, 0.24]) balk(b, [s, -0.2, 0.04], [s, h + 0.2, -0.12], 0.08, 0.08, WOOD); for (let y = 0.2; y < h; y += 0.3) b.tube([[-0.24, y, 0.02], [0.24, y, 0.02]], 0.025, 5, { ...WOOD, ghost: true }); });
  b.at([-long * 0.25, h * 0.62, 0.36], 0, () => { b.tube(Array.from({ length: 15 }, (_, k): P3 => [Math.sin((k / 14) * 6.283) * 0.24, -0.24 + Math.cos((k / 14) * 6.283) * 0.24, 0.08]), 0.04, 6, { color: H.rust, kind: 'metal', wear: 0.5, ghost: true }, false); });
  b.at([0, 0, 0.5], 0, () => drift(b, long, 1.8, 0.5, Math.round(long)));
}
