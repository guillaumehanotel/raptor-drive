// Share, lightness, chroma and contrast of each plane of depth, from polygons drawn by hand (good to 3 % of the picture).
// The rest of the picture is the ground and the middle distance between the planes.
// node tools/art/layers.mjs
import { readFile } from 'node:fs/promises'
import sharp from 'sharp'
import { oklch, quantile, read } from './color.mjs'

console.log('| Image | Plan | Surface | L médiane | L du 10e au 90e | C médian |\n|---|---|---|---|---|---|')
for (const [name, planes] of Object.entries(JSON.parse(await readFile(new URL('layers.json', import.meta.url))))) {
  const { data, width, height } = await read(name)
  for (const [plane, polygons] of Object.entries(planes)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%"/>${polygons.map((p) => `<polygon fill="#fff" points="${p.join(' ')}"/>`).join('')}</svg>`
    const mask = await sharp(Buffer.from(svg)).greyscale().raw().toBuffer(), L = [], C = []
    for (let i = 0; i < mask.length; i++) if (mask[i] > 127) { const c = oklch([data[i * 3], data[i * 3 + 1], data[i * 3 + 2]]); L.push(c[0]); C.push(c[1]) }
    L.sort((a, b) => a - b); C.sort((a, b) => a - b)
    console.log(`| ${name} | ${plane} | ${(100 * L.length / mask.length).toFixed(0)} % | ${quantile(L, 0.5).toFixed(2)} | ${quantile(L, 0.1).toFixed(2)}–${quantile(L, 0.9).toFixed(2)} | ${quantile(C, 0.5).toFixed(3)} |`)
  }
}
