// The tools of Pete, played with the real keys in labs.html?adventure-lab, then with fingers. Numbers only.
//   node tools/check-adventure.mjs [http://address/] [part…]     parts: grapple crane lasso winch carry climb water quills course camera touch
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { launchOnCard } from './gpu.mjs';

const args = process.argv.slice(2), given = args.find((a) => a.startsWith('http')), only = args.filter((a) => !a.startsWith('http'));
const server = given ? null : await createServer({ logLevel: 'error', cacheDir: `/tmp/raptor-adventure-vite-${process.pid}`, server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } });
await server?.listen();
const base = given ?? `http://127.0.0.1:${server.httpServer.address().port}/`, browser = await launchOnCard();
let failed = 0;

const start = async (options = {}) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, ...options }), page = await context.newPage(), errors = [];
  
  // The development server loads the page again when its thread to it is cut: no thread.
  await page.addInitScript(() => { window.WebSocket = class { addEventListener() {} send() {} close() {} }; });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}labs.html?adventure-lab`);
  await page.waitForFunction(() => window.__lab, null, { timeout: 120000 });
  await page.evaluate(() => {
    document.getElementById('panel').classList.add('folded');
    const { stage, grapple } = window.__lab, { hero, world } = stage;
    // Watched at every step, whatever is played: no NaN, and his middle never inside a wall.
    window.log = { nan: 0, inside: 0, where: '', stretch: 0, top: -99, kept: [], before: 0, was: '', last: [], states: new Set() };
    stage.add({ after() {
      const p = hero.position, { velocity: v, at } = hero.character;
      if (![p.x, p.y, p.z, v.x, v.y, v.z].every(Number.isFinite)) log.nan++;
      if (hero.afoot && hero.state !== 'ball') world.intersectionsWithPoint({ x: at.x, y: at.y + 0.67, z: at.z }, (c) => { if (c !== hero.character.collider && c.parent()?.isDynamic() !== true && c.shapeType() !== 7) { log.inside++; log.where = `${hero.state} ${at.x.toFixed(1)} ${at.y.toFixed(1)} ${at.z.toFixed(1)}`; } return true; });
      if (hero.state === 'held' && grapple.phase === 'hung') log.stretch = Math.max(log.stretch, grapple.line.length() - grapple.length);
      if (log.was === 'held' && hero.state === 'thrown') log.kept.push([log.before, v.length()]);
      if (log.was !== hero.state) { log.last.push(hero.state); if (log.last.length > 8) log.last.shift(); }
      log.before = v.length(); log.was = hero.state; log.top = Math.max(log.top, p.y); log.states.add(hero.state);
    } });
  });
  const wait = (ms) => page.waitForTimeout(ms), key = (code, delay = 60) => page.keyboard.press(code, { delay });
  const lab = (f, arg) => page.evaluate(f, arg), until = (f, timeout = 6000) => page.waitForFunction(f, null, { timeout });
  const put = async (x, z, heading = 0, { y, pitch = 0 } = {}) => { await lab(([x, z, h, y, pitch]) => { __lab.stage.putPete(x, z, h, y ?? undefined); __lab.stage.hero.camera.pitch = pitch; log.top = -99; log.stretch = 0; log.kept = []; log.states.clear(); }, [x, z, heading, y, pitch]); await wait(450); };
  return { context, page, errors, wait, key, lab, until, put };
};
const say = (what) => console.log('       ', what);
const near = (n, digits = 2) => Number(n).toFixed(digits);

const parts = {
  async grapple({ page, lab, key, put, wait, until }) {
    await put(0, 22); await until(() => __lab.belt.aimed); await key('KeyJ'); await until(() => __lab.stage.hero.character.grounded && __lab.stage.hero.position.y > 5);
    const { y, top } = await lab(() => ({ y: __lab.stage.hero.position.y, top: log.top }));
    say(`du sol au toit : pieds à ${near(y)} m, au plus haut ${near(top)} m`);
    assert.ok(y > 5.3 && y < 5.7);
    await lab(() => { __lab.GRAPPLE.hop = __lab.GRAPPLE.fling = 0; });
    await put(0, 37.5, 0, { y: 5.45 }); await page.keyboard.down('KeyW'); await key('KeyJ');
    await until(() => __lab.stage.hero.state === 'held' && __lab.stage.hero.position.z > 50 && __lab.stage.hero.character.velocity.y > 2); await key('Space'); await wait(60);
    const swing = await lab(() => ({ kept: log.kept[0], stretch: log.stretch }));
    say(`balancement : lâché à ${near(swing.kept[0])} m/s, ${near(swing.kept[1])} m/s au pas suivant, corde dépassée de ${near(100 * swing.stretch, 1)} cm au plus`);
    assert.ok(swing.kept[0] > 9 && Math.abs(swing.kept[1] / swing.kept[0] - 1) < 0.05);
    assert.ok(swing.stretch < 0.35);
    await key('Space', 300); await until(() => __lab.stage.hero.state === 'gliding');
    say('le poncho s’ouvre juste après le lâcher');
    await page.keyboard.up('KeyW'); await lab(() => { __lab.GRAPPLE.hop = 3.4; __lab.GRAPPLE.fling = 3.2; __lab.grapple.on = false; });
    await put(0, 22); await wait(300);
    assert.equal(await lab(() => __lab.belt.aimed?.kind === 'anchor'), false, 'off, no ring is shown');
    await lab(() => { __lab.grapple.on = true; });
    // Straight at the house, with speed: the wall holds.
    await lab(() => { window.extra = __lab.belt.aim({ kind: 'anchor', at: __lab.stage.hero.position.clone().set(-3, 12, 36) }); });
    await put(-3, 22, 0, { pitch: 0.35 }); await key('KeyJ'); await page.keyboard.down('KeyW'); await page.keyboard.down('KeyJ'); await wait(2500); await page.keyboard.up('KeyJ'); await page.keyboard.up('KeyW'); await key('Space'); await lab(() => __lab.belt.forget(extra));
  },
  async crane({ lab, put, wait, until, key }) {
    await put(0, 71, 0, { y: 3.5, pitch: 0.3 }); await until(() => __lab.belt.aimed); await key('KeyJ', 1200); await until(() => __lab.stage.hero.state === 'held');
    const from = await lab(() => __lab.stage.hero.position.clone()); await wait(7000);
    const now = await lab(() => ({ p: __lab.stage.hero.position.clone(), st: __lab.stage.hero.state, stretch: log.stretch }));
    const far = Math.hypot(now.p.x - from.x, now.p.z - from.z);
    say(`accroché à la grue 7 s : emporté de ${near(far, 1)} m, corde dépassée de ${near(100 * now.stretch, 1)} cm au plus`);
    assert.equal(now.st, 'held'); assert.ok(far > 4 && now.stretch < 0.6);
    await key('Space'); await wait(200);
  },
  async lasso({ page, lab, put, wait, key, until }) {
    await lab(() => __lab.works.reset()); await put(25, -1); const z = await lab(() => __lab.works.heavy.translation().z);
    await key('KeyJ'); await until(() => __lab.winch.holding); await page.keyboard.down('KeyJ'); await wait(2600); await page.keyboard.up('KeyJ');
    const reeled = z - await lab(() => __lab.works.heavy.translation().z);
    say(`caisse de 160 kg halée au lasso : ${near(reeled)} m`); assert.ok(reeled > 3);
    await page.keyboard.down('KeyS'); await wait(2000); await page.keyboard.up('KeyS');
    const pulled = z - reeled - await lab(() => __lab.works.heavy.translation().z);
    say(`puis traînée en marchant : ${near(pulled)} m`); assert.ok(pulled > 0.3);
    await key('KeyJ'); await wait(150); assert.equal(await lab(() => __lab.winch.ties.size), 0, 'a tap lets it go');
  },
  async winch({ page, lab, put, wait, key, until }) {
    await lab(() => { __lab.works.reset(); __lab.stage.place(18, -3, Math.PI / 2); }); await wait(900); await put(21.4, -3, -Math.PI / 2); await key('KeyE'); await until(() => __lab.winch.holding);
    await put(27.4, -1.4, 1.7); await key('KeyE'); await until(() => !__lab.winch.holding); await put(21.6, -4, -1.2);
    const read = () => lab(() => { const w = __lab.works.wreck.translation(), c = __lab.stage.vehicle.chassis.translation(); return { w: [w.x, w.z], c: [c.x, c.z], n: __lab.winch.ties.size }; }), a = await read();
    await page.keyboard.down('KeyE'); await wait(3600); await page.keyboard.up('KeyE');
    const b = await read(), wreck = Math.hypot(b.w[0] - a.w[0], b.w[1] - a.w[1]), car = Math.hypot(b.c[0] - a.c[0], b.c[1] - a.c[1]);
    say(`épave de 900 kg treuillée de ${near(wreck)} m, le véhicule a glissé de ${near(car)} m`); assert.ok(wreck > 3.5 && car < 0.3 && b.n === 1);
    await lab(() => __lab.stage.setMode('drive')); await wait(400); await page.keyboard.down('KeyS'); await wait(3000);
    const c = await read(); say(`tractée au volant : ${near(Math.hypot(c.w[0] - b.w[0], c.w[1] - b.w[1]))} m, le câble tient`); assert.equal(c.n, 1); assert.ok(Math.hypot(c.w[0] - b.w[0], c.w[1] - b.w[1]) > 3);
    const load = await lab(() => Math.max(...[...__lab.winch.ties].map((t) => t.tension))); await lab(() => { __lab.winch.strength = 0.25; window.snaps = 0; __lab.winch.onSnap = () => { snaps++; }; });
    await until(() => snaps === 1, 4000); await page.keyboard.up('KeyS'); say(`rupture : le câble portait ${near(load, 0)} N, il casse quand il n’en supporte plus que 6500`);
    await lab(() => { __lab.winch.strength = 1; __lab.stage.setMode('walk'); __lab.works.reset(); });
    await wait(600); const back = await read(); assert.ok(Math.hypot(back.w[0] - 30, back.w[1] + 3) < 0.3, 'put back');
    // The door: the lasso cannot, the motor can.
    await put(31, 12); await until(() => __lab.belt.aimed?.name === 'à la porte'); await key('KeyJ'); await until(() => __lab.winch.holding); await page.keyboard.down('KeyJ'); await wait(1500); await page.keyboard.up('KeyJ'); assert.equal(await lab(() => __lab.works.door.isFixed()), true); await key('KeyJ');
    await lab(() => { __lab.stage.place(31, 9, 0); const h = [...__lab.winch.hitches.keys()]; __lab.winch.tie(h.find((x) => x.drum), h.find((x) => x.name === 'à la porte'), __lab.WINCH.steel); }); await wait(900); await put(29.2, 11.4, 0.6); await page.keyboard.down('KeyE'); await until(() => __lab.works.door.isDynamic(), 5000); await page.keyboard.up('KeyE');
    say('la porte de tôle résiste au lasso et cède au treuil');
    await lab(() => __lab.works.reset());
  },
  async carry({ page, lab, put, wait, key, until }) {
    await lab(() => __lab.works.reset()); await wait(300); await put(17.4, 4.7); await key('KeyE'); await until(() => __lab.carry.load); await key('KeyJ'); await wait(1600);
    const thrown = await lab(() => __lab.works.crates[0].translation().z - 4.7); say(`caisse de 17 kg lancée à ${near(thrown)} m`); assert.ok(thrown > 4);
    await lab(() => __lab.works.reset()); await wait(300); await put(17.4, 4.7); await key('KeyE'); await until(() => __lab.carry.load);
    for (const how of ['KeyE', 'KeyJ']) { // against the house, z = 27.5
      await put(-3.5, 27.1); if (!await lab(() => !!__lab.carry.load)) await lab(() => __lab.carry.take([...__lab.carry.spots.keys()][0]));
      await wait(200); await key(how); await wait(900); const z = await lab(() => __lab.works.crates[0].translation().z); assert.ok(z < 27.5 - 0.25, `${how}: the crate stays outside, ${z}`);
    }
    say('posée puis lancée contre un mur : la caisse reste dehors');
    await lab(() => __lab.works.reset()); await wait(300); await put(25, 3.4); await page.keyboard.down('KeyW'); await wait(2500); await page.keyboard.up('KeyW');
    const pushed = await lab(() => __lab.works.heavy.translation().z - 5); say(`caisse de 160 kg poussée de ${near(pushed)} m`); assert.ok(pushed > 0.8);
  },
  async climb({ page, lab, put, wait, key, until }) {
    await put(0, 4); await page.keyboard.down('KeyW'); await until(() => __lab.stage.hero.position.z > 8.3); say('mur de 0,60 m : passé sans sauter');
    await until(() => __lab.stage.hero.position.z > 10.6); await key('Space', 250); await until(() => __lab.stage.hero.position.z > 13); await until(() => __lab.stage.hero.position.z > 15.3); await key('Space', 250); await until(() => __lab.stage.hero.position.z > 18, 5000); await page.keyboard.up('KeyW'); say('murs de 1,05 m et 1,60 m : passés en sautant');
    // By the lift.
await put(6.32, 33, -Math.PI / 2, { y: 0.2 }); await key('KeyE'); await until(() => __lab.works.lift.y === 1, 6000); await wait(200);
    const y = await lab(() => __lab.stage.hero.position.y); say(`monte-charge : ${near(y)} m`); assert.ok(y > 5.2); await page.keyboard.down('KeyW'); await until(() => __lab.stage.hero.position.x < 4, 3000); await page.keyboard.up('KeyW'); assert.ok(await lab(() => __lab.stage.hero.position.y > 5.2));
  },
  async water({ page, lab, put, wait, until, key }) {
    await put(5, -10); await lab(() => { __lab.health.water = 4; __lab.stage.advance(120); }); assert.equal(await lab(() => __lab.health.water), 4); say('deux minutes au soleil : pas une goutte perdue');
    const blows = await lab(() => [__lab.health.hurt(1), __lab.health.hurt(1), __lab.health.water]); assert.deepEqual(blows, [true, false, 3]); say('un coup prend un compartiment, le suivant ne compte pas pendant le répit');
    await wait(1500); await lab(() => { __lab.health.safe = 0; __lab.health.water = 1; __lab.health.hurt(1); }); assert.ok(await lab(() => __lab.health.down > 0)); await until(() => __lab.health.down === 0, 5000); assert.equal(await lab(() => __lab.health.water), 3); assert.equal(await lab(() => __lab.stage.controls.enabled), true); say('à sec, il tombe, puis revient avec trois compartiments');
    await put(-29, -3.7, 0); await until(() => __lab.stage.actions.current?.during); await page.keyboard.down('KeyE'); await wait(3000); await page.keyboard.up('KeyE'); assert.ok(await lab(() => __lab.works.valve.open === 1));
    await wait(6500); await put(-24, -2); await wait(400); await lab(() => { __lab.health.water = 1; }); await key('KeyQ'); await until(() => __lab.stage.hero.state === 'rooted', 5000); await wait(3000);
    const drunk = await lab(() => __lab.health.water); say(`enraciné 3 s dans le bassin rempli par la vanne : ${near(drunk)} compartiments sur 6`); assert.ok(drunk > 2);
  },
  async quills({ lab, put, wait, key, until, page }) {
    await put(-19, -20, Math.PI); await until(() => __lab.belt.aimed); await key('KeyJ'); await until(() => __lab.range.flipped === 1, 1500).catch(() => {}); assert.equal(await lab(() => __lab.range.flipped), 1);
    await put(-12, -20, Math.PI, { pitch: 0.4 }); await key('KeyJ'); await wait(500); assert.equal(await lab(() => __lab.range.bell), 1); say('cible retournée, cloche sonnée, une épine chacune');
    await put(-29, -17, Math.PI); for (let i = 0; i < 3; i++) { await key('KeyJ'); await wait(320); } assert.equal(await lab(() => __lab.range.dummies.filter((d) => d.down > 0).length), 1); say('mannequin couché en trois épines');
    let how = null; for (const p of [0, 0.03, 0.06]) for (let i = 0; i <= 3 && !how; i++) { await put(-2.1, -24, Math.PI + i * 0.025, { pitch: p }); await page.keyboard.down('KeyJ'); await wait(260); await page.keyboard.up('KeyJ'); await wait(500); if (await lab(() => __lab.range.switched)) how = true; }
    assert.ok(how); await wait(900); await lab(() => { __lab.health.water = 2; }); await put(-9, -27); await wait(900); const water = await lab(() => __lab.health.water); say(`interrupteur touché par ricochet, la source s’ouvre : ${near(water)} compartiments`); assert.ok(water > 2.5);
    const { x, z } = await lab(() => ({ ...__lab.range.hub })); await lab(() => { __lab.health.water = 6; __lab.health.safe = 0; }); await put(x + 1.9, z); await until(() => __lab.health.water <= 5, 5000);
    await put(x, z + 5, Math.PI, { pitch: 0.02 }); await key('KeyJ'); await wait(700); const jammed = await lab(() => __lab.range.jam); say(`tourniquet : un compartiment perdu au passage du bras, puis bloqué d’une épine (${near(jammed, 1)} s)`); assert.ok(jammed > 0);
  },
  async course({ page, lab, put, key, until, wait }) {
    await lab(() => { localStorage.removeItem('jpl-tools.best'); __lab.course.best = 0; }); await put(0, -2); await page.keyboard.down('KeyW'); const past = (n) => page.waitForFunction((n) => __lab.stage.hero.position.z > n, n, { timeout: 9000 });
    await past(10.6); await key('Space', 250); await past(15.3); await key('Space', 250); await past(20); await key('KeyJ'); await until(() => __lab.stage.hero.character.grounded && __lab.stage.hero.position.y > 5);
    await past(37); await key('KeyJ'); await until(() => __lab.stage.hero.state === 'held' && __lab.stage.hero.position.z > 50 && __lab.stage.hero.character.velocity.y > 3); await key('Space'); await wait(60); await key('KeyJ');
    await until(() => __lab.stage.hero.position.z > 61 && __lab.stage.hero.character.velocity.y > 0); await page.keyboard.up('KeyW'); await key('Space'); await until(() => __lab.stage.hero.position.y < 6 && __lab.stage.hero.character.grounded, 9000).catch(() => {});
    const reached = await lab(() => ({ next: __lab.course.next, z: __lab.stage.hero.position.z, y: __lab.stage.hero.position.y })); say(`parcours : ${near(reached.z, 1)} m après la passerelle, repère n° ${reached.next}`);
    assert.ok(reached.next >= 3, 'the first four marks in one go');
    // The end from the tower, under the poncho, steered with the keys as a hand would: A and D for the side, W and S for the slope.
    await lab(() => { __lab.course.next = 4; }); await put(-15.5, 86, Math.PI, { y: 13.1 }); await page.keyboard.down('KeyW'); await until(() => !__lab.stage.hero.character.grounded); await wait(330); await key('Space', 200); await page.keyboard.up('KeyW');
    const held = new Set(), hold = async (code, on) => { if (on === held.has(code)) return; held[on ? 'add' : 'delete'](code); await page.keyboard[on ? 'down' : 'up'](code); };
    let end;
    for (let t = 0; t < 400; t++) {
      end = await lab(() => { const { stage: { hero }, course, yard } = __lab, s = yard.stops[course.next], p = hero.position, v = hero.velocity; return { next: course.next, best: course.best, state: hero.state, x: p.x, y: p.y, z: p.z, turn: Math.atan2(Math.sin(Math.atan2(s.x - p.x, s.z - p.z) - Math.atan2(v.x, v.z)), Math.cos(Math.atan2(s.x - p.x, s.z - p.z) - Math.atan2(v.x, v.z))), rise: Math.atan2(s.y - p.y, Math.hypot(s.x - p.x, s.z - p.z)) }; });
      if (!end.next || (end.state !== 'gliding' && t > 10)) break;
      await hold('KeyA', end.turn > 0.07); await hold('KeyD', end.turn < -0.07); await hold('KeyW', end.rise < -0.24); await hold('KeyS', end.rise > -0.08); await wait(40);
    }
    for (const code of [...held]) await hold(code, false);
    // Beside the disc: the last metres on foot.
    if (end.next === 8 && end.state !== 'gliding') { await lab(() => { const { stage: { hero }, yard } = __lab, s = yard.stops[8], p = hero.position; hero.camera.yaw = Math.atan2(s.x - p.x, s.z - p.z); }); await page.keyboard.down('KeyW'); await until(() => __lab.course.next === 0, 5000).catch(() => {}); await page.keyboard.up('KeyW'); end = await lab(() => ({ next: __lab.course.next, best: __lab.course.best, state: __lab.stage.hero.state, ...__lab.stage.hero.position })); }
    say(`du haut de la tour au disque, par les trois cerceaux : repère ${end.next} (0 = arrivé), ${end.state}, x ${near(end.x, 1)}, y ${near(end.y, 1)}, z ${near(end.z, 1)}, record ${near(end.best, 1)} s`);
    assert.ok(end.next === 0 && end.best > 0 && await lab(() => Number(localStorage.getItem('jpl-tools.best')) === __lab.course.best), 'the last marks under the poncho, and the record kept');
    // Fallen in the gorge: put back.
    await lab(() => { __lab.course.back.set(0, 5.45, 36); }); await put(3, 52, 0, { y: -13 }); await until(() => __lab.stage.hero.position.y > 4, 6000); say('tombé dans la gorge : ramené au dernier repère');
  },
  async camera({ lab, put, wait }) {
    await lab(() => { const { stage } = __lab, c = stage.camera, q = c.position.clone(); window.cam = { n: 0, cut: 0, turn: 0 }; stage.add({ update(dt) { stage.hero.camera.turn(-cam.turn * dt, 0); c.updateMatrixWorld(); const h = Math.tan(c.fov * Math.PI / 360) * c.near, w = h * c.aspect; let cut = false; for (const [a, b] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { q.set(a * w, b * h, -c.near).applyMatrix4(c.matrixWorld); stage.world.intersectionsWithPoint(q, (col) => { if (col !== stage.hero.character.collider) cut = true; return true; }); } cam.n++; if (cut) cam.cut++; } }); });
    let n = 0, cut = 0;
    for (const [x, z] of [[-4, 26.9], [5.6, 29], [0, 16.2], [31, 20.5], [0, 68], [-11.7, 86], [0, 85.2]]) { await put(x, z); await lab(() => Object.assign(cam, { n: 0, cut: 0, turn: 2.4 })); await wait(2700); const one = await lab(() => { cam.turn = 0; return { ...cam }; }); n += one.n; cut += one.cut; }
    say(`caméra tournée contre sept obstacles : ${cut} image coupée par un mur sur ${n}`); assert.equal(cut, 0);
  },
};

async function touch() {
  const { page, context, lab, put, wait, until, errors } = await start({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true }), cdp = await context.newCDPSession(page), fingers = new Map();
  const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...fingers].map(([id, [x, y]]) => ({ id, x, y })) });
  const middle = async (s) => { const b = await page.locator(s).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const down = async (id, at) => { fingers.set(id, at); await send('touchStart'); }, up = async (id) => { const [x, y] = fingers.get(id); fingers.delete(id); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ id, x, y }] }); };
  const tap = async (s, ms = 80) => { await down(9, await middle(s)); await wait(ms); await up(9); };
  await down(9, [700, 300]); await wait(60); await up(9); await wait(400);
  await put(0, 22); assert.ok(await page.locator('#touch-fire svg').isVisible(), 'the button shows the hook');
  await tap('#touch-fire'); await until(() => __lab.stage.hero.character.grounded && __lab.stage.hero.position.y > 5); say('doigt : grappin jusqu’au toit');
  await put(17.4, 4.7); const boxes = await lab(() => ['touch-stick', 'touch-jump', 'touch-ability', 'touch-fire', 'lab-action', 'water', 'course'].map((id) => document.getElementById(id)).filter((e) => e?.checkVisibility()).map((e) => ({ id: e.id, r: e.getBoundingClientRect().toJSON() })));
  for (const [i, a] of boxes.entries()) { if (a.id !== 'water') assert.ok(Math.min(a.r.width, a.r.height) >= 40, a.id); for (const b of boxes.slice(i + 1)) assert.ok(Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) < 1 || Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) < 1, `${a.id} over ${b.id}`); }
  await tap('#lab-action'); await until(() => __lab.carry.load); await tap('#touch-fire'); await until(() => !__lab.carry.load); say(`doigt : caisse prise et lancée ; boutons de 40 px au moins, sans recouvrement (${boxes.map((b) => b.id).join(', ')})`);
  await lab(() => __lab.works.reset()); await put(25, -1); await tap('#touch-fire'); await until(() => __lab.winch.holding); const z = await lab(() => __lab.works.heavy.translation().z); await tap('#touch-fire', 2000); const moved = z - await lab(() => __lab.works.heavy.translation().z); say(`doigt : lasso, caisse halée de ${near(moved)} m`); assert.ok(moved > 1.5); await tap('#touch-fire');
  await put(-29, -3.7); await until(() => __lab.stage.actions.current?.during); await tap('#lab-action', 3000); assert.ok(await lab(() => __lab.works.valve.open === 1)); say('doigt : vanne ouverte en maintenant');
  assert.deepEqual(errors, []);
  await context.close();
}

try {
  const names = Object.keys(parts).filter((name) => !only.length || only.includes(name));
  if (names.length) {
    const game = await start();
    for (const name of names) {
      try {
        await parts[name](game);
        const { nan, inside, where } = await game.lab(() => ({ nan: log.nan, inside: log.inside, where: log.where }));
        assert.equal(nan, 0, 'NaN'); assert.equal(inside, 0, `in a wall: ${where}`); assert.deepEqual(game.errors, []);
        console.log('ok     ', name);
      } catch (error) {
        failed++;
        console.log('FAILED ', name, error.message.split('\n').slice(0, 3).join(' '), JSON.stringify(await game.lab(() => [log.last, __lab.works.level, __lab.stage.hero.walk.ground, __lab.stage.hero.character.normal, __lab.stage.hero.character.support?.parent()?.bodyType()]).catch((e) => e.message.slice(0, 80))), JSON.stringify(await game.lab(() => ({ p: __lab.stage.hero.position, st: __lab.stage.hero.state, aim: __lab.belt.aimed?.kind, act: __lab.stage.actions.current?.label.toString().slice(0, 40), next: __lab.course.next })).catch(() => null)));
        for (const code of ['KeyW', 'KeyS', 'KeyJ', 'KeyE', 'Space']) await game.page.keyboard.up(code);
        await game.lab(() => { log.nan = log.inside = 0; __lab.stage.setMode('walk'); __lab.stage.controls.enabled = true; });
      }
    }
  }
  if (!only.length || only.includes('touch')) { await touch(); console.log('ok      touch'); }
} catch (error) { failed++; console.log('FAILED ', error.message); } finally { await browser.close(); await server?.close(); }
process.exit(failed ? 1 : 0);
