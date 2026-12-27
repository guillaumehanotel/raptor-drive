import { smoothstep } from '../noise';
import { groundColor } from '../tones';
import type { Realm } from './index';

/** `relief`: the colours of the ground under a slanting light. `heights`: levels, by bands. */
export type Style = 'relief' | 'heights';
/** The sheet beyond the realm. sRGB 0..255. */
export const PAPER = [226, 206, 170] as const;
const SHADE = [74, 44, 62], WARM = [255, 238, 205], VIOLET = [132, 84, 138];
/** From the bottom of the basins to the summits, every 25 m. */
export const LEVELS: readonly (readonly [number, number, number])[] = [
  [61, 104, 110], [98, 140, 128], [158, 176, 138], [214, 200, 148], [226, 178, 112], [212, 142, 84], [184, 106, 70], [146, 78, 64], [112, 62, 66], [150, 120, 128], [226, 216, 214],
];
export const LEVEL = { from: -50, step: 25 };
const encode = Uint8ClampedArray.from({ length: 4096 }, (_, n) => 255 * (n / 4095) ** (1 / 2.2));

/** A square of the map, `size` points a side, `step` m apart, its first point at (x0, z0). Slow: 3 to 8 µs a point. */
export function paint(realm: Realm, x0: number, z0: number, step: number, size: number, style: Style, out = new Uint8ClampedArray(size * size * 4)): Uint8ClampedArray {
  const side = size + 1, height = new Float32Array(side * side), look = new Float32Array(side * side * 6), { border } = realm.world;
  for (let v = 0; v < side; v++) for (let u = 0; u < side; u++) {
    const k = v * side + u, x = x0 + u * step, z = z0 + v * step, d = border.distance(x, z);
    look[k * 6 + 5] = d;
    if (d < -2600) continue;
    const p = realm.at(x, z);
    height[k] = p.height;
    look.set([p.rock, p.salt, p.gravel, p.heat, p.mud], k * 6);
  }
  const relief = Math.min(2.6, 0.9 + step / 34), thin = step < 20;
  for (let v = 0; v < size; v++) for (let u = 0; u < size; u++) {
    const k = v * side + u, at = (v * size + u) * 4, d = look[k * 6 + 5], x = x0 + u * step, z = z0 + v * step;
    // The sheet comes back a little after the line: the limits are seen whole.
    const shown = smoothstep(-2500, -500, d);
    let r: number = PAPER[0], g: number = PAPER[1], b: number = PAPER[2];
    if (shown > 0) {
      const [rock, salt, gravel, heat, mud] = look.subarray(k * 6, k * 6 + 5), h = height[k];
      const nx = (h - height[k + 1]) * relief, nz = (h - height[k + side]) * relief, long = Math.hypot(nx, step, nz), light = (0.62 * step + 0.555 * (-nx - nz)) / long;
      let cr: number, cg: number, cb: number;
      if (style === 'heights') {
        const t = Math.max(0, Math.min(LEVELS.length - 1.001, (h - LEVEL.from) / LEVEL.step)), n = Math.floor(t), one = LEVELS[n], two = LEVELS[n + 1], f = smoothstep(0.35, 0.65, t - n);
        [cr, cg, cb] = [0, 1, 2].map((c) => one[c] + (two[c] - one[c]) * f);
      } else {
        const steep = Math.max(rock, smoothstep(0.86, 0.62, step / Math.hypot(h - height[k + 1], step, h - height[k + side]))), rgb = groundColor(steep, salt, gravel, heat, realm.biomesAt(x, z));
        [cr, cg, cb] = rgb.map((c) => encode[Math.min(4095, Math.round(c * 1.3 * 4095))]);
        // As watercolour on the sheet: paler than the ground, and more of its own colour.
        const grey = (cr + cg + cb) / 3;
        cr = (grey + (cr - grey) * 1.18) * 0.8 + PAPER[0] * 0.2; cg = (grey + (cg - grey) * 1.18) * 0.8 + PAPER[1] * 0.2; cb = (grey + (cb - grey) * 1.18) * 0.8 + PAPER[2] * 0.2;
        if (mud > 0) { const wet = Math.min(1, mud * 1.3); cr += (96 - cr) * wet * 0.6; cg += (112 - cg) * wet * 0.6; cb += (112 - cb) * wet * 0.6; } else if (mud < 0) { const dark = 1 + mud * 0.45; cr *= dark; cg *= dark; cb *= dark; }
        const sick = realm.corruption(x, z);
        if (sick > 0) { cr += (VIOLET[0] - cr) * sick * 0.5; cg += (VIOLET[1] - cg) * sick * 0.5; cb += (VIOLET[2] - cb) * sick * 0.5; }
      }
      // Violet shadows, warm lights: the plates of the project.
      const dark = smoothstep(0.62, 0.05, light) * 0.74, bright = smoothstep(0.62, 1, light) * 0.5;
      cr += (SHADE[0] - cr) * dark + (WARM[0] - cr) * bright * (1 - dark); cg += (SHADE[1] - cg) * dark + (WARM[1] - cg) * bright * (1 - dark); cb += (SHADE[2] - cb) * dark + (WARM[2] - cb) * bright * (1 - dark);
      const every = step < 6 ? 5 : 10, level = Math.floor(h / every), line = (thin || style === 'heights') && (level !== Math.floor(height[k + 1] / every) || level !== Math.floor(height[k + side] / every));
      if (line) { const ink = thin ? 0.2 : 0.1; cr += (70 - cr) * ink; cg += (42 - cg) * ink; cb += (40 - cb) * ink; }
      r += (cr - r) * shown; g += (cg - g) * shown; b += (cb - b) * shown;
    }
    out[at] = r; out[at + 1] = g; out[at + 2] = b; out[at + 3] = 255;
  }
  return out;
}
