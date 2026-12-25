// Run with node tools/test-sites.mjs. How often each place comes up, and whether neighbours tell the same story.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
try {
  const { World } = await server.ssrLoadModule('/src/worldgen.ts');
  const { CLIMATES } = await server.ssrLoadModule('/src/atlas.ts');
  const { THEMES } = await server.ssrLoadModule('/src/themes.ts');
  const R = 5, all = {}, seen = new Set();
  let districts = 0, empty = 0, linked = 0, promised = 0, kept = 0;
  for (let seed = 0; seed < 12; seed++) {
    const world = new World(seed), { atlas } = world, count = {}, themes = {};
    let same = 0, pairs = 0;
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) {
      const { theme, stop, place, crossing } = atlas.programme(i, j);
      for (const kind of [stop, place, crossing]) if (kind) seen.add(kind);
      districts++;
      if (!place) empty++;
      else {
        if (place === 'pyramid') {
          const { x, z } = atlas.network.mesh.node(i, j);
          assert.equal(CLIMATES[world.climateAt(x, z)], 'Sahara', `seed ${seed}: pyramid out of the Sahara`);
        } else if (i || j || place !== world.opening?.kind) assert.ok(THEMES[theme].places.some(([kind]) => kind === place), `seed ${seed}: ${place} in a ${theme} district`);
        count[place] = (count[place] ?? 0) + 1;
        all[place] = (all[place] ?? 0) + 1;
      }
      themes[theme] = (themes[theme] ?? 0) + 1;
      if (i < R) { pairs++; same += theme === atlas.programme(i + 1, j).theme; }
    }
    assert.ok(atlas.programme(0, 0).place && atlas.programme(0, 0).stop, 'nowhere to go from the start');
    // What the programme promises is on the ground.
    const { network } = atlas, tracks = new Set();
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const { place } = atlas.programme(i, j), node = network.mesh.node(i, j), found = atlas.compound(node).sites.some((s) => s.kind !== 'interchange');
      if (place) { promised++; kept += found; }
      if (place && !i && !j) assert.ok(found, `seed ${seed}: no ${place} near the start`);
      for (const o of network.mesh.ring(node)) { const link = network.mesh.link(node, o); if (network.family(link) === 'link') tracks.add(link.key); }
    }
    linked += tracks.size;
    const share = (part, whole) => Math.round(100 * part / whole);
    console.log(`${CLIMATES[seed % 6]} ${seed}: same theme next door ${share(same, pairs)} % | ${Object.entries(themes).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t} ${share(n, (2 * R + 1) ** 2)} %`).join(', ')}`);
    assert.ok(same / pairs > 0.45, 'neighbours have nothing in common');
  }
  const places = districts - empty;
  console.log(Object.entries(all).sort((a, b) => b[1] - a[1]).map(([kind, n]) => `${kind} ${(100 * n / places).toFixed(1)}`).join(' | '));
  console.log(`${(100 * empty / districts).toFixed(0)} % of the districts have no main place, ${kept} of ${promised} promised around the starts are there, ${linked} tracks between places`);
  assert.ok(kept / promised > 0.85, 'too many places without room');
  assert.ok(all.ruins / places > 0.03 && all.ruins / places < 0.12, `ruined towns: ${(100 * all.ruins / places).toFixed(1)} %`);
  for (const [kind, n] of Object.entries(all)) assert.ok(n / places < 0.17, `${kind} everywhere: ${(100 * n / places).toFixed(1)} %`);
  assert.ok(all.pyramid > 0, 'no pyramid');
  assert.ok(empty / districts > 0.06 && empty / districts < 0.25, 'empty districts');
} finally {
  await server.close();
}
