// « Le dernier train de midi » played from the road to the whistle, with the keys and the mouse and nothing else: no teleport on the way, no forced state.
//   node tools/play/train.mjs [http://address/] [--way=winch|bags] [--shots=dir] [--reload] [--ride]
// --way: how car five is set upright, by the cable of the truck or by moving its suitcases. --ride: one stays aboard to the end of the line.
// The page is only read. --reload: the page is loaded again at each step, and must come back right. While working on it: --from=<step> begins there, --to=<step> ends there.
import { mkdirSync } from 'node:fs';
import { launchOnCard } from '../gpu.mjs';
import { PORT } from '../lab-serve.mjs';

const args = process.argv.slice(2), option = (name, usual) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? usual;
const base = args.find((a) => a.startsWith('http')) ?? `http://127.0.0.1:${PORT}/`, way = option('way', 'winch'), shots = option('shots', ''), from = option('from', ''), to = option('to', ''), hour = option('hour', '16');
if (shots) mkdirSync(shots, { recursive: true });
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), browser = await launchOnCard(), page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), errors = [], start = Date.now();
await page.addInitScript(() => { window.WebSocket = class { addEventListener() {} send() {} close() {} }; });
await page.addInitScript((late) => { let last = 0; window.__played = 0; const tick = (t) => { window.__played += Math.min(late, t - last); last = t; requestAnimationFrame(tick); }; requestAnimationFrame(tick); }, 100);
page.on('pageerror', (e) => errors.push(e.stack.split('\n').slice(0, 4).join(' | ')));
class Fail extends Error {}
const need = (now, what) => { if (!now) throw new Fail(what); return now; }, wait = (ms) => page.waitForTimeout(ms);

// ---- Eyes: everything in the frame of the world
const SEEN = () => {
  const { stage, stage: { hero, vehicle }, canton } = window.__lab, own = ({ x, y, z }) => [x, y, z], [x, y, z] = own(hero.driving ? vehicle.chassis.translation() : hero.character.at), v = hero.driving ? vehicle.chassis.linvel() : hero.character.velocity, box = document.getElementById('lab-action');
  const { spot, rail, ...seen } = canton.sites.near('train')?.seen ?? { absent: true }, look = stage.camera.getWorldDirection(stage.camera.position.clone());
  return { ...seen, door: document.body.classList.contains('near-vehicle'), played: window.__played ?? 0, run: seen.gone, drive: seen.speed, x, y, z, vy: v.y, speed: Math.hypot(v.x, v.z), state: hero.state, grounded: hero.character.grounded, carried: hero.character.carry.length() > 0.1, yaw: hero.camera.yaw, camera: own(stage.camera.position), pitch: Math.asin(look.y), heading: vehicle.drawnHeading, truck: own(vehicle.chassis.translation()),
    goal: document.getElementById('goal').textContent, act: box.hidden ? '' : box.textContent.trim(), said: document.getElementById('talk')?.textContent ?? '' };
};
/** A place along the rail, `off` m to its right, the side of the cliff; a place in a car. */
const R = (s, off) => page.evaluate(([s, off]) => __lab.canton.sites.near('train').seen.rail(s, off), [s, off]), C = (...p) => page.evaluate((p) => __lab.canton.sites.near('train').seen.spot(...p), p);
const read = () => page.evaluate(SEEN);
// Limits count the time of the game, not of the clock: a machine with much to do draws few images, and the game waits for it.
const until = async (what, limit, each) => { let first = null; const end = Date.now() + limit * 6; for (;;) { const now = await read(); first ??= now.played; if (what(now)) return now; if (now.played - first > limit || Date.now() > end) return null; if (each) await each(now); await wait(30); } };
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
  let hopped = 0; const trail = [], from = Date.now();
  const done = await until((n) => Math.hypot(x - n.x, z - n.z) < near || stop(n), limit, async (n) => {
    trail.push([Date.now() - from, +Math.hypot(x - n.x, z - n.z).toFixed(2), +n.y.toFixed(2), +wrap(Math.atan2(x - n.x, z - n.z) - n.yaw).toFixed(2), n.state[0]].join('/'));
    const a = wrap(Math.atan2(x - n.x, z - n.z) - n.yaw);
    if (view && Math.abs(a) > (Math.hypot(x - n.x, z - n.z) > 1.4 ? 0.16 : 0.6)) await look(n, [n.x + 9 * Math.sin(Math.atan2(x - n.x, z - n.z)), n.y + 0.2, n.z + 9 * Math.cos(Math.atan2(x - n.x, z - n.z))]);
    await set({ ...towards(a), ShiftLeft: run });
    if (hop && n.grounded && Date.now() - hopped > 700) { hopped = Date.now(); await tap('Space', 160); }
  });
  await set({ KeyW: false, KeyA: false, KeyS: false, KeyD: false, ShiftLeft: false });
  if (!done) { const n = await read(); throw new Fail(`${what} : resté en ${n.x.toFixed(1)}, ${n.y.toFixed(1)}, ${n.z.toFixed(1)} (${n.state}) ${trail.slice(0, 3)} … ${trail.slice(-9)}`); }
  return done;
};
const around = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];
const drive = async (x, z, { near = 3, limit = 16000, most = 9 } = {}) => {
  let back = false; // too close beside him to be reached by turning: back a little, the wheels the other way
  const done = await until((n) => Math.hypot(x - n.x, z - n.z) < near, limit, async (n) => {
    const a = wrap(Math.atan2(x - n.x, z - n.z) - n.heading), gap = Math.hypot(x - n.x, z - n.z);
    back = back ? Math.abs(a) > 0.35 && gap < 16 : Math.abs(a) > 1.1 && gap < 9;
    await set(back ? { KeyS: n.speed < 4, KeyW: false, KeyA: a < -0.05, KeyD: a > 0.05, Space: false } : { KeyS: false, KeyA: a > 0.05, KeyD: a < -0.05, KeyW: n.speed < most * (Math.abs(a) > 0.6 ? 0.55 : 1), Space: false });
  });
  await set({ KeyW: false, KeyS: false, KeyA: false, KeyD: false });
  return need(done, `le camion n’arrive pas en ${x}, ${z}`);
};
const halt = async () => { await set({ Space: true }); need(await until((n) => n.speed < 0.4, 6000), 'le camion ne s’arrête pas'); await set({ Space: false }); };
/** The key of the place, once it says what is expected. */
const act = async (label, { hold = 0, limit = 3000 } = {}) => { need(await until((n) => n.act.includes(label), limit), `pas de touche « ${label} » : « ${(await read()).act} »`); if (hold) { await set({ KeyE: true }); await wait(hold); await set({ KeyE: false }); } else await tap('KeyE', 90); };
const door = async (state) => { await wait(250); await tap('KeyX', 90); need(await until((n) => (n.state === 'driving') === (state === 'driving') && (state === 'driving' || n.state === 'walking'), 5000), state === 'driving' ? 'il ne remonte pas' : 'il ne descend pas'); await wait(400); };

