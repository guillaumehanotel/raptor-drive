// « Le moulin à l’envers » played from the wheel to the first sack, with the keys and the mouse and nothing else: no teleport on the way, no forced state.
//   node tools/play/mill.mjs [http://address/] [--way=truck|spines] [--shots=dir] [--reload]
// The page is only read: where he is, what is aimed, what he is asked, what turns. --reload: the page is loaded again at each step (and he is set down where the step begins), what was done must come back.
// While working on it: --from=<step> begins there, --to=<step> ends there.
import { mkdirSync } from 'node:fs';
import { launchOnCard } from '../gpu.mjs';
import { PORT } from '../lab-serve.mjs';

const args = process.argv.slice(2), option = (name, usual) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? usual;
const base = args.find((a) => a.startsWith('http')) ?? `http://127.0.0.1:${PORT}/`, way = option('way', 'truck'), shots = option('shots', ''), from = option('from', ''), to = option('to', ''), hour = option('hour', '16');
if (shots) mkdirSync(shots, { recursive: true });
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), browser = await launchOnCard(), page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), errors = [], start = Date.now();
await page.addInitScript(() => { window.WebSocket = class { addEventListener() {} send() {} close() {} }; });
page.on('pageerror', (e) => errors.push(e.stack.split('\n').slice(0, 4).join(' | ')));
class Fail extends Error {}
const need = (now, what) => { if (!now) throw new Fail(what); return now; }, wait = (ms) => page.waitForTimeout(ms);

// ---- Eyes: everything in the frame of the site
const SEEN = () => {
  const { stage, stage: { hero, vehicle }, canton } = window.__lab, { at, heading } = canton.sites.get('moulin'), s = Math.sin(heading), c = Math.cos(heading), own = (p) => { const dx = p.x - at.x, dz = p.z - at.z; return [dx * c - dz * s, p.y - at.y, dx * s + dz * c]; };
  const [x, y, z] = own(hero.driving ? vehicle.chassis.translation() : hero.character.at), v = hero.driving ? vehicle.chassis.linvel() : hero.character.velocity, box = document.getElementById('lab-action'), belt = hero.belt ?? null;
  const camera = own(stage.camera.position), look = stage.camera.getWorldDirection(stage.camera.position.clone());
  return { x, y, z, vy: v.y, speed: Math.hypot(v.x, v.z), state: hero.state, grounded: hero.character.grounded, carried: hero.character.carry.length() > 0.1, yaw: hero.camera.yaw - heading, camera, pitch: Math.asin(look.y), heading: vehicle.drawnHeading - heading, truck: own(vehicle.chassis.translation()), health: null, belt,
    goal: document.getElementById('goal').textContent, act: box.hidden ? '' : box.textContent.trim(), said: document.getElementById('talk')?.textContent ?? '', ...(canton.sites.near('moulin')?.seen ?? { gone: true }) };
};
const read = () => page.evaluate(SEEN);
const until = async (what, limit, each) => { const end = Date.now() + limit; for (;;) { const now = await read(); if (what(now)) return now; if (Date.now() > end) return null; if (each) await each(now); await wait(30); } };
const picture = async (name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };

