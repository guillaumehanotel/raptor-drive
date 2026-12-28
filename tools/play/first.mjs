// « La première livraison » played from the telephone to the last loaf, with the keys and the mouse and nothing else: no teleport on the way, no forced state.
//   node tools/play/first.mjs [http://address/] [part…] [--shots=dir] [--saves=dir] [--fresh] [--film=s]
// --film: with --shots, a picture every so many seconds besides the named ones, to look at what lies between two steps.
// Parts, each under four minutes: garage road rise relay roof water jar bread town curtain home; then, only when named or with --all, what a clumsy player does: order stray hands. Each one leaves its save where the next one finds it (the page is loaded again in between, so what is kept is checked by the way);
// a part whose save is missing, or --fresh, begins at the closest step the laboratory knows (?step=).
// The page is only read: where he is, what is aimed, what he is asked, what is said.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { launchOnCard } from '../gpu.mjs';
import { PORT } from '../lab-serve.mjs';

const args = process.argv.slice(2), option = (name, usual) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? usual;
const base = args.find((a) => a.startsWith('http')) ?? `http://127.0.0.1:${PORT}/`, shots = option('shots', ''), saves = option('saves', `${tmpdir()}/first-delivery`), fresh = args.includes('--fresh');
mkdirSync(saves, { recursive: true });
if (shots) mkdirSync(shots, { recursive: true });
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), browser = await launchOnCard(), page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), errors = [], start = Date.now();
await page.addInitScript(() => { window.WebSocket = class { addEventListener() {} send() {} close() {} }; });
page.on('pageerror', (e) => errors.push(e.stack.split('\n').slice(0, 4).join(' | ')));
class Fail extends Error {}
const need = (now, what) => { if (!now) throw new Fail(what); return now; }, wait = (ms) => page.waitForTimeout(ms);

