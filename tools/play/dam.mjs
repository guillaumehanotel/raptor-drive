// « Le barrage qui avait soif » played from the road to the river, with the keys and the mouse and nothing else: no teleport on the way, no forced state.
//   node tools/play/dam.mjs [http://address/] [--water=own|bucket] [--rope=winch|lasso] [--down=drive|whistle] [--shots=dir] [--reload]
// The options are the other ways of doing the same thing. The page is only read. --reload: the page is loaded again at each step, and must
// come back right. While working on it: --from=<step> begins there, --to=<step> ends there.
import { mkdirSync } from 'node:fs';
import { launchOnCard } from '../gpu.mjs';
import { PORT } from '../lab-serve.mjs';

const args = process.argv.slice(2), option = (name, usual) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? usual;
const base = args.find((a) => a.startsWith('http')) ?? `http://127.0.0.1:${PORT}/`, shots = option('shots', ''), from = option('from', ''), to = option('to', ''), hour = option('hour', '16'), water = option('water', 'own'), rope = option('rope', 'winch'), down = option('down', 'drive');
if (shots) mkdirSync(shots, { recursive: true });
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), browser = await launchOnCard(), page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), errors = [], start = Date.now();
await page.addInitScript(() => { window.WebSocket = class { addEventListener() {} send() {} close() {} }; });
page.on('pageerror', (e) => errors.push(e.stack.split('\n').slice(0, 4).join(' | ')));
class Fail extends Error {}
const need = (now, what) => { if (!now) throw new Fail(what); return now; }, wait = (ms) => page.waitForTimeout(ms);

// ---- Eyes: everything in the frame of the world
const SEEN = () => {
  const { stage, stage: { hero, vehicle }, canton } = window.__lab, own = ({ x, y, z }) => [x, y, z], [x, y, z] = own(hero.driving ? vehicle.chassis.translation() : hero.character.at), v = hero.driving ? vehicle.chassis.linvel() : hero.character.velocity, box = document.getElementById('lab-action');
  const { spot, ...seen } = canton.sites.near('barrage')?.seen ?? { absent: true }, look = stage.camera.getWorldDirection(stage.camera.position.clone());
  return { ...seen, x, y, z, vy: v.y, speed: Math.hypot(v.x, v.z), state: hero.state, grounded: hero.character.grounded, carried: hero.character.carry.length() > 0.1, yaw: hero.camera.yaw, camera: own(stage.camera.position), pitch: Math.asin(look.y), heading: vehicle.drawnHeading, truck: own(vehicle.chassis.translation()),
    goal: document.getElementById('goal').textContent, act: box.hidden ? '' : box.textContent.trim(), said: document.getElementById('talk')?.textContent ?? '' };
};
/** A place of the dam: x toward the canyon, y over the crest or null for the ground, z toward the west. */
const D = (...p) => page.evaluate((p) => __lab.canton.sites.near('barrage').seen.spot(...p), p);
const read = () => page.evaluate(SEEN);
/** A machine that held its breath does not take its time from him. */
const until = async (what, limit, each) => { let end = Date.now() + limit, last = Date.now(); for (;;) { const now = await read(), gap = Date.now() - last; last += gap; if (gap > 400) { end += gap * 2; if (each) await free(); } if (what(now)) return now; if (Date.now() > end) return null; if (each) await each(now); await wait(30); } };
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
const drive = async (x, z, { near = 3, limit = 20000, most = 9 } = {}) => {
  let moved = Date.now();
  const done = await until((n) => Math.hypot(x - n.x, z - n.z) < near, limit, async (n) => { const a = wrap(Math.atan2(x - n.x, z - n.z) - n.heading);
    // Its nose against something: he backs away, the wheel the other way, and goes again.
    if (n.speed > 0.5) moved = Date.now(); else if (Date.now() - moved > 1600) { await set({ KeyW: false, KeyS: true, KeyA: a < 0, KeyD: a > 0 }); await wait(1500); await set({ KeyS: false, KeyA: false, KeyD: false }); moved = Date.now(); return; }
    await set({ KeyA: a > 0.05, KeyD: a < -0.05, KeyW: n.speed < most * (Math.abs(a) > 0.6 ? 0.55 : 1), Space: false }); });
  await set({ KeyW: false, KeyA: false, KeyD: false });
  return need(done, `le camion n’arrive pas en ${x}, ${z}`);
};
const halt = async () => { await set({ Space: true }); need(await until((n) => n.speed < 0.4, 6000), 'le camion ne s’arrête pas'); await set({ Space: false }); };
/** The key of the place, once it says what is expected. */
const act = async (label, { hold = 0, limit = 3000 } = {}) => { need(await until((n) => n.act.includes(label), limit), `pas de touche « ${label} » : « ${(await read()).act} »`); if (hold) { await set({ KeyE: true }); await wait(hold); await set({ KeyE: false }); } else await tap('KeyE', 90); };
const door = async (state) => { const there = (n) => (n.state === 'driving') === (state === 'driving') && (state === 'driving' || n.state === 'walking'); await until((n) => Math.abs(n.speed) < 0.4, 2500); for (let k = 0; k < 3; k++) { await wait(250); await tap('KeyX', 90); if (await until(there, 2500)) return wait(400); } need(false, state === 'driving' ? 'il ne remonte pas' : 'il ne descend pas'); };


