import * as THREE from 'three';
import { adobe, type Body, type Hole } from '../architecture/clay/masonry';
import { archway, box, carve, cylinder, fuse, lathe, outline, prism, rect, round, type Shape } from '../architecture/clay/sdf';
import { rectangle, type Builder, type Look, type P2, type P3 } from '../architecture/mesh';
import { awning as cloth, HUE, lantern, pot } from './fittings';
import { broadTree, bush, cypressTree, GREENS, mound, palmTree, poplarTree, pour, rows } from './trees';

/**
 * The houses behind the street, on the hill and in the plain: one never goes into them. Each stands on a terrace of
 * its own, a wall with arches that goes down as deep as the slope asks, and has a silhouette that one can name.
 * Its front is at z = 0 toward +z, its floor at y = 0.
 */
const WALL = { cream: 0xf0d9a8, olive: 0xc6b565, apricot: 0xe6a354, rose: 0xd48b74, chalk: 0xf3e8cf, gold: 0xd79c5a } as const;
const SHUT = [0x3f8f83, 0x56799a, 0x5d7f5c, 0x9c4a38] as const, DARK: Look = { color: 0x2b1b15, kind: 'plain', ghost: true, wear: -0.3 }, TILE = 0xbf5a36, BRICK: Look = { color: HUE.foot, kind: 'terracotta', wear: 0.2 };

/** m around the house, and how deep its wall goes. */
const FOOT = 6.2;
/** How a hole is filled: an arch one walks through, a window with its shutters or bare, a door, a slit. */
type Gap = [kind: 'arch' | 'shut' | 'bare' | 'door' | 'slit', x: number, y: number, z: number, w: number, h: number, yaw?: number];
const WEST = -Math.PI / 2, EAST = Math.PI / 2, BACK = Math.PI;
const body = (w: number, h: number, d: number, at: P3 = [0, 0, -d / 2], more: Partial<Body> = {}): Body => ({ w, h, d, at, parapet: [0.45, 0.36], batter: 0.16, round: 0.3, ...more });

