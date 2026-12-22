// Run with node tools/test-sites.mjs. How often each place comes up, and whether neighbours tell the same story.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
try {
  const { World } = await server.ssrLoadModule('/src/worldgen.ts');
  const { CLIMATES } = await server.ssrLoadModule('/src/atlas.ts');
  const { THEMES } = await server.ssrLoadModule('/src/themes.ts');
  const R = 5, all = {}, seen = new Set();
  let districts = 0, empty = 0, linked = 0;
  for (let seed = 0; seed < 12; seed++) {
    const { atlas } = new World(seed), count = {}, themes = {};
    let same = 0, pairs = 0;
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) {
      const { theme, stop, place, crossing } = atlas.programme(i, j);
      for (const kind of [stop, place, crossing]) if (kind) seen.add(kind);
      districts++;
      if (!place) empty++;
      else {
        assert.ok(THEMES[theme].places.some(([kind]) => kind === place), `seed ${seed}: ${place} in a ${theme} district`);
        count[place] = (count[place] ?? 0) + 1;
        all[place] = (all[place] ?? 0) + 1;
      }
      themes[theme] = (themes[theme] ?? 0) + 1;
      if (i < R) { pairs++; same += theme === atlas.programme(i + 1, j).theme; }
    }
    assert.ok(atlas.programme(0, 0).place && atlas.programme(0, 0).stop, 'nowhere to go from the start');
    // What the programme promises is on the ground.
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const { place } = atlas.programme(i, j), { sites, segments } = atlas.district(i, j);
      if (place) assert.ok(sites.some((s) => s.kind === place), `seed ${seed}: no ${place} in ${i},${j}`);
      linked += segments.some((s) => s.way.startsWith('link'));
    }
    const share = (part, whole) => Math.round(100 * part / whole);
    console.log(`${CLIMATES[seed % 6]} ${seed}: same theme next door ${share(same, pairs)} % | ${Object.entries(themes).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t} ${share(n, (2 * R + 1) ** 2)} %`).join(', ')}`);
    assert.ok(same / pairs > 0.45, 'neighbours have nothing in common');
  }
  const places = districts - empty;
  console.log(Object.entries(all).sort((a, b) => b[1] - a[1]).map(([kind, n]) => `${kind} ${(100 * n / places).toFixed(1)}`).join(' | '));
  console.log(`${(100 * empty / districts).toFixed(0)} % of the districts have no main place, ${linked} of ${12 * 9} around the starts have a track to the next one`);
  assert.ok(all.ruins / places > 0.03 && all.ruins / places < 0.12, `ruined towns: ${(100 * all.ruins / places).toFixed(1)} %`);
  for (const [kind, n] of Object.entries(all)) assert.ok(n / places < 0.17, `${kind} everywhere: ${(100 * n / places).toFixed(1)} %`);
  assert.ok(empty / districts > 0.06 && empty / districts < 0.25, 'empty districts');
} finally {
  await server.close();
}
