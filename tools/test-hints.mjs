// The rules of the suggested commands, alone: what is offered where, stability, holds, what is learnt. Run with node tools/test-hints.mjs. No GPU or browser required.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
const server = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
try {
  const { ControlHints, newFacts } = await server.ssrLoadModule('/src/control-hints.ts');
  const DT = 1 / 60;
  const game = (stored, start = {}) => {
    store.clear();
    if (stored) store.set('raptor-drive:hints', typeof stored === 'string' ? stored : JSON.stringify(stored));
    const down = new Set(), struck = new Set(), has = (set) => (codes) => codes.some((c) => set.has(c));
    const keys = { device: 'keys', ctrlSafe: true, isDown: has(down), wasStruck: has(struck) };
    const hints = new ControlHints(keys), facts = Object.assign(newFacts(), { active: true, doors: true, radio: true, armed: true, enter: 'Monter dans le Raptor' }, start);
    const play = (seconds = DT, change = {}, each) => {
      Object.assign(facts, change);
      for (let i = 0; i < Math.max(1, Math.round(seconds / DT)); i++) { each?.(i * DT, facts); hints.update(facts, DT); struck.clear(); }
      return list();
    };
    const list = () => hints.rows.slice(0, hints.count).map((r) => r.id), row = (id) => hints.rows.slice(0, hints.count).find((r) => r.id === id);
    const press = (code) => { down.add(code); struck.add(code); }, release = (code) => down.delete(code);
    return { hints, facts, keys, play, list, row, press, release, saved: () => JSON.parse(store.get('raptor-drive:hints') ?? '{}') };
  };
  const test = (name, run) => { run(); console.log('ok    ', name); };
  const walk = { state: 'walking' };

  test('one list per situation', () => {
    const g = game();
    assert.deepEqual(g.play(1), ['exit', 'station', 'view', 'map']);
    assert.deepEqual(g.play(1, { pace: 40, standing: false }), ['eject', 'boost', 'handbrake', 'pick']);
    assert.deepEqual(g.play(1, { rushing: true }), ['eject', 'pick'], 'neither brake nor boost under an arch');
    assert.deepEqual(g.play(1, { rushing: false, helpless: true, upright: false, banner: true }), ['eject'], 'the banner says R');
    assert.deepEqual(g.play(1, { banner: false, standing: true, pace: 0 }), ['reset', 'exit']);
    assert.equal(g.row('reset').label, 'Redresser');
    assert.deepEqual(g.play(1, { state: 'exiting', helpless: false }), []);
    assert.deepEqual(g.play(1, walk), ['fire', 'ball', 'jump']);
    assert.deepEqual(g.play(1, { soil: true }), ['fire', 'root', 'jump']);
    assert.deepEqual(g.play(1, { soil: false, apart: true, away: 40 }), ['whistle', 'fire', 'ball', 'jump']);
    assert.deepEqual(g.play(6, { apart: false, near: true }), ['enter', 'fire', 'ball', 'jump']);
    assert.equal(g.row('enter').label, 'Monter dans le Raptor');
    assert.deepEqual(g.play(1, { fallen: true }), ['right', 'fire', 'ball', 'jump']);
    assert.deepEqual(g.play(1, { near: false, fallen: false, menaced: true }), ['volley', 'ball', 'jump']);
    assert.deepEqual(g.play(1, { menaced: false, state: 'rooted' }), ['uproot']);
    assert.deepEqual(g.play(1, { state: 'ball' }), ['stand']);
    assert.deepEqual(g.play(1, { state: 'gliding', impact: 4 }), ['fold', 'ball']);
    assert.deepEqual(g.play(1, { armed: false, state: 'walking' }), ['ball', 'jump'], 'no gun, no shot');
    assert.deepEqual(game(null, { radio: false }).play(1), ['exit', 'view', 'map']);
    assert.deepEqual(game(null, { doors: false }).play(1), ['station', 'view', 'map']);
    assert.deepEqual(game(null, { active: false }).play(1), []);
    assert.deepEqual(game(null, { teaching: true }).play(1), []);
  });

  test('never more than four, whatever the facts', () => {
    const states = ['driving', 'exiting', 'walking', 'entering', 'thrown', 'gliding', 'ball', 'rooted'], bits = ['near', 'fallen', 'apart', 'soil', 'menaced', 'falling', 'glide', 'bounce', 'helpless', 'standing'];
    for (const state of states) for (let n = 0; n < 1 << bits.length; n++) {
      const g = game({ done: { glide: 3, bounce: 3, whistle: 3 } }, { state, impact: 0.5, pace: 20, ...Object.fromEntries(bits.map((b, i) => [b, !!(n & (1 << i))])) });
      g.play(DT); g.play(DT);
      assert.ok(g.hints.count <= 4);
      const labels = g.hints.rows.slice(0, g.hints.count).map((r) => r.label);
      assert.equal(new Set(labels).size, labels.length, `${labels}`);
      if (g.hints.invitation) assert.ok(!g.list().includes(g.hints.invitation.id), 'written once');
    }
  });

  test('the edges do not make it blink', () => {
    const g = game();
    g.play(1);
    let changes = 0, last = '';
    const watch = () => { const now = g.list().join(); if (now !== last) { changes++; last = now; } };
    g.play(6, {}, (t, f) => { f.pace = 4.5 + 1.2 * Math.sin(9 * t); watch(); }); // m/s
    assert.equal(changes, 1, 'around the speed where he can still step out');
    Object.assign(g.facts, walk, { pace: 0 }); g.play(1); changes = 0; last = g.list().join();
    g.play(6, {}, (t, f) => { f.menaced = Math.sin(7 * t) > 0; watch(); });
    assert.equal(changes, 1, 'one of them comes and goes');
    g.play(5, { menaced: false }); changes = 0; last = g.list().join();
    g.play(6, {}, (t, f) => { f.apart = Math.sin(12 * t) > 0; watch(); });
    assert.equal(changes, 0, 'the vehicle in and out of the picture');
    const h = game({ done: { bounce: 1, glide: 3 } }, { state: 'thrown', falling: true, glide: true, bounce: true, impact: 3 });
    h.play(0.1); changes = 0; last = h.list().join();
    h.play(1, {}, (t, f) => { f.impact = 1.2 + 0.4 * Math.sin(20 * t); const now = h.list().join(); if (now !== last) { changes++; last = now; } });
    assert.equal(changes, 1, 'a bumpy ground');
  });

  test('what is urgent does not wait', () => {
    const g = game({ done: { glide: 3 } }, { pace: 40, standing: false });
    g.play(1);
    assert.deepEqual(g.play(DT, { state: 'thrown', falling: true, glide: true, impact: 4 }), ['glide', 'ball']);
    assert.ok(g.row('glide').urgent);
  });

  test('a hold fills with the game, empties when let go, and lights up at the end', () => {
    const g = game(null, { pace: 40, standing: false });
    g.play(1); g.press('KeyX');
    g.play(0.2, {}, (t, f) => { f.ejecting = t / 0.4; });
    assert.ok(Math.abs(g.row('eject').fill - 0.46) < 0.05, `${g.row('eject').fill}`);
    assert.ok(!g.row('eject').lit, 'not yet');
    g.release('KeyX'); g.play(DT, { ejecting: 0 });
    assert.equal(g.row('eject').fill, 0);
    assert.ok(!g.hints.glows('eject') && g.row('eject').novel, 'given up: nothing learnt');
    g.press('KeyX'); g.play(0.38, {}, (t, f) => { f.ejecting = t / 0.4; });
    g.play(DT, { ejecting: 0, state: 'thrown', falling: true, glide: true, impact: 4 });
    assert.ok(g.hints.glows('eject'), 'it goes lit');
    assert.equal(g.saved().done.eject, 1);
  });

  test('a press shorter than an image is seen', () => {
    const g = game(null, walk);
    g.play(1); g.press('Space'); g.release('Space'); g.play(DT);
    assert.ok(g.row('jump').lit);
    g.play(0.1); assert.ok(g.row('jump').lit);
    g.play(0.1); assert.ok(!g.row('jump').lit);
    g.press('KeyJ'); g.play(DT); assert.ok(g.row('fire').lit, 'by the other key too');
    g.play(1); assert.ok(g.row('fire').lit, 'as long as it is down');
  });

  test('it draws back after five seconds, and comes back with the news only', () => {
    const g = game(null, walk);
    g.play(4.8); assert.ok(!g.row('jump').calm);
    g.play(0.6); assert.ok(g.row('jump').calm && g.hints.calm);
    g.press('KeyW'); g.play(2); assert.ok(g.row('jump').calm, 'walking is no news');
    g.play(1, { soil: true }); assert.ok(!g.row('root').calm && g.row('jump').calm, 'only what is new');
    g.play(6); g.play(1, { soil: false }); assert.ok(g.row('ball').calm);
    g.play(1, { soil: true }); assert.ok(g.row('root').calm, 'seen a moment ago');
    g.play(1, { menaced: true }); assert.ok(!g.row('volley').calm); g.play(9); assert.ok(!g.row('volley').calm, 'urgent');
    g.hints.set('always'); g.play(20, { menaced: false }); assert.ok(!g.row('jump').calm && !g.hints.calm);
  });

  test('beside Pete, then in the list, never in both', () => {
    const g = game(null, { ...walk, near: true });
    g.play(1); assert.equal(g.hints.invitation.label, 'Monter dans le Raptor'); assert.ok(!g.list().includes('enter'));
    g.play(4); assert.equal(g.hints.invitation, null); assert.equal(g.list()[0], 'enter');
    const f = game(null, { state: 'thrown', falling: true, glide: true, impact: 5 });
    f.play(DT); assert.equal(f.hints.invitation.id, 'glide'); assert.deepEqual(f.list(), ['ball']);
    f.press('Space'); f.play(DT, { state: 'gliding', falling: false, glide: false });
    assert.equal(f.saved().done.glide, 1); assert.deepEqual(f.list(), ['fold', 'ball']); assert.equal(f.hints.invitation, null);
    const far = game(null, { ...walk, apart: true, away: 90 });
    far.play(2); assert.equal(far.hints.invitation.id, 'whistle'); far.play(5); assert.equal(far.hints.invitation, null); assert.equal(far.list()[0], 'whistle');
  });

  test('minimal, and on a touch screen: only what cannot wait', () => {
    for (const change of [(g) => g.hints.set('minimal'), (g) => { g.keys.device = 'touch'; }]) {
      const g = game(null, { ...walk, near: true });
      change(g);
      assert.deepEqual(g.play(30), []); assert.equal(g.hints.invitation.id, 'enter', 'for as long as he is there');
      g.play(3, { state: 'driving', near: false, stopped: 3 }); assert.equal(g.hints.invitation.id, 'exit');
    }
  });

  test('gamepad and QWERTY', () => {
    const g = game(null, walk);
    g.play(1); assert.equal(g.row('ball').cap.text, 'Ctrl');
    g.keys.ctrlSafe = false; g.play(DT); assert.equal(g.row('ball').cap.text, 'Q');
    g.keys.device = 'pad'; g.play(DT); assert.deepEqual(g.hints.rows.slice(0, g.hints.count).map((r) => r.cap.short ?? r.cap.text), ['RT', 'B', 'A']);
    g.play(1, { state: 'driving' }); assert.equal(g.row('exit').gesture, 'charge'); assert.equal(g.row('map').cap.short, 'LS');
  });

  test('old and broken preferences', () => {
    for (const stored of [null, 'null', '{', '[]', '"always"', { mode: 'huge' }, { done: 3 }, { done: { gone: 2, jump: 'x' } }]) { const g = game(stored); assert.equal(g.hints.mode, 'context'); g.play(1); }
    assert.equal(game({ mode: 'minimal' }).hints.mode, 'minimal');
    const g = game(); g.hints.set('always'); assert.equal(g.saved().mode, 'always');
  });

  test('cheap', () => {
    const g = game(null, { ...walk, near: true }), n = 200000, from = performance.now();
    for (let i = 0; i < n; i++) g.hints.update(g.facts, DT);
    const each = (performance.now() - from) / n;
    console.log(`       ${(each * 1000).toFixed(2)} µs per image`);
    assert.ok(each < 0.02);
  });
} finally { await server.close(); }
