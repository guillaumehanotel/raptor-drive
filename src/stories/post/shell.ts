import { patch, rect, round, stone, tinted } from '../../architecture/clay/masonry';
import { archway, box, carve, cylinder, fuse, meet, noise, outline, prism, rule, type Shape } from '../../architecture/clay/sdf';
import { bent, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { climber, HUE, plaque, sash, timber } from '../../quarter/fittings';
import { louvre } from '../../quarter/parts-C';
import { write } from '../../relay/letters';
import { BACK, CEIL, CELLAR, dune, HALL, LANDING, LANTERN, LIFT, LOFT, OUT, RIDGE, roofAt, SKYLIGHT, SLUICE, SORTING, TOWER, TRAP, WELL } from './plan';

export const TAU = Math.PI * 2;
/** The yellow of the Posts, and what goes with it. */
export const YELLOW = 0xe3ae45, IVORY = 0xf1e0b8, TEAL = 0x2f7f78, ENAMEL = 0x274f7a, DRIFT = 0xefc182;
export const WALL: Look = { color: YELLOW, kind: 'plaster', wear: 0.16 }, TRIM: Look = { color: IVORY, kind: 'plaster', wear: 0.12 }, WOOD: Look = { color: HUE.wood, kind: 'wood', wear: 0.18 }, IRON: Look = { color: HUE.iron, kind: 'metal', wear: 0.2 }, BRASS: Look = { color: HUE.brass, kind: 'metal', wear: 0.12 };
export const v = (x: number, y: number, z: number): P3 => [x, y, z];
/** A box by its corners. */
export const cube = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, soft = 0): Shape => box(x1 - x0, y1 - y0, z1 - z0, soft).at((x0 + x1) / 2, y0, (z0 + z1) / 2);
/** An outline of the plane zy, from `x0` to `x1`. */
const along = (points: P2[], x0: number, x1: number): Shape => prism(outline(points.map(([z, y]) => [-z, y] as P2)), x0, x1).at(0, 0, 0, Math.PI / 2);

/** What lets light in, in the front: middle, foot, width, height. */
export const PANES = [{ x: 0, y: 4.35, w: 2.5, h: 2.75 }, { x: -4.2, y: 3.6, w: 1.5, h: 3.1 }, { x: 4.2, y: 3.6, w: 1.5, h: 3.1 }] as const;
const EYE = { y: 8.05, z: RIDGE.z, r: 0.62 } as const;

