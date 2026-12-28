// The three places one only hears of at « Le bistrot des Racines », then what was found there shown over its counter. With the keys and the mouse.
//   node tools/play/bistro-secrets.mjs [http://address/] [salt|canyon|tunnel|show …] [--shots=dir] [--hour=16]
// Each part starts in the truck (or on foot, for the counter) some way before the place: the only thing set by the script. The page is only read afterwards.
import { mkdirSync } from 'node:fs';
import { launchOnCard } from '../gpu.mjs';
import { PORT } from '../lab-serve.mjs';

const args = process.argv.slice(2), option = (name, usual) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? usual;
const base = args.find((a) => a.startsWith('http')) ?? `http://127.0.0.1:${PORT}/`, shots = option('shots', ''), asked = args.filter((a) => !a.startsWith('--') && !a.startsWith('http'));
if (shots) mkdirSync(shots, { recursive: true });
class Fail extends Error {}
const need = (now, what) => { if (!now) throw new Fail(what); return now; }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const browser = await launchOnCard(), start = Date.now(), errors = [];
let page, site = '', px = 640, py = 360;
const wait = (ms) => page.waitForTimeout(ms);

// ---- Eyes, in the frame of the place
const SEEN = (site) => {
  const { stage, stage: { hero, vehicle }, canton } = window.__lab, { at, heading } = canton.sites.get(site), s = Math.sin(heading), c = Math.cos(heading), own = (p) => { const dx = p.x - at.x, dz = p.z - at.z; return [dx * c - dz * s, p.y - at.y, dx * s + dz * c]; };
  const [x, y, z] = own(hero.driving ? vehicle.chassis.translation() : hero.character.at), v = hero.driving ? vehicle.chassis.linvel() : hero.character.velocity, look = stage.camera.getWorldDirection(stage.camera.position.clone()), box = document.getElementById('lab-action');
  return { x, y, z, speed: Math.hypot(v.x, v.z), state: hero.state, yaw: hero.camera.yaw - heading, camera: own(stage.camera.position), pitch: Math.asin(look.y), heading: vehicle.drawnHeading - heading, act: box.hidden ? '' : box.textContent.trim(), goal: document.getElementById('goal').textContent, said: document.getElementById('lab-say')?.textContent ?? '', kept: JSON.parse(localStorage.getItem('jpl-canton') ?? '{}'), near: !!canton.sites.near(site) };
};
const read = () => page.evaluate(SEEN, site);
const until = async (what, limit, each) => { const end = Date.now() + limit; for (;;) { const now = await read(); if (what(now)) return now; if (Date.now() > end) return null; if (each) await each(now); await wait(30); } };
const picture = async (name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
const has = (id, how) => ({ kept }) => kept.bistrot?.finds?.[id] === how;

// ---- Hands
const held = new Set();
const set = async (keys) => { for (const [code, on] of Object.entries(keys)) if (on !== held.has(code)) { held[on ? 'add' : 'delete'](code); await page.keyboard[on ? 'down' : 'up'](code); } };
const free = () => set(Object.fromEntries([...held].map((code) => [code, false])));
const look = async (now, [x, y, z]) => {
  const [cx, cy, cz] = now.camera, dx = x - cx, dz = z - cz, turn = wrap(Math.atan2(dx, dz) - now.yaw), lift = Math.max(-1.1, Math.min(0.7, Math.atan2(y - cy, Math.hypot(dx, dz)))) - now.pitch;
  if (Math.abs(turn) < 0.05 && Math.abs(lift) < 0.07) return true;
  if (!await page.evaluate(() => !!document.pointerLockElement)) { await page.mouse.click(px, py); await wait(120); }
  if (px < 220 || px > 1060 || py < 160 || py > 560) await page.mouse.move(px = 640, py = 360);
  await page.mouse.move(px += 0.6 * Math.max(-150, Math.min(150, -turn / 0.0026)), py += 0.6 * Math.max(-120, Math.min(120, -lift / 0.0026)), { steps: 2 });
  return false;
};
const aim = (point, limit = 4000) => { let n = 0; return until(() => n > 1, limit, async (now) => { n = await look(now, point) ? n + 1 : 0; }); };
const walk = async (x, z, { near = 0.7, limit = 30000 } = {}) => {
  const done = await until((n) => Math.hypot(x - n.x, z - n.z) < near, limit, async (n) => {
    const to = Math.atan2(x - n.x, z - n.z), a = wrap(to - n.yaw);
    if (Math.abs(a) > 0.5) await look(n, [n.x + 9 * Math.sin(to), n.y + 0.4, n.z + 9 * Math.cos(to)]);
    await set({ KeyW: Math.cos(a) > 0.38, KeyS: Math.cos(a) < -0.38, KeyA: Math.sin(a) > 0.38, KeyD: Math.sin(a) < -0.38 });
  });
  await free();
  if (!done) { const n = await read(); throw new Fail(`aller en ${x}, ${z} : resté en ${n.x.toFixed(1)}, ${n.y.toFixed(1)}, ${n.z.toFixed(1)} (${n.state})`); }
};
const drive = async (x, z, { near = 3, limit = 40000, most = 10 } = {}) => {
  need(await until((n) => Math.hypot(x - n.x, z - n.z) < near, limit, async (n) => { const a = wrap(Math.atan2(x - n.x, z - n.z) - n.heading); await set({ KeyA: a > 0.05, KeyD: a < -0.05, KeyW: n.speed < most }); }), `le camion n’arrive pas en ${x}, ${z}`);
  await free();
};
const halt = async () => { await set({ Space: true }); need(await until((n) => n.speed < 0.4, 7000), 'le camion ne s’arrête pas'); await set({ Space: false }); };
const act = async (label, hold = 90) => { need(await until((n) => n.act.includes(label), 3500), `pas de touche « ${label} » : « ${(await read()).act} »`); await set({ KeyE: true }); await wait(hold); await set({ KeyE: false }); };
const door = async (inside) => { await page.keyboard.press('KeyX', { delay: 90 }); need(await until((n) => (n.state === 'driving') === inside && (inside || n.state === 'walking'), 6000), inside ? 'il ne remonte pas' : 'il ne descend pas'); await wait(250); };

const PARTS = {
  salt: { site: 'secret-salt', road: ['raccourci-du-sel', 1690], async run() {
    await picture('salt-road'); await drive(0, -24, { near: 2.5, most: 8 }); await halt(); await door(false);
    await walk(0.4, -18.9); await act('Retirer la planche'); await wait(1300); need((await read()).kept['secret-salt']?.cleared, 'la planche reste en travers'); await picture('salt-nails');
    await walk(3.6, -5); await walk(4.6, -0.7, { near: 0.5 }); await aim([6.2, 0.9, -0.5]); await act('Ouvrir la caisse'); need(await until(has('valve', 1), 2500), 'pas de valve'); await wait(500); await picture('salt-find');
    need(await until((n) => n.goal.startsWith('Montrer la valve'), 5000), 'rien ne dit quoi en faire');
  } },
  canyon: { site: 'secret-canyon', road: ['fond-du-canyon', 4900], async run() {
    await picture('canyon-road'); await drive(0, -8, { near: 3 }); await halt(); await door(false); await picture('canyon-stop');
    await walk(-8.4, -0.6, { near: 0.6 }); await aim([-13, 5, 0], 2500); await picture('canyon-line'); await act('Tirer la ligne', 3000); need(await until(has('ladle', 1), 1500), 'pas de louche'); await wait(500); await picture('canyon-find');
    await aim([-2, 4.4, 12], 2500); await wait(700); await picture('canyon-shoal'); need(await until((n) => n.goal.startsWith('Montrer la louche'), 5000), 'rien ne dit quoi en faire');
  } },
  tunnel: { site: 'secret-tunnel', road: ['grande-route', 15370], async run() {
    await drive(-2, -34, { near: 4 }); await halt(); await picture('tunnel-before'); await act('Éteindre les phares'); await wait(2600); await picture('tunnel-dark'); need((await read()).kept['secret-tunnel']?.seen, 'le noir ne se fait pas');
    need(await until((n) => n.act.includes('Éteindre'), 14000), 'la lumière ne revient pas'); await drive(-1, -2, { near: 3, most: 7 }); await halt(); await door(false);
    await act('Couper la lumière'); await wait(900); await aim([-2, 7, 30], 2500); await wait(700); await picture('tunnel-afoot'); need(await until((n) => n.act.includes('Couper'), 14000), 'la lumière ne revient pas');
    await walk(3.9, 5.6, { near: 0.8 }); await act('Décrocher le poisson'); need(await until(has('fish', 1), 1500), 'pas de poisson'); await wait(700); await picture('tunnel-find');
  } },
  show: { site: 'bistrot', foot: [0.6, 5, Math.PI], hour: 20.5, memory: { bistrot: { met: true, free: true, shared: true, water: true, pot: true, dropped: true, chairs: [2, 5, 7], lit: true, served: 2, visits: 1, finds: { ladle: 1, valve: 1, fish: 1 } } }, async run() {
    await wait(4000);
    await walk(-0.6, 0.6, { near: 0.5 }); await walk(-1.6, -0.7, { near: 0.5 }); const said = [];
    for (const [id, name] of [['ladle', 'la louche'], ['valve', 'la valve'], ['fish', 'le poisson']]) {
      need(await until((n) => n.act.includes(`Montrer ${name}`), 14000), `on ne peut pas montrer ${name} : « ${(await read()).act} »`); await act('Montrer'); need(await until(has(id, 2), 900), `${name} n’est pas accrochée`);
      const n = need(await until((n) => n.said, 3000), 'Zélie ne dit rien'); said.push(n.said); await wait(1500); if (id === 'ladle') { await aim([-1.8, 1.7, -2.4], 1500); await picture('show-ladle'); }
    }
    console.log(said.join(' | ')); await wait(1200); await aim([-1.6, 1.8, -2.4], 1500); await picture('show-all'); await walk(-1, 8.5, { near: 0.9 }); await aim([-1.2, 2.2, -2.2], 1500); await wait(1500); await picture('show-far');
  } },
};
async function open(part) {
  page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); held.clear(); px = 640; py = 360; site = part.site;
  await page.addInitScript((memory) => { window.WebSocket = class { addEventListener() {} send() {} close() {} }; try { localStorage.clear(); if (memory) localStorage.setItem('jpl-canton', JSON.stringify(memory)); } catch { /* the page of an error */ } }, part.memory ?? null);
  page.on('pageerror', (e) => errors.push(e.stack.split('\n').slice(0, 4).join(' | ')));
  for (let k = 0; ; k++) {
    if (await page.goto(`${base}labs.html?canton-lab&hour=${option('hour', part.hour ?? 16)}&mode=${part.foot ? 'walk' : 'drive'}`).then(() => page.waitForFunction(() => window.__lab?.canton, null, { timeout: 45000 })).then(() => true, () => false)) break;
    if (k === 4) throw new Error('Le laboratoire n’a pas démarré');
    await wait(1500);
  }
  await page.addStyleTag({ content: '#panel, #lab-panel, aside { visibility: hidden }' });
  await page.evaluate(async ({ site, road, foot }) => {
    const { stage, canton, land } = __lab;
    if (road) { const p = land.roads.line(road[0]).at(road[1]); await __lab.go(p.x, p.z, p.heading, p.y); return; }
    const { save } = await import('/src/atlas/index.ts'); save.setJob('roots-bistro', 'done'); await __lab.toPlace(site);
    const { at: o, heading } = canton.sites.get(site), s = Math.sin(heading), c = Math.cos(heading), [x, z, h] = foot; stage.putPete(o.x + x * c + z * s, o.z - x * s + z * c, heading + h);
  }, { site: part.site, road: part.road, foot: part.foot });
  need(await until((n) => n.near, 20000), 'le lieu ne se construit pas'); await wait(900); await page.mouse.click(px, py); await wait(300);
}

let failed = 0;
for (const name of asked.length ? asked : Object.keys(PARTS)) {
  const t = Date.now();
  try { await open(PARTS[name]); await PARTS[name].run(); await free(); console.log(`${name.padEnd(7)} ${((Date.now() - t) / 1000).toFixed(0)} s   ${(await read()).goal || '—'}`); } catch (error) { failed++; await picture(`${name}-failed`).catch(() => {}); console.log('ÉCHEC', name, error instanceof Fail ? error.message : error.stack); }
  await page.context().close();
}
await browser.close();
if (errors.length) console.log('Exceptions :', [...new Set(errors)].join('\n'));
console.log(failed || errors.length ? 'raté' : `réussi en ${((Date.now() - start) / 1000).toFixed(0)} s`);
process.exit(failed || errors.length ? 1 : 0);
