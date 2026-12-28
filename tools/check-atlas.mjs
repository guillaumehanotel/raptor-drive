// The save of the atlas (src/atlas/save.ts) and what is written on the map: node tools/check-atlas.mjs
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'error', cacheDir: `/tmp/raptor-atlas-vite-${process.pid}`, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom' });
const { Save, mend, VERSION, NEIGHBOURS, MAX_MARKS } = await server.ssrLoadModule('/src/atlas/save.ts');
const shelf = (kept = {}) => { const map = new Map(Object.entries(kept)); return { map, getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, String(v)), removeItem: (k) => void map.delete(k) }; };
const wait = (ms) => new Promise((next) => setTimeout(next, ms));
let done = 0, failed = 0;
const check = async (name, run) => { try { await run(); done++; console.log(`  ok   ${name}`); } catch (error) { failed++; console.log(`  RATÉ ${name}\n       ${error.message}`); } };

await check('un lieu monte d’état et ne redescend jamais', () => {
  const save = new Save(shelf());
  assert.equal(save.stage('barrage'), 'unknown');
  assert.equal(save.spot('barrage'), true); assert.equal(save.discover('barrage'), true); assert.equal(save.discover('barrage'), false);
  assert.equal(save.restore('barrage'), true); assert.equal(save.explore('barrage'), false); assert.equal(save.stage('barrage'), 'restored');
});
await check('chaque changement est annoncé une fois, avec l’état d’avant', () => {
  const save = new Save(shelf()), heard = [], off = save.on((change) => heard.push(change));
  save.discover('moulin'); save.discover('moulin'); save.accomplish('moulin'); save.follow('moulin'); save.follow('moulin'); off(); save.restore('moulin');
  assert.deepEqual(heard, [{ kind: 'stage', id: 'moulin', stage: 'found', before: 'unknown' }, { kind: 'stage', id: 'moulin', stage: 'done', before: 'found' }, { kind: 'follow', id: 'moulin' }]);
});
await check('une erreur chez qui écoute ne bloque ni les autres ni la sauvegarde', () => {
  const save = new Save(shelf()), say = console.error; let heard = 0; console.error = () => {};
  save.on(() => { throw new Error('exprès'); }); save.on(() => heard++); save.discover('train'); console.error = say;
  assert.equal(heard, 1); assert.equal(save.stage('train'), 'found');
});
await check('les records gardent le meilleur, grand ou petit', () => {
  const save = new Save(shelf());
  assert.equal(save.record('saut', 30), true); assert.equal(save.record('saut', 28), false); assert.equal(save.record('saut', 31), true); assert.equal(save.best('saut'), 31);
  assert.equal(save.record('chrono', 90, true), true); assert.equal(save.record('chrono', 95, true), false); assert.equal(save.record('chrono', 88.4, true), true); assert.equal(save.best('chrono'), 88.4);
  assert.equal(save.record('saut', NaN), false); assert.equal(save.best('inconnu'), null);
});
await check('une collection ne compte pas deux fois', () => { const save = new Save(shelf()); assert.equal(save.collect('menus', 'a'), true); assert.equal(save.collect('menus', 'a'), false); save.collect('menus', 'b'); assert.deepEqual([...save.collected('menus')], ['a', 'b']); assert.deepEqual([...save.collected('rien')], []); });
await check('une mission finie le reste', () => { const save = new Save(shelf()); assert.equal(save.setJob('j', 'offered'), true); assert.equal(save.setJob('j', 'done'), true); assert.equal(save.setJob('j', 'taken'), false); assert.equal(save.job('j'), 'done'); });
await check('les marques : douze au plus, identifiants uniques, on oublie celle qu’on suivait', () => {
  const save = new Save(shelf()), ids = Array.from({ length: MAX_MARKS }, (_, k) => save.mark(k, k)); assert.equal(new Set(ids).size, MAX_MARKS); assert.equal(save.mark(0, 0), null);
  save.follow(ids[3]); save.erase(ids[3]); assert.equal(save.followed, null); assert.ok(save.mark(9, 9)); assert.equal(new Set(save.marks.map(({ id }) => id)).size, MAX_MARKS);
});
await check('une piste s’allonge et ne se troue pas', () => { const save = new Save(shelf()); save.tread('p', 0.4); save.tread('p', 0.6); save.tread('p', 0.5); const [a, b] = save.trail('p'); assert.ok(a < 0.4 && b === 0.6); });
await check('la feuille ne se replie pas', () => { const save = new Save(shelf()); save.unfold('canton', 2, 1); assert.equal(save.unfold('canton', 1, 1), false); save.unfold('canton', 1, 3); assert.deepEqual({ ...save.sheet('canton') }, { west: 2, south: 3 }); });
await check('sauvée toute seule, relue à l’identique', async () => {
  const store = shelf(), save = new Save(store); save.restore('trois-gouttes'); save.collect('songs', 'x'); save.stand(12.34, -5.6, 1.5, 3); assert.equal(store.map.size, 0); await wait(450);
  assert.deepEqual(new Save(store).look(), save.look());
});
await check('un seul écrit pour cent changements', async () => { let writes = 0; const store = shelf(), set = store.setItem; store.setItem = (k, v) => { writes++; set(k, v); }; const save = new Save(store); for (let k = 0; k < 100; k++) save.discover(`p${k}`); await wait(450); assert.equal(writes, 1); });
await check('fichier abîmé : on repart de celui d’avant', () => {
  const store = shelf(), save = new Save(store); save.discover('a'); save.flush(); save.discover('b'); save.flush(); store.map.set('jpl-save', '{"version":2,"places":{"a"');
  const next = new Save(store); assert.equal(next.stage('a'), 'found'); next.discover('c'); next.flush(); assert.equal(new Save(store).stage('c'), 'found');
});
await check('sans rangement, ou rangement plein, le jeu continue', () => { const full = { getItem() { throw new Error('fermé'); }, setItem() { throw new Error('plein'); }, removeItem() {} }; for (const store of [null, full]) { const save = new Save(store); save.discover('a'); save.flush(); assert.equal(save.stage('a'), 'found'); assert.ok(save.export()); } });
await check('un ancien format est repris', () => { const data = mend({ discovered: ['a', 'b'], explored: ['b'], accomplished: ['c'] }); assert.equal(data.version, VERSION); assert.deepEqual([data.places.a.stage, data.places.b.stage, data.places.c.stage], [2, 3, 4]); });
await check('champs absents ou faux : ce qui est bon est gardé', () => {
  for (const raw of [null, 3, 'x', [], {}, { places: null }, { marks: 5 }, { pose: { x: 'a' } }]) assert.deepEqual({ ...mend(raw), marks: [] }.places, {});
  const data = mend({ places: { a: 'done', b: 99, c: -1, d: { stage: 'x' }, e: { stage: 3 } }, records: { r: 5, s: 'x', t: { value: Infinity } }, collections: { m: ['a', 'a', 3], n: 'x' }, marks: [{ x: 1, z: 2, sign: 'zzz' }, { x: 'a' }, null], trails: { p: [0.8, 0.2], q: [1] }, followed: 4, played: -3 });
  assert.deepEqual(Object.entries(data.places).map(([id, { stage }]) => [id, stage]), [['a', 4], ['b', 5], ['e', 3]]);
  assert.deepEqual(Object.keys(data.records), ['r']); assert.deepEqual(data.collections, { m: ['a'] }); assert.equal(data.marks.length, 1); assert.equal(data.marks[0].sign, 'cross'); assert.deepEqual(data.trails, { p: [0.2, 0.8] }); assert.equal(data.followed, null); assert.equal(data.played, 0);
});
await check('une version plus récente garde ses champs', () => { const store = shelf({ 'jpl-save': JSON.stringify({ version: 9, places: { a: { stage: 2, at: 1 } }, horses: 4 }) }), save = new Save(store); save.explore('a'); save.flush(); const kept = JSON.parse(store.map.get('jpl-save')); assert.equal(kept.version, 9); assert.equal(kept.horses, 4); assert.equal(kept.places.a.stage, 3); });
await check('un nom piégé ne casse rien', () => { const data = mend(JSON.parse('{"places":{"__proto__":{"stage":5},"constructor":{"stage":2}}}')); assert.equal(Object.getPrototypeOf(data.places), Object.prototype); assert.equal(data.places.constructor.stage, 2); });
await check('exportée en texte, reprise ailleurs, avec ce que les voisins gardent', () => {
  const store = shelf({ [NEIGHBOURS[0]]: '{"moulin":{"é":1}}' }), save = new Save(store); save.restore('arrose-toi'); save.mark(1, 2, 'star'); save.collect('songs', 'L’Écho'); const text = save.export();
  assert.match(text, /^JPL2\.[a-z0-9]+\.[\w-]+$/);
  const other = shelf({ [NEIGHBOURS[1]]: 'vieux' }), next = new Save(other); let heard = ''; next.on(({ kind }) => { heard = kind; });
  assert.deepEqual(next.import(` ${text.slice(0, 40)}\n${text.slice(40)} `), { ok: true }); assert.equal(heard, 'all'); assert.deepEqual({ ...next.look(), at: 0 }, { ...save.look(), at: 0 }); assert.equal(other.map.get(NEIGHBOURS[0]), '{"moulin":{"é":1}}'); assert.equal(other.map.has(NEIGHBOURS[1]), false);
});
await check('un texte coupé ou étranger ne change rien', () => { const save = new Save(shelf()); save.discover('a'); const text = save.export(); for (const [bad, why] of [['', 'empty'], [text.slice(0, -6), 'cut'], ['bonjour', 'unreadable'], ['{"a":1}', 'unreadable'], ['[1]', 'unreadable'], ['JPL2', 'cut']]) assert.deepEqual(save.import(bad), { ok: false, why }); assert.equal(save.stage('a'), 'found'); });
await check('tout oublier', () => { const store = shelf(), save = new Save(store); save.discover('a'); save.forget(); assert.equal(new Save(store).stage('a'), 'unknown'); });

