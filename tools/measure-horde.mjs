// What a horde costs, one population against the other, in the built game on the small graphics chip (see gpu.mjs):
//   npm run build && node tools/measure-horde.mjs
// COUNTS="20 50 100", RUNS=3, KINDS="chiendent both" (or bestiary), CARD=1 for the real graphics card, SOFTWARE=1 to check the tool itself. Of 100 creatures, 60 are
// alive, as many as the game allows, and 40 are pictures of a horde. Each image is waited for: its time is the whole work, by
// the processor and the graphics chip.
import { chromium } from 'playwright';
import { preview } from 'vite';
import { launchOnCard } from './gpu.mjs';

const { env } = process, counts = (env.COUNTS ?? '20 50 100').split(' ').map(Number), runs = Number(env.RUNS ?? 3), KINDS = (env.KINDS ?? 'chiendent both').split(' ');
const median = (values) => [...values].sort((a, b) => a - b)[values.length >> 1];
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } }), url = server.resolvedUrls.local[0];
const browser = env.SOFTWARE ? await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }) : await launchOnCard({ integrated: !env.CARD, cores: Number(env.CORES) || 0 });
try {
  const pages = {};
  for (const kind of KINDS) {
    const page = pages[kind] = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
    await page.goto(`${url}?seed=123&hour=12&hostiles=${kind}`);
    await page.waitForFunction(() => window.__game?.zombies.loaded, null, { timeout: 90000 });
    await page.evaluate(() => { window.__game.renderer.setAnimationLoop(null); window.__game.menu.play(); window.__game.menu.update(0, 0, 12, 1); });
  }
  console.log(await pages[KINDS[0]].evaluate(() => { const gl = window.__game.renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'); return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '?'; }));
  const found = {};
  for (let run = 0; run < runs; run++) for (const count of counts) for (const kind of run % 2 ? [...KINDS].reverse() : KINDS) {
    await pages[kind].bringToFront();
    const one = await pages[kind].evaluate((count) => {
      const g = window.__game, z = g.zombies, { renderer, scene, camera, terrain, vehicle } = g, gl = renderer.getContext(), V = camera.position.constructor, pixel = new Uint8Array(4);
      z.clear(); z.spawnIn = 1e9;
      const { x: cx, z: cz } = vehicle.chassis.translation(), m = new (camera.matrix.constructor)(), alive = Math.min(60, count);
      const place = (k) => { const x = cx - 13.5 + (k % 10) * 3 + (k % 3) * 0.4, d = cz + 9 + Math.floor(k / 10) * 4; return new V(x, terrain.height(x, d), d); };
      const kindOf = (k) => (k % 3) - 1;
      for (let k = 0; k < alive; k++) { const w = z.spawn(place(k), z.pick(kindOf(k), k, z.from())); w.phase = (k * 0.37) % 1; }
      camera.position.set(cx, terrain.height(cx, cz) + 4, cz - 1);
      camera.lookAt(cx, terrain.height(cx, cz + 25) + 0.5, cz + 25);
      camera.updateMatrixWorld();
      const times = [], work = [];
      let calls = 0, triangles = 0;
      for (let i = 0; i < 80; i++) {
        const start = performance.now();
        z.before(vehicle); g.world.step(); z.step(vehicle, g.dirt, 1 / 60);
        for (let k = alive; k < count; k++) { const p = place(k); m.makeRotationY(Math.PI).setPosition(p.x, p.y, p.z); z.figure(kindOf(k), m, 'chase', i / 60 + k * 0.37, k, 3); }
        z.group.visible = true;
        z.draw(camera, 1 / 60);
        const drawn = performance.now();
        renderer.info.autoReset = false; renderer.info.reset();
        renderer.render(scene, camera);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); // waits for the graphics chip
        if (i >= 20) { times.push(performance.now() - start); work.push(drawn - start); }
        ({ calls, triangles } = renderer.info.render);
      }
      renderer.info.autoReset = true;
      const sorted = (list) => list.sort((a, b) => a - b), at = (list, share) => sorted(list)[Math.floor(share * (list.length - 1))];
      return { image: at(times, 0.5), slow: at(times, 0.95), work: at(work, 0.5), calls, triangles, alive: z.walkers.length };
    }, count);
    ((found[count] ??= {})[kind] ??= []).push(one);
  }
  if (env.SHOT) for (const kind of KINDS) await pages[kind].screenshot({ path: `${env.SHOT}/measure-${kind}.png` });
  for (const count of counts) for (const kind of KINDS) {
    const all = found[count][kind], of = (key) => median(all.map((one) => one[key]));
    console.log(`${String(count).padStart(3)} ${kind.padEnd(9)} image ${of('image').toFixed(1)} ms (${all.map((one) => one.image.toFixed(1)).join(' / ')}), 95 % sous ${of('slow').toFixed(1)}, calcul ${of('work').toFixed(2)} ms, ${of('calls')} dessins, ${Math.round(of('triangles') / 1000)} k triangles, ${of('alive')} vivantes`);
  }
} finally { await browser.close(); await server.close(); }
process.exit(0);
