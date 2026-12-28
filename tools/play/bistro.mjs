// « Le bistrot des Racines » reopened, from the road to the first soup and the evening after, with the keys and the mouse and nothing else: no teleport on the way, no forced state.
//   node tools/play/bistro.mjs [http://address/] [--way=hand|truck] [--shots=dir] [--reload] [--clumsy]
// hand: the root gets its share, the windlass is turned. truck: the root is torn off, then the pot hoisted, with the winch and the wheels.
// --clumsy: everything the wrong way round, one part at a time (--from=x --to=x).
// The page is only read. --reload: loaded again at each step. While working on it: --from=<step>, --to=<step>.
import { mkdirSync } from 'node:fs';
import { launchOnCard } from '../gpu.mjs';
import { PORT } from '../lab-serve.mjs';

const args = process.argv.slice(2), option = (name, usual) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? usual;
const base = args.find((a) => a.startsWith('http')) ?? `http://127.0.0.1:${PORT}/`, way = option('way', 'hand'), shots = option('shots', ''), from = option('from', ''), to = option('to', ''), hour = option('hour', '16');
if (shots) mkdirSync(shots, { recursive: true });
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), browser = await launchOnCard(), page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), errors = [], start = Date.now();
await page.addInitScript(() => { window.WebSocket = class { addEventListener() {} send() {} close() {} }; });
page.on('pageerror', (e) => errors.push(e.stack.split('\n').slice(0, 4).join(' | ')));
class Fail extends Error {}
const need = (now, what) => { if (!now) throw new Fail(what); return now; }, wait = (ms) => page.waitForTimeout(ms);

// ---- Eyes: everything in the frame of the site
const SEEN = () => {
  const { stage, stage: { hero, vehicle }, canton } = window.__lab, { at, heading } = canton.sites.get('bistrot'), s = Math.sin(heading), c = Math.cos(heading), own = (p) => { const dx = p.x - at.x, dz = p.z - at.z; return [dx * c - dz * s, p.y - at.y, dx * s + dz * c]; };
  const [x, y, z] = own(hero.driving ? vehicle.chassis.translation() : hero.character.at), v = hero.driving ? vehicle.chassis.linvel() : hero.character.velocity, box = document.getElementById('lab-action'), belt = hero.belt ?? null;
  const camera = own(stage.camera.position), look = stage.camera.getWorldDirection(stage.camera.position.clone());
  return { x, y, z, vy: v.y, speed: Math.hypot(v.x, v.z), state: hero.state, grounded: hero.character.grounded, carried: hero.character.carry.length() > 0.1, yaw: hero.camera.yaw - heading, camera, pitch: Math.asin(look.y), heading: vehicle.drawnHeading - heading, truck: own(vehicle.chassis.translation()), health: null, belt,
    goal: document.getElementById('goal').textContent, act: box.hidden ? '' : box.textContent.trim(), said: document.getElementById('lab-say')?.textContent ?? '', ...(canton.sites.near('bistrot')?.seen ?? { gone: true }) };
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
  if (px < 220 || px > 1060 || py < 160 || py > 560) await page.mouse.move(px = 640, py = 360); // the hand lifted: seen by the game as one stroke, corrected by the next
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
    if (view && Math.abs(a) > 0.28) await look(n, [n.x + 9 * Math.sin(Math.atan2(x - n.x, z - n.z)), n.y + 0.2, n.z + 9 * Math.cos(Math.atan2(x - n.x, z - n.z))]);
    await set({ ...towards(a), ShiftLeft: run });
    if (hop && n.grounded && Date.now() - hopped > 700) { hopped = Date.now(); await tap('Space', 160); }
  });
  await set({ KeyW: false, KeyA: false, KeyS: false, KeyD: false, ShiftLeft: false });
  if (!done) { const n = await read(); throw new Fail(`${what} : resté en ${n.x.toFixed(1)}, ${n.y.toFixed(1)}, ${n.z.toFixed(1)} (${n.state})`); }
  return done;
};
const around = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];
const drive = async (x, z, { near = 3, limit = 16000, most = 9 } = {}) => {
  let still = Date.now();
  const done = await until((n) => Math.hypot(x - n.x, z - n.z) < near, limit, async (n) => {
    const a = wrap(Math.atan2(x - n.x, z - n.z) - n.heading);
    if (n.speed > 0.6) still = Date.now(); else if (Date.now() - still > 1500) { await set({ KeyW: false, Space: false, KeyA: a < 0, KeyD: a > 0, KeyS: true }); await wait(1300); await set({ KeyS: false }); still = Date.now(); return; } // against a post: backwards, wheels the other way
    await set({ KeyA: a > 0.05, KeyD: a < -0.05, KeyW: n.speed < most * (Math.abs(a) > 0.6 ? 0.45 : 1), Space: Math.abs(a) > 1.1 && n.speed > 3.5 }); // too fast beside a point, one goes round it for ever
  });
  await set({ KeyW: false, KeyA: false, KeyD: false, Space: false });
  return need(done, `le camion n’arrive pas en ${x}, ${z}`);
};
const halt = async () => { await set({ Space: true }); need(await until((n) => n.speed < 0.4, 6000), 'le camion ne s’arrête pas'); await set({ Space: false }); };
/** The key of the place, once it says what is expected. */
const act = async (label, { hold = 0, limit = 3000 } = {}) => { need(await until((n) => n.act.includes(label), limit), `pas de touche « ${label} » : « ${(await read()).act} »`); if (hold) { await set({ KeyE: true }); await wait(hold); await set({ KeyE: false }); } else await tap('KeyE', 90); };
const door = async (state) => { await tap('KeyX', 90); need(await until((n) => (n.state === 'driving') === (state === 'driving') && (state === 'driving' || n.state === 'walking'), 5000), state === 'driving' ? 'il ne remonte pas' : 'il ne descend pas'); await wait(400); };