// ---- The steps. `at`: where --from sets him down, with what was done.
const by = async (x, z, set = {}) => { const [px, , pz] = await D(x, 0, z); return walk(px, pz, { what: `aller en ${x}, ${z}`, ...set }); }, driveBy = async (x, z, set) => { const [px, , pz] = await D(x, 0, z); return drive(px, pz, set); };
const cabin = async () => { const { truck: [x, , z], heading: h } = await read(); await walk(x + 1.75 * Math.cos(h), z - 1.75 * Math.sin(h), { near: 0.5, limit: 14000 }).catch(() => {}); await door('driving'); };
const bumper = async (label) => { const { truck: [x, , z], heading: h } = await read(); await walk(x + 3.3 * Math.sin(h) + 0.8 * Math.cos(h), z + 3.3 * Math.cos(h) - 0.8 * Math.sin(h), { near: 0.8, stop: (n) => /Prendre le câble|Enrouler/.test(n.act) }); if (label) await act(label); };
const has = (n, step) => n.step?.includes(step);
/** The cable from the bumper to a root. */
const hook = async (what, set = {}) => {
  await bumper('Prendre le câble');
  const [x, , z] = (await read())[what].at;
  await walk(x, z, { near: 0.6, stop: (n) => n.act.includes('Attacher à la racine'), limit: 14000, hop: true, ...set });
  await act('Attacher à la racine'); need(await until((n) => n.tied[0]?.[0] === 'both', 1500), 'le câble n’est pas attaché');
};
const CREST = { met: true, hooked: true, watered: true, crest: true }, VALVE = { ...CREST, fist: true, valve: true };
const STEPS = [
  { name: 'arrive', at: { drive: [-1, -110, 0] }, async run() {
    await driveBy(-1, 0, { most: 15, near: 6 }); await driveBy(-1, 44, { most: 9 }); await driveBy(0.5, 57, { most: 5 }); await halt();
    need(await until((n) => has(n, 'met'), 3000), 'Ambroise n’a rien dit'); await picture('arrive');
  } },
  { name: 'arm', at: { drive: [0.5, 57, 0], memory: { met: true } }, async run() {
    await door('out');
    if (rope === 'winch') { await hook('arm'); await bumper(); await set({ KeyE: true }); } else { // the lasso, thrown at what the reticle takes
      await by(6.4, 72, { near: 0.8 }); await aim((n) => n.arm.at); await page.mouse.down({ button: 'left' }); await wait(120); await page.mouse.up({ button: 'left' });
      need(await until((n) => n.tied[0]?.[0] === 'hand', 2500), 'le lasso ne prend pas'); await page.mouse.down({ button: 'left' });
    }
    need(await until((n) => n.arm.phase === 'yank', 9000), 'la racine assoiffée ne se débat pas'); await picture('arm-fights'); need(!has(await read(), 'crest'), 'elle a cédé sans boire');
    await set({ KeyE: false }); if (rope !== 'winch') { await page.mouse.up({ button: 'left' }); await wait(200); }
    if (rope !== 'winch' && (await read()).tied.length) { await page.mouse.click(px, py); await until((n) => !n.tied.length, 1500); }
    await wait(700);
    if (water === 'bucket') { const [x, , z] = (await read()).bucket; await walk(x, z, { near: 1.2, stop: (n) => n.act.includes('Prendre le seau') }); await act('Prendre le seau'); await by(-4.6, 52.4, { near: 0.9, stop: (n) => n.act.includes('Remplir') }); await act('Remplir le seau', { hold: 1100 }); need(await until((n) => n.carrying, 1500), 'le seau reste vide'); }
    const before = (await read()).water;
    await by(6.6, 75.2, { near: 0.8, limit: 14000, stop: (n) => /Verser/.test(n.act) }); await act(water === 'bucket' ? 'Verser le seau' : 'Verser de son eau', { hold: 1200 });
    need(await until((n) => has(n, 'watered'), 1500), 'la racine n’a pas bu'); if (water === 'own') need((await read()).water < before, 'son eau n’a pas baissé'); await wait(900); await picture('arm-drinks');
    if (water === 'bucket') { await act('Poser'); }
    need(await until((n) => n.busy.drunk < 0, 4000), 'elle boit encore');
    if (rope === 'winch') { await bumper(); await set({ KeyE: true }); } else { await by(5.6, 71, { near: 0.8 }); await aim((n) => n.arm.at); await page.mouse.down({ button: 'left' }); await wait(120); await page.mouse.up({ button: 'left' }); need(await until((n) => n.tied[0]?.[0] === 'hand', 2500), 'le lasso ne prend plus'); await page.mouse.down({ button: 'left' }); await set({ KeyS: true }); }
    need(await until((n) => has(n, 'crest'), 14000), 'le bras ne lâche pas'); await page.mouse.up({ button: 'left' }); await set({ KeyE: false, KeyS: false }); await wait(900); await picture('gate-falls');
  } },
  { name: 'cage', at: { walk: [7, 0.2, 44, 0], drive: [0.5, 57, 0], memory: CREST }, async run() {
    if ((await read()).me[2] > 47) { await by(3.4, 54, { near: 1 }); await by(3.4, 41, { near: 1 }); } // round the stall of Ambroise
    await by(8.6, 39, { near: 0.7 }); await by(12, 39, { near: 0.5 }); await act('Descendre');
    need(await until((n) => n.cage.s === 1, 12000), 'la nacelle ne descend pas'); need(await until((n) => Math.abs(n.me[1] + 22) < 0.8, 1500), 'Pete n’est pas descendu avec elle'); await picture('balcony');
  } },
  { name: 'room', at: { walk: [12.4, -21.8, 36, Math.PI], drive: [0.5, 57, 0], memory: CREST }, async run() {
    await by(12.4, 35.5, { near: 0.7 }); await by(11.6, 30.6, { near: 0.6 }); await by(6.6, 30.4, { near: 0.6 }); await picture('room');
    await by(0.5, 33.2, { near: 0.8, stop: (n) => n.act.includes('robinet') }); await act('Ouvrir le robinet'); await wait(900); await picture('drain');
    await by(1.6, 30.0, { near: 0.8, stop: (n) => n.act.includes('aiguille') }); await act('Tourner l’aiguille');
    need(await until((n) => has(n, 'fist'), 6000), 'la racine garde le volant'); await picture('fist'); await wait(1500);
    await by(3.4, 34.2, { near: 0.8 }); await by(5.2, 32, { near: 0.8 }); await by(3.2, 28.4, { near: 0.8 }); // round the gutter
    await by(-1.2, 27.3, { near: 0.7, stop: (n) => n.act.includes('vanne') }); await act('Tourner la vanne', { hold: 2300 });
    need(await until((n) => has(n, 'valve'), 1500), 'la vanne reste fermée'); await by(3.2, 28.4, { near: 0.8 });
  } },
  { name: 'fill', at: { walk: [8, -21.8, 30.4, Math.PI / 2], drive: [0.5, 57, 0], memory: { ...CREST, fist: true } }, async run() {
    if (!has(await read(), 'valve')) { await by(-1.2, 27.3, { near: 0.7, stop: (n) => n.act.includes('vanne') }); await act('Tourner la vanne', { hold: 2300 }); }
    await by(6.6, 30.4, { near: 0.8 }); await by(14.1, 30.4, { near: 0.5 }); await aim(await D(56, -58, 10)); await picture('pipe'); need(await until((n) => n.busy.rush < 0, 11000), 'le bassin ne se remplit pas'); await picture('basin');
    await by(12.6, 36.4, { near: 0.6 }); if ((await read()).cage.s !== 1) { await act('Appeler la nacelle'); need(await until((n) => n.cage.s === 1, 14000), 'la nacelle ne vient pas'); } await by(12.6, 39, { near: 0.5 });
    if (down === 'drive') { await act('Remonter'); need(await until((n) => n.cage.s === 0, 14000), 'la nacelle ne remonte pas'); await by(8.4, 39, { near: 0.7 }); } else { await by(12.6, 39.8, { near: 0.35 }); await act('Descendre'); need(await until((n) => n.cage.s === 2, 18000), 'la nacelle ne descend pas'); await by(25.2, 36, { near: 0.8 }); await by(31, 32, { near: 1.2 }); }
  } },
  { name: 'slide', at: { walk: [6, 0.2, 50, 0], drive: [0.5, 57, 0], memory: VALVE }, async run() {
    if (down === 'drive') {
      await by(1.6, 49, { near: 1.2, hop: true }); await cabin(); // by the road, round the desk and its pebbles
      await driveBy(0.8, 70, { most: 6 }); await driveBy(4.5, 79.5, { most: 5, near: 2.4 }); await driveBy(12, 83.25, { most: 6, near: 2 });
      // Down the middle, as one drives: by where the nose points, not by the side one is on.
      const steer = (n, most) => { const a = wrap(Math.PI / 2 + Math.max(-0.4, Math.min(0.4, 0.09 * (n.me[2] - 83.25))) - (n.heading + 1.41515)); return set({ KeyA: a > 0.05, KeyD: a < -0.05, KeyW: n.speed < most }); };
      const low = need(await until((n) => n.me[0] > 60, 12000, (n) => steer(n, 9)), 'il ne descend pas le déversoir'); await picture('slide'); need(low.me[1] < -25, 'il n’est pas dans la glissière');
      need(await until((n) => n.me[0] > 116, 14000, (n) => steer(n, 8)), 'il s’arrête en route');
      await set({ KeyA: false, KeyD: false }); await halt(); need((await read()).me[1] < -55, 'il n’est pas au fond');
    } else { await tap('KeyG', 90); need(await until((n) => { const [x, , z] = n.truck; return Math.hypot(x - n.x, z - n.z) < 16; }, 60000), 'il ne vient pas quand on le siffle');
      let last = null, since = Date.now(); await until((n) => { const t = n.truck; if (!last || Math.hypot(t[0] - last[0], t[2] - last[2]) > 0.05) { last = t; since = Date.now(); } return Date.now() - since > 900; }, 9000);
      await picture('whistled'); const { truck: [x, , z] } = await read(); await walk(x, z, { near: 2.6 }).catch(() => {}); await door('driving');
    }
  } },
  { name: 'tap', at: { drive: [116, 70, -2.2], memory: VALVE }, async run() {
    if ((await read()).me[0] > 80) { await driveBy(100, 40, { most: 9, near: 5 }); await driveBy(84, 10, { most: 7, near: 4 }); }
    else if ((await read()).me[2] > 20) { await driveBy(70, 30, { most: 7, near: 5 }); await driveBy(86, 14, { most: 6, near: 5 }); await driveBy(80, -2, { most: 5, near: 4 }); } // round the basin
    await driveBy(70, -5, { most: 5 }); await driveBy(64, -5.5, { most: 3, near: 2.2 }); await halt(); await picture('tap');
    await door('out'); await hook('tap'); await cabin(); const seen = [];
    for (let turn = 0; turn < 4 && !has(await read(), 'freed'); turn++) {
      await until((n) => { const { heave, phase } = n.tap ?? {}, key = `${heave} ${phase}`; if (seen.at(-1) !== key) seen.push(key); return has(n, 'freed') || !n.tied.length; }, 40000, async (n) => { await set({ KeyS: true }); if (n.tap?.phase === 'yank' && !seen.shot) { seen.shot = true; await picture('tap-yanks'); } });
      await set({ KeyS: false });
      if (!has(await read(), 'freed')) { need(!(await read()).tied.length, `la grande racine tient toujours : ${seen}`); await door('out'); await hook('tap'); await cabin(); }
    }
    need(has(await read(), 'freed'), 'la grande racine tient toujours'); need([1, 2].every((k) => seen.some((one) => one === `${k} yank` || one === `${k} tired`)), `elle a lâché sans se débattre : ${seen}`);
    await wait(700); await picture('burst'); need(await until((n) => n.busy.freed < 0, 20000), 'l’eau n’arrive pas au bout'); await picture('river');
  } },
  { name: 'share', at: { walk: [66, null, -6, -1], drive: [74, -12, 2], memory: { ...VALVE, freed: true } }, async run() {
    if ((await read()).state === 'driving') { await halt(); await door('out'); }
    await by(62.4, 3, { near: 1.2, limit: 24000, run: true, hop: true, stop: (n) => n.act.includes('Partager') }); await act('Partager le seau', { hold: 1200 }); await wait(1200); await picture('share');
    need(await until((n) => n.done, 16000), 'l’histoire n’est pas finie'); need(await until((n) => n.goal === '', 2000), 'un objectif reste à l’écran');
  } },
  { name: 'back', async run() { await open(); const n = await read(); need(n.done && !n.arm && !n.tap && n.goal === '', 'le barrage a oublié'); await wait(800); await picture('back'); } },
];

