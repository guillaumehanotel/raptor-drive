// The works of Gilbert: what is drawn and written (no picture), then every work built, left alone and hit in the real game.
// After npm run build: node tools/test-gilbert.mjs [work…]
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer, preview } from 'vite';

const vite = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
const { BOARDS, draw, DRIVES_AT, FRESH, left, noteFor, recall, SETS, USUAL, verdict, wrecked } = await vite.ssrLoadModule('/src/gilbert/catalogue.ts');
await vite.close();
{
  let memory = recall(null);
  assert.deepEqual(memory, FRESH);
  assert.deepEqual(recall('{"destroyed":-3,"seen":"x"}'), FRESH);
  const seen = [], middling = () => 0.5; // never a rare one
  for (let i = 0; i < USUAL.length * 3; i++) {
    const next = draw(memory, i % 2 ? middling : () => 0.99);
    if (!i) assert.equal(next.drawn.id, 'crates', 'the first one is the pyramid');
    seen.push(next.drawn.id);
    memory = next.memory;
  }
  for (let round = 0; round < 3; round++) assert.equal(new Set(seen.slice(round * USUAL.length, (round + 1) * USUAL.length)).size, USUAL.length, 'none comes back before all have been seen');
  assert.ok(seen.every((id, i) => id !== seen[i - 1]), 'never twice in a row');

  const count = {}, N = 100000;
  let seed = 7;
  const roll = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < N; i++) { const { id } = draw({ destroyed: 3, row: 0, seen: ['crates'] }, roll).drawn; count[id] = (count[id] ?? 0) + 1; }
  for (const [id, share] of Object.entries({ 'five-hundred': 0.05, gold: 0.03, tiny: 0.02, runaway: 0.02, inverted: 0.01, early: 0.01, giant: 0.005, sick: 0.005 })) assert.ok(Math.abs(count[id] / N - share) < 0.004, `${id}: ${count[id] / N}`);

  for (const [n, start] of [[0, 'Merci'], [1, 'Je viens'], [2, 'Encore'], [3, 'Vous'], [4, 'Vous'], [5, 'J’ai posé'], [7, 'J’ai prévenu'], [10, 'La direction'], [15, 'J’ai demandé'], [20, 'Mutation'], [25, 'J’ai mis du béton'], [30, 'Je vous'], [49, 'Je vous'], [50, 'Aujourd’hui']]) assert.ok(noteFor(n).startsWith(start), `${n}: ${noteFor(n)}`);
  assert.equal(draw({ destroyed: 25, row: 1, seen: ['wall'] }, () => 0.5).drawn.reinforced, 'concrete');
  assert.equal(draw({ destroyed: 6, row: 5, seen: ['wall'] }, () => 0.5).drawn.reinforced, 'straps');
  assert.equal(draw({ destroyed: DRIVES_AT, row: 1, seen: ['wall'] }, () => 0.001).drawn.id, 'crates');
  assert.equal(left(wrecked(FRESH)).row, 0);
  for (const id of SETS) { assert.ok(BOARDS[id].length, id); assert.ok(verdict({ id }, 12).every((line) => line && !/undefined|NaN/.test(line)), id); }
  assert.deepEqual(verdict({ id: 'bowling' }, 10), ['Strike !']);
  assert.match(verdict({ id: 'bottles' }, 55)[0], /5,50/);
  console.log('Words and draws OK');
}

