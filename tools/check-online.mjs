// The Chiendent in the game as it is served, at the pace of the clock and on the graphics card:
//   node tools/check-online.mjs [address] [folder for the pictures] [--software]
// Without an address, the build of `dist` is previewed. With https://…github.io/raptor-drive/ it is the published game.
// `--software` draws without the card (slower, same answers): for a machine where Chrome on Windows is not there.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { launchOnCard } from './gpu.mjs';

const args = process.argv.slice(2), software = args.includes('--software');
const [given, dir = 'bench-results/online'] = args.filter((arg) => !arg.startsWith('--'));
await mkdir(dir, { recursive: true });
const server = given ? null : await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
const address = given ?? server.resolvedUrls.local[0];
const browser = software ? await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] }) : await launchOnCard();
const failed = [];
const report = (name, cases) => {
  const wrong = Object.entries(cases).filter(([, fine]) => fine !== true);
  console.log(wrong.length ? 'ÉCHEC' : 'ok   ', name, wrong.length ? JSON.stringify(Object.fromEntries(wrong)) : '');
  if (wrong.length) failed.push(name);
};
const wait = (s) => new Promise((done) => setTimeout(done, s * 1000));

/** A visit with nothing remembered, unless `setting` says what the player had chosen. What goes wrong on the way is kept. */
async function visit(query, setting) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await context.newPage(), errors = [], missing = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error' && !/GL Driver|GPU stall|AudioContext|radio|Radio|net::|preload/i.test(m.text())) errors.push(m.text().slice(0, 200)); });
  // Its own files only: the radio comes from elsewhere and may be away.
  page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(address)) missing.push(`${r.status()} ${r.url().slice(address.length)}`); });
  if (setting) await page.addInitScript((value) => localStorage.setItem('raptor-drive:zombies', value), setting);
  await page.goto(`${address}${query}`);
  return { page, errors, missing, close: () => context.close() };
}
const started = (page) => page.waitForFunction(() => window.__game?.menu.canChoose && !document.body.classList.contains('rehearsal'), null, { timeout: 180000 });