/** The walls and all the rooms cut in them. */
export function walls(b: Builder): void {
  const top = -0.2, eaves = (z: number) => roofAt(z) + top;
  const body = along([[OUT.z0, -5.6], [OUT.z1, -5.6], [OUT.z1, eaves(OUT.z1)], [RIDGE.z, eaves(RIDGE.z)], [OUT.z0, eaves(OUT.z0)]], -OUT.x, OUT.x);
  // Over the door, a gable with shoulders: what one sees first.
  const gable: P2[] = [[-3.5, 5], [3.5, 5], [3.5, 8.25], [3.05, 8.5], [2.75, 9.35], [2.1, 9.75], [1.55, 10.55], [0.8, 11.05], [0, 11.2], [-0.8, 11.05], [-1.55, 10.55], [-2.1, 9.75], [-2.75, 9.35], [-3.05, 8.5], [-3.5, 8.25]];
  const front = prism(outline(gable), 5.05, OUT.z1 + 0.12, 0.05);
  const rooms = [cube(HALL.x0, 0, HALL.z0, HALL.x1, 14, HALL.z1), cube(BACK.x0, LOFT, BACK.z0, BACK.x1, 14, BACK.z1), cube(SORTING.x0, 0, SORTING.z0, SORTING.x1, SORTING.top, SORTING.z1), cube(-6, CELLAR, BACK.z0, 6, CEIL, HALL.z1),
    cube(LIFT.x - 0.95, CELLAR, LIFT.z - 0.95, LIFT.x + 0.95, 14, LIFT.z + 0.95), cube(WELL.x - WELL.half, CELLAR, WELL.z - WELL.half, WELL.x + WELL.half, 14, WELL.z + WELL.half), cube(TRAP.x - TRAP.half, -1, TRAP.z - TRAP.half, TRAP.x + TRAP.half, 0.5, TRAP.z + TRAP.half),
    prism(archway(LANDING.w, LANDING.h, LANDING.x, LOFT, 0.35), -5, -3.5), prism(archway(SLUICE.w, SLUICE.h, SLUICE.x, 0, 0.3), -5, -3.5), cube(1.2, 0, LIFT.z - 0.72, 1.8, 2.35, LIFT.z + 0.72)];
  const holes = [...PANES.map(({ x, y, w, h }) => prism(archway(w, h, x, y), 4.5, 7.5, 0, 0.2, 5.7)), prism(archway(2.5, 3.75, 0, 0), 4.5, 5.75), ...[-1, 1].map((s) => cylinder(EYE.r, 3).at(s * 5.5 - 1.5, EYE.y, EYE.z, 0, 0, -Math.PI / 2))];
  // Under the lantern the gable of the front stops: its roof meets the other one.
  const shape = carve(0.05, fuse(0.05, body, front).uneven(0.03, 1.4, 7, 2), ...rooms, ...holes);
  const scars = fuse(0, patch([-5.4, 5.9, OUT.z1], 1.5, 0.7, 3), patch([2.5, 8.3, OUT.z1 + 0.1], 1.1, 0.8, 5), patch([5.7, 6.9, OUT.z1], 1.2, 0.5, 8), patch([OUT.x, 7.3, -1.8], 1.7, 0.6, 9), patch([-OUT.x, 7.8, -1.6], 1.4, 0.7, 4));
  const inside = (g: number) => fuse(0, cube(HALL.x0 - g, -0.2, HALL.z0 - g, HALL.x1 + g, 13, HALL.z1 + g)), hall = inside(0.12);
  const dado = meet(0, hall, rule((x, y, z) => y - 1.35 - 0.02 * noise(x * 2, 1, z * 2), [-7, -1, -5, 7, 1.6, 6], 1.1)), line = meet(0, hall, rule((_, y) => Math.abs(y - 1.46) - 0.05, [-7, 1.3, -5, 7, 1.6, 6]));
  b.clay(shape, WALL, { cell: 0.14, error: 0.012, bump: 0.05, zones: [
    { in: scars, look: { color: 0xb77a50, kind: 'brick' } },
    { in: meet(0, hall, rule((_, y) => y - 0.04, [-7, -1, -5, 7, 0.1, 6])), look: { color: 0xb78a63, kind: 'paving' } },
    { in: line, look: { color: 0xa83a2c, kind: 'plain', wear: 0.2 } }, { in: dado, look: { color: 0x5c938a, kind: 'plaster', wear: 0.2 } },
    { in: hall, look: { color: 0xf0e2c0, kind: 'plaster', wear: 0.08 } },
    { in: cube(-6.12, LOFT - 0.05, -9.72, 6.12, 13, -4.5), look: { color: 0xd9b98a, kind: 'plaster', wear: 0.25 } },
    { in: cube(-6.12, -0.02, -9.72, 1.5, 3.75, -4.5), look: (_x, y) => (y < 0.04 ? { color: 0x9a6a48, kind: 'wood', wear: 0.2 } : y < 1.2 ? { color: 0x6f8794, kind: 'plaster', wear: 0.25 } : { color: 0xe8dcc0, kind: 'plaster', wear: 0.15 }) },
    { in: cube(-6.12, CELLAR - 0.1, -9.72, 6.12, CEIL + 0.1, 5.12), look: (_x, y) => (y < CELLAR + 0.06 ? { color: 0x8f7560, kind: 'paving' } : y > CEIL - 0.06 ? { color: 0xb59a78, kind: 'plaster', wear: 0.3 } : { color: 0xb0785a, kind: 'brick', wear: 0.25 }) },
    { in: cube(1.5, CEIL, -8, 3.7, LOFT, -5.2), look: { color: 0xa86f50, kind: 'brick', wear: 0.2 } },
  ] });
  facade(b);
}

