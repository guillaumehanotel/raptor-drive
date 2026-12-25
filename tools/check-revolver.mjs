// The revolver in the real game, on the range of tools/range.mjs: every case of docs/plan-pete-revolver.md that can be played by a machine.
// Start Vite first. node tools/check-revolver.mjs [part…] — run them by thirds, side by side: first, second, third.
import assert from 'node:assert/strict';
import { launchOnCard } from './gpu.mjs';
import { range } from './range.mjs';

const asked = process.argv.slice(2).filter((arg) => !arg.startsWith('http'));
const browser = await launchOnCard();
let failed = 0;
try {
  const { page, errors } = await range(browser, {
    before: (p) => p.addInitScript(() => {
      const buttons = Array.from({ length: 17 }, () => ({ value: 0, pressed: false })), axes = [0, 0, 0, 0];
      navigator.getGamepads = () => (window.withPad ? [{ connected: true, mapping: 'standard', timestamp: 1, axes, buttons, vibrationActuator: { playEffect: (_, effect) => { (window.buzz ??= []).push(effect); return Promise.resolve(); }, reset: () => Promise.resolve() } }] : []);
      window.hold = (button, value) => { buttons[button].value = value; };
      window.lean = (axis, value) => { axes[axis] = value; };
    }),
  });
  const play = (run, arg) => page.evaluate(run, arg);
  await play(() => {
    window.tap = (code = 'KeyJ') => { key(code, true); key(code, false); };
    /** Plays until `test` holds, and gives the s it took. */
    window.until = (test, most = 10) => { for (let i = 0; i < most * 60; i++) { if (test(gun())) return i / 60; tick(1); } throw new Error(`never: ${test} ${JSON.stringify(gun())}`); };
    window.sleep = (ms) => new Promise((done) => setTimeout(done, ms)); // the browser gives the cursor back in its own time
    window.shots = (n, most) => until((g) => g.shots >= n, most);
    const { world, RAPIER, hero, terrain } = __game;
    /** Something of the physics alone, x m to the left and z m ahead. */
    window.block = (x, z, half, top, kind = 'fixed', userData = undefined) => {
      const h = facing, at = { x: hero.position.x + z * Math.sin(h) + x * Math.cos(h), z: hero.position.z + z * Math.cos(h) - x * Math.sin(h) };
      const body = world.createRigidBody(RAPIER.RigidBodyDesc[kind]().setTranslation(at.x, terrain.height(at.x, at.z) + top / 2, at.z).setRotation({ x: 0, y: Math.sin(h / 2), z: 0, w: Math.cos(h / 2) }));
      body.userData = userData;
      world.createCollider(RAPIER.ColliderDesc.cuboid(half, top / 2, 0.2).setCollisionGroups(0x0001ffff), body);
      return body;
    };
  });
  const only = async (name) => { await play(() => { window.withPad = false; for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'KeyX']) key(k, false); clean(); tick(20); }); };

  const parts = {
    // --- first --------------------------------------------------------------------------------------------------------
    async holster() {
      const one = await play(() => { foe(0, 9); tick(5); tap(); const t = shots(1); const g = gun(); tick(60); return { t, g, after: gun() }; });
      assert.ok(one.t <= 0.17, `first shot ${one.t} s after the press`);
      assert.equal(one.after.shots, 1); assert.equal(one.after.victims, 1); assert.equal(one.after.rounds, 5); assert.equal(one.after.state, 'ready');
      console.log('   first shot after', one.t.toFixed(3), 's, one round gone');
    },
    async ready() {
      const g = await play(() => { foe(-1, 9); foe(1, 9); tick(5); tap(); shots(1); tick(70); const state = gun().state; tap(); const t = shots(2); tick(60); return { state, t, ...gun() }; });
      assert.equal(g.state, 'ready'); assert.ok(g.t < 0.12, `${g.t}`); assert.equal(g.shots, 2); assert.equal(g.victims, 2);
    },
    async between() {
      for (const fps of [20, 30, 60, 120]) {
        const n = await play((f) => { clean(); tick(10); tap(); tick(f, f); return gun().shots; }, fps);
        assert.equal(n, 1, `${fps} images per second`);
      }
    },
    async burst() {
      for (const fps of [20, 30, 60, 120]) {
        const { times, all, max } = await play((f) => {
          clean(); for (let i = 0; i < 6; i++) foe((i - 2.5) * 1.8, 8 + (i % 2)); tick(10);
          const times = []; let n = 0, max = 0; press();
          for (let i = 0; i < f * 1.25; i++) { tick(1, f); const s = gun().shots; max = Math.max(max, s - n); if (s > n) { times.push(i / f); n = s; } }
          release(); return { times, all: gun(), max };
        }, fps);
        console.log(`   ${fps} images/s: ${all.shots} shots, ${all.victims} down, the last at ${times.at(-1).toFixed(2)} s`);
        assert.equal(all.shots, 6); assert.equal(all.victims, 6); assert.equal(all.six, 1); assert.ok(max <= 1 && times.at(-1) < 1.1);
      }
    },
    async reload() {
      const g = await play(() => { press(); shots(6); until((x) => x.state === 'reloading'); tick(30); const mid = document.querySelectorAll('#cylinder .spent').length; const t = shots(12, 5); const two = gun(); release(); tick(20); return { mid, t, two, left: document.querySelectorAll('#cylinder .spent').length }; });
      assert.equal(g.mid, 6, 'the cylinder shows six empty chambers'); assert.equal(g.two.shots, 12);
      const h = await play(() => { clean(); press(); shots(6); until((x) => x.state === 'reloading'); release(); tick(90); const a = gun(); until((x) => x.state === 'holstered', 8); return { a, b: gun(), hud: document.getElementById('cylinder').hidden }; });
      assert.ok(h.a.rounds === 6 && h.a.shots === 6 && h.b.shots === 6 && h.hud, 'let go meanwhile: full, silent, then away');
    },
    async wheel() {
      const g = await play(async () => {
        const { hero, vehicle, terrain } = __game, t = vehicle.chassis.translation(), h = vehicle.drawnHeading, w = vehicle.collider.halfExtents().x + 1.1, x = t.x + Math.cos(h) * w, z = t.z - Math.sin(h) * w;
        stand(x, z, h); tick(20); press(); shots(2); key('KeyX', true); tick(2); key('KeyX', false);
        const at = gun(); tick(60); const during = gun(); until((s) => s.hero === 'driving', 6); const seated = gun(); tick(60); const { drawn } = hero.combat.weapon; release(); tick(5);
        const speed = vehicle.speed; key('KeyW', true); tick(90); key('KeyW', false); return { at, during, seated, end: gun(), drawn, speed, drives: vehicle.speed };
      });
      assert.ok(['entering', 'driving'].includes(g.during.hero), g.during.hero);
      assert.equal(g.end.shots, g.at.shots, 'nothing leaves once he gets in');
      assert.equal(g.seated.state, 'holstered'); assert.ok(!g.drawn, 'at his hip');
      assert.ok(Math.abs(g.speed) < 0.5 && g.drives > 2, `the button is not the throttle, the road works: ${g.speed}, ${g.drives}`);
      await play(() => { const { vehicle } = __game; key('KeyS', true); until(() => vehicle.speed < 0.3); key('KeyS', false); tick(30); key('KeyX', true); tick(2); key('KeyX', false); until((s) => s.hero === 'walking', 8); });
    },
    async menu() {
      const g = await play(async () => { press(); shots(2); key('KeyH', true); key('KeyH', false); tick(2); const open = __game.help.isOpen, a = gun(); tick(60); const b = gun(); await sleep(150); key('KeyH', true); key('KeyH', false); tick(2); tick(60); const c = gun(); release(); tick(5); press(); tick(20); return { open, a, b, c, d: gun(), closed: !__game.help.isOpen }; });
      assert.ok(g.open && g.closed); assert.equal(g.b.shots, g.a.shots); assert.equal(g.c.shots, g.a.shots, 'still down when the help closes: nothing leaves'); assert.ok(g.d.shots > g.c.shots, 'pressed again, it shoots');
      await page.waitForTimeout(150);
      const m = await play(async () => { clean(); press(); shots(2); key('KeyM', true); key('KeyM', false); tick(4); const a = gun(), open = __game.map.isOpen; tick(60); const b = gun(); await sleep(150); key('KeyM', true); key('KeyM', false); tick(10); await sleep(150); return { open, a, b }; });
      assert.ok(m.open); assert.equal(m.a.shots, m.b.shots, 'the map');
    },
    // --- second -------------------------------------------------------------------------------------------------------
    async ball() {
      const g = await play(() => { press(); shots(2); tap('ControlLeft'); tick(3); const a = gun(); tick(60); const b = gun(); tap('ControlLeft'); until((s) => s.hero === 'walking'); tick(60); const c = gun(); release(); tick(3); press(); tick(30); return { a, b, c, d: gun() }; });
      assert.ok(g.b.hero !== 'walking' && g.b.state === 'holstered', `${g.b.hero} ${g.b.state}`);
      assert.equal(g.c.shots, g.a.shots); assert.ok(g.a.rounds === g.b.rounds, 'the rounds stay'); assert.ok(g.d.shots > g.c.shots);
    },
    async knocked() {
      const g = await play(() => {
        const { hero } = __game;
        press(); shots(2); hero.shove(11, 5, 6); tick(2);
        const thrown = gun(), down = until((s) => s.hero === 'ball', 4), up = until((s) => s.hero === 'walking', 3), t = shots(gun().shots + 1, 2);
        release(); clean(); tap('ControlLeft'); tick(20); tap(); tick(20); tap('ControlLeft'); until((s) => s.hero === 'walking'); tick(60);
        return { thrown, down, up, t, after: gun() };
      });
      assert.equal(g.thrown.hero, 'thrown'); assert.ok(g.up < 1.6 && g.t < 0.7, `on his feet ${g.up} s after the ground, shooting ${g.t} s later`);
      assert.equal(g.after.shots, 0, 'a tap in a ball he chose is not kept for later');
      console.log(`   knocked over with the button down: up after ${g.up.toFixed(2)} s, shooting ${g.t.toFixed(2)} s later`);
    },
    async glider() {
      const g = await play(() => {
        const { hero, terrain } = __game; press(); shots(1);
        hero.character.place(new hero.position.constructor(hero.position.x, terrain.height(hero.position.x, hero.position.z) + 22, hero.position.z)); tick(20); const falling = gun();
        key('Space', true); tick(30); const a = gun(); tick(30); const b = gun(); key('Space', false); until((s) => s.hero === 'walking', 25); tick(40); return { falling, a, b, c: gun() };
      });
      assert.equal(g.a.hero, 'gliding'); assert.equal(g.a.state, 'holstered'); assert.equal(g.a.shots, g.b.shots, 'no shot under the poncho');
      assert.equal(g.c.shots, g.b.shots, 'nor after it while the button stays down');
    },
    // The trigger held behind what covers the desert, then after a fall that he brought upon himself.
    async held() {
      const g = await play(async () => {
        const seen = {}, { hero, help, map, menu } = __game;
        const over = async (name, open, close, isOpen) => {
          clean(); window.withPad = true; hold(7, 0); tick(5);
          open(); tick(3); const opened = isOpen(); hold(7, 1); tick(30); await sleep(150); await close(); tick(10); await sleep(150); tick(50);
          const kept = gun().shots, closed = !isOpen(); hold(7, 0); tick(5); hold(7, 1); tick(30); const again = gun().shots; hold(7, 0); tick(5);
          seen[name] = { opened, closed, kept, again };
        };
        const strike = (code) => () => { key(code, true); key(code, false); };
        await over('help', strike('KeyH'), strike('KeyH'), () => help.isOpen);
        await over('map', strike('KeyM'), strike('KeyM'), () => map.isOpen);
        await over('menu', () => menu.interrupt(), async () => { await sleep(400); document.getElementById('play').click(); for (let i = 0; i < 400 && !__game.controls.enabled; i++) { tick(2); await sleep(10); } if (!__game.controls.enabled) throw new Error('still in the menu'); }, () => !menu.started);
        clean(); window.withPad = false;
        press(); shots(1); hero.unfold(); tick(10); const before = gun().shots; hero.curl(true); tick(150);
        seen.glided = { before, after: gun().shots, hero: gun().hero }; release(); tick(5); press(); tick(60); seen.glided.again = gun().shots; release();
        return seen;
      });
      console.log('  ', JSON.stringify(g));
      for (const name of ['help', 'map', 'menu']) { assert.ok(g[name].opened && g[name].closed, name); assert.equal(g[name].kept, 0, `${name}: nothing leaves`); assert.ok(g[name].again > 0, `${name}: pressed again`); }
      assert.equal(g.glided.after, g.glided.before, 'down since before the poncho'); assert.ok(g.glided.again > g.glided.after);
    },
    async trunk() {
      const g = await play(() => {
        const { hero, props } = __game, prop = [...__game.terrain.tiles()].flatMap((t) => t.items).find((i) => i.kind === 'tree')?.prop ?? [...props.models.keys()][0], h = facing, { x, y, z } = hero.position;
        const tree = { state: 'standing', kind: 'tree', prop, x: x + 6 * Math.sin(h), y: y - 0.1, z: z + 6 * Math.cos(h), scale: 3 };
        foe(0, 12); tick(5); props.close.push(tree); press(); tick(50); const a = gun(), { impact } = hero.combat.targeting, kind = impact.kind, d = impact.distance;
        tree.state = 'fallen'; until((s) => s.victims, 3); release(); return { prop, a, kind, d, b: gun() };
      });
      console.log(`   ${g.prop}: ${g.kind} at ${g.d.toFixed(1)} m`);
      assert.ok(g.prop && g.a.shots >= 2 && g.a.hits === 0 && g.kind === 'trunk' && Math.abs(g.d - 5.75) < 0.2, JSON.stringify(g)); assert.equal(g.b.victims, 1);
    },
    async nobody() {
      const g = await play(() => { __game.hero.camera.pitch = -0.4; press(); const seen = []; for (let i = 0; i < 40; i++) { tick(1); seen.push(__game.hero.combat.targeting.impact.kind); } release(); const { impact } = __game.hero.combat.targeting; return { ...gun(), seen: [...new Set(seen)], kind: impact.kind, d: impact.distance }; });
      assert.ok(g.shots >= 3 && g.hits === 0 && !g.mark && g.foe === null); assert.equal(g.kind, 'ground'); console.log('   the ground', g.d.toFixed(1), 'm away');
    },
    async wall() {
      const g = await play(() => {
        foe(0, 12); const wall = block(0, 6, 3, 3); tick(5); press(); tick(60); const a = gun(), { impact } = __game.hero.combat.targeting, kind = impact.kind, d = impact.distance;
        __game.world.removeRigidBody(wall); until((s) => s.victims, 3); release(); const b = gun();
        // Behind something low, it is the head.
        clean(); foe(0, 10); const low = block(0, 8.6, 3, 1.25); tick(5); tap(); tick(30); const c = gun(); __game.world.removeRigidBody(low); return { a, kind, d, b, c };
      });
      assert.ok(g.a.shots >= 3 && g.a.hits === 0 && !g.a.mark, 'nobody is seen through a wall'); assert.ok(g.d < 6.2 && g.kind === 'thing');
      assert.equal(g.b.victims, 1, 'the wall gone, it falls'); assert.equal(g.c.victims, 1, 'over a low wall');
    },
    async vehicle() {
      const g = await play(() => {
        const { hero, vehicle, terrain } = __game, t = vehicle.chassis.translation(), h = vehicle.drawnHeading + Math.PI / 2, d = 6;
        stand(t.x - d * Math.sin(h), t.z - d * Math.cos(h), h); window.facing = h; tick(10); foe(0, d + 3.5); tick(5); press(); tick(60); release();
        const { impact } = hero.combat.targeting; return { ...gun(), kind: impact.kind, far: impact.distance, same: impact.body?.handle === vehicle.chassis.handle, moved: Math.hypot(vehicle.chassis.linvel().x, vehicle.chassis.linvel().z) };
      });
      assert.ok(g.shots >= 3 && g.hits === 0 && g.same, `the vehicle takes the bullets: ${JSON.stringify(g)}`); assert.ok(g.moved < 0.05, 'and does not move');
    },
    async dune() {
      // Two places near each other with the ground between them, as far from here as it takes.
      const place = await play(() => {
        const { terrain } = __game;
        for (let r = 20; r < 420; r += 10) for (let a = 0; a < 48; a++) {
          const x = spot.x + r * Math.cos(a * 0.131), z = spot.z + r * Math.sin(a * 0.131), y = terrain.height(x, z);
          if (terrain.normal(x, z).y < 0.9) continue;
          for (let b = 0; b < 24; b++) for (const d of [16, 24, 32]) {
            const h = b * 0.262, X = x + d * Math.sin(h), Z = z + d * Math.cos(h), Y = terrain.height(X, Z);
            if (terrain.normal(X, Z).y < 0.9) continue;
            let over = -9;
            for (let s = 0.15; s < 0.9; s += 0.05) over = Math.max(over, terrain.height(x + (X - x) * s, z + (Z - z) * s) - (y + 0.8 + (Y + 1.75 - y - 0.8) * s));
            if (over > 0.7) return { x, z, h, d, over };
          }
        }
        return null;
      });
      assert.ok(place, 'a dune to hide behind');
      for (let i = 0; i < 6; i++) { await play(({ x, z, h }) => { stand(x, z, h); tick(2); }, place); await page.waitForTimeout(150); } // the ground comes with him
      const g = await play(({ h, d }) => { window.facing = h; const there = foe(0, d); tick(5); press(); tick(55); release(); const { impact } = __game.hero.combat.targeting; return { there, ...gun(), kind: impact.kind, far: impact.distance }; }, place);
      console.log(`   ${place.over.toFixed(1)} m of ground between them, ${place.d} m away: nobody aimed at, the bullet meets ${g.kind} at ${g.far.toFixed(1)} m`);
      assert.ok(g.there && g.shots >= 3 && g.hits === 0 && g.foe === null, JSON.stringify(g));
      for (let i = 0; i < 4; i++) { await play(() => { clean(); }); await page.waitForTimeout(150); }
    },
    async moving() {
      const g = await play(() => { for (const [x, z] of [[14, 10], [-13, 14], [10, 20]]) foe(x, z, { still: false, hunt: 20, goal: null }); tick(60); press(); const t = until((s) => s.victims >= 3, 4); release(); return { t, ...gun() }; });
      assert.equal(g.victims, 3); assert.equal(g.shots, g.hits, `never missed: ${g.shots} for ${g.hits}`);
    },
    async recycled() {
      const g = await play(() => { foe(0, 9); tick(5); press(); shots(1); __game.zombies.clear(); foe(0, 20); const { zombies } = __game; tick(1); const ids = zombies.walkers.map((w) => w.life); tick(40); release(); return { ids, ...gun(), kills: zombies.kills }; });
      assert.equal(g.victims, 2, 'the same body, another life: aimed at afresh');
      const h = await play(() => { clean(); foe(0, 9); tick(5); press(); until((s) => s.state === 'drawing' && s.next < 0.03); __game.zombies.clear(); tick(30); release(); return gun(); });
      assert.ok(h.shots >= 1 && h.hits === 0, 'gone just before the shot: the shot leaves, for nobody');
    },
    // --- third --------------------------------------------------------------------------------------------------------
    async column() {
      const g = await play(() => { for (let i = 0; i < 6; i++) foe(0, 7 + 2 * i); tick(5); press(); shots(6); release(); tick(3); return gun(); });
      assert.equal(g.victims, 6); assert.equal(g.six, 1);
      const h = await play(() => { clean(); for (let i = 0; i < 6; i++) foe(9 * Math.sin((i - 2.5) * 0.36), 9 * Math.cos((i - 2.5) * 0.36)); tick(5); press(); const t = shots(6, 3); release(); tick(3); return { t, ...gun(), praise: !document.getElementById('flawless').hidden }; });
      assert.equal(h.victims, 6, 'a fan of 105 degrees'); assert.ok(h.praise && h.t < 1.35, `${h.t}`); console.log('   six in a fan in', h.t.toFixed(2), 's');
    },
    async behind() {
      const g = await play(() => {
        foe(0, -9); tick(5); press(); tick(40); const far = gun(); release(); tick(10); clean();
        foe(0.5, -3.5, { still: false, hunt: 20 }); tick(5); press(); until((s) => s.hits, 2); release(); const a = gun(); tick(2); return { far, a, view: __game.hero.camera.yaw };
      });
      assert.equal(g.far.hits, 0, 'quiet and far behind: left alone'); assert.equal(g.a.victims, 1, 'close and dangerous: he turns');
      assert.ok(Math.abs(g.view) < 0.25, `the picture hardly moves: ${g.view}`); assert.ok(Math.abs(Math.atan2(Math.sin(g.a.yaw - g.a.heading), Math.cos(g.a.yaw - g.a.heading))) < 1.35, 'his legs followed the gun');
    },
    async horde() {
      const g = await play(() => {
        const { zombies, hero } = __game; let n = 0, thrown = 0;
        for (let i = 0; i < 24; i++) n += foe(26 * Math.sin((i - 11.5) * 0.09) * (1 + 0.25 * (i % 3)), 26 * Math.cos((i - 11.5) * 0.09) * (1 + 0.25 * (i % 3)), { still: false, hunt: 60 });
        tick(5); const { combat } = hero, { targeting } = combat, fire = combat.fire.bind(combat); let most = 0, idle = 0; combat.fire = (shot) => { fire(shot); idle += !targeting.has; }; press(); for (let i = 0; i < 60 * 14; i++) { tick(1); thrown += hero.state === 'thrown'; most = Math.max(most, zombies.fallen.length); } release(); tick(3); delete combat.fire; return { n, thrown, most, idle, ...gun(), kills: zombies.kills };
      });
      console.log(`   ${g.n} of them: ${g.victims} down in 14 s with ${g.shots} shots, ${g.thrown} steps off his feet, ${g.most} bodies at once`);
      assert.ok(g.victims >= 0.85 * g.n && g.hits >= g.shots - g.idle, JSON.stringify(g)); // he only misses when nobody is before him
    },
    async uruks() {
      const g = await play(() => {
        const { zombies } = __game; let n = 0; for (let i = 0; i < 6; i++) n += foe((i - 2.5) * 2, 10 + (i % 2), { uruk: i }); tick(5);
        const need = zombies.walkers.reduce((sum, w) => sum + w.hits, 0); press(); until((s) => s.victims >= n, 12); release(); tick(3); return { n, need, ...gun() };
      });
      console.log(`   ${g.n} Uruk-hai, ${g.need} wounds needed, ${g.hits} given`); assert.ok(g.n >= 4 && g.need > g.n); assert.equal(g.hits, g.need); assert.equal(g.six, 0, 'more than one shot each: not six for six');
    },
    async both() {
      const g = await play(() => {
        const { zombies, vehicle, hero } = __game, V = hero.position.constructor; const one = () => { foe(0, 8); return zombies.walkers.at(-1); };
        const w = one(), before = zombies.kills; tick(2); const p = w.at.clone().add({ x: 0, y: 1, z: 0 }), d = new V(0, 0, 1);
        const a = zombies.shoot(w.life, p, d, 0, 1), id = w.life, b = zombies.shoot(id, p, d, 0, 1); tick(5); const once = zombies.kills - before;
        // The vehicle and the gun at the same step.
        clean(); foe(0, 8); const v = zombies.walkers.at(-1), t = vehicle.chassis.translation(), from = { ...t }, q = { ...vehicle.chassis.rotation() }; tick(2); const kills = zombies.kills; vehicle.chassis.setTranslation({ x: v.at.x, y: v.at.y + (t.y - __game.terrain.height(t.x, t.z)), z: v.at.z + 0.5 }, true); vehicle.chassis.setLinvel({ x: 0, y: 0, z: -12 }, true); zombies.shoot(v.life, v.at.clone().add({ x: 0, y: 1, z: 0 }), d, 0, 1); tick(6); const both = zombies.kills - kills;
        vehicle.chassis.setTranslation(from, true); vehicle.chassis.setRotation(q, true); vehicle.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true); vehicle.chassis.setAngvel({ x: 0, y: 0, z: 0 }, true); tick(10); return { a, b, once, both };
      });
      assert.deepEqual([g.a, g.b, g.once, g.both], ['down', null, 1, 1], JSON.stringify(g));
    },
    async crates() {
      const g = await play(() => {
        const { world, hero, gilbert } = __game; const light = block(0, 7, 0.4, 0.8, 'dynamic', 'crate'); light.setAdditionalMass?.(20, true); tick(30); const from = { ...light.translation() }; press(); tick(40); release(); const to = light.translation(), moved = Math.hypot(to.x - from.x, to.z - from.z), g = gun(), mass = light.mass(); world.removeRigidBody(light);
        const pieces = gilbert.pile.pieces ?? []; return { moved, mass, hits: g.hits, shots: g.shots, pieces: pieces.length, keys: Object.keys(gilbert.pile), at: pieces[0] ? pieces[0].body.translation() : null };
      });
      console.log(`   a crate of ${g.mass.toFixed(0)} kg goes ${g.moved.toFixed(1)} m; Gilbert: ${g.pieces} pieces`); assert.ok(g.moved > 0.5);
      if (!g.at) return;
      const h = await play(() => {
        const { hero, gilbert, terrain, RAPIER } = __game, pile = gilbert.pile, alive = pile.pieces.filter((p) => p.body), mid = alive.reduce((s, p) => { const t = p.body.translation(); return { x: s.x + t.x / alive.length, z: s.z + t.z / alive.length }; }, { x: 0, z: 0 });
        const wide = Math.max(...alive.map((p) => Math.hypot(p.body.translation().x - mid.x, p.body.translation().z - mid.z)));
        const h = 0, x = mid.x, z = mid.z - wide - 5; stand(x, z, h); window.facing = h; tick(60); const before = alive.map((p) => ({ ...p.body.translation() })), asleep = alive.filter((p) => p.body.isFixed() || p.body.isSleeping()).length;
        press(); shots(18, 9); release(); tick(90); const moved = alive.filter((p, i) => { const t = p.body.translation(); return Math.hypot(t.x - before[i].x, t.y - before[i].y, t.z - before[i].z) > 0.15; }).length;
        tick(400); return { n: alive.length, asleep, moved, still: alive.filter((p) => p.body.isFixed() || p.body.isSleeping()).length, kind: hero.combat.targeting.impact.kind, id: gilbert.id };
      });
      console.log(`   the work of Gilbert (${h.id}): ${h.moved} of ${h.n} pieces moved by three cylinders, ${h.still} asleep again`); assert.ok(h.moved >= 1 && h.moved < h.n * 0.8, JSON.stringify(h));
    },
    async disabled() {
      const g = await play(() => { const { zombies } = __game; foe(0, 9); tick(5); zombies.clear(); zombies.enabled = false; press(); tick(50); release(); const a = gun(), on = zombies.enabled, n = zombies.walkers.length; tick(30); zombies.enabled = true; return { a, on, n }; });
      assert.ok(g.a.shots >= 3 && !g.a.mark && g.a.cylinder && !g.on && g.n === 0, JSON.stringify(g));
    },
    async pad() {
      const g = await play(() => {
        window.withPad = true; window.buzz = []; const { hero, vehicle } = __game; for (let i = 0; i < 6; i++) foe((i - 2.5) * 1.6, 9); tick(5);
        hold(7, 0.25); tick(20); const light = gun(); hold(7, 1); tick(1); hold(7, 0.3); tick(3); hold(7, 0.36); tick(20); const wavering = gun(); hold(7, 0); tick(40); const one = gun();
        hold(7, 1); shots(one.shots + 3); hold(7, 0); tick(30); const three = gun(); const buzz = window.buzz.length; lean(1, -1); tick(60); const walk = gun().speed; hold(2, 1); tick(60); const sprint = gun().speed; hold(2, 0); hold(7, 1); tick(40); const shooting = gun(); hold(7, 0); lean(1, 0); tick(60);
        // The trigger held while he gets in is not the throttle.
        const t = vehicle.chassis.translation(), h = vehicle.drawnHeading, w = vehicle.collider.halfExtents().x + 1.1; stand(t.x + Math.cos(h) * w, t.z - Math.sin(h) * w, h); tick(20); hold(7, 1); tick(20); hold(3, 1); tick(3); hold(3, 0); until((s) => s.hero === 'driving', 6); tick(60); const seated = vehicle.speed; hold(7, 0); tick(5); hold(7, 1); tick(90); const drives = vehicle.speed; hold(7, 0); hold(6, 1); until(() => vehicle.speed < 0.3); hold(6, 0); tick(60); hold(3, 1); return { light, wavering, one, three, buzz, walk, sprint, shooting, seated, drives };
      });
      await page.waitForTimeout(650); // the long press is measured by the clock
      await play(() => { tick(5); until((s) => s.hero === 'walking', 8); hold(3, 0); tick(5); window.withPad = false; });
      assert.equal(g.light.shots, 0, 'a finger resting on it'); assert.equal(g.wavering.shots >= 1, true); assert.ok(g.buzz > 0, 'the motors');
      assert.ok(g.sprint > g.walk + 1, `X runs: ${g.walk} ${g.sprint}`); assert.ok(g.shooting.shots > g.three.shots && g.shooting.speed > 3, 'and he shoots on the move');
      assert.ok(Math.abs(g.seated) < 0.5 && g.drives > 2, `RT at the wheel: ${g.seated}, then ${g.drives}`);
    },
    async world() {
      await play(() => { press(); shots(3); release(); tap('KeyN'); auto(); });
      await page.waitForFunction(() => window.__game.hero.state === 'driving', null, { timeout: 20000 });
      await page.waitForFunction(() => !window.__game.storm.blowing, null, { timeout: 40000 });
      const g = await play(() => gun());
      assert.ok(g.state === 'holstered' && g.rounds === 6 && !g.cylinder && !g.mark, JSON.stringify(g));
      await page.waitForTimeout(1500); await page.keyboard.press('KeyX'); await page.waitForFunction(() => window.__game.hero.state === 'walking', null, { timeout: 8000 });
      await page.keyboard.press('KeyJ'); await page.waitForTimeout(600); assert.equal((await play(() => gun())).rounds, 5, 'it shoots in the new desert');
    },
    async mouse() {
      await play(() => auto()); await page.waitForTimeout(300);
      const had = await play(() => !!document.pointerLockElement); await page.mouse.move(640, 360); await page.mouse.click(640, 360); await page.waitForTimeout(400);
      const first = await play(() => ({ locked: !!document.pointerLockElement, ...gun() }));
      await page.mouse.down(); await page.waitForTimeout(700); await page.mouse.up(); await page.waitForTimeout(150);
      const held = await play(() => gun()); await page.waitForTimeout(500); const after = await play(() => gun());
      console.log(`   ${had ? 'the cursor was his already' : first.locked ? 'the first click takes the cursor' : 'no cursor to take here'}: ${first.shots} shot; held: ${held.shots}`);
      assert.equal(first.shots, had ? 1 : 0); assert.ok(held.shots - first.shots >= 3 && after.shots - held.shots <= 1);
      // Losing the window lets the button go.
      await page.mouse.down(); await page.waitForTimeout(250); await play(() => window.dispatchEvent(new Event('blur'))); await page.waitForTimeout(150); const lost = await play(() => gun()); await page.waitForTimeout(500); assert.equal((await play(() => gun())).shots, lost.shots); await page.mouse.up();
      // With no lock at all, the click shoots.
      await play(() => { document.exitPointerLock?.(); }); await page.waitForTimeout(300); await play(() => { if (!__game.menu.started) document.getElementById('play').click(); }); await page.waitForTimeout(500);
      await play(() => manual());
    },
  };
  const names = Object.keys(parts), thirds = { first: names.slice(0, 7), second: names.slice(7, 17), third: names.slice(17) };
  const wanted = asked.length ? asked.flatMap((name) => thirds[name] ?? [name]) : names;
  for (const name of wanted) {
    try { await only(name); await parts[name](); console.log('ok    ', name); } catch (e) { failed++; console.log('FAILED', name, '\n   ', e.message.split('\n').slice(0, 6).join('\n    ')); }
  }
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
process.exit(failed ? 1 : 0);
