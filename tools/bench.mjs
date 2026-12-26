// Run against the same production bundle for every variant. Install Chromium with npx playwright install chromium.
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { mkdir, writeFile } from 'node:fs/promises';
import { launchOnCard } from './gpu.mjs';

const env = process.env;
const list = (key, defaults) => (env[key] || defaults).trim().split(/\s+/);
const runs = Number(env.RUNS || 3);
const dir = env.OUT || 'bench-results';
const variants = list('VARIANTS', 'reference default');
const scenarios = list('SCENES', 'dunes cliffs salt drive cabin sunset night storm');
const scales = list('SCALES', '1 0.75 0.5');
const viewport = { width: Number(env.WIDTH || 1920), height: Number(env.HEIGHT || 1080) };
assert(Number.isInteger(runs) && runs > 0, 'RUNS must be a positive integer');
assert(scales.every(scale => ['1', '0.75', '0.5'].includes(scale)), 'Invalid SCALES');
for (const key of ['FRAMES', 'WARMUP']) if (env[key]) {
  const count = Number(env[key]);
  assert(Number.isInteger(count) && count > 0 && count <= 36000, 'Invalid ' + key);
}
const results = [];
const captures = new Map();

// Compare the same simulation tick without the HUD. A small global difference
// still warrants inspecting detail, especially distant edges and the horizon.
async function imageError(page, id, key) {
  const png = await page.screenshot({ style: 'body > :not(#scene) { visibility:hidden !important }', path: dir + '/' + id + '.png' });
  const rgb = await sharp(png).removeAlpha().raw().toBuffer();
  if (!captures.has(key)) captures.set(key, png);
  const first = await sharp(captures.get(key)).removeAlpha().raw().toBuffer();
  assert.equal(first.length, rgb.length);
  let error = 0;
  for (let i = 0; i < first.length; i++) error += Math.abs(first[i] - rgb[i]);
  return 100 * error / (255 * rgb.length);
}

await mkdir(dir, { recursive: true });
// DIST: another build, to compare two versions of the game. CARD=1: on the graphics card of the machine; with
// INTEGRATED=1 its small chip, with CORES=2 only that many processors (see gpu.mjs). QUERY: added to every address.
const server = await preview({ ...env.DIST && { build: { outDir: env.DIST } }, preview: { host: '127.0.0.1', port: 0 } });
const url = server.resolvedUrls.local[0];
let browser;
try {
  browser = env.CARD ? await launchOnCard({ integrated: Boolean(env.INTEGRATED), cores: Number(env.CORES || 0) }) : await chromium.launch({ headless: !env.HEADED, args: env.SOFTWARE ? ['--enable-unsafe-swiftshader'] : [] });
  for (const scene of scenarios) for (const scale of scales) for (let run = 1; run <= runs; run++) {
    for (const variant of variants) {
      const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => {
        if (m.type() === 'error' || /GL_INVALID|GL_FRAMEBUFFER|WebGL: INVALID/.test(m.text())) errors.push(m.text());
      });
      const params = new URLSearchParams({ bench: scene, scale, render: variant });
      if (env.QUERY) for (const [k, v] of new URLSearchParams(env.QUERY)) params.set(k, v);
      if (env.SEED) params.set('seed', env.SEED);
      if (env.FRAMES) params.set('frames', env.FRAMES);
      if (env.WARMUP) params.set('warmup', env.WARMUP);
      const id = [scene, scale, variant, run].join('-').replace(/[^a-zA-Z0-9.,-]/g, '_');
      console.log(id);
      await page.goto(url + '?' + params);
      await page.waitForFunction(() => window.__perf || document.querySelector('#loading-text')?.textContent.startsWith('Erreur'), null, { timeout: 600000 });
      const report = await page.evaluate(() => {
        if (!window.__perf) throw Error(document.querySelector('#loading-text').textContent);
        const gl = window.__game.renderer.getContext();
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        return { ...window.__perf, device: gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
          position: window.__game.vehicle.body.position.toArray() };
      });
      if (errors.length) throw Error(errors.join('\n'));
      assert.equal(report.bench.scene, scene);
      assert.equal(report.frames, Number(env.FRAMES || 1800));
      assert.equal(report.width, Math.floor(viewport.width * Number(scale)));
      assert.equal(report.height, Math.floor(viewport.height * Number(scale)));
      assert(report.frame > 0 && report.triangles > 0 && report.calls > 0);
      assert(report.frameMs.p50 <= report.frameMs.p95 && report.frameMs.p95 <= report.frameMs.p99);
      assert(report.position.every(Number.isFinite));
      if (run === 1) report.imageErrorPct = await imageError(page, id, scene + '-' + scale);
      await page.close();
      results.push({ scene, variant, run, ...report });
      console.log(report.device, report.frameMs, report.passes);
      await writeFile(dir + '/results.json', JSON.stringify(results, null, 2));
    }
  }
  const lines = [`# ${results[0].device}`, '', `${viewport.width}×${viewport.height} · ${runs} run(s) · ${results[0].frames} frames per run`, '',
    '| Scene | Scale | Variant | Draws | Triangles | Mean ms | p95 ms | p99 ms | GPU ms | Saved vs first (ms) | RGB MAE (%) |',
    '|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|'];
  for (const scene of scenarios) for (const scale of scales) {
    let baseline;
    for (const variant of variants) {
      const set = results.filter(r => r.scene === scene && String(r.scale) === scale && r.variant === variant);
      const mean = fn => set.reduce((a, r) => a + fn(r), 0) / set.length;
      const frame = mean(r => r.frame);
      const draws = Math.round(mean(r => r.calls));
      const triangles = Math.round(mean(r => r.triangles));
      baseline ??= frame;
      const gpu = set.every(r => r.gpu !== null) ? mean(r => r.gpu).toFixed(2) : '—';
      lines.push(`| ${scene} | ${scale} | ${variant} | ${draws} | ${triangles} | ${frame.toFixed(2)} | ${mean(r => r.frameMs.p95).toFixed(2)} | ${mean(r => r.frameMs.p99).toFixed(2)} | ${gpu} | ${(baseline-frame).toFixed(2)} | ${set[0].imageErrorPct.toFixed(3)} |`);
    }
  }
  await writeFile(dir + '/report.md', lines.join('\n') + '\n');
} finally {
  await browser?.close();
  await server.close();
}
