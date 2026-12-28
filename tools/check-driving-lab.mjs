// The driving lab, driven through the keyboard, faster than life and without pictures:
//   node tools/check-driving-lab.mjs              everything
//   node tools/check-driving-lab.mjs rounds       each round to its end, by the roads then by the shortcuts, [CAR=landcruiser] [STYLE=sober]
//   node tools/check-driving-lab.mjs tank         the tank empties and fills at the figures announced, free roaming is untouched
//   node tools/check-driving-lab.mjs leap         from what speed the ramp gets over the canyon
//   node tools/check-driving-lab.mjs measure      mean speeds of the vehicles, for src/labs/driving/crossings.ts, [CARS=…]
import { chromium } from 'playwright';
import { createServer } from 'vite';

const [what = 'all'] = process.argv.slice(2), { CAR = 'landcruiser', STYLE = 'sober', CARS = 'citroen,vw,landcruiser,gti,ranger,sv650' } = process.env;
const server = await createServer({ logLevel: 'error', cacheDir: `/tmp/raptor-lab-vite-${process.pid}`, server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } });
await server.listen();
const base = `http://127.0.0.1:${server.httpServer.address().port}/labs.html?driving-lab&bare`;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let bad = 0;
const check = (ok, text) => { if (!ok) bad++; console.log(ok ? 'ok    ' : 'FAILED', text); };

async function lab(query, run, argument) {
  const page = await browser.newPage({ viewport: { width: 160, height: 90 } });
  page.on('pageerror', (e) => check(false, e.message));
  try {
    await page.goto(`${base}&${query}`);
    await page.waitForFunction(() => window.__lab, null, { timeout: 120000 });
    await page.evaluate(driver);
    return await page.evaluate(run, argument);
  } finally { await page.close(); }
}

