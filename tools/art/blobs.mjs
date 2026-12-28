// Share, number and size of the patches of one hue in a box: plaster chips, foliage, awnings.
// node tools/art/blobs.mjs <picture> <x,y,w,h | all> <hue from> <hue to> [min chroma=0.05] [min L=0] [max L=1]
import { oklch, read } from './color.mjs'

const [name, box, from, to, C0 = 0.05, L0 = 0, L1 = 1] = process.argv.slice(2)
const { data, width, height } = await read(name)
const [X, Y, W, H] = box === 'all' ? [0, 0, width, height] : box.split(',').map(Number)
const mask = new Uint8Array(W * H)
let count = 0
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const o = ((y + Y) * width + x + X) * 3, [L, C, h] = oklch([data[o], data[o + 1], data[o + 2]])
  if (C >= +C0 && L >= +L0 && L <= +L1 && h >= +from && h < +to) { mask[y * W + x] = 1; count++ }
}
const sizes = []
for (let i = 0; i < mask.length; i++) {
  if (!mask[i]) continue
  const stack = [i]; mask[i] = 0; let n = 0
  while (stack.length) {
    const k = stack.pop(), x = k % W; n++
    for (const j of [x && k - 1, x < W - 1 && k + 1, k - W, k + W]) if (j > 0 && mask[j]) { mask[j] = 0; stack.push(j) }
  }
  if (n >= 60) sizes.push(n)
}
sizes.sort((a, b) => b - a)
console.log(`${name} ${box}: ${(100 * count / (W * H)).toFixed(1)} % ; ${sizes.length} taches de plus de 60 px ; côtés (px) ${sizes.slice(0, 8).map((s) => Math.sqrt(s).toFixed(0)).join(' ')}`)
