import { BONE, Sculpt, mix, profile, smooth, type Bind, type Skin, type V3 } from './sculpt';

/** Where the joints of a kind of person are, standing, arms down. Metres, feet on y = 0, looking along +z. */
export interface Frame { hip: [x: number, y: number]; shoulder: V3; arm: [upper: number, fore: number]; /** Half the depth of the belly: hands stay in front of it. */ belly: number; neck: number; tall: number }
export type Who = 'mushroom' | 'onion' | 'beet' | 'pumpkin' | 'leek' | 'tomato' | 'garlic' | 'carrot' | 'aubergine' | 'potato' | 'pear';
export type Thing = 'parcel' | 'loaf' | 'crate' | 'wrench' | 'broom' | 'bucket' | 'cup' | 'letters' | 'watering';

const INK = 0x20160f, LIMB = 0x43302a, BOOT = 0x6a4128, CREAM = 0xf1e4c8, RED = 0xa52a22, GOLD = 0xf0b12c;
type Surface = (angle: number, y: number, out?: number) => V3;
type Solid = { shape: (t: number) => [number, number]; swell?: (angle: number, v: number) => number; flat?: number; at?: V3 };

/** The point of a turned body at an angle and a height, a little outside: where a face or a button goes. */
function surface({ shape, swell, flat = 1, at = [0, 0, 0] }: Solid): Surface {
  return (angle, y, out = 0) => {
    let low = 0, high = 1;
    for (let k = 0; k < 18; k++) { const t = (low + high) / 2; if (shape(t)[1] < y) low = t; else high = t; }
    const r = shape(low)[0] * (swell?.(angle, low) ?? 1) + out;
    return [at[0] + Math.sin(angle) * r, at[1] + y, at[2] + Math.cos(angle) * r * flat];
  };
}

interface Face { y: number; wide?: number; size?: number; bone?: Bind; mouth?: 'smile' | 'open' | 'small'; brows?: number | null; moustache?: number; glasses?: boolean; lashes?: boolean }
/** Two glossy beans, a mouth, a blush in the paint of the body: little, so that it reads from ten metres. */
function face(s: Sculpt, on: Surface, { y, wide = 0.3, size = 1, bone = BONE.head, mouth = 'smile', brows = INK, moustache, glasses, lashes }: Face): void {
  const ink: Skin = { paint: INK, stuff: 'skin', bone };
  for (const side of [-1, 1]) {
    const [x, h, z] = on(side * wide, y);
    s.ball([x, h, z], [0.026 * size, 0.043 * size, 0.018 * size], { paint: 0x0d0a09, stuff: 'gloss', bone: BONE.eyes }, 10);
    s.ball([x + 0.008 * size, h + 0.016 * size, z + 0.0155 * size], [0.0085 * size, 0.0105 * size, 0.005 * size], { paint: 0xffffff, stuff: 'gloss', bone: BONE.eyes }, 6);
    if (brows !== null) s.tube([on(side * (wide - 0.12), y + 0.072 * size, 0.004), on(side * wide, y + 0.09 * size, 0.008), on(side * (wide + 0.14), y + 0.07 * size, 0.004)], (t) => 0.008 * size * (0.5 + Math.sin(t * Math.PI) * 0.7), { ...ink, paint: brows }, 5, 6);
    if (lashes) for (const k of [0, 1]) s.tube([on(side * (wide + 0.06), y + (0.03 + 0.014 * k) * size, 0.008), on(side * (wide + 0.17), y + (0.044 + 0.022 * k) * size, 0.014)], 0.0035 * size, ink, 4, 2);
    if (glasses) { const n = 20, r = 0.06 * size; s.sheet((u, v) => { const t = u * Math.PI * 2, q = v * Math.PI * 2, rr = r + Math.cos(q) * 0.006, [cx, cy, cz] = on(side * wide, y, 0.03); return [cx + Math.cos(t) * rr, cy + Math.sin(t) * rr, cz + Math.sin(q) * 0.006]; }, n, 5, { paint: 0xb58a35, stuff: 'metal', bone }); s.tube([on(side * (wide + 0.17), y, 0.03), on(side * 1.3, y + 0.03, 0.02)], 0.005, { paint: 0xb58a35, stuff: 'metal', bone }, 5, 4); }
  }
  if (glasses) s.tube([on(-0.1, y + 0.01, 0.034), on(0, y + 0.022, 0.036), on(0.1, y + 0.01, 0.034)], 0.005, { paint: 0xb58a35, stuff: 'metal', bone }, 5, 4);
  const low = y - 0.078 * size;
  if (mouth === 'smile') s.tube([-1, -0.5, 0, 0.5, 1].map((t) => on(t * wide * 0.62, low + 0.024 * size * t * t, 0.002)), (t) => 0.0068 * size * (0.55 + 0.6 * Math.sin(t * Math.PI)), ink, 5, 10);
  else if (mouth === 'small') s.tube([on(-0.09, low + 0.004, 0.002), on(0, low - 0.004, 0.003), on(0.09, low + 0.004, 0.002)], 0.0065 * size, ink, 5, 6);
  else s.sheet((u, v) => { const x = (u * 2 - 1) * wide * 0.52, k = Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2)); return on(x, low + 0.012 * size - v * 0.058 * size * k, 0.004); }, 10, 5, { paint: (_u, v) => mix(0x3a100c, 0xc9574c, smooth(0.45, 0.8, v)), bone });
  if (moustache !== undefined) for (const side of [-1, 1]) s.tube([on(side * 0.02, y - 0.052 * size, 0.016), on(side * wide * 0.5, y - 0.066 * size, 0.024), on(side * wide * 1.05, y - 0.052 * size, 0.018), on(side * wide * 1.4, y - 0.018 * size, 0.01)], (t) => 0.03 * size * (1 - t) ** 0.6 + 0.004, { paint: moustache, stuff: 'cloth', bone }, 7, 10);
}
/** A blush in the paint of the skin, below the eyes. */
const blush = (angle: number, y: number, eyes: number, wide: number, size = 1): number => { const d = Math.hypot((Math.abs(angle) - wide - 0.16) * 0.28, y - eyes + 0.055 * size); return 0.55 * (1 - smooth(0.012, 0.05 * size, d)); };