// ---- Hands
const held = new Set();
const set = async (keys) => { for (const [code, on] of Object.entries(keys)) if (on !== held.has(code)) { held[on ? 'add' : 'delete'](code); await page.keyboard[on ? 'down' : 'up'](code); } };
const free = () => set(Object.fromEntries([...held].map((code) => [code, false])));
const tap = (code, ms = 70) => page.keyboard.press(code, { delay: ms });
let px = 640, py = 360;
/** The view towards a point, by strokes of the mouse. True once it is there. */
const look = async (now, [x, y, z]) => {
  const [cx, cy, cz] = now.camera, dx = x - cx, dz = z - cz, turn = wrap(Math.atan2(dx, dz) - now.yaw), lift = Math.max(-1.1, Math.min(0.7, Math.atan2(y - cy, Math.hypot(dx, dz)))) - now.pitch;
  if (Math.abs(turn) < 0.05 && Math.abs(lift) < 0.07) return true;
  if (!await page.evaluate(() => !!document.pointerLockElement)) { await page.mouse.click(px, py); await wait(120); }
  if (px < 160 || px > 1120 || py < 110 || py > 610) { await wait(40); await page.mouse.move(px = px < 160 ? 1180 : px > 1120 ? 100 : px, py = py < 110 ? 650 : py > 610 ? 70 : py); await wait(40); } // the hand lifted: a stroke that long is left out by src/player/pointer.ts, alone in its image
  await page.mouse.move(px += 0.6 * Math.max(-150, Math.min(150, -turn / 0.0026)), py += 0.6 * Math.max(-120, Math.min(120, -lift / 0.0026)), { steps: 2 });
  return false;
};
const aim = (point, limit = 4000) => { let n = 0; return until(() => n > 1, limit, async (now) => { n = await look(now, typeof point === 'function' ? point(now) : point) ? n + 1 : 0; }); };
const towards = (a) => ({ KeyW: Math.cos(a) > 0.38, KeyS: Math.cos(a) < -0.38, KeyA: Math.sin(a) > 0.38, KeyD: Math.sin(a) < -0.38 });
/** On foot to a point, the view following him as a hand would. */
const walk = async (x, z, { near = 0.6, limit = 9000, run = false, stop = () => false, hop = false, view = true, what = `aller en ${x}, ${z}` } = {}) => {
  let hopped = 0;
  const done = await until((n) => Math.hypot(x - n.x, z - n.z) < near || stop(n), limit, async (n) => {
    const a = wrap(Math.atan2(x - n.x, z - n.z) - n.yaw);
    if (view && Math.abs(a) > 0.5) await look(n, [n.x + 9 * Math.sin(Math.atan2(x - n.x, z - n.z)), n.y + 0.2, n.z + 9 * Math.cos(Math.atan2(x - n.x, z - n.z))]);
    await set({ ...towards(a), ShiftLeft: run });
    if (hop && n.grounded && Date.now() - hopped > 700) { hopped = Date.now(); await tap('Space', 160); }
  });
  await set({ KeyW: false, KeyA: false, KeyS: false, KeyD: false, ShiftLeft: false });
  if (!done) { const n = await read(); throw new Fail(`${what} : resté en ${n.x.toFixed(1)}, ${n.y.toFixed(1)}, ${n.z.toFixed(1)} (${n.state})`); }
  return done;
};
const around = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];
const drive = async (x, z, { near = 3, limit = 16000, most = 9 } = {}) => {
  const done = await until((n) => Math.hypot(x - n.x, z - n.z) < near, limit, async (n) => { const a = wrap(Math.atan2(x - n.x, z - n.z) - n.heading); await set({ KeyA: a > 0.05, KeyD: a < -0.05, KeyW: n.speed < most * (Math.abs(a) > 0.6 ? 0.55 : 1), Space: false }); });
  await set({ KeyW: false, KeyA: false, KeyD: false });
  return need(done, `le camion n’arrive pas en ${x}, ${z}`);
};
const halt = async () => { await set({ Space: true }); need(await until((n) => n.speed < 0.4, 6000), 'le camion ne s’arrête pas'); await set({ Space: false }); };
/** The key of the place, once it says what is expected. */
const act = async (label, { hold = 0, limit = 3000 } = {}) => { need(await until((n) => n.act.includes(label), limit), `pas de touche « ${label} » : « ${(await read()).act} »`); if (hold) { await set({ KeyE: true }); await wait(hold); await set({ KeyE: false }); } else await tap('KeyE', 90); };
const door = async (state) => { await tap('KeyX', 90); need(await until((n) => (n.state === 'driving') === (state === 'driving') && (state === 'driving' || n.state === 'walking'), 5000), state === 'driving' ? 'il ne remonte pas' : 'il ne descend pas'); await wait(400); };

