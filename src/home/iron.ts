import * as THREE from 'three';
import { tinted } from '../architecture/clay/masonry';
import { box, ellipsoid, fuse, type Shape } from '../architecture/clay/sdf';
import { curve, rectangle, type Builder, type Look, type P2, type P3 } from '../architecture/mesh';
import { HUE } from '../quarter/fittings';
import { lerp, TAU } from '../quarter/parts-a';

/** Colours of the house: lime gone yellow, his red, the straw of his hat, the green of his skin. */
export const TONE = { lime: 0xe6d2ab, room: 0xf1e4c8, dado: 0x8fa48a, red: 0xa83a2c, straw: [0xd2ac6a, 0xc79c5b, 0xb98a4e, 0xd9b878, 0xa9774a], skin: 0x6f8d52, deep: 0x4f6b3e, hair: 0x4b2d1f, sage: 0x8fa58d, linen: HUE.linen, sand: 0xc48d55, iron: 0x574a42, steel: 0x8f8a80, teal: 0x2f6a66, chevron: HUE.chevron } as const;
export const metal = (color: number, wear = 0.25): Look => ({ color, kind: 'metal', wear, ghost: true }), wood = (color: number = HUE.wood, wear = 0.18): Look => ({ color, kind: 'wood', wear, ghost: true }), cloth = (color: number, wear = 0.15): Look => ({ color, kind: 'cloth', wear, ghost: true }), paint = (color: number, wear = 0.1): Look => ({ color, kind: 'plain', wear, bevel: 0.004, ghost: true, front: true });

