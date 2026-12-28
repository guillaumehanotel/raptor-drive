// What a whole picture is made of, one column a picture: put a capture of the game beside an illustration and read the gap.
// node tools/art/stats.mjs <picture…> [--crop left,top,right,bottom]     fractions of the picture; --crop leaves out a panel of the interface
import { basename } from 'node:path'
import { luminance, oklch, quantile, read } from './color.mjs'

const args = process.argv.slice(2), at = args.indexOf('--crop')
const [left, top, right, bottom] = at < 0 ? [0, 0, 1, 1] : args.splice(at, 2)[1].split(',').map(Number)
const WIDTH = 1600 // every picture is brought to it: the relief is counted in pixels
const HUES = [['rouges et roses', 345, 38], ['terres et orangés', 38, 72], ['jaunes et ocres', 72, 100], ['verts', 100, 165], ['cuivre et eau', 165, 225], ['bleus', 225, 285], ['violets', 285, 345]]
const pct = (v) => `${(100 * v).toFixed(0)} %`

/** Box blur of a plane, by running sums. */
function blur(plane, w, h, r) {
  const pass = (from, n, m, step, jump) => {
    const to = new Float32Array(from.length)
    for (let k = 0; k < m; k++) {
      const o = k * jump, at = (i) => from[o + Math.min(n - 1, Math.max(0, i)) * step]
      let sum = 0
      for (let i = -r; i <= r; i++) sum += at(i)
      for (let i = 0; i < n; i++) { to[o + i * step] = sum / (2 * r + 1); sum += at(i + r + 1) - at(i - r) }
    }
    return to
  }
  return pass(pass(plane, w, h, 1, w), h, w, w, 1)
}

async function measure(name) {
  const { data, width, height } = await read(name, WIDTH)
  const x0 = Math.round(left * width), x1 = Math.round(right * width), y0 = Math.round(top * height), y1 = Math.round(bottom * height), w = x1 - x0, h = y1 - y0, n = w * h
  const L = new Float32Array(n), C = new Float32Array(n), Y = new Float32Array(n), H = new Float32Array(n)
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const o = ((y + y0) * width + x + x0) * 3, p = [data[o], data[o + 1], data[o + 2]]
    ;[L[i], C[i], H[i]] = oklch(p); Y[i] = luminance(p)
  }
  const rows = { '— Valeurs (clarté L, 0 à 1)': '' }
  const sorted = Float32Array.from(L).sort()
  rows['L au 5e centile'] = quantile(sorted, 0.05).toFixed(2)
  rows['L au 25e'] = quantile(sorted, 0.25).toFixed(2)
  rows['L médiane'] = quantile(sorted, 0.5).toFixed(2)
  rows['L au 75e'] = quantile(sorted, 0.75).toFixed(2)
  rows['L au 95e'] = quantile(sorted, 0.95).toFixed(2)
  const share = (test) => { let s = 0; for (let i = 0; i < n; i++) if (test(i)) s++; return s / n }
  rows['sombres, L < 0,35'] = pct(share((i) => L[i] < 0.35))
  rows['moyennes, 0,35 à 0,70'] = pct(share((i) => L[i] >= 0.35 && L[i] < 0.7))
  rows['claires, 0,70 à 0,92'] = pct(share((i) => L[i] >= 0.7 && L[i] < 0.92))
  rows['blanches, L > 0,92'] = pct(share((i) => L[i] >= 0.92))
  rows['— Saturation (chroma C)'] = ''
  const chroma = Float32Array.from(C).sort()
  rows['C médian'] = quantile(chroma, 0.5).toFixed(3)
  rows['C au 90e'] = quantile(chroma, 0.9).toFixed(3)
  rows['gris, C < 0,04'] = pct(share((i) => C[i] < 0.04))
  rows['sourds, 0,04 à 0,08'] = pct(share((i) => C[i] >= 0.04 && C[i] < 0.08))
  rows['francs, 0,08 à 0,14'] = pct(share((i) => C[i] >= 0.08 && C[i] < 0.14))
  rows['vifs, C > 0,14'] = pct(share((i) => C[i] >= 0.14))
  rows['— Familles (hors gris)'] = ''
  for (const [family, from, to] of HUES) rows[family] = pct(share((i) => C[i] >= 0.04 && (from < to ? H[i] >= from && H[i] < to : H[i] >= from || H[i] < to)))
  // Same picture read twice, by its darkest and its lightest third: is the shadow cooler than the light?
  const dark = quantile(sorted, 0.33), bright = quantile(sorted, 0.67)
  const cold = (test) => { let s = 0, m = 0; for (let i = 0; i < n; i++) if (test(i)) { m++; if (C[i] >= 0.02 && H[i] > 165 && H[i] < 350) s++ } return pct(s / m) }
  rows['froid dans le tiers sombre'] = cold((i) => L[i] < dark)
  rows['froid dans le tiers clair'] = cold((i) => L[i] > bright)
  // Relief: how much lightness moves at each scale. The median tile, so that one busy corner does not speak for the picture.
  rows['— Relief (écart de L ×1000, tuile médiane)'] = ''
  const bands = [[0, 1, 'grain, 1 à 3 px'], [2, 5, 'matière, 5 à 11 px'], [10, 20, 'objets, 20 à 40 px'], [40, 80, 'masses, 80 à 160 px']]
  const tiles = (plane, y0, y1) => {
    const list = [], T = 40
    for (let y = y0; y + T <= y1; y += T) for (let x = 0; x + T <= w; x += T) {
      let s = 0
      for (let j = y; j < y + T; j++) for (let i = x; i < x + T; i++) s += plane[j * w + i] ** 2
      list.push(Math.sqrt(s / T / T))
    }
    return list.sort((a, b) => a - b)
  }
  for (const [fine, coarse, label] of bands) {
    const a = fine ? blur(L, w, h, fine) : L, b = blur(L, w, h, coarse), d = a.map((v, i) => v - b[i])
    rows[label] = (1000 * quantile(tiles(d, 0, h), 0.5)).toFixed(0)
    if (coarse === 5) {
      rows['matière, tiers bas'] = (1000 * quantile(tiles(d, Math.round(h * 2 / 3), h), 0.5)).toFixed(0)
      const list = tiles(d, 0, h)
      rows['tuiles vides (matière < 8)'] = pct(list.filter((v) => v < 0.008).length / list.length)
    }
  }
  return rows
}

const columns = await Promise.all(args.map(measure))
console.log(`| Mesure | ${args.map((a) => basename(a, '.png').slice(0, 26)).join(' | ')} |\n|---|${args.map(() => '---').join('|')}|`)
for (const key of Object.keys(columns[0])) console.log(`| ${key} | ${columns.map((c) => c[key]).join(' | ')} |`)
