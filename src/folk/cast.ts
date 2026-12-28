import { BONE, DYE, mix, profile, type Sculpt, type Skin } from './sculpt';
import { hat, SPECIES, type Hat, type Kind, type Pack, type Who } from './species';

/** What somebody wears, and how they are built. What is left out is as the kind is drawn. */
export interface Costume {
  /** The garment, the sleeves, the belt or the scarf or the trousers, the skin. */
  cloth?: number; shirt?: number; trim?: number; skin?: number;
  hat?: Hat; tint?: number; pack?: Pack;
  /** Of the usual width and height. */
  wide?: number; tall?: number;
  /** Rad: how far age or work has bent them. */
  bow?: number;
}
/** The colour each kind is painted in: a costume is a share of it. */
const DRAWN: Record<Kind, [cloth: number, shirt: number, trim: number, skin: number]> = {
  mushroom: [0x923428, 0xf6ecd8, 0xc98f3c, 0xb23022], onion: [0x5f4029, 0xe9dcc0, 0x9a3527, 0xd99e4a], beet: [0xd4c094, 0xd9c6a2, 0x7a4a33, 0x812a52], pumpkin: [0x3b546c, 0xe8d9b4, 0x3f5a70, 0xd98630],
  leek: [0xa87c49, 0xffffff, 0x6d4a2c, 0xeeecce], tomato: [0x5d6e3a, 0xffffff, 0xd9c08a, 0xc23d24], garlic: [0x7b8f9a, 0x7b8f9a, 0x54483d, 0xf0e4d4], carrot: [0x34558a, 0x3a5f95, 0xd9b25a, 0xdb7826],
  aubergine: [0x336c6d, 0xffffff, 0xc9953f, 0x5b2f62], potato: [0x80623f, 0xcfd3c5, 0x6b5a45, 0xc69658], pear: [0xb8402f, 0xffffff, 0xe9d9b4, 0x739c52],
};
/** Colours of the town: what its dyers know how to make. */
const C = { red: 0x97443a, brick: 0xa9644a, rust: 0x80503a, ochre: 0xbf9650, straw: 0xd0b27a, cream: 0xd8c9a6, sage: 0x858f70, olive: 0x68694a, teal: 0x4d7873, blue: 0x55738f, night: 0x424c60, sky: 0x8ea4aa, plum: 0x6e4a5c, rose: 0xb87f78, brown: 0x5e4736, dark: 0x40322a } as const;

