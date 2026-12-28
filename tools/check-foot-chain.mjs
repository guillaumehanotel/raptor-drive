// « Le saut du convoyeur » played from the wheel to the far gate, with the keys of the keyboard and nothing else: no teleport, no forced state.
//   node tools/check-foot-chain.mjs [http://address/] [--tries=6] [--way=leap|cloth|bridge|fight] [--hands=keys|pad|touch] [--slow=6] [--shots=dir] [--path]
// The page is only read: what a player sees on the screen (where he is, what is aimed, what he is asked). The keys are pressed by a rough hand:
// it looks every 50 ms, and is a little late, a little early, a little beside, differently at each try.
import { mkdirSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { createServer } from 'vite';
import { launchOnCard } from './gpu.mjs';
import { include } from './lab-serve.mjs';

const args = process.argv.slice(2), given = args.find((a) => a.startsWith('http')), option = (name, usual) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? usual;
const tries = Number(option('tries', 6)), way = option('way', 'leap'), hands = option('hands', 'keys'), shots = option('shots', '');
if (shots) mkdirSync(shots, { recursive: true });
const cacheDir = `/tmp/raptor-foot-vite-${process.pid}`, server = given ? null : await createServer({ logLevel: 'error', cacheDir, optimizeDeps: { include }, server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } });
await server?.listen();
const base = given ?? `http://127.0.0.1:${server.httpServer.address().port}/`, browser = await launchOnCard();
let seed = 1;
const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, between = (a, b) => a + (b - a) * random();
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

const context = await browser.newContext(hands === 'touch' ? { viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } }), page = await context.newPage(), errors = [];
// The development server loads the page again when its thread to it is cut, in the middle of a try: no thread.
await page.addInitScript(() => { window.__drawn = 0; window.__gaps = []; let last = performance.now(); const count = () => { const now = performance.now(); if (now - last > 250) window.__frozeAt = Date.now(); if (now - last > 120) window.__gaps.push(`${Math.round(now - last)} ms ${window.__lab?.stage.hero.state ?? ''} ${window.__lab?.leap.step ?? ''}`); last = now; window.__drawn++; requestAnimationFrame(count); }; count(); window.WebSocket = class { addEventListener() {} send() {} close() {} }; });
page.on('pageerror', (e) => errors.push(e.stack.split('\n').slice(0, 5).join(' | ')));
if (args.includes('--log')) { page.on('console', (m) => console.log('>', m.text().slice(0, 200))); page.on('framenavigated', () => console.log('> navigated', Date.now() % 1e6)); page.on('request', (r) => { if (r.isNavigationRequest()) console.log('> asks', r.url()); }); }
const wait = (ms) => page.waitForTimeout(ms), held = new Set();
// A processor so many times slower: the game of an ordinary machine.
if (option('slow', '')) await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: Number(option('slow', 1)) });
let driving = true;
const hold = async (code, on) => { if (on === held.has(code)) return; held[on ? 'add' : 'delete'](code); if (hands === 'keys') await page.keyboard[on ? 'down' : 'up'](code); else await emit(); };
/** Several at once: a thumb goes from one side to the other in one move. */
const set = async (keys) => { let moved = false; for (const [code, on] of Object.entries(keys)) { if (on === held.has(code)) continue; moved = true; held[on ? 'add' : 'delete'](code); if (hands === 'keys') await page.keyboard[on ? 'down' : 'up'](code); } if (moved && hands !== 'keys') await emit(); };
const tap = async (code, ms = 70) => { if (hands === 'keys') return page.keyboard.press(code, { delay: ms }); await hold(code, true); await wait(ms + 20); await hold(code, false); };