// What the map says of the canton: every name leads somewhere.
await check('les lieux de l’atlas sont ceux du canton', async () => {
  const { SPOTS, REGIONS, JOBS, COLLECTIONS, SHEET, foldOf } = await server.ssrLoadModule('/src/atlas/data.ts'), { PLACES, BOUNDS } = await server.ssrLoadModule('/src/canton/plan.ts');
  for (const { id } of PLACES) assert.ok(SPOTS.some((one) => one.id === id), `${id} n’est pas dans l’atlas`);
  assert.equal(new Set(SPOTS.map(({ id }) => id)).size, SPOTS.length, 'deux lieux ont le même identifiant');
  for (const { id, x, z, region } of SPOTS) { assert.ok(REGIONS.some((one) => one.id === region), `${id} : région ${region}`); assert.ok(x > BOUNDS.x0 && x < BOUNDS.x1 && z > BOUNDS.z0 && z < BOUNDS.z1, `${id} est hors de la feuille`); const { west, south } = foldOf(x, z); assert.ok(west >= 1 && west <= SHEET.cols && south >= 1 && south <= SHEET.rows); }
  for (const { id, at } of JOBS) assert.ok(SPOTS.some((one) => one.id === at), `${id} : ${at}`);
  for (const { items } of COLLECTIONS) assert.equal(new Set(items.map(([id]) => id)).size, items.length);
});
await check('chaque lettre écrite a son dessin', async () => {
  const { missing } = await server.ssrLoadModule('/src/atlas/letters.ts'), data = await server.ssrLoadModule('/src/atlas/data.ts'), words = [...data.SPOTS.flatMap(({ name, note, after }) => [name, note, after ?? '']), ...data.REGIONS.map(({ name }) => name), ...data.JOBS.map(({ name }) => name), ...data.COLLECTIONS.flatMap(({ name, items }) => [name, ...items.map((one) => one[1])]), ...data.RECORDS.map(({ name }) => name)];
  assert.deepEqual(missing(words.join('')), []);
});
// The scout, along a drive that is made up: a card, a menu, a jump, the speed on the salt, the way to the town.
await check('rouler et marcher remplit le carnet', async () => {
  const { Scout } = await server.ssrLoadModule('/src/atlas/scout.ts'), { RAMPS, LOOKOUTS } = await server.ssrLoadModule('/src/canton/plan.ts'), { SPOTS, spotOf } = await server.ssrLoadModule('/src/atlas/data.ts');
  const save = new Save(shelf()), said = [], arena = { focus: { x: 0, y: 0, z: 0 }, hero: { out: false, heading: 0 }, vehicle: { airborne: false, speed: 0, drawnHeading: 0, tuning: { airDelay: 0.08 } }, say: (text) => said.push(text), add() {} }, scout = new Scout(arena, null, save), { focus, hero, vehicle } = arena;
  const stay = (s) => { for (let t = 0; t < s; t += 0.05) scout.update(0.05); }, to = (x, z) => { focus.x = x; focus.z = z; }, round = (SPOTS.length + 20) * 0.125 * 2.2;
  to(LOOKOUTS[1].x, LOOKOUTS[1].z); stay(round); assert.deepEqual(save.collected('postcards'), [LOOKOUTS[1].id]);
  const inn = spotOf('trois-gouttes'); to(inn.x, inn.z); stay(round); assert.equal(save.collected('menus').length, 0, 'du camion on ne lit pas un menu'); hero.out = true; for (let k = 0; k < 800; k++) { to(inn.x + (k % 40) * 0.2, inn.z); scout.update(0.05); } assert.equal(save.level('trois-gouttes'), 3); assert.deepEqual(save.collected('menus'), ['trois-gouttes']); hero.out = false;
  const ramp = RAMPS[2]; to(ramp.x, ramp.z); vehicle.speed = 25; stay(0.2); vehicle.airborne = true; stay(0.1); to(ramp.x, ramp.z + 21); vehicle.airborne = false; stay(0.1); assert.equal(save.best(ramp.id), 23); assert.deepEqual(said, ['Le saut du Sel : 23 m']);
  to(1000, 3000); vehicle.airborne = true; stay(0.1); to(1000, 3030); vehicle.airborne = false; stay(0.1); assert.deepEqual(save.records, [ramp.id], 'une bosse n’est pas un tremplin');
  const salt = spotOf('lake.miroir'); to(salt.x, salt.z); vehicle.speed = 52; stay(0.3); stay(0.3); vehicle.speed = 40; stay(0.3); assert.equal(save.best('salt-speed'), 187);
  const home = spotOf('garage'), town = spotOf('corolle'), n = 400; to(home.x, home.z); stay(0.3); for (let k = 0; k <= n; k++) { to(home.x + ((town.x - home.x) * k) / n, home.z + ((town.z - home.z) * k) / n); stay(0.5); } const time = save.best('garage-corolle'); assert.ok(time > 150 && time < 230, `${time} s`);
  save.forget(); to(home.x, home.z); stay(0.3); to(town.x, town.z); stay(0.3); assert.equal(save.best('garage-corolle'), null, 'posé là-bas, cela ne compte pas');
});
await server.close();
console.log(failed ? `${failed} raté(s) sur ${done + failed}` : `${done} contrôles, tout est bon`);
process.exit(failed ? 1 : 0);