// ---- The steps. `at`: where --from sets him down, with what was done.
/** --brake-first: the brake was let go before the root (with --from=root --to=root). */
const early = args.includes('--brake-first');
const DONE = { root: { met: true, knots: 7, root: true }, brake: { met: true, knots: 7, root: true, brake: true }, water: { met: true, knots: 7, root: true, brake: true, water: true } };
const intoAttic = async () => { await walk(10.5, 4.5, { near: 1.2 }); await walk(8.2, -0.3, { near: 0.7 }); await walk(3.4, -0.1, { near: 0.6 }); };
const upStairs = async () => {
  if ((await read()).x < 1) await walk(1.4, 0.4, { near: 0.6 }); // round the cloth, not over it
  // Three leaps; missed, one starts again from the ground.
  for (let n = 0; ; n++) {
    await walk(...around(2.05, 3.0), { near: 0.5 });
    let up = 1;
    for (const [a, r, y] of [[2.42, 3.6, 1.1], [2.85, 3.78, 1.9], [3.36, 4.0, 3]]) if (up) { const t = await until((s) => Math.hypot(...around(a, r).map((v, k) => v - (k ? s.z : s.x))) < 0.5 && s.y > y - 0.2, 3500, async (s) => { const [x, z] = around(a, r), w = wrap(Math.atan2(x - s.x, z - s.z) - s.yaw); if (Math.abs(w) > 0.5) await look(s, [s.x + 9 * Math.sin(w + s.yaw), s.y + 0.2, s.z + 9 * Math.cos(w + s.yaw)]); await set(towards(w)); if (s.grounded) await tap('Space', 160); }); await set({ KeyW: false, KeyA: false, KeyS: false, KeyD: false }); up = t && await until((s) => s.y > y && s.grounded, 1500); }
    if (up) break;
    if (n === 4) throw new Fail('il ne grimpe pas sur les sacs');
    if ((await read()).z < -2.6) { await walk(-0.75, -3.1, { near: 0.5 }); await walk(-0.65, -0.7, { near: 0.4 }); } // out from behind the cloth, by its left
    await walk(1.6, 0.4, { near: 0.7 });
  }
  for (const a of [3.8, 4.25, 4.7, 5.1]) await walk(...around(a, 4.05), { near: 0.6 });
  await walk(...around(5.55, 3.7), { near: 0.5 });
  need(await until((n) => n.y > 7.1, 1500), 'pas à l’étage des meules');
};
const STEPS = [
  { name: 'park', at: { drive: [2, 34, Math.PI] }, async run() {
    if (way !== 'truck') { await drive(12, 24); await halt(); await door('out'); return; }
    await drive(-14, 22); await drive(-20, 8, { most: 6 }); await drive(-15, -1.5, { near: 2, most: 4 }); await halt();
    await door('out');
  } },
  { name: 'root', at: { put: way === 'truck' ? [-11, 4, -2.2] : [10, 8, 3], drive: [-15, -1.4, Math.PI / 2], memory: early ? { met: true, brake: true } : undefined }, async run() {
    if (way === 'truck') {
      const { truck: [tx, , tz], heading } = await read();
      await walk(tx + 3.4 * Math.sin(heading), tz + 3.4 * Math.cos(heading) + 0.2, { near: 1.1 });
      await act('Prendre le câble');
      await walk(-7.6, -1.6, { near: 0.8 }); await picture('cable');
      await act('Attacher à la racine'); await wait(300);
      const { truck, heading: h } = await read(); await walk(truck[0] - 1.6 * Math.cos(h), truck[2] + 1.6 * Math.sin(h), { near: 0.6 });
      const n = await read(); if (n.state !== 'driving') await door('driving');
      await set({ KeyE: true }); need(await until((s) => s.knots.some((k) => !k), 9000), 'la racine ne souffre pas'); await picture('pull');
      need(await until((s) => s.knots.every((k) => !k), 12000), 'la racine tient encore'); await set({ KeyE: false });
      await wait(400); await picture('freed'); await door('out');
    } else {
      await intoAttic();
      const shoot = async (point, k) => { for (let n = 0; n < 6; n++) { await aim(point); await wait(120); await tap('KeyK', 60); if (await until((s) => !s.knots[k], 900)) return; } throw new Fail(`le nœud ${k} résiste : ${JSON.stringify(await read())}`); };
      await walk(1.6, 0.6); await shoot([0.98, 5.35, 2.95], 0); await picture('spine');
      await walk(-1.8, -1.2); await shoot([-1.45, 4.55, 1.3], 1);
      await upStairs(); await walk(-2.2, 2.6); await shoot([-1.12, 8.75, 0.72], 2);
    }
    need(await until((n) => n.root >= 1, 4000), 'la racine ne part pas');
    if (early) need(await until((n) => n.rotor > 0.2, 7000), 'frein déjà lâché, les ailes ne partent pas');
  } },
  { name: 'brake', at: { put: [-9.6, 8, 2.6], memory: DONE.root }, async run() {
    if ((await read()).y < 6) { const n = await read(); if (n.x < 4) { if (n.x < -13) await walk(-17.5, 6, { near: 1.2 }); /* round the truck */ await walk(-10, 6, { near: 1.5, run: true }); await walk(-6, 13, { near: 1.5, run: true }); await walk(6, 13, { near: 1.5, run: true }); } await intoAttic(); await picture('attic'); await upStairs(); }
    await picture('stones');
    await walk(-1.4, 3.3, { near: 0.6 }); await walk(1.7, 2.9, { near: 0.7 });
    await act('Relâcher le frein', { hold: 1100 });
    need(await until((n) => n.rotor > 0.2, 7000), 'les ailes ne partent pas');
  } },
  { name: 'ride', at: { put: [9, 9, 3], memory: DONE.brake }, async run() {
    if ((await read()).y > 6) { await walk(2.4, 3.3, { near: 0.35, limit: 4000 }); await picture('window'); await walk(5.2, 7.0, { near: 1.2, hop: true, stop: (n) => n.y < 1.5, limit: 6000 }); need(await until((n) => n.y < 1.5 && n.grounded, 5000), 'pas redescendu'); }
    for (let n = 0; ; n++) {
      await walk(9.0, 7.7, { near: 0.5 });
      // A board has just gone up: the next one is six seconds away.
      need(await until((s) => s.boards.some(([x, y]) => x > 6 && y > 1.2 && y < 2.4), 9000), 'aucune planche ne passe');
      await walk(6.95, 7.72, { near: 0.3, view: false, limit: 5000 });
      if (await until((s) => s.carried && s.y > 1, 7000)) break;
      if (n === 2) throw new Fail('il ne monte pas sur la planche');
    }
    await aim([0, 13, 3], 1500); await picture('ride');
    const top = need(await until((s) => s.y > 10.75 || (!s.carried && s.y < 6), 14000), 'il n’arrive pas en haut'); need(top.y > 10, `tombé de la planche en ${top.x.toFixed(1)}, ${top.y.toFixed(1)}`);
    await walk(0.4, 6.4, { near: 0.7, limit: 4000 }); need(await until((s) => s.grounded && !s.carried && s.y > 11, 1500), 'pas sur la galerie');
    await picture('gallery');
    await walk(0, 4.3, { near: 0.6 });
  } },
  { name: 'water', at: { put: [0, 4.3, Math.PI, 11.3], memory: DONE.brake }, async run() {
    await walk(1.5, 2, { near: 0.6 }); await picture('cellar'); await walk(0.4, 0.2, { near: 0.5 });
    await act('Ouvrir l’eau', { hold: 3200 });
    need(await until((n) => n.water >= 1, 1500), 'l’eau ne vient pas'); await picture('water');
  } },
  { name: 'flour', at: { put: [0.4, 0.4, 0, 11.3], memory: DONE.water }, async run() {
    await walk(-1.35, 1.95, { near: 0.25, stop: (n) => n.y < 10 }); need(await until((n) => n.y < 7.6 && n.grounded, 4000), 'pas descendu par le trou');
    await walk(-3.0, 2.9, { near: 0.5 });
    for (const a of [5.1, 4.6, 4.1, 3.6]) await walk(...around(a, 4.05), { near: 0.6 });
    await walk(-1.3, -2.35, { near: 0.3, stop: (n) => n.y < 1.2 }); /* beside the cloth, which would send him back up */ need(await until((n) => n.y < 1.3 && n.grounded, 3000), 'pas revenu sur la voûte');
    await walk(-2.7, -1.2, { near: 0.5 }); await walk(-3.1, 1.4, { near: 0.6 }); await walk(0, 1.9, { near: 0.6 });
    await aim([-1.55, 1.2, -1.0]);
    need(await until((n) => n.done, 12000), 'le sac n’est pas compté'); await wait(500); await picture('flour');
  } },
  { name: 'back', async run() { need((await read()).goal === '', 'un objectif reste à l’écran'); await walk(3.6, -0.1); await walk(9, 0.4, { near: 0.8 }); await aim([9.4, 0.8, -0.6]); await picture('garden'); await open(); const n = await read(); need(n.done && n.rotor > 0.2 && n.sack === 1, 'le moulin a oublié'); } },
];

