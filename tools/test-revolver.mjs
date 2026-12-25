// The rules of the revolver, alone: rhythm, rounds, reload, interruptions, at any image rate. Run with node tools/test-revolver.mjs. No GPU or browser required.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
try {
  const { Revolver, GUN } = await server.ssrLoadModule('/src/player/combat/revolver.ts');
  const STEP = 1 / 60;
  /**
   * The game's own loop: `fps` images per second, each with the steps of the physics it owes. `button(t)`: down or not;
   * `taps`: s at which it was pressed and let go between two images.
   */
  const play = (seconds, button, { fps = 60, taps = [], gun = new Revolver(), aligned = () => true, hurried = false, at = {} } = {}) => {
    const shots = [], states = [];
    gun.onState = (state) => states.push(state);
    let owed = 0, down = false, t = 0;
    gun.step(STEP, { held: false, tapped: false, aligned: true, hurried: false });
    for (let image = 1; image <= Math.round(seconds * fps); image++) {
      const now = image / fps, held = button(now);
      let tapped = (held && !down) || taps.some((x) => x > now - 1 / fps && x <= now);
      down = held;
      for (const [when, act] of Object.entries(at)) if (+when > now - 1 / fps && +when <= now) act(gun);
      for (owed += 1 / fps; owed > STEP - 1e-9; owed -= STEP) {
        t += STEP;
        const before = gun.rounds, shot = gun.step(STEP, { held, tapped, aligned: aligned(t), hurried });
        tapped = false;
        if (shot) {
          shots.push({ t, ...shot });
          assert.equal(gun.rounds, before - 1, 'one shot, one round');
          assert.equal(shot.number, 7 - before);
          assert.equal(shot.last, gun.rounds === 0);
        } else assert.ok(gun.rounds >= before, 'no round lost without a shot');
        assert.ok(gun.rounds >= 0 && gun.rounds <= 6);
      }
    }
    return { gun, shots, states, times: shots.map((s) => s.t) };
  };
  const never = () => false, always = () => true, until = (s) => (t) => t <= s, near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a.toFixed(3)} against ${b}`);
  const test = (name, run) => { run(); console.log('ok    ', name); };

  test('a press shorter than an image is one shot, from the holster', () => {
    for (const fps of [20, 30, 60, 120]) {
      const { shots, gun } = play(3, never, { fps, taps: [0.5] });
      assert.equal(shots.length, 1, `${fps} images per second`);
      near(shots[0].t - 0.5, GUN.first, 0.06, `first shot at ${fps}`);
      assert.ok(!shots[0].fanned && gun.rounds === 5);
    }
  });
  test('a click is one shot even when it lasts a little', () => {
    for (const time of [0.03, 0.08, 0.12, 0.17]) assert.equal(play(2.5, (t) => t > 0.2 && t <= 0.2 + time).shots.length, 1, `${time} s`);
  });
  test('held: six shots, a steady burst, the same at any image rate', () => {
    for (const fps of [20, 30, 60, 120, 144]) {
      const { times, shots, states } = play(1.35, always, { fps });
      assert.equal(times.length, 6, `${fps}: ${times}`);
      const gaps = times.slice(1).map((t, i) => t - times[i]);
      for (const gap of gaps) assert.ok(gap >= 0.148 && gap <= 0.185, `${fps}: ${gaps.map((g) => g.toFixed(3))}`);
      assert.deepEqual(shots.map((s) => s.fanned), [false, true, true, true, true, true]);
      assert.deepEqual(shots.map((s) => s.last), [false, false, false, false, false, true]);
      assert.equal(states.at(-1), 'reloading');
    }
  });
  test('held on: reloads by itself, then goes on, three cylinders', () => {
    const { times } = play(8, always);
    assert.ok(times.length >= 18);
    for (const k of [6, 12]) near(times[k] - times[k - 1], GUN.empty + GUN.reload, 0.12, 'pause between two cylinders');
  });
  test('let go: the shot on its way leaves, and nothing after it', () => {
    for (let stop = 0.2; stop < 1; stop += 0.013) {
      const { times } = play(2.4, until(stop));
      assert.ok(times.filter((t) => t > stop + GUN.lead + 0.06).length === 0, `let go at ${stop}: ${times}`);
      assert.ok(times.length >= 1);
    }
  });
  test('clicking like mad is no faster than holding', () => {
    for (const fps of [30, 60, 120]) {
      const { times } = play(1.4, (t) => Math.floor(t * 40) % 2 === 0, { fps });
      assert.ok(times.length <= 6);
      for (let i = 1; i < times.length; i++) assert.ok(times[i] - times[i - 1] > 0.145, `${times[i] - times[i - 1]}`);
    }
  });
  test('let go during the reload: a full cylinder, and it goes home', () => {
    const { gun, shots, states } = play(7, until(1.4));
    assert.equal(shots.length, 6);
    assert.equal(gun.rounds, 6);
    assert.deepEqual(states.slice(-4), ['reloading', 'ready', 'holstering', 'holstered']);
  });
  test('a click at the end of the reload is kept, a click at its start is not', () => {
    const dry = GUN.first + 5 * GUN.interval + GUN.empty;
    assert.equal(play(3.4, until(1.1), { taps: [dry + GUN.reload - 0.25] }).shots.length, 7);
    assert.equal(play(3.4, until(1.1), { taps: [dry + 0.25] }).shots.length, 6);
  });
  test('put away after a rest, a half empty cylinder filled up on the way; drawn again meanwhile', () => {
    const { gun, states } = play(7.5, never, { taps: [0.2] });
    assert.deepEqual(states, ['drawing', 'firing', 'ready', 'reloading', 'holstering', 'holstered']);
    assert.equal(gun.rounds, 6);
    const again = play(6, never, { taps: [0.2, 3.7] }); // while he fills it up
    assert.equal(again.shots.length, 2);
    near(again.times[1], 3.7, 0.12, 'at once');
    const late = play(6, never, { taps: [0.2, 4.6] }); // while it turns around his finger
    assert.equal(late.shots.length, 2);
    near(late.times[1], 4.6, GUN.first + 0.03, 'at once');
  });
  test('not aligned: it waits, and leaves once', () => {
    const { times } = play(2, never, { taps: [0.2], aligned: (t) => t > 0.9 });
    assert.equal(times.length, 1);
    near(times[0], 0.9, 0.03, 'as soon as the gun is there');
  });
  test('a menu, a ball, a wheel: nothing leaves after it, the rounds stay, the button must come up first', () => {
    for (const how of ['hush', 'drop']) for (let when = 0.05; when < 1.1; when += 0.045) {
      const { times, gun } = play(3, always, { at: { [when]: (g) => g[how]() } });
      assert.ok(times.every((t) => t <= when + 0.02), `${how} at ${when}: ${times}`);
      assert.equal(gun.rounds, how === 'hush' && times.length === 6 ? 6 : 6 - times.length, how); // a reload goes on under a menu
    }
  });
  test('an empty gun put away for a jump into a ball is loaded before it shoots again', () => {
    const { times, gun } = play(4, (t) => t < 1.3 || (t > 1.6 && t < 3.5), { at: { 1.35: (g) => g.drop() } });
    assert.equal(times.length > 6, true);
    assert.ok(times[6] - 1.6 > GUN.reload, 'the reload is not skipped');
    assert.ok(gun.rounds < 6);
  });
  test('thrown in the air: the held button works again after it', () => {
    const { times } = play(2, always, { at: { 0.5: (g) => g.hold() } });
    assert.equal(times.length, 6);
  });
  test('another desert: a full cylinder in its holster', () => {
    const { gun } = play(1, always, { at: { 0.9: (g) => g.reset() } });
    assert.ok(gun.rounds === 6 && gun.state === 'holstered');
  });
} finally { await server.close(); }
