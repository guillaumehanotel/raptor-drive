// Run with node tools/test-mission.mjs. No GPU or browser required.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

globalThis.location = new URL('http://localhost/');
const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
try {
  const { World } = await server.ssrLoadModule('/src/worldgen.ts');
  const { minor } = await server.ssrLoadModule('/src/atlas.ts');
  const { Mission } = await server.ssrLoadModule('/src/mission.ts');
  const { APART, keyOf, plan, RULES, TRIPS } = await server.ssrLoadModule('/src/journeys.ts');
  const search = async (world, wish) => { await null; const before = performance.now(), found = plan(world, wish); slowest = Math.max(slowest, performance.now() - before); return found; };
  const answer = () => new Promise((done) => setTimeout(done));
  let slowest = 0, longest = 0;
  for (let seed = 0; seed < 6; seed++) {
    const terrain = { generator: new World(seed) };
    const mission = new Mission(terrain, search);
    assert.equal(mission.update(0, 0), null);
    await answer();
    assert.equal(mission.target, null, 'nobody asked for a place to go');
    mission.suggest(true);
    let [x, z] = [0, 0];
    for (let leg = 0; leg < 25; leg++) {
      const before = performance.now(), reached = mission.update(x, z);
      if (leg) assert.ok(reached, 'entering the place was not noticed');
      assert.ok(performance.now() - before < 5 || !leg, 'the search froze the game');
      await answer();
      const goal = mission.target;
      assert.ok(goal && !minor(goal), 'no place to go');
      const distance = Math.hypot(goal.x - x, goal.z - z);
      assert.ok(distance >= 10_000 && distance <= 14_000, `a place at ${Math.round(distance)} m`);
      assert.equal(mission.update(x, z), null); // nothing happens on the way
      assert.equal(mission.target, goal);
      [x, z] = [goal.x + goal.radius, goal.z]; // just inside
    }
    terrain.generator = new World(seed + 100);
    const old = mission.target;
    assert.equal(mission.update(0, 0), null);
    assert.equal(mission.target, null, 'the place of the previous desert was kept');
    await answer();
    assert.ok(mission.target, 'nothing in the new desert');
    mission.suggest(false);
    assert.equal(mission.target, null, 'a place drawn for the player goes with the setting');
    mission.suggest(true);
    mission.update(0, 0);
    mission.suggest(false);
    await answer();
    assert.equal(mission.target, null, 'found too late: nobody wants it any more');
    const picked = { ...old };
    mission.choose(picked);
    mission.suggest(false);
    assert.equal(mission.target, picked, 'the one they picked stays');
    mission.choose({ ...picked });
    assert.equal(mission.target, null, 'picked again: no longer');
    mission.choose(picked);
    assert.equal(mission.update(picked.x, picked.z), picked);
    assert.equal(mission.target, null, 'reached, and nothing after it');
  }

  // Trips through several places.
  const paved = { ride: [], speed: [], explore: [] }, loops = [];
  for (const gen of [1, 3, 4]) for (let seed = 0; seed < 5; seed++) {
    const world = new World(seed, gen), mission = new Mission({ generator: world }, search, () => []);
    for (const trip of Object.keys(TRIPS)) {
      const rule = RULES[trip], wish = { trip, x: 120, z: 40, roll: 0, known: [] }, before = performance.now(), stops = plan(world, wish), where = `gen ${gen} seed ${seed} ${trip}`;
      longest = Math.max(longest, performance.now() - before);
      assert.ok(stops.length >= 2, `${where}: ${stops.length} places`);
      assert.deepEqual(plan(new World(seed, gen), wish).map(keyOf), stops.map(keyOf), `${where}: not twice the same`);
      let at = wish;
      for (const [n, stop] of stops.entries()) {
        const leg = Math.hypot(stop.x - at.x, stop.z - at.z);
        assert.ok(leg >= rule.leg[0] && leg <= rule.leg[1] * 1.6, `${where}: ${Math.round(leg)} m to place ${n}`);
        for (const other of stops.slice(0, n)) assert.ok(Math.hypot(stop.x - other.x, stop.z - other.z) >= APART, `${where}: twice around the same place`);
        const road = world.atlas.nearest(stop.x, stop.z, stop.radius + 260);
        paved[trip].push(road && !road.lane.dirt ? 1 : 0);
        at = stop;
      }
      if (trip === 'ride') loops.push(Math.hypot(at.x - wish.x, at.z - wish.z) / stops.reduce(([sum, last], s) => [sum + Math.hypot(s.x - last.x, s.z - last.z), s], [0, wish])[0]);
      const known = stops.map(keyOf), others = plan(world, { ...wish, known }).map(keyOf);
      if (trip === 'explore') assert.ok(others.filter((name) => known.includes(name)).length <= 1, `${where}: leads back to what was seen`);
      const again = [1, 2, 3].map((roll) => plan(world, { ...wish, roll }).map(keyOf).join());
      assert.ok(new Set([known.join(), ...again]).size >= 3, `${where}: asked again, the same`);

      await mission.leave(trip, 120, 40);
      assert.deepEqual([mission.trip, mission.total, mission.searching], [trip, mission.stops.length, null], where);
      for (const stop of mission.stops) assert.equal(mission.update(stop.x, stop.z), stop, `${where}: a place reached was not noticed`);
      assert.deepEqual([mission.trip, mission.target], [null, null], `${where}: the trip does not end`);
    }
    await mission.leave('ride', 0, 0);
    await mission.leave('ride', 0, 0);
    assert.equal(mission.target, null, 'asked twice: no longer');
    const late = mission.leave('ride', 0, 0);
    mission.choose({ x: 5000, z: 5000, radius: 30, kind: 'fuel' });
    await late;
    assert.equal(mission.target.x, 5000, 'the place picked meanwhile was lost');
  }
  const share = (trip) => paved[trip].reduce((a, b) => a + b, 0) / paved[trip].length;
  console.log('places on a paved road:', Object.fromEntries(Object.keys(paved).map((trip) => [trip, share(trip).toFixed(2)])), `slowest trip ${longest.toFixed(0)} ms`);
  const back = loops.reduce((a, b) => a + b, 0) / loops.length;
  console.log(`a ride of 10 km ends ${(10 * back).toFixed(1)} km from its start`);
  assert.ok(back < 0.35, 'a ride leaves for good');
  assert.ok(share('speed') > 0.6 && share('speed') > share('explore') + 0.2, 'all trips look the same');
  console.log(`mission: ok, slowest draw ${slowest.toFixed(1)} ms`);
} finally {
  await server.close();
}