/** Sheets of iron over a curve, nailed one on the other, each from somewhere else. `form`: u around, v outward. */
export function sheets(b: Builder, form: (u: number, v: number) => P3, [cols, rows]: [number, number], { waves = 5, deep = 0.026, colors = TONE.straw as readonly number[], under = 0xb08a62, wear = 0.22, nv = 5, gone, own }: { waves?: number; deep?: number; colors?: readonly number[]; under?: number; wear?: number; nv?: number; gone?: (i: number, j: number) => boolean; own?: (i: number, j: number) => number | undefined } = {}): void {
  const n = waves * (b.far ? 2 : 4), a = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const special = own?.(i, j), flat = special !== undefined, dice = [b.between(-0.02, 0.05), b.between(0, 0.012), b.random(), b.random()], color = special ?? tinted(b, b.pick(colors), 0.09);
    if (gone?.(i, j)) continue;
    const u0 = (i - 0.045) / cols, u1 = (i + 1.045) / cols, v0 = (j - (j ? 0.07 : 0)) / rows, v1 = Math.min(1.03, (j + 1 + dice[0]) / rows), lift = 0.014 * ((i % 2) + (rows - j) * 0.9) + dice[1] + (flat ? 0.02 : 0), curl = dice[2] < 0.35 ? 0.05 : 0.012, look: Look = { color, kind: 'metal', wear: wear + dice[3] * 0.2 };
    b.sheet((u, v) => {
      const s = lerp(u1, u0, u), t = lerp(v0, v1, v), e = 0.004, at = form(s, t);
      a.set(...form(s + e, t)).sub(c.set(...form(s - e, t))); d.set(...form(s, Math.min(1, t + e))).sub(c.set(...form(s, t - e)));
      const up = d.cross(a).normalize(), rise = (flat ? 0 : deep * Math.sin(u * waves * TAU)) + lift + curl * Math.max(0, v - 0.75) ** 2 * 9 * u;
      return [at[0] + up.x * rise, at[1] + up.y * rise, at[2] + up.z * rise];
    }, n, nv, 0.014, look, { ...look, color: under, wear: 0.12 });
  }
}
/** A band of zigzags, `w` wide and `h` high, its lower left corner at the origin. */
export function zigzag(w: number, h: number, teeth: number, thick = 0.4): P2[] {
  const top: P2[] = [], low: P2[] = [];
  for (let k = 0; k <= teeth * 2; k++) { const x = (k / (teeth * 2)) * w, y = k % 2 ? h * (1 - thick) : 0; low.push([x, y]); top.push([x, y + h * thick]); }
  return [...low, ...top.reverse()];
}
/** His poncho, cut in two and made of boards: hinge at x = 0, the leaf toward +x, painted on both sides. Its top rises toward the middle. */
export function poncho(b: Builder, w: number, h: number, rise: number): void {
  const n = 9, top = (x: number) => h - rise * (1 - Math.sqrt(Math.max(0, 1 - (1 - x / w) ** 2)));
  for (let k = 0; k < n; k++) {
    const x0 = (k / n) * w + 0.006, x1 = ((k + 1) / n) * w - 0.006;
    b.slab([[x0, 0.07 + b.between(0, 0.03)], [x1, 0.07 + b.between(0, 0.03)], [x1, top(x1)], [x0, top(x0)]], 0.06, { color: tinted(b, TONE.red, 0.1), kind: 'wood', wear: b.between(0.1, 0.3), bevel: 0.012 });
  }
  for (const [z, turn] of [[0.061, 0], [-0.001, 1]] as const) b.at([turn ? w : 0, 0, z], turn * Math.PI, () => {
    for (const [y, tall, color, teeth] of [[0.32, 0.26, TONE.chevron, 5], [0.86, 0.34, TONE.linen, 4], [1.18, 0.34, TONE.teal, 4], [1.72, 0.26, TONE.chevron, 5]] as const) b.at([0.03, y, 0], 0, () => b.slab(zigzag(w - 0.06, tall, teeth, 0.42), 0.008, { ...paint(color, 0.22), kind: 'wood' }));
    for (const y of [0.24, 1.58]) b.at([w / 2, y, 0], 0, () => b.slab(rectangle(w - 0.05, 0.055), 0.008, { ...paint(TONE.linen, 0.22), kind: 'wood' }));
  });
  // Its fringe: ends of rope, which sweep the sand.
  for (let k = 0; k < 26; k++) { const x = ((k + 0.5) / 26) * w; b.tube([[x, 0.12, 0.03], [x + b.between(-0.02, 0.02), 0.03, 0.03 + b.between(-0.03, 0.03)]], 0.013, 5, { ...cloth(k % 3 ? TONE.chevron : TONE.linen), fine: true }); }
  for (const y of [0.4, h - rise - 0.35]) { b.at([0.32, y, 0.07], 0, () => b.slab(rectangle(0.66, 0.075, 0.03), 0.014, metal(TONE.iron))); b.at([0, y - 0.09, 0.03], 0, () => b.lathe([[0.045, 0], [0.045, 0.18], [0, 0.19]], 9, metal(TONE.iron))); }
}
/** A chain of capsules, as thick as `r` says along it: hair, horns, roots. */
export function strand(line: P3[], r: (t: number) => number, parts = 12): Shape {
  const path = curve(line, parts), list: Shape[] = [];
  for (let k = 0; k < path.length; k++) list.push(ellipsoid(r(k / (path.length - 1)), r(k / (path.length - 1)), r(k / (path.length - 1))).at(...path[k]));
  return fuse(0.03, ...list);
}
/** A plate from the road, embossed: a colour, a rim, marks that are no letters. */
export function plate(b: Builder, seed: number, w = 0.46, h = 0.2): void {
  const base = [0xe8dcc0, 0xd9a441, 0x3f6f7c, 0xa83a2c, 0x6d8a5a, 0xcdb383, 0x7d9aa0][seed % 7], ink = seed % 7 === 0 || seed % 7 === 5 || seed % 7 === 1 ? 0x4b2d1f : 0xefdfb8;
  b.slab(rectangle(w, h, 0.03), 0.01, { ...metal(base, 0.3), bevel: 0.004 });
  b.at([0, 0, 0.01], 0, () => b.slab(rectangle(w - 0.03, h - 0.03, 0.025), 0.005, paint(ink), [rectangle(w - 0.055, h - 0.055, 0.02)]));
  for (let k = 0; k < 4; k++) { const x = (k - 1.5) * w * 0.2, kind = (seed * 7 + k * 3) % 5, mark: P2[] = kind === 0 ? rectangle(0.018, h * 0.46) : kind === 1 ? Array.from({ length: 12 }, (_, n) => [Math.cos((n / 12) * TAU) * h * 0.2, Math.sin((n / 12) * TAU) * h * 0.2] as P2) : kind === 2 ? [[-h * 0.2, -h * 0.2], [h * 0.2, -h * 0.2], [0, h * 0.24]] : kind === 3 ? [[0, -h * 0.25], [h * 0.2, 0], [0, h * 0.25], [-h * 0.2, 0]] : rectangle(h * 0.36, 0.022); b.at([x, 0, 0.01], 0, () => b.slab(mark, 0.006, { ...paint(ink), fine: true })); }
}
export const lump = (w: number, h: number, d: number, seed: number, at: P3 = [0, 0, 0]): Shape => box(w, h, d, Math.min(w, h, d) * 0.3).at(...at).uneven(Math.min(w, h, d) * 0.08, Math.max(w, d) * 0.4, seed, 2);
