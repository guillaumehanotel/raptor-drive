// The light shader of the ground must draw the same picture as the whole one: the game is stopped on a frame, drawn with
// each, and the pixels are compared. About a minute.
//
//   DIST=dist OUT=somewhere node tools/check-lean-ground.mjs ["x,z,heading,hour …"]
//
// OUT keeps both pictures of each place.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { preview } from 'vite';
import { launchOnCard } from './gpu.mjs';

const env = process.env, spots = (process.argv[2] || '415,1854,32,16.6 7645,-6496,19,16.6 7592,-1835,120,16.6 -2198,4679,35,12 10561,6178,80,14 -10729,-2021,153,10').trim().split(/\s+/).map((s) => s.split(',').map(Number));
const server = await preview({ logLevel: 'error', build: { outDir: env.DIST || 'dist' }, preview: { host: '127.0.0.1', port: 0 } });
const browser = await launchOnCard();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errors = [];
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (/Shader Error|GL_INVALID/.test(m.text())) errors.push(m.text().slice(0, 600)); });
  await page.addInitScript(() => localStorage.setItem('raptor-drive:zombies', 'off'));
  await page.goto(`${server.resolvedUrls.local[0]}?seed=177&gen=5&look=contrast&event=none&${env.QUERY || ''}`);
  await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'));
  await page.evaluate(() => { const g = window.__game; g.menu.play(); g.menu.update(0, 0, g.daylight.hour, 10); });
  await page.waitForFunction(() => window.__game.terrain.materials.lean);
  for (const [n, [x, z, heading, hour]] of spots.entries()) {
    const seen = await page.evaluate(async ({ x, z, heading, hour }) => {
      const g = window.__game, { terrain, vehicle, renderer, scene, camera } = g, a = heading * Math.PI / 360;
      const move = () => {
        vehicle.chassis.setTranslation({ x, y: terrain.height(x, z) + 1.2, z }, true);
        vehicle.chassis.setRotation({ x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }, true);
        vehicle.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true);
      };
      move();
      const ready = terrain.ready(1200), hold = setInterval(move, 50);
      await ready;
      g.daylight.hour = hour;
      await new Promise((done) => { setTimeout(done, 2500); });
      clearInterval(hold);
      renderer.setAnimationLoop(null);
      const { materials } = terrain, lean = materials.lean, gl = renderer.getContext();
      const draw = (sets) => {
        materials.lean = sets;
        terrain.aim(camera);
        renderer.setRenderTarget(null);
        renderer.render(scene, camera);
        const { drawingBufferWidth: w, drawingBufferHeight: h } = gl, pixels = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        let light = 0;
        scene.traverseVisible((o) => { if (o.isMesh && String(o.material.customProgramCacheKey?.()).endsWith('-lean')) light++; });
        return { pixels, light, url: renderer.domElement.toDataURL('image/png') };
      };
      draw(lean);
      const one = draw(lean), two = draw(null), same = draw(null);
      materials.lean = lean;
      const gap = (a, b) => {
        let worst = 0, over = 0;
        for (let i = 0; i < a.length; i += 4) {
          const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]));
          worst = Math.max(worst, d);
          if (d > 2) over++;
        }
        return { worst, over: over / (a.length / 4) };
      };
      renderer.setAnimationLoop(g.frame);
      return { light: one.light, gap: gap(one.pixels, two.pixels), noise: gap(two.pixels, same.pixels), pictures: [one.url, two.url] };
    }, { x, z, heading, hour });
    if (env.OUT) {
      await mkdir(env.OUT, { recursive: true });
      for (const [k, url] of seen.pictures.entries()) await writeFile(`${env.OUT}/${n + 1}-${k ? 'whole' : 'lean'}.png`, Buffer.from(url.split(',')[1], 'base64'));
    }
    console.log(`${x}, ${z} at ${hour} h: ${seen.light} squares of light ground, ${(100 * seen.gap.over).toFixed(3)} % of the pixels differ by more than 2/255, ${seen.gap.worst} at worst (the same shader twice: ${(100 * seen.noise.over).toFixed(3)} %)`);
    assert.ok(seen.light > 0, 'the light ground is not in use here: nothing was compared');
    assert.ok(seen.gap.over - seen.noise.over < 0.001, `the light ground draws another picture at ${x}, ${z}`);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close().catch(() => {});
  await server.close();
}