/** Costume 0 is who everybody knows. The others never stand twice in the same picture. */
export const WARDROBE: Record<Kind, readonly Costume[]> = {
  mushroom: [{}, { skin: 0xa8733a, cloth: C.teal, trim: C.cream, tall: 0.92 }, { skin: 0xc79a52, cloth: C.night, shirt: C.sky, wide: 0.9, tall: 1.1 }, { skin: 0x7d5a3c, cloth: C.olive, shirt: C.ochre, trim: C.red, wide: 1.12, tall: 0.88 }, { skin: 0xb87c66, cloth: C.cream, shirt: C.brick, trim: C.brown, tall: 1.05 }, { skin: 0x8f4a5a, cloth: C.ochre, shirt: C.cream, trim: C.night, wide: 0.94 }],
  onion: [{}, { skin: 0x94565a, cloth: C.teal, shirt: C.cream, trim: C.ochre, hat: 'straw', wide: 0.92, tall: 1.08 }, { skin: 0xe6d3a0, cloth: C.night, shirt: C.sky, trim: C.red, hat: 'flat', tint: C.night }, { cloth: C.olive, shirt: C.brick, trim: C.cream, hat: 'cone', bow: 0.2 }, { skin: 0xc98a3a, cloth: C.plum, shirt: C.cream, trim: C.teal, hat: 'felt', tint: C.dark, tall: 1.1, wide: 0.9 }, { skin: 0xa85a50, cloth: C.ochre, shirt: C.night, trim: C.night, hat: 'kerchief', tint: C.cream }],
  beet: [{}, { cloth: C.teal, trim: C.cream, shirt: C.cream, tall: 1.08, wide: 0.92 }, { skin: 0xd09030, cloth: C.brick, trim: C.cream, shirt: C.night, hat: 'straw' }, { skin: 0xa05060, cloth: C.night, trim: C.ochre, shirt: C.sky, bow: 0.22, tall: 0.94 }, { skin: 0xc96a4a, cloth: C.olive, trim: C.straw, shirt: C.cream, hat: 'cone', wide: 1.06 }, { skin: 0x6a2a50, cloth: C.rose, trim: C.red, shirt: C.rose }],
  pumpkin: [{}, { skin: 0xe2b35a, cloth: C.rust, shirt: C.cream, trim: C.brown, hat: 'straw', tall: 1.08, wide: 0.92 }, { skin: 0x8a9a5a, cloth: C.brown, shirt: C.ochre, trim: C.dark, hat: 'flat', tint: C.rust }, { skin: 0xc9592c, cloth: C.sage, shirt: C.cream, trim: C.olive, hat: 'kerchief', tint: C.red, wide: 1.08, tall: 0.92 }, { skin: 0xd8c08c, cloth: C.night, shirt: C.brick, hat: 'felt', wide: 0.94 }],
  leek: [{}, { cloth: C.red, trim: C.ochre, hat: 'kerchief', tint: C.red, tall: 0.94 }, { cloth: C.night, trim: C.cream, tall: 1.1, wide: 0.94 }, { cloth: C.cream, trim: C.brick, skin: 0xd9d6a0, bow: 0.24, tall: 0.96 }, { cloth: C.teal, trim: C.straw, hat: 'kerchief', tint: C.ochre, wide: 1.12, tall: 0.92 }, { cloth: C.plum, trim: C.cream, skin: 0xf4e6d0, tall: 1.04 }],
  tomato: [{ hat: 'straw' }, { skin: 0xe0a037, cloth: C.night, trim: C.cream, hat: 'kerchief', tint: C.sky, tall: 1.12, wide: 0.92 }, { skin: 0x9aa545, cloth: C.brick, trim: C.cream, hat: 'cone' }, { skin: 0xb04c40, cloth: C.cream, trim: C.red, tall: 1.1 }, { skin: 0xd9683a, cloth: C.teal, trim: C.ochre, hat: 'felt', tint: C.cream, wide: 1.08 }, { skin: 0x7a3440, cloth: C.ochre, trim: C.night, hat: 'flat', tint: C.sage, tall: 1.05, wide: 0.94 }],
  garlic: [{}, { cloth: C.red, shirt: C.red, trim: C.night, hat: 'straw', tall: 1.06 }, { skin: 0xdcc0bc, cloth: C.olive, shirt: C.cream, trim: C.brown, hat: 'cone', wide: 1.08 }, { cloth: C.night, shirt: C.night, trim: C.cream, hat: 'felt', tint: C.dark, tall: 1.12, wide: 0.92 }, { skin: 0xe6cfa0, cloth: C.ochre, shirt: C.cream, trim: C.rust, hat: 'kerchief', tint: C.teal, bow: 0.18 }, { skin: 0xcbaaa6, cloth: C.teal, shirt: C.teal, trim: C.brown, tall: 0.94 }],
  carrot: [{ hat: 'post' }, { skin: 0x7a3f62, cloth: C.ochre, shirt: C.cream, trim: C.red, hat: 'straw' }, { skin: 0xe0b040, cloth: C.red, shirt: C.cream, trim: C.cream, wide: 1.1, tall: 0.92 }, { skin: 0xe6d8b0, cloth: C.olive, shirt: C.brown, trim: C.straw, hat: 'felt', tall: 1.06 }, { skin: 0xc9562a, cloth: C.teal, shirt: C.teal, trim: C.cream, hat: 'cone', bow: 0.16 }, { cloth: C.plum, shirt: C.rose, trim: C.ochre, hat: 'kerchief', tint: C.cream, tall: 0.95 }],
  aubergine: [{ hat: 'felt' }, { skin: 0xbfa0a8, cloth: C.red, trim: C.ochre, hat: 'straw', tall: 0.95 }, { skin: 0x6f7a48, cloth: C.ochre, trim: C.red, wide: 1.1, tall: 0.9 }, { skin: 0x4a3854, cloth: C.cream, trim: C.night, hat: 'kerchief', tint: C.brick, bow: 0.2 }, { skin: 0x74506e, cloth: C.night, trim: C.straw, hat: 'cone', tall: 1.06 }, { skin: 0x4a2a40, cloth: C.sage, trim: C.brown, wide: 0.92 }],
  potato: [{ hat: 'flat' }, { skin: 0xa8604e, cloth: C.night, shirt: C.cream, trim: C.dark, hat: 'straw', tall: 1.08 }, { skin: 0xe0c07a, cloth: C.red, shirt: C.cream, trim: C.night, wide: 1.08, tall: 0.94 }, { skin: 0x74506a, cloth: C.olive, shirt: C.ochre, trim: C.brown, hat: 'felt' }, { skin: 0xc08a5a, cloth: C.teal, shirt: C.brick, trim: C.cream, hat: 'kerchief', tint: C.red, bow: 0.2, tall: 0.95 }, { skin: 0xb0824a, cloth: C.ochre, shirt: C.sky, trim: C.night, hat: 'cone' }],
  pear: [{}, { cloth: C.blue, trim: C.cream, hat: 'straw', tall: 1.06 }, { skin: 0x946274, cloth: C.ochre, trim: C.brown }, { skin: 0xb5a94a, cloth: C.teal, trim: C.straw, tall: 0.92, wide: 1.08 }, { skin: 0x5f8a78, cloth: C.plum, trim: C.rose, hat: 'kerchief', tint: C.ochre }, { skin: 0xc98a5a, cloth: C.olive, trim: C.cream, tall: 1.08, wide: 0.94 }],
};