const asked = process.argv.slice(2), all = [...SETS.map((id) => ({ id })), { id: 'crates', reinforced: 'straps' }, { id: 'crates', reinforced: 'concrete' }, { id: 'crates', destroyed: DRIVES_AT }].filter(({ id }) => !asked.length || asked.includes(id));
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } }), PAGES = Math.min(3, all.length);
let bad = 0;
await Promise.all(Array.from({ length: PAGES }, async (_, turn) => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 160, height: 90 } }), errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${server.resolvedUrls.local[0]}?seed=${[42, 7, 1234][turn]}&hour=12`);
    await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 90000 });
    for (const drawn of all.filter((_, k) => k % PAGES === turn)) {
      const out = await page.evaluate(async (what) => {
        const g = window.__game, { gilbert, vehicle, world, debris, props } = g, DT = 1 / 60;
        g.renderer.setAnimationLoop(null);
        gilbert.forget();
        if (what.destroyed) gilbert.remember(what.destroyed);
        gilbert.show(what);
        const { pile } = gilbert, spent = [], middle = gilbert.at(0, 0, 0), said = [];
        gilbert.say = (lines) => said.push(lines.join(' / '));
        let steps = 0;
        const step = (throttle) => {
          if (steps++ % 15 === 0) { const { x, z } = vehicle.chassis.translation(); g.terrain.follow(x, z); g.props.update(x, z); }
          vehicle.update({ throttle, reverse: 0, steer: 0, handbrake: !throttle }, DT);
          const start = performance.now();
          world.step(g.ears.events);
          vehicle.capture();
          debris.capture(vehicle.chassis.translation().x, vehicle.chassis.translation().z);
          gilbert.step(vehicle, 99, true, DT);
          spent.push(performance.now() - start);
          vehicle.sync(1);
        };
        vehicle.travel(0, 0);
        const sway = Math.max(...pile.pieces.map(({ at, home }) => at.distanceTo(home)));
        for (let t = 0; t < 1; t += DT) step(0);
        const alone = { fallen: pile.fallen(), wrecked: gilbert.wrecked }, quiet = spent.splice(0);
        // Straight into the middle of it, at 100 km/h.
        const from = what.id === 'dominoes' ? { x: pile.pieces[0].at.x, z: pile.pieces[0].at.z } : { x: middle.x + (what.id === 'museum' ? 2 : 0), z: middle.z }, back = what.id === 'inspection' ? 16 : 14;
        vehicle.travel(from.x, from.z - back);
        // The ground only has collisions once it is there: the loop of the game, which loads it, is stopped.
        const ready = g.terrain.ready(120), loading = setInterval(() => g.terrain.follow(from.x, from.z - 20), 8);
        await Promise.race([ready, new Promise((_, no) => setTimeout(() => no(new Error(`${what.id}: no ground`)), 20000))]).finally(() => clearInterval(loading));
        vehicle.chassis.setTranslation({ x: from.x, y: g.terrain.height(from.x, from.z - back) + 1.2, z: from.z - back }, true);
        vehicle.chassis.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
        vehicle.chassis.setLinvel({ x: 0, y: 0, z: 28 }, true);
        g.props.update(from.x, from.z); // the stones that were there have made room
        for (let t = 0; t < 7; t += DT) step(t < 2 ? 0.5 : 0);
        for (let t = 0; t < 4 && what.id === 'dominoes'; t += DT) step(0);
        const p = vehicle.chassis.translation(), track = [from.x, from.z, p.x, p.y - g.terrain.height(p.x, p.z), p.z].map((n) => Math.round(n * 10) / 10), low = pile.pieces.filter(({ at, gone, body }) => body && !gone && at.y < g.terrain.height(at.x, at.z) - 1.5).length;
        spent.sort((a, b) => a - b);
        const fallen = pile.fallen(), pieces = pile.pieces.length;
        return { track, pieces, alone, sway, fallen, wrecked: gilbert.wrecked > 0, said, low, nan: !Number.isFinite(p.x + p.y + p.z), quiet: quiet.sort((a, b) => a - b)[quiet.length >> 1], p50: spent[spent.length >> 1], p95: spent[Math.floor(spent.length * 0.95)], worst: spent.at(-1), destroyed: gilbert.destroyed, props: !!props };
      }, drawn);
      const problems = [];
      if (out.alone.fallen) problems.push(`${out.alone.fallen} fell by themselves`);
      if (out.alone.wrecked >= 0 && !drawn.destroyed) problems.push('wrecked by itself');
      if (!out.wrecked) problems.push('not wrecked');
      if (out.said.length !== 1) problems.push(`said ${JSON.stringify(out.said)}`);
      if (out.nan) problems.push('lost truck');
      if (out.low > out.pieces * 0.03) problems.push(`${out.low} pieces under the ground`);
      if (problems.length) bad++;
      const ms = (n) => n.toFixed(1);
      console.log(`${problems.length ? 'FAIL' : 'ok  '} ${`${drawn.id}${drawn.reinforced ? ` ${drawn.reinforced}` : ''}${drawn.destroyed ? ` ${drawn.destroyed}` : ''}`.padEnd(18)} ${String(out.fallen).padStart(3)}/${String(out.pieces).padEnd(3)} at rest ${ms(out.quiet)} ms, hit p50 ${ms(out.p50)} p95 ${ms(out.p95)} max ${ms(out.worst)}  « ${out.said.join(' » « ')} » ${problems.join(', ')}${problems.length ? ` ${out.track}` : ''}`);
    }
    if (errors.length) { bad++; console.log('page errors', [...new Set(errors)]); }
  } finally { await browser.close(); }
}));
await server.close();
console.log(bad ? `${bad} FAILED` : 'Gilbert OK');
process.exit(bad ? 1 : 0);
