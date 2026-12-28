import { archway, patch, rect, rubble, stone, tinted, voussoirs } from '../../architecture/clay/masonry';
import { box, carve, ellipsoid, fuse, meet, noise, prism, rule, type Shape } from '../../architecture/clay/sdf';
import type { Builder, Look, P2, P3 } from '../../architecture/mesh';
import { strand } from '../../home/iron';
import { awning as striped, climber, door as leaf, HUE, lantern, pot, sash, shutters, timber } from '../../quarter/fittings';
import { washing } from '../../quarter/parts-e';
import { crown, GREENS } from '../../quarter/trees';
import { around, CEILING, CELLAR, DOOR, GALLERY, HATCH, inner, lean, outer, SKYLIGHT, TALL, VIEW } from './plan';

export const TAU = Math.PI * 2;
const LIME: Look = { color: 0xf0dbb0, kind: 'plaster', wear: 0.12 }, TILE: Look = { color: 0xb8623c, kind: 'terracotta', wear: 0.2 }, FOOT: Look = { color: 0xc98f63, kind: 'stone', wear: 0.12 };
/** A small window high up, and the round one of the cellar. */
export const PANES = [{ a: 2.7, y: 4.4, w: 0.8, h: 1.0 }, { a: -2.35, y: 8.6, w: 0.95, h: 1.15 }, { a: 1.95, y: 12.2, w: 0.85, h: 1.0 }, { a: -1.35, y: 12.0, w: 0.85, h: 1.05 }, { a: 2.9, y: 9.2, w: 0.7, h: 0.8 }] as const;

export const FRONT = { a: -0.6, y: 7.9, w: 1.15, h: 1.45 } as const;
/** Whatever was meant the other way up, `h` high. */
export const upside = (b: Builder, h: number, draw: () => void) => b.at([0, h, 0], 0, draw, 0, Math.PI);
/** Set on the outer face of the tower. */
export const onWall = (b: Builder, a: number, y: number, draw: () => void, out = 0) => b.at(around(a, outer(y) + out, y), a, draw);

/** An opening whose arch is at the bottom, as everything here. */
const hole = ({ a, y, w, h }: { a: number; y: number; w: number; h: number }, rise = 0.3): Shape => { const [x, , z] = around(a, outer(y + h / 2) - 0.25, y + h / 2); return prism(archway(w, h, 0, 0, rise), -1.1, 1.1).at(0, 0, 0, 0, 0, Math.PI).at(x, y + h, z, a); };
export const shell = (grow = 0): Shape => rule((x, y, z) => { const r = Math.hypot(x - lean(y), z); return Math.max(r - outer(y) - grow, inner(y) - grow - r) * 0.98; }, [-7.4, -0.5, -7.2, 7.4, TALL, 7.2], 1.05);

/** The wall, once the foot of nothing and now the head of everything. */
export function tower(b: Builder): void {
  const body = meet(0, shell(), box(16, TALL - 0.4, 16).at(0, -0.4, 0)), cuts = [hole(SKYLIGHT, 0.35), hole(HATCH), hole(VIEW), hole(DOOR, 0.35), hole(FRONT, 0.24), ...PANES.map((one) => hole(one, one.w / 2)), prism(rect(1.15, 1.15, 0, 5.4, 0.5), 3, 8)];
  const wall = carve(0.06, body, ...cuts).uneven(0.055, 1.5, 7, 2), out = (a: number, y: number): P3 => around(a, outer(y), y);
  const scars = fuse(0, ...([[0.95, 9.9, 1.5, 1.3], [-0.55, 3.6, 1.7, 0.7], [0.3, 13.1, 0.9, 1.2], [1.35, 5.2, 1.2, 1.1], [-1.45, 6.4, 1.5, 0.9], [-2.4, 11.5, 1.8, 0.8], [2.6, 7.4, 1.9, 0.9], [3.1, 3.2, 1.3, 0.8], [0.62, 6.8, 0.9, 0.6]] as const).map(([a, y, size, tall], k) => patch(out(a, y), size, tall, k * 3 + 1)));
  // What the mason painted before he read the plan: a band at what he took for the foot.
  const band = rule((_, y, z) => Math.abs(y - 13.72) - 0.3 - 0.03 * noise(z * 3, y, 4), [-7, 13.2, -7, 7, 14.3, 7], 1.1), low = rule((x, y, z) => y - 3.0 - 0.12 * noise(x * 1.3, 2, z * 1.3) - 0.05 * noise(x * 6, 7, z * 6), [-7, -1, -7, 7, 3.4, 7], 1.2);
  const inside = shell(-0.27);
  b.clay(wall, LIME, { cell: 0.13, error: 0.011, bump: 0.05, floor: -0.35, zones: [{ in: carve(0, scars, inside), look: { color: 0xb77a50, kind: 'brick' } }, { in: band, look: { color: HUE.red, kind: 'plaster', wear: 0.3 } }, { in: low, look: { color: 0xd8a468, kind: 'plaster', wear: 0.3 } }, { in: carve(0, inside, scars), look: { color: 0xf4e8cc, kind: 'plaster', wear: 0.04 } }] });
  cap(b); foundation(b); frames(b);
}

