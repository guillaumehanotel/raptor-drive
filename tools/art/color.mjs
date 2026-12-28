// What the art tools share: reading a picture, and the two spaces the measures are made in.
// Linear is what a three.js material wants; OKLCH is where "same hue, half the light" reads as one number.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const REFERENCES = join(fileURLToPath(new URL('../..', import.meta.url)), 'docs/villes-vegetales')

/** A path, or the bare name of a reference: "la-corolle-boulangerie". */
export const find = (name) => existsSync(name) ? name : join(REFERENCES, name.endsWith('.png') ? name : `${name}.png`)

export async function read(name, width) {
  let image = sharp(find(name)).removeAlpha().toColourspace('srgb')
  if (width) image = image.resize({ width })
  const { data, info } = await image.raw().toBuffer({ resolveWithObject: true })
  return { data, width: info.width, height: info.height }
}

const LINEAR = Float32Array.from({ length: 256 }, (_, i) => (i /= 255) <= 0.04045 ? i / 12.92 : ((i + 0.055) / 1.055) ** 2.4)
export const linear = (rgb) => rgb.map((v) => LINEAR[Math.round(v)])
export const luminance = ([r, g, b]) => 0.2126 * LINEAR[r] + 0.7152 * LINEAR[g] + 0.0722 * LINEAR[b]
export const hex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')

/** Lightness 0..1, chroma 0..0.37, hue in degrees (0 pink, 30 red, 70 orange, 105 yellow, 145 green, 195 cyan, 260 blue). */
export function oklch([R, G, B]) {
  const r = LINEAR[Math.round(R)], g = LINEAR[Math.round(G)], b = LINEAR[Math.round(B)]
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const Z = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return [L, Math.hypot(A, Z), (Math.atan2(Z, A) * 180 / Math.PI + 360) % 360]
}

/** Shortest way round from one hue to another, signed. */
export const turn = (from, to) => ((to - from + 540) % 360) - 180

export const quantile = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))]