/** The terrace: arches in the wall that holds it, tiles on its edge, no floor under it on a slope. `front`: m before the house. */
function terrace(b: Builder, w: number, d: number, front: number, color: number, arches = Math.round((w - 2.4) / 3)): void {
  // The corners are left whole.
  const back = front - d, open = w - 2.4, step = open / arches, deep = d - 2.4, side = Math.round(deep / 3.1), cuts: Shape[] = [];
  const niche = (wide: number) => prism(archway(wide, FOOT, 0, -FOOT - 0.75), -1.15, 1, 0);
  for (let k = 0; k < arches; k++) cuts.push(niche(step * 0.68).at((k + 0.5) * step - open / 2, 0, front));
  for (const s of [-1, 1]) for (let k = 0; k < side; k++) cuts.push(niche((deep / side) * 0.68).at((s * w) / 2, 0, back + 1.2 + ((k + 0.5) * deep) / side, s * EAST));
  const inside = fuse(0, ...cuts), shade = new THREE.Color();
  b.clay(carve(0.07, box(w, FOOT, d, 0.18).at(0, -FOOT, back + d / 2), ...cuts).uneven(0.05, 0.9, 6, 2), { color, wear: 0.22 }, { cell: b.far ? 0.26 : 0.2, error: b.far ? 0.05 : 0.03, care: b.far ? 0.35 : 0.5, bump: 1, zones: [{ in: inside.grow(0.1), look: (x, _, z) => ({ color: shade.setHex(0xb0805a).lerp(new THREE.Color(0x4a2f22), Math.min(1, Math.max(0, Math.min(front - z, w / 2 - Math.abs(x)) * 1.1))).getHex(), kind: 'plain' }) }] });
  for (const [x, z, long, yaw] of [[0, front - 0.16, w + 0.2, 0], [w / 2 - 0.16, back + d / 2, d, EAST], [-w / 2 + 0.16, back + d / 2, d, EAST]] as const) b.at([x, -0.02, z], yaw, () => b.box(long, 0.26, 0.5, { ...BRICK, soft: true, bevel: 0.05 }));
}
/** A shutter folded back on the wall: boards from close by, a plain leaf from afar. */
function leaves(b: Builder, w: number, h: number, color: number): void {
  for (const s of [-1, 1]) b.at([s * w * 0.77, 0, 0.02], -s * b.between(0.05, 0.4), () => {
    b.slab(rectangle(w * 0.5, h, 0, 0, h / 2), 0.06, { color, kind: 'wood', wear: 0.2, bevel: 0.015, ghost: true });
    for (const y of [0.2, 0.5, 0.8]) b.at([0, h * y, 0.05], 0, () => b.slab(rectangle(w * 0.46, h * 0.07), 0.03, { color: new THREE.Color(color).multiplyScalar(0.6).getHex(), kind: 'wood', bevel: 0.01, ghost: true, fine: true, front: true }));
  });
}
/** The striped cloth over a door. From afar its stripes and its slope are enough. */
function awning(b: Builder, w: number, how: Parameters<typeof cloth>[2] & object): void {
  if (!b.far) { cloth(b, w, how); return; }
  const { out = 1.1, drop = 0.45, a = HUE.red } = how, n = Math.max(2, Math.round(w / 0.55)), tone = [a, HUE.ivory];
  for (let k = 0; k < n; k++) b.sheet((u, v) => [((k + 1 - u) / n - 0.5) * w, v < 1 ? -drop * v * 1.25 : -drop - 0.2, out * Math.min(1, v * 1.25)], 2, 4, 0.04, { color: tone[k % 2], kind: 'cloth', wear: 0.1, ghost: true });
}
/** The outline of an arch, its foot at y = 0. */
const vault = (w: number, h: number): P2[] => [[-w / 2, 0], [w / 2, 0], ...Array.from({ length: 11 }, (_, k): P2 => { const a = (k / 10) * Math.PI; return [(Math.cos(a) * w) / 2, h - w / 2 + (Math.sin(a) * w) / 2]; })];
const CURTAIN = [0xeadcc0, 0xb9503a, 0xd9b56a, 0x7f9a8c] as const;
/** What one sees through an arch: a back wall in the shade with its door, and what the family keeps there. z = 0 is the back wall, `deep` the front. One arch in three is closed. */
function room(b: Builder, w: number, h: number, deep: number, shutter: number, turn: number): void {
  const wood = (color: number): Look => ({ color, kind: 'wood', wear: 0.25, ghost: true, bevel: 0.015 }), side = turn % 2 ? 1 : -1, what = turn % 6, dim = new THREE.Color(shutter).multiplyScalar(0.8).getHex();
  if (what === 1 || what === 4) {
    // Closed: two leaves of boards, a hand behind the wall.
    b.at([0, 0, deep - 0.32], 0, () => {
      b.slab(vault(w * 0.99, h * 0.99), 0.07, { ...wood(what === 1 ? shutter : 0x6a4a36), front: true });
      if (b.far) return;
      b.at([0, h * 0.47, 0.07], 0, () => b.box(0.05, h * 0.94, 0.03, { ...wood(0x35231a), fine: true }));
      for (const y of [0.16, 0.62]) for (const s of [-1, 1]) b.at([s * w * 0.245, h * y, 0.05], 0, () => b.box(w * 0.42, 0.13, 0.05, wood(what === 1 ? dim : 0x4a3226)));
      b.at([0.09, h * 0.42, 0.1], 0, () => b.lathe([[0, -0.05], [0.05, 0], [0, 0.05]], 6, { color: HUE.copper, kind: 'copper', ghost: true }));
    });
    return;
  }
  b.slab(rectangle(w * 1.08, h * 1.02, 0, 0, h / 2), 0.02, { color: 0x7a4d36, wear: 0.2, bevel: 0, front: true });
  // The shade of the ceiling, the red foot of the wall, the step of the floor.
  b.at([0, h * 0.86, 0.02], 0, () => b.slab(rectangle(w * 1.06, h * 0.3), 0.01, { color: 0x40271c, kind: 'plain', bevel: 0, ghost: true, front: true }));
  b.at([0, 0, 0.03], 0, () => b.box(w * 1.06, 0.34, 0.05, { ...BRICK, ghost: true, bevel: 0 }));
  b.at([side * w * 0.17, 0, 0.02], 0, () => {
    const dw = Math.min(0.92, w * 0.42), dh = h * 0.68;
    b.slab(vault(dw + 0.24, dh + 0.12), 0.09, { color: 0xc9a071, wear: 0.2, bevel: 0.02, ghost: true, front: true });
    // From afar the lamp is behind the open door: that is what one sees of a house in the evening.
    b.at([0, 0, 0.09], 0, () => b.slab(vault(dw, dh), 0.012, b.far && what !== 0 && what !== 3 ? { ...DARK, color: 0x5a1c08, kind: 'lamp', glow: 0.4, bevel: 0, front: true } : { ...wood(dim), bevel: 0, front: true }));
    if (!b.far) for (const x of [-0.17, 0.17]) b.at([x * dw * 1.4, dh * 0.42, 0.1], 0, () => b.box(0.03, dh * 0.72, 0.02, { ...wood(0x35231a), fine: true }));
  });
  const free = -side * w * 0.27;
  // (From afar: something on a shelf, something on the floor.)
  if (b.far) { b.at([free, h * 0.4, 0.05], 0, () => b.box(w * 0.36, 0.34, 0.05, { color: [HUE.ivory, 0xc2562f, 0x5fa893][turn % 3], kind: 'terracotta', bevel: 0, ghost: true })); b.at([free, 0, 0.3], 0, () => b.box(0.5, 0.75, 0.4, { color: [0xb9643e, 0x3f8f83, 0xb9503a][turn % 3], kind: 'terracotta', bevel: 0, ghost: true })); return; }
  if (what === 0) {
    // Jars on two shelves.
    for (const y of [0.95, 1.42]) b.at([free, y, 0.19], 0, () => { b.box(w * 0.4, 0.05, 0.3, wood(HUE.wood)); for (let k = 0; k < 3; k++) { const r = b.between(0.06, 0.085), tall = b.between(0.16, 0.25); b.at([(k - 1) * w * 0.125, 0.05, 0], 0, () => b.lathe([[0, 0], [r * 0.8, 0], [r, tall * 0.5], [r * 0.5, tall * 0.85], [r * 0.65, tall], [0, tall]], 8, { color: [0xc2562f, HUE.ivory, 0x5fa893, 0xd99a3c][(k + turn) % 4], kind: 'terracotta', ghost: true })); } });
    b.at([free, 0, 0.42], 0, () => b.lathe([[0, 0], [0.2, 0], [0.3, 0.34], [0.16, 0.62], [0.21, 0.72], [0.14, 0.7], [0, 0.6]], 12, { color: 0xb9643e, kind: 'terracotta', wear: 0.2, ghost: true }));
  } else if (what === 2) {
    // A chair in the draught, and the washing over it.
    b.at([free, 0, deep * 0.5], -side * 0.5, () => { b.at([0, 0.44, 0], 0, () => b.box(0.46, 0.05, 0.44, wood(0xb98247))); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.tube([[x * 0.2, 0, z * 0.19], [x * 0.2, z < 0 ? 1.0 : 0.45, z * 0.19]], 0.025, 5, wood(HUE.wood)); for (const y of [0.68, 0.9]) b.at([0, y, -0.19], 0, () => b.box(0.42, 0.09, 0.03, wood(0x3f8f83))); });
    b.at([0, 0, 0], 0, () => washing(b, [-w * 0.49, h * 0.74, deep * 0.4], [w * 0.49, h * 0.76, deep * 0.62], 3));
  } else if (what === 3) {
    // Somebody leans on the low wall and looks at the street.
    b.at([0, 0, deep - 0.5], 0, () => { b.box(w * 1.02, 0.82, 0.24, { color: 0xd9ad78, wear: 0.2, bevel: 0.04, ghost: true }); b.at([0, 0.82, 0], 0, () => b.box(w * 1.02, 0.07, 0.32, { ...BRICK, ghost: true, bevel: 0.02 })); });
    b.at([free * 0.7, 0.62, deep - 0.78], side * 0.3, () => {
      b.lathe([[0, 0], [0.25, 0.04], [0.33, 0.24], [0.3, 0.5], [0.16, 0.72], [0.05, 0.84], [0, 0.86]], 14, { color: [0xd9a05a, 0xb65a78, 0xe3c894][Math.floor(b.random() * 3)], kind: 'plain', ghost: true });
      for (const x of [-0.09, 0.09]) b.at([x, 0.47, 0.285], 0, () => b.lathe([[0, -0.045], [0.032, 0], [0, 0.045]], 8, { color: 0x1d1412, kind: 'plain', ghost: true }));
      b.at([0, 0.02, 0], 0, () => b.lathe([[0.27, 0], [0.35, 0.1], [0.35, 0.24], [0.3, 0.26]], 14, { color: 0x3f6f8c, kind: 'cloth', ghost: true }));
      for (let k = 0; k < 4; k++) b.tube([[0, 0.8, 0], [Math.sin(k * 1.57) * 0.08, 1.0, Math.cos(k * 1.57) * 0.08], [Math.sin(k * 1.57) * 0.2, 1.1, Math.cos(k * 1.57) * 0.2]], 0.022, 4, { color: 0x6f9a48, kind: 'plain', ghost: true });
    });
  } else {
    // The lamp on its hook over a table with a cloth.
    b.tube([[free, h * 0.99, deep * 0.45], [free, h * 0.78, deep * 0.45]], 0.012, 4, { color: 0x2b1b15, kind: 'metal', ghost: true });
    b.at([free, h * 0.68, deep * 0.45], 0, () => { b.lathe([[0, 0], [0.09, 0.02], [0.1, 0.2], [0, 0.24]], 8, { color: 0xffb45a, kind: 'lamp', glow: 1, ghost: true }); b.lathe([[0.15, 0.2], [0.03, 0.32], [0, 0.32]], 8, { color: HUE.copper, kind: 'copper', ghost: true }); });
    b.at([free, 0, deep * 0.45], 0, () => { b.lathe([[0.26, 0.1], [0.33, 0.68], [0.34, 0.72], [0, 0.72]], 12, { color: 0xb9503a, kind: 'cloth', ghost: true }); b.at([0.05, 0.72, 0.05], 0, () => b.lathe([[0, 0], [0.09, 0], [0.13, 0.09], [0.11, 0.09], [0, 0.03]], 10, { color: HUE.ivory, kind: 'terracotta', ghost: true })); });
  }
}
/** The walls and what fills their holes. */
function walls(b: Builder, color: number, bodies: Body[], gaps: Gap[], shutter: number = SHUT[0], more: Shape[] = [], cut: Shape[] = [], cell = b.far ? 0.21 : 0.15): void {
  const holes: (Hole & { at: P3; yaw?: number })[] = gaps.map(([kind, x, y, z, w, h, yaw = 0]) => ({ flat: kind === 'arch' || kind === 'door' ? archway(w, h) : rect(w, h, 0, h / 2, 0.06), at: [x, y, z], yaw, deep: kind === 'arch' ? 1.5 : 0.36, flare: kind === 'arch' ? 0 : 0.14 }));
  adobe(b, { look: { color, wear: 0.16 }, foot: { h: 0.7, look: { color: HUE.foot, wear: 0.2 }, out: 0.05 }, bodies, holes, reveal: { color: 0xb58a62, wear: 0.1 }, more, cut, soft: 0.06, hand: 0.07, cell });
  let turn = Math.floor(b.random() * 6);
  for (const [kind, x, y, z, w, h, yaw = 0] of gaps) b.at([x, y, z], yaw, () => {
    const deep = kind === 'arch' ? 1.46 : 0.33;
    // Somebody lives in there, and lights the lamp.
    b.at([0, 0, -deep], 0, () => {
      if (kind === 'door') { b.slab(rectangle(w * 1.05, h, 0, 0, h / 2), 0.03, { color: shutter, kind: 'wood', wear: 0.2, bevel: 0, ghost: true, front: true }); return; }
      if (kind === 'arch') { room(b, w, h, deep, shutter, turn++); return; }
      const lit = kind !== 'slit' && b.random() < 0.6;
      b.slab(rectangle(w * 1.08, h * 1.02, 0, 0, h / 2), 0.02, { color: 0x2a2422, kind: 'glass', glow: lit ? 0.9 : 0, bevel: 0, ghost: true, front: true });
      if (kind === 'slit') return;
      for (const flat of [rectangle(0.07, h, 0, 0, h / 2), rectangle(w, 0.07, 0, 0, h * 0.55)]) b.slab(flat, 0.07, { color: HUE.wood, kind: 'wood', bevel: 0, ghost: true, front: true, fine: true });
      // A curtain drawn to one side, or half a blind.
      const side = b.random() < 0.5 ? -1 : 1, cloth1 = CURTAIN[Math.floor(b.random() * CURTAIN.length)], blind = b.random() < 0.3;
      b.at([blind ? 0 : side * w * 0.3, h * 0.98, 0.09], 0, () => b.sheet((u, v) => blind ? [(0.5 - u) * w, -v * h * 0.42, 0.01 * Math.sin(v * 25)] : [(0.5 - u) * w * (0.44 - 0.14 * Math.sin(v * 2.6)) + side * 0.06 * w * v, -v * h * 0.94, 0.03 * Math.sin(u * 14)], b.far ? 2 : 8, b.far ? 1 : 4, 0.015, { color: cloth1, kind: 'cloth', ghost: true }));
    });
    if (kind === 'shut') leaves(b, w, h, shutter);
    if (kind === 'shut' || kind === 'bare') b.at([0, -0.14, 0.02], 0, () => b.box(w + 0.3, 0.13, 0.34, { ...BRICK, bevel: 0.03, ghost: true }));
    if (kind === 'arch') b.lamp([0, h * 0.7, -0.8], 3, 0.5);
  });
}
/** A roof of tiles on two slopes, its ridge along x, its foot at y = 0. The walls under it are closed by a gable at both ends. */
function gable(b: Builder, w: number, d: number, rise: number, wall: number, color: number = TILE): void {
  const eave = 0.42, over = 0.35, n = Math.round((w + over * 2) / (b.far ? 0.8 : 0.36)), run = d / 2 + eave, tone = new THREE.Color(), dark: Look = { color: 0x6b3423, kind: 'terracotta', ghost: true };
  for (const s of [0, Math.PI]) b.at([0, 0, 0], s, () => {
    const seed = b.random() * 90, shades = Array.from({ length: n * 5 }, (_, k) => tone.setHex(color).multiplyScalar(0.84 + 0.36 * Math.abs(Math.sin(seed + k * 12.9898) * 43.7 % 1)).getHex());
    // Every other line of points is the hollow between two rows of tiles.
    b.sheet((u, v) => { const k = Math.round(u * n * 2); return [(0.5 - u) * (w + over * 2), rise * (1 - v * (run / (d / 2))) + (k % 2 ? 0.11 : 0) + 0.12 - 0.05 * Math.sin(v * Math.PI), v * run]; }, n * (b.far ? 4 : 2), b.far ? 2 : 4, 0.12, { color, kind: 'terracotta', wear: 0.12, ghost: true }, dark, (u, v) => { const k = Math.round(u * n * 2), own = shades[Math.min(n - 1, k >> 1) * 5 + Math.min(4, Math.round(v * 4))]; return k % 2 ? own : tone.setHex(own).multiplyScalar(0.6).getHex(); });
  });
  b.tube([[-w / 2 - over, rise + 0.17, 0], [w / 2 + over, rise + 0.17, 0]], 0.16, 7, { color: 0xb0532f, kind: 'terracotta', ghost: true });
  for (const s of [-1, 1]) b.at([s * (w / 2 - 0.3), -0.35, 0], s * EAST, () => b.slab([[-d / 2 + 0.05, 0], [d / 2 - 0.05, 0], [d / 2 - 0.05, 0.35], [0, rise + 0.32], [-d / 2 + 0.05, 0.35]], 0.28, { color: wall, wear: 0.16, bevel: 0.03, ghost: true }, b.far ? [] : [Array.from({ length: 12 }, (_, k): P2 => [Math.cos(k * 0.5236) * 0.24, rise * 0.55 + Math.sin(k * 0.5236) * 0.24])]));
}
/** One slope of tiles against a wall: z = 0 on the wall, y = 0 at its top. */
function lean(b: Builder, w: number, run: number, drop: number): void {
  const n = Math.round(w / (b.far ? 0.8 : 0.36)), tone = new THREE.Color(), seed = b.random() * 9;
  b.sheet((u, v) => { const k = Math.round(u * n * 2); return [(0.5 - u) * w, -drop * v + (k % 2 ? 0.1 : 0), run * v]; }, n * (b.far ? 4 : 2), b.far ? 2 : 3, 0.1, { color: TILE, kind: 'terracotta', wear: 0.12, ghost: true }, { color: 0x6b3423, kind: 'terracotta' }, (u, v) => { const k = Math.round(u * n * 2); return tone.setHex(TILE).multiplyScalar((k % 2 ? 1 : 0.6) * (0.86 + 0.3 * Math.abs(Math.sin(seed + (k >> 1) * 7.7 + Math.round(v * 3) * 3.1)))).getHex(); });
}
/** Four slopes on a tower, its foot at y = 0. */
function cap(b: Builder, side: number, rise: number, color: number = TILE): void {
  const half = side / 2, tone = new THREE.Color();
  for (let turn = 0; turn < 4; turn++) b.at([0, 0, 0], turn * EAST, () => { const n = b.far ? 4 : 12; b.sheet((u, v) => [(0.5 - u) * side * (0.04 + 0.96 * v), rise * (1 - v) ** 1.25 + (Math.round(u * n * 2) % 2 ? 0.08 : 0) * v, half * (0.04 + 0.96 * v)], n * (b.far ? 4 : 2), b.far ? 2 : 4, 0.1, { color, kind: 'terracotta', wear: 0.12, ghost: true }, { color: 0x6b3423, kind: 'terracotta' }, (u, v) => tone.setHex(color).multiplyScalar((Math.round(u * n * 2) % 2 ? 1.05 : 0.62) * (0.9 + 0.2 * Math.sin(v * 9 + turn))).getHex()); });
  b.lathe([[0.14, rise - 0.1], [0.2, rise + 0.1], [0.08, rise + 0.3], [0, rise + 0.55]], 8, { color: HUE.copper, kind: 'copper', ghost: true });
}
const chimney = (b: Builder, [x, y, z]: P3, h = 1.5): void => b.at([x, y, z], 0, () => { b.box(0.7, h, 0.7, { color: 0xd9b98a, wear: 0.2, bevel: 0.05, ghost: true }); b.at([0, h - 0.42, 0], 0, () => b.box(0.74, 0.24, 0.3, { ...DARK, bevel: 0 })); b.at([0, h, 0], 0, () => b.box(0.95, 0.16, 0.95, { ...BRICK, bevel: 0.04, ghost: true })); });
const beam = (b: Builder, from: P3, to: P3, r = 0.08): void => b.tube([from, to], r, 6, { color: HUE.dark, kind: 'wood', wear: 0.15, ghost: true });
/** A rope between two points, the washing of one family on it. */
function washing(b: Builder, from: P3, to: P3, count: number): void {
  const long = Math.hypot(to[0] - from[0], to[2] - from[2]), yaw = Math.atan2(from[2] - to[2], to[0] - from[0]), at = (t: number): P3 => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - 0.25 * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t];
  b.tube(Array.from({ length: 7 }, (_, k) => at(k / 6)), 0.025, 4, { color: 0x6d5138, kind: 'cloth', ghost: true });
  for (let k = 0; k < count; k++) {
    const w = (long / count) * b.between(0.55, 0.82), h = b.between(0.7, 1.15), phase = b.random() * 6;
    b.at(at((k + 0.5) / count), yaw, () => b.sheet((u, v) => [(0.5 - u) * w, -h * v, 0.09 * Math.sin(u * 5 + phase) * v + 0.1 * v], 4, 4, 0.02, { color: [0xf2e6cd, 0xa83a2c, 0xf2e6cd, 0x4f7fa0, 0xd9a441, 0xe9cfa8][(k * 5 + Math.floor(phase)) % 6], kind: 'cloth', ghost: true }));
  }
}
/** Posts, beams and a vine over them: shade on a roof. */
function pergola(b: Builder, w: number, d: number, h: number): void {
  for (const x of [-1, 0, 1]) for (const z of [-1, 1]) if (x || z > 0) beam(b, [(x * w) / 2, 0, (z * d) / 2], [(x * w) / 2, h, (z * d) / 2], 0.09);
  for (const z of [-1, 1]) beam(b, [-w / 2 - 0.3, h, (z * d) / 2], [w / 2 + 0.3, h, (z * d) / 2], 0.09);
  bush(b, [-0.42, -0.15, 0.12, 0.4].map((t, k) => ({ at: [t * w, h + 0.16, (k % 2 ? -0.18 : 0.16) * d] as P3, r: w * 0.17 })), { ...GREENS.broad, leaf: 0.26, core: 0.7 });
  bush(b, [{ at: [-w * 0.48, h * 0.72, d * 0.5], r: 0.42 }, { at: [w * 0.4, h * 0.8, d * 0.54], r: 0.36 }], { ...GREENS.bougain, bloom: 0.5 });
}
const dome = (b: Builder, r: number, color = 0x5fa893): void => {
  b.lathe([[r * 1.06, 0], [r * 1.06, r * 0.16], [r * 0.98, r * 0.2], [r * 0.9, r * 0.5], [r * 0.66, r * 0.8], [r * 0.3, r * 0.98], [r * 0.16, r * 1.02], [r * 0.16, r * 1.24], [r * 0.24, r * 1.27], [0, r * 1.52]], 20, { color, kind: 'copper', wear: 0.25, ghost: true });
  for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283, p = (q: number, y: number): P3 => [Math.sin(a) * r * q, r * y, Math.cos(a) * r * q]; b.tube([p(1.0, 0.2), p(0.93, 0.5), p(0.68, 0.81), p(0.3, 1.0)], 0.06, 4, { color: HUE.oxide, kind: 'copper', ghost: true }, false); }
};
/** Low steps from y = 0 to `h`, along +x, their open side toward +z. */
function flight(b: Builder, h: number, long: number, deep: number, color: number): void {
  const n = Math.round(h / 0.3), line: P2[] = [[0, 0]];
  for (let k = 0; k < n; k++) line.push([(k * long) / n, ((k + 1) * h) / n], [((k + 1) * long) / n, ((k + 1) * h) / n]);
  line.push([long, 0]);
  b.slab(line, deep, { color, wear: 0.2, bevel: 0.03, ghost: true });
  // The low wall that follows it, one tile to a step.
  for (let k = 1; k <= n; k += 1) b.at([((k - 0.5) * long) / n, (k * h) / n, deep - 0.14], 0, () => b.box(long / n + 0.02, 0.4, 0.26, { color: k % 2 ? color : new THREE.Color(color).multiplyScalar(0.94).getHex(), wear: 0.2, bevel: 0.03, ghost: true }));
}

