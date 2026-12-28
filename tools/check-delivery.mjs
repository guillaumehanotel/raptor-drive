// The first delivery from the telephone to the bread, in one go, with the keys. Vite first, then:
// BASE=http://127.0.0.1:5173/ node tools/lab-shots.mjs <folder> tools/check-delivery.mjs     (4 minutes: the road takes its time)
// Pete is put next to what he has to reach; everything else is done by the keys and by the physics.
import assert from 'node:assert/strict';

export default async ({ open, page, out }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const shot = (name) => page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 80 });
  const read = () => page.evaluate(() => { const { relay, story, stage, winch } = window.__lab; return { at: story.at, state: relay.state, ...relay.work, ties: winch.ties.size, round: story.round?.state, passed: story.round?.next, mode: stage.mode, label: document.getElementById('lab-action').innerText.replace(/\s+/g, ' ') }; });
  const ok = (what, test, seen) => { assert.ok(test, `${what}: ${JSON.stringify(seen)}`); console.log('ok    ', what); };
  const key = async (code, ms = 120) => { await page.keyboard.down(code); await page.waitForTimeout(ms); await page.keyboard.up(code); await page.waitForTimeout(350); };
  /** Next to a place of the relay: u to its right, v in front of it. */
  const beside = async (name, u, v, up) => { await page.evaluate(([n, a, b, y]) => { const { relay, stage } = window.__lab, s = relay.spots[n], h = relay.options.site.heading, x = a * Math.cos(h) + b * Math.sin(h), z = b * Math.cos(h) - a * Math.sin(h); stage.putPete(s.x + x, s.z + z, Math.atan2(-x, -z), y === undefined ? undefined : relay.options.site.at.y + y); stage.hero.recenter(); }, [name, u, v, up]); await page.waitForTimeout(450); };
  /** At the wheel along the road, by the pedals. */
  const drive = (backwards) => page.evaluate((back) => {
    const { stage, way } = window.__lab, road = back ? [...way.road].reverse() : way.road, trip = { off: 0, over: false, brake: 0 };
    window.__trip?.part && stage.remove(window.__trip.part);
    trip.part = { step() {
      const v = stage.vehicle, p = v.body.position, speed = Math.hypot(v.chassis.linvel().x, v.chassis.linvel().z), d = stage.controls.drive;
      let gap = Infinity, at = 0;
      road.forEach(([x, z], k) => { const one = Math.hypot(x - p.x, z - p.z); if (one < gap) { gap = one; at = k; } });
      const stop = at > road.length - (back ? 2 : 13), g = road[Math.min(road.length - 1, at + 2 + Math.round(speed / 12))], turn = Math.atan2(g[0] - p.x, g[1] - p.z) - v.drawnHeading;
      d.throttle = !stop && speed < 32 ? 1 : 0; d.reverse = stop && speed > 1 ? 1 : 0; d.steer = Math.max(-1, Math.min(1, 2.4 * Math.atan2(Math.sin(turn), Math.cos(turn))));
      // Slower before a bend: the crossroads turns by 120 degrees.
      const [e, f] = [road[Math.min(road.length - 1, at + 7)], road[Math.min(road.length - 1, at + 9)]], bend = Math.atan2(f[0] - e[0], f[1] - e[1]) - v.drawnHeading;
      if (Math.abs(Math.atan2(Math.sin(bend), Math.cos(bend))) > 0.8 && speed > 9) { d.throttle = 0; d.reverse = 1; }
      if (at > 6) trip.off = Math.max(trip.off, gap);
      trip.over = stop && speed < 1;
    } };
    stage.add(trip.part);
    window.__trip = trip;
  }, backwards);
  const arrived = async (most) => { await page.waitForFunction(() => window.__trip.over, null, { timeout: most }); const off = await page.evaluate(() => { const { part, off: far } = window.__trip; window.__lab.stage.remove(part); return far; }); return off; };

  await open('first-delivery', 600);
  await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('jpl-pilot')) localStorage.removeItem(k); });
  await open('first-delivery', 1200);
  let s = await read();
  ok('starts in the garage, on foot, the telephone rings', s.at === 'call' && s.mode === 'walk', s);
  await page.evaluate(() => { const { stage, garage } = window.__lab, { at, heading } = garage.spots.phone; stage.putPete(at.x, at.z, heading, at.y + 0.02); });
  await page.waitForTimeout(400); await key('KeyE');
  s = await read(); ok('the call opens the road', s.at === 'road', s);
  await page.evaluate(() => { const { stage, way } = window.__lab, [x, z] = way.road[1], [a, b] = way.road[2]; stage.setMode('drive'); stage.place(x, z, Math.atan2(a - x, b - z)); stage.follow.recenter(); });
  await drive(false);
  const off = await arrived(170000);
  s = await read(); ok(`the road is driven to the relay, ${off.toFixed(1)} m from its middle at most`, s.at === 'relay' && off < 12, s);
  await shot('1-arrival');

  // The tank: the cable from the bumper, the hook, the drum.
  await page.evaluate(() => { const { stage, relay } = window.__lab, t = relay.spots.tank, h = relay.options.site.heading, u = -7.5, v = 6, x = t.x + u * Math.cos(h) + v * Math.sin(h), z = t.z - u * Math.sin(h) + v * Math.cos(h); stage.place(x, z, Math.atan2(t.x - x, t.z - z)); });
  await page.waitForTimeout(700);
  const bumper = async (side) => { await page.evaluate((a) => { const { stage: { vehicle: v }, stage } = window.__lab, f = v.extent.max.z + 0.75, h = v.drawnHeading, p = v.body.position; stage.putPete(p.x + Math.sin(h) * f + Math.cos(h) * a, p.z + Math.cos(h) * f - Math.sin(h) * a, h + (a ? 0 : Math.PI)); }, side); await page.waitForTimeout(400); };
  await bumper(0); s = await read(); ok(`cable: ${s.label}`, /câble/.test(s.label), s); await key('KeyE');
  await page.evaluate(() => { const { stage, relay } = window.__lab, h = relay.tankHitch.at, v = stage.vehicle.body.position, d = Math.hypot(v.x - h.x, v.z - h.z); stage.putPete(h.x + ((v.x - h.x) / d) * 1.3, h.z + ((v.z - h.z) / d) * 1.3, Math.atan2(h.x - v.x, h.z - v.z)); });
  await page.waitForTimeout(400); s = await read(); ok(`hook: ${s.label}`, /citerne/.test(s.label), s); await key('KeyE');
  await bumper(1.1); await key('KeyE', 6500);
  s = await read(); ok('the tank is pulled off the inlet', s.tank, s);

  await beside('pump', 0.3, 1.4); for (let k = 0; k < 3; k++) await key('KeyE', 1150);
  s = await read(); ok('three roots out: made safe', s.roots === 0 && s.state === 1, s);
  await page.evaluate(() => { const { stage, relay } = window.__lab, k = relay.spots.hook, h = relay.options.site.heading, u = -2, v = 8, x = u * Math.cos(h) + v * Math.sin(h), z = v * Math.cos(h) - u * Math.sin(h); stage.putPete(k.x + x, k.z + z, Math.atan2(-x, -z)); stage.hero.recenter(); });
  await page.waitForTimeout(900); await key('KeyJ'); await page.waitForTimeout(2600);
  const roof = await page.evaluate(() => window.__lab.stage.focus.y - window.__lab.relay.options.site.at.y); ok(`the grapple brings him on the roof, ${roof.toFixed(1)} m up`, roof > 3.5, roof);
  await beside('valve', 0, 1.1, 3.95); await key('KeyE', 1900); s = await read(); ok('valve', s.valve, s);
  await beside('crates', 0, 1.6); await key('KeyE', 150); s = await read(); ok('coupling found', s.part === 1, s);
  await beside('break', 0, 1.7); await key('KeyE', 1400); s = await read(); ok('coupling set', s.part === 2, s);
  await page.waitForTimeout(8000); s = await read(); ok('no water without somebody at the end', !s.water, s);
  await beside('spring', 4, 0); // his feet in the canal
  await page.waitForFunction(() => window.__lab.relay.state === 2, null, { timeout: 20000 }); console.log('ok     the water comes: connected');
  await page.evaluate(() => { const { stage } = window.__lab, p = stage.vehicle.body.position, h = stage.vehicle.drawnHeading; stage.putPete(p.x + 2.2 * Math.cos(h), p.z - 2.2 * Math.sin(h), h - 1.57); });
  await page.waitForTimeout(400); await key('KeyE'); s = await read(); ok('the jar is taken', s.jar === 1, s);
  await beside('sill', 0.1, 1.5); await key('KeyE'); s = await read(); ok('the jar is given', s.jar === 2, s);
  await page.waitForFunction(() => window.__lab.story.at === 'after', null, { timeout: 90000 });
  s = await read(); ok('the place lives again', s.state === 3, s); await shot('2-alive');
  await page.evaluate(() => { const { stage, way } = window.__lab, n = way.road.length - 6, [x, z] = way.road[n], [a, b] = way.road[n - 1]; stage.place(x, z, Math.atan2(a - x, b - z)); stage.setMode('drive'); });
  await page.waitForTimeout(700); s = await read(); ok('the bread opens a round', s.at === 'round' && s.round === 'ready', s);
  await drive(true); await page.waitForFunction(() => window.__lab.story.round.next >= 1 || window.__lab.story.round.state === 'done', null, { timeout: 70000 });
  s = await read(); ok('first parcel thrown on the way', s.passed >= 1, s); await shot('3-round');
  assert.deepEqual(errors, []);
  console.log('ALL GOOD');
};
