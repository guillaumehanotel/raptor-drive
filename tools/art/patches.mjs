// Colour of each named patch of patches.json: the median (paint chips and cracks do not weigh), in sRGB, linear and OKLCH,
// then how each patch of a material differs from its first: light kept, hue turned, chroma kept.
// "split" is one box holding both light and shadow of one matter: the median of its lightest and of its darkest fifth.
// node tools/art/patches.mjs [table.json] [--boxes <out dir>]     --boxes also draws the patches, to check where they fall
import { readFile } from 'node:fs/promises'
import { basename } from 'node:path'
import sharp from 'sharp'
import { find, hex, linear, luminance, oklch, read, turn } from './color.mjs'

const args = process.argv.slice(2), at = args.indexOf('--boxes'), out = at < 0 ? null : args.splice(at, 2)[1]
const table = JSON.parse(await readFile(args[0] ?? new URL('patches.json', import.meta.url)))

const pixels = ({ data, width }, [x, y, w, h]) => {
  const list = []
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) list.push([...data.subarray((j * width + i) * 3, (j * width + i) * 3 + 3)])
  return list
}
const median = (list) => [0, 1, 2].map((c) => list.map((p) => p[c]).sort((a, b) => a - b)[list.length >> 1])

function split(picture, box) {
  const all = pixels(picture, box).map((p) => [...p, oklch(p)]), hue = oklch(median(all))[2]
  // A pattern painted on the cloth is another matter: only the hue of the region counts.
  const list = all.filter((p) => Math.abs(turn(hue, p[3][2])) < 28).sort((a, b) => a[3][0] - b[3][0]), fifth = Math.ceil(list.length / 5)
  return { light: median(list.slice(-fifth)), shadow: median(list.slice(0, fifth)) }
}

for (const [name, materials] of Object.entries(table)) {
  const picture = await read(name)
  console.log(`\n## ${basename(name)}\n| Matière | Où | sRGB | Linéaire | L C h | Lumière gardée | Teinte | Chroma |\n|---|---|---|---|---|---|---|---|`)
  for (const [material, patches] of Object.entries(materials)) {
    let first
    const colors = patches.split ? split(picture, patches.split) : Object.fromEntries(Object.entries(patches).map(([where, box]) => [where, median(pixels(picture, box))]))
    for (const [where, rgb] of Object.entries(colors)) {
      const [L, C, h] = oklch(rgb), Y = luminance(rgb)
      const versus = first ? `${(Y / first.Y).toFixed(2)} | ${turn(first.h, h).toFixed(0)}° | ×${(C / first.C).toFixed(2)}` : '| |'
      first ??= { Y, C, h }
      console.log(`| ${material} | ${where} | \`${hex(rgb)}\` | ${linear(rgb).map((v) => v.toFixed(3)).join(' ')} | ${L.toFixed(2)} ${C.toFixed(3)} ${h.toFixed(0)}° | ${versus} |`)
    }
  }
  if (!out) continue
  const boxes = Object.entries(materials).flatMap(([material, patches]) => Object.entries(patches).map(([where, [x, y, w, h]]) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#0ff" stroke-width="1.5"/><text x="${x}" y="${y - 3}">${material.slice(0, 9)}/${where[0]}</text>`))
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${picture.width}" height="${picture.height}"><g font-family="sans-serif" font-size="13" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke">${boxes.join('')}</g></svg>`
  await sharp(find(name)).composite([{ input: Buffer.from(svg) }]).png().toFile(`${out}/boxes-${basename(name, '.png')}.png`)
}