async function open(step) {
  await free();
  const query = `labs.html?canton-lab&hour=${hour}&mode=${step?.at?.drive && !step.at.put ? 'drive' : 'walk'}`;
  for (let k = 0; ; k++) {
    const there = await page.goto(base + query).then(() => page.waitForFunction(() => window.__lab?.canton, null, { timeout: 45000 })).then(() => true, () => false);
    if (there) {
      await page.evaluate(() => __lab.toPlace('moulin'));
      if (await page.waitForFunction(() => !!__lab.canton.sites.near('moulin')?.seen, null, { timeout: 15000, polling: 200 }).then(() => true, () => false)) break;
    }
    if (k === 6) throw new Error('Le laboratoire n’a pas démarré');
    await wait(1500);
  }
  await page.addStyleTag({ content: '#panel, #lab-panel, aside { visibility: hidden }' });
  await page.evaluate((at) => {
    if (!at) return;
    const { stage, canton } = __lab, { at: o, heading } = canton.sites.get('moulin'), s = Math.sin(heading), c = Math.cos(heading), to = (x, z) => [o.x + x * c + z * s, o.z - x * s + z * c];
    if (at.drive) { const [x, z, h] = at.drive; stage.place(...to(x, z), heading + h); }
    if (at.put) { const [x, z, h, y] = at.put; stage.putPete(...to(x, z), heading + h, y === undefined ? undefined : o.y + y); }
  }, step?.at);
  await wait(900);
  await page.mouse.click(px = 640, py = 360); await wait(300);
}