export const BLOCKS: readonly ((b: Builder) => void)[] = [
  // The house over its arcade: a gallery below, a garden on it, the rooms set back under their tiles.
  (b) => {
    terrace(b, 13, 11, 1.5, WALL.cream);
    walls(b, WALL.cream, [body(12, 3.5, 9), body(8.4, 6.4, 5.4, [0.8, 0, -5.8], { parapet: undefined })], [...[-4.5, -1.5, 1.5, 4.5].map((x): Gap => ['arch', x, 0, 0, 2.1, 2.8]), ['shut', -1.6, 4.3, -3.1, 1, 1.3], ['shut', 0.9, 4.3, -3.1, 1, 1.3], ['shut', 3.4, 4.3, -3.1, 1, 1.3], ['shut', -6, 1.1, -4.5, 1, 1.3, WEST], ['arch', 6, 0, -4, 1.9, 2.6, EAST], ['bare', 5, 4.2, -5.8, 0.9, 1.2, EAST], ['bare', -3.4, 4.2, -5.8, 0.9, 1.2, WEST], ['shut', -3, 1.1, -9, 1, 1.3, BACK], ['shut', 2.4, 4.2, -8.5, 1, 1.3, BACK]]);
    b.at([0.8, 6.4, -5.8], 0, () => gable(b, 8.4, 5.4, 1.5, WALL.cream));
    b.at([-4.2, 3.5, -0.1], 0, () => pour(b, 3.2, 1.3)); b.at([4.4, 3.5, -0.1], 0, () => pour(b, 2.2, 0.8));
    bush(b, [{ at: [-4.6, 3.7, -2.2], r: 0.8 }, { at: [-5, 3.7, -4.6], r: 0.9 }], GREENS.citrus);
  },
  // The dovecote.
  (b) => {
    terrace(b, 13, 10, 1.3, WALL.gold);
    walls(b, WALL.apricot, [body(8, 3.8, 7.4, [2.2, 0, -3.7], { parapet: undefined }), body(4, 9.2, 4, [-3.9, 0, -3], { parapet: undefined, batter: 0.3 })], [['door', 0.4, 0, 0, 1.1, 2.1], ['shut', 2.7, 1.1, 0, 1, 1.2], ['shut', 4.9, 1.1, 0, 1, 1.2], ['bare', 6.2, 1.1, -3.6, 1, 1.2, EAST], ['shut', -3.9, 3.6, -1, 1, 1.3], ['bare', -5.9, 1.2, -3, 0.8, 1.1, WEST], ['shut', 1, 1.1, -7.4, 1, 1.2, BACK], ['shut', 4, 1.1, -7.4, 1, 1.2, BACK],
      ...[0, 1, 2].flatMap((k) => [0, 1].flatMap((j): Gap[] => [['slit', -4.9 + k, 6.5 + j * 1.05, -1, 0.42, 0.6], ['slit', -5.9, 6.5 + j * 1.05, -4 + k, 0.42, 0.6, WEST], ['slit', -1.9, 6.5 + j * 1.05, -4 + k, 0.42, 0.6, EAST]]))], SHUT[1]);
    b.at([2.2, 3.8, -3.7], 0, () => gable(b, 8, 7.4, 1.7, WALL.apricot));
    for (const y of [6.25, 8.55]) b.at([-3.9, y, -3], 0, () => b.box(4.5, 0.16, 4.5, { ...BRICK, ghost: true, bevel: 0.04 }));
    b.at([-3.9, 9.2, -3], 0, () => cap(b, 5, 2.1));
    b.at([2.8, 2.9, 0.1], 0, () => awning(b, 4.2, { out: 1.1, arms: 2 }));
    chimney(b, [4.6, 4.6, -5.6], 1.6);
  },
  // The tank that all the neighbours drink from, on its legs over a low house.
  (b) => {
    terrace(b, 12, 10, 1.3, WALL.olive);
    walls(b, WALL.olive, [body(10.6, 4, 8.4)], [['arch', -3, 0, 0, 2.4, 2.8], ['shut', 0.6, 1.1, 0, 1.1, 1.3], ['shut', 3.4, 1.1, 0, 1.1, 1.3], ['shut', 5.3, 1.1, -2.6, 1, 1.3, EAST], ['bare', 5.3, 1.1, -5.6, 1, 1.3, EAST], ['shut', -5.3, 1.1, -3, 1, 1.3, WEST], ['bare', -5.3, 1.1, -5.6, 1, 1.3, WEST], ['bare', -5.3, 1.1, -5.8, 1, 1.3, WEST], ['shut', -2.6, 1.1, -8.4, 1, 1.3, BACK], ['shut', 2, 1.1, -8.4, 1, 1.3, BACK]], SHUT[3]);
    b.at([-1.8, 3.7, -4.4], 0, () => {
      for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { beam(b, [x * 1.6, 0, z * 1.6], [x * 1.2, 2.9, z * 1.2], b.far ? 0.2 : 0.15); beam(b, [x * 1.55, 0.3, z * 1.55], [-z * 1.25, 2.5, x * 1.25], 0.06); }
      b.at([0, 2.8, 0], 0, () => { b.box(3.6, 0.24, 3.6, { color: HUE.dark, kind: 'wood', ghost: true }); for (const [y, h, color] of [[0.24, 0.95, 0xa5402f], [1.19, 0.8, 0xead7b4], [1.99, 0.95, 0xa5402f]] as const) b.lathe([[1.75, y], [1.75, y + h]], 20, { color, kind: 'metal', wear: 0.35, ghost: true }); b.lathe([[1.95, 2.9], [1.9, 3.02], [0.9, 3.55], [0.24, 3.7], [0.2, 3.95], [0, 4]], 20, { color: 0x5fa893, kind: 'copper', wear: 0.25, ghost: true }); });
    });
    b.tube([[-0.2, 7.2, -3.6], [2.2, 7.2, -3.4], [2.6, 6.8, -3.4], [2.6, 4.3, -3.4], [3, 4, -3.2], [5.55, 4, -1.2], [5.6, 3.6, -1], [5.6, -2, -1]], 0.17, 8, { color: HUE.water, kind: 'metal', wear: 0.2, ghost: true });
    washing(b, [1.2, 5.7, -1.2], [4.8, 5.6, -5.8], 5); beam(b, [1.2, 3.6, -1.2], [1.2, 5.8, -1.2]); beam(b, [4.8, 3.6, -5.8], [4.8, 5.8, -5.8]);
    b.at([4, 4, 0], 0, () => pour(b, 2.4, 0.9));
  },
  // Two floors, and the stairs that go to the roof by the outside: everybody sleeps up there in the summer.
  (b) => {
    terrace(b, 12, 10, 2, WALL.apricot);
    walls(b, WALL.gold, [body(6.4, 7.2, 7, [-2, 0, -3.5], { parapet: [0.9, 0.34] }), body(4.4, 3.8, 6, [3.2, 0, -3.4])], [['door', -4, 0, 0, 1.2, 2.2], ['shut', -1.9, 4.4, 0, 1.1, 1.5], ['bare', -4.1, 4.4, 0, 0.8, 1.1], ['shut', 3.6, 1.2, -0.4, 1.2, 1.3], ['shut', -5.2, 4.4, -3.4, 1, 1.4, WEST], ['door', -5.2, 0, -2, 1.1, 2.1, WEST], ['bare', -5.2, 4.4, -5.6, 0.8, 1.1, WEST], ['bare', -5.2, 1.2, -4.6, 0.9, 1.2, WEST], ['bare', 5.4, 1.1, -3.4, 1, 1.2, EAST], ['door', 1.2, 3.6, -3, 1, 2, EAST], ['shut', -2, 4.4, -7, 1, 1.4, BACK], ['bare', -3.6, 1.2, -7, 1, 1.3, BACK]], SHUT[1], [], [prism(rect(1.4, 2, 0, 7.2), -1.2, 1).at(-3.9, 0, 0)]);
    // Up along the front, then through the parapet.
    b.at([1.2, 0, 0.02], Math.PI, () => b.at([0, 0, -1.15], 0, () => flight(b, 6.4, 4.4, 1.15, WALL.gold)));
    b.at([-1.9, 6.5, -1], 0, () => { beam(b, [-2.6, 0, 0], [-2.6, 2.9, 0]); beam(b, [2.6, 0, -4], [2.6, 2.9, -4]); washing(b, [-2.6, 2.7, 0], [2.6, 2.7, -4], 6); });
    b.at([-1.9, 6, 0.1], 0, () => awning(b, 1.8, { out: 0.7, drop: 0.35, hem: 0.2, arms: 2 }));
    b.at([3.4, 3.8, -0.5], 0, () => pour(b, 3.4, 1.4));
    bush(b, [{ at: [4.2, 4, -3.4], r: 0.8 }], GREENS.citrus);
  },
  // The bread of the hill: a round tower that is an oven from top to bottom.
  (b) => {
    terrace(b, 12, 10, 1.4, WALL.rose);
    const cone = lathe(outline([[-0.1, -0.5], [2.75, -0.5], [2.6, 2.4], [2.1, 4.4], [1.2, 6.2], [0.78, 8.2], [0.86, 9.4], [-0.1, 9.4]]));
    walls(b, WALL.rose, [body(7.4, 4.2, 7.6, [2, 0, -3.8], { parapet: undefined })], [['arch', 0.4, 0, 0, 2, 2.7], ['shut', 3.6, 1.2, 0, 1.1, 1.3], ['shut', 5.7, 1.2, -2.4, 1, 1.3, EAST], ['bare', 5.7, 1.2, -5.4, 1, 1.3, EAST], ['shut', 1, 1.2, -7.6, 1, 1.3, BACK], ['shut', 3.8, 1.2, -7.6, 1, 1.3, BACK], ['arch', -3.4, 0, -0.55, 1.5, 1.9]], SHUT[2], [cone.at(-3.4, 0, -3.2)], [cylinder(0.5, 3).at(-3.4, 7.4, -3.2)]);
    for (const [y, r] of [[4.35, 2.2], [8.1, 0.92]]) b.at([-3.4, y, -3.2], 0, () => b.lathe([[r, 0], [r + 0.12, 0.05], [r + 0.12, 0.3], [r - 0.1, 0.36]], 18, { ...BRICK, ghost: true }));
    b.at([-3.4, 9.5, -3.2], 0, () => { for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.8; beam(b, [Math.sin(a) * 0.7, -0.2, Math.cos(a) * 0.7], [Math.sin(a) * 0.7, 0.4, Math.cos(a) * 0.7], 0.06); } b.lathe([[1.1, 0.38], [0.7, 0.62], [0, 0.9]], 12, { color: HUE.copper, kind: 'copper', ghost: true }); });
    b.at([2, 4.2, -3.8], 0, () => gable(b, 7.4, 7.6, 1.6, WALL.rose));
    b.at([-3.4, 1.4, -0.95], 0, () => { b.slab(rectangle(0.9, 0.5), 0.02, { color: 0xd8441a, kind: 'lamp', glow: 0.3, bevel: 0, ghost: true, front: true }); });
    b.at([3.7, 3.2, 0.1], 0, () => awning(b, 2.8, { out: 1.2, arms: 2 }));
  },
  // The glass vault over a long arcade: what the town eats in winter.
  (b) => {
    terrace(b, 15, 10.5, 1.3, WALL.chalk);
    walls(b, WALL.chalk, [body(14, 3.6, 8.6)], [...[-5.4, -1.8, 1.8, 5.4].map((x): Gap => ['arch', x, 0, 0, 2.5, 2.9]), ['arch', -7, 0, -4.2, 2.2, 2.7, WEST], ['arch', 7, 0, -4.2, 2.2, 2.7, EAST]], SHUT[2]);
    b.at([0, 3.4, -4.4], EAST, () => {
      const w = 6.2, h = 3.3, d = 12.4, rib = (t: number): P3 => [Math.cos(Math.PI * t) * (w / 2), Math.max(0, Math.sin(Math.PI * t)) ** 0.75 * h, 0], n = b.far ? 7 : 11;
      b.sheet((u, v) => { const [x, y] = rib(u); return [x, y, (v - 0.5) * d]; }, 16, 2, 0.04, { color: 0x9fd0c6, kind: 'glass', ghost: true });
      for (const s of [0, Math.PI]) b.at([0, 0, 0], s, () => b.at([0, 0, d / 2 - 0.05], 0, () => b.slab([...Array.from({ length: 13 }, (_, k): P2 => { const [x, y] = rib(k / 12); return [x, y]; })], 0.04, { color: 0x86b8ae, kind: 'glass', bevel: 0, ghost: true, front: true })));
      for (let k = 0; k <= n; k++) b.tube(Array.from({ length: 11 }, (_, i): P3 => { const [x, y] = rib(i / 10); return [x, y, d * (k / n - 0.5)]; }), k % (b.far ? 7 : 11) ? 0.06 : 0.12, 4, { color: 0xdadfd0, kind: 'metal', ghost: true }, false);
      for (const t of [0.22, 0.5, 0.78]) { const [x, y] = rib(t); b.tube([[x, y, -d / 2], [x, y, d / 2]], 0.07, 4, { color: 0xdadfd0, kind: 'metal', ghost: true }, false); }
      bush(b, Array.from({ length: 5 }, (_, k) => ({ at: [b.between(-0.2, 0.2) * w, 1, (k - 2) * 2.3] as P3, r: 1 })), { ...GREENS.citrus, leaf: 0.4, cover: 0.6 });
    });
    for (const x of [-5.6, 0, 5]) b.at([x, 3.6, -0.1], 0, () => pour(b, 2.4, 0.9));
  },
  // Four families, one over the other: a stair for giants, each step the garden of the one above.
  (b) => {
    terrace(b, 12, 10.5, 1.3, WALL.gold);
    walls(b, WALL.apricot, [body(10.8, 3.2, 8.8), body(8.6, 6.1, 6.6, [-0.9, 0, -5.4]), body(6, 9, 4.6, [-2, 0, -6.4]), body(2.6, 10.8, 2.6, [-3.4, 0, -7.2])], [['door', -3.9, 0, 0, 1.2, 2.2], ['shut', -1, 1.1, 0, 1.1, 1.3], ['shut', 2.6, 1.1, 0, 1.1, 1.3], ['door', -3.2, 3.2, -2.1, 1, 2], ['shut', -0.6, 4, -2.1, 1, 1.3], ['bare', 1.9, 4, -2.1, 1, 1.3], ['shut', -1.2, 6.9, -4.1, 1, 1.3], ['door', -3.6, 6.1, -4.1, 1, 2], ['shut', 5.4, 1.1, -4, 1, 1.3, EAST], ['shut', 3.4, 4, -5, 1, 1.3, EAST], ['shut', -5.4, 1.1, -3, 1, 1.3, WEST], ['bare', -5.2, 4, -5.4, 1, 1.3, WEST], ['shut', -5, 6.9, -6.4, 0.9, 1.2, WEST], ['shut', -2.5, 1.1, -8.8, 1, 1.3, BACK], ['shut', 1.4, 4, -8.7, 1, 1.3, BACK], ['shut', -2, 6.9, -8.7, 1, 1.3, BACK]], SHUT[0]);
    for (const [x, y, z, w, k] of [[-1, 2.7, 0.1, 1.9, 0], [-0.6, 5.6, -2, 1.8, 1], [-1.2, 8.5, -4, 1.8, 0]] as const) b.at([x, y, z], 0, () => awning(b, w, { out: 0.8, drop: 0.4, hem: 0.2, a: k ? 0xd9a441 : HUE.red }));
    b.at([3.4, 3.2, -0.1], 0, () => pour(b, 3, 1.2)); b.at([1.8, 6.1, -2.2], 0, () => pour(b, 2.6, 1.1)); b.at([-0.4, 9, -4.3], 0, () => pour(b, 1.8, 1));
    bush(b, [{ at: [4.4, 3.4, -3], r: 0.8 }], GREENS.citrus);
    chimney(b, [-3.4, 10.5, -7.2], 1.2);
  },
  // The farm of the time before the town: two long roofs set square, a yard, a round window.
  (b) => {
    terrace(b, 13.4, 12, 2.4, WALL.olive);
    walls(b, WALL.olive, [body(5, 5.2, 10, [-3.8, 0, -4], { parapet: undefined }), body(8.6, 3.6, 5.4, [2.2, 0, -6.2], { parapet: undefined })], [['shut', -5, 1, 1, 0.9, 1.3], ['shut', -2.7, 1, 1, 0.9, 1.3], ['shut', -3.8, 3.2, 1, 1, 1.3], ['shut', -6.3, 1.1, -1.4, 1, 1.3, WEST], ['shut', -6.3, 1.1, -5.4, 1, 1.3, WEST], ['door', 0.2, 0, -3.5, 1.2, 2.2], ['shut', 2.6, 1.1, -3.5, 1.1, 1.3], ['shut', 5, 1.1, -3.5, 1.1, 1.3], ['shut', 6.5, 1.1, -4.8, 0.9, 1.3, EAST], ['shut', 6.5, 1.1, -7.6, 0.9, 1.3, EAST], ['shut', -3.8, 1.1, -9, 1, 1.3, BACK], ['shut', -3.8, 3.1, -9, 0.9, 1.2, BACK], ['shut', 1.6, 1.1, -8.9, 1, 1.3, BACK]], SHUT[2]);
    b.at([-3.8, 5.2, -4], EAST, () => gable(b, 10, 5, 1.7, WALL.olive));
    b.at([2.6, 3.6, -6.2], 0, () => gable(b, 7.8, 5.4, 1.5, WALL.olive, 0xc9663c));
    b.at([2.4, 0, -1.6], 0, () => { pergola(b, 5.6, 3, 2.7); });
    chimney(b, [-3, 6, -7], 1.7);
  },
  // Where one washes: a copper dome on a white drum, its rooms at its foot.
  (b) => {
    terrace(b, 13, 11, 1.4, WALL.cream);
    const drum = prism(round(3.9), 0, 5).at(-1.6, 0, -4.2, 0, -EAST);
    walls(b, WALL.chalk, [body(7, 3.2, 7, [2.9, 0, -3.9])], [['arch', 2.4, 0, -0.4, 2, 2.5], ['shut', 5, 1, -0.4, 0.9, 1.2], ['shut', 6.4, 1, -4, 1, 1.2, EAST], ['shut', 3, 1, -7.4, 1, 1.2, BACK], ['arch', -1.6, 0, -0.32, 1.9, 2.8], ...[-1.1, 1.1, -2, 2].map((a): Gap => ['bare', -1.6 + Math.sin(a) * 3.88, 2.9, -4.2 + Math.cos(a) * 3.88, 0.6, 1.1, a])], SHUT[1], [drum]);
    b.at([-1.6, 5, -4.2], 0, () => { b.lathe([[3.9, -0.3], [4.15, -0.2], [4.15, 0.02], [3.7, 0.06]], 24, { ...BRICK, ghost: true }); dome(b, 3.5); });
    b.at([4.6, 3.2, -0.5], 0, () => pour(b, 3, 1.5));
    bush(b, [{ at: [4.6, 3.4, -4.4], r: 0.9 }, { at: [3, 3.4, -5.8], r: 0.7 }], GREENS.citrus);
  },
  // The one who did well: a loggia of three arches upstairs, a vine on the roof, a round tower for his own water.
  (b) => {
    terrace(b, 13, 10.6, 1.4, WALL.chalk);
    walls(b, WALL.rose, [body(9.6, 6.7, 8, [-1.2, 0, -4], { parapet: [0.8, 0.36] })], [['door', -4.2, 0, 0, 1.4, 2.4], ['shut', -1.2, 1, 0, 1.1, 1.4], ['shut', 1.8, 1, 0, 1.1, 1.4], ...[-4.2, -1.2, 1.8].map((x): Gap => ['arch', x, 3.5, 0, 2, 2.3]), ['shut', -6, 1, -4, 1, 1.4, WEST], ['arch', -6, 3.5, -4, 2, 2.3, WEST], ['shut', -6, 4, -1.6, 0.9, 1.4, WEST], ['bare', -6, 4, -6.4, 0.9, 1.3, WEST], ['bare', -6, 1, -6.4, 0.9, 1.2, WEST], ['shut', 3.6, 4, -5.6, 1, 1.4, EAST], ['shut', -3.6, 1, -8, 1, 1.4, BACK], ['arch', -3, 3.5, -8, 2, 2.3, BACK], ['shut', 1, 4, -8, 1, 1.4, BACK]], SHUT[0], [cylinder(1.9, 8.6, 0.1).at(4.4, -0.4, -3)]);
    b.at([-1.2, 3.35, 0.05], 0, () => b.box(9.7, 0.2, 0.42, { ...BRICK, ghost: true, bevel: 0.05 }));
    b.at([4.4, 8.1, -3], 0, () => { b.lathe([[1.9, -0.6], [2.06, -0.5], [2.06, -0.2], [1.9, -0.1]], 20, { ...BRICK, ghost: true }); b.lathe([[2.2, 0], [2.05, 0.2], [1.2, 0.9], [0.3, 1.25], [0.2, 1.6], [0, 1.7]], 20, { color: 0x5fa893, kind: 'copper', wear: 0.25, ghost: true }); });
    b.at([-1.4, 5.9, -4.4], 0, () => pergola(b, 6.6, 4.6, 3));
    b.at([-4.6, 6.7, -0.1], 0, () => pour(b, 2.4, 1)); b.at([1.4, 6.7, -0.1], 0, () => pour(b, 2.8, 1.3));
    b.tube([[4.4, 9.3, -3], [6.3, 9.1, -2.4], [6.5, 8.6, -2.3], [6.5, -2, -2.3]], 0.15, 8, { color: HUE.water, kind: 'metal', wear: 0.2, ghost: true });
  },
];