function limbs(s: Sculpt, { hip, shoulder, arm }: Frame, { limb = LIMB, sleeve, thick = 0.032, boot = BOOT, legs = LIMB, trousers, hands }: { limb?: number; sleeve?: number; thick?: number; boot?: number; legs?: number; trousers?: number; hands?: number } = {}): void {
  for (const side of [-1, 1]) {
    const [aL, bL, tL, kL, fL] = side < 0 ? [BONE.armR, BONE.foreR, BONE.thighR, BONE.shinR, BONE.footR] : [BONE.armL, BONE.foreL, BONE.thighL, BONE.shinL, BONE.footL];
    const x = side * shoulder[0], y = shoulder[1], z = shoulder[2], long = arm[0] + arm[1], elbow = arm[0] / long, bend = (t: number, at: number): number => smooth(at - 0.13, at + 0.13, t);
    const cuff = sleeve === undefined ? 0 : 0.62;
    s.tube([[x, y, z], [x, y - long * 0.5, z], [x, y - long, z]], (t) => thick * (t < cuff ? 1.28 : 1), { paint: (_u, v) => (v < cuff ? sleeve! : hands ?? limb), stuff: sleeve === undefined ? 'skin' : 'cloth', bone: (_u, v) => [aL, bL, bend(v, elbow)] }, 9, 14);
    if (sleeve !== undefined) s.tube([[x, y - long * (cuff - 0.03), z], [x, y - long * (cuff + 0.03), z]], thick * 1.45, { paint: mix(sleeve, 0xffffff, 0.12), stuff: 'cloth', bone: bL }, 9, 2);
    // A mitten and its thumb.
    const hy = y - long - 0.012;
    s.ball([x, hy, z], [thick * 1.45, thick * 1.95, thick * 1.7], { paint: hands ?? limb, bone: bL }, 9);
    s.tube([[x - side * thick * 0.7, hy + 0.012, z + thick * 0.8], [x - side * thick * 1.3, hy - 0.01, z + thick * 1.9]], thick * 0.62, { paint: hands ?? limb, bone: bL }, 6, 3).ball([x - side * thick * 1.3, hy - 0.01, z + thick * 1.9], [thick * 0.62, thick * 0.62, thick * 0.62], { paint: hands ?? limb, bone: bL }, 6);
    const lx = side * hip[0], ly = hip[1], ankle = 0.07;
    s.tube([[lx, ly + 0.05, 0], [lx, (ly + ankle) / 2, 0], [lx, ankle - 0.01, 0]], (t) => thick * (trousers === undefined ? 1.12 : 1.75 - 0.35 * t), { paint: trousers ?? legs, stuff: trousers === undefined ? 'skin' : 'cloth', bone: (_u, v) => [tL, kL, bend(v, 0.52)] }, 9, 12);
    // Boots with a sole, a toe and a turned top.
    const leather: Skin = { paint: (_u, v) => mix(boot, 0x1c0f08, 0.45 * (1 - v)), stuff: 'leather', bone: fL };
    s.sheet((u, v) => { const t = u * Math.PI * 2, f = (v - 0.5) * Math.PI, toe = Math.cos(t) > 0 ? 1.55 : 0.95; return [lx + Math.sin(t) * Math.cos(f) * 0.056 * (1 + 0.12 * Math.cos(t)), Math.max(0.012, 0.045 + Math.sin(f) * 0.05), Math.cos(t) * Math.cos(f) * 0.066 * toe + 0.012]; }, 14, 8, leather);
    s.turn(profile([[0.046, 0.04], [0.047, 0.09], [0.054, 0.135], [0.058, 0.14], [0.05, 0.142], [0.02, 0.128]]), 11, 8, leather, { at: [lx, 0, -0.012] });
    s.sheet((u, v) => { const t = u * Math.PI * 2, toe = Math.cos(t) > 0 ? 1.6 : 1.02, r = v < 0.5 ? 1 : 1 - (v - 0.5) * 2; return [lx + Math.sin(t) * 0.061 * r, v < 0.5 ? 0.022 * (1 - v * 2) : 0, Math.cos(t) * 0.07 * toe * r + 0.012]; }, 14, 2, { paint: 0x2b1a10, stuff: 'leather', bone: fL });
    // Bare feet are roots: only seen in a bath.
    const rL = side < 0 ? BONE.rootR : BONE.rootL;
    for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.3, r = 0.045 + 0.022 * (k % 3); s.tube([[lx, 0.1, 0], [lx + Math.sin(a) * r * 0.7, 0.045, Math.cos(a) * r * 0.7 + 0.02], [lx + Math.sin(a) * r * 1.3, -0.03 - 0.02 * (k % 2), Math.cos(a) * r * 1.3 + 0.04], [lx + Math.sin(a + 0.4) * r * 1.7, -0.1, Math.cos(a + 0.4) * r * 1.7 + 0.05]], (t) => 0.017 * (1 - t) + 0.003, { paint: (_u, v) => mix(limb === LIMB ? 0xcaa77c : limb, 0xf0dcb4, v), bone: rL }, 5, 7); }
  }
}