/** What the front wears: bands, frames, the name of the house. */
function facade(b: Builder): void {
  const z = OUT.z1 + 0.02;
  for (const { x, y, w, h } of PANES) {
    b.at([x, y, z - 0.42], 0, () => { b.stamp(`post pane ${w}`, (s) => { const n = w > 2 ? 4 : 3, top = h - w / 2, look: Look = { color: TEAL, kind: 'wood', wear: 0.25, ghost: true, bevel: 0.015 };
      const ring = (g: number): P2[] => [[-w / 2 + g, g], [w / 2 - g, g], ...Array.from({ length: 13 }, (_, k) => { const a = (k / 12) * Math.PI; return [Math.cos(a) * (w / 2 - g), top + Math.sin(a) * (w / 2 - g)] as P2; })];
      s.slab(ring(0), 0.09, look, [ring(0.09)]);
      for (let k = 1; k < n; k++) s.at([(k / n - 0.5) * w, 0, 0.01], 0, () => s.slab([[-0.022, 0], [0.022, 0], [0.022, top], [-0.022, top]], 0.06, look));
      for (const q of [0.33, 0.66, 1]) s.at([0, top * q, 0.01], 0, () => s.slab([[-w / 2, -0.022], [w / 2, -0.022], [w / 2, 0.022], [-w / 2, 0.022]], 0.06, look));
      for (let k = 1; k < 5; k++) { const a = (k / 5) * Math.PI; s.at([0, top, 0.01], 0, () => s.slab([[0, -0.018], [w / 2, -0.018], [w / 2, 0.018], [0, 0.018]], 0.05, look), 0, a); }
      for (let c = 0; c < n; c++) for (let r = 0; r < 3; r++) if ((c * 7 + r * 5) % 11 > 1) s.at([((c + 0.5) / n - 0.5) * w, ((r + 0.5) / 3) * top, 0.03], 0, () => s.slab([[-w / n / 2, -top / 6], [w / n / 2, -top / 6], [w / n / 2, top / 6], [-w / n / 2, top / 6]], 0.01, { color: 0xb9c4a8, kind: 'glass', glow: 0.12, bevel: 0, ghost: true }));
    }); b.at([0, h / 2, 0.04], 0, () => b.stopPlate(w, h)); });
    // Its moulding, and the hood over it, on which the sand has stayed.
    const top = y + h - w / 2, arc = (r: number, out: number, thick: number, look: Look) => b.tube(Array.from({ length: 15 }, (_, k) => { const a = (k / 14) * Math.PI; return [x + Math.cos(a) * r, top + Math.sin(a) * r, z + out] as P3; }), thick, 7, look);
    arc(w / 2 + 0.16, 0.02, 0.13, TRIM); arc(w / 2 + 0.34, 0.06, 0.07, TRIM);
    for (const s of [-1, 1]) b.at([x + s * (w / 2 + 0.16), 4.6, z], 0, () => b.box(0.27, top - 4.6, 0.16, TRIM));
    b.at([x, y + h + 0.1, z], 0, () => b.clay(prism(outline([[-0.16, 0], [0.16, 0], [0.24, 0.5], [-0.24, 0.5]]), -0.05, 0.22, 0.04), { color: 0xb4553c, kind: 'terracotta', wear: 0.15 }, { cell: 0.05, error: 0.006 }));
  }
  // The cornice, broken where the gable goes up.
  for (const s of [-1, 1]) for (const [h, y, out] of [[0.16, 7.02, 0.24], [0.12, 7.18, 0.34]] as const) b.at([s * 5.35, y, z], 0, () => b.box(3.6, h, out * 2, TRIM));
  const line: P3[] = ([[-3.62, 8.3], [-3.1, 8.55], [-2.8, 9.4], [-2.14, 9.82], [-1.58, 10.62], [-0.82, 11.13], [0, 11.29], [0.82, 11.13], [1.58, 10.62], [2.14, 9.82], [2.8, 9.4], [3.1, 8.55], [3.62, 8.3]] as const).map(([x, y]) => [x, y, z + 0.02]);
  b.tube(bent(line, 0.12), 0.15, 8, TRIM); b.tube(bent(line.map(([x, y, q]) => [x * 1.02, y + 0.12, q + 0.02] as P3), 0.12), 0.08, 7, { color: 0xb4553c, kind: 'terracotta', wear: 0.2 });
  for (const s of [-1, 1]) b.at([s * 3.42, 8.35, z - 0.2], 0, () => { b.lathe([[0.2, 0], [0.26, 0.06], [0.12, 0.14], [0.3, 0.36], [0.32, 0.55], [0.2, 0.75], [0.05, 0.86], [0.06, 0.94], [0, 1]], 16, { color: IVORY, kind: 'stone', wear: 0.15 }); });
  // The sign: enamel on iron, one letter eaten by the sand.
  b.at([0, 7.72, z + 0.16], 0, () => {
    b.slab([[-2.62, 0], [2.62, 0], [2.72, 0.12], [2.72, 0.94], [2.62, 1.06], [-2.62, 1.06], [-2.72, 0.94], [-2.72, 0.12]], 0.1, { color: ENAMEL, kind: 'metal', wear: 0.25, bevel: 0.03 });
    b.at([0, 0, 0.1], 0, () => b.slab([[-2.55, 0.1], [2.55, 0.1], [2.55, 0.96], [-2.55, 0.96]], 0.012, { color: 0xf0b81e, kind: 'metal', wear: 0.2, ghost: true, bevel: 0 }, [[[-2.49, 0.15], [-2.49, 0.91], [2.49, 0.91], [2.49, 0.15]]]));
    [...'POSTES'].forEach((c, k) => b.at([(k - 2.5) * 0.78, 0.25 - (k === 4 ? 0.05 : 0), 0.105], 0, () => write(b, c, 0.58, 0xf6ead0, 0.17), 0, k === 4 ? 0.12 : 0));
  });
  // Two swan necks that light it.
  for (const x of [-1.5, 1.5]) { b.tube(bent([[x, 9.0, z + 0.1], [x, 9.25, z + 0.55], [x, 9.0, z + 0.85]], 0.15), 0.03, 7, IRON); b.at([x, 9.0, z + 0.85], 0, () => b.lathe([[0.04, 0.03], [0.09, 0], [0.24, -0.16], [0.25, -0.18], [0.22, -0.17], [0.06, -0.03]], 14, { color: TEAL, kind: 'metal', wear: 0.2 })); b.at([x, 8.84, z + 0.85], 0, () => b.lathe([[0, -0.08], [0.07, -0.04], [0.06, 0.05], [0, 0.07]], 10, { color: 0xffe0a0, kind: 'lamp', glow: 1 })); b.lamp([x, 8.6, z + 0.9], 4.5, 1.1); }
  // Over it, the horn and the envelope that every post office had.
  b.at([0, 9.75, z + 0.1], 0, () => {
    b.at([0, 0, 0], 0, () => b.lathe([[0.74, 0], [0.72, 0.07], [0.64, 0.1], [0.62, 0.05], [0, 0.05]], 28, { color: IVORY, kind: 'stone', wear: 0.12 }), Math.PI / 2);
    b.tube(Array.from({ length: 27 }, (_, k) => { const a = -2.3 + (k / 26) * 7.4, r = 0.3; return [Math.sin(a) * r, Math.cos(a) * r * 0.92, 0.12 + 0.03 * (k / 26)] as P3; }), (t) => 0.028 + 0.055 * t ** 4, 9, { ...BRASS, ghost: true });
  });
}