/** The roof he put under everything: shingles that catch the rain instead of shedding it, a crushed skirt in the sand. */
function cap(b: Builder): void {
  const gap = 0.24, from = SKYLIGHT.a + gap, arc = TAU - gap * 2, r = (y: number) => outer(y) + 0.05 + 0.62 * Math.sin(Math.min(1, Math.max(0, y + 0.5) / 2.9) * 1.45) - 0.28, ROWS = 7;
  b.at([lean(1), 0, 0], from, () => {
    b.lathe(Array.from({ length: 9 }, (_, k) => { const y = -0.6 + (k / 8) * 2.75; return [r(y), y] as P2; }), 40, { ...TILE, color: 0x8a4a30 }, arc);
    b.lathe([[r(2.1) - 0.4, 2.02], [r(2.1) + 0.2, 2.08], [r(2.1) + 0.24, 2.3], [r(2.1) - 0.45, 2.36]], 48, { color: 0x7a4c2e, kind: 'wood', wear: 0.3 }, arc);
  });
  // From away, their steps are enough.
  if (b.far) { b.at([lean(1), 0, 0], from, () => { for (let row = 0; row < ROWS; row++) { const y = -0.1 + row * 0.3, parts = 9; for (let k = 0; k < parts; k++) b.at([0, 0, 0], (k / parts) * arc, () => b.lathe([[r(y) + 0.02, y - 0.12], [r(y) + 0.1, y - 0.1], [r(y + 0.3) + 0.13, y + 0.22], [r(y + 0.3), y + 0.24]], 5, { ...TILE, color: tinted(b, b.pick([0xb8623c, 0xc4703f, 0xa5532f]), 0.08) }, arc / parts)); } }); }
  for (let row = 0; row < ROWS && !b.far; row++) {
    const y = -0.1 + row * 0.3, own = r(y), count = Math.round((own * arc) / 0.46);
    for (let k = 0; k < count; k++) {
      if (b.random() < 0.045) continue;
      const a = from + ((k + 0.5 + (row % 2) * 0.5) / count) * arc, [x, , z] = [lean(1) + Math.sin(a) * (own + 0.05), 0, Math.cos(a) * (own + 0.05)];
      if (a > from + arc - 0.03) continue;
      // The round end upward: a cup for the dust.
      b.at([x, y - 0.12, z], a, () => b.slab([[-0.215, 0], [0.215, 0], [0.22, 0.34], [0.15, 0.46], [0, 0.51], [-0.15, 0.46], [-0.22, 0.34]], 0.045, { ...TILE, color: tinted(b, b.pick([0xb8623c, 0xc4703f, 0xa5532f, 0xbf6a45]), 0.08), bevel: 0.014, ghost: true, front: true, fine: true, loose: 0.018 }), 0.16 + 0.02 * row);
    }
  }
  // The ends of its rafters, which point at the sky.
  for (let k = 0; k < 26; k++) { const a = from + ((k + 0.5) / 26) * arc, R = r(2.1); b.at([lean(1) + Math.sin(a) * (R + 0.05), 2.32, Math.cos(a) * (R + 0.05)], a, () => b.box(0.15, 0.3 + b.between(0, 0.12), 0.17, { color: tinted(b, 0x6b432b), kind: 'wood', wear: 0.3, bevel: 0.02, ghost: true })); }
}