/** The dead end at the top of the twenty-two steps: three houses about a landing 3.74 m up, their washing over the stairs. The foot of the steps at the origin, the street toward +z. */
export function deadEnd(b: Builder): void {
  const up = 3.74;
  walls(b, WALL.apricot, [body(4.5, 6.3, 4.9, [-4.15, 0, -7.4])], [['door', -3.7, 0, -4.95, 1.1, 2.1], ['shut', -3.6, 3.5, -4.95, 0.95, 1.25], ['shut', -1.9, 4.35, -6.1, 0.7, 1, EAST], ['door', -1.9, up, -8.6, 0.95, 1.95, EAST], ['shut', -6.4, 3.75, -6.1, 0.95, 1.3, WEST], ['shut', -6.4, 3.75, -8.5, 0.95, 1.3, WEST], ['bare', -6.4, 1.0, -6.1, 0.8, 1.1, WEST]], SHUT[1], [], [], 0.24);
  walls(b, WALL.cream, [body(4.6, 7.4, 4.9, [4.2, 0, -7.4])], [['shut', 3.4, 3.9, -4.95, 0.95, 1.3], ['bare', 1.9, 4.5, -5.9, 0.6, 0.9, WEST], ['shut', 1.9, 4.75, -8.4, 0.85, 1.15, WEST]], SHUT[0], [], [], 0.24);
  walls(b, WALL.rose, [body(5.4, 8.8, 2.8, [0, 0, -11.2], { parapet: [0.6, 0.36] })], [['door', 0.35, up, -9.8, 1.15, 2.15], ['shut', 0.3, 6.75, -9.8, 0.95, 1.2], ['shut', -2.7, 6.7, -11.2, 0.9, 1.2, WEST]], SHUT[2], [], [], 0.24);
  b.at([0, 0, -8.72], 0, () => b.box(3.9, up, 2.55, { color: 0xc79a78, kind: 'paving', wear: 0.1, bevel: 0.05 }));
  for (const [z, x] of [[-1.3, 1.12], [-3.0, -1.12], [-4.4, 1.12], [-6.4, -1.12]] as const) b.at([x, -z / 2 + 0.02, z], 0, () => pot(b, 0.17, 0.3, HUE.tile, b.pick(['agave', 'flower', 'herb'] as const)));
  for (const x of [-1.35, 1.45]) b.at([x, up, -9.4], 0, () => pot(b, 0.26, 0.42, x < 0 ? HUE.water : HUE.tile, 'flower'));
  washing(b, [-1.95, 6.15, -5.5], [1.95, 6.35, -5.7], 5);
  washing(b, [-1.95, 6.0, -7.5], [1.95, 6.7, -7.3], 4);
  b.at([-0.75, 6.35, -9.45], 0, () => lantern(b, 0.3, 0.95, 1, 6));
  // One sees its roof and its side from the gate: they sleep up there, under the vine.
  b.at([-4.15, 5.85, -7.4], EAST, () => pergola(b, 3.6, 3.2, 2.3)); b.at([-6.45, 6.3, -9], WEST, () => pour(b, 1.6, 1.2));
  b.at([4.1, 7.75, -4.8], 0, () => pour(b, 3.6, 2.1)); b.at([-1.85, 6.6, -7.6], EAST, () => pour(b, 2.6, 1.3));
}