// ---- The steps. `at`: where --from sets him down, with what was done.
const onRail = async (s, off, set = {}) => { const [x, , z] = await R(s, off); return walk(x, z, { what: `aller en s ${s}, ${off}`, ...set }); }, driveRail = async (s, off, set) => { const [x, , z] = await R(s, off); return drive(x, z, set); };
const inCar = async (k, x, z, set = {}) => { const [px, , pz] = await C(k, x, 1.2, z); return walk(px, pz, { near: 0.55, limit: 12000, what: `aller dans la voiture ${k}, ${x}, ${z}`, ...set }); };
const cabin = async () => {
  // Any side of the truck will do, as for a player: another one when a rock he has pulled there stands in the way.
  const { truck: [x, , z], heading: h } = await read(), to = (ahead, side, set) => walk(x + ahead * Math.sin(h) + side * Math.cos(h), z + ahead * Math.cos(h) - side * Math.sin(h), { hop: true, limit: 6000, ...set }).catch(() => {});
  for (const [ahead, side] of [[0, 1.8], [0, -1.8], [-3.2, 0], [0, 1.8]]) {
    await to(ahead, side, { near: 0.5, stop: (n) => n.door }); await wait(200);
    if ((await read()).door) break;
    await to(4.6, side || 3, { near: 1.2, limit: 4000 });
  }
  await door('driving');
};
const bumper = async (label) => { const { truck: [x, , z], heading: h } = await read(); const stop = (n) => /Prendre le câble|Enrouler/.test(n.act), to = (ahead, side, set) => walk(x + ahead * Math.sin(h) + side * Math.cos(h), z + ahead * Math.cos(h) - side * Math.sin(h), { near: 0.8, stop, hop: true, ...set });
  // By one flank of the truck or the other when a rock he has pulled there stands before it.
  for (const [ahead, side] of [[3.3, 0.8], [2.2, 1.9], [2.2, -1.9]]) { if (await to(ahead, side, { limit: 7000 }).then(async () => stop(await read()), () => false)) break; await to(1, side < 0 ? -4.5 : 4.5, { near: 1.2, limit: 4000 }).catch(() => {}); }
  need(stop(await read()), 'le treuil du camion est hors de portée'); if (label) { await act(label); if (!await until((n) => n.tied.some(([held]) => held === 'hand'), 1500)) { console.log('  câble pas en main : deuxième essai'); await act(label); need(await until((n) => n.tied.some(([held]) => held === 'hand'), 1500), 'le câble ne vient pas en main'); } } };
