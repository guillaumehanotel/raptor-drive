// « La poste engloutie » played from the dune to the dune, with the keys and the mouse and nothing else: no teleport on the way, no forced state.
//   node tools/play/post.mjs [http://address/] [--way=skylight|lantern|shaft|hasty] [--shots=dir] [--reload]
// --way: in by the broken skylight, by the missing pane of the lantern, or by the shaft of the lift, straight to the cellar, without touching the wheel. `hasty`: he starts the blower with an empty bag and the gate still down, flies out, and must still be able to come back for the letters.
// The page is only read: where he is, what he is asked, how high the sand is. --reload: the page is loaded again at each step (and he is set down where the step begins), what was done must come back.
// While working on it: --from=<step> begins there, --to=<step> ends there.
import { mkdirSync } from 'node:fs';
import { launchOnCard } from '../gpu.mjs';
import { PORT } from '../lab-serve.mjs';

const args = process.argv.slice(2), option = (name, usual) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? usual;
const base = args.find((a) => a.startsWith('http')) ?? `http://127.0.0.1:${PORT}/`, way = option('way', 'skylight'), shots = option('shots', ''), from = option('from', ''), to = option('to', ''), hour = option('hour', '16');
if (shots) mkdirSync(shots, { recursive: true });
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), browser = await launchOnCard(), page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), errors = [], start = Date.now();
await page.addInitScript(() => { window.WebSocket = class { addEventListener() {} send() {} close() {} }; });
page.on('pageerror', (e) => errors.push(e.stack.split('\n').slice(0, 4).join(' | ')));
class Fail extends Error {}
const need = (now, what) => { if (!now) throw new Fail(what); return now; }, wait = (ms) => page.waitForTimeout(ms);