/** A cloth that hangs around a body: poncho, shawl, apron, skirt. `arc`: what it covers, rad. */
function drape(s: Sculpt, { shape, swell, flat = 1, at = [0, 0, 0] }: Solid, from: number, to: number, paint: (angle: number, t: number) => number, { out = 0.012, flare = 0.03, arc = [-Math.PI, Math.PI] as [number, number], bone = BONE.body as Bind, folds = 9, deep = 0.012, points = 0, nu = 40, nv = 8 } = {}): void {
  s.sheet((u, v) => {
    const angle = arc[0] + (arc[1] - arc[0]) * u, on = surface({ shape, swell, flat }), low = from - points * (0.5 + 0.5 * Math.cos(angle * 2)), y = to + (low - to) * v;
    const [x, h, z] = on(angle, Math.max(shape(0)[1] + 0.012, y)), r = Math.hypot(x, z) || 1e-4, more = out + flare * v * v + deep * Math.sin(angle * folds) * v;
    return [at[0] + x * (1 + more / r), at[1] + (y < h ? y : h), at[2] + z * (1 + more / r)];
  }, nu, nv, { paint: (u, v) => paint(arc[0] + (arc[1] - arc[0]) * u, v), stuff: 'cloth', bone, double: true });
}
/** Embroidery: a raised zigzag on a cloth hung by `drape` with the same numbers. */
function stitch(s: Sculpt, solid: Solid, from: number, to: number, at: number, high: number, teeth: number, wide: number, paint: number, { out = 0.012, flare = 0.03, arc = [-Math.PI, Math.PI] as [number, number], bone = BONE.body as Bind, folds = 9, deep = 0.012, points = 0 } = {}): void {
  const on = surface(solid), { at: [ox, , oz] = [0, 0, 0] } = solid;
  s.sheet((u, v) => {
    const k = u * teeth * 2, wave = k % 2 < 1 ? k % 2 : 2 - (k % 2), angle = arc[0] + (arc[1] - arc[0]) * u, t = at + (wave - 0.5) * high + (0.5 - v) * wide, low = from - points * (0.5 + 0.5 * Math.cos(angle * 2)), [x, h, z] = on(angle, to + (low - to) * t), r = Math.hypot(x, z) || 1e-4, more = out + 0.009 + flare * t * t + deep * Math.sin(angle * folds) * t;
    return [ox + x * (1 + more / r), h, oz + z * (1 + more / r)];
  }, teeth * 4, 1, { paint, stuff: 'cloth', bone });
}
function hat(s: Sculpt, y: number, r: number, { brim = 2.1, tall = 0.16, tint = 0x5b3a28, band = 0x2d1c13, stuff = 'leather' as 'leather' | 'straw', curl = 0.35, tilt = 0, z = 0, flower = 0 } = {}): void {
  const cos = Math.cos(tilt), sin = Math.sin(tilt), lean = ([x, h, d]: V3): V3 => [x, y + h * cos - d * sin, z + h * sin + d * cos], skin = (paint: Skin['paint']): Skin => ({ paint, stuff, bone: BONE.lace });
  s.sheet((u, v) => { const t = u * Math.PI * 2, q = r * (0.96 + (brim - 0.96) * v), up = curl * r * v * v * (0.35 + 0.65 * Math.sin(t) ** 2) - 0.12 * r * v * (1 - v); return lean([Math.sin(t) * q, up, Math.cos(t) * q * 1.02]); }, 30, 6, { ...skin((_u, v) => mix(tint, 0x241309, 0.35 * smooth(0.25, 0, v))), double: true });
  s.sheet((u, v) => { const t = u * Math.PI * 2, [q, h] = CROWN(v), dent = 1 - 0.13 * smooth(0.55, 0.95, v) * Math.cos(t) ** 2; return lean([Math.sin(t) * q * r * dent, h * tall - 0.035 * smooth(0.75, 1, v) * (1 - Math.abs(Math.sin(t))) * 0.5, Math.cos(t) * q * r]); }, 26, 12, skin((_u, v) => (v > 0.1 && v < 0.27 ? band : mix(tint, 0xffffff, 0.07 * v))));
  if (flower) { const at = lean([r * 0.85, tall * 0.35, r * 0.62]); for (let k = 0; k < 5; k++) s.ball([at[0] + Math.sin(k * 1.257) * 0.024, at[1] + Math.cos(k * 1.257) * 0.024, at[2] + 0.004], [0.017, 0.017, 0.007], { paint: flower, stuff: 'leaf', bone: BONE.lace }, 7); s.ball([at[0], at[1], at[2] + 0.01], [0.01, 0.01, 0.008], { paint: GOLD, stuff: 'leaf', bone: BONE.lace }, 6); }
}
const CROWN = profile([[1.0, 0], [0.99, 0.3], [0.94, 0.72], [0.8, 1.0], [0.4, 1.03], [0, 0.98]]);
/** Colour and its grain along the skin of a vegetable. */
const streaks = (angle: number, t: number, n: number): number => 0.5 + 0.5 * Math.sin(angle * n + Math.sin(angle * 3.1 + t * 2) * 1.6) * Math.sin(angle * n * 0.37 + 1.3);

function body(s: Sculpt, solid: Solid, paint: (angle: number, y: number, t: number) => number, bone: Bind | ((t: number) => Bind) = BONE.body, nu = 34, nv = 22): Surface {
  s.turn(solid.shape, nu, nv, { paint: (u, v) => paint((u * 2 - 1) * Math.PI, solid.shape(v)[1], v), bone: typeof bone === 'function' ? (_u, v) => bone(v) : bone }, solid);
  return surface(solid);
}