try {
  console.log('Adresse :', address, software ? '(rendu logiciel)' : '(carte graphique)');

  // --- The game opens with the Chiendent, grown here, and nothing is missing ---------------------------------------------
  const game = await visit('?seed=123&hour=12');
  await started(game.page);
  await game.page.waitForFunction(() => window.__game.zombies.loaded, null, { timeout: 120000 });
  const opened = await game.page.evaluate(() => {
    const z = window.__game.zombies, cast = z.casts.chiendent;
    const gl = window.__game.renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      build: [...document.querySelectorAll('script[type=module]')].map((s) => s.src.split('/').pop()).join(), kind: z.kind,
      plain: cast?.plain.length ?? 0, bands: cast?.bands.map((band) => band.length) ?? [], renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '?',
      setting: document.querySelector('input[name="zombies"]:checked')?.value, labels: [...document.querySelectorAll('input[name="zombies"]')].map((i) => i.closest('label')?.textContent.trim()),
    };
  });
  console.log('Build servi :', opened.build, '| rendu :', opened.renderer);
  console.log('Réglage :', opened.setting, JSON.stringify(opened.labels));
  report('le jeu s’ouvre avec le Chiendent, sans fichier manquant', {
    kind: opened.kind === 'chiendent', plain: opened.plain >= 2, bands: opened.bands.length === 3 && opened.bands.every((n) => n >= 2), setting: opened.setting === 'on',
    missing: game.missing.length === 0 || game.missing.join(' | '), errors: game.errors.length === 0 || game.errors.join(' | '),
  });

  // --- A game: the desert fills up, their voices are there ----------------------------------------------------------------
  await game.page.click('#play');
  const filled = await game.page.waitForFunction(() => window.__game.zombies.walkers.length >= 3, null, { timeout: 90000 }).then(() => true, () => false);
  const voices = await game.page.waitForFunction(() => !!window.__game.audio.takes?.samples?.creak?.length, null, { timeout: 30000 }).then(() => true, () => false);
  await wait(2);
  const playing = await game.page.evaluate(() => {
    const g = window.__game, z = g.zombies, families = {};
    for (const w of z.walkers) families[w.breed.family] = (families[w.breed.family] ?? 0) + 1;
    return { families, started: g.menu.started };
  });
  console.log('En jeu :', JSON.stringify(playing));
  await game.page.screenshot({ path: `${dir}/game.png` });
  report('une partie : le désert se peuple, les voix sont prêtes', { started: playing.started, filled, voices, errors: game.errors.length === 0 || game.errors.join(' | ') });

  // --- Through the storm into another world: those of the one left are gone, the new one grows its own ---------------------
  const left = await game.page.evaluate(() => { const g = window.__game; return { seed: g.terrain.generator.seed, genomes: [...new Set(g.zombies.walkers.map((w) => w.breed.blueprint.genome.seed))] }; });
  await game.page.keyboard.press('KeyN');
  const crossed = await game.page.waitForFunction((seed) => window.__game.terrain.generator.seed !== seed && window.__game.storm.phase === 'calm', left.seed, { timeout: 120000 }).then(() => true, () => false);
  const landed = Date.now();
  const again = await game.page.waitForFunction(() => { const g = window.__game, z = g.zombies; return z.grownFor === g.terrain.generator.seed && z.walkers.length >= 3; }, null, { timeout: 120000 }).then(() => true, () => false);
  const arrived = await game.page.evaluate(() => {
    const g = window.__game, z = g.zombies, car = g.vehicle.body.position, here = z.climateAt(car.x, car.z);
    return {
      seed: g.terrain.generator.seed, here, tribes: z.tribes.map((tribe, k) => (tribe ? k : -1)).filter((k) => k >= 0), walkers: z.walkers.length,
      local: z.walkers.every((w) => w.breed.blueprint.genome.appearance.dust === z.climateAt(w.at.x, w.at.z) || w.breed.blueprint.genome.appearance.dust === here),
      herds: z.herds.size, grown: z.tribes.filter(Boolean).reduce((n, tribe) => n + tribe.plain.length + tribe.bands.flat().length, 0),
    };
  });
  console.log('Autre monde :', JSON.stringify(arrived), '· créatures revenues', ((Date.now() - landed) / 1000).toFixed(1), 's après la tempête');
  await game.page.screenshot({ path: `${dir}/other-world.png` });
  report('un autre monde : ses créatures poussent, celles de l’ancien sont lâchées', {
    crossed, again, world: arrived.seed !== left.seed, local: arrived.local, freed: arrived.herds === arrived.grown,
    missing: game.missing.length === 0 || game.missing.join(' | '), errors: game.errors.length === 0 || game.errors.join(' | '),
  });
  await game.close();

  // --- An encounter: the four families ahead, the vehicle goes through them ------------------------------------------------
  const demo = await visit('?seed=123&hour=12&chiendent');
  await started(demo.page);
  await demo.page.waitForFunction(() => window.__game.zombies.loaded, null, { timeout: 120000 });
  await demo.page.click('#play');
  await demo.page.waitForFunction(() => window.__game.zombies.walkers.length >= 9, null, { timeout: 60000 }).catch(() => {});
  const ahead = await demo.page.evaluate(() => {
    const g = window.__game, z = g.zombies, car = g.vehicle.body.position, families = {};
    for (const w of z.walkers) if (w.at.distanceTo(car) < 40) families[w.breed.family] = (families[w.breed.family] ?? 0) + 1;
    return { families, stains: g.dirt.count.value, untouched: localStorage.getItem('raptor-drive:zombies') === null };
  });
  await wait(1.5);
  await demo.page.screenshot({ path: `${dir}/encounter-before.png` });
  await demo.page.keyboard.down('KeyW');
  const struck = await demo.page.waitForFunction(() => window.__game.zombies.fallen.length >= 1, null, { timeout: 30000 }).then(() => true, () => false);
  await wait(0.35);
  await demo.page.screenshot({ path: `${dir}/encounter-hit.png` });
  await wait(1.2);
  await demo.page.keyboard.up('KeyW');
  const after = await demo.page.evaluate((before) => {
    const g = window.__game, z = g.zombies, doll = z.fallen[0]?.doll;
    return {
      fallen: z.fallen.length, parts: doll?.size ?? 0, stained: g.dirt.count.value > before, flakes: z.blood.flakes.mesh.count,
      kmh: Math.round(Math.hypot(g.vehicle.chassis.linvel().x, g.vehicle.chassis.linvel().z) * 3.6),
      finite: z.fallen.every((entry) => { const p = entry.doll.position(); return Number.isFinite(p.x + p.y + p.z); }),
    };
  }, ahead.stains);
  console.log('Rencontre :', JSON.stringify(ahead.families), '→', JSON.stringify(after));
  await demo.page.screenshot({ path: `${dir}/encounter-after.png` });
  report('une rencontre : les quatre familles devant le véhicule, il en fauche', {
    wilted: ahead.families.wilted >= 2, beet: ahead.families.beet >= 2, spider: ahead.families.spider >= 2, thistle: ahead.families.thistle >= 2, untouched: ahead.untouched,
    struck, articulated: after.parts >= 6, sap: after.stained || after.flakes > 0, finite: after.finite,
    missing: demo.missing.length === 0 || demo.missing.join(' | '), errors: demo.errors.length === 0 || demo.errors.join(' | '),
  });
  await demo.close();

  // --- What the player had chosen is kept -----------------------------------------------------------------------------------
  const none = await visit('?seed=123&hour=12', 'off');
  await started(none.page);
  await wait(1);
  const off = await none.page.evaluate(() => { const z = window.__game.zombies; return { enabled: z.enabled, checked: document.querySelector('input[name="zombies"]:checked')?.value, kept: localStorage.getItem('raptor-drive:zombies') }; });
  await none.close();
  const old = await visit('?seed=123&hour=12', 'classic');
  await started(old.page);
  await old.page.waitForFunction(() => window.__game.zombies.loaded, null, { timeout: 120000 }).catch(() => {});
  const classic = await old.page.evaluate(() => { const z = window.__game.zombies; return { kind: z.kind, models: z.cast?.plain.every((breed) => !breed.blueprint) ?? false, checked: document.querySelector('input[name="zombies"]:checked')?.value }; });
  report('les préférences sont gardées : aucune créature reste aucune, les anciens modèles reviennent sur demande', {
    off: off.enabled === false && off.checked === 'off' && off.kept === 'off', classic: classic.kind === 'classic' && classic.models && classic.checked === 'classic',
    missing: old.missing.length === 0 || old.missing.join(' | '), errors: old.errors.length === 0 || old.errors.join(' | '),
  });
  await old.close();

  // --- The laboratory ---------------------------------------------------------------------------------------------------------
  const lab = await visit('?creature-lab');
  await lab.page.waitForFunction(() => window.lab?.shown.length >= 1, null, { timeout: 60000 }).catch(() => {});
  await wait(1);
  const shown = await lab.page.evaluate(() => ({ page: location.pathname.split('/').pop(), count: window.lab?.shown.length ?? 0, desk: !!window.desk && document.querySelectorAll('#panel h2').length, triangles: window.lab?.count().map((one) => one.near) ?? [] }));
  await lab.page.screenshot({ path: `${dir}/lab.png` });
  console.log('Labo :', JSON.stringify(shown));
  report('le labo des créatures s’ouvre par ?creature-lab', {
    page: shown.page === 'creature-lab.html', count: shown.count >= 1, desk: shown.desk === 7 || shown.desk, grown: shown.triangles.every((n) => n > 500),
    missing: lab.missing.length === 0 || lab.missing.join(' | '), errors: lab.errors.length === 0 || lab.errors.join(' | '),
  });
  await lab.close();

  console.log(failed.length ? `${failed.length} vérification(s) en échec` : 'Tout est bon', '· captures dans', dir);
  assert.deepEqual(failed, []);
} finally {
  await browser.close();
  await server?.close();
}