// ---- The steps. `at`: where --from sets him down, with what was done.
/** Beside the truck, his hand on its cable; then to a point, and tied to `label`. */
const cable = async (x, z, label) => {
  const { truck: [tx, , tz], heading } = await read();
  await walk(tx + 3.5 * Math.sin(heading) + 0.6, tz + 3.5 * Math.cos(heading), { near: 1.1 });
  await act('Prendre le câble'); await walk(x, z, { near: 0.8 }); if (label) await act(label); await wait(300);
};
const aboard = async () => { const { truck, heading: h, x, z } = await read(), [near] = [1.75, -1.75].map((d) => [truck[0] - d * Math.cos(h), truck[2] + d * Math.sin(h)]).sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z)); await walk(...near, { near: 0.6 }); if ((await read()).state !== 'driving') await door('driving'); };
/** Takes the chair number k where it lies and puts it down by that place. */
const PLACES = [[-6.0, 3.4, [0.2, 3.0]], [-2.7, 6.3, [-1.5, 1.4]], [2.0, 6.5, [-1.4, 1.5]], [4.9, 3.3, [-1.3, 0.2, 1.7]]].flatMap(([x, z, turns]) => turns.map((a) => [x + Math.sin(a) * 0.8, z + Math.cos(a) * 0.8]));
const bring = async (k, place) => {
  const { chairs } = await read(), [x, , z] = chairs[k].at;
  await walk(x, z, { near: 0.85, run: Math.hypot(x, z) > 20, limit: 16000 }); await act('Prendre la chaise');
  await walk(...PLACES[place], { near: 0.75, run: false, limit: 20000 }); await act('Poser');
  need(await until((n) => n.chairs[k].place >= 0, 2500), `la chaise ${k} ne se range pas`);
};
const DONE = { water: { met: true, free: true, shared: true, water: true }, pot: { met: true, free: true, shared: true, water: true, pot: true, dropped: true }, chairs: { met: true, free: true, shared: true, water: true, pot: true, dropped: true, chairs: [2, 5, 3, -1, -1, -1] } };
DONE.light = { ...DONE.chairs, lit: true, served: 1 };
let STEPS = [
  { name: 'arrive', at: { drive: [4, 86, Math.PI] }, async run() {
    await picture('road'); await drive(2.8, 60); await drive(3.2, 46); await picture('lane');
    if (way === 'truck') { await drive(2.6, 35); await drive(1.6, 26, { most: 6 }); await drive(8, 17, { near: 2, most: 5 }); } else { await drive(2.6, 35); await drive(1.6, 26, { most: 6 }); await drive(6.5, 18, { near: 2, most: 5 }); }
    await halt(); await door('out'); need((await read()).goal.startsWith('Rouvrir'), 'aucun objectif à l’arrivée');
  } },
  { name: 'water', at: { put: way === 'truck' ? [14, 20, Math.PI] : [8, 17, 2.6], drive: way === 'truck' ? [8, 17, 2.4] : undefined, memory: { met: true } }, async run() {
    if (way === 'truck') {
      await cable(10.7, 9.4, ''); await walk(10.7, 1.4, { near: 0.7 }); await act('Attacher à la racine'); await aboard();
      await set({ KeyE: true }); need(await until((n) => n.coil > 0, 14000), 'la racine tient encore'); await set({ KeyE: false }); await door('out');
      await walk(9.8, 11, { near: 1.2 }); await walk(10.6, 4.4, { near: 0.8 });
    } else {
      await walk(5.6, 13.4, { near: 0.9 }); await walk(12.4, 17.2, { near: 0.9 }); await walk(14.4, 14, { near: 0.9 }); await walk(13.8, 11, { near: 0.7 }); await picture('root'); await act('Donner sa part', { hold: 2500 });
      need(await until((n) => n.shared, 1500), 'la vasque ne se remplit pas'); await aim([14, 0.6, 2.2]); await wait(1500); await picture('coil');
    }
    need(await until((n) => n.coil >= 1, 7000), 'la racine ne lâche pas');
    if (way === 'hand') { await walk(14, 17, { near: 0.8 }); await walk(9.8, 16.6, { near: 1 }); await walk(10.2, 9.6, { near: 0.9 }); await walk(10.6, 4.4, { near: 0.7 }); } await act('Ouvrir l’eau du bistrot', { hold: 2500 }); need(await until((n) => n.water, 3000), 'l’eau ne vient pas');
    await wait(700); await picture('water');
  } },
  { name: 'pot', at: { put: [9.6, 12, -1], drive: way === 'truck' ? [8, 17, 2.4] : undefined, memory: DONE.water }, async run() {
    if (way === 'truck') {
      await walk(9.6, 12, { near: 1.2 }); await aboard();
      await set({ KeyS: true }); need(await until((n) => n.z > 32, 9000), 'le camion ne recule pas'); await set({ KeyS: false }); await halt(); await drive(-9, 27, { most: 6, near: 3 }); await drive(-17, 21, { most: 5, near: 3 }); await drive(-15.5, 15, { most: 4, near: 2 }); await halt(); await door('out');
      const { tail } = await read(); await cable(tail[0] + 0.3, tail[2] + 0.5, 'Attacher à la corde'); await aboard();
      await set({ KeyS: true }); need(await until((n) => n.pot > 0.3, 9000), 'la marmite ne bouge pas'); await picture('hoist'); need(await until((n) => n.pot >= 1, 14000), 'la marmite ne monte pas'); await set({ KeyS: false }); await halt(); await door('out');
    } else {
      await walk(4, 11.6, { near: 1.2 }); await walk(-3.5, 9.6, { near: 1 }); await walk(-8.2, 6.4, { near: 0.7 }); await aim([-1.2, 1, 13.2], 1500); await picture('fallen');
      await act('Hisser la marmite'); await set({ KeyE: true }); await wait(3300); await aim([0, 4, 7], 1500); await picture('hoist'); need(await until((n) => n.pot >= 1, 8000), 'la marmite ne monte pas'); await set({ KeyE: false });
    }
    await wait(500); await aim([0, 5, 3], 1500); await picture('hung'); need((await read()).chairs[3].loose, 'la chaise de la racine n’est pas tombée');
  } },
  { name: 'chairs', at: { put: [-7.5, 7, 0], memory: DONE.pot }, async run() { await bring(3, 1); await bring(4, 2); await picture('chair'); await bring(2, 4); need((await read()).goal === 'Allumer', 'il manque encore quelque chose'); } },
  { name: 'light', at: { put: [1.5, 3, Math.PI], memory: DONE.chairs }, async run() {
    await walk(-0.3, 7.6, { near: 0.7 }); await walk(-0.2, 4.4, { near: 0.8 }); await walk(1.95, -0.7, { near: 0.7 }); await act('Allumer'); need(await until((n) => n.lit >= 0, 800), 'rien ne s’allume');
    await walk(0.4, 1.4, { near: 0.8 }); await aim([0.2, 5, 12], 2000); await until((n) => n.lit > 3, 4000); await picture('strings'); await walk(-0.2, 4.6, { near: 0.8 }); await walk(-0.2, 9.4, { near: 0.8 }); await aim([1, 1.6, 40], 1500); await until((n) => n.lit > 8, 6000); await picture('lights');
  } },
  { name: 'soup', at: { put: [1, 8, 0], memory: DONE.chairs }, async run() {
    need(await until((n) => n.guests[0].mode === 'coming', 4000), 'personne ne vient'); await wait(4000); await picture('gaspard');
    need(await until((n) => n.guests[0].mode === 'there' && n.guests[0].place >= 0, 26000), 'le Cousin ne s’assoit pas');
    need(await until((n) => n.soup.out === 'counter', 12000), 'pas de soupe'); await walk(-0.9, 0.2, { near: 0.9 }); await walk(-1.1, -1.1, { near: 0.4 }); await picture('counter'); await act('Prendre la soupe');
    const { at: [x, , z] } = (await read()).guests[0]; await walk(x, z, { near: 1.5 }); await act('Servir'); need(await until((n) => n.done, 1000), 'la réouverture n’est pas comptée'); await wait(900); await picture('served');
  } },
  { name: 'evening', at: { put: [0.5, 5, 0], memory: { ...DONE.light, served: 1 }, jobs: ['roots-bistro'], hour: 19.4 }, async run() { // the second one comes on foot, the same evening
    await aim([2, 1.4, 40], 1500); need(await until((n) => n.guests[7].mode === 'walking' || n.guests[7].mode === 'there', 25000), 'Un-Doigt ne vient pas'); await until((n) => n.guests[7].at[2] < 17, 16000); await picture('evening-1'); need(await until((n) => n.guests[7].mode === 'there', 40000), 'Un-Doigt ne s’assoit pas');
    for (let k = 0; k < 2 && !(await read()).guests[7].fed; k++) { need(await until((n) => n.soup.out === 'counter', 14000), 'pas de soupe'); await walk(-0.9, 1.2, { near: 0.9 }); await walk(-1.1, -1.0, { near: 0.5 }); await act('Prendre la soupe'); await picture(`evening-soup-${k}`); const { at: [x, , z] } = (await read()).guests.find(({ mode, fed }) => mode === 'there' && !fed); await walk(x, z, { near: 1.5 }); await act('Servir'); await wait(1400); await picture(`evening-served-${k}`); }
    need((await read()).guests[7].fed, 'Un-Doigt n’a pas sa soupe');
  } },
  { name: 'listen', at: { put: [0.5, 8, 0], memory: DONE.light, jobs: ['roots-bistro'], hour: 20 }, async run() {
    await wait(4500);
    const { chairs } = await read(), empty = chairs.find(({ place, by }) => place >= 0 && !by), [x, z] = PLACES[empty.place]; await walk(x, z, { near: 1 }); await act('S’asseoir'); need(await until((n) => n.seated, 900), 'il ne s’assoit pas');
    const heard = new Set(); await until((n) => { if (n.said) heard.add(n.said); return heard.size >= 2; }, 16000); await picture('seated'); need(heard.size >= 2, `on ne parle pas : ${[...heard]}`);
    await set({ KeyW: true }); need(await until((n) => !n.seated, 2500), 'il ne se relève pas'); await free();
  } },
  { name: 'back', async run() { need((await read()).goal === '', 'un objectif reste à l’écran'); const { chairs } = await read(); await open({ at: { hour: 20 } }); const n = await read(); need(n.done && n.lit > 5 && n.water && n.pot === 1 && n.chairs.filter(({ place }) => place >= 0).length === chairs.filter(({ place }) => place >= 0).length, 'le bistrot a oublié'); await picture('back'); } },
];
/** Whoever does everything the wrong way round: --clumsy. Each part starts from its own state. */
const CLUMSY = [
  { name: 'ram', at: { drive: [3, 60, Math.PI] }, async run() { // straight onto the terrace, at speed, then out of the door wherever it stopped
    await set({ KeyW: true }); await until((n) => n.z < 8 || n.speed < 0.5 && n.z < 30, 12000, async (n) => { const a = wrap(Math.atan2(0 - n.x, 2 - n.z) - n.heading); await set({ KeyA: a > 0.05, KeyD: a < -0.05 }); }); await picture('ram-1'); await until((n) => n.speed < 1, 5000); await free(); await halt(); await picture('ram-2'); await door('out'); await wait(600); await picture('ram-3');
    const n = await read(); console.log('truck', n.truck, 'pete', n.x, n.y, n.z, 'chairs', JSON.stringify(n.chairs.map(({ at }) => at)));
  } },
  { name: 'pipe', at: { drive: [13.2, 70, Math.PI] }, async run() { // along the blue pipe, then slantwise over it, then onto its end that stands
    await drive(12.8, 34, { near: 3 }); await picture('pipe-1'); await drive(12.2, 14.5, { near: 1.6, limit: 6000 }).catch(() => {}); await picture('pipe-2'); await set({ KeyW: true }); let worst = 0, still = Date.now(); await until(() => false, 9000, async (n) => { if (n.speed > 0.6) still = Date.now(); worst = Math.max(worst, n.y > 0.32 ? Date.now() - still : 0); }); await free(); await picture('pipe-3'); console.log('astride at most', worst, 'ms', (await read()).truck);
    await set({ KeyS: true }); need(await until((n) => n.speed > 2, 5000), 'le camion est planté sur le tuyau'); await free();
  } },
  { name: 'hop', at: { put: [9.4, 12, 1.5], memory: { met: true } }, async run() { await walk(13.6, 12, { near: 0.7, hop: true, limit: 7000, what: 'sauter le tuyau' }); await walk(13.7, 10.9, { near: 0.8 }); await act('Donner sa part', { hold: 2400 }); need(await until((n) => n.shared, 1500), 'la part n’est pas donnée'); } },
  { name: 'valve', at: { put: [9, 9, 2], memory: { met: true } }, async run() { // the tap of the house first: nothing can come
    await walk(10.6, 4.4, { near: 0.7 }); await picture('valve-0'); await act('Ouvrir l’eau du bistrot', { hold: 2200 }); await picture('valve-1'); let n = await read(); need(!n.water, 'l’eau vient alors que la racine serre'); console.log('goal', n.goal, 'said', n.said, 'act', n.act); await wait(1500);
    await walk(10.2, 9.6, { near: 0.9 }); await walk(9.8, 16.6, { near: 1 }); await walk(14.2, 14.5, { near: 0.9 }); await walk(13.8, 11, { near: 0.7 }); await picture('valve-2'); await act('Donner sa part', { hold: 700 }); await wait(500); await act('Donner sa part', { hold: 1600 }); need(await until((m) => m.shared, 1500), 'la part n’est pas donnée'); await aim([12.2, 0.8, 1.2], 1500);
    for (let k = 3; k < 7; k++) { await wait(900); await picture(`valve-${k}`); } need(await until((m) => m.water, 6000), 'l’eau n’arrive pas seule');
  } },
  { name: 'again', at: { put: [13.8, 11, 3], memory: { met: true, shared: true } }, async run() { need(await until((n) => n.coil > 0.5, 6000), 'part donnée, page rechargée : la racine serre pour toujours'); } },
  { name: 'pot', at: { put: [-7.8, 7.5, 3], memory: DONE.water }, async run() { // half way up, gone, back; a chair thrown away
    await walk(-8.2, 6.4, { near: 0.7 }); await act('Hisser la marmite'); await set({ KeyE: true }); await until((n) => n.pot > 0.55, 9000); await set({ KeyE: false }); await wait(2500); let n = await read(); console.log('half', n.pot, JSON.stringify(n.chairs[3]), JSON.stringify(n.chairs[4])); await aim([-1, 3, 9], 1500); await picture('pot-1');
    await walk(-1.2, 11.4, { near: 0.8, limit: 12000 }); await aim([0, 5, 6], 1200); await picture('pot-2'); await walk(-1.3, 12.3, { near: 0.8 }); await act('Prendre la chaise'); await aim([-10, 2, 40], 1500); await walk(-3, 16, { near: 0.8 }); await page.mouse.down(); await wait(80); await page.mouse.up(); await wait(1600); await picture('pot-3'); n = await read(); console.log('thrown', JSON.stringify(n.chairs[4]));
    const [x, , z] = n.chairs[4].at; await walk(x, z, { near: 0.9 }); await act('Prendre la chaise'); await walk(0, 10, { near: 1, limit: 12000 }); await act('Poser'); await wait(900); n = await read(); console.log('put down off the tables', JSON.stringify(n.chairs[4]), n.goal); await picture('pot-4');
  } },
  { name: 'spill', at: { put: [1, 6, 0], drive: [-9, 21, 2.6], memory: { ...DONE.chairs, lit: true } }, async run() { // the truck where the cart parks, the soup spilled, the way of the guest barred
    await wait(1200); await picture('soup-0'); need(await until((n) => n.guests[0].mode === 'there', 40000), 'le Cousin n’arrive pas'); console.log('guest', JSON.stringify((await read()).guests[0])); need(await until((n) => n.soup.out === 'counter', 12000), 'pas de soupe'); await walk(-0.9, 0.4, { near: 0.9 }); await walk(-1.1, -1.0, { near: 0.5 }); await act('Prendre la soupe'); await picture('soup-1'); await aim([2, 2, 30], 1500);
    await page.mouse.down(); await wait(80); await page.mouse.up(); await wait(700); await picture('soup-2'); await wait(1500); console.log('after the throw', (await read()).goal, (await read()).soup.out);
    need(await until((n) => n.soup.out === 'counter', 12000), 'pas de deuxième soupe'); await walk(-0.9, 0.4, { near: 0.9 }); await walk(-1.1, -1.0, { near: 0.5 }); await act('Prendre la soupe'); const { at: [x, , z] } = (await read()).guests[0]; await walk(x, z, { near: 1.6 }); await act('Servir'); need(await until((n) => n.done, 1500), 'pas compté'); await wait(1500); await picture('soup-3'); await wait(5000); await picture('soup-4');
  } },
  { name: 'bowl', at: { put: [1, 6, 0], memory: { ...DONE.chairs, lit: true } }, async run() { // the soup waits on the counter for as long as it is not taken
    need(await until((n) => n.soup.out === 'counter', 30000), 'pas de soupe'); const seen = []; const t = Date.now(); while (Date.now() - t < 12000) { const { soup } = await read(), key = `${soup.out} ${soup.at[1].toFixed(1)}`; if (seen.at(-1) !== key) seen.push(key); await wait(100); } console.log(seen.join(' > ')); await picture('bowl'); need(seen.every((one) => one.startsWith('counter')), 'la soupe ne tient pas sur le comptoir');
  } },
  { name: 'barred', at: { put: [1.5, 1, Math.PI], drive: [3, 40, 1.4], memory: DONE.chairs }, async run() { // the truck across the lane: he rings, then walks round it
    await walk(1.95, -0.7, { near: 0.7 }); await act('Allumer'); await wait(3600); await picture('barred-lit'); await walk(-0.2, 9.4, { near: 0.9 }); await walk(-1.5, 27, { near: 1, run: true, limit: 14000 }); await until((n) => n.guests[0].mode === 'walking', 30000, async () => { await aim([3, 1.6, 44], 200); }); await picture('barred-ring'); await aim([3, 1.6, 40], 1500); let least = 99, sunk = 99;
    const there = await until((n) => n.guests[0].mode === 'there', 60000, async (n) => { const { mode, at: [x, y, z] } = n.guests[0]; if (mode === 'walking') { least = Math.min(least, Math.hypot(x - n.truck[0], z - n.truck[2])); if (z < 9) sunk = Math.min(sunk, y); if (!n.shot) await picture(`barred-${Math.round(z / 6)}`); } });
    need(there, 'le Cousin n’arrive pas'); console.log('nearest to the truck', least.toFixed(2), 'lowest on the terrace', sunk.toFixed(2)); need(least > 1.5, 'il traverse le camion'); need(sunk > 0.05, 'il marche dans les dalles');
  } },
  { name: 'leave', at: { put: [-7.8, 7.5, 3], drive: [-6, 24, 0.2], memory: DONE.water }, async run() { // a chair in his arms, the pot half way up: he drives off, far, then comes back
    await walk(-8.2, 6.4, { near: 0.7 }); await act('Hisser la marmite'); await set({ KeyE: true }); await until((n) => n.pot > 0.5, 9000); await set({ KeyE: false }); await wait(600);
    const [x, , z] = (await read()).chairs[0].at; await walk(x, z, { near: 0.9 }); await act('Prendre la chaise'); await walk(-7, 15, { near: 1.2, limit: 14000 }); await aboard(); await wait(300); let n = await read(); console.log('chair left', JSON.stringify(n.chairs[0]), 'pot', n.pot.toFixed(2));
    await drive(0, 62, { near: 5, most: 14 }); await drive(2, 84, { near: 5, most: 10 }); await drive(150, 98, { near: 14, limit: 30000, most: 22 }).catch(() => {}); await drive(225, 100, { near: 20, limit: 20000, most: 25 }).catch(() => {}); n = await read(); console.log('gone to', n.x?.toFixed(0), n.z?.toFixed(0), n.goal);
    await page.evaluate(() => __lab.toPlace('bistrot')); await wait(2500); n = await read(); console.log('back', n.goal, 'pot', n.pot.toFixed(2), JSON.stringify(n.chairs[0])); need(n.chairs.every(({ at: [cx, , cz] }) => Math.hypot(cx, cz) < 60), 'une chaise est perdue');
  } },
  { name: 'crowd', at: { put: [1, 14.5, Math.PI], memory: { ...DONE.light, chairs: [2, 5, 3, 0, 7, 8], served: 3, visits: 1 }, jobs: ['roots-bistro', 'upside-down-mill', 'last-train', 'dam-root', 'first-delivery'], hour: 10.2 }, async run() { // they come one after the other, before his eyes
    await page.evaluate(() => { __lab.stage.daylight.hour = 17.6; }); await wait(300); const seen = new Set();
    for (let k = 0; k < 9; k++) { await aim([-0.5, 1.0, 2], 700); await picture(`crowd-${k}`); const { guests } = await read(); console.log(k, guests.map(({ who, mode, place, at }) => `${who}:${mode}:${place}:${at.map((v) => v.toFixed(1))}`).join(' ')); await wait(9000); }
  } },
];
async function open(step) {
  await free();
  const query = `labs.html?canton-lab&hour=${step?.at?.hour ?? hour}&mode=${step?.at?.drive && !step.at.put ? 'drive' : 'walk'}`;
  for (let k = 0; ; k++) {
    const there = await page.goto(base + query).then(() => page.waitForFunction(() => window.__lab?.canton, null, { timeout: 45000 })).then(() => true, () => false);
    if (there) {
      await page.evaluate(async (jobs) => { if (jobs) { const { save } = await import('/src/atlas/index.ts'); for (const job of jobs) save.setJob(job, 'done'); } await __lab.toPlace('bistrot'); }, step?.at?.jobs);
      if (await page.waitForFunction(() => __lab.canton.sites.near('bistrot')?.seen, null, { timeout: 15000 }).then(() => true, () => false)) break;
    }
    if (k === 6) throw new Error('Le laboratoire n’a pas démarré');
    await wait(1500);
  }
  await page.addStyleTag({ content: '#panel, #lab-panel, aside { visibility: hidden }' });
  await page.evaluate((at) => {
    if (!at) return;
    const { stage, canton } = __lab, { at: o, heading } = canton.sites.get('bistrot'), s = Math.sin(heading), c = Math.cos(heading), to = (x, z) => [o.x + x * c + z * s, o.z - x * s + z * c];
    if (at.drive) { const [x, z, h] = at.drive; stage.place(...to(x, z), heading + h); }
    if (at.put) { const [x, z, h, y] = at.put; stage.putPete(...to(x, z), heading + h, y === undefined ? undefined : o.y + y); }
  }, step?.at);
  await wait(900);
  await page.mouse.click(px = 640, py = 360); await wait(300);
}