const HEADING = 0.52, MEM = { met: true }, CLEAR = { ...MEM, clear: true, fallen: [[2683, 13.8, -2726, 0, 0, 0, 1], [2690, 13.8, -2722, 0, 0, 0, 1], [2688, 13.8, -2728, 0, 0, 0, 1], [2686, 13.5, -2718, 0, 0, 0, 1]] };
const STEPS = [
  { name: 'rocks', at: { drive: [2590, -30, [2552, -9]] }, async run() {
    await driveRail(2568, -21, { most: 9 }); await driveRail(2555, -14.5, { near: 2.2, most: 4 }); await halt(); await picture('rocks');
    await door('out');
    for (let turn = 0; turn < 7; turn++) {
      const off = async (n) => { const s = (await read()).rocks[n], p = await R(2541, 0), a = p[3]; return -(s[0] - p[0]) * Math.cos(a) + (s[2] - p[2]) * Math.sin(a); };
      const now = await read(); if (now.clear) break;
      const left = [3, 0, 1, 2].filter((k) => now.bars[k]).map((k) => [k === 3 ? 0 : Math.hypot(now.rocks[k][0] - now.truck[0], now.rocks[k][2] - now.truck[2]), k]);
      if (!left.length) break;
      const k = left.sort((a, b) => a[0] - b[0])[0][1];
      // The big ones drag the truck as much as it drags them: closer again, for the cable to reach.
      if (Math.hypot(now.rocks[k][0] - now.truck[0], now.rocks[k][2] - now.truck[2]) > 17) { await cabin(); await driveRail(2552, -13, { near: 2.5, most: 4 }); await halt(); await door('out'); }
      await bumper('Prendre le câble');
      const [x, , z] = (await read()).rocks[k], label = k === 3 ? 'Attacher à la poutre' : 'Attacher au rocher';
      await walk(x, z, { near: 1.2, stop: (n) => n.act.includes(label) && Math.hypot(x - n.x, z - n.z) < (k === 3 ? 2.2 : 2.6), limit: 9000, hop: true });
      await act(label); if (!await until((n) => n.tied[0]?.[0] === 'both', 1200)) await act(label);
      const held = need(await until((n) => n.tied[0]?.[0] === 'both', 1200), 'le câble n’est pas attaché').tied[0][1];
      if (k === 3) await picture('hooked');
      await bumper();
      const pulls = []; await set({ KeyE: true }); await until((n) => pulls.push(n.tied[0]?.[2]) && (n.clear || !n.tied.length || Math.hypot(n.rocks[held][0] - n.truck[0], n.rocks[held][2] - n.truck[2]) < (held === 3 ? 6 : 5.2)), 13000); await set({ KeyE: false });
      await picture(`rock-${k}`);
      if ((await read()).clear) break;
      console.log(`  charge ${held} : à ${(await off(held)).toFixed(1)} m de l’axe, câble ${JSON.stringify((await read()).tied)}, ${pulls.slice(-12)} N`);
      if (!(await read()).tied.length) continue;
      const [ax, , az] = (await read()).rocks[held]; await walk(ax, az, { near: 1, hop: true, stop: (n) => n.act.includes('Décrocher') }); if ((await read()).tied.length) await act('Décrocher');
    }
    need(await until((n) => n.clear, 4000), 'la voie reste barrée');
// The last one is let go too, or it follows the truck to the train.
    const { tied: [last], rocks } = await read();
    if (last) { const [ax, , az] = rocks[last[1]]; await walk(ax, az, { near: 1, hop: true, stop: (n) => n.act.includes('Décrocher') }); await act('Décrocher'); }
  } },
  { name: 'five', at: { drive: [2560, -24, [2520, -38]], memory: CLEAR }, async run() {
    if (way === 'winch') {
      if ((await read()).state !== 'driving') await cabin();
      await driveRail(2520, -38, { most: 13, near: 6 }); await driveRail(2440, -40, { most: 13, near: 6 }); await driveRail(2368, -26, { most: 11, near: 5 }); await driveRail(2351, -4, { most: 6 }); await driveRail(2354, 11, { most: 6 }); await driveRail(2386, 21, { most: 6 }); await driveRail(2399, 14, { most: 4, near: 2.2 }); await halt();
      await door('out'); await bumper('Prendre le câble');
      await inCar(4, -4.0, 0, { near: 0.3, hop: false, stop: (n) => n.act.includes('anneau du toit') }); await wait(200); if (!(await read()).act.includes('anneau du toit')) await inCar(4, -4.0, 0, { near: 0.3 });
      await act('Attacher à l’anneau du toit'); await picture('ring');
      await cabin(); await set({ KeyE: true }); need(await until((n) => n.lean < 0.1, 14000), 'la voiture ne bouge pas'); await picture('heave');
      need(await until((n) => n.upright, 6000), 'la voiture ne se redresse pas'); await set({ KeyE: false }); await wait(500); await picture('upright');
      await door('out');
    } else {
      if ((await read()).state !== 'driving') await cabin();
      await driveRail(2520, -38, { most: 13, near: 6 }); await driveRail(2440, -40, { most: 13, near: 6 }); await driveRail(2399, -20, { most: 8, near: 4 }); await halt(); await door('out');
      await onRail(2392, -6, { limit: 20000, near: 1.4 }); await inCar(5, 3, 5.65, { near: 0.25 }); await picture('carpet'); await inCar(5, 0.2, 5.65, { near: 0.4 }); await inCar(4, 0, -5.65, { near: 0.5 }); await inCar(4, 0, -4.2);
      need(!(await read()).upright, 'la voiture s’est redressée toute seule');
      for (const [k, z] of [[0, -3.6], [1, -2.5], [2, 0.55], [3, 1.75], [4, 2.9]]) {
        if ((await read()).upright) break;
        await inCar(4, 0.25, z, { near: 0.35 }); await act('Prendre'); await wait(250);
        await inCar(4, -0.5, z, { near: 0.25 }); await act('Poser'); await wait(500); await picture(`bag-${k}`); { const n = await read(); console.log(`  valise ${k} : penche de ${n.lean.toFixed(3)}, reste ${Math.round(n.weight)} N·m`); }
      }
      need(await until((n) => n.upright, 5000), `la voiture penche encore (${(await read()).weight})`); await picture('upright');
    }
  } },
  { name: 'moulds', at: { rail: [2394, 8, Math.PI], memory: { ...CLEAR, upright: true } }, async run() {
    const inside = await page.evaluate(() => { const s = __lab.canton.sites.near('train').seen, p = __lab.stage.hero.character.at; return p.y > s.spot(4, 0, 1, 0)[1]; });
    if (!inside) { await inCar(4, -3.4, -5.65, { near: 0.25, limit: 15000 }); await inCar(4, 0, -5.65, { near: 0.4 }); await inCar(4, 0, -4.2); }
    await picture('inside');
    const [x, , z] = (await read()).bags[5]; await inCar(4, -0.1, -2); for (let n = 0; n < 4; n++) { await walk(x, z, { near: 1.05, limit: 1500 }).catch(() => {}); await wait(300); if ((await read()).act.includes('Ouvrir la caisse')) break; await inCar(4, -0.2, [-2.2, -0.2][n % 2], { near: 0.4 }); }
    await act('Ouvrir la caisse', { hold: 1100 });
    need(await until((n) => n.moulds, 1500), 'la caisse reste fermée'); await wait(1900); await picture('moulds'); need(await until((n) => !n.shot, 7000), 'l’image ne revient pas à Pete');
  } },
  { name: 'water', at: { car: [4, 0, 1], memory: { ...CLEAR, upright: true, moulds: true } }, async run() {
    await inCar(4, 0, 4.2); await inCar(4, 0, 6.2); await inCar(3, 0, -4.4); await picture('lunch'); await inCar(3, 0, 6.2); await inCar(2, 0, -4.4); await picture('garden'); await inCar(2, 0, 6.2);
    await inCar(1, 0, -5.6); await inCar(1, 0, -3.6, { hop: true }); await inCar(1, 0, -1.4);
    for (let n = 0; ; n++) {
      if ((await read()).arm) break;
      await aim((s) => s.tip); await set({ KeyJ: true }); await until((s) => s.arm, 9000); await set({ KeyJ: false });
      if ((await read()).arm) break;
      need(n < 4, `le bras ne vient pas : ${(await read()).swing}`);
    }
    await picture('arm'); await inCar(1, 0, -2.4, { near: 0.6 }); await act('Tirer la chaîne'); await wait(1500); await picture('water'); await wait(2400); await picture('over');
    need(await until((n) => n.steam, 12000), 'la chaudière ne chauffe pas'); await wait(400); await picture('steam');
  } },
  { name: 'depart', at: { car: [1, 0, 0, 2.8], memory: { ...CLEAR, upright: true, moulds: true, arm: true, steam: true } }, async run() {
    const low = (await C(1, 0, 2.2, 0))[1]; await inCar(1, 0, 4.2, { stop: (n) => n.y < low }); await inCar(1, 0, 5.6, { near: 0.5 }); await inCar(0, 0, -4.4, { near: 0.5 }); await inCar(0, -0.4, -3.5, { near: 0.4 });
    await picture('cab'); await act('Tirer le sifflet'); need(await until((n) => n.shy, 2000), 'le cordon ne répond pas'); await wait(1300); await picture('shy');
    need((await read()).phase === 'still', 'il part au premier petit coup'); await act('Tirer le sifflet'); // louder, as he says
    await wait(1700); await picture('shot');
    need(await until((n) => n.phase === 'run' && n.drive > 1.5 && !n.shot, 9000), 'il ne part pas'); await wait(200); await picture('leaves');
    need(await until((n) => n.run > 60 && n.carried, 20000), 'Pete n’est pas emmené'); await picture('aboard');
    await act('Tirer le sifflet'); // for the pleasure of it, on the way
    need((await read()).done, 'l’histoire n’est pas finie');
    if (args.includes('--ride')) { need(await until((n) => n.phase === 'parked', 120000), 'il ne s’arrête pas'); need(await until((n) => n.grounded && !n.carried, 4000), 'Pete n’est plus à bord'); await wait(800); await picture('parked'); }
  } },
  { name: 'back', async run() { need((await read()).goal === '', 'un objectif reste à l’écran'); await open(); const n = await read(); need(n.done && n.phase === 'parked' && n.run > 600 && n.clear, 'le train a oublié'); await wait(1000); await picture('back'); } },
];