/** The tiles, laid with the holes that are in them. */
export function roof(b: Builder): void {
  const angle = Math.atan(RIDGE.slope), sin = Math.sin(angle), cos = Math.cos(angle), half = OUT.x + 0.32;
  const slope = (run: number, side: 1 | -1, holes: [x0: number, z0: number, x1: number, z1: number][]) => b.at([0, RIDGE.y, RIDGE.z], side > 0 ? 0 : Math.PI, () => {
    // In this frame z goes down the roof. The holes are given in the frame of the site.
    const own = holes.map(([x0, z0, x1, z1]) => (side > 0 ? [x0, z0 - RIDGE.z, x1, z1 - RIDGE.z] : [-x1, RIDGE.z - z1, -x0, RIDGE.z - z0])), long = run / cos, inside = (x: number, z: number, g: number) => own.some(([x0, z0, x1, z1]) => x > x0 - g && x < x1 + g && z > z0 - g && z < z1 + g);
    b.at([0, -0.05, 0], 0, () => {
      // The hole of the lantern is a notch in its upper edge, the others are holes.
      const [n0, , n1, deep] = own[0], notch = deep / cos;
      b.slab([[-half, -0.02], [n0, -0.02], [n0, notch], [n1, notch], [n1, -0.02], [half, -0.02], [half, long], [-half, long]], 0.13, { color: 0x9a6f48, kind: 'wood', wear: 0.2, bevel: 0.01 }, own.slice(1).map(([x0, z0, x1, z1]) => [[x0, z0 / cos], [x1, z0 / cos], [x1, z1 / cos], [x0, z1 / cos]] as P2[]));
    }, Math.PI / 2 + angle);
    const tile = b.far ? 0.62 : 0.335, step = b.far ? 0.95 : 0.47, cols = Math.round((half * 2) / tile), rows = Math.floor(long / step), r = tile * 0.56;
    for (let row = 0; row < rows; row++) for (let k = 0; k < cols; k++) {
      const x = ((k + 0.5) / cols - 0.5) * half * 2, s = (row + 0.5) * step, z = s * cos, gone = b.random() < 0.02;
      if (inside(x, z, 0.12) || (gone && !b.far)) continue;
      // Where nobody will see it any more, under the sand.
      if (side < 0 && z > 9.6) continue;
      const wave = 0.02 * Math.sin(x * 2.1 + row * 0.4) + 0.016 * Math.sin(s * 3 + x);
      b.at([x + b.between(-0.012, 0.012), -s * sin + 0.03 + wave, z], b.between(-0.05, 0.05), () => b.sheet((p, q) => { const a = (0.02 + p * 0.96) * Math.PI, w = r * (0.84 + 0.18 * q); return [Math.cos(a) * w, Math.sin(a) * w * 0.74 - 0.045, (q - 0.5) * (step + 0.12)]; }, b.far ? 2 : 4, 1, 0.026, { color: tinted(b, b.pick([0xb8623c, 0xc4703f, 0xa5532f, 0xbf6a45, 0xcf8a52]), 0.12), kind: 'terracotta', wear: 0.15, ghost: true }), angle);
    }
  });
  const lantern: [number, number, number, number] = [-1.62, LANTERN.z - 1.62, 1.62, LANTERN.z + 1.62];
  slope(OUT.z1 + 0.4 - RIDGE.z, 1, [lantern]);
  slope(RIDGE.z - OUT.z0 + 0.1, -1, [lantern, [SKYLIGHT.x - SKYLIGHT.w / 2, SKYLIGHT.z - SKYLIGHT.d / 2, SKYLIGHT.x + SKYLIGHT.w / 2, SKYLIGHT.z + SKYLIGHT.d / 2], [WELL.x - WELL.half, WELL.z - WELL.half, WELL.x + WELL.half, WELL.z + WELL.half]]);
  // The ridge, on each side of the lantern, and the ends of the roof.
  for (const s of [-1, 1]) {
    for (let k = 0; k < 13; k++) { const x = s * (2.15 + k * 0.415); b.at([x, RIDGE.y + 0.05, RIDGE.z], b.between(-0.05, 0.05), () => b.sheet((p, q) => { const a = (0.02 + p * 0.96) * Math.PI, w = 0.17 * (0.9 + 0.12 * q); return [(q - 0.5) * 0.5, Math.sin(a) * w * 0.9, -Math.cos(a) * w * 1.25]; }, 1, 6, 0.03, { color: tinted(b, 0xb4553c, 0.12), kind: 'terracotta', ghost: true })); }
    for (const [z0, z1] of [[RIDGE.z, OUT.z1 + 0.4], [RIDGE.z, OUT.z0]]) timber(b, [s * half, roofAt(z0) - 0.12, z0], [s * half, roofAt(z1) - 0.12, z1], 0.1, 0.24, { ...WOOD, color: TEAL });
    b.at([s * (OUT.x + 0.03), EYE.y, EYE.z], (s * Math.PI) / 2, () => { b.at([0, -EYE.r, -0.35], 0, () => sash(b, EYE.r * 2, EYE.r * 2, { lit: 0.25, frame: TEAL, round: 1 })); b.tube(Array.from({ length: 25 }, (_, k) => [Math.cos((k / 24) * TAU) * (EYE.r + 0.12), Math.sin((k / 24) * TAU) * (EYE.r + 0.12), 0.02] as P3), 0.11, 7, TRIM, false); b.stopPlate(1.2, 1.2); });
  }
  // The gable of the front has its own little roof behind it.
  for (const s of [-1, 1]) b.sheet((q, t) => { const x = s * 3.35 * (s > 0 ? q : 1 - q), y = 10.55 - 0.62 * Math.abs(x), z1 = OUT.z1 - 0.05, z0 = Math.min(z1, Math.max(RIDGE.z + (RIDGE.y - y) / RIDGE.slope - 0.35, Math.abs(x) < 2 ? LANTERN.z + Math.sqrt(4 - x * x) - 0.05 : 0)); return [x, y, z0 + (z1 - z0) * t]; }, 8, 4, 0.09, { color: 0xb8623c, kind: 'terracotta', wear: 0.25 });
  // The frame of the skylight: its sash hangs in, broken.
  const { x, z, w, d } = SKYLIGHT, y = roofAt(z) + 0.02;
  b.at([x, y, z], Math.PI, () => { for (const s of [-1, 1]) { b.at([(s * (w + 0.1)) / 2, -0.12, 0], 0, () => b.box(0.12, 0.34, d + 0.2, { ...WOOD, color: TEAL })); b.at([0, -0.12, (s * (d + 0.1)) / 2], 0, () => b.box(w + 0.2, 0.34, 0.12, { ...WOOD, color: TEAL })); } }, angle);
  b.at([WELL.x, roofAt(WELL.z) + 0.06, WELL.z], Math.PI, () => { b.at([0, -0.03, 0], 0, () => b.box(1.56, 0.05, 1.7, { color: 0xb9c4a8, kind: 'glass', glow: 0.2 })); for (const k of [-0.75, 0, 0.75]) b.at([k, 0, 0], 0, () => b.box(0.08, 0.1, 1.76, { ...WOOD, color: TEAL })); for (const k of [-0.84, 0.84]) b.at([0, 0, k], 0, () => b.box(1.6, 0.1, 0.08, { ...WOOD, color: TEAL })); }, angle);
}