/** In the page: a driver who looks at the way ahead and has nothing but keys. */
function driver() {
  const { stage, boost } = window.__lab, { vehicle, controls, ground } = stage, down = new Set(), DT = 1 / 60;
  stage.renderer.setAnimationLoop(null);
  const key = (code, on) => { if (down.has(code) === on) return; if (on) down.add(code); else down.delete(code); dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true })); };
  const release = () => { for (const code of [...down]) key(code, false); };
  /** One image of the game: the keyboard is read, one step is played, the parts are told. */
  const tick = () => {
    controls.poll();
    stage.advance(DT / 2);
    vehicle.sync(1);
    stage.focus.copy(vehicle.body.position);
    boost.update();
    ground.follow(vehicle.body.position, 3);
  };
  const settle = () => { const { x, z } = vehicle.chassis.translation(); while (ground.follow({ x, z }, 40) > 0); for (let i = 0; i < 90; i++) tick(); };
  /** `use`: when it presses the boost: never, whenever there is some, always. `until`: stops when true. */
  const follow = async (way, { use = 'tank', until = () => false, limit = 600, grip = 11, top = Infinity } = {}) => {
    const line = way.filter((p, i) => !i || Math.hypot(p.x - way[i - 1].x, p.z - way[i - 1].z) > 1), at = [0];
    for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i].x - line[i - 1].x, line[i].z - line[i - 1].z));
    // The speed each bend allows, then the distance to brake for it.
    const most = line.map((p, i) => { const a = line[Math.max(0, i - 3)], b = line[Math.min(line.length - 1, i + 3)], one = Math.atan2(p.x - a.x, p.z - a.z), two = Math.atan2(b.x - p.x, b.z - p.z), bend = Math.abs(Math.atan2(Math.sin(two - one), Math.cos(two - one))) / Math.max(8, Math.hypot(b.x - a.x, b.z - a.z) / 2); return Math.min(top, Math.sqrt(grip / Math.max(1e-4, bend))); });
    for (let i = most.length - 2; i >= 0; i--) most[i] = Math.min(most[i], Math.sqrt(most[i + 1] ** 2 + 2 * 9 * (at[i + 1] - at[i])));
    let k = 0, t = 0, stuck = 0, resets = 0, pulse = 0, distance = 0, last = vehicle.chassis.translation(), fastest = 0, boosted = 0; const hits = [];
    const started = performance.now();
    for (; t < limit && !until() && k < line.length - 2; t += DT) {
      const p = vehicle.chassis.translation(), v = vehicle.chassis.linvel(), speed = Math.hypot(v.x, v.z);
      distance += Math.hypot(p.x - last.x, p.z - last.z); last = p; fastest = Math.max(fastest, speed);
      while (k < line.length - 2 && Math.hypot(line[k + 1].x - p.x, line[k + 1].z - p.z) <= Math.hypot(line[k].x - p.x, line[k].z - p.z)) k++;
      let j = k; const look = 7 + 0.42 * speed;
      while (j < line.length - 1 && at[j] - at[k] < look) j++;
      const q = vehicle.chassis.rotation(), nose = Math.atan2(2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y)), path = speed > 6 ? Math.atan2(v.x, v.z) : nose;
      const aim = Math.atan2(line[j].x - p.x, line[j].z - p.z) - path, off = Math.atan2(Math.sin(aim), Math.cos(aim)), allowed = most[Math.min(line.length - 1, k + 1)], ahead = Math.min(...most.slice(k, k + 14));
      // A key is all or nothing: pressed for a share of the time.
      const want = Math.max(-1, Math.min(1, off * 3.2)); pulse += Math.abs(want);
      const press = Math.abs(want) > 0.06 && pulse >= 1; if (pulse >= 1) pulse -= 1;
      key('ArrowLeft', press && want > 0); key('ArrowRight', press && want < 0);
      const turning = Math.abs(off) > 0.9, brake = speed > (turning ? Math.min(allowed, 9) : allowed) * 1.06, wantBoost = use !== 'never' && Math.abs(off) < 0.16 && speed < 0.86 * ahead;
      key('ArrowUp', !brake && speed < (turning ? Math.min(allowed, 8) : allowed)); key('ArrowDown', brake); key('ShiftLeft', wantBoost);
      if (vehicle.boosting) boosted += DT;
      stuck = speed < 2 && t > 3 ? stuck + DT : 0;
      // Against something: backwards, wheels the other way, then on its wheels again if that was not enough.
      if (stuck > 1.2) {
        const where = `${p.x.toFixed(0)},${p.z.toFixed(0)}`; hits.push(where); stuck = 0;
        if (hits.filter((h) => h === where).length > 1) { resets++; key('KeyR', true); tick(); key('KeyR', false); }
        key('ArrowUp', false); key('ShiftLeft', false); key('ArrowDown', true); key('ArrowLeft', off < 0); key('ArrowRight', off > 0);
        for (let i = 0; i < 110; i++, t += DT) tick();
        key('ArrowDown', false);
        continue;
      }
      if (Math.abs(p.y) > 400) return { failed: 'fell', t, k };
      tick();
      if (performance.now() - started > 100000) return { failed: 'too slow', t, k, of: line.length };
      if (Math.round(t / DT) % 240 === 0) await new Promise((next) => setTimeout(next));
    }
    return { t, distance, mean: distance / t, fastest, resets, hits, boosted, k, of: line.length, at: vehicle.chassis.translation() };
  };
  window.__drive = { key, release, tick, settle, follow, DT };
}

const clock = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

