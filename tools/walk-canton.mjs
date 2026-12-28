// Pete walks into the finished places of the canton with the keys, from the road outside. Says where he is stuck, falls or meets a step.
//   ONLY=corolle node tools/lab-shots.mjs bench-results/canton/walk tools/walk-canton.mjs
export default async ({ open, page, shot }) => {
  await open('canton-lab&hour=16.4&mode=walk', 1500);
  for (const name of (process.env.ONLY ?? 'corolle,balcons,port').split(',')) {
    await page.evaluate(async (name) => {
      const { stage, canton, land, go, routes, street, PLACES } = window.__lab;
      // From 60 m before the gate to well inside.
      let way;
      if (name === 'corolle') { way = []; for (let s = -56; s <= 116; s += 4) { if (s >= 0) { const p = street.at(s); way.push([p.x, p.z]); } else { const road = land.roads.line('grande-route'), g = street.at(0); let k = 0, best = 1e9; for (let q = 0; q < road.long; q += 2) { const p = road.at(q), d = Math.hypot(p.x - g.x, p.z - g.z); if (d < best) { best = d; k = q; } } const p = road.at(k + s); way.push([p.x, p.z]); } } }
      else { const all = routes[name](), inside = all.findIndex(([, , pace]) => pace < 12); way = all.slice(inside - 15, inside + 45).map(([x, z]) => [x, z]); }
      const [a, b] = way, h = Math.atan2(b[0] - a[0], b[1] - a[1]);
      await go(a[0], a[1], h); await new Promise((r) => setTimeout(r, 1500));
      const y = Math.max(land.height(a[0], a[1]), stage.ground.deck(a[0], a[1], 1e4) ?? -1e9);
      stage.putPete(a[0], a[1], h, y);
      const trail = (window.__trail = { goal: 1, rows: [], step: 0, low: 0, done: false, frames: 0, start: performance.now(), town: 0 }), held = {};
      const hold = (code, on) => { if (!!held[code] !== on) { held[code] = on; dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true })); } };
      const count = () => { trail.frames++; if (!trail.done) requestAnimationFrame(count); }; requestAnimationFrame(count);
      let before = null, still = 0;
      const timer = setInterval(() => {
        const at = stage.hero.position, goal = way[trail.goal], end = () => { trail.done = true; trail.time = performance.now() - trail.start; for (const code of ['KeyW', 'ShiftLeft']) hold(code, false); clearInterval(timer); };
        if (!goal) return end();
        const dx = goal[0] - at.x, dz = goal[1] - at.z, floor = Math.max(land.height(at.x, at.z), stage.ground.deck(at.x, at.z, at.y + 1.5) ?? -1e9);
        trail.low = Math.min(trail.low, at.y - floor);
        if (Math.hypot(dx, dz) < 1.4) { trail.goal++; still = 0; return; }
        stage.hero.camera.yaw = Math.atan2(dx, dz); hold('KeyW', true); hold('ShiftLeft', true);
        if (before) { trail.step = Math.max(trail.step, Math.abs(at.y - before.y)); still = Math.hypot(at.x - before.x, at.z - before.z) < 0.02 ? still + 1 : 0; if (still > 40) { trail.rows.push(`BLOQUÉ en ${at.x.toFixed(1)}, ${at.z.toFixed(1)} vers ${goal.map((v) => v.toFixed(1))}, à ${trail.goal} sur ${way.length}`); trail.goal++; still = 0; } }
        before = { x: at.x, y: at.y, z: at.z };
      }, 50);
      trail.length = way.length;
    }, name);
    for (const part of [0.35, 0.7, 1]) { await page.waitForFunction((part) => __trail.done || __trail.goal >= __trail.length * part, part, { timeout: 40000 }).catch(() => {}); await shot(`${name}-${part}`); }
    console.log(name, await page.evaluate(() => { const t = __trail; return `${t.done ? 'fini' : 'PAS FINI'} à ${t.goal} sur ${t.length}, plus grande marche en 50 ms ${t.step.toFixed(2)} m, au plus bas ${t.low.toFixed(2)} m sous le sol, ${Math.round(t.frames / (((t.time ?? performance.now() - t.start)) / 1000))} images par seconde\n${t.rows.join('\n')}`; }));
  }
};