/** Eight sides of glass over the hall. The pane of the front has gone. */
export function lantern(b: Builder): void {
  const { x, z, r, sill, top } = LANTERN, n = 8, ring = (g: number) => Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * TAU; return [Math.sin(a) * (r + g), Math.cos(a) * (r + g)] as P2; }), side = 2 * (r + 0.05) * Math.sin(Math.PI / n), far = (r + 0.05) * Math.cos(Math.PI / n);
  b.at([x, 0, z], 0, () => {
    // Its drum goes down through the tiles.
    b.at([0, 8.75, 0], 0, () => b.slab(ring(0.16), sill - 8.75, { ...WALL, bevel: 0.05 }, [ring(-0.2)]), -Math.PI / 2);
    b.at([0, sill - 0.08, 0], 0, () => b.slab(ring(0.3), 0.14, TRIM, [ring(-0.22)]), -Math.PI / 2);
    b.at([0, top - 0.02, 0], 0, () => b.slab(ring(0.24), 0.2, { ...WOOD, color: TEAL }, [ring(-0.16)]), -Math.PI / 2);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU, e = a + Math.PI / n;
      b.at([Math.sin(e) * (r + 0.06), sill, Math.cos(e) * (r + 0.06)], e, () => b.box(0.17, top - sill, 0.17, { color: TEAL, kind: 'wood', wear: 0.25, bevel: 0.03 }));
      b.at([Math.sin(a) * far, sill, Math.cos(a) * far], a, () => {
        const h = top - sill, w = side - 0.12, bar: Look = { color: TEAL, kind: 'wood', wear: 0.25, ghost: true, bevel: 0.01 };
        if (k === 0) { // broken: what is left of it in its corners
          for (const [px, py, s] of [[-w / 2, 0, 1], [w / 2, 0, -1], [-w / 2, h, 1]] as const) b.slab([[px, py], [px + s * 0.34, py], [px, py + (py ? -0.5 : 0.42)]], 0.012, { color: 0xb9c4a8, kind: 'glass', glow: 0.25, bevel: 0, ghost: true });
          return;
        }
        b.slab([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], 0.014, { color: 0xc4cba6, kind: 'glass', glow: 0.3, bevel: 0 });
        b.slab([[-w / 2, h * 0.66], [w / 2, h * 0.66], [w / 2, h * 0.7], [-w / 2, h * 0.7]], 0.05, bar); b.slab([[-0.02, 0], [0.02, 0], [0.02, h], [-0.02, h]], 0.05, bar);
      });
    }
    b.lamp([0, 11.4, 0], 9, 1.3);
  });
}