// ---- Eyes
const SEEN = () => {
  const { stage, stage: { hero, vehicle }, canton, story, land } = window.__lab, driving = hero.driving, at = driving ? vehicle.chassis.translation() : hero.character.at, v = driving ? vehicle.chassis.linvel() : hero.character.velocity;
  const box = document.getElementById('lab-action'), look = stage.camera.getWorldDirection(stage.camera.position.clone()), t = vehicle.chassis.translation(), relay = canton.sites.near('trois-gouttes')?.relay;
  const voice = document.getElementById('lab-say'), said = voice.hidden ? '' : voice.textContent, h = relay?.tankHitch.at;
  return { x: at.x, y: at.y, z: at.z, speed: Math.hypot(v.x, v.z), state: hero.state, yaw: hero.camera.yaw, camera: stage.camera.position.toArray(), pitch: Math.asin(look.y), heading: driving ? vehicle.drawnHeading : hero.heading, truck: [t.x, t.y, t.z], turn: vehicle.drawnHeading,
    goal: document.getElementById('goal').textContent, act: box.hidden ? '' : box.textContent.trim(), said, phase: story?.phase, ringing: story?.phone?.ringing ?? false, batch: story?.batch, loaf: story?.loaf, given: story?.given, unrest: story?.jar.unrest, map: story?.atlas.isOpen, lens: story?.scope.open,
    off: (() => { const n = land.roads.nearest(at.x, at.z); return Math.hypot(n.x - at.x, n.z - at.z); })(), work: relay ? { ...relay.work, state: relay.state } : null, hitch: h ? [h.x, h.y, h.z] : null, known: story?.memory.known.length, mark: getComputedStyle(document.getElementById('goal-mark')).display !== 'none' && !document.getElementById('goal-mark').hidden, up: (() => { const q = vehicle.chassis.rotation(); return 1 - 2 * (q.x * q.x + q.z * q.z); })() };
};
const heard = [];
const read = async () => { const now = await page.evaluate(SEEN); if (now.said && now.said !== heard.at(-1)) { heard.push(now.said); console.log(`         « ${now.said} »`); } return now; };
const picture = async (name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
const film = +option('film', 0) * 1000; let last = 0;
const until = async (what, limit, each) => { const end = Date.now() + limit; for (;;) { const now = await read(); if (what(now)) return now; if (Date.now() > end) return null; if (each) await each(now); if (film && Date.now() - last > film) { last = Date.now(); await page.screenshot({ path: `${shots}/film-${((last - start) / 1000).toFixed(0).padStart(4, '0')}.jpg`, quality: 80 }).catch(() => {}); } await wait(30); } };
/** From the frame of a place to the world. */
const frame = async (id) => { const { at, heading } = await page.evaluate((id) => { const s = __lab.canton.sites.get(id); return { at: s.at.toArray(), heading: s.heading }; }, id), s = Math.sin(heading), c = Math.cos(heading); return (x, z) => [at[0] + x * c + z * s, at[2] - x * s + z * c]; };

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
const aim = (point, limit = 4000) => { let n = 0; return until(() => n > 1, limit, async (now) => { n = await look(now, point) ? n + 1 : 0; }); };
const towards = (a) => ({ KeyW: Math.cos(a) > 0.38, KeyS: Math.cos(a) < -0.38, KeyA: Math.sin(a) > 0.38, KeyD: Math.sin(a) < -0.38 });
/** On foot to a point, the view following him as a hand would; he jumps over what stops him. */
const walk = async ([x, z], { near = 0.7, limit = 12000, run = false, stop = () => false } = {}) => {
  let still = Date.now(), was = null;
  const done = await until((n) => Math.hypot(x - n.x, z - n.z) < near || stop(n), limit, async (n) => {
    if (!was || Math.hypot(was.x - n.x, was.z - n.z) > 0.35) { was = n; still = Date.now(); } else if (Date.now() - still > 700) { still = Date.now(); await tap('Space', 160); }
    const to = Math.atan2(x - n.x, z - n.z), a = wrap(to - n.yaw);
    if (Math.abs(a) > 0.5) await look(n, [n.x + 9 * Math.sin(to), n.y + 0.2, n.z + 9 * Math.cos(to)]);
    await set({ ...towards(a), ShiftLeft: run });
  });
  await set({ KeyW: false, KeyA: false, KeyS: false, KeyD: false, ShiftLeft: false });
  if (!done) { const n = await read(); throw new Fail(`aller en ${x.toFixed(1)}, ${z.toFixed(1)} : resté en ${n.x.toFixed(1)}, ${n.y.toFixed(1)}, ${n.z.toFixed(1)} (${n.state})`); }
  return done;
};
let backing = false, moved = Date.now(), other = 0;
/** The wheel and the pedals towards a point. Behind him: he backs up, the wheel the other way, until it is before him again. */
const steer = (n, x, z, most) => {
  const a = wrap(Math.atan2(x - n.x, z - n.z) - n.heading), slow = most * Math.max(0.35, 1 - Math.abs(a) * 1.4);
  // Against something: the other way for a moment, as anybody would.
  if (n.speed > 0.6) moved = Date.now(); else if (Date.now() - moved > 1300) { backing = !backing; other = Date.now() + 1800; moved = Date.now(); }
  if (Date.now() > other) { if (Math.abs(a) > 1.7 && n.speed < 4) backing = true; else if (Math.abs(a) < 0.9) backing = false; }
  if (backing) return set({ KeyA: a < 0, KeyD: a > 0, KeyW: false, KeyS: n.speed < 4 });
  return set({ KeyA: a > 0.04, KeyD: a < -0.04, KeyW: n.speed < slow, KeyS: n.speed > slow + 5 });
};
const drive = async ([x, z], { near = 3, limit = 16000, most = 9 } = {}) => {
  const done = await until((n) => Math.hypot(x - n.x, z - n.z) < near, limit, (n) => steer(n, x, z, most));
  await set({ KeyW: false, KeyA: false, KeyD: false, KeyS: false });
  return need(done, `le camion n’arrive pas en ${x.toFixed(1)}, ${z.toFixed(1)}`);
};
/** Backwards to a point, the tail first. */
const retreat = async ([x, z], { near = 5, limit = 14000 } = {}) => {
  const done = await until((n) => Math.hypot(x - n.x, z - n.z) < near, limit, (n) => { const e = wrap(Math.atan2(x - n.x, z - n.z) - n.heading - Math.PI); return set({ KeyS: n.speed < 7, KeyA: e < -0.05, KeyD: e > 0.05 }); });
  await set({ KeyS: false, KeyA: false, KeyD: false });
  return need(done, `le camion ne recule pas jusqu’en ${x.toFixed(1)}, ${z.toFixed(1)}`);
};
/** Points of the roads that lead from one line to the next, to the place of the last one that is closest to [x, z]. */
const route = (lines, to) => page.evaluate(([lines, [tx, tz]]) => {
  const { stage, land } = window.__lab, f = stage.focus, out = [];
  let x = f.x, z = f.z;
  const close = (line, x, z) => { let best = 1e9, s = 0; for (let k = 0; k <= line.long; k += 3) { const p = line.at(k), d = Math.hypot(p.x - x, p.z - z); if (d < best) { best = d; s = k; } } return [s, best]; };
  lines.forEach((id, n) => {
    const line = land.roads.line(id), [a] = close(line, x, z), next = lines[n + 1] && land.roads.line(lines[n + 1]);
    let b;
    if (next) { b = [0, line.long].map((s) => { const p = line.at(s); return [s, close(next, p.x, p.z)[1]]; }).sort((p, q) => p[1] - q[1])[0]; if (b[1] > 30) { let best = [0, 1e9]; for (const s of [0, next.long]) { const p = next.at(s), [k, d] = close(line, p.x, p.z); if (d < best[1]) best = [k, d]; } b = best; } b = b[0]; } else b = close(line, tx, tz)[0];
    const way = b > a ? 1 : -1;
    for (let s = a; way * (b - s) > 0; s += 6 * way) { const p = line.beside(s, 2.4 * way); out.push([p.x, p.z]); }
    [x, z] = out.at(-1) ?? [x, z];
  });
  return out;
}, [lines, to]);
/** Along these points, as somebody in no hurry: slower where it turns. */
const follow = async (points, { most = 31, limit = 200000, stop = () => false, each, end = 9 } = {}) => {
  let k = 0, worst = 0, stuck = Date.now();
  const last = points.at(-1), done = await until((n) => stop(n) || Math.hypot(last[0] - n.x, last[1] - n.z) < end, limit, async (n) => {
    let best = 1e9; for (let i = k; i < Math.min(points.length, k + 25); i++) { const d = Math.hypot(points[i][0] - n.x, points[i][1] - n.z); if (d < best) { best = d; k = i; } }
    worst = Math.max(worst, best);
    const ahead = points[Math.min(points.length - 1, k + 2 + Math.round(n.speed * 0.11))], far = points[Math.min(points.length - 1, k + 4 + Math.round(n.speed * 0.45))], here = points[Math.min(points.length - 1, k + 1)];
    const bend = Math.abs(wrap(Math.atan2(far[0] - ahead[0], far[1] - ahead[1]) - Math.atan2(ahead[0] - points[k][0], ahead[1] - points[k][1]))) || 0, left = (points.length - k) * 6;
    await steer(n, ...(here === last ? last : ahead), Math.min(most / (1 + 2.2 * bend), 7 + left * 0.25));
    if (n.speed > 1) stuck = Date.now(); else if (Date.now() - stuck > 9000) throw new Fail(`arrêté sur la route en ${n.x.toFixed(0)}, ${n.z.toFixed(0)}`);
    if (each) await each(n);
  });
  await set({ KeyW: false, KeyA: false, KeyD: false, KeyS: false });
  need(done, 'la route est trop longue');
  return { ...done, worst };
};
const halt = async () => { await set({ Space: true }); need(await until((n) => n.speed < 0.4, 7000), 'le camion ne s’arrête pas'); await set({ Space: false }); };
/** The key of the place, once it says what is expected. */
const act = async (label, { hold = 0, done = null, limit = 4000 } = {}) => {
  need(await until((n) => n.act.includes(label), limit), `pas de touche « ${label} » : « ${(await read()).act} »`);
  if (hold) { await set({ KeyE: true }); if (done) await until(done, hold * 4); else await wait(hold); await set({ KeyE: false }); } else await tap('KeyE');
};
const door = async (state) => { if (state === 'out') await halt(); await tap('KeyX', 90); need(await until((n) => (n.state === 'driving') === (state === 'driving') && (state === 'driving' || n.state === 'walking'), 12000), state === 'driving' ? 'il ne remonte pas' : 'il ne descend pas'); };
/** To the door of the truck, from anywhere around, and in. */
const aboard = async () => {
  const n = await read(), [tx, , tz] = n.truck, c = Math.cos(n.turn), k = Math.sin(n.turn), own = [(n.x - tx) * c - (n.z - tz) * k, (n.x - tx) * k + (n.z - tz) * c], side = own[0] < 0 ? -1 : 1, out = (u, v) => [tx + u * c + v * k, tz - u * k + v * c];
  if (Math.abs(own[0]) < 1.6 && Math.abs(own[1]) > 1.8) await walk(out(2.3 * side, 2.4 * Math.sign(own[1])), { near: 0.8 });
  await walk(out(1.75 * side, 0.2), { near: 0.6, run: Math.hypot(...own) > 14, limit: 25000, stop: (s) => Math.hypot(s.x - tx, s.z - tz) < 1.9 });
  // Too far, or a bank between him and the door: a step closer, or the other side.
  for (const u of [1.2, -1.75]) { await tap('KeyX', 90); if (await until((s) => s.state !== 'walking', 1500)) break; await walk(out(u * side, 0.2), { near: 0.5, limit: 3500 }).catch(() => {}); }
  if ((await read()).state === 'walking') await door('driving'); else need(await until((s) => s.state === 'driving', 12000), 'il ne remonte pas');
};
/** Out of the truck and round its nose, on the side where he is going. */
const alight = async () => { let n = await read(); if (n.state === 'driving') await door('out'); n = await read(); await walk([n.truck[0] + Math.sin(n.turn) * 4.2 - Math.cos(n.turn) * 1.2, n.truck[2] + Math.cos(n.turn) * 4.2 + Math.sin(n.turn) * 1.2], { near: 1 }); };
const said = (part, what) => need(heard.some((line) => line.includes(part)), what ?? `jamais entendu : « ${part} »`);

// ---- What the relay asks, in any order
/** The cable of the truck, to the tank in the pipe. */
const pullTank = async () => {
  const at = await frame('trois-gouttes');
  let n = await read(); if (n.state !== 'driving') { await aboard(); n = await read(); }
  const goalX = -34;
  if (Math.hypot(n.x - at(-24, 27)[0], n.z - at(-24, 27)[1]) > 12) await follow(await route(['grande-route'], at(goalX, 27)), { end: 10, most: 16 });
  // Past it, then its nose to the tank: the cable pulls straight.
  await drive(at(-47, 23), { most: 8, near: 4 }); await drive(at(-31, 13.5), { most: 5, near: 2.2, limit: 25000 }); await halt(); await door('out'); await picture('11-tank');
  n = await read(); const nose = (m) => [n.truck[0] + Math.sin(n.turn) * m, n.truck[2] + Math.cos(n.turn) * m];
  await walk(nose(3.4), { near: 0.8 }); await act('Prendre le câble');
  n = await read(); { const [hx, , hz] = n.hitch, d = Math.hypot(n.x - hx, n.z - hz); await walk([hx + ((n.x - hx) / d) * 1.2, hz + ((n.z - hz) / d) * 1.2], { near: 0.6 }); }
  await act('citerne'); await wait(400); await picture('12-hooked'); await aboard();
  await set({ KeyE: true }); let freed = await until((s) => s.work.tank, 9000);
  // It holds: the truck helps the drum, as anybody would try.
  for (const key of ['KeyS', 'KeyW', 'KeyS']) if (!freed) { await set({ [key]: true }); freed = await until((s) => s.work.tank, 2500); await set({ [key]: false }); }
  if (freed) console.log('         la citerne est dégagée'); await picture('13-pulled'); await free(); need(freed, 'la citerne ne vient pas');
};
/** Three roots, held. */
const pullRoots = async () => {
  const at = await frame('trois-gouttes');
  await alight();
  await walk(at(-27.5, 4), { near: 1.2, limit: 20000 }); await walk(at(-21, 3.6), { near: 0.8 }); await walk(at(-18.4, 6.4), { near: 0.6 }); for (let k = (await read()).work.roots; k > 0; k--) { await act('Arracher la racine', { hold: 1150, done: (s) => s.work.roots < k }); await wait(150); }
  need((await read()).work.roots === 0, 'il reste des racines'); await picture('14-roots');
};
/** On the roof by the grapple, and the valve. */
const openValve = async () => {
  const at = await frame('trois-gouttes');
  await alight(); await walk(at(-27.5, 4), { near: 1.2, limit: 20000 }); await walk(at(-21, 3.6), { near: 0.8 }); await walk(at(-15.5, 3.4), { near: 1.2, limit: 20000 }); const hook = await page.evaluate(() => { const h = __lab.canton.sites.near('trois-gouttes').relay.spots.hook; return [h.x, h.y, h.z]; });
  // Aimed from where the hook is seen; if a leaf is in the way, a step aside.
  let up = null;
  for (const [x, z] of [[-15.5, 3.4], [-13.4, 4.6], [-12, 3], [-16.5, 2.6]]) { await walk(at(x, z), { near: 0.6 }); await aim(hook); await wait(300); await tap('KeyJ'); up = await until((s) => s.y > hook[1] - 2.4 && s.state === 'walking', 4500); if (up) break; }
  need(up, 'le grappin ne le monte pas'); await picture('15-roof');
  await walk(at(-13.4, -7.2), { near: 0.8 }); await act('Tourner la vanne', { hold: 1900, done: (s) => s.work.valve }); need(await until((s) => s.work.valve, 1500), 'la vanne résiste');
  await walk(at(-8, -1), { near: 1.4, limit: 9000, stop: (s) => s.y < hook[1] - 4.5 });
};
/** To the crates, and back with the coupling. */
const mend = async () => {
  const at = await frame('trois-gouttes');
  if ((await read()).state === 'driving') { await alight(); await walk(at(-27.5, 4), { near: 1.2, limit: 20000 }); await walk(at(-21, 3.6), { near: 0.8 }); } await walk(at(2, 5), { near: 1.6, run: true }); await walk(at(25, 5), { near: 1.2, run: true, limit: 25000 }); await walk(at(26.8, 4.6), { near: 0.7 }); await act('Prendre le raccord'); await picture('16-coupling');
  await walk(at(2, 5), { near: 1.6, run: true, limit: 25000 }); await walk(at(-6.6, 7.8), { near: 0.9 }); await act('Poser le raccord', { hold: 1400, done: (s) => s.work.part === 2 }); need(await until((s) => s.work.part === 2, 1500), 'le raccord n’est pas posé');
  await wait(500);
};
/** In the dry canal, until it is no longer dry. */
const stand = async () => {
  const at = await frame('trois-gouttes');
  await walk(at(1.5, 9.4), { near: 0.7 }); need(await until((s) => s.work.water, 20000), 'l’eau ne vient pas'); await wait(1500); await picture('17-water');
};
/** Jean-Pierre, from the seat to the counter. */
const bringJar = async () => {
  const at = await frame('trois-gouttes');
  let n = await read(); if (n.state === 'driving') { await door('out'); n = await read(); }
  { const [tx, , tz] = n.truck, d = Math.hypot(n.x - tx, n.z - tz); await walk([tx + ((n.x - tx) / d) * 2.4, tz + ((n.z - tz) / d) * 2.4], { near: 0.9, run: true, limit: 30000 }); }
  await act('Prendre le bocal'); await wait(500); await picture('18-jar'); await walk(at(4, 14), { near: 1.6, run: true, limit: 30000 }); await walk(at(18, 4), { near: 1.4, run: true, limit: 25000 }); await walk(at(20, -2.4), { near: 0.6 }); await act('Poser le bocal');
};

// ---- The parts
const PARTS = [
  { name: 'garage', step: 'call', async run() {
    const at = await frame('garage'); let n = await read();
    need(n.phase === 'call' && n.ringing && n.goal === 'Décrocher', `le téléphone ne sonne pas : ${n.phase}, « ${n.goal} »`); await picture('01-rings');
    await walk(at(-1.2, 3.8)); await walk(at(-1.3, 0.2), { near: 0.5 }); await walk(at(-1.6, -3)); await walk(at(-2.5, -7.1), { near: 0.6 });
    await act('Décrocher'); await wait(900); await picture('02-lifts');
    need(!(await read()).ringing, 'il sonne encore'); need(await until((s) => s.said.length > 0, 2500), 'personne au bout du fil');
    // He may move while he is spoken to: out of reach of the cord, the voice goes on.
    await walk(at(-2.5, -3.4), { near: 0.6 }); await picture('03-swings'); await aboard();
    await wait(350); await picture('04-coughs'); await wait(1300); await picture('04-seat'); await drive(at(0.2, 14), { most: 6 });
    const points = await route(['chemin-du-garage', 'grande-route'], [5290, -4120]);
    await follow(points, { most: 14, stop: (s) => s.phase === 'road' && s.off < 6 }); await picture('05-out');
    n = await follow(await route(['grande-route'], [5290, -4120]), { stop: (s) => Math.hypot(s.x - at(0, 0)[0], s.z - at(0, 0)[1]) > (heard.some((l) => l.includes('Suis les poteaux')) ? 520 : 1100) });
    need(n.phase === 'road', `étape ${n.phase}`); said('Suis les poteaux', 'il n’a pas dit par où aller');
    await halt();
  } },
  { name: 'road', step: 'road', async run() {
    const booth = await page.evaluate(() => __lab.story.things.booth.group.position.toArray());
    if ((await read()).off > 20) await follow(await route(['chemin-du-garage', 'grande-route'], [5290, -4120]), { most: 14, stop: (s) => s.off < 6 && s.phase === 'road' && Math.hypot(s.x - 5838, s.z + 5432) > 200 });
    let n = await follow(await route(['grande-route'], [booth[0], booth[2]]), { end: 26 });
    console.log(`         écart le plus grand à la route : ${n.worst.toFixed(1)} m ; Jean-Pierre à ${n.unrest.toFixed(2)}`); need(n.worst < 9, 'sorti de la route');
    await halt(); await picture('06-booth'); await door('out');
    n = await read(); const d = Math.hypot(booth[0] - n.x, booth[2] - n.z), road = await page.evaluate(([x, z]) => { const p = __lab.land.roads.nearest(x, z); return [p.x, p.z]; }, [booth[0], booth[2]]), u = Math.hypot(road[0] - booth[0], road[1] - booth[2]);
    const front = (m) => [booth[0] + ((road[0] - booth[0]) / u) * m, booth[2] + ((road[1] - booth[2]) / u) * m];
    await walk(front(3), { near: 0.8, limit: 8000 + d * 400, run: true }); await walk(front(0.9), { near: 0.6 });
    await act('Décrocher'); await wait(1200); await picture('07-lifted'); need(await until((s) => s.said.length > 0, 3000), 'la cabine est muette');
    await walk(front(4)); await aboard();
  } },
  { name: 'rise', step: 'road', async run() {
    const eye = await page.evaluate(() => { const e = __lab.story.scope.eye; return [e.x, e.y, e.z]; });
    let n = await follow(await route(['grande-route'], [eye[0], eye[2]]), { end: 14 });
    console.log(`         écart le plus grand à la route : ${n.worst.toFixed(1)} m ; Jean-Pierre à ${n.unrest.toFixed(2)}`);
    await halt(); await door('out');
    const stand = await page.evaluate(() => { const a = __lab.stage.actions, one = [...a.all].find((o) => o.label === 'Regarder'); return [one.at.x, one.at.z]; });
    await walk(stand, { near: 0.9, run: true, limit: 25000, stop: (s) => s.act.includes('Regarder') }); await act('Regarder'); need(await until((s) => s.lens, 2000), 'la longue-vue reste fermée'); await wait(900); await picture('08-lens');
    need(!heard.some((l) => l.includes('grande fleur')), 'il parle de la fleur avant qu’on la voie');
    // To the left and to the right until it is there, as anybody would.
    const seen = async (key, ms) => { await set({ [key]: true }); const s = await until(() => heard.some((l) => l.includes('grande fleur')), ms); await set({ [key]: false }); return s; };
    if (!(await seen('KeyA', 3500))) need(await seen('KeyD', 9000), 'la fleur n’est jamais dans la lunette');
    await picture('09-flower'); await tap('KeyE'); need(await until((s) => !s.lens && s.state === 'walking', 3000), 'il reste à la longue-vue');
    await aboard();
    const relay = await frame('trois-gouttes'); n = await follow(await route(['grande-route'], relay(-24, 27)), { end: 8, most: 22 }); await halt();
    need(n.phase === 'relay', `arrivé, mais toujours à l’étape ${n.phase}`); said('klaxonnais trois fois'); await picture('10-relay');
  } },
  { name: 'relay', step: 'relay', async run() { await pullTank(); await pullRoots(); } },
  { name: 'roof', step: 'relay', run: openValve },
  { name: 'water', step: 'relay', async run() { await mend(); await wait(500); need(!(await read()).work.water, 'l’eau est venue sans personne'); await stand(); } },
  { name: 'jar', step: 'relay', async run() {
    await bringJar();
    const n = need(await until((s) => s.phase === 'after', 60000), 'le relais ne reprend pas vie'); need(n.work.state === 3, `relais à l’état ${n.work.state}`); await wait(2500); await picture('19-alive');
  } },
  { name: 'bread', step: 'after', async run() {
    const at = await frame('trois-gouttes');
    let n = need(await until((s) => s.goal.includes('fournée'), 5000), 'pas de fournée');
    if (n.state === 'driving') { await drive(at(17, 24), { most: 8, limit: 25000 }); await halt(); await door('out'); }
    await walk(at(21.5, 6), { near: 1.4, limit: 30000, run: true }); await walk(at(22.2, -1.1), { near: 0.8 }); await act('Prendre la fournée'); await wait(600); await picture('20-batch');
    n = await read(); const back = (m, side = 0) => [n.truck[0] - Math.sin(n.turn) * m + Math.cos(n.turn) * side, n.truck[2] - Math.cos(n.turn) * m - Math.sin(n.turn) * side];
    await walk(at(21.5, 6), { near: 1.4 }); await walk(back(5), { near: 1.4, limit: 30000 }); await walk(back(3.4), { near: 0.8 }); await act('Charger la fournée'); await wait(400); await picture('21-loaded');
    await aboard(); n = need(await until((s) => s.phase === 'round', 3000), 'la tournée ne commence pas'); need(n.batch === 'truck', `le pain est ${n.batch}`);
    // To Port-à-Sec, by its own road.
    const gate = [5393.6, -2070]; n = await follow(await route(['grande-route', 'route-du-port'], gate), { most: 27 });
    await halt(); await picture('22-port');
  } },
  { name: 'town', step: 'round', async run() {
    let n = await read();
    if (!n.given.includes('port-a-sec')) {
      if (Math.hypot(n.x - 5393, n.z + 2070) > 60) await follow(await route(['grande-route', 'route-du-port'], [5393.6, -2070]), { most: 27 });
      const to = await page.evaluate(() => __lab.story.here.toArray()); console.log('         le Peseur est en', to.map((v) => v.toFixed(1)).join(', '), 'et Pete en', n.x.toFixed(1), n.z.toFixed(1));
      const way = await page.evaluate(() => __lab.routes.port().filter(([, , pace]) => pace === 6)); await follow(way.map(([x, z]) => [x, z]), { most: 6, end: 6, limit: 60000, stop: (s) => Math.hypot(s.x - to[0], s.z - to[2]) < 26 });
      await halt(); await door('out'); n = need(await until((s) => s.loaf, 2500), 'pas de pain dans ses bras'); await picture('23-loaf');
      const d = Math.hypot(n.x - to[0], n.z - to[2]); await walk([to[0] + ((n.x - to[0]) / d) * 1.8, to[2] + ((n.z - to[2]) / d) * 1.8], { near: 0.9, limit: 30000 });
      await act('Donner le pain'); await wait(700); await picture('24-given'); need(await until((s) => s.given.includes('port-a-sec'), 5000), 'le pain n’est pas donné');
    }
  } },
  { name: 'curtain', step: 'round', async run() {
    const at = await frame('pneu-creve');
    // The road of the port, then the main one, back north.
    const n = await read(), port = Math.hypot(n.x - 5400, n.z + 2250) < 320;
    if (port) { const way = await page.evaluate(() => __lab.routes.port().filter(([, , pace]) => pace === 6).reverse()); for (const [x, z] of [...way.filter(([, z], k) => z > n.z + 8 && k % 4 === 0), [5393.6, -2085]]) await retreat([x, z]); }
    await follow(await route(port ? ['route-du-port', 'grande-route'] : ['grande-route'], at(-10, 40)), { end: 12, most: 28 });
    await drive(at(-2, 13), { most: 7, near: 4 }); await halt(); await door('out'); need(await until((s) => s.loaf, 2500), 'pas de pain dans ses bras');
    await walk(at(-3.5, 5), { near: 1.2, limit: 20000 }); await picture('25-curtain'); await walk(at(-5.3, -0.9), { near: 0.6 });
    await act('Donner le pain'); await wait(800); await picture('26-hand'); need(await until((s) => s.given.includes('pneu-creve'), 8000), 'la main ne prend pas le pain');
    await wait(500); await picture('27-taken'); await walk(at(-3.5, 5), { near: 1.4 }); await aboard();
  } },
  { name: 'home', step: 'round', async run() {
    const at = await frame('garage');
    let n = await read(); if (Math.hypot(n.x - at(0, 0)[0], n.z - at(0, 0)[1]) > 60) await follow(await route(['grande-route', 'chemin-du-garage'], at(0, 12)), { end: 9, most: 26 });
    await drive(at(3.4, 9), { most: 6, near: 2.5 }); await halt(); await door('out'); need(await until((s) => s.loaf, 2500), 'pas de pain dans ses bras');
    const leek = await page.evaluate(() => __lab.story.here.toArray()); n = await read(); const d = Math.hypot(n.x - leek[0], n.z - leek[2]);
    await walk([leek[0] + ((n.x - leek[0]) / d) * 1.6, leek[2] + ((n.z - leek[2]) / d) * 1.6], { near: 0.7 }); await act('Donner le pain'); await wait(700); await picture('28-leek');
    need(await until((s) => s.given.length === 3, 5000), 'le dernier pain n’est pas donné'); need(await until((s) => s.ringing, 3000), 'le téléphone ne rappelle pas');
    await walk(at(-1.2, 3.8)); await walk(at(-1.3, 0.2), { near: 0.6 }); await walk(at(-1.6, -3)); await walk(at(-2.5, -7.1), { near: 0.6 }); await act('Décrocher');
    need(await until((s) => s.phase === 'free', 2500), 'la suite ne s’ouvre pas'); need(await until((s) => s.map, 20000), 'l’atlas ne s’ouvre pas'); await wait(1500); await picture('29-atlas');
    await tap('KeyM'); need(await until((s) => !s.map, 3000), 'l’atlas ne se referme pas');
    const jobs = await page.evaluate(() => JSON.parse(localStorage.getItem('jpl-save') ?? '{}').jobs); console.log('         adresses proposées :', JSON.stringify(jobs)); need(Object.values(jobs ?? {}).filter((one) => one === 'offered').length >= 3, 'aucune autre adresse');
  } },
  // Not on the way: what a clumsy player does. Only when asked for, or with --all.
  { name: 'order', step: 'relay', extra: true, async run() {
    // Everything the wrong way round, and the page loaded again in the middle.
    const at = await frame('trois-gouttes'); await follow(await route(['grande-route'], at(-24, 27)), { end: 8, most: 20 }); await halt();
    await bringJar(); need((await read()).work.jar === 2, 'le bocal n’est pas posé'); await mend(); await openValve();
    await wait(900); await open(this, true); let n = await read(); need(n.work.jar === 2 && n.work.part === 2 && n.work.valve && !n.work.tank && n.work.roots === 3, 'le travail fait n’a pas été gardé');
    if (n.state === 'driving') await alight(); await pullRoots(); for (const p of [[-21, 3.6], [-27.5, 4], [-33, 13]]) await walk(at(...p), { near: 1.2, limit: 15000 }); await pullTank(); n = await read(); need(!n.work.water, 'l’eau est venue sans personne'); await picture('30-order');
    // Left just before the water: it still comes.
    await wait(900); await open(this, true); await alight(); await stand(); n = need(await until((s) => s.phase === 'after', 60000), 'le relais ne reprend pas vie'); need(n.batch === 'sill', 'pas de fournée');
  } },
  { name: 'stray', step: 'relay', extra: true, async run() {
    // Away from the relay in the middle of the work: the way back is shown. Then on its roof: it comes back on its wheels, and Jean-Pierre too.
    const at = await frame('trois-gouttes'); await follow(await route(['grande-route'], at(-24, 27)), { end: 10, most: 20 }); need((await read()).phase === 'relay', 'pas arrivé');
    await follow(await route(['grande-route'], [5506, -329]), { most: 26, stop: (s) => Math.hypot(s.x - at(0, 0)[0], s.z - at(0, 0)[1]) > 260 }); await halt();
    need(await until((s) => s.goal.startsWith('Rendre leur eau') && s.mark, 2000), 'plus rien ne dit où revenir'); await picture('31-strayed');
    await page.evaluate(() => { const { chassis } = __lab.stage.vehicle, p = chassis.translation(), h = __lab.stage.vehicle.drawnHeading; chassis.setTranslation({ x: p.x, y: p.y + 2.5, z: p.z }, true); chassis.setRotation({ x: Math.sin(h / 2), y: 0, z: Math.cos(h / 2), w: 0 }, true); }); // an accident: the only thing forced here
    await wait(1200); await picture('32-over'); need(await until((s) => s.up > 0.8, 15000), 'le camion reste sur le toit');
    let n = await read(); console.log(`         Jean-Pierre à ${n.unrest.toFixed(2)}`); await picture('33-upright');
    await follow(await route(['grande-route'], at(-24, 27)), { end: 10, most: 20 }); await halt(); need((await read()).work.jar === 0, 'le bocal est perdu');
  } },
  { name: 'hands', step: 'round', extra: true, async run() {
    // Down from the truck where nobody waits; a loaf from the crate all the same; back at the wheel, it is back in the crate.
    await halt(); await door('out'); let n = await read(); need(!n.loaf, 'un pain dans les bras au milieu de rien');
    const back = (m, side = 0) => [n.truck[0] - Math.sin(n.turn) * m + Math.cos(n.turn) * side, n.truck[2] - Math.cos(n.turn) * m - Math.sin(n.turn) * side];
    n = await read(); const side = Math.sign((n.x - n.truck[0]) * Math.cos(n.turn) - (n.z - n.truck[2]) * Math.sin(n.turn)) || 1;
    await walk(back(1.5, 2.4 * side), { near: 0.8 }); await walk(back(3.4, 1.2 * side), { near: 0.7 }); await act('Prendre un pain'); need(await until((s) => s.loaf, 1500), 'pas de pain'); await wait(500); await picture('34-by-hand');
    await aboard(); need(await until((s) => !s.loaf && s.goal.includes('pain'), 2000), 'le pain reste dans ses bras');
  } },
];

/** The game as the previous part left it, or a new one at the step where this one begins. */
async function open({ name, step }, again = false) {
  await free();
  const now = again ? await page.evaluate(() => JSON.stringify({ ...localStorage })) : null;
  const kept = `${saves}/${name}.json`, save = now ?? (!fresh && name !== 'garage' && existsSync(kept) ? readFileSync(kept, 'utf8') : null);
  for (let k = 0; ; k++) {
    // A page of the same origin that runs nothing, to lay the save down before the game reads it.
    const there = await page.goto(`${base}robots.txt`).then(() => page.evaluate((save) => { localStorage.clear(); if (save) for (const [key, value] of Object.entries(JSON.parse(save))) localStorage.setItem(key, value); }, save))
      .then(() => page.goto(`${base}labs.html?canton-lab${save ? '' : `&step=${step}`}`)).then(() => page.waitForFunction(() => window.__lab?.story && window.__lab.stage.hero && (!document.getElementById('lab-loading') || document.getElementById('lab-loading').hidden || document.getElementById('lab-loading').className), null, { timeout: 60000 })).then(() => true, () => false);
    if (there) break;
    if (k === 5) throw new Error('Le laboratoire n’a pas démarré');
    await wait(1500);
  }
  await page.addStyleTag({ content: '#panel, #lab-panel, aside { visibility: hidden }' });
  await page.waitForFunction(() => document.getElementById('goal')?.textContent, null, { timeout: 60000 }); await wait(1500);
  await page.mouse.click(px = 640, py = 360); await wait(300);
  console.log(`${name} : ${again ? 'page rechargée' : save ? 'reprise là où la partie précédente s’est arrêtée' : `départ à l’étape « ${step} »`}`);
}

let failed = '';
try {
  const asked = PARTS.filter(({ name }) => args.includes(name)), list = asked.length ? asked : PARTS.filter(({ extra }) => !extra || args.includes('--all'));
  for (const part of list) {
    const t = Date.now();
    await open(part); await part.run(); await free(); await wait(700);
    const n = await read(), next = PARTS[PARTS.indexOf(part) + 1];
    if (next && !next.extra) writeFileSync(`${saves}/${next.name}.json`, await page.evaluate(() => JSON.stringify({ ...localStorage })));
    console.log(`${part.name.padEnd(7)} ${((Date.now() - t) / 1000).toFixed(0).padStart(3)} s   étape « ${n.phase} », ${n.goal || 'rien à faire'}`);
  }
} catch (error) { failed = error instanceof Fail ? error.message : error.stack; await picture('failed').catch(() => {}); const n = await read().catch(() => null); console.log('ÉCHEC', failed, JSON.stringify(n, (_, v) => (typeof v === 'number' ? +v.toFixed(2) : v))); }
await free().catch(() => {});
await browser.close();
if (errors.length) console.log('Exceptions :', [...new Set(errors)].join('\n'));
console.log(failed || errors.length ? 'raté' : `réussi en ${((Date.now() - start) / 1000).toFixed(0)} s`);
process.exit(failed || errors.length ? 1 : 0);