/** Who somebody is: their kind and their costume. A kind named alone is dressed by the place where it lives, always the same. */
export function castOf(who: Who, x: number, z: number, known: boolean): { kind: Kind; costume: Costume } {
  const [kind, number] = who.split('.') as [Kind, string | undefined], list = WARDROBE[kind];
  if (number !== undefined) return { kind, costume: list[+number % list.length] };
  const h = Math.abs(Math.sin(Math.round(x) * 12.9898 + Math.round(z) * 78.233 + kind.length * 3.7) * 43758.5453) % 1;
  return { kind, costume: list[known ? 0 : Math.floor(h * list.length)] };
}
const channel = (hex: number, k: 0 | 1 | 2): number => (hex >> (16 - k * 8)) & 255;
/** What a costume does to each paint, for the drawing: DYES colours of four numbers. */
export function dyes({ kind, costume }: { kind: Kind; costume: Costume }, to: Float32Array, at: number): void {
  const [cloth, shirt, trim, skin] = DRAWN[kind], worn = costume.hat && HAT_TINT[costume.hat];
  [[costume.cloth, cloth], [costume.shirt, shirt], [costume.trim, trim], [costume.skin, skin], [costume.tint, worn]].forEach(([want, base], n) => { for (const k of [0, 1, 2] as const) to[at + n * 4 + k] = want === undefined || base === undefined ? 1 : channel(want, k) / Math.max(8, channel(base, k)); });
}