async function rounds() {
  const jobs = [];
  for (const index of [0, 1, 2]) for (const risky of [false, true]) jobs.push([index, risky]);
  const results = await Promise.all(jobs.map(([index, risky]) => lab(`car=${CAR}&boost=${STYLE}`, async ({ index, risky }) => {
    const { start, COURSES, wayOf } = window.__lab, { settle, follow } = window.__drive;
    localStorage.clear();
    start(index); settle();
    const { round } = window.__lab, total = { t: 0, distance: 0, fastest: 0, boosted: 0, resets: 0, hits: [] };
    let done;
    for (let leg = 0; leg < COURSES[index].legs.length && round.next === leg; leg++) {
      done = await follow(wayOf({ legs: [COURSES[index].legs[leg]] }, risky), { until: () => round.next > leg });
      for (const key of ['t', 'distance', 'boosted', 'resets', 'hits']) total[key] = Array.isArray(total[key]) ? total[key].concat(done[key] ?? []) : total[key] + (done[key] ?? 0);
      total.fastest = Math.max(total.fastest, done.fastest);
    }
    return { ...done, ...total, mean: total.distance / total.t, name: COURSES[index].name, state: round.state, time: round.time, splits: [...round.splits], kept: Object.keys(localStorage).some((k) => k.startsWith('jpl-driving:round')), card: !document.getElementById('round-card').hidden };
  }, { index, risky })));
  results.forEach((r, i) => check(r.state === 'done' && r.kept && r.card, `${r.name}, ${jobs[i][1] ? 'raccourcis' : 'route     '} ${clock(r.time ?? r.t)}  ${(r.distance / 1000).toFixed(1)} km  ${(r.mean * 3.6).toFixed(0)} km/h, pointe ${(r.fastest * 3.6).toFixed(0)}, boost ${r.boosted?.toFixed(0)} s, remises ${r.resets}, chocs ${r.hits?.slice(0, 8).join(' ') || 0}  [${r.splits?.map((s) => s.toFixed(0)).join(' ')}] ${r.failed ?? ''} ${r.state === 'done' ? '' : JSON.stringify(r.at)}`));
}

