// Frame times between "Jouer" and the first seconds of driving, on the real GPU. Start Vite first.
//
//   node tools/check-departure.mjs [url] [--runs 5] [--case ready|early] [--gpu NVIDIA]
//
// ready: every vehicle is prepared before the click. early: click two seconds after the menu appears.
// Works on any version of the game: it only relies on window.__game and requestAnimationFrame.
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf('--' + name); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const runs = Number(flag('runs', 5)), only = flag('case', ''), gpu = flag('gpu', 'NVIDIA'), car = flag('car', 'ranger');
const base = args[0] ?? 'http://localhost:5173/';
const round = n => Math.round(n * 10) / 10;

const browser = await chromium.launch({
  args: ['--use-angle=gl', '--ignore-gpu-blocklist', '--enable-gpu'],
  env: { ...process.env, GALLIUM_DRIVER: 'd3d12', MESA_D3D12_DEFAULT_ADAPTER_NAME: gpu, LD_LIBRARY_PATH: '/usr/lib/wsl/lib' },
});
try {
  for (const scenario of only ? [only] : ['ready', 'early']) {
    const rows = [];
    for (let run = 0; run < runs; run++) {
      const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
      page.setDefaultTimeout(120000);
      page.on('pageerror', e => console.log('ERR', e.message));
      await page.addInitScript(id => {
        localStorage.setItem('raptor-drive:car', id);
        localStorage.setItem('raptor-drive:resolution', '1');
      }, car);
      await page.goto(`${base}?seed=123&hour=12`);
      await page.waitForFunction(() => window.__game?.menu);
      const load = await page.evaluate(() => Math.round(performance.now()));
      const renderer = await page.evaluate(() => {
        const gl = window.__game.renderer.getContext();
        return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
      });
      if (/swiftshader|llvmpipe/i.test(renderer)) throw new Error('Software rendering, the times would mean nothing: ' + renderer);
      if (!run) console.log(scenario, '·', renderer);
      if (scenario === 'ready') await page.waitForFunction(() => {
        const g = window.__game;
        return g.warming === undefined || (g.garage.size === 7 && !g.warming); // older versions prepare nothing
      });
      await page.waitForTimeout(2000);
      rows.push({ load, ...await page.evaluate(() => new Promise(resolve => {
        const g = window.__game, idle = [], frames = [];
        let last, begin = 0, control = 0;
        const tick = now => {
          if (last !== undefined) (begin ? frames : idle).push({ t: now - begin, ms: now - last });
          last = now;
          if (!begin && idle.length >= 60) { begin = now; g.menu.play(); }
          if (begin && !control && g.menu.started) control = now - begin;
          if (begin && now - begin > 5000) return resolve({ idle, frames, control });
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      })) });
      await page.close();
    }
    const stats = list => {
      const ms = list.map(f => f.ms).sort((a, b) => a - b), p = f => round(ms[Math.max(0, Math.ceil(ms.length * f) - 1)] ?? 0);
      return { p50: p(0.5), p95: p(0.95), max: p(1), over33: ms.filter(m => m > 34).length };
    };
    console.table(rows.map(({ load, idle, frames, control }) => {
      const move = stats(frames.filter(f => f.t <= control + 100)), drive = stats(frames.filter(f => f.t > control + 100));
      return { 'load ms': load, menu: stats(idle).p50, 'move p50': move.p50, 'move p95': move.p95, 'move max': move.max, 'move >33': move.over33,
        'drive p50': drive.p50, 'drive max': drive.max, 'control ms': Math.round(control),
        worst: [...frames].sort((a, b) => b.ms - a.ms).slice(0, 4).map(f => `${round(f.ms)}@${Math.round(f.t)}`).join(' ') };
    }));
  }
} finally { await browser.close(); }