// ---- Eyes: everything in the frame of the site
const SEEN = () => {
  const { stage, stage: { hero, vehicle }, canton } = window.__lab, { at, heading } = canton.sites.get('poste-engloutie'), s = Math.sin(heading), c = Math.cos(heading), own = (p) => { const dx = p.x - at.x, dz = p.z - at.z; return [dx * c - dz * s, p.y - at.y, dx * s + dz * c]; };
  const [x, y, z] = own(hero.driving ? vehicle.chassis.translation() : hero.character.at), v = hero.driving ? vehicle.chassis.linvel() : hero.character.velocity, box = document.getElementById('lab-action'), belt = hero.belt ?? null;
  const camera = own(stage.camera.position), look = stage.camera.getWorldDirection(stage.camera.position.clone());
  return { x, y, z, vy: v.y, speed: Math.hypot(v.x, v.z), state: hero.state, grounded: hero.character.grounded, carried: hero.character.carry.length() > 0.1, yaw: hero.camera.yaw - heading, camera, pitch: Math.asin(look.y), heading: vehicle.drawnHeading - heading, truck: own(vehicle.chassis.translation()), health: null, belt,
    goal: document.getElementById('goal').textContent, act: box.hidden ? '' : box.textContent.trim(), said: document.getElementById('talk')?.textContent ?? '', ...(canton.sites.near('poste-engloutie')?.seen ?? { gone: true }) };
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
const DONE = { loft: { met: true }, sand: { met: true, trap: true }, hall: { met: true, trap: true, bag: true, floor: -4.8 }, sorting: { met: true, trap: true, bag: true, gate: true, booth: true, floor: -4.8 }, cellar: { met: true, trap: true, bag: true, gate: true, booth: true, lift: true, floor: 4 }, wind: { met: true, trap: true, bag: true, gate: true, booth: true, lift: true, blown: true, floor: -4.8 } };
const letter = async (count, label = 'Prendre la lettre') => { await act(label); need(await until((n) => n.letters === count, 1500), `lettre ${count} pas prise`); };
const turn = async (label, ok, what, limit = 5000) => { need(await until((n) => n.act.includes(label), 3000), `pas de touche « ${label} » : « ${(await read()).act} »`); await set({ KeyE: true }); const done = await until(ok, limit); await set({ KeyE: false }); return need(done, what); };
const mark = async (word) => need((await read()).goal.includes(word), `l’objectif ne dit pas « ${word} » : « ${(await read()).goal} »`);
const STEPS = [
  { name: 'road', at: { drive: [60, 50, -2.3] }, async run() {
    await picture('road'); await drive(42, 30, { near: 5 }); await drive(23, 13, { near: 4, most: 6 }); await halt(); await door('walking'); await picture('parked'); await walk(10, 15, { near: 1.2, run: true });
  } },
  { name: 'roof', at: { put: [7, 17, Math.PI, 8.5] }, async run() {
    await wait(600); await mark('Trouver une entrée'); await aim([0, 10, 0], 1500); await picture('arrival');
    if (way === 'lantern') {
      await walk(5.2, 9.5, { near: 1 }); await walk(5, 5, { near: 0.7, hop: true }); await walk(3.2, 4.4, { near: 0.6 }); await walk(0, 3.4, { near: 0.5 }); await picture('pane');
      await walk(0, 1.2, { near: 0.5, hop: true, stop: (n) => n.y < 6 }); need(await until((n) => n.y < 5 && n.grounded, 4000), 'pas tombé dans la salle'); await picture('dropped');
      await walk(0, -2, { near: 0.6, hop: true }); await walk(0.2, -3.2, { near: 0.5, hop: true, stop: (n) => n.y > 3.9 && n.z < -2.8 });
      return;
    }
    await walk(10.5, 8, { near: 1.2, run: true }); await walk(10.5, -6, { near: 1.2, run: true }); await walk(1, -11.5, { near: 1 }); await walk(-2.6, -8.4, { near: 0.6 }); await picture('skylight');
    await walk(SKY[0], SKY[1], { near: 0.5, stop: (n) => n.y < 5.5 }); need(await until((n) => n.y < 5.4 && n.grounded, 4000), 'pas tombé dans le grenier');
    await mark('Ouvrir la trappe'); await picture('loft');
  } },
  { name: 'loft', at: { put: way === 'lantern' ? [0.2, -3.2, Math.PI, 4.05] : [-2.9, -6, 0, 4.7], memory: DONE.loft }, async run() {
    if (way !== 'lantern') { await walk(-4.3, -6.7, { near: 0.5 }); await aim([-4.7, 6, -5.6], 1500); await picture('letter-mill'); await letter(1); }
    if (way === 'shaft') { await walk(0.6, -6.6, { near: 0.5 }); await walk(2.5, -6.6, { near: 0.4, stop: (n) => n.y < 2 }); need(await until((n) => n.y < -2 && n.grounded, 5000), 'pas tombé sur la cabine'); await walk(1.0, -6.6, { near: 0.5, hop: true, stop: (n) => n.y < -4 }); need(await until((n) => n.y < -4 && n.grounded, 3000), 'pas descendu de la cabine'); return; }
    if (way !== 'lantern') { await walk(-1.2, -5.4, { near: 0.4 }); await walk(-1.2, -3.4, { near: 0.4 }); }
    await aim([0, 3.6, 1], 1500); await picture('gallery');
    await walk(4.6, -3.25, { near: 0.5 }); await aim([5, 5, -4], 1200); await turn('Ouvrir la trappe', (n) => n.hall < 3.8, 'le sable ne coule pas');
    await aim([0, 1, 0.6], 1500); await picture('hourglass');
    need(await until((n) => n.hall < -0.3, 14000), 'le sable ne descend pas'); await mark('Dégager le sac');
  } },
  { name: 'bag', at: { put: [4.2, -3.2, 0, 4.05], memory: DONE.sand }, async run() {
    await walk(0.1, -3.2, { near: 0.4 }); await walk(0.1, -1.9, { near: 0.5, stop: (n) => n.y < 3.5 }); need(await until((n) => n.y < 2.4 && n.grounded, 3000), 'pas descendu sur le sable');
    await walk(0.2, -0.5, { near: 0.5 }); await aim([0, 0, 1], 900); await picture('bag');
    await turn('Dégager le sac', (n) => n.hall < -0.4, 'le sac tient'); await walk(2.2, 3.4, { near: 0.7 }); await picture('flood');
    need(await until((n) => n.clear, 9000), 'la salle ne se vide pas'); await mark('Lettres');
  } },
  { name: 'hall', at: { put: [2.2, 3.4, 0, 0.6], memory: DONE.hall }, async run() {
    let count = (await read()).letters;
    await walk(2.9, 3.6, { near: 0.5 }); await letter(++count);
    await walk(1.6, 3.2, { near: 0.6 }); await aim([1.4, 1.2, -2.5], 1500); await picture('counter');
    await walk(4.2, 2.3, { near: 0.4 }); await act('Ouvrir la cabine'); await wait(700); await walk(4.75, 2.3, { near: 0.35 }); await aim([5.7, 1.2, 2.4], 900); await picture('booth'); await letter(++count);
    await walk(3.6, 1.4, { near: 0.6 }); await walk(2.0, -0.6, { near: 0.5 }); await walk(-1.0, -0.85, { near: 0.35 }); await letter(++count);
    await walk(-2.9, -1.4, { near: 0.5 }); await walk(-2.5, -3.1, { near: 0.45 }); await mark('Lever la porte'); await turn('Lever la porte', (n) => n.gate >= 1, 'la porte ne monte pas'); await picture('gate');
    need(await until((n) => n.sorting < -2.2, 7000), 'le tri ne se vide pas');
  } },
  { name: 'tri', at: { put: [-3.4, -3, Math.PI, 0.3], memory: DONE.sorting }, async run() {
    let count = (await read()).letters;
    await walk(-3.4, -5.6, { near: 0.5 }); await aim([-1, 1.4, -9], 1200); await picture('sorting'); await walk(-4.5, -6.2, { near: 0.4 }); await letter(++count);
    await walk(-2.4, -6.0, { near: 0.5 }); await walk(0.3, -6.3, { near: 0.5 }); await aim([1.2, 1, -6.6], 1000); await picture('sea'); await letter(++count, 'Prendre le pli'); await wait(200); await picture('shaft');
    if (args.includes('--call')) { await act('Appeler le monte-charge'); await wait(900); need((await read()).lift < -4.7, 'il monte malgré la lettre'); }
    await walk(-2.4, -6.0, { near: 0.5 }); await walk(-3.4, -5.0, { near: 0.35 }); await walk(-3.3, -2.6, { near: 0.5 });
    await walk(-2.6, -0.6, { near: 0.4 }); await walk(0, 0.6, { near: 0.5, stop: (n) => n.y < -1 }); need(await until((n) => n.y < -1 && n.grounded, 4000), 'pas descendu à la cave');
  } },
  { name: 'cellar', at: { put: way === 'shaft' ? [2.3, -6.6, 0, -4.7] : [0, -2, Math.PI, -3], memory: way === 'shaft' ? DONE.loft : { ...DONE.sorting } }, async run() {
    let count = (await read()).letters;
    if (way === 'shaft') { if ((await read()).x > 2) await walk(3.9, -4.9, { near: 0.5 }); await walk(1.0, -4.9, { near: 0.5 }); await walk(1.0, -6.5, { near: 0.4 }); await walk(2.3, -6.6, { near: 0.35 }); }
    if (way !== 'shaft') { await walk(0.6, -3.4, { near: 0.6 }); await aim([-3, -3, -6.6], 1200); await picture('cellar'); await walk(1.1, -5.4, { near: 0.5 }); await walk(1.6, -6.6, { near: 0.4 }); await walk(2.3, -6.6, { near: 0.35 }); }
    await letter(++count); need(await until((n) => n.y > 3.8 && !n.moving, 5000), 'le monte-charge ne part pas'); await picture('shot-up');
    await act('Descendre'); need(await until((n) => Math.abs(n.y) < 0.3 && !n.moving, 4000), 'pas à la salle de tri'); await act('Descendre'); need(await until((n) => n.y < -4.5 && !n.moving, 4000), 'pas à la cave');
    await walk(1.1, -6.6, { near: 0.4 }); await walk(1.1, -4.9, { near: 0.5 }); await walk(4.2, -4.9, { near: 0.5 }); await walk(4.5, -7.2, { near: 0.4 }); await aim([4.9, -4, -8.4], 1000); await picture('sprout'); await letter(++count);
    await walk(4.2, -4.9, { near: 0.5 }); await walk(0.9, -4.6, { near: 0.5 }); await walk(-0.6, -4.7, { near: 0.4 });
    await turn('Lancer la Soufflante', (n) => n.blown, 'la Soufflante ne part pas');
  } },
  { name: 'wind', at: { put: [-0.6, -4.4, 0, -4.8], memory: DONE.wind, letters: ['letter-dede'] }, async run() {
    need(await until((n) => n.open, 14000), 'la colonne ne monte pas'); await mark('Sauter dans la colonne'); await walk(-0.9, -2.4, { near: 0.5, limit: 4000 }).catch(() => {}); await aim([0, -3, 0.6], 1200); await picture('column');
    await walk(-0.3, -1.0, { near: 0.5, stop: (n) => n.act.includes('poncho') }); await this.fly();
    need(await until((n) => n.done, 40000, async (n) => { if (n.state === 'gliding') await set({ KeyW: true, Space: false }); }), 'l’histoire ne finit pas'); await free(); await wait(600);
  }, async fly() {
    // By the trap he is taken as he falls; from the cellar he asks.
    if (!(await until((n) => n.flying, 700))) await act('Ouvrir le poncho'); need(await until((n) => n.flying, 1500), 'il ne monte pas');
    await until((n) => n.y > 3, 4000); if (way !== 'hasty') await picture('rise'); /* a picture can take as long as the flight */ need(await until((n) => n.y > 16, 5000), 'pas sorti par la lanterne'); await picture('out');
    need(await until((n) => n.state === 'gliding', 3000), 'le poncho ne reste pas ouvert'); await wait(1900); await picture('glide'); await wait(2400); await picture('house'); await wait(2200);
  } },
  { name: 'back', async run() { need((await read()).goal === '', 'un objectif reste à l’écran'); await aim([-3, 12, 2], 6000); await wait(1500); await picture('after'); const before = (await read()).letters; await open(); const n = await read(); need(n.done && n.letters === before && n.clear, 'la poste a oublié'); } },
];
const SKY = [-2.9, -5.9];
const HASTY = [
  { name: 'early', at: { put: [-0.6, -4.4, 0, -4.8], memory: DONE.hall }, async run() {
    need((await read()).letters === 0, 'le sac n’est pas vide'); await turn('Lancer la Soufflante', (n) => n.blown, 'la Soufflante ne part pas'); await mark('Prendre une lettre'); need(await until((n) => n.open, 14000), 'la colonne ne monte pas');
    await walk(-0.9, -2.4, { near: 0.5, limit: 4000 }).catch(() => {}); await walk(-0.3, -1.0, { near: 0.5, stop: (n) => n.act.includes('poncho') });
    await STEPS.find(({ name }) => name === 'wind').fly(); await until((n) => n.grounded && (n.y > 4.5 || Math.hypot(n.x, n.z) > 14), 40000, async (n) => { if (n.state === 'gliding') await set({ KeyW: true, Space: false }); }); await free(); await wait(800);
    const n = await read(); need(!n.done, 'finie sans une lettre'); need(n.y > 3 || Math.hypot(n.x, n.z) > 14, 'retombé dedans'); await picture('early');
  } },
  // Set down again by the skylight: the walk there is what the usual way plays.
  { name: 'again', at: { put: [-2.6, -9.6, 0, 7.4] }, async run() {
    await mark('Trouver une entrée'); await walk(SKY[0], SKY[1], { near: 0.5, stop: (n) => n.y < 5.5 }); need(await until((n) => n.y < 5.4 && n.grounded, 4000), 'pas tombé dans le grenier');
    await mark('Prendre une lettre'); await walk(-4.3, -6.7, { near: 0.5 }); await aim([-4.7, 6, -5.6], 1500); await letter(1); await mark('Sauter dans la colonne');
    await walk(-1.2, -5.4, { near: 0.4 }); await walk(-1.2, -3.4, { near: 0.4 }); await walk(0.1, -3.2, { near: 0.4 }); await aim([0, 0, 1], 900); await picture('again');
    await walk(0.1, -1.0, { near: 0.3, stop: (n) => n.y < 2.5 || n.flying }); await walk(0, 0.4, { near: 0.5, stop: (n) => n.flying });
    await STEPS.find(({ name }) => name === 'wind').fly(); need(await until((n) => n.done, 40000, async (n) => { if (n.state === 'gliding') await set({ KeyW: true, Space: false }); }), 'l’histoire ne finit pas');
  } },
];

async function open(step) {
  await free();
  const query = `labs.html?canton-lab&hour=${hour}&mode=${step?.at?.drive && !step.at.put ? 'drive' : 'walk'}`;
  for (let k = 0; ; k++) {
    const there = await page.goto(base + query).then(() => page.waitForFunction(() => window.__lab?.canton, null, { timeout: 45000 })).then(() => true, () => false);
    if (there) {
      await page.evaluate(() => __lab.toPlace('poste-engloutie'));
      if (await page.waitForFunction(() => __lab.canton.sites.near('poste-engloutie')?.seen, null, { timeout: 15000 }).then(() => true, () => false)) break;
    }
    if (k === 6) throw new Error('Le laboratoire n’a pas démarré');
    await wait(1500);
  }
  await page.addStyleTag({ content: '#panel, #lab-panel, aside { visibility: hidden }' });
  await page.evaluate((at) => {
    if (!at) return;
    const { stage, canton } = __lab, { at: o, heading } = canton.sites.get('poste-engloutie'), s = Math.sin(heading), c = Math.cos(heading), to = (x, z) => [o.x + x * c + z * s, o.z - x * s + z * c];
    if (at.drive) { const [x, z, h] = at.drive; stage.place(...to(x, z), heading + h); }
    if (at.put) { const [x, z, h, y] = at.put; stage.putPete(...to(x, z), heading + h, y === undefined ? undefined : o.y + y); }
  }, step?.at);
  await wait(900);
  await page.mouse.click(px = 640, py = 360); await wait(300);
}

const steps = way === 'hasty' ? HASTY : STEPS;
let failed = '';
try {
  const first = Math.max(0, steps.findIndex(({ name }) => name === from)), last = to ? steps.findIndex(({ name }) => name === to) : steps.length - 1;
  // A new game, once: what he does next is kept.
  await page.addInitScript(([memory, letters]) => { try { if (sessionStorage.getItem('begun')) return; sessionStorage.setItem('begun', '1'); localStorage.clear(); if (memory) localStorage.setItem('jpl-canton', JSON.stringify({ 'poste-engloutie': memory })); if (letters) localStorage.setItem('jpl-save', JSON.stringify({ version: 2, collections: { letters } })); } catch { /* the page of an error */ } }, [steps[first].at?.memory ?? null, steps[first].at?.letters ?? null]);
  await open(steps[first]);
  for (const [k, step] of steps.slice(first, last + 1).filter(({ name }) => way !== 'shaft' || !['bag', 'hall', 'tri'].includes(name)).entries()) {
    const t = Date.now();
    if (k && step.at?.put && (way === 'hasty' || args.includes('--reload') && step.name !== 'roof')) { await open(step); }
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