async function tank() {
  const seen = await lab('car=landcruiser&boost=sober&round=salt', async () => {
    const { stage, boost, scenery } = window.__lab, { vehicle } = stage, { key, tick, settle, DT } = window.__drive, out = {}, near = (n) => +n.toFixed(2);
    const { tank, trickle, rest, gains } = boost.settings;
    stage.place(-1500, 330, -Math.PI / 2); settle(); boost.fill();
    let gained = 0; const { onGain } = boost; boost.onGain = (deed, s) => { gained += s; onGain?.(deed, s); };
    // Held until dry: the time it lasts, then nothing as long as the key is down.
    key('ArrowUp', true); key('ShiftLeft', true);
    let lasted = 0, t = 0;
    for (; !boost.dry && t < 30; t += DT) { tick(); if (vehicle.boosting) lasted += DT; }
    out.lasted = near(lasted); out.tank = tank; out.gained = near(gained); out.topBoost = near(vehicle.speed * 3.6);
    let pushed = 0; for (let i = 0; i < 300; i++) { tick(); if (vehicle.boosting) pushed++; }
    out.pushedDry = pushed; out.heldRefill = near(boost.left);
    // Released: the trickle.
    key('ShiftLeft', false); key('ArrowUp', false); key('Space', true); for (let i = 0; i < 400; i++) tick(); key('Space', false);
    boost.left = 0; const calm = Math.round(10 / DT); for (let i = 0; i < calm; i++) tick();
    out.trickled = near(boost.left); out.trickle = near(trickle * 10); out.rest = rest;
    boost.left = 0; scenery.onHoop(); out.arch = near(boost.left); out.archSaid = gains.arch;
    key('ShiftLeft', true); tick(); tick(); out.again = vehicle.boosting; key('ShiftLeft', false);
    // The somersault fills the tank, and its stronger boost is not given.
    boost.left = 0; vehicle.megaLeft = 15; tick(); out.figure = near(boost.left); out.figureSaid = gains.figure; out.mega = vehicle.megaLeft;
    // Drift, with the keys.
    stage.place(-1500, 330, -Math.PI / 2); settle(); key('ArrowUp', true); for (let i = 0; i < 260; i++) tick();
    boost.settings.trickle = 0; boost.left = 0; let slid = 0; key('Space', true); key('ArrowLeft', true); for (let i = 0; i < 150; i++) { tick(); if (vehicle.drifting) slid += DT; } key('Space', false); key('ArrowLeft', false);
    out.drift = near(boost.left); out.slid = near(slid); out.driftSaid = gains.drift; key('ArrowUp', false);
    // Over the canyon, then past a pole at arm's length.
    const told = {}; boost.onGain = (deed, s) => { told[deed] = (told[deed] ?? 0) + s; };
    stage.place(620, 1470, 0); settle(); vehicle.chassis.setLinvel({ x: 0, y: 0, z: 62 }, true); boost.left = 0; key('ArrowUp', true);
    let air = 0, flight = 0; for (let i = 0; i < 600; i++) { tick(); air = vehicle.airborne ? air + DT : 0; flight = Math.max(flight, air); }
    key('ArrowUp', false); out.jump = near(told.jump ?? 0); out.flight = near(flight); out.jumpSaid = gains.jump;
    let pole; stage.world.forEachCollider((one) => { if (!pole && one.shapeType() === 10 && one.radius() < 0.3) pole = one; });
    for (const [name, gap] of [['graze', 0.7], ['far', 2.5]]) {
      stage.place(-1500, 330, -Math.PI / 2); settle(); const { x, y, z } = vehicle.chassis.translation(), { extent } = vehicle;
      pole.setTranslation({ x: x - 60, y: y + 2, z: z + extent.max.x + pole.radius() + gap });
      told.graze = 0; boost.left = 0; vehicle.chassis.setLinvel({ x: -30, y: 0, z: 0 }, true); key('ArrowUp', true); for (let i = 0; i < 200; i++) tick(); key('ArrowUp', false);
      out[name] = near(told.graze);
    }
    out.grazeSaid = gains.graze;
    // Endless: the figures of the vehicle itself come back.
    const { boostSpeed, topSpeed } = vehicle.tuning; boost.settings.turbo = 0.7; boost.settings.engine = 0.7; boost.fit(); out.cut = [vehicle.tuning.boostSpeed / boostSpeed, vehicle.tuning.topSpeed / topSpeed].map(near);
    boost.endless = true; boost.fit(); out.whole = vehicle.tuning.boostSpeed === boostSpeed && vehicle.tuning.topSpeed === topSpeed;
    stage.place(-1500, 330, -Math.PI / 2); settle(); key('ShiftLeft', true); let endless = 0; for (let i = 0; i < 900; i++) { tick(); if (vehicle.boosting) endless += DT; } key('ShiftLeft', false); out.endless = near(endless);
    boost.endless = false; boost.settings.turbo = 0.5; boost.fit(); stage.remove(boost); out.given = vehicle.tuning.boostSpeed === boostSpeed;
    return out;
  });
  console.log(JSON.stringify(seen));
  const close = (a, b, by) => Math.abs(a - b) <= by;
  check(close(seen.lasted, seen.tank + seen.gained, 0.1), `une réserve de ${seen.tank} s dure ${seen.lasted} s`);
  check(seen.pushedDry === 0, 'à sec et bouton tenu : plus rien ne pousse');
  check(close(seen.trickled, seen.trickle, 0.1), `recharge passive : ${seen.trickled} s en 10 s, ${seen.trickle} annoncées`);
  check(seen.arch === seen.archSaid && seen.again, `une arche rend ${seen.arch} s, et le boost repart`);
  check(seen.figure === seen.figureSaid && !seen.mega, `une figure rend ${seen.figure} s, sans le boost renforcé`);
  check(seen.slid > 0.6 && close(seen.drift, seen.slid * seen.driftSaid, 0.15), `dérapage de ${seen.slid} s : ${seen.drift} s rendues`);
  check(seen.flight > 0.8 && close(seen.jump, Math.min(2.5, seen.flight) * seen.jumpSaid, 0.05), `saut de ${seen.flight} s : ${seen.jump} s rendues`);
  check(close(seen.graze, seen.grazeSaid, 0.01) && !seen.far, `un poteau à 70 cm rend ${seen.graze} s, à 2,5 m rien`);
  check(seen.cut.every((n) => close(n, 0.7, 0.01)) && seen.whole && seen.given, 'les vitesses réglées, puis celles du véhicule rendues telles quelles');
  check(seen.endless > 14.5, `sans limite : ${seen.endless} s de boost sur 15`);
}