/** The tower, which gave way on one side. In a frame of its own, which leans. */
export const leaning = (b: Builder, draw: () => void) => b.at([TOWER.x, DUNE_FOOT, TOWER.z], 0, draw, TOWER.lean * 0.5, TOWER.lean);
const DUNE_FOOT = 6;
export function tower(b: Builder): void {
  const { w, top, dial, r } = TOWER, h = top - DUNE_FOOT, d = dial - DUNE_FOOT, half = w / 2;
  leaning(b, () => {
    const faces = [0, 1, 2, 3].map((k) => (k * Math.PI) / 2), body = fuse(0.06, box(w, h + 2.5, w, 0.12).at(0, -2.5, 0), box(w + 0.42, 0.34, w + 0.42, 0.08).at(0, d - 1.95, 0), box(w + 0.7, 0.42, w + 0.7, 0.1).at(0, h - 0.42, 0), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => box(0.62, h + 1, 0.62, 0.08).at(x * (half - 0.12), -1.2, z * (half - 0.12)))));
    const holes = faces.flatMap((a) => [cylinder(r, 0.5).at(Math.sin(a) * (half + 0.22), d, Math.cos(a) * (half + 0.22), a, Math.PI / 2).at(0, 0, 0), prism(archway(0.95, 2.1, 0, 1.6), half - 0.55, half + 1).at(0, 0, 0, a)]);
    b.clay(carve(0.05, body.uneven(0.03, 1.2, 4, 2), ...holes), WALL, { cell: 0.12, error: 0.011, bump: 0.05, zones: [{ in: fuse(0, patch([1.1, 4.8, half], 1.2, 0.9, 2), patch([-half, 6.4, 0.6], 1.3, 0.8, 6), patch([half, 2.4, -0.6], 1.2, 0.8, 7)), look: { color: 0xb77a50, kind: 'brick' } }, { in: rule((_, y) => Math.min(Math.abs(y - d + 1.78) - 0.22, Math.abs(y - h + 0.2) - 0.24), [-4, 0, -4, 4, h + 1, 4]), look: TRIM }] });
    for (const a of faces) b.at([0, 0, 0], a, () => {
      b.at([0, 1.6, half - 0.42], 0, () => { b.stamp('post louvre', (s) => louvre(s, 0.95, 1.9, TEAL)); });
      b.tube(Array.from({ length: 11 }, (_, k) => { const q = (k / 10) * Math.PI; return [Math.cos(q) * 0.6, 3.22 + Math.sin(q) * 0.6, half + 0.03] as P3; }), 0.1, 7, TRIM);
      b.at([0, d, half - 0.02], 0, () => dialFace(b, r)); b.lamp([0, d - 0.3, half + 1.5], 3.6, 0.7);
    });
    // Under the eaves, boards and their brackets.
    b.at([0, h - 0.02, 0], 0, () => b.box(w + 1.42, 0.1, w + 1.42, { color: 0x8a5a34, kind: 'wood', wear: 0.2, bevel: 0.02 }));
    for (const a of faces) for (const x of [-1.35, -0.45, 0.45, 1.35]) b.at([0, 0, 0], a, () => timber(b, [x, h - 0.46, half + 0.3], [x, h - 0.06, half + 0.55], 0.1, 0.12, { ...WOOD, color: TEAL }));
    // The hat: four sides that curl, tiles by rows, and what flies on top.
    const rows = b.far ? 5 : 11, tall = 3.5, out = (t: number) => (half + 0.62) * (1 - t) ** 1.25 + 0.1 * (1 - t) + 0.05;
    b.at([0, h - 0.05, 0], Math.PI / 4, () => { b.lathe([[out(0) * 1.414 - 0.1, -0.02], [out(0) * 1.414 + 0.04, 0], [out(0) * 1.414 + 0.04, 0.1], [out(0) * 1.414 - 0.05, 0.16]], 4, { ...WOOD, color: TEAL }); for (let k = 0; k < rows; k++) { const t0 = k / rows, t1 = (k + 1) / rows; b.lathe([[out(t0) * 1.414, t0 * tall], [out(t0) * 1.414 + 0.05, t0 * tall + 0.05], [out(t1) * 1.414 + 0.05, t1 * tall + 0.03], [out(t1) * 1.414, t1 * tall + 0.03]], 4, { color: tinted(b, k % 3 === 1 ? 0xa5532f : 0xb8623c, 0.08), kind: 'terracotta', wear: 0.2 }); } });
    b.at([0, h + tall - 0.1, 0], 0, () => { b.lathe([[0.16, 0], [0.24, 0.1], [0.1, 0.24], [0.16, 0.36], [0.05, 0.5], [0.04, 1.5], [0, 1.52]], 12, { ...BRASS, ghost: true });
      b.at([0, 1.25, 0], 0.5, () => { // an envelope with wings
        b.slab([[-0.62, -0.4], [0.62, -0.4], [0.62, 0.4], [-0.62, 0.4]], 0.05, { color: 0xb8392a, kind: 'metal', wear: 0.3, bevel: 0.01 }); b.slab([[-0.6, 0.38], [0, -0.05], [0.6, 0.38]], 0.075, { color: IVORY, kind: 'metal', wear: 0.3, bevel: 0.01 });
        for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.at([s * 0.5, 0.1 + k * 0.08, 0.02], 0, () => b.slab([[0, -0.07], [s * (1.15 - k * 0.18), 0.12 + k * 0.05], [s * (1.25 - k * 0.2), 0.26 + k * 0.05], [0, 0.1]], 0.035, { ...BRASS, bevel: 0.006 }), 0, s * k * 0.16);
      }); });
  });
}
/** Without its hands: they are a piece of their own, which stands still for now. */
function dialFace(b: Builder, r: number): void {
  b.at([0, 0, 0], 0, () => { b.lathe([[r + 0.24, 0], [r + 0.26, 0.12], [r + 0.12, 0.24], [r, 0.2], [r - 0.04, 0.05]], 36, { ...BRASS, color: 0xb98a3a }); b.lathe([[r, 0.05], [0, 0.07]], 36, { color: 0xf4ead0, kind: 'plain', wear: 0.15, glow: 0.35 }); }, Math.PI / 2);
  for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU, long = k % 3 ? 0.11 : 0.19; b.at([Math.sin(a) * (r - 0.24), Math.cos(a) * (r - 0.24), 0.07], 0, () => b.slab([[-0.045, -long], [0.045, -long], [0.045, long], [-0.045, long]], 0.012, { color: 0x3a2418, kind: 'plain', ghost: true, bevel: 0 }), 0, -a); }
}