/** Where a hat sits: height and half width, for one with a brim, then for one that takes the shape of the head. */
export const CROWNS: Record<Kind, [brim: [number, number], cap: [number, number]]> = {
  mushroom: [[1.16, 0.12], [1.12, 0.2]], onion: [[0.75, 0.13], [0.66, 0.2]], beet: [[0.69, 0.135], [0.62, 0.225]], pumpkin: [[0.8, 0.18], [0.775, 0.245]], leek: [[1.0, 0.14], [0.98, 0.135]], tomato: [[0.67, 0.13], [0.585, 0.262]],
  garlic: [[0.7, 0.135], [0.62, 0.195]], carrot: [[1.05, 0.17], [1.0, 0.208]], aubergine: [[1.03, 0.142], [0.99, 0.142]], potato: [[0.875, 0.175], [0.83, 0.212]], pear: [[0.605, 0.085], [0.54, 0.145]],
};
const HAT_TINT: Record<Hat, number> = { straw: 0xdcb562, felt: 0x7a5335, cone: 0xcf9f52, flat: 0x6d8172, post: 0x3a5f95, kerchief: 0xb8402f };
/** Whether it covers the shape of the head, or stands on it. */
export const SNUG: Record<Hat, boolean> = { straw: false, felt: false, cone: false, flat: true, post: true, kerchief: true };
/** Drawn on a head of 1 m of half width at the origin; three times less high for the brimmed ones, so that `hat` keeps its measures. */
const U = 0.14;
export const HATS: Record<Hat, (s: Sculpt) => void> = {
  straw(s) { hat(s, 0, U, { tint: HAT_TINT.straw, band: 0xa52a22, stuff: 'straw', brim: 2.35, tall: 0.12, curl: 0.16, tilt: 0.05 }); },
  felt(s) { hat(s, 0, U, { tint: HAT_TINT.felt, brim: 2.25, tall: 0.17, flower: 0xd94a5e }); },
  // Woven in one piece, against a sun that leaves nothing.
  cone(s) { s.turn(profile([[2.35 * U, -0.035], [2.3 * U, -0.02], [1.2 * U, 0.055], [0.35 * U, 0.125], [0, 0.145]]), 28, 8, { paint: (u, v) => mix(HAT_TINT.cone, 0x8a5e2c, 0.5 * ((Math.round(v * 16) + Math.round(u * 28)) % 2)), stuff: 'straw', bone: BONE.hat, double: true, dye: DYE.hat }); },
  flat(s) {
    const cloth = (paint: Skin['paint']): Skin => ({ paint, stuff: 'cloth', bone: BONE.hat, dye: DYE.hat });
    s.turn(profile([[1.0 * U, -0.01], [1.13 * U, 0.012], [1.13 * U, 0.035], [0.8 * U, 0.075], [0, 0.088]]), 24, 7, cloth((u, v) => (v < 0.15 ? 0x4b5c50 : (Math.round(u * 40) + Math.round(v * 9)) % 3 ? HAT_TINT.flat : 0x5c6f62)));
    s.sheet((u, v) => { const a = (u - 0.5) * 1.7, r = (0.98 + 0.55 * v * Math.cos(a)) * U; return [Math.sin(a) * r, 0.012 - 0.018 * v, Math.cos(a) * r]; }, 12, 3, { ...cloth(0x4b5c50), double: true });
  },
  post(s) {
    s.turn(profile([[0.98 * U, 0], [1.08 * U, 0.014], [1.03 * U, 0.055], [0.62 * U, 0.078], [0, 0.08]]), 24, 6, { paint: (_u, v) => (v < 0.3 ? 0xd9b25a : HAT_TINT.post), stuff: 'cloth', bone: BONE.hat, dye: (_u, v) => (v < 0.3 ? 0 : DYE.hat) });
    s.sheet((u, v) => { const a = (u - 0.5) * 1.8, r = (1.01 + 0.53 * v * Math.cos(a)) * U; return [Math.sin(a) * r, 0.008 - 0.02 * v, Math.cos(a) * r]; }, 12, 3, { paint: 0x1f2c48, stuff: 'leather', bone: BONE.hat, double: true });
  },
  // Tied behind, dots all over.
  kerchief(s) {
    const cloth = (paint: Skin['paint']): Skin => ({ paint, stuff: 'cloth', bone: BONE.hat, dye: DYE.hat });
    s.turn(profile([[1.0 * U, -0.03], [1.09 * U, -0.022], [1.08 * U, 0.02], [0.9 * U, 0.062], [0.4 * U, 0.09], [0, 0.092]]), 26, 9, cloth((u, v) => (v < 0.16 ? 0x8f2f22 : (Math.round(u * 26) % 3 === 0 && Math.round(v * 9) % 3 === 0 ? 0xf0dcb4 : HAT_TINT.kerchief))));
    s.ball([0, -0.012, -1.12 * U], [0.02, 0.017, 0.014], cloth(HAT_TINT.kerchief), 7);
    for (const side of [-1, 1]) s.sheet((u, v) => [side * (0.005 + 0.05 * v) + (u - 0.5) * 0.045 * (0.5 + v), -0.012 - 0.09 * v, -1.13 * U - 0.03 * Math.sin(v * 2.4)], 2, 4, { ...cloth(0x9f3527), double: true });
  },
};
export const HAT_UNIT = U;

/** What is on a back, drawn from the point where it rests, behind the shoulders. */
export const PACKS: Record<Pack, (s: Sculpt) => void> = {
  hod(s) {
    s.sheet((u, v) => { const t = u * Math.PI * 2, r = 0.105 + 0.055 * v; return [Math.sin(t) * r * 1.15, -0.2 + 0.27 * v, -0.13 + Math.cos(t) * r * 0.86]; }, 22, 7, { paint: (u, v) => mix(0xb98645, 0x7f5526, (Math.round(u * 22) + Math.round(v * 7)) % 2 ? 0.75 : 0.1), stuff: 'straw', bone: BONE.pack, double: true });
    for (let k = 0; k < 7; k++) s.ball([Math.sin(k * 0.9) * 0.1 * (k ? 1 : 0), 0.075 + 0.014 * (k % 2), -0.13 + Math.cos(k * 0.9) * 0.07 * (k ? 1 : 0)], [0.062, 0.055, 0.058], { paint: [0xcf3a24, 0xd98a30, 0x7f9a48, 0xe0b04a][k % 4], stuff: 'gloss', bone: BONE.pack }, 8);
  },
  roll(s) { s.tube([[-0.23, 0, -0.07], [0.23, 0, -0.07]], 0.068, { paint: (_u, v) => (Math.abs(v - 0.5) > 0.42 ? 0xe8d9b4 : Math.abs(Math.abs(v - 0.5) - 0.26) < 0.05 ? 0x6a4128 : 0xa3352a), stuff: 'cloth', bone: BONE.pack }, 12, 12); for (const x of [-1, 1]) s.ball([x * 0.23, 0, -0.07], [0.008, 0.067, 0.067], { paint: 0xd8c08c, stuff: 'cloth', bone: BONE.pack }, 12); },
};