/** The speed under which the ramp over the canyon ends at the bottom. */
async function leap() {
  const rows = await lab(`car=${CAR}&boost=free`, async () => {
    const { stage } = window.__lab, { settle, follow } = window.__drive, { vehicle } = stage, rows = [], way = [];
    for (let z = 1300; z < 1720; z += 8) way.push({ x: 620, z });
    for (const kmh of [120, 140, 160, 180, 200, 220, 240]) {
      stage.place(620, 1310, 0); settle();
      const v = kmh / 3.6; vehicle.chassis.setLinvel({ x: 0, y: 0, z: v }, true);
      const r = await follow(way, { use: 'endless', top: v, until: () => vehicle.chassis.translation().z > 1660 || (vehicle.chassis.translation().z > 1580 && vehicle.chassis.translation().y < 40), limit: 30 });
      const p = vehicle.chassis.translation(); rows.push([kmh, Math.round(r.fastest * 3.6), p.y > 50 && p.z > 1640]);
    }
    return rows;
  });
  console.log('saut du canyon :', rows.map(([asked, fast, over]) => `${asked} (${fast}) ${over ? 'passe' : 'tombe'}`).join(', '));
  check(!rows[0][2] && rows.some(([, , over]) => over), 'le saut du canyon demande de la vitesse, et se passe');
}

async function measure() {
  const cars = CARS.split(','), table = {};
  for (let i = 0; i < cars.length; i += 3) await Promise.all(cars.slice(i, i + 3).map(async (car) => {
    table[car] = await lab(`car=${car}&boost=sober`, async () => {
      const { stage, boost } = window.__lab, { settle, follow } = window.__drive, { ROADS } = window.__lab, out = {};
      // This driver sees the way, not what stands beside it: a cactus met by chance would tell nothing about the vehicle.
      stage.world.forEachCollider((one) => { if (one.shapeType() !== 7 && !one.parent()?.isDynamic()) one.setEnabled(false); });
      const winding = [...ROADS.hills].reverse(), joined = [...winding, ...[...ROADS.dunes].reverse().slice(1)], main = [...ROADS.west, ...[...ROADS.east].reverse().slice(1)], straight = Array.from({ length: 330 }, (_, i) => ({ x: -400 + 130 * Math.sin(i / 40), z: -500 - i * 8 }));
      for (const [name, way, grip] of [['road', main, 11], ['bends', joined, 11], ['sand', straight, 11]]) for (const [suffix, use] of [['', 'never'], ['Tank', 'tank'], ['Endless', 'endless']]) {
        const a = way[0], b = way[3];
        boost.endless = use === 'endless'; boost.fit(); boost.fill();
        stage.place(a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z)); settle();
        const r = await follow(way, { use, grip });
        out[name + suffix] = +r.mean.toFixed(1); out[`${name}${suffix}Note`] = `${r.failed ?? ''}${r.k}/${r.of} r${r.resets} ${r.hits?.join(' ')} max ${(r.fastest * 3.6).toFixed(0)}`;
      }
      return out;
    });
  }));
  for (const car of cars) { const row = table[car], keys = Object.keys(row).filter((k) => !k.endsWith('Note')); console.log(`  ${car}: { ${keys.map((k) => `${k}: ${row[k]}`).join(', ')} },`); console.log('     ', keys.map((k) => row[`${k}Note`]).join(' | ')); }
}

try {
  if (what === 'all' || what === 'tank') await tank();
  if (what === 'all' || what === 'rounds') await rounds();
  if (what === 'all' || what === 'leap') await leap();
  if (what === 'all' || what === 'measure') await measure();
} catch (error) { bad++; console.error(error); } finally { await browser.close(); await server.close(); }
console.log(bad ? `${bad} FAILED` : 'Driving lab OK');
process.exit(bad ? 1 : 0);
