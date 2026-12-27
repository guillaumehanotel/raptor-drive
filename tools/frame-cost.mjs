// What each family of things costs the graphics card in one picture, and what a change in a shader would save: the game
// is stopped on a frame, which is then drawn over and over, whole and without each family in turn. Same place, same
// light, same clock of the chip: differences of 0.1 ms show, in half a minute, where two rides differ by 7 %.
//
//   DIST=bench-results/builds/x QUERY="seed=177&gen=5&look=contrast&hour=16" node tools/frame-cost.mjs
//
// DIST: the build to look at (dist). SCALE: resolution (0.5). ROUNDS: times each picture is drawn (12), by packs of 4.
// SCENE: one of the scenes of src/benchmark.ts (drive).
// TRY: a module that exports a list of { name, ground | sky | match, edit(fragment, vertex) } to try other shaders on the
// spot: `edit` returns the new fragment shader, or [fragment, vertex].
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { preview } from 'vite';
import { launchOnCard } from './gpu.mjs';

const env = process.env, rounds = Number(env.ROUNDS || 12);
const tries = env.TRY ? (await import(pathToFileURL(resolve(env.TRY)).href)).default : [];
const server = await preview({ logLevel: 'error', build: { outDir: env.DIST || 'dist' }, preview: { host: '127.0.0.1', port: 0 } });
const browser = await launchOnCard();
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  page.on('console', (m) => { if (/Shader Error|GL_INVALID/.test(m.text())) console.log(m.text().slice(0, 900)); });
  page.on('pageerror', (e) => console.log(e.message));
  const params = new URLSearchParams({ bench: env.SCENE || 'drive', scale: env.SCALE || '0.5', frames: '20', warmup: '40', render: 'no-zombies' });
  for (const [k, v] of new URLSearchParams(env.QUERY || 'seed=177&gen=5&look=contrast')) params.set(k, v);
  await page.goto(`${server.resolvedUrls.local[0]}?${params}`);
  await page.waitForFunction(() => window.__perf, null, { timeout: 120000 });
  const list = tries.map(({ name, ground, sky, match, edit }) => ({ name, match: ground ? '^ground-' : sky ? '^sky$' : match, edit: String(edit) }));
  const report = await page.evaluate(async ({ rounds, list }) => {
    const { renderer, scene, camera } = window.__game, gl = renderer.getContext(), timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    renderer.setAnimationLoop(null);
    const drawn = [];
    scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) drawn.push(o); });
    const keyOf = (m) => m.isShaderMaterial && m.fragmentShader?.includes('uZenith') && m.fragmentShader.includes('uCirrus') ? 'sky' : m.name?.startsWith('cover-') ? 'cover' : String(m.customProgramCacheKey?.() ?? '');
    const named = (o) => { const m = Array.isArray(o.material) ? o.material[0] : o.material; return m ? keyOf(m) : ''; };
    const family = (o) => { const key = named(o); return /^ground-/.test(key) ? 'ground' : key === 'sky' ? 'sky' : key === 'cover' ? 'cover' : /^props/.test(key) ? 'props' : 'the rest'; };
    const families = Map.groupBy(drawn.filter((o) => o.visible), family), cases = [{ name: 'whole', on() {}, off() {} }];
    for (const [name, meshes] of families) cases.push({ name: `no ${name}`, on() { for (const m of meshes) m.visible = false; }, off() { for (const m of meshes) m.visible = true; } });
    cases.push({ name: 'no shadows drawn', on() { renderer.shadowMap.autoUpdate = false; }, off() { renderer.shadowMap.autoUpdate = true; } });
    // Materials are drawn in the order they were made: a copy has to keep the place of its model, or it would be drawn
    // after what it hides, and pay for both.
    const place = new Map(), placed = (o) => place.get(o.material) ?? o.material.id;
    renderer.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || placed(a) - placed(b) || a.z - b.z || a.id - b.id);
    for (const { name, match, edit } of list) {
      const change = (0, eval)(`(${edit.replace(/^edit\s*\(/, 'function edit(')})`), wanted = new RegExp(match), made = new Map();
      const meshes = drawn.filter((o) => !Array.isArray(o.material) && wanted.test(named(o))), usual = meshes.map((m) => m.material);
      const apply = (shader) => { const out = change(shader.fragmentShader, shader.vertexShader); if (Array.isArray(out)) [shader.fragmentShader, shader.vertexShader] = out; else shader.fragmentShader = out; };
      const others = usual.map((from) => {
        let to = made.get(from);
        if (!to) {
          to = from.clone();
          place.set(to, from.id);
          // (The clone of a shader material copies its uniforms: they have to stay those of the game.)
          if (from.isShaderMaterial) { to.uniforms = from.uniforms; apply(to); }
          else {
            to.onBeforeCompile = (shader, r) => { from.onBeforeCompile(shader, r); apply(shader); };
            to.customProgramCacheKey = () => `${from.customProgramCacheKey()}~${name}`;
          }
          made.set(from, to);
        }
        return to;
      });
      cases.push({ name: `try ${name}`, on() { meshes.forEach((m, k) => { m.material = others[k]; }); }, off() { meshes.forEach((m, k) => { m.material = usual[k]; }); } });
    }
    const idle = () => new Promise((done) => { setTimeout(done, 0); });
    const time = async (one) => {
      one.on();
      const query = gl.createQuery();
      gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
      for (let k = 0; k < 4; k++) renderer.render(scene, camera);
      gl.endQuery(timer.TIME_ELAPSED_EXT);
      gl.flush();
      one.off();
      while (!gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) await idle();
      const ms = gl.getQueryParameter(query, gl.QUERY_RESULT) / 4e6;
      gl.deleteQuery(query);
      return ms;
    };
    for (const one of cases) await time(one); // shaders
    // Each against the whole picture drawn just before and just after: what the chip does of its clock cancels out.
    const costs = cases.map(() => []), whole = [];
    let before = await time(cases[0]);
    for (let round = 0; round < rounds; round++) for (let n = 1; n < cases.length; n++) {
      const ms = await time(cases[n]), after = await time(cases[0]);
      costs[n].push((before + after) / 2 - ms);
      whole.push(after);
      before = after;
    }
    const middle = (values) => { const s = [...values].sort((a, b) => a - b); return [s[s.length >> 1], (s[Math.floor(s.length * 0.75)] - s[Math.floor(s.length * 0.25)]) / 2]; };
    return { whole: middle(whole), saved: cases.slice(1).map((c, n) => [c.name, ...middle(costs[n + 1])]) };
  }, { rounds, list });
  console.log(`whole picture: ${report.whole[0].toFixed(2)} ± ${report.whole[1].toFixed(2)} ms`);
  for (const [name, ms, spread] of report.saved) console.log(`${name.padEnd(28)} ${ms.toFixed(2).padStart(6)} ± ${spread.toFixed(2)} ms saved`);
} finally {
  await browser.close().catch(() => {});
  await server.close();
}