/** On top, what holds a house: big stones, earth, the steps, and what had been planted at the door. */
function foundation(b: Builder): void {
  const base = 14.2, R = outer(base) + 0.02, x0 = lean(15);
  for (let row = 0; row < 3; row++) { const count = 24 - row, h = 0.5; for (let k = 0; k < count; k++) {
    const a = ((k + (row % 2) * 0.5) / count) * TAU, own = R - 0.05 + row * 0.09, wide = (own * TAU) / count - 0.03;
    b.at([x0 + Math.sin(a) * own, base + row * h, Math.cos(a) * own], a, () => b.stamp(`mill stone ${row} ${(k * 7) % 4}`, (s) => stone(s, wide, h - 0.02, 0.62, { ...FOOT, color: tinted(s, [0xc98f63, 0xd6a878, 0xb97a52, 0xcfa06c][(k * 7) % 4], 0.06) }, { bites: 6, deep: 0.07, cell: 0.08 }, { error: 0.012 })));
  } }
  // The earth it was going to stand on, still clinging to it.
  b.clay(ellipsoid(R + 0.05, 1.0, R + 0.05).at(x0, base + 1.35, 0).uneven(0.16, 0.9, 5, 3), { color: 0x9a6a45, kind: 'sand', wear: 0 }, { cell: 0.14, error: 0.02, floor: base + 1.0, bump: 0.12, zones: [{ in: rule((x, y, z) => base + 1.95 + 0.2 * noise(x, 3, z) - y, [-8, 14, -8, 8, 19, 8], 1.2), look: { color: 0xc99a63, kind: 'sand', wear: 0 } }] });
  garden(b, base + 2.2);
  for (const [a, r, s] of [[0.9, 3.8, 0.5], [2.4, 4.4, 0.7], [4.2, 4.0, 0.45], [5.3, 4.6, 0.6]]) b.at([x0 + Math.sin(a) * r, base + 1.75, Math.cos(a) * r], a, () => rubble(b, s, 4, 0.5, { color: 0xb97a52, kind: 'rock' }));
}