type Maker = { frame: Frame; draw(s: Sculpt, frame: Frame): void };
export const SPECIES: Record<Who, Maker> = {
  // The baker: a fly agaric with flour on the apron.
  mushroom: { frame: { hip: [0.085, 0.27], shoulder: [0.185, 0.62, 0.02], arm: [0.16, 0.17], belly: 0.2, neck: 0.66, tall: 1.18 }, draw(s, f) {
    limbs(s, f, { limb: CREAM, hands: 0xefe0c2, sleeve: 0xf6ecd8, legs: LIMB });
    const solid: Solid = { shape: profile([[0, 0.2], [0.14, 0.205], [0.205, 0.28], [0.205, 0.42], [0.172, 0.6], [0.158, 0.76], [0.17, 0.9]]) }, on = body(s, solid, (a, y, t) => mix(mix(0xf3e6cd, 0xd9c39c, 0.6 * smooth(0.4, 0, t) + 0.25 * streaks(a, t, 11)), 0xe58d74, blush(a, y, 0.76, 0.36)), (t) => [BONE.body, BONE.head, smooth(0.45, 0.8, t)]);
    face(s, on, { y: 0.76, wide: 0.36, size: 1.02, mouth: 'open' });
    drape(s, solid, 0.25, 0.58, (a, t) => (Math.abs(a) > 1.0 || t < 0.08 ? 0x7a241c : mix(0x9c3a2b, 0xc98f74, 0.5 * smooth(0.3, 0.1, Math.abs(t - 0.45)) * streaks(a, t, 5))), { arc: [-1.15, 1.15], flare: 0.03, folds: 5, deep: 0.007, nu: 26 });
    stitch(s, solid, 0.25, 0.58, 0.8, 0.1, 6, 0.045, GOLD, { arc: [-1.0, 1.0], flare: 0.03, folds: 5, deep: 0.007 });
    for (const side of [-1, 1]) s.tube([on(side * 0.62, 0.57, 0.01), on(side * 0.95, 0.65, 0.012), on(side * 2.2, 0.64, 0.012), on(side * 2.9, 0.5, 0.012)], 0.011, { paint: 0x7f1f1a, stuff: 'cloth' }, 5, 9);
    const SPOTS = Array.from({ length: 15 }, (_, k) => ({ a: k * 2.399, t: 0.2 + 0.72 * ((k * 0.618) % 1), r: 0.032 + 0.03 * ((k * 0.37) % 1) })), CAP = profile([[0.17, 0.895], [0.29, 0.872], [0.385, 0.868], [0.415, 0.895], [0.4, 0.965], [0.32, 1.07], [0.18, 1.15], [0, 1.18]]), cap = surface({ shape: CAP });
    // The gills under the cap, then the cap: bone of the leaves, so that it nods late.
    s.turn(CAP, 60, 26, { paint: (u, v) => { const t = u * 60; return v < 0.2 ? mix(0xe9d4ad, 0xb58f62, Math.abs(Math.round(t) % 2) * 0.8) : mix(mix(0xa3271c, 0xbf3a26, smooth(0.35, 0.9, v)), 0x6b1710, smooth(0.42, 0.24, v) * 0.75); }, bone: [BONE.head, BONE.lace, 0.75] });
    for (const { a, t, r } of SPOTS) { const y = 0.93 + 0.24 * t, q = r * (1 - 0.35 * t), n = 9; s.sheet((u, v) => { const g = u * Math.PI * 2, w = v * q, c = cap(a + (Math.sin(g) * w) / 0.36, Math.min(1.175, y + Math.cos(g) * w * 0.55), 0.017 * Math.sqrt(1 - v * v * 0.98) + 0.0005); return c; }, n + 3, 4, { paint: 0xf6ead0, bone: [BONE.head, BONE.lace, 0.75] }); }
  } },
  // The old one: a white moustache, a waistcoat, a scarf.
  onion: { frame: { hip: [0.095, 0.2], shoulder: [0.27, 0.46, 0.03], arm: [0.15, 0.16], belly: 0.3, neck: 0.42, tall: 1.12 }, draw(s, f) {
    limbs(s, f, { limb: LIMB, sleeve: 0xe9dcc0, trousers: 0x5a4334 });
    const solid: Solid = { shape: profile([[0, 0.13], [0.13, 0.135], [0.25, 0.22], [0.302, 0.38], [0.285, 0.54], [0.2, 0.68], [0.105, 0.78], [0.052, 0.86], [0.038, 0.94]]) }, on = body(s, solid, (a, y, t) => mix(mix(mix(0xe8b565, 0xc6802f, streaks(a, t, 15) * 0.55), 0xf3dfae, smooth(0.72, 1, t) * 0.7), 0xe07c4d, blush(a, y, 0.55, 0.3)), (t) => [BONE.body, BONE.head, smooth(0.55, 0.95, t) * 0.7]);
    face(s, on, { y: 0.55, wide: 0.27, bone: BONE.body, moustache: 0xfaf5e8, brows: 0xfaf5e8, mouth: 'small' });
    drape(s, solid, 0.2, 0.44, (a, t) => (t > 0.93 || Math.abs(a) < 0.62 ? 0x3b2417 : mix(0x6b4a30, 0x4c3220, 0.5 * streaks(a, t, 7))), { arc: [0.5, Math.PI * 2 - 0.5], out: 0.014, flare: 0.012, deep: 0.004 });
    drape(s, solid, 0.4, 0.455, (a) => (Math.round(a * 14) % 3 ? RED : 0xc4513a), { out: 0.022, flare: 0.012, points: 0.05, folds: 7, deep: 0.006 });
    for (let k = 0; k < 6; k++) s.leaf([Math.sin(k * 1.05) * 0.02, 0.92, Math.cos(k * 1.05) * 0.02], k * 1.05, 1.36 - (k % 3) * 0.16, 0.3 + 0.05 * (k % 2), 0.036, 0.5, 0x9cb45a, 0x4f8a3a);
    for (let k = 0; k < 9; k++) s.tube([[Math.sin(k * 0.7) * 0.05, 0.15, Math.cos(k * 0.7) * 0.05], [Math.sin(k * 0.7) * 0.1, 0.09, Math.cos(k * 0.7) * 0.1]], 0.005, { paint: 0xe8d8ae }, 4, 2);
  } },
  // The one who knits: round glasses, a woollen shawl, tall leaves for hair.
  beet: { frame: { hip: [0.095, 0.2], shoulder: [0.26, 0.46, 0.03], arm: [0.15, 0.16], belly: 0.29, neck: 0.42, tall: 1.3 }, draw(s, f) {
    limbs(s, f, { limb: LIMB, sleeve: 0xd9c6a2, boot: 0x4b2d22 });
    const solid: Solid = { shape: profile([[0, 0.12], [0.1, 0.13], [0.23, 0.22], [0.295, 0.38], [0.28, 0.54], [0.19, 0.67], [0.09, 0.73], [0.05, 0.76]]) }, on = body(s, solid, (a, y, t) => mix(mix(mix(0x93305c, 0x641b41, streaks(a, t, 12) * 0.5), 0xc65b86, smooth(0.75, 1, t) * 0.6), 0xe2748b, blush(a, y, 0.54, 0.3)));
    face(s, on, { y: 0.54, wide: 0.27, bone: BONE.body, glasses: true, brows: 0x4b0f2c });
    drape(s, solid, 0.22, 0.455, (a, t) => (t > 0.94 ? 0xa98a5e : mix(0xdccaa2, 0xc9b184, streaks(a, t, 9) * 0.6)), { out: 0.02, flare: 0.05, points: 0.06, folds: 11, deep: 0.01, nv: 14, nu: 110 });
    for (const [at, high, wide, tint] of [[0.5, 0.2, 0.075, 0x7a4a33], [0.72, 0.2, 0.05, 0x96502f]] as const) stitch(s, solid, 0.22, 0.455, at, high, 15, wide, tint, { out: 0.02, flare: 0.05, points: 0.06, folds: 11, deep: 0.01 });
    for (let k = 0; k < 7; k++) { const a = k * 2.399; s.tube([[Math.sin(a) * 0.02, 0.74, Math.cos(a) * 0.02], [Math.sin(a) * 0.05, 0.88, Math.cos(a) * 0.05], [Math.sin(a) * 0.1, 1.0, Math.cos(a) * 0.1]], (t) => 0.013 * (1.3 - 0.6 * t), { paint: 0xb52b62, bone: BONE.lace }, 6, 6); s.leaf([Math.sin(a) * 0.085, 0.97, Math.cos(a) * 0.085], a, 1.25 - (k % 3) * 0.14, 0.34 + 0.05 * (k % 2), 0.17, 1.0, 0x7a9a3c, 0x3f7f35, BONE.lace, 0.35); }
  } },
  // The mechanic: ribs, a denim apron, a cap turned round.
  pumpkin: { frame: { hip: [0.12, 0.23], shoulder: [0.325, 0.5, 0.02], arm: [0.18, 0.18], belly: 0.36, neck: 0.42, tall: 1.12 }, draw(s, f) {
    limbs(s, f, { limb: 0x9aa648, hands: 0x9aa648, sleeve: 0xe8d9b4, trousers: 0x3f5a70, thick: 0.037 });
    const rib = (a: number): number => 1 - 0.075 * (1 - Math.abs(Math.sin(a * 5.5)) ** 0.55), solid: Solid = { shape: profile([[0, 0.16], [0.17, 0.155], [0.32, 0.25], [0.375, 0.44], [0.345, 0.64], [0.21, 0.8], [0.07, 0.805], [0.03, 0.78]]), swell: rib }, on = body(s, solid, (a, y, t) => mix(mix(mix(0xd57d28, 0xe39a3b, smooth(0.3, 0.8, t)), 0xb2541a, (1 - Math.abs(Math.sin(a * 5.5)) ** 0.5) * 0.8), 0xe8562f, blush(a, y, 0.6, 0.26, 1.15)), BONE.body, 66, 20);
    face(s, on, { y: 0.6, wide: 0.23, size: 1.25, bone: BONE.body });
    drape(s, { ...solid, swell: undefined }, 0.17, 0.46, (a, t) => (t < 0.06 || Math.abs(Math.abs(a) - 1.05) < 0.03 ? 0xd9b25a : Math.abs(a) < 0.32 && t > 0.3 && t < 0.72 ? 0x48667f : mix(0x3f5a74, 0x2f4558, 0.6 * streaks(a, t, 9))), { out: 0.008, flare: 0.006, deep: 0.003, nu: 60 });
    for (const side of [-1, 1]) { s.tube([on(side * 0.42, 0.44, 0.018), on(side * 0.62, 0.62, 0.012), on(side * 1.1, 0.77, 0.014), on(side * 2.4, 0.7, 0.014), on(side * 2.8, 0.45, 0.012)], 0.016, { paint: 0x35506a, stuff: 'cloth' }, 6, 14); s.ball(on(side * 0.42, 0.445, 0.024), [0.017, 0.017, 0.008], { paint: 0xd9b25a, stuff: 'metal' }, 8); }
    s.tube([[0, 0.76, 0], [0.012, 0.87, 0], [0.07, 0.95, 0.03]], (t) => 0.036 * (1.35 - 0.55 * t), { paint: (_u, v) => mix(0x6b7a35, 0x9a9a55, v), bone: BONE.lace }, 8, 8);
    for (const k of [0, 1]) s.leaf([0.02, 0.83, 0.01], 0.9 + k * 2.6, 0.55, 0.2, 0.15, 1.2, 0x6d8f3a, 0x4a7a33);
  } },
  leek: { frame: { hip: [0.065, 0.28], shoulder: [0.125, 0.7, 0.01], arm: [0.19, 0.2], belly: 0.14, neck: 0.72, tall: 1.55 }, draw(s, f) {
    limbs(s, f, { limb: 0xbfd07c, hands: 0xbfd07c, thick: 0.026, legs: 0x7e9a48 });
    const solid: Solid = { shape: profile([[0, 0.2], [0.09, 0.205], [0.135, 0.27], [0.118, 0.42], [0.112, 0.7], [0.12, 0.95], [0.135, 1.05]]) }, on = body(s, solid, (a, y, t) => mix(mix(mix(0xf5f1dc, 0xdfe3b4, streaks(a, t, 13) * 0.5), 0xa9c367, smooth(0.62, 1, t)), 0xeb9d83, blush(a, y, 0.87, 0.42, 0.85)), (t) => [BONE.body, BONE.head, smooth(0.45, 0.85, t)]);
    face(s, on, { y: 0.87, wide: 0.4, size: 0.86 });
    drape(s, solid, 0.23, 0.56, (a, t) => (t < 0.05 ? 0x6d4a2c : Math.abs(a) < 0.42 && t > 0.36 && t < 0.62 ? 0xcdaa74 : mix(0xb98f58, 0xa27a48, streaks(a, t, 6))), { arc: [-1.5, 1.5], flare: 0.05, folds: 6 });
    drape(s, solid, 0.22, 0.43, (a, t) => mix(0x6f8f3e, 0x4c7033, streaks(a, t, 9)), { arc: [1.35, Math.PI * 2 - 1.35], flare: 0.08, folds: 10, out: 0.008 });
    for (let k = 0; k < 9; k++) s.leaf([Math.sin(k * 2.4) * 0.05, 0.98, Math.cos(k * 2.4) * 0.05], k * 2.399, 1.42 - (k % 4) * 0.12, 0.55 + 0.09 * (k % 3), 0.13, 0.75, 0xaccb70, 0x3b7a3d);
  } },
  tomato: { frame: { hip: [0.1, 0.23], shoulder: [0.275, 0.43, 0.03], arm: [0.15, 0.16], belly: 0.3, neck: 0.4, tall: 0.95 }, draw(s, f) {
    limbs(s, f, { limb: LIMB });
    const solid: Solid = { shape: profile([[0, 0.17], [0.15, 0.165], [0.28, 0.27], [0.312, 0.42], [0.27, 0.58], [0.15, 0.675], [0.03, 0.655]]), swell: (a) => 1 - 0.035 * (1 - Math.abs(Math.sin(a * 2.5)) ** 0.7) }, on = body(s, solid, (a, y, t) => mix(mix(mix(0xb52f1e, 0xcf4a29, smooth(0.35, 0.95, t)), 0xe8913c, smooth(0.86, 1, t) * 0.55), 0xf0835c, blush(a, y, 0.47, 0.28)));
    face(s, on, { y: 0.47, wide: 0.27, size: 1.1, bone: BONE.body, mouth: 'open', brows: 0x4b120c });
    for (let k = 0; k < 6; k++) s.leaf([0, 0.655, 0], k * 1.047, 0.25, 0.17, 0.055, 0.9, 0x5f8a38, 0x3d6b2c);
    hat(s, 0.67, 0.13, { tint: 0xdcb562, band: RED, stuff: 'straw', brim: 2.3, tall: 0.12, curl: 0.16 });
    drape(s, solid, 0.19, 0.35, (a, t) => (t < 0.1 ? 0x3c4b2b : mix(0x66783f, 0x4f6033, streaks(a, t, 8))), { arc: [-1.9, 1.9], out: 0.01, flare: 0.015 });
  } },
  garlic: { frame: { hip: [0.09, 0.22], shoulder: [0.245, 0.44, 0.03], arm: [0.14, 0.15], belly: 0.27, neck: 0.42, tall: 1.02 }, draw(s, f) {
    limbs(s, f, { limb: LIMB, sleeve: 0x7b8f9a, trousers: 0x54483d });
    const solid: Solid = { shape: profile([[0, 0.15], [0.14, 0.155], [0.255, 0.25], [0.285, 0.38], [0.24, 0.55], [0.13, 0.7], [0.06, 0.8], [0.038, 0.93], [0.03, 1.0]]), swell: (a, t) => 1 - 0.07 * (1 - Math.abs(Math.sin(a * 3.5)) ** 0.6) * smooth(1, 0.55, t) }, on = body(s, solid, (a, y, t) => mix(mix(mix(0xf7f0e0, 0xe6d3c6, streaks(a, t, 16) * 0.7), 0xb98aa0, smooth(0.25, 0, t) * 0.35 + 0.2 * (1 - Math.abs(Math.sin(a * 3.5)) ** 0.4)), 0xf0a08c, blush(a, y, 0.51, 0.28)), (t) => [BONE.body, BONE.lace, smooth(0.7, 1, t)], 48);
    face(s, on, { y: 0.51, wide: 0.27, bone: BONE.body, lashes: true });
    drape(s, solid, 0.18, 0.42, (a, t) => (t > 0.94 || t < 0.08 ? 0x5d7280 : (Math.round(a * 9) & 1) ? 0x8ba0ab : 0x7b8f9a), { arc: [-2.2, 2.2], out: 0.012, flare: 0.02 });
  } },
  // The postman: always late.
  carrot: { frame: { hip: [0.07, 0.29], shoulder: [0.2, 0.74, 0.02], arm: [0.18, 0.18], belly: 0.2, neck: 0.74, tall: 1.5 }, draw(s, f) {
    limbs(s, f, { limb: LIMB, sleeve: 0x3a5f95, legs: LIMB });
    const solid: Solid = { shape: profile([[0, 0.17], [0.045, 0.185], [0.1, 0.36], [0.158, 0.6], [0.2, 0.84], [0.212, 0.98], [0.17, 1.07], [0.06, 1.1], [0.02, 1.09]]) }, on = body(s, solid, (a, y, t) => mix(mix(mix(0xd9701f, 0xe58b34, 0.6 * streaks(a, 0, 3)), 0xae5318, smooth(0.9, 1, Math.sin(y * 74 + 1.4 * Math.sin(a * 2.3 + y * 9)) * 0.5 + 0.5) * 0.6), 0xec6a48, blush(a, y, 0.88, 0.3)), (t) => [BONE.body, BONE.head, smooth(0.5, 0.85, t)], 34, 34);
    face(s, on, { y: 0.88, wide: 0.29, mouth: 'small', brows: 0x6a2f0c });
    drape(s, solid, 0.46, 0.75, (a, t) => (Math.abs(a) < 0.05 ? 0xd9b25a : t < 0.07 || t > 0.95 ? 0xd9b25a : mix(0x3a5f95, 0x2b4670, streaks(a, t, 6))), { flare: 0.03, out: 0.012, folds: 6, deep: 0.006 });
    s.tube([on(-1.1, 0.79, 0.03), on(0, 0.62, 0.05), on(1.2, 0.5, 0.05)], 0.012, { paint: 0x6a4128, stuff: 'leather' }, 5, 10);
    s.sheet((u, v) => { const t = u * Math.PI * 2, k = Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))) ** 0.8, r = Math.sin(v * Math.PI) ** 0.3; return [0.215 + (Math.cos(t) / k) * 0.045 * r, 0.46 - (v - 0.5) * 0.2, 0.02 + (Math.sin(t) / k) * 0.11 * r]; }, 16, 8, { paint: (_u, v) => mix(0x8a5a35, 0x6a4128, v), stuff: 'leather' });
    for (let k = 0; k < 7; k++) s.leaf([Math.sin(k * 2.4) * 0.02, 1.06, Math.cos(k * 2.4) * 0.02], k * 2.399, 1.35 - (k % 3) * 0.2, 0.3 + 0.06 * (k % 3), 0.055, 0.75, 0x7fa544, 0x4a8537);
    s.turn(profile([[0.205, 1.0], [0.226, 1.02], [0.215, 1.08], [0.13, 1.115]]), 24, 5, { paint: (_u, v) => (v < 0.3 ? 0xd9b25a : 0x3a5f95), stuff: 'cloth', bone: BONE.head });
    s.sheet((u, v) => { const a = (u - 0.5) * 1.8, r = 0.212 + 0.11 * v * Math.cos(a); return [Math.sin(a) * r, 1.012 - 0.03 * v, Math.cos(a) * r]; }, 12, 3, { paint: 0x1f2c48, stuff: 'leather', bone: BONE.head, double: true });
  } },
  aubergine: { frame: { hip: [0.095, 0.25], shoulder: [0.235, 0.56, 0.02], arm: [0.16, 0.17], belly: 0.26, neck: 0.56, tall: 1.4 }, draw(s, f) {
    limbs(s, f, { limb: LIMB, boot: 0x54331f });
    const solid: Solid = { shape: profile([[0, 0.17], [0.15, 0.175], [0.262, 0.3], [0.268, 0.44], [0.215, 0.66], [0.17, 0.86], [0.14, 1.0], [0.07, 1.06]]) }, on = body(s, solid, (a, y, t) => mix(mix(0x4a2350, 0x6b3a72, 0.6 * smooth(0.2, 0.9, t) + 0.2 * streaks(a, t, 5)), 0xb8557c, blush(a, y, 0.82, 0.38)), (t) => [BONE.body, BONE.head, smooth(0.45, 0.8, t)]);
    face(s, on, { y: 0.82, wide: 0.37, brows: 0x1f0d22, moustache: 0x2c1530 });
    drape(s, solid, 0.3, 0.68, (a, t) => (t > 0.93 ? 0xc9953f : mix(0x3a7a78, 0x2a5a5e, streaks(a, t, 8))), { out: 0.02, flare: 0.07, points: 0.07, folds: 10, deep: 0.012, nv: 14, nu: 100 });
    for (const [at, wide, tint] of [[0.5, 0.075, 0xe2b45c], [0.66, 0.04, 0xb5482f]] as const) stitch(s, solid, 0.3, 0.68, at, 0.15, 11, wide, tint, { out: 0.02, flare: 0.07, points: 0.07, folds: 10, deep: 0.012 });
    for (let k = 0; k < 6; k++) s.leaf([0, 1.05, 0], k * 1.05, -0.35, 0.16, 0.085, 0.5, 0x6f8f3e, 0x55752f, BONE.head);
    hat(s, 1.03, 0.142, { tint: 0x7a5335, brim: 2.25, tall: 0.17, flower: 0xd94a5e });
  } },
  potato: { frame: { hip: [0.1, 0.22], shoulder: [0.27, 0.52, 0.02], arm: [0.16, 0.17], belly: 0.3, neck: 0.54, tall: 1.05 }, draw(s, f) {
    limbs(s, f, { limb: 0xb98d56, hands: 0xb98d56, sleeve: 0xcfd3c5, trousers: 0x6b5a45, thick: 0.034 });
    const bump = (a: number, t: number): number => 1 + 0.045 * Math.sin(a * 2 + t * 5) + 0.03 * Math.sin(a * 3 - t * 8 + 1), solid: Solid = { shape: profile([[0, 0.16], [0.16, 0.165], [0.29, 0.3], [0.305, 0.48], [0.27, 0.68], [0.19, 0.85], [0.06, 0.93], [0, 0.935]]), swell: bump }, on = body(s, solid, (a, y, t) => { const pit = Math.max(0, Math.sin(a * 5 + t * 23) * Math.sin(a * 3.3 - t * 17) - 0.72) * 3; return mix(mix(mix(0xcfa268, 0xb88748, streaks(a, t, 7) * 0.6), 0x7c5730, pit), 0xe0825c, blush(a, y, 0.68, 0.28)); });
    face(s, on, { y: 0.68, wide: 0.26, size: 1.05, bone: BONE.body, mouth: 'small' });
    drape(s, solid, 0.19, 0.5, (a, t) => (Math.abs(a) < 0.04 ? 0x59402a : t < 0.06 ? 0x59402a : mix(0x8a6a48, 0x6f5236, streaks(a, t, 5))), { arc: [-2.6, 2.6], out: 0.012, flare: 0.012, folds: 5, deep: 0.005 });
    s.turn(profile([[0.2, 0.83], [0.23, 0.86], [0.235, 0.9], [0.16, 0.965], [0, 0.985]]), 26, 8, { paint: (u, v) => (v < 0.15 ? 0x4b5c50 : (Math.round(u * 40) + Math.round(v * 9)) % 3 ? 0x6d8172 : 0x5c6f62), stuff: 'cloth', bone: BONE.lace });
    s.sheet((u, v) => { const a = (u - 0.5) * 1.7, r = 0.2 + 0.12 * v * Math.cos(a); return [Math.sin(a) * r, 0.86 - 0.025 * v, Math.cos(a) * r]; }, 12, 3, { paint: 0x4b5c50, stuff: 'cloth', bone: BONE.lace, double: true });
  } },
  // A child: a prickly pear with two ears, always running.
  pear: { frame: { hip: [0.06, 0.16], shoulder: [0.155, 0.33, 0.01], arm: [0.1, 0.11], belly: 0.13, neck: 0.32, tall: 0.86 }, draw(s, f) {
    limbs(s, f, { limb: 0x6f9a52, hands: 0x6f9a52, thick: 0.023, boot: 0x9a4a2c });
    const solid: Solid = { shape: profile([[0, 0.12], [0.09, 0.125], [0.165, 0.24], [0.185, 0.38], [0.155, 0.52], [0.07, 0.6], [0, 0.61]]), flat: 0.7 }, green = (a: number, t: number): number => mix(0x86ad5c, 0x5f8a48, 0.55 * streaks(a, t, 4)), on = body(s, solid, (a, y, t) => mix(green(a, t), 0xe58a72, blush(a, y, 0.43, 0.32, 0.9)));
    face(s, on, { y: 0.43, wide: 0.32, size: 1.05, bone: BONE.body, mouth: 'open' });
    for (const [x, y, r, lean] of [[-0.115, 0.6, 0.085, 0.5], [0.12, 0.6, 0.075, -0.55]] as const) { s.ball([x, y, 0], [r * 0.82, r * 1.25, r * 0.5], { paint: (u, v) => green(u * 6, v), bone: BONE.lace }, 14, lean); s.ball([x - lean * r * 1.05, y + r * 1.2, 0], [0.026, 0.035, 0.026], { paint: 0xd23a5c, stuff: 'leaf', bone: BONE.lace }, 8); }
    for (let k = 0; k < 26; k++) { const a = k * 2.399, y = 0.18 + 0.4 * ((k * 0.618) % 1); if (Math.abs(((a + Math.PI) % (Math.PI * 2)) - Math.PI) < 0.75 && y > 0.3) continue; s.ball(on(a, y, 0.001), [0.006, 0.006, 0.006], { paint: 0xf3ecc4 }, 4); }
    drape(s, solid, 0.14, 0.27, (a, t) => (t < 0.12 ? 0x7a2b20 : (Math.round(a * 7) & 1) ? 0xe9d9b4 : 0xb8402f), { out: 0.01, flare: 0.02, nu: 44 });
  } },
};

