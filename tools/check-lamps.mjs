// Every lamp of a place must sit on something: node tools/check-lamps.mjs [kind…]
// Builds the real places with their models (no graphics card) and measures the gap between each lamp and the nearest surface.
import { chromium } from 'playwright';
import { createServer } from 'vite';

const only = process.argv.slice(2), MOST = 0.3; // m
const server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => { console.log('ERR', e.message); process.exitCode = 1; });
  await page.route('**/blank.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>x</title><ol id="loading-steps"></ol>' }));
  await page.goto(`${server.resolvedUrls.local[0]}blank.html`);
  const lamps = await page.evaluate(async (only) => {
    globalThis.MODELS = new Proxy({}, { get: () => ({ bytes: -1, hash: 'none' }) });
    const [S, M, K, L] = await Promise.all(['sites', 'site-models', 'kit', 'events/site-life'].map((f) => import(`/src/${f}.ts`)));
    await M.loadSiteModels(); await K.loadKit();
    if (!M.hasSiteModels() || !K.hasKit()) throw new Error('models not loaded');
    const out = [], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], clamp = (t) => Math.min(1, Math.max(0, t));
    // Nearest point of a triangle: inside it, or on one of its edges.
    const nearest = (p, a, b, c) => {
      const u = sub(b, a), v = sub(c, a), w = sub(p, a), uu = dot(u, u), uv = dot(u, v), vv = dot(v, v), wu = dot(w, u), wv = dot(w, v), D = uu * vv - uv * uv;
      if (D > 1e-12) { const s = (vv * wu - uv * wv) / D, t = (uu * wv - uv * wu) / D; if (s >= 0 && t >= 0 && s + t <= 1) return [0, 1, 2].map((k) => a[k] + s * u[k] + t * v[k]); }
      let best, least = Infinity;
      for (const [e, f] of [[a, b], [b, c], [c, a]]) { const g = sub(f, e), k = clamp(dot(sub(p, e), g) / (dot(g, g) || 1)), q = e.map((x, i) => x + g[i] * k), d = Math.hypot(...sub(p, q)); if (d < least) { least = d; best = q; } }
      return best;
    };
    for (const [kind, all] of Object.entries(L.LAMPS)) if (!only.length || only.includes(kind)) for (const seed of [11, 222, 3333]) {
      const { root, rotors } = S.buildSite({ kind, seed, x: 0, y: 0, z: 0, yaw: 0, pitch: 0 });
      root.updateMatrixWorld(true);
      const best = all.map(() => ({ gap: Infinity, at: null }));
      root.traverse((o) => {
        if (!o.isMesh || !o.geometry.attributes.position) return;
        for (let c = o; c.parent; c = c.parent) {
          if (c.parent.isLOD && c.parent.levels[0].object !== c) return;
          if (rotors.some((r) => r.object === c)) return; // blades and dishes move away
        }
        const from = o.geometry.attributes.position, index = o.geometry.index, v = o.position.clone();
        for (let n = 0; n < (o.isInstancedMesh ? o.count : 1); n++) {
          const m = o.matrixWorld.clone();
          if (o.isInstancedMesh) { const one = m.clone(); o.getMatrixAt(n, one); m.multiply(one); }
          const at = []; for (let i = 0; i < from.count; i++) { v.fromBufferAttribute(from, i).applyMatrix4(m); at.push([v.x, v.y, v.z]); }
          const count = index ? index.count : from.count;
          for (let t = 0; t < count; t += 3) {
            const [a, b, c] = [0, 1, 2].map((k) => at[index ? index.getX(t + k) : t + k]);
            all.forEach(([x, z, y], k) => {
              const g = best[k].gap; let far = false;
              const p = [x, y, z]; for (let e = 0; e < 3 && !far; e++) far = Math.min(a[e], b[e], c[e]) - p[e] > g || p[e] - Math.max(a[e], b[e], c[e]) > g;
              if (far) return;
              const q = nearest(p, a, b, c), d = Math.hypot(...sub(p, q));
              if (d < g) best[k] = { gap: d, at: q };
            });
          }
        }
      });
      all.forEach(([x, z, y, what, , stand], k) => out.push({ kind, seed, k, what, stand: !!stand, lamp: [x, z, y], gap: best[k].gap, at: best[k].at?.map((c) => +c.toFixed(2)) }));
    }
    return out;
  }, only);
  let bad = 0;
  for (const { kind, seed, k, what, stand, lamp, gap, at } of lamps) {
    if (stand || gap <= MOST || (what === 'green' && lamp[2] < 0.6)) continue; // on their own mast, or on the ground
    bad++;
    console.log(`FLOATS ${kind} (seed ${seed}) lamp ${k} ${what} at ${lamp}: ${gap.toFixed(2)} m from ${at && [at[0], at[2], at[1]]}`);
  }
  console.log(bad ? `${bad} lamp(s) float` : `Lamps OK (${lamps.length / 3} lamps, 3 variants)`);
  if (bad) process.exitCode = 1;
} finally { await browser.close(); await server.close(); }