/** What had been planted on the ground, and has stayed there: it only went up fifteen metres. */
function garden(b: Builder, y: number): void {
  const x0 = lean(16), bark: Look = { color: 0x7d5a40, kind: 'wood', wear: 0.05 };
  // The path from the gate to the steps, and the gate.
  for (let k = 0; k < 7; k++) b.at([x0 + 0.25 * Math.sin(k * 1.4), y - 0.02 + 0.03 * (k % 2), 4.9 - k * 0.72], b.random() * 6, () => b.clay(ellipsoid(0.36, 0.12, 0.3).uneven(0.05, 0.3, k), { color: tinted(b, 0xd9bf92), kind: 'stone', wear: 0.1, ghost: true }, { cell: 0.07, error: 0.01 }));
  for (let k = 0; k < 30; k++) { const a = 0.32 + (k / 29) * (TAU - 0.64), r = outer(14.2) - 0.2; if (b.random() < 0.13) continue; b.at([x0 + Math.sin(a) * r, y - 0.35, Math.cos(a) * r], a + b.between(-0.1, 0.1), () => b.stamp(`mill pale ${k % 4}`, (s) => s.slab([[-0.09, 0], [0.09, 0], [0.095, 0.9 + (k % 4) * 0.05], [0, 1.06 + (k % 4) * 0.05], [-0.095, 0.9 + (k % 4) * 0.05]], 0.04, { color: [0xefe2c4, 0xe4d2ac, 0xd9c49a, 0xefe2c4][k % 4], kind: 'wood', wear: 0.4, bevel: 0.01, ghost: true })), b.between(-0.12, 0.12), b.between(-0.1, 0.1)); }
  const rail = (h: number) => b.tube(Array.from({ length: 31 }, (_, k) => { const a = 0.34 + (k / 30) * (TAU - 0.68), r = outer(14.2) - 0.25; return [x0 + Math.sin(a) * r, y + h + 0.03 * Math.sin(k * 2.1), Math.cos(a) * r] as P3; }), 0.03, 5, { color: 0xd9c49a, kind: 'wood', wear: 0.4, ghost: true });
  rail(0.02); rail(0.4);
  // The tree of the yard: dry for as long as nobody waters it.
  const foot: P3 = [x0 - 1.7, y - 0.4, -1.1], limbs: [P3[], number, number][] = [
    [[foot, [x0 - 1.55, y + 0.7, -1.0], [x0 - 1.8, y + 1.7, -1.15], [x0 - 1.35, y + 2.6, -1.0]], 0.34, 0.2],
    [[[x0 - 1.8, y + 1.6, -1.15], [x0 - 2.6, y + 2.3, -1.0], [x0 - 3.1, y + 3.1, -1.2], [x0 - 3.0, y + 3.7, -1.1]], 0.19, 0.06], [[[x0 - 1.4, y + 2.5, -1.0], [x0 - 0.6, y + 3.1, -0.7], [x0 + 0.3, y + 3.5, -0.8]], 0.18, 0.05], [[[x0 - 1.4, y + 2.4, -1.0], [x0 - 1.6, y + 3.3, -1.2], [x0 - 1.2, y + 4.3, -1.3]], 0.17, 0.05],
    [[[x0 - 2.5, y + 2.2, -1.0], [x0 - 2.7, y + 2.6, -0.2], [x0 - 3.1, y + 3.0, 0.3]], 0.11, 0.04], [[[x0 - 0.7, y + 3.05, -0.7], [x0 - 0.4, y + 3.8, -1.2], [x0 - 0.5, y + 4.4, -1.4]], 0.1, 0.03]];
  b.clay(fuse(0.06, ...limbs.map(([line, from, to]) => strand(line, (t) => from + (to - from) * t, 26))).uneven(0.035, 0.3, 3, 2), bark, { cell: 0.075, error: 0.01, care: 0.4 });
  crown(b, [{ at: [x0 - 1.4, y + 3.9, -1.1], r: 1.35, tall: 0.8 }, { at: [x0 - 2.8, y + 3.4, -0.8], r: 1.05, tall: 0.8 }, { at: [x0 - 0.1, y + 3.5, -0.9], r: 1.05, tall: 0.75 }], { ...GREENS.broad, core: 0, cover: 0.75 });
  // The letter box, whose postman gave up; a chair in the shade, the right way up for once.
  b.at([x0 + 0.95, y - 0.2, 4.3], 0.3, () => { timber(b, [0, 0, 0], [0.02, 1.0, 0], 0.09, 0.09); b.at([0, 0.98, 0], 0, () => { b.box(0.36, 0.26, 0.5, { color: HUE.red, kind: 'metal', wear: 0.3, bevel: 0.05 }); b.at([0.2, 0.16, 0.05], 0, () => b.box(0.03, 0.26, 0.05, { color: HUE.hand, kind: 'metal', wear: 0.2, bevel: 0.01, ghost: true })); }); });
  washing(b, [x0 - 1.5, y + 1.55, -0.9], [x0 + 3.0, y + 1.5, -1.6], ['shirt', 'sock', 'cloth', 'sock', 'shirt'], 0.2);
  timber(b, [x0 + 3.0, y - 0.3, -1.6], [x0 + 3.05, y + 1.65, -1.6], 0.09, 0.09);
}

