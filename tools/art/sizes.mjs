// Real sizes of what an illustration shows, with Pete as the ruler. On flat ground the scale at a row is proportional to its
// distance under the horizon; `horizon` was fitted on residents standing at several depths. An item is [row where it stands, pixels].
// node tools/art/sizes.mjs     good to about 15 %: the contact row of what hangs on a wall is an estimate
import { readFile } from 'node:fs/promises'

const PETE = 1.389 // m, boots to the top of the hat: extras of pete-walking.glb
for (const [name, { horizon, foot, pete, items }] of Object.entries(JSON.parse(await readFile(new URL('sizes.json', import.meta.url))))) {
  const perRow = pete / PETE / (foot - horizon)
  console.log(`\n## ${name}: caméra à ${(1 / perRow).toFixed(2)} m du sol, Pete = ${(pete / 9.41).toFixed(0)} % de la hauteur\n| Élément | m | en Pete |\n|---|---|---|`)
  for (const [item, [row, px]] of Object.entries(items)) {
    const m = px / perRow / (row - horizon)
    console.log(`| ${item} | ${m.toFixed(2)} | ${(m / PETE).toFixed(2)} |`)
  }
}
