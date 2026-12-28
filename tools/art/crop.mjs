// A piece of a picture enlarged under a grid labelled in pixels of the source, to read sizes off it by eye.
// node tools/art/crop.mjs <picture> <x,y,w,h> <out.png> [step=50]
import sharp from 'sharp'
import { find } from './color.mjs'

const [name, box, out, step = '50'] = process.argv.slice(2)
const [x, y, w, h] = box.split(',').map(Number), s = 1400 / w, every = +step
let lines = ''
for (let i = Math.ceil(x / every) * every; i < x + w; i += every)
  lines += `<path d="M${(i - x) * s} 0V${h * s}"/><text x="${(i - x) * s + 3}" y="14">${i}</text>`
for (let i = Math.ceil(y / every) * every; i < y + h; i += every)
  lines += `<path d="M0 ${(i - y) * s}H${w * s}"/><text x="3" y="${(i - y) * s - 3}">${i}</text>`
const grid = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w * s)}" height="${Math.round(h * s)}"><g stroke="#fff" stroke-opacity=".45" font-family="monospace" font-size="15" fill="#fff"><style>text{stroke:#000;stroke-opacity:1;stroke-width:3;paint-order:stroke}</style>${lines}</g></svg>`
await sharp(find(name)).extract({ left: x, top: y, width: w, height: h }).resize({ width: Math.round(w * s), height: Math.round(h * s), fit: 'fill' })
  .composite([{ input: Buffer.from(grid) }]).png().toFile(out)