/** The sand against the walls and over the back of the roof: where the ground of the canton cannot follow. */
export function collar(b: Builder): void {
  const over = (x: number, z: number): number => { const out = Math.max(0, Math.hypot(Math.max(0, Math.abs(x) - 6.6), Math.max(0, z - 5.6, -10.2 - z)) - 1.0 - 0.28 * noise(x * 0.7, 5, z * 0.7)); return dune(x, z) + 0.045 - 0.6 * out * out; };
  // Inside the walls there is none; at the back it climbs on the tiles, as far as it can.
  const hole = rule((x, _, z) => Math.max(Math.abs(x) - 6.75, z - 5.75, -10.35 - z), [-6.8, -9, -10.4, 6.8, 20, 5.8]);
  const band = rule((x, y, z) => Math.max(y - over(x, z), over(x, z) - 0.55 - y) * 0.8, [-9.4, 2, -13, 9.4, 9.6, 8.4], 1.3);
  b.clay(carve(0.02, band, hole), { color: DRIFT, kind: 'sand', wear: 0 }, { cell: 0.2, error: 0.016, bump: 0.05 });
  // What lies on the tiles.
  // Behind the walls it slides under the rest: no seam.
  const lying = (x: number, z: number) => Math.max(over(x, z) + 0.03 - 0.16 * Math.max(0, -10.7 - z), roofAt(z) + 0.02 + 0.55 * Math.max(0, 1 - Math.hypot((x - 5.6) / 2.2, (z + 0.4) / 5)) - 0.18 + 0.12 * noise(x * 0.8, 3, z * 0.8) + 0.3 * Math.max(0, 1 - Math.hypot((x + 5.6) / 1.8, (z - 2.4) / 3)));
  const opening = (dx: number, dz: number, w: number, d: number) => Math.min(w - Math.abs(dx), d - Math.abs(dz));
  const skin = rule((x, y, z) => Math.max(y - lying(x, z), roofAt(z) - 0.1 - y, Math.abs(x) - OUT.x - 0.3, z - OUT.z1 - 0.35, -11.5 - z, LANTERN.r + 0.2 - Math.hypot(x, z - LANTERN.z), opening(x - SKYLIGHT.x, z - SKYLIGHT.z, SKYLIGHT.w / 2 + 0.1, SKYLIGHT.d / 2 + 0.1), opening(x - WELL.x, z - WELL.z, 0.85, 0.9)) * 0.75, [-7.4, 3.8, -11.6, 7.4, 11.4, 6.5], 1.4);
  b.clay(skin, { color: DRIFT, kind: 'sand', wear: 0 }, { cell: 0.2, error: 0.018, bump: 0.05 });
}
export { round, rect, stone, climber, plaque };