let failed = '';
try {
  const first = Math.max(0, STEPS.findIndex(({ name }) => name === from)), last = to ? STEPS.findIndex(({ name }) => name === to) : STEPS.length - 1;
  // A new game, once: what he does next is kept.
  await page.addInitScript((memory) => { try { if (sessionStorage.getItem('begun')) return; sessionStorage.setItem('begun', '1'); localStorage.clear(); if (memory) localStorage.setItem('jpl-canton', JSON.stringify({ moulin: memory })); } catch { /* the page of an error */ } }, STEPS[first].at?.memory ?? null);
  await open(STEPS[first]);
  for (const [k, step] of STEPS.slice(first, last + 1).entries()) {
    const t = Date.now();
    if (k && args.includes('--reload') && step.at?.put) { await open(step); }
    await step.run(); await free();
    const n = await read();
    console.log(`${step.name.padEnd(6)} ${((Date.now() - t) / 1000).toFixed(0).padStart(3)} s   ${n.goal || '—'}`);
  }
} catch (error) { failed = error instanceof Fail ? error.message : error.stack; await picture('failed').catch(() => {}); const n = await read().catch(() => null); console.log('ÉCHEC', failed, JSON.stringify(n, (_, v) => (typeof v === 'number' ? +v.toFixed(2) : v))); }
await free().catch(() => {});
await browser.close();
if (errors.length) console.log('Exceptions :', [...new Set(errors)].join('\n'));
console.log(failed || errors.length ? 'raté' : `réussi en ${((Date.now() - start) / 1000).toFixed(0)} s, chemin « ${way} »`);
process.exit(failed || errors.length ? 1 : 0);