/** Things carried, drawn around the point between the two hands. */
export const THINGS: Record<Thing, (s: Sculpt) => void> = {
  parcel(s) { box(s, [0, -0.02, 0.02], [0.19, 0.14, 0.15], 0xc08a50, 'leather'); box(s, [0, -0.02, 0.02], [0.02, 0.143, 0.153], 0x6f4a28, 'cloth'); box(s, [0, -0.02, 0.02], [0.193, 0.143, 0.018], 0x6f4a28, 'cloth'); },
  loaf(s) { s.ball([0, 0.03, 0.02], [0.2, 0.062, 0.07], { paint: (u, v) => mix(0xb9702c, 0xe9b469, smooth(0.45, 0.8, v) * (0.5 + 0.5 * Math.abs(Math.sin(u * 28)))), bone: BONE.hold, stuff: 'leather' }, 26); },
  crate(s) { for (const y of [-0.1, -0.01, 0.08]) { for (const z of [-0.12, 0.16]) box(s, [0, y, z], [0.21, 0.036, 0.012], 0x9a6c3f, 'wood'); for (const x of [-0.2, 0.2]) box(s, [x, y, 0.02], [0.012, 0.036, 0.14], 0x8a5e36, 'wood'); } box(s, [0, -0.13, 0.02], [0.2, 0.012, 0.14], 0x7a5230, 'wood'); for (let k = 0; k < 9; k++) s.ball([((k % 3) - 1) * 0.125, 0.1 + 0.01 * (k % 2), 0.02 + (Math.floor(k / 3) - 1) * 0.09], [0.058, 0.05, 0.05], { paint: k % 4 ? 0xcf3a24 : 0xe08a2c, bone: BONE.hold, stuff: 'gloss' }, 9); },
  wrench(s) { s.tube([[0, -0.03, -0.02], [0, 0.0, 0.22]], 0.013, { paint: 0x8e979b, stuff: 'metal', bone: BONE.hold }, 6, 3); for (const x of [-1, 1]) s.tube([[0, 0.0, 0.21], [x * 0.032, 0.005, 0.235], [x * 0.026, 0.01, 0.275]], 0.011, { paint: 0xa3acb0, stuff: 'metal', bone: BONE.hold }, 6, 5); },
  broom(s) { s.tube([[0, 0.42, -0.06], [0, -0.45, 0.24]], 0.012, { paint: 0x9a6c3f, stuff: 'wood', bone: BONE.hold }, 6, 3); s.sheet((u, v) => { const t = u * Math.PI * 2, r = 0.02 + 0.06 * v ** 0.7; return [Math.sin(t) * r * 1.6, -0.42 - 0.19 * v, 0.23 + 0.065 * v + Math.cos(t) * r * 0.6]; }, 16, 5, { paint: (u, v) => (v < 0.22 ? RED : mix(0xd9b25a, 0xa67c33, 0.5 + 0.5 * Math.sin(u * 60))), stuff: 'straw', bone: BONE.hold, double: true }); },
  bucket(s) { s.turn(profile([[0.075, -0.36], [0.115, -0.16]]), 16, 2, { paint: (_u, v) => (v > 0.4 && v < 0.75 ? 0x2f6fb5 : 0xdfe6e4), stuff: 'metal', bone: BONE.hold, double: true }); s.turn(profile([[0, -0.2], [0.105, -0.2]]), 14, 1, { paint: 0x3fb6bd, stuff: 'gloss', bone: BONE.hold, double: true }); s.tube([[-0.112, -0.17, 0], [0, -0.01, 0], [0.112, -0.17, 0]], 0.006, { paint: 0x6f6a62, stuff: 'metal', bone: BONE.hold }, 5, 10); },
  cup(s) { s.turn(profile([[0, -0.02], [0.03, -0.02], [0.04, 0.05]]), 12, 4, { paint: 0xdfe6e4, stuff: 'gloss', bone: BONE.hold, double: true }, { at: [0, 0, 0.02] }); },
  letters(s) { for (let k = 0; k < 5; k++) box(s, [0.004 * (k % 3), -0.02 + k * 0.013, 0.05 + 0.006 * (k % 2)], [0.085, 0.005, 0.055], k % 2 ? 0xf3e9d2 : 0xe4cfa2, 'cloth'); box(s, [0, 0.043, 0.05], [0.014, 0.005, 0.014], RED, 'gloss'); },
  watering(s) { s.turn(profile([[0.09, -0.27], [0.1, -0.1]]), 16, 2, { paint: 0x3f9a90, stuff: 'metal', bone: BONE.hold, double: true }); s.tube([[0, -0.24, 0.08], [0, -0.14, 0.24], [0, -0.06, 0.31]], (t) => 0.016 + 0.018 * smooth(0.85, 1, t), { paint: 0x3f9a90, stuff: 'metal', bone: BONE.hold }, 7, 8); s.tube([[0, -0.11, -0.09], [0, -0.01, -0.02], [0, -0.1, 0.085]], 0.011, { paint: 0x2f7a72, stuff: 'metal', bone: BONE.hold }, 6, 8); },
};
function box(s: Sculpt, [x, y, z]: V3, [w, h, d]: V3, tint: number, stuff: Skin['stuff']): void {
  const skin: Skin = { paint: tint, stuff, bone: BONE.hold }, face = (n: 0 | 1 | 2, side: number) => { const a = (n + 1) % 3, b = (n + 2) % 3, half = [w, h, d], c = [x, y, z]; s.sheet((u, v) => { const p: V3 = [0, 0, 0], q = side > 0 ? u : 1 - u; p[n] = c[n] + side * half[n]; p[a] = c[a] + (q * 2 - 1) * half[a]; p[b] = c[b] + (v * 2 - 1) * half[b]; return p; }, 1, 1, skin); };
  for (const n of [0, 1, 2] as const) for (const side of [-1, 1]) face(n, side);
}
