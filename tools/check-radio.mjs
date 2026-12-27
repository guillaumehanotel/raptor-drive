// The messages in the real game, with the music off, then on: node tools/check-radio.mjs
// A front must be announced, and a call for help must get clearer on the way to it.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';

const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
// Only sounds are checked: the graphics card stays out of it.
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
try {
  const page = await browser.newPage({ viewport: { width: 160, height: 90 } }), missing = [];
  page.on('console', (m) => { if (/Message unavailable/.test(m.text())) missing.push(m.text()); });
  await page.addInitScript(() => { localStorage.setItem('raptor-drive:events', 'on'); localStorage.setItem('raptor-drive:station', ''); });
  await page.goto(`${server.resolvedUrls.local[0]}?seed=1&hour=12`);
  await page.waitForFunction(() => window.__game && !document.body.classList.contains('rehearsal'), null, { timeout: 240000 });
  await page.mouse.click(5, 5);
  await page.waitForFunction(() => window.__game.events.sound.context, null, { timeout: 15000 });
  const files = Object.keys(JSON.parse(await readFile(new URL('./radio-voices.json', import.meta.url))).messages);
  const seen = await page.evaluate(async (files) => {
    const g = window.__game, { events, vehicle, terrain } = g, { bulletins, sound, field } = events, wait = (s) => new Promise((done) => setTimeout(done, s * 1000));
    g.menu.play(); g.menu.update(0, 0, g.daylight.hour, 10);
    g.controls.poll = () => { g.input.throttle = 0; g.input.handbrake = true; };
    events.director.schedule.update = () => [];
    const lengths = {};
    for (const file of files) lengths[file] = (await bulletins.load(file))?.duration ?? 0;
    const said = [], say = sound.say.bind(sound), shares = [], duck = bulletins.duck;
    sound.say = (buffer, level) => { said.push(+buffer.duration.toFixed(1)); return say(buffer, level); };
    bulletins.duck = (share) => { shares.push(share); duck(share); };
    const spot = { x: field.truck.x + 900, y: 0, z: field.truck.z + 900, yaw: 0 };
    events.director.schedule.force('sand-front', { ...events.now, clock: events.director.clock }, spot);
    bulletins.last = -1e4; const roll = field.roll; field.roll = () => 0;
    // Without the card pictures are rare: the events get their time from here.
    const pass = async (seconds) => { for (let n = 0; n < seconds * 20; n++) { events.update(0.05, vehicle, g.camera, true, false); if (n % 10 === 9) await wait(0.02); } };
    await pass(6);
    field.roll = roll;
    const front = { said: [...said], expected: [lengths['front-n'], lengths['front-s'], lengths['front-e'], lengths['front-w']].map((v) => +v.toFixed(1)), talking: bulletins.clock < bulletins.until, known: [...bulletins.known], shown: [...events.director.shown.values()].map(({ h }) => h.type), clock: bulletins.clock, shares: [...shares] };
    events.clear(); events.director.schedule.update = () => [];
    const calls = [];
    // The truck stays, the transmitter comes closer: same thing, without waiting for the desert.
    const meter = sound.context.createAnalyser(); meter.fftSize = 2048;
    const wave = new Float32Array(2048), keep = { d: 0 }, signal = field.radio;
    const asked = setInterval(() => {}, 1e6);
    const update = bulletins.update.bind(bulletins);
    bulletins.update = (...all) => { bulletins.signal('distress-1', Math.max(0, 1 - keep.d / 1500) ** 1.3); update(...all); };
    for (const d of [1700, 1200, 600, 60]) {
      keep.d = d;
      await pass(1); await wait(0.6);
      bulletins.call?.gain.connect(meter);
      let loud = 0;
      for (let n = 0; n < 60; n++) { meter.getFloatTimeDomainData(wave); loud += wave.reduce((sum, v) => sum + v * v, 0) / wave.length; await wait(0.05); }
      calls.push({ d, heard: +(Math.sqrt(loud / 60) * 1000).toFixed(1), Q: +(bulletins.call?.tone.Q.value ?? 0).toFixed(2) });
    }
    clearInterval(asked); field.radio = signal; bulletins.update = update;
    await pass(1); await wait(0.6);
    return { station: localStorage.getItem('raptor-drive:station'), empty: files.filter((f) => !lengths[f]), front, calls, after: !!bulletins.call };
  }, files);
  console.log(JSON.stringify(seen, null, 1));
  assert.deepEqual(seen.empty, [], 'every message can be played');
  assert.equal(seen.front.said.length, 1, 'the front is announced once');
  assert.ok(seen.front.expected.includes(seen.front.said[0]) && seen.front.talking && seen.front.shares.includes(0.3), 'by its own message, over the music');
  assert.equal(seen.calls[0].heard, 0, 'too far for the call');
  assert.ok(seen.calls[1].heard < seen.calls[2].heard && seen.calls[2].heard < seen.calls[3].heard && seen.calls[3].Q < seen.calls[1].Q, 'clearer on the way');
  assert.ok(!seen.after, 'then silence');
  assert.deepEqual(missing, []);
  console.log('Radio OK');
} finally {
  await browser.close();
  await server.close();
}