let failed = '';
if (args.includes('--clumsy')) { STEPS = CLUMSY; }
try {
  const first = Math.max(0, STEPS.findIndex(({ name }) => name === from)), last = to ? STEPS.findIndex(({ name }) => name === to) : STEPS.length - 1;
  // A new game, once: what he does next is kept.
  await page.addInitScript((memory) => { try { if (sessionStorage.getItem('begun')) return; sessionStorage.setItem('begun', '1'); localStorage.clear(); if (memory) localStorage.setItem('jpl-canton', JSON.stringify({ bistrot: memory })); } catch { /* the page of an error */ } }, STEPS[first].at?.memory ?? null);
  await open(STEPS[first]);
  for (const [k, step] of STEPS.slice(first, last + 1).entries()) {
    const t = Date.now();
    if (k && (args.includes('--reload') || STEPS === CLUMSY) && step.at?.put) { await open(step); }
    await step.run(); await free();
    const n = await read();
    console.log(`${step.name.padEnd(6)} ${((Date.now() - t) / 1000).toFixed(0).padStart(3)} s   ${n.goal || '—'}`);
  }
} catch (error) { failed = error instanceof Fail ? error.message : error.stack; await picture('failed').catch(() => {}); const n = await read().catch(() => null); console.log('ÉCHEC', failed.replace(/\s+/g, ' '), JSON.stringify(n, (_, v) => (typeof v === 'number' ? +v.toFixed(2) : v))); }
await free().catch(() => {});
await browser.close();
if (errors.length) console.log('Exceptions :', [...new Set(errors)].join('\n'));
console.log(failed || errors.length ? 'raté' : `réussi en ${((Date.now() - start) / 1000).toFixed(0)} s, chemin « ${way} »`);
process.exit(failed || errors.length ? 1 : 0);