async function open(step) {
  await free();
  const query = `labs.html?canton-lab&hour=${hour}&mode=${step?.at?.drive ? 'drive' : 'walk'}`;
  for (let k = 0; ; k++) {
    const there = await page.goto(base + query).then(() => page.waitForFunction(() => window.__lab?.canton, null, { timeout: 45000 })).then(() => true, () => false);
    if (there) {
      await page.evaluate(() => __lab.go(2600, -2838, 0.52));
      if (await page.waitForFunction(() => __lab.canton.sites.near('train')?.seen, null, { timeout: 15000 }).then(() => true, () => false)) break;
    }
    if (k === 6) throw new Error('Le laboratoire n’a pas démarré');
    await wait(1500);
  }
  await page.addStyleTag({ content: '#panel, #lab-panel, aside { visibility: hidden }' });
  await page.evaluate((at) => {
    if (!at) return;
    const { stage, canton } = __lab, { rail, spot } = canton.sites.near('train').seen;
    if (at.drive) { const [s, off, h] = at.drive, p = rail(s, off), q = rail(...h); stage.place(p[0], p[2], Math.atan2(q[0] - p[0], q[2] - p[2])); }
    if (at.rail) { const [s, off, h] = at.rail, p = rail(s, off); stage.putPete(p[0], p[2], p[3] + h); }
    if (at.car) { const [k, x, z, y = 1.2] = at.car, p = spot(k, x, y, z); stage.putPete(p[0], p[2], rail(2408, 0)[3], p[1]); }
  }, step?.at);
  await wait(900);
  await page.mouse.click(px = 640, py = 360); await wait(300);
}

let failed = '';
try {
  const first = Math.max(0, STEPS.findIndex(({ name }) => name === from)), last = to ? STEPS.findIndex(({ name }) => name === to) : STEPS.length - 1;
  // A new game, once: what he does next is kept.
  await page.addInitScript((memory) => { try { if (sessionStorage.getItem('begun')) return; sessionStorage.setItem('begun', '1'); localStorage.clear(); if (memory) localStorage.setItem('jpl-canton', JSON.stringify({ train: memory })); } catch { /* the page of an error */ } }, STEPS[first].at?.memory ?? null);
  await open(STEPS[first]);
  for (const [k, step] of STEPS.slice(first, last + 1).entries()) {
    const t = Date.now();
    if (k && args.includes('--reload') && step.at) { await open(step); }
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