// The same hands on a gamepad or on the glass: what each key means there, from docs/aventure/v17/a-pied.md.
const eye = [0]; // the right stick
const lean = () => { const on = (code) => Number(held.has(code)), x = on('KeyD') - on('KeyA'), y = on('KeyW') - on('KeyS'), long = Math.hypot(x, y) || 1; return [x / long, y / long]; };
if (hands === 'pad') await page.addInitScript(() => {
  window.__pad = { id: 'pad', index: 0, connected: true, mapping: 'standard', timestamp: 1, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  navigator.getGamepads = () => [window.__pad];
});
const PAD = { foot: { Space: 0, KeyQ: 1, ShiftLeft: 2, KeyE: 2, KeyX: 3, KeyK: 6, KeyJ: 7, KeyG: 15 }, wheel: { Space: 0, ShiftLeft: 2, KeyX: 3, KeyS: 6, KeyW: 7, KeyG: 15 } };
const cdp = hands === 'touch' ? await context.newCDPSession(page) : null, fingers = new Map();
const TOUCH = { foot: { Space: 'touch-jump', KeyQ: 'touch-ability', KeyX: 'touch-door', KeyJ: 'touch-fire', KeyE: 'lab-action', KeyG: 'touch-horn' }, wheel: { Space: 'touch-handbrake', KeyX: 'touch-door', KeyS: 'touch-reverse', KeyG: 'touch-horn' } };
const known = new Map(); // where the buttons were seen, for a second: the thumb knows its way
const middle = async (id) => {
  const seen = known.get(id);
  if (seen && Date.now() - seen.when < 1000) return seen.at;
  const b = await page.evaluate((id) => { const one = document.getElementById(id), { left, top, width, height } = one.getBoundingClientRect(); return one.checkVisibility() && width ? [left + width / 2, top + height / 2, width] : null; }, id);
  if (!b) throw new Fail(`le bouton ${id} n’est pas à l’écran`);
  known.set(id, { at: b, when: Date.now() });
  return b;
};
const send = (type, only) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: only ?? [...fingers].map(([id, [x, y]]) => ({ id, x, y })) });
const finger = async (id, at) => {
  if (at) { const known = fingers.has(id), old = fingers.get(id); if (known && Math.hypot(old[0] - at[0], old[1] - at[1]) < 1) return; fingers.set(id, at); await send(known ? 'touchMove' : 'touchStart'); }
  else if (fingers.has(id)) { const [x, y] = fingers.get(id); fingers.delete(id); await send('touchEnd', [{ id, x, y }]); } // the points of an end are those that leave the glass
};
let busy = Promise.resolve();
const emit = () => (busy = busy.catch(() => {}).then(emitNow));
async function emitNow() {
  const [x, y] = lean(), map = (hands === 'pad' ? PAD : TOUCH)[driving ? 'wheel' : 'foot'];
  if (hands === 'pad') {
    const down = [...held].map((code) => map[code]).filter((n) => n !== undefined);
    await page.evaluate(([down, axes]) => { const pad = window.__pad; pad.timestamp++; pad.axes = axes; pad.buttons = pad.buttons.map((_, i) => ({ pressed: down.includes(i), value: down.includes(i) ? 1 : 0 })); }, [down, [driving ? x * 0.75 : x, driving ? 0 : -y, eye[0], 0]]);
    return;
  }
  // The left thumb lands on the stick, then slides, out of the circle to run; the right one on the pedals, slid from the throttle to the boost.
  if (x || (!driving && y)) { const [cx, cy, wide] = await middle('touch-stick'), far = wide * 0.38 * (driving ? 0.7 : held.has('ShiftLeft') ? 1.5 : 1); if (!fingers.has(1)) await finger(1, [cx + x * wide * 0.2, cy - (driving ? 0 : y * wide * 0.2)]); await finger(1, [cx + x * far, cy - (driving ? 0 : y * far)]); } else await finger(1, null);
  if (driving && held.has('KeyW')) { if (!fingers.has(2)) await finger(2, (await middle('touch-throttle')).slice(0, 2)); await finger(2, (await middle(held.has('ShiftLeft') ? 'touch-boost' : 'touch-throttle')).slice(0, 2)); } else await finger(2, null);
  let id = 3;
  for (const code of ['Space', 'KeyQ', 'KeyX', 'KeyJ', 'KeyE', 'KeyG', 'KeyS']) { id++; if (held.has(code) && map[code]) { if (!fingers.has(id)) await finger(id, (await middle(map[code])).slice(0, 2)); } else await finger(id, null); }
}
const free = () => set(Object.fromEntries([...held].map((code) => [code, false])));
const towards = (a) => ({ KeyW: Math.cos(a) > 0.38, KeyS: Math.cos(a) < -0.38, KeyA: Math.sin(a) > 0.38, KeyD: Math.sin(a) < -0.38 }); // a > 0: on the left
/** Reads, never writes. */
const read = async () => { const n = await page.evaluate(SEEN); n.chest = [n.chest.x, n.chest.y, n.chest.z]; n.hands = [...held].join('+') + (hands === 'touch' ? '/' + [...fingers.keys()].join('') : ''); const at = n.state === 'driving'; if (at !== driving) { driving = at; if (hands !== 'keys') await emit(); } path.push(n); if (path.length > 900) path.shift(); return n; }, path = [];
const SEEN = () => {
  const prey = () => { const { foes, stage: { hero } } = window.__lab; let near = null, best = 1e9, windup = false; for (const one of foes?.all ?? []) { if (one.mood === 'down') continue; const far = Math.hypot(one.at.x - hero.position.x, one.at.z - hero.position.z); if (one.mood === 'windup' && far < 7) windup = true; if (far < best) { best = far; near = [one.at.x, one.at.z]; } } return { near, windup }; };
  const { stage, stage: { hero, vehicle }, belt, grapple, leap, alley, ambush, health, recall, foes } = window.__lab, p = hero.position, v = hero.driving ? vehicle.chassis.linvel() : hero.character.velocity, c = vehicle.chassis.translation();
  return { x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, state: hero.state, yaw: hero.camera.yaw, heading: hero.driving ? vehicle.heading : hero.walk.heading, grounded: hero.character.grounded, hung: grapple.phase, aimed: belt.aimed?.kind ?? null, step: leap.step, falls: leap.falls, time: leap.clock.time, best: leap.clock.best, car: [c.x, c.y, c.z], coming: recall.coming, across: leap.bridges[0].across, water: health.water, down: health.down, gun: (hero.combat?.targeting.foe.id ?? 0) > 0, left: foes?.left ?? 0, free: stage.controls.enabled, walk: [stage.controls.walk.x, stage.controls.walk.y], prompt: stage.actions.current?.label ?? null, tap: alley.tap.on, cord: alley.cord.on, by: alley.way, pump: ambush.tap.on, alley: alley.clock.time, chest: alley.chest.body.translation(), bounced: alley.way === 'cloth', ...prey() };
};
const BLIND = 450, RECENT = 4000; // ms
let late = 0, blindAt = 0; // the longest this hand was blind, and the last time
const until = async (what, limit, each) => { const end = Date.now() + limit; let seen = Date.now(); for (;;) { const now = await read(); { const blind = Date.now() - seen; late = Math.max(late, blind); if (blind > BLIND) blindAt = Date.now(); seen = Date.now(); } if (what(now) || Date.now() > end) { if (eye[0]) { eye[0] = 0; await emit(); } return what(now) ? now : null; } if (each) await each(now); await wait(35); } };
const picture = async (name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
/** The mouse of who has taken the cursor: turns the view towards a point, by strokes. */
let px = 640;
const look = async (now, x, z) => {
  const turn = wrap(Math.atan2(x - now.x, z - now.z) - now.yaw), stroke = Math.max(-150, Math.min(150, -turn / 0.0026));
  if (hands === 'pad') { eye[0] = Math.abs(turn) < 0.04 ? 0 : -Math.sign(turn) * Math.min(1, 0.3 + Math.abs(turn)); return emit(); }
  if (Math.abs(turn) < 0.04) return;
  if (hands === 'touch') { const reach = Math.max(-150, Math.min(150, -turn / 0.0062)); await finger(3, [590, 300]); for (const share of [0.5, 1]) { await finger(3, [590 + reach * share, 300]); await wait(16); } return finger(3, null); }
  if (!await page.evaluate(() => !!document.pointerLockElement)) { await page.mouse.click(px, 360); await wait(150); }
  // The hand lifted and put back on the other side: the game ignores jumps of more than 400 pixels.
  if (px < 200 || px > 1080) await page.mouse.move(px = px < 200 ? 1000 : 280, 360);
  await page.mouse.move(px += 0.6 * stroke, 360, { steps: 3 });
};

let trace = [];
class Fail extends Error {}
const need = (now, what) => { if (!now) throw new Fail(what); return now; };

/** On foot towards a point, with W A S D seen from the camera. */
const walk = async (x, z, { near = 0.8, limit = 9000, run = true, stop = () => false } = {}) => {
  const done = await until((n) => Math.hypot(x - n.x, z - n.z) < near || stop(n), limit, async (n) => {
    const a = wrap(Math.atan2(x - n.x, z - n.z) - n.yaw); // positive: on the left
    await set({ ...towards(a), ShiftLeft: run });
  });
  await set({ KeyW: false, KeyA: false, KeyS: false, KeyD: false, ShiftLeft: false });
  return done;
};
/** At the wheel towards a point of the road. */
const steer = async (n, x, z) => { const a = wrap(Math.atan2(x - n.x, z - n.z) - n.heading); await set({ KeyA: a > 0.035, KeyD: a < -0.035 }); };

/** The button of the panel: told, not clicked, because the browser keeps the cursor for the view. */
async function again() {
  await page.locator('#panel button', { hasText: 'Recommencer' }).dispatchEvent('click');
  px = 640; if (hands === 'keys') await page.mouse.move(px, 360);
}

async function leap(index) {
  const marks = trace, t0 = Date.now(), mark = (name) => marks.push(`${name} ${((Date.now() - t0) / 1000).toFixed(1)}`);
  await again();
  await page.locator('canvas').first().focus().catch(() => {});
  await wait(500);
  const line = between(-1.2, 1.2), door = between(-10, 1); // m, where he wants to be out: the door takes 0.4 s to give
  await hold('KeyW', true); await hold('ShiftLeft', true);
  let now = need(await until((n) => n.z > door - 0.42 * n.vz, 16000, (n) => steer(n, line, n.z + 22)), 'le bord n’est jamais atteint');
  const speed = Math.hypot(now.vx, now.vz);
  mark(`bord à ${(speed * 3.6).toFixed(0)} km/h`);
  await hold('KeyA', false); await hold('KeyD', false);
  await hold('KeyX', true);
  now = need(await until((n) => n.state === 'thrown', 1500), 'pas éjecté');
  await hold('KeyX', false); await hold('ShiftLeft', false);
  mark('éjecté');
  now = need(await until((n) => n.aimed === 'anchor', 1800), 'l’anneau n’est jamais visé');
  await wait(between(60, 260));
  await tap('KeyJ');
  now = need(await until((n) => n.hung === 'hung', 1500), 'grappin manqué');
  mark('accroché');
  await picture(`${index}-swing`);
  // Released on the rise, more or less on time.
  const rise = between(1.5, 4.5);
  now = need(await until((n) => n.vz > 4 && n.vy > rise && n.z > 24 && Math.hypot(n.vx, n.vy, n.vz) > 13, 14000, async (n) => { await set({ KeyW: n.vz > 0.6, KeyS: n.vz < -0.6 }); }), 'jamais assez haut'); // his legs, with the swing
  await hold('KeyW', false); await hold('KeyS', false);
  await tap('Space');
  mark(`lâché à ${Math.hypot(now.vx, now.vy, now.vz).toFixed(0)} m/s`);
  await wait(between(250, 420));
  now = need(await until((n) => n.vy < 2.5, 1500), 'monte sans fin');
  await hold('Space', true); await wait(110); await hold('Space', false);
  await until((n) => n.state === 'gliding', 700);
  await picture(`${index}-glide`);
  // Under the poncho: the side with A and D, the slope with W and S.
  now = need(await until((n) => n.state === 'walking' || n.y < -3, 12000, async (n) => {
    const dx = -9 - n.x, dz = 69 - n.z, far = Math.hypot(dx, dz), way = Math.hypot(n.vx, n.vz) > 2 ? Math.atan2(n.vx, n.vz) : n.heading, a = wrap(Math.atan2(dx, dz) - way), slope = (7.7 - n.y) / Math.max(1, far);
    await set({ KeyA: a > 0.08, KeyD: a < -0.08, KeyW: slope < -0.3, KeyS: slope > -0.12 });
    if (far < 2 && n.y > 8) await hold('Space', true); else if (held.has('Space')) await hold('Space', false);
  }), 'ne se pose jamais');
  await free();
  if (args.includes('--slide')) for (let i = 0; i < 14; i++) { const n = await read(); console.log(n.state, n.grounded, n.x.toFixed(1), n.y.toFixed(1), n.z.toFixed(1), Math.hypot(n.vx, n.vz).toFixed(1)); await wait(60); }
  const onTower = Math.hypot(now.x + 9, now.z - 69) < 5.6 && now.y > 6.5;
  mark(onTower ? 'sur la citerne' : now.y < -3 ? 'au fond' : `à côté (${now.x.toFixed(0)}, ${now.y.toFixed(1)}, ${now.z.toFixed(0)})`);
  if (now.y < -3) throw new Fail('tombé dans le canyon après le lâcher');
  if (!onTower) { // by the hoist, as anybody would
    await walk(now.x < -9 ? -17 : 1, 72, { near: 3, limit: 5000 }); need(await walk(-1, 60, { near: 3 }), 'ne revient pas à la citerne');
    await walk(-2.4, 62.4, { near: 0.9, run: false }); now = need(await until((n) => n.aimed === 'anchor', 3500, (n) => look(n, -4.3, 64.3)), 'le palan n’est pas visé'); await tap('KeyJ');
    now = need(await until((n) => n.state === 'walking' && n.y > 6.5, 6000), 'le palan ne monte pas'); mark('hissé');
  }
  await wait(between(200, 500));
  await walk(-7, 70.5, { near: 1.2, run: false, limit: 3500 });
  // The camera turned with the mouse until the disc is offered.
  now = need(await until((n) => n.aimed === 'mark' || n.gun, 6000, (n) => look(n, 5.5, 81.5)), 'le disque n’est jamais visé');
  await picture(`${index}-disc`);
  for (let i = 0; i < 6 && (await read()).step === 'shoot'; i++) { await tap('KeyJ'); await wait(between(300, 500)); }
  now = need(await until((n) => n.step === 'whistle', 1500), 'le disque ne tourne pas');
  mark('disque');
  await wait(between(600, 1200));
  await picture(`${index}-bridge`);
  await walk(-3.5, 62, { near: 1.4 });
  need(await until((n) => n.y < 2 && n.grounded, 4000), 'ne descend pas de la citerne');
  now = need(await until((n) => n.coming, 9000, async () => { await tap('KeyG'); await wait(450); }), 'le véhicule ne vient pas');
  mark('sifflé');
  now = need(await until((n) => !n.coming, 25000), 'le véhicule n’arrive jamais');
  mark(`arrivé en (${now.car[0].toFixed(0)}, ${now.car[2].toFixed(0)})`);
  await picture(`${index}-car`);
  if (now.car[2] < 44) throw new Fail('le véhicule s’est arrêté avant l’île');
  await walk(now.car[0], now.car[2], { near: 4.5, limit: 8000 }); await walk(now.car[0], now.car[2], { near: 2.6, run: false, limit: 3000 });
  now = need(await until((n) => n.state === 'driving', 6000, async (n) => { if (Math.hypot(n.car[0] - n.x, n.car[2] - n.z) > 3.2 && n.state === 'walking') await walk(n.car[0], n.car[2], { near: 2.8, run: false, limit: 1500 }); await tap('KeyX'); await wait(700); }), 'ne remonte pas à bord');
  mark('à bord');
  await hold('KeyW', true);
  now = need(await until((n) => n.step === 'done', 20000, (n) => steer(n, 0, n.z + 13)), 'pas arrivé de l’autre côté');
  mark('arrivé');
  await picture(`${index}-end`);
  return { marks, time: now.time };
}
/** In the frame of the alley (src/labs/adventure/canyon-land.ts). */
const ALLEY = [-64, -40], PUMP = [58, -46];
const there = (n) => `(${(n.x - ALLEY[0]).toFixed(1)}, ${n.y.toFixed(1)}, ${(n.z - ALLEY[1]).toFixed(1)})`;
async function openTap(marks, mark) {
  const [ax, az] = ALLEY;
  await walk(ax + 5.3, az + 3, { near: 2.2 }); await walk(ax + 5.3, az + 4.5, { near: 0.9, run: false });
  let now = need(await until((n) => n.prompt === 'Ouvrir la citerne', 2500), 'la vanne n’est pas proposée');
  await tap('KeyE');
  now = need(await until((n) => n.tap, 1500), 'la vanne ne s’ouvre pas');
  mark(`citerne ouverte par ${now.by === 'cloth' ? 'l’auvent' : now.by === 'bridge' ? 'la passerelle' : now.by}`);
  return { marks, time: now.alley };
}

/** The chest pushed under the low roof, the cloth, the high roof. */
async function cloth(index) {
  const marks = trace, t0 = Date.now(), mark = (name) => marks.push(`${name} ${((Date.now() - t0) / 1000).toFixed(1)}`), [ax, az] = ALLEY;
  await again(); await wait(500);
  await walk(ax - 1.2, az - 10.5, { near: 0.9 }); await walk(ax - 1.85, az - 7, { near: 0.35, run: false });
  const from = (await read()).chest[2];
  // It went askew: he goes back behind it.
  for (let i = 0; i < 2; i++) {
    await walk(ax - 1.85, az - 0.6, { near: 0.5, run: false, limit: 5000, stop: (n) => n.chest[2] > az - 1 });
    const n = await read(); if (n.chest[2] > az - 1.2) break;
    await walk(ax - 0.2, n.chest[2] - 0.6, { near: 0.5, run: false, limit: 2500 }); await walk(n.chest[0], n.chest[2] - 1.8, { near: 0.35, run: false, limit: 2500 });
  }
  mark(`coffre poussé de ${((await read()).chest[2] - from).toFixed(1)} m`);
  await picture(`${index}-pushed`);
  let now = await read();
  // On the chest, then on the roof: a jump towards each, the ledge does the rest.
  now = await read();
  await hop(null, null, (n) => n.y > 0.8 && n.grounded, 'ne monte pas sur le coffre');
  mark('sur le coffre');
  now = await read(); await walk(now.chest[0], now.chest[2], { near: 0.3, run: false, limit: 1200 });
  await hop(ax - 5.4, now.chest[2], (n) => n.y > 3.3 && n.grounded, 'n’attrape pas le toit bas', 110);
  mark('toit bas'); await picture(`${index}-roof`);
  await walk(ax - 5, az + between(0.2, 1.4), { near: 0.6 });
  const target = [ax + 2.1, az + between(0.2, 1.2)];
  await until((n) => n.x > ax - 3.5, 3000, (n) => push(n, ...target, true)); await hold('Space', true); await wait(160); await hold('Space', false);
  now = need(await until((n) => n.bounced || n.y < 1.5, 3500, async (n) => { await push(n, ...target, true); if (n.y < 4 && n.vy < 0) await hold('Space', true); }), 'n’arrive pas à l’auvent');
  if (!now.bounced) throw new Fail(`tombé à côté de l’auvent ${there(now)}`);
  mark('rebond'); await hold('Space', false);
  now = need(await until((n) => n.y > 7.1 && n.grounded, 4500, (n) => push(n, ax + 6, target[1], true)), 'n’atteint pas le toit haut'); await free();
  mark('toit haut'); await picture(`${index}-top`);
  return openTap(marks, mark);
}
const push = async (n, x, z, run) => { const a = wrap(Math.atan2(x - n.x, z - n.z) - n.yaw); await set({ ...towards(a), ShiftLeft: !!run }); };
async function hop(x, z, done, wrong, run = 220) { // null: the chest, wherever it went
  const go = (n) => push(n, x ?? n.chest[0], z ?? n.chest[2]);
  for (let i = 0; i < 3; i++) {
    await until(() => false, run, go); await hold('Space', true);
    const now = await until(done, 1900, go); await free();
    if (now) return now;
    await wait(300);
  }
  throw new Fail(`${wrong} ${there(await read())}`);
}

/** The cord pulled with the lasso from the shed, and the footbridge. */
async function footbridge(index) {
  const marks = trace, t0 = Date.now(), mark = (name) => marks.push(`${name} ${((Date.now() - t0) / 1000).toFixed(1)}`), [ax, az] = ALLEY;
  await again(); await wait(500);
  await walk(ax - 1.4, az - 9.6, { near: 0.8 });
  await hop(ax - 5, az - 9.2, (n) => n.y > 1.3 && n.grounded, 'ne monte pas sur l’appentis');
  await walk(ax - 6.6, az - 8.4, { near: 0.6, run: false }); mark('appentis');
  let now = need(await until((n) => n.aimed === 'loose', 5000, (n) => look(n, ax - 9.55, az - 2.4)), 'le disque n’est pas proposé au lasso');
  await picture(`${index}-cord`);
  await tap('KeyJ'); await wait(500); await hold('KeyJ', true);
  now = await until((n) => n.cord, 3500); await hold('KeyJ', false);
  if (!now) { await hold('KeyS', true); now = await until((n) => n.cord, 2500); await hold('KeyS', false); }
  need(now, 'le lasso ne retourne pas le disque'); mark(now.y < 1 ? 'disque tiré en tombant' : 'disque tiré');
  await wait(2700); await picture(`${index}-bridge`);
  if ((await read()).y < 1) { await walk(ax - 1.4, az - 9.6, { near: 0.8 }); await hop(ax - 5, az - 9.2, (n) => n.y > 1.3 && n.grounded, 'ne remonte pas sur l’appentis'); }
  await walk(ax - 4.6, az - 10.2, { near: 0.5, run: false }); await walk(ax - 1, az - 8, { near: 0.5, run: false }); await walk(ax + 2, az - 5.7, { near: 0.5, run: false }); await walk(ax + 4.4, az - 3.9, { near: 0.5, run: false });
  now = need(await walk(ax + 5.4, az - 3, { near: 0.8, limit: 7000 }), 'ne monte pas la passerelle');
  if (now.y < 7) throw new Fail(`tombé de la passerelle ${there(now)}`);
  mark('toit haut');
  return openTap(marks, mark);
}

/** The three creatures of the pump, with the revolver and the dodge, and the valve. */
async function fight(index) {
  const marks = trace, t0 = Date.now(), mark = (name) => marks.push(`${name} ${((Date.now() - t0) / 1000).toFixed(1)}`), [ax, az] = PUMP;
  await again(); await wait(500);
  await walk(ax + between(-3, 3), az - 13, { near: 1 });
  let left = 3, dodged = 0, lost = 0, water = 6, turn = 0;
  const end = Date.now() + 60000;
  while (left && Date.now() < end) {
    const n = await read();
    if (n.water < water) lost += water - n.water;
    water = n.water;
    if (n.down > 0) mark('à sec, relevé'), await wait(2500);
    if (n.left < left) { left = n.left; mark(`reste ${left}`); await picture(`${index}-left${left}`); }
    const near = n.near;
    if (near && n.windup && random() < 0.6) { dodged++; await push(n, n.x + (n.z - near[1]), n.z - (n.x - near[0]), true); await tap('KeyQ'); await wait(350); await free(); continue; }
    if (near) await look(n, near[0], near[1]);
    const far = near ? Math.hypot(near[0] - n.x, near[1] - n.z) : 99, clear = near && far < 13 && Math.abs(wrap(Math.atan2(near[0] - n.x, near[1] - n.z) - n.yaw)) < 0.45;
    if (clear) await tap('KeyJ'); if (near && far > 11) await push(n, ...near);
    if (far < 4.5) await push(n, 2 * n.x - near[0], 2 * n.z - near[1], true); else if (far < 11) await free();
    await wait(between(160, 380)); turn++; // nobody shoots four times a second for long
  }
  await free();
  if (left) throw new Fail(`il reste ${left} créature(s) après 60 s, ${lost.toFixed(0)} compartiments perdus`);
  marks.push(`${dodged} esquives, ${lost.toFixed(1)} compartiments perdus`);
  const n = await read(), side = n.x < ax ? -1 : 1;
  // Around the trough, by the side he came from.
  if (side > 0) { await walk(ax + 3.6, az - 4.6, { near: 1.2, limit: 5000 }); await walk(ax - 2.4, az - 4.8, { near: 1.2, limit: 5000 }); } else await walk(ax - 5, az + (n.z > az ? 1.6 : -1), { near: 1.2, limit: 6000 });
  await walk(ax - 3.6, az - 0.4, { near: 0.8, limit: 6000 });
  // On a gamepad the same button runs: a short burst past the disc may have turned it already.
  if (!need(await until((one) => one.pump || one.prompt === 'Rouvrir la pompe', 2500), 'la pompe n’est pas proposée').pump) await tap('KeyE');
  need(await until((one) => one.pump, 1500), 'la pompe ne s’ouvre pas'); mark('pompe rouverte'); await wait(3600);
  const before = (await read()).water;
  await walk(ax - 1.2, az + 2.2, { near: 0.6, run: false, limit: 2500 }); await wait(1500);
  marks.push(`eau ${before.toFixed(1)} puis ${(await read()).water.toFixed(1)}`); await picture(`${index}-water`);
  return { marks, time: (Date.now() - t0) / 1000 };
}

const courses = { leap: ['saut', leap], cloth: ['auvents', cloth], bridge: ['auvents', footbridge], fight: ['pompe', fight] };
let failed = 0;
try {
  const [at, play] = courses[way];
  // A server that has much to do drops an answer now and then: the page is asked for again.
  for (let k = 0; ; k++) {
    if (await page.goto(`${base}labs.html?adventure-lab&at=${at}`).then(() => page.waitForFunction(() => window.__lab, null, { timeout: 40000 })).then(() => true, () => false)) break;
    if (k === 3) throw new Error(`le laboratoire ne s’ouvre pas : ${errors[0] ?? 'aucune erreur'}`);
    errors.length = 0;
  }
  await wait(1500);
  if (hands === 'touch') { await finger(3, [590, 300]); await wait(80); await finger(3, null); await wait(400); } // the buttons come with the first finger
  if (hands === 'pad') { await hold('Space', true); await wait(80); await hold('Space', false); await wait(300); }
  // The machine is shared: a try missed just after the picture froze or this hand was blind says nothing of the game. It is told, and played again.
  const times = [];
  let aside = 0;
  for (let i = 1; i <= tries; i++) {
    seed = 100 + i * 37;
    trace = [];
    const from = Date.now(), drawn = await page.evaluate(() => { window.__gaps.length = 0; return window.__drawn; }), rate = async () => { gaps = await page.evaluate(() => window.__gaps.splice(0)); return `${Math.round((await page.evaluate(() => window.__drawn) - drawn) / ((Date.now() - from) / 1000))} images/s${gaps.map((gap) => `, gel ${gap}`).join('')}${late > 250 ? `, main en retard de ${late} ms` : ''}`; }; // a slow picture is a slow hand: to read with the result
    let gaps = [];
    late = 0;
    try { const { marks, time } = await play(i); times.push(time); console.log(`essai ${i} : réussi, ${time.toFixed(1)} s, ${await rate()}   ${marks.join(' · ')}`); } catch (error) {
      if (!(error instanceof Fail)) throw error;
      const now = await read(), speed = await rate(), frozen = Date.now() - Math.max(blindAt, await page.evaluate(() => window.__frozeAt ?? 0)) < RECENT;
      if (frozen && aside < 2 * tries) { await picture(`${i}-aside`); if (args.includes('--path')) console.log('  ', [now.x, now.y, now.z].map((v) => v.toFixed(2)).join(' '), 'proposé', now.prompt, 'visé', now.aimed, 'reste', now.left); aside++; console.log(`essai ${i} : écarté, ${error.message}   ${speed}`); await free().catch(() => {}); i--; continue; }
      failed++; await picture(`${i}-failed`);
      if (args.includes('--path')) for (const n of path) console.log('  ', n.state, n.grounded ? 'sol' : 'air', [n.x, n.y, n.z, n.yaw, n.vx, n.vz].map((v) => v.toFixed(2)).join(' '), 'coffre', n.chest.map((v) => v.toFixed(2)).join(' '), n.gun ? 'arme' : '', n.aimed ?? '', 'eau', n.water.toFixed(1), n.down > 0 ? 'à sec' : '', n.free ? '' : 'commandes coupées', 'mains', n.hands, 'reçu', n.walk.map((v) => v.toFixed(1)).join(','), n.near ? n.near.map((v) => v.toFixed(1)).join(',') : '');
      console.log(`essai ${i} : RATÉ, ${error.message}   ${speed}   ${now.state} (${now.x.toFixed(1)}, ${now.y.toFixed(1)}, ${now.z.toFixed(1)}) étape ${now.step}, visé ${now.aimed}, véhicule (${now.car.map((n) => n.toFixed(0)).join(', ')}), pont ${now.across}   ${trace.join(' · ')}`);
    }
    await free().catch(() => {});
  }
  times.sort((a, b) => a - b);
  console.log(`${times.length} réussis sur ${tries}${aside ? ` (${aside} autres écartés : ratés dans les 4 s après une image ou une main figée)` : ''}` + (times.length ? `, de ${times[0].toFixed(1)} à ${times[times.length - 1].toFixed(1)} s` : ''));
  if (errors.length) { failed++; console.log('erreurs de la page :', errors.length, errors[0]); }
} finally { await browser.close(); await server?.close(); if (server) await rm(cacheDir, { recursive: true, force: true }).catch(() => {}); }
process.exit(failed ? 1 : 0);