/** Arches on their heads, frames, lamps that stand on their chains. */
function frames(b: Builder): void {
  const arch = ({ a, y, w, h }: { a: number; y: number; w: number; h: number }, rise: number, out = 0.06, color: number = HUE.foot) => onWall(b, a, y, () => upside(b, h, () => voussoirs(b, w, h - rise, { rise, tall: 0.3, deep: 0.35, out, look: { color, kind: 'terracotta' }, jambs: h - rise - 0.02 })), 0.02 + 0.0 * h);
  arch(DOOR, 0.35, 0.1, 0xc98f63); arch(HATCH, 0.3); arch(VIEW, 0.3);
  // The skylight: a small roof of its own, on its back, into which one walks.
  onWall(b, SKYLIGHT.a, 0, () => {
    b.at([0, SKYLIGHT.y, 0.35], 0, () => upside(b, SKYLIGHT.h, () => voussoirs(b, SKYLIGHT.w, SKYLIGHT.h - 0.35, { rise: 0.35, tall: 0.24, deep: 0.75, out: 0.1, look: { color: 0x8a5a38, kind: 'wood', wear: 0.2 }, jambs: SKYLIGHT.h - 0.36 })));
    timber(b, [-1.35, SKYLIGHT.y + SKYLIGHT.h + 0.1, 0.5], [1.35, SKYLIGHT.y + SKYLIGHT.h + 0.14, 0.5], 0.24, 0.2);
    for (const s of [-1, 1]) b.at([s * 1.32, SKYLIGHT.y + SKYLIGHT.h - 0.05, 0.25], s * 0.45, () => b.box(0.1, 0.55, 0.5, { color: 0x7a4c2e, kind: 'wood', wear: 0.3, bevel: 0.02 }));
  });
  for (const { a, y, w, h } of PANES) onWall(b, a, y, () => {
    b.at([0, 0, -0.28], 0, () => upside(b, h, () => sash(b, w, h, { lit: 0.75, round: w / 2, frame: 0x3f7f78 })));
    upside(b, h, () => voussoirs(b, w, h - w / 2, { tall: 0.2, deep: 0.2, out: 0.05, look: { color: HUE.foot, kind: 'terracotta' } }));
    // The sill is over it: the pot has been planted there all the same.
    b.at([0, h + 0.13, 0.12], 0, () => { b.box(w + 0.4, 0.1, 0.42, { color: HUE.foot, kind: 'terracotta', bevel: 0.03, ghost: true }); b.at([0.12, 0.1, 0.02], 0, () => b.stamp('mill pot', (s) => pot(s, 0.14, 0.22, HUE.tile, 'agave'))); });
  });
  // The window of the front: its shutters, its box where the flowers hang up, its shade which has gathered sand.
  onWall(b, FRONT.a, FRONT.y, () => {
    b.at([0, 0, -0.26], 0, () => upside(b, FRONT.h, () => sash(b, FRONT.w, FRONT.h, { lit: 0.8, frame: 0x3f7f78 })));
    upside(b, FRONT.h, () => { voussoirs(b, FRONT.w, FRONT.h - 0.24, { rise: 0.24, tall: 0.24, deep: 0.3, out: 0.06, look: { color: HUE.foot, kind: 'terracotta' }, jambs: FRONT.h - 0.26 }); b.at([0, 0, 0.1], 0, () => shutters(b, FRONT.w + 0.46, FRONT.h - 0.2, HUE.door, [0.25, 0.5])); });
    b.at([0, -0.45, 0.05], 0, () => upside(b, 0, () => striped(b, 1.9, { out: 1.05, drop: 0.5, arms: 2, tired: 0.4 })));
    b.at([0, -0.18, 0.42], 0, () => b.clay(ellipsoid(0.72, 0.14, 0.4).uneven(0.04, 0.3, 3), { color: 0xd8ad72, kind: 'sand', ghost: true }, { cell: 0.07, error: 0.01 }));
  });
  // What climbs by the pipe, all the way to the gallery, if somebody waters it.
  const up = (a: number, y: number): P3 => around(a, outer(y) + 0.14, y);
  climber(b, [up(2.12, 0.6), up(2.16, 2.6), up(2.06, 4.6), up(2.14, 6.6), up(1.95, 8.4), up(1.7, 9.8), up(1.32, 10.6)], { r: 0.42, hang: 0.9, flower: 0.5 });
  climber(b, [up(2.14, 5.4), up(2.4, 6.6), up(2.62, 7.8), up(2.86, 8.3)], { r: 0.36, hang: 0.9, flower: 0.6 });
  // The door, by its top hinge, thrown open eleven years ago by something that did not knock.
  onWall(b, DOOR.a, DOOR.y, () => b.at([-DOOR.w / 2 - 0.12, 0, 0.1], -2.35, () => upside(b, DOOR.h - 0.1, () => b.at([DOOR.w * -0.5, 0, 0], 0, () => leaf(b, DOOR.w * 0.92, DOOR.h - 0.15, HUE.door, { arch: 0.35 })))));
  // Its steps go up to where the ground should have been.
  for (let k = 0; k < 4; k++) b.at([lean(14), 14.18 + k * 0.2, outer(14) + 1.15 - k * 0.3], 0, () => stone(b, 2.5 - k * 0.1, 0.2, 0.62, { ...FOOT, color: tinted(b, 0xd9bf92) }, { bites: 5, cell: 0.07 }));
  b.at([lean(14) - 0.95, 14.15, outer(14) + 0.72], 0, () => upside(b, 0, () => lantern(b, 0.05, 1.2, 1, 7)));
}

