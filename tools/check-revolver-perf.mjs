// What the revolver costs on the main thread, and what stays after a thousand shots. On the range of tools/range.mjs; start Vite first, and leave the machine alone.
// node tools/check-revolver-perf.mjs [images|parts|thousand] [address] — `images` also runs on a build without the gun, to compare.
import assert from 'node:assert/strict';
import { launchOnCard } from './gpu.mjs';
import { range } from './range.mjs';

const asked = process.argv.slice(2).filter((arg) => !arg.startsWith('http')), wants = (part) => !asked.length || asked.includes(part), SECONDS = +(process.env.SECONDS ?? 7);
const browser = await launchOnCard();
try {
  const { page, context, errors } = await range(browser, {});
  const cdp = await context.newCDPSession(page);
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return page.evaluate(() => performance.memory.usedJSHeapSize / 1e6); };
  const armed = await page.evaluate(() => {
    const g = __game;
    /** Real images, one at a time: ms of JavaScript in each, and its draws. */
    window.measure = (seconds, each = () => {}) => new Promise((done) => {
      const spent = [], draws = [], end = performance.now() + 1000 * seconds;
      let i = 0;
      const next = () => {
        each(i++);
        const from = performance.now();
        tick(1);
        spent.push(performance.now() - from);
        draws.push(g.renderer.info.render.calls);
        if (performance.now() < end) requestAnimationFrame(next); else {
          const at = (list, share) => [...list].sort((a, b) => a - b)[Math.floor(share * (list.length - 1))];
          done({ images: spent.length, p50: at(spent, 0.5), p99: at(spent, 0.99), most: at(spent, 1), over8: spent.filter((ms) => ms > 8).length, draws: at(draws, 0.5) });
        }
      };
      requestAnimationFrame(next);
    });
    return !!g.hero.combat;
  });
  const line = (name, r) => console.log(`${name.padEnd(44)} p50 ${r.p50.toFixed(2)} ms  p99 ${r.p99.toFixed(2)}  longest ${r.most.toFixed(1)}  over 8 ms: ${r.over8}/${r.images}  draws ${r.draws}`);

  if (wants('images')) {
    await page.evaluate(() => { clean(); tick(60); });
    line('on foot, still, gun away', await page.evaluate((s) => measure(s), SECONDS));
    line('on foot, sprinting around', await page.evaluate((s) => { clean(); key('KeyW', true); key('ShiftLeft', true); key('KeyD', true); return measure(s).finally(() => { for (const k of ['KeyW', 'KeyD', 'ShiftLeft']) key(k, false); }); }, SECONDS));
    if (armed) {
      line('gun out, nobody', await page.evaluate((s) => { clean(); tick(30); press(); tick(4); release(); return measure(s, (i) => { if (i % 60 === 0) __game.hero.combat.gun.since = 0; }); }, SECONDS));
      line('shooting without a pause, nobody', await page.evaluate((s) => { clean(); press(); return measure(s).finally(release); }, SECONDS));
      const crowd = (fire) => page.evaluate(([s, fire]) => {
        clean();
        const { zombies } = __game, fill = () => { while (zombies.walkers.length < 24) { const a = Math.random() * 6.28, r = 9 + 16 * Math.random(); if (!foe(r * Math.sin(a), r * Math.cos(a), { still: false })) break; } };
        fill(); tick(30);
        if (fire) press();
        return measure(s, (i) => { if (i % 20 === 0) fill(); }).finally(() => { release(); window.killed = gun().victims; });
      }, [SECONDS, fire]);
      line('24 zombies around, gun away', await crowd(false));
      line('24 zombies around, shooting', await crowd(true));
      console.log(`${' '.repeat(44)} ${await page.evaluate(() => killed)} shot down meanwhile`);
    }
    // At the wheel: nothing of the gun may run.
    await page.evaluate(() => { clean(); auto(); const { hero, vehicle, terrain } = __game, t = vehicle.chassis.translation(), h = vehicle.drawnHeading, w = vehicle.collider.halfExtents().x + 1, x = t.x + Math.cos(h) * w, z = t.z - Math.sin(h) * w; hero.character.place(new hero.position.constructor(x, terrain.height(x, z) + 0.05, z)); });
    await page.waitForTimeout(600);
    await page.keyboard.press('KeyX');
    await page.waitForFunction(() => __game.hero.state === 'driving');
    await page.waitForTimeout(500);
    line('at the wheel', await page.evaluate((s) => { manual(); key('KeyW', true); return measure(s).finally(() => { key('KeyW', false); }); }, SECONDS));
    if (armed) assert.equal(await page.evaluate(() => { const { targeting } = __game.hero.combat, before = targeting.rays; press(); tick(60); release(); return targeting.rays - before + __game.hero.combat.tally.shots * 0; }), 0, 'no targeting at the wheel');
    await page.evaluate(() => window.manual());
  }

  if (armed && wants('parts')) {
    if (wants('images')) throw new Error('run `parts` on its own');
    const parts = await page.evaluate(() => {
      const g = __game, { hero, zombies, world, renderer } = g, { combat } = hero, { targeting, pose } = combat;
      clean();
      for (let i = 0; i < 24; i++) foe(14 * Math.sin(i * 0.26 - 3.1), 6 + 14 * Math.abs(Math.cos(i * 0.26)));
      tick(30); press(); tick(20);
      const eye = hero.position.clone().setY(hero.position.y + 0.75), time = (n, run) => { run(200); const from = performance.now(); run(n); return ((performance.now() - from) / n) * 1000; };
      const out = { zombies: zombies.walkers.length, candidates: targeting.count };
      out.choose = time(4000, (n) => { for (let i = 0; i < n; i++) targeting.choose(eye, 0, 0); });
      let from = targeting.rays; tick(120); out.raysPerImage = (targeting.rays - from) / 120;
      // The animation of the arms: with and without it, on the same images.
      const spent = { arms: 0, step: 0, draw: 0, all: 0 }, wrap = (object, name, to) => { const own = object[name]; object[name] = function (...a) { const t = performance.now(), r = own.apply(this, a); spent[to] += performance.now() - t; return r; }; return () => { delete object[name]; }; };
      const undo = [wrap(pose, 'brace', 'arms'), wrap(pose, 'apply', 'arms'), wrap(combat, 'step', 'step'), wrap(combat, 'draw', 'draw')];
      const t = performance.now(); tick(600); spent.all = performance.now() - t; undo.forEach((u) => u());
      for (const k in spent) out[k] = spent[k] / 600;
      release();
      // What the gun adds to the draws: the same image without it.
      clean(); press(); tick(12); release(); tick(1);
      const calls = () => { tick(1); return renderer.info.render.calls; }, parts = [], drawnWith = calls();
      const { weapon } = pose; const hidden = [];
      hero.figure.root.traverse((o) => { if (o.isMesh && /gun|fist|holster|belt/.test(o.name) && o.visible) hidden.push(o); });
      for (const o of hidden) { const m = o.layers.mask; o.layers.mask = 0; parts.push([o, m]); }
      out.draws = drawnWith - calls();
      for (const [o, m] of parts) o.layers.mask = m;
      // Gun away for long: the combat does nothing.
      clean(); tick(200);
      const away = { step: 0 }, before = targeting.rays, own = combat.step; combat.step = function (...a) { const s = performance.now(); own.apply(this, a); away.step += performance.now() - s; };
      tick(600); delete combat.step; out.away = away.step / 600; out.awayRays = targeting.rays - before;
      return out;
    });
    console.log(`choosing among ${parts.zombies} zombies (${parts.candidates} in the cone): ${parts.choose.toFixed(1)} µs; ${parts.raysPerImage.toFixed(2)} rays per image while shooting`);
    console.log(`per image while shooting: arms ${parts.arms.toFixed(3)} ms, rules and aim ${parts.step.toFixed(3)} ms, effects and barrel ${parts.draw.toFixed(3)} ms; gun away: ${(1000 * parts.away).toFixed(1)} µs and ${parts.awayRays} rays in ten seconds`);
    console.log(`draws added by the gun in his hand, its holster and its belt: ${parts.draws}`);
    assert.ok(parts.choose < 400, 'choosing is cheap'); assert.equal(parts.awayRays, 0); assert.ok(parts.arms + parts.step + parts.draw < 1);
  }

  if (armed && wants('thousand')) {
    // One image drawn out of eight: what is counted here is what stays, not the time it takes.
    await page.evaluate(() => { const { renderer } = __game, own = renderer.render; let i = 0; renderer.render = function (...a) { if (i % 8 === 0) own.apply(this, a); }; const { frame } = __game; window.tick = (n = 1, fps = 60) => { window.clock ??= performance.now(); for (let k = 0; k < n; k++) { i++; frame(clock += 1000 / fps); } }; });
    const play = (shots) => page.evaluate(async (n) => {
      const { zombies, hero } = __game, end = hero.combat.tally.shots + n;
      press();
      for (let i = 0; hero.combat.tally.shots < end; i++) {
        if (i % 10 === 0) while (zombies.walkers.length < 8) if (!foe(12 * Math.random() - 6, 7 + 8 * Math.random())) break;
        tick(1, 20);
        if (i % 80 === 0) await new Promise((r) => requestAnimationFrame(r));
      }
      release(); zombies.clear(); tick(200, 20);
    }, shots);
    const count = async () => ({ ...(await page.evaluate(() => { const { renderer, world, zombies, scene } = __game; let objects = 0; scene.traverse(() => objects++); return { geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, programs: renderer.info.programs.length, objects, bodies: world.bodies.len(), colliders: world.colliders.len(), joints: world.impulseJoints.len() + world.multibodyJoints.len(), fallen: zombies.fallen.length, shots: __game.hero.combat.tally.shots }; })), heap: +(await heap()).toFixed(1) });
    await page.evaluate(() => clean());
    await play(200);
    const before = await count();
    await page.evaluate(() => { window.known = new Set(); __game.scene.traverse((o) => known.add(o.uuid)); });
    await play(800);
    const after = await count();
    console.log('after  200 shots', JSON.stringify(before)); console.log('after 1000 shots', JSON.stringify(after));
    console.log('new in the scene:', await page.evaluate(() => { const names = []; __game.scene.traverse((o) => { if (!known.has(o.uuid)) { let p = o; const way = []; while (p) { way.unshift(p.name || p.type); p = p.parent; } names.push(`${way.slice(1).join('/')} [${[].concat(o.material ?? []).map((m) => m.name || m.type)}] ${o.count ?? ''} ${Math.round(o.getWorldPosition(new __game.hero.position.constructor()).distanceTo(__game.hero.position))} m`); } }); return names.slice(0, 12); }));
    // The desert goes on living meanwhile (five minutes of weather and places). One thing left by each cylinder would make 133.
    const life = { geometries: 20, textures: 20, objects: 20 };
    for (const key of ['geometries', 'textures', 'programs', 'objects', 'bodies', 'colliders', 'joints', 'fallen']) assert.ok(after[key] <= before[key] + (life[key] ?? 0), `${key}: ${before[key]} → ${after[key]}`);
    assert.ok(after.heap < before.heap + 6, `heap ${before.heap} → ${after.heap} MB`);
    console.log('ok      a thousand shots leave nothing behind');
  }
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