async function open(step) {
  await free();
  const query = `labs.html?canton-lab&hour=${hour}&mode=${!step || step.at?.walk ? 'walk' : 'drive'}`;
  for (let k = 0; ; k++) {
    const there = await page.goto(base + query).then(() => page.waitForFunction(() => window.__lab?.canton, null, { timeout: 45000 })).then(() => true, () => false);
    if (there) {
      await page.evaluate(() => __lab.go(2806, -5241, -1.415, 97));
      if (await page.waitForFunction(() => __lab.canton.sites.near('barrage')?.seen, null, { timeout: 20000 }).then(() => true, () => false)) break;
    }
    if (k === 6) throw new Error('Le laboratoire n’a pas démarré');
    await wait(1500);
  }
  await page.addStyleTag({ content: '#panel, #lab-panel, aside { visibility: hidden }' });
  // The mouse is taken before he is set down: this click fires too, and there are rings to catch down there.
  await page.mouse.click(px = 640, py = 360); await wait(700);
  await page.evaluate((at) => {
    if (!at) return;
    const { stage, canton } = __lab, { spot } = canton.sites.near('barrage').seen, turn = -1.41515;
    if (at.drive) { const [x, z, h] = at.drive, p = spot(x, Math.abs(x) < 6 ? 0.1 : null, z); stage.place(p[0], p[2], turn + h, p[1]); }
    if (at.walk) { const [x, y, z, h] = at.walk, p = spot(x, y, z); stage.putPete(p[0], p[2], turn + h, p[1]); }
  }, step?.at);
  await wait(1800);
}

let failed = '';
try {
  const first = Math.max(0, STEPS.findIndex(({ name }) => name === from)), last = to ? STEPS.findIndex(({ name }) => name === to) : STEPS.length - 1;
  // A new game, once: what he does next is kept.
  await page.addInitScript((memory) => { try { if (sessionStorage.getItem('begun')) return; sessionStorage.setItem('begun', '1'); localStorage.clear(); if (memory) localStorage.setItem('jpl-canton', JSON.stringify({ barrage: memory })); } catch { /* the page of an error */ } }, STEPS[first].at?.memory ?? null);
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
console.log(failed || errors.length ? 'raté' : `réussi en ${((Date.now() - start) / 1000).toFixed(0)} s`);
process.exit(failed || errors.length ? 1 : 0);