/** The gallery from which a miller reaches his sails: its rail hangs under it, its braces hold it by the hair. */
export function gallery(b: Builder): void {
  const { from, to, out, front } = GALLERY, y = CELLAR, R = outer(y), x0 = lean(y), PLANK: Look = { color: 0x9a7048, kind: 'wood', wear: 0.3, bevel: 0.012 };
  // The landing, square in front of the door.
  b.at([x0, y, (R + front) / 2 - 0.12], 0, () => { for (let k = 0; k < 17; k++) b.at([-2.38 + k * 0.298, -0.07, b.between(-0.02, 0.03)], 0, () => b.box(0.285, 0.07, front - R + 0.5, { ...PLANK, color: tinted(b, 0xa67a50, 0.12) })); });
  const step = 0.052, n = Math.floor((to - from) / step);
  for (let k = 0; k < n; k++) { const a = from + (k + 0.5) * step; if (Math.abs(Math.sin(a) * (R + 0.6)) < 2.25) continue; const long = out + (k < 3 ? b.between(-0.7, -0.1) : b.between(-0.05, 0.06)); b.at([x0 + Math.sin(a) * (R + long / 2 - 0.08), y - 0.07, Math.cos(a) * (R + long / 2 - 0.08)], a, () => b.box(0.335, 0.07, long + 0.2, { ...PLANK, color: tinted(b, 0x9a7048, 0.12) })); }
  // Edge beam, joists.
  const rim = (r: number, dy: number): P3[] => Array.from({ length: 23 }, (_, k) => { const a = from + 0.05 + (k / 22) * (to - from - 0.06), q = Math.cos(a) * r; return [x0 + Math.sin(a) * r, y + dy, Math.abs(Math.sin(a) * r) < 2.45 ? front - 0.12 : Math.min(q, front - 0.12)]; });
  b.tube(rim(R + out - 0.12, -0.16), 0.085, 8, { color: 0x6b432b, kind: 'wood', wear: 0.25 });
  for (let k = 0; k < 9; k++) { const a = from + 0.08 + (k / 8) * (to - from - 0.16), end = Math.min(out, (front - R * Math.cos(a)) / Math.cos(a)); timber(b, [x0 + Math.sin(a) * (R - 0.3), y - 0.16, Math.cos(a) * (R - 0.3)], [x0 + Math.sin(a) * (R + end), y - 0.16, Math.cos(a) * (R + end)], 0.16, 0.18); }
  // Balusters, hand-turned, hanging. The hand rail is at the level of the ankles of nobody.
  const line = rim(R + out - 0.14, 0);
  for (let k = 0; k < line.length; k++) { const [x, , z] = line[k]; if (k === 1) continue; b.at([x, y - 1.02, z], 0, () => b.stamp('mill baluster', (s) => s.lathe([[0.03, 0], [0.05, 0.1], [0.032, 0.22], [0.062, 0.42], [0.034, 0.62], [0.045, 0.82]], 8, { color: 0x3f8f83, kind: 'wood', wear: 0.25, ghost: true }))); }
  b.tube(rim(R + out - 0.14, -1.05), 0.06, 7, { color: 0x3f8f83, kind: 'wood', wear: 0.3, ghost: true });
  // The braces go up to the wall, on both sides of the landing.
  for (const a of [from + 0.12, 0.5, 0.86, to - 0.06]) timber(b, [x0 + Math.sin(a) * (R + out - 0.2), y - 0.05, Math.cos(a) * (R + out - 0.2)], [x0 + 0.05 + Math.sin(a) * (R + 0.02), y + 1.75, Math.cos(a) * (R + 0.02)], 0.15, 0.17);
  // A shade over the landing, where one waits for a sail.
  b.at([x0 + 3.75, y, 5.6], 0.62, () => { b.at([0, 0, 0], 0.4, () => b.stamp('mill crate', (s) => { s.box(0.62, 0.42, 0.46, { color: 0x9a7048, kind: 'wood', wear: 0.3, bevel: 0.02 }); })); });
  // He hangs his socks from it; they stand up.
  b.at([0, y - 0.2, 0], 0, () => washing(b, around(0.78, R + out - 0.3, 0), around(1.2, R + out - 0.3, 0), ['sock', 'cloth', 'sock'], 0.06));
}
