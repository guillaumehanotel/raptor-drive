import { adobe, rubble, stone, vigas } from '../../architecture/clay/masonry';
import { archway, box, carve, cylinder, ellipsoid, fuse, prism, rect, round, type Shape } from '../../architecture/clay/sdf';
import { bent, curve, rectangle, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { boards, climber, crate, foliage, HUE, lantern, main, pot, sack, sash, shelf, shutters, sill, timber, valve, door } from '../fittings';
import type { House } from '../house';
import { blossom, boots, bucket, chain, chair, chevrons, cup, drum, hoist, kettle, lerp, log, rim, rope, shade, stool, table, tin, tool, tyre } from '../parts-a';

const YELLOW: Look = { color: 0xf2bb35, kind: 'metal', wear: 0.05 }, CREAM = 0xe3cfa4, BEAM: Look = { color: 0x7d5538, kind: 'wood', wear: 0.2 }, SOIL = 0x4a2f20, FLOOR = 0.05;
/** The hall: its middle, half its width, its eaves, how high the roof goes over them. */
const X = -2.05, HALF = 4.25, EAVES = 2.95, RISE = 2.25, BACK = -7.2, PIT: P3 = [-3.85, 0, -1.25];
/** The curve of the roof, from one eave to the other, `t` in -1..1; it sags toward the back. */
const vault = (t: number, z: number, up = 0): P3 => { const a = t * 1.5, k = (Math.cos(a) - Math.cos(1.5)) / (1 - Math.cos(1.5)), sag = 0.16 * Math.sin((Math.max(BACK, Math.min(0, z)) / BACK) * Math.PI); return [X + (Math.sin(a) / Math.sin(1.5)) * (HALF + 0.42 + up * 0.6), EAVES - 0.12 + RISE * (k > 0.05 ? k ** 0.82 : k * 1.715) + up - sag, z]; };

/** The windows of the back wall. */
const DAYS = [-5.2, -3.9, 0.45];
/** m of the roof over the eaves, at `x` from its middle. */
const height = (x: number): number => vault(Math.asin((x / (HALF + 0.42)) * Math.sin(1.5)) / 1.5, 0)[1] - EAVES;

/**
 * Potiron, a pumpkin, has one pit. In the morning it is empty and trucks stand over it; at noon he fills it with earth, and
 * in the afternoon people come to be repotted: the hoist that lifts engines lifts them out of a pot that has become too tight.
 * In the yard waits a chassis whose owner has not come back. A plant has grown in it; he waters it and does not charge.
 */
export const house: House = {
  name: 'Garage et rempotage', w: 13, deep: 8,
  draw(b) { ground(b); hall(b); roof(b); pit(b); shop(b); truck(b); office(b); yard(b); front(b); },
  folk: [
    { who: 'pumpkin.0', at: [-0.62, FLOOR, 0.78], face: -0.42, act: 'wrench', holds: 'wrench' },
    { who: 'leek', at: [PIT[0], -0.2, PIT[2]], face: 0.35, act: 'talk' },
  ],
};

function ground(b: Builder): void {
  b.clay(box(12.7, 0.6, 8.9, 0.05).at(0, FLOOR - 0.6, -3.75).uneven(0.018, 1.3, 4, 2), (x, _, z) => ({ color: Math.hypot(x - 0.6, z + 0.4) < 0.75 + 0.2 * Math.sin(x * 5) || Math.hypot(x + 1.6, z - 0.1) < 0.4 ? 0x7d6450 : x > 2.3 ? 0xc79c70 : 0xbea283, kind: 'stone', wear: 0.25 }), { cell: 0.14, error: 0.008, floor: -0.55 });
}

function hall(b: Builder): void {
  // Four frames of dark timber. No two posts came from the same tree, and one of them has started to grow again.
  const rows = [0.1, -2.4, -4.8, BACK + 0.05];
  rows.forEach((z, k) => {
    const lean = 0.05 * Math.sin(k * 2.7);
    for (const s of [-1, 1]) { log(b, [X + s * HALF, -0.4, z], [X + s * (HALF - 0.08) + lean, EAVES + 0.12, z], k ? 0.14 : 0.19, k ? 0.12 : 0.15, BEAM); log(b, [X + s * (HALF - 0.05), EAVES - 0.95, z], [X + s * (HALF - 1.0), EAVES - 0.02, z], 0.085, 0.08, BEAM); }
    log(b, [X - HALF - 0.35, EAVES, z], [X + HALF + 0.35, EAVES - 0.04, z], k ? 0.12 : 0.16, k ? 0.11 : 0.14, BEAM);
    b.tube(Array.from({ length: 19 }, (_, n) => vault(lerp(-0.97, 0.97, n / 18), z, -0.16)), 0.1, 8, BEAM);
    log(b, [X, EAVES, z], [X, EAVES + RISE - 0.4 + (k ? -0.12 : 0), z], 0.1, 0.09, BEAM);
    for (const s of [-1, 1]) timber(b, [X + s * 0.25, EAVES + 0.12, z], [X + s * 2.2, EAVES + RISE * 0.62, z], 0.13, 0.12, BEAM);
  });
  for (const t of [-0.72, -0.36, 0, 0.36, 0.72]) b.tube([0.85, -1.8, -3.6, -5.4, BACK].map((z) => vault(t, z, -0.05)), 0.06, 6, BEAM);
  // The post of the middle forks, and has leaves.
  const fork: P3 = [-1.72, 1.75, 0.14];
  log(b, [-1.62, -0.4, 0.16], fork, 0.2, 0.16, BEAM); log(b, fork, [-2.5, EAVES - 0.05, 0.12], 0.12, 0.1, BEAM); log(b, fork, [-1.1, EAVES - 0.05, 0.12], 0.12, 0.1, BEAM);
  b.tube(curve([[-1.6, 1.5, 0.26], [-1.42, 1.72, 0.5], [-1.45, 1.98, 0.62]], 8), (t) => 0.028 - 0.014 * t, 6, { color: 0x6d5138, kind: 'wood', ghost: true });
  foliage(b, [{ at: [-1.45, 2.02, 0.62], r: 0.17 }, { at: [-1.5, 1.72, 0.44], r: 0.1 }], { leaf: 0.12, thick: 1.5, low: 0x7a9438, high: 0xb9c25a });

  // Walls of boards behind and on the left; on the side of the yard, half a wall to lean on.
  // Behind, the boards have shrunk: the light of the yard comes in by stripes.
  for (let k = 0, n = 34; k < n; k++) {
    const x = ((k + 0.5) / n - 0.5) * HALF * 2, wide = (HALF * 2) / n - b.between(0.004, 0.028); if (k === 14 || k === 23) continue;
    // Three windows without glass: behind, it is day.
    const open = DAYS.some((d) => Math.abs(x + X - d) < 0.56), top = height(x) + EAVES - 0.16, look: Look = { color: b.pick([0xd9ba8c, 0xcfae80, 0xe3c79c, 0xc7a273]), kind: 'wood', wear: 0.25, bevel: 0.008, ghost: k % 4 > 0 };
    if (open) { b.at([X + x, -0.1, BACK - 0.05], 0, () => { b.slab(rectangle(wide, 1.45, 0, 0, 0.725), 0.04, look); b.slab(rectangle(wide, top - 2.55, 0, 0, (top + 2.55) / 2), 0.04, look); }); continue; }
    b.at([X + x, -0.1, BACK - 0.05 + b.between(0, 0.02)], 0, () => b.slab(rectangle(wide, top, 0, 0, top / 2), 0.04, look));
  }
  b.at([X - HALF - 0.12, 0, BACK / 2 - 0.6], Math.PI / 2, () => boards(b, -BACK - 1.2, EAVES, { color: 0x86694f, kind: 'wood', wear: 0.35 }, { bars: false, each: 0.27 }));
  b.at([X - HALF - 0.06, 0, BACK / 2 - 0.6], -Math.PI / 2, () => boards(b, -BACK - 1.2, EAVES, { color: 0xd6b88c, kind: 'wood', wear: 0.3 }, { bars: false, each: 0.29 }));
  b.at([X + HALF, 0, -5.0], Math.PI / 2, () => boards(b, 4.4, 2.1, { color: 0xc9a878, kind: 'wood', wear: 0.35 }, { bars: false, each: 0.25 }));
  for (const x of DAYS) { for (const s of [-1, 1]) timber(b, [x + s * 0.6, 1.25, BACK], [x + s * 0.6, 2.55, BACK], 0.1, 0.1, BEAM); for (const y of [1.33, 2.46]) timber(b, [x - 0.68, y, BACK], [x + 0.68, y, BACK], 0.1, 0.12, BEAM); timber(b, [x, 1.33, BACK], [x, 2.46, BACK], 0.05, 0.05, BEAM); }

  // The gable: cream boards nailed by hand, with the hatch the hoist comes through.
  b.at([X, EAVES + 0.12, 0.2], 0, () => {
    const n = 32, W = HALF * 2 - 0.1;
    for (let k = 0; k < n; k++) {
      const x = ((k + 0.5) / n - 0.5) * W, half = W / n / 2 - 0.008, top = [height(x - half) - 0.24, height(x + half) - 0.24], hatch = Math.abs(x - (PIT[0] - X)) < 0.52, low = hatch ? 1.02 : 0;
      if (Math.min(...top) < low + 0.1 || k === 25) continue;
      b.at([x, 0, b.between(0, 0.025)], 0, () => b.slab([[-half, low], [half, low], [half, top[1] + b.between(-0.05, 0.03)], [-half, top[0] + b.between(-0.05, 0.03)]], 0.035, { color: b.pick([CREAM, 0xd8c194, 0xe9d8b0, 0xcdb688]), kind: 'wood', wear: b.between(0.1, 0.42), bevel: 0.01, ghost: true }), 0, b.between(-0.006, 0.006));
    }
    // The board: what he does for the trucks. Two wrenches, on the cream of an old lid.
    b.at([0.92, 1.0, 0.1], 0, () => {
      b.clay(prism(round(0.6), -0.03, 0.05, 0.02).uneven(0.006, 0.3, 5), { color: 0xa8362a, kind: 'metal', wear: 0.2 }, { cell: 0.04, error: 0.004 }); b.clay(prism(round(0.5), 0.02, 0.075, 0.01), { color: 0xf3e3bd, kind: 'metal', wear: 0.16, ghost: true }, { cell: 0.04, error: 0.004 });
      for (const s of [-1, 1]) b.at([0, 0, 0.09 + s * 0.012], 0, () => b.at([0, -0.02, 0], 0, () => tool(b, 'wrench', 0.86, { color: 0x27506b, kind: 'metal', wear: 0.1 })), 0, s * 0.72);
    });
    // What fell off on the road, picked up on Sundays. The plate among them is for soup.
    ([[-0.12, 1.45, 0.17, 0x9b938a], [2.02, 0.9, 0.2, 0xb9a88c], [2.46, 1.02, 0.15, 0xa5503f], [2.5, 0.55, 0.17, 0x8d9a94], [2.95, 0.6, 0.13, 0xe6dcc0]] as const).forEach(([x, y, r, c], k) => b.at([x, y, 0.06], 0, () => { b.lathe([[r, 0], [r * 0.98, 0.03], [r * 0.72, 0.035], [r * 0.6, 0.06], [r * 0.3, k % 2 ? 0.08 : 0.05], [r * 0.16, 0.085], [0, 0.09]], 16, { color: c, kind: 'metal', wear: 0.25, ghost: true }); }, Math.PI / 2 + b.between(-0.06, 0.06)));
    for (const s of [-1, 1]) timber(b, [PIT[0] - X + s * 0.55, 0, 0.05], [PIT[0] - X + s * 0.55, 1.06, 0.05], 0.09, 0.08, { ...BEAM, ghost: true });
  });
}

function roof(b: Builder): void {
  const colors = [0xa79c90, 0x9b8f84, 0xb3a690, 0xa5674c, 0xb9a88c, 0x8d9a94], front = 1.05, end = BACK - 0.4;
  tin(b, (u, v) => vault(lerp(0.02, 1.02, v), lerp(front, end, u), 0.03), [6, 2], { waves: 6, colors, nv: 4, deep: 0.03, gone: (i, j) => (i === 3 && j === 0) || (i === 1 && j === 0) });
  tin(b, (u, v) => vault(-lerp(0.02, 1.02, v), lerp(end, front, u), 0.03), [6, 2], { waves: 6, colors, nv: 4, deep: 0.03 });
  // The edge of the roof, three planks steamed to the curve.
  for (const [from, to] of [[-0.99, -0.34], [-0.33, 0.36], [0.37, 0.99]] as const) b.sheet((u, v) => { const p = vault(lerp(from, to, u), front - 0.02); return [p[0], p[1] - 0.27 + v * 0.31, p[2]]; }, 14, 1, 0.06, { color: b.pick([0x9a6a48, 0x8c5c40, 0xa87a54]), kind: 'wood', wear: 0.3, ghost: true });
  b.tube(Array.from({ length: 9 }, (_, k) => vault(0, lerp(front + 0.05, end, k / 8), 0.06)), 0.1, 8, { color: 0x8a5a44, kind: 'metal', wear: 0.4 });
  // What the wind wanted to take: tyres and stones hold it.
  b.at(vault(0.42, -0.6, 0.06), 0, () => tyre(b, 0.3, 0.2), 0.1, -0.52); b.at(vault(-0.35, -2.6, 0.06), 0, () => tyre(b, 0.34, 0.22), 0, 0.42);
  b.at(vault(0.3, -3.4, 0.02), 0.3, () => stone(b, 0.4, 0.2, 0.3, { color: 0xb98d62, kind: 'stone' }), 0, -0.35);
  // The stove inside, and its pipe.
  b.at([0.75, 4.5, -5.4], 0, () => { b.tube([[0, -1.8, 0], [0.02, 0.9, 0], [0.08, 1.5, 0]], 0.13, 12, { color: 0x58504a, kind: 'metal', wear: 0.4 }); b.at([0.08, 1.62, 0], 0, () => b.lathe([[0.27, 0], [0.26, 0.03], [0.05, 0.2], [0, 0.21]], 12, { color: 0x7a5a48, kind: 'metal', wear: 0.4, ghost: true }), 0, 0.1); for (const a of [0, 2.1, 4.2]) b.tube([[0.08 + 0.12 * Math.cos(a), 1.45, 0.12 * Math.sin(a)], [0.08 + 0.17 * Math.cos(a), 1.66, 0.17 * Math.sin(a)]], 0.012, 4, { color: 0x58504a, kind: 'metal', ghost: true, fine: true }); });
}

function pit(b: Builder): void {
  const [x, , z] = PIT, w = 1.55, d = 2.5;
  // Its rim of sleepers, worn by the wheels where they come in.
  for (const s of [-1, 1]) timber(b, [x + s * (w / 2 + 0.1), FLOOR + 0.08, z - d / 2 - 0.15], [x + s * (w / 2 + 0.1), FLOOR + 0.08, z + d / 2 + 0.15], 0.24, 0.2, BEAM);
  for (const s of [-1, 1]) timber(b, [x - w / 2, FLOOR + 0.07, z + s * (d / 2 + 0.08)], [x + w / 2, FLOOR + 0.07, z + s * (d / 2 + 0.08)], 0.2, 0.18, BEAM);
  const earth: Look = { color: SOIL, kind: 'sand', wear: 0.2 };
  b.clay(fuse(0.12, box(w, 0.4, d, 0.05).at(x, FLOOR - 0.28, z), ellipsoid(0.42, 0.16, 0.4).at(x, FLOOR + 0.1, z), ellipsoid(0.5, 0.14, 0.4).at(x - 0.2, FLOOR + 0.1, z - 0.85)).uneven(0.03, 0.22, 5, 2), earth, { cell: 0.06, error: 0.008 });
  for (let k = 0; k < 6; k++) b.at([x + b.between(-0.65, 0.65), FLOOR + 0.15, z + b.between(-1.1, 1.1)], k, () => b.blade([0, 0, 0], 0, b.between(0.5, 1.4), 0.12, 0.05, 0.5, HUE.leaf, HUE.young, 2));
  // The beam of the hoist: it comes out over the street, for those who arrive lying in a truck.
  const y = EAVES + 0.92;
  timber(b, [x, y, -4.9], [x, y - 0.04, 2.35], 0.18, 0.28, YELLOW); for (const s of [-1, 1]) timber(b, [x, y + s * 0.14, -4.9], [x, y + s * 0.14 - 0.04, 2.37], 0.3, 0.05, YELLOW);
  b.at([x, y - 0.34, z], 0, () => { b.box(0.4, 0.3, 0.52, { ...YELLOW, bevel: 0.05, soft: true }); for (const s of [-1, 1]) b.at([s * 0.2, 0.15, 0], 0, () => b.lathe([[0.13, 0], [0.12, s * 0.04], [0, s * 0.05]], 14, { color: 0xa8432f, kind: 'metal', ghost: true }), 0, -Math.PI / 2); });
  for (const s of [-1, 1]) timber(b, [x + s * 0.12, y - 0.02, 2.1], [x + s * 0.12, y + 0.02, 1.7], 0.03, 0.3, { color: HUE.iron, kind: 'metal' });
  log(b, [x + 0.62, EAVES + 0.1, 0.2], [x + 0.06, y - 0.1, 1.45], 0.06, 0.055, BEAM); log(b, [x - 0.62, EAVES + 0.1, 0.2], [x - 0.06, y - 0.1, 1.45], 0.06, 0.055, BEAM);
  // Slings around the one who is moving house. She keeps her boots on the stool.
  b.at([x, y - 0.1, z], 0, () => hoist(b, 1.72));
  const hook: P3 = [x, y - 1.95, z];
  for (const [dx, dz] of [[-0.24, 0.1], [0.24, 0.1], [-0.2, -0.16], [0.2, -0.16]] as const) b.tube([hook, [x + dx, 1.1, z + dz], [x + dx * 0.62, 0.62, z + dz * 0.8]], 0.016, 5, { color: 0xc9a35e, kind: 'cloth', ghost: true });
  b.tube(Array.from({ length: 17 }, (_, k) => { const a = (k / 16) * 6.283; return [x + Math.sin(a) * 0.17, 0.6 + 0.02 * Math.sin(a * 2), z + Math.cos(a) * 0.15] as P3; }), 0.03, 6, { color: 0xc9a35e, kind: 'cloth', ghost: true }, false);
  b.at([x + 1.16, FLOOR, z + 0.95], 0.3, () => { stool(b, 0.38); b.at([0, 0.38, 0], 0.5, () => boots(b)); });
  // The old pot, too tight: it had to be broken. Its new one waits.
  b.at([x - 1.22, FLOOR, z + 0.75], 0, () => {
    const half = (turn: number, at: P3, lie: number) => b.at(at, turn, () => b.sheet((u, v) => { const a = (u - 0.5) * 2.9, r = 0.17 + 0.09 * v + 0.012 * Math.sin(u * 17) * v; return [Math.sin(a) * r, v * (0.42 + 0.06 * Math.sin(u * 13)), Math.cos(a) * r]; }, 14, 5, 0.03, { color: 0xb4623f, kind: 'terracotta', wear: 0.2, ghost: true }, { color: 0x8a4a32, kind: 'terracotta' }), lie);
    half(0.9, [0.02, 0.05, 0.2], -1.35); half(-1.8, [-0.18, 0.0, -0.25], 0.1);
    for (let k = 0; k < 5; k++) b.at([b.between(-0.3, 0.3), 0.01, b.between(-0.1, 0.5)], k, () => b.box(0.07, 0.025, 0.05, { color: 0xb4623f, kind: 'terracotta', ghost: true, fine: true }));
  });
  b.clay(fuse(0.1, ellipsoid(0.55, 0.42, 0.45), ellipsoid(0.35, 0.25, 0.4).at(0.35, 0, 0.25)).at(x + 1.45, FLOOR, z - 1.0).uneven(0.03, 0.2, 7, 2), earth, { cell: 0.06, error: 0.008, floor: 0 });
  b.at([x + 1.42, 0.38, z - 0.85], 0.5, () => { b.tube([[0, 0, 0], [0.1, 1.05, 0.1]], 0.024, 7, { color: 0xa5733f, kind: 'wood', ghost: true }); b.at([-0.02, 0.0, 0], 0, () => b.slab([[-0.12, -0.26], [0.12, -0.26], [0.13, 0.02], [-0.13, 0.02]], 0.02, { color: 0x8d8780, kind: 'metal', wear: 0.4, bevel: 0.006, ghost: true })); });
}

function shop(b: Builder): void {
  // The bench along the back, and the board of the tools: each one has its drawing, one drawing has no tool.
  b.at([-3.9, FLOOR, BACK + 0.55], 0, () => {
    table(b, 3.2, 0.7, 0.72, 0x7a5236);
    b.at([-1.1, 0.72, 0.1], 0.2, () => { b.box(0.16, 0.16, 0.22, { color: 0x4f6a63, kind: 'metal', wear: 0.3, bevel: 0.015, ghost: true }); b.at([0, 0.14, 0.12], 0, () => b.box(0.26, 0.09, 0.06, { color: 0x4f6a63, kind: 'metal', wear: 0.3, bevel: 0.01, ghost: true })); });
    for (const [x, c, r] of [[-0.6, 0x9c5038, 0.07], [-0.42, 0x5f7a5f, 0.06], [0.5, 0x9a8f84, 0.09], [0.8, 0xc9a35e, 0.06]] as const) b.at([x, 0.72, b.between(-0.1, 0.1)], 0, () => b.lathe([[r, 0], [r, r * 2.4], [r * 0.4, r * 2.8], [r * 0.2, r * 3.6], [0, r * 3.7]], 12, { color: c, kind: 'metal', wear: 0.3, ghost: true }));
    for (const x of [-0.7, 0.75]) b.at([x, 0.02, 0], 0, () => crate(b, 0.6, 0.45, 0.32));
  });
  b.at([-2.0, 1.75, BACK + 0.04], 0, () => {
    b.slab(rectangle(1.75, 1.35, 0.03), 0.03, { color: 0xead9b0, kind: 'wood', wear: 0.15, bevel: 0.01, ghost: true, front: true });
    (['wrench', 'hammer', 'pliers', 'saw', 'shears', 'wrench', 'trowel', 'hammer'] as const).forEach((which, k) => { const x = -0.66 + (k % 4) * 0.44, y = k < 4 ? 0.32 : -0.33, long = [0.5, 0.42, 0.36, 0.5, 0.44, 0.36, 0.42, 0.5][k]; b.at([x, y, 0.034], b.between(-0.05, 0.05), () => { tool(b, which, long * 1.12, { color: 0xa8432f, kind: 'plain', bevel: 0 }); if (k !== 6) b.at([0.01, 0, 0.02], 0, () => tool(b, which, long, { color: k % 3 ? 0x8d8780 : 0xa5603f, kind: 'metal', wear: 0.25 })); }); });
  });
  // Sizes: tyres on one side, pots on the other. One tries both on.
  b.at([X - HALF + 0.12, 0, -3.3], Math.PI / 2, () => {
    b.at([0, 1.62, 0], 0, () => { shelf(b, 2.9, 0.5); [0.13, 0.16, 0.19, 0.22, 0.26].forEach((r, k) => b.at([-1.2 + k * 0.56, 0, 0.26], k, () => pot(b, r, r * 1.6, 0xb8623c, 'none'))); });
    for (let k = 0; k < 4; k++) b.at([-1.05 + k * 0.66, 1.0, 0.08], 0, () => b.at([0, 0, 0], 0, () => { tyre(b, 0.29, 0.2); }, Math.PI / 2));
    b.at([1.5, FLOOR, 0.5], 0, () => { for (let k = 0; k < 3; k++) b.at([b.between(-0.04, 0.04), k * 0.23, 0], k, () => tyre(b, 0.36, 0.24)); });
  });
  for (const [x, y, z, r, d] of [[-5.3, 3.1, -4.9, 0.3, 0], [-5.45, 3.1, -4.78, 0.24, 0]] as const) b.tube(Array.from({ length: 21 }, (_, k) => { const a = (k / 20) * 6.283; return [x + Math.sin(a) * r * 0.55, y - r + Math.cos(a) * r, z + d + 0.03 * Math.sin(a * 2)] as P3; }), 0.028, 6, { color: 0x3b3431, kind: 'plain', ghost: true }, false);
  // Three green shades: over the bench, over the truck, over the wheel in hand.
  b.at([-3.6, EAVES - 0.1, -5.6], 0, () => shade(b, 0.5, 0.36, 0x2f7d60, 1.3)); b.at([0.62, EAVES - 0.1, -0.95], 0, () => shade(b, 0.42, 0.4, 0x2f7d60, 1.7)); b.at([-1.05, EAVES - 0.1, 0.2], 0, () => shade(b, 0.5, 0.36, 0x2f7d60, 1.4)); b.at([-3.0, EAVES - 0.1, -0.5], 0, () => b.lamp([0, -0.5, 0], 6, 1.2));
  // An engine nobody has asked for, in a chain.
  b.at([-1.6, EAVES - 0.1, -4.4], 0.4, () => { chain(b, [0, 0, 0], [0, -1.05, 0], 0.045); b.at([0, -1.62, 0], 0, () => { b.clay(fuse(0.03, box(0.42, 0.36, 0.62, 0.04), box(0.32, 0.16, 0.56, 0.03).at(0, 0.34, 0), cylinder(0.13, 0.12, 0.02).at(0, 0.1, 0.3, 0, Math.PI / 2), ...[-0.2, 0, 0.2].map((z) => cylinder(0.05, 0.16, 0.01).at(0.2, 0.28, z, 0, 0, -1.1))), { color: 0x6f6a62, kind: 'metal', wear: 0.5 }, { cell: 0.035, error: 0.005, care: 0.5 }); }); });
}

/** An old truck come to have its shoes changed: its nose is in the light, the rest in the shade. */
function truck(b: Builder): void {
  b.at([0.62, 0.32, -2.15], 0.06, () => {
    const paint: Look = { color: 0x7d9aa0, kind: 'metal', wear: 0.2 }, fenders: Shape[] = [];
    for (const s of [-1, 1]) fenders.push(ellipsoid(0.27, 0.36, 0.56).at(s * 0.72, 0.42, 0.62), box(0.36, 0.2, 1.1, 0.08).at(s * 0.74, 0.16, -0.7));
    const arches = [-1, 1].map((s) => cylinder(0.4, 0.8).at(s * 0.98 - 0.4, 0.2, 0.62, 0, 0, -Math.PI / 2));
    const cab = carve(0.03, fuse(0.07, box(1.42, 0.94, 1.1, 0.16).at(0, 0.22, -0.7), box(1.24, 0.72, 0.94, 0.17).at(0, 0.98, -0.78), box(0.98, 0.62, 1.3, 0.2).at(0, 0.3, 0.45), ...fenders), ...arches, prism(rect(1.02, 0.4, 0, 1.34, 0.08), -0.55, 0.6), box(1.05, 0.62, 0.8, 0.08).at(0, 0.9, -0.8), box(2, 0.42, 0.58, 0.08).at(0, 1.13, -0.78), prism(rect(0.72, 0.44, 0, 0.56, 0.06), 1.03, 2));
    b.clay(cab, (_, y, z) => (y > 1.36 ? { ...paint, color: 0xd8c9a4, wear: 0.04 } : z > 1.02 && y > 0.3 && y < 0.8 ? { color: 0x3a302b, kind: 'metal', wear: 0.3 } : paint), { cell: 0.055, error: 0.006, care: 0.8, bump: 0.12 });
    for (let k = 0; k < 6; k++) b.at([0, 0.38 + k * 0.073, 1.06], 0, () => b.slab(rectangle(0.7, 0.03, 0.01), 0.03, { color: 0xc9bda2, kind: 'metal', wear: 0.35, ghost: true, bevel: 0.008 }));
    for (const s of [-1, 1]) b.at([s * 0.56, 0.62, 1.0], 0, () => { b.lathe([[0.15, -0.1], [0.155, 0.02], [0.13, 0.045], [0.118, 0.02]], 16, { color: 0xc9bda2, kind: 'metal', wear: 0.3, ghost: true }); b.lathe([[0.12, 0.018], [0.07, 0.045], [0, 0.052]], 14, { color: 0xe6dcc0, kind: 'glass', ghost: true }); }, Math.PI / 2);
    timber(b, [-0.92, 0.18, 1.24], [0.9, 0.12, 1.22], 0.14, 0.09, { color: 0xb7ac96, kind: 'metal', wear: 0.4 });
    // One wheel left, the other on a pile of bricks.
    b.at([0.86, 0.02, 0.62], 0, () => b.at([0, 0, 0], 0, () => { tyre(b, 0.34, 0.22); rim(b, 0.19, 0.22, 0xd8c9a4); }, 0, -Math.PI / 2));
    for (let k = 0; k < 3; k++) b.at([-0.72, -0.27 + k * 0.1, 0.6], k * 0.3, () => b.box(0.34, 0.09, 0.26, { color: 0xa8573a, kind: 'terracotta', bevel: 0.012, soft: true }));
  });
}

/** Two rooms of cream clay behind the yard, and the terrace where he turns with the sun. */
function office(b: Builder): void {
  const cx = 4.55, zf = -3.2;
  adobe(b, {
    look: { color: CREAM, wear: 0.16 }, foot: { h: 0.45, look: { color: 0x7c8c74, wear: 0.2 }, out: 0.04 }, reveal: { color: 0xb98a5c, wear: 0.2 }, soft: 0.05, chips: 5, cell: 0.085,
    bodies: [{ w: 3.7, h: 2.72, d: 3.8, at: [cx, 0, zf - 1.9], parapet: [0.42, 0.34], worn: 1, batter: 0.12, round: 0.24 }, { w: 1.7, h: 4.2, d: 1.9, at: [5.5, 0, zf - 2.8], parapet: [0.3, 0.3], batter: 0.08, round: 0.22 }],
    holes: [{ flat: archway(0.86, 1.86, 0, 0, 0.32), at: [3.7, 0.03, zf], deep: 0.34, flare: 0.06 }, { flat: rect(0.8, 0.72, 0, 0.36, 0.05), at: [5.3, 1.05, zf], deep: 0.3 }],
    scars: [{ at: [6.3, 2.3, zf + 0.05], size: 0.7, tall: 0.8 }, { at: [2.85, 0.75, zf + 0.05], size: 0.6, tall: 0.9 }],
  });
  b.at([3.7, 0.03, zf - 0.33], 0, () => door(b, 0.84, 1.84, 0x9c5038, { arch: 0.32, pane: true }));
  b.at([5.3, 1.05, zf - 0.28], 0, () => sash(b, 0.8, 0.72, { bars: [3, 2] })); b.at([5.3, 1.03, zf], 0, () => { sill(b, 0.84, 0.4, { color: 0x7c8c74, kind: 'terracotta' }); shutters(b, 0.84, 0.74, 0x7c8c74, [0.2, 0.4]); b.at([-0.2, 0, 0.14], 0, () => kettle(b, 0.09, 0x9c5038)); b.at([0.16, 0, 0.16], 0, () => pot(b, 0.09, 0.15, HUE.tile, 'herb')); });
  b.at([4.42, 2.3, zf + 0.3], 0, () => lantern(b, 0.12, 0.9, 1, 6));
  b.at([cx - 0.4, 2.42, zf + 0.06], 0, () => vigas(b, 2.7, 4, 0.34, 0.075));
  // Up there: a chair, an umbrella that follows it, and rows of cuttings.
  b.at([3.5, 2.32, zf - 0.75], 0.7, () => { chair(b, 0x8a5f3f, 0.38); });
  b.at([4.35, 2.3, zf - 0.8], 0, () => { log(b, [0, 0, 0], [0.12, 1.75, -0.05], 0.035, 0.028, BEAM); b.sheet((u, v) => { const a = u * Math.PI * 2, r = 0.05 + v * 1.0; return [0.12 + Math.cos(a) * r, 1.75 - 0.34 * v ** 1.6 - 0.05 * Math.abs(Math.sin(a * 4)) * v, -0.05 - Math.sin(a) * r]; }, 32, 5, 0.014, { color: 0xd9a441, kind: 'cloth', wear: 0.2, ghost: true }, undefined, (u) => (Math.floor(u * 8 + 0.01) % 2 ? 0xe3cfa4 : 0xc98a45)); });
  for (const [x, r] of [[2.95, 0.12], [5.0, 0.1], [5.22, 0.13]] as const) b.at([x, 2.7, zf - 0.18], 0, () => pot(b, r, r * 1.6, HUE.tile, 'herb'));
  // The leaf that drinks the dew, its tank, and the main that takes the rest to the street.
  b.at([5.45, 4.0, zf - 2.8], 0, () => { main(b, [[0, 0, 0], [0, 0.95, 0]], 0.11, { every: 3 }); b.sheet((u, v) => { const a = u * Math.PI * 2, r = 0.08 + v * 1.15, lobe = 1 + 0.09 * Math.cos(a * 5); return [Math.cos(a) * r * lobe, 0.9 + 0.55 * v ** 1.7, -Math.sin(a) * r * lobe]; }, 30, 6, 0.03, { color: HUE.copper, kind: 'copper', wear: 0.25, ghost: true }, { color: HUE.oxide, kind: 'copper' }); });
  main(b, [[6.1, 3.95, zf - 2.0], [6.1, 3.95, 1.1], [6.99, 3.95, 1.1]], 0.17, { every: 2.2 });
  b.at([6.1, 3.79, 0.55], 0, () => { log(b, [0, -4.1, 0], [0, -0.05, 0], 0.13, 0.11, BEAM); log(b, [0, -0.75, 0], [0, -0.02, -0.7], 0.06, 0.055, BEAM); });
  b.at([5.95, 3.95, -1.3], -Math.PI / 2, () => valve(b, 0.26, 0.24));
  b.tube(bent([[6.1, 3.8, -0.05], [6.1, 1.2, -0.05], [5.5, 1.08, -0.05], [5.5, 0.72, -0.05]], 0.12), 0.05, 9, { color: HUE.water, kind: 'metal', wear: 0.2, ghost: true });
}

/** What waits in the sun: the chassis in flower, the trough where the roots are washed. */
function yard(b: Builder): void {
  b.at([4.15, FLOOR, -1.45], -0.2, () => {
    const rust: Look = { color: 0x8a4e34, kind: 'metal', wear: 0.55 };
    for (const s of [-1, 1]) b.at([0, 0.42, s * 0.36], 0, () => b.tube(curve([[-1.55, 0.06, 0], [-1.0, 0.1, 0], [-0.4, 0, 0], [0.7, 0, 0], [1.15, 0.12, 0], [1.5, 0.08, 0]], 18), 0.055, 6, rust));
    for (const x of [-1.45, -0.5, 0.45, 1.4]) timber(b, [x, 0.45, -0.38], [x, 0.45, 0.38], 0.08, 0.08, rust);
    for (const [x, z, on] of [[-1.05, 0.62, 1], [1.05, 0.62, 1], [-1.05, -0.62, 1], [1.05, -0.62, 0]] as const) if (on) b.at([x, 0.33, z], 0, () => b.at([0, 0, z > 0 ? -0.11 : 0.11], 0, () => { tyre(b, 0.33, 0.22); rim(b, 0.18, 0.22, 0xb7ac96); }, z > 0 ? Math.PI / 2 : -Math.PI / 2)); else b.at([x, 0, z], 0.3, () => stone(b, 0.3, 0.34, 0.26, { color: 0xb98d62, kind: 'stone' }));
    for (const x of [-1.05, 1.05]) b.tube([[x, 0.33, -0.55], [x, 0.33, 0.55]], 0.045, 8, rust);
    // The radiator stands; behind it, where the engine was, the plant.
    b.at([-1.4, 0.45, 0], -Math.PI / 2, () => { b.slab(rectangle(0.66, 0.62, 0.1, 0, 0.32), 0.1, { color: 0x6f6a5a, kind: 'metal', wear: 0.4, bevel: 0.03, soft: true }, [rectangle(0.5, 0.46, 0.05, 0, 0.32)]); b.slab(rectangle(0.5, 0.46, 0, 0, 0.32), 0.05, { color: 0x3a302b, kind: 'metal', ghost: true }); b.at([0, 0.64, 0.05], 0, () => b.lathe([[0.06, 0], [0.06, 0.05], [0.03, 0.09], [0, 0.1]], 10, { color: HUE.brass, kind: 'metal', ghost: true })); });
    b.tube([[0.12, 0.45, 0.16], [0.42, 1.02, 0.16]], 0.022, 7, rust); b.at([0.43, 1.04, 0.16], Math.PI / 2, () => { b.tube(Array.from({ length: 21 }, (_, k) => { const a = (k / 20) * 6.283; return [Math.sin(a) * 0.21, Math.cos(a) * 0.21, 0] as P3; }), 0.018, 7, { color: 0x3a2a24, kind: 'plain', ghost: true }, false); for (const a of [0.5, 2.6, 4.7]) b.tube([[0, 0, 0], [Math.sin(a) * 0.21, Math.cos(a) * 0.21, 0]], 0.012, 5, rust); }, 0.5);
    b.at([0.78, 0.47, 0.05], -Math.PI / 2, () => { b.box(0.9, 0.16, 0.42, { color: 0x8a5038, kind: 'plain', wear: 0.4, bevel: 0.05, soft: true, ghost: true }); b.at([0, 0.14, -0.22], 0, () => b.slab(rectangle(0.9, 0.48, 0.08, 0, 0.24), 0.12, { color: 0x8a5038, kind: 'plain', wear: 0.4, bevel: 0.05, soft: true, ghost: true }), -0.2); });
    foliage(b, [{ at: [-0.75, 0.85, 0], r: 0.55 }, { at: [-0.35, 1.3, 0.1], r: 0.38 }, { at: [-1.0, 1.2, -0.1], r: 0.32 }, { at: [-0.2, 0.62, 0.42], r: 0.3 }, { at: [-1.2, 0.55, 0.45], r: 0.24 }, { at: [0.35, 0.72, -0.1], r: 0.24 }], { leaf: 0.17, thick: 1.15, flower: 0.36, tints: [0xf0a03a, 0xf7cf6a, 0xef7f3a], low: 0x6d8a38, high: 0xa3b048 });
    const hue = [0xf2b03c, 0xf7cf6a, 0xef8a3a];
    for (let k = 0; k < 26; k++) { const a = k * 2.399, y = 1 - (k + 0.5) / 20, f = Math.sqrt(Math.max(0, 1 - y * y)), p: P3 = [-0.68 + Math.sin(a) * f * 0.62, 0.98 + y * 0.72, 0.03 + Math.cos(a) * f * 0.6]; b.at(p, a, () => blossom(b, b.between(0.09, 0.14), hue[k % 3]), -Math.asin(Math.max(-0.4, y)) * 0.8); }
    b.tube(curve([[-0.6, 0.1, 0], [-0.7, 0.6, 0.05], [-0.55, 1.1, 0]], 8), 0.05, 7, { color: 0x6d5138, kind: 'wood', ghost: true });
    for (let k = 0; k < 6; k++) { const a = k * 1.05; b.tube(curve([[-0.62, 0.3, 0], [-0.62 + Math.cos(a) * 0.35, 0.16, Math.sin(a) * 0.35], [-0.62 + Math.cos(a) * 0.75, -0.02, Math.sin(a) * 0.7]], 7), (t) => 0.035 * (1 - 0.7 * t), 6, { color: 0x6d5138, kind: 'wood', ghost: true }); }
    // The ticket still tied to the wheel.
    b.at([0.3, 0.92, 0.3], 0.4, () => { rope(b, [0.08, 0.12, 0], [0, 0, 0], 0, 0.005); b.at([0, -0.08, 0], 0, () => b.slab([[-0.045, -0.08], [0.045, -0.08], [0.045, 0.05], [0, 0.09], [-0.045, 0.05]], 0.006, { color: HUE.linen, kind: 'plain', bevel: 0, ghost: true, fine: true })); });
  });
  b.at([5.55, FLOOR, 0.0], 0.1, () => {
    b.clay(carve(0.02, box(0.92, 0.42, 0.56, 0.07), box(0.74, 0.5, 0.38, 0.06).at(0, 0.16, 0)).uneven(0.01, 0.3, 4), { color: 0xc4a67e, kind: 'stone', wear: 0.2 }, { cell: 0.05, error: 0.006 });
    b.at([0, 0.34, 0], 0, () => b.box(0.74, 0.01, 0.38, { color: 0x4e9a94, kind: 'water', bevel: 0, ghost: true }));
    b.at([-0.3, 0.41, 0.2], 0.4, () => b.box(0.18, 0.06, 0.09, { color: 0xd9c79a, kind: 'plain', bevel: 0.02, soft: true, ghost: true }));
  });
  b.at([5.0, FLOOR, 0.35], 0.3, () => bucket(b, 0.16, 0.28, 0x9b938a, HUE.water));
  climber(b, [[6.3, 0.1, 0.45], [6.22, 1.4, 0.42], [6.25, 2.9, 0.45], [6.1, 3.95, 0.2], [6.15, 4.05, -1.0]], { r: 0.24, hang: 0.7, flower: 0 });
  climber(b, [[2.75, 0.1, -2.9], [2.8, 1.4, -3.0], [2.95, 2.5, -3.0], [4.1, 2.78, -3.05]], { r: 0.24, hang: 0.5, flower: 0 });
}

function front(b: Builder): void {
  // The cloth of the old water round, over the bay where people come in.
  b.at([0.42, EAVES - 0.1, 0.42], 0, () => chevrons(b, 3.1, 0.62, { teeth: 6, tear: 0.35 }));
  // The sign is the thing itself: a wheel, and what grows in it.
  b.at([PIT[0], EAVES + 0.72, 1.92], 0, () => {
    chain(b, [0, 0, 0], [0, -0.42, 0], 0.045);
    b.at([0, -0.78, 0], 0, () => { b.at([-0.12, 0, 0], 0, () => { tyre(b, 0.37, 0.24); rim(b, 0.2, 0.24, 0x3f7f78); }, 0, -Math.PI / 2); foliage(b, [{ at: [0, 0.02, 0.0], r: 0.2 }, { at: [0, -0.3, 0.08], r: 0.2 }], { leaf: 0.12, thick: 1.4, flower: 0.3, tints: [0xe58a3a, 0xf0b45a, 0xd9603a] }); for (let k = 0; k < 8; k++) { const z = (k - 3.5) * 0.06; for (let d = 0; d < 0.55 - Math.abs(z); d += 0.09) b.blade([b.between(-0.05, 0.05), -0.36 - d, z], k * 2 + d * 9, -0.6, 0.12, 0.08, 0.7, HUE.leaf, HUE.young, 2); } });
  });
  // The wheel he is working on, on its stand.
  b.at([-1.34, FLOOR, 1.0], 1.15, () => { b.at([0, 0.4, 0], 0, () => { tyre(b, 0.4, 0.25); rim(b, 0.23, 0.25, 0xb0703c); }, Math.PI / 2 - 0.1); });
  b.at([0.1, FLOOR, 1.0], -0.3, () => { b.box(0.5, 0.2, 0.26, { color: 0xa8432f, kind: 'metal', wear: 0.35, bevel: 0.015 }); b.tube([[-0.16, 0.2, 0], [-0.16, 0.3, 0], [0.16, 0.3, 0], [0.16, 0.2, 0]], 0.014, 6, { color: HUE.iron, kind: 'metal', ghost: true }); b.at([0.4, 0.015, 0.1], 0.5, () => tool(b, 'wrench', 0.34), -Math.PI / 2); b.at([0.1, 0.015, 0.32], 2.2, () => tool(b, 'pliers', 0.26), -Math.PI / 2); });
  // Drums, one of them open and full of handles.
  b.at([2.35, FLOOR, 0.55], 0.4, () => { drum(b, 0x7d8f86, { open: true }); for (let k = 0; k < 7; k++) { const a = k * 2.4; b.tube([[Math.sin(a) * 0.1, 0.5, Math.cos(a) * 0.1], [Math.sin(a) * 0.24, b.between(1.05, 1.45), Math.cos(a) * 0.24]], b.between(0.014, 0.026), 6, { color: b.pick([0xa5733f, 0x7a5236, 0x8d8780]), kind: k % 3 ? 'wood' : 'metal', ghost: true }); } });
  b.at([2.9, FLOOR, 0.3], 1, () => drum(b, 0xa2503a, { h: 0.78, wear: 0.45 }));
  b.at([2.88, 0.86, 0.32], 0, () => { b.tube(Array.from({ length: 70 }, (_, k) => { const a = k * 0.42; return [Math.sin(a) * (0.19 + 0.03 * Math.sin(k)), 0.02 + k * 0.0022, Math.cos(a) * 0.19] as P3; }), 0.02, 5, { color: 0x4d5a3f, kind: 'plain', ghost: true }); });
  for (let k = 0; k < 2; k++) b.at([-6.05 + k * 0.05, FLOOR + k * 0.24, 0.78], k, () => tyre(b, 0.38, 0.24)); b.at([-6.02, FLOOR + 0.3, 0.78], 0, () => foliage(b, [{ at: [0, 0.4, 0], r: 0.3 }], { leaf: 0.17, thick: 1.3 }));
  // New pots by size, at the door, like shoes.
  for (const [x, z, r] of [[-5.45, 0.95, 0.25], [-5.0, 1.05, 0.2], [-4.66, 1.0, 0.155]] as const) b.at([x, FLOOR, z], x, () => pot(b, r, r * 1.75, 0xb8623c, 'none'));
  b.at([-4.98, FLOOR, 0.66], 0.2, () => { for (let k = 0; k < 3; k++) b.at([0, k * 0.09, 0], k, () => pot(b, 0.14, 0.24, 0xa9563a, 'none')); });
  b.at([-2.3, FLOOR, 0.62], 0.4, () => sack(b, 0.5, 0xb99a6c, SOIL)); b.at([-2.62, FLOOR, 0.42], 1.4, () => sack(b, 0.42, 0xa88a5e, SOIL));
  b.at([1.55, FLOOR, 0.62], 0.1, () => { stool(b, 0.4, 0.18, 0x8a5f3f); b.at([0, 0.4, 0], 0, () => cup(b)); });
  for (const [x, z, r] of [[-6.4, 0.3, 0.4], [6.3, 0.7, 0.4], [3.2, 0.75, 0.25]] as const) b.at([x, 0, z], x, () => rubble(b, r, 3, 0.18, { color: 0xb98d62, kind: 'stone' }));
  for (const [x, z] of [[-6.35, 0.45], [-3.0, 0.75], [2.1, 0.72], [3.35, 0.7], [4.6, 0.75], [6.4, 0.75], [6.2, -1.6], [3.0, -2.7]] as const) for (let k = 0; k < 12; k++) b.blade([x + b.between(-0.12, 0.12), 0.02, z + b.between(-0.06, 0.06)], b.random() * 6.3, b.between(0.8, 1.4), b.between(0.14, 0.34), 0.03, 0.6, 0x7d7a3a, 0xc2ab5a, 3);
}
