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
/** Its beds, from the bed of the sea up: thickness, how far each stands out of the one over it (m), colour. Thin pale ones between thick red ones. */
const BEDS: readonly [thick: number, out: number, color: number][] = [[1.7, 0.2, 0x94473a], [0.3, 0.5, 0xd0967a], [1.05, 0.12, 0xa9553f], [1.75, 0.42, 0xb05840], [0.26, 0.55, 0xd8a688], [0.75, 0.1, 0x9c4c3c], [2.05, 0.3, 0xb8634a], [0.3, 0.6, 0xcf9276], [0.95, 0.12, 0xa65341], [1.5, 0.4, 0xb25b44], [0.28, 0.5, 0xd6a184], [1.05, 0.3, 0xad5a45], [0.3, 0.4, 0xcf9276], [3, 0.2, 0xa85642]];
/** The old bank, in one piece: beds that lie flat, each broken in blocks where it dries, whole corners gone, salt on every ledge and heaped at its foot. */
export function bank(b: Builder, part: 0 | 1): void {
  const line = outline(part), way = [0]; for (let k = 1; k < line.length; k++) way.push(way[k - 1] + Math.hypot(line[k].x - line[k - 1].x, line[k].z - line[k - 1].z));
  const long = way[way.length - 1], seed = part * 40 + 3;
  const point = (m: number) => { let lo = 0, hi = line.length - 1; while (hi - lo > 1) { const k = (lo + hi) >> 1; if (way[k] <= m) lo = k; else hi = k; } const f = (m - way[lo]) / (way[hi] - way[lo] || 1), p = line[lo], q = line[hi], mix = (a: number, c: number) => a + (c - a) * f; return { x: mix(p.x, q.x), z: mix(p.z, q.z), top: mix(p.top, q.top), nx: mix(p.nx, q.nx), nz: mix(p.nz, q.nz) }; };
  const dice = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7 + seed) * 43758.5453; return v - Math.floor(v); };
  // The great faces of the bank: flat from one corner to the next, 3 to 8 m.
  const corners: [at: number, out: number][] = [[0, 0.3]]; for (let n = 1; corners[n - 1][0] < long; n++) corners.push([corners[n - 1][0] + 2 + 5.5 * dice(n, 200) ** 1.4, n % 2 ? 1 + 1.1 * dice(n, 201) : 0.05 + 0.4 * dice(n, 201)]);
  const face = (m: number) => { let i = 1; while (i < corners.length - 1 && corners[i][0] < m) i++; const [a, p] = corners[i - 1], [c, q] = corners[i]; return p + ((q - p) * (m - a)) / (c - a); };
  // Where a corner of it has come down, m along: what fell lies under it.
  const gaps: [at: number, half: number, deep: number][] = []; for (let m = b.between(2, 5); m < long; m += b.between(5, 11)) gaps.push([m, b.between(0.5, 1.2), b.between(0.45, 0.95)]);
  // Blocks of each bed: where each ends, how far it stands out, how it is turned.
  const blocks = BEDS.map(([thick], k) => { const list: [end: number, out: number, turn: number][] = []; for (let m = -dice(k, 7) * 2, n = 0; m < long + 4; n++) { m += Math.max(0.9, (0.9 + 3.6 * dice(n, k) ** 1.6) * Math.min(1.5, 0.75 + 0.4 * thick)); list.push([m, 0.34 * dice(n, k + 60) - (dice(n, k + 30) < 0.12 ? 0.28 : 0), (dice(n, k + 90) - 0.5) * 0.26]); } return list; });
  const block = (k: number, m: number) => { const list = blocks[k]; let i = 0; while (i < list.length - 1 && list[i][0] < m) i++; const start = i ? list[i - 1][0] : m - 1, end = list[i][0]; return { i, start, end, out: list[i][1] + list[i][2] * (m - (start + end) / 2) }; };
  // Rows, from the top: the ledge of a bed, its edge, its face, its foot.
  const base = [-1.5]; for (const [thick] of BEDS) base.push(base[base.length - 1] + thick);
  const rows: { bed: number; at: number; back: number }[] = []; for (let k = BEDS.length - 1; k >= 0; k--) { const n = b.far ? (BEDS[k][0] > 1 ? 2 : 1) : Math.max(1, Math.round(BEDS[k][0] / 0.42)); rows.push({ bed: k, at: 0, back: 0.05 }); for (let i = 0; i < n; i++) rows.push({ bed: k, at: Math.min(0.3, 0.07 / BEDS[k][0]) + ((1 - Math.min(0.3, 0.07 / BEDS[k][0])) * (b.far ? i * 1.6 : i)) / n, back: 0 }); rows.push({ bed: k, at: 1, back: 0.07 }); }
  const du = b.far ? 0.5 : 0.21, columns = Math.round(long / du);
  relief(b, columns, rows.length, (i, j) => {
    const row = rows[Math.max(0, j - 1)], k = row.bed; let m = (i / columns) * long;
    // A joint falls between two columns: both come to it, and the corner of the block is sharp.
    if (i > 0 && i < columns) { const own = block(k, m); if (own.end - m < du / 2) m = own.end - 0.012; else if (m - own.start < du / 2) m = own.start + 0.012; }
    const p = point(m), top = p.top - 0.06, foot = Math.min(bedLevel(p.x + p.nx * 3.6, p.z + p.nz * 3.6), p.top - 0.3) - 0.35, h = top - foot, thin = Math.min(1, h / 2.4), lift = 0.45 * noise(m * 0.05, 2, seed) + 0.05 * noise(m * 0.5, 5, seed);
    if (j < 1) return { p: [p.x - p.nx * 0.6, top + 0.02, p.z - p.nz * 0.6], color: 0xe9e2de };
    const y = Math.max(foot, Math.min(top, base[k + 1] - BEDS[k][0] * row.at + lift)), down = top - y, own = block(k, m), [, , color] = BEDS[k];
    let step = 0; for (let n = BEDS.length - 1; n > k; n--) if (base[n] + lift < top - 0.3) step += BEDS[n - 1][1] * (0.55 + 0.9 * dice(n, 300 + Math.floor(m / 9)) * 0.5 + 0.45 * noise(m * 0.12, n * 2.3, seed));
    let gone = 0; for (const [at, half, deep] of gaps) { const off = Math.abs(m - at - 0.35 * (dice(k, 400) - 0.5)); if (off < half * (0.7 + 0.5 * dice(k, 401))) gone = Math.max(gone, deep * (0.55 + 0.45 * dice(k, 402))); }
    const ease = Math.min(1, down / 0.9), fine = noise(m * 1.7, y * 2.1, seed), heap = smooth(foot + Math.min(1.1, h * 0.25) * (0.7 + 0.6 * noise(m * 0.3, 9, seed) + (gone ? 0.35 : 0)), foot, y), lip = 0.2 * Math.exp(-(((down - 0.2) / 0.26) ** 2)) * (0.7 + 0.6 * noise(m * 0.8, 6, seed));
    const out = lip + thin * (face(m) * ease + step + own.out * ease - gone * ease - row.back) + 0.035 * fine + 1.2 * thin * heap ** 1.5;
    // Salt: a crust on the lip, that has run down between the blocks; a line on each ledge; heaped at the foot by the wind.
    const drip = 0.7 + 0.45 * noise(m * 0.7, 1, seed) + 1.5 * Math.max(0, noise(m * 1.9, 4, seed)) ** 1.3, crust = smooth(drip + 0.16, drip - 0.1, down), ledge = row.at === 0 ? 0.95 * smooth(-0.45, 0.05, noise(m * 0.22, k * 3.1, seed)) : 0, low = smooth(0.12, 0.5, heap);
    let c = mixed(color, dice(own.i, k + 500) > 0.5 ? 0xc27a5c : 0x8a4236, 0.32 * dice(own.i, k + 510)); c = mixed(c, fine > 0 ? 0xc98a6a : 0x7c3c30, Math.abs(fine) * 0.3); c = mixed(c, 0xd9906e, 0.16);
    return { p: [p.x + p.nx * out, y, p.z + p.nz * out], color: mixed(c, 0xefe8e2, Math.max(0.03, Math.min(0.97, Math.max(crust * 0.97, ledge, low * 0.96)))), open: row.at === 1 ? 0.7 : gone && down > 0.9 ? 0.84 : 1 };
  }, { crease: 0.93, step: 1 });
  // The wind has heaped the salt there, as against anything that stands.
  for (let m = 2; m < long; m += b.between(3.6, 6.5)) { const p = point(m), out = 0.06 * (p.top - bedLevel(p.x, p.z)) + 1.7, x = p.x + p.nx * out, z = p.z + p.nz * out, y = bedLevel(x, z); if (p.top - y < 1.2) continue; b.at([x, y - 0.05, z], Math.atan2(p.nx, p.nz), () => drift(b, b.between(5, 8), b.between(1.6, 3), b.between(0.6, 1.15), Math.round(m * 3))); }
  // What has fallen: blocks of the beds, a few great ones, most of them under a gap.
  for (const [m, , deep] of gaps) for (let k = 0, n = 3 + Math.floor(deep * 5); k < n; k++) {
    const p = point(Math.max(0, Math.min(long, m + b.between(-1.6, 1.6)))), h = p.top - bedLevel(p.x + p.nx * 4, p.z + p.nz * 4); if (h < 1.6) { b.random(); continue; }
    const r = b.between(0.16, 0.36) * (b.random() < 0.22 ? 2.2 : 1), far = 0.18 * h + 2.3 + b.between(0, 2) + r, x = p.x + p.nx * far, z = p.z + p.nz * far, y = bedLevel(x, z), hue = b.pick([0x9c5040, 0xa9604a, 0xb46a50, 0xc08a70]);
    b.at([x, y - r * 0.3, z], b.random() * 6, () => b.clay(box(r * 2.1, r * 1.3, r * 1.6, r * 0.1).uneven(r * 0.16, r * 0.8, Math.floor(b.random() * 99), 2), (px, py) => ({ color: mixed(hue, 0xe9e2de, Math.max(smooth(r * 0.75, r * 1.15, py + r * 0.2 * noise(px * 4, py, 2)), smooth(r * 0.55, r * 0.3, py)) * 0.85), kind: 'rock', wear: 0 }), { cell: Math.max(0.05, r / 6), error: r * 0.02, floor: -0.1, bump: r * 0.1 }), b.between(-0.25, 0.25), b.between(-0.25, 0.25));
  }
}
/** The face of the quay toward the sea: great blocks, rings, the ladder of the pilots, the green line that is now a white one. */
export function quayWall(b: Builder, long: number, h = QUAY): void {
  for (let r = 0; r < 4; r++) for (let x = -long / 2, k = 0; x < long / 2 - 0.3; k++) { const w = Math.min(long / 2 - x, b.between(1.1, 2.1)); b.at([x + w / 2, (r * h) / 4 - 0.1, 0.18 - 0.05 * r], 0, () => small(b, box(w - 0.025, h / 4 + 0.02 + (r ? 0 : 0.1), 0.9, 0.06).at(0, 0, -0.42).uneven(0.035, 0.7, k * 5 + r), { color: mixed(tinted(b, 0xc09c8c, 0.08), 0xf0e6e4, r > 1 ? 0.25 : 0.05), kind: 'stone', wear: 0.2 }, 0.1)); x += w; }
  b.at([long * 0.2, 0, 0.42], 0, () => { for (const s of [-0.24, 0.24]) balk(b, [s, -0.2, 0.04], [s, h + 0.2, -0.12], 0.08, 0.08, WOOD); for (let y = 0.2; y < h; y += 0.3) b.tube([[-0.24, y, 0.02], [0.24, y, 0.02]], 0.025, 5, { ...WOOD, ghost: true }); });
  b.at([-long * 0.25, h * 0.62, 0.36], 0, () => { b.tube(Array.from({ length: 15 }, (_, k): P3 => [Math.sin((k / 14) * 6.283) * 0.24, -0.24 + Math.cos((k / 14) * 6.283) * 0.24, 0.08]), 0.04, 6, { color: H.rust, kind: 'metal', wear: 0.5, ghost: true }, false); });
  b.at([0, 0, 0.5], 0, () => drift(b, long, 1.8, 0.5, Math.round(long)));
}