/** What the water of the terraces is for. One plant to a model: each stands on the ground of its own place. */
export const GROVES: readonly ((b: Builder) => void)[] = [
  (b) => broadTree(b, 2.3, 2.7),
  (b) => cypressTree(b, 11),
  (b) => cypressTree(b, 7.5),
  (b) => poplarTree(b, 10.5),
  (b) => palmTree(b, 6, 2.9),
  // Oranges, all year round.
  (b) => { broadTree(b, 1.5, 1.5, GREENS.citrus); for (let k = 0; k < (b.far ? 9 : 22); k++) { const a = k * 2.4, h = b.between(-0.1, 0.8); b.at([Math.sin(a) * 1.28 * Math.sqrt(1 - h * h * 0.7), 2.1 + h * 1.1, Math.cos(a) * 1.28 * Math.sqrt(1 - h * h * 0.7)], 0, () => b.lathe([[0, -0.13], [0.13, 0], [0, 0.13]], 6, { color: 0xe8892c, kind: 'plain', ghost: true })); } },
  // A hedge that has taken the wall under it.
  (b) => { b.at([0, -1, -0.2], 0, () => b.box(5.4, 1.9, 0.5, { color: WALL.cream, wear: 0.3, bevel: 0.06, ghost: true })); b.at([0, 0.85, 0], 0, () => pour(b, 5.2, 1.1)); mound(b, 0.9); },
  (b) => rows(b, 8, 5),
  (b) => broadTree(b, 3.4, 4.1),
  // A hedge between two fields: nobody clips it, and no two of its bushes are of an age.
  (b) => bush(b, Array.from({ length: 8 }, (_, k) => ({ at: [(k - 3.5) * 1.2 + b.between(-0.2, 0.2), b.between(0.35, 0.7), b.between(-0.25, 0.25)] as P3, r: b.between(0.62, 1.05) }))),
  // What comes up by itself where the ground is still damp: three or four bushes, one of them dry.
  (b) => { for (const [x, z, r, dry] of [[0, 0, 1.05, 0], [1.9, 0.8, 0.7, 1], [-1.3, 1.5, 0.62, 0], [0.7, -1.9, 0.5, 1]] as const) bush(b, [{ at: [x, r * 0.45, z], r }, { at: [x + r * 0.6, r * 0.35, z - r * 0.3], r: r * 0.7 }], dry ? { ...GREENS.hedge, under: 0x5d5a30, body: 0x8c8743, sun: 0xbcae62 } : GREENS.hedge); },
];
/** Their names, for whoever plants the hill. */
export const PLANT = { tree: 0, cypress: 1, small: 2, poplar: 3, palm: 4, orange: 5, hedge: 6, rows: 7, old: 8, hedgerow: 9, scrub: 10 } as const;
export const block = (plan: (b: Builder) => void, b: Builder): void => plan(b);
